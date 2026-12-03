import { API_BASE_URL } from '../config/env';

const LOGIN_TIMEOUT_MS = 20000;
const FAST_FAILURE_MS = 4000;
const LOGIN_PATH = '/api/mobile/auth/login';

export type AuthErrorKind =
  | 'config'
  | 'validation'
  | 'invalid-credentials'
  | 'forbidden'
  | 'network'
  | 'connection'
  | 'cleartext'
  | 'timeout'
  | 'server'
  | 'unexpected';

export class AuthError extends Error {
  readonly kind: AuthErrorKind;
  readonly fieldErrors: Readonly<Record<string, string>>;

  constructor(
    kind: AuthErrorKind,
    message: string,
    fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'AuthError';
    this.kind = kind;
    this.fieldErrors = fieldErrors;
  }
}

export type LoginUser = {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: string;
};

export type LoginSession = {
  accessToken: string;
  expiresAtUtc: string;
  user: LoginUser;
};

type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readFieldErrors(value: unknown): Record<string, string> {
  if (!isJsonObject(value)) {
    return {};
  }

  const fieldErrors: Record<string, string> = {};
  for (const [key, messages] of Object.entries(value)) {
    const first = Array.isArray(messages)
      ? messages.find((message): message is string => typeof message === 'string')
      : messages;
    const text = readText(first);
    if (text) {
      fieldErrors[key.toLowerCase()] = text;
    }
  }

  return fieldErrors;
}

function parseSession(data: unknown): LoginSession | null {
  if (!isJsonObject(data)) {
    return null;
  }

  const accessToken = readText(data.accessToken);
  const expiresAtUtc = readText(data.expiresAtUtc);
  const user = data.user;

  if (!accessToken || !expiresAtUtc || !isJsonObject(user)) {
    return null;
  }

  const id = typeof user.id === 'number' ? user.id : null;
  const firstName = readText(user.firstName);
  const lastName = readText(user.lastName);
  const fullName = readText(user.fullName);
  const email = readText(user.email);
  const role = readText(user.role);

  if (id === null || !firstName || !lastName || !fullName || !email || !role) {
    return null;
  }

  return {
    accessToken,
    expiresAtUtc,
    user: { id, firstName, lastName, fullName, email, role },
  };
}

function endpointLabel(baseUrl: string): string {
  return baseUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

// Diagnostics intentionally contain no email, password or token.
function logNetworkDiagnostic(details: {
  kind: 'timeout' | 'network';
  endpoint: string;
  elapsedMs: number;
  errorName?: string;
  errorMessage?: string;
}) {
  if (__DEV__) {
    console.warn('[GameHub auth] login request failed', details);
  }
}

export async function login(email: string, password: string): Promise<LoginSession> {
  if (!API_BASE_URL) {
    throw new AuthError(
      'config',
      'This app build has no API server configured. Set EXPO_PUBLIC_API_BASE_URL in mobile/.env, then restart Metro or rebuild the Android app.',
    );
  }

  const endpoint = `${API_BASE_URL}${LOGIN_PATH}`;
  const host = endpointLabel(API_BASE_URL);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LOGIN_TIMEOUT_MS);
  const startedAt = Date.now();

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
      signal: controller.signal,
    });
  } catch (error) {
    const elapsedMs = Date.now() - startedAt;
    const errorName = error instanceof Error ? error.name : typeof error;
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (controller.signal.aborted || errorName === 'AbortError') {
      logNetworkDiagnostic({
        kind: 'timeout',
        endpoint,
        elapsedMs,
        errorName,
        errorMessage,
      });
      throw new AuthError(
        'timeout',
        `The server at ${host} did not respond within ${LOGIN_TIMEOUT_MS / 1000} seconds. Check the backend, the Wi-Fi network and the configured server address.`,
      );
    }

    logNetworkDiagnostic({
      kind: 'network',
      endpoint,
      elapsedMs,
      errorName,
      errorMessage,
    });

    if (/cleartext|not permitted/i.test(errorMessage)) {
      throw new AuthError(
        'cleartext',
        'This app build blocks plain HTTP connections. Use an HTTPS API URL, or rebuild the Android app with cleartext enabled for local testing.',
      );
    }

    if (
      /econnrefused|connection refused|failed to connect|could not connect|network is unreachable|ehostunreach|econnreset|connection reset/i.test(
        errorMessage,
      )
    ) {
      throw new AuthError(
        'connection',
        `Could not connect to the GameHub server at ${host}. Check that the backend is running, the phone is on the same Wi-Fi and the port is reachable.`,
      );
    }

    if (elapsedMs < FAST_FAILURE_MS) {
      throw new AuthError(
        'connection',
        `Could not reach the GameHub server at ${host}. Check the server address, the Wi-Fi network and the backend process.`,
      );
    }

    throw new AuthError(
      'network',
      "The connection to the GameHub server was lost. Check your internet connection and try again.",
    );
  } finally {
    clearTimeout(timeout);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const envelope = isJsonObject(payload) ? payload : null;
  const serverMessage = envelope ? readText(envelope.message) : null;

  if (response.ok) {
    const session = envelope ? parseSession(envelope.data) : null;
    if (!envelope || envelope.success !== true || !session) {
      const redirectHint = response.redirected
        ? ' The server redirected the sign-in request; check whether the API URL should be HTTP or HTTPS.'
        : '';
      throw new AuthError(
        'unexpected',
        `The server returned an unexpected response.${redirectHint} Please try again.`,
      );
    }

    return session;
  }

  if (response.status === 400) {
    throw new AuthError(
      'validation',
      serverMessage ?? 'Please check the details you entered.',
      envelope ? readFieldErrors(envelope.errors) : {},
    );
  }

  if (response.status === 401) {
    throw new AuthError('invalid-credentials', serverMessage ?? 'Invalid email or password.');
  }

  if (response.status === 403) {
    throw new AuthError(
      'forbidden',
      serverMessage ?? 'This account is not allowed to use the mobile app.',
    );
  }

  if (response.status >= 500) {
    throw new AuthError(
      'server',
      serverMessage ?? 'The server is having trouble right now. Please try again shortly.',
    );
  }

  throw new AuthError(
    'unexpected',
    serverMessage ?? 'Something went wrong. Please try again.',
  );
}
