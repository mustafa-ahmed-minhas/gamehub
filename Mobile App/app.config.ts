import type { ConfigContext, ExpoConfig } from 'expo/config';

const API_BASE_URL_PATTERN = /^https?:\/\/[^\s]+$/i;

function normalizeApiBaseUrl(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) {
    return undefined;
  }

  if (!API_BASE_URL_PATTERN.test(trimmed)) {
    throw new Error(
      'EXPO_PUBLIC_API_BASE_URL must be a valid http(s) URL, for example http://192.168.1.20:5113.',
    );
  }

  return trimmed.replace(/\/+$/, '');
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const apiBaseUrl = normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL);

  // Local/dev builds need plain HTTP to reach a LAN backend. Production builds
  // are expected to use HTTPS and keep Android's cleartext block in place.
  const buildProfile = (process.env.EAS_BUILD_PROFILE ?? '').trim().toLowerCase();
  const allowCleartext = buildProfile !== 'production' && process.env.NODE_ENV !== 'production';

  const plugins = (config.plugins ?? []).filter((plugin) => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    return name !== 'expo-build-properties';
  });
  plugins.push([
    'expo-build-properties',
    { android: { usesCleartextTraffic: allowCleartext } },
  ] as (typeof plugins)[number]);

  // expo/config types the incoming config as partial even though Expo always
  // resolves it from app.json before calling this function.
  return {
    ...config,
    extra: {
      ...config.extra,
      ...(apiBaseUrl ? { apiBaseUrl } : {}),
    },
    plugins,
  } as ExpoConfig;
};
