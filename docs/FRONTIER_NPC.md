WIR 0.2 fits this game (and Mesha in general) remarkably well:

• ar_squad_brain.wir's mode-with-inertia pattern (c0..c6 → mode0..mode6) stops swarms from jittering or blindly ignoring nearby enemy swarms.
• rusher_brain.wir / ant_brain.wir's heading-scoring pattern (gp0..gp7 gradients, b0..b7 blocked penalty, n0..n7 crowding, o0..o8 inertia) solves water/mountain avoidance, flanking, and wall-hugging naturally.
• The compiled output (wir-deep-weights JSON) runs in ~30 lines of zero-dependency TypeScript (dense {W, b} from wir compile and sparse {rows, b} from --export), so there is zero runtime dependency on Rust or any ML library in the browser.
──────
Proposed Implementation Plan

1. Add Reusable WIR & Terrain-Navigation Support to Mesha CLI + Scaffold

Keep Mesha's browser/runtime side zero-dependency and keep the compiler as an optional external tool:

• New Scaffold Module: wir-runtime (src/modules/wir-runtime.ts)
    • Loads and evaluates compiled wir-deep-weights JSON (supports both dense {W, b} and sparse {rows, b} layers).
    • Named input packing (pack(map)), named output reading (read(name)), and one-hot argmax(prefix, count) helper with inertia feedback helpers.
    • Reusable for any Mesha game (RTS, 4X, stealth, tactics, creature sims).
• New Scaffold Module: flow-field (src/modules/flow-field.ts)
    • Lightweight 2D grid Dijkstra/BFS distance field over any (x, z) => passable/cost predicate (ground vs naval vs air!).
    • Computes the exact WIR-ready sense vectors at any world position:
        • gp0..gp7: 8-direction goal gradients (-1 | 0 | 1) around water/mountains.
        • b0..b7: blocked heading flags (0 | 1).
        • Distance-to-goal readout.
    • Optional: also supports caching fields per city/objective so 16 nations don't recompute paths every frame.
• Optional Mesha CLI Bridge: mesha wir compile <file.wir> -o <out.json>
    • Thin wrapper in src/cli/ that locates wir (--wir-bin, WIR_BIN env, PATH, or sibling ../yumon-pet/wir/target/release/wir.exe) and runs compile (with --json summary).
    • If we want to keep mesha-cli completely decoupled from yumon-pet, we can skip adding a CLI subcommand and simply invoke wir.exe compile during asset authoring (or include the thin PATH/--wir-bin wrapper — your call!).


2. Three .wir Brains for The Next Frontier

Stored as readable source under example-scenes/the-next-frontier/ai/*.wir, compiled to JSON under example-scenes/the-next-frontier/public/ai/*.json (so the web app loads pure static JSON with zero runtime compiler needed):

1. swarm_mode.wir (modeled after D:/projects/common/yumon-pet/wir/examples/armageddon/ar_squad_brain.wir)
    • Inputs: current mode inertia (c0..c6), alive, mean hp, contact (nearby enemy swarms), enemyStrength, allyStrength, dobj (path distance to city objective), ow0..ow2 (enemy/neutral/ours), cont (contested), spread, order (player override).
    • Modes: advance, assault_city, intercept_swarm (stops marching through enemies!), defend_city, regroup, flank, fall_back (retreat when badly outnumbered).
2. swarm_steer.wir (modeled after D:/projects/common/yumon-pet/wir/examples/rusher_brain.wir / D:/projects/common/yumon-pet/wir/examples/ant_brain.wir)
    • Inputs: current heading inertia (o0..o8), mode drive flags, flow-field gp0..gp7 (around lakes/oceans/mountains!), enemy-swarm gradient ge0..ge7, cover/retreat gradient gr0..gr7, ally crowding n0..n7, blocked water/mountain flags b0..b7, contactDist.
    • Outputs: best heading one-hot (o2_0..o2_8, where 8 = hold & fight) — eliminates shoreline piling, stacking, and walking blindly past enemies.
3. nation_brain.wir (macro strategic AI — smooth & humanlike)
    • Inputs: current posture inertia (p0..p5), treasury/economy health, city count vs neighbors, military balance, threatened border cities, war exhaustion / recent losses, diplomacy hostility, warCooldownReady (paced global + per-nation war timer!), and per-nation personality bias (aggressive Fire vs
    defensive Earth vs scientific Time/Aether).
    • Modes: develop_economy, push_science, muster_forces, defend_borders, launch_offensive, seek_peace_or_trade.
    • Humanlike pacing in host (simulation.ts):
        • Staggered think intervals per nation (e.g., 8–20s jittered, not synchronized 3.5s robotic ticks).
        • Imperfect targeting / slight reaction delay + cooldown between wars so wars happen organically across the world over decades instead of everyone attacking on Year 3001.
        • AI only reads neighboring/nearby threats rather than omnisciently attacking across the map.



3. Verification

• Compile all 3 .wir files with D:\projects\common\yumon-pet\wir\target\release\wir.exe compile ... -o ... (plus assert sanity checks inside each .wir!).
• Add Vitest tests for wir-runtime (dense + sparse JSON evaluation + argmax) and flow-field (routing around an ocean barrier to verify b blocks water and gp routes around it).
• Run npm run build:cli, npm test, mesha scaffold check, and example-scenes/the-next-frontier npm run build.