import { FALLBACK_MATERIAL, MATERIALS, MATERIAL_BY_ID, type MaterialPreset } from "../mesha_materials";
import { PATTERN_IDS } from "../mesha_scene";
import type { MapPlanData } from "./compilers";

export interface ResolvedTerrainMaterial {
    preset: MaterialPreset;
    source: "gherkin" | "biome" | "fallback";
}

const SURFACE_ALIASES: [RegExp, string][] = [
    [/packed\s*dirt|dirt|earth|soil|loam/i, "soil"],
    [/mud|mire|bog|swamp/i, "ground.mud"],
    [/ash|cinder|volcanic|scoria/i, "ground.ash"],
    [/rubble|gravel|scree|grit|pebble/i, "ground.rubble"],
    [/cracked\s*asphalt|asphalt|tarmac|pavement/i, "asphalt.cracked"],
    [/faded\s*asphalt|road/i, "asphalt.faded"],
    [/mossy\s*stone|moss|lichen/i, "stone.moss"],
    [/cobble|sett/i, "stone.cobble"],
    [/sandstone|sand|dune|desert/i, "stone.sandstone"],
    [/granite/i, "stone.granite"],
    [/slate|shale/i, "stone.slate"],
    [/marble/i, "stone.marble"],
    [/regolith|dust/i, "stone.regolith"],
    [/cavestone|cavern|crystal/i, "stone.purple"],
    [/concrete/i, "masonry.concrete"],
    [/brick/i, "masonry.brick"],
    [/meadow|tall\s*grass|grassland/i, "grass.meadow"],
    [/lawn|turf|clover/i, "grass.lawn"],
    [/dry\s*grass|straw|savanna/i, "grass.dry"],
    [/snow|ice|frost|glacier|tundra/i, "stone.pale"],
    [/dense\s*trees|forest\s*floor|woods|needle/i, "leaf.dark"],
    [/shrub|fern|bush/i, "leaf.fern"],
];

const BIOME_FALLBACKS: [RegExp, string][] = [
    [/forest|wood|jungle|grove/i, "grass.meadow"],
    [/badland|desert|arid|dune|canyon/i, "stone.sandstone"],
    [/tundra|alpine|snow|glacier|arctic/i, "stone.pale"],
    [/volcanic|ash|lava|basalt/i, "ground.ash"],
    [/marsh|swamp|coastal|bog|wetland/i, "ground.mud"],
    [/ruin|overgrown|temple|ancient/i, "stone.moss"],
    [/metro|neon|city|urban|cyber/i, "asphalt.cracked"],
    [/cavern|crystal|cave|underground/i, "stone.purple"],
];

function matchMaterialText(text: string): MaterialPreset | null {
    const clean = text.trim().toLowerCase();
    if (!clean) return null;

    if (MATERIAL_BY_ID.has(clean)) return MATERIAL_BY_ID.get(clean)!;

    for (const m of MATERIALS) {
        if (m.label.toLowerCase() === clean) return m;
    }

    for (const [re, id] of SURFACE_ALIASES) {
        if (re.test(clean)) {
            const hit = MATERIAL_BY_ID.get(id);
            if (hit) return hit;
        }
    }

    const words = clean.split(/\s+/).filter(w => w.length > 2);
    for (const m of MATERIALS) {
        const lbl = m.label.toLowerCase();
        if (words.some(w => lbl.includes(w))) return m;
    }

    return null;
}

/**
 * Resolves the dominant terrain material from Gherkin `groundSurface`,
 * falling back to `biome`, and finally to a safe soil/stone preset.
 */
export function resolveTerrainMaterial(map: MapPlanData): ResolvedTerrainMaterial {
    const fromSurface = matchMaterialText(map.groundSurface);
    if (fromSurface) return { preset: fromSurface, source: "gherkin" };

    for (const [re, id] of BIOME_FALLBACKS) {
        if (re.test(map.biome)) {
            const hit = MATERIAL_BY_ID.get(id);
            if (hit) return { preset: hit, source: "biome" };
        }
    }

    const fromBiomeText = matchMaterialText(map.biome);
    if (fromBiomeText) return { preset: fromBiomeText, source: "biome" };

    return {
        preset: MATERIAL_BY_ID.get("soil") ?? MATERIAL_BY_ID.get("stone.granite") ?? FALLBACK_MATERIAL,
        source: "fallback",
    };
}

export function resolveCliffMaterial(map: MapPlanData): MaterialPreset {
    if (/volcanic|ash/i.test(map.biome)) return MATERIAL_BY_ID.get("stone.dark") ?? FALLBACK_MATERIAL;
    if (/arid|badland|desert/i.test(map.biome)) return MATERIAL_BY_ID.get("stone.sandstone") ?? FALLBACK_MATERIAL;
    if (/cavern|crystal/i.test(map.biome)) return MATERIAL_BY_ID.get("stone.purple") ?? FALLBACK_MATERIAL;
    return MATERIAL_BY_ID.get("stone.slate") ?? MATERIAL_BY_ID.get("stone.granite") ?? FALLBACK_MATERIAL;
}

/**
 * Samples the blended terrain material at world (x, z) with surface normal Y `ny`,
 * blending Gherkin region covers and steep cliff slopes smoothly.
 */
export function sampleTerrainMaterialAt(
    map: MapPlanData,
    x: number,
    z: number,
    ny: number,
    basePreset: MaterialPreset,
    cliffPreset: MaterialPreset,
): { color: [number, number, number]; roughness: number; metallic: number; patternId: number } {
    let r = basePreset.color[0];
    let g = basePreset.color[1];
    let b = basePreset.color[2];
    let rough = basePreset.roughness;
    let metal = basePreset.metallic;
    let patternId = PATTERN_IDS[basePreset.pattern] ?? PATTERN_IDS.speckle;

    // Blend region cover materials from Gherkin scenarios
    for (const reg of map.regions) {
        const coverMat = matchMaterialText(reg.cover);
        if (!coverMat) continue;
        const rx = reg.x * 36;
        const rz = reg.z * 36;
        const rad = Math.max(8, reg.radius * 42);
        const dist = Math.hypot(x - rx, z - rz);
        if (dist < rad) {
            const t = 1 - dist / rad;
            const w = t * t * (3 - 2 * t) * 0.85;
            r = r * (1 - w) + coverMat.color[0] * w;
            g = g * (1 - w) + coverMat.color[1] * w;
            b = b * (1 - w) + coverMat.color[2] * w;
            rough = rough * (1 - w) + coverMat.roughness * w;
            metal = metal * (1 - w) + coverMat.metallic * w;
            if (w > 0.45) {
                patternId = PATTERN_IDS[coverMat.pattern] ?? patternId;
            }
        }
    }

    // Steep slopes reveal underlying rock/cliff material
    if (ny < 0.86) {
        const slopeW = Math.min(1, (0.86 - ny) / 0.28);
        r = r * (1 - slopeW) + cliffPreset.color[0] * slopeW;
        g = g * (1 - slopeW) + cliffPreset.color[1] * slopeW;
        b = b * (1 - slopeW) + cliffPreset.color[2] * slopeW;
        rough = rough * (1 - slopeW) + cliffPreset.roughness * slopeW;
        metal = metal * (1 - slopeW) + cliffPreset.metallic * slopeW;
        if (slopeW > 0.5) {
            patternId = PATTERN_IDS[cliffPreset.pattern] ?? PATTERN_IDS.speckle;
        }
    }

    return { color: [r, g, b], roughness: rough, metallic: metal, patternId };
}
