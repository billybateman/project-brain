import { KnowledgeGraph } from "@project-brain/types";

export function buildRoutePageRelationships(graph: any): { from: string; to: string; type: string }[] {
  const rels: { from: string; to: string; type: string }[] = [];
  for (const r of graph.routes || []) {
    if (r.page) rels.push({ from: `route:${r.route}`, to: `page:${r.page}`, type: "contains" });
    if (r.component) rels.push({ from: `route:${r.route}`, to: `component:${r.component}`, type: "uses" });
    if (r.controller) rels.push({ from: `route:${r.route}`, to: `controller:${r.controller}`, type: "implements" });
  }
  return rels;
}

export function buildApiRelationships(graph: any): { from: string; to: string; type: string }[] {
  const rels: { from: string; to: string; type: string }[] = [];
  for (const api of graph.apis || []) {
    if (api.controller) rels.push({ from: `api:${api.endpoint}`, to: `controller:${api.controller}`, type: "implements" });
    if (api.service) rels.push({ from: `api:${api.endpoint}`, to: `service:${api.service}`, type: "calls" });
  }
  return rels;
}

export function buildDatabaseRelationships(graph: any): { from: string; to: string; type: string }[] {
  const rels: { from: string; to: string; type: string }[] = [];
  const routePaths = (graph.routes || []).map((r: any) => r.route.toLowerCase());
  for (const table of graph.database || []) {
    for (const route of routePaths) {
      if (route.includes(table.name.toLowerCase())) rels.push({ from: `route:${route}`, to: `table:${table.name}`, type: "references" });
    }
    for (const rel of table.relationships || []) {
      rels.push({ from: `table:${table.name}`, to: `table:${rel.targetTable}`, type: rel.type });
    }
  }
  return rels;
}

export function buildFeatureRelationships(graph: any): { from: string; to: string; type: string }[] {
  const rels: { from: string; to: string; type: string }[] = [];
  for (const feature of graph.features || []) {
    for (const route of feature.routes) rels.push({ from: `feature:${feature.name}`, to: `route:${route}`, type: "contains" });
    for (const api of feature.apis) rels.push({ from: `feature:${feature.name}`, to: `api:${api}`, type: "contains" });
    for (const table of feature.tables) rels.push({ from: `feature:${feature.name}`, to: `table:${table}`, type: "uses" });
    for (const comp of feature.components) rels.push({ from: `feature:${feature.name}`, to: `component:${comp}`, type: "contains" });
  }
  return rels;
}

export function buildAllRelationships(graph: KnowledgeGraph): any[] {
  return [
    ...buildRoutePageRelationships(graph),
    ...buildApiRelationships(graph),
    ...buildDatabaseRelationships(graph),
    ...buildFeatureRelationships(graph),
  ];
}
