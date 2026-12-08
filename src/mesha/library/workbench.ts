import type { ObjectDef } from "../mesha_object";

/**
 * A workshop workbench / rolling tool chest facing +Z: woodshop bench, mechanic's rolling tool
 * chest, or tech station with thick worktop, hollow drawer cabinet with slide-out drawers and bar
 * handles, lower shelf, optional pegboard back with overhead task light, and front bench vise.
 */
const workbench: ObjectDef = {
    id: "furniture.workbench",
    name: "Workbench",
    category: "Furniture",
    tags: ["workbench", "tool chest", "workshop", "desk", "bench", "garage", "furniture", "vise", "pegboard"],
    description: "Woodshop, mechanic's rolling tool chest, or tech workbench with hollow drawer cabinet, pegboard, overhead light, and bench vise.",
    featured: ["style", "width", "drawers", "pegboard", "vise", "drawerOpen", "bodyFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Bench & Drawers" },
        { id: "details", label: "Accessories & Articulation" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "woodshop", options: ["woodshop", "mechanic", "tech"], optionLabels: ["Woodshop bench", "Mechanic chest", "Tech / Sci-fi"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 1.52, min: 1.10, max: 2.20, unit: "m", group: "size" },
        { id: "height", label: "Worktop height", type: "number", default: 0.88, min: 0.76, max: 1.04, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.70, min: 0.56, max: 0.90, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.008, min: 0.004, max: 0.025, unit: "m", group: "size" },
        { id: "drawers", label: "Drawers", type: "int", default: 3, min: 2, max: 5, group: "layout" },
        { id: "pegboard", label: "Pegboard & riser", type: "bool", default: true, group: "details" },
        { id: "taskLight", label: "Overhead task light", type: "bool", default: true, group: "details", visibleIf: "=pegboard" },
        { id: "vise", label: "Bench vise", type: "bool", default: true, group: "details" },
        { id: "drawerOpen", label: "Top drawer open", type: "number", default: 0, min: 0, max: 1, group: "details", description: "Slides the top drawer forward." },
        { id: "topFinish", label: "Worktop", type: "material", default: "wood.oak", materials: ["wood", "metal", "stone", "composite"], group: "materials" },
        { id: "bodyFinish", label: "Frame & cabinet", type: "material", default: "wood.walnut", materials: ["wood", "metal", "paint"], group: "materials" },
        { id: "trimFinish", label: "Handles, vise & hardware", type: "material", default: "metal.black", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "pegFinish", label: "Pegboard", type: "material", default: "wood.ash", materials: ["wood", "metal", "paint", "plastic"], group: "materials" },
        { id: "glowFinish", label: "Task light", type: "material", default: "glow.candle", materials: ["glow"], group: "materials" },
    ],
    derived: {
        isWoodshop: "=style == 'woodshop'",
        isMechanic: "=style == 'mechanic'",
        isTech: "=style == 'tech'",
        W: "=width",
        H: "=height",
        D: "=depth",
        topT: "=isWoodshop ? 0.052 : 0.038",
        legW: "=isWoodshop ? 0.068 : 0.048",
        wheelH: "=isMechanic ? 0.095 : 0.025",
        frontZ: "=D / 2",
        backZ: "=-D / 2",
        topY0: "=H - topT",
        // Drawer cabinet dimensions: full-width/full-height on mechanic, right-side pedestal on tech, under-top apron on woodshop
        cabW: "=isMechanic ? W - 0.08 : (isTech ? clamp(W * 0.36, 0.38, 0.56) : W - legW * 2 - 0.02)",
        cabX: "=isTech ? W / 2 - legW - cabW / 2 - 0.01 : 0",
        cabY0: "=isMechanic ? wheelH : (isTech ? wheelH + 0.06 : topY0 - 0.24)",
        cabY1: "=topY0",
        cabH: "=cabY1 - cabY0",
        cabD: "=D - 0.08",
        cabFrontZ: "=cabD / 2",
        cabBackZ: "=-cabD / 2",
        wall: 0.024,
        inW: "=cabW - wall * 2",
        inH: "=cabH - wall * 2",
        inD: "=cabD - wall",
        // Drawer stack geometry
        drwGap: 0.008,
        drwH: "=(inH - drwGap * (drawers - 1)) / drawers",
        drawerSlide: "=drawerOpen * clamp(inD * 0.65, 0.20, 0.38)",
        // Pegboard & overhead light
        pegH: "=clamp(H * 0.68, 0.48, 0.72)",
        pegY0: "=H",
        pegY1: "=H + pegH",
        // Lower shelf (for woodshop)
        shelfY: "=wheelH + 0.14",
    },
    rules: [
        { check: "=inW > 0.28", message: "Workbench drawer cabinet is too narrow." },
        { check: "=drwH > 0.045", message: "Too many drawers for the cabinet height." },
        { check: "=inD > 0.28", message: "Workbench is too shallow for drawers." },
    ],
    regions: {
        top: { label: "Worktop", material: "=topFinish" },
        body: { label: "Frame & cabinet", material: "=bodyFinish" },
        trim: { label: "Handles, vise & hardware", material: "=trimFinish" },
        peg: { label: "Pegboard", material: "=pegFinish" },
        dark: { label: "Casters & pads", material: "rubber.black" },
        glow: { label: "Task light", material: "=glowFinish" },
    },
    presets: [
        { name: "Woodshop oak & walnut", values: { style: "woodshop", topFinish: "wood.oak", bodyFinish: "wood.walnut", trimFinish: "metal.black", pegFinish: "wood.ash", glowFinish: "glow.candle" } },
        { name: "Mechanic red tool chest", values: { style: "mechanic", drawers: 5, topFinish: "wood.oak", bodyFinish: "paint.crimson", trimFinish: "metal.chrome", pegFinish: "metal.black", glowFinish: "glow.white" } },
        { name: "Sci-fi tech station", values: { style: "tech", width: 1.65, vise: false, topFinish: "metal.black", bodyFinish: "metal.steel", trimFinish: "metal.aluminum", pegFinish: "paint.black", glowFinish: "glow.cyan" } },
        { name: "Garage steel & pine", values: { style: "woodshop", topFinish: "wood.ash", bodyFinish: "metal.black", trimFinish: "metal.zinc", pegFinish: "metal.steel", glowFinish: "glow.white" } },
        { name: "Wasteland scrap bench", values: { style: "mechanic", drawers: 4, topFinish: "metal.rust", bodyFinish: "metal.rustRed", trimFinish: "metal.rust", pegFinish: "metal.corrugatedRust", glowFinish: "glow.amber", taskLight: false, drawerOpen: 0.35 } },
    ],
    nodes: [
        // --- Worktop slab ---
        {
            id: "worktop", type: "mesh.box", region: "top",
            size: ["=W", "=topT", "=D"], radius: "=rounding",
            at: [0, "=topY0 + topT / 2", 0],
        },

        // --- Legs & leveling feet (woodshop & tech) ---
        {
            id: "feet", type: "mesh.cylinder", repeat: 4, when: "=!isMechanic", region: "dark",
            radius: "=legW * 0.52", height: "=wheelH", bevel: 0.004,
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - legW / 2 - 0.03)",
                0,
                "=(index < 2 ? backZ + legW / 2 + 0.03 : frontZ - legW / 2 - 0.03)",
            ],
        },
        {
            id: "legs", type: "mesh.box", repeat: 4, when: "=!isMechanic", region: "body",
            size: ["=legW", "=topY0 - wheelH", "=legW"], radius: "=rounding * 0.5",
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - legW / 2 - 0.03)",
                "=wheelH + (topY0 - wheelH) / 2",
                "=(index < 2 ? backZ + legW / 2 + 0.03 : frontZ - legW / 2 - 0.03)",
            ],
        },
        // Woodshop lower shelf & stretchers
        {
            id: "lowerShelf", type: "mesh.box", when: "=isWoodshop", region: "body",
            size: ["=W - legW * 2 - 0.06", 0.028, "=D - legW * 2 - 0.08"], radius: "=rounding * 0.4",
            at: [0, "=shelfY", 0],
        },
        // Tech rear crossbeam & cable tray
        {
            id: "techCrossbeam", type: "mesh.box", when: "=isTech", region: "body",
            size: ["=W - legW * 2 - 0.06", 0.06, 0.04], radius: 0.004,
            at: [0, "=wheelH + 0.16", "=backZ + legW / 2 + 0.03"],
        },

        // --- Rolling casters & push handle (mechanic style) ---
        {
            id: "casterWheels", type: "mesh.cylinder", repeat: 4, when: "=isMechanic", region: "dark",
            radius: "=wheelH * 0.38", height: 0.034, segments: 20, bevel: 0.004, rotate: [0, 0, 90],
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (cabW / 2 - 0.07) - 0.017",
                "=wheelH * 0.38",
                "=(index < 2 ? cabBackZ + 0.07 : cabFrontZ - 0.07)",
            ],
        },
        {
            id: "casterForks", type: "mesh.box", repeat: 4, when: "=isMechanic", region: "trim",
            size: [0.048, "=wheelH * 0.62", 0.056], radius: 0.004,
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (cabW / 2 - 0.07)",
                "=wheelH - (wheelH * 0.62) / 2",
                "=(index < 2 ? cabBackZ + 0.07 : cabFrontZ - 0.07)",
            ],
        },
        {
            id: "pushHandle", type: "object", object: "component.handle", when: "=isMechanic", region: "trim",
            params: { style: "bar", length: "=cabD * 0.65", thickness: 0.020, projection: 0.055 },
            rotate: [0, -90, 0],
            at: ["=-cabW / 2", "=topY0 - 0.10", 0],
        },

        // --- Hollow drawer cabinet shell (back, sides, top, bottom) ---
        {
            id: "cabBack", type: "mesh.box", region: "body",
            size: ["=cabW", "=cabH", "=wall"], radius: "=rounding * 0.4",
            at: ["=cabX", "=cabY0 + cabH / 2", "=cabBackZ + wall / 2"],
        },
        {
            id: "cabSides", type: "mesh.box", repeat: 2, region: "body",
            size: ["=wall", "=cabH", "=cabD"], radius: "=rounding * 0.4",
            at: ["=cabX + (index == 0 ? -1 : 1) * (cabW / 2 - wall / 2)", "=cabY0 + cabH / 2", 0],
        },
        {
            id: "cabTop", type: "mesh.box", region: "body",
            size: ["=inW", "=wall", "=cabD"],
            at: ["=cabX", "=cabY1 - wall / 2", 0],
        },
        {
            id: "cabBottom", type: "mesh.box", region: "body",
            size: ["=inW", "=wall", "=cabD"],
            at: ["=cabX", "=cabY0 + wall / 2", 0],
        },

        // --- Drawers (top drawer index == drawers - 1 slides forward by drawerSlide) ---
        {
            id: "drawerFronts", type: "mesh.box", repeat: "=drawers", region: "body",
            size: ["=inW - 0.008", "=drwH", 0.022], radius: "=rounding * 0.4",
            at: [
                "=cabX",
                "=cabY0 + wall + drwH / 2 + index * (drwH + drwGap)",
                "=cabFrontZ - 0.011 + (index == drawers - 1 ? drawerSlide : 0)",
            ],
        },
        {
            id: "drawerBoxes", type: "mesh.box", repeat: "=drawers", region: "trim",
            size: ["=inW - 0.04", "=drwH * 0.72", "=inD * 0.82"], radius: 0.003,
            at: [
                "=cabX",
                "=cabY0 + wall + drwH * 0.44 + index * (drwH + drwGap)",
                "=cabFrontZ - 0.022 - (inD * 0.82) / 2 + (index == drawers - 1 ? drawerSlide : 0)",
            ],
        },
        {
            id: "drawerHandles", type: "object", object: "component.handle", repeat: "=drawers", region: "trim",
            params: { style: "bar", length: "=min(inW * 0.56, 0.36)", thickness: 0.012, projection: 0.032 },
            at: [
                "=cabX",
                "=cabY0 + wall + drwH * 0.54 + index * (drwH + drwGap)",
                "=cabFrontZ + (index == drawers - 1 ? drawerSlide : 0)",
            ],
        },

        // --- Pegboard back, top shelf & overhead task light ---
        {
            id: "pegUprights", type: "mesh.box", repeat: 2, when: "=pegboard", region: "trim",
            size: [0.042, "=pegH", 0.042], radius: 0.004,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - 0.05)", "=pegY0 + pegH / 2", "=backZ + 0.025"],
        },
        {
            id: "pegPanel", type: "mesh.box", when: "=pegboard", region: "peg",
            size: ["=W - 0.14", "=pegH - 0.10", 0.018], radius: 0.004,
            at: [0, "=pegY0 + (pegH - 0.04) / 2", "=backZ + 0.028"],
        },
        {
            id: "pegTopShelf", type: "mesh.box", when: "=pegboard", region: "top",
            size: ["=W - 0.04", 0.026, 0.22], radius: "=rounding * 0.4",
            at: [0, "=pegY1 - 0.013", "=backZ + 0.11"],
        },
        // Pegboard tool hooks
        {
            id: "pegHooks", type: "mesh.cylinder", repeat: 6, when: "=pegboard", region: "trim",
            radius: 0.005, height: 0.048, segments: 10, rotate: [90, 0, 0],
            at: ["=-(W - 0.34) / 2 + index * ((W - 0.34) / 5)", "=pegY0 + pegH * 0.58", "=backZ + 0.038"],
        },
        // Overhead task light
        {
            id: "taskLightHood", type: "mesh.box", when: "=pegboard && taskLight", region: "trim",
            size: ["=W * 0.64", 0.032, 0.08], radius: 0.006,
            at: [0, "=pegY1 - 0.042", "=backZ + 0.16"],
        },
        {
            id: "taskLightGlow", type: "mesh.box", when: "=pegboard && taskLight", region: "glow",
            size: ["=W * 0.58", 0.010, 0.052], radius: 0.003,
            at: [0, "=pegY1 - 0.058", "=backZ + 0.16"],
        },

        // --- Front-left mounted bench vise ---
        {
            id: "viseBase", type: "mesh.box", when: "=vise", region: "trim",
            size: [0.14, 0.06, 0.16], radius: 0.008,
            at: ["=-W / 2 + 0.18", "=H + 0.03", "=frontZ - 0.04"],
        },
        {
            id: "viseFixedJaw", type: "mesh.box", when: "=vise", region: "trim",
            size: [0.13, 0.08, 0.04], radius: 0.006,
            at: ["=-W / 2 + 0.18", "=H + 0.08", "=frontZ - 0.04"],
        },
        {
            id: "viseMovableJaw", type: "mesh.box", when: "=vise", region: "trim",
            size: [0.13, 0.08, 0.036], radius: 0.006,
            at: ["=-W / 2 + 0.18", "=H + 0.08", "=frontZ + 0.03"],
        },
        {
            id: "viseScrew", type: "mesh.cylinder", when: "=vise", region: "trim",
            radius: 0.014, height: 0.14, segments: 14, rotate: [90, 0, 0],
            at: ["=-W / 2 + 0.18", "=H + 0.055", "=frontZ - 0.02"],
        },
        {
            id: "viseHandle", type: "mesh.cylinder", when: "=vise", region: "trim",
            radius: 0.007, height: 0.18, segments: 12, bevel: 0.003, rotate: [0, 0, 90],
            at: ["=-W / 2 + 0.18 + 0.09", "=H + 0.055", "=frontZ + 0.08"],
        },
    ],
};

export default workbench;
