import type { ObjectDef } from "../mesha_object";

// A procedural lakeside or oceanside Marine Dock facing +Z (shore at -Z, water end at +Z),
// centered on X = 0, resting cleanly on y = 0 at the bottom of its pilings or pontoons.
//
//         [=====]              <- optional pier-head shade shelter & nautical lanterns
//     _    | |    _            <- tall mooring pilings w/ caps, rope wraps & sagging rope rail
//   =|=============|=          <- T-head / L-wing / finger slips / straight pier w/ individual planks
//    |   X     X   |   ||      <- stringers, cross-bracing (or floating pontoons), swim ladder
//    |_____________|___||__    <- y = 0 (seabed / water bottom)
//
// Styles:
// - straight: classic straight pier from shore (-Z) to water (+Z)
// - tee:      straight main stem ending in a wide T-head cross-dock
// - ell:      straight main stem with an L-wing extending toward +X
// - finger:   marina pier with 1-3 pairs of perpendicular finger slips

const dockDef: ObjectDef = {
    id: "architecture.dock",
    name: "Marine Dock",
    category: "Architecture",
    tags: [
        "dock", "pier", "wharf", "jetty", "marina", "pontoon", "boathouse",
        "waterfront", "lakeside", "oceanside", "harbor", "pilings", "boardwalk",
    ],
    description: "A lakeside or oceanside dock with straight, T-head, L-wing, or finger-slip layouts, timber pilings with cross-bracing or floating pontoons, individual plank decking, mooring cleats, rope wraps, bumpers, swim ladder, dock box, bench, lighting, optional gangway ramp, and pier-head shelter.",
    featured: [
        "style", "foundation", "length", "width", "deckHeight",
        "railStyle", "lighting", "hasShelter", "hasRamp", "deckFinish",
    ],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Layout & Structure" },
        { id: "details", label: "Marine Hardware & Props" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Layout & Structure ---
        { id: "style", label: "Layout", type: "enum", default: "tee", options: ["straight", "tee", "ell", "finger"], optionLabels: ["Straight pier", "T-head pier", "L-shaped dock", "Finger-slip marina"], group: "layout" },
        { id: "foundation", label: "Foundation", type: "enum", default: "piling", options: ["piling", "floating"], optionLabels: ["Timber / concrete pilings", "Floating pontoons"], group: "layout" },

        // --- Dimensions ---
        { id: "length", label: "Pier length", type: "number", default: 12.4, min: 5.8, max: 24.0, unit: "m", group: "size" },
        { id: "width", label: "Walkway width", type: "number", default: 2.6, min: 1.5, max: 4.8, unit: "m", group: "size" },
        { id: "deckHeight", label: "Deck height", type: "number", default: 1.85, min: 0.58, max: 3.4, unit: "m", group: "size", description: "Height of the deck top above y = 0." },
        { id: "wingLength", label: "Wing span", type: "number", default: 7.4, min: 3.8, max: 14.0, unit: "m", group: "size", visibleIf: "=style == 'tee' || style == 'ell'", description: "Total length of the T-head or L-wing." },
        { id: "wingWidth", label: "Wing depth", type: "number", default: 2.8, min: 1.7, max: 4.6, unit: "m", group: "size", visibleIf: "=style == 'tee' || style == 'ell'" },
        { id: "slipCount", label: "Slip pairs", type: "int", default: 2, min: 1, max: 3, group: "layout", visibleIf: "=style == 'finger'", description: "Number of finger slips projecting from each side." },
        { id: "fingerLength", label: "Finger length", type: "number", default: 4.2, min: 2.4, max: 6.8, unit: "m", group: "size", visibleIf: "=style == 'finger'" },

        // --- Structure details ---
        { id: "pilingRadius", label: "Piling radius", type: "number", default: 0.15, min: 0.09, max: 0.24, unit: "m", group: "layout" },
        { id: "pilingRise", label: "Piling rise", type: "number", default: 1.05, min: 0.35, max: 1.75, unit: "m", group: "layout", description: "How far pilings rise above the deck." },
        { id: "hasBracing", label: "Cross-bracing", type: "bool", default: true, group: "layout", visibleIf: "=foundation == 'piling'", description: "Diagonal bracing between pilings beneath the deck." },
        { id: "railStyle", label: "Railing", type: "enum", default: "rope", options: ["none", "rope", "timber"], optionLabels: ["Open dock", "Sagging hemp rope", "Timber guardrail"], group: "layout" },
        { id: "hasRamp", label: "Shore gangway ramp", type: "bool", default: false, group: "layout", description: "Sloped approach ramp at the shore (-Z) end." },

        // --- Marine Hardware & Props ---
        { id: "lighting", label: "Dock lighting", type: "enum", default: "lantern", options: ["none", "bollard", "lantern", "solar"], optionLabels: ["Unlit", "Bollard lamps", "Nautical lanterns", "Piling solar caps"], group: "details" },
        { id: "hasCleats", label: "Mooring cleats", type: "bool", default: true, group: "details" },
        { id: "hasBumpers", label: "Side bumpers", type: "bool", default: true, group: "details" },
        { id: "hasRopeWraps", label: "Piling rope wraps", type: "bool", default: true, group: "details" },
        { id: "hasLadder", label: "Swim ladder", type: "bool", default: true, group: "details" },
        { id: "hasLifeRing", label: "Lifebuoy ring", type: "bool", default: true, group: "details" },
        { id: "hasDockBox", label: "Storage dock box", type: "bool", default: true, group: "details" },
        { id: "hasBench", label: "Waterfront bench", type: "bool", default: true, group: "details" },
        { id: "hasShelter", label: "Pier-head shelter", type: "bool", default: false, group: "details", visibleIf: "=style == 'tee' || style == 'straight'", description: "Open timber canopy at the water end." },

        // --- Materials ---
        { id: "deckFinish", label: "Deck planks", type: "material", default: "wood.weathered", materials: ["wood", "composite", "masonry.concrete"], group: "materials" },
        { id: "frameFinish", label: "Frame & bracing", type: "material", default: "wood.charred", materials: ["wood", "metal.rust", "metal.gunmetal", "masonry.concrete", "masonry.darkConcrete"], group: "materials" },
        { id: "pilingFinish", label: "Pilings", type: "material", default: "wood.sleeper", materials: ["wood", "masonry.concrete", "masonry.darkConcrete", "metal.rustDark", "metal.rust", "metal.gunmetal"], group: "materials" },
        { id: "hardwareFinish", label: "Metal hardware", type: "material", default: "metal.gunmetal", materials: ["metal.gunmetal", "metal.steel", "metal.bronze", "metal.brass", "metal.rust", "metal.black", "metal.zinc"], group: "materials" },
        { id: "roofFinish", label: "Shelter roof", type: "material", default: "roofing.seam", materials: ["roofing", "metal.corrugated", "metal.corrugatedRust", "wood.cedar"], group: "materials", visibleIf: "=hasShelter && (style == 'tee' || style == 'straight')" },
    ],
    derived: {
        L: "=length",
        W: "=width",
        halfW: "=W * 0.5",
        isStraight: "=style == 'straight'",
        isTee: "=style == 'tee'",
        isEll: "=style == 'ell'",
        isFinger: "=style == 'finger'",
        hasWing: "=style == 'tee' || style == 'ell'",
        isPiling: "=foundation == 'piling'",
        isFloating: "=foundation == 'floating'",

        // Deck elevations (pilings / pontoons rest cleanly on y = 0)
        plankT: 0.048,
        plankW: 0.22,
        plankGap: 0.018,
        plankPitch: "=plankW + plankGap",
        stringerH: 0.22,
        stringerW: 0.12,
        deckTopY: "=deckHeight",
        plankY: "=deckTopY - plankT * 0.5",
        stringerY: "=deckTopY - plankT - stringerH * 0.5",
        frameBottomY: "=max(deckTopY - plankT - stringerH, 0.22)",
        curbH: 0.085,
        curbW: 0.10,
        curbY: "=deckTopY + curbH * 0.5",

        // Longitudinal span (shore at -Z, water end at +Z)
        mainBackZ: "=-L * 0.5",
        mainFrontZ: "=L * 0.5",
        stemLen: "=hasWing ? max(L - wingWidth, 2.6) : L",
        stemEndZ: "=mainBackZ + stemLen",
        stemCenterZ: "=mainBackZ + stemLen * 0.5",
        stemPlankN: "=max(floor(stemLen / plankPitch), 6)",
        stemStepZ: "=stemLen / stemPlankN",

        // T-head / L-wing coordinates (flush against stemEndZ with zero plank overlap)
        wingEffLen: "=max(wingLength, W + 1.4)",
        wingCenterX: "=isEll ? (-halfW + wingEffLen * 0.5) : 0",
        wingMinX: "=wingCenterX - wingEffLen * 0.5",
        wingMaxX: "=wingCenterX + wingEffLen * 0.5",
        wingCenterZ: "=mainFrontZ - wingWidth * 0.5",
        wingBackZ: "=mainFrontZ - wingWidth",
        wingPlankN: "=max(floor(wingEffLen / plankPitch), 6)",
        wingStepX: "=wingEffLen / wingPlankN",

        // Finger slip dimensions
        fingerW: 1.15,
        fingerPlankN: "=max(floor(fingerLength / plankPitch), 4)",
        fingerStepX: "=fingerLength / fingerPlankN",
        slipPitch: "=(L - 2.4) / max(slipCount, 1)",
        slipFirstZ: "=mainBackZ + 1.6 + (L - 2.4 - (slipCount - 1) * slipPitch) * 0.5",

        // Piling stations along main stem
        pilingOffsetX: "=halfW + pilingRadius * 0.92",
        stemBayN: "=max(round(stemLen / 3.2), 2)",
        stemBayStep: "=stemLen / stemBayN",
        pilingH: "=deckTopY + pilingRise",
        pilingRiseTopY: "=pilingH",

        // Floating pontoon geometry
        pontoonH: "=frameBottomY",
        pontoonY: "=pontoonH * 0.5",
        pontoonN: "=max(round(stemLen / 2.8), 2)",
        pontoonStepZ: "=stemLen / pontoonN",

        // Shore approach ramp (connects mainBackZ at deckTopY down to y >= 0.002)
        rampLen: "=clamp(deckHeight * 2.8, 2.2, 6.2)",
        rampThick: 0.08,
        rampRunY: "=max(deckTopY - plankT, 0.2)",
        rampHyp: "=sqrt(rampLen * rampLen + rampRunY * rampRunY)",
        rampPitch: "=deg(atan2(rampRunY, rampLen))",
        rampMidZ: "=mainBackZ - rampLen * 0.5",
        rampMidY: "=rampRunY * 0.5 + rampThick * 0.56",

        // Shelter / canopy at pier head
        shelterW: "=isTee ? min(wingEffLen * 0.72, 5.2) : min(W * 0.96, 3.8)",
        shelterD: "=isTee ? min(wingWidth * 0.92, 3.2) : min(stemLen * 0.36, 3.6)",
        shelterZ: "=isTee ? wingCenterZ : (mainFrontZ - shelterD * 0.5 - 0.15)",
        shelterH: 2.35,
        shelterRoofY: "=deckTopY + shelterH",

        // Props placement (adapts cleanly to tee, ell, straight, finger)
        headZ: "=hasWing ? wingCenterZ : (mainFrontZ - 1.15)",
        boxX: "=isTee ? (wingMinX + 0.85) : (isEll ? (wingMaxX - 0.85) : (halfW - 0.42))",
        boxZ: "=hasWing ? (wingBackZ + 0.42) : (mainFrontZ - 2.35)",
        benchX: "=isTee ? (wingMaxX - 1.15) : (isEll ? (wingCenterX + 0.2) : (-halfW + 0.48))",
        benchZ: "=hasWing ? (wingBackZ + 0.46) : (mainFrontZ - 1.05)",
        ladderX: "=isTee ? (wingMaxX - 0.65) : (isEll ? (wingMaxX - 0.65) : halfW)",
        ladderZ: "=hasWing ? mainFrontZ : (mainFrontZ - 1.4)",
        ringX: "=hasWing ? (wingMinX + 0.25) : -pilingOffsetX",
        ringZ: "=hasWing ? (wingCenterZ + 0.4) : (mainFrontZ - 0.5)",
    },
    rules: [
        { check: "=wingLength >= width + 1.2 || (style != 'tee' && style != 'ell')", message: "Wing span must be wider than the main walkway." },
        { check: "=length >= wingWidth + 2.4 || (style != 'tee' && style != 'ell')", message: "Pier length must leave room for the stem behind the wing." },
        { check: "=deckHeight >= 0.55", message: "Deck height must leave clearance for structural framing." },
        { check: "=pilingRadius * 2 <= width * 0.45", message: "Pilings are too thick for the walkway width." },
    ],
    regions: {
        deck: { label: "Deck planks", material: "=deckFinish" },
        frame: { label: "Stringers, curbs & bracing", material: "=frameFinish" },
        piling: { label: "Pilings", material: "=pilingFinish" },
        hardware: { label: "Cleats, collars & brackets", material: "=hardwareFinish" },
        pontoon: { label: "Floating pontoons & bumpers", material: "rubber.black" },
        rope: { label: "Mooring ropes & wraps", material: "fabric.oatmeal" },
        buoy: { label: "Lifebuoy ring", material: "composite.orange" },
        lampWarm: { label: "Warm dock lights", material: "glow.warmWhite" },
        lampAmber: { label: "Lantern glow", material: "glow.amber" },
        roof: { label: "Shelter roof", material: "=roofFinish" },
        white: { label: "Dock box", material: "paint.white" },
        bench: { label: "Waterfront bench", material: "wood.teak" },
        steel: { label: "Swim ladder", material: "metal.aluminum" },
    },
    presets: [
        {
            name: "Oceanside T-pier",
            values: {
                style: "tee", foundation: "piling", length: 13.0, width: 2.8, deckHeight: 2.1,
                wingLength: 8.2, wingWidth: 3.0, pilingRadius: 0.16, pilingRise: 1.1,
                hasBracing: true, railStyle: "rope", lighting: "lantern", hasCleats: true,
                hasBumpers: true, hasRopeWraps: true, hasLadder: true, hasLifeRing: true,
                hasDockBox: true, hasBench: true, hasRamp: false, hasShelter: false,
                deckFinish: "wood.weathered", frameFinish: "wood.charred",
                pilingFinish: "wood.sleeper", hardwareFinish: "metal.gunmetal",
            },
        },
        {
            name: "Lakeside cottage dock",
            values: {
                style: "ell", foundation: "piling", length: 9.6, width: 2.1, deckHeight: 0.96,
                wingLength: 5.2, wingWidth: 2.2, pilingRadius: 0.12, pilingRise: 0.72,
                hasBracing: true, railStyle: "none", lighting: "solar", hasCleats: true,
                hasBumpers: true, hasRopeWraps: true, hasLadder: true, hasLifeRing: false,
                hasDockBox: false, hasBench: true, hasRamp: false,
                deckFinish: "wood.oak", frameFinish: "wood.walnut",
                pilingFinish: "wood.weathered", hardwareFinish: "metal.bronze",
            },
        },
        {
            name: "Marina finger slips",
            values: {
                style: "finger", foundation: "floating", length: 15.0, width: 2.5, deckHeight: 0.64,
                slipCount: 2, fingerLength: 4.4, pilingRadius: 0.15, pilingRise: 1.35,
                railStyle: "none", lighting: "bollard", hasCleats: true,
                hasBumpers: true, hasRopeWraps: false, hasLadder: false, hasLifeRing: true,
                hasDockBox: true, hasBench: false, hasRamp: true,
                deckFinish: "composite.grey", frameFinish: "metal.gunmetal",
                pilingFinish: "masonry.darkConcrete", hardwareFinish: "metal.steel",
            },
        },
        {
            name: "Harbor fishing pier",
            values: {
                style: "straight", foundation: "piling", length: 16.0, width: 3.6, deckHeight: 2.55,
                pilingRadius: 0.18, pilingRise: 1.05, hasBracing: true, railStyle: "timber",
                lighting: "lantern", hasCleats: true, hasBumpers: true, hasRopeWraps: true,
                hasLadder: true, hasLifeRing: true, hasDockBox: true, hasBench: true,
                hasRamp: false, hasShelter: true,
                deckFinish: "wood.weathered", frameFinish: "wood.walnut",
                pilingFinish: "wood.sleeper", hardwareFinish: "metal.rust",
                roofFinish: "roofing.seam",
            },
        },
        {
            name: "Weathered salvage dock",
            values: {
                style: "straight", foundation: "piling", length: 11.2, width: 2.4, deckHeight: 1.75,
                pilingRadius: 0.15, pilingRise: 1.25, hasBracing: true, railStyle: "rope",
                lighting: "none", hasCleats: true, hasBumpers: false, hasRopeWraps: true,
                hasLadder: false, hasLifeRing: false, hasDockBox: false, hasBench: false,
                hasRamp: true, hasShelter: false,
                deckFinish: "wood.charred", frameFinish: "metal.rust",
                pilingFinish: "metal.rustDark", hardwareFinish: "metal.rust",
            },
        },
    ],
    nodes: [
        // --- 1. Main Stem Planks, Stringers & Rim Fascia ---
        {
            id: "stemPlankUnit", type: "mesh.box", output: false,
            size: ["=W", "=plankT", "=plankW"], radius: 0.006, segments: 1,
        },
        {
            id: "stemPlanks", type: "geo.transform",
            mesh: "@stemPlankUnit", repeat: "=stemPlankN",
            at: [0, "=plankY", "=mainBackZ + (index + 0.5) * stemStepZ"],
            region: "deck", output: true,
        },
        // Three longitudinal stringers beneath the main stem deck
        {
            id: "stemStringerCenter", type: "mesh.box",
            size: ["=stringerW", "=stringerH", "=stemLen"], radius: 0.012,
            at: [0, "=stringerY", "=stemCenterZ"], region: "frame", output: true,
        },
        {
            id: "stemFasciaSingle", type: "mesh.box", output: false,
            size: ["=stringerW", "=stringerH + plankT * 0.6", "=stemLen"], radius: 0.012,
            at: ["=halfW - stringerW * 0.45", "=stringerY + plankT * 0.3", "=stemCenterZ"],
        },
        {
            id: "stemFascia", type: "instance.mirror",
            mesh: "@stemFasciaSingle", axis: "x", region: "frame", output: true,
        },
        // Edge curb / toe-rail along main stem
        {
            id: "stemCurbSingle", type: "mesh.box", output: false,
            size: ["=curbW", "=curbH", "=stemLen"], radius: 0.012,
            at: ["=halfW - curbW * 0.5", "=curbY", "=stemCenterZ"],
        },
        {
            id: "stemCurbs", type: "instance.mirror",
            mesh: "@stemCurbSingle", axis: "x", region: "frame", output: true,
        },
        // Rubber side fenders/bumpers along main stem fascia
        {
            id: "stemBumperSingle", type: "mesh.box", when: "=hasBumpers", output: false,
            size: [0.06, "=stringerH * 0.72", "=stemLen * 0.96"], radius: 0.022,
            at: ["=halfW + 0.032", "=stringerY + 0.02", "=stemCenterZ"],
        },
        {
            id: "stemBumpers", type: "instance.mirror", when: "=hasBumpers",
            mesh: "@stemBumperSingle", axis: "x", region: "pontoon", output: true,
        },

        // --- 2. T-Head / L-Wing Deck (flush at stemEndZ, zero plank overlap) ---
        {
            id: "wingPlankUnit", type: "mesh.box", when: "=hasWing", output: false,
            size: ["=plankW", "=plankT", "=wingWidth"], radius: 0.006, segments: 1,
        },
        {
            id: "wingPlanks", type: "geo.transform", when: "=hasWing",
            mesh: "@wingPlankUnit", repeat: "=wingPlankN",
            at: ["=wingMinX + (index + 0.5) * wingStepX", "=plankY", "=wingCenterZ"],
            region: "deck", output: true,
        },
        {
            id: "wingStringerFront", type: "mesh.box", when: "=hasWing",
            size: ["=wingEffLen", "=stringerH + plankT * 0.6", "=stringerW"], radius: 0.012,
            at: ["=wingCenterX", "=stringerY + plankT * 0.3", "=mainFrontZ - stringerW * 0.45"],
            region: "frame", output: true,
        },
        {
            id: "wingStringerMid", type: "mesh.box", when: "=hasWing",
            size: ["=wingEffLen", "=stringerH", "=stringerW"], radius: 0.012,
            at: ["=wingCenterX", "=stringerY", "=wingCenterZ"], region: "frame", output: true,
        },
        {
            id: "wingStringerBack", type: "mesh.box", when: "=hasWing",
            size: ["=wingEffLen", "=stringerH", "=stringerW"], radius: 0.012,
            at: ["=wingCenterX", "=stringerY", "=wingBackZ + stringerW * 0.45"],
            region: "frame", output: true,
        },
        {
            id: "wingEndFasciaSingle", type: "mesh.box", when: "=hasWing",
            size: ["=stringerW", "=stringerH + plankT * 0.6", "=wingWidth"], radius: 0.012,
            at: ["=wingMinX + stringerW * 0.45", "=stringerY + plankT * 0.3", "=wingCenterZ"],
            region: "frame", output: true,
        },
        {
            id: "wingEndFasciaRight", type: "mesh.box", when: "=hasWing",
            size: ["=stringerW", "=stringerH + plankT * 0.6", "=wingWidth"], radius: 0.012,
            at: ["=wingMaxX - stringerW * 0.45", "=stringerY + plankT * 0.3", "=wingCenterZ"],
            region: "frame", output: true,
        },
        {
            id: "wingFrontBumper", type: "mesh.box", when: "=hasWing && hasBumpers",
            size: ["=wingEffLen * 0.96", "=stringerH * 0.72", 0.06], radius: 0.022,
            at: ["=wingCenterX", "=stringerY + 0.02", "=mainFrontZ + 0.032"],
            region: "pontoon", output: true,
        },

        // --- 3. Finger-Slip Marina Wings (paired projecting fingers) ---
        {
            id: "fingerPlankUnit", type: "mesh.box", when: "=isFinger", output: false,
            size: ["=plankW", "=plankT", "=fingerW"], radius: 0.006, segments: 1,
        },
        {
            id: "fingerOnePlanks", type: "geo.transform", when: "=isFinger", output: false,
            mesh: "@fingerPlankUnit", repeat: "=fingerPlankN",
            at: ["=halfW + (index + 0.5) * fingerStepX", "=plankY", 0],
        },
        {
            id: "fingerOneFrame", type: "mesh.box", when: "=isFinger", output: false,
            size: ["=fingerLength", "=stringerH", "=fingerW - 0.04"], radius: 0.016,
            at: ["=halfW + fingerLength * 0.5", "=stringerY", 0], region: "frame",
        },
        {
            id: "fingerOneBumper", type: "mesh.box", when: "=isFinger && hasBumpers", output: false,
            size: ["=fingerLength * 0.96", "=stringerH * 0.72", 0.055], radius: 0.02,
            at: ["=halfW + fingerLength * 0.5", "=stringerY + 0.02", "=fingerW * 0.5 + 0.02"],
            region: "pontoon",
        },
        {
            id: "fingerOnePontoon", type: "mesh.box", when: "=isFinger && isFloating", output: false,
            size: ["=fingerLength * 0.88", "=pontoonH", "=fingerW * 0.82"], radius: 0.05,
            at: ["=halfW + fingerLength * 0.5", "=pontoonY", 0], region: "pontoon",
        },
        {
            id: "fingerOneTipPiling", type: "mesh.cylinder", when: "=isFinger", output: false,
            radius: "=pilingRadius * 0.88", height: "=pilingH", segments: 14, bevel: 0.015,
            at: ["=halfW + fingerLength + pilingRadius * 0.78", 0, 0], region: "piling",
        },
        {
            id: "fingerOneCap", type: "mesh.cone", when: "=isFinger", output: false,
            bottomRadius: "=pilingRadius * 0.96", topRadius: 0.01, height: 0.14, segments: 14,
            at: ["=halfW + fingerLength + pilingRadius * 0.78", "=pilingH", 0], region: "hardware",
        },
        // Preserve child materials on finger units by splitting deck & non-deck
        {
            id: "fingerPlanksMirror", type: "instance.mirror", when: "=isFinger", output: false,
            mesh: "@fingerOnePlanks", axis: "x",
        },
        {
            id: "fingerPlanksAll", type: "geo.transform", when: "=isFinger",
            mesh: "@fingerPlanksMirror", repeat: "=slipCount",
            at: [0, 0, "=slipFirstZ + index * slipPitch"], region: "deck", output: true,
        },
        {
            id: "fingerFramesMirror", type: "instance.mirror", when: "=isFinger", output: false,
            mesh: "@fingerOneFrame", axis: "x",
        },
        {
            id: "fingerFramesAll", type: "geo.transform", when: "=isFinger",
            mesh: "@fingerFramesMirror", repeat: "=slipCount",
            at: [0, 0, "=slipFirstZ + index * slipPitch"], region: "frame", output: true,
        },
        {
            id: "fingerBumpersMirror", type: "instance.mirror", when: "=isFinger && hasBumpers", output: false,
            mesh: "@fingerOneBumper", axis: "x",
        },
        {
            id: "fingerBumpersAll", type: "geo.transform", when: "=isFinger && hasBumpers",
            mesh: "@fingerBumpersMirror", repeat: "=slipCount",
            at: [0, 0, "=slipFirstZ + index * slipPitch"], region: "pontoon", output: true,
        },
        {
            id: "fingerPontoonsMirror", type: "instance.mirror", when: "=isFinger && isFloating", output: false,
            mesh: "@fingerOnePontoon", axis: "x",
        },
        {
            id: "fingerPontoonsAll", type: "geo.transform", when: "=isFinger && isFloating",
            mesh: "@fingerPontoonsMirror", repeat: "=slipCount",
            at: [0, 0, "=slipFirstZ + index * slipPitch"], region: "pontoon", output: true,
        },
        {
            id: "fingerPilingsMirror", type: "instance.mirror", when: "=isFinger", output: false,
            mesh: "@fingerOneTipPiling", axis: "x",
        },
        {
            id: "fingerPilingsAll", type: "geo.transform", when: "=isFinger",
            mesh: "@fingerPilingsMirror", repeat: "=slipCount",
            at: [0, 0, "=slipFirstZ + index * slipPitch"], region: "piling", output: true,
        },
        {
            id: "fingerCapsMirror", type: "instance.mirror", when: "=isFinger", output: false,
            mesh: "@fingerOneCap", axis: "x",
        },
        {
            id: "fingerCapsAll", type: "geo.transform", when: "=isFinger",
            mesh: "@fingerCapsMirror", repeat: "=slipCount",
            at: [0, 0, "=slipFirstZ + index * slipPitch"], region: "hardware", output: true,
        },

        // --- 4. Pilings, Caps, Rope Wraps & Cross-Bracing (standing cleanly on y = 0) ---
        {
            id: "pilingSingle", type: "mesh.cylinder", output: false,
            radius: "=pilingRadius", height: "=pilingH", segments: 14, bevel: 0.015,
            at: ["=pilingOffsetX", 0, 0],
        },
        {
            id: "pilingPair", type: "instance.mirror", output: false,
            mesh: "@pilingSingle", axis: "x",
        },
        {
            id: "stemPilings", type: "geo.transform",
            mesh: "@pilingPair", repeat: "=stemBayN + 1",
            at: [0, 0, "=mainBackZ + index * stemBayStep"],
            region: "piling", output: true,
        },
        // Steel guide collars around pilings on floating docks
        {
            id: "guideCollarSingle", type: "mesh.torus", when: "=isFloating", output: false,
            major: "=pilingRadius + 0.045", minor: 0.03, segments: 16, sides: 8,
            at: ["=pilingOffsetX", "=stringerY", 0],
        },
        {
            id: "guideCollarPair", type: "instance.mirror", when: "=isFloating", output: false,
            mesh: "@guideCollarSingle", axis: "x",
        },
        {
            id: "stemGuideCollars", type: "geo.transform", when: "=isFloating",
            mesh: "@guideCollarPair", repeat: "=stemBayN + 1",
            at: [0, 0, "=mainBackZ + index * stemBayStep"],
            region: "hardware", output: true,
        },
        // Conical piling caps (or glowing solar caps when lighting == 'solar')
        {
            id: "pilingCapSingle", type: "mesh.cone", output: false,
            bottomRadius: "=pilingRadius * 1.08", topRadius: 0.015, height: 0.14, segments: 14,
            at: ["=pilingOffsetX", "=pilingH", 0],
        },
        {
            id: "pilingCapPair", type: "instance.mirror", output: false,
            mesh: "@pilingCapSingle", axis: "x",
        },
        {
            id: "stemPilingCaps", type: "geo.transform",
            mesh: "@pilingCapPair", repeat: "=stemBayN + 1",
            at: [0, 0, "=mainBackZ + index * stemBayStep"],
            region: "=lighting == 'solar' ? 'lampWarm' : 'hardware'", output: true,
        },
        // Corner pilings at wing ends (for tee and ell)
        {
            id: "wingPilingLeftBack", type: "mesh.cylinder", when: "=hasWing",
            radius: "=pilingRadius", height: "=pilingH", segments: 14, bevel: 0.015,
            at: ["=wingMinX - pilingRadius * 0.85", 0, "=wingBackZ + pilingRadius * 1.2"],
            region: "piling", output: true,
        },
        {
            id: "wingPilingLeftFront", type: "mesh.cylinder", when: "=hasWing",
            radius: "=pilingRadius", height: "=pilingH", segments: 14, bevel: 0.015,
            at: ["=wingMinX - pilingRadius * 0.85", 0, "=mainFrontZ - pilingRadius * 1.2"],
            region: "piling", output: true,
        },
        {
            id: "wingPilingRightBack", type: "mesh.cylinder", when: "=hasWing",
            radius: "=pilingRadius", height: "=pilingH", segments: 14, bevel: 0.015,
            at: ["=wingMaxX + pilingRadius * 0.85", 0, "=wingBackZ + pilingRadius * 1.2"],
            region: "piling", output: true,
        },
        {
            id: "wingPilingRightFront", type: "mesh.cylinder", when: "=hasWing",
            radius: "=pilingRadius", height: "=pilingH", segments: 14, bevel: 0.015,
            at: ["=wingMaxX + pilingRadius * 0.85", 0, "=mainFrontZ - pilingRadius * 1.2"],
            region: "piling", output: true,
        },
        // Wing piling caps
        {
            id: "wingCapUnit", type: "mesh.cone", when: "=hasWing", output: false,
            bottomRadius: "=pilingRadius * 1.08", topRadius: 0.015, height: 0.14, segments: 14,
        },
        {
            id: "wingPilingCaps", type: "instance.onPoints", when: "=hasWing",
            mesh: "@wingCapUnit",
            points: [
                ["=wingMinX - pilingRadius * 0.85", "=pilingH", "=wingBackZ + pilingRadius * 1.2"],
                ["=wingMinX - pilingRadius * 0.85", "=pilingH", "=mainFrontZ - pilingRadius * 1.2"],
                ["=wingMaxX + pilingRadius * 0.85", "=pilingH", "=wingBackZ + pilingRadius * 1.2"],
                ["=wingMaxX + pilingRadius * 0.85", "=pilingH", "=mainFrontZ - pilingRadius * 1.2"],
            ],
            region: "=lighting == 'solar' ? 'lampWarm' : 'hardware'", output: true,
        },
        // Coiled hemp rope wraps around front corner pilings
        {
            id: "ropeWrapRing", type: "mesh.torus", when: "=hasRopeWraps", output: false,
            major: "=pilingRadius + 0.022", minor: 0.024, segments: 18, sides: 8,
        },
        {
            id: "ropeWrapStack", type: "instance.linear", when: "=hasRopeWraps", output: false,
            mesh: "@ropeWrapRing", count: 5, offset: [0, 0.044, 0],
        },
        {
            id: "ropeWraps", type: "instance.onPoints", when: "=hasRopeWraps",
            mesh: "@ropeWrapStack",
            points: [
                ["=hasWing ? (wingMinX - pilingRadius * 0.85) : -pilingOffsetX", "=pilingH - 0.34", "=hasWing ? (mainFrontZ - pilingRadius * 1.2) : mainFrontZ"],
                ["=hasWing ? (wingMaxX + pilingRadius * 0.85) : pilingOffsetX", "=pilingH - 0.34", "=hasWing ? (mainFrontZ - pilingRadius * 1.2) : mainFrontZ"],
            ],
            region: "rope", output: true,
        },
        // Diagonal timber cross-bracing beneath main stem deck (when piling foundation)
        {
            id: "bracePathA", type: "path.points", when: "=isPiling && hasBracing && deckHeight > 0.9",
            points: [
                ["=-pilingOffsetX + pilingRadius * 0.4", "=0.24", 0],
                ["=pilingOffsetX - pilingRadius * 0.4", "=frameBottomY - 0.05", 0],
            ],
        },
        {
            id: "bracePathB", type: "path.points", when: "=isPiling && hasBracing && deckHeight > 0.9",
            points: [
                ["=pilingOffsetX - pilingRadius * 0.4", "=0.24", 0],
                ["=-pilingOffsetX + pilingRadius * 0.4", "=frameBottomY - 0.05", 0],
            ],
        },
        {
            id: "braceMeshA", type: "mesh.sweep", when: "=isPiling && hasBracing && deckHeight > 0.9", output: false,
            path: "@bracePathA", radius: 0.045, sides: 6,
        },
        {
            id: "braceMeshB", type: "mesh.sweep", when: "=isPiling && hasBracing && deckHeight > 0.9", output: false,
            path: "@bracePathB", radius: 0.045, sides: 6,
        },
        {
            id: "braceXPair", type: "geo.join", when: "=isPiling && hasBracing && deckHeight > 0.9", output: false,
            meshes: ["@braceMeshA", "@braceMeshB"],
        },
        {
            id: "stemCrossBracing", type: "geo.transform", when: "=isPiling && hasBracing && deckHeight > 0.9",
            mesh: "@braceXPair", repeat: "=stemBayN + 1",
            at: [0, 0, "=mainBackZ + index * stemBayStep"],
            region: "frame", output: true,
        },
        // Side cross-bracing between fore & aft corner pilings on T-head / L-wing
        {
            id: "wingBracePathA", type: "path.points", when: "=isPiling && hasWing && hasBracing && deckHeight > 0.9",
            points: [
                [0, 0.24, "=wingBackZ + pilingRadius * 1.2"],
                [0, "=frameBottomY - 0.05", "=mainFrontZ - pilingRadius * 1.2"],
            ],
        },
        {
            id: "wingBracePathB", type: "path.points", when: "=isPiling && hasWing && hasBracing && deckHeight > 0.9",
            points: [
                [0, 0.24, "=mainFrontZ - pilingRadius * 1.2"],
                [0, "=frameBottomY - 0.05", "=wingBackZ + pilingRadius * 1.2"],
            ],
        },
        {
            id: "wingBraceMeshA", type: "mesh.sweep", when: "=isPiling && hasWing && hasBracing && deckHeight > 0.9", output: false,
            path: "@wingBracePathA", radius: 0.045, sides: 6,
        },
        {
            id: "wingBraceMeshB", type: "mesh.sweep", when: "=isPiling && hasWing && hasBracing && deckHeight > 0.9", output: false,
            path: "@wingBracePathB", radius: 0.045, sides: 6,
        },
        {
            id: "wingBraceX", type: "geo.join", when: "=isPiling && hasWing && hasBracing && deckHeight > 0.9", output: false,
            meshes: ["@wingBraceMeshA", "@wingBraceMeshB"],
        },
        {
            id: "wingCrossBracing", type: "instance.onPoints", when: "=isPiling && hasWing && hasBracing && deckHeight > 0.9",
            mesh: "@wingBraceX",
            points: [
                ["=wingMinX - pilingRadius * 0.85", 0, 0],
                ["=wingMaxX + pilingRadius * 0.85", 0, 0],
            ],
            region: "frame", output: true,
        },

        // --- 5. Floating Pontoons (when foundation == 'floating', rests cleanly on y = 0) ---
        {
            id: "stemPontoonUnit", type: "mesh.box", when: "=isFloating", output: false,
            size: ["=W * 0.92", "=pontoonH", "=pontoonStepZ * 0.86"], radius: 0.06,
        },
        {
            id: "stemPontoons", type: "geo.transform", when: "=isFloating",
            mesh: "@stemPontoonUnit", repeat: "=pontoonN",
            at: [0, "=pontoonY", "=mainBackZ + (index + 0.5) * pontoonStepZ"],
            region: "pontoon", output: true,
        },
        {
            id: "wingPontoon", type: "mesh.box", when: "=isFloating && hasWing",
            size: ["=wingEffLen * 0.92", "=pontoonH", "=wingWidth * 0.88"], radius: 0.06,
            at: ["=wingCenterX", "=pontoonY", "=wingCenterZ"],
            region: "pontoon", output: true,
        },

        // --- 6. Railings: Sagging Hemp Rope OR Timber Post-and-Rail ---
        {
            id: "ropeSwagPath", type: "path.points", when: "=railStyle == 'rope'", smooth: 4,
            points: [
                ["=pilingOffsetX", "=pilingH - 0.16", "=0"],
                ["=pilingOffsetX", "=pilingH - 0.34", "=stemBayStep * 0.25"],
                ["=pilingOffsetX", "=pilingH - 0.42", "=stemBayStep * 0.50"],
                ["=pilingOffsetX", "=pilingH - 0.34", "=stemBayStep * 0.75"],
                ["=pilingOffsetX", "=pilingH - 0.16", "=stemBayStep"],
            ],
        },
        {
            id: "ropeSwagSingle", type: "mesh.sweep", when: "=railStyle == 'rope'", output: false,
            path: "@ropeSwagPath", radius: 0.032, sides: 8,
        },
        {
            id: "ropeSwagPair", type: "instance.mirror", when: "=railStyle == 'rope'", output: false,
            mesh: "@ropeSwagSingle", axis: "x",
        },
        {
            id: "ropeRailings", type: "geo.transform", when: "=railStyle == 'rope'",
            mesh: "@ropeSwagPair", repeat: "=stemBayN",
            at: [0, 0, "=mainBackZ + index * stemBayStep"],
            region: "rope", output: true,
        },
        // Timber guardrail along main stem sides
        {
            id: "timberTopRailSingle", type: "mesh.box", when: "=railStyle == 'timber'", output: false,
            size: [0.09, 0.07, "=stemLen"], radius: 0.012,
            at: ["=pilingOffsetX - pilingRadius * 0.25", "=deckTopY + 0.96", "=stemCenterZ"],
        },
        {
            id: "timberMidRailSingle", type: "mesh.box", when: "=railStyle == 'timber'", output: false,
            size: [0.06, 0.055, "=stemLen"], radius: 0.01,
            at: ["=pilingOffsetX - pilingRadius * 0.25", "=deckTopY + 0.50", "=stemCenterZ"],
        },
        {
            id: "timberRailJoin", type: "geo.join", when: "=railStyle == 'timber'", output: false,
            meshes: ["@timberTopRailSingle", "@timberMidRailSingle"],
        },
        {
            id: "timberRailings", type: "instance.mirror", when: "=railStyle == 'timber'",
            mesh: "@timberRailJoin", axis: "x", region: "frame", output: true,
        },

        // --- 7. Shore Approach Gangway Ramp (at -Z end, sloping down to y = 0) ---
        {
            id: "rampDeck", type: "mesh.box", when: "=hasRamp",
            size: ["=W * 0.78", "=rampThick", "=rampHyp"], radius: 0.016,
            at: [0, "=rampMidY", "=rampMidZ"], rotate: ["=-rampPitch", 0, 0],
            region: "deck", output: true,
        },
        {
            id: "rampRailSingle", type: "mesh.box", when: "=hasRamp", output: false,
            size: [0.075, 0.14, "=rampHyp"], radius: 0.012,
            at: ["=W * 0.39", "=rampMidY + 0.07", "=rampMidZ"], rotate: ["=-rampPitch", 0, 0],
        },
        {
            id: "rampRails", type: "instance.mirror", when: "=hasRamp",
            mesh: "@rampRailSingle", axis: "x", region: "frame", output: true,
        },

        // --- 8. Mooring Cleats, Coiled Rope, Swim Ladder & Lifebuoy ---
        {
            id: "cleatBase", type: "mesh.box", when: "=hasCleats", output: false,
            size: [0.08, 0.025, 0.18], radius: 0.006,
        },
        {
            id: "cleatStem", type: "mesh.box", when: "=hasCleats", output: false,
            size: [0.055, 0.06, 0.08], radius: 0.008, at: [0, 0.035, 0],
        },
        {
            id: "cleatHorn", type: "mesh.cylinder", when: "=hasCleats", output: false,
            radius: 0.02, height: 0.28, segments: 8, at: [0, 0.065, -0.14], rotate: [90, 0, 0],
        },
        {
            id: "cleatUnit", type: "geo.join", when: "=hasCleats", output: false,
            meshes: ["@cleatBase", "@cleatStem", "@cleatHorn"],
        },
        {
            id: "cleatOffsetUnit", type: "geo.transform", when: "=hasCleats", output: false,
            mesh: "@cleatUnit", at: ["=halfW - 0.14", "=deckTopY", 0],
        },
        {
            id: "cleatOffsetPair", type: "instance.mirror", when: "=hasCleats", output: false,
            mesh: "@cleatOffsetUnit", axis: "x",
        },
        {
            id: "stemCleats", type: "geo.transform", when: "=hasCleats",
            mesh: "@cleatOffsetPair", repeat: "=max(stemBayN, 2)",
            at: [0, 0, "=mainBackZ + (index + 0.5) * (stemLen / max(stemBayN, 2))"],
            region: "hardware", output: true,
        },
        // Coiled mooring rope resting beside the pier head
        {
            id: "coilRing", type: "mesh.torus", when: "=hasRopeWraps", output: false,
            major: 0.22, minor: 0.032, segments: 20, sides: 8,
        },
        {
            id: "deckRopeCoil", type: "instance.linear", when: "=hasRopeWraps",
            mesh: "@coilRing", count: 3, offset: [0, 0.048, 0],
            at: ["=hasWing ? (wingMinX + 0.58) : (-halfW + 0.45)", "=deckTopY + 0.03", "=hasWing ? (mainFrontZ - 0.55) : (mainFrontZ - 0.65)"],
            region: "rope", output: true,
        },
        // Stainless Swim / Boarding Ladder dipping down toward y = 0
        {
            id: "ladderRailPath", type: "path.points", when: "=hasLadder", fillet: 0.08,
            points: [
                [0, "=deckTopY", "=hasWing ? -0.35 : 0"],
                [0, "=deckTopY + 0.52", "=hasWing ? -0.35 : 0"],
                [0, "=deckTopY + 0.52", "=hasWing ? 0.12 : 0.12"],
                [0, "=max(0.18, deckTopY - 1.55)", "=hasWing ? 0.12 : 0.12"],
            ],
        },
        {
            id: "ladderRailSingle", type: "mesh.sweep", when: "=hasLadder", output: false,
            path: "@ladderRailPath", radius: 0.022, sides: 8,
        },
        {
            id: "ladderRails", type: "geo.transform", when: "=hasLadder",
            mesh: "@ladderRailSingle", repeat: 2,
            at: ["=ladderX + (index - 0.5) * 0.46", 0, "=ladderZ"],
            rotate: [0, "=hasWing ? 0 : 90", 0],
            region: "steel", output: true,
        },
        {
            id: "ladderRungUnit", type: "mesh.cylinder", when: "=hasLadder", output: false,
            radius: 0.016, height: 0.46, segments: 8, at: [-0.23, 0, 0], rotate: [0, 0, -90],
        },
        {
            id: "ladderRungs", type: "geo.transform", when: "=hasLadder",
            mesh: "@ladderRungUnit", repeat: 4,
            at: ["=ladderX", "=max(0.28, deckTopY - 1.42) + index * 0.34", "=hasWing ? (ladderZ + 0.12) : ladderZ"],
            rotate: [0, "=hasWing ? 0 : 90", 0],
            region: "steel", output: true,
        },
        // Rescue Lifebuoy Ring on vertical mount post
        {
            id: "buoyPost", type: "mesh.cylinder", when: "=hasLifeRing",
            radius: 0.036, height: 1.15, segments: 10,
            at: ["=ringX", "=deckTopY", "=ringZ"], region: "hardware", output: true,
        },
        {
            id: "buoyRing", type: "mesh.torus", when: "=hasLifeRing",
            major: 0.28, minor: 0.068, segments: 24, sides: 10,
            at: ["=ringX", "=deckTopY + 0.85", "=ringZ + 0.08"], rotate: [90, 0, 0],
            region: "buoy", output: true,
        },

        // --- 9. Dock Lighting: Nautical Lanterns OR Bollard Lamps ---
        // Nautical lantern posts sitting on select pilings
        {
            id: "lanternPost", type: "mesh.cylinder", when: "=lighting == 'lantern'", output: false,
            radius: 0.038, height: 1.45, segments: 10,
        },
        {
            id: "lanternCap", type: "mesh.cone", when: "=lighting == 'lantern'", output: false,
            bottomRadius: 0.18, topRadius: 0.02, height: 0.14, segments: 10, at: [0, 1.42, 0],
        },
        {
            id: "lanternPostUnit", type: "geo.join", when: "=lighting == 'lantern'", output: false,
            meshes: ["@lanternPost", "@lanternCap"],
        },
        {
            id: "lanternBulbUnit", type: "mesh.sphere", when: "=lighting == 'lantern'", output: false,
            radius: 0.10, segments: 12, rings: 8, at: [0, 1.34, 0],
        },
        {
            id: "lanternPosts", type: "instance.onPoints", when: "=lighting == 'lantern'",
            mesh: "@lanternPostUnit",
            points: [
                ["=-pilingOffsetX", "=pilingH - 0.1", "=mainBackZ + stemBayStep"],
                ["=pilingOffsetX", "=pilingH - 0.1", "=mainBackZ + stemBayStep"],
                ["=hasWing ? (wingMinX - pilingRadius * 0.85) : -pilingOffsetX", "=pilingH - 0.1", "=hasWing ? (mainFrontZ - pilingRadius * 1.2) : mainFrontZ"],
                ["=hasWing ? (wingMaxX + pilingRadius * 0.85) : pilingOffsetX", "=pilingH - 0.1", "=hasWing ? (mainFrontZ - pilingRadius * 1.2) : mainFrontZ"],
            ],
            region: "hardware", output: true,
        },
        {
            id: "lanternBulbs", type: "instance.onPoints", when: "=lighting == 'lantern'",
            mesh: "@lanternBulbUnit",
            points: [
                ["=-pilingOffsetX", "=pilingH - 0.1", "=mainBackZ + stemBayStep"],
                ["=pilingOffsetX", "=pilingH - 0.1", "=mainBackZ + stemBayStep"],
                ["=hasWing ? (wingMinX - pilingRadius * 0.85) : -pilingOffsetX", "=pilingH - 0.1", "=hasWing ? (mainFrontZ - pilingRadius * 1.2) : mainFrontZ"],
                ["=hasWing ? (wingMaxX + pilingRadius * 0.85) : pilingOffsetX", "=pilingH - 0.1", "=hasWing ? (mainFrontZ - pilingRadius * 1.2) : mainFrontZ"],
            ],
            region: "lampAmber", output: true,
        },
        // Low modern bollard dock lights along deck curb
        {
            id: "bollardBase", type: "mesh.cylinder", when: "=lighting == 'bollard'", output: false,
            radius: 0.085, height: 0.62, segments: 12,
        },
        {
            id: "bollardTop", type: "mesh.cylinder", when: "=lighting == 'bollard'", output: false,
            radius: 0.095, height: 0.08, segments: 12, at: [0, 0.72, 0],
        },
        {
            id: "bollardUnit", type: "geo.join", when: "=lighting == 'bollard'", output: false,
            meshes: ["@bollardBase", "@bollardTop"],
        },
        {
            id: "bollardLens", type: "mesh.cylinder", when: "=lighting == 'bollard'", output: false,
            radius: 0.072, height: 0.10, segments: 12, at: [0, 0.62, 0],
        },
        {
            id: "bollardPosts", type: "geo.transform", when: "=lighting == 'bollard'",
            mesh: "@bollardUnit", repeat: "=max(stemBayN, 2)",
            at: ["=halfW - 0.18", "=deckTopY", "=mainBackZ + (index + 0.5) * (stemLen / max(stemBayN, 2))"],
            region: "hardware", output: true,
        },
        {
            id: "bollardLenses", type: "geo.transform", when: "=lighting == 'bollard'",
            mesh: "@bollardLens", repeat: "=max(stemBayN, 2)",
            at: ["=halfW - 0.18", "=deckTopY", "=mainBackZ + (index + 0.5) * (stemLen / max(stemBayN, 2))"],
            region: "lampWarm", output: true,
        },

        // --- 10. Dock Storage Box & Waterfront Bench ---
        {
            id: "dockBoxBody", type: "mesh.box", when: "=hasDockBox",
            size: [1.12, 0.58, 0.62], radius: 0.032,
            at: ["=boxX", "=deckTopY + 0.29", "=boxZ"],
            region: "white", output: true,
        },
        {
            id: "dockBoxLid", type: "mesh.box", when: "=hasDockBox",
            size: [1.18, 0.09, 0.68], radius: 0.025,
            at: ["=boxX", "=deckTopY + 0.60", "=boxZ"], rotate: [-4, 0, 0],
            region: "white", output: true,
        },
        // Timber Waterfront Bench
        {
            id: "benchLegSingle", type: "mesh.box", when: "=hasBench", output: false,
            size: [0.09, 0.44, 0.48], radius: 0.012,
        },
        {
            id: "benchLegs", type: "geo.transform", when: "=hasBench",
            mesh: "@benchLegSingle", repeat: 2,
            at: ["=benchX + (index - 0.5) * (hasWing ? 1.32 : 0.0)", "=deckTopY + 0.22", "=benchZ + (index - 0.5) * (hasWing ? 0.0 : 1.32)"],
            rotate: [0, "=hasWing ? 0 : 90", 0],
            region: "hardware", output: true,
        },
        {
            id: "benchSeat", type: "mesh.box", when: "=hasBench",
            size: [1.65, 0.065, 0.50], radius: 0.015,
            at: ["=benchX", "=deckTopY + 0.46", "=benchZ"],
            rotate: [0, "=hasWing ? 0 : 90", 0],
            region: "bench", output: true,
        },
        {
            id: "benchBack", type: "mesh.box", when: "=hasBench",
            size: [1.65, 0.34, 0.055], radius: 0.014,
            at: ["=hasWing ? benchX : (benchX - 0.22)", "=deckTopY + 0.72", "=hasWing ? (benchZ - 0.22) : benchZ"],
            rotate: ["=hasWing ? -10 : 0", "=hasWing ? 0 : 90", "=hasWing ? 0 : 10"],
            region: "bench", output: true,
        },

        // --- 11. Optional Pier-Head Shade Shelter (tee & straight) ---
        {
            id: "shelterPostSingle", type: "mesh.box", when: "=hasShelter && (isTee || isStraight)", output: false,
            size: [0.14, "=shelterH", 0.14], radius: 0.018,
        },
        {
            id: "shelterPosts", type: "instance.onPoints", when: "=hasShelter && (isTee || isStraight)",
            mesh: "@shelterPostSingle",
            points: [
                ["=-shelterW * 0.44", "=deckTopY + shelterH * 0.5", "=shelterZ - shelterD * 0.42"],
                ["=shelterW * 0.44", "=deckTopY + shelterH * 0.5", "=shelterZ - shelterD * 0.42"],
                ["=-shelterW * 0.44", "=deckTopY + shelterH * 0.5", "=shelterZ + shelterD * 0.42"],
                ["=shelterW * 0.44", "=deckTopY + shelterH * 0.5", "=shelterZ + shelterD * 0.42"],
            ],
            region: "frame", output: true,
        },
        // Open perimeter beam frame + ridge beam (so shelter reads open from underneath!)
        {
            id: "shelterBeamSideSingle", type: "mesh.box", when: "=hasShelter && (isTee || isStraight)", output: false,
            size: [0.14, 0.16, "=shelterD"], radius: 0.018,
            at: ["=shelterW * 0.44", "=shelterRoofY + 0.04", "=shelterZ"],
        },
        {
            id: "shelterBeamsSide", type: "instance.mirror", when: "=hasShelter && (isTee || isStraight)",
            mesh: "@shelterBeamSideSingle", axis: "x", region: "frame", output: true,
        },
        {
            id: "shelterBeamFront", type: "mesh.box", when: "=hasShelter && (isTee || isStraight)",
            size: ["=shelterW", 0.16, 0.14], radius: 0.018,
            at: [0, "=shelterRoofY + 0.04", "=shelterZ + shelterD * 0.42"], region: "frame", output: true,
        },
        {
            id: "shelterBeamBack", type: "mesh.box", when: "=hasShelter && (isTee || isStraight)",
            size: ["=shelterW", 0.16, 0.14], radius: 0.018,
            at: [0, "=shelterRoofY + 0.04", "=shelterZ - shelterD * 0.42"], region: "frame", output: true,
        },
        {
            id: "shelterRidgeBeam", type: "mesh.box", when: "=hasShelter && (isTee || isStraight)",
            size: [0.12, 0.14, "=shelterD + 0.45"], radius: 0.016,
            at: [0, "=shelterRoofY + 0.72", "=shelterZ"], region: "frame", output: true,
        },
        {
            id: "shelterRoofLeft", type: "mesh.box", when: "=hasShelter && (isTee || isStraight)",
            size: ["=shelterW * 0.58", 0.08, "=shelterD + 0.55"], radius: 0.018,
            at: ["=-shelterW * 0.25", "=shelterRoofY + 0.42", "=shelterZ"], rotate: [0, 0, 18],
            region: "roof", output: true,
        },
        {
            id: "shelterRoofRight", type: "mesh.box", when: "=hasShelter && (isTee || isStraight)",
            size: ["=shelterW * 0.58", 0.08, "=shelterD + 0.55"], radius: 0.018,
            at: ["=shelterW * 0.25", "=shelterRoofY + 0.42", "=shelterZ"], rotate: [0, 0, -18],
            region: "roof", output: true,
        },
    ],
};

export default dockDef;
