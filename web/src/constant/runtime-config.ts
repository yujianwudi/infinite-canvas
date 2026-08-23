// Runtime configuration access layer.
// Priority: window.__RUNTIME_CONFIG__ (injected by the container entrypoint) > build-time VITE_ variables > defaults.
// This supports both configuring the same image with docker run -e and injecting values during custom builds.
//
// Each analytics provider has its own variable; configured providers are enabled independently and all are disabled by default.
// Only GA4 and Baidu are supported. Both accept IDs only, and script URLs are assembled in code without arbitrary scripts or inline JavaScript.

type RuntimeConfig = {
    ANALYTICS_GA4_ID?: string; // GA4 measurement ID (G-XXXX)
    ANALYTICS_BAIDU_ID?: string; // Baidu Analytics site ID
    FIXED_PROVIDER_ENABLED?: string;
    FIXED_PROVIDER_NAME?: string;
    FIXED_PROVIDER_BASE_URL?: string;
    FIXED_PROVIDER_PORTAL_URL?: string;
    FIXED_PROVIDER_IMAGE_MODELS?: string;
    FIXED_PROVIDER_VIDEO_MODELS?: string;
    FIXED_PROVIDER_TEXT_MODELS?: string;
    FIXED_PROVIDER_AUDIO_MODELS?: string;
    FIXED_PROVIDER_SUB_NAME?: string;
    FIXED_PROVIDER_SUB_BASE_URL?: string;
    FIXED_PROVIDER_SUB_PORTAL_URL?: string;
    FIXED_PROVIDER_SUB_IMAGE_MODELS?: string;
    FIXED_PROVIDER_SUB_VIDEO_MODELS?: string;
    FIXED_PROVIDER_SUB_TEXT_MODELS?: string;
    FIXED_PROVIDER_SUB_AUDIO_MODELS?: string;
};

declare global {
    interface Window {
        __RUNTIME_CONFIG__?: RuntimeConfig;
    }
}

const runtime: RuntimeConfig = (typeof window !== "undefined" && window.__RUNTIME_CONFIG__) || {};

function read(key: keyof RuntimeConfig, buildTime: string | undefined, fallback = ""): string {
    const value = runtime[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof buildTime === "string" && buildTime.trim()) return buildTime.trim();
    return fallback;
}

export const ANALYTICS_GA4_ID = read("ANALYTICS_GA4_ID", import.meta.env.VITE_ANALYTICS_GA4_ID);
export const ANALYTICS_BAIDU_ID = read("ANALYTICS_BAIDU_ID", import.meta.env.VITE_ANALYTICS_BAIDU_ID);

function readBoolean(key: keyof RuntimeConfig, buildTime: string | undefined, fallback: boolean) {
    const value = read(key, buildTime).toLowerCase();
    if (!value) return fallback;
    return ["1", "true", "yes", "on"].includes(value);
}

function readList(key: keyof RuntimeConfig, buildTime: string | undefined, fallback: string) {
    return Array.from(new Set(read(key, buildTime, fallback).split(",").map((item) => item.trim()).filter(Boolean)));
}

function readHttpsOrLocalPath(key: keyof RuntimeConfig, buildTime: string | undefined, fallback: string) {
    const value = read(key, buildTime, fallback).replace(/\/+$/, "");
    if (value.startsWith("/") && !value.startsWith("//")) return value;
    try {
        return new URL(value).protocol === "https:" ? value : fallback;
    } catch {
        return fallback;
    }
}

export const FIXED_PROVIDER = {
    id: "tianjige-fixed-providers-v2",
    legacyId: "tianjige",
    enabled: readBoolean("FIXED_PROVIDER_ENABLED", import.meta.env.VITE_FIXED_PROVIDER_ENABLED, true),
    providers: [
        {
            id: "tianjige",
            name: read("FIXED_PROVIDER_NAME", import.meta.env.VITE_FIXED_PROVIDER_NAME, "天机阁"),
            baseUrl: readHttpsOrLocalPath("FIXED_PROVIDER_BASE_URL", import.meta.env.VITE_FIXED_PROVIDER_BASE_URL, "https://api.yujianwudi.top"),
            portalUrl: readHttpsOrLocalPath("FIXED_PROVIDER_PORTAL_URL", import.meta.env.VITE_FIXED_PROVIDER_PORTAL_URL, "https://yujianwudi.top/console/token"),
            models: [
                ...readList("FIXED_PROVIDER_IMAGE_MODELS", import.meta.env.VITE_FIXED_PROVIDER_IMAGE_MODELS, "gpt-image-2").map((name) => ({ name, capability: "image" as const })),
                ...readList("FIXED_PROVIDER_VIDEO_MODELS", import.meta.env.VITE_FIXED_PROVIDER_VIDEO_MODELS, "grok-imagine-video").map((name) => ({ name, capability: "video" as const })),
                ...readList("FIXED_PROVIDER_TEXT_MODELS", import.meta.env.VITE_FIXED_PROVIDER_TEXT_MODELS, "gpt-5.5").map((name) => ({ name, capability: "text" as const })),
                ...readList("FIXED_PROVIDER_AUDIO_MODELS", import.meta.env.VITE_FIXED_PROVIDER_AUDIO_MODELS, "gpt-4o-mini-tts").map((name) => ({ name, capability: "audio" as const })),
            ],
        },
        {
            id: "tianjige-sub",
            name: read("FIXED_PROVIDER_SUB_NAME", import.meta.env.VITE_FIXED_PROVIDER_SUB_NAME, "天机阁-sub"),
            baseUrl: readHttpsOrLocalPath("FIXED_PROVIDER_SUB_BASE_URL", import.meta.env.VITE_FIXED_PROVIDER_SUB_BASE_URL, "https://sub.yujianwudi.top"),
            portalUrl: readHttpsOrLocalPath("FIXED_PROVIDER_SUB_PORTAL_URL", import.meta.env.VITE_FIXED_PROVIDER_SUB_PORTAL_URL, "https://sub.yujianwudi.top"),
            models: [
                ...readList("FIXED_PROVIDER_SUB_IMAGE_MODELS", import.meta.env.VITE_FIXED_PROVIDER_SUB_IMAGE_MODELS, "gpt-image-2").map((name) => ({ name, capability: "image" as const })),
                ...readList("FIXED_PROVIDER_SUB_VIDEO_MODELS", import.meta.env.VITE_FIXED_PROVIDER_SUB_VIDEO_MODELS, "grok-imagine-video").map((name) => ({ name, capability: "video" as const })),
                ...readList("FIXED_PROVIDER_SUB_TEXT_MODELS", import.meta.env.VITE_FIXED_PROVIDER_SUB_TEXT_MODELS, "gpt-5.5").map((name) => ({ name, capability: "text" as const })),
                ...readList("FIXED_PROVIDER_SUB_AUDIO_MODELS", import.meta.env.VITE_FIXED_PROVIDER_SUB_AUDIO_MODELS, "gpt-4o-mini-tts").map((name) => ({ name, capability: "audio" as const })),
            ],
        },
    ],
};
