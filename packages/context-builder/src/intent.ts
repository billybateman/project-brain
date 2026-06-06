export interface ParsedIntent {
  query: string;
  action: string;
  feature?: string;
  scope: string;
  keywords: string[];
  technologies: string[];
}

const FEATURE_KEYWORDS: Record<string, string[]> = {
  "Authentication": ["auth","login","register","signup","sign-up","sign in","sign up","password","mfa","2fa","otp"],
  "User Management": ["user","profile","account","avatar","settings"],
  "Billing": ["billing","payment","stripe","checkout","invoice","subscription"],
  "Dashboard": ["dashboard","home","landing","summary","overview"],
  "Admin": ["admin","panel","moderation","settings"],
  "API": ["api","endpoint","rest","graphql"],
  "Database": ["database","table","schema","model","migration","seed"],
  "Testing": ["test","spec","jest","vitest","coverage"],
  "Components": ["component","ui","button","form","modal","table"],
};

const ACTION_KEYWORDS: Record<string, string[]> = {
  "create": ["create","add","new","build","implement","make"],
  "modify": ["modify","change","update","edit","alter"],
  "delete": ["delete","remove","destroy"],
  "read": ["read","get","fetch","find","show","list"],
  "fix": ["fix","bug","issue","broken","error","resolve"],
  "refactor": ["refactor","rename","reorganize","restructure"],
};

export function detectIntent(input: string): ParsedIntent {
  const query = input;
  const lower = input.toLowerCase();
  const keywords = lower.split(/\s+/).filter(w => w.length > 2);
  const technologies: string[] = [];
  const techPatterns: [RegExp, string][] = [
    [/react|next\.?js|nextjs/gi, "react"], [/vue/gi, "vue"], [/angular/gi, "angular"],
    [/svelte/gi, "svelte"], [/node/gi, "nodejs"], [/express/gi, "express"],
    [/laravel/gi, "laravel"], [/python|django|flask/gi, "python"],
    [/prisma/gi, "prisma"], [/drizzle/gi, "drizzle"], [/sql|mysql|postgres/gi, "sql"],
  ];
  for (const [re, tech] of techPatterns) { if (re.test(lower)) technologies.push(tech); }

  let action = "create";
  for (const [act, kws] of Object.entries(ACTION_KEYWORDS)) {
    if (kws.some(k => lower.includes(k))) { action = act; break; }
  }

  let feature: string | undefined;
  for (const [feat, kws] of Object.entries(FEATURE_KEYWORDS)) {
    if (kws.some(k => lower.includes(k))) { feature = feat; break; }
  }

  let scope = "repository";
  if (/\broute\b|\bpage\b/.test(lower)) scope = "module";
  else if (/\bcomponent\b|\bfunction\b/.test(lower)) scope = "file";
  else if (feature) scope = "feature";

  return { query, action, feature, scope, keywords, technologies };
}

export function resolveFeature(intent: ParsedIntent, graph: any): any[] {
  if (intent.feature) {
    const feat = intent.feature;
    return graph.features?.filter((f: any) => f.name === feat || f.name.toLowerCase().includes(feat.toLowerCase())) || [];
  }
  return graph.features?.filter((f: any) => ((f.routes?.length || 0) > 0 || (f.apis?.length || 0) > 0 || (f.tables?.length || 0) > 0)).slice(0, 5) || [];
}
