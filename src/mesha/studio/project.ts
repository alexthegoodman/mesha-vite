import type { MaterialPreset } from "../mesha_materials";
import { STUDIO_PRESETS, type PointLightDef, type StudioLighting } from "../mesha_shader";
import {
    type BgSoundData,
    type Game3dData,
    type HudMenuData,
    type MapPlanData,
    type StoryboardData,
    parseBgSoundGherkin,
    parseGame3dGherkin,
    parseHudMenuGherkin,
    parseMapPlanGherkin,
    parseStoryboardGherkin,
} from "./compilers";

export type SidebarTabId =
    | "scene_gen"
    | "map_plan"
    | "materials"
    | "lighting"
    | "bg_sound"
    | "game_3d"
    | "hud_menu"
    | "storyboard"
    | "properties"
    | "settings";

export type DotDomain = "scene_gen" | "map_plan" | "bg_sound" | "game_3d" | "hud_menu" | "storyboard";

export interface DotRef {
    domain: DotDomain;
    itemId: string;
    label: string;
}

export interface DotConnection {
    id: string;
    from: DotRef;
    to: DotRef;
    auto?: boolean;
}

export interface GeneratedSceneEntry {
    id: string;
    title: string;
    prompt: string;
    gherkin: string;
    objectCount: number;
    createdAt: number;
}

export interface GameSettings {
    title: string;
    subtitle: string;
    author: string;
    version: string;
    masterVolume: number;
    defaultCamera: string;
    placeInFrontOfCamera: boolean;
    snapToTerrain: boolean;
    showWaterPlane: boolean;
    noLandscape: boolean;
}

export interface DomainPromptState {
    prompt: string;
    gherkin: string;
    status: string;
    generating: boolean;
    tempIndex: number;
}

export interface SceneLightingState {
    presetId: string;
    studio: StudioLighting;
    pointLights: PointLightDef[];
}

export interface GameProject {
    activeTab: SidebarTabId;
    sidebarWidth: number;
    generatedScenes: GeneratedSceneEntry[];
    customMaterials: MaterialPreset[];
    lighting: SceneLightingState;
    mapPlan: MapPlanData;
    bgSound: BgSoundData;
    game3d: Game3dData;
    hudMenu: HudMenuData;
    storyboard: StoryboardData;
    connections: DotConnection[];
    settings: GameSettings;
    prompts: Record<DotDomain, DomainPromptState>;
}

const DEFAULT_MAP_GHERKIN = `Feature: Emerald Basin
A 3D map plan for a frontier valley

Background:
  Given the map uses a temperate forest biome
  And the map spans a medium valley layout
  And terrain relief is rolling with moderate slopes
  And water level is shallow river
  And atmosphere is clear sky under daylight lighting
  And the dominant ground surface is packed dirt

Scenario: Define the Mossy Crossing region
  Then set the region type to safe hub
  And place it in the center sector
  And set elevation to lowland
  And cover the ground with tall grass
  And border it with river bank

Scenario: Define the Northern Ridge region
  Then set the region type to stronghold
  And place it in the north sector
  And set elevation to highland
  And cover the ground with dense trees
  And border it with cliff wall

Scenario: Place the Lookout Shrine
  Then make it a fast travel shrine point of interest
  And locate it inside the Northern Ridge
  And mark it as elevated focal point
  And pair it with a forest clearing scene

Scenario: Connect Mossy Crossing to Northern Ridge
  Then link them with a dirt trail
  And gate passage with open access`;

const DEFAULT_SOUND_GHERKIN = `Feature: Sunspire Exploration
A procedural background soundtrack for a calm exploration melody for open zones

Background:
  Given the track runs at medium tempo in 4/4
  And the key is d dorian
  And the sonic mood is ethereal
  And master bus uses warm hall reverb and subtle tape warmth

Scenario: Configure the warm pad synth
  Then use a sawtooth oscillator with lush detune
  And shape amplitude with soft attack, medium decay, and long tail release
  And apply a lowpass filter with warm cutoff and gentle resonance
  And modulate filter cutoff with a slow drift lfo

Scenario: Program the main percussion beat
  Then use a dusty lofi kit
  And place kicks on sparse downbeat
  And place snares on rimshot offbeat
  And drive hi-hats with steady eighth

Scenario: Write the main motif line
  Then assign it to lead melody
  And play in the mid register with steady density
  And follow a ascending contour over four bars
  And route through ping-pong delay

Scenario: Adapt audio on combat begins
  When combat begins
  Then fade in the warm pad layer over short fade`;

const DEFAULT_GAME3D_GHERKIN = `Feature: Sentinel Patrol AI
A 3D game logic system for enemy patrol, flanking, and cover behavior

Background:
  Given the 3D camera uses third-person orbit
  And movement uses navmesh pathfinding
  And define sentinel with armored heavy
  And sentinel perceives targets within a medium sight cone
  And sentinel starts in patrol

Scenario: sentinel engages target
  Given the sentinel is in patrol
  When the target enters the 3D sight cone
  Then sentinel navigates along the navmesh toward target
  And transition sentinel to combat
  And update threat level and emit on_aggro

Scenario: combat begins system
  Given threat level is above threshold
  When health drops below half
  Then sentinel performs a directional shield block
  And update quest progress and emit on_objective_complete`;

const DEFAULT_HUD_GHERKIN = `Feature: Vanguard Combat HUD
A HUD and menu layout for a clean 3D action game interface

Background:
  Given the interface uses a minimalist sci-fi theme
  And primary color is pale cyan with electric blue highlights on frosted dark panels
  And typography uses space grotesk and jetbrains mono
  And navigation supports keyboard and mouse

Scenario: Add the vitality bar widget
  Then render it as a health bar
  And anchor it to the top left
  And show it always visible
  And animate updates with smooth fill

Scenario: Add the objective tracker widget
  Then render it as a quest objective list
  And anchor it to the top right
  And show it always visible
  And animate updates with slide in

Scenario: Add the radar minimap widget
  Then render it as a minimap radar
  And anchor it to the bottom left
  And show it always visible
  And animate updates with fade out

Scenario: Build the pause overlay menu
  Then lay out a centered vertical stack panel at the center
  And include actions for resume, save game, options, and exit
  And bind resume to escape key

Scenario: Handle the player presses pause
  When the player presses pause
  Then open the pause overlay with a fast fade
  And play soft click and highlight the pause overlay`;

const DEFAULT_STORYBOARD_GHERKIN = `Feature: Signal in the Fog
A 3D game storyboard for an opening cutscene introducing the main threat

Background:
  Given the sequence tone is mysterious
  And action takes place in the sunken foundry
  And key actors are the vanguard scout and the iron warden
  And pacing is steady with cinematic camera work

Scenario: Beat one - approach the perimeter
  Given the previous beat ends on a wide overlook
  When the player enters the threshold
  Then frame a wide establishing shot with a slow pan
  And focus on the vanguard scout scanning the horizon
  And trigger fog surge with wind howl
  And display mission objective banner for breach perimeter
  And transition to next beat via crossfade

Scenario: Beat two - intercept the signal
  Given the previous beat ends on a tense standoff
  When the patrol spotlight sweeps past
  Then frame a close-up shot dollying in
  And focus on the iron warden stepping into the light
  And trigger spark shower with low brass swell
  And display boss title card for iron warden
  And transition to next beat via hard cut`;

const STORAGE_KEY = "mesha_studio_project_v1";

function makeDefaultPrompts(): Record<DotDomain, DomainPromptState> {
    return {
        scene_gen: { prompt: "", gherkin: "", status: "", generating: false, tempIndex: 0 },
        map_plan: { prompt: "", gherkin: DEFAULT_MAP_GHERKIN, status: "", generating: false, tempIndex: 0 },
        bg_sound: { prompt: "", gherkin: DEFAULT_SOUND_GHERKIN, status: "", generating: false, tempIndex: 0 },
        game_3d: { prompt: "", gherkin: DEFAULT_GAME3D_GHERKIN, status: "", generating: false, tempIndex: 0 },
        hud_menu: { prompt: "", gherkin: DEFAULT_HUD_GHERKIN, status: "", generating: false, tempIndex: 0 },
        storyboard: { prompt: "", gherkin: DEFAULT_STORYBOARD_GHERKIN, status: "", generating: false, tempIndex: 0 },
    };
}

export function createDefaultProject(): GameProject {
    const project: GameProject = {
        activeTab: "properties",
        sidebarWidth: 410,
        generatedScenes: [],
        customMaterials: [],
        lighting: {
            presetId: STUDIO_PRESETS[0].id,
            studio: {
                ...STUDIO_PRESETS[0],
                keyDir: [...STUDIO_PRESETS[0].keyDir],
                keyColor: [...STUDIO_PRESETS[0].keyColor],
                fillDir: [...STUDIO_PRESETS[0].fillDir],
                skyTop: [...STUDIO_PRESETS[0].skyTop],
                skyHorizon: [...STUDIO_PRESETS[0].skyHorizon],
                ground: [...STUDIO_PRESETS[0].ground],
            },
            pointLights: [],
        },
        mapPlan: parseMapPlanGherkin(DEFAULT_MAP_GHERKIN),
        bgSound: parseBgSoundGherkin(DEFAULT_SOUND_GHERKIN),
        game3d: parseGame3dGherkin(DEFAULT_GAME3D_GHERKIN),
        hudMenu: parseHudMenuGherkin(DEFAULT_HUD_GHERKIN),
        storyboard: parseStoryboardGherkin(DEFAULT_STORYBOARD_GHERKIN),
        connections: [],
        settings: {
            title: "Emerald Basin",
            subtitle: "A 3D Procedural Action Adventure",
            author: "Mesha Studio",
            version: "0.1.0",
            masterVolume: 0.7,
            defaultCamera: "third-person orbit",
            placeInFrontOfCamera: true,
            snapToTerrain: true,
            showWaterPlane: true,
            noLandscape: true,
        },
        prompts: makeDefaultPrompts(),
    };
    autoConnectDots(project);
    return project;
}

export function loadProject(): GameProject {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createDefaultProject();
        const parsed = JSON.parse(raw) as Partial<GameProject>;
        const def = createDefaultProject();
        const project: GameProject = {
            ...def,
            ...parsed,
            customMaterials: Array.isArray(parsed.customMaterials) ? parsed.customMaterials : [],
            lighting: parsed.lighting
                ? {
                    presetId: parsed.lighting.presetId ?? def.lighting.presetId,
                    studio: { ...def.lighting.studio, ...(parsed.lighting.studio ?? {}) },
                    pointLights: Array.isArray(parsed.lighting.pointLights) ? parsed.lighting.pointLights : [],
                }
                : def.lighting,
            settings: { ...def.settings, ...(parsed.settings ?? {}) },
            prompts: {
                scene_gen: { ...def.prompts.scene_gen, ...(parsed.prompts?.scene_gen ?? {}), generating: false },
                map_plan: { ...def.prompts.map_plan, ...(parsed.prompts?.map_plan ?? {}), generating: false },
                bg_sound: { ...def.prompts.bg_sound, ...(parsed.prompts?.bg_sound ?? {}), generating: false },
                game_3d: { ...def.prompts.game_3d, ...(parsed.prompts?.game_3d ?? {}), generating: false },
                hud_menu: { ...def.prompts.hud_menu, ...(parsed.prompts?.hud_menu ?? {}), generating: false },
                storyboard: { ...def.prompts.storyboard, ...(parsed.prompts?.storyboard ?? {}), generating: false },
            },
        };
        return project;
    } catch {
        return createDefaultProject();
    }
}

export function saveProject(project: GameProject): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
        // ignore quota errors
    }
}

// --- Terrain Heightfield -------------------------------------------------------------------------

const RELIEF_AMP: Record<string, number> = {
    flat: 0.0,
    rolling: 1.4,
    terraced: 2.2,
    rugged: 2.8,
    mountainous: 4.5,
    sunken: -1.6,
};

const ELEV_OFFSET: Record<string, number> = {
    sunken: -1.8,
    lowland: -0.4,
    midland: 0.5,
    highland: 2.2,
    ridge: 3.4,
    summit: 4.8,
};

const WATER_LEVEL: Record<string, number> = {
    absent: -99,
    "shallow river": -0.55,
    "winding creek": -0.45,
    "coastal sea": -0.25,
    "flooded basin": 0.15,
    "lava fissure": -0.9,
};

export function terrainWaterLevel(map: MapPlanData): number {
    return WATER_LEVEL[map.waterType.toLowerCase()] ?? -0.55;
}

/** Deterministic terrain height at world (x, z) driven by the current MapPlan. */
export function terrainHeightAt(x: number, z: number, map: MapPlanData): number {
    const amp = RELIEF_AMP[map.relief.toLowerCase()] ?? 1.2;
    const slopeMul = map.slope === "sheer" ? 1.45 : map.slope === "steep" ? 1.2 : map.slope === "gentle" ? 0.65 : 1.0;

    let h = 0;
    if (amp !== 0) {
        const s1 = Math.sin(x * 0.085 + 0.4) * Math.cos(z * 0.085 - 0.3);
        const s2 = Math.sin(x * 0.19 - z * 0.15) * 0.45;
        const s3 = Math.cos((x + z) * 0.04) * 0.5;
        let base = (s1 + s2 + s3) * 0.52 * amp * slopeMul;
        if (map.relief.toLowerCase() === "terraced") {
            base = Math.round(base * 1.4) / 1.4;
        }
        h += base;
    }

    // Layout shaping (valley dips in center, island drops at edges, basin rises at rim)
    const r = Math.hypot(x, z) / 48;
    const layout = map.layout.toLowerCase();
    if (layout === "valley" || layout === "basin") {
        h += Math.min(3.5, r * r * 2.4 * slopeMul);
    } else if (layout === "island" || layout === "archipelago") {
        h += (1.1 - Math.min(2.2, r * r * 2.6)) * 1.5;
    } else if (layout === "plateau") {
        h += r < 0.55 ? 1.4 : Math.max(-1.0, 1.4 - (r - 0.55) * 6.0);
    }

    // Region elevation domes (normalized coords mapped to +-36m world span)
    for (const reg of map.regions) {
        const rx = reg.x * 36;
        const rz = reg.z * 36;
        const rad = Math.max(8, reg.radius * 42);
        const dist = Math.hypot(x - rx, z - rz);
        if (dist < rad) {
            const t = 1 - dist / rad;
            const smooth = t * t * (3 - 2 * t);
            const target = ELEV_OFFSET[reg.elevation.toLowerCase()] ?? 0.5;
            h += target * smooth * 0.75;
        }
    }

    return h;
}

// --- Connect the Dots ----------------------------------------------------------------------------

/** Rebuilds automatic cross-domain dot connections from matching Gherkin symbols, keeping manual ones. */
export function autoConnectDots(project: GameProject): void {
    const manual = project.connections.filter(c => !c.auto);
    const auto: DotConnection[] = [];
    const seen = new Set<string>(manual.map(c => `${c.from.domain}:${c.from.itemId}->${c.to.domain}:${c.to.itemId}`));

    const addAuto = (from: DotRef, to: DotRef) => {
        const key = `${from.domain}:${from.itemId}->${to.domain}:${to.itemId}`;
        if (seen.has(key)) return;
        seen.add(key);
        auto.push({ id: `auto_${auto.length + 1}`, from, to, auto: true });
    };

    // 1. Game Logic events/states -> HUD widgets & events
    for (const node of project.game3d.nodes) {
        for (const sys of node.systemUpdates) {
            for (const w of project.hudMenu.widgets) {
                if (
                    (sys.eventName.includes("objective") && w.name.includes("objective")) ||
                    (sys.eventName.includes("aggro") && (w.name.includes("vitality") || w.name.includes("radar"))) ||
                    (sys.systemVar.includes("threat") && w.name.includes("radar"))
                ) {
                    addAuto(
                        { domain: "game_3d", itemId: node.id, label: `${node.title} (${sys.eventName})` },
                        { domain: "hud_menu", itemId: w.id, label: w.name },
                    );
                }
            }
        }
        // Game Logic -> BG Sound adaptive rules
        for (const rule of project.bgSound.adaptive) {
            const st = rule.gameState.toLowerCase();
            if (
                node.title.toLowerCase().includes("combat") ||
                node.nextStates.some(s => st.includes(s.toLowerCase())) ||
                st.includes(node.trigger.toLowerCase().slice(0, 10))
            ) {
                addAuto(
                    { domain: "game_3d", itemId: node.id, label: node.title },
                    { domain: "bg_sound", itemId: rule.id, label: `Adapt: ${rule.gameState}` },
                );
            }
        }
    }

    // 2. Storyboard beats -> BG Sound cues & HUD prompts & Map POIs
    for (const beat of project.storyboard.beats) {
        if (beat.promptType) {
            const targetWidget = project.hudMenu.widgets.find(w =>
                beat.promptType.includes("objective") ? w.name.includes("objective") : w.name.includes("boss") || w.name.includes("loot"),
            );
            if (targetWidget) {
                addAuto(
                    { domain: "storyboard", itemId: beat.id, label: `Beat ${beat.indexLabel}: ${beat.promptType}` },
                    { domain: "hud_menu", itemId: targetWidget.id, label: targetWidget.name },
                );
            }
        }
        if (beat.audioCue && project.bgSound.melodies[0]) {
            addAuto(
                { domain: "storyboard", itemId: beat.id, label: `Beat ${beat.indexLabel}: ${beat.audioCue}` },
                { domain: "bg_sound", itemId: project.bgSound.melodies[0].id, label: project.bgSound.melodies[0].name },
            );
        }
        if (project.mapPlan.pois[0] && beat.indexLabel.toLowerCase() === "one") {
            addAuto(
                { domain: "map_plan", itemId: project.mapPlan.pois[0].id, label: `POI: ${project.mapPlan.pois[0].name}` },
                { domain: "storyboard", itemId: beat.id, label: `Beat ${beat.indexLabel}: ${beat.title}` },
            );
        }
    }

    project.connections = [...manual, ...auto];
}
