export interface RoomWaypoint {
    id: string;
    name: string;
    subtitle: string;
    position: [number, number, number];
    lookAt: [number, number, number];
    bounds?: {
        minX: number;
        maxX: number;
        minY: number;
        maxY: number;
        minZ: number;
        maxZ: number;
    };
}

export interface PaintingSpec {
    id: string;
    title: string;
    artist: string;
    model: "painting_portrait.glb" | "painting_full_length.glb" | "painting_arched.glb" | "painting_landscape.glb";
    texture: string;
    position: [number, number, number];
    rotationY: number;
    scale?: number;
}

const rawAssetBase = (import.meta.env.VITE_ASSET_BASE_URL as string | undefined) ?? "";
export const ASSET_BASE_URL = rawAssetBase.replace(/\/+$/, "");

export function modelUrl(filename: string): string {
    return `${ASSET_BASE_URL}/models/presidential-fantasy/${filename}`;
}

export function paintingUrl(filename: string): string {
    return `${ASSET_BASE_URL}/assets/presidential-fantasy/paintings/${filename}`;
}

export const OVAL_OFFICE_ORIGIN: [number, number, number] = [-31, 0, -4];
export const WAR_ROOM_ORIGIN: [number, number, number] = [-44, 0, -4];

export const SEATED_DESK_POSE = {
    position: [-31.0, 1.38, -6.95] as [number, number, number],
    lookAt: [-31.0, 1.05, -5.95] as [number, number, number],
};

export const STAND_DESK_POSE = {
    position: [-30.05, 1.9, -6.95] as [number, number, number],
    lookAt: [-31.0, 1.5, -2.5] as [number, number, number],
};

export const ROOM_WAYPOINTS: RoomWaypoint[] = [
    {
        id: "oval-office",
        name: "Oval Office",
        subtitle: "West Wing — Resolute Desk",
        position: SEATED_DESK_POSE.position,
        lookAt: SEATED_DESK_POSE.lookAt,
        bounds: { minX: -35.8, maxX: -26.2, minY: 0, maxY: 6.2, minZ: -9.8, maxZ: 1.8 },
    },
    {
        id: "war-room",
        name: "Situation Room (War Room)",
        subtitle: "West Wing — Tactical Briefing",
        position: [-44.0, 1.9, -6.2],
        lookAt: [-44.0, 1.9, 0.5],
        bounds: { minX: -50.2, maxX: -37.8, minY: 0, maxY: 4.5, minZ: -9.0, maxZ: 1.0 },
    },
    {
        id: "rose-garden",
        name: "Rose Garden",
        subtitle: "Outside Oval Office",
        position: [-31.0, 1.9, -14.5],
        lookAt: [-31.0, 2.2, -5.0],
    },
];

export const PAINTING_PLACEMENTS: PaintingSpec[] = [
    // Oval Office
    {
        id: "oval-washington",
        title: "George Washington (Lansdowne Portrait)",
        artist: "Gilbert Stuart (1796)",
        model: "painting_arched.glb",
        texture: "washington_lansdowne.jpg",
        position: [-31.0, 2.05, 0.72],
        rotationY: Math.PI,
        scale: 0.9,
    },
    {
        id: "oval-jefferson",
        title: "Thomas Jefferson",
        artist: "Rembrandt Peale (1800)",
        model: "painting_portrait.glb",
        texture: "thomas_jefferson.jpg",
        position: [-27.05, 1.85, -4.0],
        rotationY: -Math.PI / 2,
    },
    {
        id: "oval-roosevelt",
        title: "Theodore Roosevelt",
        artist: "John Singer Sargent (1903)",
        model: "painting_portrait.glb",
        texture: "theodore_roosevelt.jpg",
        position: [-34.95, 1.85, -4.0],
        rotationY: Math.PI / 2,
    },
    {
        id: "oval-avenue",
        title: "The Avenue in the Rain",
        artist: "Childe Hassam (1917)",
        model: "painting_landscape.glb",
        texture: "avenue_in_the_rain.jpg",
        position: [-34.77, 1.85, -2.27],
        rotationY: 2.0,
        scale: 0.72,
    },
];
