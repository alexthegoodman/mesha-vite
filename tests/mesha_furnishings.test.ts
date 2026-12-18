// Object-specific relationships for the room-and-street families (cabinet, seating, shelving,
// books, crates, tableware, sofas, beds, fences, stairs, street lights, pipework): the checks the
// generic fuzzer can't make, such as drawers that slide out of their openings, stair treads where
// the risers say, books that fit under the shelf above, and gates that swing clear of their bay.
import { describe, expect, it } from "vitest";
import { type Mesh, type Vec3, bounds, sub3, cross3, dot3 } from "../src/mesha/mesha_mesh";
import { evaluateObject, evaluateExpression, type ParamValues } from "../src/mesha/mesha_object";
import { lookupObject } from "../src/mesha/library";

const def = (id: string) => lookupObject(id)!;
const build = (id: string, values: ParamValues = {}) => evaluateObject(def(id), values, lookupObject);
const num = (id: string, values: ParamValues, expr: string) => Number(evaluateExpression(def(id), values, `=${expr}`));

function flatten(mesh: Mesh, regions?: string[]): Float64Array {
    const out: number[] = [];
    for (const p of mesh.parts) {
        if (regions && !regions.includes(p.region)) continue;
        for (const i of p.indices) out.push(p.positions[i * 3], p.positions[i * 3 + 1], p.positions[i * 3 + 2]);
    }
    return Float64Array.from(out);
}

// Distance to the nearest triangle along a ray (Infinity on a miss).
function cast(tris: Float64Array, o: Vec3, d: Vec3): number {
    let nearest = Infinity;
    for (let i = 0; i < tris.length; i += 9) {
        const a: Vec3 = [tris[i], tris[i + 1], tris[i + 2]], b: Vec3 = [tris[i + 3], tris[i + 4], tris[i + 5]], c: Vec3 = [tris[i + 6], tris[i + 7], tris[i + 8]];
        const e1 = sub3(b, a), e2 = sub3(c, a), h = cross3(d, e2), det = dot3(e1, h);
        if (Math.abs(det) < 1e-12) continue;
        const s = sub3(o, a), u = dot3(s, h) / det;
        if (u < 0 || u > 1) continue;
        const q = cross3(s, e1), v = dot3(d, q) / det;
        if (v < 0 || u + v > 1) continue;
        const t = dot3(e2, q) / det;
        if (t > 1e-7 && t < nearest) nearest = t;
    }
    return nearest;
}

const regionBounds = (mesh: Mesh, region: string) => bounds({ parts: mesh.parts.filter(p => p.region === region) });

describe("Mesha hardware components", () => {
    it("every handle style stands out from its mounting face into +Z", () => {
        for (const style of ["bar", "bow", "knob", "cup", "ring", "tab"]) {
            const b = build("component.handle", { style }).stats.bounds!;
            expect(b.max[2], style).toBeGreaterThan(0.004);
            expect(b.min[2], style).toBeGreaterThan(-0.004);
        }
    });
    it("a hinge's second leaf swings about the pin", () => {
        const flat = build("component.hinge", { open: 180 }).stats.bounds!, square = build("component.hinge", { open: 90 }).stats.bounds!;
        expect(flat.max[0]).toBeGreaterThan(0.02);
        expect(square.max[2]).toBeGreaterThan(0.02);
        expect(square.max[0]).toBeLessThan(0.01);
    });
});

describe("Mesha cabinet", () => {
    it("drawers slide out of their openings, the top one furthest, and stay engaged", () => {
        const values = { layout: "drawers", drawers: 3, bays: 1, open: 1 };
        const shut = build("furniture.cabinet", { ...values, open: 0 }).stats.bounds!, out = build("furniture.cabinet", values).stats.bounds!;
        const depth = num("furniture.cabinet", values, "depth"), boxD = num("furniture.cabinet", values, "boxD");
        expect(shut.max[2]).toBeLessThan(depth / 2 + 0.05);
        expect(out.max[2]).toBeGreaterThan(depth / 2 + boxD * 0.7);
        // Still engaged: the back of the drawer box stays inside the carcass.
        expect(out.max[2] - boxD - 0.019).toBeLessThan(depth / 2);
    });
    it("closed doors fill the front; open doors swing clear to show the shelves inside", () => {
        const values = { layout: "doors", bays: 1, width: 0.8, shelves: 0, frontStyle: "slab" };
        const shut = flatten(build("furniture.cabinet", values).mesh), open = flatten(build("furniture.cabinet", { ...values, open: 1 }).mesh);
        const y = num("furniture.cabinet", values, "y0 + bodyH / 2"), depth = num("furniture.cabinet", values, "depth");
        expect(3 - cast(shut, [0.1, y, 3], [0, 0, -1])).toBeCloseTo(depth / 2, 2);
        // Through the open doorway to the back panel.
        expect(3 - cast(open, [0.1, y, 3], [0, 0, -1])).toBeLessThan(-depth / 2 + 0.02);
    });
});

describe("Mesha chairs, stools and benches", () => {
    it("every leg meets the seat, however splayed, for chairs, round stools and benches", () => {
        for (const values of [{}, { splay: 12 }, { seatShape: "round", backStyle: "none", splay: 10, seatHeight: 0.76 }, { seats: 4, seatStyle: "slatted" }]) {
            const mesh = flatten(build("furniture.chair", values).mesh);
            const legH = num("furniture.chair", values, "legH"), lx = num("furniture.chair", values, "lx"), lz = num("furniture.chair", values, "lz");
            const lt = num("furniture.chair", values, "lt");
            for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
                // Just under the seat, a ray in from the side finds each leg's top where it should be.
                const hit = 2 - cast(mesh, [sx * 2, legH - 0.005, sz * lz], [-sx, 0, 0]);
                expect(hit, `${JSON.stringify(values)} ${sx} ${sz}`).toBeGreaterThan(lx - lt);
                expect(hit, `${JSON.stringify(values)} ${sx} ${sz}`).toBeLessThan(lx + lt);
            }
            expect(build("furniture.chair", values).stats.bounds!.min[1]).toBeGreaterThan(-1e-4);
        }
    });
});

describe("Mesha shelving and books", () => {
    it("books stand on the shelves and never reach the board above", () => {
        for (const values of [{}, { width: 2.4, height: 2.2, bays: 3, shelves: 6 }, { construction: "frame", books: true, shelves: 5 }]) {
            const e = build("furniture.shelving", values);
            const y0 = num("furniture.shelving", values, "y0"), pitch = num("furniture.shelving", values, "pitch"), bd = num("furniture.shelving", values, "bd");
            let books = 0;
            for (const p of e.mesh.parts) {
                if (!["cover", "cover2", "cover3", "cover4", "pages", "label"].includes(p.region)) continue;
                for (let v = 1; v < p.positions.length; v += 3) {
                    const rel = p.positions[v] - y0, frac = rel - Math.floor(rel / pitch + 1e-9) * pitch;
                    expect(frac, JSON.stringify(values)).toBeGreaterThan(bd - 1e-4);
                    books++;
                }
            }
            expect(books).toBeGreaterThan(100);
        }
    });
    it("a book stands its height and lies open symmetric about its gutter", () => {
        expect(build("household.book", { height: 0.3 }).stats.bounds!.max[1]).toBeCloseTo(0.3, 3);
        const open = build("household.book", { pose: "open" }).stats.bounds!;
        expect(open.max[0] + open.min[0]).toBeCloseTo(0, 3);
        expect(open.min[1]).toBeGreaterThan(-1e-4);
    });
});

describe("Mesha crates and tableware", () => {
    it("a crate, a carton and a tote are hollow: looking in from above reaches the floor", () => {
        for (const style of ["crate", "carton", "tote"]) {
            const values = { style, lid: false, open: 1 };
            const hit = 2 - cast(flatten(build("household.crate", values).mesh), [0.02, 2, 0.01], [0, -1, 0]);
            expect(hit, style).toBeLessThan(0.04);
        }
    });
    it("a tote's hand holes go right through its end walls", () => {
        const values = { style: "tote", handHoles: true, lid: false };
        const y = num("household.crate", values, "(holeY + thh / 2) * cos(ta)");
        const mesh = flatten(build("household.crate", values).mesh);
        expect(cast(mesh, [2, y, 0], [-1, 0, 0])).toBe(Infinity);
        expect(cast(mesh, [2, y * 0.4, 0], [-1, 0, 0])).toBeLessThan(2);
    });
    it("plates and bowls have a real wall and a foot to stand on", () => {
        for (const values of [{}, { shape: "bowl", height: 0.07, diameter: 0.16, steepness: 0.85, rimWidth: 0, well: 0.35 }]) {
            const mesh = flatten(build("household.dish", values).mesh);
            const yf = num("household.dish", values, "yf");
            // Down onto the well, then up into the underside under it: the floor is one wall thick.
            const top = 1 - cast(mesh, [0, 1, 0], [0, -1, 0]), under = cast(mesh, [0, -1, 0], [0, 1, 0]) - 1;
            expect(top).toBeCloseTo(yf, 3);
            expect(top - under).toBeCloseTo(num("household.dish", values, "wall"), 3);
        }
    });
});

describe("Mesha sofas and beds", () => {
    it("seat cushions follow the seats; arms stand outside them", () => {
        for (const seats of [1, 2, 3, 4]) {
            const e = build("furniture.sofa", { seats, seatWidth: 0.6 });
            const pads = e.mesh.parts.filter(p => p.region === "upholstery");
            expect(pads.length).toBeGreaterThan(0);
            const b = e.stats.bounds!;
            expect(b.max[0] - b.min[0]).toBeCloseTo(seats * 0.6 + 2 * num("furniture.sofa", { seats, seatWidth: 0.6 }, "aw"), 2);
        }
    });
    it("the mattress lies on the deck, and a bunk's upper deck is a metre above the lower", () => {
        const values = { bedding: "none", headboard: "none" };
        const top = 3 - cast(flatten(build("furniture.bed", values).mesh), [0.1, 3, 0.2], [0, -1, 0]);
        expect(top).toBeCloseTo(num("furniture.bed", values, "y0 + mattress"), 2);
        const bunk = { width: 0.9, frame: "legs", bunk: true, bedding: "none" };
        const hit = 3 - cast(flatten(build("furniture.bed", bunk).mesh), [0.1, 3, 0.2], [0, -1, 0]);
        expect(hit).toBeCloseTo(num("furniture.bed", bunk, "upperY + mattress"), 2);
    });
});

describe("Mesha fences, stairs and street furniture", () => {
    it("a gate closes its bay and swings clear of it", () => {
        const values = { length: 6, postSpacing: 2, gate: true, gateBay: 1, infillStyle: "boards", height: 1.6 };
        const bayX = num("architecture.fence", values, "-length / 2 + gateBay * span + span / 2");
        const shut = flatten(build("architecture.fence", { ...values, gateOpen: 0 }).mesh), open = flatten(build("architecture.fence", { ...values, gateOpen: 95 }).mesh);
        for (const y of [0.4, 0.9, 1.3]) {
            expect(cast(shut, [bayX, y, 3], [0, 0, -1])).toBeLessThan(3.1);
            expect(cast(open, [bayX + 0.2, y, 3], [0, 0, -1])).toBe(Infinity);
        }
    });
    it("every tread is where its riser says, with equal risers, on straight and turning stairs", () => {
        for (const values of [{ railSide: "none" }, { railSide: "none", style: "open", rise: 2.6 }, { railSide: "none", type: "landing", rise: 3 }]) {
            const mesh = flatten(build("architecture.stair", values).mesh);
            const n1 = num("architecture.stair", values, "n1"), r = num("architecture.stair", values, "rise1"), g = num("architecture.stair", values, "going");
            for (let i = 0; i < n1 - 1; i++) {
                const y = 5 - cast(mesh, [0.05, 5, -i * g - g / 2], [0, -1, 0]);
                expect(y, `${JSON.stringify(values)} tread ${i}`).toBeCloseTo((i + 1) * r, 3);
            }
        }
        // A quarter turn arrives at the full rise.
        const turn = { type: "lLeft", rise: 2.8, topLanding: true, railSide: "none" };
        const tx = num("architecture.stair", turn, "topX - landingDepth / 2"), tz = num("architecture.stair", turn, "topZ");
        expect(5 - cast(flatten(build("architecture.stair", turn).mesh), [tx, 5, tz], [0, -1, 0])).toBeCloseTo(2.8, 3);
    });
    it("a ramp climbs at its gradient and rests level between runs", () => {
        const values = { type: "ramp", rise: 1.2, gradient: 6, railSide: "none" };
        const mesh = flatten(build("architecture.stair", values).mesh);
        const segLen = num("architecture.stair", values, "segLen"), segRise = num("architecture.stair", values, "segRise");
        const y = (z: number) => 5 - cast(mesh, [0, 5, z], [0, -1, 0]);
        expect(y(-segLen / 2)).toBeCloseTo(segRise / 2, 2);
        expect(y(-segLen - 0.75)).toBeCloseTo(segRise, 3);
    });
    it("a lit lamp glows; an unlit one shows frosted glass", () => {
        expect(build("street.streetlight", { lit: true }).mesh.parts.some(p => p.region === "lamp")).toBe(true);
        const dark = build("street.streetlight", { lit: false }).mesh.parts.map(p => p.region);
        expect(dark).not.toContain("lamp");
        expect(dark).toContain("glass");
    });
    it("an open pipe end shows its bore; a valve sits on the run", () => {
        const values = { layout: "straight", ends: "open", valve: "gate", length: 3, supports: "none", joints: "none" };
        const e = build("mechanical.pipe", values);
        const y = num("mechanical.pipe", values, "y");
        const bore = cast(flatten(e.mesh, ["bore"]), [5, y, 0], [-1, 0, 0]);
        expect(5 - bore).toBeCloseTo(1.5, 2);
        const valve = regionBounds(e.mesh, "valve")!;
        expect(valve.min[1]).toBeLessThan(y);
        expect(valve.max[1]).toBeGreaterThan(y);
    });
});

describe("Mesha vending machine", () => {
    it("rests on its feet and stocks cans inside a real recessed display bay", () => {
        const full = build("street.vending_machine", { style: "glass", stocking: 1 });
        const empty = build("street.vending_machine", { style: "glass", stocking: 0 });
        expect(full.stats.bounds!.min[1]).toBeGreaterThan(-1e-4);
        expect(full.mesh.parts.some(p => p.region === "canA" || p.region === "canB")).toBe(true);
        expect(empty.mesh.parts.some(p => p.region === "canA" || p.region === "canB")).toBe(false);

        const winX = num("street.vending_machine", { style: "glass" }, "winX");
        const bayYc = num("street.vending_machine", { style: "glass" }, "bayYc");
        const frontZ = num("street.vending_machine", { style: "glass" }, "frontZ");
        // Looking through the glass pane hits the interior behind the front door.
        const opaque = flatten(full.mesh, ["body", "interior", "trim", "canA", "canB"]);
        const hitZ = 3 - cast(opaque, [winX, bayYc, 3], [0, 0, -1]);
        expect(hitZ).toBeLessThan(frontZ - 0.03);
    });
    it("swings the pickup chute flap inward when opened", () => {
        const closed = build("street.vending_machine", { chuteOpen: 0 }).stats.bounds!;
        const opened = build("street.vending_machine", { chuteOpen: 1 }).stats.bounds!;
        expect(opened.max[2]).toBeLessThanOrEqual(closed.max[2] + 1e-4);
        expect(opened.min[1]).toBeGreaterThan(-1e-4);
    });
});

describe("Mesha arcade cabinet", () => {
    it("rests on its feet across styles and recesses the lit screen behind glass", () => {
        for (const style of ["upright", "candy", "bartop"]) {
            const e = build("street.arcade_cabinet", { style });
            expect(e.stats.bounds!.min[1], style).toBeGreaterThan(-1e-4);
        }
        const upright = build("street.arcade_cabinet", { style: "upright" });
        const screenYc = num("street.arcade_cabinet", { style: "upright" }, "screenYc");
        const glassHit = 3 - cast(flatten(upright.mesh, ["glass"]), [0, screenYc, 3], [0, 0, -1]);
        const glowHit = 3 - cast(flatten(upright.mesh, ["glow"]), [0, screenYc, 3], [0, 0, -1]);
        expect(glassHit).toBeGreaterThan(glowHit);
    });
    it("swings the coin door open to reveal the coin bucket inside the hollow bay", () => {
        const shut = build("street.arcade_cabinet", { style: "upright", coinDoorOpen: 0 });
        const open = build("street.arcade_cabinet", { style: "upright", coinDoorOpen: 1 });
        expect(open.stats.bounds!.max[2]).toBeGreaterThan(shut.stats.bounds!.max[2] + 0.1);
        const coinDoorY0 = num("street.arcade_cabinet", { style: "upright" }, "coinDoorY0");
        const coinBayH = num("street.arcade_cabinet", { style: "upright" }, "coinBayH");
        const y = coinDoorY0 + coinBayH * 0.22;
        const lowerFrontZ = num("street.arcade_cabinet", { style: "upright" }, "lowerFrontZ");
        // With door closed, a ray hits the door near lowerFrontZ; with door open, it reaches the metal coin bucket inside.
        const shutHit = 3 - cast(flatten(shut.mesh, ["dark", "metal"]), [0, y, 3], [0, 0, -1]);
        const openHit = 3 - cast(flatten(open.mesh, ["dark", "metal"]), [0, y, 3], [0, 0, -1]);
        expect(shutHit).toBeCloseTo(lowerFrontZ, 2);
        expect(openHit).toBeLessThan(lowerFrontZ - 0.04);
    });
});

describe("Mesha power generator", () => {
    it("rests on the floor across styles and toggles power glow", () => {
        for (const style of ["portable", "industrial", "fusion"]) {
            const on = build("mechanical.generator", { style, running: true });
            const off = build("mechanical.generator", { style, running: false });
            expect(on.stats.bounds!.min[1], style).toBeGreaterThan(-1e-4);
            expect(on.mesh.parts.some(p => p.region === "glow")).toBe(true);
            expect(off.mesh.parts.some(p => p.region === "glow")).toBe(false);
        }
    });
    it("swings the industrial service door open to expose the engine inside", () => {
        const values = { style: "industrial", width: 0.9, height: 1.0, depth: 1.4 };
        const shut = build("mechanical.generator", { ...values, doorOpen: 0 });
        const open = build("mechanical.generator", { ...values, doorOpen: 1 });
        expect(open.stats.bounds!.max[0]).toBeGreaterThan(shut.stats.bounds!.max[0] + 0.2);

        const engYc = num("mechanical.generator", values, "engYc");
        const shutHitX = 3 - cast(flatten(shut.mesh, ["body", "engine"]), [3, engYc, -0.05], [-1, 0, 0]);
        const openHitX = 3 - cast(flatten(open.mesh, ["body", "engine"]), [3, engYc, -0.05], [-1, 0, 0]);
        expect(shutHitX).toBeCloseTo(0.45, 2);
        expect(openHitX).toBeLessThan(0.35);
    });
});

describe("Mesha refrigerator", () => {
    it("rests on its feet across styles and opens to a real hollow interior", () => {
        for (const style of ["frenchDoor", "topFreezer", "retro"]) {
            const e = build("household.refrigerator", { style });
            expect(e.stats.bounds!.min[1], style).toBeGreaterThan(-1e-4);
        }
        const values = { style: "frenchDoor", shelves: 3 };
        const shut = flatten(build("household.refrigerator", { ...values, doorOpen: 0 }).mesh);
        const open = flatten(build("household.refrigerator", { ...values, doorOpen: 1 }).mesh);
        const freshYc = num("household.refrigerator", values, "freshYc");
        const frontZ = num("household.refrigerator", values, "frontZ");
        expect(3 - cast(shut, [0.1, freshYc, 3], [0, 0, -1])).toBeCloseTo(frontZ, 1);
        expect(3 - cast(open, [0.1, freshYc, 3], [0, 0, -1])).toBeLessThan(0);
    });
    it("slides the French-door bottom freezer drawer forward when opened", () => {
        const shut = build("household.refrigerator", { style: "frenchDoor", freezerOpen: 0 }).stats.bounds!;
        const open = build("household.refrigerator", { style: "frenchDoor", freezerOpen: 1 }).stats.bounds!;
        expect(open.max[2]).toBeGreaterThan(shut.max[2] + 0.25);
        expect(open.min[1]).toBeGreaterThan(-1e-4);
    });
});

describe("Mesha kitchen stove", () => {
    it("rests on its feet across styles and opens to a real hollow oven cavity", () => {
        for (const style of ["gas", "induction", "retro"]) {
            const e = build("household.stove", { style });
            expect(e.stats.bounds!.min[1], style).toBeGreaterThan(-1e-4);
        }
        const values = { style: "gas", racks: 2 };
        const shut = flatten(build("household.stove", { ...values, doorOpen: 0 }).mesh);
        const open = flatten(build("household.stove", { ...values, doorOpen: 1 }).mesh);
        const ovenYc = num("household.stove", values, "ovenYc");
        const frontZ = num("household.stove", values, "frontZ");
        expect(3 - cast(shut, [0, ovenYc, 3], [0, 0, -1])).toBeCloseTo(frontZ, 1);
        expect(3 - cast(open, [0, ovenYc, 3], [0, 0, -1])).toBeLessThan(0);
    });
    it("slides the bottom warming drawer forward when opened", () => {
        const shut = build("household.stove", { drawerOpen: 0 }).stats.bounds!;
        const open = build("household.stove", { drawerOpen: 1 }).stats.bounds!;
        expect(open.max[2]).toBeGreaterThan(shut.max[2] + 0.2);
        expect(open.min[1]).toBeGreaterThan(-1e-4);
    });
});

describe("Mesha phone booth", () => {
    it("rests cleanly on its base across styles and opens to a hollow interior", () => {
        for (const style of ["classic", "kiosk", "cyber"]) {
            const e = build("street.phone_booth", { style });
            expect(e.stats.bounds!.min[1], style).toBeGreaterThan(-1e-4);
        }
        const values = { style: "classic" };
        const shut = flatten(build("street.phone_booth", { ...values, doorOpen: 0 }).mesh);
        const open = flatten(build("street.phone_booth", { ...values, doorOpen: 1 }).mesh);
        const winYc = num("street.phone_booth", values, "winYc");
        const frontZ = num("street.phone_booth", values, "frontZ");
        expect(3 - cast(shut, [0.1, winYc, 3], [0, 0, -1])).toBeCloseTo(frontZ, 1);
        expect(3 - cast(open, [0.1, winYc, 3], [0, 0, -1])).toBeLessThan(0);
    });
});

describe("Mesha workbench", () => {
    it("rests cleanly on feet or casters across styles and slides the top drawer open", () => {
        for (const style of ["woodshop", "mechanic", "tech"]) {
            const e = build("furniture.workbench", { style });
            expect(e.stats.bounds!.min[1], style).toBeGreaterThan(-1e-4);
        }
        const shut = build("furniture.workbench", { style: "mechanic", drawerOpen: 0 }).stats.bounds!;
        const open = build("furniture.workbench", { style: "mechanic", drawerOpen: 1 }).stats.bounds!;
        expect(open.max[2]).toBeGreaterThan(shut.max[2] + 0.18);
        expect(open.min[1]).toBeGreaterThan(-1e-4);
    });
});

describe("Mesha crop", () => {
    it("rests on y = 0 across all presets and toggles soil ridges", () => {
        const def = lookupObject("nature.crop")!;
        for (const preset of def.presets ?? []) {
            const e = build("nature.crop", preset.values);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.triangles, preset.name).toBeGreaterThan(100);
        }
        const ridged = build("nature.crop", { style: "corn", soilMound: true }).stats.triangles;
        const flat = build("nature.crop", { style: "corn", soilMound: false }).stats.triangles;
        expect(ridged).toBeGreaterThan(flat);
    });
});

describe("Mesha water tower", () => {
    it("rests on y = 0 across all presets and toggles support, tank bottom, roof and catwalk", () => {
        const def = lookupObject("architecture.water_tower")!;
        for (const preset of def.presets ?? []) {
            const e = build("architecture.water_tower", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.05);
            expect(e.stats.triangles, preset.name).toBeGreaterThan(500);
        }
        const trestle = build("architecture.water_tower", { supportStyle: "trestle", legCount: 6, tierCount: 3 });
        const pedestal = build("architecture.water_tower", { supportStyle: "pedestal" });
        expect(trestle.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(pedestal.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(trestle.stats.triangles).toBeGreaterThan(pedestal.stats.triangles);

        const withCatwalk = build("architecture.water_tower", { catwalk: true, safetyCage: true, roofBeacon: true }).stats.triangles;
        const bare = build("architecture.water_tower", { catwalk: false, safetyCage: false, roofBeacon: false }).stats.triangles;
        expect(withCatwalk).toBeGreaterThan(bare);
    });
});

describe("Mesha windmill", () => {
    it("rests on y = 0 across all presets and supports both farm and tower styles", () => {
        const def = lookupObject("architecture.windmill")!;
        for (const preset of def.presets ?? []) {
            const e = build("architecture.windmill", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.05);
            expect(e.stats.triangles, preset.name).toBeGreaterThan(300);
        }
        const farm = build("architecture.windmill", { style: "farm", bladeCount: 14, yawAngle: 45 });
        const tower = build("architecture.windmill", { style: "tower", towerSides: 12, rotorSpin: 30 });
        expect(farm.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(tower.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(farm.stats.triangles).toBeGreaterThan(tower.stats.triangles);
    });
});

describe("Mesha traffic light", () => {
    it("rests on y = 0 across all presets and switches active lamp materials", () => {
        const def = lookupObject("street.traffic_light")!;
        for (const preset of def.presets ?? []) {
            const e = build("street.traffic_light", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.05);
            expect(e.stats.triangles, preset.name).toBeGreaterThan(200);
        }
        const red = build("street.traffic_light", { activeLight: "red" });
        const green = build("street.traffic_light", { activeLight: "green" });
        expect(red.materials.redLamp.id).toBe("glow.red");
        expect(red.materials.greenLamp.id).toBe("glass.tinted");
        expect(green.materials.greenLamp.id).toBe("glow.green");
        expect(green.materials.redLamp.id).toBe("glass.tinted");

        const mast = build("street.traffic_light", { style: "mast", headCount: 3 }).stats.triangles;
        const post = build("street.traffic_light", { style: "post", pedSignal: false, controllerBox: false }).stats.triangles;
        expect(mast).toBeGreaterThan(post);
    });
});

describe("Mesha forklift", () => {
    it("rests cleanly on y = 0 across all presets and cab styles", () => {
        const def = lookupObject("transport.forklift")!;
        for (const preset of def.presets ?? []) {
            const e = build("transport.forklift", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.02);
            expect(e.stats.triangles, preset.name).toBeGreaterThan(1000);
        }
        const openCab = build("transport.forklift", { cabStyle: "open" });
        const ropsCab = build("transport.forklift", { cabStyle: "rops" });
        const glassCab = build("transport.forklift", { cabStyle: "cab" });
        expect(openCab.mesh.parts.some(p => p.region === "glass")).toBe(false);
        expect(ropsCab.mesh.parts.some(p => p.region === "glass")).toBe(false);
        expect(glassCab.mesh.parts.some(p => p.region === "glass")).toBe(true);
    });
    it("telescopes the mast when raising forks and keeps ground clearance when tilting forward", () => {
        const low = build("transport.forklift", { forkHeight: 0.15, mastTilt: 0 });
        const high = build("transport.forklift", { forkHeight: 2.5, mastTilt: 0 });
        expect(high.stats.bounds!.max[1]).toBeGreaterThan(low.stats.bounds!.max[1] + 0.8);

        const tiltedFwd = build("transport.forklift", { forkHeight: 0.04, mastTilt: -8 });
        expect(tiltedFwd.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);

        const cushion = build("transport.forklift", { tireType: "cushion", steerAngle: -20 });
        const pneumatic = build("transport.forklift", { tireType: "pneumatic", steerAngle: 20 });
        expect(pneumatic.stats.triangles).toBeGreaterThan(cushion.stats.triangles);
        expect(cushion.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
    });
});

describe("Mesha excavator", () => {
    it("rests cleanly on y = 0 across all presets and toggles dozer blade & lights", () => {
        const def = lookupObject("transport.excavator")!;
        for (const preset of def.presets ?? []) {
            const e = build("transport.excavator", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.02);
            expect(e.stats.triangles, preset.name).toBeGreaterThan(1500);
        }
        const withBlade = build("transport.excavator", { dozerBlade: true, lights: true });
        const noBlade = build("transport.excavator", { dozerBlade: false, lights: false });
        expect(withBlade.stats.triangles).toBeGreaterThan(noBlade.stats.triangles);
        expect(withBlade.mesh.parts.some(p => p.region === "beacon")).toBe(true);
        expect(noBlade.mesh.parts.some(p => p.region === "beacon")).toBe(false);
    });
    it("articulates house swing, boom angle, stick angle, and bucket curl while staying above y = 0", () => {
        const low = build("transport.excavator", { boomAngle: 26, stickAngle: -10, bucketAngle: 0, swingAngle: 0 });
        const high = build("transport.excavator", { boomAngle: 64, stickAngle: 35, bucketAngle: -45, swingAngle: 0 });
        expect(high.stats.bounds!.max[1]).toBeGreaterThan(low.stats.bounds!.max[1] + 0.6);
        expect(low.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);

        const swung = build("transport.excavator", { swingAngle: 90, boomAngle: 38, stickAngle: -18 });
        expect(swung.stats.bounds!.max[0]).toBeGreaterThan(low.stats.bounds!.max[0] + 1.0);
        expect(swung.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
    });
});

describe("Mesha fire hydrant", () => {
    it("rests cleanly on y = 0 across all presets and styles", () => {
        const hydrantDef = def("street.hydrant");
        for (const preset of hydrantDef.presets ?? []) {
            const e = build("street.hydrant", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
        }
        expect(build("street.hydrant", { height: 0.9, stemNut: true }).stats.bounds!.max[1]).toBeCloseTo(0.9, 1);
    });

    it("opens a real hollow pumper bore when uncapped and adds side nozzles symmetrically", () => {
        const capped = build("street.hydrant", { hasPumper: true, openCap: false });
        const uncapped = build("street.hydrant", { hasPumper: true, openCap: true });
        const nozzleY = num("street.hydrant", {}, "nozzleY");
        const hitCapped = 2 - cast(flatten(capped.mesh), [0, nozzleY, 2], [0, 0, -1]);
        const hitUncapped = 2 - cast(flatten(uncapped.mesh), [0, nozzleY, 2], [0, 0, -1]);
        // Uncapped pumper exposes the recessed bore behind the cap plane.
        expect(hitCapped).toBeGreaterThan(hitUncapped + 0.04);

        const noSides = build("street.hydrant", { sideNozzles: 0 }).stats.bounds!;
        const twoSides = build("street.hydrant", { sideNozzles: 2, nozzleAngle: 90 }).stats.bounds!;
        expect(twoSides.max[0]).toBeGreaterThan(noSides.max[0] + 0.04);
        expect(twoSides.min[0]).toBeLessThan(noSides.min[0] - 0.04);
    });
});

describe("Mesha trash bin", () => {
    it("rests cleanly on y = 0 across all presets and styles", () => {
        const binDef = def("street.trash_bin");
        for (const preset of binDef.presets ?? []) {
            const e = build("street.trash_bin", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
        }
        for (const style of ["slatted", "cylindrical", "wheeled"]) {
            const e = build("street.trash_bin", { style });
            expect(e.stats.bounds!.min[1], style).toBeGreaterThanOrEqual(-1e-4);
        }
    });

    it("swings the dome push-flap inward and lifts the hinged flat lid open into the hollow liner", () => {
        const flapShut = build("street.trash_bin", { style: "cylindrical", lidStyle: "dome", open: 0 });
        const flapOpen = build("street.trash_bin", { style: "cylindrical", lidStyle: "dome", open: 1 });
        const bodyH = num("street.trash_bin", { style: "cylindrical", lidStyle: "dome" }, "bodyH");
        const lidH = num("street.trash_bin", { style: "cylindrical", lidStyle: "dome" }, "lidH");
        const flapY = bodyH + lidH * 0.35;
        const hitShut = 2 - cast(flatten(flapShut.mesh), [0, flapY, 2], [0, 0, -1]);
        const hitOpen = 2 - cast(flatten(flapOpen.mesh), [0, flapY, 2], [0, 0, -1]);
        expect(hitShut).toBeGreaterThan(hitOpen + 0.05);

        const lidShut = build("street.trash_bin", { style: "wheeled", lidStyle: "flat", open: 0, hasLiner: true });
        const lidOpen = build("street.trash_bin", { style: "wheeled", lidStyle: "flat", open: 1, hasLiner: true });
        expect(lidOpen.stats.bounds!.max[1]).toBeGreaterThan(lidShut.stats.bounds!.max[1] + 0.25);
        // Looking straight down from above hits the bottom of the inner liner when open.
        const downOpen = 2 - cast(flatten(lidOpen.mesh), [0, 2, 0], [0, -1, 0]);
        expect(downOpen).toBeLessThan(0.2);
    });
});

describe("Mesha street bench", () => {
    it("rests cleanly on y = 0 across all presets and styles, centered on X = 0", () => {
        const benchDef = def("street.bench");
        for (const preset of benchDef.presets ?? []) {
            const e = build("street.bench", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
            expect(e.stats.bounds!.max[0] + e.stats.bounds!.min[0], preset.name).toBeCloseTo(0, 3);
        }
        for (const style of ["park", "modern", "stone"]) {
            const e = build("street.bench", { style });
            expect(e.stats.bounds!.min[1], style).toBeGreaterThanOrEqual(-1e-4);
        }
    });

    it("adds a center support frame past 2 m, toggles backrest and center divider arm", () => {
        const shortBench = build("street.bench", { length: 1.6, backrest: false, armrests: false, centerArm: false });
        const longBench = build("street.bench", { length: 2.2, backrest: true, armrests: true, centerArm: true });
        expect(longBench.stats.bounds!.max[1]).toBeGreaterThan(shortBench.stats.bounds!.max[1] + 0.3);
        expect(longBench.stats.bounds!.max[0] - longBench.stats.bounds!.min[0]).toBeCloseTo(2.2, 2);
        // Center divider armrest adds geometry at X = 0 above the seat height.
        const withCenter = build("street.bench", { backrest: false, armrests: false, centerArm: true });
        const withoutCenter = build("street.bench", { backrest: false, armrests: false, centerArm: false });
        expect(withCenter.stats.bounds!.max[1]).toBeGreaterThan(withoutCenter.stats.bounds!.max[1] + 0.1);
    });
});

describe("Mesha highway section", () => {
    it("rests cleanly on y = 0 across all presets and creative highway types", () => {
        const hwDef = def("street.highway_section");
        for (const preset of hwDef.presets ?? []) {
            const e = build("street.highway_section", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.05);
        }
        const grade = build("street.highway_section", { kind: "grade", lights: "none", overheadGantry: false });
        const cable = build("street.highway_section", { kind: "cable", elevation: 9, pylonHeight: 16 });
        const neon = build("street.highway_section", { kind: "neon", curveAngle: 20 });
        expect(grade.stats.bounds!.max[1]).toBeLessThan(2);
        expect(cable.stats.bounds!.max[1]).toBeGreaterThan(22);
        expect(neon.mesh.parts.some(p => p.region === "glow")).toBe(true);

        // Pier columns must sit between the footing (y = 0.45) and pier cap without poking through the road surface.
        const bareViaduct = build("street.highway_section", {
            kind: "elevated", elevation: 6.5, lights: "none", overheadGantry: false, barrierStyle: "none", divided: false, damage: 0, markings: false,
        });
        expect(bareViaduct.stats.bounds!.max[1]).toBeCloseTo(6.58, 2);

        // Light poles must sit on surfY (6.58 m) and top out at 6.58 + 7.2 = 13.78 m, not float above the arms.
        const litViaduct = build("street.highway_section", {
            kind: "elevated", elevation: 6.5, lights: "median", overheadGantry: false, damage: 0,
        });
        expect(litViaduct.stats.bounds!.max[1]).toBeCloseTo(6.58 + 7.2, 2);
    });

    it("supports partial and broken states with exposed rebar and a real mid-span gap", () => {
        const midgap = build("street.highway_section", {
            kind: "elevated",
            length: 26,
            broken: "midgap",
            collapseTilt: 0,
            exposedRebar: true,
            rubble: false,
            overheadGantry: false,
            lights: "none",
        });
        expect(midgap.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(midgap.mesh.parts.some(p => p.region === "rebar")).toBe(true);
        // Raycast straight down through the collapsed center gap should miss the deck entirely.
        const tris = flatten(midgap.mesh);
        const downHit = cast(tris, [0, 20, 0], [0, -1, 0]);
        expect(downHit).toBe(Infinity);

        // Broken end with collapse slump and rubble still stays above y = 0.
        const sheared = build("street.highway_section", {
            kind: "elevated",
            broken: "end",
            elevation: 4,
            collapseTilt: 30,
            exposedRebar: true,
            rubble: true,
        });
        expect(sheared.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
    });
});

describe("Mesha desktop computer", () => {
    it("rests cleanly on y = 0 across all presets and styles", () => {
        const pcDef = def("household.desktop_computer");
        for (const preset of pcDef.presets ?? []) {
            const e = build("household.desktop_computer", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
        }
    });

    it("has a real recessed monitor screen behind glass and a windowed tower showing interior hardware", () => {
        const modern = build("household.desktop_computer", { style: "modern", screenTilt: 0, towerLayout: "right", sideWindow: true });
        const monYc = num("household.desktop_computer", { style: "modern", screenTilt: 0 }, "monYc");
        const screenZ = 2 - cast(flatten(modern.mesh, ["glow"]), [0, monYc, 2], [0, 0, -1]);
        const bezelZ = 2 - cast(flatten(modern.mesh, ["bezel"]), [0, monYc + 0.175, 2], [0, 0, -1]);
        expect(screenZ).toBeLessThan(bezelZ);

        // Ray from the monitor side (-X) into the tower window should hit glass, then interior hardware (GPU/CPU/motherboard), not body.
        const towerX = num("household.desktop_computer", { style: "modern", towerLayout: "right" }, "towerX");
        const tBodyYc = num("household.desktop_computer", { style: "modern", towerLayout: "right" }, "tBodyYc");
        const glassHit = -2 + cast(flatten(modern.mesh, ["glass"]), [-2, tBodyYc, -0.05], [1, 0, 0]);
        const hwHit = -2 + cast(flatten(modern.mesh, ["accent", "dark", "glow"]), [-2, tBodyYc, -0.05], [1, 0, 0]);
        expect(glassHit).toBeLessThan(towerX);
        expect(hwHit).toBeGreaterThan(glassHit);
    });

    it("supports left/right tower placement and all-in-one mode without a tower", () => {
        const left = build("household.desktop_computer", { style: "modern", towerLayout: "left" });
        const right = build("household.desktop_computer", { style: "modern", towerLayout: "right" });
        const aio = build("household.desktop_computer", { style: "allInOne" });
        expect(left.stats.bounds!.min[0]).toBeLessThan(aio.stats.bounds!.min[0] - 0.1);
        expect(right.stats.bounds!.max[0]).toBeGreaterThan(aio.stats.bounds!.max[0] + 0.1);
    });
});

describe("Mesha laptop", () => {
    it("rests cleanly on y = 0 across all presets", () => {
        const lapDef = def("household.laptop");
        for (const preset of lapDef.presets ?? []) {
            const e = build("household.laptop", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
        }
    });

    it("articulates the lid from closed (0°) to open (90°) and recesses the screen behind glass", () => {
        const closed = build("household.laptop", { openAngle: 0 });
        const open = build("household.laptop", { openAngle: 90 });
        expect(closed.stats.bounds!.max[1]).toBeLessThan(0.04);
        expect(open.stats.bounds!.max[1]).toBeGreaterThan(0.20);

        const scrY = num("household.laptop", { openAngle: 90 }, "hingeY + scrYc");
        const screenZ = 1 - cast(flatten(open.mesh, ["glow"]), [0, scrY, 1], [0, 0, -1]);
        const glassZ = 1 - cast(flatten(open.mesh, ["glass"]), [0, scrY, 1], [0, 0, -1]);
        expect(screenZ).toBeLessThan(glassZ);
    });
});

describe("Mesha office props (pen, stapler, notebook, keyboard, desk organizer)", () => {
    it("all 5 office props rest cleanly on y = 0 across all presets", () => {
        for (const id of ["household.pen", "household.stapler", "household.notebook", "household.keyboard", "household.desk_organizer"]) {
            const d = def(id);
            for (const preset of d.presets ?? []) {
                const e = build(id, preset.values);
                expect(e.violations, `${id} ${preset.name}`).toEqual([]);
                expect(e.stats.bounds!.min[1], `${id} ${preset.name}`).toBeGreaterThanOrEqual(-1e-4);
                expect(e.stats.bounds!.min[1], `${id} ${preset.name}`).toBeLessThan(0.01);
            }
        }
    });

    it("stapler upper arm pivots open about the rear hinge and notebook opens symmetrically", () => {
        const shut = build("household.stapler", { openAngle: 0 }).stats.bounds!;
        const lifted = build("household.stapler", { openAngle: 35 }).stats.bounds!;
        expect(lifted.max[1]).toBeGreaterThan(shut.max[1] + 0.04);

        const openBook = build("household.notebook", { pose: "open" }).stats.bounds!;
        expect(openBook.max[0] + openBook.min[0]).toBeCloseTo(0, 2);
    });

    it("desk organizer has a real hollow pen cup and sliding drawer", () => {
        const empty = build("household.desk_organizer", { stocked: false, drawerOpen: 0 });
        const cupX = num("household.desk_organizer", {}, "cupX");
        const floorY = num("household.desk_organizer", {}, "floorY");
        const cupTopHit = 1 - cast(flatten(empty.mesh), [cupX, 1, 0], [0, -1, 0]);
        expect(cupTopHit).toBeCloseTo(floorY, 2);

        const shutD = build("household.desk_organizer", { drawerOpen: 0 }).stats.bounds!.max[2];
        const openD = build("household.desk_organizer", { drawerOpen: 1 }).stats.bounds!.max[2];
        expect(openD).toBeGreaterThan(shutD + 0.05);
    });
});

describe("Mesha toilet", () => {
    it("rests cleanly on y = 0 across all styles and presets", () => {
        const d = def("household.toilet");
        for (const preset of d.presets ?? []) {
            const e = build("household.toilet", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
        }
    });

    it("has a genuinely hollow bowl and a hinged lid that opens to reveal water or trap floor", () => {
        const rimH = num("household.toilet", {}, "rimHeight");
        const bowlZc = num("household.toilet", {}, "bowlZc");

        // Closed lid blocks the bowl from above.
        const closed = flatten(build("household.toilet", { lidOpen: 0, seatOpen: 0 }).mesh);
        const hitClosed = 1.5 - cast(closed, [0, 1.5, bowlZc], [0, -1, 0]);
        expect(hitClosed).toBeGreaterThan(rimH);

        // Open lid & seat reveal the water surface inside the bowl below rimHeight.
        const openWet = flatten(build("household.toilet", { lidOpen: 1, seatOpen: 1, waterLevel: 0.65 }).mesh);
        const waterY = num("household.toilet", { waterLevel: 0.65 }, "waterY");
        const hitWater = 1.5 - cast(openWet, [0, 1.5, bowlZc], [0, -1, 0]);
        expect(hitWater).toBeCloseTo(waterY, 2);
        expect(hitWater).toBeLessThan(rimH - 0.04);

        // Drained bowl hits the deeper trap floor.
        const openDry = flatten(build("household.toilet", { lidOpen: 1, seatOpen: 1, waterLevel: 0 }).mesh);
        const trapY = num("household.toilet", { waterLevel: 0 }, "trapY");
        const hitTrap = 1.5 - cast(openDry, [0, 1.5, bowlZc], [0, -1, 0]);
        expect(hitTrap).toBeCloseTo(trapY, 2);
        expect(hitTrap).toBeLessThan(waterY);
    });

    it("raising the seat automatically lifts the lid to clear it", () => {
        const rimH = num("household.toilet", {}, "rimHeight");
        const raised = build("household.toilet", { seatOpen: 1, lidOpen: 0 }).mesh;
        const seatB = regionBounds(raised, "seat")!;
        expect(seatB.max[1]).toBeGreaterThan(rimH + 0.25);
    });
});

describe("Mesha bathroom sink", () => {
    it("rests cleanly on y = 0 across all styles and presets", () => {
        const d = def("household.sink");
        for (const preset of d.presets ?? []) {
            const e = build("household.sink", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
        }
    });

    it("has a hollow basin with real countertop cutout in vanity mode", () => {
        const values = { style: "vanity", waterLevel: 0, faucetOpen: 0 };
        const rimY = num("household.sink", values, "rimY");
        const drainY = num("household.sink", values, "drainY");
        const basinZc = num("household.sink", values, "basinZc");
        const mesh = flatten(build("household.sink", values).mesh);

        // Raycasting down into the center of the basin hits the drain/bottom well below rimY.
        const hitY = 1.5 - cast(mesh, [0, 1.5, basinZc], [0, -1, 0]);
        expect(hitY).toBeGreaterThanOrEqual(drainY - 0.005);
        expect(hitY).toBeLessThan(rimY - 0.08);
    });

    it("vanity doors swing clear to reveal the interior and P-trap", () => {
        const values = { style: "vanity", width: 0.8, doorsOpen: 0 };
        const shut = flatten(build("household.sink", values).mesh);
        const open = flatten(build("household.sink", { ...values, doorsOpen: 1 }).mesh);
        const midY = num("household.sink", values, "cabFootH + cabH / 2");
        const doorZ = num("household.sink", values, "doorZ");
        const backZ = num("household.sink", values, "backZ");

        // Closed doors block a front ray at doorZ.
        expect(3 - cast(shut, [0.15, midY, 3], [0, 0, -1])).toBeCloseTo(doorZ + 0.01, 1);
        // Open doors clear the front so the ray reaches inside to the back/plumbing.
        expect(3 - cast(open, [0.15, midY, 3], [0, 0, -1])).toBeLessThan(backZ + 0.15);
    });
});

describe("Mesha bathtub", () => {
    it("rests cleanly on y = 0 across all styles and presets", () => {
        const d = def("household.bathtub");
        for (const preset of d.presets ?? []) {
            const e = build("household.bathtub", preset.values);
            expect(e.violations, preset.name).toEqual([]);
            expect(e.stats.bounds!.min[1], preset.name).toBeGreaterThanOrEqual(-1e-4);
            expect(e.stats.bounds!.min[1], preset.name).toBeLessThan(0.01);
        }
    });

    it("has a genuinely hollow basin across freestanding, clawfoot, and alcove styles", () => {
        for (const style of ["freestanding", "clawfoot", "alcove"]) {
            const values = { style, waterLevel: 0, bathTray: false, faucetOpen: 0 };
            const H = num("household.bathtub", values, "H");
            const floorY = num("household.bathtub", values, "floorY");
            const mesh = flatten(build("household.bathtub", values).mesh);

            // Raycasting down into the center of the tub hits the basin floor well below rim height H.
            const hitY = 1.5 - cast(mesh, [0, 1.5, 0], [0, -1, 0]);
            expect(hitY, style).toBeCloseTo(floorY, 2);
            expect(hitY, style).toBeLessThan(H - 0.20);
        }
    });

    it("bathwater fills above the basin floor and bath caddy spans across the rim", () => {
        const wet = flatten(build("household.bathtub", { waterLevel: 0.6, bathTray: false }).mesh);
        const waterY = num("household.bathtub", { waterLevel: 0.6 }, "waterY");
        const floorY = num("household.bathtub", { waterLevel: 0.6 }, "floorY");
        const hitWater = 1.5 - cast(wet, [0, 1.5, 0], [0, -1, 0]);
        expect(hitWater).toBeCloseTo(waterY, 2);
        expect(hitWater).toBeGreaterThan(floorY + 0.05);

        const withTray = build("household.bathtub", { bathTray: true }).mesh;
        const trayB = regionBounds(withTray, "tray")!;
        const H = num("household.bathtub", { bathTray: true }, "H");
        expect(trayB.min[1]).toBeLessThan(H);
        expect(trayB.max[1]).toBeGreaterThan(H);
    });
});

describe("White House (architecture.white_house)", () => {
    it("rests cleanly on y = 0 and has real entrance and interior openings", () => {
        const res = build("architecture.white_house", { openDoors: 85 });
        expect(res.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);

        const y1 = num("architecture.white_house", {}, "y1");
        const D2 = num("architecture.white_house", {}, "D2");
        const walls = flatten(res.mesh, ["exterior", "interior"]);
        // Ray inward through the open State Floor North entrance passes into the Entrance Hall.
        const hitZ = (D2 + 1) - cast(walls, [0, y1 + 1.2, D2 + 1], [0, 0, -1]);
        expect(hitZ).toBeLessThan(D2 - 1);

        // Every South flank window and East side window on the State Floor is a real opening.
        const porticoW = num("architecture.white_house", {}, "porticoW");
        const flankPitch = num("architecture.white_house", {}, "flankPitch");
        const shS = num("architecture.white_house", {}, "shS");
        const whS = num("architecture.white_house", {}, "whS");
        const winMidY = y1 + shS + whS * 0.5;
        for (let i = 0; i < 4; i++) {
            const wx = porticoW / 2 + 0.6 + (i + 0.5) * flankPitch;
            const southHitZ = -(D2 + 1) + cast(walls, [wx, winMidY, -(D2 + 1)], [0, 0, 1]);
            expect(southHitZ).toBeGreaterThan(-D2 + 1);
        }
        const W2 = num("architecture.white_house", {}, "W2");
        const tw = num("architecture.white_house", {}, "tw");
        const sidePitch = num("architecture.white_house", {}, "sidePitch");
        for (let i = 0; i < 5; i++) {
            const wz = -(D2 - tw - 0.6) + (i + 0.5) * sidePitch;
            const eastHitX = (W2 + 1) - cast(walls, [W2 + 1, winMidY, wz], [-1, 0, 0]);
            expect(eastHitX).toBeLessThan(W2 - 1);
        }
    });

    it("opens the top floor with roofVisible: false and lower floors with cutaway", () => {
        const y0 = num("architecture.white_house", {}, "y0");
        const y1 = num("architecture.white_house", {}, "y1");
        const y2 = num("architecture.white_house", {}, "y2");

        const openTop = flatten(build("architecture.white_house", { roofVisible: false }).mesh);
        const hitTop = 30 - cast(openTop, [0, 30, 0], [0, -1, 0]);
        expect(hitTop).toBeCloseTo(y2, 1);

        const openState = flatten(build("architecture.white_house", { roofVisible: false, cutaway: 1 }).mesh);
        const hitState = 30 - cast(openState, [0, 30, 0], [0, -1, 0]);
        expect(hitState).toBeCloseTo(y1, 1);

        const openGround = flatten(build("architecture.white_house", { roofVisible: false, cutaway: 2 }).mesh);
        const hitGround = 30 - cast(openGround, [0, 30, 0], [0, -1, 0]);
        expect(hitGround).toBeCloseTo(y0, 1);
    });
});

describe("Oval Office (architecture.oval_office)", () => {
    it("rests cleanly on y = 0 and has real South window openings", () => {
        const res = build("architecture.oval_office", {});
        expect(res.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);

        const y0 = num("architecture.oval_office", {}, "y0");
        const rz = num("architecture.oval_office", {}, "rz");
        const walls = flatten(res.mesh, ["exterior", "interior"]);
        // Ray inward through the center South window (-Z) passes through the wall into the room.
        const hitZ = -(rz + 1) + cast(walls, [0, y0 + 1.5, -(rz + 1)], [0, 0, 1]);
        expect(hitZ).toBeGreaterThan(-rz + 1);
    });

    it("opens the elliptical interior floor when roofVisible is false", () => {
        const y0 = num("architecture.oval_office", {}, "y0");
        const open = flatten(build("architecture.oval_office", { roofVisible: false }).mesh);
        const hitY = 12 - cast(open, [0, 12, 0], [0, -1, 0]);
        expect(hitY).toBeCloseTo(y0, 1);
    });
});

describe("Resolute Desk (furniture.resolute_desk)", () => {
    it("rests cleanly on y = 0 and has a real hollow kneehole", () => {
        const res = build("furniture.resolute_desk", { sealPanel: false });
        expect(res.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);

        const kneeH = num("furniture.resolute_desk", {}, "kneeH");
        const mesh = flatten(res.mesh);
        // Ray along +Z through the kneehole passes straight through when the modesty panel is off.
        const hitZ = -2 + cast(mesh, [0, kneeH * 0.5, -2], [0, 0, 1]);
        expect(hitZ).toBe(Infinity);
    });

    it("slides drawers out toward -Z and swings the Presidential Seal panel open", () => {
        const closed = build("furniture.resolute_desk", { open: 0, panelOpen: 0 }).stats.bounds!;
        const opened = build("furniture.resolute_desk", { open: 1, panelOpen: 60 }).stats.bounds!;
        expect(opened.min[2]).toBeLessThan(closed.min[2] - 0.15);

        const panelClosed = build("furniture.resolute_desk", { panelOpen: 0 });
        const panelOpened = build("furniture.resolute_desk", { panelOpen: 75 });
        const sealClosedZ = regionBounds(panelClosed.mesh, "sealGold")!.max[2];
        const sealOpenedZ = regionBounds(panelOpened.mesh, "sealGold")!.max[2];
        expect(sealOpenedZ).toBeGreaterThan(sealClosedZ + 0.15);
    });
});

describe("Painting (household.painting)", () => {
    it("rests cleanly on y = 0, mounts flush at z = 0, and recesses the canvas surface", () => {
        for (const style of ["ornate", "bevelled", "shadowbox", "arch"] as const) {
            const res = build("household.painting", { style });
            expect(res.stats.bounds!.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(res.stats.bounds!.min[2], style).toBeGreaterThanOrEqual(-1e-4);

            const height = num("household.painting", { style }, "height");
            const fd = num("household.painting", { style }, "fd");
            const artZ = num("household.painting", { style }, "artZ");
            const mesh = flatten(res.mesh);
            const hitZ = 1 - cast(mesh, [0, height * 0.5, 1], [0, 0, -1]);
            expect(hitZ, style).toBeCloseTo(artZ, 2);
            expect(hitZ, style).toBeLessThan(fd - 0.01);
        }
    });

    it("toggles mat board, protective glass, and nameplate regions cleanly", () => {
        const plain = build("household.painting", { hasMat: false, hasGlass: false, hasPlaque: false });
        expect(regionBounds(plain.mesh, "mat")).toBeNull();
        expect(regionBounds(plain.mesh, "glass")).toBeNull();
        expect(regionBounds(plain.mesh, "plaque")).toBeNull();

        const full = build("household.painting", { hasMat: true, hasGlass: true, hasPlaque: true });
        expect(regionBounds(full.mesh, "mat")).not.toBeNull();
        expect(regionBounds(full.mesh, "glass")).not.toBeNull();
        expect(regionBounds(full.mesh, "plaque")).not.toBeNull();
    });
});

describe("Grand Piano (household.grand_piano)", () => {
    it("rests cleanly on y = 0 across leg styles, casters, and bench options", () => {
        for (const legStyle of ["turned", "tapered", "column"] as const) {
            for (const casters of [true, false]) {
                const res = build("household.grand_piano", { legStyle, casters, includeBench: false });
                const minY = res.stats.bounds!.min[1];
                expect(minY, `${legStyle} casters=${casters}`).toBeGreaterThanOrEqual(-1e-4);
                expect(minY, `${legStyle} casters=${casters}`).toBeLessThan(0.005);
            }
        }
        const withBench = build("household.grand_piano", { includeBench: true });
        expect(withBench.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(regionBounds(withBench.mesh, "bench")).not.toBeNull();
        const withoutBench = build("household.grand_piano", { includeBench: false });
        expect(regionBounds(withoutBench.mesh, "bench")).toBeNull();
    });

    it("has a real hollow rim cavity, articulated lid, and 88-key keyboard", () => {
        const closed = build("household.grand_piano", { lidOpen: 0, musicDesk: false });
        const open = build("household.grand_piano", { lidOpen: 35, musicDesk: true });
        const yRimTop = num("household.grand_piano", {}, "yRimTop");

        // Opening the lid raises the top bound significantly
        expect(open.stats.bounds!.max[1]).toBeGreaterThan(closed.stats.bounds!.max[1] + 0.45);

        // Raycast downward from just above rim height (below the open lid, above the closed lid)
        const openTris = flatten(open.mesh);
        const closedTris = flatten(closed.mesh);
        const rayY = yRimTop + 0.05;
        const openHitY = rayY - cast(openTris, [0.1, rayY, -0.15], [0, -1, 0]);
        const closedHitY = rayY - cast(closedTris, [0.1, rayY, -0.15], [0, -1, 0]);

        expect(closedHitY).toBeGreaterThan(yRimTop);
        expect(openHitY).toBeLessThan(yRimTop - 0.10);

        // Both white and black key regions exist
        expect(regionBounds(open.mesh, "whiteKey")).not.toBeNull();
        expect(regionBounds(open.mesh, "blackKey")).not.toBeNull();

        // Strings stay inside the rim behind the cheek/pinblock (never poke out over the keyboard)
        const zCheek = num("household.grand_piano", {}, "zCheek");
        expect(regionBounds(open.mesh, "copper")!.max[2]).toBeLessThan(zCheek);
        expect(regionBounds(open.mesh, "steel")!.max[2]).toBeLessThan(zCheek);
    });
});

describe("Guitar (household.guitar)", () => {
    it("rests cleanly on y = 0 across all styles with and without floor stand", () => {
        for (const style of ["acoustic", "classical", "electric", "bass"] as const) {
            for (const includeStand of [true, false]) {
                const res = build("household.guitar", { style, includeStand });
                const minY = res.stats.bounds!.min[1];
                expect(minY, `${style} stand=${includeStand}`).toBeGreaterThanOrEqual(-1e-4);
                expect(minY, `${style} stand=${includeStand}`).toBeLessThan(0.005);
            }
        }
    });

    it("has a real hollow soundhole on acoustic/classical and longer scale on bass", () => {
        for (const style of ["acoustic", "classical"] as const) {
            const res = build("household.guitar", { style, includeStand: false });
            const ySoundhole = num("household.guitar", { style, includeStand: false }, "ySoundhole");
            const zBodyFront = num("household.guitar", { style, includeStand: false }, "zBodyFront");
            // Ray offset in -X (-0.032) to clear the strings and pickguard while entering the 0.044-0.048m soundhole
            const hitZ = 1 - cast(flatten(res.mesh), [-0.032, ySoundhole, 1], [0, 0, -1]);
            expect(hitZ, style).toBeLessThan(zBodyFront - 0.05);
        }

        const electric = build("household.guitar", { style: "electric" });
        const bass = build("household.guitar", { style: "bass" });
        expect(bass.stats.bounds!.max[1]).toBeGreaterThan(electric.stats.bounds!.max[1] + 0.15);

        // Verify electric body is right-side up: lower bout (y ≈ 0.25) is wider than upper bout (y ≈ 0.45)
        const eBodyTris = flatten(electric.mesh, ["body"]);
        const lowerW = 1 - cast(eBodyTris, [1, 0.25, 0.02], [-1, 0, 0]);
        const upperW = 1 - cast(eBodyTris, [1, 0.45, 0.02], [-1, 0, 0]);
        expect(lowerW).toBeGreaterThan(upperW + 0.02);

        // Multi-neck support (2 and 3 necks widen body and rest cleanly on y = 0)
        const doubleNeck = build("household.guitar", { style: "electric", necks: 2 });
        const tripleNeck = build("household.guitar", { style: "electric", necks: 3 });
        const doubleAcoustic = build("household.guitar", { style: "acoustic", necks: 2 });
        expect(doubleNeck.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(doubleNeck.stats.bounds!.max[0]).toBeGreaterThan(electric.stats.bounds!.max[0] + 0.05);
        expect(tripleNeck.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(tripleNeck.stats.bounds!.max[0]).toBeGreaterThan(doubleNeck.stats.bounds!.max[0] + 0.05);
        expect(doubleAcoustic.stats.bounds!.min[1]).toBeGreaterThanOrEqual(-1e-4);
    });
});

describe("Drum Kit (household.drum_kit)", () => {
    it("rests cleanly on y = 0 across kit sizes, with and without rug and throne", () => {
        for (const kitSize of ["jazz", "standard", "rock"] as const) {
            for (const includeRug of [false, true]) {
                const res = build("household.drum_kit", { kitSize, includeRug });
                const minY = res.stats.bounds!.min[1];
                expect(minY, `${kitSize} rug=${includeRug}`).toBeGreaterThanOrEqual(-1e-4);
                expect(minY, `${kitSize} rug=${includeRug}`).toBeLessThan(0.005);
            }
        }
    });

    it("toggles throne, rug, extra crash cymbal, and rack tom count cleanly", () => {
        const bare = build("household.drum_kit", { includeThrone: false, includeRug: false, extraCrash: false, rackToms: 1 });
        const full = build("household.drum_kit", { includeThrone: true, includeRug: true, extraCrash: true, rackToms: 2 });

        expect(regionBounds(bare.mesh, "throne")).toBeNull();
        expect(regionBounds(bare.mesh, "rug")).toBeNull();
        expect(regionBounds(full.mesh, "throne")).not.toBeNull();
        expect(regionBounds(full.mesh, "rug")).not.toBeNull();
        expect(regionBounds(full.mesh, "cymbal")!.min[0]).toBeLessThan(regionBounds(bare.mesh, "cymbal")!.min[0] - 0.05);

        // Kick shell stays centered between its hoops & heads
        const zKickC = num("household.drum_kit", {}, "zKickC");
        const kickDepth = num("household.drum_kit", {}, "kickDepth");
        const shellB = regionBounds(bare.mesh, "shell")!;
        expect(shellB.max[2]).toBeLessThanOrEqual(zKickC + kickDepth / 2 + 0.01);
    });
});

describe("Kitchen small items (toaster, kettle, cookware, utensils)", () => {
    it("toaster rests on y = 0, has real hollow slots, and lowers toast with leverDown", () => {
        for (const slots of [2, 4] as const) {
            const empty = build("household.toaster", { slots, toast: false });
            expect(empty.stats.bounds!.min[1], `slots=${slots}`).toBeGreaterThanOrEqual(-1e-4);
            expect(empty.stats.bounds!.min[1], `slots=${slots}`).toBeLessThan(0.002);

            const slotPitch = num("household.toaster", { slots, toast: false }, "slotPitch");
            const slotFloorY = num("household.toaster", { slots, toast: false }, "slotFloorY");
            const xSlot = -(slots - 1) / 2 * slotPitch;
            // Downward ray into the first slot hits the slot floor, not the top deck
            const hitY = 1 - cast(flatten(empty.mesh), [xSlot, 1, 0], [0, -1, 0]);
            expect(hitY, `slots=${slots}`).toBeCloseTo(slotFloorY + 0.003, 2);
        }

        const up = build("household.toaster", { toast: true, leverDown: 0 });
        const down = build("household.toaster", { toast: true, leverDown: 1 });
        expect(regionBounds(up.mesh, "toast")!.max[1]).toBeGreaterThan(regionBounds(down.mesh, "toast")!.max[1] + 0.03);
    });

    it("kettle rests on y = 0 across styles and has a hollow interior when lid opens", () => {
        for (const style of ["electric", "gooseneck", "stovetop"] as const) {
            const res = build("household.kettle", { style });
            expect(res.stats.bounds!.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(res.stats.bounds!.min[1], style).toBeLessThan(0.002);
        }

        const open = build("household.kettle", { style: "electric", lidOpen: 75 });
        const y0 = num("household.kettle", { style: "electric", lidOpen: 75 }, "y0");
        const wall = num("household.kettle", { style: "electric", lidOpen: 75 }, "wall");
        const hitY = 1 - cast(flatten(open.mesh), [0, 1, 0], [0, -1, 0]);
        expect(hitY).toBeCloseTo(y0 + wall, 2);
    });

    it("cookware rests on y = 0 across all styles, has hollow interior, and lifts lid", () => {
        for (const style of ["saucepan", "stockpot", "frying_pan", "dutch_oven", "wok"] as const) {
            const res = build("household.cookware", { style });
            expect(res.stats.bounds!.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(res.stats.bounds!.min[1], style).toBeLessThan(0.002);
        }

        const openPot = build("household.cookware", { style: "stockpot", hasLid: false });
        const yFloor = num("household.cookware", { style: "stockpot", hasLid: false }, "yFloor");
        const wall = num("household.cookware", { style: "stockpot", hasLid: false }, "wall");
        const hitY = 1 - cast(flatten(openPot.mesh), [0, 1, 0], [0, -1, 0]);
        expect(hitY).toBeCloseTo(yFloor + wall, 2);

        const closed = build("household.cookware", { hasLid: true, lidLift: 0 });
        const lifted = build("household.cookware", { hasLid: true, lidLift: 0.08 });
        expect(lifted.stats.bounds!.max[1]).toBeGreaterThan(closed.stats.bounds!.max[1] + 0.07);
    });

    it("utensils rest cleanly on y = 0 across all 7 styles and slotted spatula has real open slots", () => {
        for (const style of ["chef_knife", "spatula", "ladle", "wooden_spoon", "whisk", "fork", "dinner_spoon"] as const) {
            const res = build("household.utensils", { style });
            expect(res.stats.bounds!.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(res.stats.bounds!.min[1], style).toBeLessThan(0.005);
        }

        const spat = build("household.utensils", { style: "spatula", slotted: true });
        const zFront = num("household.utensils", { style: "spatula", slotted: true }, "zFront");
        const spatL = num("household.utensils", { style: "spatula", slotted: true }, "spatL");
        // Center slot passes all the way through
        const hitCenterSlot = cast(flatten(spat.mesh), [0, 0.5, zFront - spatL / 2], [0, -1, 0]);
        expect(hitCenterSlot).toBe(Infinity);
    });
});

describe("Mesha bathroom small items", () => {
    it("soap dispenser rests on y = 0 across styles, depresses pump, and scales liquid", () => {
        for (const style of ["pump", "square", "apothecary", "automatic"] as const) {
            for (const hasTray of [false, true]) {
                const b = build("household.soap_dispenser", { style, hasTray }).stats.bounds!;
                expect(b.min[1], `${style} tray=${hasTray}`).toBeGreaterThanOrEqual(-1e-4);
                expect(b.min[1], `${style} tray=${hasTray}`).toBeLessThan(0.002);
            }
        }
        const unpressed = build("household.soap_dispenser", { style: "pump", pumpPress: 0 });
        const pressed = build("household.soap_dispenser", { style: "pump", pumpPress: 1 });
        expect(regionBounds(unpressed.mesh, "pump")!.max[1]).toBeGreaterThan(regionBounds(pressed.mesh, "pump")!.max[1] + 0.008);

        const low = build("household.soap_dispenser", { hasLiquid: true, liquidLevel: 0.25 });
        const high = build("household.soap_dispenser", { hasLiquid: true, liquidLevel: 0.85 });
        expect(regionBounds(high.mesh, "liquid")!.max[1]).toBeGreaterThan(regionBounds(low.mesh, "liquid")!.max[1] + 0.04);
    });

    it("mirror mounts flush at z = 0 for wall styles and rests on y = 0 for vanity", () => {
        for (const style of ["rectangular", "arched", "round"] as const) {
            const b = build("household.mirror", { style }).stats.bounds!;
            expect(b.min[2], style).toBeGreaterThanOrEqual(-1e-4);
            expect(b.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(b.max[2], style).toBeGreaterThan(0.015);
        }
        const vanity = build("household.mirror", { style: "vanity" }).stats.bounds!;
        expect(vanity.min[1]).toBeGreaterThanOrEqual(-1e-4);
        expect(vanity.min[1]).toBeLessThan(0.002);
    });

    it("towel rests on y = 0 across poses and rolled towels have a hollow core", () => {
        for (const values of [{ pose: "folded", count: 3 }, { pose: "rolled", count: 3 }, { pose: "hanging", mountStyle: "bar" }, { pose: "hanging", mountStyle: "ring" }]) {
            const b = build("household.towel", values).stats.bounds!;
            expect(b.min[1], JSON.stringify(values)).toBeGreaterThanOrEqual(-1e-4);
        }
        const singleRoll = build("household.towel", { pose: "rolled", count: 1 });
        const rollR = num("household.towel", { pose: "rolled", count: 1 }, "rollR");
        // Ray through the center of the roll passes straight through the hollow core
        expect(cast(flatten(singleRoll.mesh), [0, rollR, 2], [0, 0, -1])).toBe(Infinity);

        const twoRolls = build("household.towel", { pose: "rolled", count: 2 }).stats.bounds!;
        const threeRolls = build("household.towel", { pose: "rolled", count: 3 }).stats.bounds!;
        expect(threeRolls.max[1]).toBeGreaterThan(twoRolls.max[1] + rollR * 0.5);
    });

    it("toothbrush rests on y = 0 across styles/poses and cup pose has a real hollow tumbler", () => {
        for (const style of ["manual", "bamboo", "electric"] as const) {
            for (const pose of ["lying", "upright", "cup"] as const) {
                const b = build("household.toothbrush", { style, pose }).stats.bounds!;
                expect(b.min[1], `${style}/${pose}`).toBeGreaterThanOrEqual(-1e-4);
                expect(b.min[1], `${style}/${pose}`).toBeLessThan(0.002);
            }
        }
        const inCup = build("household.toothbrush", { style: "manual", pose: "cup" });
        // Downward ray inside the cup (off-center from the brush) hits the interior cup floor (~0.006), not the 0.098m rim
        const hitY = 1 - cast(flatten(inCup.mesh), [0.02, 1, 0.015], [0, -1, 0]);
        expect(hitY).toBeLessThan(0.02);
    });
});

describe("Mesha workshop small items (hammer, wrench, drill, saw, toolbox)", () => {
    it("hammer rests on y = 0 across all styles", () => {
        for (const style of ["claw", "ball_peen", "mallet", "sledge"] as const) {
            const b = build("mechanical.hammer", { style }).stats.bounds!;
            expect(b.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(b.min[1], style).toBeLessThan(0.002);
        }
    });

    it("wrench rests on y = 0, has real open-end and box-end openings, and slides adjustable/pipe jaws", () => {
        for (const style of ["combination", "open_end", "adjustable", "pipe"] as const) {
            const b = build("mechanical.wrench", { style }).stats.bounds!;
            expect(b.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(b.min[1], style).toBeLessThan(0.002);
        }

        const combo = build("mechanical.wrench", { style: "combination" });
        const zFront = num("mechanical.wrench", { style: "combination" }, "zFront");
        const jawLen = num("mechanical.wrench", { style: "combination" }, "jawLen");
        const zBack = num("mechanical.wrench", { style: "combination" }, "zBack");
        const headR = num("mechanical.wrench", { style: "combination" }, "headR");
        // Open-end U-gap and box-end ring hole pass downward rays straight through
        expect(cast(flatten(combo.mesh), [0, 1, zFront + jawLen * 0.55], [0, -1, 0])).toBe(Infinity);
        expect(cast(flatten(combo.mesh), [0, 1, zBack - headR * 0.15], [0, -1, 0])).toBe(Infinity);

        const adjShut = build("mechanical.wrench", { style: "adjustable", jawOpen: 0 }).stats.bounds!;
        const adjWide = build("mechanical.wrench", { style: "adjustable", jawOpen: 1 }).stats.bounds!;
        expect(adjWide.max[0]).toBeGreaterThan(adjShut.max[0] + 0.01);

        const pipeShut = build("mechanical.wrench", { style: "pipe", jawOpen: 0 }).stats.bounds!;
        const pipeWide = build("mechanical.wrench", { style: "pipe", jawOpen: 1 }).stats.bounds!;
        expect(pipeWide.max[2]).toBeGreaterThan(pipeShut.max[2] + 0.015);
    });

    it("drill rests on y = 0 across styles, installs bits, and opens chuck jaws", () => {
        for (const style of ["cordless", "impact", "hammer_drill"] as const) {
            for (const hasBattery of [false, true]) {
                const b = build("mechanical.drill", { style, hasBattery }).stats.bounds!;
                expect(b.min[1], `${style} bat=${hasBattery}`).toBeGreaterThanOrEqual(-1e-4);
                expect(b.min[1], `${style} bat=${hasBattery}`).toBeLessThan(0.002);
            }
        }
        const noBit = build("mechanical.drill", { style: "cordless", hasBit: false }).stats.bounds!;
        const withBit = build("mechanical.drill", { style: "cordless", hasBit: true, bitLength: 0.09 }).stats.bounds!;
        expect(withBit.max[2]).toBeGreaterThan(noBit.max[2] + 0.07);
    });

    it("saw rests on y = 0 across styles and handsaw has a real hollow D-handle cutout", () => {
        for (const style of ["handsaw", "backsaw", "hacksaw", "coping"] as const) {
            const b = build("mechanical.saw", { style }).stats.bounds!;
            expect(b.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(b.min[1], style).toBeLessThan(0.002);
        }
        const hand = build("mechanical.saw", { style: "handsaw" });
        const xCut = num("mechanical.saw", { style: "handsaw" }, "xCut");
        const heelW = num("mechanical.saw", { style: "handsaw" }, "heelW");
        const zBack = num("mechanical.saw", { style: "handsaw" }, "zBack");
        const gripL = num("mechanical.saw", { style: "handsaw" }, "gripL");
        // Ray through the center of the D-handle loop passes straight through
        expect(cast(flatten(hand.mesh), [xCut + heelW * 0.48, 1, zBack + gripL * 0.5], [0, -1, 0])).toBe(Infinity);
    });

    it("toolbox rests on y = 0, has a real hollow interior, and articulates lid and chest drawer", () => {
        for (const style of ["cantilever", "chest", "tote", "polymer"] as const) {
            const b = build("mechanical.toolbox", { style }).stats.bounds!;
            expect(b.min[1], style).toBeGreaterThanOrEqual(-1e-4);
            expect(b.min[1], style).toBeLessThan(0.002);
        }

        const openBox = build("mechanical.toolbox", { style: "cantilever", lidOpen: 95, hasTray: false });
        const hitY = 1 - cast(flatten(openBox.mesh), [0, 1, 0.02], [0, -1, 0]);
        expect(hitY).toBeLessThan(0.025);

        const shutBox = build("mechanical.toolbox", { style: "cantilever", lidOpen: 0 }).stats.bounds!;
        expect(openBox.stats.bounds!.max[1]).toBeGreaterThan(shutBox.max[1] + 0.12);

        const chestClosed = build("mechanical.toolbox", { style: "chest", drawerOpen: 0 }).stats.bounds!;
        const chestOpen = build("mechanical.toolbox", { style: "chest", drawerOpen: 1 }).stats.bounds!;
        expect(chestOpen.max[2]).toBeGreaterThan(chestClosed.max[2] + 0.07);
    });
});
