import { API_BASE_URL } from '../config/env';
import { CrmError } from './crm';
import { getAccessToken } from './session';

const BOOKING_TIMEOUT_MS = 15000;
const BOOKING_BASE_PATH = '/api/mobile/bookings';

export type BookingMetrics = {
  todaysBookings: number;
  upcomingConfirmed: number;
  pendingAction: number;
  inProgress: number;
  completedToday: number;
  cancelledLast7Days: number;
  todaysRevenue: number;
  pendingApprovals: number;
  pendingRefunds: number;
  courtOccupancyPercent: number;
  courtsInUse: number;
  courtsTotal: number;
  outstandingBalance: number;
  outstandingCount: number;
  activeGroupsToday: number;
};

export type BookingStatusCount = {
  status: string;
  count: number;
};

export type BookingScheduleItem = {
  id: number;
  bookingNumber: string;
  groupNumber: string | null;
  isGrouped: boolean;
  slotCount: number;
  startTime: string;
  endTime: string;
  customerName: string;
  courtName: string;
  sportName: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
};

export type BookingOverview = {
  currencySymbol: string;
  generatedAtUtc: string;
  metrics: BookingMetrics;
  statusBreakdown: BookingStatusCount[];
  todaySchedule: BookingScheduleItem[];
};

export type BookingListView =
  | 'all'
  | 'pendingApprovals'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type BookingListItem = {
  id: number;
  number: string;
  groupNumber: string | null;
  isGrouped: boolean;
  slotCount: number;
  customerName: string;
  customerPhone: string | null;
  bookingDate: string;
  startTime: string;
  endTime: string;
  courtName: string;
  facilityName: string | null;
  sportName: string;
  status: string;
  paymentStatus: string;
  source: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  isWalkIn: boolean;
  isMemberBooking: boolean;
  createdAt: string;
};

export type BookingListPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  currencySymbol: string;
  items: BookingListItem[];
};

// ---------------------------------------------------------------------------
// Parsing helpers
// ---------------------------------------------------------------------------

type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function parseList<T>(value: unknown, parseItem: (entry: JsonObject) => T | null): T[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items: T[] = [];
  for (const entry of value) {
    if (!isJsonObject(entry)) {
      return null;
    }
    const item = parseItem(entry);
    if (!item) {
      return null;
    }
    items.push(item);
  }
  return items;
}

function parseMetrics(value: unknown): BookingMetrics | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const keys = [
    'todaysBookings',
    'upcomingConfirmed',
    'pendingAction',
    'inProgress',
    'completedToday',
    'cancelledLast7Days',
    'todaysRevenue',
    'pendingApprovals',
    'pendingRefunds',
    'courtOccupancyPercent',
    'courtsInUse',
    'courtsTotal',
    'outstandingBalance',
    'outstandingCount',
    'activeGroupsToday',
  ] as const;

  const numbers = {} as Record<(typeof keys)[number], number>;
  for (const key of keys) {
    const parsed = readNumber(value[key]);
    if (parsed === null) {
      return null;
    }
    numbers[key] = parsed;
  }
  return numbers;
}

function parseStatusCount(value: JsonObject): BookingStatusCount | null {
  const status = readText(value.status);
  const count = readNumber(value.count);
  if (!status || count === null) {
    return null;
  }
  return { status, count };
}

function parseScheduleItem(value: JsonObject): BookingScheduleItem | null {
  const id = readNumber(value.id);
  const bookingNumber = readText(value.bookingNumber);
  const startTime = readText(value.startTime);
  const endTime = readText(value.endTime);
  const customerName = readText(value.customerName);
  const courtName = readText(value.courtName);
  const sportName = readText(value.sportName);
  const status = readText(value.status);
  const paymentStatus = readText(value.paymentStatus);
  const slotCount = readNumber(value.slotCount);
  const isGrouped = readBoolean(value.isGrouped);
  const totalAmount = readNumber(value.totalAmount);
  const paidAmount = readNumber(value.paidAmount);
  const balanceAmount = readNumber(value.balanceAmount);
  if (
    id === null || !bookingNumber || !startTime || !endTime || customerName === null ||
    !courtName || !sportName || !status || !paymentStatus || slotCount === null ||
    isGrouped === null || totalAmount === null || paidAmount === null || balanceAmount === null
  ) {
    return null;
  }
  return {
    id,
    bookingNumber,
    groupNumber: readText(value.groupNumber),
    isGrouped,
    slotCount,
    startTime,
    endTime,
    customerName,
    courtName,
    sportName,
    status,
    paymentStatus,
    totalAmount,
    paidAmount,
    balanceAmount,
  };
}

function parseOverview(value: unknown): BookingOverview | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const currencySymbol = readText(value.currencySymbol);
  const generatedAtUtc = readText(value.generatedAtUtc);
  const metrics = parseMetrics(value.metrics);
  const statusBreakdown = parseList(value.statusBreakdown, parseStatusCount);
  const todaySchedule = parseList(value.todaySchedule, parseScheduleItem);
  if (!currencySymbol || !generatedAtUtc || !metrics || !statusBreakdown || !todaySchedule) {
    return null;
  }
  return {
    currencySymbol,
    generatedAtUtc,
    metrics,
    statusBreakdown,
    todaySchedule,
  };
}

function parseBookingListItem(value: JsonObject): BookingListItem | null {
  const id = readNumber(value.id);
  const number = readText(value.number);
  const customerName = readText(value.customerName);
  const bookingDate = readText(value.bookingDate);
  const startTime = readText(value.startTime);
  const endTime = readText(value.endTime);
  const courtName = readText(value.courtName);
  const sportName = readText(value.sportName);
  const status = readText(value.status);
  const paymentStatus = readText(value.paymentStatus);
  const source = readText(value.source);
  const slotCount = readNumber(value.slotCount);
  const isGrouped = readBoolean(value.isGrouped);
  const isWalkIn = readBoolean(value.isWalkIn);
  const isMemberBooking = readBoolean(value.isMemberBooking);
  const totalAmount = readNumber(value.totalAmount);
  const paidAmount = readNumber(value.paidAmount);
  const balanceAmount = readNumber(value.balanceAmount);
  if (
    id === null || !number || !customerName || !bookingDate || !startTime || !endTime ||
    !courtName || !sportName || !status || !paymentStatus || !source || slotCount === null ||
    isGrouped === null || isWalkIn === null || isMemberBooking === null ||
    totalAmount === null || paidAmount === null || balanceAmount === null
  ) {
    return null;
  }
  return {
    id,
    number,
    groupNumber: readText(value.groupNumber),
    isGrouped,
    slotCount,
    customerName,
    customerPhone: readText(value.customerPhone),
    bookingDate,
    startTime,
    endTime,
    courtName,
    facilityName: readText(value.facilityName),
    sportName,
    status,
    paymentStatus,
    source,
    totalAmount,
    paidAmount,
    balanceAmount,
    isWalkIn,
    isMemberBooking,
    createdAt: readText(value.createdAt) ?? bookingDate,
  };
}

function parseBookingListPage(value: unknown): BookingListPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const page = readNumber(value.page);
  const pageSize = readNumber(value.pageSize);
  const totalRecords = readNumber(value.totalRecords);
  const totalPages = readNumber(value.totalPages);
  const currencySymbol = readText(value.currencySymbol);
  const items = parseList(value.items, parseBookingListItem);
  if (
    page === null || pageSize === null || totalRecords === null || totalPages === null ||
    !currencySymbol || !items
  ) {
    return null;
  }
  return { page, pageSize, totalRecords, totalPages, currencySymbol, items };
}

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------

async function request<T>(
  path: string,
  parse: (value: unknown) => T | null,
  fallbackMessage: string,
): Promise<T> {
  if (!API_BASE_URL) {
    throw new CrmError(
      'config',
      'This app build has no API server configured. Set EXPO_PUBLIC_API_BASE_URL in mobile/.env, then restart Metro or rebuild the Android app.',
    );
  }

  const accessToken = await getAccessToken();
  if (!accessToken) {
    throw new CrmError(
      'session',
      'You are not signed in. Please sign out and sign in again to load booking data.',
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BOOKING_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new CrmError(
        'timeout',
        `Booking data took more than ${BOOKING_TIMEOUT_MS / 1000} seconds to load. Check the backend and your connection, then try again.`,
      );
    }
    throw new CrmError(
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
    throw new CrmError(
      'session',
      serverMessage ?? 'Your session is no longer valid. Please sign out and sign in again.',
    );
  }

  if (response.status === 404) {
    throw new CrmError('unexpected', serverMessage ?? 'That record could not be found.');
  }

  if (response.status >= 500) {
    throw new CrmError(
      'server',
      serverMessage ?? 'The server is having trouble right now. Please try again shortly.',
    );
  }

  if (!response.ok) {
    throw new CrmError('unexpected', serverMessage ?? fallbackMessage);
  }

  const data = envelope && envelope.success === true ? parse(envelope.data) : null;
  if (!data) {
    throw new CrmError(
      'unexpected',
      'The server returned an unexpected response. Please try again.',
    );
  }

  return data;
}

export async function fetchBookingOverview(): Promise<BookingOverview> {
  return request(
    `${BOOKING_BASE_PATH}/overview`,
    parseOverview,
    'Booking data could not be loaded. Please try again.',
  );
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return entries.length ? `?${entries.join('&')}` : '';
}

export async function fetchBookings(params: {
  view: BookingListView;
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<BookingListPage> {
  const query = buildQuery({
    view: params.view,
    search: params.search,
    status: params.status,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${BOOKING_BASE_PATH}${query}`,
    parseBookingListPage,
    'Bookings could not be loaded. Please try again.',
  );
}
