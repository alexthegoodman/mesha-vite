import type { ObjectDef } from "../mesha_object";

/**
 * Generates a symmetric figure-8 acoustic/classical guitar outline in (x, v) space
 * (after rotate [90, 0, 0], x -> +X and -v -> +Y).
 * v spans from 0 (top/neck end) to -bodyLen (bottom/endpin).
 */
function acousticOutlineExpr(insetExpr = "0"): [string, string][] {
    const pts: [string, string][] = [];
    const steps = 40;
    for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const sa = Math.sin(a);
        const ca = Math.cos(a);
        // Smooth figure-8: wider lower bout (ca < 0), narrower upper bout (ca > 0), pinched waist (ca ≈ 0)
        const saStr = sa.toFixed(6);
        const caStr = ca.toFixed(6);
        const factor = (0.86 + 0.14 * ca - 0.24 * Math.exp(-10 * ca * ca)).toFixed(6);
        const halfWExpr = `=(halfBodyW * (${factor}) - ${insetExpr}) * (${saStr})`;
        const vExpr = `=-bodyLen * 0.5 + (bodyLen * 0.5 - ${insetExpr}) * (${caStr})`;
        pts.push([halfWExpr, vExpr]);
    }
    return pts;
}

/**
 * Generates an asymmetric double-cutaway electric/bass body outline in (x, v) space.
 * Upper horn (-X, bass side) extends higher toward the neck than the lower horn (+X, treble cutaway).
 */
function electricOutlineExpr(): [string, string][] {
    // Under rotate [90, 0, 0], v = 0 maps to y' = 0 (bottom) and v = -bodyLen maps to y' = +bodyLen (top).
    const raw: [number, number][] = [
        [0.00, -0.88],   // neck pocket center
        [-0.08, -0.90],  // bass horn inner
        [-0.22, -1.00],  // bass horn tip (topmost point at v = -bodyLen)
        [-0.36, -0.82],  // upper bout bass
        [-0.30, -0.64],  // waist bass
        [-0.48, -0.38],  // lower bout bass
        [-0.38, -0.08],  // bottom bass curve
        [0.00, 0.00],    // bottom center (endpin at v = 0 -> y' = 0)
        [0.38, -0.08],   // bottom treble curve
        [0.48, -0.38],   // lower bout treble
        [0.30, -0.64],   // waist treble
        [0.34, -0.80],   // upper bout treble
        [0.24, -0.92],   // treble horn tip (shorter cutaway)
        [0.10, -0.84],   // treble cutaway pocket
    ];
    // Subdivide smoothly with Catmull-Rom-like midpoint smoothing via 2x densification
    const smooth: [number, number][] = [];
    for (let i = 0; i < raw.length; i++) {
        const p0 = raw[(i - 1 + raw.length) % raw.length];
        const p1 = raw[i];
        const p2 = raw[(i + 1) % raw.length];
        const p3 = raw[(i + 2) % raw.length];
        for (let k = 0; k < 3; k++) {
            const t = k / 3;
            const t2 = t * t;
            const t3 = t2 * t;
            const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
            const v = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
            smooth.push([x, v]);
        }
    }
    return smooth.map(([nx, nv]) => [
        `=halfBodyW * (${nx.toFixed(5)}) * 2.05`,
        `=bodyLen * (${nv.toFixed(5)})`,
    ]);
}

const acousticOuterPts = acousticOutlineExpr("0");
const acousticInnerPts = acousticOutlineExpr("0.014");
const electricOuterPts = electricOutlineExpr();

/**
 * Guitar facing +Z, upright along +Y: acoustic, classical, electric, or bass guitar
 * with real hollow acoustic soundhole & interior cavity, 20-24 logarithmic frets,
 * tuning machines, strings, pickups/bridge, and optional A-frame floor stand.
 */
const guitar: ObjectDef = {
    id: "household.guitar",
    name: "Guitar",
    category: "Household",
    tags: ["guitar", "acoustic", "electric", "bass", "classical", "instrument", "music"],
    description: "Acoustic, classical, electric, or bass guitar with hollow soundhole or sculpted cutaway body, logarithmic frets, tuners, strings, and optional floor stand.",
    featured: ["style", "necks", "includeStand", "frets", "whammyBar", "bodyFinish", "topFinish", "fretboardFinish"],
    groups: [
        { id: "layout", label: "Style & Stand" },
        { id: "build", label: "Neck & Hardware" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "acoustic", options: ["acoustic", "classical", "electric", "bass"], optionLabels: ["Acoustic dreadnought", "Classical nylon", "Electric", "Bass guitar"], group: "layout" },
        { id: "necks", label: "Necks", type: "int", default: 1, min: 1, max: 3, group: "layout" },
        { id: "includeStand", label: "Floor stand", type: "bool", default: true, group: "layout" },
        { id: "frets", label: "Frets", type: "int", default: 20, min: 18, max: 24, group: "build" },
        { id: "whammyBar", label: "Tremolo arm", type: "bool", default: true, group: "build", visibleIf: "=style == 'electric'" },
        { id: "bodyFinish", label: "Body / back", type: "material", default: "wood.walnut", materials: ["wood", "paint", "composite"], group: "materials" },
        { id: "topFinish", label: "Soundboard top", type: "material", default: "wood.ash", materials: ["wood", "paint"], group: "materials", visibleIf: "=style == 'acoustic' || style == 'classical'" },
        { id: "neckFinish", label: "Neck", type: "material", default: "wood.oak", materials: ["wood", "paint"], group: "materials" },
        { id: "fretboardFinish", label: "Fretboard", type: "material", default: "wood.ebony", materials: ["wood"], group: "materials" },
        { id: "pickguardFinish", label: "Pickguard", type: "material", default: "paint.black", materials: ["paint", "plastic", "ceramic"], group: "materials", visibleIf: "=style != 'classical'" },
        { id: "hardwareFinish", label: "Hardware & frets", type: "material", default: "metal.chrome", materials: ["metal"], group: "materials" },
        { id: "standFinish", label: "Stand frame", type: "material", default: "metal.black", materials: ["metal", "paint"], group: "materials", visibleIf: "=includeStand" },
        { id: "seed", label: "Seed", type: "seed", default: 1, group: "materials", variation: 0 },
    ],
    derived: {
        isAcoustic: "=style == 'acoustic' || style == 'classical'",
        isClassical: "=style == 'classical'",
        isElectric: "=style == 'electric'",
        isBass: "=style == 'bass'",

        // Dimensions
        neckSpacing: "=0.135",
        bodyW: "=(isAcoustic ? 0.39 : (isBass ? 0.34 : 0.325)) + (necks - 1) * 0.16",
        halfBodyW: "=bodyW / 2",
        bodyLen: "=isAcoustic ? 0.49 : (isBass ? 0.50 : 0.455)",
        bodyDepth: "=isAcoustic ? 0.105 : 0.044",
        scaleLen: "=isBass ? 0.86 : 0.648",
        standHalfW: "=0.14 + (necks - 1) * 0.06",

        // Vertical datum: stand raises body bottom slightly; without stand, strap pin sits on y = 0
        yBodyBase: "=includeStand ? 0.075 : 0.012",
        yBodyTop: "=yBodyBase + bodyLen",
        yBridge: "=yBodyBase + bodyLen * (isAcoustic ? 0.30 : 0.25)",
        yNut: "=yBridge + scaleLen",
        yNeckJoin: "=yBodyTop - (isAcoustic ? 0.015 : 0.045)",
        neckLen: "=yNut - yNeckJoin",
        nutW: "=isClassical ? 0.052 : (isBass ? 0.040 : 0.043)",
        heelW: "=isClassical ? 0.062 : (isBass ? 0.060 : 0.056)",
        stringCount: "=isBass ? 4 : 6",

        // Z datums (back at z = 0, front face at zBodyFront)
        leanDeg: "=includeStand ? -7 : 0",
        zBodyBack: "=0",
        zBodyFront: "=bodyDepth",
        zFretFront: "=zBodyFront + 0.007",
        zBridgeSaddle: "=zBodyFront + 0.012",
        zNutTop: "=zFretFront + 0.004",

        // Soundhole
        soundholeR: "=isClassical ? 0.044 : 0.048",
        ySoundhole: "=yBodyBase + bodyLen * 0.66",

        // Headstock
        headLen: "=isBass ? 0.21 : 0.175",
        headTilt: "=isAcoustic ? -11 : -3",
    },
    rules: [
        { check: "=frets >= 18 && frets <= 24", message: "Fret count must be between 18 and 24." },
        { check: "=necks >= 1 && necks <= 3", message: "Neck count must be between 1 and 3." },
    ],
    regions: {
        body: { label: "Body & back", material: "=bodyFinish" },
        top: { label: "Soundboard top", material: "=topFinish" },
        neck: { label: "Neck & headstock", material: "=neckFinish" },
        fretboard: { label: "Fretboard & bridge", material: "=fretboardFinish" },
        pickguard: { label: "Pickguard", material: "=pickguardFinish" },
        hardware: { label: "Hardware & frets", material: "=hardwareFinish" },
        string: { label: "Strings", material: "metal.brass" },
        nylon: { label: "Nylon strings", material: "plastic.white" },
        inlay: { label: "Inlays & nut", material: "plastic.white" },
        trim: { label: "Rosette & binding", material: "wood.ash" },
        dark: { label: "Interior & pads", material: "rubber.black" },
        stand: { label: "Floor stand", material: "=standFinish" },
    },
    presets: [
        { name: "Dreadnought acoustic", values: {} },
        {
            name: "Classical nylon",
            values: {
                style: "classical", bodyFinish: "wood.cherry", topFinish: "wood.ash",
                fretboardFinish: "wood.ebony", hardwareFinish: "metal.brass", includeStand: true,
            },
        },
        {
            name: "Cherry sunburst electric",
            values: {
                style: "electric", bodyFinish: "paint.crimson", pickguardFinish: "paint.white",
                fretboardFinish: "wood.ash", hardwareFinish: "metal.chrome", whammyBar: true,
            },
        },
        {
            name: "Stealth matte electric",
            values: {
                style: "electric", bodyFinish: "paint.black", pickguardFinish: "plastic.black",
                fretboardFinish: "wood.ebony", hardwareFinish: "metal.black", whammyBar: false,
            },
        },
        {
            name: "Navy jazz bass",
            values: {
                style: "bass", bodyFinish: "paint.navy", pickguardFinish: "paint.cream",
                fretboardFinish: "wood.walnut", hardwareFinish: "metal.chrome", includeStand: true,
            },
        },
        {
            name: "Double-neck stage electric",
            values: {
                style: "electric", necks: 2, bodyFinish: "paint.crimson", pickguardFinish: "paint.white",
                fretboardFinish: "wood.walnut", hardwareFinish: "metal.chrome", whammyBar: true, includeStand: true,
            },
        },
    ],
    nodes: [
        // --- 2D Body Outlines ---
        { id: "acousticOuterCurve", type: "curve.points", when: "=isAcoustic", points: acousticOuterPts, closed: true },
        { id: "acousticInnerCurve", type: "curve.points", when: "=isAcoustic", points: acousticInnerPts, closed: true },
        { id: "electricOuterCurve", type: "curve.points", when: "=!isAcoustic", points: electricOuterPts, closed: true },
        { id: "soundholeBase", type: "curve.circle", when: "=isAcoustic", radius: "=soundholeR", segments: 32 },
        { id: "soundholeCurve", type: "curve.transform", when: "=isAcoustic", curve: "@soundholeBase", offset: [0, "=-bodyLen * 0.66"] },
        { id: "soundholeCurves", type: "curves.linear", when: "=isAcoustic", curve: "@soundholeCurve", count: "=necks", offset: ["=neckSpacing", 0], centered: true },

        // --- Acoustic Hollow Body (Back + Rim + Soundboard with real soundhole + Interior) ---
        {
            id: "acousticBack", type: "mesh.extrude", when: "=isAcoustic",
            outline: "@acousticOuterCurve", height: 0.008, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=yBodyBase", "=zBodyBack"], region: "body",
        },
        {
            id: "acousticRim", type: "mesh.extrude", when: "=isAcoustic",
            outline: "@acousticOuterCurve", holes: ["@acousticInnerCurve"],
            height: "=bodyDepth - 0.016", bevel: 0.001,
            rotate: [90, 0, 0], at: [0, "=yBodyBase", "=zBodyBack + 0.008"], region: "body",
        },
        {
            id: "acousticTop", type: "mesh.extrude", when: "=isAcoustic",
            outline: "@acousticOuterCurve", holes: "@soundholeCurves",
            height: 0.008, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=yBodyBase", "=zBodyFront - 0.008"], region: "top",
        },
        {
            id: "interiorLabel", type: "mesh.box", when: "=isAcoustic", repeat: "=necks",
            size: [0.075, 0.095, 0.002], radius: 0.001,
            at: ["=(index - (necks - 1) / 2) * neckSpacing", "=ySoundhole", "=zBodyBack + 0.010"], region: "inlay",
        },
        {
            id: "rosette", type: "mesh.torus", when: "=isAcoustic", repeat: "=necks",
            major: "=soundholeR + 0.008", minor: 0.003, segments: 36, sides: 8,
            rotate: [90, 0, 0], at: ["=(index - (necks - 1) / 2) * neckSpacing", "=ySoundhole", "=zBodyFront"], region: "trim",
        },
        {
            id: "acousticPickguard", type: "mesh.cylinder", when: "=style == 'acoustic'",
            radius: 0.065, height: 0.002, segments: 24,
            rotate: [90, 0, 0], scale: [0.85, 1, 1.35],
            at: ["=0.072 + (necks - 1) * neckSpacing * 0.5", "=ySoundhole - 0.055", "=zBodyFront + 0.002"], region: "pickguard",
        },

        // --- Electric / Bass Sculpted Solid Body ---
        {
            id: "electricBody", type: "mesh.extrude", when: "=!isAcoustic",
            outline: "@electricOuterCurve", height: "=bodyDepth", bevel: 0.006, bevelSegments: 3,
            rotate: [90, 0, 0], at: [0, "=yBodyBase", "=zBodyBack"], region: "body",
        },
        {
            id: "electricPickguard", type: "mesh.cylinder", when: "=!isAcoustic",
            radius: 0.115, height: 0.003, segments: 28, bevel: 0.001,
            rotate: [90, 0, 0], scale: ["=0.95 + (necks - 1) * 0.55", 1, 1.35],
            at: [0.015, "=yBridge + 0.14", "=zBodyFront + 0.003"], region: "pickguard",
        },

        // --- Bridge, Saddles & Pickups ---
        {
            id: "acousticBridge", type: "mesh.box", when: "=isAcoustic", repeat: "=necks",
            size: ["=necks > 1 ? 0.120 : 0.155", 0.036, 0.010], radius: 0.002,
            at: ["=(index - (necks - 1) / 2) * neckSpacing", "=yBridge", "=zBodyFront + 0.005"], region: "fretboard",
        },
        {
            id: "acousticSaddle", type: "mesh.box", when: "=isAcoustic", repeat: "=necks",
            size: [0.074, 0.004, 0.006], radius: 0.001,
            at: ["=(index - (necks - 1) / 2) * neckSpacing", "=yBridge", "=zBodyFront + 0.011"], region: "inlay",
        },
        {
            id: "bridgePins", type: "mesh.sphere", when: "=style == 'acoustic'", repeat: "=necks * 6",
            radius: 0.0028, segments: 8, rings: 6,
            at: [
                "=(floor(index / 6) - (necks - 1) / 2) * neckSpacing + ((index % 6) - 2.5) * 0.0108",
                "=yBridge - 0.010",
                "=zBodyFront + 0.010",
            ],
            region: "inlay",
        },
        {
            id: "electricBridgePlate", type: "mesh.box", when: "=!isAcoustic", repeat: "=necks",
            size: [0.084, 0.044, 0.006], radius: 0.002,
            at: ["=(index - (necks - 1) / 2) * neckSpacing", "=yBridge - 0.006", "=zBodyFront + 0.003"], region: "hardware",
        },
        {
            id: "electricSaddles", type: "mesh.box", when: "=!isAcoustic", repeat: "=necks * stringCount",
            size: [0.009, 0.014, 0.007], radius: 0.001,
            at: [
                "=(floor(index / stringCount) - (necks - 1) / 2) * neckSpacing + ((index % stringCount) - (stringCount - 1) / 2) * 0.0115",
                "=yBridge",
                "=zBodyFront + 0.009",
            ],
            region: "hardware",
        },
        {
            id: "whammyArm", type: "mesh.cylinder", when: "=isElectric && whammyBar",
            radius: 0.0025, height: 0.13, segments: 10, bevel: 0.001,
            rotate: [28, 0, -22],
            at: ["=0.036 + (necks - 1) * neckSpacing * 0.5", "=yBridge - 0.015", "=zBodyFront + 0.014"], region: "hardware",
        },
        // Electric / Bass pickups (3 single-coils on electric, 2 soapbars on bass, per neck)
        {
            id: "pickups", type: "mesh.box", when: "=!isAcoustic", repeat: "=necks * (isBass ? 2 : 3)",
            size: ["=isBass ? 0.086 : 0.072", "=isBass ? 0.024 : 0.016", 0.009], radius: 0.003,
            at: [
                "=(floor(index / (isBass ? 2 : 3)) - (necks - 1) / 2) * neckSpacing",
                "=yBridge + (isBass ? 0.065 + (index % 2) * 0.095 : 0.048 + (index % 3) * 0.056)",
                "=zBodyFront + 0.006",
            ],
            region: "inlay",
        },
        // Electric / Bass control knobs
        {
            id: "controlKnobs", type: "mesh.cylinder", when: "=!isAcoustic", repeat: 3,
            radius: 0.009, height: 0.013, segments: 14, bevel: 0.002,
            rotate: [90, 0, 0],
            at: ["=0.056 + (necks - 1) * 0.08 + index * 0.022", "=yBridge + 0.012 - index * 0.022", "=zBodyFront + 0.014"],
            region: "hardware",
        },
        // Endpin / strap button at bottom (y = yBodyBase - 0.012 = 0 when stand is off!)
        {
            id: "endpin", type: "mesh.cylinder",
            radius: 0.006, height: 0.012, segments: 12,
            at: [0, "=yBodyBase - 0.012", "=zBodyFront * 0.5"], region: "hardware",
        },

        // --- Neck, Fretboard, Logarithmic Frets, Inlays & Nut ---
        {
            id: "neckShaft", type: "mesh.box", repeat: "=necks",
            size: ["=nutW * 0.96", "=neckLen + 0.04", 0.018], radius: 0.007,
            at: ["=(index - (necks - 1) / 2) * neckSpacing", "=yNeckJoin + neckLen / 2 - 0.01", "=zBodyFront - 0.007"], region: "neck",
        },
        {
            id: "fretboard", type: "mesh.box", repeat: "=necks",
            size: ["=nutW + 0.008", "=neckLen + (isAcoustic ? 0.09 : 0.06)", 0.007], radius: 0.0015,
            at: ["=(index - (necks - 1) / 2) * neckSpacing", "=yNeckJoin + neckLen / 2 - (isAcoustic ? 0.045 : 0.03)", "=zBodyFront + 0.0035"],
            region: "fretboard",
        },
        // Logarithmic fret wires
        {
            id: "fretWires", type: "mesh.box", repeat: "=necks * frets",
            size: ["=nutW + 0.006", 0.0022, 0.0024], radius: 0.0005,
            at: [
                "=(floor(index / frets) - (necks - 1) / 2) * neckSpacing",
                "=yNut - scaleLen * (1 - pow(2, -((index % frets) + 1) / 12))",
                "=zFretFront + 0.001",
            ],
            region: "hardware",
        },
        // Fret marker inlays (frets 3, 5, 7, 9, 12, 15, 17, 19)
        {
            id: "fretInlays", type: "mesh.cylinder", repeat: "=necks * 19",
            keep: "=(index % 19) == 2 || (index % 19) == 4 || (index % 19) == 6 || (index % 19) == 8 || (index % 19) == 11 || (index % 19) == 14 || (index % 19) == 16 || (index % 19) == 18",
            radius: 0.003, height: 0.0015, segments: 12,
            rotate: [90, 0, 0],
            at: [
                "=(floor(index / 19) - (necks - 1) / 2) * neckSpacing",
                "=yNut - scaleLen * (1 - pow(2, -((index % 19) + 0.5) / 12))",
                "=zFretFront + 0.0012",
            ],
            region: "inlay",
        },
        {
            id: "nut", type: "mesh.box", repeat: "=necks",
            size: ["=nutW + 0.006", 0.005, 0.005], radius: 0.001,
            at: ["=(index - (necks - 1) / 2) * neckSpacing", "=yNut", "=zFretFront + 0.0015"], region: "inlay",
        },

        // --- Headstock & Tuning Machines ---
        {
            id: "headstock", type: "mesh.box", repeat: "=necks",
            size: ["=isAcoustic ? 0.072 : 0.068", "=headLen", 0.015], radius: 0.004,
            rotate: ["=headTilt", 0, 0],
            at: [
                "=(index - (necks - 1) / 2) * neckSpacing + (isAcoustic ? 0 : -0.008)",
                "=yNut + headLen * 0.5",
                "=zBodyFront - 0.005 + sin(rad(headTilt)) * headLen * 0.45",
            ],
            region: "neck",
        },
        // Tuning posts & buttons (3+3 for acoustic/classical, N-in-line for electric/bass)
        {
            id: "tuningPosts", type: "mesh.cylinder", repeat: "=necks * stringCount",
            radius: 0.0032, height: 0.022, segments: 10,
            rotate: [90, 0, 0],
            at: [
                "=(floor(index / stringCount) - (necks - 1) / 2) * neckSpacing + (isAcoustic ? ((index % stringCount) < 3 ? -0.022 : 0.022) : -0.022)",
                "=yNut + (isAcoustic ? 0.042 + ((index % stringCount) % 3) * 0.042 : 0.032 + (index % stringCount) * (headLen - 0.05) / max(1, stringCount - 1))",
                "=zBodyFront + 0.012 + sin(rad(headTilt)) * 0.04",
            ],
            region: "hardware",
        },
        {
            id: "tuningButtons", type: "mesh.box", repeat: "=necks * stringCount",
            size: [0.014, 0.012, 0.006], radius: 0.002,
            at: [
                "=(floor(index / stringCount) - (necks - 1) / 2) * neckSpacing + (isAcoustic ? ((index % stringCount) < 3 ? -0.046 : 0.046) : -0.048)",
                "=yNut + (isAcoustic ? 0.042 + ((index % stringCount) % 3) * 0.042 : 0.032 + (index % stringCount) * (headLen - 0.05) / max(1, stringCount - 1))",
                "=zBodyFront - 0.004 + sin(rad(headTilt)) * 0.04",
            ],
            region: "hardware",
        },

        // --- Strings (Bridge Saddle to Nut) ---
        {
            id: "strings", type: "mesh.cylinder", repeat: "=necks * stringCount",
            radius: "=isBass ? 0.0014 - (index % stringCount) * 0.00018 : 0.00085 - (index % stringCount) * 0.00008",
            height: "=scaleLen", segments: 6,
            rotate: [0, 0, "=-deg(atan2((((index % stringCount) - (stringCount - 1) / 2) * (nutW * 0.78 / (stringCount - 1))) - (((index % stringCount) - (stringCount - 1) / 2) * (0.054 / (stringCount - 1))), scaleLen))"],
            at: [
                "=(floor(index / stringCount) - (necks - 1) / 2) * neckSpacing + ((index % stringCount) - (stringCount - 1) / 2) * (0.054 / (stringCount - 1))",
                "=yBridge",
                "=zNutTop",
            ],
            region: "=isClassical && (index % stringCount) >= 3 ? 'nylon' : 'string'",
        },

        // --- Optional A-Frame Guitar Stand (resting cleanly on y = 0) ---
        {
            id: "standFrontLegs", type: "mesh.cylinder", when: "=includeStand", repeat: 2,
            radius: 0.010, height: 0.36, segments: 12,
            rotate: [-22, 0, "=(index == 0 ? -1 : 1) * 18"],
            at: ["=(index == 0 ? -1 : 1) * standHalfW", 0.010, 0.11],
            region: "stand",
        },
        {
            id: "standRearLeg", type: "mesh.cylinder", when: "=includeStand",
            radius: 0.010, height: 0.36, segments: 12,
            rotate: [26, 0, 0],
            at: [0, 0.010, -0.17],
            region: "stand",
        },
        {
            id: "standFeet", type: "mesh.sphere", when: "=includeStand", repeat: 3,
            radius: 0.012, segments: 10, rings: 8,
            at: [
                "=index == 2 ? 0 : (index == 0 ? -1 : 1) * standHalfW",
                0.012,
                "=index == 2 ? -0.17 : 0.11",
            ],
            region: "dark",
        },
        {
            id: "standCradleArms", type: "mesh.cylinder", when: "=includeStand", repeat: 2,
            radius: 0.012, height: 0.13, segments: 12,
            rotate: [78, 0, 0],
            at: ["=(index == 0 ? -1 : 1) * (standHalfW - 0.035)", 0.095, 0.02],
            region: "dark",
        },
        {
            id: "standTopHub", type: "mesh.box", when: "=includeStand",
            size: ["=0.06 + (necks - 1) * 0.10", 0.04, 0.04], radius: 0.008,
            at: [0, 0.34, -0.02],
            region: "stand",
        },
    ],
    limits: { maxSize: 1.6, minSize: 0.25, maxTriangles: 45000 },
};

export default guitar;
