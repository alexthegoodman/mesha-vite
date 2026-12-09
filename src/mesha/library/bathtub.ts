import type { ObjectDef } from "../mesha_object";

/**
 * A bathtub centered on X = 0, Z = 0 with its long side facing +Z: hollow-walled contoured
 * basin, drain and overflow, optional bathwater, rim-mounted or freestanding floor-mounted
 * bath filler with handheld shower wand and animated water stream, optional bath caddy tray,
 * and freestanding, Victorian clawfoot, or built-in alcove styles.
 */
const bathtub: ObjectDef = {
    id: "household.bathtub",
    name: "Bathtub",
    category: "Household",
    tags: ["bathtub", "tub", "bath", "clawfoot", "alcove", "freestanding", "bathroom", "plumbing", "ceramic", "household"],
    description: "Freestanding, clawfoot, or alcove bathtub with hollow basin, drain, bathwater, faucet and handheld shower.",
    featured: ["style", "length", "width", "height", "waterLevel", "faucetOpen", "bathTray", "bodyFinish", "hardwareFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Faucet" },
        { id: "details", label: "Water & Accessories" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "freestanding", options: ["freestanding", "clawfoot", "alcove"], optionLabels: ["Freestanding soaking", "Victorian clawfoot", "Alcove built-in"], group: "layout" },
        { id: "length", label: "Length", type: "number", default: 1.65, min: 1.35, max: 1.95, unit: "m", group: "size" },
        { id: "width", label: "Width", type: "number", default: 0.78, min: 0.66, max: 0.96, unit: "m", group: "size" },
        { id: "height", label: "Rim height", type: "number", default: 0.58, min: 0.46, max: 0.72, unit: "m", group: "size" },
        { id: "faucetMount", label: "Faucet mount", type: "enum", default: "rim", options: ["rim", "floor"], optionLabels: ["Rim / deck mounted", "Floor standing filler"], group: "layout" },
        { id: "faucetOpen", label: "Faucet flow", type: "number", default: 0, min: 0, max: 1, group: "details", description: "Turns the handles and runs water from the spout." },
        { id: "waterLevel", label: "Bathwater", type: "number", default: 0.55, min: 0, max: 1, group: "details", description: "0 drains the tub dry." },
        { id: "bathTray", label: "Bath caddy tray", type: "bool", default: false, group: "details" },
        { id: "bodyFinish", label: "Tub body", type: "material", default: "ceramic.white", materials: ["ceramic", "paint", "stone.marble", "metal.copper", "metal.steel"], group: "materials" },
        { id: "hardwareFinish", label: "Faucet, drain & feet", type: "material", default: "metal.chrome", materials: ["metal.chrome", "metal.brass", "metal.black", "metal.copper", "metal.steel", "metal.rust"], group: "materials" },
        { id: "trayFinish", label: "Bath caddy", type: "material", default: "wood.walnut", materials: ["wood", "paint", "metal.brass", "metal.black"], group: "materials", visibleIf: "=bathTray" },
        { id: "waterFinish", label: "Bathwater", type: "material", default: "glass.clear", materials: ["glass.clear", "glass.green", "water.toxic"], group: "materials", visibleIf: "=waterLevel > 0.02 || faucetOpen > 0.1" },
    ],
    derived: {
        isFreestanding: "=style == 'freestanding'",
        isClawfoot: "=style == 'clawfoot'",
        isAlcove: "=style == 'alcove'",
        L: "=length",
        W: "=width",
        H: "=height",
        // Basin proportions
        wall: "=isAlcove ? 0.065 : 0.042",
        outerRx: "=L / 2",
        outerRz: "=W / 2",
        innerRx: "=outerRx - wall",
        innerRz: "=outerRz - wall",
        tubAspect: "=outerRx / outerRz",
        innerAspect: "=innerRx / innerRz",
        footH: "=isClawfoot ? 0.13 : 0",
        tubBaseY: "=footH",
        floorY: "=footH + 0.055",
        basinDepth: "=H - floorY",
        // Water level
        waterY: "=floorY + 0.025 + waterLevel * (basinDepth - 0.095)",
        waterRz: "=innerRz * (0.76 + waterLevel * 0.18)",
        // Drain & overflow at the right (+X) foot end
        drainX: "=innerRx * 0.62",
        overflowX: "=innerRx * 0.94",
        // Faucet placement (rim-mounted at foot end or floor-standing at rear center)
        isFloorFaucet: "=faucetMount == 'floor'",
        faucetX: "=isFloorFaucet ? 0 : (isAlcove ? L / 2 - 0.036 : innerRx + wall * 0.45)",
        faucetZ: "=isFloorFaucet ? -outerRz - 0.065 : 0",
        faucetBaseY: "=isFloorFaucet ? 0 : H",
        spoutTipX: "=isFloorFaucet ? 0 : faucetX - 0.12",
        spoutTipZ: "=isFloorFaucet ? -innerRz * 0.72 : 0",
        spoutTipY: "=H + 0.13",
        // Clawfoot leg positions
        clawX: "=outerRx * 0.56",
        clawZ: "=outerRz * 0.58",
        // Alcove skirt thickness
        skirtT: 0.035,
        deckT: 0.032,
    },
    rules: [
        { check: "=innerRx > 0.45 && innerRz > 0.22", message: "Bathtub dimensions are too narrow for the rim walls." },
        { check: "=basinDepth > 0.24", message: "Bathtub height is too low for the basin depth." },
    ],
    regions: {
        body: { label: "Tub body", material: "=bodyFinish" },
        hardware: { label: "Faucet, drain & feet", material: "=hardwareFinish" },
        tray: { label: "Bath caddy", material: "=trayFinish" },
        water: { label: "Bathwater", material: "=waterFinish" },
    },
    presets: [
        {
            name: "Modern freestanding",
            values: {
                style: "freestanding", length: 1.65, width: 0.78, height: 0.58, faucetMount: "floor",
                bodyFinish: "ceramic.white", hardwareFinish: "metal.chrome", waterFinish: "glass.clear",
            },
        },
        {
            name: "Victorian clawfoot",
            values: {
                style: "clawfoot", length: 1.70, width: 0.78, height: 0.62, faucetMount: "rim",
                bathTray: true, bodyFinish: "paint.cream", hardwareFinish: "metal.brass", trayFinish: "wood.walnut",
            },
        },
        {
            name: "Alcove built-in",
            values: {
                style: "alcove", length: 1.55, width: 0.76, height: 0.52, faucetMount: "rim",
                bodyFinish: "ceramic.white", hardwareFinish: "metal.chrome",
            },
        },
        {
            name: "Matte black spa",
            values: {
                style: "freestanding", length: 1.78, width: 0.84, height: 0.60, faucetMount: "floor",
                bathTray: true, bodyFinish: "paint.black", hardwareFinish: "metal.black", trayFinish: "wood.oak",
            },
        },
        {
            name: "Wasteland rusted",
            values: {
                style: "clawfoot", length: 1.60, width: 0.75, height: 0.58, faucetMount: "rim",
                bodyFinish: "ceramic.speckled", hardwareFinish: "metal.rust",
                waterFinish: "water.toxic", waterLevel: 0.20, faucetOpen: 0,
            },
        },
    ],
    nodes: [
        // ===== Freestanding & Clawfoot Hollow Sculpted Basin (lathed & stretched along X) =====
        {
            id: "tubProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                [0, "=tubBaseY"],
                ["=innerRz * 0.76", "=tubBaseY"],
                ["=outerRz * 0.84", "=tubBaseY + 0.04"],
                ["=outerRz * 0.96", "=tubBaseY + basinDepth * 0.45"],
                ["=outerRz", "=H - 0.04"],
                ["=outerRz + (isClawfoot ? 0.018 : 0)", "=H - 0.014"],
                ["=outerRz - wall * 0.35", "=H"],
                ["=innerRz + 0.004", "=H - 0.006"],
                ["=innerRz", "=H - 0.032"],
                ["=innerRz * 0.92", "=floorY + basinDepth * 0.42"],
                ["=innerRz * 0.78", "=floorY + 0.025"],
                [0, "=floorY"],
            ],
        },
        {
            id: "sculptedTub", type: "mesh.lathe", when: "=!isAlcove", region: "body",
            profile: "@tubProfile", segments: 64, smoothAngle: 60,
            scale: ["=tubAspect", 1, 1],
        },

        // ===== Alcove Built-In Tub (rectangular deck with elliptical cutout + hollow inner basin + skirt) =====
        {
            id: "alcoveDeckOuter", type: "curve.rect", output: false,
            width: "=L", height: "=W", radius: 0.016,
        },
        {
            id: "alcoveDeckHole", type: "curve.ellipse", output: false,
            rx: "=innerRx", ry: "=innerRz", segments: 64,
        },
        {
            id: "alcoveDeck", type: "mesh.extrude", when: "=isAlcove", region: "body",
            outline: "@alcoveDeckOuter", holes: ["@alcoveDeckHole"],
            height: "=deckT", bevel: 0.005, bevelSegments: 3,
            at: [0, "=H - deckT", 0],
        },
        {
            id: "alcoveInnerProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                [0, "=floorY - 0.025"],
                ["=innerRz * 0.82", "=floorY - 0.025"],
                ["=innerRz + 0.025", "=H - 0.02"],
                ["=innerRz", "=H - 0.012"],
                ["=innerRz * 0.92", "=floorY + basinDepth * 0.42"],
                ["=innerRz * 0.78", "=floorY + 0.025"],
                [0, "=floorY"],
            ],
        },
        {
            id: "alcoveInnerBasin", type: "mesh.lathe", when: "=isAlcove", region: "body",
            profile: "@alcoveInnerProfile", segments: 64, smoothAngle: 60,
            scale: ["=innerAspect", 1, 1],
        },
        // Alcove outer skirt walls (front +Z, back -Z, left -X, right +X)
        {
            id: "alcoveFrontBack", type: "mesh.box", repeat: 2, when: "=isAlcove", region: "body",
            size: ["=L", "=H - deckT", "=skirtT"], radius: 0.006,
            at: [0, "=(H - deckT) / 2", "=(index == 0 ? 1 : -1) * (W / 2 - skirtT / 2)"],
        },
        {
            id: "alcoveSides", type: "mesh.box", repeat: 2, when: "=isAlcove", region: "body",
            size: ["=skirtT", "=H - deckT", "=W - skirtT * 2"], radius: 0.006,
            at: ["=(index == 0 ? -1 : 1) * (L / 2 - skirtT / 2)", "=(H - deckT) / 2", 0],
        },

        // ===== Victorian Clawfoot Legs =====
        {
            id: "clawPads", type: "mesh.cylinder", repeat: 4, when: "=isClawfoot", region: "hardware",
            radius: 0.030, height: 0.022, bevel: 0.005, segments: 20,
            at: ["=(index % 2 == 0 ? -1 : 1) * clawX", 0, "=(index < 2 ? -1 : 1) * clawZ"],
        },
        {
            id: "clawLegs", type: "mesh.sweep", repeat: 4, when: "=isClawfoot", region: "hardware",
            radius: 0.022, sides: 16, taper: 1.35,
            path: [
                ["=(index % 2 == 0 ? -1 : 1) * clawX", 0.018, "=(index < 2 ? -1 : 1) * clawZ"],
                ["=(index % 2 == 0 ? -1 : 1) * (clawX + 0.015)", "=footH * 0.55", "=(index < 2 ? -1 : 1) * (clawZ + 0.012)"],
                ["=(index % 2 == 0 ? -1 : 1) * (clawX - 0.010)", "=footH + 0.045", "=(index < 2 ? -1 : 1) * (clawZ - 0.010)"],
            ],
        },

        // ===== Drain, Overflow & Bathwater =====
        {
            id: "drainRing", type: "mesh.cylinder", region: "hardware",
            radius: 0.032, height: 0.005, bevel: 0.002, segments: 24,
            at: ["=drainX", "=floorY + 0.0025", 0],
        },
        {
            id: "drainPlug", type: "mesh.cylinder", region: "hardware",
            radius: 0.022, height: 0.007, bevel: 0.002, segments: 24,
            at: ["=drainX", "=floorY + 0.007", 0],
        },
        {
            id: "overflowPlate", type: "mesh.cylinder", region: "hardware",
            radius: 0.022, height: 0.008, bevel: 0.003, segments: 24,
            rotate: [0, 0, 82],
            at: ["=overflowX", "=H - 0.09", 0],
        },
        {
            id: "bathWater", type: "mesh.cylinder", when: "=waterLevel > 0.02", region: "water",
            radius: "=waterRz", height: 0.006, segments: 64,
            scale: ["=innerAspect", 1, 1],
            at: [0, "=waterY - 0.003", 0],
        },

        // ===== Faucet & Handheld Shower =====
        // Floor-standing riser column
        {
            id: "floorColumnBase", type: "mesh.cylinder", when: "=isFloorFaucet", region: "hardware",
            radius: 0.048, height: 0.022, bevel: 0.005, segments: 28,
            at: ["=faucetX", 0.011, "=faucetZ"],
        },
        {
            id: "floorColumn", type: "mesh.cylinder", when: "=isFloorFaucet", region: "hardware",
            radius: 0.018, height: "=H + 0.12", bevel: 0.003, segments: 24,
            at: ["=faucetX", "=(H + 0.12) / 2", "=faucetZ"],
        },
        {
            id: "floorSpout", type: "mesh.sweep", when: "=isFloorFaucet", region: "hardware",
            radius: 0.013, sides: 18,
            path: [
                ["=faucetX", "=H + 0.11", "=faucetZ"],
                ["=faucetX", "=H + 0.20", "=faucetZ + 0.06"],
                ["=spoutTipX", "=spoutTipY", "=spoutTipZ"],
            ],
        },
        // Rim-mounted bath filler + hot/cold handles
        {
            id: "rimFillerBase", type: "mesh.box", when: "=!isFloorFaucet", region: "hardware",
            size: [0.042, 0.014, 0.22], radius: 0.006,
            at: ["=faucetX", "=H + 0.007", 0],
        },
        {
            id: "rimSpout", type: "mesh.sweep", when: "=!isFloorFaucet", region: "hardware",
            radius: 0.014, sides: 18,
            path: [
                ["=faucetX", "=H + 0.014", 0],
                ["=faucetX - 0.02", "=H + 0.14", 0],
                ["=spoutTipX", "=spoutTipY", "=spoutTipZ"],
            ],
        },
        {
            id: "rimHandleStems", type: "mesh.cylinder", repeat: 2, when: "=!isFloorFaucet", region: "hardware",
            radius: 0.016, height: 0.042, bevel: 0.003, segments: 20,
            at: ["=faucetX", "=H + 0.032", "=(index == 0 ? -1 : 1) * 0.075"],
        },
        {
            id: "rimHandleLevers", type: "mesh.box", repeat: 2, when: "=!isFloorFaucet", region: "hardware",
            size: [0.012, 0.009, 0.048], radius: 0.003,
            rotate: [0, "=(index == 0 ? -1 : 1) * faucetOpen * 45", 0],
            at: ["=faucetX", "=H + 0.052", "=(index == 0 ? -1 : 1) * 0.092"],
        },
        // Floor-standing single lever handle
        {
            id: "floorLever", type: "mesh.box", when: "=isFloorFaucet", region: "hardware",
            size: [0.012, 0.055, 0.012], radius: 0.003,
            rotate: [0, 0, "=-faucetOpen * 28"],
            at: ["=faucetX + 0.028", "=H + 0.06", "=faucetZ"],
        },
        // Handheld shower wand resting on cradle
        {
            id: "showerCradle", type: "mesh.cylinder", region: "hardware",
            radius: 0.011, height: 0.036, bevel: 0.002, segments: 16,
            rotate: [0, 0, 90],
            at: ["=isFloorFaucet ? faucetX - 0.032 : faucetX", "=isFloorFaucet ? H + 0.02 : H + 0.08", "=isFloorFaucet ? faucetZ : 0.115"],
        },
        {
            id: "showerWand", type: "mesh.cylinder", region: "hardware",
            radius: 0.014, height: 0.17, bevel: 0.004, segments: 20,
            rotate: [18, 0, 0],
            at: ["=isFloorFaucet ? faucetX - 0.048 : faucetX", "=isFloorFaucet ? H + 0.05 : H + 0.11", "=isFloorFaucet ? faucetZ : 0.12"],
        },

        // Water stream when faucet is open
        {
            id: "waterStream", type: "mesh.cylinder", when: "=faucetOpen > 0.1", region: "water",
            radius: "=0.005 + faucetOpen * 0.005", height: "=spoutTipY - max(floorY, waterY)", segments: 12,
            at: ["=spoutTipX", "=max(floorY, waterY) + (spoutTipY - max(floorY, waterY)) / 2", "=spoutTipZ"],
        },

        // ===== Optional Bath Caddy Tray =====
        {
            id: "caddyBoard", type: "mesh.box", when: "=bathTray", region: "tray",
            size: [0.22, 0.022, "=W + 0.06"], radius: 0.006,
            at: [0, "=H + 0.011", 0],
        },
        {
            id: "caddyStops", type: "mesh.box", repeat: 2, when: "=bathTray", region: "tray",
            size: [0.16, 0.016, 0.016], radius: 0.003,
            at: [0, "=H - 0.006", "=(index == 0 ? -1 : 1) * (innerRz - 0.018)"],
        },
    ],
};

export default bathtub;
