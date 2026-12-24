#!/usr/bin/env node
import { MCPServer } from "./index";
new MCPServer().serve().catch(error => { console.error(error); process.exitCode=1; });
