import { KnowledgeGraph, ProjectFile, RouteNode, ApiNode, DatabaseNode } from "@project-brain/types";
import { Logger } from "@project-brain/shared";

/**
 * Resolve all related files for a given file by following import chains.
 */
export function resolveRelatedFiles(
  filepath: string,
  graph: KnowledgeGraph,
  maxDepth = 3
): string[] {
  const related = new Set<string>();
  const visited = new Set<string>();

  const traverse = (currentPath: string, depth: number) => {
    if (depth > maxDepth || visited.has(currentPath)) {
      return;
    }

    visited.add(currentPath);
    const file = graph.files?.[currentPath];
    
    if (file && file.imports) {
      for (const imp of file.imports) {
        related.add(imp);
        traverse(imp, depth + 1);
      }
    }
  };

  traverse(filepath, 0);
  return Array.from(related);
}

/**
 * Find all files that reference a given file.
 */
export function findReferencingFiles(
  targetFile: string,
  graph: KnowledgeGraph
): string[] {
  const references: string[] = [];

  for (const [filepath, file] of Object.entries(graph.files || {})) {
    if (file.imports && file.imports.includes(targetFile)) {
      references.push(filepath);
    }
  }

  return references;
}

/**
 * Resolve route-related files.
 */
export function resolveRouteRelated(
  route: RouteNode,
  graph: KnowledgeGraph
): string[] {
  const files: string[] = [];

  if (route.page) files.push(route.page);
  if (route.component) files.push(route.component);
  if (route.controller) files.push(route.controller);

  for (const apiId of route.apis) {
    const api = graph.apis?.find((a) => a.id === apiId);
    if (api && api.service) files.push(api.service);
  }

  return [...new Set(files)];
}
