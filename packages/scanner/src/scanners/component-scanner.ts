import fs from "fs-extra";

export interface ComponentScanResult {
  components: { name: string; file: string; props: string[] }[];
}

export class ComponentScanner {
  async scan(projectRoot: string, files: string[]): Promise<ComponentScanResult> {
    const components: ComponentScanResult["components"] = [];
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["tsx","jsx","vue","svelte"].includes(ext || "")) continue;
      try {
        const content = await fs.readFile(f, "utf-8");
        const basename = f.split("/").pop()?.replace(/\.[^.]+$/, "") || "";
        const classMatch = content.match(/export\s+(?:default\s+)?class\s+(\w+)/);
        const fnMatch = content.match(/export\s+(?:default\s+)?function\s+(\w+)/);
        const constMatch = content.match(/export\s+(?:default\s+)?const\s+(\w+)\s*=/);
        const name = (classMatch?.[1] || fnMatch?.[1] || constMatch?.[1] || basename).replace(/^./, c => c.toUpperCase());
        const props: string[] = [];
        const propsMatch = content.match(/(?:interface|type)\s+Props\s*\{([^}]+)\}/);
        if (propsMatch) {
          const propEntries = propsMatch[1].split(/[,\n]/).map(s => s.trim().split(/[:\s]+/)[0]).filter((s: string) => s.length > 0);
          props.push(...propEntries);
        }
        components.push({ name, file: f, props });
      } catch { /* skip */ }
    }
    return { components };
  }
}

export const componentScanner = new ComponentScanner();
