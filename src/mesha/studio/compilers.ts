// Gherkin parsers for the 5 new Yumon Studio specialists:
// map_plan, bg_sound, game_3d, hud_menu, and storyboard.

function splitFeature(gherkin: string): {
    title: string;
    pitch: string;
    backgroundLines: string[];
    scenarios: { title: string; lines: string[] }[];
} {
    const rawLines = gherkin.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let title = "Untitled";
    let pitch = "";
    const backgroundLines: string[] = [];
    const scenarios: { title: string; lines: string[] }[] = [];
    let mode: "header" | "bg" | "sc" = "header";
    let current: { title: string; lines: string[] } | null = null;

    for (const line of rawLines) {
        if (/^feature:/i.test(line)) {
            title = line.replace(/^feature:\s*/i, "").trim() || title;
            mode = "header";
        } else if (/^background:/i.test(line)) {
            mode = "bg";
        } else if (/^scenario:/i.test(line)) {
            mode = "sc";
            current = { title: line.replace(/^scenario:\s*/i, "").trim(), lines: [] };
            scenarios.push(current);
        } else if (mode === "header") {
            if (!pitch) pitch = line;
        } else if (mode === "bg") {
            backgroundLines.push(line.replace(/^(Given|And|But)\s+/i, "").trim());
        } else if (mode === "sc" && current) {
            current.lines.push(line);
        }
    }
    return { title, pitch, backgroundLines, scenarios };
}

function stripStepPrefix(line: string): { kw: string; body: string } {
    const m = /^(Given|When|Then|And|But)\s+(.*)$/i.exec(line);
    if (!m) return { kw: "Then", body: line };
    return { kw: m[1].toLowerCase(), body: m[2].trim() };
}

// --- 1. Map Plan ---------------------------------------------------------------------------------

export interface MapRegion {
    id: string;
    name: string;
    regionType: string;
    quadrant: string;
    elevation: string;
    cover: string;
    barrier: string;
    x: number; // normalized -1..1
    z: number; // normalized -1..1
    radius: number;
}

export interface MapPoi {
    id: string;
    name: string;
    poiType: string;
    region: string;
    visibility: string;
    sceneArchetype: string;
    x: number; // normalized -1..1
    z: number; // normalized -1..1
}

export interface MapRoute {
    id: string;
    from: string;
    to: string;
    pathType: string;
    gate: string;
}

export interface MapPlanData {
    title: string;
    pitch: string;
    biome: string;
    scale: string;
    layout: string;
    relief: string;
    slope: string;
    waterType: string;
    weather: string;
    light: string;
    groundSurface: string;
    regions: MapRegion[];
    pois: MapPoi[];
    routes: MapRoute[];
}

const QUADRANT_COORDS: Record<string, [number, number]> = {
    center: [0, 0],
    north: [0, -0.58],
    south: [0, 0.58],
    east: [0.58, 0],
    west: [-0.58, 0],
    northeast: [0.5, -0.5],
    northwest: [-0.5, -0.5],
    southeast: [0.5, 0.5],
    southwest: [-0.5, 0.5],
};

export function parseMapPlanGherkin(gherkin: string): MapPlanData {
    const { title, pitch, backgroundLines, scenarios } = splitFeature(gherkin);
    const data: MapPlanData = {
        title,
        pitch,
        biome: "temperate forest",
        scale: "medium",
        layout: "valley",
        relief: "rolling",
        slope: "moderate",
        waterType: "shallow river",
        weather: "clear sky",
        light: "daylight",
        groundSurface: "packed dirt",
        regions: [],
        pois: [],
        routes: [],
    };

    for (const b of backgroundLines) {
        let m: RegExpExecArray | null;
        if ((m = /^the map uses a (.+?) biome$/i.exec(b))) data.biome = m[1];
        else if ((m = /^the map spans a (\S+) (.+?) layout$/i.exec(b))) {
            data.scale = m[1];
            data.layout = m[2];
        } else if ((m = /^terrain relief is (.+?) with (.+?) slopes$/i.exec(b))) {
            data.relief = m[1];
            data.slope = m[2];
        } else if ((m = /^water level is (.+)$/i.exec(b))) data.waterType = m[1];
        else if ((m = /^atmosphere is (.+?) under (.+?) lighting$/i.exec(b))) {
            data.weather = m[1];
            data.light = m[2];
        } else if ((m = /^the dominant ground surface is (.+)$/i.exec(b))) data.groundSurface = m[1];
    }

    for (const sc of scenarios) {
        let m: RegExpExecArray | null;
        if ((m = /^Define the (.+?) region$/i.exec(sc.title))) {
            const reg: MapRegion = {
                id: `reg_${data.regions.length + 1}`,
                name: m[1],
                regionType: "wilderness",
                quadrant: "center",
                elevation: "midland",
                cover: "sparse scrub",
                barrier: "cliff wall",
                x: 0,
                z: 0,
                radius: 0.28,
            };
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^set the region type to (.+)$/i.exec(body))) reg.regionType = m[1];
                else if ((m = /^place it in the (.+?) sector$/i.exec(body))) {
                    reg.quadrant = m[1];
                    const [qx, qz] = QUADRANT_COORDS[m[1].toLowerCase()] ?? [0, 0];
                    reg.x = qx;
                    reg.z = qz;
                } else if ((m = /^set elevation to (.+)$/i.exec(body))) reg.elevation = m[1];
                else if ((m = /^cover the ground with (.+)$/i.exec(body))) reg.cover = m[1];
                else if ((m = /^border it with (.+)$/i.exec(body))) reg.barrier = m[1];
            }
            data.regions.push(reg);
        } else if ((m = /^Place the (.+)$/i.exec(sc.title))) {
            const poi: MapPoi = {
                id: `poi_${data.pois.length + 1}`,
                name: m[1],
                poiType: "landmark",
                region: data.regions[0]?.name ?? "center",
                visibility: "visible from afar",
                sceneArchetype: "forest clearing",
                x: 0,
                z: 0,
            };
            let offsetX = 0;
            let offsetZ = 0;
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^make it a (.+?) point of interest$/i.exec(body))) poi.poiType = m[1];
                else if ((m = /^locate it inside the (.+)$/i.exec(body))) poi.region = m[1];
                else if ((m = /^position it at the heart of the (.+)$/i.exec(body))) poi.region = m[1];
                else if ((m = /^position it (north of|south of|east of|west of|above|below) the (.+)$/i.exec(body))) {
                    const dir = m[1].toLowerCase();
                    if (dir === "north of") offsetZ = -0.14;
                    else if (dir === "south of") offsetZ = 0.14;
                    else if (dir === "east of") offsetX = 0.14;
                    else if (dir === "west of") offsetX = -0.14;
                } else if ((m = /^mark it as (.+)$/i.exec(body))) poi.visibility = m[1];
                else if ((m = /^pair it with a (.+?) scene$/i.exec(body))) poi.sceneArchetype = m[1];
            }
            const reg = data.regions.find(r => r.name.toLowerCase() === poi.region.toLowerCase());
            const jitter = ((data.pois.length * 37) % 10 - 5) * 0.015;
            poi.x = (reg ? reg.x : 0) + offsetX + jitter;
            poi.z = (reg ? reg.z : 0) + offsetZ - jitter;
            data.pois.push(poi);
        } else if ((m = /^Connect (.+?) to (.+)$/i.exec(sc.title))) {
            const route: MapRoute = {
                id: `route_${data.routes.length + 1}`,
                from: m[1],
                to: m[2],
                pathType: "dirt trail",
                gate: "open access",
            };
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^link them with a (.+)$/i.exec(body))) route.pathType = m[1];
                else if ((m = /^gate passage with (.+)$/i.exec(body))) route.gate = m[1];
            }
            data.routes.push(route);
        }
    }

    return data;
}

// --- 2. Background Sound -------------------------------------------------------------------------

export interface SynthLayer {
    id: string;
    name: string;
    waveform: string;
    detune: string;
    attack: string;
    decay: string;
    release: string;
    filterType: string;
    cutoff: string;
    resonance: string;
    modTarget: string;
    lfoRate: string;
}

export interface DrumBeat {
    id: string;
    name: string;
    kit: string;
    kickPattern: string;
    snarePattern: string;
    hatPattern: string;
}

export interface MelodyLine {
    id: string;
    name: string;
    role: string;
    register: string;
    density: string;
    contour: string;
    bars: string;
    fx: string;
    /** 16-step MIDI note offsets (null = rest) for the piano roll. */
    steps: (number | null)[];
}

export interface AdaptiveMixRule {
    id: string;
    gameState: string;
    action: string;
    layerName: string;
    fade: string;
}

export interface BgSoundData {
    title: string;
    pitch: string;
    tempo: string;
    bpm: number;
    meter: string;
    root: string;
    scale: string;
    mood: string;
    reverb: string;
    warmth: string;
    synths: SynthLayer[];
    beats: DrumBeat[];
    melodies: MelodyLine[];
    adaptive: AdaptiveMixRule[];
}

const TEMPO_BPM: Record<string, number> = {
    slow: 68,
    downtempo: 84,
    medium: 105,
    driving: 122,
    uptempo: 136,
    frantic: 156,
};

function generateMelodySteps(contour: string, density: string, reg: string): (number | null)[] {
    const base = reg === "sub" ? 36 : reg === "low" ? 48 : reg === "high" ? 72 : 60;
    const scaleIntervals = [0, 2, 3, 5, 7, 8, 10, 12];
    const stepProb = density === "sparse" ? 0.35 : density === "steady" ? 0.55 : density === "busy" ? 0.8 : 0.9;
    const out: (number | null)[] = [];
    for (let i = 0; i < 16; i++) {
        if (((i * 7 + contour.length) % 10) / 10 > stepProb) {
            out.push(null);
            continue;
        }
        let idx = i % scaleIntervals.length;
        if (contour === "descending") idx = scaleIntervals.length - 1 - (i % scaleIntervals.length);
        else if (contour === "pendulum") idx = Math.abs((i % 8) - 4);
        else if (contour === "pedal tone") idx = i % 4 === 0 ? 4 : 0;
        out.push(base + scaleIntervals[idx % scaleIntervals.length]);
    }
    return out;
}

export function parseBgSoundGherkin(gherkin: string): BgSoundData {
    const { title, pitch, backgroundLines, scenarios } = splitFeature(gherkin);
    const data: BgSoundData = {
        title,
        pitch,
        tempo: "medium",
        bpm: 105,
        meter: "4/4",
        root: "c",
        scale: "minor",
        mood: "ethereal",
        reverb: "warm hall",
        warmth: "subtle tape",
        synths: [],
        beats: [],
        melodies: [],
        adaptive: [],
    };

    for (const b of backgroundLines) {
        let m: RegExpExecArray | null;
        if ((m = /^the track runs at (.+?) tempo in (.+)$/i.exec(b))) {
            data.tempo = m[1];
            data.bpm = TEMPO_BPM[m[1].toLowerCase()] ?? 105;
            data.meter = m[2];
        } else if ((m = /^the key is (\S+) (.+)$/i.exec(b))) {
            data.root = m[1];
            data.scale = m[2];
        } else if ((m = /^the sonic mood is (.+)$/i.exec(b))) data.mood = m[1];
        else if ((m = /^master bus uses (.+?) reverb and (.+?) warmth$/i.exec(b))) {
            data.reverb = m[1];
            data.warmth = m[2];
        }
    }

    for (const sc of scenarios) {
        let m: RegExpExecArray | null;
        if ((m = /^Configure the (.+?) synth$/i.exec(sc.title))) {
            const s: SynthLayer = {
                id: `synth_${data.synths.length + 1}`,
                name: m[1],
                waveform: "sawtooth",
                detune: "subtle",
                attack: "soft",
                decay: "medium",
                release: "medium",
                filterType: "lowpass",
                cutoff: "warm",
                resonance: "gentle",
                modTarget: "filter cutoff",
                lfoRate: "slow drift",
            };
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^use a (.+?) oscillator with (.+?) detune$/i.exec(body))) {
                    s.waveform = m[1];
                    s.detune = m[2];
                } else if ((m = /^shape amplitude with (.+?) attack, (.+?) decay, and (.+?) release$/i.exec(body))) {
                    s.attack = m[1];
                    s.decay = m[2];
                    s.release = m[3];
                } else if ((m = /^apply a (.+?) filter with (.+?) cutoff and (.+?) resonance$/i.exec(body))) {
                    s.filterType = m[1];
                    s.cutoff = m[2];
                    s.resonance = m[3];
                } else if ((m = /^modulate (.+?) with a (.+?) lfo$/i.exec(body))) {
                    s.modTarget = m[1];
                    s.lfoRate = m[2];
                }
            }
            data.synths.push(s);
        } else if ((m = /^Program the (.+?) beat$/i.exec(sc.title))) {
            const beat: DrumBeat = {
                id: `beat_${data.beats.length + 1}`,
                name: m[1],
                kit: "analog 808",
                kickPattern: "four on the floor",
                snarePattern: "backbeat",
                hatPattern: "steady eighth",
            };
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^use a (.+?) kit$/i.exec(body))) beat.kit = m[1];
                else if ((m = /^place kicks on (.+)$/i.exec(body))) beat.kickPattern = m[1];
                else if ((m = /^place snares on (.+)$/i.exec(body))) beat.snarePattern = m[1];
                else if ((m = /^drive hi-hats with (.+)$/i.exec(body))) beat.hatPattern = m[1];
            }
            data.beats.push(beat);
        } else if ((m = /^Write the (.+?) line$/i.exec(sc.title))) {
            const mel: MelodyLine = {
                id: `mel_${data.melodies.length + 1}`,
                name: m[1],
                role: "lead melody",
                register: "mid",
                density: "steady",
                contour: "ascending",
                bars: "four",
                fx: "ping-pong delay",
                steps: [],
            };
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^assign it to (.+)$/i.exec(body))) mel.role = m[1];
                else if ((m = /^play in the (.+?) register with (.+?) density$/i.exec(body))) {
                    mel.register = m[1];
                    mel.density = m[2];
                } else if ((m = /^follow a (.+?) contour over (.+?) bars$/i.exec(body))) {
                    mel.contour = m[1];
                    mel.bars = m[2];
                } else if ((m = /^route through (.+)$/i.exec(body))) mel.fx = m[1];
            }
            mel.steps = generateMelodySteps(mel.contour, mel.density, mel.register);
            data.melodies.push(mel);
        } else if ((m = /^Adapt audio on (.+)$/i.exec(sc.title))) {
            const rule: AdaptiveMixRule = {
                id: `adapt_${data.adaptive.length + 1}`,
                gameState: m[1],
                action: "fade in",
                layerName: "warm pad",
                fade: "short fade",
            };
            for (const raw of sc.lines) {
                const { kw, body } = stripStepPrefix(raw);
                if (kw === "when") rule.gameState = body;
                else if ((m = /^(fade in|mute|duck|open filter on|boost) the (.+?) layer over (.+)$/i.exec(body))) {
                    rule.action = m[1];
                    rule.layerName = m[2];
                    rule.fade = m[3];
                }
            }
            data.adaptive.push(rule);
        }
    }

    return data;
}

// --- 3. 3D Game Logic ----------------------------------------------------------------------------

export interface GameActorDef {
    name: string;
    statProfile: string;
    senseRange: string;
    senseType: string;
    initialState: string;
}

export interface GameLogicNode {
    id: string;
    title: string;
    kind: "ai" | "mechanic" | "system";
    actor: string;
    conditions: string[];
    trigger: string;
    moves: string[];
    actions: string[];
    nextStates: string[];
    systemUpdates: { systemVar: string; eventName: string }[];
    x: number;
    y: number;
}

export interface Game3dData {
    title: string;
    pitch: string;
    cameraMode: string;
    navMode: string;
    actors: GameActorDef[];
    nodes: GameLogicNode[];
}

export function parseGame3dGherkin(gherkin: string): Game3dData {
    const { title, pitch, backgroundLines, scenarios } = splitFeature(gherkin);
    const data: Game3dData = {
        title,
        pitch,
        cameraMode: "third-person orbit",
        navMode: "navmesh pathfinding",
        actors: [],
        nodes: [],
    };

    const actorMap = new Map<string, GameActorDef>();
    const ensureActor = (name: string) => {
        const key = name.toLowerCase();
        if (!actorMap.has(key)) {
            const a: GameActorDef = {
                name,
                statProfile: "balanced explorer",
                senseRange: "medium",
                senseType: "sight cone",
                initialState: "patrol",
            };
            actorMap.set(key, a);
            data.actors.push(a);
        }
        return actorMap.get(key)!;
    };

    for (const b of backgroundLines) {
        let m: RegExpExecArray | null;
        if ((m = /^the 3D camera uses (.+)$/i.exec(b))) data.cameraMode = m[1];
        else if ((m = /^movement uses (.+)$/i.exec(b))) data.navMode = m[1];
        else if ((m = /^define (.+?) with (.+)$/i.exec(b))) ensureActor(m[1]).statProfile = m[2];
        else if ((m = /^(.+?) perceives targets within a (\S+) (.+)$/i.exec(b))) {
            const a = ensureActor(m[1]);
            a.senseRange = m[2];
            a.senseType = m[3];
        } else if ((m = /^(.+?) starts in (.+)$/i.exec(b))) ensureActor(m[1]).initialState = m[2];
    }

    scenarios.forEach((sc, idx) => {
        const kind: GameLogicNode["kind"] = /mechanic$/i.test(sc.title)
            ? "mechanic"
            : /system$/i.test(sc.title)
            ? "system"
            : "ai";
        const node: GameLogicNode = {
            id: `logic_${idx + 1}`,
            title: sc.title,
            kind,
            actor: data.actors[0]?.name ?? "actor",
            conditions: [],
            trigger: "",
            moves: [],
            actions: [],
            nextStates: [],
            systemUpdates: [],
            x: 32 + (idx % 2) * 230,
            y: 28 + Math.floor(idx / 2) * 165,
        };
        for (const raw of sc.lines) {
            const { kw, body } = stripStepPrefix(raw);
            let m: RegExpExecArray | null;
            if (kw === "given") {
                node.conditions.push(body);
            } else if (kw === "when") {
                node.trigger = body;
            } else if ((m = /^transition (.+?) to (.+)$/i.exec(body))) {
                node.actor = m[1];
                node.nextStates.push(m[2]);
            } else if ((m = /^update (.+?) and emit (.+)$/i.exec(body))) {
                node.systemUpdates.push({ systemVar: m[1], eventName: m[2] });
            } else if (/toward /i.test(body)) {
                node.moves.push(body);
            } else if ((m = /^(.+?) performs (.+)$/i.exec(body))) {
                node.actor = m[1];
                node.actions.push(m[2]);
            } else {
                node.actions.push(body);
            }
        }
        data.nodes.push(node);
    });

    return data;
}

// --- 4. HUD & Menu -------------------------------------------------------------------------------

export interface HudWidget {
    id: string;
    name: string;
    widgetType: string;
    anchor: string;
    visibility: string;
    anim: string;
}

export interface HudMenuPanel {
    id: string;
    section: string;
    layout: string;
    anchor: string;
    actions: string[];
    binds: { action: string; control: string }[];
}

export interface HudEventRule {
    id: string;
    uiEvent: string;
    openTarget?: string;
    transition?: string;
    sfx?: string;
    highlightTarget?: string;
}

export interface HudMenuData {
    title: string;
    pitch: string;
    uiStyle: string;
    primary: string;
    accent: string;
    surface: string;
    fontPair: string;
    inputMode: string;
    widgets: HudWidget[];
    menus: HudMenuPanel[];
    events: HudEventRule[];
}

export function parseHudMenuGherkin(gherkin: string): HudMenuData {
    const { title, pitch, backgroundLines, scenarios } = splitFeature(gherkin);
    const data: HudMenuData = {
        title,
        pitch,
        uiStyle: "minimalist sci-fi",
        primary: "warm ivory",
        accent: "electric blue",
        surface: "frosted dark",
        fontPair: "space grotesk and jetbrains mono",
        inputMode: "keyboard and mouse",
        widgets: [],
        menus: [],
        events: [],
    };

    for (const b of backgroundLines) {
        let m: RegExpExecArray | null;
        if ((m = /^the interface uses a (.+?) theme$/i.exec(b))) data.uiStyle = m[1];
        else if ((m = /^primary color is (.+?) with (.+?) highlights on (.+?) panels$/i.exec(b))) {
            data.primary = m[1];
            data.accent = m[2];
            data.surface = m[3];
        } else if ((m = /^typography uses (.+)$/i.exec(b))) data.fontPair = m[1];
        else if ((m = /^navigation supports (.+)$/i.exec(b))) data.inputMode = m[1];
    }

    for (const sc of scenarios) {
        let m: RegExpExecArray | null;
        if ((m = /^Add the (.+?) widget$/i.exec(sc.title))) {
            const w: HudWidget = {
                id: `widget_${data.widgets.length + 1}`,
                name: m[1],
                widgetType: "health bar",
                anchor: "top left",
                visibility: "always visible",
                anim: "smooth fill",
            };
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^render it as a (.+)$/i.exec(body))) w.widgetType = m[1];
                else if ((m = /^anchor it to the (.+)$/i.exec(body))) w.anchor = m[1];
                else if ((m = /^show it (.+)$/i.exec(body))) w.visibility = m[1];
                else if ((m = /^animate updates with (.+)$/i.exec(body))) w.anim = m[1];
            }
            data.widgets.push(w);
        } else if ((m = /^Build the (.+?) menu$/i.exec(sc.title))) {
            const panel: HudMenuPanel = {
                id: `menu_${data.menus.length + 1}`,
                section: m[1],
                layout: "centered vertical stack",
                anchor: "center",
                actions: [],
                binds: [],
            };
            for (const raw of sc.lines) {
                const { body } = stripStepPrefix(raw);
                if ((m = /^lay out a (.+?) panel at the (.+)$/i.exec(body))) {
                    panel.layout = m[1];
                    panel.anchor = m[2];
                } else if ((m = /^include actions for (.+)$/i.exec(body))) {
                    panel.actions = m[1].split(/,\s*and\s*|,\s*|\s+and\s+/i).map(s => s.trim()).filter(Boolean);
                } else if ((m = /^bind (.+?) to (.+)$/i.exec(body))) {
                    panel.binds.push({ action: m[1], control: m[2] });
                }
            }
            data.menus.push(panel);
        } else if ((m = /^Handle (.+)$/i.exec(sc.title))) {
            const ev: HudEventRule = {
                id: `uiev_${data.events.length + 1}`,
                uiEvent: m[1],
            };
            for (const raw of sc.lines) {
                const { kw, body } = stripStepPrefix(raw);
                if (kw === "when") ev.uiEvent = body;
                else if ((m = /^open the (.+?) with (.+)$/i.exec(body))) {
                    ev.openTarget = m[1];
                    ev.transition = m[2];
                } else if ((m = /^play (.+?) and highlight the (.+)$/i.exec(body))) {
                    ev.sfx = m[1];
                    ev.highlightTarget = m[2];
                }
            }
            data.events.push(ev);
        }
    }

    return data;
}

// --- 5. Storyboard -------------------------------------------------------------------------------

export interface StoryboardBeat {
    id: string;
    indexLabel: string;
    title: string;
    prevState: string;
    cue: string;
    shotType: string;
    camMove: string;
    focus: string;
    vfx: string;
    audioCue: string;
    promptType: string;
    objective: string;
    transition: string;
}

export interface StoryboardData {
    title: string;
    pitch: string;
    tone: string;
    setting: string;
    protagonist: string;
    counterpart: string;
    pacing: string;
    cameraStyle: string;
    beats: StoryboardBeat[];
}

export function parseStoryboardGherkin(gherkin: string): StoryboardData {
    const { title, pitch, backgroundLines, scenarios } = splitFeature(gherkin);
    const data: StoryboardData = {
        title,
        pitch,
        tone: "tense",
        setting: "the sunken foundry",
        protagonist: "the vanguard scout",
        counterpart: "the iron warden",
        pacing: "steady",
        cameraStyle: "cinematic",
        beats: [],
    };

    for (const b of backgroundLines) {
        let m: RegExpExecArray | null;
        if ((m = /^the sequence tone is (.+)$/i.exec(b))) data.tone = m[1];
        else if ((m = /^action takes place in (.+)$/i.exec(b))) data.setting = m[1];
        else if ((m = /^key actors are (.+?) and (.+)$/i.exec(b))) {
            data.protagonist = m[1];
            data.counterpart = m[2];
        } else if ((m = /^pacing is (.+?) with (.+?) camera work$/i.exec(b))) {
            data.pacing = m[1];
            data.cameraStyle = m[2];
        }
    }

    scenarios.forEach((sc, idx) => {
        const tm = /^Beat\s+(\S+)\s*[-–]\s*(.+)$/i.exec(sc.title);
        const beat: StoryboardBeat = {
            id: `beat_${idx + 1}`,
            indexLabel: tm ? tm[1] : `${idx + 1}`,
            title: tm ? tm[2] : sc.title,
            prevState: "",
            cue: "",
            shotType: "wide establishing",
            camMove: "holding steady",
            focus: "",
            vfx: "",
            audioCue: "",
            promptType: "",
            objective: "",
            transition: "crossfade",
        };
        for (const raw of sc.lines) {
            const { kw, body } = stripStepPrefix(raw);
            let m: RegExpExecArray | null;
            if (kw === "given" && (m = /^the previous beat ends on (.+)$/i.exec(body))) {
                beat.prevState = m[1];
            } else if (kw === "when") {
                beat.cue = body;
            } else if ((m = /^frame a (.+?) shot (.+)$/i.exec(body))) {
                beat.shotType = m[1];
                beat.camMove = m[2];
            } else if ((m = /^focus on (.+)$/i.exec(body))) {
                beat.focus = m[1];
            } else if ((m = /^trigger (.+?) with (.+)$/i.exec(body))) {
                beat.vfx = m[1];
                beat.audioCue = m[2];
            } else if ((m = /^display (.+?) for (.+)$/i.exec(body))) {
                beat.promptType = m[1];
                beat.objective = m[2];
            } else if ((m = /^transition to next beat via (.+)$/i.exec(body))) {
                beat.transition = m[1];
            }
        }
        data.beats.push(beat);
    });

    return data;
}
