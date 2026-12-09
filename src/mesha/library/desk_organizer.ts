import type { ObjectDef } from "../mesha_object";

/**
 * Multi-compartment desk organizer facing +Z: hollow pen cup stocked with pens,
 * front-notched sticky-note bay, and an optional sliding small-items drawer.
 */
const deskOrganizer: ObjectDef = {
    id: "household.desk_organizer",
    name: "Desk Organizer",
    category: "Household",
    tags: ["organizer", "desk", "caddy", "office", "stationery", "pen holder", "drawer", "tray"],
    description: "Multi-compartment desk organizer with hollow pen cup, sticky-note bay, pens, and sliding drawer.",
    featured: ["style", "width", "depth", "height", "drawerOpen", "stocked", "bodyFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Compartments" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "modular", options: ["modular", "caddy", "tray"], optionLabels: ["Modular + drawer", "Open caddy", "Low tray"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.24, min: 0.18, max: 0.34, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.14, min: 0.10, max: 0.20, unit: "m", group: "size" },
        { id: "height", label: "Cup height", type: "number", default: 0.115, min: 0.075, max: 0.155, unit: "m", group: "size" },
        { id: "drawerOpen", label: "Drawer open", type: "number", default: 0.2, min: 0, max: 1, group: "layout", visibleIf: "=style == 'modular'" },
        { id: "stocked", label: "Stocked with pens & notes", type: "bool", default: true, group: "layout" },
        { id: "bodyFinish", label: "Body", type: "material", default: "wood.walnut", materials: ["wood", "metal", "plastic", "paint", "composite"], group: "materials" },
        { id: "accentFinish", label: "Dividers & pull", type: "material", default: "metal.brass", materials: ["metal", "wood", "plastic", "paint"], group: "materials" },
        { id: "noteFinish", label: "Sticky notes", type: "material", default: "paint.cream", materials: ["paper", "paint"], group: "materials", visibleIf: "=stocked" },
        { id: "seed", label: "Seed", type: "seed", default: 53, group: "materials", variation: 0 },
    ],
    derived: {
        hasDrawer: "=style == 'modular'",
        isTray: "=style == 'tray'",
        wall: 0.007,
        footH: 0.003,
        baseT: 0.008,
        floorY: "=footH + baseT",
        cupW: "=width * 0.36",
        cupX: "=-width / 2 + cupW / 2",
        cupH: "=isTray ? min(height, 0.08) : height",
        bayW: "=width - cupW + wall",
        bayX: "=width / 2 - bayW / 2",
        noteH: "=isTray ? 0.028 : 0.044",
        drawerH: "=hasDrawer ? 0.036 : 0",
        noteFloorY: "=floorY + (hasDrawer ? drawerH + wall : 0)",
        drawerSlide: "=drawerOpen * (depth * 0.55)",
    },
    rules: [
        { check: "=width >= 0.16 && depth >= 0.09", message: "Organizer dimensions are too small." },
        { check: "=cupH >= 0.06", message: "Cup height must be at least 6 cm." },
    ],
    regions: {
        body: { label: "Body", material: "=bodyFinish" },
        accent: { label: "Dividers & pull", material: "=accentFinish" },
        notes: { label: "Sticky notes", material: "=noteFinish" },
        penA: { label: "Pen barrels", material: "paint.navy" },
        penB: { label: "Pencil & highlight", material: "paint.terracotta" },
        dark: { label: "Rubber feet", material: "rubber.black" },
    },
    presets: [
        { name: "Walnut & brass", values: {} },
        { name: "Matte black metal", values: { style: "modular", bodyFinish: "metal.black", accentFinish: "metal.steel", noteFinish: "paper.white", drawerOpen: 0.35 } },
        { name: "Minimalist oak caddy", values: { style: "caddy", width: 0.21, bodyFinish: "wood.oak", accentFinish: "metal.aluminum" } },
        { name: "Low white desk tray", values: { style: "tray", height: 0.075, bodyFinish: "plastic.white", accentFinish: "metal.chrome" } },
    ],
    nodes: [
        // Rubber feet & shared floor plate
        { id: "feet", type: "mesh.cylinder", repeat: 4, radius: 0.007, height: "=footH", at: ["=(index % 2 == 0 ? -1 : 1) * (width / 2 - 0.016)", 0, "=(index < 2 ? -1 : 1) * (depth / 2 - 0.016)"], region: "dark" },
        { id: "baseFloor", type: "mesh.box", size: ["=width", "=baseT", "=depth"], radius: 0.002, at: [0, "=footH + baseT / 2", 0], region: "body" },

        // Left compartment: hollow 4-walled pen cup
        { id: "cupLeft", type: "mesh.box", size: ["=wall", "=cupH", "=depth"], radius: 0.0015, at: ["=-width / 2 + wall / 2", "=floorY + cupH / 2", 0], region: "body" },
        { id: "cupDivider", type: "mesh.box", size: ["=wall", "=cupH", "=depth"], radius: 0.0015, at: ["=cupX + cupW / 2 - wall / 2", "=floorY + cupH / 2", 0], region: "body" },
        { id: "cupFrontBack", type: "mesh.box", repeat: 2, size: ["=cupW", "=cupH", "=wall"], radius: 0.0015, at: ["=cupX", "=floorY + cupH / 2", "=(index == 0 ? -1 : 1) * (depth / 2 - wall / 2)"], region: "body" },
        { id: "cupRim", type: "mesh.box", repeat: 2, size: ["=cupW + 0.002", 0.004, "=wall + 0.002"], radius: 0.001, at: ["=cupX", "=floorY + cupH", "=(index == 0 ? -1 : 1) * (depth / 2 - wall / 2)"], region: "accent" },

        // Right compartment: back, right wall, and low front lip (plus shelf over drawer)
        { id: "bayRight", type: "mesh.box", size: ["=wall", "=noteFloorY - floorY + noteH", "=depth"], radius: 0.0015, at: ["=width / 2 - wall / 2", "=floorY + (noteFloorY - floorY + noteH) / 2", 0], region: "body" },
        { id: "bayBack", type: "mesh.box", size: ["=bayW", "=noteFloorY - floorY + noteH", "=wall"], radius: 0.0015, at: ["=bayX", "=floorY + (noteFloorY - floorY + noteH) / 2", "=-depth / 2 + wall / 2"], region: "body" },
        { id: "bayFrontLip", type: "mesh.box", size: ["=bayW", "=noteH * 0.45", "=wall"], radius: 0.0015, at: ["=bayX", "=noteFloorY + noteH * 0.225", "=depth / 2 - wall / 2"], region: "body" },

        // Optional lower drawer bay & sliding drawer
        { id: "drawerShelf", type: "mesh.box", when: "=hasDrawer", size: ["=bayW - wall", "=wall", "=depth"], radius: 0.001, at: ["=bayX", "=floorY + drawerH + wall / 2", 0], region: "body" },
        { id: "drawerBox", type: "mesh.box", when: "=hasDrawer", size: ["=bayW - wall * 2.4", "=drawerH - 0.004", "=depth - wall * 1.5"], radius: 0.0015, at: ["=bayX", "=floorY + drawerH / 2", "=drawerSlide"], region: "body" },
        { id: "drawerPull", type: "mesh.box", when: "=hasDrawer", size: [0.036, 0.008, 0.008], radius: 0.002, at: ["=bayX", "=floorY + drawerH / 2", "=depth / 2 - wall * 0.5 + drawerSlide + 0.004"], region: "accent" },

        // Stocked items: sticky-note stack + angled pens in the hollow pen cup
        { id: "stickyNotes", type: "mesh.box", when: "=stocked", size: ["=bayW - wall * 3", "=noteH * 0.65", "=depth - wall * 3"], radius: 0.0005, at: ["=bayX", "=noteFloorY + noteH * 0.325", 0], region: "notes" },
        { id: "stockedPens", type: "mesh.cylinder", when: "=stocked", repeat: 3, radius: 0.0045, height: "=cupH + 0.042", bevel: 0.001, rotate: ["=(index - 1) * 8", 0, "=(index == 0 ? 10 : -8)"], at: ["=cupX + (index - 1) * 0.016", "=floorY + 0.002", "=(index - 1) * 0.012"], region: "penA" },
        { id: "stockedPencil", type: "mesh.cylinder", when: "=stocked", radius: 0.004, height: "=cupH + 0.052", bevel: 0.001, rotate: [-9, 0, 6], at: ["=cupX - 0.012", "=floorY + 0.002", 0.018], region: "penB" },
    ],
    limits: { maxSize: 0.60, minSize: 0.08, maxTriangles: 35000 },
};

export default deskOrganizer;
