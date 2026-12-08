import type { ObjectDef } from "../mesha_object";

/**
 * A household refrigerator facing +Z: leveling feet, insulated hollow carcass with top/bottom
 * compartments, interior glass shelves, crisper drawers, interior light, and articulated doors
 * (top-freezer, French door with pull-out freezer drawer, or single-door retro 50s).
 */
const refrigerator: ObjectDef = {
    id: "household.refrigerator",
    name: "Refrigerator",
    category: "Household",
    tags: ["refrigerator", "fridge", "freezer", "appliance", "kitchen", "household", "retro", "french door"],
    description: "Top-freezer, French-door, or retro refrigerator with hollow bays, glass shelves, crisper drawers, and articulated doors.",
    featured: ["style", "width", "height", "shelves", "doorOpen", "freezerOpen", "bodyFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Layout & Interior" },
        { id: "details", label: "Doors & Fittings" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "frenchDoor", options: ["frenchDoor", "topFreezer", "retro"], optionLabels: ["French door", "Top freezer", "Retro 50s"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.86, min: 0.58, max: 1.15, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 1.82, min: 1.25, max: 2.15, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.76, min: 0.54, max: 0.96, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.016, min: 0.004, max: 0.055, unit: "m", group: "size" },
        { id: "shelves", label: "Shelves", type: "int", default: 3, min: 2, max: 5, group: "layout" },
        { id: "crispers", label: "Crisper drawers", type: "bool", default: true, group: "layout" },
        { id: "interiorLight", label: "Interior light", type: "bool", default: true, group: "details" },
        { id: "dispenser", label: "Water dispenser", type: "bool", default: true, group: "details", visibleIf: "=style == 'frenchDoor'" },
        { id: "doorOpen", label: "Fridge door(s)", type: "number", default: 0, min: 0, max: 1, group: "details", description: "Swings the main fresh-food door(s) open." },
        { id: "freezerOpen", label: "Freezer door / drawer", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=style != 'retro'", description: "Opens the top freezer door or slides out the bottom freezer drawer." },
        { id: "bodyFinish", label: "Cabinet & doors", type: "material", default: "metal.steel", materials: ["metal", "paint", "composite"], group: "materials" },
        { id: "trimFinish", label: "Handles & trim", type: "material", default: "metal.chrome", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "interiorFinish", label: "Interior liner", type: "material", default: "paint.white", materials: ["paint", "plastic", "metal"], group: "materials" },
        { id: "glassFinish", label: "Shelves & crispers", type: "material", default: "glass.window", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.clear"], group: "materials" },
        { id: "glowFinish", label: "Interior light", type: "material", default: "glow.white", materials: ["glow"], group: "materials" },
    ],
    derived: {
        isFrench: "=style == 'frenchDoor'",
        isTop: "=style == 'topFreezer'",
        isRetro: "=style == 'retro'",
        W: "=width",
        H: "=height",
        D: "=depth",
        footH: 0.03,
        wall: 0.048,
        doorT: 0.068,
        gap: 0.008,
        cabY0: "=footH",
        cabH: "=H - footH",
        bodyD: "=D - doorT",
        frontZ: "=D / 2",
        doorFrontZ: "=frontZ - doorT",
        backZ: "=-D / 2",
        inW: "=W - wall * 2",
        inD: "=bodyD - wall",
        inZc: "=backZ + wall + inD / 2",
        // Vertical split between fresh-food bay and freezer bay
        freezerFrac: "=isRetro ? 0 : (isFrench ? 0.30 : 0.28)",
        dividerT: 0.036,
        freshY0: "=isFrench ? cabY0 + cabH * freezerFrac + dividerT / 2 : cabY0 + wall",
        freshY1: "=isTop ? H - cabH * freezerFrac - dividerT / 2 : H - wall",
        freshH: "=freshY1 - freshY0",
        freshYc: "=(freshY0 + freshY1) / 2",
        // Freezer bay bounds (for topFreezer or frenchDoor)
        frzY0: "=isFrench ? cabY0 + wall : H - cabH * freezerFrac + dividerT / 2",
        frzY1: "=isFrench ? cabY0 + cabH * freezerFrac - dividerT / 2 : H - wall",
        frzH: "=frzY1 - frzY0",
        frzYc: "=(frzY0 + frzY1) / 2",
        // Crisper & shelf spacing inside fresh-food bay
        crisperH: "=crispers ? clamp(freshH * 0.18, 0.12, 0.22) : 0",
        shelfY0: "=freshY0 + crisperH + (crispers ? 0.03 : 0)",
        shelfSpan: "=freshY1 - shelfY0 - 0.08",
        shelfStep: "=shelfSpan / max(1, shelves)",
        // Door panel dimensions
        doorSwing: "=doorOpen * 102",
        frzSwing: "=freezerOpen * 102",
        frzSlide: "=freezerOpen * clamp(inD * 0.68, 0.25, 0.48)",
        frenchDoorW: "=(W - gap) / 2",
        topFrzDoorH: "=cabH * freezerFrac - gap / 2",
        topFreshDoorH: "=cabH * (1 - freezerFrac) - gap / 2",
        frenchUpperDoorH: "=cabH * (1 - freezerFrac) - gap / 2",
        frenchLowerDoorH: "=cabH * freezerFrac - gap / 2",
        handleLen: "=clamp(cabH * 0.28, 0.26, 0.52)",
    },
    rules: [
        { check: "=inW > 0.38", message: "Refrigerator is too narrow for its insulated walls." },
        { check: "=freshH > 0.55", message: "Fresh-food compartment is too short." },
        { check: "=inD > 0.34", message: "Refrigerator is too shallow for shelves and doors." },
    ],
    regions: {
        body: { label: "Cabinet & doors", material: "=bodyFinish" },
        trim: { label: "Handles & trim", material: "=trimFinish" },
        interior: { label: "Interior liner", material: "=interiorFinish" },
        dark: { label: "Gaskets & kickplate", material: "rubber.black" },
        glass: { label: "Shelves & crispers", material: "=glassFinish" },
        glow: { label: "Interior light", material: "=glowFinish" },
    },
    presets: [
        { name: "Modern stainless", values: { style: "frenchDoor", bodyFinish: "metal.steel", trimFinish: "metal.chrome", interiorFinish: "paint.white", glassFinish: "glass.window", glowFinish: "glow.white", dispenser: true } },
        { name: "Retro 50s mint", values: { style: "retro", width: 0.76, height: 1.66, depth: 0.72, rounding: 0.046, bodyFinish: "paint.sage", trimFinish: "metal.chrome", interiorFinish: "paint.cream", glassFinish: "glass.window", glowFinish: "glow.warmWhite" } },
        { name: "Classic white kitchen", values: { style: "topFreezer", width: 0.80, height: 1.74, bodyFinish: "paint.white", trimFinish: "metal.aluminum", interiorFinish: "paint.white", glassFinish: "glass.window", glowFinish: "glow.warmWhite" } },
        { name: "Matte black minimalist", values: { style: "frenchDoor", width: 0.92, height: 1.88, bodyFinish: "paint.black", trimFinish: "metal.black", interiorFinish: "plastic.grey", glassFinish: "glass.windowTinted", glowFinish: "glow.cyan", dispenser: true } },
        { name: "Wasteland rusted", values: { style: "topFreezer", bodyFinish: "metal.rust", trimFinish: "metal.rustRed", interiorFinish: "paint.faded", glassFinish: "glass.windowBronze", glowFinish: "glow.amber", interiorLight: false, doorOpen: 0.35 } },
    ],
    nodes: [
        // 4 leveling feet & front kick grille
        {
            id: "feet", type: "mesh.cylinder", repeat: 4, region: "dark",
            radius: 0.026, height: "=footH", bevel: 0.004,
            at: ["=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.07)", 0, "=(index < 2 ? backZ + 0.07 : doorFrontZ - 0.07)"],
        },
        {
            id: "kickGrille", type: "mesh.box", region: "dark",
            size: ["=W - 0.04", "=footH * 0.9", 0.016], radius: 0.003,
            at: [0, "=footH * 0.45", "=doorFrontZ - 0.02"],
        },

        // --- Hollow carcass shell (back, left, right, top, bottom, and compartment divider) ---
        {
            id: "carcassBack", type: "mesh.box", region: "body",
            size: ["=W", "=cabH", "=wall"], radius: "=rounding * 0.4",
            at: [0, "=cabY0 + cabH / 2", "=backZ + wall / 2"],
        },
        {
            id: "carcassSides", type: "mesh.box", repeat: 2, region: "body",
            size: ["=wall", "=cabH", "=bodyD"], radius: "=rounding * 0.4",
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wall / 2)", "=cabY0 + cabH / 2", "=backZ + bodyD / 2"],
        },
        {
            id: "carcassTop", type: "mesh.box", region: "body",
            size: ["=W", "=wall", "=bodyD"], radius: "=rounding * 0.5",
            at: [0, "=H - wall / 2", "=backZ + bodyD / 2"],
        },
        {
            id: "carcassBottom", type: "mesh.box", region: "body",
            size: ["=W", "=wall", "=bodyD"], radius: "=rounding * 0.4",
            at: [0, "=cabY0 + wall / 2", "=backZ + bodyD / 2"],
        },
        {
            id: "compartmentDivider", type: "mesh.box", when: "=!isRetro", region: "interior",
            size: ["=inW + 0.01", "=dividerT", "=inD"],
            at: [0, "=isFrench ? freshY0 - dividerT / 2 : freshY1 + dividerT / 2", "=inZc"],
        },

        // --- Interior liner (back & sides) ---
        {
            id: "linerBack", type: "mesh.box", region: "interior",
            size: ["=inW", "=cabH - wall * 2", 0.012],
            at: [0, "=cabY0 + cabH / 2", "=backZ + wall + 0.006"],
        },
        {
            id: "linerSides", type: "mesh.box", repeat: 2, region: "interior",
            size: [0.012, "=cabH - wall * 2", "=inD - 0.01"],
            at: ["=(index == 0 ? -1 : 1) * (inW / 2 - 0.006)", "=cabY0 + cabH / 2", "=inZc"],
        },
        // Retro internal freezer box
        {
            id: "retroFreezerBox", type: "mesh.box", when: "=isRetro", region: "interior",
            size: ["=inW * 0.56", "=freshH * 0.18", "=inD * 0.72"], radius: 0.008,
            at: ["=-inW * 0.2", "=freshY1 - freshH * 0.11", "=inZc - inD * 0.1"],
        },

        // --- Interior light, glass shelves & crisper drawers ---
        {
            id: "ceilingLight", type: "mesh.box", when: "=interiorLight", region: "glow",
            size: ["=inW * 0.48", 0.016, 0.08], radius: 0.004,
            at: [0, "=freshY1 - 0.01", "=inZc + inD * 0.18"],
        },
        {
            id: "shelves", type: "mesh.box", repeat: "=shelves", region: "glass",
            size: ["=inW - 0.03", 0.01, "=inD - 0.08"],
            at: [0, "=shelfY0 + index * shelfStep", "=inZc - 0.02"],
        },
        {
            id: "shelfFrontTrim", type: "mesh.box", repeat: "=shelves", region: "trim",
            size: ["=inW - 0.03", 0.014, 0.012], radius: 0.003,
            at: [0, "=shelfY0 + index * shelfStep", "=inZc + (inD - 0.08) / 2 - 0.02"],
        },
        // Twin crisper drawers at bottom of fresh-food bay
        {
            id: "crisperBins", type: "mesh.box", when: "=crispers", repeat: 2, region: "glass",
            size: ["=(inW - 0.05) / 2", "=crisperH", "=inD - 0.08"], radius: 0.008,
            at: ["=(index == 0 ? -1 : 1) * ((inW - 0.03) / 4)", "=freshY0 + crisperH / 2 + 0.006", "=inZc - 0.02"],
        },
        {
            id: "crisperHandles", type: "mesh.box", when: "=crispers", repeat: 2, region: "trim",
            size: ["=(inW - 0.16) / 2", 0.014, 0.012], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * ((inW - 0.03) / 4)", "=freshY0 + crisperH * 0.78", "=inZc + (inD - 0.08) / 2 - 0.014"],
        },

        // =========================================================================
        // 1. SINGLE-HINGED DOORS (topFreezer & retro) — hinge on +X side
        // =========================================================================
        {
            id: "singleFreshDoorSlab", type: "mesh.box", output: false, when: "=!isFrench", region: "body",
            size: ["=W", "=isRetro ? cabH : topFreshDoorH", "=doorT - 0.008"], radius: "=rounding",
            at: ["=-W / 2", "=(isRetro ? cabH : topFreshDoorH) / 2", "=doorT / 2"],
        },
        {
            id: "singleFreshGasket", type: "mesh.box", output: false, when: "=!isFrench", region: "dark",
            size: ["=W - 0.03", "=(isRetro ? cabH : topFreshDoorH) - 0.03", 0.012],
            at: ["=-W / 2", "=(isRetro ? cabH : topFreshDoorH) / 2", 0.004],
        },
        {
            id: "singleFreshBins", type: "mesh.box", output: false, when: "=!isFrench", repeat: 2, region: "interior",
            size: ["=W * 0.72", 0.055, 0.06], radius: 0.006,
            at: ["=-W / 2", "=(isRetro ? cabH : topFreshDoorH) * (index == 0 ? 0.3 : 0.65)", -0.024],
        },
        {
            id: "singleFreshPull", type: "object", object: "component.handle", output: false, when: "=!isFrench", region: "trim",
            params: { style: "bar", length: "=handleLen", thickness: 0.016, projection: 0.042 },
            rotate: [0, 0, 90],
            at: ["=-W + 0.065", "=(isRetro ? cabH * 0.64 : topFreshDoorH * 0.72)", "=doorT - 0.004"],
        },
        {
            id: "singleFreshUnit", type: "geo.join", output: false, when: "=!isFrench",
            meshes: ["@singleFreshDoorSlab", "@singleFreshGasket", "@singleFreshBins", "@singleFreshPull"],
        },
        {
            id: "singleFreshDoor", type: "geo.transform", when: "=!isFrench", mesh: "@singleFreshUnit",
            rotate: [0, "=doorSwing", 0],
            at: ["=W / 2", "=cabY0", "=doorFrontZ"],
        },

        // Top freezer door (topFreezer style only)
        {
            id: "topFrzDoorSlab", type: "mesh.box", output: false, when: "=isTop", region: "body",
            size: ["=W", "=topFrzDoorH", "=doorT - 0.008"], radius: "=rounding",
            at: ["=-W / 2", "=topFrzDoorH / 2", "=doorT / 2"],
        },
        {
            id: "topFrzGasket", type: "mesh.box", output: false, when: "=isTop", region: "dark",
            size: ["=W - 0.03", "=topFrzDoorH - 0.03", 0.012],
            at: ["=-W / 2", "=topFrzDoorH / 2", 0.004],
        },
        {
            id: "topFrzPull", type: "object", object: "component.handle", output: false, when: "=isTop", region: "trim",
            params: { style: "bar", length: "=topFrzDoorH * 0.62", thickness: 0.016, projection: 0.042 },
            rotate: [0, 0, 90],
            at: ["=-W + 0.065", "=topFrzDoorH * 0.48", "=doorT - 0.004"],
        },
        {
            id: "topFrzUnit", type: "geo.join", output: false, when: "=isTop",
            meshes: ["@topFrzDoorSlab", "@topFrzGasket", "@topFrzPull"],
        },
        {
            id: "topFrzDoor", type: "geo.transform", when: "=isTop", mesh: "@topFrzUnit",
            rotate: [0, "=frzSwing", 0],
            at: ["=W / 2", "=H - topFrzDoorH", "=doorFrontZ"],
        },

        // =========================================================================
        // 2. FRENCH DOOR LAYOUT (twin upper doors + pull-out bottom freezer drawer)
        // =========================================================================
        // Left French door (hinged at -W / 2, swings -doorSwing)
        {
            id: "frenchLeftSlab", type: "mesh.box", output: false, when: "=isFrench", region: "body",
            size: ["=frenchDoorW", "=frenchUpperDoorH", "=doorT - 0.008"], radius: "=rounding * 0.7",
            at: ["=frenchDoorW / 2", "=frenchUpperDoorH / 2", "=doorT / 2"],
        },
        {
            id: "frenchLeftGasket", type: "mesh.box", output: false, when: "=isFrench", region: "dark",
            size: ["=frenchDoorW - 0.025", "=frenchUpperDoorH - 0.025", 0.012],
            at: ["=frenchDoorW / 2", "=frenchUpperDoorH / 2", 0.004],
        },
        {
            id: "frenchLeftPull", type: "object", object: "component.handle", output: false, when: "=isFrench", region: "trim",
            params: { style: "bar", length: "=handleLen", thickness: 0.015, projection: 0.042 },
            rotate: [0, 0, 90],
            at: ["=frenchDoorW - 0.045", "=frenchUpperDoorH * 0.45", "=doorT - 0.004"],
        },
        {
            id: "frenchDispenserNiche", type: "mesh.box", output: false, when: "=isFrench && dispenser", region: "dark",
            size: ["=frenchDoorW * 0.48", 0.24, 0.018], radius: 0.008,
            at: ["=frenchDoorW * 0.46", "=frenchUpperDoorH * 0.46", "=doorT - 0.006"],
        },
        {
            id: "frenchDispenserPad", type: "mesh.box", output: false, when: "=isFrench && dispenser", region: "trim",
            size: ["=frenchDoorW * 0.36", 0.014, 0.022], radius: 0.003,
            at: ["=frenchDoorW * 0.46", "=frenchUpperDoorH * 0.46 - 0.11", "=doorT - 0.004"],
        },
        {
            id: "frenchLeftUnit", type: "geo.join", output: false, when: "=isFrench",
            meshes: ["@frenchLeftSlab", "@frenchLeftGasket", "@frenchLeftPull", "@frenchDispenserNiche", "@frenchDispenserPad"],
        },
        {
            id: "frenchLeftDoor", type: "geo.transform", when: "=isFrench", mesh: "@frenchLeftUnit",
            rotate: [0, "=-doorSwing", 0],
            at: ["=-W / 2", "=cabY0 + frenchLowerDoorH + gap", "=doorFrontZ"],
        },

        // Right French door (hinged at +W / 2, swings +doorSwing)
        {
            id: "frenchRightSlab", type: "mesh.box", output: false, when: "=isFrench", region: "body",
            size: ["=frenchDoorW", "=frenchUpperDoorH", "=doorT - 0.008"], radius: "=rounding * 0.7",
            at: ["=-frenchDoorW / 2", "=frenchUpperDoorH / 2", "=doorT / 2"],
        },
        {
            id: "frenchRightGasket", type: "mesh.box", output: false, when: "=isFrench", region: "dark",
            size: ["=frenchDoorW - 0.025", "=frenchUpperDoorH - 0.025", 0.012],
            at: ["=-frenchDoorW / 2", "=frenchUpperDoorH / 2", 0.004],
        },
        {
            id: "frenchRightPull", type: "object", object: "component.handle", output: false, when: "=isFrench", region: "trim",
            params: { style: "bar", length: "=handleLen", thickness: 0.015, projection: 0.042 },
            rotate: [0, 0, 90],
            at: ["=-frenchDoorW + 0.045", "=frenchUpperDoorH * 0.45", "=doorT - 0.004"],
        },
        {
            id: "frenchRightUnit", type: "geo.join", output: false, when: "=isFrench",
            meshes: ["@frenchRightSlab", "@frenchRightGasket", "@frenchRightPull"],
        },
        {
            id: "frenchRightDoor", type: "geo.transform", when: "=isFrench", mesh: "@frenchRightUnit",
            rotate: [0, "=doorSwing", 0],
            at: ["=W / 2", "=cabY0 + frenchLowerDoorH + gap", "=doorFrontZ"],
        },

        // Bottom pull-out freezer drawer (French door style)
        {
            id: "frenchFrzFront", type: "mesh.box", when: "=isFrench", region: "body",
            size: ["=W", "=frenchLowerDoorH", "=doorT - 0.008"], radius: "=rounding * 0.7",
            at: [0, "=cabY0 + frenchLowerDoorH / 2", "=doorFrontZ + doorT / 2 + frzSlide"],
        },
        {
            id: "frenchFrzBasket", type: "mesh.box", when: "=isFrench", region: "interior",
            size: ["=inW - 0.06", "=frzH * 0.65", "=inD * 0.78"], radius: 0.008,
            at: [0, "=frzYc - frzH * 0.08", "=doorFrontZ - inD * 0.39 + frzSlide"],
        },
        {
            id: "frenchFrzPull", type: "object", object: "component.handle", when: "=isFrench", region: "trim",
            params: { style: "bar", length: "=W * 0.56", thickness: 0.015, projection: 0.042 },
            at: [0, "=cabY0 + frenchLowerDoorH * 0.78", "=frontZ - 0.004 + frzSlide"],
        },
    ],
};

export default refrigerator;
