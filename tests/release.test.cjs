const assert=require("node:assert/strict");
const {test}=require("node:test");
const {parseArgs,normalizeRepository}=require("../scripts/publish-npm.cjs");
test("release rejects accidental publication, ambiguous flags and occupied npm name",()=>{
  assert.equal(parseArgs(["--check"]).publish,false);
  assert.throws(()=>parseArgs(["--publish"]),/requires/);
  assert.throws(()=>parseArgs(["--publish","--confirm"]),/requires/);
  assert.throws(()=>parseArgs(["--check","--publish","--confirm","--name","@billybateman/project-brain"]),/requires/);
  assert.throws(()=>parseArgs(["--check","--name","project-brain"]),/occupied/);
  assert.throws(()=>parseArgs(["--latest"]),/Unknown/);
  assert.equal(parseArgs(["--check","--name","project-brain-ai"]).name,"project-brain-ai");
  assert.equal(normalizeRepository({url:"git+https://github.com/billybateman/project-brain.git"}),"github.com/billybateman/project-brain");
  assert.notEqual(normalizeRepository({url:"git+https://github.com/jcsoftdev/project-brain.git"}),"github.com/billybateman/project-brain");
});
