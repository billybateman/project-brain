"use strict";
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const assert=require("node:assert/strict");
const {execFileSync,spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,"..");
const npm=process.platform==="win32"?"npm.cmd":"npm";
const rootManifest=require("../package.json");
const registry="https://registry.npmjs.org/";
const expectedRepository="github.com/billybateman/project-brain";
function run(command,args,cwd=root,options={}){
  return execFileSync(command,args,{cwd,stdio:"inherit",timeout:240000,...options});
}
function parseArgs(args){
  const result={publish:false,confirm:false,check:false,name:undefined};
  for(let i=0;i<args.length;i++){
    const a=args[i];
    if(a==="--publish")result.publish=true;
    else if(a==="--confirm")result.confirm=true;
    else if(a==="--check")result.check=true;
    else if(a==="--name"&&args[i+1]&&!args[i+1].startsWith("--"))result.name=args[++i];
    else throw new Error("Unknown release option: "+a);
  }
  if(result.publish&&(!result.confirm||!result.name||result.check))throw new Error("Publishing requires --publish --confirm --name <verified npm package>");
  if(result.confirm&&!result.publish)throw new Error("--confirm only applies to publishing");
  result.name??=rootManifest.releaseConfig.packageName;
  if(!/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(result.name)||result.name.length>214||result.name==="project-brain")throw new Error("Invalid or already-occupied npm package name: "+result.name);
  return result;
}
function collectWorkspaces(){
  const workspaces=new Map();
  for(const dir of fs.readdirSync(path.join(root,"packages")).sort()){
    const file=path.join(root,"packages",dir,"package.json");if(!fs.existsSync(file))continue;
    const manifest=JSON.parse(fs.readFileSync(file,"utf8"));
    assert.equal(manifest.version,rootManifest.version,"Inconsistent version: "+manifest.name);
    assert.equal(manifest.private,true,"Workspace must be private: "+manifest.name);
    workspaces.set(manifest.name,{dir,manifest});
  }
  const dependencies={},optionalDependencies={};
  for(const {manifest} of workspaces.values())for(const kind of ["dependencies","optionalDependencies"]){
    for(const [name,version] of Object.entries(manifest[kind]||{})){
      if(workspaces.has(name)){assert.equal(version,rootManifest.version,"Workspace version mismatch: "+name);continue;}
      if(name.startsWith("@project-brain/"))throw new Error("Missing internal package: "+name);
      const dest=kind==="optionalDependencies"?optionalDependencies:dependencies;
      if((dependencies[name]&&dependencies[name]!==version)||(optionalDependencies[name]&&optionalDependencies[name]!==version))throw new Error("Conflicting dependency versions: "+name);
      dest[name]=version;
    }
  }
  for(const name of Object.keys(dependencies))delete optionalDependencies[name];
  return {workspaces,dependencies,optionalDependencies};
}
// Assemble compiled modules as private relative files. No internal workspace
// name needs to be claimed or resolved in the public registry.
function assemble(stage,packageName){
  const {workspaces,dependencies,optionalDependencies}=collectWorkspaces();
  fs.mkdirSync(stage,{recursive:true});
  for(const {dir,manifest} of workspaces.values()){
    const from=path.join(root,"packages",dir,"dist");
    const to=path.join(stage,"lib",dir,"dist");
    if(!fs.existsSync(from))throw new Error("Missing built module: "+dir);
    fs.mkdirSync(to,{recursive:true});
    fs.writeFileSync(path.join(stage,"lib",dir,"package.json"),JSON.stringify({name:manifest.name,version:manifest.version,private:true},null,2));
    function copy(src,dest){
      for(const entry of fs.readdirSync(src,{withFileTypes:true})){
        const input=path.join(src,entry.name),output=path.join(dest,entry.name);
        if(entry.isDirectory()){fs.mkdirSync(output,{recursive:true});copy(input,output);continue;}
        if(!entry.isFile()||!entry.name.endsWith(".js"))continue;
        const code=fs.readFileSync(input,"utf8").replace(/require\((["'])(@project-brain\/[^"']+)\1\)/g,(_,quote,specifier)=>{
          const target=workspaces.get(specifier);if(!target)throw new Error("Unknown internal module: "+specifier);
          let relative=path.relative(path.dirname(output),path.join(stage,"lib",target.dir,"dist","index.js")).split(path.sep).join("/");
          if(!relative.startsWith("."))relative="./"+relative;
          return "require("+JSON.stringify(relative)+")";
        });
        if(/(?:require|import)\(\s*["']@project-brain\//.test(code))throw new Error("Unresolved internal module reference in "+input);
        fs.writeFileSync(output,code);
      }
    }
    copy(from,to);
  }
  const manifest={
    name:packageName,version:rootManifest.version,description:rootManifest.description,
    author:rootManifest.author,license:"MIT",repository:rootManifest.repository,
    homepage:rootManifest.homepage,keywords:rootManifest.keywords,engines:{node:">=20"},
    bin:{"project-brain":"bin/project-brain.cjs","project-brain-mcp":"bin/project-brain-mcp.cjs"},
    files:["bin","lib","README.md","LICENSE","CHANGELOG.md"],dependencies,optionalDependencies,
    peerDependencies:{sqlite3:"^6.0.1"},peerDependenciesMeta:{sqlite3:{optional:true}},
    publishConfig:{access:"public",tag:"beta",registry}
  };
  fs.writeFileSync(path.join(stage,"package.json"),JSON.stringify(manifest,null,2)+"\n");
  fs.mkdirSync(path.join(stage,"bin"));
  for(const [name,target] of [["project-brain","cli/dist/index.js"],["project-brain-mcp","mcp-server/dist/cli.js"]]){
    fs.writeFileSync(path.join(stage,"bin",name+".cjs"),"#!/usr/bin/env node\nrequire("+JSON.stringify("../lib/"+target)+");\n",{mode:0o755});
  }
  for(const file of ["README.md","LICENSE","CHANGELOG.md"])fs.copyFileSync(path.join(root,file),path.join(stage,file));
  if(packageName!==rootManifest.releaseConfig.packageName){
    const readme=path.join(stage,"README.md");
    fs.writeFileSync(readme,fs.readFileSync(readme,"utf8").replaceAll(rootManifest.releaseConfig.packageName,packageName));
  }
  return manifest;
}
function normalizeRepository(repo){
  return String(typeof repo==="string"?repo:repo?.url||"").toLowerCase().replace(/^git\+/,"").replace(/^(?:https?:\/\/|ssh:\/\/git@|git@)/,"").replace("github.com:","github.com/").replace(/\.git$|\/$/g,"");
}
function registryPreflight(manifest){
  const who=run(npm,["whoami","--registry",registry],root,{encoding:"utf8",stdio:["ignore","pipe","inherit"]}).trim();
  if(!who)throw new Error("No authenticated npm account");
  console.log("Authenticated npm account: "+who);
  const r=spawnSync(npm,["view",manifest.name,"repository","versions","--json","--registry",registry,"--fetch-retries=0","--fetch-timeout=15000"],{cwd:root,encoding:"utf8",timeout:20000});
  if(r.error)throw r.error;
  let info;try{info=JSON.parse(r.stdout||"{}");}catch{throw new Error("Unable to verify registry metadata; aborting");}
  if(r.status!==0){
    // E404 can mean either unregistered or private/unavailable. Only npm's
    // actual authenticated publish can make the final authorization decision.
    if(info.error?.code!=="E404")throw new Error("Registry verification failed; aborting");
    console.log("No public package returned for "+manifest.name+"; ownership/availability still subject to npm.");
  }else{
    if(normalizeRepository(info.repository)!==expectedRepository)throw new Error("Existing package points to a different repository; aborting");
    if((Array.isArray(info.versions)?info.versions:[info.versions]).includes(manifest.version))throw new Error("Version already exists; choose a new version");
  }
}
async function smoke(temp,tarball,manifest){
  const fixture=path.join(temp,"smoke");fs.mkdirSync(fixture);
  fs.writeFileSync(path.join(fixture,"package.json"),JSON.stringify({name:"project-brain-release-smoke",version:"1.0.0",private:true}));
  run(npm,["install","--no-audit","--no-fund",tarball],fixture);
  run(npm,["audit","--omit=dev","--audit-level=high","--fetch-retries=1","--fetch-timeout=15000"],fixture);
  const installed=path.join(fixture,"node_modules",manifest.name);
  const cli=path.join(installed,"bin","project-brain.cjs");
  const mcp=path.join(installed,"bin","project-brain-mcp.cjs");
  const invoke=(...args)=>run(process.execPath,[cli,...args],fixture,{encoding:"utf8",stdio:["ignore","pipe","inherit"]}).trim();
  assert.equal(invoke("--version"),manifest.version);
  run("git",["init","-q"],fixture);
  fs.writeFileSync(path.join(fixture,".gitignore"),"node_modules/\n.project-brain/\nbrain.config.json\n");
  fs.writeFileSync(path.join(fixture,"service.ts"),"export function initialService() { return 1; }\n");
  invoke("init");
  assert.ok(fs.existsSync(path.join(fixture,".git/hooks/post-commit")));
  assert.match(invoke("status"),/current/);
  assert.ok(JSON.parse(invoke("find-existing","initialService")).some(x=>x.name==="initialService"));
  fs.writeFileSync(path.join(fixture,"service.ts"),"export function refreshedService() { return 2; }\n");
  invoke("sync");
  assert.ok(JSON.parse(invoke("find-existing","refreshedService")).some(x=>x.name==="refreshedService"));
  assert.ok(!JSON.parse(invoke("find-existing","initialService")).some(x=>x.name==="initialService"));
  const {Client}=require(path.join(fixture,"node_modules/@modelcontextprotocol/sdk/dist/cjs/client/index.js"));
  const {StdioClientTransport}=require(path.join(fixture,"node_modules/@modelcontextprotocol/sdk/dist/cjs/client/stdio.js"));
  const client=new Client({name:"release-smoke",version:manifest.version});
  const transport=new StdioClientTransport({command:process.execPath,args:[mcp],cwd:fixture,stderr:"pipe"});
  try{
    await client.connect(transport);
    const tools=await client.listTools();
    assert.ok(tools.tools.some(t=>t.name==="find_existing"));
    const result=await client.callTool({name:"find_existing",arguments:{query:"refreshedService"}});
    assert.equal(result.isError,false);
    assert.ok(JSON.parse(result.content[0].text).some(x=>x.name==="refreshedService"));
  }finally{await client.close();}
  console.log("Clean package CLI, initialization, update, source lookup and MCP smoke checks passed.");
}
async function main(){
  const args=parseArgs(process.argv.slice(2));
  if(rootManifest.releaseConfig.tag!=="beta"||!/-beta\.\d+$/.test(rootManifest.version))throw new Error("This release script only publishes explicitly versioned betas");
  run(npm,["test"]);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),"project-brain-release-"));
  try{
    const stage=path.join(temp,"package"),manifest=assemble(stage,args.name);
    if(args.publish)registryPreflight(manifest);
    const pack=JSON.parse(run(npm,["pack","--json","--pack-destination",temp],stage,{encoding:"utf8",stdio:["ignore","pipe","inherit"]}))[0];
    assert.ok(pack.files.every(f=>!/(?:^|\/)(?:node_modules|\.git|\.npmrc|\.env|\.project-brain)(?:\/|$)/.test(f.path)),"Unexpected private files in tarball");
    const tarball=path.join(temp,pack.filename);
    await smoke(temp,tarball,manifest);
    console.log("Validated "+manifest.name+"@"+manifest.version+" ("+pack.entryCount+" files)");
    if(args.publish){
      registryPreflight(manifest);
      run(npm,["publish",tarball,"--access","public","--tag","beta","--registry",registry]);
    }else console.log("Release check passed. Nothing published.");
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={parseArgs,assemble,normalizeRepository};
