import type { ObjectDef } from "../mesha_object";

// A timber-framed agricultural barn facing +Z, centered on X = 0 and Z = 0, resting on y = 0.
// The ridge runs front-to-back along Z so the +Z facade presents the gable/gambrel/monitor end
// with double barn doors below, a hayloft door above, and an optional projecting hay hood.
//
// Wall outlines use Mesha's extrusion convention:
//   rotate [-90, 0, 0]   -> (u, v) maps to (+X, +Y), extrusion height runs toward -Z.
//   rotate [-90, -90, 0] -> (u, v) maps to (+Z, +Y), extrusion height runs toward +X.

const N_LOUVERS = 5;

export const barnDef: ObjectDef = {
    id: "architecture.barn",
    name: "Barn",
    category: "Architecture",
    tags: [
        "barn", "farm", "farmhouse", "gambrel", "gable", "monitor", "hayloft",
        "stalls", "stable", "ranch", "agricultural", "timber", "shed", "building", "interior",
    ],
    description: "A timber-framed barn with gambrel, gable or monitor roof, sliding or hinged X-braced doors, hayloft with ladder and hay hood, stalls, cupola and optional side lean-to.",
    featured: ["roofStyle", "width", "depth", "wallHeight", "doorStyle", "doorOpen", "hayloft", "cupola", "leanTo", "wallFinish"],
    groups: [
        { id: "size", label: "Barn" },
        { id: "roof", label: "Roof and cupola" },
        { id: "doors", label: "Doors" },
        { id: "interior", label: "Hayloft and stalls" },
        { id: "windows", label: "Windows and lean-to" },
        { id: "view", label: "Inspect" },
        { id: "materials", label: "Exterior materials" },
        { id: "interiorMaterials", label: "Interior materials" },
    ],
    params: [
        // --- Barn ---
        { id: "width", label: "Width", type: "number", default: 9.6, min: 6.4, max: 16, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 13.0, min: 7.5, max: 22, unit: "m", group: "size" },
        { id: "wallHeight", label: "Wall height", type: "number", default: 4.2, min: 3.2, max: 6.0, unit: "m", group: "size" },
        { id: "wall", label: "Wall thickness", type: "number", default: 0.24, min: 0.16, max: 0.4, unit: "m", group: "size" },
        { id: "plinth", label: "Foundation height", type: "number", default: 0.35, min: 0.15, max: 0.9, unit: "m", group: "size" },
        { id: "battenRibs", label: "Board-and-batten", type: "bool", default: true, group: "size", description: "Vertical batten strips along the exterior siding." },

        // --- Roof and cupola ---
        { id: "roofStyle", label: "Roof style", type: "enum", default: "gambrel", options: ["gambrel", "gable", "monitor"], optionLabels: ["Gambrel", "Gable", "Monitor (clerestory)"], group: "roof" },
        { id: "pitch", label: "Roof pitch", type: "number", default: 36, min: 22, max: 52, unit: "deg", group: "roof" },
        { id: "overhang", label: "Eaves overhang", type: "number", default: 0.45, min: 0.15, max: 0.9, unit: "m", group: "roof" },
        { id: "cupola", label: "Cupola", type: "bool", default: true, group: "roof" },
        { id: "cupolaSize", label: "Cupola width", type: "number", default: 1.25, min: 0.8, max: 1.9, unit: "m", group: "roof", visibleIf: "=cupola" },
        { id: "hayHood", label: "Hay hood", type: "bool", default: true, group: "roof", visibleIf: "=roofStyle != 'monitor'", description: "Projecting peak hood and pulley beam over the front hayloft." },

        // --- Doors ---
        { id: "doorStyle", label: "Main doors", type: "enum", default: "sliding", options: ["sliding", "hinged", "dutch"], optionLabels: ["Sliding track", "Hinged double", "Dutch split"], group: "doors" },
        { id: "doorWidth", label: "Doorway width", type: "number", default: 2.9, min: 2.0, max: "=min(4.2, width * 0.46)", unit: "m", group: "doors" },
        { id: "doorHeight", label: "Doorway height", type: "number", default: 2.85, min: 2.2, max: "=wallHeight - 0.35", unit: "m", group: "doors" },
        { id: "doorOpen", label: "Main doors open", type: "number", default: 0.35, min: 0, max: 1, group: "doors" },
        { id: "rearDoor", label: "Rear drive-through door", type: "bool", default: false, group: "doors" },

        // --- Hayloft and stalls ---
        { id: "hayloft", label: "Hayloft", type: "bool", default: true, group: "interior" },
        { id: "loftHeight", label: "Loft height", type: "number", default: 2.9, min: 2.3, max: "=wallHeight - 0.45", unit: "m", group: "interior", visibleIf: "=hayloft" },
        { id: "loftDoor", label: "Hayloft door", type: "bool", default: true, group: "interior", visibleIf: "=hayloft" },
        { id: "loftDoorOpen", label: "Loft door open", type: "number", default: 0.4, min: 0, max: 1, group: "interior", visibleIf: "=hayloft && loftDoor" },
        { id: "stalls", label: "Livestock stalls", type: "bool", default: true, group: "interior" },

        // --- Windows and lean-to ---
        { id: "sideWindows", label: "Side windows per wall", type: "int", default: 3, min: 0, max: 5, group: "windows" },
        { id: "windowWidth", label: "Window width", type: "number", default: 0.9, min: 0.55, max: 1.4, unit: "m", group: "windows", visibleIf: "=sideWindows > 0" },
        { id: "windowHeight", label: "Window height", type: "number", default: 1.05, min: 0.6, max: "=min(1.6, wallHeight - 1.5)", unit: "m", group: "windows", visibleIf: "=sideWindows > 0" },
        { id: "leanTo", label: "Side lean-to", type: "enum", default: "none", options: ["none", "left", "right", "both"], optionLabels: ["None", "Left side", "Right side", "Both sides"], group: "windows" },
        { id: "leanToWidth", label: "Lean-to width", type: "number", default: 2.8, min: 1.8, max: 4.2, unit: "m", group: "windows", visibleIf: "=leanTo != 'none'" },

        // --- Inspect ---
        { id: "roofVisible", label: "Show roof", type: "bool", default: true, group: "view", variation: 0, description: "Lift the roof and cupola off to inspect the hayloft and timber frame." },

        // --- Materials ---
        { id: "wallFinish", label: "Siding", type: "material", default: "paint.crimson", materials: ["paint", "wood", "masonry", "metal"], group: "materials" },
        { id: "trimFinish", label: "Trim and X-braces", type: "material", default: "paint.white", materials: ["paint", "wood", "metal"], group: "materials" },
        { id: "roofFinish", label: "Roof", type: "material", default: "roofing.cedar", materials: ["roofing", "metal", "stone"], group: "materials" },
        { id: "doorFinish", label: "Barn doors", type: "material", default: "paint.crimson", materials: ["paint", "wood", "metal"], group: "materials" },
        { id: "foundationFinish", label: "Foundation", type: "material", default: "masonry.fieldstone", materials: ["masonry", "stone"], group: "materials" },
        { id: "hardwareFinish", label: "Track and ironwork", type: "material", default: "metal.black", materials: ["metal"], group: "materials" },
        { id: "timberFinish", label: "Interior timber", type: "material", default: "wood.oak", materials: ["wood", "paint"], group: "interiorMaterials" },
        { id: "floorFinish", label: "Floor", type: "material", default: "wood.weathered", materials: ["wood", "masonry", "stone"], group: "interiorMaterials" },
        { id: "seed", label: "Seed", type: "seed", default: 23, group: "materials", variation: 0 },
    ],
    derived: {
        // Basic shell dimensions.
        W2: "=width / 2",
        D2: "=depth / 2",
        tw: "=wall",
        pl: "=plinth",
        H: "=wallHeight",
        yEaveWall: "=pl + H",
        xi0: "=-W2 + tw",
        xi1: "=W2 - tw",
        zi0: "=-D2 + tw",
        zi1: "=D2 - tw",
        innerW: "=width - 2 * tw",
        innerD: "=depth - 2 * tw",
        o: "=overhang",
        rt: 0.16,

        // Timber frame bays along Z.
        nBays: "=max(2, round(innerD / 3.4))",
        bayLen: "=innerD / nBays",
        aisleX: "=max(doorWidth / 2 + 0.25, W2 * 0.42)",

        // Roof profiles (all in X-Y plane, extruded along Z).
        // Gable:
        tp: "=tan(rad(pitch))",
        kGable: "=rt / cos(rad(pitch))",
        // Gambrel: steep lower slope (p1), gentler upper slope (p2), knuckle at xK.
        p1: "=clamp(pitch + 24, 52, 68)",
        p2: "=clamp(pitch - 10, 18, 30)",
        tp1: "=tan(rad(p1))",
        tp2: "=tan(rad(p2))",
        xK: "=W2 * 0.52",
        yKnuckle: "=yEaveWall + (W2 - xK) * tp1",
        k1: "=rt / cos(rad(p1))",
        kM: "=rt / cos(rad((p1 + p2) / 2))",
        k2: "=rt / cos(rad(p2))",
        // Monitor (clerestory):
        xM: "=width * 0.24",
        tpAisle: "=tan(rad(pitch * 0.68))",
        tpMon: "=tan(rad(pitch * 0.85))",
        kAisle: "=rt / cos(rad(pitch * 0.68))",
        kMon: "=rt / cos(rad(pitch * 0.85))",
        yAisleTop: "=yEaveWall + (W2 - xM) * tpAisle",
        monWallH: 1.05,
        yMonEave: "=yAisleTop + monWallH",

        // Unified ridge height & gable profile values.
        yRidge: "=roofStyle == 'gambrel' ? yKnuckle + xK * tp2 : roofStyle == 'monitor' ? yMonEave + xM * tpMon : yEaveWall + W2 * tp",
        ridgeRoofTop: "=yRidge + (roofStyle == 'gambrel' ? k2 : roofStyle == 'monitor' ? kMon : kGable)",
        yEaveOuter: "=roofStyle == 'gambrel' ? yEaveWall - o * tp1 : roofStyle == 'monitor' ? yEaveWall - o * tpAisle : yEaveWall - o * tp",
        eaveK: "=roofStyle == 'gambrel' ? k1 : roofStyle == 'monitor' ? kAisle : kGable",

        // Main doors.
        dw: "=doorWidth",
        dh: "=doorHeight",
        leafW: "=dw / 2",
        leafT: 0.065,
        slideMax: "=min(W2 - leafW - 0.15, leafW + 0.15)",
        slideX: "=doorStyle == 'sliding' ? doorOpen * slideMax : 0",
        swingDeg: "=doorStyle == 'hinged' ? doorOpen * 102 : 0",
        dutchUpperDeg: "=doorStyle == 'dutch' ? doorOpen * 102 : 0",
        dutchLowerDeg: "=doorStyle == 'dutch' ? max(0, doorOpen - 0.5) * 90 : 0",
        dutchSplitY: "=min(1.32, dh * 0.48)",

        // Hayloft and hayloft door.
        loftY: "=pl + loftHeight",
        loftFrontZ: "=zi1 - min(2.6, bayLen * 0.9)",
        loftSpanD: "=loftFrontZ - zi0",
        hasLoft: "=hayloft && loftSpanD > 1.5",
        // Loft door sits above the main doorway, clear of the ridge.
        loftDoorY0: "=max(dh + 0.3, loftHeight + 0.12)",
        loftDoorW: "=min(1.5, dw * 0.58)",
        loftDoorH: "=min(1.55, max(0.8, yRidge - pl - loftDoorY0 - 0.55))",
        hasLoftDoor: "=hasLoft && loftDoor && loftDoorH >= 0.8",
        loftSwingDeg: "=loftDoorOpen * 110",

        // Side windows: centered in each bay or evenly spaced along the side walls.
        sillH: 1.25,
        winPitch: "=innerD / max(1, sideWindows)",
        kSideWin: "=sideWindows > 0 && winPitch >= windowWidth + 0.45 ? sideWindows : 0",

        // Cupola.
        cupW: "=cupolaSize",
        cupH: "=cupW * 0.85",
        cupRoofH: "=cupW * 0.52",
        cupBaseY: "=yRidge - 0.05",

        // Lean-to.
        hasLeanL: "=leanTo == 'left' || leanTo == 'both'",
        hasLeanR: "=leanTo == 'right' || leanTo == 'both'",
        leanDrop: "=min(1.15, leanToWidth * 0.34)",
        leanHighY: "=yEaveWall - 0.18",
        leanLowY: "=max(pl + 2.1, leanHighY - leanDrop)",
    },
    rules: [
        { check: "=doorWidth <= width - 2 * wall - 0.8", message: "The doorway is too wide for the barn width." },
        { check: "=doorHeight <= wallHeight - 0.3", message: "The doorway is too tall for the side walls." },
        { check: "=!hayloft || loftHeight <= wallHeight - 0.4", message: "The hayloft is too close to the eaves." },
        { check: "=sideWindows == 0 || kSideWin == sideWindows", message: "Too many side windows for the barn depth." },
        { check: "=leanTo == 'none' || leanLowY >= pl + 2.0", message: "The lean-to roof drops too low: raise wall height or narrow the lean-to." },
    ],
    regions: {
        exterior: { label: "Exterior siding", material: "=wallFinish" },
        trim: { label: "Trim and X-braces", material: "=trimFinish" },
        roof: { label: "Roof", material: "=roofFinish" },
        foundation: { label: "Foundation", material: "=foundationFinish" },
        doors: { label: "Barn doors", material: "=doorFinish" },
        hardware: { label: "Track and ironwork", material: "=hardwareFinish" },
        timber: { label: "Interior timber", material: "=timberFinish" },
        floors: { label: "Floors", material: "=floorFinish" },
        frame: { label: "Window frames", material: "=trimFinish" },
        glass: { label: "Glass", material: "glass.clear" },
        sill: { label: "Window sills", material: "=trimFinish" },
    },
    presets: [
        { name: "Classic red gambrel", values: {} },
        {
            name: "Weathered timber",
            values: {
                roofStyle: "gable", pitch: 40, width: 8.8, depth: 12.0, wallHeight: 4.0,
                doorStyle: "hinged", doorOpen: 0.45, cupola: false, hayHood: true,
                leanTo: "right", leanToWidth: 2.6, sideWindows: 2,
                wallFinish: "wood.weathered", trimFinish: "wood.walnut", doorFinish: "wood.oak",
                roofFinish: "metal.corrugatedRust", foundationFinish: "masonry.fieldstone",
                timberFinish: "wood.oak", floorFinish: "wood.weathered",
            },
        },
        {
            name: "Whitewashed dairy",
            values: {
                roofStyle: "monitor", pitch: 32, width: 11.2, depth: 15.0, wallHeight: 4.4,
                doorStyle: "sliding", doorOpen: 0.25, cupola: true, cupolaSize: 1.4,
                sideWindows: 4, stalls: true,
                wallFinish: "paint.white", trimFinish: "paint.sage", doorFinish: "paint.sage",
                roofFinish: "roofing.seam", foundationFinish: "masonry.fieldstone",
                timberFinish: "wood.ash", floorFinish: "masonry.concrete",
            },
        },
        {
            name: "Stone & slate",
            values: {
                roofStyle: "gable", pitch: 44, width: 9.2, depth: 12.5, wallHeight: 4.2, plinth: 0.45,
                battenRibs: false, doorStyle: "dutch", doorOpen: 0.5, cupola: false, hayHood: false,
                sideWindows: 3, stalls: true,
                wallFinish: "masonry.fieldstone", trimFinish: "wood.oak", doorFinish: "wood.oak",
                roofFinish: "roofing.slate", foundationFinish: "stone.granite",
                timberFinish: "wood.oak", floorFinish: "stone.slate",
            },
        },
        {
            name: "Corrugated ranch",
            values: {
                roofStyle: "gable", pitch: 26, width: 12.0, depth: 16.0, wallHeight: 4.6, plinth: 0.25,
                battenRibs: false, doorStyle: "sliding", doorOpen: 0.6, cupola: true, hayHood: false,
                leanTo: "both", leanToWidth: 3.0, sideWindows: 3, stalls: false,
                wallFinish: "metal.corrugated", trimFinish: "metal.black", doorFinish: "metal.corrugatedGreen",
                roofFinish: "roofing.seam", foundationFinish: "masonry.concrete",
                timberFinish: "wood.oak", floorFinish: "masonry.concrete",
            },
        },
    ],
    nodes: [
        // ================= Foundation & Ground Floor =================
        { id: "foundation", type: "mesh.box", size: ["=width + 0.08", "=pl", "=depth + 0.08"], at: [0, "=pl / 2", 0], region: "foundation" },
        { id: "groundFloor", type: "mesh.box", size: ["=innerW", 0.03, "=innerD"], at: [0, "=pl - 0.01", 0], region: "floors" },
        // Threshold sill under front (and optional rear) doorway.
        { id: "frontApron", type: "mesh.box", size: ["=dw + 0.4", "=pl * 0.55", 0.55], radius: 0.015, segments: 2, at: [0, "=pl * 0.275", "=D2 + 0.275"], region: "foundation" },
        { id: "rearApron", type: "mesh.box", when: "=rearDoor", size: ["=dw + 0.4", "=pl * 0.55", 0.55], radius: 0.015, segments: 2, at: [0, "=pl * 0.275", "=-D2 - 0.275"], region: "foundation" },

        // ================= Gable End Walls (+Z and -Z) =================
        // Profile in (x, y above pl) following the chosen roof shape, notched at bottom for main doorway.
        {
            id: "frontGableOutline", type: "curve.points", output: false, closed: true,
            points: {
                if: "=roofStyle == 'gambrel'",
                then: [
                    ["=-W2", 0], ["=-dw / 2", 0], ["=-dw / 2", "=dh"], ["=dw / 2", "=dh"], ["=dw / 2", 0],
                    ["=W2", 0], ["=W2", "=H"], ["=xK", "=yKnuckle - pl"], [0, "=yRidge - pl"], ["=-xK", "=yKnuckle - pl"], ["=-W2", "=H"],
                ],
                else: {
                    if: "=roofStyle == 'monitor'",
                    then: [
                        ["=-W2", 0], ["=-dw / 2", 0], ["=-dw / 2", "=dh"], ["=dw / 2", "=dh"], ["=dw / 2", 0],
                        ["=W2", 0], ["=W2", "=H"], ["=xM", "=yAisleTop - pl"], ["=xM", "=yMonEave - pl"],
                        [0, "=yRidge - pl"], ["=-xM", "=yMonEave - pl"], ["=-xM", "=yAisleTop - pl"], ["=-W2", "=H"],
                    ],
                    else: [
                        ["=-W2", 0], ["=-dw / 2", 0], ["=-dw / 2", "=dh"], ["=dw / 2", "=dh"], ["=dw / 2", 0],
                        ["=W2", 0], ["=W2", "=H"], [0, "=yRidge - pl"], ["=-W2", "=H"],
                    ],
                },
            },
        },
        {
            id: "backGableOutline", type: "curve.points", output: false, closed: true,
            points: {
                if: "=rearDoor",
                then: {
                    if: "=roofStyle == 'gambrel'",
                    then: [
                        ["=-W2", 0], ["=-dw / 2", 0], ["=-dw / 2", "=dh"], ["=dw / 2", "=dh"], ["=dw / 2", 0],
                        ["=W2", 0], ["=W2", "=H"], ["=xK", "=yKnuckle - pl"], [0, "=yRidge - pl"], ["=-xK", "=yKnuckle - pl"], ["=-W2", "=H"],
                    ],
                    else: {
                        if: "=roofStyle == 'monitor'",
                        then: [
                            ["=-W2", 0], ["=-dw / 2", 0], ["=-dw / 2", "=dh"], ["=dw / 2", "=dh"], ["=dw / 2", 0],
                            ["=W2", 0], ["=W2", "=H"], ["=xM", "=yAisleTop - pl"], ["=xM", "=yMonEave - pl"],
                            [0, "=yRidge - pl"], ["=-xM", "=yMonEave - pl"], ["=-xM", "=yAisleTop - pl"], ["=-W2", "=H"],
                        ],
                        else: [
                            ["=-W2", 0], ["=-dw / 2", 0], ["=-dw / 2", "=dh"], ["=dw / 2", "=dh"], ["=dw / 2", 0],
                            ["=W2", 0], ["=W2", "=H"], [0, "=yRidge - pl"], ["=-W2", "=H"],
                        ],
                    },
                },
                else: {
                    if: "=roofStyle == 'gambrel'",
                    then: [
                        ["=-W2", 0], ["=W2", 0], ["=W2", "=H"], ["=xK", "=yKnuckle - pl"], [0, "=yRidge - pl"], ["=-xK", "=yKnuckle - pl"], ["=-W2", "=H"],
                    ],
                    else: {
                        if: "=roofStyle == 'monitor'",
                        then: [
                            ["=-W2", 0], ["=W2", 0], ["=W2", "=H"], ["=xM", "=yAisleTop - pl"], ["=xM", "=yMonEave - pl"],
                            [0, "=yRidge - pl"], ["=-xM", "=yMonEave - pl"], ["=-xM", "=yAisleTop - pl"], ["=-W2", "=H"],
                        ],
                        else: [
                            ["=-W2", 0], ["=W2", 0], ["=W2", "=H"], [0, "=yRidge - pl"], ["=-W2", "=H"],
                        ],
                    },
                },
            },
        },
        { id: "loftHole", type: "curve.rect", output: false, width: "=loftDoorW - 0.004", height: "=loftDoorH - 0.004", radius: 0.002 },
        { id: "loftHoleAt", type: "curve.transform", output: false, curve: "@loftHole", offset: [0, "=loftDoorY0 + loftDoorH / 2"] },
        {
            id: "frontWall", type: "mesh.extrude", outline: "@frontGableOutline",
            holes: { if: "=hasLoftDoor", then: ["@loftHoleAt"], else: [] },
            height: "=tw", rotate: [-90, 0, 0], at: [0, "=pl", "=D2"], region: "exterior",
        },
        {
            id: "backWall", type: "mesh.extrude", outline: "@backGableOutline",
            height: "=tw", rotate: [-90, 0, 0], at: [0, "=pl", "=-D2 + tw"], region: "exterior",
        },

        // ================= Side Walls (-X and +X) =================
        { id: "sideWallOutline", type: "curve.points", output: false, closed: true, points: [["=zi0", 0], ["=zi1", 0], ["=zi1", "=H"], ["=zi0", "=H"]] },
        { id: "sideWinHole", type: "curve.rect", output: false, width: "=windowWidth - 0.004", height: "=windowHeight - 0.004", radius: 0.002 },
        { id: "sideWinHoleAt", type: "curve.transform", output: false, curve: "@sideWinHole", offset: ["=zi0 + winPitch / 2", "=sillH + windowHeight / 2"] },
        { id: "sideWinHoles", type: "curves.linear", output: false, curve: "@sideWinHoleAt", count: "=max(1, kSideWin)", offset: ["=winPitch", 0] },
        {
            id: "sideWalls", type: "mesh.extrude", repeat: 2, outline: "@sideWallOutline",
            holes: { if: "=kSideWin > 0", then: ["@sideWinHoles"], else: [] },
            height: "=tw", rotate: [-90, -90, 0],
            at: ["=index == 0 ? -W2 : W2 - tw", "=pl", 0],
            region: "exterior",
        },
        // Side Windows (composed architecture.window).
        {
            id: "barnWindow", type: "object", when: "=kSideWin > 0", object: "architecture.window", output: false,
            params: { width: "=windowWidth", height: "=windowHeight", style: "casement", panesX: 2, panesY: 2, depth: "=tw * 0.45", sill: true, sillDepth: 0.06, frameWidth: 0.055 },
        },
        {
            id: "sideWindowPlacements", type: "geo.transform", when: "=kSideWin > 0", repeat: "=2 * kSideWin", mesh: "@barnWindow",
            rotate: [0, "=index < kSideWin ? -90 : 90", 0],
            at: ["=(index < kSideWin ? -1 : 1) * (W2 - tw * 0.45)", "=pl + sillH", "=zi0 + (index % kSideWin + 0.5) * winPitch"],
        },

        // ================= Exterior Trim, Corner Boards & Battens =================
        { id: "cornerBoards", type: "mesh.box", repeat: 4, size: [0.16, "=H", 0.16], radius: 0.006, segments: 1, at: ["=(index % 2 == 0 ? -1 : 1) * (W2 - 0.055)", "=pl + H / 2", "=(index < 2 ? -1 : 1) * (D2 - 0.055)"], region: "trim" },
        // Doorway casing trim (front and optional rear).
        { id: "frontCasingSides", type: "mesh.box", repeat: 2, size: [0.11, "=dh", 0.04], radius: 0.004, segments: 1, at: ["=(index == 0 ? -1 : 1) * (dw / 2 + 0.055)", "=pl + dh / 2", "=D2 + 0.015"], region: "trim" },
        { id: "frontCasingTop", type: "mesh.box", size: ["=dw + 0.24", 0.12, 0.04], radius: 0.004, segments: 1, at: [0, "=pl + dh + 0.06", "=D2 + 0.015"], region: "trim" },
        { id: "rearCasingSides", type: "mesh.box", when: "=rearDoor", repeat: 2, size: [0.11, "=dh", 0.04], radius: 0.004, segments: 1, at: ["=(index == 0 ? -1 : 1) * (dw / 2 + 0.055)", "=pl + dh / 2", "=-D2 - 0.015"], region: "trim" },
        { id: "rearCasingTop", type: "mesh.box", when: "=rearDoor", size: ["=dw + 0.24", 0.12, 0.04], radius: 0.004, segments: 1, at: [0, "=pl + dh + 0.06", "=-D2 - 0.015"], region: "trim" },
        // Side wall board-and-batten ribs (between windows/corners).
        {
            id: "sideBattens", type: "mesh.box", when: "=battenRibs", repeat: "=2 * max(4, floor(innerD / 0.55))",
            size: [0.025, "=H - 0.04", 0.032],
            at: ["=(index % 2 == 0 ? -1 : 1) * (W2 + 0.01)", "=pl + H / 2", "=zi0 + 0.28 + floor(index / 2) * (innerD - 0.56) / max(1, max(4, floor(innerD / 0.55)) - 1)"],
            keep: "=kSideWin == 0 || abs(((zi0 + 0.28 + floor(index / 2) * (innerD - 0.56) / max(1, max(4, floor(innerD / 0.55)) - 1)) - zi0) % winPitch - winPitch / 2) > windowWidth / 2 + 0.08",
            region: "exterior",
        },

        // ================= Main Barn Doors (+Z) =================
        // Door leaf unit (width = leafW, height = dh, centered on x = 0, bottom at y = 0, z = 0).
        { id: "doorBacking", type: "mesh.box", output: false, size: ["=leafW - 0.01", "=dh - 0.02", "=leafT * 0.55"], radius: 0.004, segments: 1, at: [0, "=dh / 2", 0], region: "doors" },
        { id: "doorRailsH", type: "mesh.box", output: false, repeat: 3, size: ["=leafW - 0.01", 0.12, "=leafT"], radius: 0.004, segments: 1, at: [0, "=index == 0 ? 0.07 : index == 1 ? dh / 2 : dh - 0.07", 0], region: "trim" },
        { id: "doorStilesV", type: "mesh.box", output: false, repeat: 2, size: [0.11, "=dh - 0.02", "=leafT"], radius: 0.004, segments: 1, at: ["=(index == 0 ? -1 : 1) * (leafW / 2 - 0.06)", "=dh / 2", 0], region: "trim" },
        // X-brace bars across lower and upper panels.
        {
            id: "doorXBrace", type: "mesh.box", output: false, repeat: 4,
            size: [0.075, "=hypot(leafW - 0.22, dh / 2 - 0.16)", "=leafT * 0.85"], radius: 0.003, segments: 1,
            at: [0, "=index < 2 ? dh * 0.26 : dh * 0.74", 0],
            rotate: [0, 0, "=(index % 2 == 0 ? 1 : -1) * deg(atan2(leafW - 0.22, dh / 2 - 0.16))"],
            region: "trim",
        },
        { id: "doorPull", type: "mesh.box", output: false, size: [0.025, 0.22, 0.055], radius: 0.006, segments: 1, at: ["=-leafW / 2 + 0.14", "=min(1.25, dh * 0.45)", "=leafT / 2 + 0.025"], region: "hardware" },
        { id: "barnDoorLeaf", type: "geo.join", output: false, meshes: ["@doorBacking", "@doorRailsH", "@doorStilesV", "@doorXBrace", "@doorPull"] },

        // Sliding door track & rollers (when doorStyle == 'sliding').
        { id: "slideTrackBar", type: "mesh.box", when: "=doorStyle == 'sliding'", size: ["=dw * 1.95", 0.06, 0.05], radius: 0.005, segments: 1, at: [0, "=pl + dh + 0.12", "=D2 + 0.075"], region: "hardware" },
        { id: "slideTrackBrackets", type: "mesh.box", when: "=doorStyle == 'sliding'", repeat: 5, size: [0.035, 0.09, 0.08], at: ["=(index - 2) * dw * 0.44", "=pl + dh + 0.12", "=D2 + 0.04"], region: "hardware" },
        {
            id: "slidingDoorLeaves", type: "geo.transform", when: "=doorStyle == 'sliding'", repeat: 2, mesh: "@barnDoorLeaf",
            scale: ["=index == 0 ? -1 : 1", 1, 1],
            at: ["=(index == 0 ? -1 : 1) * (leafW / 2 + slideX)", "=pl + 0.01", "=D2 + 0.06"],
        },
        {
            id: "slideRollers", type: "mesh.cylinder", when: "=doorStyle == 'sliding'", repeat: 4, radius: 0.045, height: 0.025, segments: 14, rotate: [90, 0, 0],
            at: ["=(index < 2 ? -1 : 1) * (leafW / 2 + slideX) + (index % 2 == 0 ? -1 : 1) * (leafW * 0.34)", "=pl + dh + 0.13", "=D2 + 0.075"],
            region: "hardware",
        },

        // Hinged double doors (when doorStyle == 'hinged').
        { id: "hingedLeafProto", type: "geo.transform", when: "=doorStyle == 'hinged'", output: false, mesh: "@barnDoorLeaf", at: ["=leafW / 2", 0, 0] },
        {
            id: "hingedDoorLeaves", type: "geo.transform", when: "=doorStyle == 'hinged'", repeat: 2, mesh: "@hingedLeafProto",
            scale: ["=index == 0 ? 1 : -1", 1, 1],
            rotate: [0, "=(index == 0 ? -1 : 1) * swingDeg", 0],
            at: ["=(index == 0 ? -1 : 1) * (dw / 2)", "=pl + 0.01", "=D2 - 0.02"],
        },
        // Dutch split doors (when doorStyle == 'dutch').
        { id: "dutchLowerBacking", type: "mesh.box", when: "=doorStyle == 'dutch'", output: false, size: ["=leafW - 0.01", "=dutchSplitY - 0.02", "=leafT * 0.55"], radius: 0.004, segments: 1, at: ["=leafW / 2", "=dutchSplitY / 2", 0], region: "doors" },
        { id: "dutchLowerFrame", type: "mesh.box", when: "=doorStyle == 'dutch'", output: false, repeat: 2, size: ["=leafW - 0.01", 0.1, "=leafT"], at: ["=leafW / 2", "=index == 0 ? 0.06 : dutchSplitY - 0.06", 0], region: "trim" },
        { id: "dutchLowerProto", type: "geo.join", when: "=doorStyle == 'dutch'", output: false, meshes: ["@dutchLowerBacking", "@dutchLowerFrame"] },
        {
            id: "dutchLowerLeaves", type: "geo.transform", when: "=doorStyle == 'dutch'", repeat: 2, mesh: "@dutchLowerProto",
            scale: ["=index == 0 ? 1 : -1", 1, 1],
            rotate: [0, "=(index == 0 ? -1 : 1) * dutchLowerDeg", 0],
            at: ["=(index == 0 ? -1 : 1) * (dw / 2)", "=pl + 0.01", "=D2 - 0.02"],
        },
        { id: "dutchUpperBacking", type: "mesh.box", when: "=doorStyle == 'dutch'", output: false, size: ["=leafW - 0.01", "=dh - dutchSplitY - 0.02", "=leafT * 0.55"], radius: 0.004, segments: 1, at: ["=leafW / 2", "=(dh - dutchSplitY) / 2", 0], region: "doors" },
        {
            id: "dutchUpperBrace", type: "mesh.box", when: "=doorStyle == 'dutch'", output: false, repeat: 2,
            size: [0.07, "=hypot(leafW - 0.18, dh - dutchSplitY - 0.16)", "=leafT * 0.85"],
            at: ["=leafW / 2", "=(dh - dutchSplitY) / 2", 0],
            rotate: [0, 0, "=(index == 0 ? 1 : -1) * deg(atan2(leafW - 0.18, dh - dutchSplitY - 0.16))"],
            region: "trim",
        },
        { id: "dutchUpperProto", type: "geo.join", when: "=doorStyle == 'dutch'", output: false, meshes: ["@dutchUpperBacking", "@dutchUpperBrace"] },
        {
            id: "dutchUpperLeaves", type: "geo.transform", when: "=doorStyle == 'dutch'", repeat: 2, mesh: "@dutchUpperProto",
            scale: ["=index == 0 ? 1 : -1", 1, 1],
            rotate: [0, "=(index == 0 ? -1 : 1) * dutchUpperDeg", 0],
            at: ["=(index == 0 ? -1 : 1) * (dw / 2)", "=pl + dutchSplitY", "=D2 - 0.02"],
        },
        // Optional closed/ajar rear drive-through doors (-Z).
        {
            id: "rearDoorLeaves", type: "geo.transform", when: "=rearDoor", repeat: 2, mesh: "@barnDoorLeaf",
            rotate: [0, 180, 0],
            at: ["=(index == 0 ? -1 : 1) * (leafW / 2)", "=pl + 0.01", "=-D2 + 0.02"],
        },

        // ================= Hayloft Door =================
        { id: "loftCasingSides", type: "mesh.box", when: "=hasLoftDoor", repeat: 2, size: [0.08, "=loftDoorH", 0.04], at: ["=(index == 0 ? -1 : 1) * (loftDoorW / 2 + 0.04)", "=pl + loftDoorY0 + loftDoorH / 2", "=D2 + 0.015"], region: "trim" },
        { id: "loftCasingTB", type: "mesh.box", when: "=hasLoftDoor", repeat: 2, size: ["=loftDoorW + 0.16", 0.08, 0.04], at: [0, "=pl + loftDoorY0 + (index == 0 ? -0.04 : loftDoorH + 0.04)", "=D2 + 0.015"], region: "trim" },
        { id: "loftLeafBacking", type: "mesh.box", when: "=hasLoftDoor", output: false, size: ["=loftDoorW / 2 - 0.01", "=loftDoorH - 0.02", 0.045], at: ["=loftDoorW / 4", "=loftDoorH / 2", 0], region: "doors" },
        {
            id: "loftLeafBrace", type: "mesh.box", when: "=hasLoftDoor", output: false, repeat: 2,
            size: [0.055, "=hypot(loftDoorW / 2 - 0.1, loftDoorH - 0.12)", 0.055],
            at: ["=loftDoorW / 4", "=loftDoorH / 2", 0],
            rotate: [0, 0, "=(index == 0 ? 1 : -1) * deg(atan2(loftDoorW / 2 - 0.1, loftDoorH - 0.12))"],
            region: "trim",
        },
        { id: "loftLeafProto", type: "geo.join", when: "=hasLoftDoor", output: false, meshes: ["@loftLeafBacking", "@loftLeafBrace"] },
        {
            id: "loftDoorLeaves", type: "geo.transform", when: "=hasLoftDoor", repeat: 2, mesh: "@loftLeafProto",
            scale: ["=index == 0 ? 1 : -1", 1, 1],
            rotate: [0, "=(index == 0 ? -1 : 1) * loftSwingDeg", 0],
            at: ["=(index == 0 ? -1 : 1) * (loftDoorW / 2)", "=pl + loftDoorY0", "=D2 - 0.02"],
        },

        // ================= Interior Timber Frame, Hayloft, Ladder & Stalls =================
        // Heavy timber posts along both sides of the central alley.
        {
            id: "timberPosts", type: "mesh.box", repeat: "=2 * (nBays - 1)",
            size: [0.22, "=H", 0.22], radius: 0.008, segments: 1,
            at: ["=(index % 2 == 0 ? -1 : 1) * aisleX", "=pl + H / 2", "=zi0 + (floor(index / 2) + 1) * bayLen"],
            region: "timber",
        },
        // Longitudinal aisle purlin beams.
        {
            id: "aisleBeams", type: "mesh.box", repeat: 2,
            size: [0.22, 0.26, "=innerD"], radius: 0.008, segments: 1,
            at: ["=(index == 0 ? -1 : 1) * aisleX", "=pl + H - 0.13", 0],
            region: "timber",
        },
        // Knee braces between posts and aisle beams.
        {
            id: "kneeBraces", type: "mesh.box", repeat: "=2 * (nBays - 1)",
            size: [0.14, 0.85, 0.14], radius: 0.005, segments: 1,
            at: ["=(index % 2 == 0 ? -1 : 1) * (aisleX + 0.3)", "=pl + H - 0.44", "=zi0 + (floor(index / 2) + 1) * bayLen"],
            rotate: [0, 0, "=(index % 2 == 0 ? 1 : -1) * 45"],
            region: "timber",
        },
        // Hayloft deck + joists + front safety rail + timber ladder.
        {
            id: "loftJoists", type: "mesh.box", when: "=hasLoft", repeat: "=max(2, floor(loftSpanD / 0.85))",
            size: ["=innerW", 0.2, 0.1],
            at: [0, "=loftY - 0.1", "=zi0 + (index + 0.5) * loftSpanD / max(2, floor(loftSpanD / 0.85))"],
            region: "timber",
        },
        {
            id: "loftDeck", type: "mesh.box", when: "=hasLoft",
            size: ["=innerW", 0.045, "=loftSpanD"],
            at: [0, "=loftY + 0.0225", "=zi0 + loftSpanD / 2"],
            region: "floors",
        },
        {
            id: "loftRailPosts", type: "mesh.box", when: "=hasLoft", repeat: 4,
            size: [0.09, 0.95, 0.09],
            at: ["=(index - 1.5) * (innerW * 0.28)", "=loftY + 0.5", "=loftFrontZ - 0.05"],
            region: "timber",
        },
        {
            id: "loftRailBar", type: "mesh.box", when: "=hasLoft",
            size: ["=innerW * 0.88", 0.08, 0.08], radius: 0.008, segments: 1,
            at: [0, "=loftY + 0.94", "=loftFrontZ - 0.05"],
            region: "timber",
        },
        // Timber ladder rising to the hayloft edge on the right side of the alley.
        {
            id: "ladderRails", type: "mesh.box", when: "=hasLoft", repeat: 2,
            size: [0.06, "=hypot(loftHeight + 0.35, 0.7)", 0.09], radius: 0.005, segments: 1,
            at: ["=aisleX - 0.55 + (index == 0 ? -0.24 : 0.24)", "=(loftHeight + 0.35) / 2 + pl", "=loftFrontZ + 0.32"],
            rotate: [14, 0, 0],
            region: "timber",
        },
        {
            id: "ladderRungs", type: "mesh.cylinder", when: "=hasLoft", repeat: "=max(5, floor(loftHeight / 0.3))",
            radius: 0.022, height: 0.48, segments: 10, rotate: [0, 0, -90],
            at: ["=aisleX - 0.55 - 0.24", "=pl + 0.28 + index * (loftHeight / max(5, floor(loftHeight / 0.3)))", "=loftFrontZ + 0.62 - index * (0.62 / max(5, floor(loftHeight / 0.3)))"],
            region: "timber",
        },

        // Livestock stalls along both side aisles.
        {
            id: "stallPartitions", type: "mesh.box", when: "=stalls", repeat: "=2 * (nBays - 1)",
            size: ["=W2 - tw - aisleX", 1.45, 0.08], radius: 0.006, segments: 1,
            at: ["=(index % 2 == 0 ? -1 : 1) * (aisleX + (W2 - tw - aisleX) / 2)", "=pl + 0.725", "=zi0 + (floor(index / 2) + 1) * bayLen"],
            region: "timber",
        },
        {
            id: "stallFrontWalls", type: "mesh.box", when: "=stalls", repeat: "=2 * nBays",
            size: [0.08, 1.3, "=bayLen * 0.58"], radius: 0.006, segments: 1,
            at: ["=(index % 2 == 0 ? -1 : 1) * aisleX", "=pl + 0.65", "=zi0 + (floor(index / 2) + 0.34) * bayLen"],
            region: "timber",
        },

        // ================= Roof (Gable, Gambrel, Monitor) =================
        {
            id: "roofProfile", type: "curve.points", output: false, closed: true,
            points: {
                if: "=roofStyle == 'gambrel'",
                then: [
                    ["=W2 + o", "=yEaveOuter"], ["=W2 + o", "=yEaveOuter + k1"],
                    ["=xK", "=yKnuckle + kM"], [0, "=yRidge + k2"], ["=-xK", "=yKnuckle + kM"],
                    ["=-W2 - o", "=yEaveOuter + k1"], ["=-W2 - o", "=yEaveOuter"],
                    ["=-xK", "=yKnuckle"], [0, "=yRidge"], ["=xK", "=yKnuckle"],
                ],
                else: {
                    if: "=roofStyle == 'monitor'",
                    then: [
                        ["=W2 + o", "=yEaveOuter"], ["=W2 + o", "=yEaveOuter + kAisle"],
                        ["=xM", "=yAisleTop + kAisle"], ["=xM", "=yAisleTop"],
                    ],
                    else: [
                        ["=W2 + o", "=yEaveOuter"], ["=W2 + o", "=yEaveOuter + kGable"],
                        [0, "=yRidge + kGable"], ["=-W2 - o", "=yEaveOuter + kGable"],
                        ["=-W2 - o", "=yEaveOuter"], [0, "=yRidge"],
                    ],
                },
            },
        },
        {
            id: "mainRoof", type: "mesh.extrude", when: "=roofVisible && roofStyle != 'monitor'",
            outline: "@roofProfile", height: "=depth + 2 * o", rotate: [-90, 0, 0], at: [0, 0, "=D2 + o"], region: "roof",
        },
        // Monitor roof: two side aisle roofs + clerestory walls + central monitor gable roof.
        {
            id: "monitorAisleRoofR", type: "mesh.extrude", when: "=roofVisible && roofStyle == 'monitor'",
            outline: "@roofProfile", height: "=depth + 2 * o", rotate: [-90, 0, 0], at: [0, 0, "=D2 + o"], region: "roof",
        },
        {
            id: "monitorAisleRoofL", type: "mesh.extrude", when: "=roofVisible && roofStyle == 'monitor'",
            outline: "@roofProfile", height: "=depth + 2 * o", scale: [-1, 1, 1], rotate: [-90, 0, 0], at: [0, 0, "=D2 + o"], region: "roof",
        },
        {
            id: "monitorCapProfile", type: "curve.points", output: false, closed: true,
            points: [
                ["=xM + 0.3", "=yMonEave - 0.3 * tpMon"], ["=xM + 0.3", "=yMonEave - 0.3 * tpMon + kMon"],
                [0, "=yRidge + kMon"], ["=-xM - 0.3", "=yMonEave - 0.3 * tpMon + kMon"],
                ["=-xM - 0.3", "=yMonEave - 0.3 * tpMon"], [0, "=yRidge"],
            ],
        },
        {
            id: "monitorCapRoof", type: "mesh.extrude", when: "=roofVisible && roofStyle == 'monitor'",
            outline: "@monitorCapProfile", height: "=depth + 2 * o", rotate: [-90, 0, 0], at: [0, 0, "=D2 + o"], region: "roof",
        },
        {
            id: "monitorClerestoryWalls", type: "mesh.box", when: "=roofVisible && roofStyle == 'monitor'", repeat: 2,
            size: [0.18, "=monWallH", "=depth - 0.1"],
            at: ["=(index == 0 ? -1 : 1) * (xM - 0.09)", "=yAisleTop + monWallH / 2", 0],
            region: "exterior",
        },
        {
            id: "monitorClerestoryGlass", type: "mesh.box", when: "=roofVisible && roofStyle == 'monitor'", repeat: "=2 * nBays",
            size: [0.22, "=monWallH * 0.55", "=bayLen * 0.55"],
            at: ["=(index % 2 == 0 ? -1 : 1) * (xM - 0.09)", "=yAisleTop + monWallH * 0.55", "=zi0 + (floor(index / 2) + 0.5) * bayLen"],
            region: "glass",
        },
        // Ridge cap.
        {
            id: "ridgeCap", type: "mesh.cylinder", when: "=roofVisible",
            radius: 0.085, height: "=depth + 2 * o + 0.06", segments: 12, rotate: [90, 0, 0],
            at: [0, "=ridgeRoofTop - 0.025", "=-D2 - o - 0.03"], region: "trim",
        },

        // ================= Hay Hood (+Z gable peak) =================
        {
            id: "hayHoodRoof", type: "mesh.extrude", when: "=roofVisible && hayHood && roofStyle != 'monitor'",
            outline: {
                if: "=roofStyle == 'gambrel'",
                then: "@roofProfile",
                else: "@roofProfile",
            },
            height: 0.95, rotate: [-90, 0, 0], at: [0, 0, "=D2 + o + 0.95"], region: "roof",
        },
        {
            id: "hayHoodBeam", type: "mesh.box", when: "=roofVisible && hayHood && roofStyle != 'monitor'",
            size: [0.16, 0.18, 1.3], radius: 0.008, segments: 1,
            at: [0, "=yRidge - 0.25", "=D2 + 0.45"], region: "timber",
        },
        {
            id: "hayPulley", type: "mesh.cylinder", when: "=roofVisible && hayHood && roofStyle != 'monitor'",
            radius: 0.11, height: 0.045, segments: 14, rotate: [0, 0, -90],
            at: [-0.0225, "=yRidge - 0.4", "=D2 + 0.9"], region: "hardware",
        },

        // ================= Cupola =================
        {
            id: "cupolaBase", type: "mesh.box", when: "=roofVisible && cupola",
            size: ["=cupW + 0.12", 0.35, "=cupW + 0.12"], radius: 0.01, segments: 1,
            at: [0, "=cupBaseY + 0.175", 0], region: "trim",
        },
        {
            id: "cupolaPosts", type: "mesh.box", when: "=roofVisible && cupola", repeat: 4,
            size: [0.12, "=cupH", 0.12], radius: 0.006, segments: 1,
            at: ["=(index % 2 == 0 ? -1 : 1) * (cupW / 2 - 0.06)", "=cupBaseY + 0.3 + cupH / 2", "=(index < 2 ? -1 : 1) * (cupW / 2 - 0.06)"],
            region: "trim",
        },
        {
            id: "cupolaLouversFB", type: "mesh.box", when: "=roofVisible && cupola", repeat: `=${2 * N_LOUVERS}`,
            size: ["=cupW - 0.18", 0.03, 0.08],
            at: [0, `=cupBaseY + 0.4 + (index % ${N_LOUVERS} + 0.5) * (cupH - 0.2) / ${N_LOUVERS}`, `=(index < ${N_LOUVERS} ? 1 : -1) * (cupW / 2 - 0.06)`],
            rotate: [`=(index < ${N_LOUVERS} ? -28 : 28)`, 0, 0],
            region: "trim",
        },
        {
            id: "cupolaLouversLR", type: "mesh.box", when: "=roofVisible && cupola", repeat: `=${2 * N_LOUVERS}`,
            size: [0.08, 0.03, "=cupW - 0.18"],
            at: [`=(index < ${N_LOUVERS} ? -1 : 1) * (cupW / 2 - 0.06)`, `=cupBaseY + 0.4 + (index % ${N_LOUVERS} + 0.5) * (cupH - 0.2) / ${N_LOUVERS}`, 0],
            rotate: [0, 0, `=(index < ${N_LOUVERS} ? -28 : 28)`],
            region: "trim",
        },
        {
            id: "cupolaCapBottom", type: "curve.points", when: "=roofVisible && cupola", output: false, closed: true,
            points: [["=-cupW * 0.64", "=-cupW * 0.64"], ["=cupW * 0.64", "=-cupW * 0.64"], ["=cupW * 0.64", "=cupW * 0.64"], ["=-cupW * 0.64", "=cupW * 0.64"]],
        },
        {
            id: "cupolaCapTop", type: "curve.points", when: "=roofVisible && cupola", output: false, closed: true,
            points: [[-0.03, -0.03], [0.03, -0.03], [0.03, 0.03], [-0.03, 0.03]],
        },
        {
            id: "cupolaRoof", type: "mesh.loft", when: "=roofVisible && cupola",
            bottom: "@cupolaCapBottom", top: "@cupolaCapTop", height: "=cupRoofH",
            at: [0, "=cupBaseY + 0.3 + cupH", 0], region: "roof",
        },
        {
            id: "cupolaFinial", type: "mesh.cone", when: "=roofVisible && cupola",
            bottomRadius: 0.035, topRadius: 0.005, height: 0.55, segments: 10,
            at: [0, "=cupBaseY + 0.3 + cupH + cupRoofH", 0], region: "hardware",
        },

        // ================= Side Lean-To =================
        {
            id: "leanRoofProfile", type: "curve.points", when: "=leanTo != 'none'", output: false, closed: true,
            points: [
                [0, "=leanHighY"], ["=leanToWidth + 0.35", "=leanLowY - 0.1"],
                ["=leanToWidth + 0.35", "=leanLowY + 0.02"], [0, "=leanHighY + 0.12"],
            ],
        },
        {
            id: "leanToRoofR", type: "mesh.extrude", when: "=roofVisible && hasLeanR",
            outline: "@leanRoofProfile", height: "=depth + 0.3", rotate: [-90, 0, 0], at: ["=W2", 0, "=D2 + 0.15"], region: "roof",
        },
        {
            id: "leanToRoofL", type: "mesh.extrude", when: "=roofVisible && hasLeanL",
            outline: "@leanRoofProfile", height: "=depth + 0.3", scale: [-1, 1, 1], rotate: [-90, 0, 0], at: ["=-W2", 0, "=D2 + 0.15"], region: "roof",
        },
        {
            id: "leanPostsR", type: "mesh.box", when: "=hasLeanR", repeat: "=nBays + 1",
            size: [0.16, "=leanLowY", 0.16], radius: 0.006, segments: 1,
            at: ["=W2 + leanToWidth - 0.08", "=leanLowY / 2", "=-D2 + 0.25 + index * (depth - 0.5) / nBays"],
            region: "timber",
        },
        {
            id: "leanPostsL", type: "mesh.box", when: "=hasLeanL", repeat: "=nBays + 1",
            size: [0.16, "=leanLowY", 0.16], radius: 0.006, segments: 1,
            at: ["=-W2 - leanToWidth + 0.08", "=leanLowY / 2", "=-D2 + 0.25 + index * (depth - 0.5) / nBays"],
            region: "timber",
        },
        {
            id: "leanBeamR", type: "mesh.box", when: "=hasLeanR",
            size: [0.16, 0.2, "=depth - 0.2"], radius: 0.006, segments: 1,
            at: ["=W2 + leanToWidth - 0.08", "=leanLowY - 0.1", 0], region: "timber",
        },
        {
            id: "leanBeamL", type: "mesh.box", when: "=hasLeanL",
            size: [0.16, 0.2, "=depth - 0.2"], radius: 0.006, segments: 1,
            at: ["=-W2 - leanToWidth + 0.08", "=leanLowY - 0.1", 0], region: "timber",
        },
    ],
    limits: { maxSize: 32, minSize: 5, maxTriangles: 250000 },
};

export default barnDef;
