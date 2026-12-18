import type { ObjectDef } from "../mesha_object";

/**
 * Workshop toolbox facing +Z, centered on X = 0 and Z = 0, resting on y = 0:
 * classic steel toolbox, portable drawer tool chest, carpenter's open tote, and rugged polymer case.
 */
const toolbox: ObjectDef = {
    id: "mechanical.toolbox",
    name: "Toolbox",
    category: "Mechanical",
    tags: ["toolbox", "tool chest", "tool tote", "storage", "workshop", "case"],
    description: "Classic steel toolbox, portable drawer chest, open carpenter's tote, or rugged polymer case with hollow interior, hinged lid, and latches.",
    featured: ["style", "width", "height", "depth", "lidOpen", "drawers", "drawerOpen", "bodyFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Compartments" },
        { id: "details", label: "Hardware & Articulation" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        {
            id: "style", label: "Style", type: "enum", default: "cantilever",
            options: ["cantilever", "chest", "tote", "polymer"],
            optionLabels: ["Steel toolbox", "Portable tool chest", "Carpenter's tote", "Polymer case"],
            group: "layout",
        },
        { id: "width", label: "Width", type: "number", default: 0.46, min: 0.30, max: 0.64, unit: "m", decimals: 3, group: "size" },
        { id: "height", label: "Height", type: "number", default: 0.22, min: 0.13, max: 0.38, unit: "m", decimals: 3, group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.22, min: 0.15, max: 0.30, unit: "m", decimals: 3, group: "size" },
        { id: "wallThickness", label: "Wall thickness", type: "number", default: 0.005, min: 0.003, max: 0.012, unit: "m", decimals: 3, group: "size" },
        { id: "lidOpen", label: "Lid open", type: "number", default: 0, min: 0, max: 110, unit: "°", group: "details", visibleIf: "=style != 'tote'" },
        { id: "drawers", label: "Front drawers", type: "int", default: 2, min: 1, max: 3, group: "layout", visibleIf: "=style == 'chest'" },
        { id: "drawerOpen", label: "Top drawer open", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=style == 'chest'" },
        { id: "hasTray", label: "Interior tray", type: "bool", default: true, group: "layout", visibleIf: "=style != 'tote'" },
        { id: "latches", label: "Front latches", type: "int", default: 2, min: 1, max: 2, group: "details", visibleIf: "=style != 'tote'" },
        { id: "cornerGuards", label: "Corner bumpers", type: "bool", default: true, group: "details" },
        { id: "bodyFinish", label: "Body", type: "material", default: "paint.terracotta", materials: ["paint", "metal", "plastic", "wood"], group: "materials" },
        { id: "trimFinish", label: "Latches & trim", type: "material", default: "metal.chrome", materials: ["metal", "plastic", "rubber"], group: "materials" },
        { id: "interiorFinish", label: "Interior & tray", type: "material", default: "paint.black", materials: ["paint", "metal", "plastic", "wood"], group: "materials" },
        { id: "handleFinish", label: "Handle", type: "material", default: "metal.steel", materials: ["metal", "rubber", "wood", "plastic"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 505, group: "materials", variation: 0 },
    ],
    derived: {
        isSteel: "=style == 'cantilever'",
        isChest: "=style == 'chest'",
        isTote: "=style == 'tote'",
        isPoly: "=style == 'polymer'",
        W: "=width",
        H: "=isChest ? max(height, 0.24) : height",
        D: "=depth",
        T: "=isTote ? max(wallThickness, 0.008) : wallThickness",
        footH: 0.005,
        // Split between base box and hinged lid
        lidH: "=isTote ? 0 : (isPoly ? clamp(H * 0.28, 0.036, 0.07) : clamp(H * 0.26, 0.04, 0.08))",
        bodyH: "=isTote ? H * 0.62 : H - footH - lidH",
        bodyY0: "=footH",
        bodyY1: "=footH + bodyH",
        inW: "=W - T * 2",
        inD: "=D - T * 2",
        // Chest drawer bay vs upper till
        tillH: "=isChest ? clamp(bodyH * 0.34, 0.055, 0.095) : bodyH",
        bayH: "=isChest ? bodyH - tillH : 0",
        tillY0: "=bodyY0 + bayH",
        drwGap: 0.004,
        drwH: "=isChest ? (bayH - T * 2 - drwGap * (drawers - 1)) / drawers : 0.03",
        drwSlide: "=drawerOpen * clamp(inD * 0.65, 0.08, 0.16)",
        // Lid hinge around [0, bodyY1, -D / 2]
        hingeY: "=bodyY1",
        hingeZ: "=-D / 2",
        lidRot: "=-lidOpen",
        lidRad: "=rad(lidRot)",
        cosL: "=cos(lidRad)",
        sinL: "=sin(lidRad)",
        // Top handle dimensions
        handleSpan: "=min(W * 0.36, 0.16)",
        handleRise: 0.032,
        toteHandleY: "=footH + H - 0.016",
    },
    rules: [
        { check: "=inW >= 0.22 && inD >= 0.12", message: "Toolbox interior is too small for the wall thickness." },
        { check: "=!isChest || drwH >= 0.032", message: "Too many drawers for the tool chest height." },
    ],
    regions: {
        body: { label: "Body", material: "=bodyFinish" },
        trim: { label: "Latches & trim", material: "=trimFinish" },
        interior: { label: "Interior & tray", material: "=interiorFinish" },
        handle: { label: "Handle", material: "=handleFinish" },
        dark: { label: "Feet & bumpers", material: "rubber.black" },
    },
    presets: [
        { name: "Classic red steel toolbox", values: {} },
        { name: "Mechanic's 2-drawer chest", values: { style: "chest", width: 0.50, height: 0.30, depth: 0.24, drawers: 2, drawerOpen: 0.45, lidOpen: 35, bodyFinish: "paint.terracotta", trimFinish: "metal.chrome" } },
        { name: "Oak carpenter's tote", values: { style: "tote", width: 0.48, height: 0.24, depth: 0.22, wallThickness: 0.010, bodyFinish: "wood.oak", interiorFinish: "wood.oak", handleFinish: "wood.ash", trimFinish: "metal.brass", cornerGuards: false } },
        { name: "Rugged black polymer case", values: { style: "polymer", width: 0.44, height: 0.17, depth: 0.26, bodyFinish: "plastic.black", trimFinish: "plastic.red", handleFinish: "rubber.black", interiorFinish: "plastic.grey" } },
        { name: "Wasteland rusted tool chest", values: { style: "chest", width: 0.48, height: 0.28, drawers: 3, lidOpen: 18, drawerOpen: 0.25, bodyFinish: "metal.rustRed", trimFinish: "metal.rust", interiorFinish: "metal.black", handleFinish: "metal.rust" } },
    ],
    nodes: [
        // ===== Base Feet =====
        {
            id: "baseFeet", type: "mesh.box", repeat: 4,
            size: [0.028, "=footH", 0.028], radius: 0.002,
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.024)",
                "=footH / 2",
                "=(index < 2 ? -1 : 1) * (D / 2 - 0.024)",
            ],
            region: "dark",
        },

        // ===== Hollow Lower Body Walls =====
        {
            id: "floorPanel", type: "mesh.box",
            size: ["=W", "=T", "=D"], radius: 0.002,
            at: [0, "=bodyY0 + T / 2", 0],
            region: "body",
        },
        {
            id: "backWall", type: "mesh.box",
            size: ["=W", "=bodyH", "=T"], radius: 0.002,
            at: [0, "=bodyY0 + bodyH / 2", "=-D / 2 + T / 2"],
            region: "body",
        },
        {
            id: "leftWall", type: "mesh.box",
            size: ["=T", "=bodyH", "=D"], radius: 0.002,
            at: ["=-W / 2 + T / 2", "=bodyY0 + bodyH / 2", 0],
            region: "body",
        },
        {
            id: "rightWall", type: "mesh.box",
            size: ["=T", "=bodyH", "=D"], radius: 0.002,
            at: ["=W / 2 - T / 2", "=bodyY0 + bodyH / 2", 0],
            region: "body",
        },
        // Front wall (full height for cantilever/tote/polymer; upper till apron only for chest)
        {
            id: "frontWall", type: "mesh.box",
            size: ["=W", "=tillH", "=T"], radius: 0.002,
            at: [0, "=tillY0 + tillH / 2", "=D / 2 - T / 2"],
            region: "body",
        },
        // Intermediate floor under the upper till for Chest
        {
            id: "tillFloor", type: "mesh.box", when: "=isChest",
            size: ["=inW", "=T", "=inD"], radius: 0.001,
            at: [0, "=tillY0 + T / 2", 0],
            region: "interior",
        },

        // ===== Chest Front Drawers (bottom-up stack; top drawer slides by drwSlide) =====
        {
            id: "chestDrawerFace", type: "mesh.box", when: "=isChest", repeat: "=drawers",
            size: ["=inW - 0.004", "=drwH", "=T * 1.4"], radius: 0.002,
            at: [
                0,
                "=bodyY0 + T + drwH / 2 + index * (drwH + drwGap)",
                "=D / 2 - T * 0.5 + (index == drawers - 1 ? drwSlide : 0)",
            ],
            region: "body",
        },
        {
            id: "chestDrawerTray", type: "mesh.box", when: "=isChest", repeat: "=drawers",
            size: ["=inW - 0.012", "=drwH * 0.72", "=inD * 0.86"], radius: 0.001,
            at: [
                0,
                "=bodyY0 + T + drwH * 0.40 + index * (drwH + drwGap)",
                "=(index == drawers - 1 ? drwSlide : 0) - 0.004",
            ],
            region: "interior",
        },
        {
            id: "chestDrawerPull", type: "mesh.box", when: "=isChest", repeat: "=drawers",
            size: ["=min(inW * 0.48, 0.18)", 0.008, 0.012], radius: 0.002,
            at: [
                0,
                "=bodyY0 + T + drwH / 2 + index * (drwH + drwGap)",
                "=D / 2 + 0.006 + (index == drawers - 1 ? drwSlide : 0)",
            ],
            region: "trim",
        },

        // ===== Polymer Case Vertical Ribs =====
        {
            id: "polyRibs", type: "mesh.box", when: "=isPoly", repeat: 4,
            size: [0.012, "=bodyH * 0.82", "=D + 0.006"], radius: 0.003,
            at: ["=(index - 1.5) * (W * 0.24)", "=bodyY0 + bodyH * 0.48", 0],
            region: "body",
        },

        // ===== Corner Bumpers =====
        {
            id: "cornerBumpers", type: "mesh.box", when: "=cornerGuards", repeat: 4,
            size: [0.022, 0.024, 0.022], radius: 0.004,
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.007)",
                "=bodyY0 + 0.012",
                "=(index < 2 ? -1 : 1) * (D / 2 - 0.007)",
            ],
            region: "dark",
        },

        // ===== Interior Removable Tray (Cantilever, Chest, Polymer) =====
        {
            id: "trayFloor", type: "mesh.box", when: "=hasTray && !isTote",
            size: ["=inW - 0.008", 0.003, "=inD * 0.48"], radius: 0.001,
            at: [0, "=bodyY1 - 0.032", "=-inD * 0.24"],
            region: "interior",
        },
        {
            id: "trayRimFront", type: "mesh.box", when: "=hasTray && !isTote",
            size: ["=inW - 0.008", 0.024, 0.003], radius: 0.001,
            at: [0, "=bodyY1 - 0.020", "=-0.002"],
            region: "interior",
        },

        // ===== Carpenter's Tote End Gables & Dowel Handle =====
        {
            id: "toteGables", type: "mesh.box", when: "=isTote", repeat: 2,
            size: ["=T", "=H - bodyH", "=D * 0.48"], radius: 0.003,
            at: ["=(index * 2 - 1) * (W / 2 - T / 2)", "=bodyY1 + (H - bodyH) / 2 - 0.004", 0],
            region: "body",
        },
        {
            id: "toteDivider", type: "mesh.box", when: "=isTote",
            size: ["=inW", "=bodyH * 0.65", "=T * 0.8"], radius: 0.001,
            at: [0, "=bodyY0 + bodyH * 0.35", 0],
            region: "interior",
        },
        {
            id: "toteHandleBar", type: "mesh.cylinder", when: "=isTote",
            radius: 0.013, height: "=W + 0.006", segments: 18, bevel: 0.003,
            rotate: [0, 0, -90], at: ["=-(W + 0.006) / 2", "=toteHandleY", 0],
            region: "handle",
        },

        // ===== Hinged Lid (pivots around [0, hingeY, hingeZ]) =====
        {
            id: "lidTop", type: "mesh.box", when: "=!isTote",
            size: ["=W", "=T * 1.4", "=D"], radius: "=isPoly ? 0.006 : 0.004",
            rotate: ["=lidRot", 0, 0],
            at: [0, "=hingeY + (lidH - T * 0.7) * cosL - (D / 2) * sinL", "=hingeZ + (lidH - T * 0.7) * sinL + (D / 2) * cosL"],
            region: "body",
        },
        {
            id: "lidFrontSkirt", type: "mesh.box", when: "=!isTote",
            size: ["=W", "=lidH", "=T"], radius: 0.002,
            rotate: ["=lidRot", 0, 0],
            at: [0, "=hingeY + (lidH / 2) * cosL - (D - T / 2) * sinL", "=hingeZ + (lidH / 2) * sinL + (D - T / 2) * cosL"],
            region: "body",
        },
        {
            id: "lidBackSkirt", type: "mesh.box", when: "=!isTote",
            size: ["=W", "=lidH", "=T"], radius: 0.002,
            rotate: ["=lidRot", 0, 0],
            at: [0, "=hingeY + (lidH / 2) * cosL - (T / 2) * sinL", "=hingeZ + (lidH / 2) * sinL + (T / 2) * cosL"],
            region: "body",
        },
        {
            id: "lidSideSkirts", type: "mesh.box", when: "=!isTote", repeat: 2,
            size: ["=T", "=lidH", "=D"], radius: 0.002,
            rotate: ["=lidRot", 0, 0],
            at: ["=(index * 2 - 1) * (W / 2 - T / 2)", "=hingeY + (lidH / 2) * cosL - (D / 2) * sinL", "=hingeZ + (lidH / 2) * sinL + (D / 2) * cosL"],
            region: "body",
        },
        // Top Carrying Handle on Lid
        {
            id: "lidHandleGrip", type: "mesh.cylinder", when: "=!isTote",
            radius: 0.0085, height: "=handleSpan", segments: 16, bevel: 0.003,
            rotate: ["=lidRot", 0, -90],
            at: ["=-handleSpan / 2", "=hingeY + (lidH + handleRise) * cosL - (D / 2) * sinL", "=hingeZ + (lidH + handleRise) * sinL + (D / 2) * cosL"],
            region: "handle",
        },
        {
            id: "lidHandlePosts", type: "mesh.box", when: "=!isTote", repeat: 2,
            size: [0.012, "=handleRise", 0.014], radius: 0.003,
            rotate: ["=lidRot", 0, 0],
            at: ["=(index * 2 - 1) * (handleSpan * 0.44)", "=hingeY + (lidH + handleRise / 2) * cosL - (D / 2) * sinL", "=hingeZ + (lidH + handleRise / 2) * sinL + (D / 2) * cosL"],
            region: "trim",
        },

        // ===== Hinges & Front Draw Latches =====
        {
            id: "rearHinges", type: "mesh.cylinder", when: "=!isTote", repeat: 2,
            radius: 0.005, height: 0.036, segments: 12,
            rotate: [0, 0, -90],
            at: ["=(index * 2 - 1) * (W * 0.28) - 0.018", "=hingeY", "=hingeZ"],
            region: "trim",
        },
        {
            id: "frontLatches", type: "mesh.box", when: "=!isTote", repeat: "=latches",
            size: [0.032, 0.034, 0.010], radius: 0.002,
            at: [
                "=latches == 1 ? 0 : (index * 2 - 1) * (W * 0.28)",
                "=bodyY1 - 0.004",
                "=D / 2 + 0.005",
            ],
            region: "trim",
        },
    ],
    limits: { maxSize: 1.0, minSize: 0.08, maxTriangles: 25000 },
};

export default toolbox;
