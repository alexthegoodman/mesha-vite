import type { ObjectDef } from "../mesha_object";

// A wall-mounted painting frame and canvas surface, ready for custom historical art materials.
//
// Orientation:
// - Artwork faces +Z; back of the frame sits flush at z = 0 so it mounts cleanly on a wall.
// - Centered on X = 0; bottom of the outer frame rests at y = 0.
// - The `canvas` region is a flat, unobstructed +Z surface recessed inside the frame (and optional
//   mat / protective glass), so any Mesha material or artwork texture maps cleanly onto it.

export const paintingDef: ObjectDef = {
    id: "household.painting",
    name: "Painting",
    category: "Household",
    tags: [
        "painting", "portrait", "art", "artwork", "frame", "picture", "canvas", "museum",
        "gallery", "white house", "oval office", "wall decor", "decor",
    ],
    description: "A wall-mounted painting with a recessed canvas surface for artwork materials, customizable ornate/bevelled/shadowbox/arched frames, optional mat, glass, and brass nameplate.",
    featured: ["width", "height", "style", "frameWidth", "hasMat", "hasPlaque", "frameFinish", "canvasFinish"],
    groups: [
        { id: "size", label: "Size" },
        { id: "frame", label: "Frame" },
        { id: "details", label: "Mat & details" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Size ---
        { id: "width", label: "Width", type: "number", default: 1.1, min: 0.35, max: 3.2, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 1.45, min: 0.35, max: 2.8, unit: "m", group: "size" },
        // --- Frame ---
        {
            id: "style",
            label: "Frame style",
            type: "enum",
            default: "ornate",
            options: ["ornate", "bevelled", "shadowbox", "arch"],
            optionLabels: ["Ornate neoclassical", "Classic bevelled", "Shadowbox", "Arched portrait"],
            group: "frame",
        },
        { id: "frameWidth", label: "Frame width", type: "number", default: 0.1, min: 0.03, max: "=min(width, height) * 0.22", unit: "m", group: "frame" },
        { id: "frameDepth", label: "Frame depth", type: "number", default: 0.065, min: 0.025, max: 0.14, unit: "m", group: "frame" },
        { id: "crest", label: "Top crest", type: "bool", default: true, group: "frame", visibleIf: "=style == 'ornate'" },
        // --- Mat & details ---
        { id: "hasMat", label: "Mat board", type: "bool", default: false, group: "details" },
        { id: "matWidth", label: "Mat width", type: "number", default: 0.06, min: 0.02, max: "=min(width, height) * 0.18", unit: "m", group: "details", visibleIf: "=hasMat" },
        { id: "hasGlass", label: "Protective glass", type: "bool", default: false, group: "details" },
        { id: "hasPlaque", label: "Nameplate", type: "bool", default: true, group: "details" },
        // --- Materials ---
        { id: "canvasFinish", label: "Artwork surface", type: "material", default: "fabric.canvas", materials: ["fabric", "paint", "wood", "stone"], group: "materials" },
        { id: "frameFinish", label: "Frame", type: "material", default: "metal.gold", materials: ["metal", "wood", "paint"], group: "materials" },
        { id: "trimFinish", label: "Inner fillet", type: "material", default: "metal.brass", materials: ["metal", "paint", "wood"], group: "materials" },
        { id: "matFinish", label: "Mat board", type: "material", default: "paint.cream", materials: ["paint", "fabric"], group: "materials", visibleIf: "=hasMat" },
        { id: "plaqueFinish", label: "Nameplate", type: "material", default: "metal.brass", materials: ["metal", "paint"], group: "materials", visibleIf: "=hasPlaque" },
        { id: "seed", label: "Seed", type: "seed", default: 1789, group: "materials", variation: 0 },
    ],
    derived: {
        fw: "=frameWidth",
        fd: "=frameDepth",
        mw: "=hasMat ? matWidth : 0",
        archRise: "=style == 'arch' ? min(width * 0.48, height * 0.35) : 0",
        innerW: "=width - 2 * fw",
        innerH: "=height - 2 * fw",
        innerRise: "=max(0, archRise - fw * 0.6)",
        artW: "=innerW - 2 * mw",
        artH: "=innerH - 2 * mw",
        artRise: "=max(0, innerRise - mw * 0.6)",
        artZ: "=fd * 0.42",
        matZ: "=fd * 0.54",
    },
    rules: [
        { check: "=artW >= 0.14 && artH >= 0.14", message: "The frame and mat leave almost no artwork area." },
    ],
    regions: {
        canvas: { label: "Artwork", material: "=canvasFinish" },
        frame: { label: "Frame", material: "=frameFinish" },
        trim: { label: "Inner fillet", material: "=trimFinish" },
        mat: { label: "Mat board", material: "=matFinish" },
        plaque: { label: "Nameplate", material: "=plaqueFinish" },
        glass: { label: "Glass", material: "glass.clear" },
        backing: { label: "Backing", material: "wood.oak" },
    },
    presets: [
        { name: "Presidential Portrait", values: {} },
        {
            name: "East Room Full-Length",
            values: { width: 1.75, height: 2.5, frameWidth: 0.14, frameDepth: 0.085, crest: true },
        },
        {
            name: "Arched State Portrait",
            values: { width: 1.0, height: 1.55, style: "arch", frameWidth: 0.095 },
        },
        {
            name: "Framed Historical Document",
            values: {
                width: 0.85,
                height: 1.05,
                style: "bevelled",
                frameWidth: 0.06,
                frameDepth: 0.04,
                hasMat: true,
                matWidth: 0.075,
                hasGlass: true,
                frameFinish: "wood.walnut",
                canvasFinish: "paint.cream",
            },
        },
        {
            name: "Modern Gallery",
            values: {
                width: 1.4,
                height: 1.0,
                style: "shadowbox",
                frameWidth: 0.045,
                frameDepth: 0.07,
                hasMat: true,
                matWidth: 0.08,
                hasPlaque: false,
                frameFinish: "paint.black",
                trimFinish: "metal.chrome",
            },
        },
    ],
    nodes: [
        // =====================================================================
        // 1. OUTER FRAME (extruded along +Z from z = 0 to z = fd)
        // =====================================================================
        { id: "outerShape", type: "curve.arch", output: false, width: "=width", height: "=height", rise: "=archRise", segments: 32 },
        { id: "innerOpening", type: "curve.arch", output: false, width: "=innerW", height: "=innerH", rise: "=innerRise", segments: 32 },
        { id: "innerPlaced", type: "curve.transform", output: false, curve: "@innerOpening", offset: [0, "=fw"] },
        {
            id: "frameBody",
            type: "mesh.extrude",
            outline: "@outerShape",
            holes: ["@innerPlaced"],
            height: "=fd",
            bevel: "=min(fw * 0.14, fd * 0.22, 0.014)",
            bevelSegments: 2,
            smoothAngle: 35,
            rotate: [-90, 0, 0],
            at: [0, 0, "=fd"],
            region: "frame",
        },

        // Stepped inner gilt fillet / rabbet lip
        { id: "filletOuter", type: "curve.arch", output: false, width: "=innerW + 0.022", height: "=innerH + 0.022", rise: "=innerRise", segments: 32 },
        { id: "filletOuterPlaced", type: "curve.transform", output: false, curve: "@filletOuter", offset: [0, "=fw - 0.011"] },
        {
            id: "innerFillet",
            type: "mesh.extrude",
            outline: "@filletOuterPlaced",
            holes: ["@innerPlaced"],
            height: "=fd * 0.72",
            bevel: 0.004,
            bevelSegments: 2,
            rotate: [-90, 0, 0],
            at: [0, 0, "=fd * 0.72"],
            region: "trim",
        },

        // Ornate stepped outer molding & corner blocks + top crest
        {
            id: "ornateCornerBlocks",
            type: "mesh.box",
            when: "=style == 'ornate'",
            repeat: 4,
            size: ["=fw * 0.96", "=fw * 0.96", "=fd * 0.28"],
            radius: 0.008,
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (width / 2 - fw / 2)",
                "=index < 2 ? fw / 2 : height - fw / 2",
                "=fd + fd * 0.08",
            ],
            region: "trim",
        },
        {
            id: "ornateCrest",
            type: "mesh.box",
            when: "=style == 'ornate' && crest",
            size: ["=min(width * 0.36, 0.42)", "=fw * 0.72", "=fd * 0.42"],
            radius: 0.012,
            at: [0, "=height + fw * 0.26", "=fd * 0.78"],
            region: "trim",
        },
        {
            id: "ornateCrestFinial",
            type: "mesh.sphere",
            when: "=style == 'ornate' && crest",
            radius: "=fw * 0.24",
            segments: 12,
            at: [0, "=height + fw * 0.62", "=fd * 0.78"],
            region: "trim",
        },

        // =====================================================================
        // 2. OPTIONAL MAT BOARD
        // =====================================================================
        { id: "artShape", type: "curve.arch", output: false, width: "=artW", height: "=artH", rise: "=artRise", segments: 32 },
        { id: "artPlaced", type: "curve.transform", output: false, curve: "@artShape", offset: [0, "=fw + mw"] },
        {
            id: "matBoard",
            type: "mesh.extrude",
            when: "=hasMat",
            outline: "@innerPlaced",
            holes: ["@artPlaced"],
            height: 0.012,
            bevel: 0.002,
            bevelSegments: 1,
            rotate: [-90, 0, 0],
            at: [0, 0, "=matZ"],
            region: "mat",
        },

        // =====================================================================
        // 3. RECESSED ARTWORK SURFACE (`canvas` REGION) & BACKING
        // =====================================================================
        {
            id: "artworkSurface",
            type: "mesh.extrude",
            outline: "@artPlaced",
            height: 0.016,
            rotate: [-90, 0, 0],
            at: [0, 0, "=artZ"],
            region: "canvas",
        },
        {
            id: "backingBoard",
            type: "mesh.extrude",
            outline: "@innerPlaced",
            height: 0.018,
            rotate: [-90, 0, 0],
            at: [0, 0, 0.02],
            region: "backing",
        },

        // =====================================================================
        // 4. OPTIONAL PROTECTIVE GLASS & BRASS NAMEPLATE
        // =====================================================================
        {
            id: "glassPane",
            type: "mesh.extrude",
            when: "=hasGlass",
            outline: "@innerPlaced",
            height: 0.005,
            rotate: [-90, 0, 0],
            at: [0, 0, "=fd * 0.68"],
            region: "glass",
        },
        {
            id: "nameplate",
            type: "mesh.box",
            when: "=hasPlaque",
            size: ["=min(width * 0.34, 0.24)", "=min(fw * 0.48, 0.042)", 0.008],
            radius: 0.002,
            at: [0, "=fw * 0.5", "=fd + 0.003"],
            region: "plaque",
        },
    ],
    limits: { maxSize: 4.5, minSize: 0.25, maxTriangles: 40000 },
};

export default paintingDef;
