import path from "node:path";
import { build } from "vite";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");

await build({
  root,
  configFile: false,
  logLevel: "silent",
  publicDir: false,
  build: {
    outDir: "dist-docs",
    emptyOutDir: false,
    ssr: "scripts/export_docs.ts",
    target: "node22",
    rolldownOptions: {
      output: {
        format: "es",
        entryFileNames: "export_docs.mjs",
      },
    },
  },
  ssr: {
    noExternal: true,
  },
});

const outEntry = pathToFileURL(path.join(root, "dist-docs", "export_docs.mjs")).href;
await import(outEntry);
