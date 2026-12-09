import type { ObjectDef } from "../mesha_object";

// A sloop-rigged sailboat facing +Z (bow at +Z, stern at -Z), centered on X = 0, resting
// cleanly on y = 0 at the bottom of its keel.
//
//                     /|
//                    / |  mainsail + jib (billowing with windBillow, rotating with boomAngle)
//                   /  |
//            jib   /   |______ boom
//                 /    |     /
//      __________/_____|____/____  pulpit, stanchions, lifelines, coachroof, recessed cockpit
//     \_______________________/  contoured hull (lower loft + upper hollow-cockpit extrude)
//              \____/            fin / full / shoal keel + torpedo bulb + rudder
//
// Styles:
// - cruiser: balanced offshore sloop with coachroof cabin, portlights, wheel helm, fin keel
// - racer: sleek performance hull, tall mast, deep bulb keel, open cockpit, twin-spreader rig
// - classic: traditional yacht with wooden hull/deck option, full keel, bowsprit, tiller helm

export const sailboatDef: ObjectDef = {
    id: "transport.sailboat",
    name: "Sailboat",
    category: "Transport",
    tags: [
        "sailboat", "boat", "yacht", "sloop", "marine", "sailing", "ship",
        "transport", "watercraft", "vessel", "keel", "mast", "sails",
    ],
    description: "A sloop-rigged sailboat with sculpted hull, recessed cockpit, cabin coachroof with portlights, keel and rudder, mast with spreaders and standing rigging, and billowing mainsail and jib.",
    featured: [
        "style", "length", "beam", "keelStyle", "helmStyle",
        "showSails", "boomAngle", "windBillow", "hullFinish", "sailFinish",
    ],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "hull", label: "Hull & Deck" },
        { id: "rig", label: "Rigging & Sails" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "style", label: "Style", type: "enum", default: "cruiser", options: ["cruiser", "racer", "classic"], optionLabels: ["Offshore cruiser", "Performance racer", "Classic yacht"], group: "hull" },
        { id: "length", label: "Hull length", type: "number", default: 9.2, min: 5.5, max: 14.5, unit: "m", group: "size" },
        { id: "beam", label: "Beam (width)", type: "number", default: 2.85, min: 1.8, max: 4.4, unit: "m", group: "size" },
        { id: "freeboard", label: "Hull depth", type: "number", default: 1.05, min: 0.72, max: 1.55, unit: "m", group: "size" },
        { id: "keelDepth", label: "Keel depth", type: "number", default: 1.05, min: 0.45, max: 1.75, unit: "m", group: "size" },

        // --- Hull & Deck ---
        { id: "keelStyle", label: "Keel", type: "enum", default: "fin", options: ["fin", "full", "shoal"], optionLabels: ["Fin & bulb", "Full traditional", "Shoal wing"], group: "hull" },
        { id: "helmStyle", label: "Helm", type: "enum", default: "wheel", options: ["wheel", "tiller"], optionLabels: ["Pedestal wheel", "Tiller"], group: "hull" },
        { id: "hasCabin", label: "Cabin coachroof", type: "bool", default: true, group: "hull" },
        { id: "lifelines", label: "Pulpit & lifelines", type: "bool", default: true, group: "hull" },
        { id: "navLights", label: "Navigation lights", type: "bool", default: true, group: "hull" },

        // --- Rigging & Sails ---
        { id: "mastHeight", label: "Mast height", type: "number", default: 10.5, min: 6.5, max: 16.5, unit: "m", group: "rig" },
        { id: "showSails", label: "Hoist sails", type: "bool", default: true, group: "rig" },
        { id: "showJib", label: "Headsail (jib)", type: "bool", default: true, group: "rig", visibleIf: "=showSails" },
        { id: "boomAngle", label: "Boom angle", type: "number", default: 16, min: -65, max: 65, unit: "deg", group: "rig" },
        { id: "windBillow", label: "Sail billow", type: "number", default: 0.35, min: 0, max: 0.85, group: "rig", visibleIf: "=showSails", description: "How full the sails fill with wind." },

        // --- Materials ---
        { id: "hullFinish", label: "Hull", type: "material", default: "paint.white", materials: ["paint", "wood", "composite", "metal.rust"], group: "materials" },
        { id: "bootFinish", label: "Boot stripe & keel", type: "material", default: "paint.navy", materials: ["paint", "metal.gunmetal", "metal.black", "metal.bronze", "metal.rust"], group: "materials" },
        { id: "deckFinish", label: "Deck & cockpit", type: "material", default: "wood.teak", materials: ["wood", "paint.white", "paint.cream", "composite.white", "composite.grey"], group: "materials" },
        { id: "cabinFinish", label: "Cabin & coaming", type: "material", default: "paint.white", materials: ["paint", "wood", "composite"], group: "materials" },
        { id: "sparFinish", label: "Mast & boom", type: "material", default: "metal.aluminum", materials: ["metal.aluminum", "metal.black", "composite.black", "wood.oak", "wood.teak"], group: "materials" },
        { id: "sailFinish", label: "Sails", type: "material", default: "canvas.white", materials: ["canvas.white", "fabric.white", "fabric.oatmeal", "fabric.navy", "fabric.rust", "fabric.canvas", "composite.black"], group: "materials", visibleIf: "=showSails" },
        { id: "glassFinish", label: "Portlight glass", type: "material", default: "glass.windowTinted", materials: ["glass"], group: "materials", visibleIf: "=hasCabin" },
    ],
    derived: {
        L: "=length",
        B: "=beam",
        H: "=freeboard",
        isRacer: "=style == 'racer'",
        isClassic: "=style == 'classic'",
        isFin: "=keelStyle == 'fin'",
        isFull: "=keelStyle == 'full'",
        isShoal: "=keelStyle == 'shoal'",
        isWheel: "=helmStyle == 'wheel'",

        // Vertical stations (keel bottom sits at y = 0)
        hullBaseY: "=keelDepth",
        bilgeH: "=H * 0.56",
        cockpitFloorY: "=hullBaseY + bilgeH",
        upperH: "=H - bilgeH",
        sheerY: "=hullBaseY + H",
        deckT: 0.032,
        deckTopY: "=sheerY + deckT",

        // Planform Z coordinates (bow at +Z, stern at -Z)
        bowZ: "=L * 0.5",
        sternZ: "=-L * 0.5",
        transomW: "=B * (isRacer ? 0.66 : (isClassic ? 0.38 : 0.54))",
        halfB: "=B * 0.5",

        // Cockpit cutout dimensions (recessed well in aft deck)
        cockpitLen: "=clamp(L * 0.27, 1.5, 3.6)",
        cockpitW: "=clamp(B * 0.56, 0.95, 2.3)",
        cockpitCenterZ: "=sternZ + cockpitLen * 0.5 + L * 0.065",
        cockpitBackZ: "=cockpitCenterZ - cockpitLen * 0.5",
        cockpitFrontZ: "=cockpitCenterZ + cockpitLen * 0.5",
        coamingH: 0.14,

        // Cabin coachroof dimensions (forward of cockpit)
        cabinLen: "=clamp(L * 0.28, 1.4, 3.6)",
        cabinW: "=clamp(B * 0.58, 1.0, 2.4)",
        cabinH: "=clamp(H * 0.34, 0.24, 0.48)",
        cabinCenterZ: "=cockpitFrontZ + cabinLen * 0.5 + 0.04",
        cabinFrontZ: "=cabinCenterZ + cabinLen * 0.5",
        cabinTopY: "=deckTopY + cabinH",

        // Mast & rig geometry
        mastZ: "=hasCabin ? cabinFrontZ - cabinLen * 0.16 : L * 0.08",
        mastBaseY: "=hasCabin ? cabinTopY : deckTopY",
        mastTopY: "=mastBaseY + mastHeight",
        mastR: "=clamp(L * 0.0085, 0.055, 0.115)",
        boomY: "=mastBaseY + clamp(mastHeight * 0.11, 0.85, 1.45)",
        boomLen: "=clamp(mastZ - sternZ - L * 0.05, 2.2, 5.6)",
        sailFoot: "=boomLen * 0.92",
        sailH: "=mastTopY - boomY - 0.18",

        // Forestay & Jib geometry
        forestayZ: "=isClassic ? bowZ + L * 0.11 : bowZ - 0.14",
        forestayY: "=deckTopY + 0.04",
        houndY: "=mastBaseY + mastHeight * (isRacer ? 0.92 : 0.96)",
        jibFoot: "=clamp(forestayZ - mastZ + 0.25, 1.4, 4.8)",
        jibH: "=houndY - forestayY - 0.18",
        jibAngle: "=boomAngle * 0.72",

        // Billow sign matches boom side (leeward belly)
        billowSign: "=boomAngle >= 0 ? -1 : 1",
        sailBelly: "=windBillow * billowSign * clamp(boomLen * 0.14, 0.2, 0.65)",
        jibBelly: "=windBillow * billowSign * clamp(jibFoot * 0.13, 0.18, 0.55)",

        // Keel & rudder coordinates
        keelZ: "=L * 0.03",
        keelChord: "=isFull ? L * 0.48 : L * 0.19",
        rudderZ: "=sternZ + L * 0.085",
        rudderH: "=clamp(keelDepth * 0.76, 0.4, 1.15)",

        // Spreader heights
        spreader1Y: "=mastBaseY + mastHeight * 0.44",
        spreader2Y: "=mastBaseY + mastHeight * 0.74",
        spreaderSpan: "=clamp(B * 0.34, 0.55, 1.25)",
        shroudX: "=halfB * 0.92",
        shroudZ: "=mastZ - 0.12",
    },
    rules: [
        { check: "=beam <= length * 0.48", message: "Beam is too wide for the hull length." },
        { check: "=cockpitW <= beam * 0.72", message: "Cockpit is too wide for the hull beam." },
        { check: "=mastHeight >= length * 0.85", message: "Mast height is too short for the hull length." },
        { check: "=sailH > 1.5", message: "Mast height must leave room for the mainsail above the boom." },
    ],
    regions: {
        hull: { label: "Hull", material: "=hullFinish" },
        boot: { label: "Boot stripe & keel", material: "=bootFinish" },
        deck: { label: "Deck & cockpit", material: "=deckFinish" },
        cabin: { label: "Cabin & coaming", material: "=cabinFinish" },
        spar: { label: "Mast & boom", material: "=sparFinish" },
        hardware: { label: "Deck hardware & rigging", material: "metal.chrome" },
        sail: { label: "Sails", material: "=sailFinish" },
        glass: { label: "Portlight glass", material: "=glassFinish" },
        helm: { label: "Helm & trim", material: "wood.teak" },
        navRed: { label: "Port light", material: "glow.red" },
        navGreen: { label: "Starboard light", material: "glow.green" },
        mastLight: { label: "Masthead light", material: "glow.warmWhite" },
    },
    presets: [
        {
            name: "Coastal cruiser",
            values: {
                style: "cruiser", length: 9.2, beam: 2.85, freeboard: 1.05, keelDepth: 1.05,
                keelStyle: "fin", helmStyle: "wheel", hasCabin: true, mastHeight: 10.5,
                showSails: true, showJib: true, boomAngle: 16, windBillow: 0.35,
                hullFinish: "paint.white", bootFinish: "paint.navy", deckFinish: "wood.teak",
                cabinFinish: "paint.white", sparFinish: "metal.aluminum", sailFinish: "canvas.white",
            },
        },
        {
            name: "Offshore racer",
            values: {
                style: "racer", length: 11.4, beam: 3.3, freeboard: 1.08, keelDepth: 1.48,
                keelStyle: "fin", helmStyle: "wheel", hasCabin: true, mastHeight: 13.8,
                showSails: true, showJib: true, boomAngle: -24, windBillow: 0.55,
                hullFinish: "composite.grey", bootFinish: "paint.crimson", deckFinish: "composite.white",
                cabinFinish: "composite.white", sparFinish: "composite.black", sailFinish: "composite.black",
            },
        },
        {
            name: "Classic wooden yacht",
            values: {
                style: "classic", length: 10.2, beam: 2.65, freeboard: 0.98, keelDepth: 1.15,
                keelStyle: "full", helmStyle: "tiller", hasCabin: true, mastHeight: 11.2,
                showSails: true, showJib: true, boomAngle: 22, windBillow: 0.42,
                hullFinish: "wood.walnut", bootFinish: "metal.bronze", deckFinish: "wood.teak",
                cabinFinish: "wood.cherry", sparFinish: "wood.oak", sailFinish: "fabric.oatmeal",
            },
        },
        {
            name: "Daysailer (moored)",
            values: {
                style: "cruiser", length: 6.8, beam: 2.25, freeboard: 0.82, keelDepth: 0.65,
                keelStyle: "shoal", helmStyle: "tiller", hasCabin: false, mastHeight: 7.8,
                showSails: false, boomAngle: 0,
                hullFinish: "paint.navy", bootFinish: "paint.cream", deckFinish: "paint.white",
                sparFinish: "metal.aluminum",
            },
        },
    ],
    nodes: [
        // --- 1. Hull Planform Curves ---
        // Keel-garboard outline (narrow bottom of the lower hull)
        {
            id: "hullBottomCurve", type: "curve.points", closed: true, smooth: 4,
            points: [
                ["=0", "=bowZ - L * 0.14"],
                ["=halfB * 0.22", "=L * 0.22"],
                ["=halfB * 0.28", "=0"],
                ["=halfB * 0.18", "=-L * 0.26"],
                ["=transomW * 0.16", "=sternZ + L * 0.08"],
                ["=-transomW * 0.16", "=sternZ + L * 0.08"],
                ["=-halfB * 0.18", "=-L * 0.26"],
                ["=-halfB * 0.28", "=0"],
                ["=-halfB * 0.22", "=L * 0.22"],
            ],
        },
        // Chine / mid-hull outline at cockpitFloorY
        {
            id: "hullMidCurve", type: "curve.points", closed: true, smooth: 5,
            points: [
                ["=0", "=bowZ - 0.12"],
                ["=halfB * 0.52", "=L * 0.25"],
                ["=halfB * 0.88", "=0"],
                ["=halfB * 0.78", "=-L * 0.28"],
                ["=transomW * 0.44", "=sternZ + 0.06"],
                ["=-transomW * 0.44", "=sternZ + 0.06"],
                ["=-halfB * 0.78", "=-L * 0.28"],
                ["=-halfB * 0.88", "=0"],
                ["=-halfB * 0.52", "=L * 0.25"],
            ],
        },
        // Sheer / gunwale outline at deck level
        {
            id: "sheerCurve", type: "curve.points", closed: true, smooth: 5,
            points: [
                ["=0", "=bowZ"],
                ["=halfB * 0.62", "=L * 0.26"],
                ["=halfB", "=0"],
                ["=halfB * 0.88", "=-L * 0.28"],
                ["=transomW * 0.5", "=sternZ"],
                ["=-transomW * 0.5", "=sternZ"],
                ["=-halfB * 0.88", "=-L * 0.28"],
                ["=-halfB", "=0"],
                ["=-halfB * 0.62", "=L * 0.26"],
            ],
        },
        // Cockpit cutout (closed 2D outline centered at [0, cockpitCenterZ])
        {
            id: "cockpitHoleRaw", type: "curve.rect",
            width: "=cockpitW", height: "=cockpitLen", radius: "=cockpitW * 0.14", cornerSegments: 6,
        },
        {
            id: "cockpitHole", type: "curve.transform",
            curve: "@cockpitHoleRaw", offset: [0, "=cockpitCenterZ"],
        },

        // --- 2. Lower Hull (solid loft from hullBaseY to cockpitFloorY) ---
        {
            id: "lowerHullRaw", type: "mesh.loft", output: false,
            bottom: "@hullBottomCurve", top: "@hullMidCurve", height: "=bilgeH",
        },
        {
            id: "lowerHull", type: "geo.smooth", mesh: "@lowerHullRaw", smooth: true, angle: 48,
            at: [0, "=hullBaseY", 0], region: "hull", output: true,
        },

        // --- 3. Upper Hull / Freeboard (hollow-cockpit extrude from cockpitFloorY to sheerY) ---
        {
            id: "upperHull", type: "mesh.extrude",
            outline: "@sheerCurve", holes: ["@cockpitHole"],
            height: "=upperH", bevel: 0.024, bevelSegments: 3, smoothAngle: 45,
            at: [0, "=cockpitFloorY", 0], region: "hull", output: true,
        },

        // --- 4. Boot Stripe (waterline accent band around lower hull) ---
        {
            id: "bootStripe", type: "mesh.extrude",
            outline: "@hullMidCurve", height: 0.06, bevel: 0.008,
            at: [0, "=cockpitFloorY - 0.05", 0], scale: [1.008, 1, 1.004],
            region: "boot", output: true,
        },

        // --- 5. Deck & Cockpit Sole ---
        // Main deck with cockpit cutout
        {
            id: "deckMain", type: "mesh.extrude",
            outline: "@sheerCurve", holes: ["@cockpitHole"],
            height: "=deckT", bevel: 0.01, bevelSegments: 2, smoothAngle: 45,
            at: [0, "=sheerY", 0], scale: [0.97, 1, 0.985],
            region: "deck", output: true,
        },
        // Cockpit sole (floor at cockpitFloorY)
        {
            id: "cockpitSole", type: "mesh.extrude",
            outline: "@cockpitHole", height: 0.03, bevel: 0.008,
            at: [0, "=cockpitFloorY - 0.01", 0], region: "deck", output: true,
        },
        // Raised cockpit coaming rim
        {
            id: "coamingOuter", type: "curve.rect",
            width: "=cockpitW + 0.14", height: "=cockpitLen + 0.14", radius: "=cockpitW * 0.16", cornerSegments: 6,
        },
        {
            id: "coamingOuterPlaced", type: "curve.transform",
            curve: "@coamingOuter", offset: [0, "=cockpitCenterZ"],
        },
        {
            id: "cockpitCoaming", type: "mesh.extrude",
            outline: "@coamingOuterPlaced", holes: ["@cockpitHole"],
            height: "=coamingH", bevel: 0.014,
            at: [0, "=deckTopY - 0.01", 0], region: "cabin", output: true,
        },
        // Port & Starboard cockpit benches inside the well
        {
            id: "cockpitBench", type: "mesh.box", output: false,
            size: ["=cockpitW * 0.24", 0.34, "=cockpitLen * 0.78"], radius: 0.025,
            at: ["=cockpitW * 0.36", "=cockpitFloorY + 0.17", "=cockpitCenterZ - 0.04"],
        },
        {
            id: "cockpitBenches", type: "instance.mirror", mesh: "@cockpitBench", axis: "x",
            region: "deck", output: true,
        },

        // --- 6. Keel & Rudder (resting on y = 0) ---
        // Fin keel
        {
            id: "finRoot", type: "curve.points", closed: true, smooth: 3,
            points: [
                ["=0", "=keelZ + keelChord * 0.55"],
                ["=0.11", "=keelZ + keelChord * 0.15"],
                ["=0.07", "=keelZ - keelChord * 0.45"],
                ["=0", "=keelZ - keelChord * 0.55"],
                ["=-0.07", "=keelZ - keelChord * 0.45"],
                ["=-0.11", "=keelZ + keelChord * 0.15"],
            ],
        },
        {
            id: "finTip", type: "curve.points", closed: true, smooth: 3,
            points: [
                ["=0", "=keelZ + keelChord * 0.32"],
                ["=0.06", "=keelZ + keelChord * 0.05"],
                ["=0.035", "=keelZ - keelChord * 0.42"],
                ["=0", "=keelZ - keelChord * 0.5"],
                ["=-0.035", "=keelZ - keelChord * 0.42"],
                ["=-0.06", "=keelZ + keelChord * 0.05"],
            ],
        },
        {
            id: "finKeel", type: "mesh.loft", when: "=isFin || isShoal",
            bottom: "@finTip", top: "@finRoot", height: "=hullBaseY + 0.06",
            at: [0, 0, 0], region: "boot", output: true,
        },
        // Torpedo lead bulb at bottom of fin keel (rests at y = 0)
        {
            id: "keelBulb", type: "mesh.lathe", when: "=isFin", segments: 24,
            profile: [
                [0, 0], [0.06, 0.08], [0.11, 0.32], [0.125, 0.62], [0.10, 0.92], [0.04, 1.15], [0, 1.24],
            ],
            at: [0, 0.125, "=keelZ - keelChord * 0.55"], rotate: [90, 0, 0],
            region: "boot", output: true,
        },
        // Shoal wing plates at bottom of shoal keel
        {
            id: "shoalWing", type: "mesh.box", when: "=isShoal",
            size: [0.68, 0.06, "=keelChord * 0.62"], radius: 0.025,
            at: [0, 0.03, "=keelZ - keelChord * 0.12"], region: "boot", output: true,
        },
        // Full traditional keel
        {
            id: "fullKeelRoot", type: "curve.points", closed: true, smooth: 3,
            points: [
                ["=0", "=L * 0.24"],
                ["=0.14", "=L * 0.08"],
                ["=0.10", "=-L * 0.28"],
                ["=0", "=-L * 0.36"],
                ["=-0.10", "=-L * 0.28"],
                ["=-0.14", "=L * 0.08"],
            ],
        },
        {
            id: "fullKeelTip", type: "curve.points", closed: true, smooth: 3,
            points: [
                ["=0", "=L * 0.14"],
                ["=0.07", "=0"],
                ["=0.05", "=-L * 0.28"],
                ["=0", "=-L * 0.34"],
                ["=-0.05", "=-L * 0.28"],
                ["=-0.07", "=0"],
            ],
        },
        {
            id: "fullKeel", type: "mesh.loft", when: "=isFull",
            bottom: "@fullKeelTip", top: "@fullKeelRoot", height: "=hullBaseY + 0.08",
            at: [0, 0, 0], region: "boot", output: true,
        },
        // Rudder blade & stock
        {
            id: "rudderTop", type: "curve.points", closed: true, smooth: 3,
            points: [
                ["=0", "=rudderZ + 0.22"], ["=0.045", "=rudderZ + 0.06"], ["=0.02", "=rudderZ - 0.20"],
                ["=0", "=rudderZ - 0.24"], ["=-0.02", "=rudderZ - 0.20"], ["=-0.045", "=rudderZ + 0.06"],
            ],
        },
        {
            id: "rudderBottom", type: "curve.points", closed: true, smooth: 3,
            points: [
                ["=0", "=rudderZ + 0.14"], ["=0.032", "=rudderZ + 0.02"], ["=0.015", "=rudderZ - 0.16"],
                ["=0", "=rudderZ - 0.19"], ["=-0.015", "=rudderZ - 0.16"], ["=-0.032", "=rudderZ + 0.02"],
            ],
        },
        {
            id: "rudderBlade", type: "mesh.loft",
            bottom: "@rudderBottom", top: "@rudderTop", height: "=rudderH + 0.12",
            at: [0, "=hullBaseY - rudderH", 0], region: "boot", output: true,
        },
        {
            id: "rudderStock", type: "mesh.cylinder", radius: 0.032, height: "=rudderH + 0.3", segments: 12,
            at: [0, "=hullBaseY - rudderH", "=rudderZ + 0.06"], region: "hardware", output: true,
        },

        // --- 7. Helm (Pedestal Wheel or Tiller) ---
        {
            id: "helmPedestal", type: "mesh.cylinder", when: "=isWheel",
            radius: 0.085, height: 0.72, segments: 16, bevel: 0.02,
            at: [0, "=cockpitFloorY", "=cockpitBackZ + 0.42"], region: "cabin", output: true,
        },
        {
            id: "helmCompass", type: "mesh.sphere", when: "=isWheel", radius: 0.075, segments: 16, rings: 10,
            at: [0, "=cockpitFloorY + 0.74", "=cockpitBackZ + 0.42"], region: "hardware", output: true,
        },
        {
            id: "wheelRim", type: "mesh.torus", when: "=isWheel", output: false, major: 0.36, minor: 0.018, segments: 32, sides: 10,
            rotate: [90, 0, 0],
        },
        {
            id: "wheelSpoke", type: "mesh.cylinder", when: "=isWheel", output: false, radius: 0.01, height: 0.36, segments: 8,
        },
        {
            id: "wheelSpokes", type: "instance.radial", when: "=isWheel", output: false, mesh: "@wheelSpoke", count: 6,
            rotate: [90, 0, 0],
        },
        {
            id: "wheelHub", type: "mesh.cylinder", when: "=isWheel", output: false, radius: 0.045, height: 0.08, segments: 14,
            rotate: [90, 0, 0], at: [0, 0, -0.04],
        },
        {
            id: "shipWheel", type: "geo.join", when: "=isWheel",
            meshes: ["@wheelRim", "@wheelSpokes", "@wheelHub"],
            at: [0, "=cockpitFloorY + 0.66", "=cockpitBackZ + 0.52"], region: "hardware", output: true,
        },
        // Tiller helm
        {
            id: "tillerPath", type: "path.points", when: "=!isWheel", smooth: 4,
            points: [
                [0, "=cockpitFloorY + 0.38", "=cockpitBackZ + 0.02"],
                [0, "=cockpitFloorY + 0.46", "=cockpitBackZ + 0.42"],
                [0, "=cockpitFloorY + 0.44", "=cockpitBackZ + 0.92"],
            ],
        },
        {
            id: "tiller", type: "mesh.sweep", when: "=!isWheel", path: "@tillerPath", radius: 0.026, sides: 10, taper: 0.75,
            region: "helm", output: true,
        },

        // --- 8. Cabin Coachroof, Windows & Companionway ---
        {
            id: "cabinBottom", type: "curve.rect", when: "=hasCabin",
            width: "=cabinW", height: "=cabinLen", radius: "=cabinW * 0.16", cornerSegments: 6,
        },
        {
            id: "cabinTop", type: "curve.rect", when: "=hasCabin",
            width: "=cabinW * 0.84", height: "=cabinLen * 0.82", radius: "=cabinW * 0.14", cornerSegments: 6,
        },
        {
            id: "cabinBody", type: "mesh.loft", when: "=hasCabin",
            bottom: "@cabinBottom", top: "@cabinTop", height: "=cabinH",
            at: [0, "=deckTopY - 0.01", "=cabinCenterZ"], region: "cabin", output: true,
        },
        // Companionway sliding hatch & dark recess
        {
            id: "companionwayDark", type: "mesh.box", when: "=hasCabin",
            size: ["=cabinW * 0.36", "=cabinH * 0.72", 0.06], radius: 0.01,
            at: [0, "=deckTopY + cabinH * 0.38", "=cockpitFrontZ + 0.03"], region: "helm", output: true,
        },
        {
            id: "slidingHatch", type: "mesh.box", when: "=hasCabin",
            size: ["=cabinW * 0.42", 0.045, 0.55], radius: 0.014,
            at: [0, "=cabinTopY + 0.015", "=cockpitFrontZ + 0.28"], region: "cabin", output: true,
        },
        // Cabin portlight frames + glass (port & starboard)
        {
            id: "portlightFrame", type: "mesh.box", when: "=hasCabin", output: false,
            size: [0.04, 0.13, "=cabinLen * 0.42"], radius: 0.02,
            at: ["=cabinW * 0.44", "=deckTopY + cabinH * 0.52", "=cabinCenterZ"],
        },
        {
            id: "portlightFrames", type: "instance.mirror", when: "=hasCabin", mesh: "@portlightFrame", axis: "x",
            region: "hardware", output: true,
        },
        {
            id: "portlightPane", type: "mesh.box", when: "=hasCabin", output: false,
            size: [0.048, 0.095, "=cabinLen * 0.38"], radius: 0.015,
            at: ["=cabinW * 0.445", "=deckTopY + cabinH * 0.52", "=cabinCenterZ"],
        },
        {
            id: "portlightPanes", type: "instance.mirror", when: "=hasCabin", mesh: "@portlightPane", axis: "x",
            region: "glass", output: true,
        },
        // Foredeck hatch
        {
            id: "foreHatchFrame", type: "mesh.box",
            size: [0.46, 0.045, 0.46], radius: 0.016,
            at: [0, "=deckTopY + 0.015", "=mastZ + 0.85"], region: "hardware", output: true,
        },
        {
            id: "foreHatchGlass", type: "mesh.box",
            size: [0.38, 0.052, 0.38], radius: 0.01,
            at: [0, "=deckTopY + 0.018", "=mastZ + 0.85"], region: "glass", output: true,
        },
        // Teak grab rails on coachroof
        {
            id: "grabRailPath", type: "path.points", when: "=hasCabin", fillet: 0.03,
            points: [
                ["=cabinW * 0.32", "=cabinTopY - 0.01", "=cabinCenterZ - cabinLen * 0.3"],
                ["=cabinW * 0.32", "=cabinTopY + 0.045", "=cabinCenterZ - cabinLen * 0.25"],
                ["=cabinW * 0.32", "=cabinTopY + 0.045", "=cabinCenterZ + cabinLen * 0.25"],
                ["=cabinW * 0.32", "=cabinTopY - 0.01", "=cabinCenterZ + cabinLen * 0.3"],
            ],
        },
        {
            id: "grabRailSingle", type: "mesh.sweep", when: "=hasCabin", output: false, path: "@grabRailPath", radius: 0.014, sides: 8,
        },
        {
            id: "grabRails", type: "instance.mirror", when: "=hasCabin", mesh: "@grabRailSingle", axis: "x",
            region: "helm", output: true,
        },

        // --- 9. Bowsprit (Classic), Winches & Cleats ---
        {
            id: "bowsprit", type: "mesh.cone", when: "=isClassic",
            bottomRadius: 0.055, topRadius: 0.034, height: "=L * 0.16", segments: 12,
            at: [0, "=deckTopY + 0.03", "=bowZ - 0.15"], rotate: [86, 0, 0],
            region: "helm", output: true,
        },
        {
            id: "winchSingle", type: "mesh.lathe", output: false, segments: 16,
            profile: [
                [0, 0], [0.065, 0], [0.065, 0.02], [0.048, 0.04], [0.048, 0.09], [0.062, 0.11], [0.062, 0.125], [0, 0.125],
            ],
            at: ["=cockpitW * 0.56", "=deckTopY + coamingH - 0.01", "=cockpitFrontZ - 0.35"],
        },
        {
            id: "winches", type: "instance.mirror", mesh: "@winchSingle", axis: "x",
            region: "hardware", output: true,
        },

        // --- 10. Bow Pulpit, Stern Pushpit, Stanchions & Lifelines ---
        {
            id: "pulpitPath", type: "path.points", when: "=lifelines", fillet: 0.06,
            points: [
                ["=-halfB * 0.28", "=deckTopY", "=bowZ - L * 0.11"],
                ["=-halfB * 0.24", "=deckTopY + 0.56", "=bowZ - L * 0.10"],
                [0, "=deckTopY + 0.58", "=bowZ + 0.06"],
                ["=halfB * 0.24", "=deckTopY + 0.56", "=bowZ - L * 0.10"],
                ["=halfB * 0.28", "=deckTopY", "=bowZ - L * 0.11"],
            ],
        },
        {
            id: "bowPulpit", type: "mesh.sweep", when: "=lifelines", path: "@pulpitPath", radius: 0.015, sides: 8,
            region: "hardware", output: true,
        },
        {
            id: "pushpitPath", type: "path.points", when: "=lifelines", fillet: 0.06,
            points: [
                ["=-transomW * 0.42", "=deckTopY", "=sternZ + L * 0.08"],
                ["=-transomW * 0.40", "=deckTopY + 0.54", "=sternZ + L * 0.06"],
                ["=transomW * 0.40", "=deckTopY + 0.54", "=sternZ + L * 0.06"],
                ["=transomW * 0.42", "=deckTopY", "=sternZ + L * 0.08"],
            ],
        },
        {
            id: "sternPushpit", type: "mesh.sweep", when: "=lifelines", path: "@pushpitPath", radius: 0.015, sides: 8,
            region: "hardware", output: true,
        },
        {
            id: "stanchionPost", type: "mesh.cylinder", when: "=lifelines", output: false, radius: 0.012, height: 0.54, segments: 8,
        },
        {
            id: "stanchionsRight", type: "instance.onPoints", when: "=lifelines", output: false, mesh: "@stanchionPost",
            points: [
                ["=halfB * 0.64", "=deckTopY", "=L * 0.22"],
                ["=halfB * 0.90", "=deckTopY", "=L * 0.04"],
                ["=halfB * 0.88", "=deckTopY", "=-L * 0.14"],
                ["=halfB * 0.72", "=deckTopY", "=-L * 0.30"],
            ],
        },
        {
            id: "stanchions", type: "instance.mirror", when: "=lifelines", mesh: "@stanchionsRight", axis: "x",
            region: "hardware", output: true,
        },
        {
            id: "lifelinePath", type: "path.points", when: "=lifelines",
            points: [
                ["=halfB * 0.24", "=deckTopY + 0.54", "=bowZ - L * 0.10"],
                ["=halfB * 0.64", "=deckTopY + 0.53", "=L * 0.22"],
                ["=halfB * 0.90", "=deckTopY + 0.53", "=L * 0.04"],
                ["=halfB * 0.88", "=deckTopY + 0.53", "=-L * 0.14"],
                ["=halfB * 0.72", "=deckTopY + 0.53", "=-L * 0.30"],
                ["=transomW * 0.40", "=deckTopY + 0.53", "=sternZ + L * 0.06"],
            ],
        },
        {
            id: "lifelineSingle", type: "mesh.sweep", when: "=lifelines", output: false, path: "@lifelinePath", radius: 0.005, sides: 6,
        },
        {
            id: "lifelinesMesh", type: "instance.mirror", when: "=lifelines", mesh: "@lifelineSingle", axis: "x",
            region: "hardware", output: true,
        },

        // --- 11. Mast, Spreaders, Boom & Standing Rigging ---
        {
            id: "mast", type: "mesh.cone",
            bottomRadius: "=mastR", topRadius: "=mastR * 0.58", height: "=mastHeight", segments: 16,
            at: [0, "=mastBaseY", "=mastZ"], region: "spar", output: true,
        },
        // Lower spreaders
        {
            id: "spreader1Half", type: "mesh.cone", output: false,
            bottomRadius: 0.026, topRadius: 0.015, height: "=spreaderSpan", segments: 10,
            at: [0, "=spreader1Y", "=mastZ"], rotate: [0, 0, -86],
        },
        {
            id: "spreaders1", type: "instance.mirror", mesh: "@spreader1Half", axis: "x",
            region: "spar", output: true,
        },
        // Upper spreaders (on racer / tall masts)
        {
            id: "spreader2Half", type: "mesh.cone", when: "=isRacer || mastHeight > 11.5", output: false,
            bottomRadius: 0.022, topRadius: 0.012, height: "=spreaderSpan * 0.76", segments: 10,
            at: [0, "=spreader2Y", "=mastZ"], rotate: [0, 0, -86],
        },
        {
            id: "spreaders2", type: "instance.mirror", when: "=isRacer || mastHeight > 11.5",
            mesh: "@spreader2Half", axis: "x", region: "spar", output: true,
        },
        // Standing rigging: Forestay, Backstay, Port & Starboard Shrouds
        {
            id: "forestayPath", type: "path.points",
            points: [
                [0, "=forestayY", "=forestayZ"],
                [0, "=houndY", "=mastZ + mastR * 0.6"],
            ],
        },
        {
            id: "forestay", type: "mesh.sweep", path: "@forestayPath", radius: 0.007, sides: 6,
            region: "hardware", output: true,
        },
        {
            id: "backstayPath", type: "path.points",
            points: [
                [0, "=deckTopY + 0.02", "=sternZ + 0.08"],
                [0, "=mastTopY - 0.05", "=mastZ - mastR * 0.6"],
            ],
        },
        {
            id: "backstay", type: "mesh.sweep", path: "@backstayPath", radius: 0.006, sides: 6,
            region: "hardware", output: true,
        },
        {
            id: "shroudPath", type: "path.points",
            points: [
                ["=shroudX", "=deckTopY", "=shroudZ"],
                ["=spreaderSpan", "=spreader1Y", "=mastZ"],
                ["=mastR * 0.8", "=houndY", "=mastZ"],
            ],
        },
        {
            id: "shroudSingle", type: "mesh.sweep", output: false, path: "@shroudPath", radius: 0.006, sides: 6,
        },
        {
            id: "shrouds", type: "instance.mirror", mesh: "@shroudSingle", axis: "x",
            region: "hardware", output: true,
        },

        // --- 12. Boom & Mainsail (built in mast-local Z=0 space, pivoted by boomAngle at mastZ) ---
        {
            id: "boomSpar", type: "mesh.cone", output: false,
            bottomRadius: "=mastR * 0.72", topRadius: "=mastR * 0.56", height: "=boomLen", segments: 12,
            at: [0, "=boomY", 0], rotate: [-90, 0, 0],
            region: "spar",
        },
        // Boom vang strut
        {
            id: "boomVangPath", type: "path.points",
            points: [
                [0, "=mastBaseY + 0.14", "=-mastR"],
                [0, "=boomY - 0.03", "=-boomLen * 0.28"],
            ],
        },
        {
            id: "boomVang", type: "mesh.sweep", output: false, path: "@boomVangPath", radius: 0.018, sides: 8,
            region: "hardware",
        },
        // Billowing Mainsail (closed cambered airfoil loft from boom foot to masthead)
        {
            id: "mainsailFoot", type: "curve.points", closed: true, smooth: 3,
            points: [
                [0.005, -0.02],
                ["=sailBelly * 0.55 + 0.005", "=-sailFoot * 0.22"],
                ["=sailBelly + 0.005", "=-sailFoot * 0.48"],
                ["=sailBelly * 0.62 + 0.005", "=-sailFoot * 0.76"],
                [0.004, "=-sailFoot"],
                [-0.004, "=-sailFoot"],
                ["=sailBelly * 0.62 - 0.005", "=-sailFoot * 0.76"],
                ["=sailBelly - 0.005", "=-sailFoot * 0.48"],
                ["=sailBelly * 0.55 - 0.005", "=-sailFoot * 0.22"],
                [-0.005, -0.02],
            ],
        },
        {
            id: "mainsailHead", type: "curve.points", closed: true, smooth: 3,
            points: [
                [0.004, -0.02],
                [0.004, -0.07],
                [0.004, -0.12],
                [0.004, -0.17],
                [0.003, -0.22],
                [-0.003, -0.22],
                [-0.004, -0.17],
                [-0.004, -0.12],
                [-0.004, -0.07],
                [-0.004, -0.02],
            ],
        },
        {
            id: "mainsailRaw", type: "mesh.loft", when: "=showSails", output: false,
            bottom: "@mainsailFoot", top: "@mainsailHead", height: "=sailH",
            at: [0, "=boomY + 0.05", 0],
        },
        {
            id: "mainsail", type: "geo.smooth", when: "=showSails", output: false, mesh: "@mainsailRaw", smooth: true, angle: 65,
            region: "sail",
        },
        // Join boom + vang + optional mainsail and pivot around mastZ
        {
            id: "boomAssembly", type: "geo.join",
            meshes: ["@boomSpar", "@boomVang", "@mainsail"],
            at: [0, 0, "=mastZ"], rotate: [0, "=boomAngle", 0],
            output: true,
        },

        // --- 13. Headsail / Jib (pivoted at forestayZ by jibAngle) ---
        {
            id: "jibFootCurve", type: "curve.points", closed: true, smooth: 3,
            points: [
                [0.004, -0.02],
                ["=jibBelly * 0.52 + 0.004", "=-jibFoot * 0.25"],
                ["=jibBelly + 0.004", "=-jibFoot * 0.52"],
                ["=jibBelly * 0.58 + 0.004", "=-jibFoot * 0.78"],
                [0.003, "=-jibFoot"],
                [-0.003, "=-jibFoot"],
                ["=jibBelly * 0.58 - 0.004", "=-jibFoot * 0.78"],
                ["=jibBelly - 0.004", "=-jibFoot * 0.52"],
                ["=jibBelly * 0.52 - 0.004", "=-jibFoot * 0.25"],
                [-0.004, -0.02],
            ],
        },
        {
            id: "jibHeadCurve", type: "curve.points", closed: true, smooth: 3,
            points: [
                [0.003, "=(mastZ - forestayZ) + 0.04"],
                [0.003, "=(mastZ - forestayZ) + 0.01"],
                [0.003, "=(mastZ - forestayZ) - 0.02"],
                [0.003, "=(mastZ - forestayZ) - 0.05"],
                [0.002, "=(mastZ - forestayZ) - 0.08"],
                [-0.002, "=(mastZ - forestayZ) - 0.08"],
                [-0.003, "=(mastZ - forestayZ) - 0.05"],
                [-0.003, "=(mastZ - forestayZ) - 0.02"],
                [-0.003, "=(mastZ - forestayZ) + 0.01"],
                [-0.003, "=(mastZ - forestayZ) + 0.04"],
            ],
        },
        {
            id: "jibRaw", type: "mesh.loft", when: "=showSails && showJib", output: false,
            bottom: "@jibFootCurve", top: "@jibHeadCurve", height: "=jibH",
            at: [0, "=forestayY + 0.08", 0],
        },
        {
            id: "jibSail", type: "geo.smooth", when: "=showSails && showJib",
            mesh: "@jibRaw", smooth: true, angle: 65,
            at: [0, 0, "=forestayZ"], rotate: [0, "=jibAngle", 0],
            region: "sail", output: true,
        },

        // --- 14. Navigation & Masthead Lights ---
        {
            id: "portLight", type: "mesh.box", when: "=navLights",
            size: [0.05, 0.05, 0.08], radius: 0.012,
            at: ["=halfB * 0.27", "=deckTopY + 0.56", "=bowZ - L * 0.09"],
            region: "navRed", output: true,
        },
        {
            id: "starboardLight", type: "mesh.box", when: "=navLights",
            size: [0.05, 0.05, 0.08], radius: 0.012,
            at: ["=-halfB * 0.27", "=deckTopY + 0.56", "=bowZ - L * 0.09"],
            region: "navGreen", output: true,
        },
        {
            id: "mastheadLight", type: "mesh.cylinder", when: "=navLights",
            radius: 0.032, height: 0.07, segments: 12,
            at: [0, "=mastTopY", "=mastZ"],
            region: "mastLight", output: true,
        },
    ],
};
