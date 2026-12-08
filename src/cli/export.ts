import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { buildGlb, type GlbMeshInput } from "../shim/glb";
import { lookupObject, LIBRARY } from "../mesha/library";
import { lookupScene, SCENES } from "../mesha/scenes";
import {
    type ObjectDef,
    type ParamDef,
    type ParamSpace,
    type ParamValue,
    type ParamValues,
    defaultValues,
    evaluateObject,
    isParamVisible,
    materialChoices,
    objectParamRange,
    resolveParams,
    ruleViolations,
} from "../mesha/mesha_object";
import {
    type Instance,
    bakeInstance,
    buildScene,
    EvaluationCache,
    materialTexture,
} from "../mesha/mesha_scene";
import { evaluateScene, type SceneDef } from "../mesha/mesha_scene_def";
import { vary } from "../mesha/mesha_variation";
import type { Bounds } from "../mesha/mesha_mesh";
import {
    PbrMaterialCache,
    resolvePartPbrMaterial,
    type ResolvePbrOptions,
} from "./pbr_materials";

export type RangeSpec =
    | ParamValue[]
    | { min: number; max: number; step?: number; count?: number };

export interface ExportJob {
    id: string;
    scene?: boolean;
    preset?: string;
    params?: Record<string, ParamValue>;
    ranges?: Record<string, RangeSpec>;
    vary?: number;
    amount?: number;
    seed?: number;
    locked?: string[];
    out?: string;
    name?: string;
    skipInvalid?: boolean;
    strict?: boolean;
    dryRun?: boolean;
    pbr?: boolean;
    materials?: Record<string, string>;
    materialsDir?: string;
    includeHeight?: boolean;
}

export interface BatchConfig {
    outDir?: string;
    skipInvalid?: boolean;
    strict?: boolean;
    dryRun?: boolean;
    pbr?: boolean;
    materials?: Record<string, string>;
    materialsDir?: string;
    includeHeight?: boolean;
    jobs: ExportJob[];
}

export interface ExportResultItem {
    id: string;
    kind: "object" | "scene";
    index: number;
    file: string | null;
    preset?: string;
    seed?: number;
    params: ParamValues;
    violations: string[];
    skipped?: boolean;
    stats: {
        meshes: number;
        triangles: number;
        vertices: number;
        bounds: Bounds | null;
        bytes: number;
        ms: number;
    };
}

export interface ExportBatchSummary {
    exported: number;
    skipped: number;
    failed: number;
    items: ExportResultItem[];
}

export function coerceParamValue(raw: string, def?: ParamDef): ParamValue {
    if (def) {
        if (def.type === "bool") {
            if (raw === "true" || raw === "1") return true;
            if (raw === "false" || raw === "0") return false;
        }
        if (def.type === "number" || def.type === "int" || def.type === "seed") {
            const n = Number(raw);
            if (!Number.isNaN(n)) return def.type === "int" || def.type === "seed" ? Math.round(n) : n;
        }
        if (def.type === "enum" || def.type === "material") return raw;
    }
    if (raw === "true") return true;
    if (raw === "false") return false;
    if (raw !== "" && !Number.isNaN(Number(raw))) return Number(raw);
    return raw;
}

export function expandRangeSpec(spec: RangeSpec, def?: ParamDef): ParamValue[] {
    if (Array.isArray(spec)) return spec;
    const { min, max } = spec;
    if (spec.count !== undefined) {
        const count = Math.max(1, Math.round(spec.count));
        if (count === 1) return [min];
        const out: ParamValue[] = [];
        for (let i = 0; i < count; i++) {
            const v = min + ((max - min) * i) / (count - 1);
            out.push(def?.type === "int" || def?.type === "seed" ? Math.round(v) : Number(v.toFixed(6)));
        }
        return out;
    }
    const step = spec.step ?? (def?.type === "int" || def?.type === "seed" ? 1 : (max - min) / 4);
    if (!(step > 0)) return [min];
    const out: ParamValue[] = [];
    const dir = max >= min ? 1 : -1;
    const s = Math.abs(step) * dir;
    const limit = 10000;
    for (let i = 0; i < limit; i++) {
        const v = min + s * i;
        if (dir > 0 ? v > max + 1e-9 : v < max - 1e-9) break;
        const clamped = dir > 0 ? Math.min(v, max) : Math.max(v, max);
        out.push(def?.type === "int" || def?.type === "seed" ? Math.round(clamped) : Number(clamped.toFixed(6)));
    }
    return out.length ? out : [min];
}

export function parseRangeString(raw: string, def?: ParamDef): RangeSpec {
    // Supports "min..max:step" or "min..max#count" or "a,b,c"
    const rangeMatch = raw.match(/^(-?\d+(?:\.\d+)?)\.\.(-?\d+(?:\.\d+)?)(?:([:#])(\d+(?:\.\d+)?))?$/);
    if (rangeMatch) {
        const min = Number(rangeMatch[1]);
        const max = Number(rangeMatch[2]);
        const sep = rangeMatch[3];
        const val = rangeMatch[4] !== undefined ? Number(rangeMatch[4]) : undefined;
        if (sep === "#") return { min, max, count: val };
        return { min, max, step: val };
    }
    return raw.split(",").map(part => coerceParamValue(part.trim(), def));
}

export function inspectDefinition(id: string, isScene = false, overrideParams: ParamValues = {}) {
    const def: ObjectDef | SceneDef | undefined = isScene ? lookupScene(id) : lookupObject(id);
    if (!def) {
        const candidates = (isScene ? SCENES : LIBRARY)
            .filter(d => d.id.toLowerCase().includes(id.toLowerCase()) || d.name.toLowerCase().includes(id.toLowerCase()))
            .slice(0, 5)
            .map(d => d.id);
        const hint = candidates.length ? ` Did you mean: ${candidates.join(", ")}?` : ` Run "mesha list${isScene ? " --scenes" : ""}" to see available IDs.`;
        throw new Error(`${isScene ? "Scene" : "Object"} "${id}" not found.${hint}`);
    }
    const resolved = resolveParams(def, { ...defaultValues(def), ...overrideParams });
    const params = def.params.map(p => {
        const info: Record<string, unknown> = {
            id: p.id,
            label: p.label,
            type: p.type,
            default: p.default,
            current: resolved[p.id],
            group: p.group,
            visible: isParamVisible(def, p, resolved),
        };
        if (p.description) info.description = p.description;
        if (p.unit) info.unit = p.unit;
        if (p.step !== undefined) info.step = p.step;
        if (p.variation !== undefined) info.variation = p.variation;
        if (p.visibleIf) info.visibleIf = p.visibleIf;
        if (p.type === "number" || p.type === "int" || p.type === "seed") {
            try {
                const [min, max] = objectParamRange(def, p, resolved);
                info.min = min;
                info.max = max;
            } catch {
                if (p.min !== undefined) info.min = p.min;
                if (p.max !== undefined) info.max = p.max;
            }
        } else if (p.type === "enum") {
            info.options = p.options ?? [];
            if (p.optionLabels) info.optionLabels = p.optionLabels;
        } else if (p.type === "material") {
            info.materials = p.materials ?? [];
            info.choices = materialChoices(p);
        }
        return info;
    });

    const base: Record<string, unknown> = {
        kind: isScene ? "scene" : "object",
        id: def.id,
        name: def.name,
        description: def.description,
        tags: def.tags ?? [],
        groups: def.groups,
        params,
        presets: (def.presets ?? []).map(pr => ({ name: pr.name, values: pr.values })),
        rules: def.rules ?? [],
        violations: ruleViolations(def, resolved),
    };
    if (!isScene) {
        const obj = def as ObjectDef;
        base.category = obj.category;
        base.component = Boolean(obj.component);
        base.limits = obj.limits;
        base.regions = Object.entries(obj.regions).map(([k, r]) => ({ id: k, label: r.label, material: r.material }));
    } else {
        const sc = def as SceneDef;
        base.lighting = sc.lighting;
        base.placements = sc.placements.map(pl => ({ id: pl.id, object: pl.object, label: pl.label }));
    }
    return base;
}

export function listDefinitions(opts: { category?: string; query?: string; includeComponents?: boolean; scenes?: boolean }) {
    if (opts.scenes) {
        return SCENES.map(s => ({
            kind: "scene" as const,
            id: s.id,
            name: s.name,
            description: s.description ?? "",
            tags: s.tags ?? [],
            paramCount: s.params.length,
            presetCount: s.presets?.length ?? 0,
        }));
    }
    const q = (opts.query ?? "").trim().toLowerCase();
    const cat = opts.category?.trim().toLowerCase();
    return LIBRARY
        .filter(d => (opts.includeComponents ? true : !d.component))
        .filter(d => (!cat ? true : d.category.toLowerCase() === cat))
        .filter(d => {
            if (!q) return true;
            const hay = [d.id, d.name, d.category, d.description ?? "", ...(d.tags ?? [])].join(" ").toLowerCase();
            return hay.includes(q);
        })
        .map(d => ({
            kind: "object" as const,
            id: d.id,
            name: d.name,
            category: d.category,
            component: Boolean(d.component),
            description: d.description ?? "",
            tags: d.tags ?? [],
            paramCount: d.params.length,
            presetCount: d.presets?.length ?? 0,
        }));
}

function buildConfigList(def: ParamSpace, presets: { name: string; values: ParamValues }[] | undefined, job: ExportJob): { params: ParamValues; seed?: number; preset?: string }[] {
    let base: ParamValues = defaultValues(def);
    if (job.preset) {
        const found = presets?.find(p => p.name.toLowerCase() === job.preset!.toLowerCase());
        if (!found) {
            const available = (presets ?? []).map(p => p.name).join(", ") || "none";
            throw new Error(`Preset "${job.preset}" not found on "${def.id}". Available: ${available}`);
        }
        base = { ...base, ...found.values };
    }
    if (job.params) {
        for (const [k, v] of Object.entries(job.params)) {
            const pDef = def.params.find(p => p.id === k);
            base[k] = typeof v === "string" ? coerceParamValue(v, pDef) : v;
        }
    }
    base = resolveParams(def, base);

    // 1. Expand ranges (Cartesian product)
    let configs: { params: ParamValues; seed?: number; preset?: string }[] = [{ params: base, preset: job.preset }];
    if (job.ranges && Object.keys(job.ranges).length > 0) {
        for (const [paramId, spec] of Object.entries(job.ranges)) {
            const pDef = def.params.find(p => p.id === paramId);
            if (!pDef) throw new Error(`Unknown parameter "${paramId}" on "${def.id}".`);
            const values = expandRangeSpec(spec, pDef);
            const next: { params: ParamValues; seed?: number; preset?: string }[] = [];
            for (const cfg of configs) {
                for (const val of values) {
                    next.push({
                        ...cfg,
                        params: resolveParams(def, { ...cfg.params, [paramId]: val }),
                    });
                }
            }
            configs = next;
        }
    }

    // 2. Expand variations if requested
    if (job.vary && job.vary > 0) {
        const count = Math.max(1, Math.round(job.vary));
        const amount = job.amount ?? 0.7;
        const startSeed = job.seed ?? 1;
        const locked = [...(job.locked ?? []), ...Object.keys(job.ranges ?? {})];
        const varied: { params: ParamValues; seed?: number; preset?: string }[] = [];
        for (const cfg of configs) {
            for (let i = 0; i < count; i++) {
                const seed = startSeed + i;
                const res = vary(def, cfg.params, { amount, locked, seed });
                varied.push({ params: res.values, seed, preset: cfg.preset });
            }
        }
        configs = varied;
    }

    return configs;
}

function formatFilename(pattern: string, vars: { id: string; index: number; seed?: number; preset?: string }): string {
    const safe = (s: string) => s.replace(/[^A-Za-z0-9_.-]/g, "_");
    let out = pattern
        .replace(/\{id\}/g, safe(vars.id))
        .replace(/\{index\}/g, String(vars.index))
        .replace(/\{seed\}/g, vars.seed !== undefined ? String(vars.seed) : "0")
        .replace(/\{preset\}/g, vars.preset ? safe(vars.preset) : "default");
    if (!out.toLowerCase().endsWith(".glb")) out += ".glb";
    return out;
}

function renderObjectToGlb(def: ObjectDef, params: ParamValues, pbrOpts: ResolvePbrOptions = {}): { glb: Uint8Array; meshes: number; triangles: number; vertices: number; bounds: Bounds | null; violations: string[]; ms: number } {
    const evaluation = evaluateObject(def, params, lookupObject);
    const inst: Instance = { id: def.id, objectId: def.id, values: evaluation.params, position: [0, 0, 0], rotationY: 0, scale: 1, name: def.id };
    const baked = bakeInstance(inst, evaluation);
    const glbInputs: GlbMeshInput[] = baked.meshes.map(m => {
        const pbr = resolvePartPbrMaterial(m.region, m.material, pbrOpts);
        return {
            name: `${def.id}_${m.region}`,
            positions: m.positions,
            normals: m.normals,
            uvs: m.uvs,
            indices: m.indices,
            ...(pbr ? { pbr } : {}),
            ...(!pbr?.baseColorPng ? { textureRgba: materialTexture(m.material), textureWidth: 4, textureHeight: 4 } : {}),
        };
    });
    const glb = buildGlb(glbInputs);
    return {
        glb,
        meshes: glbInputs.length,
        triangles: evaluation.stats.triangles,
        vertices: evaluation.stats.vertices,
        bounds: evaluation.stats.bounds,
        violations: evaluation.violations,
        ms: evaluation.stats.ms,
    };
}

function renderSceneToGlb(def: SceneDef, params: ParamValues, pbrOpts: ResolvePbrOptions = {}): { glb: Uint8Array; meshes: number; triangles: number; vertices: number; bounds: Bounds | null; violations: string[]; ms: number } {
    const t0 = performance.now();
    const scEval = evaluateScene(def, params, lookupObject);
    const instances: Instance[] = scEval.placements.map((pl, idx) => ({
        id: `${pl.key}_${idx}`,
        objectId: pl.objectId,
        values: pl.values,
        position: pl.position,
        rotationY: pl.rotationY,
        scale: pl.scale,
        name: pl.name,
    }));
    const cache = new EvaluationCache(lookupObject);
    const bakedList = buildScene(instances, lookupObject, cache);
    const glbInputs: GlbMeshInput[] = [];
    let triangles = 0;
    let vertices = 0;
    for (let i = 0; i < bakedList.length; i++) {
        const baked = bakedList[i];
        const inst = instances[i];
        triangles += baked.evaluation.stats.triangles;
        vertices += baked.evaluation.stats.vertices;
        const safeName = (inst.name ?? inst.objectId).replace(/[^A-Za-z0-9_-]/g, "_");
        for (const m of baked.meshes) {
            const pbr = resolvePartPbrMaterial(m.region, m.material, pbrOpts);
            glbInputs.push({
                name: `${safeName}_${m.region}`,
                positions: m.positions,
                normals: m.normals,
                uvs: m.uvs,
                indices: m.indices,
                ...(pbr ? { pbr } : {}),
                ...(!pbr?.baseColorPng ? { textureRgba: materialTexture(m.material), textureWidth: 4, textureHeight: 4 } : {}),
            });
        }
    }
    const glb = buildGlb(glbInputs);
    return {
        glb,
        meshes: glbInputs.length,
        triangles,
        vertices,
        bounds: null,
        violations: scEval.violations,
        ms: Math.round((performance.now() - t0) * 100) / 100,
    };
}

export interface ExportJobDefaults {
    outDir?: string;
    skipInvalid?: boolean;
    strict?: boolean;
    dryRun?: boolean;
    pbr?: boolean;
    materials?: Record<string, string>;
    materialsDir?: string;
    includeHeight?: boolean;
    pbrCache?: PbrMaterialCache;
}

export async function runExportJob(job: ExportJob, defaults: ExportJobDefaults = {}): Promise<ExportBatchSummary> {
    const isScene = Boolean(job.scene);
    const def = isScene ? lookupScene(job.id) : lookupObject(job.id);
    if (!def) {
        throw new Error(`${isScene ? "Scene" : "Object"} "${job.id}" not found.`);
    }
    const skipInvalid = job.skipInvalid ?? defaults.skipInvalid ?? false;
    const strict = job.strict ?? defaults.strict ?? false;
    const dryRun = job.dryRun ?? defaults.dryRun ?? false;

    const autoPbr = job.pbr ?? defaults.pbr ?? false;
    const explicitMaterials = (defaults.materials || job.materials)
        ? { ...(defaults.materials ?? {}), ...(job.materials ?? {}) }
        : undefined;
    const includeHeight = job.includeHeight ?? defaults.includeHeight ?? true;
    const materialsDir = job.materialsDir ?? defaults.materialsDir;
    const needsPbr = autoPbr || Boolean(explicitMaterials && Object.keys(explicitMaterials).length > 0);
    const pbrCache = needsPbr
        ? (materialsDir && materialsDir !== defaults.pbrCache?.dir
            ? new PbrMaterialCache(materialsDir)
            : (defaults.pbrCache ?? new PbrMaterialCache(materialsDir)))
        : undefined;
    const pbrOpts: ResolvePbrOptions = needsPbr
        ? { autoPbr, explicitMaterials, includeHeight, cache: pbrCache }
        : {};

    const configs = buildConfigList(def, def.presets, job);
    const isSingle = configs.length === 1;
    const outTarget = job.out ?? defaults.outDir ?? "./out";
    const explicitFile = isSingle && outTarget.toLowerCase().endsWith(".glb");
    const defaultPattern = configs.some(c => c.seed !== undefined) ? "{id}_s{seed}_{index}.glb" : "{id}_{index}.glb";
    const namePattern = job.name ?? defaultPattern;

    const items: ExportResultItem[] = [];
    let exported = 0;
    let skipped = 0;
    let failed = 0;

    for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const violations = ruleViolations(def, cfg.params);
        if (violations.length > 0 && skipInvalid) {
            skipped++;
            items.push({
                id: def.id,
                kind: isScene ? "scene" : "object",
                index: i,
                file: null,
                preset: cfg.preset,
                seed: cfg.seed,
                params: cfg.params,
                violations,
                skipped: true,
                stats: { meshes: 0, triangles: 0, vertices: 0, bounds: null, bytes: 0, ms: 0 },
            });
            continue;
        }
        if (violations.length > 0 && strict) {
            failed++;
            throw new Error(`Strict mode: rule violation for "${def.id}" [#${i}]: ${violations.join("; ")}`);
        }

        const outPath = explicitFile
            ? resolve(outTarget)
            : resolve(join(outTarget, formatFilename(namePattern, { id: def.id, index: i, seed: cfg.seed, preset: cfg.preset })));

        if (dryRun) {
            items.push({
                id: def.id,
                kind: isScene ? "scene" : "object",
                index: i,
                file: outPath,
                preset: cfg.preset,
                seed: cfg.seed,
                params: cfg.params,
                violations,
                stats: { meshes: 0, triangles: 0, vertices: 0, bounds: null, bytes: 0, ms: 0 },
            });
            exported++;
            continue;
        }

        const rendered = isScene
            ? renderSceneToGlb(def as SceneDef, cfg.params, pbrOpts)
            : renderObjectToGlb(def as ObjectDef, cfg.params, pbrOpts);

        await mkdir(dirname(outPath), { recursive: true });
        await writeFile(outPath, rendered.glb);
        exported++;
        items.push({
            id: def.id,
            kind: isScene ? "scene" : "object",
            index: i,
            file: outPath,
            preset: cfg.preset,
            seed: cfg.seed,
            params: cfg.params,
            violations: rendered.violations,
            stats: {
                meshes: rendered.meshes,
                triangles: rendered.triangles,
                vertices: rendered.vertices,
                bounds: rendered.bounds,
                bytes: rendered.glb.byteLength,
                ms: rendered.ms,
            },
        });
    }

    return { exported, skipped, failed, items };
}

export async function runBatchConfig(config: BatchConfig): Promise<ExportBatchSummary> {
    const items: ExportResultItem[] = [];
    let exported = 0;
    let skipped = 0;
    let failed = 0;
    const needsBatchCache = Boolean(config.pbr || config.materials || config.jobs.some(j => j.pbr || j.materials));
    const pbrCache = needsBatchCache ? new PbrMaterialCache(config.materialsDir) : undefined;
    for (const job of config.jobs) {
        const res = await runExportJob(job, {
            outDir: config.outDir,
            skipInvalid: config.skipInvalid,
            strict: config.strict,
            dryRun: config.dryRun,
            pbr: config.pbr,
            materials: config.materials,
            materialsDir: config.materialsDir,
            includeHeight: config.includeHeight,
            pbrCache,
        });
        exported += res.exported;
        skipped += res.skipped;
        failed += res.failed;
        items.push(...res.items);
    }
    return { exported, skipped, failed, items };
}
