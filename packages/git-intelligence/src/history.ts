import { Commit, FeatureHistory, GitHistory } from "@project-brain/types";

/**
 * Build change history from commits.
 */
export function buildChangeHistory(commits: Commit[]): GitHistory {
  return {
    commits,
    branches: [],
    tags: [],
  };
}

/**
 * Build feature-specific history from git data.
 */
export function buildFeatureHistory(featureName: string, commits: Commit[]): FeatureHistory {
  const timeline: FeatureHistory["timeline"] = [];

  for (const commit of commits) {
    const action = detectAction(commit.message);
    if (action) {
      timeline.push({
        date: commit.date,
        action,
        files: commit.filesChanged,
        message: commit.message,
      });
    }
  }

  return {
    feature: featureName,
    commits,
    timeline,
  };
}

/**
 * Extract feature history based on file patterns.
 */
export function extractFeatureChanges(featureName: string, commits: Commit[]): Commit[] {
  return commits.filter((commit) =>
    commit.filesChanged.some((file) => file.includes(featureName))
  );
}

function detectAction(message: string): "added" | "modified" | "removed" | "refactored" | null {
  const msg = message.toLowerCase();
  if (msg.includes("add") || msg.includes("create")) return "added";
  if (msg.includes("remove") || msg.includes("delete")) return "removed";
  if (msg.includes("refactor") || msg.includes("restructure")) return "refactored";
  if (msg.includes("update") || msg.includes("change") || msg.includes("modify")) return "modified";
  return null;
}
