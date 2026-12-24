import fs from "fs-extra";
import path from "path";
import * as ts from "typescript";

export interface DbColumn {name:string;type:string;nullable:boolean;primaryKey:boolean;unique?:boolean;defaultValue?:string;}
export interface DbIndex {name:string;columns:string[];unique:boolean;}
export interface DbForeignKey {name?:string;columns:string[];targetTable:string;targetColumns:string[];}
export interface DbChange {file:string;operation:string;}
export interface DbTable {table:string;columns:DbColumn[];orm:string;indexes:DbIndex[];foreignKeys:DbForeignKey[];sources:string[];changes:DbChange[];}
export interface DbScanResult {tables:DbTable[];}
const id='(?:"(?:[^"]|"")+"|[A-Za-z_][A-Za-z0-9_$]*|'+ "'" + '[^'+"']+"+"'"+')';
const qualified=id+'(?:\\s*\\.\\s*'+id+')?';
const name=(text:string)=>text.trim().replace(/["'`]/g,"").replace(/\s*\.\s*/g,".").toLowerCase();
const list=(text:string)=>text.split(",").map(name).filter(Boolean);
const column=(name:string,type:string,nullable=true,primaryKey=false,unique=false):DbColumn=>({name,type,nullable:primaryKey?false:nullable,primaryKey,unique});
const table=(name:string,orm:string,file:string):DbTable=>({table:name,orm,columns:[],indexes:[],foreignKeys:[],sources:[file],changes:[{file,operation:"declare"}]});
function record(t:DbTable,file:string,operation:string){if(!t.sources.includes(file))t.sources.push(file);t.changes.push({file,operation});}
function upsert<T>(items:T[],value:T,key:(item:T)=>string){const i=items.findIndex(item=>key(item)===key(value));if(i<0)items.push(value);else items[i]=value;}
function addIndex(t:DbTable,i:DbIndex){upsert(t.indexes,i,x=>x.name);}
function addForeignKey(t:DbTable,f:DbForeignKey){if(f.columns.length&&f.columns.length===f.targetColumns.length)upsert(t.foreignKeys,f,x=>x.name||x.columns.join(",")+"->"+x.targetTable);}
function addColumn(t:DbTable,c:DbColumn){upsert(t.columns,c,x=>x.name);}

// Delimit common SQL DDL while respecting quotes, comments and dollar strings.
// Unsupported statements are ignored, never executed.
function splitSql(text:string,separator:string):string[]{
  const parts:string[]=[];let current="",depth=0,quote="",dollar="";
  for(let i=0;i<text.length;i++){
    const ch=text[i],next=text[i+1];
    if(dollar){if(text.startsWith(dollar,i)){current+=dollar;i+=dollar.length-1;dollar="";}else current+=ch;continue;}
    if(quote){current+=ch;if(ch===quote){if(next===quote){current+=next;i++;}else quote="";}continue;}
    if(ch==="-"&&next==="-"){while(i<text.length&&text[i]!=="\n")i++;current+=" ";continue;}
    if(ch==="/"&&next==="*"){let nesting=1;i+=2;while(i<text.length&&nesting){if(text.slice(i,i+2)==="/*"){nesting++;i+=2;}else if(text.slice(i,i+2)==="*/"){nesting--;i+=2;}else i++;}i--;current+=" ";continue;}
    if(ch==="$"){const tag=text.slice(i).match(/^\$(?:[A-Za-z_]\w*)?\$/)?.[0];if(tag){dollar=tag;current+=tag;i+=tag.length-1;continue;}}
    if(ch==="'"||ch==='"'||ch.charCodeAt(0)===96){quote=ch;current+=ch;continue;}
    if(ch==="(")depth++;
    if(ch===")")depth--;
    if(ch===separator&&depth===0){parts.push(current);current="";}else current+=ch;
  }
  parts.push(current);return parts;
}
function constraint(t:DbTable,definition:string):boolean{
  const named=definition.trim().match(new RegExp("^CONSTRAINT\\s+("+id+")\\s+([\\s\\S]+)$","i"));
  const body=named?named[2]:definition.trim(),key=named?name(named[1]):undefined;
  const pk=body.match(/^PRIMARY\s+KEY\s*\(([^)]+)\)/i);
  if(pk){for(const c of t.columns)if(list(pk[1]).includes(c.name)){c.primaryKey=true;c.nullable=false;}return true;}
  const unique=body.match(/^UNIQUE\s*\(([^)]+)\)/i);
  if(unique){const cols=list(unique[1]);addIndex(t,{name:key||t.table+"_"+cols.join("_")+"_unique",columns:cols,unique:true});if(cols.length===1){const c=t.columns.find(c=>c.name===cols[0]);if(c)c.unique=true;}return true;}
  const fk=body.match(new RegExp("^FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s+REFERENCES\\s+("+qualified+")\\s*\\(([^)]+)\\)","i"));
  if(fk){addForeignKey(t,{name:key,columns:list(fk[1]),targetTable:name(fk[2]),targetColumns:list(fk[3])});return true;}
  return /^(?:CONSTRAINT|CHECK|EXCLUDE|LIKE|FOREIGN|UNIQUE|PRIMARY)\b/i.test(definition.trim());
}
function sqlColumn(t:DbTable,definition:string):DbColumn|undefined{
  if(/^(?:CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK|EXCLUDE|LIKE)\b/i.test(definition.trim()))return;
  const m=definition.trim().match(new RegExp("^("+id+")\\s+(.+)$","is"));if(!m)return;
  const rest=m[2],type=rest.split(/\s+(?:NOT\s+NULL|NULL|DEFAULT|PRIMARY\s+KEY|UNIQUE|REFERENCES|CHECK|GENERATED|COLLATE|CONSTRAINT)\b/i)[0].trim();
  const c=column(name(m[1]),type,!/\bNOT\s+NULL\b/i.test(rest),/\bPRIMARY\s+KEY\b/i.test(rest),/\bUNIQUE\b/i.test(rest));
  const fk=rest.match(new RegExp("\\bREFERENCES\\s+("+qualified+")\\s*\\(([^)]+)\\)","i"));
  if(fk)addForeignKey(t,{columns:[c.name],targetTable:name(fk[1]),targetColumns:list(fk[2])});
  return c;
}
function parseSql(content:string,tables:Map<string,DbTable>,file:string,removed:Set<string>){
  for(const raw of splitSql(content,";")){
    const statement=raw.trim();
    const create=statement.match(new RegExp("^CREATE\\s+TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?("+qualified+")\\s*\\(([\\s\\S]*)\\)\\s*$","i"));
    if(create){
      const key=name(create[2]);if(create[1]&&tables.has(key))continue;
      const t=table(key,"raw-sql",file),defs=splitSql(create[3],",");
      t.changes[0].operation="create-table";
      for(const def of defs){const c=sqlColumn(t,def);if(c)addColumn(t,c);}
      for(const def of defs)constraint(t,def);
      tables.set(key,t);removed.delete(key);continue;
    }
    const idx=statement.match(new RegExp("^CREATE\\s+(UNIQUE\\s+)?INDEX\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?("+qualified+")\\s+ON\\s+("+qualified+")\\s*(?:USING\\s+\\w+\\s*)?\\(([^)]+)\\)","i"));
    if(idx){const t=tables.get(name(idx[3]));if(t){const cols=list(idx[4]);if(cols.every(c=>t.columns.some(x=>x.name===c))){addIndex(t,{name:name(idx[2]),columns:cols,unique:Boolean(idx[1])});record(t,file,"create-index");}}continue;}
    const dropIndex=statement.match(new RegExp("^DROP\\s+INDEX\\s+(?:IF\\s+EXISTS\\s+)?("+qualified+")","i"));
    if(dropIndex){for(const t of tables.values()){const old=t.indexes.length;t.indexes=t.indexes.filter(i=>i.name!==name(dropIndex[1]));if(old!==t.indexes.length)record(t,file,"drop-index");}continue;}
    const alter=statement.match(new RegExp("^ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?("+qualified+")\\s+([\\s\\S]+)$","i"));
    if(alter){
      const key=name(alter[1]),t=tables.get(key);if(!t)continue;
      for(const rawAction of splitSql(alter[2],",")){
        const action=rawAction.trim();
        const add=action.match(/^ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?([\s\S]+)$/i);
        if(add){if(constraint(t,add[1])){record(t,file,"add-constraint");continue;}const c=sqlColumn(t,add[1]);if(c&&!t.columns.some(x=>x.name===c.name)){addColumn(t,c);record(t,file,"add-column");}continue;}
        const drop=action.match(new RegExp("^DROP\\s+COLUMN\\s+(?:IF\\s+EXISTS\\s+)?("+id+")","i"));
        if(drop){const n=name(drop[1]);t.columns=t.columns.filter(c=>c.name!==n);t.indexes=t.indexes.filter(i=>!i.columns.includes(n));t.foreignKeys=t.foreignKeys.filter(f=>!f.columns.includes(n));for(const other of tables.values())other.foreignKeys=other.foreignKeys.filter(f=>f.targetTable!==key||!f.targetColumns.includes(n));record(t,file,"drop-column");continue;}
        const dropConstraint=action.match(new RegExp("^DROP\\s+CONSTRAINT\\s+(?:IF\\s+EXISTS\\s+)?("+id+")","i"));
        if(dropConstraint){const n=name(dropConstraint[1]);t.foreignKeys=t.foreignKeys.filter(f=>f.name!==n);t.indexes=t.indexes.filter(i=>i.name!==n);record(t,file,"drop-constraint");continue;}
        const rename=action.match(new RegExp("^RENAME\\s+COLUMN\\s+("+id+")\\s+TO\\s+("+id+")","i"));
        if(rename){const old=name(rename[1]),n=name(rename[2]),c=t.columns.find(x=>x.name===old);if(c){c.name=n;for(const i of t.indexes)i.columns=i.columns.map(x=>x===old?n:x);for(const f of t.foreignKeys)f.columns=f.columns.map(x=>x===old?n:x);for(const other of tables.values())for(const f of other.foreignKeys)if(f.targetTable===key)f.targetColumns=f.targetColumns.map(x=>x===old?n:x);record(t,file,"rename-column");}continue;}
        const renameTable=action.match(new RegExp("^RENAME\\s+TO\\s+("+id+")","i"));
        if(renameTable){const n=(key.includes(".")?key.slice(0,key.lastIndexOf(".")+1):"")+name(renameTable[1]);tables.delete(key);removed.add(key);removed.delete(n);t.table=n;tables.set(n,t);for(const other of tables.values())for(const f of other.foreignKeys)if(f.targetTable===key)f.targetTable=n;record(t,file,"rename-table");continue;}
        const change=action.match(new RegExp("^ALTER\\s+(?:COLUMN\\s+)?("+id+")\\s+(.+)$","is"));
        if(change){const c=t.columns.find(x=>x.name===name(change[1]));if(!c)continue;const op=change[2];if(/^SET\s+NOT\s+NULL$/i.test(op))c.nullable=false;else if(/^DROP\s+NOT\s+NULL$/i.test(op))c.nullable=true;else if(/^TYPE\s+/i.test(op))c.type=op.replace(/^TYPE\s+/i,"").split(/\s+USING\s+/i)[0];else continue;record(t,file,"alter-column");}
      }
      continue;
    }
    const drop=statement.match(new RegExp("^DROP\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?("+qualified+")","i"));
    if(drop){const key=name(drop[1]);tables.delete(key);removed.add(key);for(const t of tables.values())t.foreignKeys=t.foreignKeys.filter(f=>f.targetTable!==key);}
  }
}

function parsePrisma(content:string,tables:Map<string,DbTable>,file:string){
  const models=[...content.matchAll(/^\s*model\s+(\w+)\s*\{([^}]+)\}/gm)];
  const names=new Map(models.map(m=>[m[1],name(m[2].match(/@@map\(\s*"([^"]+)"/)?.[1]||m[1])]));
  const physical=new Map<string,Map<string,string>>();
  for(const m of models){
    const t=table(names.get(m[1])!,"prisma",file),fields=new Map<string,string>();physical.set(m[1],fields);
    for(const line of m[2].split("\n").map(l=>l.replace(/\/\/.*$/,"").trim())){
      const field=line.match(/^(\w+)\s+(\w+)([?\[\]]*)\s*(.*)$/);if(!field||names.has(field[2]))continue;
      const [,logical,type,mods,attrs]=field,n=name(attrs.match(/@map\(\s*"([^"]+)"/)?.[1]||logical);fields.set(logical,n);
      addColumn(t,column(n,type+ (mods==="[]"?"[]":""),mods==="?",/\B@id\b/.test(attrs),/\B@unique\b/.test(attrs)));
    }
    for(const m2 of m[2].matchAll(/@@(id|unique|index)\(\s*\[([^\]]+)\]/g)){
      const cols=m2[2].split(",").map(n=>fields.get(n.trim())||name(n));
      if(m2[1]==="id"){for(const c of t.columns)if(cols.includes(c.name)){c.nullable=false;c.primaryKey=true;}}
      else addIndex(t,{name:t.table+"_"+cols.join("_")+"_"+m2[1],columns:cols,unique:m2[1]==="unique"});
    }
    tables.set(t.table,t);
  }
  for(const m of models){
    const t=tables.get(names.get(m[1])!)!;
    for(const line of m[2].split("\n")){
      const field=line.trim().match(/^\w+\s+(\w+)[?\[\]]*\s+.*@relation\((.*)\)/);if(!field||!names.has(field[1]))continue;
      const source=field[2].match(/fields:\s*\[([^\]]+)\]/),target=field[2].match(/references:\s*\[([^\]]+)\]/);
      if(source&&target)addForeignKey(t,{columns:source[1].split(",").map(s=>physical.get(m[1])?.get(s.trim())||name(s)),targetTable:names.get(field[1])!,targetColumns:target[1].split(",").map(s=>physical.get(field[1])?.get(s.trim())||name(s))});
    }
  }
}
function string(node:ts.Node|undefined):string|undefined{return node&&ts.isStringLiteralLike(node)?node.text:undefined;}
function callName(node:ts.CallExpression):string{return ts.isIdentifier(node.expression)?node.expression.text:ts.isPropertyAccessExpression(node.expression)?node.expression.name.text:"";}
function chain(node:ts.Expression):ts.CallExpression[]{return ts.isCallExpression(node)?[...(ts.isPropertyAccessExpression(node.expression)?chain(node.expression.expression):[]),node]:[];}
function propertyName(node:ts.PropertyName|undefined){return node&&(ts.isIdentifier(node)||ts.isStringLiteral(node))?node.text:undefined;}
function parseTs(content:string,tables:Map<string,DbTable>,file:string){
  const source=ts.createSourceFile(file,content,ts.ScriptTarget.Latest,true);
  const drizzle=new Map<string,DbTable>(),pending:{table:DbTable;column:string;target:string;field:string}[]=[];
  function visit(node:ts.Node){
    if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.initializer&&ts.isCallExpression(node.initializer)){
      const call=node.initializer,builder=callName(call),tableName=string(call.arguments[0]),shape=call.arguments[1];
      if(["pgTable","mysqlTable","sqliteTable"].includes(builder)&&tableName&&shape&&ts.isObjectLiteralExpression(shape)){
        const t=table(name(tableName),"drizzle",file);drizzle.set(node.name.text,t);tables.set(t.table,t);
        for(const prop of shape.properties)if(ts.isPropertyAssignment(prop)){
          const logical=propertyName(prop.name),calls=chain(prop.initializer);if(!logical||!calls.length)continue;
          const first=calls[0],n=string(first.arguments[0])||logical,methods=calls.map(callName);
          addColumn(t,column(name(n),callName(first),!methods.includes("notNull"),methods.includes("primaryKey"),methods.includes("unique")));
          const refs=calls.find(c=>callName(c)==="references")?.arguments[0];
          if(refs&&ts.isArrowFunction(refs)&&ts.isPropertyAccessExpression(refs.body)&&ts.isIdentifier(refs.body.expression))pending.push({table:t,column:name(n),target:refs.body.expression.text,field:refs.body.name.text});
          // Keep a logical-to-physical column map for mapped foreign keys.
          logicalColumns.set(t.table+"."+logical,name(n));
        }
      }
    }
    if(ts.isClassDeclaration(node)&&node.name){
      const decorators=ts.getDecorators(node)||[];
      const entity=decorators.map(d=>d.expression).find(e=>ts.isCallExpression(e)&&callName(e)==="Entity");
      if(entity&&ts.isCallExpression(entity)){
        const t=table(name(string(entity.arguments[0])||node.name.text),"typeorm",file);
        for(const member of node.members)if(ts.isPropertyDeclaration(member)){
          const logical=propertyName(member.name);if(!logical)continue;
          const dec=(ts.getDecorators(member)||[]).map(d=>d.expression).find(e=>ts.isCallExpression(e)&&["Column","PrimaryColumn","PrimaryGeneratedColumn","CreateDateColumn","UpdateDateColumn","DeleteDateColumn"].includes(callName(e)));
          if(!dec||!ts.isCallExpression(dec))continue;
          const opts=dec.arguments.find(ts.isObjectLiteralExpression);
          const option=(key:string)=>opts?.properties.find(p=>ts.isPropertyAssignment(p)&&propertyName(p.name)===key) as ts.PropertyAssignment|undefined;
          addColumn(t,column(name(string(option("name")?.initializer)||logical),string(option("type")?.initializer)||string(dec.arguments[0])||member.type?.getText(source)||"unknown",option("nullable")?.initializer.kind===ts.SyntaxKind.TrueKeyword,callName(dec).startsWith("Primary"),option("unique")?.initializer.kind===ts.SyntaxKind.TrueKeyword));
        }
        tables.set(t.table,t);
      }
    }
    if(ts.isCallExpression(node)&&["createTable","createTableIfNotExists"].includes(callName(node))&&ts.isPropertyAccessExpression(node.expression)&&node.expression.expression.getText(source).endsWith(".schema")){
      const n=string(node.arguments[0]),callback=node.arguments[1];
      if(n&&callback&&(ts.isArrowFunction(callback)||ts.isFunctionExpression(callback))&&callback.parameters.length&&ts.isIdentifier(callback.parameters[0].name)){
        const parameter=callback.parameters[0].name.text,t=table(name(n),"knex",file);
        const visitColumn=(child:ts.Node)=>{
          if(ts.isExpressionStatement(child)){const calls=chain(child.expression),first=calls[0];if(first&&ts.isPropertyAccessExpression(first.expression)&&first.expression.expression.getText(source)===parameter){
            const type=callName(first),logical=string(first.arguments[0]),methods=calls.map(callName);
            if(logical&&["string","text","integer","bigInteger","increments","bigIncrements","uuid","boolean","decimal","float","date","dateTime","timestamp","json","jsonb","enum","specificType","binary"].includes(type)){
              addColumn(t,column(name(logical),type,!methods.includes("notNullable"),methods.includes("primary")||/increments/i.test(type),methods.includes("unique")));
              const refs=calls.find(c=>callName(c)==="references"),inTable=calls.find(c=>callName(c)==="inTable"),ref=string(refs?.arguments[0]),target=string(inTable?.arguments[0]);
              if(ref&&target)addForeignKey(t,{columns:[name(logical)],targetTable:name(target),targetColumns:[name(ref)]});
              else if(ref?.includes(".")){const dot=ref.lastIndexOf(".");addForeignKey(t,{columns:[name(logical)],targetTable:name(ref.slice(0,dot)),targetColumns:[name(ref.slice(dot+1))]});}
            }
          }}
          ts.forEachChild(child,visitColumn);
        };
        visitColumn(callback.body);tables.set(t.table,t);
      }
    }
    ts.forEachChild(node,visit);
  }
  const logicalColumns=new Map<string,string>();visit(source);
  for(const f of pending){const target=drizzle.get(f.target);if(target){const targetColumn=logicalColumns.get(target.table+"."+f.field);if(targetColumn)addForeignKey(f.table,{columns:[f.column],targetTable:target.table,targetColumns:[targetColumn]});}}
}
function parseLaravel(content:string,tables:Map<string,DbTable>,file:string){
  for(const match of content.matchAll(/Schema::create\s*\(\s*['"]([^'"]+)['"]\s*,\s*function\s*\([^$]*\$(\w+)\s*\)\s*\{([\s\S]*?)\}\s*\)/g)){
    const t=table(name(match[1]),"eloquent",file);
    for(const stmt of match[3].split(";")){
      const m=stmt.trim().match(/^\$(\w+)->(\w+)\s*\(\s*(?:['"]([^'"]+)['"])?[^)]*\)([\s\S]*)$/);if(!m||m[1]!==match[2])continue;
      const [, ,type,field,attrs]=m;
      if(type==="timestamps"){addColumn(t,column("created_at","timestamp"));addColumn(t,column("updated_at","timestamp"));continue;}
      if(!field&&type!=="id")continue;
      if(!["id","string","text","integer","bigInteger","unsignedBigInteger","foreignId","uuid","boolean","decimal","date","dateTime","timestamp","json","jsonb","float","double","enum"].includes(type))continue;
      const n=name(field||"id");addColumn(t,column(n,type,/->nullable\s*\(/.test(attrs),type==="id",/->unique\s*\(/.test(attrs)));
      const target=attrs.match(/->constrained\s*\(\s*['"]([^'"]+)['"](?:\s*,\s*['"]([^'"]+)['"])?/);
      if(target)addForeignKey(t,{columns:[n],targetTable:name(target[1]),targetColumns:[name(target[2]||"id")]});
    }
    tables.set(t.table,t);
  }
}

export class DbScanner {
  async scan(projectRoot:string,files:string[]):Promise<DbScanResult>{
    const sql=new Map<string,DbTable>(),orm=new Map<string,DbTable>(),removed=new Set<string>();
    for(const f of [...files].sort()){
      const ext=path.extname(f).toLowerCase();if(![".prisma",".sql",".ts",".tsx",".mts",".cts",".js",".jsx",".mjs",".cjs",".php"].includes(ext))continue;
      const relative=path.relative(projectRoot,f).split(path.sep).join("/");
      // Never replay conventional rollback files as forward migrations.
      if(/(?:^|\/)(?:down|rollback)(?:\/|\.sql$)|(?:[._-]down|[._-]rollback)\.sql$/i.test(relative))continue;
      const content=await fs.readFile(f,"utf8");
      if(ext===".sql")parseSql(content,sql,relative,removed);
      else if(ext===".prisma")parsePrisma(content,orm,relative);
      else if(ext===".php")parseLaravel(content,orm,relative);
      else if(/(?:pgTable|mysqlTable|sqliteTable|@Entity|createTable)/.test(content))parseTs(content,orm,relative);
    }
    // SQL takes precedence for matching physical names, so an ORM declaration
    // cannot overwrite migrated DDL. Preserve declaration provenance separately.
    for(const [key,value] of orm){if(removed.has(key))continue;const existing=sql.get(key);if(existing){existing.sources=[...new Set([...existing.sources,...value.sources])];existing.changes.push(...value.changes);}else sql.set(key,value);}
    return {tables:[...sql.values()].sort((a,b)=>a.table.localeCompare(b.table))};
  }
}
export const dbScanner=new DbScanner();
