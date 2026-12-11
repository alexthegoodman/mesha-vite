import {
    BASE_COUNTRIES,
    DOCTRINE_OPTIONS,
    TIMING_OPTIONS,
    type CountryProfile,
    type DoctrineOption,
    type HiddenPosture,
    type TheaterOption,
    type TimingOption,
} from "./countries";
import type { WorldHeadline } from "./headlines";

export type DifficultyId = "sandbox" | "standard" | "realism";

export interface DifficultyConfig {
    id: DifficultyId;
    label: string;
    subtitle: string;
    actionsPerWeek: number;
    volatilityMultiplier: number;
    intelAccuracyBonus: number;
    startingApproval: number;
    startingMarkets: number;
    startingReadiness: number;
    startingCongress: number;
    startingAuthority: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
    sandbox: {
        id: "sandbox",
        label: "Sandbox",
        subtitle: "Forgiving public & Congress, 4 actions/week, high intel clarity.",
        actionsPerWeek: 4,
        volatilityMultiplier: 0.7,
        intelAccuracyBonus: 20,
        startingApproval: 62,
        startingMarkets: 72,
        startingReadiness: 78,
        startingCongress: 64,
        startingAuthority: 30,
    },
    standard: {
        id: "standard",
        label: "Commander-in-Chief",
        subtitle: "Balanced geopolitical thriller. Bold moves work if you manage fallout.",
        actionsPerWeek: 3,
        volatilityMultiplier: 1.0,
        intelAccuracyBonus: 0,
        startingApproval: 52,
        startingMarkets: 64,
        startingReadiness: 70,
        startingCongress: 50,
        startingAuthority: 25,
    },
    realism: {
        id: "realism",
        label: "Realism",
        subtitle: "Unforgiving markets, sharp blowback, noisier intel, 3 actions/week.",
        actionsPerWeek: 3,
        volatilityMultiplier: 1.35,
        intelAccuracyBonus: -15,
        startingApproval: 46,
        startingMarkets: 58,
        startingReadiness: 64,
        startingCongress: 42,
        startingAuthority: 20,
    },
};

export interface Vitals {
    approval: number;
    markets: number;
    readiness: number;
    authority: number;
    congress: number;
    intelConfidence: number;
}

export interface CrisisOption {
    id: string;
    label: string;
    summary: string;
    tag: "DIPLOMACY" | "COVERT" | "FORCE" | "DOMESTIC" | "AUTHORITY";
    requiresAuthority?: number;
    baseSuccessChance: number;
    onSuccess: {
        outcomeText: string;
        headlineTitle: string;
        headlineSummary: string;
        severity: WorldHeadline["severity"];
        deltas: Partial<Vitals>;
    };
    onFailure: {
        outcomeText: string;
        headlineTitle: string;
        headlineSummary: string;
        severity: WorldHeadline["severity"];
        deltas: Partial<Vitals>;
    };
}

export interface ActiveCrisis {
    id: string;
    region: string;
    title: string;
    briefing: string;
    severity: WorldHeadline["severity"];
    lat: number;
    lon: number;
    options: [CrisisOption, CrisisOption, CrisisOption];
    resolvedOptionId?: string;
    resolutionNote?: string;
}

export interface AdvisorAction {
    id: string;
    contactId: string;
    label: string;
    description: string;
    cost: number;
    minAuthority?: number;
    execute: (state: GameState) => {
        message: string;
        headline?: Omit<WorldHeadline, "id">;
    };
}

export interface WeekLogEntry {
    week: number;
    title: string;
    detail: string;
    tone: "positive" | "warning" | "critical" | "neutral";
}

export interface GameOverState {
    reason: "impeachment" | "coup" | "economic_collapse";
    title: string;
    summary: string;
}

export interface ActiveOperation {
    id: string;
    countryId: string;
    countryName: string;
    whereId: string;
    whereLabel: string;
    howId: DoctrineOption["id"];
    howLabel: string;
    whenId: TimingOption["id"];
    whenLabel: string;
    startedWeek: number;
    weeksElapsed: number;
    durationWeeks: number;
    estimatedChance: number;
    status: "in_progress" | "succeeded" | "stalemate" | "repelled";
    phaseNotes: string[];
}

export interface OperationEstimate {
    trueChance: number;
    displayMin: number;
    displayMax: number;
    durationWeeks: number;
    readinessCost: number;
    flashpointActive: boolean;
    warnings: string[];
}

export interface VisitorOption {
    id: string;
    label: string;
    outcomeText: string;
    loyaltyDelta?: number;
    deltas?: Partial<Vitals>;
}

export interface OfficeVisitor {
    contactId: string;
    name: string;
    title: string;
    prompt: string;
    options: [VisitorOption, VisitorOption];
    resolvedOptionId?: string;
    resolutionNote?: string;
}

export interface GameState {
    seed: number;
    rngState: number;
    difficulty: DifficultyId;
    week: number;
    actionsRemaining: number;
    maxActionsPerWeek: number;
    callsMadeThisWeek: number;
    officeVisitor: OfficeVisitor | null;
    vitals: Vitals;
    countries: CountryProfile[];
    activeOperations: ActiveOperation[];
    activeCrises: ActiveCrisis[];
    resolvedCrisisIds: string[];
    weeklyLog: WeekLogEntry[];
    headlines: WorldHeadline[];
    usedAdvisorActionsThisWeek: string[];
    advisorLoyalty: Record<string, number>;
    gameOver: GameOverState | null;
}

export function clampVital(val: number): number {
    return Math.max(0, Math.min(100, Math.round(val)));
}

export function applyVitalDeltas(vitals: Vitals, deltas: Partial<Vitals>, mult = 1): void {
    const scale = (v: number) => (v < 0 ? Math.round(v * mult) : Math.round(v));
    if (deltas.approval !== undefined) vitals.approval = clampVital(vitals.approval + scale(deltas.approval));
    if (deltas.markets !== undefined) vitals.markets = clampVital(vitals.markets + scale(deltas.markets));
    if (deltas.readiness !== undefined) vitals.readiness = clampVital(vitals.readiness + scale(deltas.readiness));
    if (deltas.authority !== undefined) vitals.authority = clampVital(vitals.authority + deltas.authority);
    if (deltas.congress !== undefined) vitals.congress = clampVital(vitals.congress + scale(deltas.congress));
    if (deltas.intelConfidence !== undefined) {
        vitals.intelConfidence = clampVital(vitals.intelConfidence + deltas.intelConfidence);
    }
}

/** Deterministic Mulberry32 PRNG step */
export function nextRandom(state: GameState): number {
    let t = (state.rngState += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

interface CrisisTemplate {
    id: string;
    region: string;
    title: string;
    briefing: string;
    severity: WorldHeadline["severity"];
    lat: number;
    lon: number;
    options: [CrisisOption, CrisisOption, CrisisOption];
}

const CRISIS_TEMPLATES: CrisisTemplate[] = [
    {
        id: "border-cartel-flashpoint",
        region: "AMERICAS",
        title: "Sonora–Arizona Border Convoy Clash",
        briefing:
            "Heavily armed cartel units clashed with Mexican federal patrols 12 miles south of Nogales. Stray mortar rounds landed near a U.S. Border Patrol outpost. Cable news is demanding an immediate response.",
        severity: "FLASH",
        lat: 31.3,
        lon: -110.94,
        options: [
            {
                id: "joint-taskforce",
                label: "Propose Joint US–Mexico Task Force",
                summary: "Coordinate intelligence sharing and border security with Mexico City.",
                tag: "DIPLOMACY",
                baseSuccessChance: 0.72,
                onSuccess: {
                    outcomeText: "Mexico City accepts joint radar & DEA targeting; border crossings stabilize.",
                    headlineTitle: "US AND MEXICO LAUNCH JOINT BORDER SECURITY TASK FORCE",
                    headlineSummary: "Bilateral patrols and shared drone surveillance calm tensions along Sonora corridor.",
                    severity: "UPDATE",
                    deltas: { approval: 4, markets: 2, congress: 4, intelConfidence: 5 },
                },
                onFailure: {
                    outcomeText: "Talks stall over sovereignty concerns; opposition accuses you of weakness.",
                    headlineTitle: "US–MEXICO SECURITY TALKS DEADLOCK OVER JURISDICTION",
                    headlineSummary: "Cartel units regroup along the border as Washington and Mexico City trade barbs.",
                    severity: "URGENT",
                    deltas: { approval: -5, congress: -4, markets: -2 },
                },
            },
            {
                id: "covert-jsoc",
                label: "Authorize Covert JSOC Cross-Border Raid",
                summary: "Send Tier-1 operators under CIA title-50 cover to eliminate the cartel cell.",
                tag: "COVERT",
                baseSuccessChance: 0.64,
                onSuccess: {
                    outcomeText: "Strike team neutralizes cartel leadership without public attribution.",
                    headlineTitle: "EXPLOSIONS REPORTED AT CARTEL COMPOUND IN NORTHERN SONORA",
                    headlineSummary: "Mexican authorities attribute blast to internal cartel infighting; border quiet.",
                    severity: "URGENT",
                    deltas: { approval: 3, readiness: -2, authority: 4, intelConfidence: 6 },
                },
                onFailure: {
                    outcomeText: "A US black-ops helicopter suffers a hard landing; photos leak to Mexican media.",
                    headlineTitle: "LEAKED PHOTOS REVEAL US SPECIAL FORCES IN SONORA",
                    headlineSummary: "Mexico City summons US ambassador; Congress demands closed-door briefing.",
                    severity: "FLASH",
                    deltas: { approval: -8, congress: -9, markets: -4, authority: 3 },
                },
            },
            {
                id: "unilateral-buffer",
                label: "Deploy Armored Brigades & Declare Border Emergency",
                summary: "Invoke emergency powers to militarize the border and threaten cross-border strikes.",
                tag: "AUTHORITY",
                baseSuccessChance: 0.68,
                onSuccess: {
                    outcomeText: "Show of force freezes cartel movement and rallies hawkish voters.",
                    headlineTitle: "PENTAGON DEPLOYS ARMORED ELEMENTS TO SOUTHERN BORDER",
                    headlineSummary: "White House declares emergency security zone; freight inspections slow trade.",
                    severity: "FLASH",
                    deltas: { approval: 5, authority: 9, markets: -5, readiness: -3, congress: -3 },
                },
                onFailure: {
                    outcomeText: "Supply chains jam at Laredo and El Paso; markets tumble on tariff fears.",
                    headlineTitle: "BORDER LOCKDOWN RATTLES AUTO & PRODUCE SUPPLY CHAINS",
                    headlineSummary: "Freight delays cost billions as governors and business groups push back.",
                    severity: "FLASH",
                    deltas: { approval: -7, markets: -10, congress: -6, authority: 6 },
                },
            },
        ],
    },
    {
        id: "south-china-sea-ramming",
        region: "INDO-PACIFIC",
        title: "Second Thomas Shoal Standoff",
        briefing:
            "Maritime militia vessels boxed in a Philippine resupply convoy while two PLAN destroyers shadowed a U.S. Navy destroyer at 800 yards. JCS is awaiting Rules of Engagement.",
        severity: "URGENT",
        lat: 9.75,
        lon: 115.86,
        options: [
            {
                id: "freedom-transit",
                label: "Order Escorted Freedom-of-Navigation Transit",
                summary: "Send 7th Fleet destroyers and P-8 patrol aircraft to break the blockade.",
                tag: "FORCE",
                baseSuccessChance: 0.7,
                onSuccess: {
                    outcomeText: "PLAN vessels yield sea room; allies praise US resolve.",
                    headlineTitle: "US 7TH FLEET ESCORTS ALLIED CONVOY THROUGH CONTESTED SHOAL",
                    headlineSummary: "Beijing lodges diplomatic protest but avoids kinetic escalation.",
                    severity: "URGENT",
                    deltas: { approval: 5, readiness: -3, congress: 3 },
                },
                onFailure: {
                    outcomeText: "A minor hull collision sparks a tense standoff and global shipping insurance spikes.",
                    headlineTitle: "US AND CHINESE WARSHIPS BRUSH IN SOUTH CHINA SEA",
                    headlineSummary: "Asian markets dip as emergency hotline channels activate.",
                    severity: "FLASH",
                    deltas: { approval: -4, markets: -8, readiness: -6 },
                },
            },
            {
                id: "backchannel-deescalate",
                label: "Open Backchannel De-escalation with Beijing",
                summary: "Trade a temporary patrol pause for a quiet maritime corridor.",
                tag: "DIPLOMACY",
                baseSuccessChance: 0.75,
                onSuccess: {
                    outcomeText: "Tensions cool and markets rally, though hawks grumble about appeasement.",
                    headlineTitle: "WASHINGTON AND BEIJING AGREE ON MARITIME INCIDENT HOTLINE",
                    headlineSummary: "Naval standoff eases following overnight talks between senior envoys.",
                    severity: "UPDATE",
                    deltas: { markets: 6, approval: -1, congress: -2 },
                },
                onFailure: {
                    outcomeText: "Beijing pockets the pause and expands reef patrols anyway.",
                    headlineTitle: "CHINESE COAST GUARD EXPANDS PATROLS DESPITE TALKS",
                    headlineSummary: "Senate Armed Services Committee blasts administration strategy.",
                    severity: "URGENT",
                    deltas: { approval: -7, congress: -8, readiness: -2 },
                },
            },
            {
                id: "cyber-blinding",
                label: "Cyber-Disrupt Militia Satcom & Radar",
                summary: "Have CYBERCOM quietly blind maritime militia targeting networks.",
                tag: "COVERT",
                baseSuccessChance: 0.65,
                onSuccess: {
                    outcomeText: "Militia vessels lose coordination and scatter without a shot fired.",
                    headlineTitle: "MARITIME MILITIA DISPERSES AFTER WIDESPREAD COMMS OUTAGE",
                    headlineSummary: "Analysts suspect electronic warfare; Manila completes resupply.",
                    severity: "UPDATE",
                    deltas: { approval: 4, intelConfidence: 5, authority: 3 },
                },
                onFailure: {
                    outcomeText: "Retaliatory cyber probes hit West Coast port logistics.",
                    headlineTitle: "CYBER INTRUSIONS SLOW CONTAINER TERMINALS IN LOS ANGELES",
                    headlineSummary: "CISA investigates suspected state-sponsored retaliation.",
                    severity: "FLASH",
                    deltas: { markets: -7, approval: -5, intelConfidence: -4 },
                },
            },
        ],
    },
    {
        id: "leaked-oval-memo",
        region: "DOMESTIC",
        title: "Classified Contingency Memo Leaked",
        briefing:
            "A major newspaper obtained an early National Security Council draft outlining aggressive regime-change options abroad. The Press Corps is demanding answers and the Hill wants testimony.",
        severity: "URGENT",
        lat: 38.9,
        lon: -77.03,
        options: [
            {
                id: "spin-and-declassify",
                label: "Declassify Redacted Context & Spin Routine Planning",
                summary: "Have the Press Secretary frame it as standard Pentagon contingency planning.",
                tag: "DOMESTIC",
                baseSuccessChance: 0.72,
                onSuccess: {
                    outcomeText: "The story fades in two news cycles as routine contingency planning.",
                    headlineTitle: "WHITE HOUSE CALLS LEAKED DOCS 'ROUTINE CONTINGENCY PLANNING'",
                    headlineSummary: "Press briefing defuses controversy; markets remain calm.",
                    severity: "UPDATE",
                    deltas: { approval: 2, congress: 2, markets: 1 },
                },
                onFailure: {
                    outcomeText: "Cable panels dissect every line; your approval takes a bruising hit.",
                    headlineTitle: "SENATE DEMANDS NSC TESTIMONY OVER CONTINGENCY LEAK",
                    headlineSummary: "Bipartisan lawmakers question White House foreign policy posture.",
                    severity: "URGENT",
                    deltas: { approval: -7, congress: -7 },
                },
            },
            {
                id: "doj-leak-hunt",
                label: "Order DOJ Subpoenas & Polygraph Sweeps",
                summary: "Use executive power to hunt the leaker and subpoena reporters' metadata.",
                tag: "AUTHORITY",
                baseSuccessChance: 0.66,
                onSuccess: {
                    outcomeText: "The leak is plugged and staffers fall in line, though press groups rage.",
                    headlineTitle: "DOJ LAUNCHES SWEEPING NATIONAL SECURITY LEAK PROBE",
                    headlineSummary: "Civil liberties groups condemn subpoenas as West Wing tightens discipline.",
                    severity: "URGENT",
                    deltas: { authority: 10, intelConfidence: 6, approval: -4, congress: -5 },
                },
                onFailure: {
                    outcomeText: "A senior aide resigns in protest and testifies publicly against you.",
                    headlineTitle: "NSC OFFICIAL RESIGNS OVER 'POLITICIZED' LEAK CRACKDOWN",
                    headlineSummary: "House Judiciary Committee opens emergency oversight hearings.",
                    severity: "FLASH",
                    deltas: { approval: -9, congress: -10, authority: 4 },
                },
            },
            {
                id: "blame-intel",
                label: "Quietly Distance White House & Blame Rogue Analysts",
                summary: "Preserve deniability while keeping your actual options open.",
                tag: "COVERT",
                baseSuccessChance: 0.68,
                onSuccess: {
                    outcomeText: "Blame lands on mid-level bureaucrats; your hands stay clean.",
                    headlineTitle: "PENTAGON REASSIGNS ANALYSTS AFTER UNAUTHORIZED DRAFT",
                    headlineSummary: "Administration insists policy remains unchanged.",
                    severity: "UPDATE",
                    deltas: { approval: 1, intelConfidence: -4, authority: 2 },
                },
                onFailure: {
                    outcomeText: "Langley pushes back off-the-record; intel cooperation drops.",
                    headlineTitle: "RIFT WIDENS BETWEEN WHITE HOUSE AND INTELLIGENCE AGENCIES",
                    headlineSummary: "Officials warn morale at CIA and DIA is deteriorating.",
                    severity: "URGENT",
                    deltas: { intelConfidence: -10, approval: -4, congress: -4 },
                },
            },
        ],
    },
    {
        id: "panama-canal-chokepoint",
        region: "AMERICAS",
        title: "Panama Canal Strike & Chinese Port Bid",
        briefing:
            "A wildcat dockworkers' strike has backed up 90 container ships at Balboa while a Beijing-backed consortium offers emergency financing for terminal expansion.",
        severity: "URGENT",
        lat: 9.08,
        lon: -79.68,
        options: [
            {
                id: "treasury-counteroffer",
                label: "Deploy Treasury Credit & Trade Incentives",
                summary: "Outbid Beijing with US DFC financing and fast-track mediation.",
                tag: "DIPLOMACY",
                baseSuccessChance: 0.76,
                onSuccess: {
                    outcomeText: "Panama signs the US financing package and dockworkers return to work.",
                    headlineTitle: "US DEVELOPMENT DEAL CLEARS PANAMA CANAL BACKLOG",
                    headlineSummary: "Shipping rates stabilize as Panama rejects rival port financing.",
                    severity: "UPDATE",
                    deltas: { markets: 7, approval: 3, congress: 3 },
                },
                onFailure: {
                    outcomeText: "Congress balks at the price tag; delays drag into next week.",
                    headlineTitle: "PANAMA CANAL CONGESTION PUSHES FREIGHT RATES HIGHER",
                    headlineSummary: "Retailers warn of supply delays as financing talks stall.",
                    severity: "URGENT",
                    deltas: { markets: -6, congress: -3, approval: -3 },
                },
            },
            {
                id: "naval-security-ultimatum",
                label: "Invoke Canal Neutrality Treaty & Send Amphibious Group",
                summary: "Warn Panama City that foreign port control violates US security guarantees.",
                tag: "FORCE",
                baseSuccessChance: 0.64,
                onSuccess: {
                    outcomeText: "Panama cancels the Chinese bid under pressure; strike is broken.",
                    headlineTitle: "US AMPHIBIOUS GROUP ANCHORS OFF PANAMA AS PORT BID PULLED",
                    headlineSummary: "Latin American capitals criticize heavy-handed pressure, but canal reopens.",
                    severity: "FLASH",
                    deltas: { authority: 7, markets: 4, readiness: -4, approval: 2 },
                },
                onFailure: {
                    outcomeText: "Regional backlash erupts and dockworkers sabotage key lock controls.",
                    headlineTitle: "PROTESTS ERUPT IN PANAMA OVER US NAVAL PRESSURE",
                    headlineSummary: "Canal throughput drops 40%; global energy and freight prices spike.",
                    severity: "FLASH",
                    deltas: { markets: -10, approval: -6, congress: -6, readiness: -4 },
                },
            },
            {
                id: "covert-union-leverage",
                label: "Use Covert Labor & Financial Leverage",
                summary: "Freeze cartel-linked union accounts and pressure local brokers.",
                tag: "COVERT",
                baseSuccessChance: 0.67,
                onSuccess: {
                    outcomeText: "Strike leaders fold overnight; US firms quietly secure terminal rights.",
                    headlineTitle: "PANAMA PORT STRIKE ENDS ABRUPTLY AFTER UNION SHAKEUP",
                    headlineSummary: "Shipping resumes at normal pace with minimal diplomatic noise.",
                    severity: "UPDATE",
                    deltas: { markets: 5, intelConfidence: 3, authority: 4 },
                },
                onFailure: {
                    outcomeText: "Sanctions misfire and trigger a wider sympathy strike.",
                    headlineTitle: "PANAMA SHIPPING DISRUPTION SPREADS TO RAIL CORRIDOR",
                    headlineSummary: "Supply chain bottlenecks hit US Gulf ports.",
                    severity: "URGENT",
                    deltas: { markets: -7, approval: -4 },
                },
            },
        ],
    },
    {
        id: "inflation-energy-shock",
        region: "GLOBAL",
        title: "Gulf Tanker Threat & Fuel Price Spike",
        briefing:
            "Proxy drone boats harassed two VLCC tankers in the Strait of Hormuz. Crude jumped 9% overnight, and Treasury warns consumer sentiment is sliding.",
        severity: "FLASH",
        lat: 26.56,
        lon: 56.25,
        options: [
            {
                id: "spr-release",
                label: "Release Strategic Petroleum Reserve & Rally Allies",
                summary: "Flood short-term supply and coordinate IEA reserve releases.",
                tag: "DOMESTIC",
                baseSuccessChance: 0.78,
                onSuccess: {
                    outcomeText: "Crude cools by 6% and pump prices stabilize.",
                    headlineTitle: "US AND ALLIES COORDINATE EMERGENCY OIL RESERVE RELEASE",
                    headlineSummary: "Energy futures retreat from highs following White House announcement.",
                    severity: "UPDATE",
                    deltas: { markets: 6, approval: 4, readiness: -2 },
                },
                onFailure: {
                    outcomeText: "Traders shrug off the release; analysts warn reserves are thinning.",
                    headlineTitle: "CRUDE HOLDS ABOVE $95 DESPITE RESERVE RELEASE",
                    headlineSummary: "Opposition lawmakers criticize depletion of strategic stockpiles.",
                    severity: "URGENT",
                    deltas: { markets: -5, approval: -4, congress: -4 },
                },
            },
            {
                id: "retaliatory-strikes",
                label: "Order Precision Strikes on Launch Sites",
                summary: "Task CENTCOM stealth aircraft to wipe out coastal drone depots.",
                tag: "FORCE",
                baseSuccessChance: 0.69,
                onSuccess: {
                    outcomeText: "Launch sites destroyed; shipping lanes reopen within 48 hours.",
                    headlineTitle: "US AIRSTRIKES DESTROY COASTAL DRONE BASES NEAR HORMUZ",
                    headlineSummary: "Pentagon reports all aircraft returned safely; tanker traffic resumes.",
                    severity: "FLASH",
                    deltas: { approval: 5, markets: 4, readiness: -4, authority: 3 },
                },
                onFailure: {
                    outcomeText: "Proxy forces fire anti-ship missiles in retaliation; insurance soars.",
                    headlineTitle: "RETALIATORY MISSILE SALVO HITS COMMERCIAL TANKER",
                    headlineSummary: "Oil spikes further as Pentagon deploys additional air-defense destroyers.",
                    severity: "FLASH",
                    deltas: { markets: -9, approval: -6, readiness: -6 },
                },
            },
            {
                id: "price-controls-decree",
                label: "Sign Emergency Energy Export Ban",
                summary: "Use executive decree to halt US LNG & crude exports to force domestic prices down.",
                tag: "AUTHORITY",
                baseSuccessChance: 0.63,
                onSuccess: {
                    outcomeText: "Domestic fuel drops fast, though European allies scramble for supply.",
                    headlineTitle: "WHITE HOUSE HALTS ENERGY EXPORTS UNDER EMERGENCY ORDER",
                    headlineSummary: "US gas prices dip while Brussels requests urgent consultations.",
                    severity: "FLASH",
                    deltas: { approval: 6, authority: 8, markets: -3, congress: -5 },
                },
                onFailure: {
                    outcomeText: "Energy stocks crater and allies threaten retaliatory tariffs.",
                    headlineTitle: "EXPORT BAN SPARKS ENERGY SECTOR SELL-OFF",
                    headlineSummary: "Refiners warn of unintended bottlenecks as markets slide.",
                    severity: "FLASH",
                    deltas: { markets: -11, approval: -5, congress: -8 },
                },
            },
        ],
    },
];

export const ADVISOR_ACTIONS: AdvisorAction[] = [
    {
        id: "cia-recon",
        contactId: "cia-director",
        label: "Run Deep Covert Recon",
        description: "Task Langley to sharpen intelligence confidence and uncover hidden threats (+14 Intel).",
        cost: 1,
        execute: (state) => {
            applyVitalDeltas(state.vitals, { intelConfidence: 14, readiness: -1 });
            return {
                message: "Director Hale: 'Satellite & HUMINT tasking shifted. Our confidence just jumped.'",
                headline: {
                    region: "INTELLIGENCE",
                    title: "LANGLEY INCREASES GLOBAL SATELLITE & SIGNALS COVERAGE",
                    summary: "Routine intelligence posture adjustment reported by defense observers.",
                    severity: "UPDATE",
                    lat: 38.95,
                    lon: -77.14,
                },
            };
        },
    },
    {
        id: "pentagon-readiness",
        contactId: "secretary-of-defense",
        label: "Surge Combat Readiness",
        description: "Accelerate logistics, munition stocks, and carrier rotations (+12 Readiness, -2 Markets).",
        cost: 1,
        execute: (state) => {
            applyVitalDeltas(state.vitals, { readiness: 12, markets: -2 });
            return {
                message: "SecDef Pendelton: 'Combatant commands are spinning up. Munitions and airlift are green.'",
                headline: {
                    region: "PENTAGON",
                    title: "US FORCES CONDUCT EXPEDITED LOGISTICS & READINESS DRILL",
                    summary: "Air Mobility Command and naval task groups test rapid deployment timelines.",
                    severity: "UPDATE",
                    lat: 38.87,
                    lon: -77.05,
                },
            };
        },
    },
    {
        id: "press-spin",
        contactId: "press-secretary",
        label: "Prime-Time Media Blitz",
        description: "Frame the administration's narrative across major networks (+7 Approval).",
        cost: 1,
        execute: (state) => {
            const gain = state.vitals.authority > 70 ? 4 : 7;
            applyVitalDeltas(state.vitals, { approval: gain });
            return {
                message: `Marcus Sterling: 'Networks picked up our talking points. Approval ticked up +${gain}%.'`,
            };
        },
    },
    {
        id: "whip-congress",
        contactId: "speaker-house",
        label: "Whip Congressional Coalition",
        description: "Trade committee favors and pork-barrel riders for Hill support (+10 Congress, -2 Markets).",
        cost: 1,
        execute: (state) => {
            applyVitalDeltas(state.vitals, { congress: 10, markets: -2 });
            return {
                message: "Speaker Gallagher: 'I twisted some arms in the cloakroom. You've got breathing room on the Hill.'",
            };
        },
    },
    {
        id: "treasury-stabilize",
        contactId: "secretary-of-treasury",
        label: "Coordinate Market Backstop",
        description: "Calm bond desks and signal predictable fiscal policy (+9 Markets, -2 Authority).",
        cost: 1,
        execute: (state) => {
            applyVitalDeltas(state.vitals, { markets: 9, authority: -2 });
            return {
                message: "Sec. Brooks: 'Wall Street loved the steady hand. Volatility just dropped.'",
            };
        },
    },
    {
        id: "doj-emergency-decree",
        contactId: "attorney-general",
        label: "Draft Unitary Executive Decree",
        description: "Expand emergency presidential powers & sideline oversight (+12 Authority, -6 Congress, -3 Approval).",
        cost: 1,
        execute: (state) => {
            applyVitalDeltas(state.vitals, { authority: 12, congress: -6, approval: -3 });
            return {
                message: "AG Morales: 'The legal memo is signed, Mr. President. You have broad unilateral latitude now.'",
                headline: {
                    region: "WASHINGTON",
                    title: "WHITE HOUSE ASSERTS EXPANDED EMERGENCY EXECUTIVE POWERS",
                    summary: "Constitutional scholars and opposition lawmakers debate sweeping new OLC opinion.",
                    severity: "URGENT",
                    lat: 38.9,
                    lon: -77.03,
                },
            };
        },
    },
    {
        id: "cos-purge-loyalists",
        contactId: "chief-of-staff",
        label: "Purge & Install Loyalists",
        description: "Replace hesitant deputies with loyalists (+10 Authority, +5 Intel, -5 Approval, -5 Readiness).",
        cost: 1,
        minAuthority: 35,
        execute: (state) => {
            applyVitalDeltas(state.vitals, { authority: 10, intelConfidence: 5, approval: -5, readiness: -5 });
            for (const key of Object.keys(state.advisorLoyalty)) {
                state.advisorLoyalty[key] = clampVital(state.advisorLoyalty[key] + 15);
            }
            return {
                message: "Eleanor Vance: 'The resignations are processed. Everyone left in the building is loyal to you.'",
                headline: {
                    region: "WASHINGTON",
                    title: "SENIOR PENTAGON AND CABINET DEPUTIES REPLACED IN SHAKEUP",
                    summary: "White House installs loyalists across key national security posts.",
                    severity: "FLASH",
                    lat: 38.9,
                    lon: -77.03,
                },
            };
        },
    },
];

function cloneCrisis(tpl: CrisisTemplate): ActiveCrisis {
    return {
        ...tpl,
        options: tpl.options.map((o) => ({ ...o })) as [CrisisOption, CrisisOption, CrisisOption],
    };
}

function drawNextCrises(state: GameState, count: number): ActiveCrisis[] {
    const pool = CRISIS_TEMPLATES.filter(
        (t) =>
            !state.resolvedCrisisIds.includes(t.id) &&
            !state.activeCrises.some((a) => a.id === t.id),
    );
    const source = pool.length > 0 ? pool : CRISIS_TEMPLATES;
    const picked: ActiveCrisis[] = [];
    const available = [...source];

    for (let i = 0; i < count && available.length > 0; i++) {
        const idx = Math.floor(nextRandom(state) * available.length);
        const [chosen] = available.splice(idx, 1);
        picked.push(cloneCrisis(chosen));
    }
    return picked;
}

export function createInitialGameState(
    difficulty: DifficultyId = "standard",
    seed = Math.floor(Date.now() % 1000000),
): GameState {
    const cfg = DIFFICULTIES[difficulty];
    const state: GameState = {
        seed,
        rngState: seed || 1337,
        difficulty,
        week: 1,
        actionsRemaining: cfg.actionsPerWeek,
        maxActionsPerWeek: cfg.actionsPerWeek,
        callsMadeThisWeek: 0,
        officeVisitor: null,
        vitals: {
            approval: cfg.startingApproval,
            markets: cfg.startingMarkets,
            readiness: cfg.startingReadiness,
            authority: cfg.startingAuthority,
            congress: cfg.startingCongress,
            intelConfidence: clampVital(65 + cfg.intelAccuracyBonus),
        },
        countries: [],
        activeOperations: [],
        activeCrises: [],
        resolvedCrisisIds: [],
        weeklyLog: [
            {
                week: 1,
                title: "Inauguration Complete",
                detail: `Difficulty: ${cfg.label}. You have ${cfg.actionsPerWeek} Executive Actions per week. Open your Briefing or call advisors to shape the world.`,
                tone: "neutral",
            },
        ],
        headlines: [],
        usedAdvisorActionsThisWeek: [],
        advisorLoyalty: {
            "chief-of-staff": 80,
            "press-secretary": 75,
            "secretary-of-state": 65,
            "secretary-of-defense": 68,
            "secretary-of-treasury": 70,
            "attorney-general": 74,
            "nsa-advisor": 72,
            "cia-director": 66,
            "jcs-chair": 68,
            "speaker-house": 50,
            "senate-majority": 52,
        },
        gameOver: null,
    };

    // Slight seeded starting variance so every run feels distinct
    state.vitals.approval = clampVital(state.vitals.approval + Math.round((nextRandom(state) - 0.5) * 6));
    state.vitals.congress = clampVital(state.vitals.congress + Math.round((nextRandom(state) - 0.5) * 8));

    // Seed hidden geopolitical postures for each country
    const postures: HiddenPosture[] = ["hardliner", "pragmatic", "fragile"];
    state.countries = BASE_COUNTRIES.map((c) => ({
        ...c,
        theaters: c.theaters.map((t) => ({ ...t })) as [TheaterOption, TheaterOption, TheaterOption],
        hiddenPosture: postures[Math.floor(nextRandom(state) * postures.length)],
    }));

    state.activeCrises = drawNextCrises(state, 2);
    state.officeVisitor = rollOfficeVisitor(state, true);
    state.headlines = state.activeCrises.map((c, idx) => ({
        id: `week1-${c.id}-${idx}`,
        region: c.region,
        title: c.title.toUpperCase(),
        summary: c.briefing,
        severity: c.severity,
        lat: c.lat,
        lon: c.lon,
    }));

    return state;
}

export function pushHeadline(state: GameState, headline: Omit<WorldHeadline, "id">): void {
    const entry: WorldHeadline = {
        ...headline,
        id: `hl-w${state.week}-${state.headlines.length + 1}`,
    };
    state.headlines = [entry, ...state.headlines].slice(0, 8);
}

export function resolveCrisisOption(
    state: GameState,
    crisisId: string,
    optionId: string,
): { success: boolean; outcomeText: string } | null {
    if (state.gameOver || state.actionsRemaining <= 0) return null;
    const crisis = state.activeCrises.find((c) => c.id === crisisId);
    if (!crisis || crisis.resolvedOptionId) return null;

    const option = crisis.options.find((o) => o.id === optionId);
    if (!option) return null;
    if (option.requiresAuthority && state.vitals.authority < option.requiresAuthority) {
        return null;
    }

    const cfg = DIFFICULTIES[state.difficulty];
    const intelBonus = (state.vitals.intelConfidence - 60) * 0.003;
    const readinessBonus = option.tag === "FORCE" ? (state.vitals.readiness - 65) * 0.003 : 0;
    const successProb = Math.max(
        0.15,
        Math.min(0.95, option.baseSuccessChance + intelBonus + readinessBonus),
    );

    const roll = nextRandom(state);
    const success = roll <= successProb;
    const branch = success ? option.onSuccess : option.onFailure;

    applyVitalDeltas(state.vitals, branch.deltas, cfg.volatilityMultiplier);
    crisis.resolvedOptionId = optionId;
    crisis.resolutionNote = branch.outcomeText;
    state.actionsRemaining = Math.max(0, state.actionsRemaining - 1);

    if (!state.resolvedCrisisIds.includes(crisis.id)) {
        state.resolvedCrisisIds.push(crisis.id);
    }

    pushHeadline(state, {
        region: crisis.region,
        title: branch.headlineTitle,
        summary: branch.headlineSummary,
        severity: branch.severity,
        lat: crisis.lat,
        lon: crisis.lon,
    });

    state.weeklyLog.unshift({
        week: state.week,
        title: `${crisis.title}: ${success ? "Success" : "Complication"}`,
        detail: branch.outcomeText,
        tone: success ? "positive" : "warning",
    });

    checkGameOver(state);
    return { success, outcomeText: branch.outcomeText };
}

export function executeAdvisorAction(
    state: GameState,
    actionId: string,
): { ok: boolean; message: string } {
    if (state.gameOver) return { ok: false, message: "Term has ended." };
    const action = ADVISOR_ACTIONS.find((a) => a.id === actionId);
    if (!action) return { ok: false, message: "Unknown directive." };
    if (state.usedAdvisorActionsThisWeek.includes(actionId)) {
        return { ok: false, message: "Already executed this directive this week." };
    }
    if (state.actionsRemaining < action.cost) {
        return { ok: false, message: "No Executive Actions remaining this week. End the week to continue." };
    }
    if (action.minAuthority && state.vitals.authority < action.minAuthority) {
        return {
            ok: false,
            message: `Requires Executive Authority ${action.minAuthority}+ (currently ${state.vitals.authority}).`,
        };
    }

    state.actionsRemaining -= action.cost;
    state.usedAdvisorActionsThisWeek.push(actionId);
    const result = action.execute(state);

    if (result.headline) {
        pushHeadline(state, result.headline);
    }
    state.weeklyLog.unshift({
        week: state.week,
        title: action.label,
        detail: result.message,
        tone: "neutral",
    });

    checkGameOver(state);
    return { ok: true, message: result.message };
}

export function advanceWeek(state: GameState): void {
    if (state.gameOver) return;

    const cfg = DIFFICULTIES[state.difficulty];

    // Unresolved crises cause drift/fallout at end of week
    for (const crisis of state.activeCrises) {
        if (!crisis.resolvedOptionId) {
            applyVitalDeltas(
                state.vitals,
                { approval: -3, markets: -3, congress: -2 },
                cfg.volatilityMultiplier,
            );
            state.weeklyLog.unshift({
                week: state.week,
                title: `Unresolved: ${crisis.title}`,
                detail: "Inaction allowed the situation to fester over the week.",
                tone: "warning",
            });
        }
    }

    // Subtle weekly drift when pushing authoritarian control
    if (state.vitals.authority >= 75) {
        applyVitalDeltas(state.vitals, { congress: -3 }, cfg.volatilityMultiplier);
    }

    // Progress active military / covert operations & trigger realistic counter-moves
    progressActiveOperations(state);

    state.week += 1;
    state.actionsRemaining = cfg.actionsPerWeek;
    state.callsMadeThisWeek = 0;
    state.usedAdvisorActionsThisWeek = [];
    state.officeVisitor = rollOfficeVisitor(state, false);

    // Draw 1–2 fresh crises for the new week
    const nextCount = nextRandom(state) < 0.45 ? 2 : 1;
    state.activeCrises = drawNextCrises(state, nextCount);
    for (const c of state.activeCrises) {
        pushHeadline(state, {
            region: c.region,
            title: c.title.toUpperCase(),
            summary: c.briefing,
            severity: c.severity,
            lat: c.lat,
            lon: c.lon,
        });
    }

    checkGameOver(state);
}

export function checkGameOver(state: GameState): void {
    if (state.vitals.markets <= 5) {
        state.gameOver = {
            reason: "economic_collapse",
            title: "Sovereign Market Collapse",
            summary:
                "Treasury yields spiked past breaking point and supply chains froze. Emergency leadership took over economic stabilization.",
        };
        return;
    }

    if (state.vitals.approval <= 8 && state.vitals.congress <= 15 && state.vitals.authority < 75) {
        state.gameOver = {
            reason: "impeachment",
            title: "Impeached & Removed from Office",
            summary:
                "Without emergency authoritarian control, a bipartisan supermajority in Congress voted to remove you from office.",
        };
        return;
    }

    if (state.vitals.authority >= 82 && state.vitals.readiness <= 22 && state.vitals.approval <= 18) {
        state.gameOver = {
            reason: "coup",
            title: "Joint Chiefs Constitutional Intervention",
            summary:
                "Overextended military readiness and sweeping executive decrees triggered a refusal of orders at the Pentagon.",
        };
    }
}

export function estimateOperation(
    state: GameState,
    countryId: string,
    whereId: string,
    howId: DoctrineOption["id"],
    whenId: TimingOption["id"],
): OperationEstimate | null {
    const country = state.countries.find((c) => c.id === countryId);
    if (!country) return null;
    const theater = country.theaters.find((t) => t.id === whereId);
    const doctrine = DOCTRINE_OPTIONS.find((d) => d.id === howId);
    const timing = TIMING_OPTIONS.find((t) => t.id === whenId);
    if (!theater || !doctrine || !timing) return null;

    const flashpointActive = state.headlines.some((h) => h.severity === "FLASH");
    const postureMod =
        country.hiddenPosture === "fragile" ? 0.1 : country.hiddenPosture === "hardliner" ? -0.08 : 0;
    const strengthPenalty = (country.militaryStrength - 45) * 0.004;
    const readinessBonus = (state.vitals.readiness - 65) * 0.0035;
    const intelBonus =
        doctrine.id === "covert"
            ? (state.vitals.intelConfidence - 55) * 0.0045
            : (state.vitals.intelConfidence - 60) * 0.002;
    const timingBonus =
        timing.id === "distraction" && !flashpointActive ? -0.04 : timing.surpriseBonus;

    const rawChance =
        0.54 +
        theater.logisticsModifier +
        doctrine.baseSuccessBonus +
        timingBonus +
        postureMod +
        readinessBonus +
        intelBonus -
        strengthPenalty;

    const trueChance = Math.max(0.1, Math.min(0.94, rawChance));
    const spread = Math.max(0.04, (100 - state.vitals.intelConfidence) * 0.0025);
    const displayMin = Math.max(5, Math.round((trueChance - spread) * 100));
    const displayMax = Math.min(98, Math.round((trueChance + spread) * 100));

    const warnings: string[] = [];
    if (doctrine.id === "blitz" && state.vitals.congress < 45 && state.vitals.authority < 55) {
        warnings.push("Low Congress & Authority: Full-scale blitz without AUMF will trigger severe political blowback.");
    }
    if (state.vitals.readiness < doctrine.readinessCost + 15) {
        warnings.push("Military readiness is tight for this force posture.");
    }
    if (timing.requiresFlashpoint && !flashpointActive) {
        warnings.push("No active FLASH global crisis to mask this strike.");
    }
    if (country.economicLeverage >= 70) {
        warnings.push(`${country.name} has high trade leverage — expect sharp market disruption.`);
    }

    return {
        trueChance,
        displayMin,
        displayMax,
        durationWeeks: doctrine.durationWeeks,
        readinessCost: doctrine.readinessCost,
        flashpointActive,
        warnings,
    };
}

export function launchOperation(
    state: GameState,
    params: {
        countryId: string;
        whereId: string;
        howId: DoctrineOption["id"];
        whenId: TimingOption["id"];
    },
): { ok: boolean; message: string; operation?: ActiveOperation } {
    if (state.gameOver) return { ok: false, message: "Term has ended." };
    if (state.actionsRemaining <= 0) {
        return { ok: false, message: "No Executive Actions remaining this week." };
    }
    if (state.activeOperations.some((op) => op.countryId === params.countryId && op.status === "in_progress")) {
        return { ok: false, message: "An operation is already underway in this country." };
    }

    const country = state.countries.find((c) => c.id === params.countryId);
    const est = estimateOperation(state, params.countryId, params.whereId, params.howId, params.whenId);
    if (!country || !est) return { ok: false, message: "Invalid operation parameters." };

    const theater = country.theaters.find((t) => t.id === params.whereId)!;
    const doctrine = DOCTRINE_OPTIONS.find((d) => d.id === params.howId)!;
    const timing = TIMING_OPTIONS.find((t) => t.id === params.whenId)!;
    const cfg = DIFFICULTIES[state.difficulty];

    state.actionsRemaining -= 1;
    const congressPenalty = Math.min(0, doctrine.congressHit + timing.congressMitigation);
    const marketPenalty = Math.round((doctrine.marketHit + theater.marketImpact) * 0.5);
    const unauthorizedBlitzPenalty =
        doctrine.id === "blitz" && state.vitals.congress < 45 && state.vitals.authority < 55 ? -8 : 0;

    applyVitalDeltas(
        state.vitals,
        {
            readiness: -doctrine.readinessCost,
            authority: doctrine.authorityGain,
            congress: congressPenalty + unauthorizedBlitzPenalty,
            markets: marketPenalty,
            approval: theater.backlashImpact,
        },
        cfg.volatilityMultiplier,
    );

    country.status = "contested";
    country.relations = Math.max(-100, country.relations - (doctrine.id === "covert" ? 20 : 55));

    const op: ActiveOperation = {
        id: `op-w${state.week}-${country.id}`,
        countryId: country.id,
        countryName: country.name,
        whereId: theater.id,
        whereLabel: theater.label,
        howId: doctrine.id,
        howLabel: doctrine.label,
        whenId: timing.id,
        whenLabel: timing.label,
        startedWeek: state.week,
        weeksElapsed: 0,
        durationWeeks: doctrine.durationWeeks,
        estimatedChance: est.trueChance,
        status: "in_progress",
        phaseNotes: [`Week ${state.week}: Launched ${doctrine.label} targeting ${theater.label} (${timing.label}).`],
    };

    state.activeOperations.unshift(op);

    pushHeadline(state, {
        region: country.region,
        title:
            doctrine.id === "covert"
                ? `EXPLOSIONS & BLACKOUTS REPORTED IN ${country.name.toUpperCase()}`
                : `US FORCES LAUNCH ${doctrine.id.toUpperCase()} OPERATION IN ${country.name.toUpperCase()}`,
        summary: `${theater.label} under active pressure; global capitals convene emergency sessions.`,
        severity: "FLASH",
        lat: country.lat,
        lon: country.lon,
    });

    state.weeklyLog.unshift({
        week: state.week,
        title: `Operation Launched: ${country.name}`,
        detail: `${doctrine.label} in ${theater.label} (${timing.label}).`,
        tone: "neutral",
    });

    checkGameOver(state);
    return { ok: true, message: `Operation launched against ${country.name}.`, operation: op };
}

function progressActiveOperations(state: GameState): void {
    const cfg = DIFFICULTIES[state.difficulty];

    for (const op of state.activeOperations) {
        if (op.status !== "in_progress") continue;
        const country = state.countries.find((c) => c.id === op.countryId);
        if (!country) continue;
        const theater = country.theaters.find((t) => t.id === op.whereId) ?? country.theaters[0];

        op.weeksElapsed += 1;

        // Week 1 counter-move from target country
        if (op.weeksElapsed === 1 && op.weeksElapsed < op.durationWeeks) {
            const marketHit = Math.round(-(country.economicLeverage * 0.08));
            applyVitalDeltas(
                state.vitals,
                { markets: marketHit, readiness: -3, approval: -2 },
                cfg.volatilityMultiplier,
            );
            const note = `Week ${state.week} Counter-Move: ${theater.counterMoveNote}`;
            op.phaseNotes.push(note);
            pushHeadline(state, {
                region: country.region,
                title: `${country.name.toUpperCase()} RETALIATES IN ${theater.label.toUpperCase()}`,
                summary: theater.counterMoveNote,
                severity: "FLASH",
                lat: country.lat,
                lon: country.lon,
            });
            state.weeklyLog.unshift({
                week: state.week,
                title: `${country.name} Counter-Move`,
                detail: theater.counterMoveNote,
                tone: "warning",
            });
            continue;
        }

        // Final resolution when duration reached
        if (op.weeksElapsed >= op.durationWeeks) {
            const roll = nextRandom(state);
            if (roll <= op.estimatedChance) {
                op.status = "succeeded";
                country.status = "occupied";
                country.stability = clampVital(country.stability - 25);
                country.militaryStrength = clampVital(country.militaryStrength - 40);
                applyVitalDeltas(
                    state.vitals,
                    { approval: 8, authority: 6, markets: 4, congress: 3 },
                    cfg.volatilityMultiplier,
                );
                const note = `Week ${state.week} Outcome: Objective secured in ${theater.label}. ${country.name} leadership forced to accept US terms.`;
                op.phaseNotes.push(note);
                pushHeadline(state, {
                    region: country.region,
                    title: `${country.name.toUpperCase()} CONCEDES TERMS AFTER ${op.howId.toUpperCase()} CAMPAIGN`,
                    summary: `US forces control ${theater.label}; emergency transition authority established.`,
                    severity: "FLASH",
                    lat: country.lat,
                    lon: country.lon,
                });
                state.weeklyLog.unshift({
                    week: state.week,
                    title: `Victory in ${country.name}`,
                    detail: note,
                    tone: "positive",
                });
            } else if (roll <= op.estimatedChance + 0.2) {
                op.status = "stalemate";
                country.status = "contested";
                applyVitalDeltas(
                    state.vitals,
                    { approval: -4, markets: -5, readiness: -5, congress: -4 },
                    cfg.volatilityMultiplier,
                );
                const note = `Week ${state.week} Outcome: Stalemate in ${theater.label}. Irregular resistance persists.`;
                op.phaseNotes.push(note);
                pushHeadline(state, {
                    region: country.region,
                    title: `FIGHTING STALLS IN ${country.name.toUpperCase()} AS INSURGENCY GROWS`,
                    summary: `Pentagon requests additional rotations while supply costs climb.`,
                    severity: "URGENT",
                    lat: country.lat,
                    lon: country.lon,
                });
                state.weeklyLog.unshift({
                    week: state.week,
                    title: `Stalemate in ${country.name}`,
                    detail: note,
                    tone: "warning",
                });
            } else {
                op.status = "repelled";
                country.status = "sovereign";
                applyVitalDeltas(
                    state.vitals,
                    { approval: -10, markets: -8, readiness: -8, congress: -9 },
                    cfg.volatilityMultiplier,
                );
                const note = `Week ${state.week} Outcome: Operation repelled. ${country.name} rallied international support and inflicted heavy setbacks.`;
                op.phaseNotes.push(note);
                pushHeadline(state, {
                    region: country.region,
                    title: `US OPERATION IN ${country.name.toUpperCase()} SUFFERS MAJOR SETBACK`,
                    summary: `Emergency withdrawal ordered from ${theater.label}; Congress demands hearings.`,
                    severity: "FLASH",
                    lat: country.lat,
                    lon: country.lon,
                });
                state.weeklyLog.unshift({
                    week: state.week,
                    title: `Setback in ${country.name}`,
                    detail: note,
                    tone: "critical",
                });
            }
        }
    }
}

export function performCountryDiplomacy(
    state: GameState,
    countryId: string,
    action: "outreach" | "sanctions" | "destabilize",
): { ok: boolean; message: string } {
    if (state.gameOver) return { ok: false, message: "Term has ended." };
    if (state.actionsRemaining <= 0) return { ok: false, message: "No Executive Actions remaining this week." };
    const country = state.countries.find((c) => c.id === countryId);
    if (!country) return { ok: false, message: "Country not found." };

    const cfg = DIFFICULTIES[state.difficulty];
    state.actionsRemaining -= 1;

    if (action === "outreach") {
        country.relations = Math.min(100, country.relations + 14);
        applyVitalDeltas(state.vitals, { markets: 3, approval: 2 }, cfg.volatilityMultiplier);
        const msg = `State Dept opened high-level talks with ${country.name} (+14 Relations).`;
        state.weeklyLog.unshift({ week: state.week, title: `Diplomacy: ${country.name}`, detail: msg, tone: "positive" });
        return { ok: true, message: msg };
    }

    if (action === "sanctions") {
        country.relations = Math.max(-100, country.relations - 18);
        country.stability = clampVital(country.stability - 8);
        if (country.status === "sovereign") country.status = "sanctioned";
        const marketHit = country.economicLeverage > 70 ? -4 : -1;
        applyVitalDeltas(state.vitals, { markets: marketHit, authority: 2 }, cfg.volatilityMultiplier);
        const msg = `Treasury imposed targeted financial sanctions on ${country.name}.`;
        pushHeadline(state, {
            region: country.region,
            title: `US IMPOSES NEW SANCTIONS PACKAGE ON ${country.name.toUpperCase()}`,
            summary: `Treasury targets sovereign debt, energy firms, and senior officials.`,
            severity: "URGENT",
            lat: country.lat,
            lon: country.lon,
        });
        state.weeklyLog.unshift({ week: state.week, title: `Sanctions: ${country.name}`, detail: msg, tone: "neutral" });
        checkGameOver(state);
        return { ok: true, message: msg };
    }

    // destabilize
    const success = nextRandom(state) <= 0.55 + (state.vitals.intelConfidence - 55) * 0.004;
    if (success) {
        country.stability = clampVital(country.stability - 15);
        country.militaryStrength = clampVital(country.militaryStrength - 8);
        applyVitalDeltas(state.vitals, { authority: 3, intelConfidence: 3 }, cfg.volatilityMultiplier);
        const msg = `CIA covertly weakened ${country.name}'s internal cohesion (-15 Stability).`;
        state.weeklyLog.unshift({ week: state.week, title: `Covert Op: ${country.name}`, detail: msg, tone: "positive" });
        return { ok: true, message: msg };
    } else {
        country.relations = Math.max(-100, country.relations - 22);
        applyVitalDeltas(state.vitals, { approval: -4, congress: -4, intelConfidence: -5 }, cfg.volatilityMultiplier);
        const msg = `Covert destabilization in ${country.name} was exposed by local counter-intel.`;
        state.weeklyLog.unshift({ week: state.week, title: `Covert Blowback: ${country.name}`, detail: msg, tone: "warning" });
        checkGameOver(state);
        return { ok: true, message: msg };
    }
}

const VISITOR_TEMPLATES: Array<Omit<OfficeVisitor, "resolvedOptionId" | "resolutionNote">> = [
    {
        contactId: "chief-of-staff",
        name: "Eleanor Vance",
        title: "White House Chief of Staff",
        prompt:
            "Mr. President, the West Wing is buzzing about our priorities this week. Should we keep Congress in the loop or tighten executive discipline?",
        options: [
            {
                id: "cos-bipartisan",
                label: "Share a bipartisan heads-up with leadership",
                outcomeText: "Eleanor nods: 'Smart—it buys us goodwill on the Hill.' (+4 Congress, +4 Loyalty)",
                loyaltyDelta: 4,
                deltas: { congress: 4, approval: 1 },
            },
            {
                id: "cos-tighten",
                label: "Keep everything inside the West Wing",
                outcomeText: "Eleanor closes her folder: 'Understood. Tight ship, no leaks.' (+4 Authority, +3 Intel)",
                loyaltyDelta: 2,
                deltas: { authority: 4, intelConfidence: 3 },
            },
        ],
    },
    {
        contactId: "cia-director",
        name: "Director Victor Hale",
        title: "Director of the CIA",
        prompt:
            "Mr. President, Langley picked up unverified chatter on foreign supply lines. Want me to dedicate extra covert assets or play it safe?",
        options: [
            {
                id: "cia-task",
                label: "Authorize aggressive HUMINT tasking",
                outcomeText: "Hale: 'Assets are moving. Expect sharper target estimates.' (+8 Intel, -2 Readiness)",
                loyaltyDelta: 4,
                deltas: { intelConfidence: 8, readiness: -2 },
            },
            {
                id: "cia-caution",
                label: "Hold covert assets in reserve",
                outcomeText: "Hale: 'Copy, sir. We'll keep our footprint quiet this week.' (+2 Readiness)",
                loyaltyDelta: -1,
                deltas: { readiness: 2 },
            },
        ],
    },
    {
        contactId: "secretary-of-defense",
        name: "Gen. Arthur Pendelton (Ret.)",
        title: "Secretary of Defense",
        prompt:
            "Combatant commanders are asking whether to prioritize rapid deployment drills or hold budget for procurement.",
        options: [
            {
                id: "secdef-drills",
                label: "Order immediate readiness drills",
                outcomeText: "Pendelton: 'Units are spinning up now.' (+6 Readiness, -2 Markets)",
                loyaltyDelta: 5,
                deltas: { readiness: 6, markets: -2 },
            },
            {
                id: "secdef-steady",
                label: "Keep forces at normal posture",
                outcomeText: "Pendelton: 'Understood, Mr. President. Markets will appreciate the calm.' (+3 Markets)",
                loyaltyDelta: 0,
                deltas: { markets: 3 },
            },
        ],
    },
    {
        contactId: "press-secretary",
        name: "Marcus Sterling",
        title: "White House Press Secretary",
        prompt:
            "The Brady Briefing Room is packed. Do you want me to project strength and defiance, or strike a reassuring tone?",
        options: [
            {
                id: "press-reassure",
                label: "Strike a calm, steady-hand tone",
                outcomeText: "Sterling: 'The evening anchors loved the steady messaging.' (+4 Approval, +2 Markets)",
                loyaltyDelta: 3,
                deltas: { approval: 4, markets: 2 },
            },
            {
                id: "press-hawk",
                label: "Project unapologetic executive strength",
                outcomeText: "Sterling: 'Bold—our base is fired up, though critics are loud.' (+4 Authority, +2 Approval, -2 Congress)",
                loyaltyDelta: 2,
                deltas: { authority: 4, approval: 2, congress: -2 },
            },
        ],
    },
    {
        contactId: "speaker-house",
        name: "Rep. Thomas Gallagher",
        title: "Speaker of the House",
        prompt:
            "Mr. President, I walked over from the Capitol. My caucus is nervous about unilateral moves. Give me something to take back to them.",
        options: [
            {
                id: "speaker-consult",
                label: "Promise regular War Powers consultations",
                outcomeText: "Gallagher: 'Appreciate it. That'll quiet the floor for now.' (+6 Congress, -2 Authority)",
                loyaltyDelta: 6,
                deltas: { congress: 6, authority: -2 },
            },
            {
                id: "speaker-firm",
                label: "Remind him who commands the executive branch",
                outcomeText: "Gallagher frowns: 'Alright, Mr. President. Don't expect an easy vote.' (+5 Authority, -5 Congress)",
                loyaltyDelta: -6,
                deltas: { authority: 5, congress: -5 },
            },
        ],
    },
];

export function rollOfficeVisitor(state: GameState, force = false): OfficeVisitor | null {
    if (!force && nextRandom(state) > 0.65) {
        return null;
    }
    const idx = force ? 0 : Math.floor(nextRandom(state) * VISITOR_TEMPLATES.length);
    const tpl = VISITOR_TEMPLATES[idx];
    return {
        ...tpl,
        options: [{ ...tpl.options[0] }, { ...tpl.options[1] }],
    };
}

export function resolveOfficeVisitor(
    state: GameState,
    optionId: string,
): { ok: boolean; note: string } {
    const visitor = state.officeVisitor;
    if (!visitor || visitor.resolvedOptionId) {
        return { ok: false, note: "No active visitor conversation." };
    }
    const opt = visitor.options.find((o) => o.id === optionId);
    if (!opt) return { ok: false, note: "Invalid dialogue choice." };

    const cfg = DIFFICULTIES[state.difficulty];
    if (opt.deltas) {
        applyVitalDeltas(state.vitals, opt.deltas, cfg.volatilityMultiplier);
    }
    if (opt.loyaltyDelta) {
        state.advisorLoyalty[visitor.contactId] = clampVital(
            (state.advisorLoyalty[visitor.contactId] ?? 65) + opt.loyaltyDelta,
        );
    }
    visitor.resolvedOptionId = opt.id;
    visitor.resolutionNote = opt.outcomeText;

    state.weeklyLog.unshift({
        week: state.week,
        title: `Oval Office Visit: ${visitor.name}`,
        detail: opt.outcomeText,
        tone: "neutral",
    });

    checkGameOver(state);
    return { ok: true, note: opt.outcomeText };
}

export function recordPhoneCall(state: GameState, _contactId: string): void {
    state.callsMadeThisWeek += 1;
}

export function canEndWeek(state: GameState): { allowed: boolean; reason?: string } {
    if (state.gameOver) return { allowed: false, reason: "Term has ended." };
    if (state.callsMadeThisWeek < 1) {
        return {
            allowed: false,
            reason: "Make at least 1 call from the Phone / Notebook [P] before ending the week.",
        };
    }
    return { allowed: true };
}

export function tryAdvanceWeek(state: GameState): { ok: boolean; reason?: string } {
    const check = canEndWeek(state);
    if (!check.allowed) {
        return { ok: false, reason: check.reason };
    }
    advanceWeek(state);
    return { ok: true };
}
