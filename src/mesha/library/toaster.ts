import type { ObjectDef } from "../mesha_object";

/**
 * Pop-up countertop toaster facing +Z: rubber feet, plinth, extruded housing with
 * real hollow bread slots, chrome top deck, carriage lever, browning dial, buttons,
 * crumb tray, and optional toast slices that lower with the lever.
 */
const toaster: ObjectDef = {
    id: "household.toaster",
    name: "Toaster",
    category: "Household",
    tags: ["toaster", "kitchen", "appliance", "breakfast", "bread", "toast", "countertop"],
    description: "2- or 4-slice pop-up toaster with real hollow slots, carriage lever, browning dial, and optional toast.",
    featured: ["style", "slots", "width", "leverDown", "toast", "bodyFinish", "trimFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Slots & Controls" },
        { id: "state", label: "Action & Toast" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "retro", options: ["retro", "modern", "compact"], optionLabels: ["Retro curved", "Modern", "Compact"], group: "layout" },
        { id: "slots", label: "Slots", type: "int", default: 2, min: 2, max: 4, step: 2, group: "layout", description: "2-slice or 4-slice toaster." },
        { id: "width", label: "Width", type: "number", default: 0.175, min: "=slots == 4 ? 0.25 : 0.14", max: "=slots == 4 ? 0.36 : 0.23", unit: "m", decimals: 3, group: "size" },
        { id: "height", label: "Height", type: "number", default: 0.195, min: 0.155, max: 0.25, unit: "m", decimals: 3, group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.275, min: 0.22, max: 0.35, unit: "m", decimals: 3, group: "size" },
        { id: "rounding", label: "Body rounding", type: "number", default: 0.024, min: 0.005, max: "=min(width, depth) * 0.22", unit: "m", decimals: 3, group: "size" },
        { id: "leverDown", label: "Lever pressed", type: "number", default: 0.15, min: 0, max: 1, group: "state", description: "0 = popped up, 1 = pressed down toasting." },
        { id: "toast", label: "Toast slices", type: "bool", default: true, group: "state" },
        { id: "browning", label: "Browning dial", type: "number", default: 3.5, min: 1, max: 6, group: "layout" },
        { id: "buttons", label: "Control buttons", type: "int", default: 3, min: 0, max: 4, group: "layout" },
        { id: "powerLed", label: "Indicator LED", type: "bool", default: true, group: "layout" },
        { id: "crumbTray", label: "Crumb tray", type: "bool", default: true, group: "layout" },
        { id: "crumbOpen", label: "Tray pull-out", type: "number", default: 0, min: 0, max: 0.05, unit: "m", decimals: 3, group: "state", visibleIf: "=crumbTray" },
        { id: "bodyFinish", label: "Body", type: "material", default: "paint.sage", materials: ["paint", "metal", "plastic"], group: "materials" },
        { id: "trimFinish", label: "Top deck & trim", type: "material", default: "metal.chrome", materials: ["metal", "plastic"], group: "materials" },
        { id: "accentFinish", label: "Controls & base", type: "material", default: "plastic.black", materials: ["plastic", "paint", "wood", "metal.black"], group: "materials" },
        { id: "toastFinish", label: "Bread / toast", type: "material", default: "paper.kraft", materials: ["paper", "wood.oak", "cork"], group: "materials", visibleIf: "=toast" },
        { id: "seed", label: "Seed", type: "seed", default: 12, group: "materials", variation: 0 },
    ],
    derived: {
        isRetro: "=style == 'retro'",
        isCompact: "=style == 'compact'",
        w: "=slots == 4 ? max(width, 0.25) : (isCompact ? min(width, 0.165) : width)",
        h: "=isCompact ? min(height, 0.175) : height",
        d: "=isCompact ? min(depth, 0.245) : depth",
        footH: 0.008,
        baseH: 0.014,
        bodyY0: "=footH + baseH",
        shellH: "=h - bodyY0",
        cornerR: "=isRetro ? min(rounding * 1.25, min(w, d) * 0.24) : min(rounding, min(w, d) * 0.18)",
        slotW: "=min(0.032, (w - 0.044) / slots * 0.68)",
        slotL: "=d * 0.68",
        slotPitch: "=(w - 0.048) / slots",
        slotFloorY: "=bodyY0 + 0.025",
        leverTopY: "=h - 0.042",
        leverBotY: "=bodyY0 + 0.038",
        leverY: "=lerp(leverTopY, leverBotY, leverDown)",
        dialR: "=min(0.016, w * 0.095)",
        dialAngle: "=(browning - 1) / 5 * 240 - 120",
        toastH: "=h * 0.64",
        toastW: "=slotW * 0.56",
        toastL: "=slotL * 0.84",
        toastBaseY: "=lerp(h - toastH * 0.62, slotFloorY + 0.006, leverDown)",
        isToasting: "=leverDown > 0.55",
    },
    rules: [
        { check: "=slotW >= 0.018 && slotL >= 0.12", message: "Body is too narrow or shallow for the toast slots." },
        { check: "=shellH >= 0.11", message: "Height is too short for the toaster body." },
    ],
    regions: {
        body: { label: "Body", material: "=bodyFinish" },
        trim: { label: "Top deck & trim", material: "=trimFinish" },
        accent: { label: "Controls & base", material: "=accentFinish" },
        dark: { label: "Feet & slot interior", material: "rubber.black" },
        heater: { label: "Heating elements", material: "=isToasting ? 'glow.amber' : 'metal.black'" },
        led: { label: "Indicator LED", material: "=isToasting ? 'glow.amber' : 'metal.black'" },
        toast: { label: "Toast", material: "=toastFinish" },
    },
    presets: [
        { name: "Retro sage 2-slice", values: {} },
        { name: "Brushed steel 4-slice", values: { style: "modern", slots: 4, width: 0.29, depth: 0.28, rounding: 0.014, bodyFinish: "metal.steel", trimFinish: "metal.chrome", accentFinish: "plastic.black", leverDown: 0.1 } },
        { name: "Cream & copper", values: { style: "retro", bodyFinish: "paint.white", trimFinish: "metal.copper", accentFinish: "wood.walnut", leverDown: 0.85 } },
        { name: "Compact matte black", values: { style: "compact", width: 0.155, height: 0.17, depth: 0.235, rounding: 0.01, bodyFinish: "paint.black", trimFinish: "metal.steel", accentFinish: "plastic.grey", buttons: 2 } },
    ],
    nodes: [
        // 4 rubber feet on y = 0
        {
            id: "feet", type: "mesh.cylinder", repeat: 4,
            radius: 0.011, height: "=footH", bevel: 0.002,
            at: ["=(index % 2 == 0 ? -1 : 1) * (w * 0.38)", 0, "=(index < 2 ? -1 : 1) * (d * 0.38)"],
            region: "dark",
        },
        // Plinth base
        { id: "baseOutline", type: "curve.rect", output: false, width: "=w * 0.96", height: "=d * 0.96", radius: "=max(cornerR * 0.85, 0.004)", cornerSegments: 8 },
        { id: "basePlinth", type: "mesh.extrude", outline: "@baseOutline", height: "=baseH", bevel: 0.002, at: [0, "=footH", 0], region: "accent" },

        // Main hollow housing with real bread slots
        { id: "bodyOutline", type: "curve.rect", output: false, width: "=w", height: "=d", radius: "=cornerR", cornerSegments: 10 },
        { id: "slotOutline", type: "curve.rect", output: false, width: "=slotW", height: "=slotL", radius: 0.005, cornerSegments: 6 },
        { id: "slotHoles", type: "curves.linear", output: false, curve: "@slotOutline", count: "=slots", offset: ["=slotPitch", 0], centered: true },
        {
            id: "bodyShell", type: "mesh.extrude",
            outline: "@bodyOutline", holes: "@slotHoles",
            height: "=shellH", bevel: "=min(cornerR * 0.35, 0.008)", bevelSegments: 4,
            at: [0, "=bodyY0", 0], region: "body",
        },

        // Internal slot floor & dark inner liner
        { id: "slotFloor", type: "mesh.box", size: ["=w * 0.82", 0.006, "=slotL * 0.96"], at: [0, "=slotFloorY", 0], region: "dark" },
        // Heating element rods along slot walls
        {
            id: "heaterWires", type: "mesh.cylinder", repeat: "=slots * 2",
            radius: 0.0014, height: "=slotL * 0.82", rotate: [90, 0, 0],
            at: [
                "=(floor(index / 2) - (slots - 1) / 2) * slotPitch + (index % 2 == 0 ? -1 : 1) * (slotW * 0.42)",
                "=slotFloorY + shellH * 0.42",
                "=-slotL * 0.41",
            ],
            region: "heater",
        },

        // Top chrome/trim deck around slots
        { id: "deckOutline", type: "curve.rect", output: false, width: "=w - 0.014", height: "=d - 0.014", radius: "=max(cornerR - 0.007, 0.003)", cornerSegments: 8 },
        {
            id: "topDeck", type: "mesh.extrude",
            outline: "@deckOutline", holes: "@slotHoles",
            height: 0.005, bevel: 0.0015,
            at: [0, "=h - 0.003", 0], region: "trim",
        },

        // Front (+Z) carriage lever track & lever
        { id: "leverTrack", type: "mesh.box", size: [0.01, "=shellH * 0.62", 0.006], radius: 0.002, at: [0, "=bodyY0 + shellH * 0.5", "=d / 2 - 0.001"], region: "dark" },
        { id: "leverArm", type: "mesh.box", size: [0.008, 0.006, 0.022], radius: 0.0015, at: [0, "=leverY", "=d / 2 + 0.009"], region: "trim" },
        { id: "leverKnob", type: "mesh.box", size: [0.032, 0.013, 0.018], radius: 0.004, at: [0, "=leverY", "=d / 2 + 0.022"], region: "accent" },

        // Browning dial on front face
        { id: "dialBezel", type: "mesh.cylinder", radius: "=dialR * 1.15", height: 0.004, bevel: 0.001, rotate: [90, 0, 0], at: ["=-w * 0.28", "=bodyY0 + 0.032", "=d / 2 - 0.001"], region: "trim" },
        { id: "dialKnob", type: "mesh.cylinder", radius: "=dialR", height: 0.011, bevel: 0.002, rotate: [90, 0, 0], at: ["=-w * 0.28", "=bodyY0 + 0.032", "=d / 2 + 0.002"], region: "accent" },
        { id: "dialPointer", type: "mesh.box", size: [0.0025, "=dialR * 0.65", 0.003], rotate: [0, 0, "=-dialAngle"], at: ["=-w * 0.28 + sin(rad(dialAngle)) * dialR * 0.45", "=bodyY0 + 0.032 + cos(rad(dialAngle)) * dialR * 0.45", "=d / 2 + 0.013"], region: "trim" },

        // Control buttons on front face
        {
            id: "controlButtons", type: "mesh.cylinder", when: "=buttons > 0", repeat: "=buttons",
            radius: 0.0065, height: 0.007, bevel: 0.0015, rotate: [90, 0, 0],
            at: ["=w * 0.26 + (index % 2 - 0.5) * 0.018", "=bodyY0 + 0.028 + floor(index / 2) * 0.02", "=d / 2 - 0.001"],
            region: "trim",
        },
        { id: "ledDot", type: "mesh.cylinder", when: "=powerLed", radius: 0.0025, height: 0.004, rotate: [90, 0, 0], at: ["=w * 0.26", "=bodyY0 + 0.064", "=d / 2 - 0.001"], region: "led" },

        // Pull-out crumb tray at rear (-Z)
        {
            id: "crumbTrayMesh", type: "mesh.box", when: "=crumbTray",
            size: ["=w * 0.72", 0.006, "=d * 0.35"], radius: 0.0015,
            at: [0, "=footH + baseH * 0.5", "=-d * 0.34 - crumbOpen"], region: "trim",
        },
        {
            id: "crumbTab", type: "mesh.box", when: "=crumbTray",
            size: [0.036, 0.008, 0.01], radius: 0.002,
            at: [0, "=footH + baseH * 0.5", "=-d * 0.5 - 0.004 - crumbOpen"], region: "accent",
        },

        // Optional toast slices sitting inside each slot
        {
            id: "toastSlice", type: "mesh.box", when: "=toast", repeat: "=slots",
            size: ["=toastW", "=toastH", "=toastL"], radius: 0.005,
            at: ["=(index - (slots - 1) / 2) * slotPitch", "=toastBaseY + toastH / 2", 0],
            region: "toast",
        },
    ],
    limits: { maxSize: 0.5, minSize: 0.1, maxTriangles: 25000 },
};

export default toaster;
