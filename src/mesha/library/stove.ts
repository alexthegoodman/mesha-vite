import type { ObjectDef } from "../mesha_object";

/**
 * A freestanding household kitchen stove / oven range facing +Z: leveling feet, insulated hollow
 * oven cavity with wire racks and interior light, hinged glass-window oven door, slide-out bottom
 * warming drawer, front control knobs, optional rear backguard, and gas/retro grates or smooth
 * induction cooktop.
 */
const stove: ObjectDef = {
    id: "household.stove",
    name: "Kitchen Stove",
    category: "Household",
    tags: ["stove", "oven", "range", "cooktop", "kitchen", "appliance", "household", "gas", "induction", "retro"],
    description: "Freestanding gas, induction, or retro kitchen range with hollow oven cavity, racks, glass-window door, burners, and warming drawer.",
    featured: ["style", "width", "burners", "racks", "doorOpen", "drawerOpen", "bodyFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Cooktop & Oven" },
        { id: "details", label: "Controls & Articulation" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "gas", options: ["gas", "induction", "retro"], optionLabels: ["Gas range", "Induction", "Retro 50s"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.76, min: 0.56, max: 1.20, unit: "m", group: "size" },
        { id: "height", label: "Counter height", type: "number", default: 0.90, min: 0.80, max: 0.98, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.66, min: 0.54, max: 0.78, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.012, min: 0.004, max: 0.042, unit: "m", group: "size" },
        { id: "burners", label: "Burners / zones", type: "int", default: 4, min: 2, max: 6, group: "layout" },
        { id: "racks", label: "Oven racks", type: "int", default: 2, min: 1, max: 3, group: "layout" },
        { id: "backguard", label: "Rear backguard", type: "bool", default: true, group: "details" },
        { id: "ovenLight", label: "Oven & display light", type: "bool", default: true, group: "details" },
        { id: "doorOpen", label: "Oven door", type: "number", default: 0, min: 0, max: 1, group: "details", description: "Swings the oven door down on its bottom hinge." },
        { id: "drawerOpen", label: "Warming drawer", type: "number", default: 0, min: 0, max: 1, group: "details", description: "Slides the bottom warming drawer forward." },
        { id: "bodyFinish", label: "Cabinet & door", type: "material", default: "metal.steel", materials: ["metal", "paint"], group: "materials" },
        { id: "trimFinish", label: "Handles, knobs & trim", type: "material", default: "metal.chrome", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "cooktopFinish", label: "Cooktop & grates", type: "material", default: "metal.black", materials: ["metal", "paint", "ceramic", "stone"], group: "materials" },
        { id: "interiorFinish", label: "Oven interior", type: "material", default: "paint.black", materials: ["paint", "metal"], group: "materials" },
        { id: "glassFinish", label: "Oven door glass", type: "material", default: "glass.windowTinted", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.clear"], group: "materials" },
        { id: "glowFinish", label: "Lights & readout", type: "material", default: "glow.amber", materials: ["glow"], group: "materials" },
    ],
    derived: {
        isGas: "=style == 'gas'",
        isInduction: "=style == 'induction'",
        isRetro: "=style == 'retro'",
        W: "=width",
        H: "=height",
        D: "=depth",
        footH: 0.03,
        wall: 0.042,
        doorT: 0.046,
        topT: 0.032,
        bodyD: "=D - doorT",
        frontZ: "=D / 2",
        doorFrontZ: "=frontZ - doorT",
        backZ: "=-D / 2",
        cabY0: "=footH",
        cabH: "=H - footH",
        inW: "=W - wall * 2",
        inD: "=bodyD - wall",
        inZc: "=backZ + wall + inD / 2",
        // Vertical layout: bottom drawer, main oven bay, front control fascia, cooktop
        drawerH: "=clamp(cabH * 0.20, 0.13, 0.21)",
        ctrlH: "=clamp(cabH * 0.13, 0.09, 0.13)",
        ovenY0: "=cabY0 + drawerH + 0.014",
        ovenY1: "=H - topT - ctrlH - 0.010",
        ovenH: "=ovenY1 - ovenY0",
        ovenYc: "=(ovenY0 + ovenY1) / 2",
        inOvenH: "=ovenH - 0.024",
        inDrawerH: "=drawerH - 0.020",
        // Door & drawer articulation
        doorSwing: "=doorOpen * 82",
        drawerSlide: "=drawerOpen * clamp(inD * 0.65, 0.22, 0.42)",
        // Oven door window opening dimensions
        winW: "=clamp(W * 0.62, 0.26, W - 0.18)",
        winH: "=clamp(ovenH * 0.48, 0.14, ovenH - 0.16)",
        frameSideW: "=(W - winW) / 2",
        frameTopH: "=max(0.075, (ovenH - winH) * 0.56)",
        frameBotH: "=ovenH - winH - frameTopH",
        // Burner grid
        cols: "=ceil(burners / 2)",
        rows: "=burners > 1 ? 2 : 1",
        burnerSpanX: "=W - 0.22",
        burnerSpanZ: "=bodyD - 0.22",
        // Rack spacing inside oven cavity
        rackSpan: "=inOvenH * 0.62",
        rackStep: "=racks > 1 ? rackSpan / (racks - 1) : 0",
        // Control knobs (one per burner + 1 oven thermostat)
        knobCount: "=burners + 1",
        knobSpan: "=W - 0.16",
        // Backguard
        backguardH: "=isRetro ? 0.22 : 0.16",
    },
    rules: [
        { check: "=inW > 0.34", message: "Stove is too narrow for its insulated oven walls." },
        { check: "=ovenH > 0.28", message: "Oven cavity is too short." },
        { check: "=inD > 0.30", message: "Stove is too shallow for the oven cavity and door." },
    ],
    regions: {
        body: { label: "Cabinet & door", material: "=bodyFinish" },
        trim: { label: "Handles, knobs & trim", material: "=trimFinish" },
        cooktop: { label: "Cooktop & grates", material: "=cooktopFinish" },
        interior: { label: "Oven interior", material: "=interiorFinish" },
        dark: { label: "Feet, seals & vents", material: "rubber.black" },
        glass: { label: "Oven door glass", material: "=glassFinish" },
        glow: { label: "Lights & readout", material: "=glowFinish" },
    },
    presets: [
        { name: "Stainless pro range", values: { style: "gas", bodyFinish: "metal.steel", trimFinish: "metal.chrome", cooktopFinish: "metal.black", interiorFinish: "paint.black", glassFinish: "glass.windowTinted", glowFinish: "glow.amber" } },
        { name: "Retro 50s cream", values: { style: "retro", width: 0.80, rounding: 0.034, bodyFinish: "paint.cream", trimFinish: "metal.chrome", cooktopFinish: "paint.black", interiorFinish: "paint.black", glassFinish: "glass.window", glowFinish: "glow.candle" } },
        { name: "Modern induction", values: { style: "induction", width: 0.76, backguard: false, bodyFinish: "paint.black", trimFinish: "metal.steel", cooktopFinish: "metal.black", interiorFinish: "paint.black", glassFinish: "glass.windowTinted", glowFinish: "glow.cyan" } },
        { name: "Country sage & brass", values: { style: "gas", width: 0.90, burners: 6, bodyFinish: "paint.sage", trimFinish: "metal.brass", cooktopFinish: "metal.black", interiorFinish: "paint.black", glassFinish: "glass.windowBronze", glowFinish: "glow.amber" } },
        { name: "Wasteland rusted", values: { style: "gas", bodyFinish: "metal.rust", trimFinish: "metal.rustRed", cooktopFinish: "metal.black", interiorFinish: "metal.black", glassFinish: "glass.windowBronze", glowFinish: "glow.amber", ovenLight: false, doorOpen: 0.3 } },
    ],
    nodes: [
        // --- 4 leveling feet ---
        {
            id: "feet", type: "mesh.cylinder", repeat: 4, region: "dark",
            radius: 0.022, height: "=footH", bevel: 0.003,
            at: ["=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.06)", 0, "=(index < 2 ? backZ + 0.06 : doorFrontZ - 0.06)"],
        },

        // --- Hollow carcass shell (back, sides, bottom, oven-drawer divider, upper control fascia) ---
        {
            id: "carcassBack", type: "mesh.box", region: "body",
            size: ["=W", "=cabH - topT", "=wall"], radius: "=rounding * 0.4",
            at: [0, "=cabY0 + (cabH - topT) / 2", "=backZ + wall / 2"],
        },
        {
            id: "carcassSides", type: "mesh.box", repeat: 2, region: "body",
            size: ["=wall", "=cabH - topT", "=bodyD"], radius: "=rounding * 0.4",
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wall / 2)", "=cabY0 + (cabH - topT) / 2", "=backZ + bodyD / 2"],
        },
        {
            id: "carcassBottom", type: "mesh.box", region: "body",
            size: ["=inW", 0.016, "=bodyD"],
            at: [0, "=cabY0 + 0.008", "=backZ + bodyD / 2"],
        },
        {
            id: "ovenDrawerDivider", type: "mesh.box", region: "body",
            size: ["=inW", 0.018, "=bodyD - 0.006"],
            at: [0, "=ovenY0 - 0.009", "=backZ + bodyD / 2"],
        },
        {
            id: "ovenTopBaffle", type: "mesh.box", region: "body",
            size: ["=inW", 0.018, "=bodyD - 0.006"],
            at: [0, "=ovenY1 + 0.009", "=backZ + bodyD / 2"],
        },

        // --- Interior oven liner (back, sides, top, bottom) ---
        {
            id: "ovenLinerBack", type: "mesh.box", region: "interior",
            size: ["=inW - 0.004", "=inOvenH", 0.010],
            at: [0, "=ovenYc", "=backZ + wall + 0.005"],
        },
        {
            id: "ovenLinerSides", type: "mesh.box", repeat: 2, region: "interior",
            size: [0.010, "=inOvenH", "=inD - 0.012"],
            at: ["=(index == 0 ? -1 : 1) * (inW / 2 - 0.005)", "=ovenYc", "=inZc"],
        },
        {
            id: "ovenLinerTop", type: "mesh.box", region: "interior",
            size: ["=inW - 0.02", 0.010, "=inD - 0.012"],
            at: [0, "=ovenY1 - 0.005", "=inZc"],
        },
        {
            id: "ovenLinerBottom", type: "mesh.box", region: "interior",
            size: ["=inW - 0.02", 0.010, "=inD - 0.012"],
            at: [0, "=ovenY0 + 0.005", "=inZc"],
        },
        // Interior oven light
        {
            id: "ovenLamp", type: "mesh.box", when: "=ovenLight", region: "glow",
            size: [0.09, 0.036, 0.014], radius: 0.004,
            at: [0, "=ovenY1 - 0.055", "=backZ + wall + 0.016"],
        },

        // --- Oven wire racks (side rails + perimeter + crossbars) ---
        {
            id: "rackBackBar", type: "mesh.box", repeat: "=racks", region: "trim",
            size: ["=inW - 0.036", 0.006, 0.006],
            at: [0, "=racks == 1 ? ovenYc : (ovenYc - rackSpan / 2 + index * rackStep)", "=backZ + wall + 0.035"],
        },
        {
            id: "rackFrontBar", type: "mesh.box", repeat: "=racks", region: "trim",
            size: ["=inW - 0.036", 0.006, 0.006],
            at: [0, "=racks == 1 ? ovenYc : (ovenYc - rackSpan / 2 + index * rackStep)", "=doorFrontZ - 0.035"],
        },
        {
            id: "rackWire1", type: "mesh.box", repeat: "=racks", region: "trim",
            size: [0.004, 0.004, "=inD - 0.06"],
            at: ["=-(inW - 0.08) * 0.36", "=racks == 1 ? ovenYc : (ovenYc - rackSpan / 2 + index * rackStep)", "=inZc"],
        },
        {
            id: "rackWire2", type: "mesh.box", repeat: "=racks", region: "trim",
            size: [0.004, 0.004, "=inD - 0.06"],
            at: ["=-(inW - 0.08) * 0.12", "=racks == 1 ? ovenYc : (ovenYc - rackSpan / 2 + index * rackStep)", "=inZc"],
        },
        {
            id: "rackWire3", type: "mesh.box", repeat: "=racks", region: "trim",
            size: [0.004, 0.004, "=inD - 0.06"],
            at: ["=(inW - 0.08) * 0.12", "=racks == 1 ? ovenYc : (ovenYc - rackSpan / 2 + index * rackStep)", "=inZc"],
        },
        {
            id: "rackWire4", type: "mesh.box", repeat: "=racks", region: "trim",
            size: [0.004, 0.004, "=inD - 0.06"],
            at: ["=(inW - 0.08) * 0.36", "=racks == 1 ? ovenYc : (ovenYc - rackSpan / 2 + index * rackStep)", "=inZc"],
        },

        // --- Front control fascia & rotary knobs ---
        {
            id: "controlFascia", type: "mesh.box", region: "body",
            size: ["=W", "=ctrlH + 0.01", "=doorT"], radius: "=rounding * 0.5",
            at: [0, "=H - topT - ctrlH / 2", "=doorFrontZ + doorT / 2"],
        },
        {
            id: "controlStripAccent", type: "mesh.box", when: "=!isInduction", region: "trim",
            size: ["=W - 0.03", 0.006, 0.006],
            at: [0, "=H - topT - ctrlH", "=frontZ - 0.002"],
        },
        {
            id: "knobBezels", type: "mesh.cylinder", repeat: "=knobCount", when: "=!isInduction", region: "trim",
            radius: 0.022, height: 0.006, segments: 20, bevel: 0.002, rotate: [90, 0, 0],
            at: ["=-knobSpan / 2 + index * (knobSpan / max(1, knobCount - 1))", "=H - topT - ctrlH * 0.52", "=frontZ"],
        },
        {
            id: "knobs", type: "mesh.cylinder", repeat: "=knobCount", when: "=!isInduction", region: "dark",
            radius: 0.016, height: 0.022, segments: 20, bevel: 0.003, rotate: [90, 0, 0],
            at: ["=-knobSpan / 2 + index * (knobSpan / max(1, knobCount - 1))", "=H - topT - ctrlH * 0.52", "=frontZ + 0.004"],
        },
        {
            id: "inductionTouchBar", type: "mesh.box", when: "=isInduction", region: "dark",
            size: ["=W * 0.42", "=ctrlH * 0.44", 0.006], radius: 0.002,
            at: [0, "=H - topT - ctrlH * 0.50", "=frontZ + 0.001"],
        },
        {
            id: "inductionTouchGlow", type: "mesh.box", when: "=isInduction && ovenLight", region: "glow",
            size: ["=W * 0.24", 0.014, 0.004], radius: 0.001,
            at: [0, "=H - topT - ctrlH * 0.50", "=frontZ + 0.003"],
        },

        // --- Cooktop deck & burners ---
        {
            id: "cooktopDeck", type: "mesh.box", region: "cooktop",
            size: ["=W + 0.004", "=topT", "=D"], radius: "=rounding * 0.4",
            at: [0, "=H - topT / 2", 0],
        },
        // Gas / Retro burner heads & grates
        {
            id: "burnerBase", type: "mesh.cylinder", repeat: "=burners", when: "=!isInduction", region: "dark",
            radius: 0.044, height: 0.012, segments: 22, bevel: 0.003,
            at: [
                "=cols == 1 ? 0 : (-burnerSpanX / 2 + (index % cols) * (burnerSpanX / (cols - 1)))",
                "=H",
                "=rows == 1 ? 0 : (-burnerSpanZ / 2 + floor(index / cols) * burnerSpanZ)",
            ],
        },
        {
            id: "burnerCap", type: "mesh.cylinder", repeat: "=burners", when: "=!isInduction", region: "cooktop",
            radius: 0.034, height: 0.007, segments: 20, bevel: 0.002,
            at: [
                "=cols == 1 ? 0 : (-burnerSpanX / 2 + (index % cols) * (burnerSpanX / (cols - 1)))",
                "=H + 0.011",
                "=rows == 1 ? 0 : (-burnerSpanZ / 2 + floor(index / cols) * burnerSpanZ)",
            ],
        },
        {
            id: "grateRailX", type: "mesh.box", repeat: "=burners", when: "=!isInduction", region: "cooktop",
            size: [0.16, 0.016, 0.010], radius: 0.002,
            at: [
                "=cols == 1 ? 0 : (-burnerSpanX / 2 + (index % cols) * (burnerSpanX / (cols - 1)))",
                "=H + 0.018",
                "=rows == 1 ? 0 : (-burnerSpanZ / 2 + floor(index / cols) * burnerSpanZ)",
            ],
        },
        {
            id: "grateRailZ", type: "mesh.box", repeat: "=burners", when: "=!isInduction", region: "cooktop",
            size: [0.010, 0.016, 0.16], radius: 0.002,
            at: [
                "=cols == 1 ? 0 : (-burnerSpanX / 2 + (index % cols) * (burnerSpanX / (cols - 1)))",
                "=H + 0.018",
                "=rows == 1 ? 0 : (-burnerSpanZ / 2 + floor(index / cols) * burnerSpanZ)",
            ],
        },
        // Induction burner rings
        {
            id: "inductionZones", type: "mesh.cylinder", repeat: "=burners", when: "=isInduction", region: "trim",
            radius: 0.072, height: 0.002, segments: 28,
            at: [
                "=cols == 1 ? 0 : (-burnerSpanX / 2 + (index % cols) * (burnerSpanX / (cols - 1)))",
                "=H",
                "=rows == 1 ? 0 : (-burnerSpanZ / 2 + floor(index / cols) * burnerSpanZ)",
            ],
        },
        {
            id: "inductionInnerDisk", type: "mesh.cylinder", repeat: "=burners", when: "=isInduction", region: "cooktop",
            radius: 0.066, height: 0.0025, segments: 28,
            at: [
                "=cols == 1 ? 0 : (-burnerSpanX / 2 + (index % cols) * (burnerSpanX / (cols - 1)))",
                "=H + 0.0002",
                "=rows == 1 ? 0 : (-burnerSpanZ / 2 + floor(index / cols) * burnerSpanZ)",
            ],
        },

        // --- Optional rear backguard & clock readout ---
        {
            id: "backguardPanel", type: "mesh.box", when: "=backguard", region: "body",
            size: ["=W", "=backguardH", 0.056], radius: "=rounding * 0.5",
            at: [0, "=H + backguardH / 2 - 0.004", "=backZ + 0.028"],
        },
        {
            id: "backguardTopTrim", type: "mesh.box", when: "=backguard", region: "trim",
            size: ["=W + 0.006", 0.014, 0.064], radius: 0.004,
            at: [0, "=H + backguardH - 0.002", "=backZ + 0.030"],
        },
        {
            id: "backguardClockBezel", type: "mesh.box", when: "=backguard", region: "dark",
            size: ["=clamp(W * 0.28, 0.16, 0.28)", "=backguardH * 0.44", 0.010], radius: 0.004,
            at: [0, "=H + backguardH * 0.52", "=backZ + 0.056"],
        },
        {
            id: "backguardClockGlow", type: "mesh.box", when: "=backguard && ovenLight", region: "glow",
            size: ["=clamp(W * 0.20, 0.10, 0.20)", "=backguardH * 0.24", 0.006], radius: 0.002,
            at: [0, "=H + backguardH * 0.52", "=backZ + 0.060"],
        },

        // --- Articulated oven door (hinged along bottom edge at y = ovenY0, z = doorFrontZ) ---
        {
            id: "doorFrameLeft", type: "mesh.box", output: false, region: "body",
            size: ["=frameSideW", "=ovenH", "=doorT - 0.006"], radius: "=rounding * 0.4",
            at: ["=-W / 2 + frameSideW / 2", "=ovenH / 2", "=doorT / 2"],
        },
        {
            id: "doorFrameRight", type: "mesh.box", output: false, region: "body",
            size: ["=frameSideW", "=ovenH", "=doorT - 0.006"], radius: "=rounding * 0.4",
            at: ["=W / 2 - frameSideW / 2", "=ovenH / 2", "=doorT / 2"],
        },
        {
            id: "doorFrameTop", type: "mesh.box", output: false, region: "body",
            size: ["=winW", "=frameTopH", "=doorT - 0.006"], radius: "=rounding * 0.4",
            at: [0, "=ovenH - frameTopH / 2", "=doorT / 2"],
        },
        {
            id: "doorFrameBottom", type: "mesh.box", output: false, region: "body",
            size: ["=winW", "=frameBotH", "=doorT - 0.006"], radius: "=rounding * 0.4",
            at: [0, "=frameBotH / 2", "=doorT / 2"],
        },
        {
            id: "doorWindowGlass", type: "mesh.box", output: false, region: "glass",
            size: ["=winW", "=winH", 0.008],
            at: [0, "=frameBotH + winH / 2", "=doorT * 0.56"],
        },
        {
            id: "doorWindowBezel", type: "mesh.box", output: false, region: "dark",
            size: ["=winW + 0.016", 0.008, 0.008],
            at: [0, "=frameBotH + winH", "=doorT - 0.004"],
        },
        {
            id: "doorHandle", type: "object", object: "component.handle", output: false, region: "trim",
            params: { style: "bar", length: "=W * 0.78", thickness: 0.018, projection: 0.048 },
            at: [0, "=ovenH - frameTopH * 0.48", "=doorT - 0.004"],
        },
        {
            id: "ovenDoorUnit", type: "geo.join", output: false,
            meshes: [
                "@doorFrameLeft", "@doorFrameRight", "@doorFrameTop", "@doorFrameBottom",
                "@doorWindowGlass", "@doorWindowBezel", "@doorHandle",
            ],
        },
        {
            id: "ovenDoor", type: "geo.transform", mesh: "@ovenDoorUnit",
            rotate: ["=doorSwing", 0, 0],
            at: [0, "=ovenY0", "=doorFrontZ"],
        },

        // --- Slide-out bottom warming drawer ---
        {
            id: "drawerFront", type: "mesh.box", region: "body",
            size: ["=W", "=drawerH", "=doorT - 0.006"], radius: "=rounding * 0.5",
            at: [0, "=cabY0 + drawerH / 2", "=doorFrontZ + doorT / 2 + drawerSlide"],
        },
        {
            id: "drawerPan", type: "mesh.box", region: "interior",
            size: ["=inW - 0.04", "=inDrawerH * 0.72", "=inD * 0.76"], radius: 0.006,
            at: [0, "=cabY0 + drawerH * 0.42", "=doorFrontZ - inD * 0.38 + drawerSlide"],
        },
        {
            id: "drawerHandle", type: "object", object: "component.handle", region: "trim",
            params: { style: "bar", length: "=W * 0.54", thickness: 0.014, projection: 0.036 },
            at: [0, "=cabY0 + drawerH * 0.72", "=frontZ - 0.004 + drawerSlide"],
        },
    ],
};

export default stove;
