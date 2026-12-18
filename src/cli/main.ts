import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { lookupObject } from "../mesha/library";
import { lookupScene } from "../mesha/scenes";
import type { ParamValue, ParamValues } from "../mesha/mesha_object";
import {
    type BatchConfig,
    type ExportBatchSummary,
    type ExportJob,
    type RangeSpec,
    coerceParamValue,
    inspectDefinition,
    listDefinitions,
    parseRangeString,
    runBatchConfig,
    runExportJob,
} from "./export";
import { defaultMaterialsDir, listPbrMaterials } from "./pbr_materials";
import { handleNpcCommand } from "./npc";
import { handleScaffoldCommand } from "./scaffold/cli";

const HELP = `mesha - Procedural 3D model & scene GLB exporter

USAGE:
  mesha list [options]               List available library objects or scenes
  mesha inspect <id> [options]       Show parameters, ranges, presets, and rules
  mesha export [<id>] [options]      Export one or a batch of GLB models
  mesha npc <subcmd> [options]       Compile WIR 0.2 NPC AI programs (.npc / .wir)
  mesha scaffold <subcmd> [options]  Scaffold modular WebGPU + WGSL game projects

LIST OPTIONS:
  --category <cat>                   Filter objects by category
  --query <text>                     Search id, name, description, and tags
  --include-components               Include reusable component definitions
  --scenes                           List procedural scenes instead of objects
  --materials                        List available PBR material sets in ./materials
  --json                             Output machine-readable JSON

INSPECT OPTIONS:
  --scene                            Inspect a scene instead of an object
  --params <json>                    Override parameter values before resolving bounds
  --json                             Output machine-readable JSON

EXPORT OPTIONS:
  --scene                            Export a scene instead of an object
  --out <path>                       Output .glb file (single) or directory (batch, default: ./out)
  --name <pattern>                   Batch filename template (default: {id}_{index}.glb or {id}_s{seed}_{index}.glb)
                                     Tokens: {id}, {index}, {seed}, {preset}
  --preset <name>                    Start from a named preset
  --param <k=v>                      Set parameter value (repeatable)
  --params <json>                    JSON object of parameter values
  --range <k=spec>                   Parameter range sweep (repeatable; Cartesian product)
                                     Formats: min..max:step | min..max#count | v1,v2,v3
  --vary <N>                         Generate N valid seeded variations per configuration
  --amount <0..1>                    Variation strength (default: 0.7)
  --seed <int>                       Starting variation seed (default: 1)
  --lock <idOrGroup>                 Lock parameter id or "group:<id>" during --vary (repeatable)
  --config <file.json>               Run a batch manifest JSON file ({ outDir?, jobs: [...] } or ExportJob[])
  --skip-invalid                     Skip combinations that violate object rules
  --strict                           Abort with non-zero exit code on any rule violation
  --dry-run                          Resolve parameters & check rules without writing GLBs
  --pbr                              Auto-apply matching PBR textures from ./materials
  --material <region=name>           Assign a PBR material to a part/region (repeatable; "*" for all)
  --materials <json>                 JSON map of { region: pbrMaterial } overrides
  --materials-dir <path>             Custom directory of PBR material folders (default: ./materials)
  --no-height                        Omit height.png from GLB material extras
  --json                             Output machine-readable JSON summary

EXAMPLES:
  mesha list --category Furniture --json
  mesha inspect furniture.table --json
  mesha export furniture.table --out ./table.glb
  mesha export furniture.table --range width=0.8..1.6:0.4 --range legStyle=tapered,turned --out ./out --json
  mesha export furniture.chair --vary 5 --amount 0.6 --seed 10 --out ./chairs
  mesha export --config ./batch.json --json
`;

function parseArgs(argv: string[]) {
    const positional: string[] = [];
    const flags: Record<string, string | boolean | string[]> = {};
    const pushFlag = (k: string, v: string | boolean) => {
        const cur = flags[k];
        if (cur === undefined) flags[k] = v;
        else if (Array.isArray(cur)) cur.push(String(v));
        else flags[k] = [String(cur), String(v)];
    };

    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "-h" || a === "--help") {
            flags.help = true;
            continue;
        }
        if (a === "-o") {
            const next = argv[i + 1];
            if (next !== undefined && !next.startsWith("-")) {
                pushFlag("o", next);
                i++;
            } else {
                pushFlag("o", true);
            }
            continue;
        }
        if (a.startsWith("--")) {
            const eq = a.indexOf("=");
            if (eq !== -1) {
                pushFlag(a.slice(2, eq), a.slice(eq + 1));
            } else {
                const key = a.slice(2);
                const next = argv[i + 1];
                if (next !== undefined && !next.startsWith("-")) {
                    pushFlag(key, next);
                    i++;
                } else {
                    pushFlag(key, true);
                }
            }
        } else {
            positional.push(a);
        }
    }
    return { positional, flags };
}

function asString(v: string | boolean | string[] | undefined): string | undefined {
    if (typeof v === "string") return v;
    if (Array.isArray(v)) return v[v.length - 1];
    return undefined;
}

function asArray(v: string | boolean | string[] | undefined): string[] {
    if (v === undefined || typeof v === "boolean") return [];
    return Array.isArray(v) ? v : [v];
}

function asBool(v: string | boolean | string[] | undefined): boolean {
    if (v === true) return true;
    if (typeof v === "string") return v !== "false" && v !== "0";
    return false;
}

function printExportSummary(summary: ExportBatchSummary, json: boolean): void {
    if (json) {
        console.log(JSON.stringify(summary, null, 2));
        return;
    }
    console.log(`Exported: ${summary.exported}, Skipped: ${summary.skipped}, Failed: ${summary.failed}`);
    for (const item of summary.items) {
        if (item.skipped) {
            console.log(`  [SKIP] ${item.id} #${item.index} (${item.violations.join("; ")})`);
        } else {
            const kb = (item.stats.bytes / 1024).toFixed(1);
            const warn = item.violations.length ? ` [WARN: ${item.violations.join("; ")}]` : "";
            console.log(`  [OK]   ${item.file} (${item.stats.meshes} meshes, ${item.stats.triangles} tris, ${kb} KB, ${item.stats.ms} ms)${warn}`);
        }
    }
}

async function main() {
    const { positional, flags } = parseArgs(process.argv.slice(2));
    const cmd = positional[0];
    const json = asBool(flags.json);

    if (!cmd || (flags.help && cmd !== "scaffold" && cmd !== "npc")) {
        console.log(HELP);
        return;
    }

    if (cmd === "npc") {
        await handleNpcCommand(positional, flags);
        return;
    }

    if (cmd === "scaffold") {
        await handleScaffoldCommand(positional, flags);
        return;
    }

    if (cmd === "list") {
        if (asBool(flags.materials)) {
            const dir = asString(flags["materials-dir"]) ?? defaultMaterialsDir();
            const mats = listPbrMaterials(dir);
            if (json) {
                console.log(JSON.stringify(mats, null, 2));
                return;
            }
            if (!mats.length) {
                console.log(`No PBR materials found in ${dir}.`);
                return;
            }
            for (const m of mats) console.log(m);
            return;
        }
        const items = listDefinitions({
            category: asString(flags.category),
            query: asString(flags.query),
            includeComponents: asBool(flags["include-components"]),
            scenes: asBool(flags.scenes),
        });
        if (json) {
            console.log(JSON.stringify(items, null, 2));
            return;
        }
        if (!items.length) {
            console.log("No matching definitions found.");
            return;
        }
        for (const item of items) {
            const cat = "category" in item ? ` [${item.category}${item.component ? ", component" : ""}]` : " [scene]";
            console.log(`${item.id.padEnd(20)} ${item.name}${cat} (${item.paramCount} params, ${item.presetCount} presets)`);
            if (item.description) console.log(`  ${item.description}`);
        }
        return;
    }

    if (cmd === "inspect") {
        const id = positional[1];
        if (!id) throw new Error("Usage: mesha inspect <id> [--scene] [--json]");
        const isScene = asBool(flags.scene);
        const rawParams = asString(flags.params);
        const overrideParams: ParamValues = rawParams ? JSON.parse(rawParams) : {};
        const info = inspectDefinition(id, isScene, overrideParams);
        if (json) {
            console.log(JSON.stringify(info, null, 2));
            return;
        }
        console.log(`${info.name} (${info.id}) [${info.kind}]`);
        if (info.description) console.log(`  ${info.description}`);
        if (info.category) console.log(`  Category: ${info.category}`);
        if (Array.isArray(info.presets) && info.presets.length) {
            console.log(`  Presets: ${(info.presets as { name: string }[]).map(p => p.name).join(", ")}`);
        }
        console.log("  Parameters:");
        for (const p of info.params as Record<string, unknown>[]) {
            let domain = "";
            if (p.type === "number" || p.type === "int" || p.type === "seed") {
                domain = ` [${p.min ?? "?"}..${p.max ?? "?"}${p.step ? ` step ${p.step}` : ""}${p.unit ? ` ${p.unit}` : ""}]`;
            } else if (p.type === "enum") {
                domain = ` (${(p.options as string[]).join(" | ")})`;
            } else if (p.type === "material") {
                const c = p.choices as string[];
                domain = ` (${c.slice(0, 6).join(", ")}${c.length > 6 ? `, +${c.length - 6} more` : ""})`;
            }
            console.log(`    ${String(p.id).padEnd(18)} ${String(p.type).padEnd(8)} default=${JSON.stringify(p.default)}${domain}`);
        }
        if (Array.isArray(info.rules) && info.rules.length) {
            console.log("  Rules:");
            for (const r of info.rules as { check: string; message: string }[]) {
                console.log(`    - ${r.message} (${r.check})`);
            }
        }
        return;
    }

    if (cmd === "export") {
        const configPath = asString(flags.config);
        const skipInvalid = asBool(flags["skip-invalid"]);
        const strict = asBool(flags.strict);
        const dryRun = asBool(flags["dry-run"]);
        const outDir = asString(flags.out);
        const pbr = asBool(flags.pbr);
        const materialsDir = asString(flags["materials-dir"]);
        const includeHeight = flags["no-height"] ? false : undefined;

        const explicitMaterials: Record<string, string> = {};
        const rawMaterialsJson = asString(flags.materials);
        if (rawMaterialsJson) Object.assign(explicitMaterials, JSON.parse(rawMaterialsJson));
        for (const kv of asArray(flags.material)) {
            const eq = kv.indexOf("=");
            if (eq === -1) throw new Error(`Invalid --material "${kv}", expected region=material.`);
            const region = kv.slice(0, eq).trim();
            const mat = kv.slice(eq + 1).trim();
            explicitMaterials[region] = mat;
        }
        const hasExplicitMaterials = Object.keys(explicitMaterials).length > 0;

        if (configPath) {
            const raw = JSON.parse(await readFile(resolve(configPath), "utf8")) as BatchConfig | ExportJob[];
            const batch: BatchConfig = Array.isArray(raw) ? { jobs: raw } : raw;
            if (outDir) batch.outDir = outDir;
            if (skipInvalid) batch.skipInvalid = true;
            if (strict) batch.strict = true;
            if (dryRun) batch.dryRun = true;
            if (pbr) batch.pbr = true;
            if (materialsDir) batch.materialsDir = materialsDir;
            if (includeHeight !== undefined) batch.includeHeight = includeHeight;
            if (hasExplicitMaterials) batch.materials = { ...(batch.materials ?? {}), ...explicitMaterials };
            const summary = await runBatchConfig(batch);
            printExportSummary(summary, json);
            return;
        }

        const id = positional[1];
        if (!id) throw new Error("Usage: mesha export <id> [options] OR mesha export --config <file.json>");
        const isScene = asBool(flags.scene);
        const def = isScene ? lookupScene(id) : lookupObject(id);
        if (!def) throw new Error(`${isScene ? "Scene" : "Object"} "${id}" not found.`);

        const params: Record<string, ParamValue> = {};
        const rawParamsJson = asString(flags.params);
        if (rawParamsJson) Object.assign(params, JSON.parse(rawParamsJson));

        for (const kv of asArray(flags.param)) {
            const eq = kv.indexOf("=");
            if (eq === -1) throw new Error(`Invalid --param "${kv}", expected key=value.`);
            const k = kv.slice(0, eq).trim();
            const v = kv.slice(eq + 1).trim();
            const pDef = def.params.find(p => p.id === k);
            params[k] = coerceParamValue(v, pDef);
        }

        const ranges: Record<string, RangeSpec> = {};
        for (const kv of asArray(flags.range)) {
            const eq = kv.indexOf("=");
            if (eq === -1) throw new Error(`Invalid --range "${kv}", expected key=spec.`);
            const k = kv.slice(0, eq).trim();
            const spec = kv.slice(eq + 1).trim();
            const pDef = def.params.find(p => p.id === k);
            ranges[k] = parseRangeString(spec, pDef);
        }

        const job: ExportJob = {
            id,
            scene: isScene,
            preset: asString(flags.preset),
            params,
            ranges: Object.keys(ranges).length ? ranges : undefined,
            vary: asString(flags.vary) !== undefined ? Number(asString(flags.vary)) : undefined,
            amount: asString(flags.amount) !== undefined ? Number(asString(flags.amount)) : undefined,
            seed: asString(flags.seed) !== undefined ? Number(asString(flags.seed)) : undefined,
            locked: asArray(flags.lock),
            out: outDir,
            name: asString(flags.name),
            skipInvalid,
            strict,
            dryRun,
            ...(pbr ? { pbr } : {}),
            ...(hasExplicitMaterials ? { materials: explicitMaterials } : {}),
            ...(materialsDir ? { materialsDir } : {}),
            ...(includeHeight !== undefined ? { includeHeight } : {}),
        };

        const summary = await runExportJob(job);
        printExportSummary(summary, json);
        return;
    }

    throw new Error(`Unknown command "${cmd}". Run "mesha --help" for usage.`);
}

main().catch(err => {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error: ${message}`);
    process.exit(1);
});
