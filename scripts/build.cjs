const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname,"..");
const packages = fs.readdirSync(path.join(root,"packages")).filter(name=>fs.existsSync(path.join(root,"packages",name,"package.json")));
fs.rmSync(path.join(root,"dist"),{recursive:true,force:true});
for(const name of packages) fs.rmSync(path.join(root,"packages",name,"dist"),{recursive:true,force:true});
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"-p","tsconfig.build.json"],{cwd:root,stdio:"inherit"});
for(const name of packages) {
  const from = path.join(root,"dist",name,"src");
  if(!fs.existsSync(from)) throw new Error("Missing output: "+from);
  fs.cpSync(from,path.join(root,"packages",name,"dist"),{recursive:true});
}
