import type { ObjectDef } from "../mesha_object";

/**
 * Writing pen facing +Z: ballpoint, fountain, or technical pen with tapered barrel,
 * grip rings, metal nib, pocket clip, and optional desk stand or resting pose on y = 0.
 */
const pen: ObjectDef = {
    id: "household.pen",
    name: "Pen",
    category: "Household",
    tags: ["pen", "stationery", "office", "writing", "fountain pen", "ballpoint", "desk"],
    description: "Ballpoint, fountain, or technical pen with tapered barrel, pocket clip, and optional desk stand.",
    featured: ["style", "pose", "length", "radius", "clip", "bodyFinish", "metalFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Pose" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "fountain", options: ["fountain", "ballpoint", "technical"], optionLabels: ["Fountain", "Ballpoint", "Technical"], group: "layout" },
        { id: "pose", label: "Pose", type: "enum", default: "resting", options: ["resting", "stand", "uncapped"], optionLabels: ["Resting flat", "Desk stand", "Uncapped"], group: "layout" },
        { id: "length", label: "Length", type: "number", default: 0.142, min: 0.11, max: 0.17, unit: "m", group: "size" },
        { id: "radius", label: "Barrel radius", type: "number", default: 0.006, min: 0.004, max: 0.009, unit: "m", group: "size" },
        { id: "clip", label: "Pocket clip", type: "bool", default: true, group: "layout" },
        { id: "bodyFinish", label: "Barrel", type: "material", default: "paint.navy", materials: ["paint", "plastic", "metal", "wood", "composite"], group: "materials" },
        { id: "gripFinish", label: "Grip", type: "material", default: "rubber.black", materials: ["rubber", "plastic", "metal"], group: "materials" },
        { id: "metalFinish", label: "Clip & nib", type: "material", default: "metal.gold", materials: ["metal"], group: "materials" },
        { id: "standFinish", label: "Stand base", type: "material", default: "stone.marble", materials: ["stone", "metal", "wood", "plastic"], group: "materials", visibleIf: "=pose == 'stand'" },
        { id: "seed", label: "Seed", type: "seed", default: 11, group: "materials", variation: 0 },
    ],
    derived: {
        isStand: "=pose == 'stand'",
        isUncapped: "=pose == 'uncapped'",
        barrelLen: "=length * 0.68",
        tipLen: "=length * 0.18",
        capLen: "=length * 0.34",
        standH: 0.016,
        tilt: "=isStand ? 25 : 90",
        tRad: "=rad(tilt)",
        cosT: "=cos(tRad)",
        sinT: "=sin(tRad)",
        // Pivot at y = radius when resting, or y = standH when in desk stand
        py: "=isStand ? standH + 0.004 : radius * 1.04",
        pz: "=isStand ? -0.01 : -length * 0.45",
    },
    rules: [
        { check: "=length >= 0.10", message: "Pen length must be at least 10 cm." },
        { check: "=radius >= 0.0035", message: "Barrel radius is too thin." },
    ],
    regions: {
        body: { label: "Barrel", material: "=bodyFinish" },
        grip: { label: "Grip section", material: "=gripFinish" },
        metal: { label: "Clip & nib", material: "=metalFinish" },
        stand: { label: "Desk stand", material: "=standFinish" },
        dark: { label: "Ink tip", material: "rubber.black" },
    },
    presets: [
        { name: "Navy & gold fountain", values: {} },
        { name: "Brushed steel ballpoint", values: { style: "ballpoint", bodyFinish: "metal.steel", gripFinish: "metal.gunmetal", metalFinish: "metal.chrome" } },
        { name: "Technical drafting", values: { style: "technical", pose: "uncapped", radius: 0.005, bodyFinish: "paint.black", gripFinish: "metal.aluminum", metalFinish: "metal.chrome" } },
        { name: "Marble desk stand", values: { style: "fountain", pose: "stand", bodyFinish: "paint.black", metalFinish: "metal.brass", standFinish: "stone.marble" } },
    ],
    nodes: [
        // Optional desk stand base
        { id: "standBase", type: "mesh.cylinder", when: "=isStand", radius: 0.032, height: "=standH", bevel: 0.003, at: [0, 0, 0], region: "stand" },
        { id: "standCollar", type: "mesh.cylinder", when: "=isStand", radius: 0.009, height: 0.022, bevel: 0.002, rotate: [25, 0, 0], at: [0, "=standH - 0.002", -0.004], region: "metal" },

        // Pen body (local Y runs from tail = 0 to tip = length)
        { id: "barrel", type: "mesh.cylinder", radius: "=radius", height: "=barrelLen", bevel: 0.001, rotate: ["=tilt", 0, 0], at: [0, "=py + (isStand ? 0.01 : 0) * cosT", "=pz + (isStand ? 0.01 : 0) * sinT"], region: "body" },
        { id: "tailCap", type: "mesh.cylinder", radius: "=radius * 0.92", height: 0.008, bevel: 0.002, rotate: ["=tilt", 0, 0], at: [0, "=py - 0.006 * cosT", "=pz - 0.006 * sinT"], region: "metal" },
        { id: "grip", type: "mesh.cylinder", radius: "=radius * 0.94", height: "=length * 0.16", bevel: 0.001, rotate: ["=tilt", 0, 0], at: [0, "=py + barrelLen * cosT", "=pz + barrelLen * sinT"], region: "grip" },
        { id: "trimRing", type: "mesh.cylinder", radius: "=radius * 1.04", height: 0.003, rotate: ["=tilt", 0, 0], at: [0, "=py + barrelLen * cosT", "=pz + barrelLen * sinT"], region: "metal" },
        { id: "nibCone", type: "mesh.cone", bottomRadius: "=radius * 0.88", topRadius: 0.0012, height: "=tipLen", bevel: 0.0005, rotate: ["=tilt", 0, 0], at: [0, "=py + (barrelLen + length * 0.16) * cosT", "=pz + (barrelLen + length * 0.16) * sinT"], region: "metal" },
        { id: "nibPoint", type: "mesh.cone", bottomRadius: 0.0012, topRadius: 0.0003, height: 0.004, rotate: ["=tilt", 0, 0], at: [0, "=py + (barrelLen + length * 0.16 + tipLen) * cosT", "=pz + (barrelLen + length * 0.16 + tipLen) * sinT"], region: "dark" },
        { id: "clipBar", type: "mesh.box", when: "=clip", size: [0.0028, "=length * 0.28", 0.002], radius: 0.0006, rotate: ["=tilt", 0, 0], at: [0, "=py + (length * 0.22) * cosT - (-(radius + 0.002)) * sinT", "=pz + (length * 0.22) * sinT + (-(radius + 0.002)) * cosT"], region: "metal" },

        // Separate cap resting beside the pen when uncapped
        { id: "looseCap", type: "mesh.cylinder", when: "=isUncapped", radius: "=radius * 1.08", height: "=capLen", bevel: 0.002, rotate: [90, 0, 0], at: [0.024, "=radius * 1.12", "=-capLen / 2"], region: "body" },
        { id: "looseCapBand", type: "mesh.cylinder", when: "=isUncapped", radius: "=radius * 1.12", height: 0.004, rotate: [90, 0, 0], at: [0.024, "=radius * 1.12", "=capLen / 2 - 0.004"], region: "metal" },
    ],
    limits: { maxSize: 0.35, minSize: 0.05, maxTriangles: 25000 },
};

export default pen;
