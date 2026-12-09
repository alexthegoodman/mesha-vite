import type { ObjectDef } from "../mesha_object";

/**
 * Articulated laptop computer facing +Z: clamshell base with rubber feet, side ports,
 * individual keycaps, trackpad, cylindrical hinge, and a tilting lid (0° closed to 150° open)
 * with a real 4-sided bezel around a recessed glowing display and glass pane.
 */
const laptop: ObjectDef = {
    id: "household.laptop",
    name: "Laptop",
    category: "Household",
    tags: ["laptop", "notebook", "computer", "ultrabook", "workstation", "electronics", "office"],
    description: "Articulated clamshell laptop with individual keycaps, trackpad, side ports, and recessed display.",
    featured: ["style", "width", "depth", "openAngle", "webcam", "bodyFinish", "glowFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Hinge" },
        { id: "details", label: "Fittings" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "ultrabook", options: ["ultrabook", "workstation", "retro"], optionLabels: ["Ultrabook", "Workstation", "Retro clamshell"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.34, min: 0.26, max: 0.42, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.23, min: 0.18, max: 0.30, unit: "m", group: "size" },
        { id: "openAngle", label: "Lid angle", type: "number", default: 112, min: 0, max: 150, unit: "°", group: "layout", description: "0° is closed clamshell; 112° is open for typing." },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.007, min: 0.002, max: 0.015, unit: "m", group: "size" },
        { id: "webcam", label: "Webcam", type: "bool", default: true, group: "details" },
        { id: "ports", label: "Side ports & vents", type: "bool", default: true, group: "details" },
        { id: "bodyFinish", label: "Chassis", type: "material", default: "metal.aluminum", materials: ["metal", "paint", "plastic", "composite"], group: "materials" },
        { id: "bezelFinish", label: "Display bezel", type: "material", default: "plastic.black", materials: ["plastic", "paint", "metal", "composite"], group: "materials" },
        { id: "keycapFinish", label: "Keycaps", type: "material", default: "plastic.black", materials: ["plastic", "paint", "composite"], group: "materials" },
        { id: "accentFinish", label: "Hinge & accents", type: "material", default: "metal.gunmetal", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "glowFinish", label: "Screen & backlight", type: "material", default: "glow.cyan", materials: ["glow"], group: "materials" },
        { id: "glassFinish", label: "Display glass", type: "material", default: "glass.windowTinted", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.windowGreen", "glass.clear"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 31, group: "materials", variation: 0 },
    ],
    derived: {
        isRetro: "=style == 'retro'",
        isWork: "=style == 'workstation'",
        footH: 0.003,
        baseH: "=isRetro ? 0.024 : (isWork ? 0.018 : 0.011)",
        baseYc: "=footH + baseH / 2",
        baseTopY: "=footH + baseH",
        lidT: "=isRetro ? 0.012 : (isWork ? 0.008 : 0.0055)",
        bezelSide: "=isRetro ? 0.016 : 0.007",
        bezelTop: "=isRetro ? 0.018 : 0.010",
        bezelBot: "=isRetro ? 0.022 : 0.016",
        bezelD: 0.003,
        hingeZ: "=-depth / 2 + 0.009",
        hingeY: "=baseTopY + bezelD / 2 + 0.003",
        lidH: "=depth - 0.010",
        scrW: "=width - bezelSide * 2",
        scrH: "=lidH - bezelTop - bezelBot",
        scrYc: "=bezelBot + scrH / 2",
        lidRot: "=90 - openAngle",
        lidRad: "=rad(lidRot)",
        cosL: "=cos(lidRad)",
        sinL: "=sin(lidRad)",
        // Keyboard & trackpad layout on base deck
        kbW: "=width - 0.036",
        kbD: "=depth * 0.44",
        kbZ: "=-depth * 0.14",
        keyPitchX: "=kbW / 14",
        keyPitchZ: "=kbD / 5",
        tpW: "=clamp(width * 0.34, 0.085, 0.135)",
        tpD: "=depth * 0.26",
        tpZ: "=depth * 0.27",
    },
    rules: [
        { check: "=scrW > 0.18 && scrH > 0.11", message: "Laptop dimensions are too small for the display bezel." },
        { check: "=openAngle >= 0 && openAngle <= 150", message: "Lid angle must be between 0° and 150°." },
    ],
    regions: {
        body: { label: "Chassis", material: "=bodyFinish" },
        bezel: { label: "Display bezel", material: "=bezelFinish" },
        keycap: { label: "Keycaps", material: "=keycapFinish" },
        accent: { label: "Hinge & accents", material: "=accentFinish" },
        dark: { label: "Rubber & recesses", material: "rubber.black" },
        metal: { label: "Ports & contacts", material: "metal.chrome" },
        glow: { label: "Screen & LEDs", material: "=glowFinish" },
        glass: { label: "Display glass", material: "=glassFinish" },
    },
    presets: [
        { name: "Aluminum ultrabook", values: {} },
        {
            name: "Dark workstation",
            values: {
                style: "workstation", width: 0.38, depth: 0.26, openAngle: 118, rounding: 0.005,
                bodyFinish: "paint.black", bezelFinish: "plastic.black", keycapFinish: "composite.slate",
                accentFinish: "paint.signal", glowFinish: "glow.magenta", glassFinish: "glass.windowBronze",
            },
        },
        {
            name: "Retro 90s beige",
            values: {
                style: "retro", width: 0.32, depth: 0.25, openAngle: 105, rounding: 0.009,
                bodyFinish: "paint.cream", bezelFinish: "paint.cream", keycapFinish: "plastic.grey",
                accentFinish: "plastic.grey", glowFinish: "glow.green", glassFinish: "glass.windowTinted",
            },
        },
        {
            name: "Closed travel",
            values: {
                style: "ultrabook", width: 0.32, depth: 0.22, openAngle: 0,
                bodyFinish: "metal.titanium", accentFinish: "metal.black",
            },
        },
    ],
    nodes: [
        // --- Base deck & rubber feet ---
        { id: "feet", type: "mesh.cylinder", repeat: 4, radius: 0.008, height: "=footH", at: ["=(index % 2 == 0 ? -1 : 1) * (width / 2 - 0.025)", 0, "=(index < 2 ? -1 : 1) * (depth / 2 - 0.025)"], region: "dark" },
        { id: "baseDeck", type: "mesh.box", size: ["=width", "=baseH", "=depth"], radius: "=min(rounding, baseH * 0.42)", at: [0, "=baseYc", 0], region: "body" },
        { id: "kbWell", type: "mesh.box", size: ["=kbW + 0.008", 0.002, "=kbD + 0.008"], radius: 0.001, at: [0, "=baseTopY + 0.0005", "=kbZ"], region: "dark" },
        {
            id: "keycaps", type: "mesh.box", repeat: 70,
            keep: "=floor(index / 14) != 4 || (index % 14) < 4 || (index % 14) > 8",
            size: ["=keyPitchX * 0.80", 0.003, "=keyPitchZ * 0.78"], radius: 0.0008,
            at: ["=(index % 14 - 6.5) * keyPitchX", "=baseTopY + 0.0022", "=kbZ + (floor(index / 14) - 2) * keyPitchZ"],
            region: "keycap",
        },
        { id: "spacebar", type: "mesh.box", size: ["=keyPitchX * 4.8", 0.003, "=keyPitchZ * 0.78"], radius: 0.0008, at: ["=-keyPitchX * 0.5", "=baseTopY + 0.0022", "=kbZ + 2 * keyPitchZ"], region: "keycap" },
        { id: "trackpad", type: "mesh.box", size: ["=tpW", 0.0016, "=tpD"], radius: 0.003, at: [0, "=baseTopY + 0.0004", "=tpZ"], region: "accent" },
        { id: "retroButtons", type: "mesh.box", when: "=isRetro", repeat: 2, size: ["=tpW * 0.46", 0.0025, 0.014], radius: 0.001, at: ["=(index == 0 ? -1 : 1) * tpW * 0.25", "=baseTopY + 0.001", "=tpZ + tpD / 2 + 0.010"], region: "keycap" },

        // --- Side ports & rear vents ---
        { id: "leftPorts", type: "mesh.box", when: "=ports", repeat: 3, size: [0.004, 0.004, 0.012], radius: 0.001, at: ["=-width / 2 + 0.001", "=baseYc", "=-depth * 0.22 + index * 0.024"], region: "metal" },
        { id: "rightPorts", type: "mesh.box", when: "=ports", repeat: 2, size: [0.004, 0.004, 0.012], radius: 0.001, at: ["=width / 2 - 0.001", "=baseYc", "=-depth * 0.20 + index * 0.026"], region: "metal" },
        { id: "rearVents", type: "mesh.box", when: "=ports && isWork", repeat: 8, size: [0.006, "=baseH * 0.45", 0.004], radius: 0.001, at: ["=(index - 3.5) * 0.016", "=baseYc", "=-depth / 2 + 0.001"], region: "dark" },

        // --- Hinge barrel ---
        { id: "hingeBarrel", type: "mesh.cylinder", radius: "=lidT * 0.72", height: "=width * 0.68", bevel: 0.001, rotate: [0, 0, 90], at: ["=width * 0.34", "=hingeY", "=hingeZ"], region: "accent" },

        // --- Articulated lid, 4-sided bezel, recessed screen & glass ---
        { id: "lidBack", type: "mesh.box", size: ["=width", "=lidH", "=lidT"], radius: "=min(rounding, lidT * 0.4)", rotate: ["=lidRot", 0, 0], at: [0, "=hingeY + (lidH / 2) * cosL - (-lidT / 2 - bezelD / 2) * sinL", "=hingeZ + (lidH / 2) * sinL + (-lidT / 2 - bezelD / 2) * cosL"], region: "body" },
        { id: "lidLogo", type: "mesh.cylinder", radius: 0.014, height: 0.0015, rotate: ["=90 + lidRot", 0, 0], at: [0, "=hingeY + (lidH * 0.54) * cosL - (-lidT - bezelD / 2 - 0.0005) * sinL", "=hingeZ + (lidH * 0.54) * sinL + (-lidT - bezelD / 2 - 0.0005) * cosL"], region: "accent" },
        { id: "lidBezelTop", type: "mesh.box", size: ["=width", "=bezelTop", "=bezelD"], radius: 0.001, rotate: ["=lidRot", 0, 0], at: [0, "=hingeY + (lidH - bezelTop / 2) * cosL", "=hingeZ + (lidH - bezelTop / 2) * sinL"], region: "bezel" },
        { id: "lidBezelBot", type: "mesh.box", size: ["=width", "=bezelBot", "=bezelD"], radius: 0.001, rotate: ["=lidRot", 0, 0], at: [0, "=hingeY + (bezelBot / 2) * cosL", "=hingeZ + (bezelBot / 2) * sinL"], region: "bezel" },
        { id: "lidBezelSides", type: "mesh.box", repeat: 2, size: ["=bezelSide", "=scrH", "=bezelD"], radius: 0.001, rotate: ["=lidRot", 0, 0], at: ["=(index == 0 ? -1 : 1) * (width / 2 - bezelSide / 2)", "=hingeY + scrYc * cosL", "=hingeZ + scrYc * sinL"], region: "bezel" },
        { id: "screenGlow", type: "mesh.box", size: ["=scrW", "=scrH", 0.002], radius: 0, rotate: ["=lidRot", 0, 0], at: [0, "=hingeY + scrYc * cosL - (-0.002) * sinL", "=hingeZ + scrYc * sinL + (-0.002) * cosL"], region: "glow" },
        { id: "screenGlass", type: "mesh.box", size: ["=scrW", "=scrH", 0.0015], radius: 0, rotate: ["=lidRot", 0, 0], at: [0, "=hingeY + scrYc * cosL - 0.0005 * sinL", "=hingeZ + scrYc * sinL + 0.0005 * cosL"], region: "glass" },
        { id: "webcam", type: "mesh.cylinder", when: "=webcam", radius: 0.0028, height: 0.002, rotate: ["=90 + lidRot", 0, 0], at: [0, "=hingeY + (lidH - bezelTop * 0.5) * cosL - (bezelD / 2) * sinL", "=hingeZ + (lidH - bezelTop * 0.5) * sinL + (bezelD / 2) * cosL"], region: "glass" },
    ],
    limits: { maxSize: 0.65, minSize: 0.18, maxTriangles: 60000 },
};

export default laptop;
