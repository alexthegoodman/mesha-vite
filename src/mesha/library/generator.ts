import type { ObjectDef } from "../mesha_object";

/**
 * A power generator facing +Z (control panel & outlets): supports a portable tubular roll-cage
 * generator (with optional wheels), an enclosed industrial diesel unit with a hollow engine bay
 * behind a hinged service door, and a sci-fi fusion core unit.
 */
const generator: ObjectDef = {
    id: "mechanical.generator",
    name: "Power Generator",
    category: "Mechanical",
    tags: ["generator", "power", "engine", "diesel", "portable", "industrial", "fusion", "mechanical", "wasteland"],
    description: "Portable roll-cage, enclosed industrial, or fusion core power generator with exhaust stack, control panel, and hinged service bay.",
    featured: ["style", "width", "height", "depth", "wheeled", "doorOpen", "bodyFinish", "glowFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Configuration" },
        { id: "details", label: "Fittings" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "portable", options: ["portable", "industrial", "fusion"], optionLabels: ["Portable frame", "Industrial enclosed", "Fusion core"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.76, min: 0.54, max: 1.35, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 0.78, min: 0.56, max: 1.45, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 1.06, min: 0.72, max: 1.85, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.015, min: 0.004, max: 0.035, unit: "m", group: "size" },
        { id: "wheeled", label: "Wheels", type: "bool", default: true, group: "layout", visibleIf: "=style == 'portable'" },
        { id: "ventLouvers", label: "Cooling louvers", type: "int", default: 7, min: 3, max: 12, group: "details", visibleIf: "=style == 'industrial'" },
        { id: "doorOpen", label: "Service door", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=style == 'industrial'", description: "Swings the side service door open." },
        { id: "exhaustHeight", label: "Exhaust stack", type: "number", default: 0.16, min: 0.06, max: 0.42, unit: "m", group: "details" },
        { id: "running", label: "Powered on", type: "bool", default: true, group: "details" },
        { id: "bodyFinish", label: "Housing / tank", type: "material", default: "paint.signal", materials: ["paint", "metal", "composite"], group: "materials" },
        { id: "frameFinish", label: "Frame & skid", type: "material", default: "metal.black", materials: ["metal", "paint"], group: "materials" },
        { id: "engineFinish", label: "Engine & exhaust", type: "material", default: "metal.steel", materials: ["metal", "paint"], group: "materials" },
        { id: "trimFinish", label: "Trim & louvers", type: "material", default: "metal.aluminum", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "glowFinish", label: "Status / core", type: "material", default: "glow.green", materials: ["glow"], group: "materials" },
        { id: "glassFinish", label: "Panel glass", type: "material", default: "glass.window", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.clear"], group: "materials", visibleIf: "=style != 'portable'" },
    ],
    derived: {
        isPortable: "=style == 'portable'",
        isIndustrial: "=style == 'industrial'",
        isFusion: "=style == 'fusion'",
        W: "=width",
        H: "=height",
        D: "=depth",
        // Ground contact: wheels or rubber isolator feet
        wheelR: "=clamp(min(W, H) * 0.16, 0.075, 0.13)",
        hasWheels: "=isPortable && wheeled",
        skidY: "=hasWheels ? wheelR * 0.65 : 0.035",
        bodyH: "=H - skidY",
        tubeR: "=clamp(min(W, D) * 0.022, 0.014, 0.024)",
        // Enclosed / fusion housing bounds
        skidH: "=isPortable ? tubeR * 2 : clamp(bodyH * 0.12, 0.06, 0.12)",
        cabY0: "=skidY + skidH",
        cabH: "=bodyH - skidH",
        wall: 0.026,
        frontZ: "=D / 2",
        backZ: "=-D / 2",
        // Industrial hinged service door on +X side
        doorW: "=clamp(D * 0.56, 0.38, 1.0)",
        doorH: "=clamp(cabH * 0.72, 0.32, 0.92)",
        doorY0: "=cabY0 + (cabH - doorH) * 0.45",
        doorZ0: "=-doorW / 2",
        // Engine & alternator dimensions (shared by portable and industrial interior)
        engR: "=clamp(min(W * 0.24, cabH * 0.28), 0.11, 0.24)",
        engLen: "=clamp(D * 0.42, 0.28, 0.72)",
        engYc: "=cabY0 + engR + 0.04",
        // Fusion core dimensions
        coreR: "=clamp(min(W * 0.22, cabH * 0.34), 0.10, 0.24)",
        coreYc: "=cabY0 + cabH * 0.5",
    },
    rules: [
        { check: "=cabH > 0.36", message: "Generator height is too short for the engine and skid." },
        { check: "=W > engR * 2.4", message: "Generator is too narrow for the engine block." },
    ],
    regions: {
        body: { label: "Housing & tank", material: "=bodyFinish" },
        frame: { label: "Frame & skid", material: "=frameFinish" },
        engine: { label: "Engine & exhaust", material: "=engineFinish" },
        trim: { label: "Trim & louvers", material: "=trimFinish" },
        dark: { label: "Rubber & hoses", material: "rubber.black" },
        glow: { label: "Status / core", material: "=glowFinish" },
        glass: { label: "Panel glass", material: "=glassFinish" },
    },
    presets: [
        { name: "Portable jobsite", values: { style: "portable", wheeled: true, bodyFinish: "paint.signal", frameFinish: "metal.black", engineFinish: "metal.steel", glowFinish: "glow.green" } },
        { name: "Industrial diesel", values: { style: "industrial", width: 0.92, height: 1.08, depth: 1.48, bodyFinish: "paint.ochre", frameFinish: "metal.black", trimFinish: "metal.aluminum", glowFinish: "glow.amber" } },
        { name: "Military field unit", values: { style: "industrial", width: 0.86, height: 0.96, depth: 1.36, bodyFinish: "paint.sage", frameFinish: "metal.black", trimFinish: "metal.black", glowFinish: "glow.green" } },
        { name: "Fusion reactor core", values: { style: "fusion", width: 0.94, height: 1.18, depth: 1.24, bodyFinish: "composite.white", frameFinish: "metal.titanium", engineFinish: "metal.steel", glowFinish: "glow.cyan", glassFinish: "glass.windowTinted" } },
        { name: "Wasteland salvage", values: { style: "industrial", width: 0.88, height: 0.98, depth: 1.38, bodyFinish: "metal.rustRed", frameFinish: "metal.rust", engineFinish: "metal.rust", trimFinish: "metal.rust", glowFinish: "glow.amber", doorOpen: 0.55, running: false } },
    ],
    nodes: [
        // --- Ground contact: isolator feet & optional portable wheels ---
        {
            id: "isolatorFeet", type: "mesh.cylinder", repeat: "=hasWheels ? 2 : 4", region: "dark",
            radius: 0.032, height: "=skidY + 0.008", bevel: 0.005,
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.08)",
                0,
                "=hasWheels ? frontZ - 0.10 : (index < 2 ? backZ + 0.10 : frontZ - 0.10)",
            ],
        },
        {
            id: "rearAxle", type: "mesh.cylinder", when: "=hasWheels", region: "frame",
            radius: 0.014, height: "=W + 0.08", rotate: [0, 0, -90],
            at: ["=-(W + 0.08) / 2", "=wheelR", "=backZ + wheelR + 0.04"],
        },
        {
            id: "wheels", type: "mesh.cylinder", when: "=hasWheels", repeat: 2, region: "dark",
            radius: "=wheelR", height: 0.048, bevel: 0.008, rotate: [0, 0, -90],
            at: ["=(index == 0 ? -(W / 2 + 0.048) : W / 2)", "=wheelR", "=backZ + wheelR + 0.04"],
        },
        {
            id: "wheelHubs", type: "mesh.cylinder", when: "=hasWheels", repeat: 2, region: "trim",
            radius: "=wheelR * 0.48", height: 0.054, bevel: 0.004, rotate: [0, 0, -90],
            at: ["=(index == 0 ? -(W / 2 + 0.051) : W / 2 - 0.003)", "=wheelR", "=backZ + wheelR + 0.04"],
        },

        // =========================================================================
        // 1. PORTABLE ROLL-CAGE GENERATOR
        // =========================================================================
        // 8 corner joints + 12 tubular frame bars
        {
            id: "cageCorners", type: "mesh.sphere", when: "=isPortable", repeat: 8, region: "frame",
            radius: "=tubeR * 1.15",
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - tubeR)",
                "=floor(index / 4) == 0 ? skidY + tubeR : H - tubeR",
                "=(floor(index / 2) % 2 == 0 ? -1 : 1) * (D / 2 - tubeR)",
            ],
        },
        {
            id: "cagePosts", type: "mesh.cylinder", when: "=isPortable", repeat: 4, region: "frame",
            radius: "=tubeR", height: "=bodyH - tubeR * 2",
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - tubeR)",
                "=skidY + tubeR",
                "=(index < 2 ? -1 : 1) * (D / 2 - tubeR)",
            ],
        },
        {
            id: "cageRailsX", type: "mesh.cylinder", when: "=isPortable", repeat: 4, region: "frame",
            radius: "=tubeR", height: "=W - tubeR * 2", rotate: [0, 0, -90],
            at: [
                "=-(W / 2 - tubeR)",
                "=index < 2 ? skidY + tubeR : H - tubeR",
                "=(index % 2 == 0 ? -1 : 1) * (D / 2 - tubeR)",
            ],
        },
        {
            id: "cageRailsZ", type: "mesh.cylinder", when: "=isPortable", repeat: 4, region: "frame",
            radius: "=tubeR", height: "=D - tubeR * 2", rotate: [90, 0, 0],
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - tubeR)",
                "=index < 2 ? skidY + tubeR : H - tubeR",
                "=-(D / 2 - tubeR)",
            ],
        },
        // Crossbar cradle under engine
        {
            id: "engineCradle", type: "mesh.box", when: "=isPortable", region: "frame",
            size: ["=W - tubeR * 2", 0.022, "=D * 0.68"], radius: 0.004,
            at: [0, "=skidY + tubeR * 1.4", 0],
        },
        // Overhead fuel tank
        {
            id: "fuelTank", type: "mesh.box", when: "=isPortable", region: "body",
            size: ["=W * 0.82", "=clamp(cabH * 0.24, 0.11, 0.18)", "=D * 0.64"], radius: "=rounding",
            at: [0, "=H - tubeR * 2.5 - clamp(cabH * 0.24, 0.11, 0.18) / 2", "=-D * 0.04"],
        },
        {
            id: "fuelCap", type: "mesh.cylinder", when: "=isPortable", region: "dark",
            radius: 0.032, height: 0.022, bevel: 0.005,
            at: ["=W * 0.2", "=H - tubeR * 2.5", "=-D * 0.16"],
        },
        // Portable front control fascia (+Z)
        {
            id: "portablePanel", type: "mesh.box", when: "=isPortable", region: "frame",
            size: ["=W - tubeR * 3", "=cabH * 0.56", 0.045], radius: 0.006,
            at: [0, "=skidY + cabH * 0.34", "=frontZ - tubeR * 2.4"],
        },

        // =========================================================================
        // 2. SHARED ENGINE & ALTERNATOR BLOCK (Portable & Industrial interior)
        // =========================================================================
        {
            id: "alternator", type: "mesh.cylinder", when: "=!isFusion", region: "engine",
            radius: "=engR", height: "=engLen * 0.52", bevel: 0.012, rotate: [90, 0, 0],
            at: [0, "=engYc", "=-engLen * 0.05"],
        },
        {
            id: "engineBlock", type: "mesh.box", when: "=!isFusion", region: "engine",
            size: ["=engR * 1.65", "=engR * 1.55", "=engLen * 0.48"], radius: 0.012,
            at: [0, "=engYc", "=-engLen * 0.52"],
        },
        {
            id: "cylinderHead", type: "mesh.box", when: "=!isFusion", region: "trim",
            size: ["=engR * 1.2", "=engR * 0.45", "=engLen * 0.36"], radius: 0.006,
            at: [0, "=engYc + engR * 0.92", "=-engLen * 0.52"],
        },
        {
            id: "airFilter", type: "mesh.cylinder", when: "=!isFusion", region: "dark",
            radius: "=engR * 0.42", height: 0.09, bevel: 0.008,
            at: ["=-engR * 0.72", "=engYc + engR * 0.55", "=-engLen * 0.48"],
        },
        // Muffler & exhaust stack
        {
            id: "muffler", type: "mesh.cylinder", when: "=!isFusion", region: "engine",
            radius: "=engR * 0.38", height: "=engLen * 0.44", bevel: 0.01, rotate: [90, 0, 0],
            at: ["=engR * 0.58", "=engYc + engR * 0.75", "=-engLen * 0.72"],
        },
        {
            id: "exhaustPipe", type: "mesh.cylinder", region: "engine",
            radius: 0.026, height: "=exhaustHeight + (isPortable ? 0.14 : 0.08)", bevel: 0.003,
            at: ["=isFusion ? 0 : engR * 0.58", "=isPortable ? H - 0.14 : H - 0.06", "=-D * 0.28"],
        },
        {
            id: "exhaustCap", type: "mesh.cone", region: "trim",
            bottomRadius: 0.036, topRadius: 0.018, height: 0.022,
            at: ["=isFusion ? 0 : engR * 0.58", "=(isPortable ? H - 0.14 : H - 0.06) + exhaustHeight + (isPortable ? 0.14 : 0.08)", "=-D * 0.28"],
        },

        // =========================================================================
        // 3. INDUSTRIAL ENCLOSED GENERATOR (Hollow bay + hinged service door)
        // =========================================================================
        {
            id: "skidBase", type: "mesh.box", when: "=!isPortable", region: "frame",
            size: ["=W", "=skidH", "=D"], radius: 0.008,
            at: [0, "=skidY + skidH / 2", 0],
        },
        // Hollow cabinet shell: back, front, left, top, and right wall around service door
        {
            id: "indBack", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=W", "=cabH", "=wall"], radius: "=rounding * 0.4",
            at: [0, "=cabY0 + cabH / 2", "=backZ + wall / 2"],
        },
        {
            id: "indFront", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=W", "=cabH", "=wall"], radius: "=rounding * 0.4",
            at: [0, "=cabY0 + cabH / 2", "=frontZ - wall / 2"],
        },
        {
            id: "indLeft", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=wall", "=cabH", "=D - wall * 2"], radius: "=rounding * 0.4",
            at: ["=-W / 2 + wall / 2", "=cabY0 + cabH / 2", 0],
        },
        {
            id: "indTop", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=W", "=wall", "=D"], radius: "=rounding * 0.5",
            at: [0, "=H - wall / 2", 0],
        },
        // Right (+X) wall framed around the hinged service door opening
        {
            id: "indRightFront", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=wall", "=cabH", "=D / 2 - doorW / 2 - wall"],
            at: ["=W / 2 - wall / 2", "=cabY0 + cabH / 2", "=(frontZ - wall + doorW / 2) / 2"],
        },
        {
            id: "indRightBack", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=wall", "=cabH", "=D / 2 - doorW / 2 - wall"],
            at: ["=W / 2 - wall / 2", "=cabY0 + cabH / 2", "=(backZ + wall - doorW / 2) / 2"],
        },
        {
            id: "indRightTop", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=wall", "=max(0.02, H - wall - (doorY0 + doorH))", "=doorW"],
            at: ["=W / 2 - wall / 2", "=(H - wall + doorY0 + doorH) / 2", 0],
        },
        {
            id: "indRightBot", type: "mesh.box", when: "=isIndustrial", region: "body",
            size: ["=wall", "=max(0.02, doorY0 - cabY0)", "=doorW"],
            at: ["=W / 2 - wall / 2", "=(cabY0 + doorY0) / 2", 0],
        },
        // Cooling louvers on left side
        {
            id: "indLouvers", type: "mesh.box", when: "=isIndustrial", repeat: "=ventLouvers", region: "trim",
            size: [0.01, 0.014, "=D * 0.44"], radius: 0.002,
            at: ["=-W / 2 - 0.002", "=cabY0 + cabH * 0.25 + index * (cabH * 0.52 / ventLouvers)", 0],
        },
        // Hinged service door on +X side (pivots at front edge z = +doorW / 2)
        {
            id: "indDoorSlab", type: "mesh.box", output: false, when: "=isIndustrial", region: "body",
            size: ["=wall", "=doorH - 0.008", "=doorW - 0.008"], radius: 0.004,
            at: ["=-wall / 2", "=doorH / 2", "=-doorW / 2"],
        },
        {
            id: "indDoorHandle", type: "mesh.box", output: false, when: "=isIndustrial", region: "trim",
            size: [0.016, 0.09, 0.028], radius: 0.004,
            at: [0.006, "=doorH * 0.5", "=-doorW * 0.86"],
        },
        {
            id: "indDoorUnit", type: "geo.join", output: false, when: "=isIndustrial",
            meshes: ["@indDoorSlab", "@indDoorHandle"],
        },
        {
            id: "indDoor", type: "geo.transform", when: "=isIndustrial", mesh: "@indDoorUnit",
            rotate: [0, "=-doorOpen * 95", 0],
            at: ["=W / 2", "=doorY0", "=doorW / 2"],
        },

        // =========================================================================
        // 4. FUSION CORE GENERATOR
        // =========================================================================
        {
            id: "fusionBulkheads", type: "mesh.box", when: "=isFusion", repeat: 2, region: "body",
            size: ["=W * 0.94", "=cabH", "=D * 0.22"], radius: "=rounding",
            at: [0, "=cabY0 + cabH / 2", "=(index == 0 ? -1 : 1) * (D * 0.36)"],
        },
        {
            id: "fusionCoreGlow", type: "mesh.cylinder", when: "=isFusion", region: "=running ? 'glow' : 'dark'",
            radius: "=coreR * 0.72", height: "=D * 0.52", rotate: [90, 0, 0],
            at: [0, "=coreYc", "=-D * 0.26"],
        },
        {
            id: "fusionCoreGlass", type: "mesh.cylinder", when: "=isFusion", region: "glass",
            radius: "=coreR", height: "=D * 0.5", rotate: [90, 0, 0],
            at: [0, "=coreYc", "=-D * 0.25"],
        },
        {
            id: "fusionRibs", type: "mesh.torus", when: "=isFusion", repeat: 3, region: "frame",
            major: "=coreR + 0.022", minor: 0.018, rotate: [90, 0, 0],
            at: [0, "=coreYc", "=(index - 1) * D * 0.14"],
        },

        // =========================================================================
        // 5. FRONT (+Z) CONTROL PANEL, GAUGES, OUTLETS & STATUS LIGHT
        // =========================================================================
        {
            id: "ctrlBezel", type: "mesh.box", region: "trim",
            size: ["=W * 0.56", "=clamp(cabH * 0.38, 0.2, 0.34)", 0.022], radius: 0.005,
            at: [0, "=cabY0 + cabH * 0.52", "=isPortable ? frontZ - tubeR * 1.4 : frontZ + 0.006"],
        },
        {
            id: "ctrlFace", type: "mesh.box", region: "dark",
            size: ["=W * 0.52", "=clamp(cabH * 0.34, 0.17, 0.3)", 0.014], radius: 0.003,
            at: [0, "=cabY0 + cabH * 0.52", "=(isPortable ? frontZ - tubeR * 1.4 : frontZ + 0.006) + 0.008"],
        },
        {
            id: "ctrlGlass", type: "mesh.box", when: "=!isPortable", region: "glass",
            size: ["=W * 0.48", "=clamp(cabH * 0.28, 0.14, 0.24)", 0.005],
            at: [0, "=cabY0 + cabH * 0.52", "=frontZ + 0.019"],
        },
        // Twin outlets + voltage gauge + status LED
        {
            id: "outlets", type: "mesh.cylinder", repeat: 2, region: "trim",
            radius: 0.024, height: 0.016, bevel: 0.003, rotate: [90, 0, 0],
            at: [
                "=(index == 0 ? -1 : 1) * W * 0.14",
                "=cabY0 + cabH * 0.46",
                "=(isPortable ? frontZ - tubeR * 1.4 : frontZ + 0.006) + 0.012",
            ],
        },
        {
            id: "statusLed", type: "mesh.cylinder", region: "=running ? 'glow' : 'dark'",
            radius: 0.012, height: 0.014, bevel: 0.003, rotate: [90, 0, 0],
            at: [0, "=cabY0 + cabH * 0.60", "=(isPortable ? frontZ - tubeR * 1.4 : frontZ + 0.006) + 0.012"],
        },
    ],
};

export default generator;
