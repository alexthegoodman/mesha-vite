import type { ObjectDef } from "../mesha_object";

// A farm grain silo centered on X = 0 and Z = 0, resting on y = 0, with its primary access
// (chute/door/ladder) facing +Z. Supports both classic tower silos (concrete stave / timber with
// hemispherical dome, tension hoops, chute, and blower fill pipe) and modern corrugated steel
// grain bins (conical ribbed roof, safety-caged ladder, and base unloading auger).

const DOME_N = 12;
const domeProfile = (r: string, h: string): [string, string][] => [
    ...Array.from({ length: DOME_N + 1 }, (_, k) => {
        const a = (90 * k) / DOME_N;
        return [`=(${r}) * cos(rad(${a}))`, `=(${h}) * sin(rad(${a}))`] as [string, string];
    }),
];

export const grainSiloDef: ObjectDef = {
    id: "architecture.grain_silo",
    name: "Grain Silo",
    category: "Architecture",
    tags: [
        "silo", "grain silo", "grain bin", "farm", "tower", "storage", "agricultural",
        "stave", "corrugated", "auger", "chute", "dome", "architecture", "ranch",
    ],
    description: "A farm grain silo or steel grain bin with dome or conical roof, tension hoops, unloading chute, caged ladder, blower fill pipe and base auger.",
    featured: ["diameter", "height", "roofStyle", "hoops", "chute", "ladder", "auger", "wallFinish", "roofFinish"],
    groups: [
        { id: "size", label: "Silo" },
        { id: "roof", label: "Roof" },
        { id: "access", label: "Ladder and chute" },
        { id: "equipment", label: "Pipes and auger" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Silo ---
        { id: "diameter", label: "Diameter", type: "number", default: 4.8, min: 3.0, max: 11.0, unit: "m", group: "size" },
        { id: "height", label: "Wall height", type: "number", default: 11.5, min: 4.5, max: 20.0, unit: "m", group: "size" },
        { id: "plinth", label: "Foundation height", type: "number", default: 0.35, min: 0.15, max: 0.9, unit: "m", group: "size" },
        { id: "hoops", label: "Tension hoops", type: "bool", default: true, group: "size", description: "External steel tension bands or ring stiffeners around the cylinder." },
        { id: "hoopCount", label: "Hoop count", type: "int", default: 12, min: 4, max: 24, group: "size", visibleIf: "=hoops" },

        // --- Roof ---
        { id: "roofStyle", label: "Roof style", type: "enum", default: "dome", options: ["dome", "cone"], optionLabels: ["Hemispherical dome", "Conical bin roof"], group: "roof" },
        { id: "roofPitch", label: "Cone pitch", type: "number", default: 30, min: 18, max: 42, unit: "deg", group: "roof", visibleIf: "=roofStyle == 'cone'" },
        { id: "domeRatio", label: "Dome height ratio", type: "number", default: 0.95, min: 0.55, max: 1.25, group: "roof", visibleIf: "=roofStyle == 'dome'" },
        { id: "roofRibs", label: "Standing-seam ribs", type: "bool", default: true, group: "roof", visibleIf: "=roofStyle == 'cone'" },
        { id: "roofVent", label: "Apex ventilator", type: "bool", default: true, group: "roof" },
        { id: "roofHatch", label: "Roof hatch", type: "bool", default: true, group: "roof" },

        // --- Ladder and chute ---
        { id: "chute", label: "Unloading chute", type: "bool", default: true, group: "access", description: "Vertical front chute enclosing the silo doors." },
        { id: "ladder", label: "Exterior ladder", type: "bool", default: true, group: "access" },
        { id: "safetyCage", label: "Ladder safety cage", type: "bool", default: false, group: "access", visibleIf: "=ladder && !chute" },
        { id: "baseDoor", label: "Base access door", type: "bool", default: true, group: "access" },

        // --- Pipes and auger ---
        { id: "fillPipe", label: "Blower fill pipe", type: "bool", default: true, group: "equipment", description: "Vertical grain/silage fill pipe with top gooseneck." },
        { id: "auger", label: "Unloading auger", type: "bool", default: false, group: "equipment", description: "Angled discharge auger tube and drive motor at the base." },

        // --- Materials ---
        { id: "wallFinish", label: "Cylinder walls", type: "material", default: "masonry.concrete", materials: ["masonry", "metal", "wood", "paint"], group: "materials" },
        { id: "roofFinish", label: "Roof", type: "material", default: "metal.aluminum", materials: ["metal", "roofing", "masonry", "paint"], group: "materials" },
        { id: "trimFinish", label: "Chute, hoops and ladder", type: "material", default: "metal.steel", materials: ["metal", "paint", "wood"], group: "materials" },
        { id: "hardwareFinish", label: "Brackets and fittings", type: "material", default: "metal.black", materials: ["metal"], group: "materials" },
        { id: "foundationFinish", label: "Foundation", type: "material", default: "masonry.concrete", materials: ["masonry", "stone"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 31, group: "materials", variation: 0 },
    ],
    derived: {
        R: "=diameter / 2",
        pl: "=plinth",
        H: "=height",
        yTop: "=pl + H",
        padR: "=R + 0.25",

        // Roof heights.
        domeH: "=R * domeRatio",
        coneH: "=(R + 0.15) * tan(rad(roofPitch))",
        roofH: "=roofStyle == 'dome' ? domeH : coneH",
        yApex: "=yTop + roofH",
        ventR: "=clamp(R * 0.14, 0.26, 0.55)",
        ventH: "=ventR * 1.1",

        // Chute & ladder placement on +Z.
        chuteW: 0.78,
        chuteD: 0.58,
        chuteY0: "=pl + 2.15",
        chuteH: "=max(0.8, H - 2.15)",
        ladderZ: "=chute ? R + chuteD + 0.08 : R + 0.18",
        ladderY0: "=pl + 0.3",
        ladderTop: "=yTop + 0.35",
        ladderH: "=ladderTop - ladderY0",
        nRungs: "=max(4, floor(ladderH / 0.3))",
        cageStartY: "=pl + 2.4",
        cageH: "=max(0, ladderTop - cageStartY)",
        nCageHoops: "=max(2, floor(cageH / 1.1) + 1)",
        hasCage: "=ladder && !chute && safetyCage && cageH > 0.6",

        // Blower fill pipe on +X side.
        pipeX: "=R + 0.16",
        pipeTopY: "=yTop + min(roofH * 0.72, 1.4)",
        nClamps: "=max(2, floor(H / 2.6))",

        // Roof ribs (conical).
        nRibs: "=max(12, round(diameter * 3.5))",
        ribLen: "=hypot(R + 0.15 - ventR * 0.7, coneH * (1 - ventR * 0.7 / (R + 0.15)))",
    },
    rules: [
        { check: "=height >= diameter * 0.65", message: "The silo is too squat for its diameter." },
        { check: "=!chute || chuteH >= 0.8", message: "The silo is too short for an unloading chute." },
    ],
    regions: {
        walls: { label: "Cylinder walls", material: "=wallFinish" },
        roof: { label: "Roof", material: "=roofFinish" },
        trim: { label: "Chute, hoops and ladder", material: "=trimFinish" },
        hardware: { label: "Brackets and fittings", material: "=hardwareFinish" },
        foundation: { label: "Foundation", material: "=foundationFinish" },
    },
    presets: [
        { name: "Concrete stave tower", values: {} },
        {
            name: "Galvanized steel bin",
            values: {
                diameter: 7.2, height: 8.5, plinth: 0.3, roofStyle: "cone", roofPitch: 30,
                roofRibs: true, hoops: true, hoopCount: 10, chute: false, ladder: true,
                safetyCage: true, fillPipe: false, auger: true,
                wallFinish: "metal.corrugated", roofFinish: "metal.zinc",
                trimFinish: "metal.steel", hardwareFinish: "metal.black", foundationFinish: "masonry.concrete",
            },
        },
        {
            name: "Harvestore blue",
            values: {
                diameter: 5.4, height: 14.0, plinth: 0.4, roofStyle: "dome", domeRatio: 0.9,
                hoops: true, hoopCount: 14, chute: false, ladder: true, safetyCage: true,
                fillPipe: true, auger: true,
                wallFinish: "paint.navy", roofFinish: "paint.white",
                trimFinish: "metal.steel", hardwareFinish: "metal.black", foundationFinish: "masonry.concrete",
            },
        },
        {
            name: "Weathered timber",
            values: {
                diameter: 4.2, height: 9.5, plinth: 0.45, roofStyle: "cone", roofPitch: 38,
                roofRibs: false, hoops: true, hoopCount: 11, chute: true, ladder: true,
                fillPipe: true, auger: false,
                wallFinish: "wood.weathered", roofFinish: "roofing.cedar",
                trimFinish: "metal.rust", hardwareFinish: "metal.rustDark", foundationFinish: "masonry.fieldstone",
            },
        },
        {
            name: "Rusted salvage",
            values: {
                diameter: 6.0, height: 7.8, plinth: 0.25, roofStyle: "cone", roofPitch: 26,
                roofRibs: true, hoops: true, hoopCount: 8, chute: false, ladder: true,
                safetyCage: true, fillPipe: false, auger: true,
                wallFinish: "metal.corrugatedRust", roofFinish: "metal.rust",
                trimFinish: "metal.rustDark", hardwareFinish: "metal.rustDark", foundationFinish: "masonry.darkConcrete",
            },
        },
    ],
    nodes: [
        // ================= Foundation & Cylinder Body =================
        { id: "foundation", type: "mesh.cylinder", radius: "=padR", height: "=pl", segments: 40, bevel: 0.025, bevelSegments: 2, at: [0, 0, 0], region: "foundation" },
        { id: "body", type: "mesh.cylinder", radius: "=R", height: "=H", segments: 48, bevel: 0.015, bevelSegments: 1, at: [0, "=pl", 0], region: "walls" },

        // Tension hoops / ring stiffeners around the cylinder.
        {
            id: "tensionHoops", type: "mesh.torus", when: "=hoops", repeat: "=hoopCount",
            major: "=R + 0.016", minor: 0.02, segments: 48, sides: 8,
            at: [0, "=pl + 0.35 + (index / max(1, hoopCount - 1)) * (H - 0.65)", 0],
            region: "trim",
        },

        // ================= Roof (Dome or Cone) =================
        {
            id: "domeProfile", type: "curve.points", when: "=roofStyle == 'dome'", output: false, closed: false,
            points: domeProfile("R + 0.08", "domeH"),
        },
        {
            id: "domeRoof", type: "mesh.lathe", when: "=roofStyle == 'dome'",
            profile: "@domeProfile", segments: 48, smoothAngle: 50,
            at: [0, "=yTop - 0.02", 0], region: "roof",
        },
        {
            id: "eaveCollar", type: "mesh.cylinder", radius: "=R + 0.1", height: 0.12, segments: 48, bevel: 0.015, bevelSegments: 2,
            at: [0, "=yTop - 0.06", 0], region: "trim",
        },
        {
            id: "coneRoof", type: "mesh.cone", when: "=roofStyle == 'cone'",
            bottomRadius: "=R + 0.15", topRadius: "=roofVent ? ventR * 0.7 : 0.04", height: "=coneH", segments: 48, bevel: 0.015,
            at: [0, "=yTop", 0], region: "roof",
        },
        // Standing-seam radial ribs on conical bin roof.
        {
            id: "coneRib", type: "mesh.box", when: "=roofStyle == 'cone' && roofRibs", output: false,
            size: [0.028, 0.04, "=ribLen"], radius: 0.005, segments: 1,
            at: [0, "=yTop + coneH * 0.5", "=(R + 0.15 + ventR * 0.7) * 0.5"],
            rotate: ["=roofPitch", 0, 0], region: "roof",
        },
        {
            id: "coneRibArray", type: "instance.radial", when: "=roofStyle == 'cone' && roofRibs",
            mesh: "@coneRib", count: "=nRibs",
        },

        // Apex ventilator cap.
        {
            id: "ventNeck", type: "mesh.cylinder", when: "=roofVent",
            radius: "=ventR * 0.62", height: "=ventH * 0.65", segments: 24,
            at: [0, "=yApex - 0.08", 0], region: "trim",
        },
        {
            id: "ventCap", type: "mesh.cone", when: "=roofVent",
            bottomRadius: "=ventR", topRadius: 0.03, height: "=ventH * 0.55", segments: 24, bevel: 0.01,
            at: [0, "=yApex - 0.08 + ventH * 0.55", 0], region: "roof",
        },

        // Roof inspection hatch (on the -X / +Z quadrant).
        {
            id: "hatchCurb", type: "mesh.box", when: "=roofHatch",
            size: [0.62, 0.22, 0.62], radius: 0.015, segments: 1,
            at: ["=-R * 0.45", "=yTop + roofH * 0.55", "=R * 0.3"],
            rotate: ["=roofStyle == 'cone' ? roofPitch * 0.5 : 22", 0, "=roofStyle == 'cone' ? roofPitch * 0.6 : 26"],
            region: "trim",
        },
        {
            id: "hatchLid", type: "mesh.box", when: "=roofHatch",
            size: [0.68, 0.06, 0.68], radius: 0.012, segments: 1,
            at: ["=-R * 0.45 - 0.04", "=yTop + roofH * 0.55 + 0.12", "=R * 0.3 + 0.03"],
            rotate: ["=roofStyle == 'cone' ? roofPitch * 0.5 : 22", 0, "=roofStyle == 'cone' ? roofPitch * 0.6 : 26"],
            region: "hardware",
        },

        // ================= Unloading Chute & Base Access Door (+Z) =================
        {
            id: "chuteBox", type: "mesh.box", when: "=chute",
            size: ["=chuteW", "=chuteH", "=chuteD"], radius: 0.08, segments: 3,
            at: [0, "=chuteY0 + chuteH / 2", "=R + chuteD / 2 - 0.06"],
            region: "trim",
        },
        {
            id: "chuteHopper", type: "mesh.cone", when: "=chute",
            bottomRadius: 0.22, topRadius: "=chuteW * 0.48", height: 0.55, segments: 16,
            at: [0, "=chuteY0 - 0.52", "=R + chuteD / 2 - 0.04"],
            region: "trim",
        },
        {
            id: "baseDoorFrame", type: "mesh.box", when: "=baseDoor",
            size: [0.84, 1.32, 0.14], radius: 0.015, segments: 2,
            at: ["=chute ? -R * 0.52 : 0", "=pl + 0.68", "=chute ? R * 0.85 : R - 0.02"],
            rotate: [0, "=chute ? -31 : 0", 0],
            region: "hardware",
        },
        {
            id: "baseDoorPanel", type: "mesh.box", when: "=baseDoor",
            size: [0.7, 1.18, 0.05], radius: 0.008, segments: 1,
            at: ["=chute ? -R * 0.55 : 0", "=pl + 0.68", "=chute ? R * 0.90 : R + 0.04"],
            rotate: [0, "=chute ? -31 : 0", 0],
            region: "trim",
        },

        // ================= Exterior Ladder & Safety Cage =================
        {
            id: "ladderRails", type: "mesh.box", when: "=ladder", repeat: 2,
            size: [0.035, "=ladderH", 0.06], radius: 0.006, segments: 1,
            at: ["=(index == 0 ? -1 : 1) * 0.22", "=ladderY0 + ladderH / 2", "=ladderZ"],
            region: "trim",
        },
        {
            id: "ladderRungs", type: "mesh.cylinder", when: "=ladder", repeat: "=nRungs",
            radius: 0.014, height: 0.44, segments: 8, rotate: [0, 0, -90],
            at: [-0.22, "=ladderY0 + 0.2 + index * (ladderH - 0.35) / max(1, nRungs - 1)", "=ladderZ"],
            region: "trim",
        },
        {
            id: "ladderBrackets", type: "mesh.box", when: "=ladder", repeat: "=2 * max(2, floor(ladderH / 2.5))",
            size: [0.04, 0.05, "=chute ? 0.16 : 0.24"],
            at: ["=(index % 2 == 0 ? -1 : 1) * 0.22", "=ladderY0 + 0.6 + floor(index / 2) * (ladderH - 0.9) / max(1, max(2, floor(ladderH / 2.5)) - 1)", "=ladderZ - (chute ? 0.08 : 0.12)"],
            region: "hardware",
        },
        // Safety cage hoops & vertical bars.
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

        // ================= Blower Fill Pipe (+X) =================
        {
            id: "fillPipeVert", type: "mesh.cylinder", when: "=fillPipe",
            radius: 0.095, height: "=pipeTopY - pl - 0.3", segments: 14,
            at: ["=pipeX", "=pl + 0.3", 0], region: "trim",
        },
        {
            id: "fillPipeClamps", type: "mesh.box", when: "=fillPipe", repeat: "=nClamps",
            size: [0.24, 0.06, 0.22], radius: 0.008, segments: 1,
            at: ["=R + 0.08", "=pl + 1.2 + index * (H - 1.8) / max(1, nClamps - 1)", 0],
            region: "hardware",
        },
        {
            id: "fillPipeGooseneckPath", type: "path.points", when: "=fillPipe", output: false,
            fillet: 0.25, filletSegments: 8,
            points: [["=pipeX", "=pipeTopY", 0], ["=pipeX", "=pipeTopY + 0.65", 0], ["=R * 0.4", "=yApex - 0.15", 0], ["=R * 0.18", "=yApex - 0.25", 0]],
        },
        {
            id: "fillPipeGooseneck", type: "mesh.sweep", when: "=fillPipe",
            path: "@fillPipeGooseneckPath", radius: 0.095, sides: 14, region: "trim",
        },

        // ================= Base Unloading Auger (-X) =================
        {
            id: "augerTube", type: "mesh.cylinder", when: "=auger",
            radius: 0.12, height: 3.6, segments: 16, rotate: [0, 0, 62],
            at: ["=-R + 0.15", "=pl + 0.3", 0], region: "trim",
        },
        {
            id: "augerMotor", type: "mesh.box", when: "=auger",
            size: [0.42, 0.34, 0.32], radius: 0.02, segments: 2,
            at: ["=-R - 3.05", "=pl + 2.0", 0], region: "hardware",
        },
        {
            id: "augerSpout", type: "mesh.cone", when: "=auger",
            bottomRadius: 0.16, topRadius: 0.11, height: 0.35, segments: 14,
            at: ["=-R - 3.0", "=pl + 1.68", 0], region: "trim",
        },
        {
            id: "augerSupport", type: "mesh.cylinder", when: "=auger",
            radius: 0.035, height: "=pl + 1.6", segments: 10,
            at: ["=-R - 2.1", 0, 0], region: "hardware",
        },
    ],
    limits: { maxSize: 30, minSize: 2.5, maxTriangles: 150000 },
};

export default grainSiloDef;
