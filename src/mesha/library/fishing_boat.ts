import type { ObjectDef } from "../mesha_object";

// A customizable fishing boat facing +Z (bow at +Z, stern at -Z), centered on X = 0, resting
// cleanly on y = 0 at the bottom of its keel/skeg.
//
//                     |   <- mast, radar dome, deck floods, outriggers (trawler)
//                _____|___
//               |  [===]  |   <- hollow wheelhouse with see-through glass, helm & screen
//               |         |     ____  <- stern A-frame gantry (trawler) / davit (lobster)
//   ____________|_________|____/    |
//   \   foredeck   |  working well  |  <- recessed working deck behind bulwarks + cap rail
//    \_____________|________________|
//      \_________________________/  <- flared hull + waterline band + lower anti-fouling hull
//                \________(X)|      <- keel bar, shaft, 4-blade bronze prop & rudder (or outboards)
//
// Styles:
// - trawler: deep-hull commercial dragger with hollow wheelhouse, mast, radar, outriggers, A-frame
// - lobster: Down East lobster boat with aft canopy overhang, starboard pot-hauler davit, traps
// - skiff:   open center-console fishing boat with windshield, T-top, casting deck, outboard(s)

const fishingBoatDef: ObjectDef = {
    id: "transport.fishing_boat",
    name: "Fishing Boat",
    category: "Transport",
    tags: [
        "fishing boat", "boat", "trawler", "lobster boat", "skiff", "fishing",
        "marine", "vessel", "watercraft", "transport", "ship", "harbor", "ocean",
    ],
    description: "A fishing trawler, lobster boat, or open center-console skiff with flared hull, hollow recessed working deck, glazed wheelhouse with interior helm, propulsion, mast and radar, stern gantry or davit, deck cargo, fenders, and rods.",
    featured: [
        "style", "length", "beam", "propulsion", "cargoStyle",
        "hasAFrame", "outriggerAngle", "hullFinish", "hullLowerFinish", "trimFinish",
    ],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Hull & Cabin" },
        { id: "gear", label: "Fishing Gear & Deck" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Hull & Cabin ---
        { id: "style", label: "Style", type: "enum", default: "trawler", options: ["trawler", "lobster", "skiff"], optionLabels: ["Commercial trawler", "Lobster boat", "Open skiff"], group: "layout" },

        // --- Dimensions ---
        { id: "length", label: "Hull length", type: "number", default: 10.8, min: 5.8, max: 16.0, unit: "m", group: "size" },
        { id: "beam", label: "Beam (width)", type: "number", default: 3.6, min: 2.1, max: 5.2, unit: "m", group: "size" },
        { id: "hullDepth", label: "Hull depth", type: "number", default: 1.35, min: 0.78, max: 1.95, unit: "m", group: "size" },
        { id: "draft", label: "Keel depth", type: "number", default: 0.72, min: 0.32, max: 1.15, unit: "m", group: "size", description: "Depth of the keel below the hull bottom." },

        // --- Hull & Cabin details ---
        { id: "bowFlare", label: "Bow flare", type: "number", default: 0.28, min: 0.05, max: 0.5, group: "layout", description: "Outward flare of the forward hull cheeks." },
        { id: "propulsion", label: "Propulsion", type: "enum", default: "inboard", options: ["inboard", "outboard", "twin_outboard"], optionLabels: ["Inboard prop & rudder", "Single outboard", "Twin outboards"], group: "layout" },
        { id: "wheelhouseHeight", label: "Wheelhouse height", type: "number", default: 1.88, min: 1.5, max: 2.4, unit: "m", group: "layout", visibleIf: "=style != 'skiff'" },
        { id: "wheelhouseOffset", label: "Wheelhouse shift", type: "number", default: 0.14, min: -0.06, max: 0.22, group: "layout", visibleIf: "=style != 'skiff'", description: "Fore/aft wheelhouse position as a share of hull length." },
        { id: "hasCanopy", label: "Canopy / T-top", type: "bool", default: true, group: "layout", description: "Aft shelter overhang on cabin boats, or T-top on skiffs." },
        { id: "hasBowRail", label: "Bow rail", type: "bool", default: true, group: "layout" },

        // --- Fishing Gear & Deck ---
        { id: "hasAFrame", label: "Stern A-frame", type: "bool", default: true, group: "gear", visibleIf: "=style == 'trawler'", description: "Stern gantry frame and trawl winch." },
        { id: "hasMast", label: "Mast & lights", type: "bool", default: true, group: "gear", visibleIf: "=style != 'skiff'" },
        { id: "hasRadar", label: "Radar dome", type: "bool", default: true, group: "gear", visibleIf: "=hasMast && style != 'skiff'" },
        { id: "hasOutriggers", label: "Outrigger poles", type: "bool", default: true, group: "gear", visibleIf: "=hasMast && style == 'trawler'" },
        { id: "outriggerAngle", label: "Outrigger angle", type: "number", default: 32, min: 0, max: 75, unit: "°", group: "gear", visibleIf: "=hasOutriggers && hasMast && style == 'trawler'", description: "Deployment angle outward from vertical." },
        { id: "hasDavit", label: "Pot-hauler davit", type: "bool", default: true, group: "gear", visibleIf: "=style == 'lobster'" },
        { id: "cargoStyle", label: "Deck cargo", type: "enum", default: "crates", options: ["none", "crates", "traps", "cooler"], optionLabels: ["Clear deck", "Fish crates", "Lobster traps", "Cooler & tackle"], group: "gear" },
        { id: "cargoCount", label: "Cargo count", type: "int", default: 4, min: 1, max: 6, group: "gear", visibleIf: "=cargoStyle == 'crates' || cargoStyle == 'traps'" },
        { id: "rodCount", label: "Fishing rods", type: "int", default: 4, min: 0, max: 6, group: "gear", description: "Rods mounted in gunwale holders." },
        { id: "hasFenders", label: "Tire fenders", type: "bool", default: true, group: "gear" },
        { id: "hasLifebuoy", label: "Lifebuoy ring", type: "bool", default: true, group: "gear", visibleIf: "=style != 'skiff'" },
        { id: "hasNavLights", label: "Navigation lights", type: "bool", default: true, group: "gear" },

        // --- Materials ---
        { id: "hullFinish", label: "Upper hull", type: "material", default: "paint.white", materials: ["paint", "wood", "composite", "metal.rust", "metal.rustRed", "metal.aluminum"], group: "materials" },
        { id: "hullLowerFinish", label: "Lower hull", type: "material", default: "paint.crimson", materials: ["paint", "metal.rust", "metal.rustRed", "metal.gunmetal", "metal.black", "metal.bronze", "composite"], group: "materials" },
        { id: "deckFinish", label: "Deck sole", type: "material", default: "wood.weathered", materials: ["wood", "paint.white", "paint.cream", "composite.grey", "composite.white", "rubber.floor"], group: "materials" },
        { id: "cabinFinish", label: "Wheelhouse / console", type: "material", default: "paint.cream", materials: ["paint", "wood", "composite", "metal.rust"], group: "materials" },
        { id: "trimFinish", label: "Trim & cap rail", type: "material", default: "paint.navy", materials: ["paint", "wood", "metal.black", "metal.bronze", "metal.rust", "metal.gunmetal", "composite"], group: "materials" },
        { id: "cargoFinish", label: "Cargo finish", type: "material", default: "plastic.red", materials: ["plastic", "wood", "paint", "metal.rust"], group: "materials", visibleIf: "=cargoStyle != 'none'" },
        { id: "glassFinish", label: "Window glass", type: "material", default: "glass.windowTinted", materials: ["glass"], group: "materials" },
    ],
    derived: {
        L: "=length",
        B: "=beam",
        H: "=hullDepth",
        halfB: "=B * 0.5",
        bowZ: "=L * 0.5",
        sternZ: "=-L * 0.5",

        isTrawler: "=style == 'trawler'",
        isLobster: "=style == 'lobster'",
        isSkiff: "=style == 'skiff'",
        isInboard: "=propulsion == 'inboard'",
        isSingleOutboard: "=propulsion == 'outboard'",
        isTwinOutboard: "=propulsion == 'twin_outboard'",
        isOutboard: "=propulsion != 'inboard'",

        // Hull elevations (keel bottom at y = 0)
        hullBaseY: "=draft",
        bilgeH: "=H * 0.48",
        deckFloorY: "=hullBaseY + bilgeH",
        flareBandH: "=clamp(bilgeH * 0.28, 0.12, 0.22)",
        lowerLoftH: "=max(bilgeH - flareBandH, 0.12)",
        bulwarkH: "=H - bilgeH",
        sheerY: "=hullBaseY + H",
        capRailH: 0.055,
        capRailTopY: "=sheerY + capRailH",
        deckT: 0.035,
        deckTopY: "=deckFloorY + deckT",

        // Hull planform widths
        transomW: "=B * (isLobster ? 0.72 : (isSkiff ? 0.78 : 0.80))",
        bulwarkT: "=clamp(B * 0.055, 0.13, 0.24)",
        flareBoost: "=bowFlare * 0.18",

        // Recessed working well hole (strictly inside sheerCurve for all bowFlare/beam combos)
        wellBackZ: "=sternZ + bulwarkT * 1.15",
        wellFrontZ: "=isSkiff ? L * 0.22 : L * 0.20",
        wellSternHW: "=transomW * 0.5 - bulwarkT * 1.15",
        wellMidHW: "=halfB - bulwarkT * 1.25",
        wellFrontHW: "=halfB * 0.54",
        wellAftMidHW: "=halfB * 0.90 - bulwarkT * 1.15",

        // Wheelhouse (trawler / lobster)
        cabW: "=clamp(B * (isLobster ? 0.58 : 0.62), 1.35, 3.0)",
        cabLen: "=clamp(L * (isLobster ? 0.26 : 0.24), 1.7, 3.4)",
        cabZ: "=clamp(L * wheelhouseOffset, -L * 0.06, wellFrontZ - cabLen * 0.52 - 0.18)",
        cabFrontZ: "=cabZ + cabLen * 0.5",
        cabBackZ: "=cabZ - cabLen * 0.5",
        cabWallT: 0.085,
        cabH: "=wheelhouseHeight",
        cabSillY: "=deckTopY + cabH * 0.46",
        cabWinTopY: "=deckTopY + cabH * 0.88",
        cabRoofY: "=deckTopY + cabH",
        cabWinH: "=cabWinTopY - cabSillY",
        cabDoorW: "=clamp(cabW * 0.34, 0.52, 0.74)",
        cabCanopyLen: "=hasCanopy ? clamp(L * (isLobster ? 0.18 : 0.09), 0.75, 2.2) : 0",
        cabVisorLen: 0.28,
        cabRoofTotalLen: "=cabLen + cabVisorLen + cabCanopyLen + 0.14",
        cabRoofZ: "=cabZ + (cabVisorLen - cabCanopyLen) * 0.5",

        // Aft working deck bounds (between wheelhouse / console and stern transom)
        workBackZ: "=wellBackZ + 0.22",
        workFrontZ: "=isSkiff ? (consoleZ - consoleLen * 0.5 - 0.75) : (cabBackZ - 0.22)",
        workMidZ: "=(workBackZ + workFrontZ) * 0.5",
        workLen: "=max(workFrontZ - workBackZ, 0.5)",

        // Center console (skiff)
        consoleW: "=clamp(B * 0.34, 0.72, 1.35)",
        consoleLen: "=clamp(L * 0.14, 0.78, 1.35)",
        consoleZ: "=L * 0.02",
        consoleH: 1.05,
        consoleTopY: "=deckTopY + consoleH",
        tTopY: "=deckTopY + 2.08",
        tTopW: "=clamp(B * 0.62, 1.45, 2.5)",
        tTopLen: "=clamp(L * 0.28, 1.75, 2.8)",

        // Mast, radar & outriggers (trawler / lobster)
        mastZ: "=cabZ + cabLen * 0.16",
        mastBaseY: "=cabRoofY + 0.09",
        mastH: "=clamp(L * 0.26, 2.0, 3.6)",
        mastTopY: "=mastBaseY + mastH",
        mastR: "=clamp(L * 0.0075, 0.05, 0.095)",
        spreaderY: "=mastBaseY + mastH * 0.56",
        spreaderSpan: "=clamp(cabW * 0.92, 1.35, 2.5)",
        outriggerLen: "=clamp(L * 0.38, 3.0, 5.4)",
        outriggerHingeY: "=cabRoofY + 0.12",
        outriggerHingeX: "=cabW * 0.44",
        outriggerHingeZ: "=cabZ + cabLen * 0.06",

        // Stern A-frame gantry (trawler)
        aFrameLegBaseX: "=wellSternHW + bulwarkT * 0.42",
        aFrameLegBaseZ: "=sternZ + bulwarkT * 0.6",
        aFrameTopY: "=capRailTopY + clamp(L * 0.17, 1.45, 2.45)",
        aFrameTopZ: "=sternZ - 0.18",
        aFrameTopX: "=aFrameLegBaseX * 0.74",
        winchZ: "=cabBackZ - clamp(workLen * 0.22, 0.55, 1.15)",
        winchW: "=clamp(B * 0.30, 0.85, 1.45)",
        winchR: "=clamp(hullDepth * 0.18, 0.18, 0.28)",

        // Davit arm (lobster)
        davitX: "=wellMidHW + bulwarkT * 0.35",
        davitZ: "=cabBackZ - clamp(workLen * 0.26, 0.45, 1.05)",

        // Keel, shaft, prop & rudder (inboard)
        keelLen: "=L * 0.64",
        keelZ: "=-L * 0.02",
        keelW: "=clamp(B * 0.065, 0.16, 0.30)",
        propZ: "=sternZ + L * 0.115",
        propR: "=clamp(draft * 0.34, 0.18, 0.32)",
        propY: "=max(propR + 0.09, draft * 0.44)",
        rudderZ: "=sternZ + L * 0.055",
        rudderH: "=clamp(draft * 0.82, 0.30, 0.85)",

        // Outboard motor(s)
        obOffsetX: "=isTwinOutboard ? min(transomW * 0.22, 0.46) : 0",
        obMountZ: "=sternZ - 0.04",
        obTopY: "=sheerY + 0.42",
        obSkegBottomY: "=max(0.06, hullBaseY - 0.16)",
        obLegH: "=max(sheerY - obSkegBottomY, 0.48)",

        // Cargo layout on working deck
        crateW: 0.62,
        crateD: 0.42,
        crateH: 0.30,
        trapW: 0.86,
        trapD: 0.52,
        trapH: 0.34,
        cargoSideX: "=isSkiff ? wellMidHW * 0.48 : min(wellMidHW * 0.56, 0.96)",
    },
    rules: [
        { check: "=beam <= length * 0.48", message: "Beam is too wide for the hull length." },
        { check: "=beam >= length * 0.22", message: "Beam is too narrow for a stable fishing boat hull." },
        { check: "=hullDepth <= beam * 0.68", message: "Hull depth is disproportionately tall for the beam." },
        { check: "=cabW <= wellMidHW * 1.92", message: "Wheelhouse is wider than the working deck well." },
        { check: "=workLen >= 0.65 || style == 'skiff'", message: "Wheelhouse leaves too little aft working deck space." },
        { check: "=propulsion != 'twin_outboard' || transomW >= 1.65", message: "Transom is too narrow for twin outboard motors." },
    ],
    regions: {
        hull: { label: "Upper hull", material: "=hullFinish" },
        hullLower: { label: "Lower hull & keel", material: "=hullLowerFinish" },
        deck: { label: "Deck sole", material: "=deckFinish" },
        cabin: { label: "Wheelhouse & console", material: "=cabinFinish" },
        trim: { label: "Trim, rails & stripe", material: "=trimFinish" },
        metal: { label: "Steelwork & hardware", material: "metal.aluminum" },
        steelDark: { label: "Winch & gantry steel", material: "metal.gunmetal" },
        bronze: { label: "Propeller & shaft", material: "metal.bronze" },
        rubber: { label: "Tires & rub rail", material: "rubber.black" },
        rope: { label: "Lines & cables", material: "fabric.oatmeal" },
        glass: { label: "Window glass", material: "=glassFinish" },
        interior: { label: "Cabin interior", material: "wood.walnut" },
        seat: { label: "Seats & cushions", material: "leather.tan" },
        cargo: { label: "Deck cargo", material: "=cargoFinish" },
        buoy: { label: "Lifebuoy", material: "composite.orange" },
        navRed: { label: "Port nav light", material: "glow.red" },
        navGreen: { label: "Starboard nav light", material: "glow.green" },
        deckLight: { label: "Flood & masthead lights", material: "glow.warmWhite" },
        screen: { label: "Helm display", material: "glow.cyan" },
        white: { label: "Radar & accent", material: "paint.white" },
    },
    presets: [
        {
            name: "North Sea trawler",
            values: {
                style: "trawler", length: 11.8, beam: 3.9, hullDepth: 1.48, draft: 0.80,
                bowFlare: 0.30, propulsion: "inboard", wheelhouseHeight: 1.92, wheelhouseOffset: 0.14,
                hasCanopy: true, hasAFrame: true, hasMast: true, hasRadar: true,
                hasOutriggers: true, outriggerAngle: 34, cargoStyle: "crates", cargoCount: 4,
                rodCount: 2, hasFenders: true, hasBowRail: true, hasLifebuoy: true, hasNavLights: true,
                hullFinish: "paint.navy", hullLowerFinish: "paint.crimson", deckFinish: "wood.weathered",
                cabinFinish: "paint.cream", trimFinish: "paint.ochre", cargoFinish: "plastic.red",
            },
        },
        {
            name: "Maine lobster boat",
            values: {
                style: "lobster", length: 10.2, beam: 3.25, hullDepth: 1.24, draft: 0.65,
                bowFlare: 0.24, propulsion: "inboard", wheelhouseHeight: 1.82, wheelhouseOffset: 0.15,
                hasCanopy: true, hasMast: true, hasRadar: true, hasDavit: true,
                cargoStyle: "traps", cargoCount: 4, rodCount: 2, hasFenders: true,
                hasBowRail: true, hasLifebuoy: true, hasNavLights: true,
                hullFinish: "paint.white", hullLowerFinish: "paint.brunswick", deckFinish: "wood.teak",
                cabinFinish: "paint.white", trimFinish: "paint.crimson", cargoFinish: "wood.weathered",
            },
        },
        {
            name: "Rusty salvage dragger",
            values: {
                style: "trawler", length: 13.0, beam: 4.3, hullDepth: 1.60, draft: 0.88,
                bowFlare: 0.35, propulsion: "inboard", wheelhouseHeight: 2.02, wheelhouseOffset: 0.12,
                hasCanopy: true, hasAFrame: true, hasMast: true, hasRadar: false,
                hasOutriggers: true, outriggerAngle: 12, cargoStyle: "crates", cargoCount: 6,
                rodCount: 0, hasFenders: true, hasBowRail: true, hasLifebuoy: true, hasNavLights: false,
                hullFinish: "metal.rust", hullLowerFinish: "metal.rustRed", deckFinish: "wood.charred",
                cabinFinish: "metal.rust", trimFinish: "metal.gunmetal", cargoFinish: "metal.rust",
            },
        },
        {
            name: "Coastal center-console",
            values: {
                style: "skiff", length: 7.4, beam: 2.45, hullDepth: 0.90, draft: 0.36,
                bowFlare: 0.22, propulsion: "twin_outboard", hasCanopy: true, hasBowRail: true,
                cargoStyle: "cooler", rodCount: 6, hasFenders: false, hasNavLights: true,
                hullFinish: "paint.white", hullLowerFinish: "paint.teal", deckFinish: "composite.white",
                cabinFinish: "paint.white", trimFinish: "metal.black", cargoFinish: "plastic.white",
            },
        },
        {
            name: "Harbor skiff",
            values: {
                style: "skiff", length: 6.2, beam: 2.18, hullDepth: 0.82, draft: 0.34,
                bowFlare: 0.14, propulsion: "outboard", hasCanopy: false, hasBowRail: false,
                cargoStyle: "crates", cargoCount: 2, rodCount: 4, hasFenders: true, hasNavLights: true,
                hullFinish: "paint.sage", hullLowerFinish: "paint.black", deckFinish: "wood.oak",
                cabinFinish: "paint.cream", trimFinish: "wood.teak", cargoFinish: "wood.oak",
            },
        },
    ],
    nodes: [
        // --- 1. Hull Curves (CW/CCW safe in XY -> XZ space) ---
        {
            id: "hullBottomCurve", type: "curve.points", closed: true, smooth: 4,
            points: [
                ["=0", "=bowZ - L * 0.14"],
                ["=halfB * 0.26", "=L * 0.24"],
                ["=halfB * 0.42", "=0"],
                ["=halfB * 0.36", "=-L * 0.28"],
                ["=transomW * 0.24", "=sternZ + L * 0.08"],
                ["=-transomW * 0.24", "=sternZ + L * 0.08"],
                ["=-halfB * 0.36", "=-L * 0.28"],
                ["=-halfB * 0.42", "=0"],
                ["=-halfB * 0.26", "=L * 0.24"],
            ],
        },
        {
            id: "hullChineCurve", type: "curve.points", closed: true, smooth: 4,
            points: [
                ["=0", "=bowZ - 0.16"],
                ["=halfB * 0.62", "=L * 0.28"],
                ["=halfB * 0.90", "=L * 0.02"],
                ["=halfB * 0.86", "=-L * 0.24"],
                ["=transomW * 0.47", "=sternZ + 0.05"],
                ["=-transomW * 0.47", "=sternZ + 0.05"],
                ["=-halfB * 0.86", "=-L * 0.24"],
                ["=-halfB * 0.90", "=L * 0.02"],
                ["=-halfB * 0.62", "=L * 0.28"],
            ],
        },
        {
            id: "sheerCurve", type: "curve.points", closed: true, smooth: 4,
            points: [
                ["=0", "=bowZ + bowFlare * 0.35"],
                ["=halfB * (0.68 + flareBoost)", "=L * 0.28"],
                ["=halfB", "=L * 0.02"],
                ["=halfB * 0.94", "=-L * 0.24"],
                ["=transomW * 0.5", "=sternZ"],
                ["=-transomW * 0.5", "=sternZ"],
                ["=-halfB * 0.94", "=-L * 0.24"],
                ["=-halfB", "=L * 0.02"],
                ["=-halfB * (0.68 + flareBoost)", "=L * 0.28"],
            ],
        },
        // Recessed working well cutout (strictly inside sheerCurve with bulwarkT clearance)
        {
            id: "cockpitHole", type: "curve.points", closed: true, fillet: 0.12, filletSegments: 4,
            points: [
                ["=wellSternHW", "=wellBackZ"],
                ["=wellAftMidHW", "=-L * 0.20"],
                ["=wellMidHW", "=L * 0.02"],
                ["=wellFrontHW", "=wellFrontZ"],
                ["=-wellFrontHW", "=wellFrontZ"],
                ["=-wellMidHW", "=L * 0.02"],
                ["=-wellAftMidHW", "=-L * 0.20"],
                ["=-wellSternHW", "=wellBackZ"],
            ],
        },

        // --- 2. Lower Anti-fouling Hull, Flared Chine Band, Hollow Upper Bulwark ---
        {
            id: "lowerHullRaw", type: "mesh.loft", output: false,
            bottom: "@hullBottomCurve", top: "@hullChineCurve", height: "=lowerLoftH",
        },
        {
            id: "lowerHull", type: "geo.smooth", mesh: "@lowerHullRaw", smooth: true, angle: 48,
            at: [0, "=hullBaseY", 0], region: "hullLower", output: true,
        },
        // Solid flare transition band right up to deckFloorY (no underside gap beneath bow flare!)
        {
            id: "flareBandRaw", type: "mesh.loft", output: false,
            bottom: "@hullChineCurve", top: "@sheerCurve", height: "=flareBandH + 0.015",
        },
        {
            id: "flareBand", type: "geo.smooth", mesh: "@flareBandRaw", smooth: true, angle: 48,
            at: [0, "=hullBaseY + lowerLoftH - 0.005", 0], region: "hull", output: true,
        },
        // Waterline boot stripe accent
        {
            id: "bootStripe", type: "mesh.extrude",
            outline: "@hullChineCurve", height: 0.07, bevel: 0.01,
            at: [0, "=hullBaseY + lowerLoftH - 0.035", 0], scale: [1.012, 1, 1.006],
            region: "trim", output: true,
        },
        // Hollow bulwark walls enclosing the recessed working deck
        {
            id: "upperHull", type: "mesh.extrude",
            outline: "@sheerCurve", holes: ["@cockpitHole"],
            height: "=bulwarkH", bevel: 0.02, bevelSegments: 2, smoothAngle: 48,
            at: [0, "=deckFloorY", 0], region: "hull", output: true,
        },
        // Recessed deck sole plate
        {
            id: "deckSole", type: "mesh.extrude",
            outline: "@cockpitHole", height: "=deckT", bevel: 0.008,
            at: [0, "=deckFloorY", 0], region: "deck", output: true,
        },
        // Chunky cap rail ringing the top of the bulwarks
        {
            id: "capRail", type: "mesh.extrude",
            outline: "@sheerCurve", holes: ["@cockpitHole"],
            height: "=capRailH", bevel: 0.014, bevelSegments: 2, smoothAngle: 48,
            at: [0, "=sheerY - 0.005", 0], scale: [1.022, 1, 1.01],
            region: "trim", output: true,
        },
        // Rubber rub rail wrapping sheer exterior
        {
            id: "rubRail", type: "mesh.extrude",
            outline: "@sheerCurve", holes: ["@cockpitHole"],
            height: 0.065, bevel: 0.015, smoothAngle: 48,
            at: [0, "=sheerY - 0.085", 0], scale: [1.028, 1, 1.014],
            region: "rubber", output: true,
        },
        // Foredeck non-slip inset plate & hatch
        {
            id: "foreHatchFrame", type: "mesh.box",
            size: ["=min(B * 0.22, 0.68)", 0.05, "=min(B * 0.20, 0.60)"], radius: 0.015,
            at: [0, "=capRailTopY + 0.018", "=wellFrontZ + (bowZ - wellFrontZ) * 0.34"],
            region: "metal", output: true,
        },
        {
            id: "foreHatchLid", type: "mesh.box",
            size: ["=min(B * 0.18, 0.56)", 0.062, "=min(B * 0.16, 0.48)"], radius: 0.012,
            at: [0, "=capRailTopY + 0.022", "=wellFrontZ + (bowZ - wellFrontZ) * 0.34"],
            region: "glass", output: true,
        },
        // Stern transom scupper cap / roller sill plate
        {
            id: "sternRoller", type: "mesh.cylinder", when: "=isTrawler",
            radius: 0.075, height: "=wellSternHW * 0.85", segments: 16, bevel: 0.012,
            at: ["=-wellSternHW * 0.425", "=capRailTopY + 0.04", "=sternZ + bulwarkT * 0.55"],
            rotate: [0, 0, -90], region: "steelDark", output: true,
        },

        // --- 3. Keel, Inboard Prop & Rudder OR Outboard Motor(s) ---
        // Full keel bar resting cleanly at y = 0 across all styles
        {
            id: "keelBar", type: "mesh.box",
            size: ["=keelW", "=hullBaseY + 0.12", "=keelLen"], radius: "=min(keelW * 0.28, 0.045)",
            at: [0, "=(hullBaseY + 0.12) * 0.5", "=keelZ"],
            region: "hullLower", output: true,
        },
        // Keel shoe extension running aft to support rudder heel (inboard only)
        {
            id: "keelShoe", type: "mesh.box", when: "=isInboard",
            size: ["=keelW * 0.82", 0.06, "=L * 0.18"], radius: 0.016,
            at: [0, 0.03, "=sternZ + L * 0.13"],
            region: "steelDark", output: true,
        },
        // Deadwood skeg fin tapering aft toward propeller
        {
            id: "skegFin", type: "mesh.box", when: "=isInboard",
            size: ["=keelW * 0.58", "=hullBaseY * 0.72", "=L * 0.12"], radius: 0.02,
            at: [0, "=0.06 + hullBaseY * 0.36", "=propZ + L * 0.075"],
            region: "hullLower", output: true,
        },
        // Propeller shaft (extends from hull along -Z to prop hub)
        {
            id: "propShaft", type: "mesh.cylinder", when: "=isInboard",
            radius: 0.028, height: "=L * 0.14", segments: 12,
            at: [0, "=propY", "=propZ + L * 0.14"], rotate: [-90, 0, 0],
            region: "bronze", output: true,
        },
        // 4-blade bronze propeller (build blades along +X so instance.radial fans them around +Y, then tilt into XY)
        {
            id: "propHub", type: "mesh.cone", when: "=isInboard", output: false,
            bottomRadius: 0.055, topRadius: 0.022, height: 0.13, segments: 14, bevel: 0.008,
            at: [0, 0, 0.05], rotate: [-90, 0, 0],
        },
        {
            id: "propBladeRaw", type: "mesh.box", when: "=isInboard", output: false,
            size: ["=propR * 0.92", 0.022, "=propR * 0.42"], radius: 0.009,
            at: ["=propR * 0.48", 0, 0], rotate: [26, 0, 0],
        },
        {
            id: "propBlades", type: "instance.radial", when: "=isInboard", output: false,
            mesh: "@propBladeRaw", count: 4, rotate: [90, 0, 0],
        },
        {
            id: "propeller", type: "geo.join", when: "=isInboard",
            meshes: ["@propHub", "@propBlades"],
            at: [0, "=propY", "=propZ"], region: "bronze", output: true,
        },
        // Rudder blade & stock
        {
            id: "rudderBlade", type: "mesh.box", when: "=isInboard",
            size: [0.055, "=rudderH", "=clamp(L * 0.045, 0.30, 0.58)"], radius: 0.018,
            at: [0, "=0.06 + rudderH * 0.5", "=rudderZ"],
            region: "hullLower", output: true,
        },
        {
            id: "rudderStock", type: "mesh.cylinder", when: "=isInboard",
            radius: 0.032, height: "=hullBaseY + 0.10", segments: 12,
            at: [0, 0.06, "=rudderZ + 0.04"], region: "steelDark", output: true,
        },

        // Outboard motor unit (built at x = 0, instanced single or twin)
        {
            id: "obClamp", type: "mesh.box", when: "=isOutboard", output: false,
            size: [0.22, 0.24, 0.22], radius: 0.025,
            at: [0, "=sheerY + 0.02", "=sternZ - 0.02"], region: "steelDark",
        },
        {
            id: "obCowling", type: "mesh.box", when: "=isOutboard", output: false,
            size: [0.34, 0.42, 0.52], radius: 0.09,
            at: [0, "=sheerY + 0.24", "=sternZ - 0.24"], region: "steelDark",
        },
        {
            id: "obTopVent", type: "mesh.box", when: "=isOutboard", output: false,
            size: [0.24, 0.06, 0.24], radius: 0.018,
            at: [0, "=sheerY + 0.44", "=sternZ - 0.28"], region: "rubber",
        },
        {
            id: "obLeg", type: "mesh.box", when: "=isOutboard", output: false,
            size: [0.13, "=obLegH", 0.26], radius: 0.04,
            at: [0, "=obSkegBottomY + obLegH * 0.5", "=sternZ - 0.22"], region: "steelDark",
        },
        {
            id: "obCavPlate", type: "mesh.box", when: "=isOutboard", output: false,
            size: [0.24, 0.028, 0.34], radius: 0.01,
            at: [0, "=obSkegBottomY + 0.16", "=sternZ - 0.24"], region: "steelDark",
        },
        {
            id: "obBullet", type: "mesh.cone", when: "=isOutboard", output: false,
            bottomRadius: 0.055, topRadius: 0.032, height: 0.28, segments: 12,
            at: [0, "=obSkegBottomY + 0.09", "=sternZ - 0.12"], rotate: [-90, 0, 0], region: "steelDark",
        },
        {
            id: "obPropBlade", type: "mesh.box", when: "=isOutboard", output: false,
            size: [0.13, 0.014, 0.05], radius: 0.005,
            at: [0.065, 0, 0], rotate: [24, 0, 0],
        },
        {
            id: "obProp", type: "instance.radial", when: "=isOutboard", output: false,
            mesh: "@obPropBlade", count: 3,
            at: [0, "=obSkegBottomY + 0.09", "=sternZ - 0.39"], rotate: [90, 0, 0],
            region: "bronze",
        },
        {
            id: "obUnit", type: "geo.join", when: "=isOutboard", output: false,
            meshes: ["@obClamp", "@obCowling", "@obTopVent", "@obLeg", "@obCavPlate", "@obBullet", "@obProp"],
        },
        {
            id: "outboardSingle", type: "geo.transform", when: "=isSingleOutboard",
            mesh: "@obUnit", at: [0, 0, 0], output: true,
        },
        {
            id: "obUnitOffset", type: "geo.transform", when: "=isTwinOutboard", output: false,
            mesh: "@obUnit", at: ["=obOffsetX", 0, 0],
        },
        {
            id: "outboardTwin", type: "instance.mirror", when: "=isTwinOutboard",
            mesh: "@obUnitOffset", axis: "x", output: true,
        },

        // --- 4. Hollow Wheelhouse (trawler / lobster) with real window openings & interior ---
        // Lower solid cabin walls (hollow rectangle ring from deckTopY to cabSillY)
        {
            id: "cabOuterRect", type: "curve.rect", when: "=!isSkiff",
            width: "=cabW", height: "=cabLen", radius: 0.12, cornerSegments: 5,
        },
        {
            id: "cabInnerRect", type: "curve.rect", when: "=!isSkiff",
            width: "=cabW - cabWallT * 2", height: "=cabLen - cabWallT * 2", radius: 0.07, cornerSegments: 4,
        },
        {
            id: "cabLowerWalls", type: "mesh.extrude", when: "=!isSkiff",
            outline: "@cabOuterRect", holes: ["@cabInnerRect"],
            height: "=cabH * 0.46", bevel: 0.015, bevelSegments: 2, smoothAngle: 45,
            at: [0, "=deckTopY", "=cabZ"], region: "cabin", output: true,
        },
        // Window corner posts & mullions (real open bays for see-through glazing!)
        {
            id: "cabCornerPost", type: "mesh.box", when: "=!isSkiff", output: false,
            size: [0.11, "=cabWinH + 0.04", 0.11], radius: 0.02,
            at: ["=cabW * 0.5 - 0.055", "=cabSillY + cabWinH * 0.5", "=cabFrontZ - 0.055"],
        },
        {
            id: "cabCornerPostsFront", type: "instance.mirror", when: "=!isSkiff", output: false,
            mesh: "@cabCornerPost", axis: "x",
        },
        {
            id: "cabCornerPostBack", type: "mesh.box", when: "=!isSkiff", output: false,
            size: [0.11, "=cabWinH + 0.04", 0.11], radius: 0.02,
            at: ["=cabW * 0.5 - 0.055", "=cabSillY + cabWinH * 0.5", "=cabBackZ + 0.055"],
        },
        {
            id: "cabCornerPostsBack", type: "instance.mirror", when: "=!isSkiff", output: false,
            mesh: "@cabCornerPostBack", axis: "x",
        },
        // Front windshield mullions (dividing into 3 crisp panes)
        {
            id: "cabFrontMullion", type: "mesh.box", when: "=!isSkiff", output: false,
            size: [0.065, "=cabWinH + 0.02", 0.085], radius: 0.012,
            at: ["=cabW * 0.16", "=cabSillY + cabWinH * 0.5", "=cabFrontZ - 0.045"],
        },
        {
            id: "cabFrontMullions", type: "instance.mirror", when: "=!isSkiff", output: false,
            mesh: "@cabFrontMullion", axis: "x",
        },
        // Side window center mullions
        {
            id: "cabSideMullion", type: "mesh.box", when: "=!isSkiff", output: false,
            size: [0.085, "=cabWinH + 0.02", 0.07], radius: 0.012,
            at: ["=cabW * 0.5 - 0.045", "=cabSillY + cabWinH * 0.5", "=cabZ"],
        },
        {
            id: "cabSideMullions", type: "instance.mirror", when: "=!isSkiff", output: false,
            mesh: "@cabSideMullion", axis: "x",
        },
        // Aft solid cheek panels flanking rear doorway
        {
            id: "cabAftPanelSingle", type: "mesh.box", when: "=!isSkiff", output: false,
            size: ["=(cabW - cabDoorW) * 0.5", "=cabWinH + 0.02", "=cabWallT"], radius: 0.012,
            at: ["=(cabDoorW + (cabW - cabDoorW) * 0.5) * 0.5", "=cabSillY + cabWinH * 0.5", "=cabBackZ + cabWallT * 0.5"],
        },
        {
            id: "cabAftPanels", type: "instance.mirror", when: "=!isSkiff", output: false,
            mesh: "@cabAftPanelSingle", axis: "x",
        },
        // Upper cabin header band right below roof
        {
            id: "cabHeader", type: "mesh.extrude", when: "=!isSkiff",
            outline: "@cabOuterRect", holes: ["@cabInnerRect"],
            height: "=cabH * 0.12", bevel: 0.01,
            at: [0, "=cabWinTopY", "=cabZ"], region: "cabin", output: true,
        },
        {
            id: "cabFrameJoin", type: "geo.join", when: "=!isSkiff",
            meshes: ["@cabCornerPostsFront", "@cabCornerPostsBack", "@cabFrontMullions", "@cabSideMullions", "@cabAftPanels"],
            region: "cabin", output: true,
        },
        // See-through bridge window panes (front & sides)
        {
            id: "cabFrontGlass", type: "mesh.box", when: "=!isSkiff",
            size: ["=cabW - 0.18", "=cabWinH", 0.022], radius: 0.004,
            at: [0, "=cabSillY + cabWinH * 0.5", "=cabFrontZ - 0.042"],
            region: "glass", output: true,
        },
        {
            id: "cabSideGlassSingle", type: "mesh.box", when: "=!isSkiff", output: false,
            size: [0.022, "=cabWinH", "=cabLen - 0.18"], radius: 0.004,
            at: ["=cabW * 0.5 - 0.042", "=cabSillY + cabWinH * 0.5", "=cabZ"],
        },
        {
            id: "cabSideGlass", type: "instance.mirror", when: "=!isSkiff",
            mesh: "@cabSideGlassSingle", axis: "x", region: "glass", output: true,
        },
        // Wheelhouse door (wooden trim frame with small window, slightly recessed in aft wall)
        {
            id: "cabDoorPanel", type: "mesh.box", when: "=!isSkiff",
            size: ["=cabDoorW - 0.06", "=cabH * 0.48", 0.045], radius: 0.01,
            at: [0, "=deckTopY + cabH * 0.25", "=cabBackZ + 0.045"],
            region: "interior", output: true,
        },
        {
            id: "cabDoorGlass", type: "mesh.box", when: "=!isSkiff",
            size: ["=cabDoorW * 0.54", "=cabWinH * 0.56", 0.025], radius: 0.006,
            at: [0, "=cabSillY + cabWinH * 0.56", "=cabBackZ + 0.045"],
            region: "glass", output: true,
        },
        // Interior helm dashboard, glowing screen, wheel & captain's chair
        {
            id: "cabDash", type: "mesh.box", when: "=!isSkiff",
            size: ["=cabW - cabWallT * 2.6", 0.42, 0.44], radius: 0.03,
            at: [0, "=cabSillY - 0.18", "=cabFrontZ - 0.30"],
            region: "interior", output: true,
        },
        {
            id: "cabScreen", type: "mesh.box", when: "=!isSkiff",
            size: [0.34, 0.20, 0.03], radius: 0.008,
            at: ["=cabW * 0.16", "=cabSillY + 0.10", "=cabFrontZ - 0.36"],
            rotate: [-22, 0, 0], region: "screen", output: true,
        },
        {
            id: "cabWheelRim", type: "mesh.torus", when: "=!isSkiff", output: false,
            major: 0.22, minor: 0.016, segments: 24, sides: 8,
        },
        {
            id: "cabWheelSpoke", type: "mesh.cylinder", when: "=!isSkiff", output: false,
            radius: 0.009, height: 0.22, segments: 8, rotate: [0, 0, -90],
        },
        {
            id: "cabWheelSpokes", type: "instance.radial", when: "=!isSkiff", output: false,
            mesh: "@cabWheelSpoke", count: 6,
        },
        {
            id: "cabHelmWheel", type: "geo.join", when: "=!isSkiff",
            meshes: ["@cabWheelRim", "@cabWheelSpokes"],
            at: ["=-cabW * 0.16", "=cabSillY + 0.08", "=cabFrontZ - 0.56"], rotate: [72, 0, 0],
            region: "bronze", output: true,
        },
        {
            id: "cabSeatPedestal", type: "mesh.cylinder", when: "=!isSkiff",
            radius: 0.055, height: 0.58, segments: 12,
            at: ["=-cabW * 0.16", "=deckTopY", "=cabZ - 0.08"], region: "steelDark", output: true,
        },
        {
            id: "cabSeatCushion", type: "mesh.box", when: "=!isSkiff",
            size: [0.46, 0.09, 0.44], radius: 0.03,
            at: ["=-cabW * 0.16", "=deckTopY + 0.62", "=cabZ - 0.08"], region: "seat", output: true,
        },
        {
            id: "cabSeatBack", type: "mesh.box", when: "=!isSkiff",
            size: [0.44, 0.44, 0.08], radius: 0.03,
            at: ["=-cabW * 0.16", "=deckTopY + 0.86", "=cabZ - 0.26"], rotate: [-10, 0, 0],
            region: "seat", output: true,
        },

        // Wheelhouse roof, sun visor & optional aft canopy overhang
        {
            id: "cabRoof", type: "mesh.box", when: "=!isSkiff",
            size: ["=cabW + 0.22", 0.095, "=cabRoofTotalLen"], radius: 0.032,
            at: [0, "=cabRoofY + 0.045", "=cabRoofZ"],
            region: "trim", output: true,
        },
        // Aft canopy support poles (when canopy extends aft)
        {
            id: "canopyPoleSingle", type: "mesh.cylinder", when: "=!isSkiff && hasCanopy", output: false,
            radius: 0.022, height: "=cabH", segments: 10,
            at: ["=cabW * 0.48", "=deckTopY", "=cabBackZ - cabCanopyLen + 0.08"],
        },
        {
            id: "canopyPoles", type: "instance.mirror", when: "=!isSkiff && hasCanopy",
            mesh: "@canopyPoleSingle", axis: "x", region: "metal", output: true,
        },
        // Roof perimeter safety rail
        {
            id: "roofRailPath", type: "path.points", when: "=!isSkiff", fillet: 0.04,
            points: [
                ["=-cabW * 0.48", "=cabRoofY + 0.09", "=cabBackZ - cabCanopyLen + 0.14"],
                ["=-cabW * 0.48", "=cabRoofY + 0.30", "=cabBackZ - cabCanopyLen + 0.14"],
                ["=-cabW * 0.48", "=cabRoofY + 0.30", "=cabFrontZ - 0.06"],
                ["=-cabW * 0.48", "=cabRoofY + 0.09", "=cabFrontZ - 0.06"],
            ],
        },
        {
            id: "roofRailHalf", type: "mesh.sweep", when: "=!isSkiff", output: false,
            path: "@roofRailPath", radius: 0.014, sides: 8,
        },
        {
            id: "roofRails", type: "instance.mirror", when: "=!isSkiff",
            mesh: "@roofRailHalf", axis: "x", region: "metal", output: true,
        },
        // Air horn & searchlight on visor
        {
            id: "searchlightBody", type: "mesh.cylinder", when: "=!isSkiff",
            radius: 0.075, height: 0.16, segments: 14, bevel: 0.014,
            at: [0, "=cabRoofY + 0.19", "=cabFrontZ - 0.02"], rotate: [90, 0, 0],
            region: "white", output: true,
        },
        {
            id: "searchlightLens", type: "mesh.cylinder", when: "=!isSkiff",
            radius: 0.06, height: 0.02, segments: 14,
            at: [0, "=cabRoofY + 0.19", "=cabFrontZ + 0.13"], rotate: [90, 0, 0],
            region: "deckLight", output: true,
        },
        // Exhaust stack behind wheelhouse
        {
            id: "exhaustStack", type: "mesh.cone", when: "=!isSkiff && isInboard",
            bottomRadius: 0.08, topRadius: 0.062, height: "=cabH * 0.62", segments: 14, bevel: 0.01,
            at: ["=-cabW * 0.28", "=cabRoofY + 0.06", "=cabBackZ + 0.22"],
            region: "steelDark", output: true,
        },
        // Lifebuoy ring mounted on starboard wheelhouse side
        {
            id: "lifebuoy", type: "mesh.torus", when: "=!isSkiff && hasLifebuoy",
            major: 0.24, minor: 0.055, segments: 24, sides: 10,
            at: ["=cabW * 0.5 + 0.065", "=deckTopY + cabH * 0.42", "=cabZ - cabLen * 0.14"],
            rotate: [0, 0, 90], region: "buoy", output: true,
        },

        // --- 5. Open Skiff Center Console, Windshield, T-Top & Leaning Post ---
        {
            id: "consoleBody", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW", "=consoleH", "=consoleLen"], radius: 0.065,
            at: [0, "=deckTopY + consoleH * 0.5", "=consoleZ"],
            region: "cabin", output: true,
        },
        // Forward bench seat & backrest on the front of the center console
        {
            id: "consoleFrontSeat", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW * 0.92", 0.34, 0.36], radius: 0.04,
            at: [0, "=deckTopY + 0.18", "=consoleZ + consoleLen * 0.5 + 0.16"],
            region: "cabin", output: true,
        },
        {
            id: "consoleFrontCushion", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW * 0.88", 0.08, 0.34], radius: 0.025,
            at: [0, "=deckTopY + 0.38", "=consoleZ + consoleLen * 0.5 + 0.16"],
            region: "seat", output: true,
        },
        {
            id: "consoleFrontBack", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW * 0.82", 0.24, 0.07], radius: 0.022,
            at: [0, "=deckTopY + 0.62", "=consoleZ + consoleLen * 0.5 + 0.02"],
            region: "seat", output: true,
        },
        {
            id: "consoleScreen", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW * 0.42", 0.18, 0.03], radius: 0.008,
            at: ["=consoleW * 0.14", "=consoleTopY - 0.18", "=consoleZ - consoleLen * 0.49"],
            rotate: [18, 0, 0], region: "screen", output: true,
        },
        {
            id: "consoleWheel", type: "mesh.torus", when: "=isSkiff",
            major: 0.17, minor: 0.015, segments: 20, sides: 8,
            at: ["=-consoleW * 0.18", "=consoleTopY - 0.20", "=consoleZ - consoleLen * 0.56"],
            rotate: [74, 0, 0], region: "steelDark", output: true,
        },
        {
            id: "consoleWindshield", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW * 0.90", 0.40, 0.025], radius: 0.008,
            at: [0, "=consoleTopY + 0.18", "=consoleZ + consoleLen * 0.18"],
            rotate: [-16, 0, 0], region: "glass", output: true,
        },
        {
            id: "consoleGrabPath", type: "path.points", when: "=isSkiff", fillet: 0.05,
            points: [
                ["=-consoleW * 0.48", "=consoleTopY - 0.04", "=consoleZ - consoleLen * 0.36"],
                ["=-consoleW * 0.48", "=consoleTopY + 0.42", "=consoleZ - consoleLen * 0.36"],
                ["=-consoleW * 0.48", "=consoleTopY + 0.42", "=consoleZ + consoleLen * 0.30"],
                ["=consoleW * 0.48", "=consoleTopY + 0.42", "=consoleZ + consoleLen * 0.30"],
                ["=consoleW * 0.48", "=consoleTopY + 0.42", "=consoleZ - consoleLen * 0.36"],
                ["=consoleW * 0.48", "=consoleTopY - 0.04", "=consoleZ - consoleLen * 0.36"],
            ],
        },
        {
            id: "consoleGrabRail", type: "mesh.sweep", when: "=isSkiff",
            path: "@consoleGrabPath", radius: 0.016, sides: 8, region: "metal", output: true,
        },
        // Leaning post / helm bench
        {
            id: "leaningLegSingle", type: "mesh.cylinder", when: "=isSkiff", output: false,
            radius: 0.022, height: 0.68, segments: 10,
            at: ["=consoleW * 0.44", "=deckTopY", "=consoleZ - consoleLen * 0.5 - 0.54"],
        },
        {
            id: "leaningLegs", type: "instance.mirror", when: "=isSkiff",
            mesh: "@leaningLegSingle", axis: "x", region: "metal", output: true,
        },
        {
            id: "leaningSeat", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW * 1.06", 0.11, 0.38], radius: 0.035,
            at: [0, "=deckTopY + 0.72", "=consoleZ - consoleLen * 0.5 - 0.54"],
            region: "seat", output: true,
        },
        {
            id: "leaningBack", type: "mesh.box", when: "=isSkiff",
            size: ["=consoleW * 1.02", 0.16, 0.09], radius: 0.03,
            at: [0, "=deckTopY + 0.96", "=consoleZ - consoleLen * 0.5 - 0.72"],
            region: "seat", output: true,
        },
        // T-top canopy (skiff)
        {
            id: "tTopCanopy", type: "mesh.box", when: "=isSkiff && hasCanopy",
            size: ["=tTopW", 0.065, "=tTopLen"], radius: 0.025,
            at: [0, "=tTopY", "=consoleZ - 0.08"], region: "trim", output: true,
        },
        {
            id: "tTopPostSingle", type: "mesh.cylinder", when: "=isSkiff && hasCanopy", output: false,
            radius: 0.022, height: "=tTopY - deckTopY", segments: 10,
            at: ["=consoleW * 0.52", "=deckTopY", "=consoleZ + consoleLen * 0.36"],
        },
        {
            id: "tTopPostBackSingle", type: "mesh.cylinder", when: "=isSkiff && hasCanopy", output: false,
            radius: 0.022, height: "=tTopY - deckTopY", segments: 10,
            at: ["=consoleW * 0.52", "=deckTopY", "=consoleZ - consoleLen * 0.36"],
        },
        {
            id: "tTopPostsPair", type: "geo.join", when: "=isSkiff && hasCanopy", output: false,
            meshes: ["@tTopPostSingle", "@tTopPostBackSingle"],
        },
        {
            id: "tTopPosts", type: "instance.mirror", when: "=isSkiff && hasCanopy",
            mesh: "@tTopPostsPair", axis: "x", region: "metal", output: true,
        },

        // --- 6. Mast, Radar Dome & Outriggers (trawler / lobster) ---
        {
            id: "mastPole", type: "mesh.cone", when: "=!isSkiff && hasMast",
            bottomRadius: "=mastR", topRadius: "=mastR * 0.52", height: "=mastH", segments: 14,
            at: [0, "=mastBaseY", "=mastZ"], rotate: [-5, 0, 0],
            region: "metal", output: true,
        },
        // Tripod aft mast stays
        {
            id: "mastStayPath", type: "path.points", when: "=!isSkiff && hasMast",
            points: [
                ["=cabW * 0.32", "=cabRoofY + 0.08", "=cabBackZ + 0.16"],
                [0, "=mastBaseY + mastH * 0.62", "=mastZ - mastH * 0.055"],
            ],
        },
        {
            id: "mastStaySingle", type: "mesh.sweep", when: "=!isSkiff && hasMast", output: false,
            path: "@mastStayPath", radius: 0.02, sides: 8,
        },
        {
            id: "mastStays", type: "instance.mirror", when: "=!isSkiff && hasMast",
            mesh: "@mastStaySingle", axis: "x", region: "metal", output: true,
        },
        // Horizontal crosstree bar
        {
            id: "crosstree", type: "mesh.cylinder", when: "=!isSkiff && hasMast",
            radius: 0.024, height: "=spreaderSpan", segments: 10,
            at: ["=-spreaderSpan * 0.5", "=spreaderY", "=mastZ - mastH * 0.045"],
            rotate: [0, 0, -90], region: "metal", output: true,
        },
        // Twin glowing deck floodlights under crosstree
        {
            id: "floodLampSingle", type: "mesh.box", when: "=!isSkiff && hasMast", output: false,
            size: [0.14, 0.09, 0.07], radius: 0.014,
            at: ["=spreaderSpan * 0.38", "=spreaderY - 0.055", "=mastZ - mastH * 0.045 - 0.04"],
        },
        {
            id: "floodLamps", type: "instance.mirror", when: "=!isSkiff && hasMast",
            mesh: "@floodLampSingle", axis: "x", region: "deckLight", output: true,
        },
        // Radar dome on forward mast shelf
        {
            id: "radarBracket", type: "mesh.box", when: "=!isSkiff && hasMast && hasRadar",
            size: [0.18, 0.045, 0.34], radius: 0.01,
            at: [0, "=mastBaseY + mastH * 0.34", "=mastZ + 0.16"], region: "metal", output: true,
        },
        {
            id: "radarDome", type: "mesh.lathe", when: "=!isSkiff && hasMast && hasRadar", segments: 24,
            profile: [
                [0, 0], [0.22, 0], [0.30, 0.05], [0.31, 0.11], [0.24, 0.17], [0.10, 0.20], [0, 0.21],
            ],
            at: [0, "=mastBaseY + mastH * 0.36", "=mastZ + 0.22"], region: "white", output: true,
        },
        // Outrigger poles (trawler — pivoted cleanly outward by outriggerAngle!)
        {
            id: "outriggerPole", type: "mesh.cone", when: "=isTrawler && hasMast && hasOutriggers", output: false,
            bottomRadius: 0.056, topRadius: 0.018, height: "=outriggerLen", segments: 10,
            at: ["=outriggerHingeX", "=outriggerHingeY", "=outriggerHingeZ"],
            rotate: [-6, 0, "=-outriggerAngle"],
        },
        {
            id: "outriggerCollar", type: "mesh.sphere", when: "=isTrawler && hasMast && hasOutriggers", output: false,
            radius: 0.088, segments: 10, rings: 8,
            at: ["=outriggerHingeX", "=outriggerHingeY", "=outriggerHingeZ"],
        },
        {
            id: "outriggerHalf", type: "geo.join", when: "=isTrawler && hasMast && hasOutriggers", output: false,
            meshes: ["@outriggerPole", "@outriggerCollar"],
        },
        {
            id: "outriggers", type: "instance.mirror", when: "=isTrawler && hasMast && hasOutriggers",
            mesh: "@outriggerHalf", axis: "x", region: "metal", output: true,
        },

        // --- 7. Stern A-Frame Gantry & Trawl Winch (trawler) ---
        {
            id: "aFrameLegPath", type: "path.points", when: "=isTrawler && hasAFrame", fillet: 0.08,
            points: [
                ["=aFrameLegBaseX", "=capRailTopY - 0.04", "=aFrameLegBaseZ"],
                ["=aFrameTopX", "=aFrameTopY", "=aFrameTopZ"],
            ],
        },
        {
            id: "aFrameLegHalf", type: "mesh.sweep", when: "=isTrawler && hasAFrame", output: false,
            path: "@aFrameLegPath", radius: 0.082, sides: 10,
        },
        {
            id: "aFrameLegs", type: "instance.mirror", when: "=isTrawler && hasAFrame",
            mesh: "@aFrameLegHalf", axis: "x", region: "steelDark", output: true,
        },
        {
            id: "aFrameCrossbeam", type: "mesh.cylinder", when: "=isTrawler && hasAFrame",
            radius: 0.082, height: "=aFrameTopX * 2 + 0.18", segments: 12, bevel: 0.016,
            at: ["=-aFrameTopX - 0.09", "=aFrameTopY", "=aFrameTopZ"],
            rotate: [0, 0, -90], region: "steelDark", output: true,
        },
        // Diagonal corner gussets bracing crossbeam
        {
            id: "aFrameBracePath", type: "path.points", when: "=isTrawler && hasAFrame",
            points: [
                ["=aFrameTopX + 0.04", "=aFrameTopY - 0.48", "=aFrameTopZ + 0.04"],
                ["=aFrameTopX - 0.42", "=aFrameTopY - 0.02", "=aFrameTopZ"],
            ],
        },
        {
            id: "aFrameBraceHalf", type: "mesh.sweep", when: "=isTrawler && hasAFrame", output: false,
            path: "@aFrameBracePath", radius: 0.038, sides: 8,
        },
        {
            id: "aFrameBraces", type: "instance.mirror", when: "=isTrawler && hasAFrame",
            mesh: "@aFrameBraceHalf", axis: "x", region: "steelDark", output: true,
        },
        // Hanging trawl pulley block
        {
            id: "aFrameBlock", type: "mesh.cylinder", when: "=isTrawler && hasAFrame",
            radius: 0.11, height: 0.09, segments: 14,
            at: [-0.045, "=aFrameTopY - 0.18", "=aFrameTopZ"], rotate: [0, 0, -90],
            region: "trim", output: true,
        },
        // Hydraulic trawl winch sitting on working deck
        {
            id: "winchFrameSingle", type: "mesh.box", when: "=isTrawler && hasAFrame", output: false,
            size: [0.075, "=winchR * 2.1", "=winchR * 2.0"], radius: 0.016,
            at: ["=winchW * 0.5", "=deckTopY + winchR * 1.05", "=winchZ"],
        },
        {
            id: "winchFrames", type: "instance.mirror", when: "=isTrawler && hasAFrame",
            mesh: "@winchFrameSingle", axis: "x", region: "steelDark", output: true,
        },
        {
            id: "winchDrum", type: "mesh.cylinder", when: "=isTrawler && hasAFrame",
            radius: "=winchR * 0.72", height: "=winchW - 0.08", segments: 18,
            at: ["=-(winchW - 0.08) * 0.5", "=deckTopY + winchR * 1.05", "=winchZ"],
            rotate: [0, 0, -90], region: "rope", output: true,
        },
        {
            id: "winchFlangeSingle", type: "mesh.cylinder", when: "=isTrawler && hasAFrame", output: false,
            radius: "=winchR * 0.94", height: 0.032, segments: 18,
            at: ["=winchW * 0.42", "=deckTopY + winchR * 1.05", "=winchZ"],
            rotate: [0, 0, -90],
        },
        {
            id: "winchFlanges", type: "instance.mirror", when: "=isTrawler && hasAFrame",
            mesh: "@winchFlangeSingle", axis: "x", region: "steelDark", output: true,
        },
        // Trawl warp cables from winch up to A-frame blocks
        {
            id: "warpCablePath", type: "path.points", when: "=isTrawler && hasAFrame",
            points: [
                ["=winchW * 0.25", "=deckTopY + winchR * 1.5", "=winchZ"],
                ["=aFrameTopX * 0.55", "=aFrameTopY - 0.06", "=aFrameTopZ"],
            ],
        },
        {
            id: "warpCableHalf", type: "mesh.sweep", when: "=isTrawler && hasAFrame", output: false,
            path: "@warpCablePath", radius: 0.011, sides: 6,
        },
        {
            id: "warpCables", type: "instance.mirror", when: "=isTrawler && hasAFrame",
            mesh: "@warpCableHalf", axis: "x", region: "rope", output: true,
        },

        // --- 8. Starboard Pot-Hauler Davit (lobster) ---
        {
            id: "davitPath", type: "path.points", when: "=isLobster && hasDavit", fillet: 0.14,
            points: [
                ["=davitX", "=capRailTopY - 0.12", "=davitZ"],
                ["=davitX", "=capRailTopY + 1.05", "=davitZ"],
                ["=davitX + 0.54", "=capRailTopY + 1.50", "=davitZ"],
            ],
        },
        {
            id: "davitArm", type: "mesh.sweep", when: "=isLobster && hasDavit",
            path: "@davitPath", radius: 0.052, sides: 10, region: "metal", output: true,
        },
        {
            id: "davitBlock", type: "mesh.cylinder", when: "=isLobster && hasDavit",
            radius: 0.105, height: 0.07, segments: 14,
            at: ["=davitX + 0.50", "=capRailTopY + 1.32", "=davitZ - 0.035"],
            rotate: [90, 0, 0], region: "bronze", output: true,
        },
        {
            id: "davitLine", type: "mesh.cylinder", when: "=isLobster && hasDavit",
            radius: 0.011, height: 1.15, segments: 6,
            at: ["=davitX + 0.50", "=capRailTopY + 0.18", "=davitZ"],
            region: "rope", output: true,
        },

        // --- 9. Fish Hold Hatch & Deck Cargo ---
        {
            id: "fishHatchFrame", type: "mesh.box", when: "=!isSkiff",
            size: ["=min(B * 0.34, 1.25)", 0.065, "=min(workLen * 0.48, 1.25)"], radius: 0.015,
            at: [0, "=deckTopY + 0.03", "=workMidZ"],
            region: "trim", output: true,
        },
        {
            id: "fishHatchLid", type: "mesh.box", when: "=!isSkiff",
            size: ["=min(B * 0.30, 1.12)", 0.08, "=min(workLen * 0.42, 1.12)"], radius: 0.014,
            at: [0, "=deckTopY + 0.038", "=workMidZ"],
            region: "deck", output: true,
        },
        // Stacked Fish Crates
        {
            id: "fishCrateUnit", type: "mesh.box", when: "=cargoStyle == 'crates'", output: false,
            size: ["=crateW", "=crateH", "=crateD"], radius: 0.02,
        },
        {
            id: "fishCrateRim", type: "mesh.box", when: "=cargoStyle == 'crates'", output: false,
            size: ["=crateW + 0.04", 0.045, "=crateD + 0.04"], radius: 0.012,
            at: [0, "=crateH * 0.46", 0],
        },
        {
            id: "fishCrateJoined", type: "geo.join", when: "=cargoStyle == 'crates'", output: false,
            meshes: ["@fishCrateUnit", "@fishCrateRim"],
        },
        {
            id: "fishCrates", type: "geo.transform", when: "=cargoStyle == 'crates'",
            mesh: "@fishCrateJoined", repeat: "=cargoCount",
            at: [
                "=index % 2 == 0 ? cargoSideX : -cargoSideX",
                "=deckTopY + crateH * 0.5 + floor(index / 2) * (crateH + 0.005)",
                "=workBackZ + 0.35",
            ],
            rotate: [0, "=(index % 2 == 0 ? 1 : -1) * 6 + rand(index) * 8 - 4", 0],
            region: "cargo", output: true,
        },
        // Stacked Lobster Traps
        {
            id: "trapFrame", type: "mesh.box", when: "=cargoStyle == 'traps'", output: false,
            size: ["=trapW", "=trapH", "=trapD"], radius: 0.018, region: "cargo",
        },
        {
            id: "trapBandA", type: "mesh.box", when: "=cargoStyle == 'traps'", output: false,
            size: [0.04, "=trapH + 0.02", "=trapD + 0.02"], radius: 0.008,
            at: ["=trapW * 0.32", 0, 0], region: "trim",
        },
        {
            id: "trapBandB", type: "mesh.box", when: "=cargoStyle == 'traps'", output: false,
            size: [0.04, "=trapH + 0.02", "=trapD + 0.02"], radius: 0.008,
            at: ["=-trapW * 0.32", 0, 0], region: "trim",
        },
        {
            id: "trapJoined", type: "geo.join", when: "=cargoStyle == 'traps'", output: false,
            meshes: ["@trapFrame", "@trapBandA", "@trapBandB"],
        },
        {
            id: "lobsterTraps", type: "geo.transform", when: "=cargoStyle == 'traps'",
            mesh: "@trapJoined", repeat: "=cargoCount",
            at: [
                "=index < 3 ? cargoSideX * 0.85 : -cargoSideX * 0.85",
                "=deckTopY + trapH * 0.5 + (index % 3) * (trapH + 0.005)",
                "=workBackZ + 0.44",
            ],
            rotate: [0, "=index < 3 ? 4 : -5", 0],
            output: true,
        },
        // Marine Cooler Box
        {
            id: "coolerBody", type: "mesh.box", when: "=cargoStyle == 'cooler'",
            size: [0.76, 0.38, 0.44], radius: 0.032,
            at: [0, "=deckTopY + 0.19", "=workBackZ + 0.42"],
            region: "cargo", output: true,
        },
        {
            id: "coolerLid", type: "mesh.box", when: "=cargoStyle == 'cooler'",
            size: [0.80, 0.08, 0.48], radius: 0.025,
            at: [0, "=deckTopY + 0.41", "=workBackZ + 0.42"],
            region: "white", output: true,
        },

        // --- 10. Bow Rail, Anchor & Cleats ---
        {
            id: "bowRailPath", type: "path.points", when: "=hasBowRail", fillet: 0.08,
            points: [
                ["=-halfB * 0.72", "=capRailTopY", "=L * 0.22"],
                ["=-halfB * 0.68", "=capRailTopY + 0.52", "=L * 0.22"],
                ["=-halfB * 0.44", "=capRailTopY + 0.56", "=L * 0.36"],
                [0, "=capRailTopY + 0.60", "=bowZ + bowFlare * 0.26"],
                ["=halfB * 0.44", "=capRailTopY + 0.56", "=L * 0.36"],
                ["=halfB * 0.68", "=capRailTopY + 0.52", "=L * 0.22"],
                ["=halfB * 0.72", "=capRailTopY", "=L * 0.22"],
            ],
        },
        {
            id: "bowRail", type: "mesh.sweep", when: "=hasBowRail",
            path: "@bowRailPath", radius: 0.018, sides: 8, region: "metal", output: true,
        },
        {
            id: "bowStanchion", type: "mesh.cylinder", when: "=hasBowRail", output: false,
            radius: 0.015, height: 0.56, segments: 8,
            at: ["=halfB * 0.44", "=capRailTopY - 0.01", "=L * 0.36"],
        },
        {
            id: "bowStanchions", type: "instance.mirror", when: "=hasBowRail",
            mesh: "@bowStanchion", axis: "x", region: "metal", output: true,
        },
        // Foredeck Samson bollard post
        {
            id: "samsonPost", type: "mesh.box",
            size: [0.13, 0.34, 0.13], radius: 0.018,
            at: [0, "=capRailTopY + 0.16", "=bowZ - 0.35"], region: "trim", output: true,
        },
        {
            id: "samsonCross", type: "mesh.cylinder",
            radius: 0.028, height: 0.34, segments: 10,
            at: [-0.17, "=capRailTopY + 0.27", "=bowZ - 0.35"], rotate: [0, 0, -90],
            region: "metal", output: true,
        },

        // --- 11. Tire Fenders along Hull Sides (with rope lanyards to cap rail) ---
        {
            id: "fenderTire", type: "mesh.torus", when: "=hasFenders", output: false,
            major: "=clamp(hullDepth * 0.17, 0.16, 0.26)", minor: "=clamp(hullDepth * 0.068, 0.06, 0.10)",
            segments: 18, sides: 8, rotate: [0, 0, 90], region: "rubber",
        },
        {
            id: "fenderLanyard", type: "mesh.cylinder", when: "=hasFenders", output: false,
            radius: 0.012, height: "=hullDepth * 0.34", segments: 6,
            at: [-0.01, 0, 0], region: "rope",
        },
        {
            id: "fenderAssembly", type: "geo.join", when: "=hasFenders", output: false,
            meshes: ["@fenderTire", "@fenderLanyard"],
        },
        {
            id: "fenderSideRight", type: "geo.transform", when: "=hasFenders", output: false,
            mesh: "@fenderAssembly", repeat: 3,
            at: [
                "=halfB * (index == 1 ? 0.99 : (index == 0 ? 0.95 : 0.94)) + clamp(hullDepth * 0.06, 0.06, 0.095)",
                "=sheerY - hullDepth * 0.32",
                "=L * (0.10 - index * 0.16)",
            ],
        },
        {
            id: "fenders", type: "instance.mirror", when: "=hasFenders",
            mesh: "@fenderSideRight", axis: "x", output: true,
        },

        // --- 12. Gunwale Fishing Rods ---
        {
            id: "rodHolder", type: "mesh.cylinder", when: "=rodCount > 0", output: false,
            radius: 0.024, height: 0.22, segments: 8, region: "metal",
        },
        {
            id: "rodShaft", type: "mesh.cone", when: "=rodCount > 0", output: false,
            bottomRadius: 0.014, topRadius: 0.004, height: "=clamp(L * 0.20, 1.5, 2.3)", segments: 8,
            at: [0, 0.14, 0], region: "steelDark",
        },
        {
            id: "rodJoined", type: "geo.join", when: "=rodCount > 0", output: false,
            meshes: ["@rodHolder", "@rodShaft"],
        },
        {
            id: "fishingRods", type: "geo.transform", when: "=rodCount > 0",
            mesh: "@rodJoined", repeat: "=rodCount",
            at: [
                "=(index % 2 == 0 ? 1 : -1) * (wellMidHW + bulwarkT * 0.45)",
                "=capRailTopY - 0.02",
                "=workBackZ + 0.35 + floor(index / 2) * 0.58",
            ],
            rotate: [-26, 0, "=(index % 2 == 0 ? -1 : 1) * 20"],
            output: true,
        },

        // --- 13. Navigation & Masthead Lights ---
        {
            id: "portNavLight", type: "mesh.box", when: "=hasNavLights",
            size: [0.06, 0.06, 0.11], radius: 0.014,
            at: ["=isSkiff ? consoleW * 0.54 : cabW * 0.52", "=isSkiff ? consoleTopY + 0.12 : cabRoofY + 0.14", "=isSkiff ? consoleZ + 0.14 : cabFrontZ - 0.18"],
            region: "navRed", output: true,
        },
        {
            id: "stbdNavLight", type: "mesh.box", when: "=hasNavLights",
            size: [0.06, 0.06, 0.11], radius: 0.014,
            at: ["=isSkiff ? -consoleW * 0.54 : -cabW * 0.52", "=isSkiff ? consoleTopY + 0.12 : cabRoofY + 0.14", "=isSkiff ? consoleZ + 0.14 : cabFrontZ - 0.18"],
            region: "navGreen", output: true,
        },
        {
            id: "mastheadLamp", type: "mesh.cylinder", when: "=hasNavLights && !isSkiff && hasMast",
            radius: 0.04, height: 0.09, segments: 12,
            at: [0, "=mastTopY", "=mastZ - mastH * 0.087"],
            region: "deckLight", output: true,
        },
        {
            id: "tTopLight", type: "mesh.cylinder", when: "=hasNavLights && isSkiff && hasCanopy",
            radius: 0.036, height: 0.08, segments: 12,
            at: [0, "=tTopY + 0.03", "=consoleZ - 0.08"],
            region: "deckLight", output: true,
        },
    ],
};

export default fishingBoatDef;
