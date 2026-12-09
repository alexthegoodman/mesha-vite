# Mesha

Why use your precious tokens on recreating these models? I have created them for you, in procedural form for max personalization!

You can test and try all the models here: https://mesha.indie-machine.com/

Hand the CLI to your agent, so your agent can focus on gameplay mechanics and logic.

## Installation

Run directly with `npx`:

```bash
npx mesha-cli list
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

## Style & Biome Recipes (Presets & Parameters)

Use `--preset "<Name>"` as a starting point, then layer `--param` overrides and `--vary <N>` to generate cohesive variations. Add `--lock group:materials` when running `--vary` if you want varied silhouettes/sizes while keeping your biome's color palette intact.

### Tropical Island & Jungle
| Object | Recommended Presets | Useful `--param` Overrides |
| --- | --- | --- |
| `nature.palm` | `Coconut palm`, `Windswept`, `Royal palm`, `Pygmy date` | `frondFinish=leaf.palm`, `nutFinish=fruit.coconut` |
| `nature.tree` | `English oak` (re-skinned) | `crownShape=spreading`, `leafFinish=leaf.tropical`, `barkFinish=bark.palm`, `gnarl=0.55` |
| `nature.fern` | `Tree fern`, `Boston fern`, `Bird's nest` | `leafFinish=leaf.tropical` |
| `nature.shrub` | `Garden shrub`, `Azalea in bloom` | `leafFinish=leaf.tropical`, `flowerFinish=flower.red` (or `flower.orange` / `flower.pink`) |
| `nature.grass` | `Reeds`, `Meadow tuft` | `grassFinish=leaf.tropical` |
| `nature.flowers` | `Poppies`, `Daisies`, `Pink cosmos` | `petalFinish=flower.red` / `flower.cream` / `flower.orange`, `leafFinish=leaf.tropical` |
| `nature.rock` | `Boulder`, `River stones` | `stone=stone.granite` or `stone.moss` |
| `architecture.river_shrine` | `Shrine of the river` | `stoneFinish=stone.moss`, `trimFinish=metal.verdigris`, `glow=glow.riverGold`, `broken=0.15` |

```bash
# Example: 5 windswept beach palms with consistent tropical materials
mesha export nature.palm --preset "Windswept" --vary 5 --amount 0.4 --lock group:materials --out ./tropical-palms
```

### Temperate Forest & Alpine
- **`nature.tree`**: `English oak`, `Silver birch`, `Weeping willow`, `Autumn maple`, `Cherry blossom`, `Storybook`
- **`nature.conifer`**: `Norway spruce`, `Blue spruce`, `Scots pine`, `Italian cypress`, `Stylized pine`, `Golden fir`
- **`nature.fern` / `nature.grass` / `nature.flowers`**: `Bracken`, `Maidenhair`, `Meadow tuft`, `Dry savanna`, `Lavender`, `Sunflower`

### Post-Apocalyptic & Wasteland
- **Full scene**: `scene.road_to_the_dome` (export with `--scene`)
- **Landmarks & ruins**:
  - `architecture.rust_dome`: `Last sanctuary`, `Irradiated reactor`, `Sealed vault`, `Collapsed ark`, `Signal citadel`
  - `architecture.ruin`: `Bombed brick terrace`, `Concrete block stump`, `Gutted facade`, `Fieldstone remains`, `Last corner standing`
- **Props & street**:
  - `street.vending_machine` / `street.arcade_cabinet`: `Wasteland salvage`
  - `street.wasteland_ground`, `street.barricade`, `street.wreck_car`

### Cyberpunk & Neon Street
- **`street.vending_machine`**: `Cyberpunk neon`, `Cyber kiosk` (`glowFinish=glow.cyan` / `glow.violet`, `bodyFinish=paint.black`)
- **`street.arcade_cabinet`**: `Cyberpunk terminal`, `Japanese candy cab`, `Retro 80s upright`
- **`street.phone_booth`**: Cyberpunk vid-booth / open payphone kiosk (`mesha inspect street.phone_booth`)
- **`nature.crystal_cluster`**: Glowing crystal accents (`crystalFinish=glow.cyan` / `glow.toxic` / `glow.violet`)

### Residential, Village & Interiors
- **`architecture.house`**: `Brick colonial`, `Craftsman bungalow`, `Modern flat roof`, `Georgian manor`, `White farmhouse`, `Stone cottage`
- **Furnishings & props**: `furniture.table`, `furniture.chair`, `furniture.sofa`, `furniture.bed`, `furniture.cabinet`, `furniture.shelving`, `household.potted_plant`, `household.table_lamp`, `household.crate`

### Discovering More Presets & Materials
Run `mesha inspect <id>` on any object or scene to see its full list of presets, valid material IDs, parameter ranges, and geometry rules before exporting:

```bash
mesha inspect nature.palm
mesha inspect architecture.house --json
```
