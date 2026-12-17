# Scaffolding CLI

## Foundations

This CLI will be used for initializing and pulling in modular boilerplate for game creation and agentic purposes, like a shadcn for web games.

To make `mesha-cli scaffold` great for both humans and coding agents, the core rule is **interactive by default in a real terminal, strictly flag-driven and non-blocking when an agent invokes it**. If `stdin` isn't a TTY (or `--no-input` is passed), `mesha-cli scaffold` should never hang on a prompt—it should either use safe defaults or fail fast telling the agent which flag is missing.

### 1. Top-Level Command Surface

Keep the verb set small and predictable so an agent can learn the entire tool in one `mesha-cli scaffold --help` call:

| Command | Purpose |
| --- | --- |
| `mesha-cli scaffold new <name>` | Scaffolds the base project, game loop, and graphics context. |
| `mesha-cli scaffold add <module...>` | Injects one or more subsystems and wires them into existing seams. |
| `mesha-cli scaffold list [category]` | Lists available modules, their dependencies, and short descriptions. |
| `mesha-cli scaffold inspect` | Outputs a token-efficient map of active modules, shaders, buffers, and edit seams. |
| `mesha-cli scaffold check` | Validates WGSL/GLSL struct alignment against JS/TS uniform buffers and checks seam integrity. |

---

### 2. `mesha-cli scaffold new <project-name>`

For humans, running `mesha-cli scaffold new my-game` launches a quick interactive wizard. For agents, every prompt maps 1:1 to a flag:

* **`--backend <webgpu | webgl2 | auto>`**: WebGPU is supported across all major browsers now, but still has platform gaps (like Linux desktops and older Android devices), so `auto` (WebGPU with a clean WebGL2 fallback) is a great default for shipping games.
* **`--preset <blank | fps | third-person | top-down>`**: Pre-selects a sensible bundle of camera, input, and projection math so you aren't starting from a black screen.
* **`--loop <fixed | variable>`**: Fixed-timestep accumulator (best for physics/determinism) vs. simple `requestAnimationFrame` delta.
* **`--yes` / `--no-input`**: Skips all interactive prompts and uses defaults.

---

### 3. `mesha-cli scaffold add <module>` Taxonomy

The power of `mesha-cli scaffold add` is **dependency resolution**. If an agent runs `mesha-cli scaffold add camera-fps`, the CLI should automatically pull in `pointer-lock` and `input-keyboard` if they aren't already installed.

| Category | Modules | What It Scaffolds (Zero-Dep Web APIs) |
| --- | --- | --- |
| **Visuals & Rendering** | `pbr-basic`, `shadows`, `skybox`, `post-fx`, `particles-gpu`, `instancing`, `debug-draw` | WGSL/GLSL shaders, bind groups, offscreen render targets, GPU compute particle passes (WebGPU), and wireframe/bounding-box debug overlays. |
| **Assets & Loaders** | `glb-loader`, `texture-loader`, `audio-loader`, `sprite-sheet` | Raw binary `.glb` parser (buffers, meshes, transforms), `createImageBitmap` texture uploads, and `AudioContext.decodeAudioData` pipelines. |
| **Input & Camera** | `gamepad`, `pointer-lock`, `touch-sticks`, `camera-orbit`, `camera-fps`, `camera-follow` | Gamepad API polling with deadzones, Pointer Lock API, virtual touch joysticks, and view/projection matrix math. |
| **Game Systems** | `ecs`, `state-machine`, `physics-aabb`, `raycast`, `spatial-hash`, `audio-spatial`, `save-local` | Lightweight Entity-Component-System, AABB/sphere collision, 3D/2D raycasting, spatial grid partitioning, Web Audio `PannerNode` 3D audio, and `localStorage`/`IndexedDB` saves. |
| **UI & Polish** | `ui-hud`, `settings-menu`, `perf-stats` | Minimal DOM/CSS overlay synced to game state (health, score, pause) and an FPS/frame-time/draw-call monitor. |
| **Multiplayer** | `net-webrtc`, `net-ws` | Peer-to-peer WebRTC data channels or WebSocket client with basic state snapshot interpolation. |

*(Note: `glb-loader` is the natural bridge to your procedural 3D model CLI—you could even add a flag like `mesha-cli scaffold add glb-loader --watch-assets` to hot-reload models as your other CLI generates them.)*

---

### 4. Global Flags Built for Agents

Add these global flags to every command so agents can operate cleanly without parsing ANSI color codes or spinners:

* **`--json`**: Outputs pure, structured JSON (files created, seams modified, next suggested commands) with zero decorative formatting.
* **`--dry-run`**: Prints the exact files and seam anchors that *would* be modified without touching disk.
* **`--explain <module>`**: Prints the module's public API, uniforms, and seam hooks before the agent decides whether to install it.

## Roadmap

Module	Description
ssao	Screen-space ambient occlusion
ssr	Screen-space reflections
bloom	HDR bloom and glow
volumetric-fog	Atmospheric fog and light scattering
god-rays	Screen-space light shafts
water	Procedural water, waves and reflections
toon-shading	Cel-shaded rendering
outline	Object outlines and selection highlighting
deferred-renderer	Deferred shading pipeline
forward-plus	Tiled/clustered light culling
decal-system	Surface decals and projected textures
gpu-skinning	GPU-accelerated skeletal animation
morph-targets	Vertex morph animation
occlusion-culling	Hide invisible geometry
lod-system	Distance-based model detail
gpu-picking	GPU-based object selection
reflection-probes	Environment reflections
light-probes	Ambient lighting capture
depth-prepass	Depth-only rendering pass
wireframe	Wireframe rendering and overlays

camera-isometric	Isometric camera projection and controls
camera-topdown	Top-down camera
camera-rail	Camera following spline paths
camera-cinematic	Scriptable cinematic camera
camera-shake	Perlin/noise-based camera shake
camera-transition	Smooth camera switching
camera-spring	Damped camera movement
camera-collision	Prevent camera clipping through geometry
camera-obstruction	Fade objects obstructing the player
camera-shoulder	Over-the-shoulder camera
character-controller	Ground movement, jumping and slopes
fly-controller	Free-fly movement
vehicle-controller	Basic vehicle movement
platformer-controller	2D platformer movement

physics-rigidbody	Rigid body simulation
physics-sphere	Sphere collision
physics-capsule	Capsule collision
physics-mesh	Triangle mesh collision
physics-constraints	Hinges, springs and joints
physics-triggers	Trigger volumes and overlap events
physics-ccd	Continuous collision detection
character-motor	Grounded movement and slope handling
raycast-advanced	Shape casts and swept queries
collision-events	Collision enter/stay/exit events
ragdoll	Skeletal physics
rope-physics	Rope and cable simulation
cloth	GPU or CPU cloth simulation
destruction	Procedural object fragmentation
soft-body	Deformable objects

animation-player	Play GLB animations
animation-blend	Blend multiple animations
animation-state-machine	Animation state transitions
animation-mixer	Blend trees and layered animation
animation-events	Trigger events at animation timestamps
ik-two-bone	Two-bone inverse kinematics
ik-fabrik	Full-body chain IK
foot-placement	Procedural foot positioning
look-at	Head and eye tracking
ragdoll-blend	Blend animation into physics
root-motion	Extract and apply root movement
facial-animation	Facial morph targets
procedural-animation	Procedural movement and secondary motion

interaction	Context-sensitive object interactions
inventory	Item storage, stacking and equipment
equipment	Equipment slots and item stats
health-system	Health, damage and healing
damage-system	Damage types, mitigation and modifiers
projectile-system	Projectile movement and collision
weapon-system	Weapon firing, reload and cooldown
ability-system	Cooldowns, effects and abilities
buff-debuff	Temporary status effects
quest-system	Objectives, progression and rewards
dialogue-system	Branching dialogue
conversation-camera	Dialogue camera behavior
checkpoint-system	Save and respawn checkpoints
spawn-system	Entity spawning and pooling
wave-manager	Enemy waves and progression
loot-system	Item drops and loot tables
objective-tracker	Track game objectives
save-system	Persistent game state
achievement-system	Achievements and unlocks

navmesh	Navigation mesh generation and queries
pathfinding-astar	A* pathfinding
pathfinding-grid	Grid-based navigation
path-following	Follow calculated paths
steering-behaviors	Seek, flee, wander, arrive
behavior-tree	Hierarchical AI decision-making
finite-state-machine	AI state management
utility-ai	Score-based decision-making
blackboard	Shared AI context and memory
perception	Vision, hearing and detection
vision-cone	Field-of-view detection
hearing-system	Sound-based NPC awareness
squad-ai	Coordinated NPC behavior
crowd-simulation	Multi-agent movement
cover-system	Find and use nearby cover
formation-system	Group movement formations
spawn-director	Dynamic encounter spawning

audio-manager	Central audio lifecycle and management
audio-mixer	Master, music, SFX and voice buses
audio-effects	Filters, distortion and effects
audio-reverb	Environmental reverb
audio-occlusion	Obstruction and sound absorption
audio-ambience	Environmental sound layers
audio-music-manager	Music transitions and playlists
audio-crossfade	Smooth audio transitions
audio-events	Event-driven sound playback
audio-pooling	Efficient audio source reuse
audio-footsteps	Surface-dependent footsteps
audio-voice	Dialogue and voice playback
audio-visualizer	Audio-reactive visual effects

ui-core	UI lifecycle and component management
ui-layout	Anchoring, sizing and responsive layouts
ui-input	Focus, navigation and input handling
ui-animation	Transitions and animated elements
ui-tooltip	Contextual tooltips
ui-tooltip-world	3D world-space tooltips
ui-worldspace	UI attached to 3D objects
ui-minimap	Minimap and player markers
ui-map	Interactive world map
ui-inventory	Inventory interface
ui-dialogue	Dialogue interface
ui-notifications	Toasts and notification queues
ui-radial-menu	Radial selection menus
ui-drag-drop	Drag-and-drop interactions
ui-virtual-list	Efficient large lists
ui-localization	Translated UI strings
ui-accessibility	Accessibility features

terrain-heightmap	Heightmap terrain generation
terrain-chunks	Chunked terrain rendering
terrain-sculpt	Runtime terrain modification
vegetation	Procedural vegetation placement
grass-renderer	GPU-instanced grass
scatter-system	Randomized object distribution
dungeon-generator	Procedural dungeon layouts
room-generator	Procedural room construction
building-generator	Procedural building placement
road-generator	Road networks
world-streaming	Load/unload world regions
world-chunks	Chunk-based world organization
biome-system	Biome definitions and transitions
weather-system	Rain, snow, wind and storms
day-night-cycle	Time progression and lighting
wind-system	Environmental wind simulation
procedural-sky	Dynamic sky and atmosphere

net-session	Session and connection lifecycle
net-lobby	Player lobby and joining
net-replication	Synchronize entities
net-interpolation	Smooth remote entity movement
net-prediction	Client-side prediction
net-reconciliation	Correct predicted states
net-authority	Server/client authority rules
net-rpc	Remote procedure calls
net-events	Networked event messaging
net-serialization	Compact state serialization
net-interest	Interest management
net-lag-compensation	Compensate for network latency
net-matchmaking	Matchmaking integration
net-voice	Voice communication integration

debug-console	In-game command console
debug-inspector	Inspect runtime objects
debug-gizmo	Transform and orientation gizmos
debug-collision	Visualize collision geometry
debug-navmesh	Visualize navigation meshes
debug-rays	Visualize raycasts
debug-frustum	Visualize camera frustums
debug-lights	Visualize lights and attenuation
debug-buffers	Inspect GPU buffers
debug-textures	Inspect texture contents
gpu-profiler	GPU timing and pass profiling
memory-profiler	Track memory allocations
entity-inspector	Inspect ECS entities
live-reload	Reload changed assets
shader-reload	Recompile shaders on change
frame-capture	Capture render frame information
performance-overlay	Runtime performance dashboard

object-pool	Reuse frequently created objects
event-bus	Decoupled event communication
timer-manager	Centralized timers and delayed actions
tween	Interpolate values over time
curve-editor	Evaluate Bezier and animation curves
random-seeded	Deterministic random generation
math-easing	Easing functions
color-utils	Color conversions and manipulation
screen-transition	Fade, wipe and scene transitions
screenshot	Capture game frames
recording	Record gameplay
localization	Translation management
input-remapping	Rebind controls
fullscreen	Fullscreen and display management
pointer-capture	Pointer capture and release
visibility-manager	Manage object visibility
resource-manager	Resource lifecycle management
loading-screen	Asset loading progress
error-overlay	In-game error reporting