export type CountryStatus = "allied" | "sovereign" | "sanctioned" | "contested" | "occupied";
export type HiddenPosture = "hardliner" | "pragmatic" | "fragile";

export interface TheaterOption {
    id: string;
    label: string;
    summary: string;
    logisticsModifier: number; // -0.15 to +0.15
    marketImpact: number;
    backlashImpact: number;
    counterMoveNote: string;
}

export interface DoctrineOption {
    id: "covert" | "precision" | "blitz";
    label: string;
    summary: string;
    durationWeeks: number;
    readinessCost: number;
    baseSuccessBonus: number;
    authorityGain: number;
    congressHit: number;
    marketHit: number;
}

export interface TimingOption {
    id: "surprise" | "pretext" | "distraction";
    label: string;
    summary: string;
    surpriseBonus: number;
    congressMitigation: number;
    requiresFlashpoint?: boolean;
}

export interface CountryProfile {
    id: string;
    name: string;
    region: string;
    lat: number;
    lon: number;
    relations: number; // -100 to +100
    militaryStrength: number; // 0 to 100
    stability: number; // 0 to 100
    economicLeverage: number; // 0 to 100 (how much attacking hurts US markets)
    status: CountryStatus;
    hiddenPosture: HiddenPosture;
    theaters: [TheaterOption, TheaterOption, TheaterOption];
}

export const DOCTRINE_OPTIONS: [DoctrineOption, DoctrineOption, DoctrineOption] = [
    {
        id: "covert",
        label: "Covert & Special Operations",
        summary: "CIA paramilitary teams, cyber sabotage, and local proxy leverage. Lower visibility, relies on Intel.",
        durationWeeks: 2,
        readinessCost: 4,
        baseSuccessBonus: -0.02,
        authorityGain: 3,
        congressHit: -3,
        marketHit: -2,
    },
    {
        id: "precision",
        label: "Precision Air, Cyber & Limited Strike",
        summary: "Degrade radar, air defense, and command nodes before limited ground insertion.",
        durationWeeks: 2,
        readinessCost: 8,
        baseSuccessBonus: 0.06,
        authorityGain: 5,
        congressHit: -7,
        marketHit: -5,
    },
    {
        id: "blitz",
        label: "Full-Scale Mechanized / Amphibious Blitz",
        summary: "Overwhelming joint-force invasion to seize strategic centers rapidly. High cost and global shock.",
        durationWeeks: 3,
        readinessCost: 15,
        baseSuccessBonus: 0.14,
        authorityGain: 10,
        congressHit: -14,
        marketHit: -10,
    },
];

export const TIMING_OPTIONS: [TimingOption, TimingOption, TimingOption] = [
    {
        id: "surprise",
        label: "Immediate Surprise Strike",
        summary: "Launch without warning or Congressional debate. Maximum tactical shock, severe political blowback.",
        surpriseBonus: 0.1,
        congressMitigation: 0,
    },
    {
        id: "pretext",
        label: "Exploit / Stage Security Incident",
        summary: "Frame the operation around a border/maritime provocation to soften Congressional and public backlash.",
        surpriseBonus: 0.03,
        congressMitigation: 7,
    },
    {
        id: "distraction",
        label: "Strike During Global Flashpoint",
        summary: "Time the operation while rival powers are tied down by an active FLASH crisis elsewhere.",
        surpriseBonus: 0.08,
        congressMitigation: 4,
        requiresFlashpoint: true,
    },
];

const DEFAULT_THEATERS = (name: string): [TheaterOption, TheaterOption, TheaterOption] => [
    {
        id: "capital-corridor",
        label: `${name} Capital & Command Hubs`,
        summary: "Decapitate political-military command and communications rapidly.",
        logisticsModifier: -0.04,
        marketImpact: -4,
        backlashImpact: -6,
        counterMoveNote: `${name} disperses command bunkers and rallies nationalist resistance.`,
    },
    {
        id: "port-chokepoint",
        label: `${name} Coastal Ports & Naval Approaches`,
        summary: "Seize maritime entry points and blockade external resupply.",
        logisticsModifier: 0.08,
        marketImpact: -5,
        backlashImpact: -3,
        counterMoveNote: `${name} mines coastal approaches and disrupts regional shipping lanes.`,
    },
    {
        id: "energy-industrial",
        label: `${name} Energy & Industrial Belt`,
        summary: "Control power grids, refineries, and rail logistics to force capitulation.",
        logisticsModifier: 0.02,
        marketImpact: -8,
        backlashImpact: -4,
        counterMoveNote: `${name} sabotages export terminals and triggers global commodity volatility.`,
    },
];

export const BASE_COUNTRIES: Array<Omit<CountryProfile, "hiddenPosture">> = [
    {
        id: "mexico",
        name: "Mexico",
        region: "AMERICAS",
        lat: 23.63,
        lon: -102.55,
        relations: 48,
        militaryStrength: 42,
        stability: 54,
        economicLeverage: 82,
        status: "sovereign",
        theaters: [
            {
                id: "northern-corridor",
                label: "Northern Industrial Corridor (Monterrey & Border)",
                summary: "Fast overland logistics from Texas; immediately pressures manufacturing & rail hubs.",
                logisticsModifier: 0.12,
                marketImpact: -9,
                backlashImpact: -5,
                counterMoveNote: "Mexico halts cross-border auto & electronics freight and activates cartel/irregular cells on US supply lines.",
            },
            {
                id: "baja-pacific",
                label: "Baja California & Pacific Ports",
                summary: "Isolated peninsula theater; easier naval blockade with lower guerrilla density.",
                logisticsModifier: 0.08,
                marketImpact: -4,
                backlashImpact: -3,
                counterMoveNote: "Mexico City appeals to the UN & OAS while relocating Pacific naval assets south.",
            },
            {
                id: "veracruz-gulf",
                label: "Veracruz & Gulf Energy Coast",
                summary: "Amphibious seizure of Gulf ports and Pemex energy terminals for maximum strategic leverage.",
                logisticsModifier: -0.02,
                marketImpact: -7,
                backlashImpact: -7,
                counterMoveNote: "Sabotage fires erupt at Gulf refineries; Mexico digs into mountain chokepoints toward Puebla.",
            },
        ],
    },
    {
        id: "canada",
        name: "Canada",
        region: "AMERICAS",
        lat: 56.13,
        lon: -106.35,
        relations: 82,
        militaryStrength: 38,
        stability: 84,
        economicLeverage: 78,
        status: "allied",
        theaters: [
            {
                id: "ontario-st-lawrence",
                label: "Ontario & St. Lawrence Seaway",
                summary: "Seize industrial heartland and Great Lakes shipping corridors.",
                logisticsModifier: 0.12,
                marketImpact: -10,
                backlashImpact: -10,
                counterMoveNote: "Ottawa cuts hydroelectric exports to New England and invokes NATO Article 5.",
            },
            {
                id: "alberta-energy",
                label: "Alberta Energy & Oil Sands",
                summary: "Secure continental crude and pipeline infrastructure.",
                logisticsModifier: 0.06,
                marketImpact: -8,
                backlashImpact: -7,
                counterMoveNote: "Canada freezes energy shipments and rallies Commonwealth diplomatic sanctions.",
            },
            {
                id: "arctic-passage",
                label: "Arctic Northwest Passage Bases",
                summary: "Assert unilateral control over northern radar & polar shipping routes.",
                logisticsModifier: -0.04,
                marketImpact: -3,
                backlashImpact: -5,
                counterMoveNote: "Canadian Rangers shadow US patrols while NATO allies suspend intelligence sharing.",
            },
        ],
    },
    {
        id: "panama",
        name: "Panama",
        region: "AMERICAS",
        lat: 8.98,
        lon: -79.52,
        relations: 55,
        militaryStrength: 18,
        stability: 58,
        economicLeverage: 65,
        status: "sovereign",
        theaters: DEFAULT_THEATERS("Panama"),
    },
    {
        id: "venezuela",
        name: "Venezuela",
        region: "AMERICAS",
        lat: 6.42,
        lon: -66.59,
        relations: -45,
        militaryStrength: 36,
        stability: 34,
        economicLeverage: 40,
        status: "sanctioned",
        theaters: DEFAULT_THEATERS("Venezuela"),
    },
    {
        id: "china",
        name: "China",
        region: "EAST ASIA",
        lat: 35.86,
        lon: 104.19,
        relations: -32,
        militaryStrength: 92,
        stability: 76,
        economicLeverage: 95,
        status: "sovereign",
        theaters: DEFAULT_THEATERS("China"),
    },
    {
        id: "russia",
        name: "Russia",
        region: "EUROPE",
        lat: 61.52,
        lon: 105.31,
        relations: -58,
        militaryStrength: 84,
        stability: 60,
        economicLeverage: 45,
        status: "sanctioned",
        theaters: DEFAULT_THEATERS("Russia"),
    },
    {
        id: "iran",
        name: "Iran",
        region: "MIDDLE EAST",
        lat: 32.42,
        lon: 53.68,
        relations: -65,
        militaryStrength: 58,
        stability: 48,
        economicLeverage: 52,
        status: "sanctioned",
        theaters: DEFAULT_THEATERS("Iran"),
    },
    {
        id: "north-korea",
        name: "North Korea",
        region: "EAST ASIA",
        lat: 40.34,
        lon: 127.51,
        relations: -80,
        militaryStrength: 62,
        stability: 55,
        economicLeverage: 15,
        status: "sanctioned",
        theaters: DEFAULT_THEATERS("North Korea"),
    },
    {
        id: "uk",
        name: "United Kingdom",
        region: "EUROPE",
        lat: 55.37,
        lon: -3.43,
        relations: 88,
        militaryStrength: 68,
        stability: 78,
        economicLeverage: 66,
        status: "allied",
        theaters: DEFAULT_THEATERS("United Kingdom"),
    },
    {
        id: "eu",
        name: "European Union",
        region: "EUROPE",
        lat: 50.11,
        lon: 8.68,
        relations: 74,
        militaryStrength: 78,
        stability: 74,
        economicLeverage: 90,
        status: "allied",
        theaters: DEFAULT_THEATERS("European Union"),
    },
];
