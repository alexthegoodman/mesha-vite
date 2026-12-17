# Mesha

Please review `./docs/STANDARDS.md` before adding new library objects or catalog nodes.

See `./docs/ROADMAP.md` for our current library growth plans.

Let's add any new library objects to the `README.md` as needed.

## Common Geometry Gotchas

- **`mesh.cylinder`, `mesh.cone`, and `mesh.extrude` are NOT centered on Y:** They start at `y = 0` and extend to `y = height`. When you rotate one by `rotate: [90, 0, 0]`, it extends from `z = 0` to `z = +height` (so center it at `zCenter - height / 2`, not `zCenter + height / 2`!). To extend from `z = 0` toward `-Z`, use `rotate: [-90, 0, 0]`.