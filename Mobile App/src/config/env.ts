import Constants from 'expo-constants';

function normalizeBaseUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!/^https?:\/\/[^\s]+$/i.test(trimmed)) {
    return null;
  }

  return trimmed.replace(/\/+$/, '');
}

// The value is inlined by Expo at bundle time from EXPO_PUBLIC_API_BASE_URL;
// app.config.ts also copies it into extra so built apps keep the same URL.
// There is deliberately no emulator fallback: silently using 10.0.2.2 on a
// physical phone produces a 20-second timeout instead of a clear error.
export const API_BASE_URL =
  normalizeBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL) ??
  normalizeBaseUrl(Constants.expoConfig?.extra?.apiBaseUrl);
