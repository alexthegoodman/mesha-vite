// Mesha Gherkin -> Scene compiler: parses the Gherkin produced by yumon-studio-mesha-3d
// (matching yumon-pet/scripts/gherkin/mesha_scene.mjs) into live, editable Mesha Instances.

import { lookupObject, browsableObjects } from "./library";
import { MATERIAL_BY_ID, MATERIALS } from "./mesha_materials";
import { type ParamValues, evaluateObject, resolveParams } from "./mesha_object";
import type { Instance } from "./mesha_scene";
import { STUDIO_PRESETS } from "./mesha_shader";
import type { Bounds, Vec3 } from "./mesha_mesh";

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// Mirrors OBJECT_NAMES in yumon-pet/scripts/gherkin/mesha_scene.mjs.
const OBJECT_NAMES: Record<string, string> = {
    "people.human": "person",
    "people.combat_armor": "armored trooper",
    "people.warden_garb": "warden",
    "furniture.office_chair": "office chair",
    "furniture.table": "table",
    "furniture.cabinet": "cabinet",
    "furniture.chair": "chair",
    "furniture.sofa": "sofa",
    "furniture.bed": "bed",
    "furniture.shelving": "bookshelf",
    "household.bottle": "bottle",
    "household.mug": "mug",
    "household.dish": "dish",
    "household.book": "book",
    "household.crate": "crate",
    "household.table_lamp": "table lamp",
    "household.coffee_maker": "coffee maker",
    "household.potted_plant": "potted plant",
    "architecture.dome_building": "dome building",
    "architecture.rust_dome": "rust dome",
    "architecture.house": "house",
    "architecture.ruin": "ruined wall",
    "architecture.cave_dwelling": "cave dwelling",
    "architecture.river_shrine": "river shrine",
    "architecture.hab_lodge": "hab lodge",
    "architecture.wasteland_depot": "wasteland depot",
    "architecture.arcane_emporium": "arcane emporium",
    "architecture.city_block": "city block",
    "architecture.window": "window",
    "architecture.door": "door",
    "architecture.facade": "facade",
    "architecture.fence": "fence",
    "architecture.stair": "staircase",
    "transport.street_car": "street car",
    "transport.wreck_car": "wrecked car",
    "transport.gunship": "gunship",
    "transport.container": "shipping container",
    "street.streetlight": "streetlight",
    "street.utility_pole": "utility pole",
    "street.barrel": "barrel",
    "street.barricade": "barricade",
    "street.wasteland_ground": "wasteland ground",
    "mechanical.gear": "gear",
    "mechanical.bolt": "bolt",
    "mechanical.pipe": "pipe",
    "equipment.coil_rifle": "coil rifle",
    "equipment.melee_weapon": "melee weapon",
    "nature.tree": "tree",
    "nature.conifer": "conifer",
    "nature.palm": "palm tree",
    "nature.fern": "fern",
    "nature.shrub": "shrub",
    "nature.grass": "grass patch",
    "nature.flowers": "flowers",
    "nature.rock": "rock",
    "nature.crystal_cluster": "crystal cluster",
    "creature.skywing": "skywing",
    "creature.behemoth": "behemoth",
};

const NAME_TO_OBJECT_ID = new Map<string, string>();
for (const [id, label] of Object.entries(OBJECT_NAMES)) {
    NAME_TO_OBJECT_ID.set(clean(label), id);
}
for (const def of browsableObjects()) {
    const c = clean(def.name);
    if (!NAME_TO_OBJECT_ID.has(c)) NAME_TO_OBJECT_ID.set(c, def.id);
    NAME_TO_OBJECT_ID.set(clean(def.id), def.id);
}

const MATERIAL_BY_LABEL = new Map<string, string>();
for (const m of MATERIALS) {
    MATERIAL_BY_LABEL.set(clean(m.label), m.id);
    MATERIAL_BY_LABEL.set(clean(m.id.replace(".", " ")), m.id);
    MATERIAL_BY_LABEL.set(m.id.toLowerCase(), m.id);
}

const SCALE_WORDS: Record<string, number> = {
    tiny: 0.45,
    small: 0.7,
    large: 1.4,
    huge: 2.0,
};

const TURN_WORDS: Record<string, number> = {
    "slightly left": -30,
    left: -90,
    "slightly right": 30,
    right: 90,
    around: 180,
};

const COUNT_WORDS: Record<string, number> = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
};

const SPACING_GAPS: Record<string, number> = {
    touching: 0.02,
    "close together": 0.22,
    apart: 0.7,
    "far apart": 1.75,
};

const ALIGN_OFFSETS: Record<string, number> = {
    left: -0.3,
    right: 0.3,
    back: -0.3,
    front: 0.3,
    "far left": -0.65,
    "far right": 0.65,
};

export interface CompiledGherkinScene {
    title: string;
    pitch: string;
    lighting?: string;
    theme: Record<string, string>;
    instances: Instance[];
    warnings: string[];
}

interface PlacedInfo {
    name: string;
    instance: Instance;
    worldBounds: Bounds;
}

function localBounds(objectId: string, values: ParamValues): Bounds {
    const def = lookupObject(objectId);
    if (!def) return { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] };
    try {
        return evaluateObject(def, values, lookupObject).stats.bounds ?? { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] };
    } catch {
        return { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] };
    }
}

function worldBoundsOf(local: Bounds, pos: Vec3, rotationY: number, scale: number): Bounds {
    const rad = (rotationY * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const xs = [local.min[0] * scale, local.max[0] * scale];
    const ys = [local.min[1] * scale, local.max[1] * scale];
    const zs = [local.min[2] * scale, local.max[2] * scale];
    const min: Vec3 = [Infinity, Infinity, Infinity];
    const max: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const x of xs) {
        for (const y of ys) {
            for (const z of zs) {
                const wx = pos[0] + x * c + z * s;
                const wy = pos[1] + y;
                const wz = pos[2] - x * s + z * c;
                if (wx < min[0]) min[0] = wx;
                if (wy < min[1]) min[1] = wy;
                if (wz < min[2]) min[2] = wz;
                if (wx > max[0]) max[0] = wx;
                if (wy > max[1]) max[1] = wy;
                if (wz > max[2]) max[2] = wz;
            }
        }
    }
    return { min, max };
}

function sizeOf(b: Bounds): Vec3 {
    return [
        Math.max(0.05, b.max[0] - b.min[0]),
        Math.max(0.05, b.max[1] - b.min[1]),
        Math.max(0.05, b.max[2] - b.min[2]),
    ];
}

function centerOf(b: Bounds): Vec3 {
    return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
}

function resolveObjectId(raw: string): string | null {
    const key = clean(raw);
    if (NAME_TO_OBJECT_ID.has(key)) return NAME_TO_OBJECT_ID.get(key)!;
    // Fuzzy fallback: substring match
    for (const [k, id] of NAME_TO_OBJECT_ID) {
        if (k === key || k.includes(key) || key.includes(k)) return id;
    }
    return null;
}

function resolveMaterialId(raw: string): string | null {
    const key = clean(raw);
    if (MATERIAL_BY_LABEL.has(key)) return MATERIAL_BY_LABEL.get(key)!;
    if (MATERIAL_BY_ID.has(raw.trim())) return raw.trim();
    return null;
}

interface ParsedScenario {
    item: string;
    steps: string[];
}

export function compileMeshaGherkin(text: string, makeId: () => string): CompiledGherkinScene {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let title = "Generated Scene";
    let pitch = "";
    let lighting: string | undefined;
    const theme: Record<string, string> = {};
    const scenarios: ParsedScenario[] = [];
    const warnings: string[] = [];

    let inBg = false;
    let current: ParsedScenario | null = null;

    for (const raw of lines) {
        const lower = raw.toLowerCase();
        if (lower.startsWith("feature:")) {
            title = raw.slice(8).trim() || title;
            continue;
        }
        if (lower.startsWith("a 3d scene of ")) {
            pitch = raw;
            continue;
        }
        if (lower === "background:") {
            inBg = true;
            current = null;
            continue;
        }
        if (lower.startsWith("scenario:")) {
            inBg = false;
            const m = /^scenario:\s*place the\s+(.+)$/i.exec(raw);
            const item = m ? m[1].trim() : raw.slice(9).trim();
            current = { item, steps: [] };
            scenarios.push(current);
            continue;
        }
        const stepMatch = /^(?:given|when|then|and|but)\s+(.+)$/i.exec(raw);
        const body = (stepMatch ? stepMatch[1] : raw).trim();
        if (inBg) {
            const lightM = /^the scene uses (.+?) lighting$/i.exec(body);
            if (lightM) {
                const candidate = clean(lightM[1]);
                const preset = STUDIO_PRESETS.find((p) => clean(p.id) === candidate || clean(p.label) === candidate);
                if (preset) lighting = preset.id;
                continue;
            }
            const themeM = /^the (.+?) finish is (.+)$/i.exec(body);
            if (themeM) {
                const mat = resolveMaterialId(themeM[2]);
                if (mat) theme[clean(themeM[1])] = mat;
            }
        } else if (current) {
            current.steps.push(body);
        }
    }

    const placedByName = new Map<string, PlacedInfo>();
    const placedList: PlacedInfo[] = [];
    const instances: Instance[] = [];

    for (const sc of scenarios) {
        let objectId: string | null = null;
        let presetName: string | undefined;
        const overrides: ParamValues = {};
        let scale = 1;
        let rotationY = 0;

        type PlacementMode =
            | { kind: "center" }
            | { kind: "on"; side: string; parent: string; align?: string }
            | { kind: "rel"; dir: string; parent: string; far: boolean; align?: string };
        let placement: PlacementMode = { kind: "center" };
        let repeatLine: { count: number; dir: string; spacing: string } | null = null;
        let radialLine: { count: number; parent: string } | null = null;

        // First pass: resolve object kind, preset, overrides, scale, turn
        for (const step of sc.steps) {
            let m: RegExpExecArray | null;
            if ((m = /^make it an?\s+(.+?)\s+using the\s+(.+?)\s+preset$/i.exec(step))) {
                objectId = resolveObjectId(m[1]);
                presetName = m[2].trim();
            } else if ((m = /^make it an?\s+(.+)$/i.exec(step))) {
                const maybeScale = SCALE_WORDS[clean(m[1])];
                if (maybeScale !== undefined) scale = maybeScale;
                else objectId = resolveObjectId(m[1]);
            } else if ((m = /^make it\s+(tiny|small|large|huge)$/i.exec(step))) {
                scale = SCALE_WORDS[clean(m[1])] ?? 1;
            } else if ((m = /^turn it\s+(.+)$/i.exec(step))) {
                rotationY = TURN_WORDS[clean(m[1])] ?? 0;
            } else if (/^place it at the center$/i.test(step)) {
                placement = { kind: "center" };
            } else if ((m = /^put it on the\s+(top|front|left|right)\s+of the\s+(.+?)(?:,\s*(.+))?$/i.exec(step))) {
                placement = { kind: "on", side: clean(m[1]), parent: clean(m[2]), align: m[3] ? clean(m[3]) : undefined };
            } else if ((m = /^put it\s+(far\s+)?(in front of|behind|left of|right of)\s+the\s+(.+?)(?:,\s*(.+))?$/i.exec(step))) {
                placement = { kind: "rel", far: Boolean(m[1]), dir: clean(m[2]), parent: clean(m[3]), align: m[4] ? clean(m[4]) : undefined };
            } else if ((m = /^repeat it\s+(\w+)\s+times\s+around the\s+(.+)$/i.exec(step))) {
                const count = COUNT_WORDS[clean(m[1])] ?? (Number(m[1]) || 1);
                radialLine = { count: Math.max(1, Math.min(12, count)), parent: clean(m[2]) };
            } else if ((m = /^repeat it\s+(\w+)\s+times\s+(to the right|to the left|forward|backward),\s*(.+)$/i.exec(step))) {
                const count = COUNT_WORDS[clean(m[1])] ?? (Number(m[1]) || 1);
                repeatLine = { count: Math.max(1, Math.min(12, count)), dir: clean(m[2]), spacing: clean(m[3]) };
            }
        }

        if (!objectId) objectId = resolveObjectId(sc.item);
        const def = objectId ? lookupObject(objectId) : undefined;
        if (!def) {
            warnings.push(`Unknown object for "${sc.item}"`);
            continue;
        }

        const preset = presetName
            ? def.presets?.find((p) => clean(p.name) === clean(presetName))
            : undefined;
        const baseValues: ParamValues = { ...(preset?.values ?? {}) };

        // Second pass: apply param/material overrides against the resolved ObjectDef
        for (const step of sc.steps) {
            let m: RegExpExecArray | null;
            if ((m = /^enable\s+(.+)$/i.exec(step))) {
                const target = clean(m[1]);
                const p = def.params.find((x) => x.type === "bool" && (clean(x.label) === target || clean(x.id) === target));
                if (p) overrides[p.id] = true;
            } else if ((m = /^disable\s+(.+)$/i.exec(step))) {
                const target = clean(m[1]);
                const p = def.params.find((x) => x.type === "bool" && (clean(x.label) === target || clean(x.id) === target));
                if (p) overrides[p.id] = false;
            } else if ((m = /^set\s+(.+?)\s+to\s+(.+)$/i.exec(step))) {
                const target = clean(m[1]);
                const rawVal = m[2].trim();
                const p = def.params.find((x) => clean(x.label) === target || clean(x.id) === target);
                if (p) {
                    if (p.type === "int" || p.type === "number") {
                        const n = Number(rawVal);
                        if (Number.isFinite(n)) overrides[p.id] = n;
                    } else if (p.type === "enum" && p.options?.length) {
                        const valClean = clean(rawVal);
                        const idx = p.options.findIndex((opt, i) => clean(opt) === valClean || clean(p.optionLabels?.[i] ?? "") === valClean);
                        if (idx >= 0) overrides[p.id] = p.options[idx];
                    }
                }
            } else if ((m = /^use\s+(.+?)\s+for\s+(.+)$/i.exec(step))) {
                const matId = resolveMaterialId(m[1]);
                const target = clean(m[2]);
                const p = def.params.find((x) => x.type === "material" && (clean(x.label) === target || clean(x.id) === target));
                if (p && matId) overrides[p.id] = matId;
            }
        }

        const values = resolveParams(def, { ...baseValues, ...overrides });
        const lb = localBounds(def.id, values);
        const lbScaled = worldBoundsOf(lb, [0, 0, 0], rotationY, scale);
        const cSize = sizeOf(lbScaled);

        // Compute base position
        let pos: Vec3 = [0, Math.max(0, -lbScaled.min[1]), 0];
        if (placement.kind !== "center") {
            const parentInfo = placedByName.get(placement.parent) ?? placedList[0];
            if (parentInfo) {
                const pb = parentInfo.worldBounds;
                const pc = centerOf(pb);
                const pSize = sizeOf(pb);
                const alignFrac = placement.align ? (ALIGN_OFFSETS[placement.align] ?? 0) : 0;

                if (placement.kind === "on") {
                    if (placement.side === "top") {
                        const xOff = placement.align === "left" || placement.align === "right" || placement.align === "far left" || placement.align === "far right" ? alignFrac * pSize[0] : 0;
                        const zOff = placement.align === "front" || placement.align === "back" ? alignFrac * pSize[2] : 0;
                        pos = [pc[0] + xOff, Math.max(0, pb.max[1] - lbScaled.min[1]), pc[2] + zOff];
                    } else if (placement.side === "front") {
                        pos = [pc[0] + alignFrac * pSize[0], Math.max(0, -lbScaled.min[1]), pb.max[2] - lbScaled.min[2] + 0.05];
                    } else if (placement.side === "left") {
                        pos = [pb.min[0] - lbScaled.max[0] - 0.05, Math.max(0, -lbScaled.min[1]), pc[2] + alignFrac * pSize[2]];
                    } else if (placement.side === "right") {
                        pos = [pb.max[0] - lbScaled.min[0] + 0.05, Math.max(0, -lbScaled.min[1]), pc[2] + alignFrac * pSize[2]];
                    }
                } else if (placement.kind === "rel") {
                    const gap = placement.far ? 2.4 : 0.45;
                    if (placement.dir === "in front of") {
                        pos = [pc[0] + alignFrac * Math.max(pSize[0], 1.5), Math.max(0, -lbScaled.min[1]), pb.max[2] - lbScaled.min[2] + gap];
                    } else if (placement.dir === "behind") {
                        pos = [pc[0] + alignFrac * Math.max(pSize[0], 1.5), Math.max(0, -lbScaled.min[1]), pb.min[2] - lbScaled.max[2] - gap];
                    } else if (placement.dir === "left of") {
                        pos = [pb.min[0] - lbScaled.max[0] - gap, Math.max(0, -lbScaled.min[1]), pc[2] + alignFrac * Math.max(pSize[2], 1.5)];
                    } else if (placement.dir === "right of") {
                        pos = [pb.max[0] - lbScaled.min[0] + gap, Math.max(0, -lbScaled.min[1]), pc[2] + alignFrac * Math.max(pSize[2], 1.5)];
                    }
                }
            }
        }

        const pushInst = (p: Vec3, rotY: number, name: string, seedOffset: number) => {
            const instValues = { ...values };
            if (def.params.some((x) => x.id === "seed") && seedOffset > 0) {
                instValues.seed = ((Number(instValues.seed) || 0) + seedOffset * 17) % 99999;
            }
            const inst: Instance = {
                id: makeId(),
                objectId: def.id,
                values: instValues,
                position: p,
                rotationY: rotY,
                scale,
                name,
            };
            instances.push(inst);
            const wb = worldBoundsOf(lb, p, rotY, scale);
            const info: PlacedInfo = { name: clean(name), instance: inst, worldBounds: wb };
            if (!placedByName.has(info.name)) placedByName.set(info.name, info);
            placedList.push(info);
        };

        if (radialLine) {
            const parentInfo = placedByName.get(radialLine.parent) ?? placedList[0];
            const pc = parentInfo ? centerOf(parentInfo.worldBounds) : ([0, 0, 0] as Vec3);
            const dx = pos[0] - pc[0];
            const dz = pos[2] - pc[2];
            const radius = Math.max(0.8, Math.hypot(dx, dz));
            const baseAngle = Math.atan2(dx, dz);
            for (let i = 0; i < radialLine.count; i++) {
                const a = baseAngle + (i * 2 * Math.PI) / radialLine.count;
                const px = pc[0] + Math.sin(a) * radius;
                const pz = pc[2] + Math.cos(a) * radius;
                const facingParent = ((a * 180) / Math.PI + 180) % 360;
                const label = radialLine.count > 1 ? `${sc.item} ${i + 1}` : sc.item;
                pushInst([px, pos[1], pz], facingParent, label, i);
            }
        } else if (repeatLine) {
            const gap = SPACING_GAPS[repeatLine.spacing] ?? 0.5;
            const stepX = repeatLine.dir === "to the right" ? cSize[0] + gap : repeatLine.dir === "to the left" ? -(cSize[0] + gap) : 0;
            const stepZ = repeatLine.dir === "forward" ? cSize[2] + gap : repeatLine.dir === "backward" ? -(cSize[2] + gap) : 0;
            const half = (repeatLine.count - 1) / 2;
            for (let i = 0; i < repeatLine.count; i++) {
                const offset = i - half;
                const label = repeatLine.count > 1 ? `${sc.item} ${i + 1}` : sc.item;
                pushInst([pos[0] + stepX * offset, pos[1], pos[2] + stepZ * offset], rotationY, label, i);
            }
        } else {
            pushInst(pos, rotationY, sc.item, 0);
        }
    }

    return { title, pitch, lighting, theme, instances, warnings };
}
