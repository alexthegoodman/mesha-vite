# Mesha Object Authoring Standards

We do one object at a time usually, and we focus on realism and beauty, as well as customization. Ideally, each library object has at least a dozen configurable parameters, but some have over upwards of 40 parameters, depending on the complexity and scale of the object at hand.

This document codifies the design, geometry, material, and testing standards for procedural `ObjectDef` assets in `src/mesha/library/`.

---

## 1. File Layout & Registration

- **Location:** `src/mesha/library/<snake_case>.ts`, exporting a single `ObjectDef` (plus any local helper components if needed).
- **Registration:** Import and add to `LIBRARY` in [src/mesha/library/index.ts](src/mesha/library/index.ts).
- **ID & Category:**
  - `id`: `<category_lower>.<snake_case>` (e.g. `street.vending_machine`, `furniture.table`). Reusable sub-parts use `component.<name>` with `component: true`.
  - `category`: Match an existing category (`People`, `Furniture`, `Household`, `Architecture`, `Transport`, `Street`, `Mechanical`, `Nature`, `Components`).
  - `tags` & `description`: Include search-friendly keywords and a concise one-line summary.
- **Plain JSON Data:** Every `ObjectDef` must survive `JSON.parse(JSON.stringify(def))` (no functions, class instances, or `undefined` values).

---

## 2. Scale, Orientation & Placement

- **Units:** Meters (`unit: "m"`) for dimensions, degrees (`unit: "°"`) for angles.
- **Orientation:** Front faces **`+Z`**, upright along **`+Y`**, centered on **`X = 0`** (and centered on `Z = 0` where symmetric).
- **Floor Contact:** Standing objects rest cleanly on **`y = 0`** (`bounds.min[1] >= 0`, using `rest: true` on composed sub-objects when needed).

---

## 3. Parameters, Derived Math & Rules

- **`featured` & `groups`:** List the most impactful 5–8 parameters in `featured`, and organize all parameters into clear `groups` (typically `size`, `layout`/`build`, `details`, `materials`).
- **Dynamic Ranges & Visibility:** Use `min`/`max` expressions and `visibleIf` so irrelevant controls hide cleanly when a style or toggle disables them.
- **`derived`:** Compute shared clearances, wall thicknesses, bay heights, and spacing in `derived` rather than duplicating math across nodes.
- **`rules`:** Add parameter-level `rules` with clear user-facing `message` strings to prevent clipping, negative dimensions, or impossible proportions.

---

## 4. Geometry Craft & Node Expressions

- **Real Openings & Enclosures:** Build hollow bays, rooms, and recesses from walls/frames/bezels rather than placing a dark box on top of a solid block—especially behind `glass.window*` panes or behind moving doors, drawers, and flaps.
- **Secondary Detail & Bevels:** Avoid raw sharp boxes for hero silhouettes. Use `radius` on `mesh.box`, `bevel` on `mesh.cylinder`/`mesh.extrude`, leveling feet, trim bezels, hardware (`component.handle`, `component.hinge`), vents/louvers, and interior fittings.
- **`when` vs. `keep` in `repeat`:**
  - `when` is evaluated **once** for the whole node before `repeat` runs (never reference `index`, `t`, or `count` in `when`).
  - `keep` is evaluated **per copy** inside `repeat` (use `keep` for per-instance filtering like `rand(index) < stocking`).
  - Never name a parameter or `derived` value `index`, `t`, or `count` if used in a `repeat` node.
- **Catalog Discipline:** Check [src/mesha/mesha_catalog.ts](src/mesha/mesha_catalog.ts) first. Only add a new catalog node when a shape genuinely cannot be expressed cleanly with existing primitives, curves, sweeps, lofts, or deformers.

---

## 5. Semantic Regions, Materials & Presets

- **Semantic `regions`:** Assign every node a meaningful region (`body`, `trim`, `interior`, `glass`, `glow`, `dark`, etc.) bound to a material parameter (`=bodyFinish`) or a fixed preset from [src/mesha/mesha_materials.ts](src/mesha/mesha_materials.ts).
- **Allow-lists:** Every material parameter's `materials` array must include every preset family or ID used by its `presets` (otherwise `resolveParams` will silently clamp the preset back to the default).
- **Multi-Setting Presets:** Include 3–5 curated `presets` spanning distinct styles/settings (e.g., modern, retro, cyberpunk, wasteland) and verify none violate `rules`.

---

## 6. Verification Standard

Every new or modified object must pass all of the following before completion:

1. **Object-Specific Tests** (e.g., in [tests/mesha_furnishings.test.ts](tests/mesha_furnishings.test.ts)):
   - Verify floor contact (`min[1] >= -1e-4`), real openings/recesses via raycasting (`cast`), and articulated parts (doors, drawers, flaps, shelves).
2. **Library & Fuzzer Tests** ([tests/mesha.test.ts](tests/mesha.test.ts)):
   - JSON round-trip check.
   - `validateDefinition(def, lookupObject)` returns `[]`.
   - Every preset holds its exact values under `resolveParams` and has `ruleViolations === []`.
   - `fuzz(def, lookupObject, { pairs: 12, random: 16 })` passes `checkGeometry` (`ready: true`).
   - Quick targeted run: `npx vitest run tests/mesha.test.ts -t "<object_id>|plain JSON|no definition problems|presets hold"`
3. **Typecheck & Production Build:**
   - `npm run build` (`tsc && vite build`) exits with code `0`.
