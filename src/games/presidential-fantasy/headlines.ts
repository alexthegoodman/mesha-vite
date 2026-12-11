import { DynamicTexture, Scene } from "@babylonjs/core";

export interface WorldHeadline {
    id: string;
    region: string;
    title: string;
    summary: string;
    severity: "FLASH" | "URGENT" | "UPDATE";
    lat: number;
    lon: number;
}

export const WORLD_HEADLINES: WorldHeadline[] = [
    {
        id: "geneva-summit",
        region: "EUROPE",
        title: "GENEVA ARMS & AI GOVERNANCE SUMMIT OPENS",
        summary: "Envoys from 28 nations convene in Geneva to draft binding verification protocols.",
        severity: "UPDATE",
        lat: 46.2044,
        lon: 6.1432,
    },
    {
        id: "south-china-sea",
        region: "INDO-PACIFIC",
        title: "FREEDOM OF NAVIGATION PATROL IN SOUTH CHINA SEA",
        summary: "7th Fleet carrier strike group conducts scheduled transit; regional allies monitor.",
        severity: "URGENT",
        lat: 14.5,
        lon: 114.5,
    },
    {
        id: "cairo-talks",
        region: "MIDDLE EAST",
        title: "CAIRO DIPLOMATIC TALKS ENTER CRITICAL PHASE",
        summary: "Mediators report progress on humanitarian corridors and border monitoring.",
        severity: "FLASH",
        lat: 30.0444,
        lon: 31.2357,
    },
    {
        id: "panama-canal",
        region: "AMERICAS",
        title: "PANAMA CANAL THROUGHPUT REBOUNDS AFTER EXPANSION",
        summary: "Shipping wait times fall 22% following new reservoir management agreement.",
        severity: "UPDATE",
        lat: 9.08,
        lon: -79.68,
    },
    {
        id: "tokyo-semiconductor",
        region: "EAST ASIA",
        title: "US-JAPAN-KOREA SEMICONDUCTOR PACT SIGNED IN TOKYO",
        summary: "Trilateral supply chain resilience fund commits $18B to next-gen fabs.",
        severity: "UPDATE",
        lat: 35.6762,
        lon: 139.6503,
    },
    {
        id: "arctic-corridor",
        region: "ARCTIC",
        title: "ARCTIC MARITIME SURVEILLANCE ACCORD PROPOSED",
        summary: "NATO northern partners seek joint satellite & icebreaker patrol coverage.",
        severity: "URGENT",
        lat: 69.6492,
        lon: 18.9553,
    },
];

export interface TvController {
    texture: DynamicTexture;
    nextHeadline: () => void;
    setHeadlines: (headlines: WorldHeadline[]) => void;
    dispose: () => void;
}

export function createTvHeadlineController(scene: Scene): TvController {
    const tex = new DynamicTexture("ovalTvTexture", { width: 1024, height: 576 }, scene, true);
    let headlines: WorldHeadline[] = [...WORLD_HEADLINES];
    let idx = 0;
    let tickerOffset = 0;

    const draw = () => {
        const ctx = tex.getContext() as CanvasRenderingContext2D;
        const w = 1024;
        const h = 576;
        const activeList = headlines.length > 0 ? headlines : WORLD_HEADLINES;
        const item = activeList[idx % activeList.length];

        // Dark studio backdrop
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#0b1526");
        grad.addColorStop(1, "#060b14");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Top broadcast bar
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(0, 0, w, 68);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 26px sans-serif";
        ctx.fillText("GLOBAL SITUATION NETWORK", 32, 43);

        ctx.fillStyle = "#fde68a";
        ctx.font = "bold 20px monospace";
        const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        ctx.fillText(`LIVE · ${nowStr} EST`, w - 220, 42);

        // Severity & Region pill
        const badgeColor =
            item.severity === "FLASH" ? "#dc2626" : item.severity === "URGENT" ? "#d97706" : "#2563eb";
        ctx.fillStyle = badgeColor;
        ctx.fillRect(42, 112, 130, 38);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 20px sans-serif";
        ctx.fillText(item.severity, 64, 138);

        ctx.fillStyle = "#93c5fd";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText(item.region, 192, 139);

        // Main headline (wrapped)
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 46px sans-serif";
        drawWrappedText(ctx, item.title, 42, 215, w - 84, 56);

        // Summary
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "28px sans-serif";
        drawWrappedText(ctx, item.summary, 42, 365, w - 84, 38);

        // Slide indicator dots
        for (let i = 0; i < activeList.length; i++) {
            ctx.fillStyle = i === idx % activeList.length ? "#eab308" : "rgba(255,255,255,0.22)";
            ctx.beginPath();
            ctx.arc(54 + i * 24, h - 86, 6, 0, Math.PI * 2);
            ctx.fill();
        }

        // Bottom ticker bar
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, h - 56, w, 56);
        ctx.fillStyle = "#eab308";
        ctx.fillRect(0, h - 56, 155, 56);
        ctx.fillStyle = "#0b111e";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText("WORLD WIRE", 14, h - 20);

        const tickerText = activeList.map((hl) => `[${hl.region}] ${hl.title}`).join("   •   ");
        ctx.save();
        ctx.beginPath();
        ctx.rect(165, h - 56, w - 165, 56);
        ctx.clip();
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "22px sans-serif";
        const textWidth = ctx.measureText(tickerText).width;
        const x = 175 - (tickerOffset % (textWidth + 120));
        ctx.fillText(tickerText, x, h - 20);
        ctx.fillText(tickerText, x + textWidth + 120, h - 20);
        ctx.restore();

        tex.update();
    };

    draw();

    const slideTimer = window.setInterval(() => {
        const len = headlines.length > 0 ? headlines.length : WORLD_HEADLINES.length;
        idx = (idx + 1) % len;
        draw();
    }, 7000);

    const tickerTimer = window.setInterval(() => {
        tickerOffset += 4;
        draw();
    }, 60);

    return {
        texture: tex,
        nextHeadline: () => {
            const len = headlines.length > 0 ? headlines.length : WORLD_HEADLINES.length;
            idx = (idx + 1) % len;
            draw();
        },
        setHeadlines: (next: WorldHeadline[]) => {
            headlines = next.length > 0 ? [...next] : [...WORLD_HEADLINES];
            idx = 0;
            draw();
        },
        dispose: () => {
            window.clearInterval(slideTimer);
            window.clearInterval(tickerTimer);
        },
    };
}

function drawWrappedText(
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
): void {
    const words = text.split(" ");
    let line = "";
    let curY = y;

    for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
            ctx.fillText(line, x, curY);
            line = word;
            curY += lineHeight;
        } else {
            line = test;
        }
    }
    if (line) {
        ctx.fillText(line, x, curY);
    }
}
