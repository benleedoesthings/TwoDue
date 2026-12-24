import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

function collectAssetUrls(dir: string, baseDir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectAssetUrls(fullPath, baseDir));
    } else if (!entry.name.endsWith(".map")) {
      const relative = path.relative(baseDir, fullPath).split(path.sep).join("/");
      results.push(`/${relative}`);
    }
  }
  return results;
}

function pwaPrecachePlugin(): Plugin {
  return {
    name: "twodue-pwa-precache",
    apply: "build",
    closeBundle() {
      const clientDir = path.resolve(process.cwd(), "build/client");
      const assetsDir = path.join(clientDir, "assets");
      const templatePath = path.resolve(process.cwd(), "public/sw.js");
      const outputPath = path.join(clientDir, "sw.js");

      if (!fs.existsSync(assetsDir) || !fs.existsSync(templatePath)) {
        return;
      }

      const assetUrls = collectAssetUrls(assetsDir, clientDir).sort();
      const hash = createHash("sha256")
        .update(assetUrls.join("\n"))
        .digest("hex")
        .slice(0, 10);
      const version = `v1-${hash}`;

      const template = fs.readFileSync(templatePath, "utf-8");
      const stamped = template
        .replace("__TWODUE_CACHE_VERSION__", version)
        .replace("/* __TWODUE_PRECACHE_ASSETS__ */ []", JSON.stringify(assetUrls));

      fs.mkdirSync(clientDir, { recursive: true });
      fs.writeFileSync(outputPath, stamped, "utf-8");
    },
  };
}

export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), pwaPrecachePlugin()],
  resolve: {
    tsconfigPaths: true,
  },
});
