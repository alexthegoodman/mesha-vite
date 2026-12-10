import type { ObjectDef } from "../mesha_object";

// The Oval Office: the iconic elliptical West Wing office of the President of the United States.
//
// Orientation: +Z = North (fireplace & mantelpiece wall), -Z = South (three tall Rose Garden
// windows); centered on X = 0, resting on y = 0. Consistent with architecture.white_house.
//
// The elliptical wall is built from 72 angular segments (5 deg each) with `keep` dropping the
// segments occupied by the 3 South windows and 4 perimeter doorways, so every window and door
// is a real opening rather than a surface decal.

const N_SEG = 72;
const D_THETA = 360 / N_SEG;

// Angle convention: theta = 0 is +Z (North, fireplace), 90 is +X (East), 180 is -Z (South, windows), 270 is -X (West).
// Using wrapped angular distance: min(abs(a - b), 360 - abs(a - b)).
const angDist = (a: string, b: string) => `min(abs((${a}) - (${b})), 360 - abs((${a}) - (${b})))`;

const THETA = `(index * ${D_THETA})`;
const isSouthWin = `(${angDist(THETA, "180")} < winHalfDeg || ${angDist(THETA, "180 - winSpread")} < winHalfDeg || ${angDist(THETA, "180 + winSpread")} < winHalfDeg)`;
const isDoor = `(${angDist(THETA, "48")} < doorHalfDeg || ${angDist(THETA, "312")} < doorHalfDeg || ${angDist(THETA, "128")} < doorHalfDeg || ${angDist(THETA, "232")} < doorHalfDeg)`;

export const ovalOfficeDef: ObjectDef = {
    id: "architecture.oval_office",
    name: "Oval Office",
    category: "Architecture",
    tags: [
        "oval office", "white house", "west wing", "president", "elliptical", "office",
        "interior", "room", "fireplace", "neoclassical", "government",
    ],
    description: "The Oval Office: an elliptical neoclassical room with three tall South windows, four perimeter doors, North fireplace and mantelpiece, chair rail, crown cornice, and removable ceiling.",
    featured: ["width", "depth", "height", "openDoors", "roofVisible", "wallFinish", "floorFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "openings", label: "Windows & doors" },
        { id: "details", label: "Interior details" },
        { id: "view", label: "Inspect" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "width", label: "Width (E-W)", type: "number", default: 8.8, min: 6.5, max: 12.0, unit: "m", group: "size" },
        { id: "depth", label: "Length (N-S)", type: "number", default: 10.9, min: 8.0, max: 14.0, unit: "m", group: "size" },
        { id: "height", label: "Ceiling height", type: "number", default: 5.4, min: 4.0, max: 6.8, unit: "m", group: "size" },
        { id: "wall", label: "Wall thickness", type: "number", default: 0.38, min: 0.24, max: 0.55, unit: "m", group: "size" },
        { id: "plinth", label: "Plinth height", type: "number", default: 0.2, min: 0.08, max: 0.5, unit: "m", group: "size" },
        // --- Openings ---
        { id: "winSpread", label: "Window spacing", type: "number", default: 26, min: 20, max: 32, unit: "deg", group: "openings" },
        { id: "winHeight", label: "Window height", type: "number", default: 3.6, min: 2.4, max: "=height - 1.1", unit: "m", group: "openings" },
        { id: "sillHeight", label: "Sill height", type: "number", default: 0.45, min: 0.15, max: 0.9, unit: "m", group: "openings" },
        { id: "doorHeight", label: "Door height", type: "number", default: 2.55, min: 2.1, max: "=height - 1.2", unit: "m", group: "openings" },
        { id: "openDoors", label: "Doors open", type: "number", default: 25, min: 0, max: 90, unit: "deg", group: "openings" },
        // --- Details ---
        { id: "fireplace", label: "North fireplace", type: "bool", default: true, group: "details" },
        { id: "moldings", label: "Chair rail & cornice", type: "bool", default: true, group: "details" },
        // --- Inspect ---
        { id: "roofVisible", label: "Show ceiling & roof", type: "bool", default: true, group: "view", variation: 0, description: "Hide the ceiling to look inside and furnish the room." },
        // --- Materials ---
        { id: "extFinish", label: "Exterior wall", type: "material", default: "paint.white", materials: ["paint", "stone"], group: "materials" },
        { id: "wallFinish", label: "Interior wall", type: "material", default: "paint.cream", materials: ["paint", "wood"], group: "materials" },
        { id: "trimFinish", label: "Trim & mantelpiece", type: "material", default: "paint.white", materials: ["paint", "stone.marble", "wood"], group: "materials" },
        { id: "floorFinish", label: "Floor", type: "material", default: "wood.oak", materials: ["wood", "stone"], group: "materials" },
        { id: "doorFinish", label: "Doors", type: "material", default: "paint.white", materials: ["paint", "wood"], group: "materials" },
        { id: "glass", label: "Window glass", type: "material", default: "glass.window", materials: ["glass"], group: "materials" },
        { id: "roofFinish", label: "Roof", type: "material", default: "roofing.slate", materials: ["roofing", "metal.copper", "metal.zinc"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 1909, group: "materials", variation: 0 },
    ],
    derived: {
        rx: "=width / 2",
        rz: "=depth / 2",
        rxi: "=rx - wall",
        rzi: "=rz - wall",
        rxm: "=rx - wall / 2",
        rzm: "=rz - wall / 2",
        y0: "=plinth",
        yTop: "=plinth + height",
        segW: "=max(rx, rz) * 0.115",
        winHalfDeg: 6.5,
        doorHalfDeg: 6.0,
    },
    rules: [
        { check: "=sillHeight + winHeight <= height - 0.55", message: "Windows are too tall for the ceiling height." },
        { check: "=doorHeight <= height - 0.65", message: "Doors are too tall for the ceiling height." },
    ],
    regions: {
        exterior: { label: "Exterior wall", material: "=extFinish" },
        interior: { label: "Interior wall", material: "=wallFinish" },
        trim: { label: "Trim & mantel", material: "=trimFinish" },
        floor: { label: "Floor", material: "=floorFinish" },
        door: { label: "Doors", material: "=doorFinish" },
        glass: { label: "Window glass", material: "=glass" },
        roof: { label: "Roof", material: "=roofFinish" },
        hearth: { label: "Hearth & firebox", material: "stone.slate" },
        gold: { label: "Seal & hardware", material: "metal.gold" },
    },
    presets: [
        { name: "Furnishing Cutaway", values: { roofVisible: false, openDoors: 45 } },
        { name: "Closed Formal", values: { roofVisible: true, openDoors: 0 } },
        { name: "Marble Mantel & Walnut", values: { trimFinish: "stone.marble", floorFinish: "wood.walnut", doorFinish: "wood.walnut" } },
    ],
    nodes: [
        // =====================================================================
        // 1. PLINTH & ELLIPTICAL FLOOR
        // =====================================================================
        {
            id: "plinthCurve",
            type: "curve.ellipse",
            output: false,
            rx: "=rx + 0.12",
            ry: "=rz + 0.12",
            segments: 72,
        },
        {
            id: "plinthMesh",
            type: "mesh.extrude",
            outline: "@plinthCurve",
            height: "=plinth - 0.01",
            at: [0, 0, 0],
            region: "exterior",
        },
        {
            id: "floorCurve",
            type: "curve.ellipse",
            output: false,
            rx: "=rxi + 0.05",
            ry: "=rzi + 0.05",
            segments: 72,
        },
        {
            id: "floorMesh",
            type: "mesh.extrude",
            outline: "@floorCurve",
            height: 0.04,
            at: [0, "=y0 - 0.04", 0],
            region: "floor",
        },

        // =====================================================================
        // 2. SEGMENTED ELLIPTICAL WALLS WITH REAL WINDOW & DOOR OPENINGS
        // =====================================================================
        // Full-height solid pier segments (where there is neither window nor door)
        {
            id: "wallSolidExt",
            type: "mesh.box",
            repeat: N_SEG,
            keep: `=!(${isSouthWin}) && !(${isDoor})`,
            size: ["=segW", "=height", "=wall * 0.85"],
            rotate: [0, `=${THETA}`, 0],
            at: [
                `=rxm * sin(rad(${THETA}))`,
                "=y0 + height / 2",
                `=rzm * cos(rad(${THETA}))`,
            ],
            region: "exterior",
        },
        {
            id: "wallSolidInt",
            type: "mesh.box",
            repeat: N_SEG,
            keep: `=!(${isSouthWin}) && !(${isDoor})`,
            size: ["=segW * 0.96", "=height", "=wall * 0.2"],
            rotate: [0, `=${THETA}`, 0],
            at: [
                `=(rxi + wall * 0.1) * sin(rad(${THETA}))`,
                "=y0 + height / 2",
                `=(rzi + wall * 0.1) * cos(rad(${THETA}))`,
            ],
            region: "interior",
        },
        // Below-window spandrel segments
        {
            id: "winSpandrelBot",
            type: "mesh.box",
            repeat: N_SEG,
            keep: `=${isSouthWin}`,
            size: ["=segW", "=sillHeight", "=wall"],
            rotate: [0, `=${THETA}`, 0],
            at: [
                `=rxm * sin(rad(${THETA}))`,
                "=y0 + sillHeight / 2",
                `=rzm * cos(rad(${THETA}))`,
            ],
            region: "exterior",
        },
        // Above-window lintel segments
        {
            id: "winSpandrelTop",
            type: "mesh.box",
            repeat: N_SEG,
            keep: `=${isSouthWin}`,
            size: ["=segW", "=height - sillHeight - winHeight", "=wall"],
            rotate: [0, `=${THETA}`, 0],
            at: [
                `=rxm * sin(rad(${THETA}))`,
                "=y0 + sillHeight + winHeight + (height - sillHeight - winHeight) / 2",
                `=rzm * cos(rad(${THETA}))`,
            ],
            region: "exterior",
        },
        // Above-door lintel segments
        {
            id: "doorSpandrelTop",
            type: "mesh.box",
            repeat: N_SEG,
            keep: `=${isDoor}`,
            size: ["=segW", "=height - doorHeight", "=wall"],
            rotate: [0, `=${THETA}`, 0],
            at: [
                `=rxm * sin(rad(${THETA}))`,
                "=y0 + doorHeight + (height - doorHeight) / 2",
                `=rzm * cos(rad(${THETA}))`,
            ],
            region: "interior",
        },

        // =====================================================================
        // 3. THREE SOUTH WINDOWS (180 - winSpread, 180, 180 + winSpread)
        // =====================================================================
        { id: "winOuter", type: "curve.rect", output: false, width: 1.35, height: "=winHeight" },
        { id: "winInner", type: "curve.rect", output: false, width: 1.19, height: "=winHeight - 0.16" },
        {
            id: "winFrame",
            type: "mesh.extrude",
            output: false,
            outline: "@winOuter",
            holes: ["@winInner"],
            height: 0.14,
            bevel: 0.008,
            bevelSegments: 2,
            rotate: [-90, 0, 0],
            at: [0, "=winHeight / 2", 0.07],
            region: "trim",
        },
        {
            id: "winPane",
            type: "mesh.box",
            output: false,
            size: [1.19, "=winHeight - 0.16", 0.014],
            at: [0, "=winHeight / 2", 0],
            region: "glass",
        },
        {
            id: "winBarsV",
            type: "mesh.box",
            output: false,
            repeat: 2,
            size: [0.024, "=winHeight - 0.16", 0.032],
            at: ["=(index - 0.5) * 1.19 / 3", "=winHeight / 2", 0],
            region: "trim",
        },
        {
            id: "winBarsH",
            type: "mesh.box",
            output: false,
            repeat: 4,
            size: [1.19, 0.024, 0.032],
            at: [0, "=0.08 + (index + 1) * (winHeight - 0.16) / 5", 0],
            region: "trim",
        },
        {
            id: "winUnit",
            type: "geo.join",
            output: false,
            meshes: ["@winFrame", "@winPane", "@winBarsV", "@winBarsH"],
        },
        {
            id: "southWindows",
            type: "geo.transform",
            repeat: 3,
            mesh: "@winUnit",
            rotate: [0, "=180 + (index - 1) * winSpread", 0],
            at: [
                "=rxm * sin(rad(180 + (index - 1) * winSpread))",
                "=y0 + sillHeight",
                "=rzm * cos(rad(180 + (index - 1) * winSpread))",
            ],
        },

        // =====================================================================
        // 4. FOUR PERIMETER DOORS (48, 312, 128, 232 deg)
        // =====================================================================
        {
            id: "doorLeaves",
            type: "mesh.box",
            repeat: 4,
            size: [1.05, "=doorHeight - 0.06", 0.06],
            radius: 0.01,
            rotate: [0, "=(index == 0 ? 48 : index == 1 ? 312 : index == 2 ? 128 : 232) + openDoors", 0],
            at: [
                "=rxi * sin(rad(index == 0 ? 48 : index == 1 ? 312 : index == 2 ? 128 : 232)) - 0.525 * cos(rad(index == 0 ? 48 : index == 1 ? 312 : index == 2 ? 128 : 232)) + 0.525 * cos(rad((index == 0 ? 48 : index == 1 ? 312 : index == 2 ? 128 : 232) + openDoors))",
                "=y0 + (doorHeight - 0.06) / 2",
                "=rzi * cos(rad(index == 0 ? 48 : index == 1 ? 312 : index == 2 ? 128 : 232)) + 0.525 * sin(rad(index == 0 ? 48 : index == 1 ? 312 : index == 2 ? 128 : 232)) - 0.525 * sin(rad((index == 0 ? 48 : index == 1 ? 312 : index == 2 ? 128 : 232) + openDoors))",
            ],
            region: "door",
        },

        // =====================================================================
        // 5. NORTH FIREPLACE & MANTELPIECE (+Z WALL)
        // =====================================================================
        {
            id: "hearthSlab",
            type: "mesh.box",
            when: "=fireplace",
            size: [2.2, 0.08, 0.75],
            radius: 0.01,
            at: [0, "=y0 + 0.04", "=rzi - 0.25"],
            region: "hearth",
        },
        {
            id: "mantelSurround",
            type: "mesh.box",
            when: "=fireplace",
            size: [1.9, 1.45, 0.32],
            radius: 0.02,
            at: [0, "=y0 + 0.76", "=rzi - 0.08"],
            region: "trim",
        },
        {
            id: "fireboxRecess",
            type: "mesh.box",
            when: "=fireplace",
            size: [1.1, 0.98, 0.26],
            at: [0, "=y0 + 0.54", "=rzi - 0.14"],
            region: "hearth",
        },
        {
            id: "mantelShelf",
            type: "mesh.box",
            when: "=fireplace",
            size: [2.15, 0.12, 0.42],
            radius: 0.015,
            at: [0, "=y0 + 1.52", "=rzi - 0.1"],
            region: "trim",
        },

        // =====================================================================
        // 6. INTERIOR MOLDINGS (CHAIR RAIL & CORNICE) + CEILING / ROOF
        // =====================================================================
        {
            id: "chairRailRing",
            type: "curve.ellipse",
            output: false,
            rx: "=rxi + 0.02",
            ry: "=rzi + 0.02",
            segments: 72,
        },
        {
            id: "chairRailInner",
            type: "curve.ellipse",
            output: false,
            rx: "=rxi - 0.04",
            ry: "=rzi - 0.04",
            segments: 72,
        },
        {
            id: "corniceMesh",
            type: "mesh.extrude",
            when: "=moldings",
            outline: "@chairRailRing",
            holes: ["@chairRailInner"],
            height: 0.26,
            at: [0, "=yTop - 0.26", 0],
            region: "trim",
        },
        {
            id: "ceilingSlab",
            type: "mesh.extrude",
            when: "=roofVisible",
            outline: "@plinthCurve",
            height: 0.28,
            at: [0, "=yTop", 0],
            region: "roof",
        },
        {
            id: "ceilingMedallion",
            type: "mesh.cylinder",
            when: "=roofVisible",
            radius: 1.1,
            height: 0.08,
            segments: 32,
            at: [0, "=yTop - 0.08", 0],
            region: "trim",
        },
        {
            id: "ceilingSealAccent",
            type: "mesh.cylinder",
            when: "=roofVisible",
            radius: 0.45,
            height: 0.02,
            segments: 24,
            at: [0, "=yTop - 0.1", 0],
            region: "gold",
        },
    ],
    limits: { maxSize: 18, minSize: 4, maxTriangles: 250000 },
};

export default ovalOfficeDef;
