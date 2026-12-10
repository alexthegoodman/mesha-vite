import type { ObjectDef } from "../mesha_object";

// The Resolute Desk: the historic double-pedestal partners desk built from the oak timbers of
// HMS Resolute (1880) and used in the Oval Office.
//
// Orientation:
// - Front (+Z): Visitor-facing side with the hinged modesty panel bearing the carved Presidential
//   Seal medallion, flanked by panelled pedestal fronts.
// - Rear (-Z): President-facing side with a real hollow kneehole, working center lap drawer, and
//   twin pedestals with working graduated drawers and brass pulls.
// - Upright along +Y, centered on X = 0, resting cleanly on y = 0.

export const resoluteDeskDef: ObjectDef = {
    id: "furniture.resolute_desk",
    name: "Resolute Desk",
    category: "Furniture",
    tags: [
        "resolute desk", "desk", "oval office", "white house", "president", "partners desk",
        "executive desk", "oak", "presidential seal", "furniture", "office",
    ],
    description: "The Resolute Desk: a double-pedestal oak partners desk with a hinged Presidential Seal modesty panel, tooled writing inlay, working lap and pedestal drawers, and stepped plinth base.",
    featured: ["width", "depth", "height", "drawersPerSide", "open", "panelOpen", "woodFinish", "inlayFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Drawers & panel" },
        { id: "details", label: "Details" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "width", label: "Width", type: "number", default: 1.83, min: 1.45, max: 2.3, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 1.22, min: 0.92, max: 1.55, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 0.79, min: 0.7, max: 0.9, unit: "m", group: "size" },
        { id: "pedestalWidth", label: "Pedestal width", type: "number", default: 0.48, min: 0.36, max: "=width * 0.34", unit: "m", group: "size" },
        // --- Drawers & panel ---
        { id: "drawersPerSide", label: "Drawers per pedestal", type: "int", default: 3, min: 2, max: 4, group: "layout" },
        { id: "open", label: "Open drawers", type: "number", default: 0, min: 0, max: 1, group: "layout", variation: 0.3, description: "Slides the pedestal drawers and center lap drawer out toward the chair (-Z)." },
        { id: "sealPanel", label: "Presidential Seal panel", type: "bool", default: true, group: "layout" },
        { id: "panelOpen", label: "Modesty panel open", type: "number", default: 0, min: 0, max: 85, unit: "deg", group: "layout", visibleIf: "=sealPanel", variation: 0.2 },
        // --- Details ---
        { id: "basePlinth", label: "Stepped plinth base", type: "bool", default: true, group: "details", description: "The 5 cm base added to raise kneehole clearance." },
        { id: "inlay", label: "Writing inlay", type: "bool", default: true, group: "details" },
        { id: "carving", label: "Carved molding & brackets", type: "bool", default: true, group: "details" },
        // --- Materials ---
        { id: "woodFinish", label: "Timber", type: "material", default: "wood.oak", materials: ["wood"], group: "materials" },
        { id: "inlayFinish", label: "Writing inlay", type: "material", default: "fabric.olive", materials: ["fabric", "paint"], group: "materials", visibleIf: "=inlay" },
        { id: "hardwareFinish", label: "Brass & seal trim", type: "material", default: "metal.brass", materials: ["metal"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 1880, group: "materials", variation: 0 },
    ],
    derived: {
        W2: "=width / 2",
        D2: "=depth / 2",
        plinthH: "=basePlinth ? 0.052 : 0.025",
        topT: 0.056,
        apronH: 0.13,
        pedW: "=pedestalWidth",
        pedD: "=depth - 0.08",
        pedX: "=W2 - pedW / 2 - 0.03",
        kneeW: "=width - 2 * pedW - 0.06",
        kneeH: "=height - topT - apronH",
        pedBodyH: "=height - topT - plinthH",
        drawerAreaH: "=pedBodyH - apronH - 0.04",
        drawerH: "=drawerAreaH / drawersPerSide - 0.018",
        drawerW: "=pedW - 0.07",
        drawerD: "=pedD * 0.46",
        slideMax: "=min(0.32, drawerD * 0.72)",
        panelW: "=kneeW - 0.02",
        panelH: "=kneeH - plinthH - 0.03",
        panelZ: "=pedD / 2 - 0.05",
    },
    rules: [
        { check: "=kneeW >= 0.56", message: "Kneehole is too narrow: widen the desk or narrow the pedestals." },
        { check: "=drawerH >= 0.08", message: "Too many drawers for this desk height." },
    ],
    regions: {
        wood: { label: "Oak timber", material: "=woodFinish" },
        trim: { label: "Carved molding", material: "=woodFinish" },
        inlay: { label: "Writing inlay", material: "=inlayFinish" },
        hardware: { label: "Brass hardware", material: "=hardwareFinish" },
        sealGold: { label: "Presidential seal", material: "metal.gold" },
    },
    presets: [
        { name: "Historic HMS Resolute Oak", values: {} },
        {
            name: "Walnut & Navy Inlay",
            values: { woodFinish: "wood.walnut", inlayFinish: "fabric.navy", hardwareFinish: "metal.brass" },
        },
        {
            name: "Drawers & Seal Panel Open",
            values: { open: 0.7, panelOpen: 48 },
        },
        {
            name: "Ebonized & Gold",
            values: { woodFinish: "wood.ebony", inlayFinish: "fabric.charcoal", hardwareFinish: "metal.gold" },
        },
    ],
    nodes: [
        // =====================================================================
        // 1. DESKTOP & TOOLED WRITING INLAY
        // =====================================================================
        {
            id: "desktopSlab",
            type: "mesh.box",
            size: ["=width", "=topT", "=depth"],
            radius: 0.012,
            segments: 3,
            at: [0, "=height - topT / 2", 0],
            region: "wood",
        },
        {
            id: "topMolding",
            type: "mesh.box",
            when: "=carving",
            size: ["=width - 0.04", 0.024, "=depth - 0.04"],
            radius: 0.008,
            at: [0, "=height - topT - 0.01", 0],
            region: "trim",
        },
        {
            id: "writingInlay",
            type: "mesh.box",
            when: "=inlay",
            size: ["=width - 0.24", 0.006, "=depth - 0.22"],
            radius: 0.003,
            at: [0, "=height - 0.001", 0],
            region: "inlay",
        },

        // =====================================================================
        // 2. STEPPED PLINTH BASES (LEFT & RIGHT PEDESTALS)
        // =====================================================================
        {
            id: "pedPlinths",
            type: "mesh.box",
            repeat: 2,
            size: ["=pedW + 0.04", "=plinthH", "=pedD + 0.04"],
            radius: 0.008,
            at: ["=index == 0 ? -pedX : pedX", "=plinthH / 2", 0],
            region: "trim",
        },

        // =====================================================================
        // 3. TWIN HOLLOW PEDESTAL CARCASSES (built from walls, not solid blocks)
        // =====================================================================
        // Outer & inner side walls of both pedestals (4 walls total)
        {
            id: "pedSideWalls",
            type: "mesh.box",
            repeat: 4,
            size: [0.032, "=pedBodyH", "=pedD"],
            radius: 0.004,
            at: [
                "=index == 0 ? -pedX - pedW / 2 + 0.016 : index == 1 ? -pedX + pedW / 2 - 0.016 : index == 2 ? pedX - pedW / 2 + 0.016 : pedX + pedW / 2 - 0.016",
                "=plinthH + pedBodyH / 2",
                0,
            ],
            region: "wood",
        },
        // Center divider inside each pedestal (separates -Z working drawers from +Z visitor panels)
        {
            id: "pedMidDivider",
            type: "mesh.box",
            repeat: 2,
            size: ["=pedW - 0.064", "=pedBodyH", 0.025],
            at: ["=index == 0 ? -pedX : pedX", "=plinthH + pedBodyH / 2", 0],
            region: "wood",
        },
        // Pedestal top & bottom decks
        {
            id: "pedDecks",
            type: "mesh.box",
            repeat: 4,
            size: ["=pedW - 0.04", 0.026, "=pedD - 0.02"],
            at: [
                "=index < 2 ? -pedX : pedX",
                "=(index % 2) == 0 ? plinthH + 0.013 : height - topT - 0.013",
                0,
            ],
            region: "wood",
        },
        // Visitor-side (+Z) carved pedestal fronts (molded panels)
        {
            id: "visitorPedPanels",
            type: "mesh.box",
            repeat: 2,
            size: ["=pedW - 0.06", "=pedBodyH - 0.05", 0.032],
            radius: 0.006,
            at: ["=index == 0 ? -pedX : pedX", "=plinthH + pedBodyH / 2", "=pedD / 2 - 0.016"],
            region: "wood",
        },
        // Decorative carved pilasters on +Z and -Z corners of pedestals
        {
            id: "carvedPilasters",
            type: "mesh.box",
            when: "=carving",
            repeat: 8,
            size: [0.048, "=pedBodyH - 0.02", 0.024],
            radius: 0.006,
            at: [
                "=(index % 4) == 0 ? -pedX - pedW / 2 + 0.024 : (index % 4) == 1 ? -pedX + pedW / 2 - 0.024 : (index % 4) == 2 ? pedX - pedW / 2 + 0.024 : pedX + pedW / 2 - 0.024",
                "=plinthH + pedBodyH / 2",
                "=index < 4 ? pedD / 2 + 0.006 : -pedD / 2 - 0.006",
            ],
            region: "trim",
        },

        // =====================================================================
        // 4. WORKING PEDESTAL DRAWERS (-Z PRESIDENT SIDE, SLIDE OUT TOWARD -Z)
        // =====================================================================
        // Reusable hollow drawer unit (face + 2 sides + back + bottom + brass handle)
        {
            id: "drwFace",
            type: "mesh.box",
            output: false,
            size: ["=drawerW", "=drawerH", 0.026],
            radius: 0.005,
            at: [0, "=drawerH / 2", 0],
            region: "wood",
        },
        {
            id: "drwBottom",
            type: "mesh.box",
            output: false,
            size: ["=drawerW - 0.024", 0.014, "=drawerD"],
            at: [0, 0.012, "=drawerD / 2"],
            region: "wood",
        },
        {
            id: "drwSides",
            type: "mesh.box",
            output: false,
            repeat: 2,
            size: [0.016, "=drawerH - 0.02", "=drawerD"],
            at: ["=(index == 0 ? -1 : 1) * (drawerW / 2 - 0.014)", "=drawerH / 2", "=drawerD / 2"],
            region: "wood",
        },
        {
            id: "drwBack",
            type: "mesh.box",
            output: false,
            size: ["=drawerW - 0.024", "=drawerH - 0.02", 0.016],
            at: [0, "=drawerH / 2", "=drawerD - 0.008"],
            region: "wood",
        },
        {
            id: "drwPullBackplate",
            type: "mesh.box",
            output: false,
            size: [0.09, 0.028, 0.008],
            radius: 0.003,
            at: [0, "=drawerH / 2", -0.015],
            region: "hardware",
        },
        {
            id: "drwPullBar",
            type: "mesh.cylinder",
            output: false,
            radius: 0.007,
            height: 0.07,
            segments: 10,
            rotate: [0, 0, 90],
            at: [0.035, "=drawerH / 2", -0.026],
            region: "hardware",
        },
        {
            id: "drawerUnit",
            type: "geo.join",
            output: false,
            meshes: ["@drwFace", "@drwBottom", "@drwSides", "@drwBack", "@drwPullBackplate", "@drwPullBar"],
        },
        // Left pedestal drawers
        {
            id: "leftDrawers",
            type: "geo.transform",
            repeat: "=drawersPerSide",
            mesh: "@drawerUnit",
            at: [
                "=-pedX",
                "=plinthH + 0.03 + index * (drawerAreaH / drawersPerSide)",
                "=-pedD / 2 - open * slideMax * (0.4 + 0.6 * (index / max(1, drawersPerSide - 1)))",
            ],
        },
        // Right pedestal drawers
        {
            id: "rightDrawers",
            type: "geo.transform",
            repeat: "=drawersPerSide",
            mesh: "@drawerUnit",
            at: [
                "=pedX",
                "=plinthH + 0.03 + index * (drawerAreaH / drawersPerSide)",
                "=-pedD / 2 - open * slideMax * (0.4 + 0.6 * (index / max(1, drawersPerSide - 1)))",
            ],
        },

        // =====================================================================
        // 5. CENTER APRON & WORKING LAP DRAWER (-Z SIDE)
        // =====================================================================
        {
            id: "centerApronFrame",
            type: "mesh.box",
            size: ["=kneeW + 0.04", "=apronH", "=pedD"],
            radius: 0.006,
            at: [0, "=height - topT - apronH / 2", 0],
            region: "wood",
        },
        {
            id: "lapDrawerFace",
            type: "mesh.box",
            size: ["=kneeW - 0.06", "=apronH - 0.03", 0.026],
            radius: 0.005,
            at: [0, "=height - topT - apronH / 2", "=-pedD / 2 - 0.01 - open * slideMax * 0.85"],
            region: "wood",
        },
        {
            id: "lapDrawerPull",
            type: "mesh.box",
            size: [0.11, 0.024, 0.018],
            radius: 0.004,
            at: [0, "=height - topT - apronH / 2", "=-pedD / 2 - 0.028 - open * slideMax * 0.85"],
            region: "hardware",
        },

        // =====================================================================
        // 6. HINGED PRESIDENTIAL SEAL MODESTY PANEL (+Z VISITOR SIDE)
        // =====================================================================
        {
            id: "modestyBoard",
            type: "mesh.box",
            output: false,
            size: ["=panelW", "=panelH", 0.036],
            radius: 0.006,
            at: ["=panelW / 2", "=panelH / 2", 0],
            region: "wood",
        },
        {
            id: "modestyFrame",
            type: "mesh.box",
            output: false,
            size: ["=panelW - 0.14", "=panelH - 0.14", 0.048],
            radius: 0.005,
            at: ["=panelW / 2", "=panelH / 2", 0.006],
            region: "trim",
        },
        // Carved Presidential Seal Medallion (centered on the modesty panel +Z face)
        {
            id: "sealRim",
            type: "mesh.cylinder",
            output: false,
            radius: "=min(panelW, panelH) * 0.34",
            height: 0.022,
            segments: 32,
            rotate: [90, 0, 0],
            at: ["=panelW / 2", "=panelH / 2", 0.03],
            region: "hardware",
        },
        {
            id: "sealDisc",
            type: "mesh.cylinder",
            output: false,
            radius: "=min(panelW, panelH) * 0.29",
            height: 0.026,
            segments: 32,
            rotate: [90, 0, 0],
            at: ["=panelW / 2", "=panelH / 2", 0.034],
            region: "wood",
        },
        {
            id: "sealEagle",
            type: "mesh.box",
            output: false,
            size: ["=min(panelW, panelH) * 0.36", "=min(panelW, panelH) * 0.22", 0.018],
            radius: 0.006,
            at: ["=panelW / 2", "=panelH / 2", 0.048],
            region: "sealGold",
        },
        {
            id: "sealShield",
            type: "mesh.box",
            output: false,
            size: ["=min(panelW, panelH) * 0.14", "=min(panelW, panelH) * 0.18", 0.022],
            radius: 0.006,
            at: ["=panelW / 2", "=panelH / 2 - 0.01", 0.052],
            region: "hardware",
        },
        {
            id: "modestyUnit",
            type: "geo.join",
            output: false,
            meshes: ["@modestyBoard", "@modestyFrame", "@sealRim", "@sealDisc", "@sealEagle", "@sealShield"],
        },
        {
            id: "modestyPanelPlaced",
            type: "geo.transform",
            when: "=sealPanel",
            mesh: "@modestyUnit",
            rotate: [0, "=-panelOpen", 0],
            at: ["=-panelW / 2", "=plinthH + 0.015", "=panelZ"],
        },
    ],
    limits: { maxSize: 3.5, minSize: 0.5, maxTriangles: 45000 },
};

export default resoluteDeskDef;
