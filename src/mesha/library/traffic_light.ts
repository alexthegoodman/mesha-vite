import type { ObjectDef } from "../mesha_object";

// A street intersection traffic signal centered at X = 0, Z = 0, resting on y = 0, with signal
// lenses facing +Z. Supports both cantilevered mast-arm signals (with 1–3 overhead heads,
// street-name sign, and optional NEMA controller box) and upright corner post signals, with
// hollow extruded lens visors, backplates, and a pedestrian crosswalk signal.

const VISOR_N = 8;
const visorProfile = (rOut: number, rIn: number): [number, number][] => {
    const outer: [number, number][] = [];
    const inner: [number, number][] = [];
    for (let k = 0; k <= VISOR_N; k++) {
        const a = -25 + (230 * k) / VISOR_N;
        const rad = (a * Math.PI) / 180;
        outer.push([Number((rOut * Math.cos(rad)).toFixed(4)), Number((rOut * Math.sin(rad)).toFixed(4))]);
    }
    for (let k = VISOR_N; k >= 0; k--) {
        const a = -25 + (230 * k) / VISOR_N;
        const rad = (a * Math.PI) / 180;
        inner.push([Number((rIn * Math.cos(rad)).toFixed(4)), Number((rIn * Math.sin(rad)).toFixed(4))]);
    }
    return [...outer, ...inner];
};

export const trafficLightDef: ObjectDef = {
    id: "street.traffic_light",
    name: "Traffic Light",
    category: "Street",
    tags: [
        "traffic light", "traffic signal", "stoplight", "signal", "crosswalk", "pedestrian",
        "intersection", "street", "urban", "cyberpunk", "road", "mast arm", "wasteland",
    ],
    description: "A street intersection traffic signal on a post or cantilevered mast arm with hooded red, amber and green lamps, optional pedestrian crosswalk signal, street sign and controller box.",
    featured: ["style", "poleHeight", "armLength", "activeLight", "headCount", "pedSignal", "poleFinish", "housingFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "signal", label: "Signal & fittings" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "poleHeight", label: "Pole height", type: "number", default: 6.2, min: 3.0, max: 8.5, unit: "m", group: "size" },
        { id: "armLength", label: "Mast arm length", type: "number", default: 5.5, min: 2.5, max: 9.0, unit: "m", group: "size", visibleIf: "=style == 'mast'" },
        { id: "headCount", label: "Overhead heads", type: "int", default: 2, min: 1, max: 3, group: "size", visibleIf: "=style == 'mast'" },

        // --- Signal & fittings ---
        { id: "style", label: "Mount style", type: "enum", default: "mast", options: ["mast", "post"], optionLabels: ["Cantilevered mast arm", "Corner post"], group: "signal" },
        { id: "activeLight", label: "Active signal", type: "enum", default: "green", options: ["red", "amber", "green", "off"], optionLabels: ["Red (Stop)", "Amber (Caution)", "Green (Go)", "Off / Dark"], group: "signal" },
        { id: "backplate", label: "Contrast backplate", type: "bool", default: true, group: "signal" },
        { id: "pedSignal", label: "Pedestrian crosswalk signal", type: "bool", default: true, group: "signal" },
        { id: "streetSign", label: "Street-name sign", type: "bool", default: true, group: "signal", visibleIf: "=style == 'mast'" },
        { id: "controllerBox", label: "Controller cabinet", type: "bool", default: true, group: "signal" },

        // --- Materials ---
        { id: "poleFinish", label: "Pole & arm", type: "material", default: "metal.steel", materials: ["metal", "paint"], group: "materials" },
        { id: "housingFinish", label: "Signal housing", type: "material", default: "paint.ochre", materials: ["paint", "metal", "plastic"], group: "materials" },
        { id: "trimFinish", label: "Visors, backplate & hardware", type: "material", default: "metal.black", materials: ["metal", "plastic", "paint"], group: "materials" },
        { id: "signFinish", label: "Street-name sign", type: "material", default: "paint.brunswick", materials: ["paint", "metal"], group: "materials", visibleIf: "=style == 'mast' && streetSign" },
        { id: "foundationFinish", label: "Base plinth", type: "material", default: "masonry.concrete", materials: ["masonry", "stone"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 19, group: "materials", variation: 0 },
    ],
    derived: {
        plinthH: 0.24,
        poleBotR: "=style == 'mast' ? 0.16 : 0.095",
        poleTopR: "=style == 'mast' ? 0.105 : 0.075",
        armY: "=poleHeight - 0.35",
        armTipY: "=armY + 0.42",

        // Head spacing along mast arm (+X).
        headStartX: "=armLength * 0.42",
        headSpanX: "=armLength * 0.5",
        nHeads: "=style == 'mast' ? headCount : 1",
        headZ: "=style == 'mast' ? 0.16 : 0",
        headY: "=style == 'mast' ? armTipY - 0.18 : poleHeight + 0.42",
        lampStepY: 0.31,
    },
    rules: [
        { check: "=style != 'mast' || poleHeight >= 4.5", message: "A mast-arm pole must be at least 4.5 m tall for road clearance." },
        { check: "=style != 'mast' || armLength >= headCount * 1.4", message: "The mast arm is too short for that many signal heads." },
    ],
    regions: {
        pole: { label: "Pole & arm", material: "=poleFinish" },
        housing: { label: "Signal housing", material: "=housingFinish" },
        trim: { label: "Visors, backplate & hardware", material: "=trimFinish" },
        sign: { label: "Street-name sign", material: "=signFinish" },
        foundation: { label: "Base plinth", material: "=foundationFinish" },
        redLamp: { label: "Red lamp", material: "=activeLight == 'red' ? 'glow.red' : 'glass.tinted'" },
        amberLamp: { label: "Amber lamp", material: "=activeLight == 'amber' ? 'glow.amber' : 'glass.tinted'" },
        greenLamp: { label: "Green lamp", material: "=activeLight == 'green' ? 'glow.green' : 'glass.tinted'" },
        walkLamp: { label: "Crosswalk lamp", material: "=activeLight == 'off' ? 'glass.tinted' : (activeLight == 'red' ? 'glow.white' : 'glow.amber')" },
    },
    presets: [
        { name: "City mast arm", values: {} },
        {
            name: "Downtown corner post",
            values: {
                style: "post", poleHeight: 3.4, activeLight: "red", backplate: false,
                pedSignal: true, controllerBox: false,
                poleFinish: "metal.black", housingFinish: "paint.black", trimFinish: "metal.black",
            },
        },
        {
            name: "Highway 3-head signal",
            values: {
                style: "mast", poleHeight: 6.8, armLength: 7.2, headCount: 3, activeLight: "amber",
                backplate: true, pedSignal: false, streetSign: true,
                poleFinish: "metal.aluminum", housingFinish: "paint.ochre", trimFinish: "metal.black",
            },
        },
        {
            name: "Wasteland dead signal",
            values: {
                style: "mast", poleHeight: 5.8, armLength: 4.8, headCount: 2, activeLight: "off",
                backplate: true, pedSignal: true, streetSign: false, controllerBox: true,
                poleFinish: "metal.rust", housingFinish: "metal.rustYellow",
                trimFinish: "metal.rustDark", foundationFinish: "masonry.darkConcrete",
            },
        },
    ],
    nodes: [
        // ================= Base Plinth & Pole =================
        {
            id: "basePlinth", type: "mesh.cylinder",
            radius: "=poleBotR * 1.9", height: "=plinthH", segments: 16, bevel: 0.025, bevelSegments: 2,
            at: [0, 0, 0], region: "foundation",
        },
        {
            id: "baseFlange", type: "mesh.cylinder",
            radius: "=poleBotR * 1.45", height: 0.06, segments: 16, bevel: 0.01, bevelSegments: 1,
            at: [0, "=plinthH", 0], region: "trim",
        },
        {
            id: "poleShaft", type: "mesh.cone",
            bottomRadius: "=poleBotR", topRadius: "=poleTopR", height: "=poleHeight - plinthH", segments: 20,
            at: [0, "=plinthH", 0], region: "pole",
        },
        {
            id: "poleCap", type: "mesh.sphere",
            radius: "=poleTopR * 1.15", segments: 16, rings: 8,
            at: [0, "=poleHeight", 0], region: "trim",
        },

        // ================= Cantilevered Mast Arm (+X) =================
        {
            id: "armCollar", type: "mesh.cylinder", when: "=style == 'mast'",
            radius: "=poleTopR * 1.45", height: 0.26, segments: 16,
            at: [0, "=armY - 0.13", 0], region: "trim",
        },
        {
            id: "mastArmPath", type: "path.points", when: "=style == 'mast'", output: false, smooth: 8,
            points: [[0, "=armY", 0], ["=armLength * 0.25", "=armY + 0.28", 0], ["=armLength * 0.65", "=armTipY + 0.04", 0], ["=armLength", "=armTipY", 0]],
        },
        {
            id: "mastArm", type: "mesh.sweep", when: "=style == 'mast'",
            path: "@mastArmPath", radius: 0.075, sides: 14, region: "pole",
        },
        {
            id: "mastArmTipCap", type: "mesh.sphere", when: "=style == 'mast'",
            radius: 0.08, segments: 12, rings: 8,
            at: ["=armLength", "=armTipY", 0], region: "trim",
        },
        // Street-name sign mounted on mast arm.
        {
            id: "streetSignBoard", type: "mesh.box", when: "=style == 'mast' && streetSign",
            size: [1.55, 0.36, 0.035], radius: 0.01, segments: 1,
            at: ["=armLength * 0.26", "=armY + 0.24", 0.11], region: "sign",
        },
        {
            id: "streetSignClamp", type: "mesh.box", when: "=style == 'mast' && streetSign", repeat: 2,
            size: [0.06, 0.16, 0.16],
            at: ["=armLength * 0.26 + (index == 0 ? -0.45 : 0.45)", "=armY + 0.24", 0.05], region: "trim",
        },

        // ================= Signal Heads (1–3 on mast, 1 on post) =================
        {
            id: "signalBackplate", type: "mesh.box", when: "=backplate", repeat: "=nHeads",
            size: [0.48, 1.12, 0.025], radius: 0.02, segments: 2,
            at: ["=style == 'mast' ? (nHeads == 1 ? armLength * 0.72 : headStartX + index * headSpanX / (nHeads - 1)) : 0", "=headY", "=headZ - 0.12"],
            region: "trim",
        },
        {
            id: "signalHousing", type: "mesh.box", repeat: "=nHeads",
            size: [0.34, 0.98, 0.24], radius: 0.025, segments: 2,
            at: ["=style == 'mast' ? (nHeads == 1 ? armLength * 0.72 : headStartX + index * headSpanX / (nHeads - 1)) : 0", "=headY", "=headZ"],
            region: "housing",
        },
        {
            id: "signalHanger", type: "mesh.cylinder", when: "=style == 'mast'", repeat: "=nHeads",
            radius: 0.03, height: 0.28, segments: 10,
            at: ["=nHeads == 1 ? armLength * 0.72 : headStartX + index * headSpanX / (nHeads - 1)", "=headY + 0.48", 0.08],
            region: "trim",
        },

        // Hollow extruded visor hood shared across all 3×nHeads lenses.
        {
            id: "visorOutline", type: "curve.points", output: false, closed: true,
            points: visorProfile(0.125, 0.105),
        },
        {
            id: "visorGeo", type: "mesh.extrude", output: false,
            outline: "@visorOutline", height: 0.18, bevel: 0.005, bevelSegments: 1,
        },
        {
            id: "lensVisors", type: "geo.join", repeat: "=nHeads * 3", meshes: ["@visorGeo"],
            at: [
                "=style == 'mast' ? (nHeads == 1 ? armLength * 0.72 : headStartX + floor(index / 3) * headSpanX / (nHeads - 1)) : 0",
                "=headY + (1 - (index % 3)) * lampStepY",
                "=headZ + 0.12",
            ],
            region: "trim",
        },

        // Red, Amber, and Green circular lenses.
        {
            id: "redLenses", type: "mesh.cylinder", repeat: "=nHeads",
            radius: 0.095, height: 0.03, segments: 20, rotate: [90, 0, 0],
            at: ["=style == 'mast' ? (nHeads == 1 ? armLength * 0.72 : headStartX + index * headSpanX / (nHeads - 1)) : 0", "=headY + lampStepY", "=headZ + 0.11"],
            region: "redLamp",
        },
        {
            id: "amberLenses", type: "mesh.cylinder", repeat: "=nHeads",
            radius: 0.095, height: 0.03, segments: 20, rotate: [90, 0, 0],
            at: ["=style == 'mast' ? (nHeads == 1 ? armLength * 0.72 : headStartX + index * headSpanX / (nHeads - 1)) : 0", "=headY", "=headZ + 0.11"],
            region: "amberLamp",
        },
        {
            id: "greenLenses", type: "mesh.cylinder", repeat: "=nHeads",
            radius: 0.095, height: 0.03, segments: 20, rotate: [90, 0, 0],
            at: ["=style == 'mast' ? (nHeads == 1 ? armLength * 0.72 : headStartX + index * headSpanX / (nHeads - 1)) : 0", "=headY - lampStepY", "=headZ + 0.11"],
            region: "greenLamp",
        },

        // ================= Pedestrian Crosswalk Signal & Button =================
        {
            id: "pedHousing", type: "mesh.box", when: "=pedSignal",
            size: [0.36, 0.38, 0.22], radius: 0.02, segments: 2,
            at: [0, 2.35, "=poleBotR + 0.14"], region: "trim",
        },
        {
            id: "pedScreen", type: "mesh.box", when: "=pedSignal",
            size: [0.26, 0.28, 0.025], radius: 0.008, segments: 1,
            at: [0, 2.35, "=poleBotR + 0.25"], region: "walkLamp",
        },
        {
            id: "pedBracket", type: "mesh.box", when: "=pedSignal",
            size: [0.1, 0.08, 0.16],
            at: [0, 2.35, "=poleBotR + 0.02"], region: "trim",
        },
        {
            id: "pedButtonBox", type: "mesh.box", when: "=pedSignal",
            size: [0.12, 0.2, 0.08], radius: 0.01, segments: 1,
            at: [0, 1.15, "=poleBotR + 0.05"], region: "housing",
        },
        {
            id: "pedButton", type: "mesh.cylinder", when: "=pedSignal",
            radius: 0.022, height: 0.025, segments: 12, rotate: [90, 0, 0],
            at: [0, 1.15, "=poleBotR + 0.09"], region: "trim",
        },

        // ================= Ground Controller Cabinet (-X) =================
        {
            id: "cabinetPad", type: "mesh.box", when: "=controllerBox",
            size: [0.76, 0.14, 0.56], radius: 0.015, segments: 1,
            at: [-0.82, 0.07, 0], region: "foundation",
        },
        {
            id: "cabinetBody", type: "mesh.box", when: "=controllerBox",
            size: [0.64, 1.25, 0.46], radius: 0.02, segments: 2,
            at: [-0.82, 0.76, 0], region: "pole",
        },
        {
            id: "cabinetDoor", type: "mesh.box", when: "=controllerBox",
            size: [0.54, 1.08, 0.03], radius: 0.008, segments: 1,
            at: [-0.82, 0.76, 0.23], region: "trim",
        },
    ],
    limits: { maxSize: 20, minSize: 1.5, maxTriangles: 80000 },
};

export default trafficLightDef;
