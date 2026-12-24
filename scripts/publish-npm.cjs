"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = __importDefault(require("node:fs"));
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
const node_child_process_1 = require("node:child_process");
const root = node_path_1.default.resolve(__dirname, "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
function run(args, cwd = root) {
    (0, node_child_process_1.execFileSync)(npm, args, { cwd, stdio: "inherit" });
}
function main() {
    const args = process.argv.slice(2);
    const publish = args.includes("--publish");
    if (publish && !args.includes("--confirm"))
        throw new Error("Publishing requires --publish --confirm");
    const dirs = node_fs_1.default.readdirSync(node_path_1.default.join(root, "packages")).map(name => node_path_1.default.join(root, "packages", name)).filter(dir => node_fs_1.default.existsSync(node_path_1.default.join(dir, "package.json")));
    const packages = new Map(dirs.map(dir => {
        const manifest = JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(dir, "package.json"), "utf8"));
        return [manifest.name, { dir, manifest }];
    }));
    const sorted = [], visiting = new Set();
    function visit(name) {
        if (sorted.includes(name))
            return;
        if (visiting.has(name))
            throw new Error("Cyclic workspace dependencies: " + name);
        const pkg = packages.get(name);
        if (!pkg)
            throw new Error("Missing workspace: " + name);
        visiting.add(name);
        for (const [dep, version] of Object.entries(pkg.manifest.dependencies || {}))
            if (packages.has(dep)) {
                if (version !== packages.get(dep).manifest.version)
                    throw new Error("Version mismatch: " + name + " -> " + dep);
                visit(dep);
            }
        visiting.delete(name);
        sorted.push(name);
    }
    for (const name of packages.keys())
        visit(name);
    run(["test"]);
    const temp = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), "project-brain-release-"));
    try {
        const tarballs = [];
        for (const name of sorted) {
            const { dir, manifest } = packages.get(name);
            if (!manifest.version || !manifest.main || !node_fs_1.default.existsSync(node_path_1.default.join(dir, manifest.main)))
                throw new Error("Missing package entry: " + name);
            for (const bin of Object.values(manifest.bin || {}))
                if (!node_fs_1.default.existsSync(node_path_1.default.join(dir, bin)))
                    throw new Error("Missing executable: " + name);
            const result = JSON.parse((0, node_child_process_1.execFileSync)(npm, ["pack", "--json", "--pack-destination", temp], { cwd: dir, encoding: "utf8" }));
            tarballs.push(node_path_1.default.join(temp, result[0].filename));
        }
        const fixture = node_path_1.default.join(temp, "smoke");
        node_fs_1.default.mkdirSync(fixture);
        node_fs_1.default.writeFileSync(node_path_1.default.join(fixture, "package.json"), JSON.stringify({ name: "project-brain-release-smoke", version: "1.0.0", private: true }));
        run(["install", "--no-audit", "--no-fund", ...tarballs], fixture);
        (0, node_child_process_1.execFileSync)(process.execPath, [node_path_1.default.join(fixture, "node_modules/project-brain/bin/project-brain.js"), "--help"], { cwd: fixture, stdio: "inherit" });
        (0, node_child_process_1.execFileSync)(process.execPath, [node_path_1.default.join(fixture, "node_modules/project-brain/bin/project-brain.js"), "scan"], { cwd: fixture, stdio: "inherit" });
        if (publish)
            for (const tarball of tarballs)
                run(["publish", tarball, "--access", "public"]);
        else
            console.log("Release check passed. Nothing published.");
    }
    finally {
        node_fs_1.default.rmSync(temp, { recursive: true, force: true });
    }
}
try {
    main();
}
catch (error) {
    console.error(error);
    process.exitCode = 1;
}
