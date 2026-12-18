import type { ObjectDef } from "../mesha_object";

/**
 * Workshop wrench resting on y = 0 along Z:
 * combination (open + box end), double open-end, adjustable crescent, and pipe wrench.
 */
const wrench: ObjectDef = {
    id: "mechanical.wrench",
    name: "Wrench",
    category: "Mechanical",
    tags: ["wrench", "spanner", "crescent", "pipe wrench", "ratchet", "tool", "workshop"],
    description: "Combination, double open-end, adjustable crescent, or pipe wrench with real jaw openings and knurled adjustment hardware.",
    featured: ["style", "length", "jawSize", "jawOpen", "cushionGrip", "bodyFinish", "jawFinish"],
    groups: [
        { id: "form", label: "Type & Size" },
        { id: "details", label: "Jaws & Handle" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        {
            id: "style", label: "Style", type: "enum", default: "combination",
            options: ["combination", "open_end", "adjustable", "pipe"],
            optionLabels: ["Combination", "Double open-end", "Adjustable crescent", "Pipe wrench"],
            group: "form",
        },
        { id: "length", label: "Length", type: "number", default: 0.25, min: 0.15, max: 0.42, unit: "m", decimals: 3, group: "form" },
        { id: "jawSize", label: "Head scale", type: "number", default: 1.0, min: 0.7, max: 1.45, group: "form" },
        { id: "jawOpen", label: "Jaw opening", type: "number", default: 0.35, min: 0, max: 1, group: "details", visibleIf: "=style == 'adjustable' || style == 'pipe'" },
        { id: "handleWidth", label: "Beam width", type: "number", default: 0.020, min: 0.012, max: 0.032, unit: "m", decimals: 3, group: "form" },
        { id: "thickness", label: "Beam thickness", type: "number", default: 0.008, min: 0.005, max: 0.016, unit: "m", decimals: 3, group: "form" },
        { id: "recessedPanel", label: "I-beam recess", type: "bool", default: true, group: "details", visibleIf: "=style != 'pipe'" },
        { id: "ratcheting", label: "Ratchet collar", type: "bool", default: false, group: "details", visibleIf: "=style == 'combination'" },
        { id: "cushionGrip", label: "Cushion grip", type: "bool", default: false, group: "details" },
        { id: "bodyFinish", label: "Body", type: "material", default: "metal.chrome", materials: ["metal", "paint"], group: "materials" },
        { id: "jawFinish", label: "Jaws & hardware", type: "material", default: "metal.steel", materials: ["metal"], group: "materials" },
        { id: "gripFinish", label: "Cushion grip", type: "material", default: "rubber.black", materials: ["rubber", "plastic"], group: "materials", visibleIf: "=cushionGrip" },
        { id: "seed", label: "Seed", type: "seed", default: 202, group: "materials", variation: 0 },
    ],
    derived: {
        isCombo: "=style == 'combination'",
        isOpen: "=style == 'open_end'",
        isAdj: "=style == 'adjustable'",
        isPipe: "=style == 'pipe'",
        L: "=length",
        W: "=isPipe ? max(handleWidth, 0.024) : handleWidth",
        T: "=thickness",
        headT: "=isPipe ? T * 2.0 : (isAdj ? T * 1.35 : T * 1.15)",
        gripT: "=T * (cushionGrip ? 1.45 : 1)",
        wormR: "=T * 0.72",
        nutR: "=T * 1.25",
        yAxis: "=isPipe ? max(headT / 2, nutR) : (isAdj ? max(headT / 2, wormR, gripT / 2) : max(headT / 2, gripT / 2))",
        // Head dimensions
        headR: "=0.022 * jawSize",
        jawGap: "=0.015 * jawSize",
        jawLen: "=0.024 * jawSize",
        zFront: "=L / 2 - headR * 1.1",
        zBack: "=-L / 2 + headR * 1.1",
        beamLen: "=max(0.06, L - headR * 2.6)",
        // Adjustable jaw slide
        adjSlide: "=jawOpen * 0.018 * jawSize",
        // Pipe wrench jaw slide
        pipeSlide: "=jawOpen * 0.026 * jawSize",
    },
    rules: [
        { check: "=L >= headR * 4.5", message: "Wrench length is too short for the selected head size." },
        { check: "=W >= 0.010 && T >= 0.004", message: "Wrench beam is too thin." },
    ],
    regions: {
        body: { label: "Body", material: "=bodyFinish" },
        jaw: { label: "Jaws & hardware", material: "=jawFinish" },
        grip: { label: "Cushion grip", material: "=gripFinish" },
        dark: { label: "Recesses", material: "metal.black" },
    },
    presets: [
        { name: "Chrome combination wrench", values: {} },
        { name: "Adjustable crescent", values: { style: "adjustable", length: 0.25, jawOpen: 0.4, bodyFinish: "metal.steel", jawFinish: "metal.black" } },
        { name: "Heavy-duty pipe wrench", values: { style: "pipe", length: 0.35, jawSize: 1.15, jawOpen: 0.45, bodyFinish: "paint.terracotta", jawFinish: "metal.black" } },
        { name: "Double open-end spanner", values: { style: "open_end", length: 0.22, jawSize: 0.9, bodyFinish: "metal.chrome" } },
        { name: "Insulated black-oxide", values: { style: "combination", cushionGrip: true, ratcheting: true, bodyFinish: "metal.black", gripFinish: "plastic.red" } },
    ],
    nodes: [
        // ===== Main Handle Beam =====
        {
            id: "beam", type: "mesh.box", when: "=!isPipe",
            size: ["=W", "=T", "=beamLen"], radius: "=min(T * 0.35, 0.003)",
            at: [0, "=yAxis", 0],
            region: "body",
        },
        {
            id: "beamRecessTop", type: "mesh.box", when: "=recessedPanel && !isPipe && !cushionGrip",
            size: ["=W * 0.46", 0.0012, "=beamLen * 0.72"], radius: 0.0005,
            at: [0, "=yAxis + T / 2 - 0.0003", 0],
            region: "dark",
        },
        {
            id: "cushionGripMesh", type: "mesh.box", when: "=cushionGrip",
            size: ["=W * 1.24", "=gripT", "=beamLen * (isAdj || isPipe ? 0.65 : 0.56)"], radius: "=min(gripT * 0.42, 0.005)",
            at: [0, "=yAxis", "=isAdj || isPipe ? -L * 0.14 : 0"],
            region: "grip",
        },

        // ===== 1. Open-End Jaw at +Z (Combination & Double Open-End) =====
        {
            id: "openHeadNeck", type: "mesh.box", when: "=isCombo || isOpen",
            size: ["=headR * 1.75", "=headT", "=headR * 0.95"], radius: "=headT * 0.25",
            at: [0, "=yAxis", "=zFront - headR * 0.1"],
            region: "body",
        },
        {
            id: "openJawLeft", type: "mesh.box", when: "=isCombo || isOpen",
            size: ["=headR * 0.58", "=headT", "=jawLen"], radius: "=headT * 0.22",
            at: ["=-(jawGap / 2 + headR * 0.29)", "=yAxis", "=zFront + jawLen * 0.55"],
            region: "jaw",
        },
        {
            id: "openJawRight", type: "mesh.box", when: "=isCombo || isOpen",
            size: ["=headR * 0.58", "=headT", "=jawLen"], radius: "=headT * 0.22",
            at: ["=jawGap / 2 + headR * 0.29", "=yAxis", "=zFront + jawLen * 0.55"],
            region: "jaw",
        },

        // ===== 2. Box-End Ring at -Z (Combination) =====
        {
            id: "boxEndRing", type: "mesh.torus", when: "=isCombo",
            major: "=headR * 0.72", minor: "=headR * 0.26", segments: 24, sides: 12,
            at: [0, "=yAxis", "=zBack - headR * 0.15"],
            scale: [1, "=headT / (headR * 0.52)", 1],
            region: "body",
        },
        {
            id: "ratchetCollar", type: "mesh.torus", when: "=isCombo && ratcheting",
            major: "=headR * 0.62", minor: "=headR * 0.12", segments: 24, sides: 10,
            at: [0, "=yAxis + headT * 0.38", "=zBack - headR * 0.15"],
            region: "jaw",
        },

        // ===== 3. Second Open-End Jaw at -Z (Double Open-End) =====
        {
            id: "openBackNeck", type: "mesh.box", when: "=isOpen",
            size: ["=headR * 1.55", "=headT", "=headR * 0.85"], radius: "=headT * 0.25",
            at: [0, "=yAxis", "=zBack + headR * 0.1"],
            region: "body",
        },
        {
            id: "openBackJawLeft", type: "mesh.box", when: "=isOpen",
            size: ["=headR * 0.50", "=headT", "=jawLen * 0.85"], radius: "=headT * 0.22",
            at: ["=-(jawGap * 0.42 + headR * 0.25)", "=yAxis", "=zBack - jawLen * 0.45"],
            region: "jaw",
        },
        {
            id: "openBackJawRight", type: "mesh.box", when: "=isOpen",
            size: ["=headR * 0.50", "=headT", "=jawLen * 0.85"], radius: "=headT * 0.22",
            at: ["=jawGap * 0.42 + headR * 0.25", "=yAxis", "=zBack - jawLen * 0.45"],
            region: "jaw",
        },

        // ===== 4. Adjustable Crescent Wrench =====
        {
            id: "adjTailRing", type: "mesh.torus", when: "=isAdj",
            major: "=W * 0.44", minor: "=T * 0.36", segments: 20, sides: 10,
            at: [0, "=yAxis", "=-L / 2 + W * 0.45"],
            region: "body",
        },
        {
            id: "adjHeadBase", type: "mesh.box", when: "=isAdj",
            size: ["=headR * 1.85", "=headT", "=headR * 1.35"], radius: "=headT * 0.28",
            at: ["=-headR * 0.18", "=yAxis", "=zFront - headR * 0.15"],
            region: "body",
        },
        {
            id: "adjFixedJaw", type: "mesh.box", when: "=isAdj",
            size: ["=headR * 0.72", "=headT * 0.92", "=jawLen * 1.15"], radius: "=headT * 0.20",
            at: ["=-headR * 0.62", "=yAxis", "=zFront + jawLen * 0.65"],
            region: "jaw",
        },
        {
            id: "adjMovingJaw", type: "mesh.box", when: "=isAdj",
            size: ["=headR * 0.68", "=headT * 0.90", "=jawLen * 1.10"], radius: "=headT * 0.20",
            at: ["=headR * 0.18 + adjSlide", "=yAxis", "=zFront + jawLen * 0.62"],
            region: "jaw",
        },
        {
            id: "adjWormScrew", type: "mesh.cylinder", when: "=isAdj",
            radius: "=wormR", height: "=headR * 0.85", segments: 20, bevel: 0.001,
            rotate: [0, 0, -90], at: ["=-headR * 0.42", "=yAxis", "=zFront - headR * 0.08"],
            region: "dark",
        },

        // ===== 5. Pipe Wrench =====
        {
            id: "pipeHandle", type: "mesh.box", when: "=isPipe",
            size: ["=W", "=headT * 0.72", "=L * 0.68"], radius: "=headT * 0.22",
            at: [0, "=yAxis", "=-L * 0.12"],
            region: "body",
        },
        {
            id: "pipeCollar", type: "mesh.box", when: "=isPipe",
            size: ["=W * 1.45", "=headT", "=headR * 1.55"], radius: "=headT * 0.2",
            at: ["=W * 0.14", "=yAxis", "=zFront - headR * 0.35"],
            region: "body",
        },
        {
            id: "pipeHeelJaw", type: "mesh.box", when: "=isPipe",
            size: ["=headR * 0.85", "=headT * 0.88", "=jawLen * 0.85"], radius: 0.002,
            at: ["=-W * 0.18", "=yAxis", "=zFront + jawLen * 0.42"],
            region: "jaw",
        },
        {
            id: "pipeHookShank", type: "mesh.cylinder", when: "=isPipe",
            radius: "=T * 0.55", height: "=headR * 2.2", segments: 12,
            rotate: [90, 0, 0], at: ["=W * 0.38", "=yAxis", "=zFront - headR * 1.15 + pipeSlide"],
            region: "jaw",
        },
        {
            id: "pipeHookJaw", type: "mesh.box", when: "=isPipe",
            size: ["=headR * 1.15", "=headT * 0.88", "=jawLen * 0.72"], radius: 0.002,
            at: ["=W * 0.04", "=yAxis", "=zFront + jawLen * 0.75 + pipeSlide"],
            region: "jaw",
        },
        {
            id: "pipeAdjustNut", type: "mesh.cylinder", when: "=isPipe",
            radius: "=nutR", height: "=headR * 0.58", segments: 20, bevel: 0.0015,
            rotate: [90, 0, 0], at: ["=W * 0.38", "=yAxis", "=zFront - headR * 0.42"],
            region: "dark",
        },
    ],
    limits: { maxSize: 0.6, minSize: 0.05, maxTriangles: 20000 },
};

export default wrench;
