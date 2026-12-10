import type { ObjectDef } from "../mesha_object";

// The White House (Executive Residence): a three-storey neoclassical mansion with walkable
// interiors on every floor, North Portico (+Z) with pediment and grand entry, South Portico (-Z)
// with semicircular bow colonnade and Truman Balcony, alternating triangular/segmental window
// pediments on the State Floor, roof balustrade, hipped roof, chimneys, and flagpole.
//
// Orientation: Front (+Z) faces the North Portico (Pennsylvania Ave); Rear (-Z) faces the South
// Portico and South Lawn; centered on X = 0, resting on y = 0.
//
// Floor plan (each storey, front at +Z):
//   +------------+--------+----------+--------+------------+
//   |            | Family | Entrance | Stair  |            |
//   |   State    |  Hall  |   Hall   |  Hall  |    East    |
//   |   Dining   +---door-+---door---+--door--+    Room    |
//   |    Room    |         Cross Hall         |            |
//   |   (West)   +---door-+---door---+--door--+   (East)   |
//   |            |  Red   |   Blue   | Green  |            |
//   |            |  Room  |  (Bow)   |  Room  |            |
//   +------------+--------+--______--+--------+------------+
//                            \____/  (South Bow)
//
// Walls follow Mesha's extrusion convention:
// - rotate [-90, 0, 0]: 2D (u, v) -> (+X, +Y), thickness toward -Z.
// - rotate [-90, -90, 0]: 2D (u, v) -> (+Z, +Y), thickness toward +X.
// Every window, pediment, column, and door leaf is built once (output: false) and instanced via
// geo.transform so ~80 windows and 20+ columns evaluate in milliseconds.

const rectPts = (x0: string, y0: string, x1: string, y1: string): [string, string][] => [
    [`=${x0}`, `=${y0}`],
    [`=${x1}`, `=${y0}`],
    [`=${x1}`, `=${y1}`],
    [`=${x0}`, `=${y1}`],
];

const nFlankBays = 4;
const nSideBays = 5;

export const whiteHouseDef: ObjectDef = {
    id: "architecture.white_house",
    name: "White House",
    category: "Architecture",
    tags: [
        "white house", "executive residence", "presidential", "neoclassical", "mansion",
        "capitol", "government", "portico", "columns", "balcony", "interior", "rooms", "stairs",
    ],
    description: "The White House Executive Residence: three walkable storeys with State Rooms, elliptical South Bow, pedimented North Portico, semicircular South Portico with Truman Balcony, and roof balustrade.",
    featured: ["width", "depth", "stateHeight", "roofVisible", "cutaway", "openDoors", "wallFinish", "roofFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "plan", label: "Floor plan" },
        { id: "porticos", label: "Porticos" },
        { id: "details", label: "Roof & details" },
        { id: "view", label: "Inspect" },
        { id: "materials", label: "Exterior materials" },
        { id: "interiorMaterials", label: "Interior materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "width", label: "Width", type: "number", default: 46, min: 34, max: 54, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 24, min: 19, max: 28, unit: "m", group: "size" },
        { id: "plinth", label: "Plinth height", type: "number", default: 0.35, min: 0.15, max: 0.85, unit: "m", group: "size" },
        { id: "groundHeight", label: "Ground floor height", type: "number", default: 3.4, min: 3.0, max: 4.2, unit: "m", group: "size" },
        { id: "stateHeight", label: "State floor height", type: "number", default: 4.8, min: 4.0, max: 5.6, unit: "m", group: "size" },
        { id: "secondHeight", label: "Second floor height", type: "number", default: 3.8, min: 3.2, max: 4.6, unit: "m", group: "size" },
        { id: "wall", label: "Exterior wall", type: "number", default: 0.42, min: 0.28, max: 0.55, unit: "m", group: "size" },
        // --- Floor plan ---
        { id: "endRoomShare", label: "End room width share", type: "number", default: 0.27, min: 0.22, max: 0.31, group: "plan", description: "Width fraction for the East Room and State Dining Room." },
        { id: "corridorWidth", label: "Cross hall width", type: "number", default: 3.4, min: 2.6, max: 4.4, unit: "m", group: "plan" },
        { id: "interiorDoors", label: "Interior doors", type: "bool", default: true, group: "plan" },
        { id: "openDoors", label: "Doors open", type: "number", default: 35, min: 0, max: 90, unit: "deg", group: "plan", visibleIf: "=interiorDoors" },
        // --- Porticos ---
        { id: "northPortico", label: "North Portico", type: "bool", default: true, group: "porticos" },
        { id: "northDepth", label: "North Portico depth", type: "number", default: 6.8, min: 5.0, max: 9.0, unit: "m", group: "porticos", visibleIf: "=northPortico" },
        { id: "southPortico", label: "South Portico", type: "bool", default: true, group: "porticos" },
        { id: "bowDepth", label: "South Bow projection", type: "number", default: 4.2, min: 2.8, max: 5.5, unit: "m", group: "porticos" },
        { id: "southPorchDepth", label: "South Portico depth", type: "number", default: 3.2, min: 2.4, max: 4.5, unit: "m", group: "porticos", visibleIf: "=southPortico" },
        // --- Roof & details ---
        { id: "roofPitch", label: "Roof pitch", type: "number", default: 18, min: 12, max: 28, unit: "deg", group: "details" },
        { id: "balustrade", label: "Roof balustrade", type: "bool", default: true, group: "details" },
        { id: "chimneys", label: "Chimneys", type: "bool", default: true, group: "details" },
        { id: "flagpole", label: "Roof flagpole", type: "bool", default: true, group: "details" },
        { id: "quoins", label: "Corner quoins", type: "bool", default: true, group: "details" },
        // --- Inspect ---
        { id: "roofVisible", label: "Show roof", type: "bool", default: true, group: "view", variation: 0, description: "Hide the roof and top ceiling to look into the Second Floor." },
        { id: "cutaway", label: "Hide top storeys", type: "int", default: 0, min: 0, max: 2, group: "view", variation: 0, description: "0 = all 3 floors, 1 = inspect State Floor, 2 = inspect Ground Floor." },
        // --- Exterior Materials ---
        { id: "wallFinish", label: "Exterior walls", type: "material", default: "paint.white", materials: ["paint", "stone"], group: "materials" },
        { id: "trimFinish", label: "Columns, pediments & trim", type: "material", default: "paint.white", materials: ["paint", "stone"], group: "materials" },
        { id: "plinthFinish", label: "Plinth & steps", type: "material", default: "stone.sandstone", materials: ["stone", "paint"], group: "materials" },
        { id: "roofFinish", label: "Roof", type: "material", default: "roofing.slate", materials: ["roofing", "metal.copper", "metal.zinc", "stone.slate"], group: "materials" },
        { id: "doorFinish", label: "Exterior doors", type: "material", default: "wood.walnut", materials: ["wood", "paint"], group: "materials" },
        { id: "windowFinish", label: "Window frames", type: "material", default: "paint.white", materials: ["paint", "wood"], group: "materials" },
        { id: "glass", label: "Window glass", type: "material", default: "glass.window", materials: ["glass"], group: "materials" },
        { id: "metalFinish", label: "Railings & hardware", type: "material", default: "metal.black", materials: ["metal"], group: "materials" },
        // --- Interior Materials ---
        { id: "interiorFinish", label: "Interior walls", type: "material", default: "paint.cream", materials: ["paint", "wood", "stone.marble"], group: "interiorMaterials" },
        { id: "floorFinish", label: "Wood floors", type: "material", default: "wood.oak", materials: ["wood", "stone"], group: "interiorMaterials" },
        { id: "hallFloorFinish", label: "Hall marble", type: "material", default: "stone.marble", materials: ["stone", "wood"], group: "interiorMaterials" },
        { id: "stairFinish", label: "Grand stair treads", type: "material", default: "stone.marble", materials: ["stone", "wood"], group: "interiorMaterials" },
        { id: "seed", label: "Seed", type: "seed", default: 1792, group: "materials", variation: 0 },
    ],
    derived: {
        // Storeys & cutaway
        shownN: "=3 - cutaway",
        showG: "=shownN >= 1",
        showS: "=shownN >= 2",
        showU: "=shownN >= 3",
        roofShown: "=roofVisible && shownN == 3",
        // Base coordinates
        W2: "=width / 2",
        D2: "=depth / 2",
        tw: "=wall",
        pt: 0.22, // interior partition thickness
        st: 0.24, // floor slab thickness
        lin: 0.02, // interior wall lining
        xi0: "=-W2 + tw",
        xi1: "=W2 - tw",
        zi0: "=-D2 + tw",
        zi1: "=D2 - tw",
        // Floor surface Y coordinates
        y0: "=plinth",
        y1: "=plinth + groundHeight",
        y2: "=plinth + groundHeight + stateHeight",
        yTop: "=plinth + groundHeight + stateHeight + secondHeight",
        yTopShown: "=cutaway == 0 ? yTop : cutaway == 1 ? y2 : y1",
        // Plan X divisions:
        // Left (West): State Dining Room [-W2+tw .. xW]
        // Center-West: Family Hall / Red Room [xW .. xCL]
        // Center: Entrance Hall / Blue Room [xCL .. xCR]
        // Center-East: Stair Hall / Green Room [xCR .. xE]
        // Right (East): East Room [xE .. W2-tw]
        endW: "=width * endRoomShare",
        xW: "=-W2 + tw + endW",
        xE: "=W2 - tw - endW",
        centerW: "=min(8.6, (xE - xW) * 0.44)",
        xCL: "=-centerW / 2",
        xCR: "=centerW / 2",
        // Plan Z divisions:
        // Cross Hall centered at z = 0: [zCS .. zCN]
        zCN: "=corridorWidth / 2",
        zCS: "=-corridorWidth / 2",
        // Portico & Bow geometry
        porticoW: "=centerW + 3.2",
        bowR: "=centerW / 2",
        bowZ: "=-D2",
        // Window dimensions
        flankSpan: "=W2 - tw - porticoW / 2 - 0.6",
        flankPitch: "=flankSpan / 4",
        sideSpan: "=depth - 2 * tw - 1.2",
        sidePitch: "=sideSpan / 5",
        ww: "=min(1.55, flankPitch * 0.56)",
        whG: "=min(2.1, groundHeight - 1.15)",
        shG: 0.65,
        whS: "=min(2.9, stateHeight - 1.55)",
        shS: 0.72,
        whU: "=min(2.2, secondHeight - 1.3)",
        shU: 0.72,
        // Doorway opening dimensions
        extDoorW: 2.2,
        extDoorH: 3.1,
        intDoorW: 1.5,
        intDoorH: 2.45,
        // Grand staircase (in Stair Hall: x from xCR + pt/2 to xE - pt/2, z from zCN + pt/2 to zi1)
        stairX0: "=xCR + pt / 2 + 0.3",
        stairX1: "=xE - pt / 2 - 0.3",
        stairW: "=min(2.2, (stairX1 - stairX0) * 0.48)",
        stairZ0: "=zCN + pt / 2 + 0.6",
        stairZ1: "=zi1 - 0.8",
        // Roof
        eaveOverhang: 0.55,
        roofH: "=min(W2, D2) * tan(rad(roofPitch))",
        balH: 1.05,
        // North Portico
        npW: "=porticoW",
        npZFront: "=D2 + northDepth",
        npColH: "=stateHeight + secondHeight - 0.55",
        npEntabY: "=y1 + npColH",
        npPedH: "=npW * 0.14",
        // South Portico
        spR: "=bowR + southPorchDepth",
        spColH: "=stateHeight + secondHeight - 0.55",
    },
    rules: [
        { check: "=xCL - xW >= 3.2 && xE - xCR >= 3.2", message: "The flanking rooms between the Entrance Hall and End Rooms are too narrow." },
        { check: "=flankPitch >= ww + 0.45", message: "Flank windows overlap: widen the building or narrow the portico." },
        { check: "=sidePitch >= ww + 0.4", message: "Side windows overlap: increase depth." },
        { check: "=groundHeight >= 2.9 && stateHeight >= 3.8 && secondHeight >= 3.0", message: "Storey heights are too low for neoclassical proportions." },
    ],
    regions: {
        exterior: { label: "Exterior walls", material: "=wallFinish" },
        trim: { label: "Columns, pediments & trim", material: "=trimFinish" },
        plinth: { label: "Plinth & steps", material: "=plinthFinish" },
        roof: { label: "Roof", material: "=roofFinish" },
        door: { label: "Exterior doors", material: "=doorFinish" },
        windowFrame: { label: "Window frames", material: "=windowFinish" },
        glass: { label: "Window glass", material: "=glass" },
        metal: { label: "Railings & hardware", material: "=metalFinish" },
        interior: { label: "Interior walls", material: "=interiorFinish" },
        ceiling: { label: "Ceilings", material: "=interiorFinish" },
        floorWood: { label: "Wood floors", material: "=floorFinish" },
        floorMarble: { label: "Hall marble", material: "=hallFloorFinish" },
        stair: { label: "Grand stair", material: "=stairFinish" },
        gold: { label: "Gilded accents", material: "metal.gold" },
    },
    presets: [
        { name: "Historic Whitewash", values: {} },
        {
            name: "State Floor Cutaway",
            values: { cutaway: 1, roofVisible: false, openDoors: 60 },
        },
        {
            name: "Ground Floor Cutaway",
            values: { cutaway: 2, roofVisible: false, openDoors: 60 },
        },
        {
            name: "Original Aquia Sandstone",
            values: {
                wallFinish: "stone.sandstone",
                trimFinish: "stone.sandstone",
                plinthFinish: "stone.granite",
                roofFinish: "roofing.slate",
            },
        },
        {
            name: "Copper Seam Roof",
            values: {
                roofFinish: "metal.copper",
                windowFinish: "paint.cream",
                interiorFinish: "paint.white",
            },
        },
    ],
    nodes: [
        // =====================================================================
        // 1. PLINTH & FLOOR SLABS (with real stairwell openings)
        // =====================================================================
        {
            id: "plinthBase",
            type: "mesh.box",
            size: ["=width + 0.24", "=plinth", "=depth + 0.24"],
            radius: 0.02,
            at: [0, "=plinth / 2", 0],
            region: "plinth",
        },
        // South Bow plinth base (semicircular projection on -Z)
        {
            id: "bowPlinth",
            type: "mesh.cylinder",
            radius: "=bowR + 0.12",
            height: "=plinth",
            segments: 36,
            at: [0, 0, "=-D2"],
            region: "plinth",
        },
        // Ground floor slab (full interior + bow)
        {
            id: "groundFloorSlab",
            type: "mesh.box",
            when: "=showG",
            size: ["=width - 2 * tw + 0.08", 0.04, "=depth - 2 * tw + 0.08"],
            at: [0, "=y0 - 0.02", 0],
            region: "floorWood",
        },
        {
            id: "groundHallFloor",
            type: "mesh.box",
            when: "=showG",
            size: ["=centerW + 0.1", 0.044, "=depth - 2 * tw + 0.04"],
            at: [0, "=y0 - 0.02", 0],
            region: "floorMarble",
        },
        {
            id: "groundBowFloor",
            type: "mesh.cylinder",
            when: "=showG",
            radius: "=bowR - tw * 0.5",
            height: 0.04,
            segments: 32,
            at: [0, "=y0 - 0.04", "=-D2"],
            region: "floorWood",
        },

        // State floor slab (y = y1) with stairwell cutout in Stair Hall
        {
            id: "stateSlabOutline",
            type: "curve.rect",
            output: false,
            width: "=width - 2 * tw + 0.08",
            height: "=depth - 2 * tw + 0.08",
        },
        {
            id: "stairHoleCurve",
            type: "curve.points",
            output: false,
            points: rectPts("stairX0", "stairZ0", "stairX1", "stairZ1"),
        },
        {
            id: "stateFloorSlab",
            type: "mesh.extrude",
            when: "=showS",
            outline: "@stateSlabOutline",
            holes: ["@stairHoleCurve"],
            height: "=st",
            at: [0, "=y1 - st", 0],
            region: "floorWood",
        },
        {
            id: "stateHallInlay",
            type: "mesh.box",
            when: "=showS",
            size: ["=centerW", 0.015, "=depth - 2 * tw - 0.04"],
            at: [0, "=y1 - 0.006", 0],
            region: "floorMarble",
        },
        {
            id: "stateCrossInlay",
            type: "mesh.box",
            when: "=showS",
            size: ["=xE - xW", 0.015, "=corridorWidth - 0.1"],
            at: [0, "=y1 - 0.006", 0],
            region: "floorMarble",
        },
        {
            id: "stateBowFloor",
            type: "mesh.cylinder",
            when: "=showS",
            radius: "=bowR - tw * 0.5",
            height: "=st",
            segments: 32,
            at: [0, "=y1 - st", "=-D2"],
            region: "floorWood",
        },

        // Second floor slab (y = y2) with stairwell cutout
        {
            id: "secondFloorSlab",
            type: "mesh.extrude",
            when: "=showU",
            outline: "@stateSlabOutline",
            holes: ["@stairHoleCurve"],
            height: "=st",
            at: [0, "=y2 - st", 0],
            region: "floorWood",
        },
        {
            id: "secondBowFloor",
            type: "mesh.cylinder",
            when: "=showU",
            radius: "=bowR - tw * 0.5",
            height: "=st",
            segments: 32,
            at: [0, "=y2 - st", "=-D2"],
            region: "floorWood",
        },

        // Top ceiling (hidden when roofVisible is false or cutaway > 0)
        {
            id: "topCeiling",
            type: "mesh.box",
            when: "=roofShown",
            size: ["=width - 2 * tw + 0.08", "=st", "=depth - 2 * tw + 0.08"],
            at: [0, "=yTop - st / 2", 0],
            region: "ceiling",
        },
        {
            id: "topBowCeiling",
            type: "mesh.cylinder",
            when: "=roofShown",
            radius: "=bowR - tw * 0.5",
            height: "=st",
            segments: 32,
            at: [0, "=yTop - st", "=-D2"],
            region: "ceiling",
        },

        // =====================================================================
        // 2. REUSABLE WINDOW & PEDIMENT COMPONENTS (instanced per floor)
        // =====================================================================
        // Ground floor window
        { id: "winGOuter", type: "curve.rect", output: false, width: "=ww", height: "=whG" },
        { id: "winGInner", type: "curve.rect", output: false, width: "=ww - 0.14", height: "=whG - 0.14" },
        {
            id: "winGFrame",
            type: "mesh.extrude",
            output: false,
            outline: "@winGOuter",
            holes: ["@winGInner"],
            height: 0.14,
            bevel: 0.008,
            bevelSegments: 2,
            rotate: [-90, 0, 0],
            at: [0, "=whG / 2", 0.07],
            region: "windowFrame",
        },
        {
            id: "winGPane",
            type: "mesh.box",
            output: false,
            size: ["=ww - 0.14", "=whG - 0.14", 0.014],
            at: [0, "=whG / 2", 0],
            region: "glass",
        },
        {
            id: "winGBarsV",
            type: "mesh.box",
            output: false,
            repeat: 2,
            size: [0.024, "=whG - 0.14", 0.032],
            at: ["=(index - 0.5) * (ww - 0.14) / 3", "=whG / 2", 0],
            region: "windowFrame",
        },
        {
            id: "winGBarsH",
            type: "mesh.box",
            output: false,
            repeat: 3,
            size: ["=ww - 0.14", 0.024, 0.032],
            at: [0, "=0.07 + (index + 1) * (whG - 0.14) / 4", 0],
            region: "windowFrame",
        },
        {
            id: "winGSill",
            type: "mesh.box",
            output: false,
            size: ["=ww + 0.18", 0.09, 0.24],
            radius: 0.01,
            at: [0, -0.045, 0.06],
            region: "trim",
        },
        {
            id: "winGLintel",
            type: "mesh.box",
            output: false,
            size: ["=ww + 0.2", 0.16, 0.18],
            radius: 0.01,
            at: [0, "=whG + 0.08", 0.05],
            region: "trim",
        },
        { id: "winGUnit", type: "geo.join", output: false, meshes: ["@winGFrame", "@winGPane", "@winGBarsV", "@winGBarsH", "@winGSill", "@winGLintel"] },

        // State floor window (taller, with triangular pediment)
        { id: "winSOuter", type: "curve.rect", output: false, width: "=ww", height: "=whS" },
        { id: "winSInner", type: "curve.rect", output: false, width: "=ww - 0.15", height: "=whS - 0.15" },
        {
            id: "winSFrame",
            type: "mesh.extrude",
            output: false,
            outline: "@winSOuter",
            holes: ["@winSInner"],
            height: 0.15,
            bevel: 0.008,
            bevelSegments: 2,
            rotate: [-90, 0, 0],
            at: [0, "=whS / 2", 0.075],
            region: "windowFrame",
        },
        {
            id: "winSPane",
            type: "mesh.box",
            output: false,
            size: ["=ww - 0.15", "=whS - 0.15", 0.014],
            at: [0, "=whS / 2", 0],
            region: "glass",
        },
        {
            id: "winSBarsV",
            type: "mesh.box",
            output: false,
            repeat: 2,
            size: [0.024, "=whS - 0.15", 0.032],
            at: ["=(index - 0.5) * (ww - 0.15) / 3", "=whS / 2", 0],
            region: "windowFrame",
        },
        {
            id: "winSBarsH",
            type: "mesh.box",
            output: false,
            repeat: 4,
            size: ["=ww - 0.15", 0.024, 0.032],
            at: [0, "=0.075 + (index + 1) * (whS - 0.15) / 5", 0],
            region: "windowFrame",
        },
        {
            id: "winSSill",
            type: "mesh.box",
            output: false,
            size: ["=ww + 0.22", 0.1, 0.26],
            radius: 0.01,
            at: [0, -0.05, 0.07],
            region: "trim",
        },
        {
            id: "winSPedShape",
            type: "curve.points",
            output: false,
            points: [
                ["=-(ww / 2 + 0.18)", 0],
                ["=ww / 2 + 0.18", 0],
                [0, 0.36],
            ],
        },
        {
            id: "winSPed",
            type: "mesh.extrude",
            output: false,
            outline: "@winSPedShape",
            height: 0.2,
            bevel: 0.015,
            bevelSegments: 2,
            rotate: [-90, 0, 0],
            at: [0, "=whS + 0.1", 0.15],
            region: "trim",
        },
        {
            id: "winSEntab",
            type: "mesh.box",
            output: false,
            size: ["=ww + 0.26", 0.1, 0.22],
            radius: 0.01,
            at: [0, "=whS + 0.05", 0.07],
            region: "trim",
        },
        { id: "winSUnit", type: "geo.join", output: false, meshes: ["@winSFrame", "@winSPane", "@winSBarsV", "@winSBarsH", "@winSSill", "@winSEntab", "@winSPed"] },

        // Second floor window
        { id: "winUOuter", type: "curve.rect", output: false, width: "=ww", height: "=whU" },
        { id: "winUInner", type: "curve.rect", output: false, width: "=ww - 0.14", height: "=whU - 0.14" },
        {
            id: "winUFrame",
            type: "mesh.extrude",
            output: false,
            outline: "@winUOuter",
            holes: ["@winUInner"],
            height: 0.14,
            bevel: 0.008,
            bevelSegments: 2,
            rotate: [-90, 0, 0],
            at: [0, "=whU / 2", 0.07],
            region: "windowFrame",
        },
        {
            id: "winUPane",
            type: "mesh.box",
            output: false,
            size: ["=ww - 0.14", "=whU - 0.14", 0.014],
            at: [0, "=whU / 2", 0],
            region: "glass",
        },
        {
            id: "winUBarsV",
            type: "mesh.box",
            output: false,
            repeat: 2,
            size: [0.024, "=whU - 0.14", 0.032],
            at: ["=(index - 0.5) * (ww - 0.14) / 3", "=whU / 2", 0],
            region: "windowFrame",
        },
        {
            id: "winUBarsH",
            type: "mesh.box",
            output: false,
            repeat: 3,
            size: ["=ww - 0.14", 0.024, 0.032],
            at: [0, "=0.07 + (index + 1) * (whU - 0.14) / 4", 0],
            region: "windowFrame",
        },
        {
            id: "winUSill",
            type: "mesh.box",
            output: false,
            size: ["=ww + 0.18", 0.09, 0.24],
            radius: 0.01,
            at: [0, -0.045, 0.06],
            region: "trim",
        },
        {
            id: "winULintel",
            type: "mesh.box",
            output: false,
            size: ["=ww + 0.2", 0.16, 0.18],
            radius: 0.01,
            at: [0, "=whU + 0.08", 0.05],
            region: "trim",
        },
        { id: "winUUnit", type: "geo.join", output: false, meshes: ["@winUFrame", "@winUPane", "@winUBarsV", "@winUBarsH", "@winUSill", "@winULintel"] },

        // =====================================================================
        // 3. EXTERIOR WALLS WITH REAL OPENINGS (NORTH +Z, SOUTH -Z, EAST +X, WEST -X)
        // =====================================================================
        // --- North Wall (+Z): 4 west flank bays + center entrance + 4 east flank bays ---
        {
            id: "northWallOutline",
            type: "curve.points",
            output: false,
            points: [
                ["=-W2", "=y0"],
                ["=-extDoorW / 2", "=y0"],
                // Ground floor central entry arch/doorway
                ["=-extDoorW / 2", "=y0 + 2.6"],
                ["=extDoorW / 2", "=y0 + 2.6"],
                ["=extDoorW / 2", "=y0"],
                ["=W2", "=y0"],
                ["=W2", "=yTopShown"],
                ["=-W2", "=yTopShown"],
            ],
        },
        // Base hole shapes for walls (moved into place with curve.transform)
        { id: "holeG", type: "curve.rect", output: false, width: "=ww", height: "=whG" },
        { id: "holeS", type: "curve.rect", output: false, width: "=ww", height: "=whS" },
        { id: "holeU", type: "curve.rect", output: false, width: "=ww", height: "=whU" },
        { id: "holeIntDoor", type: "curve.rect", output: false, width: "=intDoorW", height: "=intDoorH" },
        { id: "holeNorthDoorSBase", type: "curve.rect", output: false, width: "=extDoorW", height: "=extDoorH" },

        // North wall window holes: Ground (4 west + 4 east), State (4 west + 4 east + 2 portico + 1 door), Second (4 west + 4 east + 3 portico)
        { id: "northHoleGWBase", type: "curve.transform", output: false, curve: "@holeG", offset: ["=-(porticoW / 2 + 0.6 + 0.5 * flankPitch)", "=y0 + shG + whG / 2"] },
        { id: "northHoleGEBase", type: "curve.transform", output: false, curve: "@holeG", offset: ["=porticoW / 2 + 0.6 + 0.5 * flankPitch", "=y0 + shG + whG / 2"] },
        { id: "northWinHolesGW", type: "curves.linear", output: false, curve: "@northHoleGWBase", count: 4, offset: ["=-flankPitch", 0], centered: false },
        { id: "northWinHolesGE", type: "curves.linear", output: false, curve: "@northHoleGEBase", count: 4, offset: ["=flankPitch", 0], centered: false },

        { id: "northHoleSWBase", type: "curve.transform", output: false, curve: "@holeS", offset: ["=-(porticoW / 2 + 0.6 + 0.5 * flankPitch)", "=y1 + shS + whS / 2"] },
        { id: "northHoleSEBase", type: "curve.transform", output: false, curve: "@holeS", offset: ["=porticoW / 2 + 0.6 + 0.5 * flankPitch", "=y1 + shS + whS / 2"] },
        { id: "northHoleSCBase", type: "curve.transform", output: false, curve: "@holeS", offset: ["=-porticoW * 0.28", "=y1 + shS + whS / 2"] },
        { id: "northWinHolesSW", type: "curves.linear", output: false, when: "=showS", curve: "@northHoleSWBase", count: 4, offset: ["=-flankPitch", 0], centered: false },
        { id: "northWinHolesSE", type: "curves.linear", output: false, when: "=showS", curve: "@northHoleSEBase", count: 4, offset: ["=flankPitch", 0], centered: false },
        { id: "northWinHolesSC", type: "curves.linear", output: false, when: "=showS", curve: "@northHoleSCBase", count: 2, offset: ["=porticoW * 0.56", 0], centered: false },
        {
            id: "northDoorHoleS",
            type: "curve.transform",
            output: false,
            when: "=showS",
            curve: "@holeNorthDoorSBase",
            offset: [0, "=y1 + extDoorH / 2"],
        },

        { id: "northHoleUWBase", type: "curve.transform", output: false, curve: "@holeU", offset: ["=-(porticoW / 2 + 0.6 + 0.5 * flankPitch)", "=y2 + shU + whU / 2"] },
        { id: "northHoleUEBase", type: "curve.transform", output: false, curve: "@holeU", offset: ["=porticoW / 2 + 0.6 + 0.5 * flankPitch", "=y2 + shU + whU / 2"] },
        { id: "northHoleUCBase", type: "curve.transform", output: false, curve: "@holeU", offset: [0, "=y2 + shU + whU / 2"] },
        { id: "northWinHolesUW", type: "curves.linear", output: false, when: "=showU", curve: "@northHoleUWBase", count: 4, offset: ["=-flankPitch", 0], centered: false },
        { id: "northWinHolesUE", type: "curves.linear", output: false, when: "=showU", curve: "@northHoleUEBase", count: 4, offset: ["=flankPitch", 0], centered: false },
        { id: "northWinHolesUC", type: "curves.linear", output: false, when: "=showU", curve: "@northHoleUCBase", count: 3, offset: ["=porticoW * 0.28", 0], centered: true },
        {
            id: "northWallExt",
            type: "mesh.extrude",
            outline: "@northWallOutline",
            holes: [
                "@northWinHolesGW", "@northWinHolesGE",
                "@northWinHolesSW", "@northWinHolesSE", "@northWinHolesSC",
                "@northDoorHoleS",
                "@northWinHolesUW", "@northWinHolesUE", "@northWinHolesUC",
            ],
            height: "=tw - lin",
            rotate: [-90, 0, 0],
            at: [0, 0, "=D2"],
            region: "exterior",
        },
        {
            id: "northWallInt",
            type: "mesh.extrude",
            outline: "@northWallOutline",
            holes: [
                "@northWinHolesGW", "@northWinHolesGE",
                "@northWinHolesSW", "@northWinHolesSE", "@northWinHolesSC",
                "@northDoorHoleS",
                "@northWinHolesUW", "@northWinHolesUE", "@northWinHolesUC",
            ],
            height: "=lin",
            rotate: [-90, 0, 0],
            at: [0, 0, "=D2 - tw + lin"],
            region: "interior",
        },

        // --- South Wall (-Z): Flank walls left and right of the South Bow (-bowR .. +bowR) ---
        // Left South flank (-W2 .. -bowR) and Right South flank (+bowR .. +W2)
        {
            id: "southFlankOutlineL",
            type: "curve.points",
            output: false,
            points: rectPts("-W2", "y0", "-bowR", "yTopShown"),
        },
        {
            id: "southFlankOutlineR",
            type: "curve.points",
            output: false,
            points: rectPts("bowR", "y0", "W2", "yTopShown"),
        },
        { id: "southHolesGL", type: "curves.linear", output: false, curve: "@northHoleGWBase", count: 4, offset: ["=-flankPitch", 0], centered: false },
        { id: "southHolesSL", type: "curves.linear", output: false, when: "=showS", curve: "@northHoleSWBase", count: 4, offset: ["=-flankPitch", 0], centered: false },
        { id: "southHolesUL", type: "curves.linear", output: false, when: "=showU", curve: "@northHoleUWBase", count: 4, offset: ["=-flankPitch", 0], centered: false },
        { id: "southHolesGR", type: "curves.linear", output: false, curve: "@northHoleGEBase", count: 4, offset: ["=flankPitch", 0], centered: false },
        { id: "southHolesSR", type: "curves.linear", output: false, when: "=showS", curve: "@northHoleSEBase", count: 4, offset: ["=flankPitch", 0], centered: false },
        { id: "southHolesUR", type: "curves.linear", output: false, when: "=showU", curve: "@northHoleUEBase", count: 4, offset: ["=flankPitch", 0], centered: false },
        {
            id: "southWallExtL",
            type: "mesh.extrude",
            outline: "@southFlankOutlineL",
            holes: ["@southHolesGL", "@southHolesSL", "@southHolesUL"],
            height: "=tw - lin",
            rotate: [-90, 0, 0],
            at: [0, 0, "=-D2 + tw - lin"],
            region: "exterior",
        },
        {
            id: "southWallIntL",
            type: "mesh.extrude",
            outline: "@southFlankOutlineL",
            holes: ["@southHolesGL", "@southHolesSL", "@southHolesUL"],
            height: "=lin",
            rotate: [-90, 0, 0],
            at: [0, 0, "=-D2 + tw"],
            region: "interior",
        },
        {
            id: "southWallExtR",
            type: "mesh.extrude",
            outline: "@southFlankOutlineR",
            holes: ["@southHolesGR", "@southHolesSR", "@southHolesUR"],
            height: "=tw - lin",
            rotate: [-90, 0, 0],
            at: [0, 0, "=-D2 + tw - lin"],
            region: "exterior",
        },
        {
            id: "southWallIntR",
            type: "mesh.extrude",
            outline: "@southFlankOutlineR",
            holes: ["@southHolesGR", "@southHolesSR", "@southHolesUR"],
            height: "=lin",
            rotate: [-90, 0, 0],
            at: [0, 0, "=-D2 + tw"],
            region: "interior",
        },

        // --- South Bow Curved Wall (faceted 12-segment arc with 3 real window openings per floor!) ---
        // Segments 2, 5, 8 (of 0..10) are window bays; piers fill the rest.
        {
            id: "bowWallPiers",
            type: "mesh.box",
            repeat: 11,
            keep: "=(index % 3) != 2",
            size: ["=bowR * 0.3", "=yTopShown - y0", "=tw"],
            rotate: [0, "=(index - 5) * 14.5", 0],
            at: [
                "=bowR * sin(rad((index - 5) * 14.5))",
                "=(y0 + yTopShown) / 2",
                "=-D2 - bowR * cos(rad((index - 5) * 14.5)) * 0.85",
            ],
            region: "exterior",
        },
        // Spandrels above and below the 3 bow windows on each floor
        {
            id: "bowWindowBaysG",
            type: "mesh.box",
            repeat: 3,
            size: ["=bowR * 0.3", "=shG", "=tw"],
            rotate: [0, "=(index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y0 + shG / 2",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
            region: "exterior",
        },
        {
            id: "bowWindowBaysGTop",
            type: "mesh.box",
            repeat: 3,
            size: ["=bowR * 0.3", "=groundHeight - shG - whG", "=tw"],
            rotate: [0, "=(index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y0 + shG + whG + (groundHeight - shG - whG) / 2",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
            region: "exterior",
        },
        {
            id: "bowWindowBaysSBot",
            type: "mesh.box",
            when: "=showS",
            repeat: 3,
            size: ["=bowR * 0.3", "=shS", "=tw"],
            rotate: [0, "=(index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y1 + shS / 2",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
            region: "exterior",
        },
        {
            id: "bowWindowBaysSTop",
            type: "mesh.box",
            when: "=showS",
            repeat: 3,
            size: ["=bowR * 0.3", "=stateHeight - shS - whS", "=tw"],
            rotate: [0, "=(index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y1 + shS + whS + (stateHeight - shS - whS) / 2",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
            region: "exterior",
        },
        {
            id: "bowWindowBaysUBot",
            type: "mesh.box",
            when: "=showU",
            repeat: 3,
            size: ["=bowR * 0.3", "=shU", "=tw"],
            rotate: [0, "=(index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y2 + shU / 2",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
            region: "exterior",
        },
        {
            id: "bowWindowBaysUTop",
            type: "mesh.box",
            when: "=showU",
            repeat: 3,
            size: ["=bowR * 0.3", "=secondHeight - shU - whU", "=tw"],
            rotate: [0, "=(index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y2 + shU + whU + (secondHeight - shU - whU) / 2",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
            region: "exterior",
        },

        // --- East (+X) and West (-X) End Walls: 5 bays each ---
        {
            id: "sideWallOutline",
            type: "curve.points",
            output: false,
            points: rectPts("-(D2 - tw)", "y0", "D2 - tw", "yTopShown"),
        },
        { id: "sideHoleGBase", type: "curve.transform", output: false, curve: "@holeG", offset: [0, "=y0 + shG + whG / 2"] },
        { id: "sideHoleSBase", type: "curve.transform", output: false, curve: "@holeS", offset: [0, "=y1 + shS + whS / 2"] },
        { id: "sideHoleUBase", type: "curve.transform", output: false, curve: "@holeU", offset: [0, "=y2 + shU + whU / 2"] },
        { id: "sideHolesG", type: "curves.linear", output: false, curve: "@sideHoleGBase", count: 5, offset: ["=sidePitch", 0], centered: true },
        { id: "sideHolesS", type: "curves.linear", output: false, when: "=showS", curve: "@sideHoleSBase", count: 5, offset: ["=sidePitch", 0], centered: true },
        { id: "sideHolesU", type: "curves.linear", output: false, when: "=showU", curve: "@sideHoleUBase", count: 5, offset: ["=sidePitch", 0], centered: true },
        {
            id: "westWallExt",
            type: "mesh.extrude",
            outline: "@sideWallOutline",
            holes: ["@sideHolesG", "@sideHolesS", "@sideHolesU"],
            height: "=tw - lin",
            rotate: [-90, -90, 0],
            at: ["=-W2", 0, 0],
            region: "exterior",
        },
        {
            id: "westWallInt",
            type: "mesh.extrude",
            outline: "@sideWallOutline",
            holes: ["@sideHolesG", "@sideHolesS", "@sideHolesU"],
            height: "=lin",
            rotate: [-90, -90, 0],
            at: ["=-W2 + tw - lin", 0, 0],
            region: "interior",
        },
        {
            id: "eastWallExt",
            type: "mesh.extrude",
            outline: "@sideWallOutline",
            holes: ["@sideHolesG", "@sideHolesS", "@sideHolesU"],
            height: "=tw - lin",
            rotate: [-90, -90, 0],
            at: ["=W2 - tw + lin", 0, 0],
            region: "exterior",
        },
        {
            id: "eastWallInt",
            type: "mesh.extrude",
            outline: "@sideWallOutline",
            holes: ["@sideHolesG", "@sideHolesS", "@sideHolesU"],
            height: "=lin",
            rotate: [-90, -90, 0],
            at: ["=W2 - tw", 0, 0],
            region: "interior",
        },

        // =====================================================================
        // 4. WINDOW INSTANCES (North, South, East, West)
        // =====================================================================
        // North Ground
        {
            id: "winNorthG",
            type: "geo.transform",
            repeat: 8,
            mesh: "@winGUnit",
            at: [
                "=index < 4 ? -(porticoW / 2 + 0.6 + (index + 0.5) * flankPitch) : (porticoW / 2 + 0.6 + (index - 4 + 0.5) * flankPitch)",
                "=y0 + shG",
                "=D2 - tw * 0.35",
            ],
        },
        // North State
        {
            id: "winNorthS",
            type: "geo.transform",
            when: "=showS",
            repeat: 10,
            mesh: "@winSUnit",
            at: [
                "=index < 4 ? -(porticoW / 2 + 0.6 + (index + 0.5) * flankPitch) : index < 8 ? (porticoW / 2 + 0.6 + (index - 4 + 0.5) * flankPitch) : (index == 8 ? -porticoW * 0.28 : porticoW * 0.28)",
                "=y1 + shS",
                "=D2 - tw * 0.35",
            ],
        },
        // North Second
        {
            id: "winNorthU",
            type: "geo.transform",
            when: "=showU",
            repeat: 11,
            mesh: "@winUUnit",
            at: [
                "=index < 4 ? -(porticoW / 2 + 0.6 + (index + 0.5) * flankPitch) : index < 8 ? (porticoW / 2 + 0.6 + (index - 4 + 0.5) * flankPitch) : (index - 9) * porticoW * 0.28",
                "=y2 + shU",
                "=D2 - tw * 0.35",
            ],
        },
        // South Flank Ground
        {
            id: "winSouthG",
            type: "geo.transform",
            repeat: 8,
            mesh: "@winGUnit",
            rotate: [0, 180, 0],
            at: [
                "=index < 4 ? -(porticoW / 2 + 0.6 + (index + 0.5) * flankPitch) : (porticoW / 2 + 0.6 + (index - 4 + 0.5) * flankPitch)",
                "=y0 + shG",
                "=-D2 + tw * 0.35",
            ],
        },
        // South Flank State
        {
            id: "winSouthS",
            type: "geo.transform",
            when: "=showS",
            repeat: 8,
            mesh: "@winSUnit",
            rotate: [0, 180, 0],
            at: [
                "=index < 4 ? -(porticoW / 2 + 0.6 + (index + 0.5) * flankPitch) : (porticoW / 2 + 0.6 + (index - 4 + 0.5) * flankPitch)",
                "=y1 + shS",
                "=-D2 + tw * 0.35",
            ],
        },
        // South Flank Second
        {
            id: "winSouthU",
            type: "geo.transform",
            when: "=showU",
            repeat: 8,
            mesh: "@winUUnit",
            rotate: [0, 180, 0],
            at: [
                "=index < 4 ? -(porticoW / 2 + 0.6 + (index + 0.5) * flankPitch) : (porticoW / 2 + 0.6 + (index - 4 + 0.5) * flankPitch)",
                "=y2 + shU",
                "=-D2 + tw * 0.35",
            ],
        },
        // South Bow Windows (3 bays at -43.5, 0, +43.5 deg)
        {
            id: "winBowG",
            type: "geo.transform",
            repeat: 3,
            mesh: "@winGUnit",
            rotate: [0, "=180 - (index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y0 + shG",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
        },
        {
            id: "winBowS",
            type: "geo.transform",
            when: "=showS",
            repeat: 3,
            mesh: "@winSUnit",
            rotate: [0, "=180 - (index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y1 + shS",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
        },
        {
            id: "winBowU",
            type: "geo.transform",
            when: "=showU",
            repeat: 3,
            mesh: "@winUUnit",
            rotate: [0, "=180 - (index - 1) * 43.5", 0],
            at: [
                "=bowR * sin(rad((index - 1) * 43.5))",
                "=y2 + shU",
                "=-D2 - bowR * cos(rad((index - 1) * 43.5)) * 0.85",
            ],
        },
        // East & West Ground
        {
            id: "winSideG",
            type: "geo.transform",
            repeat: 10,
            mesh: "@winGUnit",
            rotate: [0, "=index < 5 ? 90 : -90", 0],
            at: [
                "=index < 5 ? W2 - tw * 0.35 : -W2 + tw * 0.35",
                "=y0 + shG",
                "=-(D2 - tw - 0.6) + ((index % 5) + 0.5) * sidePitch",
            ],
        },
        // East & West State
        {
            id: "winSideS",
            type: "geo.transform",
            when: "=showS",
            repeat: 10,
            mesh: "@winSUnit",
            rotate: [0, "=index < 5 ? 90 : -90", 0],
            at: [
                "=index < 5 ? W2 - tw * 0.35 : -W2 + tw * 0.35",
                "=y1 + shS",
                "=-(D2 - tw - 0.6) + ((index % 5) + 0.5) * sidePitch",
            ],
        },
        // East & West Second
        {
            id: "winSideU",
            type: "geo.transform",
            when: "=showU",
            repeat: 10,
            mesh: "@winUUnit",
            rotate: [0, "=index < 5 ? 90 : -90", 0],
            at: [
                "=index < 5 ? W2 - tw * 0.35 : -W2 + tw * 0.35",
                "=y2 + shU",
                "=-(D2 - tw - 0.6) + ((index % 5) + 0.5) * sidePitch",
            ],
        },

        // =====================================================================
        // 5. INTERIOR PARTITIONS, DOORWAYS & GRAND STAIRCASE
        // =====================================================================
        // Cross Hall North & South Partition Walls (running along X from xW to xE)
        {
            id: "crossWallOutline",
            type: "curve.points",
            output: false,
            points: [
                ["=xW", "=y0"],
                ["=xE", "=y0"],
                ["=xE", "=yTopShown"],
                ["=xW", "=yTopShown"],
            ],
        },
        // Three doorways per storey on each Cross Hall wall: Family/Red, Entrance/Blue, Stair/Green
        { id: "crossDoorHoleG1", type: "curve.transform", output: false, curve: "@holeIntDoor", offset: ["=(xW + xCL) / 2", "=y0 + intDoorH / 2"] },
        { id: "crossDoorHoleG2", type: "curve.transform", output: false, curve: "@holeIntDoor", offset: [0, "=y0 + intDoorH / 2"] },
        { id: "crossDoorHoleG3", type: "curve.transform", output: false, curve: "@holeIntDoor", offset: ["=(xCR + xE) / 2", "=y0 + intDoorH / 2"] },
        { id: "crossDoorHoleS1", type: "curve.transform", output: false, when: "=showS", curve: "@holeIntDoor", offset: ["=(xW + xCL) / 2", "=y1 + intDoorH / 2"] },
        { id: "crossDoorHoleS2", type: "curve.transform", output: false, when: "=showS", curve: "@holeIntDoor", offset: [0, "=y1 + intDoorH / 2"] },
        { id: "crossDoorHoleS3", type: "curve.transform", output: false, when: "=showS", curve: "@holeIntDoor", offset: ["=(xCR + xE) / 2", "=y1 + intDoorH / 2"] },
        { id: "crossDoorHoleU1", type: "curve.transform", output: false, when: "=showU", curve: "@holeIntDoor", offset: ["=(xW + xCL) / 2", "=y2 + intDoorH / 2"] },
        { id: "crossDoorHoleU2", type: "curve.transform", output: false, when: "=showU", curve: "@holeIntDoor", offset: [0, "=y2 + intDoorH / 2"] },
        { id: "crossDoorHoleU3", type: "curve.transform", output: false, when: "=showU", curve: "@holeIntDoor", offset: ["=(xCR + xE) / 2", "=y2 + intDoorH / 2"] },
        {
            id: "crossWallNorth",
            type: "mesh.extrude",
            outline: "@crossWallOutline",
            holes: [
                "@crossDoorHoleG1", "@crossDoorHoleG2", "@crossDoorHoleG3",
                "@crossDoorHoleS1", "@crossDoorHoleS2", "@crossDoorHoleS3",
                "@crossDoorHoleU1", "@crossDoorHoleU2", "@crossDoorHoleU3",
            ],
            height: "=pt",
            rotate: [-90, 0, 0],
            at: [0, 0, "=zCN + pt / 2"],
            region: "interior",
        },
        {
            id: "crossWallSouth",
            type: "mesh.extrude",
            outline: "@crossWallOutline",
            holes: [
                "@crossDoorHoleG1", "@crossDoorHoleG2", "@crossDoorHoleG3",
                "@crossDoorHoleS1", "@crossDoorHoleS2", "@crossDoorHoleS3",
                "@crossDoorHoleU1", "@crossDoorHoleU2", "@crossDoorHoleU3",
            ],
            height: "=pt",
            rotate: [-90, 0, 0],
            at: [0, 0, "=zCS + pt / 2"],
            region: "interior",
        },

        // End Room Partitions (East Room wall at x = xE, State Dining Room wall at x = xW)
        {
            id: "endRoomWallOutline",
            type: "curve.points",
            output: false,
            points: rectPts("zi0", "y0", "zi1", "yTopShown"),
        },
        // 3 doorways per floor into East Room & State Dining Room: South room, Cross Hall, North room
        { id: "endDoorHoleG1", type: "curve.transform", output: false, curve: "@holeIntDoor", offset: ["=(zi0 + zCS) / 2", "=y0 + intDoorH / 2"] },
        { id: "endDoorHoleG2", type: "curve.transform", output: false, curve: "@holeIntDoor", offset: [0, "=y0 + intDoorH / 2"] },
        { id: "endDoorHoleG3", type: "curve.transform", output: false, curve: "@holeIntDoor", offset: ["=(zCN + zi1) / 2", "=y0 + intDoorH / 2"] },
        { id: "endDoorHoleS1", type: "curve.transform", output: false, when: "=showS", curve: "@holeIntDoor", offset: ["=(zi0 + zCS) / 2", "=y1 + intDoorH / 2"] },
        { id: "endDoorHoleS2", type: "curve.transform", output: false, when: "=showS", curve: "@holeIntDoor", offset: [0, "=y1 + intDoorH / 2"] },
        { id: "endDoorHoleS3", type: "curve.transform", output: false, when: "=showS", curve: "@holeIntDoor", offset: ["=(zCN + zi1) / 2", "=y1 + intDoorH / 2"] },
        { id: "endDoorHoleU1", type: "curve.transform", output: false, when: "=showU", curve: "@holeIntDoor", offset: ["=(zi0 + zCS) / 2", "=y2 + intDoorH / 2"] },
        { id: "endDoorHoleU2", type: "curve.transform", output: false, when: "=showU", curve: "@holeIntDoor", offset: [0, "=y2 + intDoorH / 2"] },
        { id: "endDoorHoleU3", type: "curve.transform", output: false, when: "=showU", curve: "@holeIntDoor", offset: ["=(zCN + zi1) / 2", "=y2 + intDoorH / 2"] },
        {
            id: "westRoomWall",
            type: "mesh.extrude",
            outline: "@endRoomWallOutline",
            holes: [
                "@endDoorHoleG1", "@endDoorHoleG2", "@endDoorHoleG3",
                "@endDoorHoleS1", "@endDoorHoleS2", "@endDoorHoleS3",
                "@endDoorHoleU1", "@endDoorHoleU2", "@endDoorHoleU3",
            ],
            height: "=pt",
            rotate: [-90, -90, 0],
            at: ["=xW - pt / 2", 0, 0],
            region: "interior",
        },
        {
            id: "eastRoomWall",
            type: "mesh.extrude",
            outline: "@endRoomWallOutline",
            holes: [
                "@endDoorHoleG1", "@endDoorHoleG2", "@endDoorHoleG3",
                "@endDoorHoleS1", "@endDoorHoleS2", "@endDoorHoleS3",
                "@endDoorHoleU1", "@endDoorHoleU2", "@endDoorHoleU3",
            ],
            height: "=pt",
            rotate: [-90, -90, 0],
            at: ["=xE - pt / 2", 0, 0],
            region: "interior",
        },

        // Center Hall / Blue Room flanking partitions (at x = xCL and x = xCR, North & South zones)
        {
            id: "centerWingOutlineN",
            type: "curve.points",
            output: false,
            points: rectPts("zCN + pt / 2", "y0", "zi1", "yTopShown"),
        },
        {
            id: "centerWingOutlineS",
            type: "curve.points",
            output: false,
            points: rectPts("zi0", "y0", "zCS - pt / 2", "yTopShown"),
        },
        {
            id: "wingDoorHolesGN",
            type: "curve.transform",
            output: false,
            curve: "@holeIntDoor",
            offset: ["=(zCN + zi1) / 2", "=y0 + intDoorH / 2"],
        },
        {
            id: "wingDoorHolesSN",
            type: "curve.transform",
            output: false,
            when: "=showS",
            curve: "@holeIntDoor",
            offset: ["=(zCN + zi1) / 2", "=y1 + intDoorH / 2"],
        },
        {
            id: "wingDoorHolesUN",
            type: "curve.transform",
            output: false,
            when: "=showU",
            curve: "@holeIntDoor",
            offset: ["=(zCN + zi1) / 2", "=y2 + intDoorH / 2"],
        },
        {
            id: "wingDoorHolesGS",
            type: "curve.transform",
            output: false,
            curve: "@holeIntDoor",
            offset: ["=(zi0 + zCS) / 2", "=y0 + intDoorH / 2"],
        },
        {
            id: "wingDoorHolesSS",
            type: "curve.transform",
            output: false,
            when: "=showS",
            curve: "@holeIntDoor",
            offset: ["=(zi0 + zCS) / 2", "=y1 + intDoorH / 2"],
        },
        {
            id: "wingDoorHolesUS",
            type: "curve.transform",
            output: false,
            when: "=showU",
            curve: "@holeIntDoor",
            offset: ["=(zi0 + zCS) / 2", "=y2 + intDoorH / 2"],
        },
        {
            id: "centerWallNL",
            type: "mesh.extrude",
            outline: "@centerWingOutlineN",
            holes: ["@wingDoorHolesGN", "@wingDoorHolesSN", "@wingDoorHolesUN"],
            height: "=pt",
            rotate: [-90, -90, 0],
            at: ["=xCL - pt / 2", 0, 0],
            region: "interior",
        },
        {
            id: "centerWallNR",
            type: "mesh.extrude",
            outline: "@centerWingOutlineN",
            holes: ["@wingDoorHolesGN", "@wingDoorHolesSN", "@wingDoorHolesUN"],
            height: "=pt",
            rotate: [-90, -90, 0],
            at: ["=xCR - pt / 2", 0, 0],
            region: "interior",
        },
        {
            id: "centerWallSL",
            type: "mesh.extrude",
            outline: "@centerWingOutlineS",
            holes: ["@wingDoorHolesGS", "@wingDoorHolesSS", "@wingDoorHolesUS"],
            height: "=pt",
            rotate: [-90, -90, 0],
            at: ["=xCL - pt / 2", 0, 0],
            region: "interior",
        },
        {
            id: "centerWallSR",
            type: "mesh.extrude",
            outline: "@centerWingOutlineS",
            holes: ["@wingDoorHolesGS", "@wingDoorHolesSS", "@wingDoorHolesUS"],
            height: "=pt",
            rotate: [-90, -90, 0],
            at: ["=xCR - pt / 2", 0, 0],
            region: "interior",
        },

        // Grand Entry Double Doors (State Floor North Entrance at z = D2 - tw/2)
        {
            id: "entryDoorLeaf",
            type: "mesh.box",
            when: "=showS",
            repeat: 2,
            size: ["=extDoorW / 2 - 0.04", "=extDoorH - 0.8", 0.07],
            radius: 0.01,
            rotate: [0, "=index == 0 ? openDoors : -openDoors", 0],
            at: [
                "=index == 0 ? -extDoorW / 2 + (extDoorW / 4) * cos(rad(openDoors)) : extDoorW / 2 - (extDoorW / 4) * cos(rad(openDoors))",
                "=y1 + (extDoorH - 0.8) / 2",
                "=D2 - tw / 2 - (extDoorW / 4) * sin(rad(openDoors))",
            ],
            region: "door",
        },
        // Cross Hall Column Screen (iconic Ionic columns between Entrance Hall & Cross Hall)
        {
            id: "hallScreenCols",
            type: "mesh.cylinder",
            when: "=showS",
            repeat: 4,
            radius: 0.2,
            height: "=stateHeight - st - 0.3",
            segments: 16,
            at: ["=xCL + (index + 0.5) * centerW / 4", "=y1", "=zCN"],
            region: "trim",
        },

        // Grand Staircase (Ground -> State -> Second)
        {
            id: "stairStepsGtoS",
            type: "mesh.box",
            when: "=showS",
            repeat: 16,
            size: ["=stairW", 0.16, 0.34],
            radius: 0.01,
            at: [
                "=stairX0 + stairW / 2",
                "=y0 + (index + 0.5) * (groundHeight / 16)",
                "=stairZ0 + (index + 0.5) * ((stairZ1 - stairZ0) / 16)",
            ],
            region: "stair",
        },
        {
            id: "stairStepsStoU",
            type: "mesh.box",
            when: "=showU",
            repeat: 18,
            size: ["=stairW", 0.16, 0.34],
            radius: 0.01,
            at: [
                "=stairX1 - stairW / 2",
                "=y1 + (index + 0.5) * (stateHeight / 18)",
                "=stairZ1 - (index + 0.5) * ((stairZ1 - stairZ0) / 18)",
            ],
            region: "stair",
        },

        // =====================================================================
        // 6. NORTH PORTICO (+Z FRONT)
        // =====================================================================
        // Reusable Classical Column (plinth + tapered shaft + capital)
        { id: "colBase", type: "mesh.box", output: false, size: [0.85, 0.28, 0.85], radius: 0.02, at: [0, 0.14, 0], region: "trim" },
        { id: "colShaft", type: "mesh.cone", output: false, bottomRadius: 0.34, topRadius: 0.28, height: "=npColH - 0.65", segments: 24, at: [0, 0.28, 0], region: "trim" },
        { id: "colCap", type: "mesh.box", output: false, size: [0.92, 0.37, 0.92], radius: 0.03, at: [0, "=npColH - 0.185", 0], region: "trim" },
        { id: "colUnit", type: "geo.join", output: false, meshes: ["@colBase", "@colShaft", "@colCap"] },

        // North Portico Raised Terrace / Podium (at State Floor y1, with arched carriage pass-through underneath)
        {
            id: "northTerrace",
            type: "mesh.box",
            when: "=northPortico",
            size: ["=npW", "=y1", "=northDepth"],
            radius: 0.03,
            at: [0, "=y1 / 2", "=D2 + northDepth / 2"],
            region: "plinth",
        },
        // North Portico Front Steps
        {
            id: "northSteps",
            type: "mesh.box",
            when: "=northPortico",
            repeat: 12,
            size: ["=npW * 0.62", "=y1 / 12", "=0.42 + (11 - index) * 0.38"],
            radius: 0.01,
            at: [0, "=(index + 0.5) * (y1 / 12)", "=npZFront + (0.42 + (11 - index) * 0.38) / 2"],
            region: "plinth",
        },
        // 4 Front Columns + 2 Return Columns
        {
            id: "northColsFront",
            type: "geo.transform",
            when: "=northPortico && showS",
            repeat: 4,
            mesh: "@colUnit",
            at: ["=-npW / 2 + 0.65 + index * (npW - 1.3) / 3", "=y1", "=npZFront - 0.65"],
        },
        {
            id: "northColsReturn",
            type: "geo.transform",
            when: "=northPortico && showS",
            repeat: 2,
            mesh: "@colUnit",
            at: ["=index == 0 ? -npW / 2 + 0.65 : npW / 2 - 0.65", "=y1", "=D2 + northDepth * 0.48"],
        },
        // Entablature & Triangular Pediment
        {
            id: "northEntab",
            type: "mesh.box",
            when: "=northPortico && showU",
            size: ["=npW + 0.45", 0.72, "=northDepth + 0.35"],
            radius: 0.02,
            at: [0, "=npEntabY + 0.36", "=D2 + northDepth / 2"],
            region: "trim",
        },
        {
            id: "northPedProfile",
            type: "curve.points",
            output: false,
            points: [
                ["=-(npW / 2 + 0.4)", 0],
                ["=npW / 2 + 0.4", 0],
                [0, "=npPedH"],
            ],
        },
        {
            id: "northPediment",
            type: "mesh.extrude",
            when: "=northPortico && showU",
            outline: "@northPedProfile",
            height: "=northDepth + 0.45",
            bevel: 0.03,
            bevelSegments: 2,
            rotate: [-90, 0, 0],
            at: [0, "=npEntabY + 0.72", "=npZFront + 0.25"],
            region: "trim",
        },

        // =====================================================================
        // 7. SOUTH PORTICO (-Z REAR) & TRUMAN BALCONY
        // =====================================================================
        {
            id: "southPodium",
            type: "mesh.cylinder",
            when: "=southPortico",
            radius: "=spR",
            height: "=y1",
            segments: 40,
            at: [0, 0, "=-D2"],
            region: "plinth",
        },
        // Twin curved/angled South Portico stairs descending to South Lawn (tucked cleanly into podium)
        {
            id: "southStairs",
            type: "mesh.box",
            when: "=southPortico",
            repeat: 20,
            size: [2.6, "=y1 / 10", 0.48],
            rotate: [0, "=index < 10 ? 32 : -32", 0],
            at: [
                "=index < 10 ? -(spR - 0.35) * 0.52 - (9 - (index % 10)) * 0.19 : (spR - 0.35) * 0.52 + (9 - (index % 10)) * 0.19",
                "=((index % 10) + 0.5) * (y1 / 10)",
                "=-D2 - (spR - 0.35) * 0.85 - (9 - (index % 10)) * 0.3",
            ],
            region: "plinth",
        },
        // 6 Semicircular South Portico Columns
        {
            id: "southCols",
            type: "geo.transform",
            when: "=southPortico && showS",
            repeat: 6,
            mesh: "@colUnit",
            at: [
                "=(spR - 0.55) * sin(rad(-65 + index * 26))",
                "=y1",
                "=-D2 - (spR - 0.55) * cos(rad(-65 + index * 26))",
            ],
        },
        // Semicircular Entablature & Truman Balcony
        {
            id: "southEntab",
            type: "mesh.cylinder",
            when: "=southPortico && showU",
            radius: "=spR + 0.25",
            height: 0.72,
            segments: 40,
            at: [0, "=y1 + spColH", "=-D2"],
            region: "trim",
        },
        {
            id: "trumanBalcony",
            type: "mesh.cylinder",
            when: "=southPortico && showU",
            radius: "=spR + 0.15",
            height: 0.22,
            segments: 40,
            at: [0, "=y2 - 0.11", "=-D2"],
            region: "trim",
        },
        // Truman Balcony Railing Posts
        {
            id: "trumanRailPosts",
            type: "mesh.box",
            when: "=southPortico && showU",
            repeat: 13,
            size: [0.08, 0.95, 0.08],
            at: [
                "=(spR - 0.15) * sin(rad(-72 + index * 12))",
                "=y2 + 0.58",
                "=-D2 - (spR - 0.15) * cos(rad(-72 + index * 12))",
            ],
            region: "metal",
        },

        // =====================================================================
        // 8. ARCHITECTURAL TRIM, QUOINS, CORNICE, BALUSTRADE, ROOF & FLAGPOLE
        // =====================================================================
        // Belt courses between floors (hollow perimeter bands)
        { id: "beltOuter", type: "curve.rect", output: false, width: "=width + 0.16", height: "=depth + 0.16" },
        { id: "beltInner", type: "curve.rect", output: false, width: "=width - 0.04", height: "=depth - 0.04" },
        {
            id: "beltCourse1",
            type: "mesh.extrude",
            when: "=showS",
            outline: "@beltOuter",
            holes: ["@beltInner"],
            height: 0.2,
            at: [0, "=y1 - 0.1", 0],
            region: "trim",
        },
        {
            id: "beltCourse2",
            type: "mesh.extrude",
            when: "=showU",
            outline: "@beltOuter",
            holes: ["@beltInner"],
            height: 0.2,
            at: [0, "=y2 - 0.1", 0],
            region: "trim",
        },
        // Corner Quoins (4 corners)
        {
            id: "cornerQuoins",
            type: "mesh.box",
            when: "=quoins",
            repeat: 40,
            size: [0.55, 0.42, 0.55],
            radius: 0.02,
            at: [
                "=index < 20 ? -W2 + 0.2 : W2 - 0.2",
                "=y0 + 0.35 + (index % 10) * ((yTopShown - y0 - 0.7) / 9)",
                "=(floor(index / 10) % 2) == 0 ? D2 - 0.2 : -D2 + 0.2",
            ],
            region: "trim",
        },
        // Main Cornice
        {
            id: "mainCornice",
            type: "mesh.box",
            when: "=roofShown",
            size: ["=width + 0.9", 0.48, "=depth + 0.9"],
            radius: 0.03,
            at: [0, "=yTop + 0.24", 0],
            region: "trim",
        },
        // Roof Balustrade (4 sides parapet)
        {
            id: "balustradeN",
            type: "mesh.box",
            when: "=roofShown && balustrade",
            size: ["=width + 0.3", "=balH", 0.24],
            radius: 0.02,
            at: [0, "=yTop + 0.48 + balH / 2", "=D2 + 0.12"],
            region: "trim",
        },
        {
            id: "balustradeS",
            type: "mesh.box",
            when: "=roofShown && balustrade",
            size: ["=width + 0.3", "=balH", 0.24],
            radius: 0.02,
            at: [0, "=yTop + 0.48 + balH / 2", "=-D2 - 0.12"],
            region: "trim",
        },
        {
            id: "balustradeW",
            type: "mesh.box",
            when: "=roofShown && balustrade",
            size: [0.24, "=balH", "=depth + 0.3"],
            radius: 0.02,
            at: ["=-W2 - 0.12", "=yTop + 0.48 + balH / 2", 0],
            region: "trim",
        },
        {
            id: "balustradeE",
            type: "mesh.box",
            when: "=roofShown && balustrade",
            size: [0.24, "=balH", "=depth + 0.3"],
            radius: 0.02,
            at: ["=W2 + 0.12", "=yTop + 0.48 + balH / 2", 0],
            region: "trim",
        },
        // Hipped Roof (Loft from eave rectangle to ridge rectangle)
        {
            id: "roofEaveCurve",
            type: "curve.rect",
            output: false,
            width: "=width - 0.2",
            height: "=depth - 0.2",
        },
        {
            id: "roofRidgeCurve",
            type: "curve.rect",
            output: false,
            width: "=max(1.2, width - depth + 0.5)",
            height: 0.6,
        },
        {
            id: "hipRoof",
            type: "mesh.loft",
            when: "=roofShown",
            bottom: "@roofEaveCurve",
            top: "@roofRidgeCurve",
            height: "=roofH",
            at: [0, "=yTop + 0.48", 0],
            region: "roof",
        },
        // 4 Symmetrical Chimneys
        {
            id: "chimneyStacks",
            type: "mesh.box",
            when: "=roofShown && chimneys",
            repeat: 4,
            size: [1.3, "=roofH + 2.2", 1.1],
            radius: 0.02,
            at: [
                "=index < 2 ? -W2 * 0.42 : W2 * 0.42",
                "=yTop + (roofH + 2.2) / 2",
                "=(index % 2) == 0 ? D2 * 0.45 : -D2 * 0.45",
            ],
            region: "exterior",
        },
        // Central Roof Flagpole & Finial
        {
            id: "flagpoleMast",
            type: "mesh.cylinder",
            when: "=roofShown && flagpole",
            radius: 0.07,
            height: 8.5,
            segments: 12,
            at: [0, "=yTop + 0.48 + roofH - 0.2", 0],
            region: "trim",
        },
        {
            id: "flagpoleFinial",
            type: "mesh.sphere",
            when: "=roofShown && flagpole",
            radius: 0.16,
            segments: 12,
            at: [0, "=yTop + 0.48 + roofH + 8.35", 0],
            region: "gold",
        },
    ],
    limits: { maxSize: 70, minSize: 10, maxTriangles: 500000 },
};

export default whiteHouseDef;
