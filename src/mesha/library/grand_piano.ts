import type { ObjectDef } from "../mesha_object";

/**
 * Generates a 2D grand piano rim outline as expression-based [x, z] points.
 * +X is treble (curved bentside), -X is bass (straight spine), +Z is front (keyboard side), -Z is tail.
 * `inset` shrinks the contour inward (0 for outer rim, >0 for inner rim hole or harp plate).
 * `xShift` shifts X (e.g., `"hw"` to place the bass spine at local x = 0 for lid hinging).
 */
function pianoContourExpr(insetExpr: string, frontZExpr: string, xShiftExpr = "0"): [string, string][] {
    const pts: [string, string][] = [];
    const shift = xShiftExpr === "0" ? "" : ` + (${xShiftExpr})`;
    const ins = insetExpr;

    // 1. Front-left corner (bass cheek) -> back along straight bass spine (-X) to tail tangent
    pts.push([`=(-hw + ${ins})${shift}`, `=(${frontZExpr})`]);
    pts.push([`=(-hw + ${ins})${shift}`, `=zTailCenter`]);

    // 2. Rounded tail arc (180 deg -> 360 deg around (xTailCenter, zTailCenter))
    const tailSteps = 16;
    for (let i = 1; i <= tailSteps; i++) {
        const a = Math.PI + (i / tailSteps) * Math.PI;
        const ca = Math.cos(a).toFixed(6);
        const sa = Math.sin(a).toFixed(6);
        pts.push([
            `=(xTailCenter + (tailR - ${ins}) * (${ca}))${shift}`,
            `=zTailCenter + (tailR - ${ins}) * (${sa})`,
        ]);
    }

    // 3. Treble bentside S-curve from tail right tangent to treble cheek (+X)
    const bentSteps = 16;
    for (let i = 1; i <= bentSteps; i++) {
        const t = i / bentSteps;
        const s = (t * t * (3 - 2 * t)).toFixed(6);
        const tf = t.toFixed(6);
        pts.push([
            `=lerp(xTailCenter + tailR - ${ins}, hw - ${ins}, ${s})${shift}`,
            `=lerp(zTailCenter, zBentStart, ${tf})`,
        ]);
    }

    // 4. Straight treble cheek forward to front-right corner
    pts.push([`=(hw - ${ins})${shift}`, `=(${frontZExpr})`]);
    return pts;
}

const rimOuterPts = pianoContourExpr("0", "zCheek + 0.02");
const rimInnerPts = pianoContourExpr("rimThick", "zCheek - 0.04");
const harpPts = pianoContourExpr("rimThick + 0.012", "zCheek - 0.06");
const lidPts = pianoContourExpr("0", "zLidSplit", "hw");

/**
 * Grand piano facing +Z: hollow curved rim with soundboard, overstrung copper & steel strings,
 * pierced cast-iron harp plate, 88 individual keys, fallboard, articulated top lid with prop stick,
 * folding music desk, pedal lyre with 3 brass pedals, 3 legs with casters, and optional bench.
 */
const grandPiano: ObjectDef = {
    id: "household.grand_piano",
    name: "Grand Piano",
    category: "Household",
    tags: ["piano", "grand piano", "instrument", "music", "concert", "keyboard", "furniture"],
    description: "Concert or baby grand piano with hollow curved rim, pierced harp plate, overstrung strings, 88 keys, articulated lid and prop stick, pedal lyre, and optional bench.",
    featured: ["length", "width", "lidOpen", "fallboardOpen", "musicDesk", "legStyle", "includeBench", "bodyFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "articulation", label: "Lid, Keys & Desk" },
        { id: "build", label: "Hardware & Bench" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "width", label: "Width", type: "number", default: 1.54, min: 1.38, max: 1.72, unit: "m", group: "size" },
        { id: "length", label: "Length", type: "number", default: 2.05, min: 1.48, max: 2.75, unit: "m", group: "size" },
        { id: "rimHeight", label: "Rim depth", type: "number", default: 0.31, min: 0.26, max: 0.36, unit: "m", group: "size" },
        { id: "lidOpen", label: "Top lid angle", type: "number", default: 32, min: 0, max: 45, unit: "°", group: "articulation" },
        { id: "fallboardOpen", label: "Key cover open", type: "bool", default: true, group: "articulation" },
        { id: "musicDesk", label: "Music desk", type: "bool", default: true, group: "articulation" },
        { id: "sheetMusic", label: "Sheet music", type: "bool", default: true, group: "articulation", visibleIf: "=musicDesk && lidOpen > 12" },
        { id: "legStyle", label: "Leg style", type: "enum", default: "turned", options: ["turned", "tapered", "column"], optionLabels: ["Turned concert", "Modern tapered", "Fluted column"], group: "build" },
        { id: "casters", label: "Brass casters", type: "bool", default: true, group: "build" },
        { id: "includeBench", label: "Piano bench", type: "bool", default: true, group: "build" },
        { id: "benchStyle", label: "Bench top", type: "enum", default: "tufted", options: ["tufted", "flat"], optionLabels: ["Tufted cushion", "Smooth padded"], group: "build", visibleIf: "=includeBench" },
        { id: "benchDistance", label: "Bench distance", type: "number", default: 0.36, min: 0.22, max: 0.60, unit: "m", group: "build", visibleIf: "=includeBench" },
        { id: "bodyFinish", label: "Case finish", type: "material", default: "paint.black", materials: ["paint", "wood", "composite"], group: "materials" },
        { id: "soundboardFinish", label: "Soundboard", type: "material", default: "wood.ash", materials: ["wood"], group: "materials" },
        { id: "harpFinish", label: "Harp plate", type: "material", default: "metal.brass", materials: ["metal"], group: "materials" },
        { id: "hardwareFinish", label: "Pedals & hardware", type: "material", default: "metal.brass", materials: ["metal", "paint"], group: "materials" },
        { id: "benchFinish", label: "Bench upholstery", type: "material", default: "leather.black", materials: ["leather", "fabric"], group: "materials", visibleIf: "=includeBench" },
        { id: "seed", label: "Seed", type: "seed", default: 1, group: "materials", variation: 0 },
    ],
    derived: {
        hw: "=width / 2",
        hl: "=length / 2",
        zFront: "=hl",
        zBack: "=-hl",
        kbDepth: "=0.35",
        zCheek: "=zFront - kbDepth",
        rimThick: "=0.036",
        tailR: "=width * 0.28",
        xTailCenter: "=-hw + tailR",
        zTailCenter: "=zBack + tailR",
        zBentStart: "=zCheek - 0.14",
        zLidSplit: "=zCheek - 0.12",

        // Vertical datums (resting on y = 0)
        yKeybedBottom: "=0.635",
        keybedThick: "=0.045",
        yKeybedTop: "=yKeybedBottom + keybedThick",
        yRimBottom: "=yKeybedBottom + 0.010",
        yRimTop: "=yRimBottom + rimHeight",
        yKeyTop: "=yKeybedTop + 0.040",

        // Leg heights
        casterH: "=casters ? 0.044 : 0.012",
        yLegTopFront: "=yKeybedBottom - 0.024",
        yLegTopRear: "=yRimBottom - 0.024",
        legHFront: "=yLegTopFront - casterH",
        legHRear: "=yLegTopRear - casterH",
        xLegFront: "=hw - 0.13",
        zLegFront: "=zFront - 0.16",
        zLegRear: "=zTailCenter - tailR * 0.15",

        // Keyboard layout (88 keys: 52 white, 36 black)
        kbW: "=min(width - 0.22, 1.24)",
        cheekW: "=(width - kbW) / 2",
        wPitch: "=kbW / 52",
        wKeyL: "=0.145",
        zKeyFront: "=zFront - 0.026",

        // Lid & prop stick kinematics
        lidRad: "=rad(lidOpen)",
        lidThick: "=0.020",
        lidOpenActive: "=lidOpen > 2",
        deskUp: "=musicDesk && lidOpen > 12",
        xPropBase: "=hw - 0.055",
        yPropBase: "=yRimTop - 0.015",
        zPropBase: "=zCheek - 0.34",
        propReachLocal: "=width * 0.72",
        xPropTop: "=-hw + propReachLocal * cos(lidRad)",
        yPropTop: "=yRimTop + propReachLocal * sin(lidRad)",
        propDx: "=xPropTop - xPropBase",
        propDy: "=yPropTop - yPropBase",
        propLen: "=hypot(propDx, propDy)",
        propAngle: "=deg(atan2(-propDx, propDy))",

        // Pedal lyre
        zLyre: "=zFront - 0.16",
        yPedalBox: "=0.068",

        // Bench
        benchW: "=0.78",
        benchD: "=0.36",
        benchH: "=0.48",
        zBench: "=zFront + benchDistance + benchD / 2",
    },
    rules: [
        { check: "=length >= width * 0.92", message: "Grand piano length must be at least 92% of its width." },
        { check: "=rimHeight >= 0.24 && rimHeight <= 0.40", message: "Rim depth must be between 0.24 m and 0.40 m." },
    ],
    regions: {
        body: { label: "Case & lid", material: "=bodyFinish" },
        soundboard: { label: "Soundboard", material: "=soundboardFinish" },
        harp: { label: "Harp plate", material: "=harpFinish" },
        hardware: { label: "Pedals & hardware", material: "=hardwareFinish" },
        whiteKey: { label: "White keys", material: "plastic.white" },
        blackKey: { label: "Black keys", material: "plastic.black" },
        felt: { label: "Keybed felt", material: "paint.crimson" },
        steel: { label: "Treble strings & pins", material: "metal.steel" },
        copper: { label: "Bass strings", material: "metal.copper" },
        paper: { label: "Sheet music", material: "paper.page" },
        bench: { label: "Bench cushion", material: "=benchFinish" },
        dark: { label: "Casters & pads", material: "rubber.black" },
    },
    presets: [
        { name: "Concert grand (ebony)", values: {} },
        {
            name: "Full concert Steinway",
            values: {
                length: 2.74, width: 1.58, rimHeight: 0.34, lidOpen: 36,
                legStyle: "turned", bodyFinish: "paint.black", harpFinish: "metal.gold",
                hardwareFinish: "metal.brass", includeBench: true, benchStyle: "tufted",
            },
        },
        {
            name: "Baby grand (walnut)",
            values: {
                length: 1.55, width: 1.46, rimHeight: 0.28, lidOpen: 24,
                legStyle: "turned", bodyFinish: "wood.walnut", soundboardFinish: "wood.ash",
                harpFinish: "metal.bronze", hardwareFinish: "metal.brass", benchFinish: "leather.tan",
            },
        },
        {
            name: "Modern white lacquered",
            values: {
                length: 1.88, width: 1.50, rimHeight: 0.30, lidOpen: 28,
                legStyle: "tapered", bodyFinish: "paint.white", harpFinish: "metal.chrome",
                hardwareFinish: "metal.chrome", includeBench: true, benchStyle: "flat", benchFinish: "leather.black",
            },
        },
        {
            name: "Closed parlor grand",
            values: {
                length: 1.75, width: 1.48, lidOpen: 0, fallboardOpen: false,
                musicDesk: false, legStyle: "column", bodyFinish: "wood.cherry",
                harpFinish: "metal.brass", hardwareFinish: "metal.brass", includeBench: true,
            },
        },
    ],
    nodes: [
        // --- 2D Curves for Rim, Soundboard, Harp Plate, and Lid ---
        { id: "rimOuterCurve", type: "curve.points", points: rimOuterPts, closed: true },
        { id: "rimInnerCurve", type: "curve.points", points: rimInnerPts, closed: true },
        { id: "harpOuterCurve", type: "curve.points", points: harpPts, closed: true },
        { id: "lidCurve", type: "curve.points", points: lidPts, closed: true },

        // Soundholes in the cast-iron harp plate (kept strictly inside harpOuterCurve)
        { id: "hole1Base", type: "curve.circle", radius: "=min(width, length) * 0.048", segments: 24 },
        { id: "hole1", type: "curve.transform", curve: "@hole1Base", offset: ["=xTailCenter * 0.45", "=lerp(zTailCenter, zBentStart, 0.38)"] },
        { id: "hole2Base", type: "curve.circle", radius: "=min(width, length) * 0.055", segments: 24 },
        { id: "hole2", type: "curve.transform", curve: "@hole2Base", offset: ["=hw * 0.14", "=lerp(zTailCenter, zBentStart, 0.68)"] },
        { id: "hole3Base", type: "curve.circle", radius: "=min(width, length) * 0.042", segments: 24 },
        { id: "hole3", type: "curve.transform", curve: "@hole3Base", offset: ["=hw * 0.48", "=zCheek - 0.32"] },

        // --- Hollow Rim & Bottom Case ---
        {
            id: "rim", type: "mesh.extrude",
            outline: "@rimOuterCurve", holes: ["@rimInnerCurve"],
            height: "=rimHeight", bevel: 0.004, bevelSegments: 2,
            at: [0, "=yRimBottom", 0], region: "body",
        },
        {
            id: "soundboard", type: "mesh.extrude",
            outline: "@rimInnerCurve", height: 0.024, bevel: 0.001,
            at: [0, "=yRimBottom + 0.075", 0], region: "soundboard",
        },
        {
            id: "bottomRimLedge", type: "mesh.extrude",
            outline: "@rimOuterCurve", height: 0.032, bevel: 0.003,
            at: [0, "=yRimBottom", 0], region: "body",
        },
        {
            id: "soundboardRibs", type: "mesh.box", repeat: 5,
            size: ["=width * 0.42", 0.014, 0.022], radius: 0.002,
            rotate: [0, 28, 0],
            at: ["=lerp(xTailCenter * 0.3, hw * 0.25, index / 4)", "=yRimBottom + 0.105", "=lerp(zTailCenter + 0.15, zCheek - 0.35, index / 4)"],
            region: "soundboard",
        },

        // --- Cast-Iron Harp Plate, Pinblock, Tuning Pins & Overstrung Strings ---
        {
            id: "harpPlate", type: "mesh.extrude",
            outline: "@harpOuterCurve", holes: ["@hole1", "@hole2", "@hole3"],
            height: 0.016, bevel: 0.002, bevelSegments: 2,
            at: [0, "=yRimBottom + 0.128", 0], region: "harp",
        },
        {
            id: "pinblock", type: "mesh.box",
            size: ["=width - rimThick * 2 - 0.02", 0.032, 0.16], radius: 0.003,
            at: [0, "=yRimBottom + 0.132", "=zCheek - 0.08"], region: "soundboard",
        },
        {
            id: "tuningPins", type: "mesh.cylinder", repeat: 36,
            radius: 0.0035, height: 0.022, segments: 8,
            at: [
                "=lerp(-hw + 0.12, hw - 0.12, (index % 18) / 17)",
                "=yRimBottom + 0.146",
                "=zCheek - 0.055 - floor(index / 18) * 0.035",
            ],
            region: "steel",
        },
        // Treble strings (steel): start at pinblock (zCheek - 0.12) and extend toward -Z
        {
            id: "trebleStrings", type: "mesh.cylinder", repeat: 22,
            radius: 0.0014, height: "=lerp(length - 0.60, length * 0.48, index / 21)", segments: 6,
            rotate: [-90, "=lerp(-2, 10, index / 21)", 0],
            at: [
                "=lerp(-0.10, hw - 0.14, index / 21)",
                "=yRimBottom + 0.156",
                "=zCheek - 0.12",
            ],
            region: "steel",
        },
        // Overstrung bass strings (copper): start at bass pinblock and angle toward tail (+X, -Z)
        {
            id: "bassStrings", type: "mesh.cylinder", repeat: 10,
            radius: 0.0022, height: "=length - 0.64", segments: 6,
            rotate: [-90, -14, 0],
            at: [
                "=lerp(-hw + 0.14, -0.14, index / 9)",
                "=yRimBottom + 0.166",
                "=zCheek - 0.12",
            ],
            region: "copper",
        },

        // --- Keybed, Cheeks, Keyslip, 88 Keys & Fallboard ---
        {
            id: "keybed", type: "mesh.box",
            size: ["=width", "=keybedThick", "=kbDepth + 0.04"], radius: 0.004,
            at: [0, "=yKeybedBottom + keybedThick / 2", "=zFront - (kbDepth + 0.04) / 2"], region: "body",
        },
        {
            id: "cheeks", type: "mesh.box", repeat: 2,
            size: ["=cheekW", 0.105, "=kbDepth"], radius: 0.005,
            at: ["=(index == 0 ? -1 : 1) * (kbW / 2 + cheekW / 2)", "=yKeybedTop + 0.0525", "=zFront - kbDepth / 2"],
            region: "body",
        },
        {
            id: "keyslip", type: "mesh.box",
            size: ["=kbW", 0.038, 0.018], radius: 0.003,
            at: [0, "=yKeybedTop + 0.019", "=zFront - 0.009"], region: "body",
        },
        {
            id: "keyframe", type: "mesh.box",
            size: ["=kbW", 0.020, "=wKeyL + 0.02"], radius: 0.002,
            at: [0, "=yKeybedTop + 0.010", "=zKeyFront - wKeyL / 2"], region: "soundboard",
        },
        {
            id: "keyFelt", type: "mesh.box",
            size: ["=kbW", 0.008, 0.012], radius: 0.002,
            at: [0, "=yKeyTop + 0.002", "=zKeyFront - wKeyL - 0.002"], region: "felt",
        },
        // 52 White keys
        {
            id: "whiteKeys", type: "mesh.box", repeat: 52,
            size: ["=wPitch * 0.90", 0.020, "=wKeyL"], radius: 0.0015, segments: 1,
            at: ["=-kbW / 2 + (index + 0.5) * wPitch", "=yKeyTop - 0.010", "=zKeyFront - wKeyL / 2"],
            region: "whiteKey",
        },
        // 36 Black keys (88-key layout: A0..C8)
        {
            id: "blackKeys", type: "mesh.box", repeat: 51,
            keep: "=((index + 5) % 7) != 2 && ((index + 5) % 7) != 6",
            size: ["=wPitch * 0.56", 0.014, 0.092], radius: 0.0015, segments: 1,
            at: ["=-kbW / 2 + (index + 1) * wPitch", "=yKeyTop + 0.006", "=zKeyFront - wKeyL + 0.048"],
            region: "blackKey",
        },
        // Fallboard (key cover)
        {
            id: "fallboard", type: "mesh.box",
            size: ["=kbW - 0.004", 0.018, 0.175], radius: 0.004,
            rotate: ["=fallboardOpen ? -88 : 8", 0, 0],
            at: [
                0,
                "=fallboardOpen ? yKeybedTop + 0.115 : yKeyTop + 0.032",
                "=fallboardOpen ? zCheek + 0.045 : zKeyFront - wKeyL * 0.45",
            ],
            region: "body",
        },
        // Back rail behind keys / under fallboard
        {
            id: "fallboardBackRail", type: "mesh.box",
            size: ["=width - 0.004", 0.125, 0.08], radius: 0.004,
            at: [0, "=yKeybedTop + 0.0625", "=zCheek + 0.01"], region: "body",
        },

        // --- Folding Music Desk & Optional Sheet Music ---
        {
            id: "musicDeskBase", type: "mesh.box", when: "=musicDesk",
            size: ["=kbW * 0.72", 0.014, 0.045], radius: 0.003,
            at: [0, "=deskUp ? yRimTop + 0.015 : yRimBottom + 0.175", "=zCheek + 0.015"],
            region: "body",
        },
        {
            id: "musicDeskFrameTop", type: "mesh.box", when: "=deskUp",
            size: ["=kbW * 0.70", 0.022, 0.012], radius: 0.002,
            rotate: [-18, 0, 0],
            at: [0, "=yRimTop + 0.225", "=zCheek - 0.055"],
            region: "body",
        },
        {
            id: "musicDeskSlats", type: "mesh.box", when: "=deskUp", repeat: 9,
            size: [0.018, 0.21, 0.010], radius: 0.002,
            rotate: [-18, 0, 0],
            at: ["=(index - 4) * (kbW * 0.078)", "=yRimTop + 0.120", "=zCheek - 0.021"],
            region: "body",
        },
        {
            id: "sheetMusicPages", type: "mesh.box", when: "=deskUp && sheetMusic", repeat: 2,
            size: [0.21, 0.27, 0.006], radius: 0.001,
            rotate: [-18, "=(index == 0 ? 1 : -1) * 5", 0],
            at: ["=(index == 0 ? -1 : 1) * 0.108", "=yRimTop + 0.148", "=zCheek - 0.012"],
            region: "paper",
        },

        // --- Articulated Top Lid, Front Flap & Prop Stick ---
        {
            id: "lidMain", type: "mesh.extrude",
            outline: "@lidCurve", height: "=lidThick", bevel: 0.004, bevelSegments: 2,
            rotate: [0, 0, "=lidOpen"],
            at: ["=-hw", "=yRimTop", 0], region: "body",
        },
        // Hinged front lid flap: flat forward when closed, folded back onto main lid when open
        {
            id: "lidFlap", type: "mesh.box",
            size: ["=width", "=lidThick", "=zCheek + 0.03 - zLidSplit"], radius: 0.004,
            rotate: ["=lidOpenActive ? 180 : 0", 0, "=lidOpen"],
            at: [
                "=-hw + (hw) * cos(lidRad) - (lidOpenActive ? lidThick * 1.1 * sin(lidRad) : 0)",
                "=yRimTop + (hw) * sin(lidRad) + (lidOpenActive ? lidThick * 1.1 * cos(lidRad) : 0)",
                "=lidOpenActive ? zLidSplit - (zCheek + 0.03 - zLidSplit) / 2 : (zLidSplit + zCheek + 0.03) / 2",
            ],
            region: "body",
        },
        // Brass lid hinges along the bass spine (-X)
        {
            id: "lidHinges", type: "mesh.cylinder", repeat: 3,
            radius: 0.007, height: 0.048, segments: 12,
            rotate: [90, 0, 0],
            at: ["=-hw - 0.002", "=yRimTop + 0.008", "=lerp(zTailCenter + 0.15, zLidSplit - 0.18, index / 2)"],
            region: "hardware",
        },
        // Lid prop stick (meets underside of open lid at exact kinematic angle)
        {
            id: "lidPropStick", type: "mesh.cylinder", when: "=lidOpenActive",
            radius: 0.011, height: "=propLen", segments: 12, bevel: 0.003,
            rotate: [0, 0, "=propAngle"],
            at: ["=xPropBase", "=yPropBase", "=zPropBase"],
            region: "body",
        },
        {
            id: "lidPropTip", type: "mesh.cylinder", when: "=lidOpenActive",
            radius: 0.012, height: 0.025, segments: 12,
            rotate: [0, 0, "=propAngle"],
            at: ["=xPropBase", "=yPropBase", "=zPropBase"],
            region: "hardware",
        },

        // --- Three Legs, Mounting Blocks & Casters ---
        // Leg mounting blocks under keybed / tail
        {
            id: "frontLegBlocks", type: "mesh.box", repeat: 2,
            size: [0.14, 0.026, 0.14], radius: 0.004,
            at: ["=(index == 0 ? -1 : 1) * xLegFront", "=yKeybedBottom - 0.012", "=zLegFront"],
            region: "body",
        },
        {
            id: "rearLegBlock", type: "mesh.box",
            size: [0.14, 0.026, 0.14], radius: 0.004,
            at: ["=xTailCenter", "=yRimBottom - 0.012", "=zLegRear"],
            region: "body",
        },

        // Turned concert legs (lathe profile)
        {
            id: "frontLegsTurned", type: "mesh.lathe", when: "=legStyle == 'turned'", repeat: 2,
            profile: [
                [0, 0], [0.026, 0], [0.028, 0.04], [0.022, 0.06],
                [0.020, 0.12], [0.030, "=legHFront * 0.55"], [0.042, "=legHFront * 0.78"],
                [0.034, "=legHFront * 0.86"], [0.048, "=legHFront - 0.02"], [0.050, "=legHFront"], [0, "=legHFront"],
            ],
            segments: 20, fillet: 0.005,
            at: ["=(index == 0 ? -1 : 1) * xLegFront", "=casterH", "=zLegFront"],
            region: "body",
        },
        {
            id: "rearLegTurned", type: "mesh.lathe", when: "=legStyle == 'turned'",
            profile: [
                [0, 0], [0.026, 0], [0.028, 0.04], [0.022, 0.06],
                [0.020, 0.12], [0.030, "=legHRear * 0.55"], [0.042, "=legHRear * 0.78"],
                [0.034, "=legHRear * 0.86"], [0.048, "=legHRear - 0.02"], [0.050, "=legHRear"], [0, "=legHRear"],
            ],
            segments: 20, fillet: 0.005,
            at: ["=xTailCenter", "=casterH", "=zLegRear"],
            region: "body",
        },

        // Modern tapered square legs
        {
            id: "frontLegsTapered", type: "mesh.cone", when: "=legStyle == 'tapered'", repeat: 2,
            bottomRadius: 0.026, topRadius: 0.046, height: "=legHFront", segments: 4, bevel: 0.004,
            rotate: [0, 45, 0],
            at: ["=(index == 0 ? -1 : 1) * xLegFront", "=casterH", "=zLegFront"],
            region: "body",
        },
        {
            id: "rearLegTapered", type: "mesh.cone", when: "=legStyle == 'tapered'",
            bottomRadius: 0.026, topRadius: 0.046, height: "=legHRear", segments: 4, bevel: 0.004,
            rotate: [0, 45, 0],
            at: ["=xTailCenter", "=casterH", "=zLegRear"],
            region: "body",
        },

        // Fluted column legs
        {
            id: "frontLegsColumn", type: "mesh.cone", when: "=legStyle == 'column'", repeat: 2,
            bottomRadius: 0.032, topRadius: 0.042, height: "=legHFront", segments: 12, bevel: 0.004,
            at: ["=(index == 0 ? -1 : 1) * xLegFront", "=casterH", "=zLegFront"],
            region: "body",
        },
        {
            id: "rearLegColumn", type: "mesh.cone", when: "=legStyle == 'column'",
            bottomRadius: 0.032, topRadius: 0.042, height: "=legHRear", segments: 12, bevel: 0.004,
            at: ["=xTailCenter", "=casterH", "=zLegRear"],
            region: "body",
        },

        // Brass casters & floor pads (resting cleanly at y = 0)
        {
            id: "frontCasterWheels", type: "mesh.cylinder", when: "=casters", repeat: 2,
            radius: 0.017, height: 0.014, segments: 16, bevel: 0.002,
            rotate: [0, 0, 90],
            at: ["=(index == 0 ? -1 : 1) * xLegFront + 0.007", 0.017, "=zLegFront"],
            region: "hardware",
        },
        {
            id: "frontCasterCups", type: "mesh.cylinder", when: "=casters", repeat: 2,
            radius: 0.022, height: 0.024, segments: 16, bevel: 0.003,
            at: ["=(index == 0 ? -1 : 1) * xLegFront", 0.022, "=zLegFront"],
            region: "hardware",
        },
        {
            id: "rearCasterWheel", type: "mesh.cylinder", when: "=casters",
            radius: 0.017, height: 0.014, segments: 16, bevel: 0.002,
            rotate: [0, 0, 90],
            at: ["=xTailCenter + 0.007", 0.017, "=zLegRear"],
            region: "hardware",
        },
        {
            id: "rearCasterCup", type: "mesh.cylinder", when: "=casters",
            radius: 0.022, height: 0.024, segments: 16, bevel: 0.003,
            at: ["=xTailCenter", 0.022, "=zLegRear"],
            region: "hardware",
        },
        {
            id: "frontFootPads", type: "mesh.cylinder", when: "=!casters", repeat: 2,
            radius: 0.024, height: "=casterH", segments: 16,
            at: ["=(index == 0 ? -1 : 1) * xLegFront", 0, "=zLegFront"],
            region: "dark",
        },
        {
            id: "rearFootPad", type: "mesh.cylinder", when: "=!casters",
            radius: 0.024, height: "=casterH", segments: 16,
            at: ["=xTailCenter", 0, "=zLegRear"],
            region: "dark",
        },

        // --- Pedal Lyre & 3 Brass Pedals ---
        {
            id: "lyreTopBlock", type: "mesh.box",
            size: [0.26, 0.036, 0.08], radius: 0.004,
            at: [0, "=yKeybedBottom - 0.018", "=zLyre"], region: "body",
        },
        {
            id: "lyrePillars", type: "mesh.box", repeat: 2,
            size: [0.028, "=yKeybedBottom - yPedalBox - 0.03", 0.036], radius: 0.004,
            at: ["=(index == 0 ? -1 : 1) * 0.095", "=(yKeybedBottom + yPedalBox) / 2", "=zLyre"],
            region: "body",
        },
        {
            id: "lyreRods", type: "mesh.cylinder", repeat: 3,
            radius: 0.005, height: "=yKeybedBottom - yPedalBox - 0.04", segments: 10,
            at: ["=(index - 1) * 0.042", "=yPedalBox + 0.02", "=zLyre"],
            region: "hardware",
        },
        {
            id: "lyreStays", type: "mesh.cylinder", repeat: 2,
            radius: 0.007, height: 0.54, segments: 10,
            rotate: [-24, 0, 0],
            at: ["=(index == 0 ? -1 : 1) * 0.08", "=yPedalBox + 0.02", "=zLyre - 0.02"],
            region: "hardware",
        },
        {
            id: "pedalBox", type: "mesh.box",
            size: [0.24, 0.068, 0.082], radius: 0.006,
            at: [0, "=yPedalBox", "=zLyre"], region: "body",
        },
        {
            id: "pedals", type: "mesh.box", repeat: 3,
            size: [0.024, 0.012, 0.085], radius: 0.004,
            rotate: [10, 0, 0],
            at: ["=(index - 1) * 0.056", "=yPedalBox - 0.012", "=zLyre + 0.062"],
            region: "hardware",
        },

        // --- Optional Matching Piano Bench ---
        {
            id: "benchApron", type: "mesh.box", when: "=includeBench",
            size: ["=benchW", 0.065, "=benchD"], radius: 0.006,
            at: [0, "=benchH - 0.075", "=zBench"], region: "body",
        },
        {
            id: "benchCushion", type: "mesh.box", when: "=includeBench",
            size: ["=benchW + 0.016", 0.048, "=benchD + 0.016"], radius: 0.016,
            at: [0, "=benchH - 0.024", "=zBench"], region: "bench",
        },
        {
            id: "benchTufts", type: "mesh.sphere", when: "=includeBench && benchStyle == 'tufted'", repeat: 6,
            radius: 0.008, segments: 10, rings: 8,
            at: ["=(index % 3 - 1) * 0.22", "=benchH - 0.002", "=zBench + (floor(index / 3) - 0.5) * 0.14"],
            region: "bench",
        },
        {
            id: "benchLegs", type: "mesh.cone", when: "=includeBench", repeat: 4,
            bottomRadius: 0.016, topRadius: 0.028, height: "=benchH - 0.09",
            segments: "=legStyle == 'tapered' ? 4 : 14", bevel: 0.003,
            rotate: [0, "=legStyle == 'tapered' ? 45 : 0", 0],
            at: ["=(index % 2 == 0 ? -1 : 1) * (benchW / 2 - 0.045)", 0, "=zBench + (floor(index / 2) == 0 ? -1 : 1) * (benchD / 2 - 0.045)"],
            region: "body",
        },
    ],
    limits: { maxSize: 4.5, minSize: 0.5, maxTriangles: 80000 },
};

export default grandPiano;
