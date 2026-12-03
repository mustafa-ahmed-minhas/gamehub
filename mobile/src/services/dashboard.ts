import { API_BASE_URL } from '../config/env';
import { getAccessToken } from './session';

const DASHBOARD_TIMEOUT_MS = 15000;
const DASHBOARD_PATH = '/api/mobile/dashboard';

export type DashboardRange = 'today' | 'week' | 'month';

export type DashboardMetrics = {
  bookings: number;
  bookingsPrevious: number;
  bookingsChangePercent: number | null;
  revenue: number;
  revenuePrevious: number;
  revenueChangePercent: number | null;
  occupancyPercent: number;
  courtsInUse: number;
  courtsTotal: number;
  periodDays: number;
  pendingPaymentsCount: number;
  pendingPaymentsAmount: number;
};

export type DashboardActivity = {
  kind: string;
  title: string;
  detail: string;
  occurredAtUtc: string;
  tone: string;
};

export type DashboardScheduleItem = {
  startTime: string;
  customerName: string;
  courtName: string;
  sportName: string;
  status: string;
};

export type DashboardData = {
  range: DashboardRange;
  currencySymbol: string;
  generatedAtUtc: string;
  metrics: DashboardMetrics;
  recentActivity: DashboardActivity[];
  todaySchedule: DashboardScheduleItem[];
};

export type DashboardErrorKind =
  | 'config'
  | 'session'
  | 'timeout'
  | 'network'
  | 'server'
  | 'unexpected';

export class DashboardError extends Error {
  readonly kind: DashboardErrorKind;

  constructor(kind: DashboardErrorKind, message: string) {
    super(message);
    this.name = 'DashboardError';
    this.kind = kind;
  }
}

type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readNullableNumber(value: unknown): number | null | undefined {
  if (value === null) {
    return null;
  }
  return readNumber(value) ?? undefined;
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function parseMetrics(value: unknown): DashboardMetrics | null {
  if (!isJsonObject(value)) {
    return null;
  }

  const numbers = {
    bookings: readNumber(value.bookings),
    bookingsPrevious: readNumber(value.bookingsPrevious),
    revenue: readNumber(value.revenue),
    revenuePrevious: readNumber(value.revenuePrevious),
    occupancyPercent: readNumber(value.occupancyPercent),
    courtsInUse: readNumber(value.courtsInUse),
    courtsTotal: readNumber(value.courtsTotal),
    periodDays: readNumber(value.periodDays),
    pendingPaymentsCount: readNumber(value.pendingPaymentsCount),
    pendingPaymentsAmount: readNumber(value.pendingPaymentsAmount),
  };
  const bookingsChangePercent = readNullableNumber(value.bookingsChangePercent);
  const revenueChangePercent = readNullableNumber(value.revenueChangePercent);

  if (
    Object.values(numbers).some((entry) => entry === null) ||
    bookingsChangePercent === undefined ||
    revenueChangePercent === undefined
  ) {
    return null;
  }

  return {
    bookings: numbers.bookings!,
    bookingsPrevious: numbers.bookingsPrevious!,
    bookingsChangePercent,
    revenue: numbers.revenue!,
    revenuePrevious: numbers.revenuePrevious!,
    revenueChangePercent,
    occupancyPercent: numbers.occupancyPercent!,
    courtsInUse: numbers.courtsInUse!,
    courtsTotal: numbers.courtsTotal!,
    periodDays: numbers.periodDays!,
    pendingPaymentsCount: numbers.pendingPaymentsCount!,
    pendingPaymentsAmount: numbers.pendingPaymentsAmount!,
  };
}

function parseActivity(value: unknown): DashboardActivity[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const items: DashboardActivity[] = [];
  for (const entry of value) {
    if (!isJsonObject(entry)) {
      return null;
    }
    const kind = readText(entry.kind);
    const title = readText(entry.title);
    const detail = readText(entry.detail);
    const occurredAtUtc = readText(entry.occurredAtUtc);
    const tone = readText(entry.tone);
    if (!kind || !title || !detail || !occurredAtUtc || !tone) {
      return null;
    }
    items.push({ kind, title, detail, occurredAtUtc, tone });
  }
  return items;
}

function parseSchedule(value: unknown): DashboardScheduleItem[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const items: DashboardScheduleItem[] = [];
  for (const entry of value) {
    if (!isJsonObject(entry)) {
      return null;
    }
    const startTime = readText(entry.startTime);
    const customerName = readText(entry.customerName);
    const courtName = readText(entry.courtName);
    const sportName = readText(entry.sportName);
    const status = readText(entry.status);
    if (!startTime || !customerName || !courtName || !sportName || !status) {
      return null;
    }
    items.push({ startTime, customerName, courtName, sportName, status });
  }
  return items;
}

function parseDashboard(value: unknown): DashboardData | null {
  if (!isJsonObject(value)) {
    return null;
  }

  const range = readText(value.range);
  const currencySymbol = readText(value.currencySymbol);
  const generatedAtUtc = readText(value.generatedAtUtc);
  const metrics = parseMetrics(value.metrics);
  const recentActivity = parseActivity(value.recentActivity);
  const todaySchedule = parseSchedule(value.todaySchedule);

  if (
    (range !== 'today' && range !== 'week' && range !== 'month') ||
    !currencySymbol ||
    !generatedAtUtc ||
    !metrics ||
    !recentActivity ||
    !todaySchedule
  ) {
    return null;
  }

  return { range, currencySymbol, generatedAtUtc, metrics, recentActivity, todaySchedule };
}

export async function fetchDashboard(range: DashboardRange): Promise<DashboardData> {
  if (!API_BASE_URL) {
    throw new DashboardError(
      'config',
      'This app build has no API server configured. Set EXPO_PUBLIC_API_BASE_URL in mobile/.env, then restart Metro or rebuild the Android app.',
    );
  }

  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new DashboardError(
      'session',
      'You are not signed in. Please sign out and sign in again to load the dashboard.',
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DASHBOARD_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${DASHBOARD_PATH}?range=${range}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new DashboardError(
        'timeout',
        `The dashboard took more than ${DASHBOARD_TIMEOUT_MS / 1000} seconds to load. Check the backend and your connection, then try again.`,
      );
    }
    throw new DashboardError(
      'network',
      'Could not reach the GameHub server. Check your internet connection and try again.',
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

  if (response.status === 401 || response.status === 403) {
    throw new DashboardError(
      'session',
      serverMessage ?? 'Your session is no longer valid. Please sign out and sign in again.',
    );
  }

  if (response.status >= 500) {
    throw new DashboardError(
      'server',
      serverMessage ?? 'The server is having trouble right now. Please try again shortly.',
    );
  }

  if (!response.ok) {
    throw new DashboardError(
      'unexpected',
      serverMessage ?? 'The dashboard could not be loaded. Please try again.',
    );
  }

  const data = envelope && envelope.success === true ? parseDashboard(envelope.data) : null;
  if (!data) {
    throw new DashboardError(
      'unexpected',
      'The server returned an unexpected response. Please try again.',
    );
  }

  return data;
}
