import type { ObjectDef } from "../mesha_object";

// An elevated water tower centered on X = 0 and Z = 0, resting on y = 0, with its access ladder
// facing +Z. Supports both braced trestle towers (timber or steel, 4–8 battered legs with
// horizontal girts and X-bracing) and municipal pedestal columns, paired with a cylindrical or
// stave tank, flat/hemispherical/conical tank bottom, conical or domed roof, catwalk, riser
// pipe, safety-caged ladder, and optional aviation beacon.

const DOME_N = 10;
const domeProfile = (r: string, h: string): [string, string][] => [
    ...Array.from({ length: DOME_N + 1 }, (_, k) => {
        const a = (90 * k) / DOME_N;
        return [`=(${r}) * cos(rad(${a}))`, `=(${h}) * sin(rad(${a}))`] as [string, string];
    }),
];

const BELLY_N = 8;
const bellyProfile = (r: string, h: string): [number | string, string][] => [
    [0.02, `=-(${h})`],
    ...Array.from({ length: BELLY_N }, (_, k) => {
        const a = (90 * (k + 1)) / BELLY_N;
        return [`=(${r}) * sin(rad(${a}))`, `=-(${h}) * cos(rad(${a}))`] as [string, string];
    }),
];

const legAng = (iExpr: string) => `=(180 / legCount + (${iExpr}) * 360 / legCount)`;
const legX = (rExpr: string, iExpr: string) => `=(${rExpr}) * sin(rad(${legAng(iExpr).slice(1)}))`;
const legZ = (rExpr: string, iExpr: string) => `=(${rExpr}) * cos(rad(${legAng(iExpr).slice(1)}))`;

export const waterTowerDef: ObjectDef = {
    id: "architecture.water_tower",
    name: "Water Tower",
    category: "Architecture",
    tags: [
        "water tower", "tower", "tank", "farm", "ranch", "town", "industrial",
        "steel", "timber", "wasteland", "landmark", "municipal", "architecture",
    ],
    description: "An elevated water tower on braced trestle legs or a pedestal column with a cylindrical or timber-stave tank, conical or domed roof, catwalk, riser pipe and ladder.",
    featured: ["supportStyle", "towerHeight", "tankDiameter", "tankHeight", "roofStyle", "catwalk", "tankFinish", "structureFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "structure", label: "Support structure" },
        { id: "tank", label: "Tank and roof" },
        { id: "access", label: "Riser and ladder" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "towerHeight", label: "Tower height", type: "number", default: 9.0, min: 4.5, max: 18.0, unit: "m", group: "size", description: "Height from the ground to the bottom of the tank cylinder." },
        { id: "tankDiameter", label: "Tank diameter", type: "number", default: 4.4, min: 2.4, max: 8.5, unit: "m", group: "size" },
        { id: "tankHeight", label: "Tank height", type: "number", default: 3.8, min: 1.8, max: 7.5, unit: "m", group: "size" },

        // --- Support structure ---
        { id: "supportStyle", label: "Support style", type: "enum", default: "trestle", options: ["trestle", "pedestal"], optionLabels: ["Braced trestle", "Pedestal column"], group: "structure" },
        { id: "legCount", label: "Legs", type: "int", default: 4, min: 4, max: 8, group: "structure", visibleIf: "=supportStyle == 'trestle'" },
        { id: "tierCount", label: "Bracing tiers", type: "int", default: 3, min: 1, max: 5, group: "structure", visibleIf: "=supportStyle == 'trestle'" },
        { id: "batterAngle", label: "Leg batter", type: "number", default: 7, min: 0, max: 14, unit: "deg", group: "structure", visibleIf: "=supportStyle == 'trestle'" },
        { id: "tankBottom", label: "Tank bottom", type: "enum", default: "flat", options: ["flat", "hemisphere", "cone"], optionLabels: ["Flat timber deck", "Hemispherical belly", "Conical hopper"], group: "structure" },

        // --- Tank and roof ---
        { id: "roofStyle", label: "Roof style", type: "enum", default: "cone", options: ["cone", "dome"], optionLabels: ["Conical roof", "Hemispherical dome"], group: "tank" },
        { id: "roofPitch", label: "Cone pitch", type: "number", default: 28, min: 15, max: 42, unit: "deg", group: "tank", visibleIf: "=roofStyle == 'cone'" },
        { id: "hoops", label: "Tension hoops", type: "bool", default: true, group: "tank" },
        { id: "hoopCount", label: "Hoop count", type: "int", default: 7, min: 3, max: 16, group: "tank", visibleIf: "=hoops" },
        { id: "catwalk", label: "Catwalk & railing", type: "bool", default: true, group: "tank" },
        { id: "roofBeacon", label: "Warning beacon", type: "bool", default: false, group: "tank" },

        // --- Riser and ladder ---
        { id: "riserPipe", label: "Central riser pipe", type: "bool", default: true, group: "access" },
        { id: "ladder", label: "Access ladder", type: "bool", default: true, group: "access" },
        { id: "safetyCage", label: "Ladder safety cage", type: "bool", default: false, group: "access", visibleIf: "=ladder" },

        // --- Materials ---
        { id: "tankFinish", label: "Tank walls", type: "material", default: "wood.weathered", materials: ["wood", "metal", "paint", "masonry"], group: "materials" },
        { id: "roofFinish", label: "Roof", type: "material", default: "roofing.cedar", materials: ["roofing", "metal", "paint", "wood"], group: "materials" },
        { id: "structureFinish", label: "Tower structure", type: "material", default: "wood.weathered", materials: ["wood", "metal", "masonry", "paint"], group: "materials" },
        { id: "trimFinish", label: "Hoops, catwalk & ladder", type: "material", default: "metal.rust", materials: ["metal", "paint", "wood"], group: "materials" },
        { id: "foundationFinish", label: "Foundations", type: "material", default: "masonry.concrete", materials: ["masonry", "stone"], group: "materials" },
        { id: "beaconFinish", label: "Beacon glow", type: "material", default: "glow.red", materials: ["glow"], group: "materials", visibleIf: "=roofBeacon" },
        { id: "seed", label: "Seed", type: "seed", default: 42, group: "materials", variation: 0 },
    ],
    derived: {
        R: "=tankDiameter / 2",
        plinthH: 0.45,
        deckY: "=towerHeight",
        bellyH: "=tankBottom == 'flat' ? 0 : (tankBottom == 'hemisphere' ? R * 0.52 : R * 0.45)",
        yTankTop: "=deckY + tankHeight",

        // Roof dimensions.
        eaveR: "=R + 0.24",
        coneH: "=eaveR * tan(rad(roofPitch))",
        domeH: "=R * 0.72",
        roofH: "=roofStyle == 'cone' ? coneH : domeH",
        yApex: "=yTankTop + roofH",
        finialH: "=clamp(R * 0.22, 0.35, 0.75)",

        // Trestle geometry.
        topLegR: "=R * 0.86",
        legRun: "=(deckY - plinthH) * tan(rad(batterAngle))",
        botLegR: "=topLegR + legRun",
        tierH: "=(deckY - plinthH) / tierCount",

        // Pedestal geometry.
        pedR: "=clamp(R * 0.36, 0.55, 1.35)",

        // Catwalk & ladder.
        catwalkR: "=R + 0.58",
        nPosts: "=max(8, round(catwalkR * 4.5))",
        ladderZ: "=(catwalk ? catwalkR : R) + 0.12",
        ladderY0: 0.35,
        ladderTop: "=yTankTop + 0.22",
        ladderH: "=ladderTop - ladderY0",
        nRungs: "=max(6, floor(ladderH / 0.32))",
        cageStartY: 2.5,
        cageH: "=max(0, ladderTop - cageStartY)",
        nCageHoops: "=max(2, floor(cageH / 1.15) + 1)",
        hasCage: "=ladder && safetyCage && cageH > 0.8",
    },
    rules: [
        { check: "=tankHeight >= tankDiameter * 0.42", message: "The tank is too squat for its diameter." },
        { check: "=supportStyle != 'trestle' || towerHeight >= tierCount * 1.3 + 0.6", message: "The tower is too short for that many bracing tiers." },
        { check: "=towerHeight - bellyH >= 2.2", message: "The tank belly hangs too close to the ground." },
    ],
    regions: {
        tank: { label: "Tank walls", material: "=tankFinish" },
        roof: { label: "Roof", material: "=roofFinish" },
        structure: { label: "Tower structure", material: "=structureFinish" },
        trim: { label: "Hoops, catwalk & ladder", material: "=trimFinish" },
        foundation: { label: "Foundations", material: "=foundationFinish" },
        beacon: { label: "Warning beacon", material: "=beaconFinish" },
    },
    presets: [
        { name: "Timber ranch tower", values: {} },
        {
            name: "Municipal steel",
            values: {
                supportStyle: "trestle", towerHeight: 13.5, tankDiameter: 5.6, tankHeight: 4.8,
                legCount: 6, tierCount: 4, batterAngle: 6, tankBottom: "hemisphere",
                roofStyle: "dome", hoops: false, catwalk: true, roofBeacon: true, safetyCage: true,
                tankFinish: "paint.sage", roofFinish: "paint.white", structureFinish: "metal.steel",
                trimFinish: "metal.steel", foundationFinish: "masonry.concrete", beaconFinish: "glow.red",
            },
        },
        {
            name: "Pedestal water sphere",
            values: {
                supportStyle: "pedestal", towerHeight: 12.0, tankDiameter: 5.2, tankHeight: 4.2,
                tankBottom: "hemisphere", roofStyle: "dome", hoops: false, catwalk: true,
                roofBeacon: true, safetyCage: true,
                tankFinish: "paint.white", roofFinish: "paint.white", structureFinish: "paint.white",
                trimFinish: "metal.aluminum", foundationFinish: "masonry.concrete", beaconFinish: "glow.amber",
            },
        },
        {
            name: "Wasteland salvage",
            values: {
                supportStyle: "trestle", towerHeight: 8.5, tankDiameter: 4.0, tankHeight: 3.4,
                legCount: 4, tierCount: 3, batterAngle: 9, tankBottom: "cone",
                roofStyle: "cone", roofPitch: 24, hoops: true, hoopCount: 6, catwalk: true,
                roofBeacon: false, safetyCage: false,
                tankFinish: "metal.corrugatedRust", roofFinish: "metal.rust", structureFinish: "metal.rustDark",
                trimFinish: "metal.rust", foundationFinish: "masonry.darkConcrete",
            },
        },
    ],
    nodes: [
        // ================= Trestle Support Structure =================
        // Concrete footing piers at y = 0.
        {
            id: "footings", type: "mesh.cylinder", when: "=supportStyle == 'trestle'", repeat: "=legCount",
            radius: 0.34, height: "=plinthH", segments: 12, bevel: 0.02, bevelSegments: 2,
            at: [legX("botLegR", "index"), 0, legZ("botLegR", "index")],
            region: "foundation",
        },
        // Battered trestle legs from footing top to tank grillage.
        {
            id: "trestleLegs", type: "mesh.sweep", when: "=supportStyle == 'trestle'", repeat: "=legCount",
            path: [
                [legX("botLegR", "index"), "=plinthH - 0.02", legZ("botLegR", "index")],
                [legX("topLegR", "index"), "=deckY", legZ("topLegR", "index")],
            ],
            radius: 0.13, sides: 8, region: "structure",
        },
        // Horizontal tier girts connecting adjacent legs at each tier level.
        {
            id: "tierGirts", type: "mesh.sweep", when: "=supportStyle == 'trestle'", repeat: "=legCount * tierCount",
            path: [
                [
                    legX("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "index % legCount"),
                    "=plinthH + (floor(index / legCount) + 1) * tierH - 0.04",
                    legZ("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "index % legCount"),
                ],
                [
                    legX("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "(index % legCount) + 1"),
                    "=plinthH + (floor(index / legCount) + 1) * tierH - 0.04",
                    legZ("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "(index % legCount) + 1"),
                ],
            ],
            radius: 0.065, sides: 6, region: "structure",
        },
        // Diagonal X-bracing (forward & reverse) across every bay.
        {
            id: "xBraceA", type: "mesh.sweep", when: "=supportStyle == 'trestle'", repeat: "=legCount * tierCount",
            path: [
                [
                    legX("lerp(botLegR, topLegR, floor(index / legCount) / tierCount)", "index % legCount"),
                    "=plinthH + floor(index / legCount) * tierH + 0.04",
                    legZ("lerp(botLegR, topLegR, floor(index / legCount) / tierCount)", "index % legCount"),
                ],
                [
                    legX("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "(index % legCount) + 1"),
                    "=plinthH + (floor(index / legCount) + 1) * tierH - 0.06",
                    legZ("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "(index % legCount) + 1"),
                ],
            ],
            radius: 0.032, sides: 6, region: "trim",
        },
        {
            id: "xBraceB", type: "mesh.sweep", when: "=supportStyle == 'trestle'", repeat: "=legCount * tierCount",
            path: [
                [
                    legX("lerp(botLegR, topLegR, floor(index / legCount) / tierCount)", "(index % legCount) + 1"),
                    "=plinthH + floor(index / legCount) * tierH + 0.04",
                    legZ("lerp(botLegR, topLegR, floor(index / legCount) / tierCount)", "(index % legCount) + 1"),
                ],
                [
                    legX("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "index % legCount"),
                    "=plinthH + (floor(index / legCount) + 1) * tierH - 0.06",
                    legZ("lerp(botLegR, topLegR, (floor(index / legCount) + 1) / tierCount)", "index % legCount"),
                ],
            ],
            radius: 0.032, sides: 6, region: "trim",
        },

        // ================= Pedestal Support Structure =================
        {
            id: "pedestalBase", type: "mesh.cylinder", when: "=supportStyle == 'pedestal'",
            radius: "=pedR * 1.95", height: "=plinthH", segments: 32, bevel: 0.03, bevelSegments: 2,
            at: [0, 0, 0], region: "foundation",
        },
        {
            id: "pedestalSkirt", type: "mesh.cone", when: "=supportStyle == 'pedestal'",
            bottomRadius: "=pedR * 1.75", topRadius: "=pedR", height: 1.1, segments: 32,
            at: [0, "=plinthH", 0], region: "structure",
        },
        {
            id: "pedestalShaft", type: "mesh.cylinder", when: "=supportStyle == 'pedestal'",
            radius: "=pedR", height: "=max(0.5, deckY - plinthH - 2.3)", segments: 32,
            at: [0, "=plinthH + 1.05", 0], region: "structure",
        },
        {
            id: "pedestalCapital", type: "mesh.cone", when: "=supportStyle == 'pedestal'",
            bottomRadius: "=pedR", topRadius: "=R * 0.92", height: 1.35, segments: 36,
            at: [0, "=deckY - 1.35", 0], region: "structure",
        },

        // ================= Tank Grillage / Belly =================
        // Flat deck platform & under-tank joists.
        {
            id: "tankDeck", type: "mesh.cylinder", when: "=tankBottom == 'flat'",
            radius: "=R + 0.14", height: 0.18, segments: 40, bevel: 0.02, bevelSegments: 2,
            at: [0, "=deckY - 0.18", 0], region: "structure",
        },
        // Hemispherical belly (lathe).
        {
            id: "bellyProfile", type: "curve.points", when: "=tankBottom == 'hemisphere'", output: false, closed: false,
            points: bellyProfile("R", "bellyH"),
        },
        {
            id: "tankBellyHemi", type: "mesh.lathe", when: "=tankBottom == 'hemisphere'",
            profile: "@bellyProfile", segments: 40, smoothAngle: 50,
            at: [0, "=deckY", 0], region: "tank",
        },
        // Conical hopper bottom.
        {
            id: "tankBellyCone", type: "mesh.cone", when: "=tankBottom == 'cone'",
            bottomRadius: "=R * 0.24", topRadius: "=R", height: "=bellyH", segments: 40,
            at: [0, "=deckY - bellyH", 0], region: "tank",
        },

        // ================= Tank Body & Tension Hoops =================
        {
            id: "tankBody", type: "mesh.cylinder",
            radius: "=R", height: "=tankHeight", segments: 48, bevel: 0.02, bevelSegments: 2,
            at: [0, "=deckY", 0], region: "tank",
        },
        {
            id: "tankHoops", type: "mesh.torus", when: "=hoops", repeat: "=hoopCount",
            major: "=R + 0.018", minor: 0.022, segments: 48, sides: 8,
            at: [0, "=deckY + 0.2 + (index / max(1, hoopCount - 1)) * (tankHeight - 0.4)", 0],
            region: "trim",
        },
        {
            id: "eaveCollar", type: "mesh.cylinder",
            radius: "=R + 0.08", height: 0.12, segments: 48, bevel: 0.015, bevelSegments: 2,
            at: [0, "=yTankTop - 0.05", 0], region: "trim",
        },

        // ================= Roof & Finial / Beacon =================
        {
            id: "coneRoof", type: "mesh.cone", when: "=roofStyle == 'cone'",
            bottomRadius: "=eaveR", topRadius: 0.06, height: "=coneH", segments: 48, bevel: 0.015,
            at: [0, "=yTankTop", 0], region: "roof",
        },
        {
            id: "domeProfile", type: "curve.points", when: "=roofStyle == 'dome'", output: false, closed: false,
            points: domeProfile("R + 0.06", "domeH"),
        },
        {
            id: "domeRoof", type: "mesh.lathe", when: "=roofStyle == 'dome'",
            profile: "@domeProfile", segments: 48, smoothAngle: 50,
            at: [0, "=yTankTop", 0], region: "roof",
        },
        // Apex finial / vent mast.
        {
            id: "finialNeck", type: "mesh.cylinder",
            radius: 0.14, height: "=finialH * 0.45", segments: 16,
            at: [0, "=yApex - 0.05", 0], region: "trim",
        },
        {
            id: "finialSpire", type: "mesh.cone",
            bottomRadius: 0.08, topRadius: 0.015, height: "=finialH * 0.65", segments: 12,
            at: [0, "=yApex - 0.05 + finialH * 0.45", 0], region: "trim",
        },
        // Optional glowing warning beacon.
        {
            id: "beaconBulb", type: "mesh.sphere", when: "=roofBeacon",
            radius: 0.12, segments: 16, rings: 10,
            at: [0, "=yApex + finialH + 0.05", 0], region: "beacon",
        },

        // ================= Catwalk & Perimeter Railing =================
        {
            id: "catwalkProfile", type: "curve.points", when: "=catwalk", output: false, closed: true,
            points: [["=R - 0.02", 0], ["=catwalkR", 0], ["=catwalkR", 0.06], ["=R - 0.02", 0.06]],
        },
        {
            id: "catwalkDeck", type: "mesh.lathe", when: "=catwalk",
            profile: "@catwalkProfile", segments: 48,
            at: [0, "=deckY - 0.06", 0], region: "trim",
        },
        {
            id: "catwalkPosts", type: "mesh.cylinder", when: "=catwalk", repeat: "=nPosts",
            radius: 0.022, height: 1.08, segments: 8,
            at: ["=(catwalkR - 0.04) * sin(rad(index * 360 / nPosts))", "=deckY", "=(catwalkR - 0.04) * cos(rad(index * 360 / nPosts))"],
            region: "trim",
        },
        {
            id: "catwalkTopRail", type: "mesh.torus", when: "=catwalk",
            major: "=catwalkR - 0.04", minor: 0.022, segments: 48, sides: 8,
            at: [0, "=deckY + 1.06", 0], region: "trim",
        },
        {
            id: "catwalkMidRail", type: "mesh.torus", when: "=catwalk",
            major: "=catwalkR - 0.04", minor: 0.016, segments: 48, sides: 8,
            at: [0, "=deckY + 0.55", 0], region: "trim",
        },

        // ================= Central Riser Pipe =================
        {
            id: "riserVault", type: "mesh.cylinder", when: "=riserPipe && supportStyle == 'trestle'",
            radius: 0.45, height: 0.35, segments: 20, bevel: 0.02, bevelSegments: 2,
            at: [0, 0, 0], region: "foundation",
        },
        {
            id: "riserColumn", type: "mesh.cylinder", when: "=riserPipe && supportStyle == 'trestle'",
            radius: 0.21, height: "=max(0.5, deckY - bellyH - 0.2)", segments: 18,
            at: [0, 0.32, 0], region: "trim",
        },
        {
            id: "riserFlanges", type: "mesh.cylinder", when: "=riserPipe && supportStyle == 'trestle'", repeat: "=tierCount",
            radius: 0.27, height: 0.07, segments: 18,
            at: [0, "=plinthH + (index + 0.5) * tierH", 0], region: "structure",
        },

        // ================= Access Ladder & Safety Cage (+Z) =================
        {
            id: "ladderRails", type: "mesh.box", when: "=ladder", repeat: 2,
            size: [0.036, "=ladderH", 0.06], radius: 0.006, segments: 1,
            at: ["=(index == 0 ? -1 : 1) * 0.22", "=ladderY0 + ladderH / 2", "=ladderZ"],
            region: "trim",
        },
        {
            id: "ladderRungs", type: "mesh.cylinder", when: "=ladder", repeat: "=nRungs",
            radius: 0.015, height: 0.44, segments: 8, rotate: [0, 0, -90],
            at: [-0.22, "=ladderY0 + 0.18 + index * (ladderH - 0.32) / max(1, nRungs - 1)", "=ladderZ"],
            region: "trim",
        },
        {
            id: "ladderTankBrackets", type: "mesh.box", when: "=ladder", repeat: 2,
            size: [0.04, 0.05, "=catwalk ? catwalkR - R + 0.14 : 0.14"],
            at: ["=(index == 0 ? -1 : 1) * 0.22", "=deckY + tankHeight * 0.55", "=ladderZ - (catwalk ? (catwalkR - R + 0.14) / 2 : 0.07)"],
            region: "trim",
        },
        {
            id: "cageHoops", type: "mesh.torus", when: "=hasCage", repeat: "=nCageHoops",
            major: 0.38, minor: 0.014, segments: 20, sides: 6,
            at: [0, "=cageStartY + index * cageH / max(1, nCageHoops - 1)", "=ladderZ + 0.28"],
            region: "trim",
        },
        {
            id: "cageBars", type: "mesh.cylinder", when: "=hasCage", repeat: 5,
            radius: 0.012, height: "=cageH", segments: 8,
            at: ["=0.38 * sin(rad(-70 + index * 35))", "=cageStartY", "=ladderZ + 0.28 + 0.38 * cos(rad(-70 + index * 35))"],
            region: "trim",
        },
    ],
    limits: { maxSize: 35, minSize: 2.0, maxTriangles: 150000 },
};

export default waterTowerDef;
