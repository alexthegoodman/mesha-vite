import type { ObjectDef } from "../mesha_object";

/**
 * A bathroom sink facing +Z: hollow-walled ceramic basin with drain flange and pop-up stopper,
 * optional basin water, single-lever / widespread / high-arc faucet with water stream, exposed
 * P-trap and twin angle-stop supply lines, and a choice of sculpted pedestal, open-frame metal
 * console, or hollow vanity cabinet with swinging doors and real countertop cutout.
 */
const sink: ObjectDef = {
    id: "household.sink",
    name: "Bathroom Sink",
    category: "Household",
    tags: ["sink", "basin", "vanity", "pedestal", "bathroom", "faucet", "tap", "plumbing", "ceramic", "household"],
    description: "Bathroom sink with hollow basin, drain, faucet and handles, optional water, and pedestal, console, or vanity base.",
    featured: ["style", "width", "height", "faucetStyle", "doorsOpen", "faucetOpen", "bodyFinish", "hardwareFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Base & Faucet" },
        { id: "details", label: "Articulation & Water" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "pedestal", options: ["pedestal", "vanity", "console"], optionLabels: ["Pedestal", "Vanity cabinet", "Metal console"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: "=style == 'vanity' ? 0.78 : 0.60", min: 0.48, max: 1.20, unit: "m", group: "size" },
        { id: "height", label: "Rim height", type: "number", default: 0.84, min: 0.72, max: 0.96, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.50, min: 0.42, max: 0.64, unit: "m", group: "size" },
        { id: "basinWidth", label: "Basin width", type: "number", default: 0.42, min: 0.30, max: 0.58, unit: "m", group: "size" },
        { id: "basinDepth", label: "Basin depth", type: "number", default: 0.16, min: 0.11, max: 0.22, unit: "m", group: "size" },
        { id: "faucetStyle", label: "Faucet", type: "enum", default: "single", options: ["single", "widespread", "tall"], optionLabels: ["Single lever", "Widespread 3-hole", "High-arc gooseneck"], group: "layout" },
        { id: "plumbing", label: "Exposed P-trap & valves", type: "bool", default: true, group: "layout" },
        { id: "doorsOpen", label: "Vanity doors", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=style == 'vanity'", description: "Swings the vanity cabinet doors open." },
        { id: "faucetOpen", label: "Faucet flow", type: "number", default: 0, min: 0, max: 1, group: "details", description: "Opens the faucet handle and turns on the water stream." },
        { id: "waterLevel", label: "Basin water", type: "number", default: 0.25, min: 0, max: 1, group: "details", description: "0 drains the basin dry." },
        { id: "bodyFinish", label: "Ceramic basin", type: "material", default: "ceramic.white", materials: ["ceramic", "paint", "stone.marble", "metal.steel", "metal.copper"], group: "materials" },
        { id: "cabinetFinish", label: "Vanity cabinet", type: "material", default: "wood.walnut", materials: ["wood", "paint"], group: "materials", visibleIf: "=style == 'vanity'" },
        { id: "counterFinish", label: "Countertop", type: "material", default: "stone.marble", materials: ["stone.marble", "stone.slate", "stone.granite", "wood", "ceramic", "paint"], group: "materials", visibleIf: "=style == 'vanity'" },
        { id: "hardwareFinish", label: "Faucet, legs & trap", type: "material", default: "metal.chrome", materials: ["metal.chrome", "metal.brass", "metal.black", "metal.steel", "metal.copper", "metal.rust"], group: "materials" },
        { id: "waterFinish", label: "Water", type: "material", default: "glass.clear", materials: ["glass.clear", "glass.green", "water.toxic"], group: "materials", visibleIf: "=waterLevel > 0.02 || faucetOpen > 0.1" },
    ],
    derived: {
        isPedestal: "=style == 'pedestal'",
        isVanity: "=style == 'vanity'",
        isConsole: "=style == 'console'",
        W: "=width",
        H: "=height",
        D: "=depth",
        backZ: "=-D / 2",
        frontZ: "=D / 2",
        // Basin dimensions & placement
        rimWall: 0.026,
        outerRx: "=min(basinWidth, W - 0.08) / 2",
        innerRx: "=outerRx - rimWall",
        basinLen: "=min(D - 0.13, outerRx * 1.65)",
        outerRz: "=basinLen / 2",
        innerRz: "=outerRz - rimWall",
        basinAspect: "=outerRz / outerRx",
        basinZc: "=frontZ - outerRz - 0.035",
        rimY: "=H",
        drainY: "=H - basinDepth",
        outerBottomY: "=drainY - 0.022",
        // Water in basin
        waterY: "=drainY + 0.014 + waterLevel * (basinDepth - 0.048)",
        waterRx: "=innerRx * (0.48 + waterLevel * 0.34)",
        // Faucet deck behind basin
        deckZ0: "=backZ",
        deckZ1: "=basinZc - innerRz - 0.008",
        deckD: "=max(0.08, deckZ1 - deckZ0)",
        deckZc: "=(deckZ0 + deckZ1) / 2",
        faucetZ: "=backZ + min(0.068, deckD * 0.52)",
        spoutTipZ: "=basinZc - innerRz * 0.35",
        spoutReach: "=spoutTipZ - faucetZ",
        spoutTipY: "=faucetStyle == 'tall' ? H + 0.21 : H + 0.125",
        leverLift: "=faucetOpen * 24",
        // Pedestal column
        pedBaseR: "=clamp(min(W, D) * 0.26, 0.11, 0.16)",
        pedWaistR: "=pedBaseR * 0.68",
        // Console frame
        legR: 0.015,
        frameY: "=outerBottomY - 0.02",
        towelBarY: "=H * 0.42",
        // Vanity cabinet
        counterT: 0.028,
        counterY0: "=H - counterT - 0.008",
        cabFootH: 0.08,
        cabSideT: 0.022,
        cabD: "=D - 0.024",
        cabZc: "=backZ + cabD / 2",
        cabH: "=counterY0 - cabFootH",
        inW: "=W - cabSideT * 2",
        doorW: "=(W - 0.006) / 2",
        doorH: "=cabH - 0.008",
        doorZ: "=cabZc + cabD / 2 + 0.010",
        doorSwing: "=doorsOpen * 95",
        // P-trap & supply
        trapTopY: "=outerBottomY",
        trapBendY: "=max(0.28, outerBottomY - 0.22)",
        supplyX: 0.095,
        supplyWallZ: "=backZ + 0.03",
    },
    rules: [
        { check: "=innerRx > 0.08", message: "Basin width is too narrow for the rim wall." },
        { check: "=deckD >= 0.075", message: "Sink depth is too shallow for the rear faucet deck." },
        { check: "=outerBottomY > 0.38", message: "Sink height is too low for the basin depth and trap." },
    ],
    regions: {
        body: { label: "Ceramic basin", material: "=bodyFinish" },
        cabinet: { label: "Vanity cabinet", material: "=cabinetFinish" },
        counter: { label: "Countertop", material: "=counterFinish" },
        hardware: { label: "Faucet, legs & trap", material: "=hardwareFinish" },
        water: { label: "Water", material: "=waterFinish" },
        dark: { label: "Seals & overflow", material: "rubber.black" },
    },
    presets: [
        {
            name: "Modern pedestal",
            values: {
                style: "pedestal", width: 0.60, height: 0.84, depth: 0.50, faucetStyle: "single",
                bodyFinish: "ceramic.white", hardwareFinish: "metal.chrome", waterFinish: "glass.clear",
            },
        },
        {
            name: "Marble & walnut vanity",
            values: {
                style: "vanity", width: 0.86, height: 0.86, depth: 0.54, faucetStyle: "widespread",
                bodyFinish: "ceramic.white", cabinetFinish: "wood.walnut", counterFinish: "stone.marble",
                hardwareFinish: "metal.brass",
            },
        },
        {
            name: "Industrial brass console",
            values: {
                style: "console", width: 0.72, height: 0.85, depth: 0.50, faucetStyle: "tall",
                bodyFinish: "ceramic.white", hardwareFinish: "metal.brass",
            },
        },
        {
            name: "Matte black vanity",
            values: {
                style: "vanity", width: 0.76, height: 0.84, depth: 0.50, faucetStyle: "single",
                bodyFinish: "paint.black", cabinetFinish: "paint.black", counterFinish: "stone.slate",
                hardwareFinish: "metal.black",
            },
        },
        {
            name: "Wasteland rusted",
            values: {
                style: "console", width: 0.64, faucetStyle: "widespread",
                bodyFinish: "ceramic.speckled", hardwareFinish: "metal.rust",
                waterFinish: "water.toxic", waterLevel: 0.22, faucetOpen: 0,
            },
        },
    ],
    nodes: [
        // ===== Hollow Ceramic Basin (lathed & stretched to elliptical plan) =====
        {
            id: "basinProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                [0, "=outerBottomY"],
                ["=innerRx * 0.28", "=outerBottomY"],
                ["=innerRx * 0.65", "=outerBottomY + 0.024"],
                ["=outerRx * 0.92", "=drainY + basinDepth * 0.45"],
                ["=outerRx", "=rimY - 0.032"],
                ["=outerRx", "=rimY - 0.008"],
                ["=outerRx - rimWall * 0.35", "=rimY"],
                ["=innerRx + 0.004", "=rimY - 0.004"],
                ["=innerRx", "=rimY - 0.022"],
                ["=innerRx * 0.86", "=drainY + basinDepth * 0.42"],
                ["=innerRx * 0.42", "=drainY + 0.012"],
                [0, "=drainY"],
            ],
        },
        {
            id: "basin", type: "mesh.lathe", region: "body",
            profile: "@basinProfile", segments: 64, smoothAngle: 60,
            scale: [1, 1, "=basinAspect"],
            at: [0, 0, "=basinZc"],
        },

        // Drain flange, pop-up stopper & rear overflow bezel
        {
            id: "drainRing", type: "mesh.cylinder", region: "hardware",
            radius: 0.026, height: 0.004, bevel: 0.001, segments: 24,
            at: [0, "=drainY + 0.002", "=basinZc"],
        },
        {
            id: "drainStopper", type: "mesh.cylinder", region: "hardware",
            radius: 0.018, height: 0.006, bevel: 0.002, segments: 24,
            at: [0, "=drainY + 0.006", "=basinZc"],
        },
        {
            id: "overflowBezel", type: "mesh.cylinder", region: "hardware",
            radius: 0.011, height: 0.006, bevel: 0.002, segments: 20,
            rotate: [78, 0, 0],
            at: [0, "=rimY - 0.042", "=basinZc - innerRz * 0.94"],
        },

        // Water pool inside basin
        {
            id: "basinWater", type: "mesh.cylinder", when: "=waterLevel > 0.02", region: "water",
            radius: "=waterRx", height: 0.005, segments: 48,
            scale: [1, 1, "=basinAspect"],
            at: [0, "=waterY - 0.0025", "=basinZc"],
        },

        // ===== Pedestal & Console Rear Ceramic Deck =====
        {
            id: "ceramicDeck", type: "mesh.box", when: "=!isVanity", region: "body",
            size: ["=W", 0.044, "=deckD + 0.04"], radius: 0.018,
            at: [0, "=rimY - 0.022", "=deckZc + 0.01"],
        },
        {
            id: "ceramicApron", type: "mesh.box", when: "=!isVanity", region: "body",
            size: ["=W * 0.92", 0.036, "=D * 0.56"], radius: 0.016,
            at: [0, "=rimY - 0.032", "=backZ + D * 0.28"],
        },

        // ===== Style 1: Pedestal Column =====
        {
            id: "pedestalProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                [0, 0],
                ["=pedBaseR", 0],
                ["=pedBaseR", 0.028],
                ["=pedBaseR * 0.82", 0.065],
                ["=pedWaistR", "=outerBottomY * 0.35"],
                ["=pedWaistR * 1.06", "=outerBottomY * 0.78"],
                ["=pedBaseR * 0.92", "=outerBottomY + 0.02"],
                [0, "=outerBottomY + 0.02"],
            ],
        },
        {
            id: "pedestalColumn", type: "mesh.lathe", when: "=isPedestal", region: "body",
            profile: "@pedestalProfile", segments: 48, smoothAngle: 55,
            at: [0, 0, "=basinZc - 0.02"],
        },

        // ===== Style 2: Metal Console Stand =====
        {
            id: "consoleLegs", type: "mesh.cylinder", repeat: 4, when: "=isConsole", region: "hardware",
            radius: "=legR", height: "=rimY - 0.03", bevel: 0.003, segments: 20,
            at: ["=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.038)", 0, "=(index < 2 ? backZ + 0.045 : frontZ - 0.045)"],
        },
        {
            id: "consoleFeet", type: "mesh.cylinder", repeat: 4, when: "=isConsole", region: "hardware",
            radius: "=legR * 1.35", height: 0.014, bevel: 0.003, segments: 20,
            at: ["=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.038)", 0, "=(index < 2 ? backZ + 0.045 : frontZ - 0.045)"],
        },
        {
            id: "consoleFrontBar", type: "mesh.cylinder", when: "=isConsole", region: "hardware",
            radius: 0.011, height: "=W - 0.076", bevel: 0.002, segments: 16,
            rotate: [0, 0, 90],
            at: [0, "=towelBarY", "=frontZ - 0.045"],
        },
        {
            id: "consoleSideBars", type: "mesh.cylinder", repeat: 2, when: "=isConsole", region: "hardware",
            radius: 0.011, height: "=D - 0.09", bevel: 0.002, segments: 16,
            rotate: [90, 0, 0],
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - 0.038)", "=towelBarY", 0],
        },
        {
            id: "consoleRearBar", type: "mesh.cylinder", when: "=isConsole", region: "hardware",
            radius: 0.011, height: "=W - 0.076", bevel: 0.002, segments: 16,
            rotate: [0, 0, 90],
            at: [0, "=towelBarY", "=backZ + 0.045"],
        },

        // ===== Style 3: Hollow Vanity Cabinet & Real-Cutout Countertop =====
        {
            id: "counterOuter", type: "curve.rect", output: false,
            width: "=W", height: "=D", radius: 0.014,
        },
        {
            id: "counterHoleBase", type: "curve.ellipse", output: false,
            rx: "=innerRx + 0.003", ry: "=innerRz + 0.003", segments: 48,
        },
        {
            id: "counterHole", type: "curve.transform", output: false,
            curve: "@counterHoleBase", offset: [0, "=basinZc"],
        },
        {
            id: "counterSlab", type: "mesh.extrude", when: "=isVanity", region: "counter",
            outline: "@counterOuter", holes: ["@counterHole"],
            height: "=counterT", bevel: 0.004, bevelSegments: 3,
            at: [0, "=counterY0", 0],
        },
        // Vanity feet
        {
            id: "vanityFeet", type: "mesh.cylinder", repeat: 4, when: "=isVanity", region: "hardware",
            radius: 0.018, height: "=cabFootH", bevel: 0.003, segments: 20,
            at: ["=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.05)", 0, "=(index < 2 ? cabZc - cabD / 2 + 0.05 : cabZc + cabD / 2 - 0.05)"],
        },
        // Hollow vanity carcass (back, sides, bottom)
        {
            id: "cabBack", type: "mesh.box", when: "=isVanity", region: "cabinet",
            size: ["=W", "=cabH", "=cabSideT"], radius: 0.004,
            at: [0, "=cabFootH + cabH / 2", "=cabZc - cabD / 2 + cabSideT / 2"],
        },
        {
            id: "cabSides", type: "mesh.box", repeat: 2, when: "=isVanity", region: "cabinet",
            size: ["=cabSideT", "=cabH", "=cabD"], radius: 0.004,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - cabSideT / 2)", "=cabFootH + cabH / 2", "=cabZc"],
        },
        {
            id: "cabBottom", type: "mesh.box", when: "=isVanity", region: "cabinet",
            size: ["=inW", "=cabSideT", "=cabD"], radius: 0.004,
            at: [0, "=cabFootH + cabSideT / 2", "=cabZc"],
        },
        // Left & right hinged vanity doors with handles
        {
            id: "leftDoorPanel", type: "mesh.box", output: false,
            size: ["=doorW", "=doorH", 0.020], radius: 0.005,
            at: ["=doorW / 2", "=doorH / 2", 0],
        },
        {
            id: "leftDoorPull", type: "object", object: "component.handle", output: false,
            params: { style: "bar", length: 0.14, thickness: 0.009, projection: 0.028 },
            rotate: [0, 0, 90],
            at: ["=doorW - 0.032", "=doorH - 0.11", 0.010],
        },
        {
            id: "leftDoorUnit", type: "geo.join", output: false,
            meshes: ["@leftDoorPanel", "@leftDoorPull"],
        },
        {
            id: "leftDoor", type: "geo.transform", when: "=isVanity", region: "cabinet",
            mesh: "@leftDoorUnit",
            rotate: [0, "=-doorSwing", 0],
            at: ["=-W / 2 + 0.002", "=cabFootH + 0.004", "=doorZ"],
        },
        {
            id: "rightDoorPanel", type: "mesh.box", output: false,
            size: ["=doorW", "=doorH", 0.020], radius: 0.005,
            at: ["=-doorW / 2", "=doorH / 2", 0],
        },
        {
            id: "rightDoorPull", type: "object", object: "component.handle", output: false,
            params: { style: "bar", length: 0.14, thickness: 0.009, projection: 0.028 },
            rotate: [0, 0, 90],
            at: ["=-doorW + 0.032", "=doorH - 0.11", 0.010],
        },
        {
            id: "rightDoorUnit", type: "geo.join", output: false,
            meshes: ["@rightDoorPanel", "@rightDoorPull"],
        },
        {
            id: "rightDoor", type: "geo.transform", when: "=isVanity", region: "cabinet",
            mesh: "@rightDoorUnit",
            rotate: [0, "=doorSwing", 0],
            at: ["=W / 2 - 0.002", "=cabFootH + 0.004", "=doorZ"],
        },

        // ===== Faucet & Handles =====
        {
            id: "faucetBase", type: "mesh.cylinder", region: "hardware",
            radius: 0.024, height: 0.012, bevel: 0.003, segments: 28,
            at: [0, "=rimY", "=faucetZ"],
        },
        {
            id: "faucetSpout", type: "mesh.sweep", region: "hardware",
            radius: "=faucetStyle == 'tall' ? 0.011 : 0.013", sides: 20,
            path: [
                [0, "=rimY + 0.010", "=faucetZ"],
                [0, "=faucetStyle == 'tall' ? rimY + 0.17 : rimY + 0.085", "=faucetZ"],
                [0, "=faucetStyle == 'tall' ? rimY + 0.25 : rimY + 0.14", "=faucetZ + spoutReach * 0.45"],
                [0, "=spoutTipY", "=spoutTipZ"],
            ],
        },
        // Single lever handle
        {
            id: "singleLever", type: "mesh.box", when: "=faucetStyle != 'widespread'", region: "hardware",
            size: [0.014, 0.008, 0.062], radius: 0.003,
            rotate: ["=-leverLift", 0, 0],
            at: [0, "=rimY + 0.068", "=faucetZ + 0.022"],
        },
        // Widespread hot & cold handles
        {
            id: "widespreadStems", type: "mesh.cylinder", repeat: 2, when: "=faucetStyle == 'widespread'", region: "hardware",
            radius: 0.016, height: 0.036, bevel: 0.003, segments: 24,
            at: ["=(index == 0 ? -1 : 1) * 0.10", "=rimY", "=faucetZ"],
        },
        {
            id: "widespreadLevers", type: "mesh.box", repeat: 2, when: "=faucetStyle == 'widespread'", region: "hardware",
            size: [0.044, 0.008, 0.012], radius: 0.003,
            rotate: [0, "=(index == 0 ? -1 : 1) * faucetOpen * 45", 0],
            at: ["=(index == 0 ? -1 : 1) * 0.118", "=rimY + 0.036", "=faucetZ"],
        },

        // Water stream when faucet is open
        {
            id: "waterStream", type: "mesh.cylinder", when: "=faucetOpen > 0.1", region: "water",
            radius: "=0.004 + faucetOpen * 0.004", height: "=spoutTipY - max(drainY, waterY)", segments: 12,
            at: [0, "=max(drainY, waterY)", "=spoutTipZ"],
        },

        // ===== Under-Sink P-Trap & Twin Supply Lines =====
        {
            id: "pTrap", type: "mesh.sweep", when: "=plumbing", region: "hardware",
            radius: 0.016, sides: 16,
            path: [
                [0, "=trapTopY", "=basinZc"],
                [0, "=trapBendY + 0.04", "=basinZc"],
                [0, "=trapBendY", "=basinZc - 0.035"],
                [0, "=trapBendY + 0.05", "=basinZc - 0.075"],
                [0, "=trapBendY + 0.06", "=supplyWallZ"],
            ],
        },
        {
            id: "supplyValves", type: "mesh.cylinder", repeat: 2, when: "=plumbing", region: "hardware",
            radius: 0.012, height: 0.038, bevel: 0.003, segments: 16,
            rotate: [90, 0, 0],
            at: ["=(index == 0 ? -1 : 1) * supplyX", "=trapBendY + 0.08", "=supplyWallZ + 0.019"],
        },
        {
            id: "supplyLines", type: "mesh.sweep", repeat: 2, when: "=plumbing", region: "hardware",
            radius: 0.005, sides: 12,
            path: [
                ["=(index == 0 ? -1 : 1) * supplyX", "=trapBendY + 0.08", "=supplyWallZ + 0.032"],
                ["=(index == 0 ? -1 : 1) * supplyX * 0.8", "=trapBendY + 0.22", "=faucetZ + 0.02"],
                ["=(index == 0 ? -1 : 1) * 0.03", "=rimY - 0.02", "=faucetZ"],
            ],
        },
    ],
};

export default sink;
