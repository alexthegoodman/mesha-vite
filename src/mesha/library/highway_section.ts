import type { ObjectDef } from "../mesha_object";

/**
 * A modular highway section built along +X (then bent by `curveAngle` and rotated -90° around Y
 * so it runs along +Z, centered on X = 0, resting on y = 0). Supports ground-level expressways,
 * elevated box-girder viaducts, cable-stayed bridge spans, and neon skyways, as well as partial,
 * sheared, or midgap-collapsed states with exposed rebar and rubble.
 */
export const highwaySectionDef: ObjectDef = {
    id: "street.highway_section",
    name: "Highway Section",
    category: "Street",
    tags: [
        "highway", "road", "freeway", "expressway", "overpass", "viaduct", "bridge",
        "skyway", "asphalt", "lane", "guardrail", "jersey barrier", "gantry", "broken",
        "collapsed", "ruin", "post-apocalyptic", "cyberpunk", "street",
    ],
    description: "Customizable highway section: ground expressway, elevated viaduct, cable-stayed span, or neon skyway, including curved and broken/collapsed states.",
    featured: ["kind", "length", "lanes", "curveAngle", "barrierStyle", "broken", "damage", "roadFinish"],
    groups: [
        { id: "structure", label: "Structure" },
        { id: "layout", label: "Lanes & Deck" },
        { id: "furniture", label: "Barriers & Lighting" },
        { id: "damage", label: "Damage & Collapse" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        {
            id: "kind", label: "Type", type: "enum", default: "elevated",
            options: ["grade", "elevated", "cable", "neon"],
            optionLabels: ["Ground expressway", "Elevated viaduct", "Cable-stayed span", "Neon skyway"],
            group: "structure",
        },
        { id: "length", label: "Length", type: "number", default: 24, min: 12, max: 48, step: 2, unit: "m", group: "structure" },
        { id: "curveAngle", label: "Curve", type: "number", default: 0, min: -36, max: 36, step: 2, unit: "°", group: "structure", description: "Horizontal curve across the section." },
        { id: "elevation", label: "Deck height", type: "number", default: 6.5, min: 3.5, max: 14, step: 0.5, unit: "m", group: "structure", visibleIf: "=kind != 'grade'" },
        { id: "pierSpan", label: "Pier spacing", type: "number", default: 12, min: 6, max: 24, step: 1, unit: "m", group: "structure", visibleIf: "=kind == 'elevated' || kind == 'neon'" },
        { id: "pylonHeight", label: "Pylon height", type: "number", default: 14, min: 8, max: 24, step: 1, unit: "m", group: "structure", visibleIf: "=kind == 'cable'" },

        { id: "lanes", label: "Lanes", type: "int", default: 4, min: 2, max: 6, step: 1, group: "layout", description: "Total traffic lanes." },
        { id: "laneWidth", label: "Lane width", type: "number", default: 3.5, min: 3.0, max: 4.2, step: 0.1, unit: "m", group: "layout" },
        { id: "shoulders", label: "Paved shoulders", type: "bool", default: true, group: "layout" },
        { id: "divided", label: "Divided median", type: "bool", default: true, group: "layout" },
        { id: "markings", label: "Lane markings", type: "bool", default: true, group: "layout" },

        {
            id: "barrierStyle", label: "Barriers", type: "enum", default: "jersey",
            options: ["jersey", "guardrail", "parapet", "none"],
            optionLabels: ["Jersey barrier", "Steel guardrail", "Concrete parapet", "None"],
            group: "furniture",
        },
        {
            id: "lights", label: "Lighting", type: "enum", default: "median",
            options: ["none", "median", "sides"],
            optionLabels: ["None", "Median poles", "Side poles"],
            group: "furniture",
        },
        { id: "overheadGantry", label: "Overhead sign gantry", type: "bool", default: false, group: "furniture" },

        {
            id: "broken", label: "Section state", type: "enum", default: "none",
            options: ["none", "end", "start", "midgap", "both"],
            optionLabels: ["Intact", "Broken end", "Broken start", "Collapsed gap", "Isolated span"],
            group: "damage",
            description: "Intact, partial stub, isolated span, or mid-span collapse.",
        },
        { id: "damage", label: "Wear & cracks", type: "number", default: 0.15, min: 0, max: 1, step: 0.05, group: "damage" },
        { id: "collapseTilt", label: "Collapse slump", type: "number", default: 16, min: 0, max: 35, step: 1, unit: "°", group: "damage", visibleIf: "=broken != 'none'" },
        { id: "exposedRebar", label: "Exposed rebar", type: "bool", default: true, group: "damage", visibleIf: "=broken != 'none'" },
        { id: "rubble", label: "Fallen rubble", type: "bool", default: true, group: "damage", visibleIf: "=broken != 'none'" },

        { id: "roadFinish", label: "Road surface", type: "material", default: "asphalt.cracked", materials: ["asphalt", "masonry", "stone"], group: "materials" },
        { id: "deckFinish", label: "Deck & piers", type: "material", default: "masonry.concrete", materials: ["masonry", "stone", "metal"], group: "materials" },
        { id: "barrierFinish", label: "Barriers", type: "material", default: "masonry.concrete", materials: ["masonry", "metal", "paint"], group: "materials", visibleIf: "=barrierStyle == 'jersey' || barrierStyle == 'parapet'" },
        { id: "metalFinish", label: "Steel & poles", type: "material", default: "metal.zinc", materials: ["metal", "paint"], group: "materials" },
        { id: "stripeFinish", label: "Lane paint", type: "material", default: "paint.white", materials: ["paint", "glow"], group: "materials", visibleIf: "=markings || overheadGantry" },
        { id: "glowFinish", label: "Accent glow", type: "material", default: "glow.cyan", materials: ["glow"], group: "materials", visibleIf: "=kind == 'neon' || lights != 'none'" },
        { id: "seed", label: "Seed", type: "seed", default: 17, group: "materials", variation: 0 },
    ],
    derived: {
        L: "=length",
        isGrade: "=kind == 'grade'",
        isElevated: "=kind == 'elevated'",
        isCable: "=kind == 'cable'",
        isNeon: "=kind == 'neon'",

        // Cross-section dimensions (along Z before final -90° Y rotation).
        medianW: "=divided ? 0.7 : 0",
        shoulderW: "=shoulders ? 1.2 : 0.2",
        roadW: "=lanes * laneWidth + shoulderW * 2 + medianW",
        deckW: "=roadW + (barrierStyle != 'none' ? 0.85 : 0.3)",
        deckTop: "=isGrade ? 0.24 : elevation",
        deckThick: "=isGrade ? 0.24 : 0.88",
        deckBot: "=max(0, deckTop - deckThick)",
        surfY: "=isGrade ? deckTop : deckTop + 0.08",
        barrierZ: "=deckW / 2 - 0.26",

        // Span A & Span B bounds along X for intact / partial / midgap states.
        hasGap: "=broken == 'midgap'",
        hasStartBreak: "=broken == 'start' || broken == 'both'",
        hasEndBreak: "=broken == 'end' || broken == 'both' || broken == 'midgap'",
        xA0: "=broken == 'start' ? -L * 0.14 : broken == 'both' ? -L * 0.28 : -L / 2",
        xA1: "=broken == 'end' ? L * 0.14 : broken == 'both' ? L * 0.28 : broken == 'midgap' ? -L * 0.14 : L / 2",
        lenA: "=max(2, xA1 - xA0)",
        cxA: "=(xA0 + xA1) / 2",
        divA: "=max(2, ceil(lenA / 1.5))",

        xB0: "=L * 0.14",
        xB1: "=L / 2",
        lenB: "=max(2, xB1 - xB0)",
        cxB: "=(xB0 + xB1) / 2",
        divB: "=max(2, ceil(lenB / 1.5))",

        // Pier counts and spacing.
        pierCountA: "=max(1, floor(lenA / pierSpan) + 1)",
        pierStepA: "=pierCountA > 1 ? (lenA - 3.2) / (pierCountA - 1) : 0",
        pierCountB: "=max(1, floor(lenB / pierSpan) + 1)",
        pierStepB: "=pierCountB > 1 ? (lenB - 3.2) / (pierCountB - 1) : 0",

        // Collapsed slab geometry (safe above y = 0).
        slabLen: 4.2,
        slabDropY: "=(slabLen / 2) * sin(rad(collapseTilt)) + (deckThick / 2) * cos(rad(collapseTilt))",
        hingeY: "=deckTop - deckThick / 2",
        slabCenterY: "=max(slabDropY + 0.02, hingeY - (slabLen / 2) * sin(rad(collapseTilt)))",

        // Overhead gantry X position (always on Span A).
        gantryX: "=broken == 'none' ? 0 : cxA",

        // Pole / barrier counts on Span A and Span B.
        poleCountA: "=max(1, floor(lenA / 10))",
        poleCountB: "=max(1, floor(lenB / 10))",
        postCountA: "=max(2, floor(lenA / 2.4))",
        postCountB: "=max(2, floor(lenB / 2.4))",
        dashCountA: "=max(1, floor(lenA / 4))",
        dashCountB: "=max(1, floor(lenB / 4))",
    },
    regions: {
        road: { label: "Road surface", material: "=roadFinish" },
        deck: { label: "Deck & piers", material: "=deckFinish" },
        barrier: { label: "Barriers", material: "=barrierFinish" },
        metal: { label: "Steel & poles", material: "=metalFinish" },
        stripe: { label: "Lane paint", material: "=stripeFinish" },
        centerLine: { label: "Center line", material: "paint.signal" },
        patch: { label: "Road patches", material: "asphalt.faded" },
        crack: { label: "Cracks", material: "plastic.black" },
        pothole: { label: "Potholes", material: "ground.mud" },
        rebar: { label: "Exposed rebar", material: "metal.rustDark" },
        sign: { label: "Highway sign", material: "paint.brunswick" },
        glow: { label: "Accent glow", material: "=glowFinish" },
    },
    presets: [
        {
            name: "Interstate viaduct",
            values: {
                kind: "elevated", length: 24, lanes: 4, curveAngle: 0, elevation: 6.5,
                barrierStyle: "jersey", lights: "median", overheadGantry: true,
                broken: "none", damage: 0.12,
            },
        },
        {
            name: "Ground expressway",
            values: {
                kind: "grade", length: 28, lanes: 4, curveAngle: 10,
                barrierStyle: "guardrail", lights: "sides", overheadGantry: true,
                broken: "none", damage: 0.1,
            },
        },
        {
            name: "Cable-stayed bridge",
            values: {
                kind: "cable", length: 36, lanes: 4, curveAngle: 0, elevation: 9, pylonHeight: 16,
                barrierStyle: "parapet", lights: "median", overheadGantry: false,
                broken: "none", damage: 0.05,
            },
        },
        {
            name: "Neon skyway",
            values: {
                kind: "neon", length: 28, lanes: 4, curveAngle: 22, elevation: 8,
                barrierStyle: "parapet", lights: "sides", overheadGantry: false,
                broken: "none", damage: 0.05,
                roadFinish: "masonry.darkConcrete", deckFinish: "metal.black",
                barrierFinish: "metal.gunmetal", metalFinish: "metal.gunmetal",
                stripeFinish: "glow.cyan", glowFinish: "glow.cyan",
            },
        },
        {
            name: "Collapsed overpass",
            values: {
                kind: "elevated", length: 26, lanes: 4, curveAngle: 0, elevation: 6.5,
                barrierStyle: "jersey", lights: "median", overheadGantry: false,
                broken: "midgap", damage: 0.75, collapseTilt: 24, exposedRebar: true, rubble: true,
                roadFinish: "asphalt.faded", deckFinish: "masonry.grimy",
                barrierFinish: "masonry.darkConcrete", metalFinish: "metal.rust",
            },
        },
        {
            name: "Sheared wasteland stub",
            values: {
                kind: "elevated", length: 22, lanes: 2, curveAngle: -16, elevation: 5.5,
                barrierStyle: "guardrail", lights: "none", overheadGantry: false,
                broken: "end", damage: 0.85, collapseTilt: 28, exposedRebar: true, rubble: true,
                roadFinish: "asphalt.cracked", deckFinish: "masonry.darkConcrete",
                metalFinish: "metal.rustDark",
            },
        },
    ],
    nodes: [
        // ===== 1. Deck / Embankment Cross-Sections & Paths =====================================
        // Elevated / Cable / Neon box-girder profile (N = +Y, B = -Z along +X sweep).
        {
            id: "girderProfile", type: "curve.points", output: false, closed: true,
            points: [
                ["=deckTop", "=-deckW / 2"],
                ["=deckTop", "=deckW / 2"],
                ["=deckTop - 0.24", "=deckW / 2"],
                ["=deckTop - 0.34", "=deckW * 0.34"],
                ["=deckBot", "=deckW * 0.27"],
                ["=deckBot", "=-deckW * 0.27"],
                ["=deckTop - 0.34", "=-deckW * 0.34"],
                ["=deckTop - 0.24", "=-deckW / 2"],
            ],
        },
        // Ground-level embankment profile.
        {
            id: "gradeProfile", type: "curve.points", output: false, closed: true,
            points: [
                ["=deckTop", "=-deckW / 2"],
                ["=deckTop", "=deckW / 2"],
                [0, "=deckW / 2 + 0.65"],
                [0, "=-deckW / 2 - 0.65"],
            ],
        },
        { id: "pathARaw", type: "path.points", output: false, points: [["=xA0", 0, 0], ["=xA1", 0, 0]] },
        { id: "pathA", type: "path.resample", output: false, path: "@pathARaw", count: "=divA + 1" },
        { id: "pathBRaw", type: "path.points", output: false, when: "=hasGap", points: [["=xB0", 0, 0], ["=xB1", 0, 0]] },
        { id: "pathB", type: "path.resample", output: false, when: "=hasGap", path: "@pathBRaw", count: "=divB + 1" },

        {
            id: "deckA", type: "mesh.sweep", output: false,
            path: "@pathA",
            profile: { switch: "=kind", cases: { grade: "@gradeProfile" }, default: "@girderProfile" },
            region: "deck",
        },
        {
            id: "deckB", type: "mesh.sweep", output: false, when: "=hasGap",
            path: "@pathB",
            profile: { switch: "=kind", cases: { grade: "@gradeProfile" }, default: "@girderProfile" },
            region: "deck",
        },

        // Road wearing surface (asphalt / concrete top).
        {
            id: "roadA", type: "mesh.box", output: false, when: "=!isGrade",
            size: ["=lenA", 0.08, "=roadW"], divisions: ["=divA", 1, 1],
            at: ["=cxA", "=deckTop + 0.04", 0], region: "road",
        },
        {
            id: "roadB", type: "mesh.box", output: false, when: "=!isGrade && hasGap",
            size: ["=lenB", 0.08, "=roadW"], divisions: ["=divB", 1, 1],
            at: ["=cxB", "=deckTop + 0.04", 0], region: "road",
        },
        {
            id: "roadGradeA", type: "mesh.box", output: false, when: "=isGrade",
            size: ["=lenA", 0.015, "=roadW"], divisions: ["=divA", 1, 1],
            at: ["=cxA", "=deckTop + 0.0075", 0], region: "road",
        },
        {
            id: "roadGradeB", type: "mesh.box", output: false, when: "=isGrade && hasGap",
            size: ["=lenB", 0.015, "=roadW"], divisions: ["=divB", 1, 1],
            at: ["=cxB", "=deckTop + 0.0075", 0], region: "road",
        },

        // ===== 2. Lane Markings & Surface Wear ================================================
        // Outer solid edge lines.
        {
            id: "edgeLinesA", type: "mesh.box", output: false, when: "=markings", repeat: "=dashCountA * 2",
            keep: "=rand(index, 1) > damage * 0.65",
            size: ["=lenA / dashCountA * 0.94", 0.008, 0.14],
            at: [
                "=xA0 + (floor(index / 2) + 0.5) * (lenA / dashCountA)",
                "=surfY + 0.004",
                "=(index % 2 == 0 ? 1 : -1) * (roadW / 2 - shoulderW + 0.12)",
            ],
            region: "stripe",
        },
        {
            id: "edgeLinesB", type: "mesh.box", output: false, when: "=markings && hasGap", repeat: "=dashCountB * 2",
            keep: "=rand(index, 2) > damage * 0.65",
            size: ["=lenB / dashCountB * 0.94", 0.008, 0.14],
            at: [
                "=xB0 + (floor(index / 2) + 0.5) * (lenB / dashCountB)",
                "=surfY + 0.004",
                "=(index % 2 == 0 ? 1 : -1) * (roadW / 2 - shoulderW + 0.12)",
            ],
            region: "stripe",
        },
        // Center yellow lines (either flanking the median or a double center line).
        {
            id: "centerLinesA", type: "mesh.box", output: false, when: "=markings", repeat: "=dashCountA * 2",
            keep: "=rand(index, 3) > damage * 0.6",
            size: ["=lenA / dashCountA * 0.94", 0.008, 0.11],
            at: [
                "=xA0 + (floor(index / 2) + 0.5) * (lenA / dashCountA)",
                "=surfY + 0.004",
                "=(index % 2 == 0 ? 1 : -1) * (divided ? medianW / 2 + 0.14 : 0.12)",
            ],
            region: "centerLine",
        },
        {
            id: "centerLinesB", type: "mesh.box", output: false, when: "=markings && hasGap", repeat: "=dashCountB * 2",
            keep: "=rand(index, 4) > damage * 0.6",
            size: ["=lenB / dashCountB * 0.94", 0.008, 0.11],
            at: [
                "=xB0 + (floor(index / 2) + 0.5) * (lenB / dashCountB)",
                "=surfY + 0.004",
                "=(index % 2 == 0 ? 1 : -1) * (divided ? medianW / 2 + 0.14 : 0.12)",
            ],
            region: "centerLine",
        },
        // Dashed lane dividers for 3+ lanes.
        {
            id: "laneDashesA", type: "mesh.box", output: false, when: "=markings && lanes >= 3",
            repeat: "=dashCountA * (lanes - 1)",
            keep: "=(!divided || (index % (lanes - 1) + 1) != floor(lanes / 2)) && rand(index, 5) > damage * 0.65",
            size: ["=lenA / dashCountA * 0.42", 0.008, 0.11],
            at: [
                "=xA0 + (floor(index / (lanes - 1)) + 0.5) * (lenA / dashCountA)",
                "=surfY + 0.004",
                "=((index % (lanes - 1) + 1) - lanes / 2) * laneWidth + (divided ? ((index % (lanes - 1) + 1) < lanes / 2 ? -medianW / 2 : medianW / 2) : 0)",
            ],
            region: "stripe",
        },
        {
            id: "laneDashesB", type: "mesh.box", output: false, when: "=markings && hasGap && lanes >= 3",
            repeat: "=dashCountB * (lanes - 1)",
            keep: "=(!divided || (index % (lanes - 1) + 1) != floor(lanes / 2)) && rand(index, 6) > damage * 0.65",
            size: ["=lenB / dashCountB * 0.42", 0.008, 0.11],
            at: [
                "=xB0 + (floor(index / (lanes - 1)) + 0.5) * (lenB / dashCountB)",
                "=surfY + 0.004",
                "=((index % (lanes - 1) + 1) - lanes / 2) * laneWidth + (divided ? ((index % (lanes - 1) + 1) < lanes / 2 ? -medianW / 2 : medianW / 2) : 0)",
            ],
            region: "stripe",
        },

        // Surface wear: patches, cracks, potholes.
        {
            id: "patchesA", type: "mesh.box", output: false, when: "=damage > 0.1", repeat: "=max(1, round(damage * lenA / 4))",
            size: ["=1.2 + rand(index, 10) * 2.4", 0.01, "=1.0 + rand(index, 11) * 1.8"],
            rotate: [0, "=(rand(index, 12) - 0.5) * 18", 0],
            at: ["=xA0 + 1.5 + rand(index, 13) * max(1, lenA - 3)", "=surfY + 0.003", "=(rand(index, 14) - 0.5) * (roadW - 2)"],
            region: "patch",
        },
        {
            id: "cracksA", type: "mesh.box", output: false, when: "=damage > 0.08", repeat: "=max(1, round(damage * lenA * 1.1))",
            size: ["=0.7 + rand(index, 15) * 2.2", 0.009, "=0.03 + rand(index, 16) * 0.04"],
            rotate: [0, "=(rand(index, 17) - 0.5) * 70", 0],
            at: ["=xA0 + 0.8 + rand(index, 18) * max(1, lenA - 1.6)", "=surfY + 0.004", "=(rand(index, 19) - 0.5) * (roadW - 1.2)"],
            region: "crack",
        },
        {
            id: "potholesA", type: "mesh.cylinder", output: false, when: "=damage > 0.25", repeat: "=max(1, round(damage * lenA / 6))",
            radius: "=0.25 + rand(index, 20) * 0.5", height: 0.014, segments: 10,
            scale: ["=0.7 + rand(index, 21) * 0.6", 1, 1],
            at: ["=xA0 + 1.5 + rand(index, 22) * max(1, lenA - 3)", "=surfY + 0.001", "=(rand(index, 23) - 0.5) * (roadW - 2.2)"],
            region: "pothole",
        },

        // ===== 3. Barriers & Median ===========================================================
        // Jersey barrier profile (swept along X).
        {
            id: "jerseyProf", type: "curve.points", output: false, closed: true,
            points: [
                ["=surfY", -0.26], ["=surfY + 0.08", -0.26], ["=surfY + 0.34", -0.15], ["=surfY + 0.84", -0.08],
                ["=surfY + 0.84", 0.08], ["=surfY + 0.34", 0.15], ["=surfY + 0.08", 0.26], ["=surfY", 0.26],
            ],
        },
        // Parapet profile (swept along X).
        {
            id: "parapetProf", type: "curve.points", output: false, closed: true,
            points: [
                ["=surfY", -0.22], ["=surfY + 0.92", -0.16], ["=surfY + 0.96", -0.18], ["=surfY + 1.02", -0.18],
                ["=surfY + 1.02", 0.18], ["=surfY + 0.96", 0.18], ["=surfY + 0.92", 0.16], ["=surfY", 0.22],
            ],
        },
        // Outer concrete barriers (Jersey or Parapet) on Span A.
        {
            id: "outerBarrierAL", type: "mesh.sweep", output: false, when: "=barrierStyle == 'jersey' || barrierStyle == 'parapet'",
            path: "@pathA", profile: { switch: "=barrierStyle", cases: { parapet: "@parapetProf" }, default: "@jerseyProf" },
            at: [0, 0, "=-barrierZ"], region: "barrier",
        },
        {
            id: "outerBarrierAR", type: "mesh.sweep", output: false, when: "=barrierStyle == 'jersey' || barrierStyle == 'parapet'",
            path: "@pathA", profile: { switch: "=barrierStyle", cases: { parapet: "@parapetProf" }, default: "@jerseyProf" },
            at: [0, 0, "=barrierZ"], region: "barrier",
        },
        {
            id: "outerBarrierBL", type: "mesh.sweep", output: false, when: "=hasGap && (barrierStyle == 'jersey' || barrierStyle == 'parapet')",
            path: "@pathB", profile: { switch: "=barrierStyle", cases: { parapet: "@parapetProf" }, default: "@jerseyProf" },
            at: [0, 0, "=-barrierZ"], region: "barrier",
        },
        {
            id: "outerBarrierBR", type: "mesh.sweep", output: false, when: "=hasGap && (barrierStyle == 'jersey' || barrierStyle == 'parapet')",
            path: "@pathB", profile: { switch: "=barrierStyle", cases: { parapet: "@parapetProf" }, default: "@jerseyProf" },
            at: [0, 0, "=barrierZ"], region: "barrier",
        },

        // Steel guardrail (posts + W-beam rail) on Span A & B.
        {
            id: "guardPostsA", type: "mesh.box", output: false, when: "=barrierStyle == 'guardrail'", repeat: "=postCountA * 2",
            keep: "=rand(index, 30) > damage * 0.35",
            size: [0.1, 0.78, 0.08],
            rotate: [0, 0, "=(rand(index, 31) - 0.5) * 14 * damage"],
            at: [
                "=xA0 + (floor(index / 2) + 0.5) * (lenA / postCountA)",
                "=surfY + 0.39",
                "=(index % 2 == 0 ? 1 : -1) * barrierZ",
            ],
            region: "metal",
        },
        {
            id: "guardRailA", type: "mesh.box", output: false, when: "=barrierStyle == 'guardrail'", repeat: 2,
            size: ["=lenA", 0.26, 0.06], divisions: ["=divA", 1, 1],
            at: ["=cxA", "=surfY + 0.58", "=(index == 0 ? 1 : -1) * (barrierZ - 0.06)"],
            region: "metal",
        },
        {
            id: "guardPostsB", type: "mesh.box", output: false, when: "=hasGap && barrierStyle == 'guardrail'", repeat: "=postCountB * 2",
            keep: "=rand(index, 32) > damage * 0.35",
            size: [0.1, 0.78, 0.08],
            rotate: [0, 0, "=(rand(index, 33) - 0.5) * 14 * damage"],
            at: [
                "=xB0 + (floor(index / 2) + 0.5) * (lenB / postCountB)",
                "=surfY + 0.39",
                "=(index % 2 == 0 ? 1 : -1) * barrierZ",
            ],
            region: "metal",
        },
        {
            id: "guardRailB", type: "mesh.box", output: false, when: "=hasGap && barrierStyle == 'guardrail'", repeat: 2,
            size: ["=lenB", 0.26, 0.06], divisions: ["=divB", 1, 1],
            at: ["=cxB", "=surfY + 0.58", "=(index == 0 ? 1 : -1) * (barrierZ - 0.06)"],
            region: "metal",
        },

        // Central divided median barrier.
        {
            id: "medianBarrierA", type: "mesh.sweep", output: false, when: "=divided",
            path: "@pathA", profile: "@jerseyProf",
            region: "barrier",
        },
        {
            id: "medianBarrierB", type: "mesh.sweep", output: false, when: "=divided && hasGap",
            path: "@pathB", profile: "@jerseyProf",
            region: "barrier",
        },

        // Neon skyway glowing edge & barrier strips.
        {
            id: "neonStripsA", type: "mesh.box", output: false, when: "=isNeon", repeat: 2,
            size: ["=lenA", 0.07, 0.05], divisions: ["=divA", 1, 1],
            at: ["=cxA", "=deckTop - 0.12", "=(index == 0 ? 1 : -1) * (deckW / 2 + 0.01)"],
            region: "glow",
        },
        {
            id: "neonStripsB", type: "mesh.box", output: false, when: "=isNeon && hasGap", repeat: 2,
            size: ["=lenB", 0.07, 0.05], divisions: ["=divB", 1, 1],
            at: ["=cxB", "=deckTop - 0.12", "=(index == 0 ? 1 : -1) * (deckW / 2 + 0.01)"],
            region: "glow",
        },

        // ===== 4. Support Piers (Elevated & Neon) =============================================
        // Footing plinths resting on y = 0.
        {
            id: "pierFootA", type: "mesh.box", output: false, when: "=isElevated || isNeon", repeat: "=pierCountA",
            size: [1.8, 0.45, "=deckW * 0.46"], radius: 0.05,
            at: ["=pierCountA == 1 ? cxA : xA0 + 1.6 + index * pierStepA", 0.225, 0],
            region: "deck",
        },
        {
            id: "pierColAL", type: "mesh.cylinder", output: false, when: "=isElevated || isNeon", repeat: "=pierCountA",
            radius: 0.48, height: "=max(0.5, deckBot - 0.65)", segments: 8,
            at: ["=pierCountA == 1 ? cxA : xA0 + 1.6 + index * pierStepA", 0.45, "=-deckW * 0.14"],
            region: "deck",
        },
        {
            id: "pierColAR", type: "mesh.cylinder", output: false, when: "=isElevated || isNeon", repeat: "=pierCountA",
            radius: 0.48, height: "=max(0.5, deckBot - 0.65)", segments: 8,
            at: ["=pierCountA == 1 ? cxA : xA0 + 1.6 + index * pierStepA", 0.45, "=deckW * 0.14"],
            region: "deck",
        },
        {
            id: "pierCapA", type: "mesh.box", output: false, when: "=isElevated || isNeon", repeat: "=pierCountA",
            size: [1.45, 0.65, "=deckW * 0.56"], radius: 0.06,
            at: ["=pierCountA == 1 ? cxA : xA0 + 1.6 + index * pierStepA", "=max(0.75, deckBot - 0.2)", 0],
            region: "deck",
        },
        // Pier B when midgap is active.
        {
            id: "pierFootB", type: "mesh.box", output: false, when: "=hasGap && (isElevated || isNeon)", repeat: "=pierCountB",
            size: [1.8, 0.45, "=deckW * 0.46"], radius: 0.05,
            at: ["=pierCountB == 1 ? cxB : xB0 + 1.6 + index * pierStepB", 0.225, 0],
            region: "deck",
        },
        {
            id: "pierColBL", type: "mesh.cylinder", output: false, when: "=hasGap && (isElevated || isNeon)", repeat: "=pierCountB",
            radius: 0.48, height: "=max(0.5, deckBot - 0.65)", segments: 8,
            at: ["=pierCountB == 1 ? cxB : xB0 + 1.6 + index * pierStepB", 0.45, "=-deckW * 0.14"],
            region: "deck",
        },
        {
            id: "pierColBR", type: "mesh.cylinder", output: false, when: "=hasGap && (isElevated || isNeon)", repeat: "=pierCountB",
            radius: 0.48, height: "=max(0.5, deckBot - 0.65)", segments: 8,
            at: ["=pierCountB == 1 ? cxB : xB0 + 1.6 + index * pierStepB", 0.45, "=deckW * 0.14"],
            region: "deck",
        },
        {
            id: "pierCapB", type: "mesh.box", output: false, when: "=hasGap && (isElevated || isNeon)", repeat: "=pierCountB",
            size: [1.45, 0.65, "=deckW * 0.56"], radius: 0.06,
            at: ["=pierCountB == 1 ? cxB : xB0 + 1.6 + index * pierStepB", "=max(0.75, deckBot - 0.2)", 0],
            region: "deck",
        },
        // Neon pier accent strips.
        {
            id: "pierNeonA", type: "mesh.box", output: false, when: "=isNeon", repeat: "=pierCountA * 2",
            size: [0.08, "=max(0.4, deckBot - 1.0)", 0.08],
            at: [
                "=pierCountA == 1 ? cxA : xA0 + 1.6 + floor(index / 2) * pierStepA",
                "=0.45 + max(0.4, deckBot - 1.0) / 2",
                "=(index % 2 == 0 ? 1 : -1) * (deckW * 0.14 + 0.48)",
            ],
            region: "glow",
        },

        // ===== 5. Cable-Stayed Pylons & Stay Cables ===========================================
        {
            id: "pylonFoot", type: "mesh.box", output: false, when: "=isCable", repeat: 2,
            size: [2.4, 0.55, 2.0], radius: 0.06,
            at: ["=cxA", 0.275, "=(index == 0 ? 1 : -1) * (deckW / 2 + 0.9)"],
            region: "deck",
        },
        {
            id: "pylonLegs", type: "mesh.box", output: false, when: "=isCable", repeat: 2,
            size: [1.35, "=deckTop + pylonHeight", 1.1], radius: 0.08,
            at: ["=cxA", "=(deckTop + pylonHeight) / 2", "=(index == 0 ? 1 : -1) * (deckW / 2 + 0.9)"],
            region: "deck",
        },
        {
            id: "pylonCrossTop", type: "mesh.box", output: false, when: "=isCable",
            size: [1.1, 1.0, "=deckW + 2.2"], radius: 0.06,
            at: ["=cxA", "=deckTop + pylonHeight - 1.2", 0],
            region: "deck",
        },
        {
            id: "pylonCrossMid", type: "mesh.box", output: false, when: "=isCable",
            size: [1.0, 0.8, "=deckW + 2.2"], radius: 0.05,
            at: ["=cxA", "=surfY + 5.8", 0],
            region: "deck",
        },
        // Fan of 4 stay cables per side, per direction (16 cables total).
        {
            id: "cablePath", type: "path.points", output: false, when: "=isCable",
            points: [[0, 0, 0], [1, 0, 0]],
        },
        {
            id: "stayCablesL", type: "mesh.cylinder", output: false, when: "=isCable", repeat: 8,
            radius: 0.045,
            height: "=hypot(lenA * 0.44 * ((index % 4 + 1) / 4), pylonHeight - 1.5 - (index % 4) * 1.1)",
            segments: 8,
            at: [
                "=cxA + (index < 4 ? -1 : 1) * (lenA * 0.44 * ((index % 4 + 1) / 4))",
                "=surfY",
                "=-deckW / 2 - 0.15",
            ],
            rotate: [0, 0, "=(index < 4 ? -1 : 1) * deg(atan2(lenA * 0.44 * ((index % 4 + 1) / 4), pylonHeight - 1.5 - (index % 4) * 1.1))"],
            region: "metal",
        },
        {
            id: "stayCablesR", type: "mesh.cylinder", output: false, when: "=isCable", repeat: 8,
            radius: 0.045,
            height: "=hypot(lenA * 0.44 * ((index % 4 + 1) / 4), pylonHeight - 1.5 - (index % 4) * 1.1)",
            segments: 8,
            at: [
                "=cxA + (index < 4 ? -1 : 1) * (lenA * 0.44 * ((index % 4 + 1) / 4))",
                "=surfY",
                "=deckW / 2 + 0.15",
            ],
            rotate: [0, 0, "=(index < 4 ? -1 : 1) * deg(atan2(lenA * 0.44 * ((index % 4 + 1) / 4), pylonHeight - 1.5 - (index % 4) * 1.1))"],
            region: "metal",
        },

        // ===== 6. Highway Light Poles =========================================================
        // Median twin-arm poles (at z = 0).
        {
            id: "medPolesA", type: "mesh.cone", output: false, when: "=lights == 'median'", repeat: "=poleCountA",
            bottomRadius: 0.1, topRadius: 0.055, height: 7.2, segments: 12,
            rotate: [0, 0, "=(rand(index, 40) - 0.5) * 10 * damage"],
            at: ["=xA0 + (index + 0.5) * (lenA / poleCountA)", "=surfY", 0],
            region: "metal",
        },
        {
            id: "medArmsA", type: "mesh.box", output: false, when: "=lights == 'median'", repeat: "=poleCountA",
            size: [0.07, 0.07, 3.2], radius: 0.02,
            at: ["=xA0 + (index + 0.5) * (lenA / poleCountA)", "=surfY + 7.1", 0],
            region: "metal",
        },
        {
            id: "medHeadsA", type: "mesh.box", output: false, when: "=lights == 'median'", repeat: "=poleCountA * 2",
            size: [0.28, 0.09, 0.55], radius: 0.03,
            at: ["=xA0 + (floor(index / 2) + 0.5) * (lenA / poleCountA)", "=surfY + 7.05", "=(index % 2 == 0 ? 1 : -1) * 1.55"],
            region: "metal",
        },
        {
            id: "medLampsA", type: "mesh.box", output: false, when: "=lights == 'median'", repeat: "=poleCountA * 2",
            keep: "=rand(index, 41) > damage * 0.55",
            size: [0.22, 0.03, 0.42],
            at: ["=xA0 + (floor(index / 2) + 0.5) * (lenA / poleCountA)", "=surfY + 7.0", "=(index % 2 == 0 ? 1 : -1) * 1.55"],
            region: "glow",
        },

        // Side single-arm poles (at z = ±barrierZ).
        {
            id: "sidePolesA", type: "mesh.cone", output: false, when: "=lights == 'sides'", repeat: "=poleCountA * 2",
            bottomRadius: 0.09, topRadius: 0.05, height: 6.8, segments: 12,
            rotate: [0, 0, "=(rand(index, 42) - 0.5) * 10 * damage"],
            at: ["=xA0 + (floor(index / 2) + 0.5) * (lenA / poleCountA)", "=surfY", "=(index % 2 == 0 ? 1 : -1) * barrierZ"],
            region: "metal",
        },
        {
            id: "sideArmsA", type: "mesh.box", output: false, when: "=lights == 'sides'", repeat: "=poleCountA * 2",
            size: [0.06, 0.06, 1.7], radius: 0.02,
            at: ["=xA0 + (floor(index / 2) + 0.5) * (lenA / poleCountA)", "=surfY + 6.7", "=(index % 2 == 0 ? 1 : -1) * (barrierZ - 0.8)"],
            region: "metal",
        },
        {
            id: "sideLampsA", type: "mesh.box", output: false, when: "=lights == 'sides'", repeat: "=poleCountA * 2",
            keep: "=rand(index, 43) > damage * 0.55",
            size: [0.24, 0.04, 0.48],
            at: ["=xA0 + (floor(index / 2) + 0.5) * (lenA / poleCountA)", "=surfY + 6.65", "=(index % 2 == 0 ? 1 : -1) * (barrierZ - 1.55)"],
            region: "glow",
        },

        // ===== 7. Overhead Sign Gantry ==========================================================
        {
            id: "gantryPosts", type: "mesh.box", output: false, when: "=overheadGantry", repeat: 2,
            size: [0.32, 6.6, 0.32], radius: 0.03,
            at: ["=gantryX", "=surfY + 3.3", "=(index == 0 ? 1 : -1) * (deckW / 2 - 0.2)"],
            region: "metal",
        },
        {
            id: "gantryBeam", type: "mesh.box", output: false, when: "=overheadGantry", repeat: 2,
            size: [0.24, 0.24, "=deckW"], radius: 0.02,
            at: ["=gantryX", "=surfY + 5.75 + index * 0.85", 0],
            region: "metal",
        },
        {
            id: "gantryStruts", type: "mesh.box", output: false, when: "=overheadGantry", repeat: "=max(4, round(deckW / 2))",
            size: [0.1, 0.85, 0.1],
            at: ["=gantryX", "=surfY + 6.175", "=-deckW / 2 + 0.6 + index * (deckW - 1.2) / max(1, round(deckW / 2) - 1)"],
            region: "metal",
        },
        {
            id: "gantrySigns", type: "mesh.box", output: false, when: "=overheadGantry", repeat: 2,
            size: [0.12, 1.55, "=min(3.6, roadW * 0.28)"], radius: 0.03,
            at: ["=gantryX + 0.22", "=surfY + 6.15", "=(index == 0 ? -1 : 1) * (roadW * 0.22)"],
            region: "sign",
        },
        {
            id: "gantrySignTrim", type: "mesh.box", output: false, when: "=overheadGantry", repeat: 2,
            size: [0.14, 0.12, "=min(3.2, roadW * 0.24)"],
            at: ["=gantryX + 0.23", "=surfY + 6.62", "=(index == 0 ? -1 : 1) * (roadW * 0.22)"],
            region: "stripe",
        },

        // ===== 8. Broken / Partial / Collapsed Details ========================================
        // Jagged sheared concrete teeth at broken end(s).
        {
            id: "breakTeethEnd", type: "mesh.box", output: false, when: "=hasEndBreak", repeat: 6,
            size: ["=0.35 + rand(index, 50) * 0.65", "=deckThick * (0.45 + rand(index, 51) * 0.5)", "=deckW / 6.2"],
            rotate: [0, "=(rand(index, 52) - 0.5) * 18", "=(rand(index, 53) - 0.5) * 14"],
            at: ["=xA1 + 0.15", "=deckTop - deckThick * 0.48", "=-deckW / 2 + (index + 0.5) * (deckW / 6)"],
            region: "deck",
        },
        {
            id: "breakTeethStart", type: "mesh.box", output: false, when: "=hasStartBreak", repeat: 6,
            size: ["=0.35 + rand(index, 54) * 0.65", "=deckThick * (0.45 + rand(index, 55) * 0.5)", "=deckW / 6.2"],
            rotate: [0, "=(rand(index, 56) - 0.5) * 18", "=(rand(index, 57) - 0.5) * 14"],
            at: ["=xA0 - 0.15", "=deckTop - deckThick * 0.48", "=-deckW / 2 + (index + 0.5) * (deckW / 6)"],
            region: "deck",
        },
        {
            id: "breakTeethGapB", type: "mesh.box", output: false, when: "=hasGap", repeat: 6,
            size: ["=0.35 + rand(index, 58) * 0.65", "=deckThick * (0.45 + rand(index, 59) * 0.5)", "=deckW / 6.2"],
            rotate: [0, "=(rand(index, 60) - 0.5) * 18", "=(rand(index, 61) - 0.5) * 14"],
            at: ["=xB0 - 0.15", "=deckTop - deckThick * 0.48", "=-deckW / 2 + (index + 0.5) * (deckW / 6)"],
            region: "deck",
        },

        // Exposed bent steel rebar rods protruding from sheared concrete faces.
        {
            id: "rebarEnd", type: "mesh.cylinder", output: false, when: "=hasEndBreak && exposedRebar", repeat: 10,
            radius: 0.024, height: "=0.6 + rand(index, 62) * 0.9", segments: 6,
            rotate: ["=(rand(index, 63) - 0.5) * 16", 0, "=-90 - (rand(index, 64) * 24)"],
            at: ["=xA1", "=deckTop - 0.15 - (index % 2) * (deckThick * 0.42)", "=-deckW * 0.42 + (index / 9) * (deckW * 0.84)"],
            region: "rebar",
        },
        {
            id: "rebarStart", type: "mesh.cylinder", output: false, when: "=hasStartBreak && exposedRebar", repeat: 10,
            radius: 0.024, height: "=0.6 + rand(index, 65) * 0.9", segments: 6,
            rotate: ["=(rand(index, 66) - 0.5) * 16", 0, "=90 + (rand(index, 67) * 24)"],
            at: ["=xA0", "=deckTop - 0.15 - (index % 2) * (deckThick * 0.42)", "=-deckW * 0.42 + (index / 9) * (deckW * 0.84)"],
            region: "rebar",
        },
        {
            id: "rebarGapB", type: "mesh.cylinder", output: false, when: "=hasGap && exposedRebar", repeat: 10,
            radius: 0.024, height: "=0.6 + rand(index, 68) * 0.9", segments: 6,
            rotate: ["=(rand(index, 69) - 0.5) * 16", 0, "=90 + (rand(index, 70) * 24)"],
            at: ["=xB0", "=deckTop - 0.15 - (index % 2) * (deckThick * 0.42)", "=-deckW * 0.42 + (index / 9) * (deckW * 0.84)"],
            region: "rebar",
        },

        // Slumped / collapsed deck slab at broken end (clamped safely above y = 0).
        {
            id: "slumpedSlabEnd", type: "mesh.box", output: false, when: "=hasEndBreak && collapseTilt > 0",
            size: ["=slabLen", "=deckThick * 0.72", "=deckW * 0.88"], radius: 0.06,
            rotate: [0, 0, "=-collapseTilt"],
            at: ["=xA1 + (slabLen / 2) * cos(rad(collapseTilt)) - 0.15", "=slabCenterY", 0],
            region: "deck",
        },
        {
            id: "slumpedRoadEnd", type: "mesh.box", output: false, when: "=hasEndBreak && collapseTilt > 0",
            size: ["=slabLen * 0.96", 0.07, "=roadW * 0.88"],
            rotate: [0, 0, "=-collapseTilt"],
            at: ["=xA1 + (slabLen / 2) * cos(rad(collapseTilt)) - 0.15 + (deckThick * 0.36) * sin(rad(collapseTilt))", "=slabCenterY + (deckThick * 0.36) * cos(rad(collapseTilt)) + 0.03", 0],
            region: "road",
        },
        {
            id: "slumpedSlabGapB", type: "mesh.box", output: false, when: "=hasGap && collapseTilt > 0",
            size: ["=slabLen", "=deckThick * 0.72", "=deckW * 0.88"], radius: 0.06,
            rotate: [0, 0, "=collapseTilt"],
            at: ["=xB0 - (slabLen / 2) * cos(rad(collapseTilt)) + 0.15", "=slabCenterY", 0],
            region: "deck",
        },

        // Fallen concrete rubble resting on y = 0 beneath the break.
        {
            id: "rubbleRaw", type: "mesh.box", output: false, when: "=broken != 'none' && rubble", repeat: 12,
            size: ["=0.55 + rand(index, 71) * 1.1", "=0.22 + rand(index, 72) * 0.38", "=0.5 + rand(index, 73) * 0.9"],
            radius: 0.04,
            rotate: ["=(rand(index, 74) - 0.5) * 14", "=rand(index, 75) * 180", "=(rand(index, 76) - 0.5) * 14"],
            at: [
                "=hasStartBreak && index % 2 == 0 ? xA0 - 1.5 + (rand(index, 77) - 0.5) * 4 : xA1 + 1.5 + (rand(index, 78) - 0.5) * 4.5",
                "=(0.22 + rand(index, 72) * 0.38) / 2 + 0.05",
                "=(rand(index, 79) - 0.5) * deckW * 0.95",
            ],
            region: "deck",
        },
        { id: "rubbleChunks", type: "deform.clamp", output: false, when: "=broken != 'none' && rubble", mesh: "@rubbleRaw", min: 0 },

        // ===== 9. Join, Curve Bend, and Orient along +Z =======================================
        {
            id: "joined", type: "geo.join", output: false,
            meshes: [
                "@deckA", "@deckB", "@roadA", "@roadB", "@roadGradeA", "@roadGradeB",
                "@edgeLinesA", "@edgeLinesB", "@centerLinesA", "@centerLinesB",
                "@laneDashesA", "@laneDashesB", "@patchesA", "@cracksA", "@potholesA",
                "@outerBarrierAL", "@outerBarrierAR", "@outerBarrierBL", "@outerBarrierBR",
                "@guardPostsA", "@guardRailA", "@guardPostsB", "@guardRailB",
                "@medianBarrierA", "@medianBarrierB", "@neonStripsA", "@neonStripsB",
                "@pierFootA", "@pierColAL", "@pierColAR", "@pierCapA",
                "@pierFootB", "@pierColBL", "@pierColBR", "@pierCapB", "@pierNeonA",
                "@pylonFoot", "@pylonLegs", "@pylonCrossTop", "@pylonCrossMid", "@stayCablesL", "@stayCablesR",
                "@medPolesA", "@medArmsA", "@medHeadsA", "@medLampsA",
                "@sidePolesA", "@sideArmsA", "@sideLampsA",
                "@gantryPosts", "@gantryBeam", "@gantryStruts", "@gantrySigns", "@gantrySignTrim",
                "@breakTeethEnd", "@breakTeethStart", "@breakTeethGapB",
                "@rebarEnd", "@rebarStart", "@rebarGapB",
                "@slumpedSlabEnd", "@slumpedRoadEnd", "@slumpedSlabGapB", "@rubbleChunks",
            ],
        },
        { id: "bent", type: "deform.bend", output: false, mesh: "@joined", angle: "=curveAngle", width: "=L" },
        { id: "highway", type: "geo.transform", mesh: "@bent", rotate: [0, -90, 0] },
    ],
    limits: { maxSize: 65, minSize: 1, maxTriangles: 55000 },
};

export default highwaySectionDef;
