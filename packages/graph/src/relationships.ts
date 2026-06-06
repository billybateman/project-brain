import { RouteNode, ApiNode, DatabaseNode, ProjectFile } from "@project-brain/types";

/**
 * Build relationship map between routes, pages, APIs, controllers, services, and database tables.
 */
export function buildRelationshipMap(
  routes: RouteNode[],
  apis: ApiNode[],
  database: DatabaseNode[],
  files: Record<string, ProjectFile>
): Map<string, string[]> {
  const relationships = new Map<string, string[]>();

  for (const route of routes) {
    const related: string[] = [];
    
    if (route.page && files[route.page]) {
      related.push(route.page);
    }
    
    for (const apiId of route.apis) {
      related.push(apiId);
    }
    
    relationships.set(route.id, related);
  }

  for (const api of apis) {
    const related: string[] = [];
    
    if (api.controller) {
      related.push(api.controller);
    }
    
    relationships.set(api.id, related);
  }

  return relationships;
}

/**
 * Extract specific relationship types.
 */
export function extractRouteToApi(
  routes: RouteNode[],
  apis: ApiNode[]
): { from: string; to: string; type: string }[] {
  const relationships: { from: string; to: string; type: string }[] = [];

  for (const route of routes) {
    for (const apiId of route.apis) {
      relationships.push({ from: route.id, to: apiId, type: "references" });
    }
  }

  return relationships;
}

/**
 * Extract API to controller relationships.
 */
export function extractApiToController(
  apis: ApiNode[]
): { from: string; to: string; type: string }[] {
  const relationships: { from: string; to: string; type: string }[] = [];

  for (const api of apis) {
    if (api.controller) {
      relationships.push({ from: api.id, to: api.controller, type: "implements" });
    }
  }

  return relationships;
}
