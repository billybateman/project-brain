export function resolveRelatedFiles(files: string[], graph: any): string[] {
  const related = new Set<string>();
  const fileMap = new Map(Object.entries(graph.files || {}));
  const importGraph = new Map<string, Set<string>>();

  for (const [f] of fileMap) typeof f === "string" && importGraph.set(f, new Set());

  for (const [filePath, fileData] of Object.entries(graph.files || {})) {
    const imports = (fileData as any).imports || [];
    if (importGraph.has(filePath)) {
      imports.forEach((imp: string) => { if (fileMap.has(imp)) { importGraph.get(filePath)!.add(imp); importGraph.get(imp)!.add(filePath); } });
    }
  }

  const visited = new Set<string>();
  function dfs(filePath: string, depth = 0, maxDepth = 3): void {
    if (depth > maxDepth || visited.has(filePath)) return;
    visited.add(filePath);
    const deps = importGraph.get(filePath);
    if (deps) for (const dep of deps) { related.add(dep); dfs(dep, depth + 1, maxDepth); }
  }

  for (const f of files) { dfs(f); related.add(f); }
  return Array.from(related);
}

export function resolveRoutesForFiles(files: string[], graph: any): any[] {
  return graph.routes?.filter((r: any) => files.some(f => r.file?.includes(f) || f.includes(r.file || ""))) || [];
}

export function resolveApisForFiles(files: string[], graph: any): any[] {
  const result: any[] = [];
  for (const f of files) {
    const apis = graph.apis?.filter((a: any) => a.controller?.toLowerCase().includes(f.split("/").pop()?.replace(/\.[^.]+$/, "").toLowerCase() || ""));
    if (apis) result.push(...apis);
  }
  return result;
}

export function resolveTablesForRoutes(routes: any[], graph: any): string[] {
  const tableSet = new Set<string>();
  const routePaths = routes.map(r => r.route.toLowerCase());
  for (const table of graph.database) {
    for (const route of routePaths) {
      if (route.includes(table.name.toLowerCase()) || table.name.toLowerCase().includes(route.split("/").pop() || "")) {
        tableSet.add(table.name);
      }
    }
  }
  return Array.from(tableSet);
}

export function resolveTestsForFiles(files: string[], graph: any): any[] {
  return graph.tests?.filter((t: any) => files.some(f => t.file?.includes(f.split("/").pop()?.replace(/\.[^.]+$/, "") || "") || f.includes(t.file || ""))) || [];
}
