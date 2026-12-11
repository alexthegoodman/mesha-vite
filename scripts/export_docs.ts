import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { LIBRARY, lookupObject } from "../src/mesha/library";
import { defaultValues, evaluateObject, resolveParams, type ObjectDef, type ParamValues } from "../src/mesha/mesha_object";
import { vary } from "../src/mesha/mesha_variation";
import { render, type Image } from "../src/mesha/mesha_raster";
import { inspectDefinition } from "../src/cli/export";

interface VariantSpec {
  label: string;
  kind: "default" | "preset" | "vary";
  preset?: string;
  seed?: number;
  values: ParamValues;
  args: string[];
}

function slugifyCategory(cat: string): string {
  return cat.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function objectSlugs(def: ObjectDef): { categorySlug: string; modelSlug: string } {
  const dot = def.id.indexOf(".");
  const rawModel = dot === -1 ? def.id : def.id.slice(dot + 1);
  return {
    categorySlug: slugifyCategory(def.category),
    modelSlug: rawModel.replace(/_/g, "-"),
  };
}

function pickVariants(def: ObjectDef): VariantSpec[] {
  const base = defaultValues(def);
  const seen = new Set<string>([JSON.stringify(base)]);
  const variants: VariantSpec[] = [
    {
      label: "Default",
      kind: "default",
      values: base,
      args: [],
    },
  ];

  const presets = def.presets ?? [];
  // Include up to 2 distinct presets (skipping any identical to Default), leaving room for seeded variation(s)
  for (const preset of presets) {
    if (variants.length >= 3) break;
    const resolved = resolveParams(def, { ...base, ...preset.values });
    const key = JSON.stringify(resolved);
    if (seen.has(key)) continue;
    seen.add(key);
    variants.push({
      label: preset.name,
      kind: "preset",
      preset: preset.name,
      values: resolved,
      args: [`--preset "${preset.name}"`],
    });
  }

  let seed = 1;
  while (variants.length < 4 && seed < 20) {
    const v = vary(def, base, { amount: 0.75, seed });
    const key = JSON.stringify(v.values);
    if (!seen.has(key) || seed >= 16) {
      seen.add(key);
      variants.push({
        label: `Seed ${seed}`,
        kind: "vary",
        seed,
        values: v.values,
        args: [`--vary 1`, `--amount 0.75`, `--seed ${seed}`],
      });
    }
    seed++;
  }

  return variants;
}

function composeGrid2x2(tiles: Image[], gap = 8): Image {
  const tw = tiles[0].width;
  const th = tiles[0].height;
  const W = tw * 2 + gap * 3;
  const H = th * 2 + gap * 3;
  const data = new Uint8Array(W * H * 4);
  // Subtle dark slate background matching Indie Machine's dark cards
  for (let i = 0; i < W * H; i++) {
    data[i * 4] = 20;
    data[i * 4 + 1] = 22;
    data[i * 4 + 2] = 26;
    data[i * 4 + 3] = 255;
  }
  tiles.forEach((tile, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ox = gap + col * (tw + gap);
    const oy = gap + row * (th + gap);
    for (let y = 0; y < th; y++) {
      const srcRow = y * tw * 4;
      const dstRow = ((oy + y) * W + ox) * 4;
      data.set(tile.data.subarray(srcRow, srcRow + tw * 4), dstRow);
    }
  });
  return { width: W, height: H, data };
}

function encodeWebp(img: Image, outPath: string): void {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const res = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "rawvideo",
      "-pixel_format",
      "rgba",
      "-video_size",
      `${img.width}x${img.height}`,
      "-i",
      "pipe:0",
      "-c:v",
      "libwebp",
      "-quality",
      "84",
      "-compression_level",
      "6",
      outPath,
    ],
    {
      input: Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength),
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed for ${outPath}: ${res.stderr?.toString("utf8")}`);
  }
}

function roundNum(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const skipImages = args.includes("--skip-images");
  const onlyIdx = args.indexOf("--only");
  const onlySet =
    onlyIdx !== -1 && args[onlyIdx + 1]
      ? new Set(args[onlyIdx + 1].split(",").map((s) => s.trim()))
      : null;

  const repoRoot = path.resolve(process.cwd(), "..");
  const indieMachineDir = path.join(repoRoot, "indie-machine");
  const catalogPath = path.join(indieMachineDir, "lib", "mesha-catalog.json");
  const imagesDir = path.join(indieMachineDir, "public", "images", "mesha", "models");
  const cachePath = path.join(process.cwd(), "dist-docs", "render-cache.json");

  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.mkdirSync(imagesDir, { recursive: true });
  fs.mkdirSync(path.dirname(cachePath), { recursive: true });

  let cache: Record<string, string> = {};
  if (!force && fs.existsSync(cachePath)) {
    try {
      cache = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    } catch {
      cache = {};
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"));
  const objects = LIBRARY.filter((d) => !d.component);
  const seenSlugs = new Set<string>();
  const catalogObjects: Record<string, unknown>[] = [];
  const categoryMap = new Map<string, { slug: string; name: string; count: number }>();

  let renderedCount = 0;
  let skippedCount = 0;

  for (const def of objects) {
    const { categorySlug, modelSlug } = objectSlugs(def);
    const routeKey = `${categorySlug}/${modelSlug}`;
    if (seenSlugs.has(routeKey)) {
      throw new Error(`Duplicate route key ${routeKey} for ${def.id}`);
    }
    seenSlugs.add(routeKey);

    const catEntry = categoryMap.get(categorySlug) ?? { slug: categorySlug, name: def.category, count: 0 };
    catEntry.count += 1;
    categoryMap.set(categorySlug, catEntry);

    const inspected = inspectDefinition(def.id, false, {});
    const evalDefault = evaluateObject(def, {}, lookupObject);
    const b = evalDefault.stats.bounds;
    const dimensions = b
      ? {
          width: roundNum(b.max[0] - b.min[0]),
          height: roundNum(b.max[1] - b.min[1]),
          depth: roundNum(b.max[2] - b.min[2]),
        }
      : null;

    const variants = pickVariants(def);
    const imageFileName = `${def.id.replace(/\./g, "--").replace(/_/g, "-")}.webp`;
    const imageWebPath = `/images/mesha/models/${imageFileName}`;
    const imageDiskPath = path.join(imagesDir, imageFileName);

    const hash = crypto
      .createHash("sha256")
      .update(JSON.stringify({ inspected, variants: variants.map((v) => v.values) }))
      .digest("hex")
      .slice(0, 16);

    const shouldRender = !skipImages && (!onlySet || onlySet.has(def.id)) && (force || cache[def.id] !== hash || !fs.existsSync(imageDiskPath));

    let imageWidth = 824;
    let imageHeight = 824;

    if (shouldRender) {
      const tiles: Image[] = [];
      for (const variant of variants) {
        const evaluated = evaluateObject(def, variant.values, lookupObject);
        const tile = render(evaluated.mesh, evaluated.materials, {
          width: 400,
          height: 400,
          ss: 2,
          yaw: 35,
          pitch: 22,
        });
        tiles.push(tile);
      }
      const grid = composeGrid2x2(tiles, 8);
      imageWidth = grid.width;
      imageHeight = grid.height;
      encodeWebp(grid, imageDiskPath);
      cache[def.id] = hash;
      renderedCount++;
      process.stdout.write(`[${renderedCount}] Rendered ${def.id} -> ${imageFileName}\n`);
    } else {
      skippedCount++;
    }

    catalogObjects.push({
      id: def.id,
      name: def.name,
      category: def.category,
      categorySlug,
      slug: modelSlug,
      href: `/mesha/${categorySlug}/${modelSlug}`,
      description: def.description ?? "",
      tags: def.tags ?? [],
      groups: def.groups,
      params: inspected.params,
      presets: inspected.presets,
      regions: inspected.regions,
      rules: inspected.rules,
      limits: inspected.limits ?? null,
      stats: {
        triangles: evalDefault.stats.triangles,
        vertices: evalDefault.stats.vertices,
        parts: evalDefault.mesh.parts.length,
        dimensions,
      },
      image: {
        src: imageWebPath,
        width: imageWidth,
        height: imageHeight,
      },
      variants: variants.map((v) => ({
        label: v.label,
        kind: v.kind,
        preset: v.preset ?? null,
        seed: v.seed ?? null,
        args: v.args,
      })),
    });
  }

  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));

  if (!onlySet) {
    const catalog = {
      generatedAt: new Date().toISOString(),
      cliVersion: pkg.version,
      totalObjects: catalogObjects.length,
      categories: Array.from(categoryMap.values()),
      objects: catalogObjects,
    };
    fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2));
    console.log(`\nWrote ${catalogPath} (${catalogObjects.length} objects across ${categoryMap.size} categories).`);
  }
  console.log(`Images rendered: ${renderedCount}, cached/skipped: ${skippedCount}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
