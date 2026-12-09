import type { ObjectDef } from "../mesha_object";

/**
 * Office notebook / sketchpad facing +Z: spiral-bound, hardcover, or composition style
 * in closed or open pose on y = 0, with page block, bookmark ribbon, and elastic band.
 */
const notebook: ObjectDef = {
    id: "household.notebook",
    name: "Notebook",
    category: "Household",
    tags: ["notebook", "journal", "sketchpad", "office", "paper", "stationery"],
    description: "Spiral-bound or hardcover office notebook with page block, elastic band, and closed or open pose.",
    featured: ["style", "pose", "width", "height", "thickness", "coverFinish", "pageFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Pose" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Binding", type: "enum", default: "hardcover", options: ["hardcover", "spiral", "composition"], optionLabels: ["Hardcover", "Spiral bound", "Composition"], group: "layout" },
        { id: "pose", label: "Pose", type: "enum", default: "closed", options: ["closed", "open"], optionLabels: ["Closed", "Open flat"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.148, min: 0.10, max: 0.24, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 0.210, min: 0.14, max: 0.31, unit: "m", group: "size" },
        { id: "thickness", label: "Thickness", type: "number", default: 0.018, min: 0.008, max: 0.036, unit: "m", group: "size" },
        { id: "elasticBand", label: "Elastic band", type: "bool", default: true, group: "layout", visibleIf: "=style == 'hardcover' && pose == 'closed'" },
        { id: "ribbon", label: "Bookmark ribbon", type: "bool", default: true, group: "layout" },
        { id: "coverFinish", label: "Cover", type: "material", default: "leather.black", materials: ["leather", "cloth", "paint", "paper", "plastic"], group: "materials" },
        { id: "pageFinish", label: "Pages", type: "material", default: "paper.page", materials: ["paper"], group: "materials" },
        { id: "accentFinish", label: "Spiral & band", type: "material", default: "metal.chrome", materials: ["metal", "rubber", "cloth", "paint"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 27, group: "materials", variation: 0 },
    ],
    derived: {
        isOpen: "=pose == 'open'",
        isSpiral: "=style == 'spiral'",
        covT: "=style == 'composition' ? 0.0018 : 0.003",
        pageT: "=max(0.004, thickness - covT * 2)",
        spiralR: "=thickness * 0.58",
        baseY: "=isSpiral ? max(0, spiralR - covT) : ((style == 'hardcover' && elasticBand && !isOpen) ? 0.001 : 0)",
        ringCount: 16,
    },
    rules: [
        { check: "=width >= 0.09 && height >= 0.12", message: "Notebook dimensions are too small." },
        { check: "=thickness >= 0.007", message: "Notebook is too thin." },
    ],
    regions: {
        cover: { label: "Cover", material: "=coverFinish" },
        pages: { label: "Pages", material: "=pageFinish" },
        accent: { label: "Spiral & band", material: "=accentFinish" },
    },
    presets: [
        { name: "Black leather journal", values: {} },
        { name: "Open spiral sketchpad", values: { style: "spiral", pose: "open", width: 0.18, height: 0.24, coverFinish: "paper.kraft", accentFinish: "metal.black" } },
        { name: "Navy cloth notebook", values: { style: "hardcover", pose: "closed", coverFinish: "cloth.indigo", accentFinish: "cloth.red" } },
        { name: "Composition pad", values: { style: "composition", pose: "closed", thickness: 0.012, coverFinish: "paper.cardboard", accentFinish: "rubber.black" } },
    ],
    nodes: [
        // --- Closed pose ---
        { id: "botCover", type: "mesh.box", when: "=!isOpen", size: ["=width", "=covT", "=height"], radius: 0.001, at: [0, "=baseY + covT / 2", 0], region: "cover" },
        { id: "pageBlock", type: "mesh.box", when: "=!isOpen", size: ["=width - 0.006", "=pageT", "=height - 0.008"], radius: 0.0005, at: [0.002, "=baseY + covT + pageT / 2", 0], region: "pages" },
        { id: "topCover", type: "mesh.box", when: "=!isOpen", size: ["=width", "=covT", "=height"], radius: 0.001, at: [0, "=baseY + covT + pageT + covT / 2", 0], region: "cover" },
        { id: "spine", type: "mesh.box", when: "=!isOpen && !isSpiral", size: ["=covT * 1.4", "=thickness", "=height"], radius: 0.0015, at: ["=-width / 2", "=baseY + thickness / 2", 0], region: "cover" },
        { id: "band", type: "mesh.box", when: "=!isOpen && style == 'hardcover' && elasticBand", size: [0.009, "=thickness + 0.002", "=height + 0.002"], radius: 0.001, at: ["=width * 0.34", "=baseY + thickness / 2", 0], region: "accent" },
        { id: "closedRibbon", type: "mesh.box", when: "=!isOpen && ribbon", size: [0.008, 0.0015, 0.032], radius: 0.0004, at: ["=width * 0.14", "=baseY + covT + pageT * 0.45", "=height / 2 + 0.012"], region: "accent" },

        // --- Open pose (symmetric about X = 0) ---
        { id: "openCovers", type: "mesh.box", when: "=isOpen", repeat: 2, size: ["=width", "=covT", "=height"], radius: 0.001, at: ["=(index == 0 ? -1 : 1) * (width / 2 + 0.004)", "=baseY + covT / 2", 0], region: "cover" },
        { id: "openPages", type: "mesh.box", when: "=isOpen", repeat: 2, size: ["=width - 0.005", "=pageT / 2", "=height - 0.008"], radius: 0.0008, at: ["=(index == 0 ? -1 : 1) * (width / 2 + 0.002)", "=baseY + covT + pageT / 4", 0], region: "pages" },
        { id: "openSpine", type: "mesh.box", when: "=isOpen && !isSpiral", size: [0.010, "=covT", "=height"], radius: 0.001, at: [0, "=baseY + covT / 2", 0], region: "cover" },
        { id: "openRibbon", type: "mesh.box", when: "=isOpen && ribbon", size: [0.008, 0.0015, "=height * 0.56"], radius: 0.0004, at: [0.008, "=baseY + covT + pageT / 2 + 0.0008", "=height * 0.25"], region: "accent" },

        // --- Spiral wire rings ---
        {
            id: "spiralRings", type: "mesh.torus", when: "=isSpiral", repeat: "=ringCount",
            major: "=spiralR", minor: 0.0014, segments: 18, sides: 8,
            rotate: [0, 0, 90],
            at: ["=isOpen ? 0 : -width / 2", "=isOpen ? baseY + covT + pageT * 0.25 : baseY + thickness / 2", "=(t - 0.5) * (height - 0.024)"],
            region: "accent",
        },
    ],
    limits: { maxSize: 0.70, minSize: 0.08, maxTriangles: 35000 },
};

export default notebook;
