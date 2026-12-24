// Compatibility entry point: use npm run release -- --check instead.
import {execFileSync} from "node:child_process";
import path from "node:path";
execFileSync(process.execPath,[path.join(__dirname,"publish-npm.cjs"),...process.argv.slice(2)],{stdio:"inherit"});
