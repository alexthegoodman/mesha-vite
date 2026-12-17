import type { ObjectDef } from "../mesha_object";

/**
 * Pots and pans (saucepan, stockpot, frying pan, Dutch oven, wok):
 * hollow lathed vessel with real wall thickness, optional clad base disc,
 * long or twin loop handles with rivets, and optional glass/metal lid.
 */
const cookware: ObjectDef = {
    id: "household.cookware",
    name: "Cookware (Pots & Pans)",
    category: "Household",
    tags: ["cookware", "pot", "pan", "saucepan", "stockpot", "frying pan", "skillet", "dutch oven", "wok", "kitchen", "lid"],
    description: "Saucepans, stockpots, frying pans, Dutch ovens, and woks with hollow interiors, handles, and optional lids.",
    featured: ["style", "diameter", "height", "hasLid", "lidStyle", "lidLift", "bodyFinish", "interiorFinish"],
    groups: [
        { id: "form", label: "Type & Size" },
        { id: "handles", label: "Handles & Base" },
        { id: "lid", label: "Lid" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Type", type: "enum", default: "saucepan", options: ["saucepan", "stockpot", "frying_pan", "dutch_oven", "wok"], optionLabels: ["Saucepan", "Stockpot", "Frying pan", "Dutch oven", "Wok"], group: "form" },
        { id: "diameter", label: "Rim diameter", type: "number", default: 0.22, min: 0.12, max: 0.38, unit: "m", decimals: 3, group: "form" },
        { id: "height", label: "Vessel height", type: "number", default: 0.1, min: 0.035, max: 0.26, unit: "m", decimals: 3, group: "form" },
        { id: "wall", label: "Wall thickness", type: "number", default: 0.0035, min: 0.002, max: 0.009, unit: "m", decimals: 4, group: "form" },
        { id: "flare", label: "Wall flare", type: "number", default: 0.08, min: 0, max: 0.55, group: "form", description: "How much the rim flares wider than the base." },
        { id: "handleLength", label: "Handle length", type: "number", default: 0.17, min: 0.1, max: 0.26, unit: "m", decimals: 3, group: "handles", visibleIf: "=style == 'saucepan' || style == 'frying_pan' || style == 'wok'" },
        { id: "helperHandle", label: "Helper loop handle", type: "bool", default: false, group: "handles", visibleIf: "=style == 'saucepan' || style == 'frying_pan' || style == 'wok'" },
        { id: "cladBase", label: "Clad base disc", type: "bool", default: true, group: "handles" },
        { id: "hasLid", label: "Include lid", type: "bool", default: true, group: "lid" },
        { id: "lidStyle", label: "Lid material", type: "enum", default: "glass", options: ["glass", "metal"], optionLabels: ["Tempered glass", "Matching metal"], group: "lid", visibleIf: "=hasLid" },
        { id: "lidLift", label: "Lid lift", type: "number", default: 0, min: 0, max: 0.12, unit: "m", decimals: 3, group: "lid", visibleIf: "=hasLid", description: "Raises the lid above the rim." },
        { id: "bodyFinish", label: "Exterior", type: "material", default: "metal.steel", materials: ["metal", "paint", "ceramic"], group: "materials" },
        { id: "interiorFinish", label: "Interior", type: "material", default: "metal.steel", materials: ["metal", "ceramic", "paint.black", "plastic.black"], group: "materials" },
        { id: "handleFinish", label: "Handles & knob", type: "material", default: "metal.steel", materials: ["metal", "wood", "plastic", "rubber"], group: "materials" },
        { id: "baseFinish", label: "Clad base", type: "material", default: "metal.copper", materials: ["metal"], group: "materials", visibleIf: "=cladBase" },
        { id: "seed", label: "Seed", type: "seed", default: 47, group: "materials", variation: 0 },
    ],
    derived: {
        isTwinLoop: "=style == 'stockpot' || style == 'dutch_oven'",
        isWok: "=style == 'wok'",
        isPan: "=style == 'frying_pan'",
        rTop: "=diameter / 2",
        effFlare: "=isWok ? max(flare, 0.42) : (isPan ? max(flare, 0.16) : flare)",
        rBase: "=max(rTop * (1 - effFlare), 0.045)",
        rMid: "=isWok ? lerp(rBase, rTop, 0.68) : lerp(rBase, rTop, 0.45)",
        h: "=isPan ? min(height, 0.075) : height",
        baseDiscH: "=cladBase ? 0.003 : 0",
        yFloor: "=baseDiscH",
        handleAngle: "=isPan || isWok ? 18 : 12",
        handleRad: "=rad(handleAngle)",
        handleStartX: "=-rTop + wall",
        handleStartY: "=yFloor + h * 0.84",
        lidDomeH: "=style == 'dutch_oven' ? 0.028 : 0.018",
        lidY: "=yFloor + h + lidLift",
    },
    rules: [
        { check: "=rBase >= wall * 3 + 0.02", message: "Base radius is too narrow for the wall thickness." },
        { check: "=h >= wall * 4 + 0.015", message: "Vessel height is too shallow for the wall thickness." },
    ],
    regions: {
        body: { label: "Exterior", material: "=bodyFinish" },
        interior: { label: "Interior", material: "=interiorFinish" },
        handle: { label: "Handles & knob", material: "=handleFinish" },
        base: { label: "Clad base", material: "=baseFinish" },
        lidMetal: { label: "Lid rim & body", material: "=lidStyle == 'metal' ? bodyFinish : 'metal.chrome'" },
        lidGlass: { label: "Lid glass", material: "glass.clear" },
    },
    presets: [
        { name: "Stainless saucepan", values: {} },
        { name: "Cast-iron Dutch oven", values: { style: "dutch_oven", diameter: 0.26, height: 0.125, wall: 0.0055, flare: 0.05, cladBase: false, hasLid: true, lidStyle: "metal", bodyFinish: "paint.terracotta", interiorFinish: "ceramic.white", handleFinish: "metal.brass" } },
        { name: "Nonstick frying pan", values: { style: "frying_pan", diameter: 0.28, height: 0.052, flare: 0.2, handleLength: 0.2, helperHandle: true, hasLid: false, bodyFinish: "paint.black", interiorFinish: "plastic.black", handleFinish: "plastic.black", baseFinish: "metal.steel" } },
        { name: "Copper stockpot", values: { style: "stockpot", diameter: 0.24, height: 0.19, flare: 0.03, hasLid: true, lidStyle: "metal", bodyFinish: "metal.copper", interiorFinish: "metal.steel", handleFinish: "metal.brass", baseFinish: "metal.steel" } },
        { name: "Carbon-steel wok", values: { style: "wok", diameter: 0.32, height: 0.095, flare: 0.48, handleLength: 0.21, helperHandle: true, cladBase: false, hasLid: false, bodyFinish: "metal.black", interiorFinish: "metal.black", handleFinish: "wood.ash" } },
    ],
    nodes: [
        // Optional clad base disc resting on y = 0
        { id: "baseDisc", type: "mesh.cylinder", when: "=cladBase", radius: "=rBase * 0.96", height: "=baseDiscH", bevel: 0.0008, at: [0, 0, 0], region: "base" },

        // Exterior vessel wall & bottom
        {
            id: "outerProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                [0, "=yFloor"],
                ["=rBase * 0.96", "=yFloor"],
                ["=rBase", "=yFloor + 0.004"],
                ["=rMid", "=yFloor + h * 0.45"],
                ["=rTop", "=yFloor + h - 0.003"],
                ["=rTop + 0.004", "=yFloor + h"],
                ["=rTop - wall * 0.3", "=yFloor + h"],
            ],
        },
        { id: "outerVessel", type: "mesh.lathe", profile: "@outerProfile", segments: 64, smoothAngle: 55, region: "body" },

        // Interior vessel lining (separate region so nonstick/enamel differs from exterior)
        {
            id: "innerProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                ["=rTop - wall * 0.3", "=yFloor + h"],
                ["=rTop - wall", "=yFloor + h - 0.003"],
                ["=rMid - wall", "=yFloor + h * 0.45"],
                ["=rBase - wall", "=yFloor + wall + 0.004"],
                [0, "=yFloor + wall"],
            ],
        },
        { id: "innerVessel", type: "mesh.lathe", profile: "@innerProfile", segments: 64, smoothAngle: 55, region: "interior" },

        // Long handle on -X (saucepan, frying pan, wok)
        {
            id: "longHandle", type: "mesh.cone", when: "=!isTwinLoop",
            bottomRadius: 0.009, topRadius: 0.012, height: "=handleLength", bevel: 0.003,
            rotate: [0, 0, "=90 + handleAngle"],
            at: ["=handleStartX", "=handleStartY", 0],
            region: "handle",
        },
        {
            id: "handleBracket", type: "mesh.box", when: "=!isTwinLoop",
            size: [0.022, 0.018, 0.028], radius: 0.003,
            at: ["=handleStartX - 0.004", "=handleStartY - 0.002", 0],
            region: "handle",
        },
        {
            id: "handleRivets", type: "mesh.cylinder", when: "=!isTwinLoop", repeat: 2,
            radius: 0.0028, height: 0.006, rotate: [0, 0, 90],
            at: ["=handleStartX + 0.003", "=handleStartY - 0.002", "=(index == 0 ? -1 : 1) * 0.008"],
            region: "handle",
        },

        // Loop handles (twin on stockpot / dutch oven, or +X helper loop)
        {
            id: "loopPathLeft", type: "path.points", when: "=isTwinLoop", output: false,
            fillet: 0.014, filletSegments: 8,
            points: [
                ["=-rTop + 0.004", "=yFloor + h * 0.8", -0.036],
                ["=-rTop - 0.034", "=yFloor + h * 0.84", -0.03],
                ["=-rTop - 0.034", "=yFloor + h * 0.84", 0.03],
                ["=-rTop + 0.004", "=yFloor + h * 0.8", 0.036],
            ],
        },
        { id: "loopLeft", type: "mesh.sweep", when: "=isTwinLoop", path: "@loopPathLeft", radius: 0.0065, sides: 14, region: "handle" },
        {
            id: "loopPathRight", type: "path.points", when: "=isTwinLoop || helperHandle", output: false,
            fillet: 0.014, filletSegments: 8,
            points: [
                ["=rTop - 0.004", "=yFloor + h * 0.8", -0.034],
                ["=rTop + 0.032", "=yFloor + h * 0.84", -0.028],
                ["=rTop + 0.032", "=yFloor + h * 0.84", 0.028],
                ["=rTop - 0.004", "=yFloor + h * 0.8", 0.034],
            ],
        },
        { id: "loopRight", type: "mesh.sweep", when: "=isTwinLoop || helperHandle", path: "@loopPathRight", radius: 0.006, sides: 14, region: "handle" },

        // Optional lid (glass dome with steel rim, or solid metal dome)
        {
            id: "lidRimProfile", type: "curve.points", when: "=hasLid", output: false, smooth: 0,
            points: [
                ["=rTop * 0.92", "=lidY"],
                ["=rTop + 0.005", "=lidY"],
                ["=rTop + 0.005", "=lidY + 0.006"],
                ["=rTop * 0.94", "=lidY + 0.008"],
            ],
        },
        { id: "lidRim", type: "mesh.lathe", when: "=hasLid", profile: "@lidRimProfile", segments: 64, region: "lidMetal" },
        {
            id: "lidDomeProfile", type: "curve.points", when: "=hasLid", output: false, smooth: 0,
            points: [
                [0, "=lidY + lidDomeH"],
                ["=rTop * 0.45", "=lidY + lidDomeH * 0.82"],
                ["=rTop * 0.94", "=lidY + 0.008"],
                ["=rTop * 0.94", "=lidY + 0.004"],
                ["=rTop * 0.45", "=lidY + lidDomeH * 0.82 - 0.003"],
                [0, "=lidY + lidDomeH - 0.003"],
            ],
        },
        {
            id: "lidDome", type: "mesh.lathe", when: "=hasLid", profile: "@lidDomeProfile", segments: 64, smoothAngle: 55,
            region: "=lidStyle == 'glass' ? 'lidGlass' : 'lidMetal'",
        },
        { id: "lidKnobStem", type: "mesh.cylinder", when: "=hasLid", radius: 0.008, height: 0.012, at: [0, "=lidY + lidDomeH - 0.002", 0], region: "handle" },
        { id: "lidKnob", type: "mesh.cylinder", when: "=hasLid", radius: 0.022, height: 0.012, bevel: 0.004, at: [0, "=lidY + lidDomeH + 0.008", 0], region: "handle" },
    ],
    limits: { maxSize: 0.65, minSize: 0.08, maxTriangles: 40000 },
};

export default cookware;
