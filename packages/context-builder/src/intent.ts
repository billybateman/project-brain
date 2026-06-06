import { Intent, KnowledgeGraph, FeatureNode } from "@project-brain/types";

const ACTION_KEYWORDS: Record<string, string[]> = {
  create: ["create", "add", "build", "new", "make"],
  modify: ["modify", "change", "update", "edit", "refactor"],
  delete: ["delete", "remove", "drop", "purge"],
  read: ["read", "show", "get", "fetch", "list"],
  fix: ["fix", "bug", "error", "issue", "problem"],
  refactor: ["refactor", "restructure", "rewrite", "clean"],
};

const SCOPE_KEYWORDS: Record<string, string[]> = {
  feature: ["feature", "module", "component", "service"],
  module: ["module", "package", "lib"],
  file: ["file", "specific", "single"],
};

/**
 * Detect intent from a query string using keyword matching.
 */
export function detectIntent(query: string): Intent {
  const keywords: string[] = [];
  const technologies: string[] = [];

  const action = Object.entries(ACTION_KEYWORDS).find(([_, words]) =>
    words.some((word) => query.toLowerCase().includes(word))
  );

  const scope = Object.entries(SCOPE_KEYWORDS).find(([_, words]) =>
    words.some((word) => query.toLowerCase().includes(word))
  );

  const feature = extractFeature(query);

  const techPatterns = [
    "react", "vue", "angular", "nextjs", "express", "laravel",
    "prisma", "drizzle", "typeorm", "graphql", "rest",
  ];
  for (const tech of techPatterns) {
    if (query.toLowerCase().includes(tech)) {
      technologies.push(tech);
    }
  }

  return {
    query,
    action: action?.[0] as Intent["action"],
    feature,
    scope: scope?.[0] as Intent["scope"] ?? "repository",
    keywords,
    technologies,
  };
}

/**
 * Resolve features from intent.
 */
export function resolveFeature(intent: Intent, graph: KnowledgeGraph): FeatureNode[] {
  if (!intent.feature || !graph.features) {
    return [];
  }

  return graph.features.filter(
    (f) => f.name.toLowerCase().includes(intent.feature!.toLowerCase()) ||
    f.folder.toLowerCase().includes(intent.feature!.toLowerCase())
  );
}

function extractFeature(query: string): string | undefined {
  const featureMatch = query.match(/(?:feature|module|component)\s+(\w+)/i);
  if (featureMatch) {
    return featureMatch[1];
  }

  const quotedMatch = query.match(/["']([^"']+)["']/i);
  if (quotedMatch) {
    return quotedMatch[1];
  }

  return undefined;
}
