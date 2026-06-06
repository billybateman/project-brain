export interface TestScanResult {
  tests: { name: string; file: string; framework: string; targets: string[] }[];
}

export class TestScanner {
  async scan(projectRoot: string, files: string[]): Promise<TestScanResult> {
    const tests: TestScanResult["tests"] = [];
    for (const f of files) {
      if (!/(?:test|spec)\.(ts|js|py|php|rb)$/.test(f)) continue;
      try {
        const content = await require("fs-extra").readFile(f, "utf-8");
        const framework = this.detectFramework(content);
        const describeMatches = [...content.matchAll(/describe\s*\(\s*["'`]([^"'`]+)["'`]/g)];
        const testMatches = [...content.matchAll(/(?:it|test)\s*\(\s*["'`]([^"'`]+)["'`]/g)];
        const pyMatches = [...content.matchAll(/def\s+(test_\w+)/g)];
        const phpMatches = [...content.matchAll(/function\s+(test_\w+)/g)];
        const testNames = [...testMatches.map(m => m[1]), ...pyMatches.map(m => m[1]), ...phpMatches.map(m => m[1])];
        const displayName = describeMatches[0]?.[1] || testNames[0] || f.split("/").pop() || "unknown";
        const targets = this.extractTargets(content);
        tests.push({ name: displayName, file: f, framework, targets });
      } catch { /* skip */ }
    }
    return { tests };
  }

  private detectFramework(content: string): string {
    if (/vitest/i.test(content)) return "vitest";
    if (/jest/i.test(content)) return "jest";
    if (/def test_|import pytest/i.test(content)) return "pytest";
    if (/function\s+test_|PHPUnit|TestCase/i.test(content)) return "phpunit";
    if (/describe\s*\(|it\s*\(/i.test(content)) return "jest";
    return "unknown";
  }

  private extractTargets(content: string): string[] {
    const targets: string[] = [];
    for (const m of content.matchAll(/(?:import|require)\s+.*?\s+from\s+["`]([^"`]+)["`]/g)) {
      if (m[1].startsWith(".") || m[1].startsWith("@/")) targets.push(m[1]);
    }
    return [...new Set(targets)];
  }
}

export const testScanner = new TestScanner();
