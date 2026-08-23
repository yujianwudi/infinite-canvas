#!/bin/sh
set -e

# Executed automatically by the official nginx image entrypoint through /docker-entrypoint.d/*.sh before nginx starts.
# Generate runtime config.js from environment variables. AI providers are globally fixed; users only supply their own API keys.

# GA4 and Baidu IDs contain only letters, numbers, and hyphens. Remove other characters
# so quotes and similar values cannot break the JavaScript strings in config.js as a defense-in-depth measure.
sanitize_id() {
    printf '%s' "$1" | tr -cd 'A-Za-z0-9-'
}

escape_js_string() {
    printf '%s' "$1" | tr -d '\r\n' | sed 's/\\/\\\\/g; s/"/\\"/g'
}

GA4_ID=$(sanitize_id "${ANALYTICS_GA4_ID:-}")
BAIDU_ID=$(sanitize_id "${ANALYTICS_BAIDU_ID:-}")
FIXED_ENABLED=$(escape_js_string "${FIXED_PROVIDER_ENABLED:-true}")
FIXED_NAME=$(escape_js_string "${FIXED_PROVIDER_NAME:-天机阁}")
FIXED_BASE_URL=$(escape_js_string "${FIXED_PROVIDER_BASE_URL:-/api-proxy}")
FIXED_PORTAL_URL=$(escape_js_string "${FIXED_PROVIDER_PORTAL_URL:-https://yujianwudi.top/console/token}")
FIXED_IMAGE_MODELS=$(escape_js_string "${FIXED_PROVIDER_IMAGE_MODELS:-gpt-image-2}")
FIXED_VIDEO_MODELS=$(escape_js_string "${FIXED_PROVIDER_VIDEO_MODELS:-grok-imagine-video}")
FIXED_TEXT_MODELS=$(escape_js_string "${FIXED_PROVIDER_TEXT_MODELS:-gpt-5.5}")
FIXED_AUDIO_MODELS=$(escape_js_string "${FIXED_PROVIDER_AUDIO_MODELS:-gpt-4o-mini-tts}")
FIXED_SUB_NAME=$(escape_js_string "${FIXED_PROVIDER_SUB_NAME:-天机阁-sub}")
FIXED_SUB_BASE_URL=$(escape_js_string "${FIXED_PROVIDER_SUB_BASE_URL:-/api-proxy-sub}")
FIXED_SUB_PORTAL_URL=$(escape_js_string "${FIXED_PROVIDER_SUB_PORTAL_URL:-https://sub.yujianwudi.top}")
FIXED_SUB_IMAGE_MODELS=$(escape_js_string "${FIXED_PROVIDER_SUB_IMAGE_MODELS:-gpt-image-2}")
FIXED_SUB_VIDEO_MODELS=$(escape_js_string "${FIXED_PROVIDER_SUB_VIDEO_MODELS:-grok-imagine-video}")
FIXED_SUB_TEXT_MODELS=$(escape_js_string "${FIXED_PROVIDER_SUB_TEXT_MODELS:-gpt-5.5}")
FIXED_SUB_AUDIO_MODELS=$(escape_js_string "${FIXED_PROVIDER_SUB_AUDIO_MODELS:-gpt-4o-mini-tts}")

cat > /usr/share/nginx/html/config.js <<EOF
window.__RUNTIME_CONFIG__ = {
  ANALYTICS_GA4_ID: "${GA4_ID}",
  ANALYTICS_BAIDU_ID: "${BAIDU_ID}",
  FIXED_PROVIDER_ENABLED: "${FIXED_ENABLED}",
  FIXED_PROVIDER_NAME: "${FIXED_NAME}",
  FIXED_PROVIDER_BASE_URL: "${FIXED_BASE_URL}",
  FIXED_PROVIDER_PORTAL_URL: "${FIXED_PORTAL_URL}",
  FIXED_PROVIDER_IMAGE_MODELS: "${FIXED_IMAGE_MODELS}",
  FIXED_PROVIDER_VIDEO_MODELS: "${FIXED_VIDEO_MODELS}",
  FIXED_PROVIDER_TEXT_MODELS: "${FIXED_TEXT_MODELS}",
  FIXED_PROVIDER_AUDIO_MODELS: "${FIXED_AUDIO_MODELS}",
  FIXED_PROVIDER_SUB_NAME: "${FIXED_SUB_NAME}",
  FIXED_PROVIDER_SUB_BASE_URL: "${FIXED_SUB_BASE_URL}",
  FIXED_PROVIDER_SUB_PORTAL_URL: "${FIXED_SUB_PORTAL_URL}",
  FIXED_PROVIDER_SUB_IMAGE_MODELS: "${FIXED_SUB_IMAGE_MODELS}",
  FIXED_PROVIDER_SUB_VIDEO_MODELS: "${FIXED_SUB_VIDEO_MODELS}",
  FIXED_PROVIDER_SUB_TEXT_MODELS: "${FIXED_SUB_TEXT_MODELS}",
  FIXED_PROVIDER_SUB_AUDIO_MODELS: "${FIXED_SUB_AUDIO_MODELS}"
};
EOF
