import { IndexedSymbol, KnowledgeGraph } from "@project-brain/types";

const stop=new Set("a an the to of in on for and or with is are be it this that please how can i we you my our should would could need want create add new build implement make modify change update edit alter delete remove read get fetch find show list fix bug issue broken error resolve refactor rename reorganize restructure existing implementation code file files".split(" "));
export function terms(value:string):string[] {
  return [...new Set(value.replace(/([A-Z])([A-Z][a-z])/g,"$1 $2").replace(/([a-z0-9])([A-Z])/g,"$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(t=>t.length>1&&!stop.has(t)))];
}
const compact=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,"");
function overlap(query:string[],text:string):number {
  const words=new Set(terms(text));
  return query.reduce((score,t)=>score+(words.has(t)?1:0),0);
}
export interface SymbolMatch extends IndexedSymbol {file:string;score:number;matchedTerms:string[];}
export interface FileEvidence {file:string;score:number;reasons:string[];}
export function findExisting(graph:KnowledgeGraph,query:string,limit=20):SymbolMatch[] {
  const tokens=terms(query);
  const exact=compact(query.trim());
  if(!tokens.length&&!exact) return [];
  const matches:SymbolMatch[]=[];
  for(const [file,info] of Object.entries(graph.files||{})) for(const symbol of info.symbols||[]) {
    const words=new Set(terms(symbol.name));
    const matchedTerms=tokens.filter(t=>words.has(t));
    const isExact=exact===compact(symbol.name)||exact===compact(symbol.name.split(".").pop()||"");
    if(!isExact&&!matchedTerms.length) continue;
    const coverage=matchedTerms.length/Math.max(1,tokens.length);
    const precision=matchedTerms.length/Math.max(1,words.size);
    const score=Math.round((isExact?100:0)+coverage*40+precision*20+(symbol.exported?3:0));
    matches.push({...symbol,file,score,matchedTerms});
  }
  return matches.sort((a,b)=>b.score-a.score||a.file.localeCompare(b.file)||a.line-b.line||a.name.localeCompare(b.name)).slice(0,Math.max(0,Math.min(100,limit)));
}
export function matchTables(graph:KnowledgeGraph,query:string){
  const tokens=terms(query);
  return (graph.database||[]).map(table=>({table,score:overlap(tokens,table.table)*30+Math.max(0,...table.columns.map(c=>overlap(tokens,c.name)*5))}))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.table.table.localeCompare(b.table.table)).slice(0,10).map(x=>x.table);
}
export function rankFiles(graph:KnowledgeGraph,query:string,featureFiles:string[]=[]):FileEvidence[] {
  const tokens=terms(query);
  const featureSet=new Set(featureFiles);
  const matches=findExisting(graph,query,100);
  const best=new Map<string,SymbolMatch>();
  for(const match of matches) if(!best.has(match.file)) best.set(match.file,match);
  const endpointScores=new Map<string,number>();
  for(const item of [...(graph.routes||[]),...(graph.apis||[])]) {
    const endpoint="route" in item?item.route:item.endpoint;
    const score=overlap(tokens,endpoint);
    if(score) endpointScores.set(item.path,Math.max(score,endpointScores.get(item.path)||0));
  }
  const dbEvidence=new Map<string,Set<string>>();
  for(const table of matchTables(graph,query)){
    for(const file of [...(table.sources||[]),...(table.referencedBy||[]).map(r=>r.file)]){
      const names=dbEvidence.get(file)||new Set<string>();names.add(table.table);dbEvidence.set(file,names);
    }
  }
  const results:FileEvidence[]=[];
  for(const [file,info] of Object.entries(graph.files||{})) {
    let score=0;const reasons:string[]=[];
    const exact=file.toLowerCase()===query.trim().toLowerCase();
    if(exact){score+=200;reasons.push("Exact file path");}
    const pathMatch=overlap(tokens,file);
    if(pathMatch){score+=pathMatch*12;reasons.push("Path matches "+pathMatch+" query term(s)");}
    const match=best.get(file);
    if(match){score+=match.score;reasons.push("Symbol: "+match.name+" (line "+match.line+")");}
    const exports=(info.exports||[]).reduce((n,name)=>Math.max(n,overlap(tokens,name)),0);
    if(exports&&!match){score+=exports*10;reasons.push("Matching export");}
    const endpoint=endpointScores.get(file)||0;
    if(endpoint){score+=endpoint*18;reasons.push("Matching route or API");}
    if(dbEvidence.has(file)){score+=20;reasons.push("Schema or table-reference candidate: "+[...dbEvidence.get(file)!].join(", "));}
    if(featureSet.has(file)){score+=5;reasons.push("Matched feature");}
    if(score) results.push({file,score,reasons});
  }
  return results.sort((a,b)=>b.score-a.score||a.file.localeCompare(b.file));
}
export interface ImpactEntry {file:string;depth:number;via:string;}
export function analyzeImpact(graph:KnowledgeGraph,target:string,maxDepth=5) {
  const files=graph.files||{};
  const requestedTable=target.startsWith("table:")?target.slice(6).toLowerCase():undefined;
  const tables=graph.database||[];
  const matchingTable=requestedTable?tables.find(t=>t.table===requestedTable):undefined;
  const impactedTables=new Set<string>();
  if(matchingTable){
    impactedTables.add(matchingTable.table);
    let frontier=[matchingTable.table];
    for(let depth=0;depth<Math.min(20,maxDepth)&&frontier.length;depth++){
      const next=tables.filter(t=>!impactedTables.has(t.table)&&(t.foreignKeys||[]).some(f=>frontier.includes(f.targetTable))).map(t=>t.table);
      next.forEach(t=>impactedTables.add(t));frontier=next;
    }
  }
  const databaseImpact=matchingTable?{table:matchingTable.table,referencingTables:[...impactedTables].filter(t=>t!==matchingTable.table).sort(),
    sourceFiles:[...new Set(tables.filter(t=>impactedTables.has(t.table)).flatMap(t=>t.sources||[]))].sort(),
    referenceCandidates:tables.filter(t=>impactedTables.has(t.table)).flatMap(t=>(t.referencedBy||[]).map(ref=>({...ref,table:t.table})))
  }:undefined;
  const targets=requestedTable?[...new Set([...(databaseImpact?.sourceFiles||[]),...(databaseImpact?.referenceCandidates||[]).map(r=>r.file)].filter(f=>Object.prototype.hasOwnProperty.call(files,f)))].sort():
    Object.prototype.hasOwnProperty.call(files,target)?[target]:
    [...new Set(findExisting(graph,target,100).filter(s=>compact(s.name)===compact(target)||compact(s.name.split(".").pop()||"")===compact(target)).map(s=>s.file))].sort();
  const forward=new Map<string,string[]>(),reverse=new Map<string,string[]>();
  for(const file of Object.keys(files).sort()){
    const imports=[...new Set((files[file].imports||[]).filter(dep=>Object.prototype.hasOwnProperty.call(files,dep)))].sort();
    forward.set(file,imports);
    for(const dep of imports) {if(!reverse.has(dep))reverse.set(dep,[]);reverse.get(dep)!.push(file);}
  }
  const walk=(edges:Map<string,string[]>)=>{
    const visited=new Set(targets),queue=targets.map(file=>({file,depth:0,via:""})),result:ImpactEntry[]=[];
    const bound=Math.max(0,Math.min(20,Math.floor(maxDepth)));
    for(let i=0;i<queue.length;i++){
      const parent=queue[i];
      if(parent.depth>=bound) continue;
      for(const file of edges.get(parent.file)||[]) if(!visited.has(file)){
        visited.add(file);const entry={file,depth:parent.depth+1,via:parent.file};queue.push(entry);result.push(entry);
      }
    }
    return result;
  };
  const dependents=walk(reverse),dependencies=walk(forward);
  const affected=new Set([...targets,...dependents.map(x=>x.file)]);
  return {target,targets,dependents,dependencies,...(requestedTable?{databaseImpact:databaseImpact||null}:{}),tests:[...affected].filter(file=>files[file].type==="test"||/\.(?:test|spec)\.[^.]+$/.test(file)).sort(),routes:(graph.routes||[]).filter(r=>affected.has(r.path)),apis:(graph.apis||[]).filter(a=>affected.has(a.path)),maxDepth,scope:"static indexed file imports and table-reference candidates; not runtime call analysis"};
}
