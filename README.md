# Mesha

## Usage Examples

### Discover objects or scenes (agent-friendly JSON)
mesha list --category Furniture --json
mesha list --scenes --json

### Inspect full parameter schema, resolved min/max bounds, presets, and rules
mesha inspect furniture.table --json

### Export a single GLB
mesha export furniture.table --preset "Farmhouse dining" --out ./table.glb

### Batch export with parameter ranges (Cartesian product) + seeded variations
mesha export furniture.table --range width=0.8..1.6:0.4 --range legStyle=tapered,turned --vary 3 --seed 1 --out ./out --json

### Batch export from a JSON manifest ({ outDir?, jobs: [...] })
mesha export --config ./batch.json --json