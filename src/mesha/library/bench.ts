import type { ObjectDef } from "../mesha_object";

/**
 * Park and street bench in three styles: classic cast-iron park bench, modern tubular
 * steel bench, or architectural concrete-plinth & timber bench. Supports 2 or 3
 * automatic support frames based on length, contoured slats with carriage bolts,
 * optional reclined backrest, end armrests, and a center divider armrest.
 * Rests on y = 0, centered on X = 0 and Z = 0, facing +Z.
 */
const bench: ObjectDef = {
    id: "street.bench",
    name: "Street Bench",
    category: "Street",
    tags: ["bench", "park bench", "street bench", "seating", "outdoor", "urban", "park", "transit", "slatted", "cast iron"],
    description: "Park and street bench with slatted seating, optional backrest, and armrests.",
    featured: ["style", "length", "seatHeight", "seatDepth", "backrest", "armrests", "centerArm", "slats", "slatFinish", "frameFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "build", label: "Style & Layout" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "park", options: ["park", "modern", "stone"], optionLabels: ["Classic park", "Modern steel", "Concrete & timber"], group: "build" },
        { id: "length", label: "Length", type: "number", default: 1.65, min: 1.0, max: 2.6, unit: "m", group: "size" },
        { id: "seatHeight", label: "Seat height", type: "number", default: 0.45, min: 0.36, max: 0.55, unit: "m", group: "size" },
        { id: "seatDepth", label: "Seat depth", type: "number", default: 0.48, min: 0.36, max: 0.62, unit: "m", group: "size" },
        { id: "backrest", label: "Backrest", type: "bool", default: true, group: "build" },
        { id: "backHeight", label: "Back height", type: "number", default: 0.42, min: 0.28, max: 0.6, unit: "m", group: "size", visibleIf: "=backrest" },
        { id: "armrests", label: "Armrests", type: "bool", default: true, group: "build" },
        { id: "centerArm", label: "Center divider", type: "bool", default: false, group: "build" },
        { id: "slats", label: "Seat slats", type: "int", default: 5, min: 3, max: 8, group: "build" },
        { id: "slatFinish", label: "Slats", type: "material", default: "wood.oak", materials: ["wood", "paint", "metal"], group: "materials" },
        { id: "frameFinish", label: "Frame", type: "material", default: "metal.black", materials: ["metal", "paint", "stone"], group: "materials" },
        { id: "boltFinish", label: "Bolts", type: "material", default: "metal.steel", materials: ["metal"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 19, group: "materials", variation: 0 },
    ],
    derived: {
        supports: "=length > 2.0 ? 3 : 2",
        frameSpan: "=length - 0.18",
        legZ: "=seatDepth * 0.42",
        slatT: "=style == 'stone' ? 0.04 : 0.024",
        seatPitch: "=(seatDepth - 0.04) / slats",
        slatW: "=seatPitch * 0.76",
        backSlats: "=max(3, slats - 1)",
        backPitch: "=(backHeight - 0.04) / backSlats",
        backSlatW: "=backPitch * 0.74",
        backAngle: 14,
        seatTopY: "=seatHeight",
        cradleY: "=seatHeight - slatT",
        armY: "=seatHeight + 0.19",
    },
    rules: [
        { check: "=seatPitch > slatT * 0.75", message: "Too many slats for the seat depth." },
        { check: "=!backrest || backPitch > slatT * 0.75", message: "Too many slats for the backrest height." },
        { check: "=length >= 1.0", message: "Bench must be at least 1.0 m wide." },
    ],
    regions: {
        slats: { label: "Slats", material: "=slatFinish" },
        frame: { label: "Frame", material: "=frameFinish" },
        bolt: { label: "Bolts", material: "=boltFinish" },
    },
    presets: [
        { name: "Classic park oak", values: { style: "park", length: 1.65, seatHeight: 0.45, seatDepth: 0.48, backrest: true, backHeight: 0.42, armrests: true, centerArm: false, slats: 5, slatFinish: "wood.oak", frameFinish: "metal.black" } },
        { name: "Heritage green", values: { style: "park", length: 1.9, seatHeight: 0.45, seatDepth: 0.5, backrest: true, backHeight: 0.44, armrests: true, centerArm: true, slats: 6, slatFinish: "paint.brunswick", frameFinish: "metal.black" } },
        { name: "Modern transit", values: { style: "modern", length: 2.1, seatHeight: 0.46, seatDepth: 0.46, backrest: true, backHeight: 0.4, armrests: true, centerArm: true, slats: 5, slatFinish: "metal.steel", frameFinish: "metal.black" } },
        { name: "Plaza granite", values: { style: "stone", length: 1.8, seatHeight: 0.44, seatDepth: 0.52, backrest: false, armrests: false, centerArm: false, slats: 4, slatFinish: "wood.walnut", frameFinish: "stone.granite" } },
    ],
    nodes: [
        // ===== 1. Support frames (2 or 3 depending on length) =====================================
        // A) Classic park cast-iron frame unit (built at X = 0)
        {
            id: "parkFrontLegPath", type: "path.bezier", output: false,
            p0: [0, 0.01, "=legZ + 0.04"],
            p1: [0, "=cradleY * 0.45", "=legZ + 0.02"],
            p2: [0, "=cradleY * 0.78", "=legZ"],
            p3: [0, "=cradleY", "=legZ"],
            segments: 12,
        },
        {
            id: "parkRearLegPath", type: "path.bezier", output: false,
            p0: [0, 0.01, "=-legZ - 0.04"],
            p1: [0, "=cradleY * 0.45", "=-legZ - 0.02"],
            p2: [0, "=cradleY * 0.78", "=-legZ"],
            p3: [0, "=cradleY", "=-legZ"],
            segments: 12,
        },
        { id: "parkFrontLeg", type: "mesh.sweep", output: false, when: "=style == 'park'", path: "@parkFrontLegPath", radius: 0.018, sides: 10, region: "frame" },
        { id: "parkRearLeg", type: "mesh.sweep", output: false, when: "=style == 'park'", path: "@parkRearLegPath", radius: 0.018, sides: 10, region: "frame" },
        {
            id: "parkFootPads", type: "mesh.cylinder", output: false, when: "=style == 'park'", repeat: 2,
            radius: 0.028, height: 0.014, segments: 16, bevel: 0.003,
            at: [0, 0, "=(index * 2 - 1) * (legZ + 0.04)"], region: "frame",
        },
        {
            id: "parkCradle", type: "mesh.box", output: false, when: "=style == 'park'",
            size: [0.032, 0.028, "=seatDepth + 0.02"], radius: 0.006,
            at: [0, "=cradleY - 0.014", 0], region: "frame",
        },
        {
            id: "parkBackStile", type: "mesh.box", output: false, when: "=style == 'park' && backrest",
            size: [0.028, "=backHeight + 0.04", 0.028], radius: 0.006,
            rotate: ["=-backAngle", 0, 0],
            at: [0, "=cradleY + (backHeight / 2) * cos(rad(backAngle))", "=-legZ - 0.015 - (backHeight / 2) * sin(rad(backAngle))"],
            region: "frame",
        },
        // B) Modern steel frame unit
        {
            id: "modernLegs", type: "mesh.box", output: false, when: "=style == 'modern'", repeat: 2,
            size: [0.04, "=cradleY", 0.04], radius: 0.006,
            at: [0, "=cradleY / 2", "=(index * 2 - 1) * legZ"], region: "frame",
        },
        {
            id: "modernRunner", type: "mesh.box", output: false, when: "=style == 'modern'",
            size: [0.04, 0.032, "=seatDepth + 0.02"], radius: 0.006,
            at: [0, "=cradleY - 0.016", 0], region: "frame",
        },
        {
            id: "modernBackStile", type: "mesh.box", output: false, when: "=style == 'modern' && backrest",
            size: [0.032, "=backHeight + 0.03", 0.032], radius: 0.005,
            rotate: ["=-backAngle", 0, 0],
            at: [0, "=cradleY + (backHeight / 2) * cos(rad(backAngle))", "=-legZ - 0.015 - (backHeight / 2) * sin(rad(backAngle))"],
            region: "frame",
        },
        // C) Concrete / stone plinth frame unit
        {
            id: "stonePlinth", type: "mesh.box", output: false, when: "=style == 'stone'",
            size: [0.14, "=cradleY", "=seatDepth * 0.92"], radius: 0.014,
            at: [0, "=cradleY / 2", 0], region: "frame",
        },
        {
            id: "stoneBackBracket", type: "mesh.box", output: false, when: "=style == 'stone' && backrest",
            size: [0.035, "=backHeight + 0.03", 0.035], radius: 0.005,
            rotate: ["=-backAngle", 0, 0],
            at: [0, "=cradleY + (backHeight / 2) * cos(rad(backAngle))", "=-legZ - 0.015 - (backHeight / 2) * sin(rad(backAngle))"],
            region: "bolt",
        },
        {
            id: "supportFrameUnit", type: "geo.join", output: false,
            meshes: ["@parkFrontLeg", "@parkRearLeg", "@parkFootPads", "@parkCradle", "@parkBackStile", "@modernLegs", "@modernRunner", "@modernBackStile", "@stonePlinth", "@stoneBackBracket"],
        },
        {
            id: "supportFrames", type: "geo.transform", repeat: "=supports",
            mesh: "@supportFrameUnit",
            at: ["=-frameSpan / 2 + index * (frameSpan / max(1, supports - 1))", 0, 0],
        },
        // Under-seat longitudinal tie bar (park & modern)
        {
            id: "tieBar", type: "mesh.cylinder", when: "=style != 'stone'",
            radius: 0.011, height: "=frameSpan", segments: 12,
            rotate: [0, 0, 90], at: ["=frameSpan / 2", "=cradleY - 0.04", 0], region: "frame",
        },
        // ===== 2. Armrests (outer ends + optional center divider) ==============================
        {
            id: "armPath", type: "path.bezier", output: false,
            p0: [0, "=cradleY", "=legZ"],
            p1: [0, "=armY", "=legZ + 0.02"],
            p2: [0, "=armY", "=-legZ * 0.2"],
            p3: [0, "=backrest ? armY + 0.02 : cradleY", "=-legZ - 0.02"],
            segments: 16,
        },
        {
            id: "armUnit", type: "mesh.sweep", output: false,
            path: "@armPath", radius: "=style == 'park' ? 0.015 : 0.016", sides: 10,
            region: "=style == 'stone' ? 'bolt' : 'frame'",
        },
        {
            id: "endArmrests", type: "geo.transform", when: "=armrests", repeat: 2,
            mesh: "@armUnit",
            at: ["=(index * 2 - 1) * (frameSpan / 2)", 0, 0],
        },
        {
            id: "centerArmrest", type: "geo.transform", when: "=centerArm",
            mesh: "@armUnit",
            at: [0, 0, 0],
        },
        // ===== 3. Seat & backrest slats ===========================================================
        {
            id: "seatSlats", type: "mesh.box", repeat: "=slats",
            size: ["=length", "=slatT", "=slatW"], radius: 0.005,
            rotate: ["=index == 0 ? 12 : 0", 0, 0],
            at: [0, "=seatTopY - slatT / 2 - (index == 0 ? 0.008 : 0)", "=seatDepth / 2 - seatPitch * (index + 0.5) - 0.02"],
            region: "slats",
        },
        {
            id: "backSlatsGeo", type: "mesh.box", when: "=backrest", repeat: "=backSlats",
            size: ["=length", "=backSlatW", "=slatT"], radius: 0.005,
            rotate: ["=-backAngle", 0, 0],
            at: [
                0,
                "=seatTopY + 0.04 + (index + 0.5) * backPitch * cos(rad(backAngle))",
                "=-legZ - 0.005 - (0.04 + (index + 0.5) * backPitch) * sin(rad(backAngle))",
            ],
            region: "slats",
        },
        // Carriage bolts on the outer support frames for the front and rear seat slats
        {
            id: "seatBolts", type: "mesh.cylinder", repeat: 4,
            radius: 0.006, height: 0.006, segments: 8,
            at: [
                "=(index % 2 * 2 - 1) * (frameSpan / 2)",
                "=seatTopY - 0.001",
                "=(floor(index / 2) * 2 - 1) * (seatDepth * 0.32)",
            ],
            region: "bolt",
        },
    ],
};

export default bench;
