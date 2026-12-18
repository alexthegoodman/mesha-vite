# Mesha CLI + Studio

With Mesha, you can procedurally generate endless 3D models according to your desired look and feel, as well as procedurally generate all kinds of game code, to get yourself started.

You can test and try all the models here: https://mesha.indie-machine.com/

Hand the CLI to your agent, or take the helm yourself!

The `scaffold` command enables you to quickly create a WebGPU game, without relying on an outdated framework or clunky engine. Rather, you and your agent can easily edit all the code
brought into the game. This means quick starts, fast prototyping, and less time / tokens spent on common functionality.

## Installation

Run directly with `npx`:

```bash
npx mesha-cli list
```

```bash
npx mesha-cli scaffold list
```

Or install globally:

```bash
npm install -g mesha-cli
```

Requires Node.js 22 or newer.


## Usage Examples

USAGE:
```
  mesha list [options]               List available library objects or scenes
  mesha inspect <id> [options]       Show parameters, ranges, presets, and rules
  mesha export [<id>] [options]      Export one or a batch of GLB models
  mesha npc <subcmd> [options]       Compile WIR 0.2 NPC AI programs (.npc / .wir)
  mesha scaffold <subcmd> [options]  Scaffold modular WebGPU + WGSL game projects
```

LIST OPTIONS:
```
  --category <cat>                   Filter objects by category
  --query <text>                     Search id, name, description, and tags
  --include-components               Include reusable component definitions
  --scenes                           List procedural scenes instead of objects
  --materials                        List available PBR material sets in ./materials
  --json                             Output machine-readable JSON
```

INSPECT OPTIONS:
```
  --scene                            Inspect a scene instead of an object
  --params <json>                    Override parameter values before resolving bounds
  --json                             Output machine-readable JSON
```

EXPORT OPTIONS:
```
  --scene                            Export a scene instead of an object
  --out <path>                       Output .glb file (single) or directory (batch, default: ./out)
  --name <pattern>                   Batch filename template (default: {id}_{index}.glb or {id}_s{seed}_{index}.glb)
                                     Tokens: {id}, {index}, {seed}, {preset}
  --preset <name>                    Start from a named preset
  --param <k=v>                      Set parameter value (repeatable)
  --params <json>                    JSON object of parameter values
  --range <k=spec>                   Parameter range sweep (repeatable; Cartesian product)
                                     Formats: min..max:step | min..max#count | v1,v2,v3
  --vary <N>                         Generate N valid seeded variations per configuration
  --amount <0..1>                    Variation strength (default: 0.7)
  --seed <int>                       Starting variation seed (default: 1)
  --lock <idOrGroup>                 Lock parameter id or "group:<id>" during --vary (repeatable)
  --config <file.json>               Run a batch manifest JSON file ({ outDir?, jobs: [...] } or ExportJob[])
  --skip-invalid                     Skip combinations that violate object rules
  --strict                           Abort with non-zero exit code on any rule violation
  --dry-run                          Resolve parameters & check rules without writing GLBs
  --pbr                              Auto-apply matching PBR textures from ./materials
  --material <region=name>           Assign a PBR material to a part/region (repeatable; "*" for all)
  --materials <json>                 JSON map of { region: pbrMaterial } overrides
  --materials-dir <path>             Custom directory of PBR material folders (default: ./materials)
  --no-height                        Omit height.png from GLB material extras
  --json                             Output machine-readable JSON summary
```

EXAMPLES:
```
  mesha list --category Furniture --json
  mesha inspect furniture.table --json
  mesha export furniture.table --out ./table.glb
  mesha export furniture.table --range width=0.8..1.6:0.4 --range legStyle=tapered,turned --out ./out --json
  mesha export furniture.chair --vary 5 --amount 0.6 --seed 10 --out ./chairs
  mesha export --config ./batch.json --json
```

## Game Scaffolding (WebGPU + WGSL)

Initialize zero-dependency TypeScript + Vite + WebGPU game projects and inject modular subsystems with automatic dependency resolution, seam wiring, and WGSL uniform alignment checks.

```
  mesha scaffold new <name> [options]       Create a new WebGPU + WGSL game project
  mesha scaffold add <module...> [options]  Add modules and wire them into seams
  mesha scaffold list [category] [options]  List available scaffold modules
  mesha scaffold inspect [options]          Map active modules, seams, and uniforms
  mesha scaffold check [options]            Validate seam integrity and WGSL uniform alignment
```

SCAFFOLD OPTIONS:
```
  --preset <blank|fps|third-person|top-down>  Starter module bundle for `new` (default: blank)
  --loop <fixed|variable>                     Game loop mode for `new` (default: fixed)
  --out <dir>                                 Target directory for `new` (default: ./<name>)
  --root <dir>                                Project directory for add/inspect/check (default: .)
  --explain <module>                          Show module API, uniforms, and seam hooks
  --dry-run                                   Preview changes without writing files
  --json                                      Output machine-readable JSON
```

EXAMPLES:
```bash
# List available scaffold modules or inspect a module before adding
mesha scaffold list --json
mesha scaffold --explain camera-fps

# Create an FPS WebGPU starter project and add extra systems
mesha scaffold new my-game --preset fps --loop fixed
mesha scaffold add ecs glb-loader ui-hud inventory dialogue-system --root ./my-game

# Inspect active seams/shaders and validate WGSL uniform buffer alignment
mesha scaffold inspect --root ./my-game --json
mesha scaffold check --root ./my-game
```

## NPC AI Compiler

Instead of brittle, deeply nested `if/else` trees, write NPC brains and local grid senses as **WIR 0.2** declarative `.npc` programs (response curves, spatial gradients, scored options, and tie-broken winners) and compile them into exact, zero-dependency ReLU networks. This is our highly recommended approach to NPC AI logic, as it is much more natural and realistic than state machines, 
nested conditionals, and behavior trees. However, it may require an agent to comprehend.

These NPC programs are very efficient. It's no problem running hundreds of NPCs per second on iGPU.

```bash
mesha npc compile <file.npc> [options]
```

NPC OPTIONS:
```
  -o, --out <path>           Output JSON path (default: <input>.json)
  --format <sparse|dense>    Weight JSON layout (default: sparse)
  --tol <number>             Assert check tolerance (default: 1e-6)
  --dry-run                  Compile and verify asserts without writing output
  --json                     Output machine-readable JSON summary
```

EXAMPLES:
```bash
# Compile a tactical NPC brain to sparse JSON (smallest & fastest at runtime)
npx mesha-cli npc compile ./tests/fixtures/npc/grunt_brain.npc -o ./grunt_brain.json

# Compile a grid sense / pathfinding stencil to dense JSON
npx mesha-cli npc compile ./tests/fixtures/npc/path.npc --format dense -o ./path.json

# Validate syntax and inline asserts without writing a file
npx mesha-cli npc compile ./my_npc.npc --dry-run --json
```

### Writing `.npc` Programs (WIR 0.2)

Every `.npc` file starts with the header `wir 0.2`. Comments start with `#`. Long statements can wrap across indented lines beginning with `+` or `-`. Rational literals like `1/3` are supported.

#### 1. Scalar programs (NPC brains)

Declare bounded scalar inputs with `R1 in [lo, hi]`, build intermediate expressions with `let`, define `output`s, and verify behavior at compile time with `assert`:

```text
wir 0.2

# Inputs: declare intervals so select() and mul/clip stay bounded & exact
input hp: R1 in [1, 12]
input ammo: R1 in [0, 6]
input dist: R1 in [0, 40]
input seen: R1 in [0, 1]

# Response curves instead of nested conditionals
let empty = relu(1 - ammo)
let fear = 2*relu(8 - hp) + 2*relu(4 - hp) + 7*empty
let retreat = clip(fear - 3, 0, 10)
let advance = clip(dist - 8 - fear, -4, 4)

# Score options and pick the winner
let s_hold = 5*and(seen, ge(ammo, 1), le(dist, 18))
let s_back = retreat - advance
let w_hold = gt(s_hold, s_back)

output hold = w_hold
output flee = not(w_hold)
output fire = and(seen, ge(ammo, 1), le(dist, 18))

assert fire(10, 4, 12, 1) == 1
assert fire(10, 0, 12, 1) == 0
```

All inputs in a program must be either **all `R1`** (scalar MLP) or **all `grid`** (spatial stencil). Declare all `input` statements before any `let` or `output`.

#### 2. Grid programs (sense windows & pathfinding stencils)

A `grid` program defines one cell's local rule, evaluated at every cell `(row, col)` (or only at an NPC's own cell via `evalAt`). Reads use integer offsets `[dy, dx]` in `-16..16` (`[-1, 0]` is one row up, `[0, 1]` is one column right). Specify `pad v` for out-of-bounds reads:

```text
wir 0.2
input d: grid in [0, 64] pad 64
input wall: grid in [0, 1] pad 1
input goal: grid in [0, 1] pad 0

let best = min(min(d[-1, 0], d[1, 0]), min(d[0, -1], d[0, 1]))
output d2 = clip(1 + best + 64*wall - 129*goal, 0, 64)
```

In grid programs, a `let` can also be read at an offset (e.g. `diff[-1, 0]`), which re-lowers its expression with every read shifted by that offset. Note: `assert` and `conserve` are not supported on grid programs.

#### 3. Built-in combinators & operators

Arithmetic: `+`, `-`, `*`, `/` (`/` requires a nonzero constant divisor).

Multiplying two non-constant expressions (`a * b`) works **only when one factor has at most 3 integer values** (integer interval bounds with `hi - lo <= 2`, e.g. `[-1, 1]` grades or `[0, 1]` bits) and the other factor is bounded. For general `bit * value`, use `select(c, value, 0)`.

| Function | Meaning / notes |
| --- | --- |
| `relu(x)` | `max(x, 0)`; folded away automatically when its sign is fixed on the domain |
| `abs(x)` | `|x|` |
| `unit(x)` | Always emits one hidden unit holding `x` (`relu(x - lo) + lo`); requires a lower bound |
| `min(a, b, ...)`, `max(a, b, ...)` | 2 or more arguments |
| `clip(x, lo, hi)` | Clamps `x` to constant bounds `lo <= hi` |
| `step(x)` | `clip(x, 0, 1)` (0 at `x <= 0`, 1 at `x >= 1`, linear ramp between) |
| `gt(a, b)`, `ge(a, b)`, `lt(a, b)`, `le(a, b)`, `eq(a, b)` | Step-based comparisons; exact when `a - b` is an integer |
| `and(a, b, ...)`, `or(a, b, ...)`, `not(a)` | Exact on `{0, 1}` bits |
| `select(c, a, b)` | `a` when bit `c = 1`, else `b`; requires bounded intervals on `a - b` |

#### 4. Typical NPC design pattern (for agents & humans)

1. **Separate sensing from deciding:** Write a small `grid` sense program (`tactics_sense.npc`, `ant_sense.npc`) that reads local distance/exposure/wall/ally fields and outputs compact gradients (`-1, 0, 1`) and booleans (`0, 1`).
2. **Write the brain with response curves:** Feed the sense outputs plus internal state (`hp`, `ammo`, `hunger`, previous option one-hot `o0..oN` for inertia) into `relu`/`clip` curves (e.g., `fear`, `approach`, `cover`, `peek`).
3. **Combine drives × gradients cleanly:** Multiply bounded drives by `{-1, 0, 1}` gradients (`approach*gp0 + cover*gc0 + peek*e0`) — exact in one layer via `mul_small`!
4. **Pick a deterministic winner (argmax):** Turn each option's score into a unique tie-broken key (`key_i = N * relu(s_i + offset) - bias_i`), compare pairs with `gt(key_i, key_j)`, and emit a one-hot `o2_0..o2_N` via `and(...)`.
5. **Test with `assert`:** Always pin key edge cases (empty ammo, blocked headings, low HP retreat, tie breaks) with `assert out(v1, v2, ...) == expected` in scalar brains — `mesha npc compile` fails immediately if any assertion disagrees.

Full worked examples live in `tests/fixtures/npc/`:
- Tactical AI: `tactics_sense.npc`, `grunt_brain.npc`, `rusher_brain.npc`, `sniper_brain.npc`
- Ant colony AI: `ant_sense.npc`, `ant_brain.npc`
- Shortest-path stencil: `path.npc`

#### 5. Output format & runtime usage

By default `mesha npc compile` emits **sparse** JSON (`format: "wir-sparse-weights"` or `"wir-sparse-stencil"`), where each layer row stores interleaved `[colIdx, weight, ...]` pairs omitting zeros. Pass `--format dense` for standard `{ W, b }` matrices (`"wir-deep-weights"` / `"wir-stencil-weights"`).

Run compiled networks with the zero-dependency evaluator in `src/npc/wir/runtime.ts` (accepts both sparse and dense JSON):

```ts
import { createNet, createStencil } from "./src/npc/wir";
import brainJson from "./grunt_brain.json";
import senseJson from "./tactics_sense.json";

const brain = createNet(brainJson);
const sense = createStencil(senseJson);

// Read senses at an NPC's grid cell, or apply to the entire grid:
const senses = sense.evalAt([dp, dc, exp, wall, ally], height, width, row, col);
const out = brain.eval(inputs); // Float64Array (reused buffer; copy if keeping)
```

> **Note:** Not included in the TypeScript v0.2 compiler: `conserve` proofs, WIR 0.1 / 0.3 / codebooks, LP superposition, decompilation, and `.safetensors`/`.npz` binary I/O.

## PBR Materials

By default, `mesha export` bakes each part's built-in `MaterialPreset` as a compact 4×4 color texture in the GLB. You can also embed full PBR texture sets from `./materials` (or a custom directory via `--materials-dir`):

- **List available material sets**: `mesha list --materials`
- **Auto-apply matching PBR maps (`--pbr`)**: Maps each part's `MaterialPreset` (e.g., `masonry.concrete`, `metal.steel`, `wood.oak`, `composite.slate`) to its corresponding folder in `./materials`. Unmapped presets (such as glass, emissive `glow.*`, and `paint.*`) fall back to flat PBR factors.

- **Override specific regions (`--material` / `--materials`)**: Assign a material folder to a named part region (or `*` for all regions), or pass `none` / `flat` to keep a region as flat PBR. Explicit overrides take precedence over `--pbr` and can also be used without `--pbr`.

- **Omit height maps (`--no-height`)**: Excludes `height.png` from GLB material extras for smaller files.

- **Batch manifests (`--config`)**: Supports `"pbr": true`, `"materials": { "<region>": "<folder>" }`, `"materialsDir": "<path>"`, and `"noHeight": true` at the top level or per job.


```bash
# Auto-apply matching PBR maps from ./materials
mesha export architecture.city_block --preset "Concrete block" --pbr --out ./tower.glb

# Override specific part regions (or "*" for all parts)
mesha export furniture.table --material top=wood-walnut --material legs=brushed-metal --out ./table.glb

# Batch-export a scene manifest with PBR materials
mesha export --config ./example-scenes/cyberpunk-scene/manifest.json --pbr
```

Each folder under `./materials/<name>/` expects `basecolor.png` (sRGB) and optional `normal.png` (+Y OpenGL tangent-space), `roughness.png`, `metallic.png`, and `height.png` (linear).


### Discovering More Presets & Materials

Run `mesha inspect <id>` on any object or scene to see its full list of presets, valid material IDs, parameter ranges, and geometry rules before exporting:

```bash
mesha inspect nature.palm
mesha inspect architecture.house --json
```
## Complete Library

`npx mesha-cli list`

people.human         Human [People] (64 params, 9 presets)
  A person with an anatomical body and face, posable, dressed in physically draped clothes and shoes, with styled hair that moves.

people.combat_armor  Combat Armor [People] (12 params, 4 presets)
  A soldier's armor sized to the human: helmet and visor, plate carrier, pauldrons, belt pouches, knee pads and a glowing power pack.

people.warden_garb   Warden Garb [People] (11 params, 4 presets)
  A warrior-priest's garb from the kingdoms below, sized to the human: deep hood, mantle, glowing-eyed bronze mask, tabard with the river's emblem, bracers, a shoulder guard and a belt of river-water vials.

furniture.office_chair Office Chair [Furniture] (26 params, 4 presets)
  Task chair with star base and casters or four legs, curved back, arms and headrest.

furniture.table      Table [Furniture] (18 params, 4 presets)
  Rectangular, rounded, oval or round top on four legs or a pedestal.

furniture.resolute_desk Resolute Desk [Furniture] (15 params, 4 presets)
  The Resolute Desk: a double-pedestal oak partners desk with a hinged Presidential Seal modesty panel, tooled writing inlay, working lap and pedestal drawers, and stepped plinth base.

furniture.cabinet    Cabinet [Furniture] (25 params, 6 presets)
  Doors, drawers or open bays in a carcass on a plinth, legs or feet, with an optional worktop.

furniture.chair      Chair, Stool & Bench [Furniture] (25 params, 7 presets)
  Dining chairs, stools and benches: seat, legs, stretchers, back and arms.

furniture.sofa       Sofa & Armchair [Furniture] (20 params, 6 presets)
  Armchairs, loveseats and sofas: cushions, arms, back and legs.

furniture.bed        Bed [Furniture] (24 params, 6 presets)
  Single to king beds and bunks: frame, mattress, headboard, bedding and storage.

furniture.shelving   Bookshelf & Shelving [Furniture] (22 params, 5 presets)
  Panelled bookcase or open-frame rack, with optional books on the shelves.

furniture.workbench  Workbench [Furniture] (15 params, 5 presets)
  Woodshop, mechanic's rolling tool chest, or tech workbench with hollow drawer cabinet, pegboard, overhead light, and bench vise.

household.bottle     Bottle [Household] (17 params, 5 presets)
  Wine, beer, milk or apothecary bottle with label and cap.

household.mug        Mug [Household] (11 params, 4 presets)
  Hollow stoneware mug or cup with a loop or ear handle.

household.dish       Plate, Bowl & Tray [Household] (18 params, 8 presets)
  Plates, bowls, saucers and platters with real wall thickness, and serving trays.

household.book       Book [Household] (15 params, 5 presets)
  Hardcover, paperback or leather-bound book; standing, lying or open.

household.crate      Crate, Carton & Bin [Household] (17 params, 6 presets)
  Timber crate, cardboard carton or plastic tote: hollow, with lids, flaps and hand holes.

household.table_lamp Table Lamp [Household] (16 params, 5 presets)
  A sculpted table lamp with an open shade, turned base and metal fittings.

household.coffee_maker Coffee Maker [Household] (24 params, 5 presets)
  Compact, retro or cafe espresso machine with portafilters, steam wand and cup tray.

household.toaster    Toaster [Household] (17 params, 4 presets)
  2- or 4-slice pop-up toaster with real hollow slots, carriage lever, browning dial, and optional toast.

household.kettle     Kettle [Household] (14 params, 5 presets)
  Electric, gooseneck pour-over, or stovetop whistling kettle with hollow body, spout, handle, and lid.

household.cookware   Cookware (Pots & Pans) [Household] (15 params, 5 presets)
  Saucepans, stockpots, frying pans, Dutch ovens, and woks with hollow interiors, handles, and optional lids.

household.utensils   Kitchen Utensils [Household] (12 params, 6 presets)
  Chef's knife, spatula, ladle, wooden spoon, balloon whisk, fork, and dinner spoon.

household.desktop_computer Desktop Computer [Household] (22 params, 5 presets)
  Customizable desktop computer setup with recessed monitor, optional windowed PC tower, mechanical keyboard, and mouse.

household.laptop     Laptop [Household] (14 params, 4 presets)
  Articulated clamshell laptop with individual keycaps, trackpad, side ports, and recessed display.

household.desk_organizer Desk Organizer [Household] (10 params, 4 presets)
  Multi-compartment desk organizer with hollow pen cup, sticky-note bay, pens, and sliding drawer.

household.keyboard   Keyboard [Household] (13 params, 4 presets)
  Standalone mechanical, slim, or retro keyboard with keycaps, flip-out feet, and optional wrist rest.

household.notebook   Notebook [Household] (11 params, 4 presets)
  Spiral-bound or hardcover office notebook with page block, elastic band, and closed or open pose.

household.pen        Pen [Household] (10 params, 4 presets)
  Ballpoint, fountain, or technical pen with tapered barrel, pocket clip, and optional desk stand.

household.stapler    Stapler [Household] (9 params, 4 presets)
  Hinged desktop stapler with rubber base, chrome anvil plate, and articulated upper arm.

household.refrigerator Refrigerator [Household] (16 params, 5 presets)
  Top-freezer, French-door, or retro refrigerator with hollow bays, glass shelves, crisper drawers, and articulated doors.

household.stove      Kitchen Stove [Household] (17 params, 5 presets)
  Freestanding gas, induction, or retro kitchen range with hollow oven cavity, racks, glass-window door, burners, and warming drawer.

household.toilet     Toilet [Household] (17 params, 5 presets)
  Ceramic toilet with hollow bowl, water, hinged seat and lid, flush tank or commercial valve, and supply plumbing.

household.sink       Bathroom Sink [Household] (16 params, 5 presets)
  Bathroom sink with hollow basin, drain, faucet and handles, optional water, and pedestal, console, or vanity base.

household.bathtub    Bathtub [Household] (12 params, 5 presets)
  Freestanding, clawfoot, or alcove bathtub with hollow basin, drain, bathwater, faucet and handheld shower.

household.soap_dispenser Soap Dispenser [Household] (17 params, 5 presets)
  Countertop pump, square, apothecary, or touchless soap dispenser with optional liquid, label, and tray.

household.mirror     Mirror [Household] (15 params, 4 presets)
  Wall-mounted rectangular, arched, or round bathroom mirror, or a tilting countertop vanity mirror.

household.towel      Towel [Household] (12 params, 4 presets)
  Folded towel stack, rolled spa towels, or hanging towel on a wall bar or ring.

household.toothbrush Toothbrush [Household] (14 params, 4 presets)
  Manual, bamboo, or electric toothbrush with tufted bristles, optional charging dock, or tumbler cup.

household.potted_plant Potted Plant [Household] (12 params, 6 presets)
  A houseplant in a terracotta, glazed or concrete pot: fern, parlour palm, succulent, snake plant, topiary or tulips.

household.painting   Painting [Household] (16 params, 5 presets)
  A wall-mounted painting with a recessed canvas surface for artwork materials, customizable ornate/bevelled/shadowbox/arched frames, optional mat, glass, and brass nameplate.

household.grand_piano Grand Piano [Household] (18 params, 5 presets)
  Concert or baby grand piano with hollow curved rim, pierced harp plate, overstrung strings, 88 keys, articulated lid and prop stick, pedal lyre, and optional bench.

household.guitar     Guitar [Household] (13 params, 6 presets)
  Acoustic, classical, electric, or bass guitar (1 to 3 necks) with hollow soundhole or sculpted cutaway body, logarithmic frets, tuners, strings, and optional floor stand.

household.drum_kit   Drum Kit [Household] (15 params, 5 presets)
  Complete acoustic drum kit with kick drum and pedal, snare on stand, 1-2 rack toms, floor tom, hi-hat, crash and ride cymbals, optional extra crash, throne, and rug.

architecture.dome_building Dome Building [Architecture] (24 params, 5 presets)
  An empty domed hall with an open entrance, exterior columns and sculptural roof ribs.

architecture.rust_dome Rust Dome [Architecture] (42 params, 5 presets)
  A many-storeyed rusting dome: a concrete drum with real window openings under a ribbed steel shell with missing panels, a lobby behind half-open blast doors, decks round an atrium and lift core, and a beacon mast over the oculus.

architecture.house   House [Architecture] (63 params, 6 presets)
  A walkable residential house: centre hall and staircase, rooms on every storey, real doors and windows, porch, roof with dormers and chimneys.

architecture.white_house White House [Architecture] (36 params, 5 presets)
  The White House Executive Residence: three walkable storeys with State Rooms, elliptical South Bow, pedimented North Portico, semicircular South Portico with Truman Balcony, and roof balustrade.

architecture.oval_office Oval Office [Architecture] (21 params, 3 presets)
  The Oval Office: an elliptical neoclassical room with three tall South windows, four perimeter doors, North fireplace and mantelpiece, chair rail, crown cornice, and removable ceiling.

architecture.barn    Barn [Architecture] (37 params, 5 presets)
  A timber-framed barn with gambrel, gable or monitor roof, sliding or hinged X-braced doors, hayloft with ladder and hay hood, stalls, cupola and optional side lean-to.

architecture.grain_silo Grain Silo [Architecture] (23 params, 5 presets)
  A farm grain silo or steel grain bin with dome or conical roof, tension hoops, unloading chute, caged ladder, blower fill pipe and base auger.

architecture.water_tower Water Tower [Architecture] (24 params, 4 presets)
  An elevated water tower on braced trestle legs or a pedestal column with a cylindrical or timber-stave tank, conical or domed roof, catwalk, riser pipe and ladder.

architecture.windmill Windmill [Architecture] (20 params, 4 presets)
  A farmstead wind-pump lattice tower or masonry tower windmill with rotating multi-blade rotor or canvas sails, tail vane, platform deck, pump rod and ladder.

architecture.ruin    Ruined Wall [Architecture] (16 params, 5 presets)
  A broken masonry wall: brick or block courses down to a ragged top, shell holes, empty window openings, a return wall, a remnant floor slab with rebar and a rubble pile.

architecture.cave_dwelling Cavestone Dwelling [Architecture] (17 params, 5 presets)
  A carved-stone tower house of an underground kingdom: one to three tapering tiers under a dome or onion roof crowned by a glowing crystal, an arched doorway, round windows lit by river light or candles, lanterns, and an optional state of ruin.

architecture.river_shrine River Shrine [Architecture] (13 params, 5 presets)
  A round shrine to a sacred river: stepped platform, a ring of carved pillars under a lintel, a glowing basin with channels to the river, and a crystal-crowned spire. It can be shattered.

architecture.hab_lodge Hab Lodge [Architecture] (41 params, 5 presets)
  Interplanetary lodgings: a panelled habitat hull on landing legs with guest cabins off a central corridor, an airlock and boarding stair, a spiral stair between decks and an observation dome.

architecture.wasteland_depot Wasteland Depot [Architecture] (41 params, 5 presets)
  A fortified, half-wrecked steel warehouse: rusted corrugated cladding with missing and patched sheets, broken and boarded windows, a jammed roller door, a mezzanine over offices inside, and a watchtower, sandbags and razor wire outside.

architecture.arcane_emporium Arcane Emporium [Architecture] (39 params, 5 presets)
  A crooked magic shop: bay shop window and glazed door under a jettied, half-timbered upper floor, a stone tower with a spiral stair and a curled witch-hat roof, glowing crystals and a rune circle.

architecture.city_block City Building [Architecture] (27 params, 7 presets)
  A city building for any rectangular footprint: storeys of framed windows between piers and spandrels, shopfronts with awnings or a lobby on the ground floor, a cornice and parapet, and plant, a water tank or a stair house on the roof.

transport.street_car Street Car [Transport] (56 params, 5 presets)
  A tram from heritage trolley to articulated light rail: one to three sections on bogies, raked or bluff noses with a driver's cab at each end, plug, sliding or folding doors, see-through glazing and a fitted interior of seats, poles and lights, on an optional stretch of street or ballasted track.

transport.tractor    Tractor [Transport] (19 params, 5 presets)
  A farm tractor with lugged rear and steered front tires, sculpted hood and grille, exhaust stack, curved fenders, three-point hitch and open, ROPS or enclosed glass cab.

transport.forklift   Forklift [Transport] (20 params, 5 presets)
  A counterbalanced industrial forklift with telescoping mast, adjustable tapered forks, tilt cylinders, steered rear wheels, operator station, and overhead guard.

transport.excavator  Excavator [Transport] (17 params, 5 presets)
  A tracked hydraulic excavator with 360-degree slewing upper house, enclosed glass cab, optional dozer blade, gooseneck boom, dipper stick, and toothed bucket.

transport.sailboat   Sailboat [Transport] (22 params, 4 presets)
  A sloop-rigged sailboat with sculpted hull, recessed cockpit, cabin coachroof with portlights, keel and rudder, mast with spreaders and standing rigging, and billowing mainsail and jib.

transport.fishing_boat Fishing Boat [Transport] (30 params, 5 presets)
  A fishing trawler, lobster boat, or open center-console skiff with flared hull, hollow recessed working deck, glazed wheelhouse with interior helm, propulsion, mast and radar, stern gantry or davit, deck cargo, fenders, and rods.

transport.wreck_car  Wrecked Car [Transport] (19 params, 5 presets)
  A rusting car hulk: sedan, hatchback, pickup or van, with flat or missing wheels that tip it over, smashed glass, a sprung hood, a salvaged door and junk on the roof. It can be burnt out.

transport.gunship    Rotorcraft [Transport] (16 params, 5 presets)
  A military helicopter: a gunship with stub wings, rocket pods, a chin gun and a sensor ball, or a troop dropship with a side bay that can stand open. Ducted tail fan, twin engines, skids or wheels, searchlight and navigation lights.

transport.container  Shipping Container [Transport] (11 params, 5 presets)
  A rusting 20 or 40 ft shipping container: hollow, with swinging doors, a cut-in doorway, dents of missing panels, and stacking or tipping over.

street.streetlight   Streetlight, Bollard & Sign [Street] (18 params, 9 presets)
  Lamp posts, bollards and sign posts, with lit lamps.

street.traffic_light Traffic Light [Street] (15 params, 4 presets)
  A street intersection traffic signal on a post or cantilevered mast arm with hooded red, amber and green lamps, optional pedestrian crosswalk signal, street sign and controller box.

street.hydrant       Fire Hydrant [Street] (15 params, 4 presets)
  Cast-iron fire hydrant with nozzles, bolted flanges, and chains.

street.trash_bin     Trash Bin [Street] (11 params, 4 presets)
  Street and park trash bin with slatted, drum, or wheeled styles and hinged lid or flap.

street.bench         Street Bench [Street] (13 params, 4 presets)
  Park and street bench with slatted seating, optional backrest, and armrests.

street.utility_pole  Utility Pole [Street] (18 params, 5 presets)
  A leaning timber utility pole with crossarms, insulators and wires sagging to the next pole, a transformer can, a streetlight arm, a broken arm and a snapped live wire on the ground.

street.barrel        Drum & Barrel [Street] (13 params, 5 presets)
  Rusted 200-litre steel drums, burn barrels with a fire inside, or plastic barrels, one or a huddle of up to seven, dented and some tipped over.

street.barricade     Barricade [Street] (9 params, 4 presets)
  Waist-high cover: concrete jersey barriers, a staggered sandbag wall, or a dry-stone wall, in a run of any length.

street.highway_section Highway Section [Street] (26 params, 6 presets)
  Customizable highway section: ground expressway, elevated viaduct, cable-stayed span, or neon skyway, including curved and broken/collapsed states.

street.vending_machine Vending Machine [Street] (19 params, 5 presets)
  Glass-front or backlit marquee vending machine with stocked shelves, keypad, card reader and pickup chute.

street.arcade_cabinet Arcade Cabinet [Street] (17 params, 5 presets)
  Classic upright, candy, or bartop arcade cabinet with tilted recessed screen, lit marquee, joysticks, and hinged coin door.

street.phone_booth   Phone Booth [Street] (13 params, 5 presets)
  Classic enclosed phone booth, open street payphone kiosk, or cyberpunk vid-booth with glass panels, payphone unit, and articulated door.

street.wasteland_ground Wasteland Ground [Street] (21 params, 5 presets)
  A plot of bumpy ash dirt with a cracked asphalt road: broken sidewalks and curbs, faded lane paint, potholes, toxic puddles and an optional concrete plaza at the end of the road.

architecture.window  Window [Architecture] (15 params, 4 presets)
  Casement, sash or fixed window, square or arched, with glazing bars and a sill.

architecture.door    Door [Architecture] (23 params, 5 presets)
  A hinged door in its frame: raised panels, half glazing, flush or plank, with casing, fanlight and hardware.

architecture.facade  Facade [Architecture] (18 params, 2 presets)
  A wall with a row of windows (each a procedural Window), plinth and cornice.

architecture.fence   Fence, Gate & Railing [Architecture] (20 params, 6 presets)
  Picket, board, ranch, iron and glass fences and railings, with a swinging gate.

architecture.stair   Stair, Ramp & Landing [Architecture] (19 params, 6 presets)
  Straight, landing and L-shaped stairs and accessible ramps, with handrails.

architecture.dock    Marine Dock [Architecture] (28 params, 5 presets)
  A lakeside or oceanside dock with straight, T-head, L-wing, or finger-slip layouts, timber pilings with cross-bracing or floating pontoons, individual plank decking, mooring cleats, rope wraps, bumpers, swim ladder, dock box, bench, lighting, optional gangway ramp, and pier-head shelter.

mechanical.gear      Gear [Mechanical] (14 params, 3 presets)
  Spur gear with solid, spoked or drilled web and a hub.

mechanical.bolt      Bolt [Mechanical] (11 params, 3 presets)
  Hex, socket-cap or carriage bolt with thread, washer and nut.

mechanical.pipe      Pipe, Elbow & Valve Kit [Mechanical] (22 params, 5 presets)
  Pipe runs with bends, tees, flanges, valves and supports, sized from one diameter.

mechanical.generator Power Generator [Mechanical] (16 params, 5 presets)
  Portable roll-cage, enclosed industrial, or fusion core power generator with exhaust stack, control panel, and hinged service bay.

mechanical.hammer    Hammer [Mechanical] (13 params, 5 presets)
  Claw hammer, ball-peen hammer, workshop mallet, or club sledge with contoured handle, grip sleeve, and overstrike collar.

mechanical.wrench    Wrench [Mechanical] (13 params, 5 presets)
  Combination, double open-end, adjustable crescent, or pipe wrench with real jaw openings and knurled adjustment hardware.

mechanical.drill     Power Drill [Mechanical] (17 params, 5 presets)
  Cordless drill/driver, impact driver, or hammer drill with battery pack, trigger, 3-jaw chuck, optional bit, and LED work light.

mechanical.saw       Saw [Mechanical] (14 params, 5 presets)
  Handsaw, brass-backed backsaw, tubular hacksaw, or coping saw with toothed blade, hollow grip handle, and tension hardware.

mechanical.toolbox   Toolbox [Mechanical] (16 params, 5 presets)
  Classic steel toolbox, portable drawer chest, open carpenter's tote, or rugged polymer case with hollow interior, hinged lid, and latches.

equipment.coil_rifle Coil Rifle [Mechanical] (7 params, 4 presets)
  A magnetic coil rifle, carbine or pistol: receiver, barrel through glowing accelerator coils, stock, grip, magazine and a holographic sight. Held at the grip (origin), firing along +Z.

equipment.melee_weapon Melee Weapon [Mechanical] (6 params, 4 presets)
  A surface monoblade with a glowing edge, a warden's glaive (crescent blade, long shaft, crystal socket) or a warden's staff (a bronze cage around a river crystal). Held at the origin, pointing along +Y.

nature.tree          Tree [Nature] (28 params, 7 presets)
  A broadleaf tree: forking or single-leader trunk, limbs and twigs, and thousands of leaves with seasonal colors.

nature.conifer       Conifer [Nature] (21 params, 6 presets)
  Spruce, fir, pine or cypress: a single leader with whorled limbs and needle sprays, pine tufts or stylized tiers.

nature.palm          Palm [Nature] (22 params, 5 presets)
  Coconut, date or royal palm: a curving ringed trunk, a crown of arching fronds, coconuts and dead fronds.

nature.fern          Fern [Nature] (18 params, 5 presets)
  Boston, maidenhair, bird's nest or tree fern: arching fronds with leaflets, coiled fiddleheads and an optional trunk.

nature.shrub         Shrub [Nature] (20 params, 7 presets)
  A natural bush, or a clipped ball, hedge or cone topiary, with blossoms, mophead flowers or berries.

nature.grass         Grass [Nature] (19 params, 6 presets)
  A grass tuft or a patch of clumps, from lawn to pampas plumes, dry savanna or lavender spikes.

nature.crop          Crop [Nature] (23 params, 5 presets)
  A single crop plant or a planted plot in rows: corn stalks with cobs, golden grain, rosette cabbages, staked fruiting bushes or glowing alien pods.

nature.flowers       Flowers [Nature] (22 params, 6 presets)
  A single flower or a bed of them: petals in rings or cups, a seed head, a bending stem and leaves.

nature.rock          Rock [Nature] (11 params, 3 presets)
  Boulder, pebble or cluster of rocks, rounded or faceted.

nature.crystal_cluster Crystal Cluster [Nature] (9 params, 5 presets)
  Faceted crystals growing from a rocky base, leaning outward, glowing with light or clear as quartz.

creature.skywing     Skywing [Nature] (16 params, 6 presets)
  A flying creature of the deep: long neck and horned head, lean body on two hind legs, membrane wings on three long fingers, a long tail with a glowing fin, and bioluminescent spots. Optional wound and rider's saddle.

creature.behemoth    Behemoth [Nature] (11 params, 3 presets)
  A war beast of the deep: elephant bulk, pillar legs, a domed head with a curling trunk and forward tusks, a fire-glowing throat, bronze plates down its spine and a howdah for a rider.