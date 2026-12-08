import type { ObjectDef } from "../mesha_object";

/**
 * A street/arcade vending machine facing +Z: leveling feet, hollow cabinet with recessed glass
 * display bay (or backlit marquee), stocked shelves of cans, payment/keypad column, cooling
 * louvers, and a hinged pickup chute.
 */
const vendingMachine: ObjectDef = {
    id: "street.vending_machine",
    name: "Vending Machine",
    category: "Street",
    tags: ["vending machine", "drink machine", "snack machine", "kiosk", "cyberpunk", "arcade", "dispenser", "street"],
    description: "Glass-front or backlit marquee vending machine with stocked shelves, keypad, card reader and pickup chute.",
    featured: ["style", "width", "height", "shelves", "stocking", "bodyFinish", "glowFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Display & Stock" },
        { id: "details", label: "Fittings" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "glass", options: ["glass", "marquee", "kiosk"], optionLabels: ["Glass-front", "Backlit marquee", "Cyber kiosk"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.98, min: 0.72, max: 1.4, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 1.88, min: 1.45, max: 2.2, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.78, min: 0.56, max: 0.98, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.02, min: 0.004, max: 0.05, unit: "m", group: "size" },
        { id: "shelves", label: "Shelves", type: "int", default: 4, min: 2, max: 6, group: "layout", visibleIf: "=style == 'glass'" },
        { id: "columns", label: "Columns", type: "int", default: 5, min: 3, max: 7, group: "layout", visibleIf: "=style == 'glass'" },
        { id: "stocking", label: "Stocking", type: "number", default: 0.85, min: 0, max: 1, group: "layout", visibleIf: "=style == 'glass'", description: "How full the shelves are." },
        { id: "lightStrips", label: "Accent lights", type: "bool", default: true, group: "details" },
        { id: "ventLouvers", label: "Cooling louvers", type: "int", default: 7, min: 3, max: 12, group: "details" },
        { id: "chuteOpen", label: "Chute flap", type: "number", default: 0, min: 0, max: 1, group: "details", description: "Pushes the pickup flap inward." },
        { id: "bodyFinish", label: "Cabinet", type: "material", default: "paint.black", materials: ["paint", "metal", "composite"], group: "materials" },
        { id: "trimFinish", label: "Trim & bezel", type: "material", default: "metal.steel", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "interiorFinish", label: "Interior", type: "material", default: "paint.white", materials: ["paint", "metal", "plastic", "masonry"], group: "materials" },
        { id: "glowFinish", label: "Lighting", type: "material", default: "glow.cyan", materials: ["glow"], group: "materials" },
        { id: "glassFinish", label: "Glass", type: "material", default: "glass.window", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.windowGreen", "glass.frosted"], group: "materials", visibleIf: "=style != 'marquee'" },
        { id: "canFinish", label: "Primary cans", type: "material", default: "paint.crimson", materials: ["paint", "metal"], group: "materials", visibleIf: "=style == 'glass'" },
        { id: "canFinish2", label: "Secondary cans", type: "material", default: "paint.signal", materials: ["paint", "metal"], group: "materials", visibleIf: "=style == 'glass'" },
        { id: "seed", label: "Seed", type: "seed", default: 11, group: "materials" },
    ],
    derived: {
        W: "=width",
        H: "=height",
        D: "=depth",
        footH: 0.035,
        wall: 0.045,
        doorT: 0.032,
        // Vertical zones above the leveling feet
        cabY0: "=footH",
        cabH: "=H - footH",
        headerH: "=clamp(H * 0.085, 0.11, 0.18)",
        chuteZoneH: "=clamp(H * 0.2, 0.28, 0.42)",
        bayH: "=cabH - headerH - chuteZoneH - wall * 1.4",
        bayY0: "=cabY0 + chuteZoneH",
        bayYc: "=bayY0 + bayH / 2",
        // Control column on the right side of the front face
        ctrlW: "=clamp(W * 0.23, 0.18, 0.26)",
        winW: "=W - ctrlW - wall * 2.4",
        winX: "=-ctrlW * 0.5 - wall * 0.2",
        ctrlX: "=W / 2 - wall * 0.6 - ctrlW / 2",
        frontZ: "=D / 2",
        // Interior cavity bounds
        inW: "=winW - 0.02",
        inD: "=D - wall * 2 - doorT",
        inZc: "=-doorT * 0.5",
        // Shelf spacing inside the display bay
        shelfSpan: "=bayH - 0.14",
        shelfStep: "=shelfSpan / max(1, shelves)",
        shelfY0: "=bayY0 + 0.06",
        // Can geometry & grid
        canR: "=clamp(min((inW - 0.06) / (columns * 2.5), shelfStep * 0.24), 0.022, 0.036)",
        canH: "=clamp(shelfStep * 0.62, 0.08, 0.15)",
        colStep: "=(inW - 0.06) / max(1, columns)",
        // Pickup chute dimensions
        chuteW: "=winW * 0.86",
        chuteH: "=clamp(chuteZoneH * 0.52, 0.14, 0.22)",
        chuteY: "=cabY0 + chuteZoneH * 0.48",
        // Kiosk / Marquee front panel
        marqueeW: "=W - ctrlW - wall * 2.2",
        marqueeH: "=bayH",
    },
    rules: [
        { check: "=winW > 0.28", message: "Too narrow for the display window and control panel." },
        { check: "=bayH > 0.55", message: "Too short for the display bay above the pickup chute." },
        { check: "=style != 'glass' || shelfStep > canH + 0.035", message: "Too many shelves for the machine height." },
        { check: "=colStep > canR * 2.2", message: "Too many columns for the cabinet width." },
    ],
    regions: {
        body: { label: "Cabinet", material: "=bodyFinish" },
        trim: { label: "Trim & bezel", material: "=trimFinish" },
        interior: { label: "Interior", material: "=interiorFinish" },
        dark: { label: "Recesses & rubber", material: "rubber.black" },
        glow: { label: "Lighting", material: "=glowFinish" },
        glass: { label: "Display glass", material: "=glassFinish" },
        canA: { label: "Primary cans", material: "=canFinish" },
        canB: { label: "Secondary cans", material: "=canFinish2" },
        metal: { label: "Can tops & hardware", material: "metal.aluminum" },
    },
    presets: [
        { name: "Cyberpunk neon", values: { style: "glass", bodyFinish: "paint.black", trimFinish: "metal.steel", glowFinish: "glow.cyan", glassFinish: "glass.windowTinted", lightStrips: true } },
        { name: "Retro soda vendor", values: { style: "marquee", bodyFinish: "paint.crimson", trimFinish: "metal.chrome", glowFinish: "glow.warmWhite", rounding: 0.035, lightStrips: true } },
        { name: "Modern snack & drink", values: { style: "glass", bodyFinish: "paint.white", trimFinish: "metal.aluminum", glowFinish: "glow.white", glassFinish: "glass.window", canFinish: "paint.teal", canFinish2: "paint.ochre" } },
        { name: "Cyber kiosk", values: { style: "kiosk", width: 0.86, height: 1.96, bodyFinish: "composite.slate", trimFinish: "metal.black", glowFinish: "glow.magenta", glassFinish: "glass.windowTinted" } },
        { name: "Wasteland salvage", values: { style: "glass", bodyFinish: "metal.rustRed", trimFinish: "metal.rustDark", interiorFinish: "masonry.grimy", glowFinish: "glow.amber", glassFinish: "glass.windowBronze", stocking: 0.35, chuteOpen: 0.45, lightStrips: false } },
    ],
    nodes: [
        // 4 leveling feet
        {
            id: "feet", type: "mesh.cylinder", repeat: 4, region: "dark",
            radius: 0.028, height: "=footH", bevel: 0.005,
            at: ["=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.08)", 0, "=(index < 2 ? -1 : 1) * (D / 2 - 0.08)"],
        },

        // --- Hollow main cabinet shell (back, sides, top, bottom plinth) ---
        {
            id: "backWall", type: "mesh.box", region: "body",
            size: ["=W", "=cabH", "=wall"], radius: "=rounding * 0.5",
            at: [0, "=cabY0 + cabH / 2", "=-D / 2 + wall / 2"],
        },
        {
            id: "sideWalls", type: "mesh.box", repeat: 2, region: "body",
            size: ["=wall", "=cabH", "=D - doorT"], radius: "=rounding * 0.5",
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wall / 2)", "=cabY0 + cabH / 2", "=-doorT / 2"],
        },
        {
            id: "topCap", type: "mesh.box", region: "body",
            size: ["=W", "=wall", "=D - doorT"], radius: "=rounding * 0.5",
            at: [0, "=H - wall / 2", "=-doorT / 2"],
        },
        {
            id: "basePlinth", type: "mesh.box", region: "body",
            size: ["=W", "=chuteZoneH", "=D - doorT"], radius: "=rounding * 0.5",
            at: [0, "=cabY0 + chuteZoneH / 2", "=-doorT / 2"],
        },

        // --- Front door frame & header ---
        {
            id: "headerPanel", type: "mesh.box", region: "body",
            size: ["=W", "=headerH + wall * 0.5", "=doorT"], radius: "=rounding * 0.5",
            at: [0, "=H - (headerH + wall * 0.5) / 2", "=frontZ - doorT / 2"],
        },
        // Illuminated marquee sign in header
        {
            id: "headerMarquee", type: "mesh.box", region: "glow",
            size: ["=W - wall * 2.2", "=headerH * 0.62", 0.012], radius: 0.004,
            at: [0, "=H - headerH * 0.55", "=frontZ - 0.003"],
        },
        {
            id: "headerBezel", type: "mesh.box", region: "trim",
            size: ["=W - wall * 2", "=headerH * 0.68", 0.008], radius: 0.004,
            at: [0, "=H - headerH * 0.55", "=frontZ - 0.007"],
        },
        // Left stiles, center mullion, right control column backing
        {
            id: "leftStile", type: "mesh.box", region: "body",
            size: ["=wall * 1.1", "=bayH + 0.04", "=doorT"], radius: "=rounding * 0.4",
            at: ["=-W / 2 + wall * 0.55", "=bayYc", "=frontZ - doorT / 2"],
        },
        {
            id: "ctrlColumn", type: "mesh.box", region: "body",
            size: ["=ctrlW + wall * 0.8", "=bayH + 0.04", "=doorT"], radius: "=rounding * 0.4",
            at: ["=W / 2 - (ctrlW + wall * 0.8) / 2", "=bayYc", "=frontZ - doorT / 2"],
        },
        // Lower front skirt around pickup chute
        {
            id: "skirtLeft", type: "mesh.box", region: "body",
            size: ["=W / 2 + winX - chuteW / 2", "=chuteZoneH", "=doorT"],
            radius: "=rounding * 0.4",
            at: ["=(-W / 2 + (winX - chuteW / 2)) / 2", "=cabY0 + chuteZoneH / 2", "=frontZ - doorT / 2"],
        },
        {
            id: "skirtRight", type: "mesh.box", region: "body",
            size: ["=W / 2 - (winX + chuteW / 2)", "=chuteZoneH", "=doorT"],
            radius: "=rounding * 0.4",
            at: ["=(W / 2 + (winX + chuteW / 2)) / 2", "=cabY0 + chuteZoneH / 2", "=frontZ - doorT / 2"],
        },
        {
            id: "skirtTop", type: "mesh.box", region: "body",
            size: ["=chuteW", "=cabY0 + chuteZoneH - (chuteY + chuteH / 2)", "=doorT"],
            radius: "=rounding * 0.3",
            at: ["=winX", "=(cabY0 + chuteZoneH + chuteY + chuteH / 2) / 2", "=frontZ - doorT / 2"],
        },
        {
            id: "skirtBottom", type: "mesh.box", region: "body",
            size: ["=chuteW", "=chuteY - chuteH / 2 - cabY0", "=doorT"],
            radius: "=rounding * 0.3",
            at: ["=winX", "=(cabY0 + chuteY - chuteH / 2) / 2", "=frontZ - doorT / 2"],
        },

        // --- Display bay: Glass-front interior, shelves & cans ---
        {
            id: "interiorBack", type: "mesh.box", when: "=style == 'glass'", region: "interior",
            size: ["=winW + 0.04", "=bayH + 0.02", 0.014],
            at: ["=winX", "=bayYc", "=-D / 2 + wall + 0.008"],
        },
        {
            id: "interiorSides", type: "mesh.box", when: "=style == 'glass'", repeat: 2, region: "interior",
            size: [0.012, "=bayH + 0.02", "=inD"],
            at: ["=winX + (index == 0 ? -1 : 1) * (inW / 2 + 0.006)", "=bayYc", "=inZc"],
        },
        // Top interior light strip
        {
            id: "interiorLight", type: "mesh.box", when: "=style == 'glass'", region: "glow",
            size: ["=inW - 0.04", 0.014, 0.024], radius: 0.003,
            at: ["=winX", "=bayY0 + bayH - 0.012", "=frontZ - doorT - 0.04"],
        },
        // Shelves
        {
            id: "shelves", type: "mesh.box", when: "=style == 'glass'", repeat: "=shelves", region: "trim",
            size: ["=inW - 0.01", 0.014, "=inD - 0.04"], radius: 0.003,
            at: ["=winX", "=shelfY0 + index * shelfStep", "=inZc"],
        },
        // Front price rail on each shelf
        {
            id: "shelfRails", type: "mesh.box", when: "=style == 'glass'", repeat: "=shelves", region: "dark",
            size: ["=inW - 0.01", 0.02, 0.008], radius: 0.002,
            at: ["=winX", "=shelfY0 + index * shelfStep + 0.003", "=inZc + (inD - 0.04) / 2"],
        },
        // Stocked cans (front row + second row behind)
        {
            id: "cansFrontA", type: "mesh.cylinder",
            when: "=style == 'glass'",
            keep: "=rand(index * 7 + 13) < stocking && (index % 2 == 0)",
            repeat: "=shelves * columns", region: "canA",
            radius: "=canR", height: "=canH", bevel: "=canR * 0.14",
            at: [
                "=winX + ((index % columns) - (columns - 1) / 2) * colStep",
                "=shelfY0 + floor(index / columns) * shelfStep + 0.007",
                "=inZc + (inD - 0.04) * 0.28",
            ],
        },
        {
            id: "cansFrontB", type: "mesh.cylinder",
            when: "=style == 'glass'",
            keep: "=rand(index * 7 + 13) < stocking && (index % 2 == 1)",
            repeat: "=shelves * columns", region: "canB",
            radius: "=canR", height: "=canH", bevel: "=canR * 0.14",
            at: [
                "=winX + ((index % columns) - (columns - 1) / 2) * colStep",
                "=shelfY0 + floor(index / columns) * shelfStep + 0.007",
                "=inZc + (inD - 0.04) * 0.28",
            ],
        },
        {
            id: "canTopsFront", type: "mesh.cylinder",
            when: "=style == 'glass'",
            keep: "=rand(index * 7 + 13) < stocking",
            repeat: "=shelves * columns", region: "metal",
            radius: "=canR * 0.84", height: 0.004, bevel: 0.001,
            at: [
                "=winX + ((index % columns) - (columns - 1) / 2) * colStep",
                "=shelfY0 + floor(index / columns) * shelfStep + 0.007 + canH - 0.001",
                "=inZc + (inD - 0.04) * 0.28",
            ],
        },
        {
            id: "cansBack", type: "mesh.cylinder",
            when: "=style == 'glass'",
            keep: "=rand(index * 11 + 31) < stocking * 0.9",
            repeat: "=shelves * columns", region: "canB",
            radius: "=canR", height: "=canH", bevel: "=canR * 0.14",
            at: [
                "=winX + ((index % columns) - (columns - 1) / 2) * colStep",
                "=shelfY0 + floor(index / columns) * shelfStep + 0.007",
                "=inZc + (inD - 0.04) * 0.28 - canR * 2.5",
            ],
        },
        // See-through display glass pane
        {
            id: "displayGlass", type: "mesh.box", when: "=style == 'glass'", region: "glass",
            size: ["=winW", "=bayH", 0.008],
            at: ["=winX", "=bayYc", "=frontZ - doorT * 0.55"],
        },
        // Trim frame around glass window (4 bars)
        {
            id: "winFrameV", type: "mesh.box", when: "=style != 'marquee'", repeat: 2, region: "trim",
            size: [0.016, "=bayH + 0.024", 0.018], radius: 0.004,
            at: ["=winX + (index == 0 ? -1 : 1) * (winW / 2 + 0.004)", "=bayYc", "=frontZ - 0.004"],
        },
        {
            id: "winFrameH", type: "mesh.box", when: "=style != 'marquee'", repeat: 2, region: "trim",
            size: ["=winW + 0.024", 0.016, 0.018], radius: 0.004,
            at: ["=winX", "=bayYc + (index == 0 ? -1 : 1) * (bayH / 2 + 0.004)", "=frontZ - 0.004"],
        },

        // --- Marquee & Cyber Kiosk front panels ---
        {
            id: "marqueePanel", type: "mesh.box", when: "=style == 'marquee'", region: "glow",
            size: ["=marqueeW", "=marqueeH", 0.018], radius: 0.008,
            at: ["=winX", "=bayYc", "=frontZ - 0.008"],
        },
        {
            id: "kioskScreen", type: "mesh.box", when: "=style == 'kiosk'", region: "glass",
            size: ["=marqueeW * 0.92", "=marqueeH * 0.86", 0.012], radius: 0.006,
            at: ["=winX", "=bayYc + marqueeH * 0.04", "=frontZ - 0.006"],
        },
        {
            id: "kioskGlowBack", type: "mesh.box", when: "=style == 'kiosk'", region: "glow",
            size: ["=marqueeW * 0.84", "=marqueeH * 0.78", 0.01], radius: 0.004,
            at: ["=winX", "=bayYc + marqueeH * 0.04", "=frontZ - 0.018"],
        },

        // --- Payment & selection control column ---
        {
            id: "ctrlBezel", type: "mesh.box", region: "trim",
            size: ["=ctrlW * 0.82", "=clamp(bayH * 0.56, 0.42, 0.68)", 0.014], radius: 0.005,
            at: ["=ctrlX", "=bayYc + bayH * 0.04", "=frontZ - 0.002"],
        },
        {
            id: "ctrlScreen", type: "mesh.box", region: "glow",
            size: ["=ctrlW * 0.58", 0.055, 0.006], radius: 0.002,
            at: ["=ctrlX", "=bayYc + bayH * 0.2", "=frontZ + 0.004"],
        },
        // 3x4 keypad buttons
        {
            id: "keypad", type: "mesh.box", repeat: 12, region: "trim",
            size: ["=ctrlW * 0.14", 0.018, 0.008], radius: 0.003,
            at: [
                "=ctrlX + ((index % 3) - 1) * ctrlW * 0.2",
                "=bayYc + bayH * 0.09 - floor(index / 3) * 0.026",
                "=frontZ + 0.005",
            ],
        },
        // Card reader & coin slot
        {
            id: "cardReader", type: "mesh.box", region: "dark",
            size: ["=ctrlW * 0.52", 0.068, 0.018], radius: 0.004,
            at: ["=ctrlX", "=bayYc - bayH * 0.07", "=frontZ + 0.006"],
        },
        {
            id: "coinReturn", type: "mesh.box", region: "dark",
            size: ["=ctrlW * 0.34", 0.045, 0.012], radius: 0.004,
            at: ["=ctrlX", "=bayYc - bayH * 0.17", "=frontZ + 0.003"],
        },

        // --- Pickup chute & hinged flap ---
        {
            id: "chuteBezel", type: "mesh.box", region: "trim",
            size: ["=chuteW + 0.024", "=chuteH + 0.024", 0.018], radius: 0.006,
            at: ["=winX", "=chuteY", "=frontZ - 0.003"],
        },
        {
            id: "chuteCavity", type: "mesh.box", region: "dark",
            size: ["=chuteW - 0.01", "=chuteH - 0.01", 0.12],
            at: ["=winX", "=chuteY", "=frontZ - 0.065"],
        },
        {
            id: "chuteFlap", type: "mesh.box", region: "trim",
            size: ["=chuteW - 0.018", "=chuteH - 0.02", 0.01], radius: 0.003,
            at: ["=winX", "=chuteY", "=frontZ - 0.012 - chuteOpen * 0.045"],
            rotate: ["=chuteOpen * 45", 0, 0],
        },

        // --- Side accent light strips & cooling louvers ---
        {
            id: "sideLightStrips", type: "mesh.box", when: "=lightStrips", repeat: 2, region: "glow",
            size: [0.012, "=bayH * 0.92", 0.012], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - 0.002)", "=bayYc", "=frontZ - doorT * 0.45"],
        },
        {
            id: "louvers", type: "mesh.box", repeat: "=ventLouvers * 2", region: "dark",
            size: [0.008, 0.012, "=D * 0.36"], radius: 0.002,
            at: [
                "=(index < ventLouvers ? -1 : 1) * (W / 2 + 0.001)",
                "=cabY0 + 0.14 + (index % ventLouvers) * 0.028",
                "=-D * 0.18",
            ],
        },
    ],
};

export default vendingMachine;
