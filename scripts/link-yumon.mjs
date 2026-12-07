// Copies the int8 Yumon checkpoint (config.json, tokenizer.json, model-int8.safetensors,
// reference.json, grammar.json when present) from hyperfield/public/models/<name> into
// models/<name>-int8/ for the server. models/ is gitignored.
// Usage: npm run link:mesha [-- <hyperfield model dir>...]
import { copyFileSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const root = join(import.meta.dirname, "..");
const models = join(root, "..", "hyperfield", "public", "models");
const DEFAULT_MODELS = [
  "yumon-studio-mesha-3d",
  "yumon-studio-bg-sound",
  "yumon-studio-game-3d",
  "yumon-studio-hud-menu",
  "yumon-studio-map-plan",
  "yumon-studio-storyboard",
];
const args = process.argv.slice(2);
const srcs = (args.length ? args : DEFAULT_MODELS.map((m) => join(models, m))).map((a) => resolve(a));

for (const src of srcs) link(src);

function link(src) {
  const out = join(root, "models", `${basename(src)}-int8`);
  mkdirSync(out, { recursive: true });

  for (const file of ["config.json", "tokenizer.json", "model-int8.safetensors", "reference.json", "grammar.json"]) {
    const from = join(src, file);
    if (file === "grammar.json" && !existsSync(from)) {
      rmSync(join(out, file), { force: true });
      continue;
    }
    if (!existsSync(from)) {
      console.error(`missing ${from}`);
      process.exit(1);
    }
    const to = join(out, file);
    if (existsSync(to) && statSync(to).size === statSync(from).size && statSync(to).mtimeMs >= statSync(from).mtimeMs) {
      console.log(`have ${file}`);
      continue;
    }
    copyFileSync(from, to);
    console.log(`copied ${file} (${(statSync(to).size / 1e6).toFixed(1)} MB)`);
  }
  console.log(`-> ${out}`);
}
