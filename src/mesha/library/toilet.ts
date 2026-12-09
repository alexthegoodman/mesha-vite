import type { ObjectDef } from "../mesha_object";

/**
 * A ceramic household or commercial toilet facing +Z: sculpted hollow-walled bowl with water
 * level, rear mounting deck, hinged seat ring and lid (with automatic lid-clears-seat
 * kinematics), two-piece or one-piece tank with lever/dual-button flush or commercial flushometer
 * valve, floor bolt caps, and rear supply shutoff plumbing.
 */
const toilet: ObjectDef = {
    id: "household.toilet",
    name: "Toilet",
    category: "Household",
    tags: ["toilet", "wc", "commode", "bathroom", "plumbing", "ceramic", "porcelain", "fixture", "household"],
    description: "Ceramic toilet with hollow bowl, water, hinged seat and lid, flush tank or commercial valve, and supply plumbing.",
    featured: ["style", "rimHeight", "bowlLength", "flushType", "seatOpen", "lidOpen", "bodyFinish", "seatFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Hardware" },
        { id: "details", label: "Seat & Water" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "two_piece", options: ["two_piece", "one_piece", "commercial"], optionLabels: ["Two-piece tank", "One-piece skirted", "Commercial valve"], group: "layout" },
        { id: "rimHeight", label: "Rim height", type: "number", default: 0.39, min: 0.34, max: 0.47, unit: "m", group: "size" },
        { id: "bowlWidth", label: "Bowl width", type: "number", default: 0.37, min: 0.32, max: 0.44, unit: "m", group: "size" },
        { id: "bowlLength", label: "Bowl length", type: "number", default: 0.48, min: 0.40, max: 0.58, unit: "m", group: "size" },
        { id: "tankWidth", label: "Tank width", type: "number", default: 0.40, min: 0.34, max: 0.50, unit: "m", group: "size", visibleIf: "=style != 'commercial'" },
        { id: "tankHeight", label: "Tank height", type: "number", default: 0.37, min: 0.26, max: 0.46, unit: "m", group: "size", visibleIf: "=style != 'commercial'" },
        { id: "tankDepth", label: "Tank depth", type: "number", default: 0.19, min: 0.15, max: 0.25, unit: "m", group: "size", visibleIf: "=style != 'commercial'" },
        { id: "flushType", label: "Flush control", type: "enum", default: "button", options: ["button", "lever"], optionLabels: ["Top dual-button", "Side lever"], group: "layout", visibleIf: "=style != 'commercial'" },
        { id: "supplyPipe", label: "Supply line & valve", type: "bool", default: true, group: "layout" },
        { id: "seatPresent", label: "Seat & lid", type: "bool", default: true, group: "details" },
        { id: "seatOpen", label: "Seat raised", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=seatPresent", description: "Raises the seat ring; the lid automatically lifts to clear it." },
        { id: "lidOpen", label: "Lid raised", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=seatPresent", description: "Raises the top lid on its rear hinges." },
        { id: "waterLevel", label: "Bowl water", type: "number", default: 0.65, min: 0, max: 1, group: "details", description: "0 drains the bowl dry." },
        { id: "bodyFinish", label: "Porcelain body", type: "material", default: "ceramic.white", materials: ["ceramic", "paint", "stone.marble", "metal.steel", "metal.rust"], group: "materials" },
        { id: "seatFinish", label: "Seat & lid", type: "material", default: "plastic.white", materials: ["plastic", "wood", "paint"], group: "materials", visibleIf: "=seatPresent" },
        { id: "hardwareFinish", label: "Flush & plumbing", type: "material", default: "metal.chrome", materials: ["metal.chrome", "metal.brass", "metal.black", "metal.steel", "metal.rust"], group: "materials" },
        { id: "waterFinish", label: "Water", type: "material", default: "glass.clear", materials: ["glass.clear", "glass.green", "water.toxic"], group: "materials", visibleIf: "=waterLevel > 0.02" },
    ],
    derived: {
        isOnePiece: "=style == 'one_piece'",
        isCommercial: "=style == 'commercial'",
        hasTank: "=!isCommercial",
        // Bowl geometry
        outerRx: "=bowlWidth / 2",
        outerRz: "=bowlLength / 2",
        bowlAspect: "=outerRz / outerRx",
        rimWall: 0.032,
        innerRx: "=outerRx - rimWall",
        baseRx: "=isOnePiece ? outerRx * 0.86 : outerRx * 0.64",
        waistRx: "=isOnePiece ? outerRx * 0.84 : outerRx * 0.48",
        trapY: "=clamp(rimHeight * 0.34, 0.10, rimHeight - 0.16)",
        waterY: "=trapY + 0.02 + waterLevel * (rimHeight - trapY - 0.11)",
        waterRx: "=innerRx * (0.44 + waterLevel * 0.26)",
        // Overall Z layout centered at Z = 0
        rearZoneD: "=hasTank ? tankDepth + 0.065 : 0.11",
        totalD: "=rearZoneD + bowlLength * 0.78",
        backZ: "=-totalD / 2",
        frontZ: "=totalD / 2",
        bowlZc: "=frontZ - outerRz",
        // Rear deck & hinge placement
        hingeZ: "=bowlZc - outerRz * 0.84",
        deckZ0: "=backZ + 0.012",
        deckZ1: "=bowlZc - outerRz * 0.30",
        deckD: "=deckZ1 - deckZ0",
        deckZc: "=(deckZ0 + deckZ1) / 2",
        deckW: "=hasTank ? max(tankWidth * 0.86, bowlWidth * 0.72) : bowlWidth * 0.68",
        // Tank dimensions
        tankZc: "=backZ + tankDepth / 2",
        tankY0: "=isOnePiece ? rimHeight - 0.03 : rimHeight",
        tankLidH: 0.026,
        tankBodyH: "=tankHeight - tankLidH",
        // Seat & lid kinematics (lid never clips through raised seat)
        seatT: 0.016,
        lidT: 0.014,
        seatLen: "=frontZ - hingeZ - 0.008",
        seatW: "=bowlWidth * 0.96",
        seatHoleW: "=innerRx * 1.82",
        seatHoleLen: "=seatLen * 0.72",
        seatAngle: "=seatOpen * 92",
        lidAngle: "=max(seatOpen, lidOpen) * 96",
        // Supply valve
        supplyX: "=-max(baseRx, tankWidth * 0.42) - 0.055",
        supplyZ: "=backZ + 0.045",
    },
    rules: [
        { check: "=innerRx > 0.10", message: "Bowl width is too narrow for the rim wall." },
        { check: "=rimHeight > trapY + 0.12", message: "Rim height is too low for the bowl well." },
        { check: "=!hasTank || tankWidth >= 0.30", message: "Tank width is too narrow." },
    ],
    regions: {
        body: { label: "Porcelain body", material: "=bodyFinish" },
        seat: { label: "Seat & lid", material: "=seatFinish" },
        hardware: { label: "Flush & plumbing", material: "=hardwareFinish" },
        water: { label: "Bowl water", material: "=waterFinish" },
        dark: { label: "Bumpers & seals", material: "rubber.black" },
    },
    presets: [
        {
            name: "Modern white two-piece",
            values: {
                style: "two_piece", flushType: "button", rimHeight: 0.39, bowlWidth: 0.37, bowlLength: 0.48,
                bodyFinish: "ceramic.white", seatFinish: "plastic.white", hardwareFinish: "metal.chrome", waterFinish: "glass.clear",
            },
        },
        {
            name: "Sleek one-piece",
            values: {
                style: "one_piece", flushType: "button", rimHeight: 0.40, bowlWidth: 0.38, bowlLength: 0.50,
                tankHeight: 0.31, tankWidth: 0.39, bodyFinish: "ceramic.white", seatFinish: "plastic.white", hardwareFinish: "metal.chrome",
            },
        },
        {
            name: "Classic oak & brass",
            values: {
                style: "two_piece", flushType: "lever", rimHeight: 0.39, bowlWidth: 0.36, bowlLength: 0.45,
                bodyFinish: "paint.cream", seatFinish: "wood.oak", hardwareFinish: "metal.brass",
            },
        },
        {
            name: "Commercial flushometer",
            values: {
                style: "commercial", rimHeight: 0.41, bowlWidth: 0.37, bowlLength: 0.52,
                bodyFinish: "ceramic.white", seatFinish: "plastic.black", hardwareFinish: "metal.chrome",
            },
        },
        {
            name: "Wasteland derelict",
            values: {
                style: "two_piece", flushType: "lever", bodyFinish: "ceramic.speckled", seatFinish: "wood.weathered",
                hardwareFinish: "metal.rust", waterFinish: "water.toxic", waterLevel: 0.25, seatOpen: 0.35, lidOpen: 0.85,
            },
        },
    ],
    nodes: [
        // ===== Bowl & Pedestal (hollow-walled lathe stretched along Z) =====
        {
            id: "bowlProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                [0, 0],
                ["=baseRx", 0],
                ["=baseRx", 0.024],
                ["=waistRx", "=rimHeight * 0.32"],
                ["=waistRx * 1.08", "=rimHeight * 0.54"],
                ["=outerRx * 0.90", "=rimHeight * 0.72"],
                ["=outerRx", "=rimHeight - 0.045"],
                ["=outerRx", "=rimHeight - 0.012"],
                ["=outerRx - rimWall * 0.35", "=rimHeight"],
                ["=innerRx + 0.004", "=rimHeight - 0.004"],
                ["=innerRx", "=rimHeight - 0.022"],
                ["=innerRx * 0.94", "=rimHeight - 0.055"],
                ["=innerRx * 0.72", "=trapY + (rimHeight - trapY) * 0.38"],
                ["=innerRx * 0.36", "=trapY + 0.022"],
                [0, "=trapY"],
            ],
        },
        {
            id: "bowl", type: "mesh.lathe", region: "body",
            profile: "@bowlProfile", segments: 64, smoothAngle: 60,
            scale: [1, 1, "=bowlAspect"],
            at: [0, 0, "=bowlZc"],
        },

        // ===== Water surface inside the bowl =====
        {
            id: "water", type: "mesh.cylinder", when: "=waterLevel > 0.02", region: "water",
            radius: "=waterRx", height: 0.006, segments: 48,
            scale: [1, 1, "=bowlAspect"],
            at: [0, "=waterY - 0.003", "=bowlZc"],
        },

        // ===== Rear mounting deck / neck bridging bowl to tank or wall =====
        {
            id: "rearDeck", type: "mesh.box", region: "body",
            size: ["=deckW", 0.052, "=deckD"], radius: 0.018,
            at: [0, "=rimHeight - 0.026", "=deckZc"],
        },
        {
            id: "rearPedestal", type: "mesh.box", when: "=isOnePiece", region: "body",
            size: ["=deckW * 0.92", "=rimHeight - 0.02", "=tankDepth + 0.04"], radius: 0.022,
            at: [0, "=(rimHeight - 0.02) / 2", "=backZ + (tankDepth + 0.04) / 2 + 0.006"],
        },
        {
            id: "rearShroud", type: "mesh.box", when: "=!isOnePiece", region: "body",
            size: ["=baseRx * 1.45", "=rimHeight * 0.68", "=deckD * 0.72"], radius: 0.02,
            at: [0, "=rimHeight * 0.34", "=deckZc + 0.01"],
        },

        // ===== Flush Tank (two-piece & one-piece) =====
        {
            id: "tankBody", type: "mesh.box", when: "=hasTank", region: "body",
            size: ["=tankWidth", "=tankBodyH", "=tankDepth"], radius: 0.026,
            at: [0, "=tankY0 + tankBodyH / 2", "=tankZc"],
        },
        {
            id: "tankLid", type: "mesh.box", when: "=hasTank", region: "body",
            size: ["=tankWidth + 0.014", "=tankLidH", "=tankDepth + 0.014"], radius: 0.011,
            at: [0, "=tankY0 + tankBodyH + tankLidH / 2 - 0.002", "=tankZc"],
        },

        // Top dual-flush button
        {
            id: "buttonBezel", type: "mesh.cylinder", when: "=hasTank && flushType == 'button'", region: "hardware",
            radius: 0.026, height: 0.005, bevel: 0.002, segments: 32,
            at: [0, "=tankY0 + tankHeight - 0.001", "=tankZc"],
        },
        {
            id: "buttonCap", type: "mesh.cylinder", when: "=hasTank && flushType == 'button'", region: "hardware",
            radius: 0.019, height: 0.005, bevel: 0.002, segments: 32,
            at: [0, "=tankY0 + tankHeight + 0.002", "=tankZc"],
        },

        // Side flush lever
        {
            id: "leverEscutcheon", type: "mesh.cylinder", when: "=hasTank && flushType == 'lever'", region: "hardware",
            radius: 0.016, height: 0.008, bevel: 0.002, segments: 24,
            rotate: [90, 0, 0],
            at: ["=-tankWidth / 2 + 0.055", "=tankY0 + tankBodyH - 0.055", "=tankZc + tankDepth / 2 + 0.003"],
        },
        {
            id: "leverArm", type: "mesh.box", when: "=hasTank && flushType == 'lever'", region: "hardware",
            size: [0.055, 0.012, 0.010], radius: 0.004,
            at: ["=-tankWidth / 2 + 0.032", "=tankY0 + tankBodyH - 0.055", "=tankZc + tankDepth / 2 + 0.014"],
        },

        // ===== Commercial Flushometer Valve (no tank) =====
        {
            id: "spudNut", type: "mesh.cylinder", when: "=isCommercial", region: "hardware",
            radius: 0.024, height: 0.022, bevel: 0.003, segments: 16,
            at: [0, "=rimHeight + 0.011", "=backZ + 0.055"],
        },
        {
            id: "vacuumBreaker", type: "mesh.cylinder", when: "=isCommercial", region: "hardware",
            radius: 0.016, height: 0.24, bevel: 0.002, segments: 24,
            at: [0, "=rimHeight + 0.13", "=backZ + 0.055"],
        },
        {
            id: "valveBody", type: "mesh.cylinder", when: "=isCommercial", region: "hardware",
            radius: 0.028, height: 0.085, bevel: 0.006, segments: 28,
            at: [0, "=rimHeight + 0.27", "=backZ + 0.055"],
        },
        {
            id: "valveWallArm", type: "mesh.cylinder", when: "=isCommercial", region: "hardware",
            radius: 0.015, height: 0.065, bevel: 0.002, segments: 20,
            rotate: [90, 0, 0],
            at: [0, "=rimHeight + 0.27", "=backZ + 0.025"],
        },
        {
            id: "valveHandle", type: "mesh.cylinder", when: "=isCommercial", region: "hardware",
            radius: 0.008, height: 0.075, bevel: 0.002, segments: 16,
            rotate: [0, 0, 90],
            at: [-0.048, "=rimHeight + 0.27", "=backZ + 0.055"],
        },

        // ===== Hinged Seat Ring & Lid =====
        {
            id: "hingeBar", type: "mesh.cylinder", when: "=seatPresent", region: "hardware",
            radius: 0.010, height: 0.15, bevel: 0.002, segments: 20,
            rotate: [0, 0, 90],
            at: [0, "=rimHeight + 0.011", "=hingeZ"],
        },
        {
            id: "hingePosts", type: "mesh.cylinder", repeat: 2, when: "=seatPresent", region: "hardware",
            radius: 0.011, height: 0.016, bevel: 0.002, segments: 20,
            at: ["=(index == 0 ? -1 : 1) * 0.065", "=rimHeight + 0.006", "=hingeZ"],
        },
        // Seat ring (outer ellipse minus inner ellipse, shifted so rear edge is at z = 0)
        {
            id: "seatOuterBase", type: "curve.ellipse", output: false,
            rx: "=seatW / 2", ry: "=seatLen / 2", segments: 48,
        },
        {
            id: "seatOuterCurve", type: "curve.transform", output: false,
            curve: "@seatOuterBase", offset: [0, "=seatLen / 2"],
        },
        {
            id: "seatInnerBase", type: "curve.ellipse", output: false,
            rx: "=seatHoleW / 2", ry: "=seatHoleLen / 2", segments: 48,
        },
        {
            id: "seatInnerCurve", type: "curve.transform", output: false,
            curve: "@seatInnerBase", offset: [0, "=seatLen * 0.53"],
        },
        {
            id: "seatRing", type: "mesh.extrude", when: "=seatPresent", region: "seat",
            outline: "@seatOuterCurve", holes: ["@seatInnerCurve"],
            height: "=seatT", bevel: 0.005, bevelSegments: 4,
            rotate: ["=-seatAngle", 0, 0],
            at: [0, "=rimHeight + 0.004", "=hingeZ"],
        },
        // Seat lid
        {
            id: "lidCurveBase", type: "curve.ellipse", output: false,
            rx: "=seatW / 2", ry: "=seatLen / 2", segments: 48,
        },
        {
            id: "lidCurve", type: "curve.transform", output: false,
            curve: "@lidCurveBase", offset: [0, "=seatLen / 2"],
        },
        {
            id: "seatLid", type: "mesh.extrude", when: "=seatPresent", region: "seat",
            outline: "@lidCurve",
            height: "=lidT", bevel: 0.005, bevelSegments: 4,
            rotate: ["=-lidAngle", 0, 0],
            at: [0, "=rimHeight + seatT + 0.006", "=hingeZ"],
        },

        // ===== Floor Bolt Caps & Supply Plumbing =====
        {
            id: "boltCaps", type: "mesh.cylinder", repeat: 2, region: "body",
            radius: 0.015, height: 0.018, bevel: 0.005, segments: 20,
            at: ["=(index == 0 ? -1 : 1) * (baseRx + 0.012)", 0.009, "=bowlZc"],
        },
        {
            id: "supplyEscutcheon", type: "mesh.cylinder", when: "=supplyPipe", region: "hardware",
            radius: 0.024, height: 0.006, bevel: 0.002, segments: 24,
            at: ["=supplyX", 0.003, "=supplyZ"],
        },
        {
            id: "supplyValve", type: "mesh.cylinder", when: "=supplyPipe", region: "hardware",
            radius: 0.011, height: 0.085, bevel: 0.003, segments: 20,
            at: ["=supplyX", 0.045, "=supplyZ"],
        },
        {
            id: "supplyKnob", type: "mesh.cylinder", when: "=supplyPipe", region: "hardware",
            radius: 0.014, height: 0.010, bevel: 0.003, segments: 16,
            rotate: [90, 0, 0],
            at: ["=supplyX", 0.068, "=supplyZ + 0.016"],
        },
        {
            id: "supplyLine", type: "mesh.sweep", when: "=supplyPipe", region: "hardware",
            radius: 0.0055, sides: 12,
            path: [
                ["=supplyX", 0.085, "=supplyZ"],
                ["=supplyX", 0.17, "=supplyZ + 0.01"],
                ["=supplyX * 0.72", 0.27, "=tankZc"],
                ["=-tankWidth * 0.30", "=hasTank ? tankY0 + 0.01 : rimHeight * 0.72", "=hasTank ? tankZc : deckZc"],
            ],
        },
    ],
};

export default toilet;
