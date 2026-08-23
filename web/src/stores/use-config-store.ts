import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { nanoid } from "nanoid";

import { FIXED_PROVIDER } from "@/constant/runtime-config";
import i18n from "@/i18n";

export type ApiCallFormat = "openai" | "gemini" | "ark";
export type ModelCapability = "image" | "video" | "text" | "audio";
export type ReasoningEffort = "auto" | "low" | "medium" | "high" | "xhigh";

export type ChannelModel = {
    name: string;
    capability: ModelCapability;
    script?: string;
};

export type ModelChannel = {
    id: string;
    name: string;
    baseUrl: string;
    apiKey: string;
    apiFormat: ApiCallFormat;
    models: ChannelModel[];
};

export type AiConfig = {
    fixedProviderId?: string;
    fixedProviderKeys?: Record<string, string>;
    fixedProviderModels?: Record<string, ChannelModel[]>;
    channelMode: "remote" | "local";
    baseUrl: string;
    apiKey: string;
    apiFormat: ApiCallFormat;
    channels: ModelChannel[];
    model: string;
    imageModel: string;
    videoModel: string;
    textModel: string;
    audioModel: string;
    audioVoice: string;
    audioFormat: string;
    audioSpeed: string;
    audioInstructions: string;
    videoSeconds: string;
    vquality: string;
    videoGenerateAudio: string;
    videoWatermark: string;
    systemPrompt: string;
    reasoningEffort: ReasoningEffort;
    models: string[];
    quality: string;
    size: string;
    background: string;
    count: string;
    canvasImageCount: string;
};

export type WebdavSyncConfig = {
    url: string;
    username: string;
    password: string;
    directory: string;
    lastSyncedAt: string;
};
export type ConfigTabKey = "channels" | "preferences" | "prompt-sources" | "webdav" | "local-storage";

export const CONFIG_STORE_KEY = "infinite-canvas:ai_config_store";
const CHANNEL_MODEL_SEPARATOR = "::";
const OPENAI_BASE_URL = "https://api.openai.com";
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com";
const ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";
const DEFAULT_CHANNEL_ID = "default";
const GENERIC_DEFAULT_MODELS: ChannelModel[] = [
    { name: "gpt-image-2", capability: "image" },
    { name: "grok-imagine-video", capability: "video" },
    { name: "gpt-5.5", capability: "text" },
    { name: "gpt-4o-mini-tts", capability: "audio" },
];

function createFixedChannels(keys: Record<string, string>, modelOverrides: Record<string, ChannelModel[]> = {}): ModelChannel[] {
    return FIXED_PROVIDER.providers.map((provider) =>
        createModelChannel({
            id: provider.id,
            name: provider.name,
            baseUrl: provider.baseUrl,
            apiKey: keys[provider.id] || "",
            apiFormat: "openai",
            models: Object.prototype.hasOwnProperty.call(modelOverrides, provider.id) ? modelOverrides[provider.id] : provider.models,
        }),
    );
}

const DEFAULT_CHANNELS = FIXED_PROVIDER.enabled
    ? createFixedChannels({})
    : [createModelChannel({ id: DEFAULT_CHANNEL_ID, name: i18n.t("config.channels.defaultName"), baseUrl: OPENAI_BASE_URL, models: GENERIC_DEFAULT_MODELS })];
const DEFAULT_PRIMARY_CHANNEL = DEFAULT_CHANNELS[0];
const defaultModelFor = (capability: ModelCapability) => {
    for (const channel of DEFAULT_CHANNELS) {
        const model = channel.models.find((item) => item.capability === capability);
        if (model) return encodeChannelModel(channel.id, model.name);
    }
    return "";
};
const DEFAULT_IMAGE_MODEL = defaultModelFor("image");
const DEFAULT_VIDEO_MODEL = defaultModelFor("video");
const DEFAULT_TEXT_MODEL = defaultModelFor("text");
const DEFAULT_AUDIO_MODEL = defaultModelFor("audio");

export const defaultConfig: AiConfig = {
    channelMode: "local",
    fixedProviderId: FIXED_PROVIDER.enabled ? FIXED_PROVIDER.id : undefined,
    fixedProviderKeys: FIXED_PROVIDER.enabled ? {} : undefined,
    fixedProviderModels: FIXED_PROVIDER.enabled ? {} : undefined,
    baseUrl: DEFAULT_PRIMARY_CHANNEL.baseUrl,
    apiKey: "",
    apiFormat: "openai",
    channels: DEFAULT_CHANNELS,
    model: DEFAULT_IMAGE_MODEL || DEFAULT_TEXT_MODEL || DEFAULT_VIDEO_MODEL || DEFAULT_AUDIO_MODEL,
    imageModel: DEFAULT_IMAGE_MODEL,
    videoModel: DEFAULT_VIDEO_MODEL,
    textModel: DEFAULT_TEXT_MODEL,
    audioModel: DEFAULT_AUDIO_MODEL,
    audioVoice: "alloy",
    audioFormat: "mp3",
    audioSpeed: "1",
    audioInstructions: "",
    videoSeconds: "6",
    vquality: "720",
    videoGenerateAudio: "true",
    videoWatermark: "false",
    systemPrompt: "",
    reasoningEffort: "auto",
    models: modelOptionsFromChannels(DEFAULT_CHANNELS),
    quality: "auto",
    size: "1:1",
    background: "",
    count: "1",
    canvasImageCount: "3",
};

export const defaultWebdavSyncConfig: WebdavSyncConfig = {
    url: "",
    username: "",
    password: "",
    directory: "infinite-canvas",
    lastSyncedAt: "",
};

type ConfigStore = {
    config: AiConfig;
    webdav: WebdavSyncConfig;
    isConfigOpen: boolean;
    configTab: ConfigTabKey;
    shouldPromptContinue: boolean;
    updateConfig: <K extends keyof AiConfig>(key: K, value: AiConfig[K]) => void;
    updateFixedProviderKey: (providerId: string, apiKey: string) => void;
    updateFixedProviderModels: (providerId: string, models: ChannelModel[]) => void;
    updateWebdavConfig: <K extends keyof WebdavSyncConfig>(key: K, value: WebdavSyncConfig[K]) => void;
    isAiConfigReady: (config: AiConfig, model: string) => boolean;
    openConfigDialog: (shouldPromptContinue?: boolean, tab?: ConfigTabKey) => void;
    setConfigDialogOpen: (isOpen: boolean) => void;
    clearPromptContinue: () => void;
};

const VIDEO_KEYWORDS = ["seedance", "video", "sora", "veo", "kling", "wan", "hailuo"];
const AUDIO_KEYWORDS = ["audio", "tts", "speech", "voice", "music", "sound"];
const IMAGE_KEYWORDS = ["seedream", "gpt-image", "image", "dall-e", "dalle", "imagen", "flux", "sdxl", "stable-diffusion", "midjourney"];

/** Best-effort default capability for a freshly fetched model name; user can override in the channel editor. */
export function guessCapability(name: string): ModelCapability {
    const value = name.toLowerCase();
    if (VIDEO_KEYWORDS.some((keyword) => value.includes(keyword))) return "video";
    if (AUDIO_KEYWORDS.some((keyword) => value.includes(keyword))) return "audio";
    if (IMAGE_KEYWORDS.some((keyword) => value.includes(keyword))) return "image";
    return "text";
}

function findChannelModel(config: AiConfig, value: string): { channel: ModelChannel; model: ChannelModel } | null {
    const decoded = decodeChannelModel(value);
    const name = decoded?.model || value;
    const channel = decoded ? config.channels.find((item) => item.id === decoded.channelId) : config.channels.find((item) => item.models.some((model) => model.name === name));
    const model = channel?.models.find((item) => item.name === name);
    return channel && model ? { channel, model } : null;
}

export function modelCapabilityOf(config: AiConfig, value: string): ModelCapability | undefined {
    return findChannelModel(config, value)?.model.capability;
}

export function modelMatchesCapability(config: AiConfig, value: string, capability?: ModelCapability) {
    if (!capability) return true;
    return modelCapabilityOf(config, value) === capability;
}

export function resolveModelForCapability(config: AiConfig, currentModel: string | undefined, capability: ModelCapability) {
    const defaultModel = capability === "image" ? config.imageModel : capability === "video" ? config.videoModel : capability === "audio" ? config.audioModel : config.textModel;
    const fallbackModel = capability === "image" ? defaultConfig.imageModel : capability === "video" ? defaultConfig.videoModel : capability === "audio" ? defaultConfig.audioModel : defaultConfig.textModel;
    if (currentModel && modelMatchesCapability(config, currentModel, capability)) return currentModel;
    if (defaultModel && modelMatchesCapability(config, defaultModel, capability)) return defaultModel;
    return fallbackModel;
}

export function selectableModelsByCapability(config: AiConfig, capability?: ModelCapability) {
    if (!capability) return config.models;
    return config.channels.flatMap((channel) => channel.models.filter((model) => model.capability === capability).map((model) => encodeChannelModel(channel.id, model.name)));
}

/** The user script (if any) attached to a model; empty string means use the system default call. */
export function resolveModelScript(config: AiConfig, value: string) {
    if (FIXED_PROVIDER.enabled) return "";
    return findChannelModel(config, value)?.model.script?.trim() || "";
}

function isAiConfigReady(config: AiConfig, model: string) {
    if (FIXED_PROVIDER.enabled && !exactFixedModelSelection(enforceFixedProvider(config), model)) return false;
    const channel = resolveModelChannel(config, model);
    return Boolean(model.trim() && channel.baseUrl.trim() && channel.apiKey.trim());
}

/** Normalize imported or persisted settings and enforce the deployment-owned provider when enabled. */
export function normalizeAiConfig(input: Partial<AiConfig>): AiConfig {
    const config = { ...defaultConfig, ...input, fixedProviderId: FIXED_PROVIDER.enabled ? input.fixedProviderId : undefined };
    if (FIXED_PROVIDER.enabled) {
        const fixedProviderKeys = persistedFixedProviderKeys(input);
        const fixedProviderModels = persistedFixedProviderModels(input);
        const primaryId = FIXED_PROVIDER.providers[0]?.id || "";
        return enforceFixedProvider({ ...config, fixedProviderId: FIXED_PROVIDER.id, fixedProviderKeys, fixedProviderModels, apiKey: fixedProviderKeys[primaryId] || "", channels: [] });
    }
    if (!Array.isArray(input.channels)) config.channels = [];
    const channels = normalizeChannels(config);
    const models = modelOptionsFromChannels(channels);
    const normalized: AiConfig = {
        ...config,
        fixedProviderId: undefined,
        fixedProviderKeys: undefined,
        channelMode: "local",
        apiFormat: normalizeApiFormat(config.apiFormat),
        channels,
        models,
        imageModel: normalizeModelOptionValue(config.imageModel || config.model, channels),
        videoModel: normalizeModelOptionValue(config.videoModel, channels),
        textModel: normalizeModelOptionValue(config.textModel || config.model, channels),
        audioModel: normalizeModelOptionValue(config.audioModel || defaultConfig.audioModel, channels),
        audioVoice: config.audioVoice || defaultConfig.audioVoice,
        audioFormat: config.audioFormat || defaultConfig.audioFormat,
        audioSpeed: config.audioSpeed || defaultConfig.audioSpeed,
        audioInstructions: config.audioInstructions || "",
        reasoningEffort: config.reasoningEffort || "auto",
        videoSeconds: config.videoSeconds || "6",
        vquality: config.vquality || "720",
        videoGenerateAudio: config.videoGenerateAudio || "true",
        videoWatermark: config.videoWatermark || "false",
        canvasImageCount: config.canvasImageCount || "3",
    };
    return normalized;
}

/** Persist/export fixed credentials only in the provider-key overlay; channel fields remain deployment-derived. */
export function serializeAiConfig(config: AiConfig): AiConfig {
    if (!FIXED_PROVIDER.enabled) return { ...config, fixedProviderId: undefined, fixedProviderKeys: undefined };
    const effectiveConfig = enforceFixedProvider(config);
    return { ...effectiveConfig, apiKey: "", channels: effectiveConfig.channels.map((channel) => ({ ...channel, apiKey: "" })) };
}

function persistedFixedProviderKeys(input: Partial<AiConfig>): Record<string, string> {
    const keys: Record<string, string> = {};
    if (input.fixedProviderId === FIXED_PROVIDER.id && input.fixedProviderKeys && typeof input.fixedProviderKeys === "object") {
        for (const provider of FIXED_PROVIDER.providers) {
            const value = input.fixedProviderKeys[provider.id];
            if (typeof value === "string") keys[provider.id] = value.trim();
        }
        return keys;
    }
    if (input.fixedProviderId === FIXED_PROVIDER.legacyId) {
        const legacyChannel = Array.isArray(input.channels) ? input.channels.find((channel) => channel && typeof channel === "object" && typeof channel.apiKey === "string") : undefined;
        const apiKey = (typeof input.apiKey === "string" ? input.apiKey.trim() : "") || legacyChannel?.apiKey.trim() || "";
        if (apiKey && FIXED_PROVIDER.providers[0]) keys[FIXED_PROVIDER.providers[0].id] = apiKey;
    }
    return keys;
}

function persistedFixedProviderModels(input: Partial<AiConfig>): Record<string, ChannelModel[]> {
    const result: Record<string, ChannelModel[]> = {};
    if (input.fixedProviderId !== FIXED_PROVIDER.id || !input.fixedProviderModels || typeof input.fixedProviderModels !== "object") return result;
    for (const provider of FIXED_PROVIDER.providers) {
        const models = input.fixedProviderModels[provider.id];
        if (Array.isArray(models)) result[provider.id] = normalizeChannelModels(models).map(({ name, capability }) => ({ name, capability }));
    }
    return result;
}

function enforceFixedProvider(config: AiConfig): AiConfig {
    const keys = config.fixedProviderId === FIXED_PROVIDER.id ? persistedFixedProviderKeys(config) : {};
    const fixedProviderModels = config.fixedProviderId === FIXED_PROVIDER.id ? persistedFixedProviderModels(config) : {};
    const channels = createFixedChannels(keys, fixedProviderModels);
    const models = modelOptionsFromChannels(channels);
    const fixedModel = (value: string | undefined, capability?: ModelCapability) => {
        const decoded = typeof value === "string" ? decodeChannelModel(value) : null;
        const name = typeof value === "string" ? modelOptionName(value) : "";
        const exactChannel = decoded ? channels.find((channel) => channel.id === decoded.channelId) : undefined;
        const exactModel = exactChannel?.models.find((item) => item.name === name && (!capability || item.capability === capability));
        if (exactChannel && exactModel) return encodeChannelModel(exactChannel.id, exactModel.name);
        if (decoded && decoded.channelId !== DEFAULT_CHANNEL_ID) {
            const sameProviderFallback = exactChannel?.models.find((item) => !capability || item.capability === capability);
            return exactChannel && sameProviderFallback ? encodeChannelModel(exactChannel.id, sameProviderFallback.name) : "";
        }
        if (!decoded || decoded.channelId === DEFAULT_CHANNEL_ID) {
            for (const channel of channels) {
                const matched = channel.models.find((item) => item.name === name && (!capability || item.capability === capability));
                if (matched) return encodeChannelModel(channel.id, matched.name);
            }
        }
        for (const channel of channels) {
            const fallback = channel.models.find((item) => !capability || item.capability === capability);
            if (fallback) return encodeChannelModel(channel.id, fallback.name);
        }
        return "";
    };
    const primaryChannel = channels[0];
    return {
        ...config,
        fixedProviderId: FIXED_PROVIDER.id,
        fixedProviderKeys: keys,
        fixedProviderModels,
        channelMode: "local",
        baseUrl: primaryChannel?.baseUrl || "",
        apiKey: primaryChannel?.apiKey || "",
        apiFormat: "openai",
        channels,
        models,
        model: fixedModel(config.model) || models[0] || "",
        imageModel: fixedModel(config.imageModel, "image"),
        videoModel: fixedModel(config.videoModel, "video"),
        textModel: fixedModel(config.textModel, "text"),
        audioModel: fixedModel(config.audioModel, "audio"),
    };
}

function setFixedProviderKey(config: AiConfig, providerId: string, apiKey: string) {
    const effectiveConfig = enforceFixedProvider(config);
    if (!FIXED_PROVIDER.providers.some((provider) => provider.id === providerId)) return effectiveConfig;
    const firstConfiguredProvider = Boolean(apiKey) && FIXED_PROVIDER.providers.every((provider) => provider.id === providerId || !effectiveConfig.fixedProviderKeys?.[provider.id]);
    const next = { ...effectiveConfig, fixedProviderKeys: { ...effectiveConfig.fixedProviderKeys, [providerId]: apiKey } };
    if (firstConfiguredProvider) {
        const channel = effectiveConfig.channels.find((item) => item.id === providerId);
        const modelFor = (value: string, capability?: ModelCapability) => {
            const name = modelOptionName(value);
            const model = channel?.models.find((item) => item.name === name && (!capability || item.capability === capability)) || channel?.models.find((item) => !capability || item.capability === capability);
            return channel && model ? encodeChannelModel(channel.id, model.name) : "";
        };
        next.model = modelFor(effectiveConfig.model) || effectiveConfig.model;
        next.imageModel = modelFor(effectiveConfig.imageModel, "image");
        next.videoModel = modelFor(effectiveConfig.videoModel, "video");
        next.textModel = modelFor(effectiveConfig.textModel, "text");
        next.audioModel = modelFor(effectiveConfig.audioModel, "audio");
    }
    return enforceFixedProvider(next);
}

function setFixedProviderModels(config: AiConfig, providerId: string, models: ChannelModel[]) {
    const effectiveConfig = enforceFixedProvider(config);
    if (!FIXED_PROVIDER.providers.some((provider) => provider.id === providerId)) return effectiveConfig;
    const fixedProviderModels = {
        ...effectiveConfig.fixedProviderModels,
        [providerId]: normalizeChannelModels(models).map(({ name, capability }) => ({ name, capability })),
    };
    return enforceFixedProvider({ ...effectiveConfig, fixedProviderModels });
}

function updateAiConfig<K extends keyof AiConfig>(config: AiConfig, key: K, value: AiConfig[K]) {
    if (!FIXED_PROVIDER.enabled) return { ...config, [key]: value };
    if (key === "apiKey") return setFixedProviderKey(config, FIXED_PROVIDER.providers[0]?.id || "", typeof value === "string" ? value.trim() : "");
    const lockedKeys: Array<keyof AiConfig> = ["fixedProviderId", "fixedProviderKeys", "fixedProviderModels", "channelMode", "baseUrl", "apiFormat", "channels", "models"];
    const next = lockedKeys.includes(key) ? config : { ...config, [key]: value };
    return enforceFixedProvider(next);
}

export const useConfigStore = create<ConfigStore>()(
    persist(
        (set, get) => ({
            config: defaultConfig,
            webdav: defaultWebdavSyncConfig,
            isConfigOpen: false,
            configTab: "channels",
            shouldPromptContinue: false,
            updateConfig: (key, value) => set((state) => ({ config: updateAiConfig(state.config, key, value) })),
            updateFixedProviderKey: (providerId, apiKey) => set((state) => ({ config: setFixedProviderKey(state.config, providerId, apiKey.trim()) })),
            updateFixedProviderModels: (providerId, models) => set((state) => ({ config: setFixedProviderModels(state.config, providerId, models) })),
            updateWebdavConfig: (key, value) =>
                set((state) => ({
                    webdav: {
                        ...state.webdav,
                        [key]: value,
                    },
                })),
            isAiConfigReady: (config, model) => isAiConfigReady(config, model),
            openConfigDialog: (shouldPromptContinue = false, configTab = "channels") => set({ isConfigOpen: true, shouldPromptContinue, configTab }),
            setConfigDialogOpen: (isConfigOpen) => set({ isConfigOpen }),
            clearPromptContinue: () => set({ shouldPromptContinue: false }),
        }),
        {
            name: CONFIG_STORE_KEY,
            partialize: (state) => ({ config: serializeAiConfig(state.config), webdav: state.webdav }),
            merge: (persisted, current) => {
                const persistedState = (persisted || {}) as Partial<ConfigStore>;
                const persistedConfig = (persistedState.config || {}) as Partial<AiConfig>;
                const persistedWebdav = (persistedState.webdav || {}) as Partial<WebdavSyncConfig>;
                return {
                    ...current,
                    webdav: { ...defaultWebdavSyncConfig, ...persistedWebdav },
                    config: normalizeAiConfig(persistedConfig),
                };
            },
        },
    ),
);

export function useEffectiveConfig() {
    const config = useConfigStore((state) => state.config);
    return useMemo(() => (FIXED_PROVIDER.enabled ? enforceFixedProvider(config) : { ...config, channelMode: "local" as const }), [config]);
}

/** Normalize a mixed list of raw model names or model objects into deduped ChannelModel entries. */
export function normalizeChannelModels(models: Array<string | ChannelModel> | undefined): ChannelModel[] {
    const seen = new Set<string>();
    const result: ChannelModel[] = [];
    for (const item of models || []) {
        const name = (typeof item === "string" ? item : item?.name || "").trim();
        if (!name || seen.has(name)) continue;
        seen.add(name);
        const capability = typeof item === "string" ? guessCapability(name) : item.capability || guessCapability(name);
        const script = typeof item === "string" ? undefined : item.script?.trim() || undefined;
        result.push({ name, capability, script });
    }
    return result;
}

export function createModelChannel(channel?: Partial<ModelChannel>): ModelChannel {
    const apiFormat = normalizeApiFormat(channel?.apiFormat);
    return {
        id: channel?.id?.trim() || nanoid(),
        name: channel?.name?.trim() || i18n.t("config.channels.newName"),
        baseUrl: channel?.baseUrl?.trim() || defaultBaseUrlForApiFormat(apiFormat),
        apiKey: channel?.apiKey || "",
        apiFormat,
        models: normalizeChannelModels(channel?.models),
    };
}

export function encodeChannelModel(channelId: string, model: string) {
    return `${channelId}${CHANNEL_MODEL_SEPARATOR}${model.trim()}`;
}

export function isChannelModelValue(value: string) {
    return value.includes(CHANNEL_MODEL_SEPARATOR);
}

export function decodeChannelModel(value: string) {
    const index = value.indexOf(CHANNEL_MODEL_SEPARATOR);
    if (index < 0) return null;
    return { channelId: value.slice(0, index), model: value.slice(index + CHANNEL_MODEL_SEPARATOR.length) };
}

export function modelOptionName(value: string) {
    return decodeChannelModel(value)?.model || value;
}

export function modelOptionLabel(config: AiConfig, value: string) {
    const decoded = decodeChannelModel(value);
    if (!decoded) return value;
    const channel = config.channels.find((item) => item.id === decoded.channelId);
    return channel ? `${decoded.model}（${channel.name}）` : decoded.model;
}

export function modelOptionsFromChannels(channels: ModelChannel[]) {
    return uniqueModelOptions(channels.flatMap((channel) => channel.models.map((model) => encodeChannelModel(channel.id, model.name))));
}

export function normalizeModelOptionValue(value: string | undefined, channels: ModelChannel[]) {
    const model = (value || "").trim();
    if (!model) return "";
    const decoded = decodeChannelModel(model);
    if (decoded) {
        const channel = channels.find((item) => item.id === decoded.channelId);
        return channel && channel.models.some((item) => item.name === decoded.model) ? model : "";
    }
    const channel = channels.find((item) => item.models.some((entry) => entry.name === model)) || channels[0];
    return channel && channel.models.some((item) => item.name === model) ? encodeChannelModel(channel.id, model) : model;
}

export function resolveModelChannel(config: AiConfig, value: string) {
    const effectiveConfig = FIXED_PROVIDER.enabled ? enforceFixedProvider(config) : config;
    if (FIXED_PROVIDER.enabled) {
        const selection = exactFixedModelSelection(effectiveConfig, value) || exactFixedModelSelection(effectiveConfig, effectiveConfig.model);
        const channelId = selection ? decodeChannelModel(selection)?.channelId : "";
        return effectiveConfig.channels.find((channel) => channel.id === channelId) || effectiveConfig.channels[0];
    }
    const decoded = decodeChannelModel(value);
    const model = decoded?.model || value;
    const matched = decoded ? effectiveConfig.channels.find((channel) => channel.id === decoded.channelId) : effectiveConfig.channels.find((channel) => channel.models.some((item) => item.name === model));
    return matched || effectiveConfig.channels[0] || createModelChannel({ id: "default", name: i18n.t("config.channels.defaultName"), baseUrl: effectiveConfig.baseUrl, apiKey: effectiveConfig.apiKey, apiFormat: effectiveConfig.apiFormat, models: effectiveConfig.models.map(modelOptionName).map((name) => ({ name, capability: guessCapability(name) })) });
}

export function resolveModelRequestConfig(config: AiConfig, value: string) {
    const effectiveConfig = FIXED_PROVIDER.enabled ? enforceFixedProvider(config) : config;
    if (FIXED_PROVIDER.enabled) {
        const selection = exactFixedModelSelection(effectiveConfig, value);
        if (!selection) throw new Error(i18n.t("config.fixedProvider.modelUnavailable"));
        const decoded = decodeChannelModel(selection)!;
        const channel = effectiveConfig.channels.find((item) => item.id === decoded.channelId)!;
        return { ...effectiveConfig, model: decoded.model, baseUrl: channel.baseUrl, apiKey: channel.apiKey, apiFormat: "openai" as const };
    }
    const channel = resolveModelChannel(effectiveConfig, value);
    return {
        ...effectiveConfig,
        model: modelOptionName(value || effectiveConfig.model),
        baseUrl: channel.baseUrl,
        apiKey: channel.apiKey,
        apiFormat: channel.apiFormat,
    };
}

function exactFixedModelSelection(config: AiConfig, value: string) {
    if (typeof value !== "string" || !value.trim()) return "";
    const decoded = decodeChannelModel(value);
    if (decoded) {
        const channel = config.channels.find((item) => item.id === decoded.channelId);
        if (channel?.models.some((model) => model.name === decoded.model)) return encodeChannelModel(channel.id, decoded.model);
        if (decoded.channelId !== DEFAULT_CHANNEL_ID) return "";
        const primary = config.channels[0];
        return primary?.models.some((model) => model.name === decoded.model) ? encodeChannelModel(primary.id, decoded.model) : "";
    }
    const channel = config.channels.find((item) => item.models.some((model) => model.name === value));
    return channel ? encodeChannelModel(channel.id, value) : "";
}

function normalizeChannels(config: AiConfig) {
    const persistedChannels = Array.isArray(config.channels) ? config.channels : [];
    const channels = persistedChannels.map((channel, index) =>
        createModelChannel({
            ...channel,
            id: channel.id || (index === 0 ? "default" : `channel-${index + 1}`),
            name: channel.name || (index === 0 ? i18n.t("config.channels.defaultName") : i18n.t("config.channels.indexedName", { index: index + 1 })),
            models: normalizeChannelModels(channel.models),
        }),
    );
    if (!channels.length) {
        channels.push(
            createModelChannel({
                id: "default",
                name: i18n.t("config.channels.defaultName"),
                baseUrl: config.baseUrl || defaultConfig.baseUrl,
                apiKey: config.apiKey || "",
                apiFormat: config.apiFormat || defaultConfig.apiFormat,
                models: normalizeChannelModels([config.model, config.imageModel, config.videoModel, config.textModel, config.audioModel].map(modelOptionName)),
            }),
        );
    }
    return channels;
}

export function defaultBaseUrlForApiFormat(apiFormat: ApiCallFormat) {
    if (apiFormat === "gemini") return GEMINI_BASE_URL;
    if (apiFormat === "ark") return ARK_BASE_URL;
    return OPENAI_BASE_URL;
}

function normalizeApiFormat(apiFormat: unknown): ApiCallFormat {
    return apiFormat === "gemini" || apiFormat === "ark" ? apiFormat : "openai";
}

function uniqueModelOptions(models: string[]) {
    return Array.from(new Set((models || []).map((model) => model.trim()).filter(Boolean)));
}

export function buildApiUrl(baseUrl: string, path: string) {
    let normalizedBaseUrl = baseUrl.trim().replace(/\/+$/, "");
    normalizedBaseUrl = normalizeArkPlanBaseUrl(normalizedBaseUrl);
    const lowerBaseUrl = normalizedBaseUrl.toLowerCase();
    const apiBaseUrl = lowerBaseUrl.endsWith("/v1") || lowerBaseUrl.endsWith("/api/v3") || lowerBaseUrl.endsWith("/api/plan/v3") ? normalizedBaseUrl : `${normalizedBaseUrl}/v1`;
    return `${apiBaseUrl}${path}`;
}

function normalizeArkPlanBaseUrl(baseUrl: string) {
    try {
        const url = new URL(baseUrl);
        const path = url.pathname.replace(/\/+$/, "");
        const lowerPath = path.toLowerCase();
        const arkPlanIndex = lowerPath.indexOf("/api/plan/v3");
        if (arkPlanIndex < 0) return baseUrl;
        const end = arkPlanIndex + "/api/plan/v3".length;
        if (lowerPath.length !== end && lowerPath[end] !== "/") return baseUrl;
        url.pathname = path.slice(0, end);
        url.search = "";
        url.hash = "";
        return url.toString().replace(/\/+$/, "");
    } catch {
        return baseUrl;
    }
}
