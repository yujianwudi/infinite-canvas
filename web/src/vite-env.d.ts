/// <reference types="vite/client" />

interface ImportMetaEnv {
    // Comma-separated local development plugin URLs, refetched on every startup without caching or persistence.
    readonly VITE_DEV_PLUGINS?: string;
    // Optional build-time analytics configuration, with one independent variable per provider.
    // GA4 measurement ID (G-XXXX)
    readonly VITE_ANALYTICS_GA4_ID?: string;
    // Baidu Analytics site ID
    readonly VITE_ANALYTICS_BAIDU_ID?: string;
    readonly VITE_FIXED_PROVIDER_ENABLED?: string;
    readonly VITE_FIXED_PROVIDER_NAME?: string;
    readonly VITE_FIXED_PROVIDER_BASE_URL?: string;
    readonly VITE_FIXED_PROVIDER_PORTAL_URL?: string;
    readonly VITE_FIXED_PROVIDER_IMAGE_MODELS?: string;
    readonly VITE_FIXED_PROVIDER_VIDEO_MODELS?: string;
    readonly VITE_FIXED_PROVIDER_TEXT_MODELS?: string;
    readonly VITE_FIXED_PROVIDER_AUDIO_MODELS?: string;
    readonly VITE_FIXED_PROVIDER_SUB_NAME?: string;
    readonly VITE_FIXED_PROVIDER_SUB_BASE_URL?: string;
    readonly VITE_FIXED_PROVIDER_SUB_PORTAL_URL?: string;
    readonly VITE_FIXED_PROVIDER_SUB_IMAGE_MODELS?: string;
    readonly VITE_FIXED_PROVIDER_SUB_VIDEO_MODELS?: string;
    readonly VITE_FIXED_PROVIDER_SUB_TEXT_MODELS?: string;
    readonly VITE_FIXED_PROVIDER_SUB_AUDIO_MODELS?: string;
}
