import type { ObjectDef } from "../mesha_object";

/**
 * Hinged desktop stapler facing +Z: rubberized base pad, chrome anvil plate,
 * rear pivot pin, and an articulated upper arm with staple magazine.
 */
const stapler: ObjectDef = {
    id: "household.stapler",
    name: "Stapler",
    category: "Household",
    tags: ["stapler", "office", "desk", "stationery", "fastener"],
    description: "Hinged desktop stapler with rubber base, chrome anvil plate, and articulated upper arm.",
    featured: ["style", "length", "width", "openAngle", "bodyFinish", "metalFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Hinge" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "modern", options: ["modern", "retro", "compact"], optionLabels: ["Modern", "Retro metal", "Compact"], group: "layout" },
        { id: "length", label: "Length", type: "number", default: 0.165, min: 0.11, max: 0.21, unit: "m", group: "size" },
        { id: "width", label: "Width", type: "number", default: 0.038, min: 0.028, max: 0.052, unit: "m", group: "size" },
        { id: "openAngle", label: "Arm angle", type: "number", default: 5, min: 0, max: 45, unit: "°", group: "layout", description: "Lifts the upper arm about the rear hinge." },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.006, min: 0.002, max: 0.012, unit: "m", group: "size" },
        { id: "bodyFinish", label: "Body", type: "material", default: "paint.black", materials: ["paint", "plastic", "metal", "composite"], group: "materials" },
        { id: "metalFinish", label: "Anvil & rails", type: "material", default: "metal.chrome", materials: ["metal"], group: "materials" },
        { id: "padFinish", label: "Rubber base", type: "material", default: "rubber.black", materials: ["rubber", "plastic"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 19, group: "materials", variation: 0 },
    ],
    derived: {
        isRetro: "=style == 'retro'",
        isCompact: "=style == 'compact'",
        L: "=isCompact ? min(length, 0.13) : length",
        W: "=width",
        padH: 0.005,
        baseH: 0.012,
        baseTopY: "=padH + baseH",
        hingeZ: "=-L / 2 + 0.016",
        hingeY: "=baseTopY + 0.012",
        armLen: "=L - 0.016",
        armH: "=isRetro ? 0.024 : 0.020",
        armRot: "=-openAngle",
        armRad: "=rad(armRot)",
        cosA: "=cos(armRad)",
        sinA: "=sin(armRad)",
    },
    rules: [
        { check: "=L >= 0.09 && W >= 0.024", message: "Stapler dimensions are too small." },
        { check: "=openAngle >= 0 && openAngle <= 45", message: "Arm angle must be between 0° and 45°." },
    ],
    regions: {
        body: { label: "Body", material: "=bodyFinish" },
        metal: { label: "Anvil & rails", material: "=metalFinish" },
        pad: { label: "Rubber base", material: "=padFinish" },
        dark: { label: "Recesses", material: "rubber.black" },
    },
    presets: [
        { name: "Matte black", values: {} },
        { name: "Retro steel", values: { style: "retro", bodyFinish: "metal.steel", metalFinish: "metal.chrome", openAngle: 4 } },
        { name: "Signal red", values: { style: "modern", bodyFinish: "paint.signal", openAngle: 8 } },
        { name: "Compact teal", values: { style: "compact", length: 0.12, width: 0.034, bodyFinish: "paint.teal", openAngle: 6 } },
    ],
    nodes: [
        // Base pad & lower chassis
        { id: "basePad", type: "mesh.box", size: ["=W", "=padH", "=L"], radius: 0.002, at: [0, "=padH / 2", 0], region: "pad" },
        { id: "lowerBody", type: "mesh.box", size: ["=W * 0.92", "=baseH", "=L * 0.96"], radius: "=min(rounding, baseH * 0.4)", at: [0, "=padH + baseH / 2", 0], region: "body" },
        { id: "anvilPlate", type: "mesh.box", size: ["=W * 0.56", 0.003, 0.032], radius: 0.001, at: [0, "=baseTopY + 0.001", "=L / 2 - 0.024"], region: "metal" },
        { id: "hingeTower", type: "mesh.box", size: ["=W * 0.72", 0.022, 0.024], radius: 0.003, at: [0, "=baseTopY + 0.009", "=hingeZ"], region: "metal" },
        { id: "hingePin", type: "mesh.cylinder", radius: 0.0035, height: "=W * 0.84", rotate: [0, 0, 90], at: ["=W * 0.42", "=hingeY", "=hingeZ"], region: "metal" },

        // Articulated upper arm (pivots around [0, hingeY, hingeZ])
        { id: "armRail", type: "mesh.box", size: ["=W * 0.58", 0.011, "=armLen * 0.92"], radius: 0.002, rotate: ["=armRot", 0, 0], at: [0, "=hingeY - 0.001 * cosA - (armLen * 0.46) * sinA", "=hingeZ - 0.001 * sinA + (armLen * 0.46) * cosA"], region: "metal" },
        { id: "armCover", type: "mesh.box", size: ["=W * 0.88", "=armH", "=armLen"], radius: "=min(rounding, armH * 0.42)", rotate: ["=armRot", 0, 0], at: [0, "=hingeY + (armH * 0.45) * cosA - (armLen * 0.48) * sinA", "=hingeZ + (armH * 0.45) * sinA + (armLen * 0.48) * cosA"], region: "body" },
        { id: "thumbPad", type: "mesh.box", size: ["=W * 0.74", 0.004, 0.038], radius: 0.002, rotate: ["=armRot", 0, 0], at: [0, "=hingeY + (armH * 0.95) * cosA - (armLen - 0.025) * sinA", "=hingeZ + (armH * 0.95) * sinA + (armLen - 0.025) * cosA"], region: "pad" },
    ],
    limits: { maxSize: 0.35, minSize: 0.08, maxTriangles: 20000 },
};

export default stapler;
