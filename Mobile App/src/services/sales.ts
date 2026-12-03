import { API_BASE_URL } from '../config/env';
import { CrmError } from './crm';
import { getAccessToken } from './session';

const SALES_TIMEOUT_MS = 15000;
const SALES_BASE_PATH = '/api/mobile/sales';

export type SalesMetrics = {
  openQuotations: number;
  quotationsExpiringSoon: number;
  totalQuotedValue: number;
  acceptedQuotationValue: number;
  openSalesOrders: number;
  ordersReadyForInvoice: number;
  totalOrderValue: number;
  unpaidInvoices: number;
  overdueInvoices: number;
  totalInvoiced: number;
  invoiceOutstanding: number;
  totalReceived: number;
};

export type SalesRecentDocument = {
  id: number;
  number: string;
  customerName: string;
  status: string;
  amount: number;
  currencySymbol: string;
  date: string;
};

export type SalesOverview = {
  currencySymbol: string;
  generatedAtUtc: string;
  metrics: SalesMetrics;
  recentQuotations: SalesRecentDocument[];
  recentOrders: SalesRecentDocument[];
  recentInvoices: SalesRecentDocument[];
  recentPayments: SalesRecentDocument[];
};

export type SalesCustomerRef = {
  id: number;
  name: string;
  code: string | null;
  organizationName: string | null;
  email: string | null;
  phone: string | null;
};

export type SalesOpportunityRef = {
  id: number;
  number: string;
  name: string;
  stage: string;
};

export type SalesLineItem = {
  lineNumber: number;
  itemType: string;
  description: string;
  quantity: number;
  unitOfMeasure: string;
  unitPrice: number;
  discountPercentage: number;
  discountAmount: number;
  taxPercentage: number;
  taxAmount: number;
  lineSubtotal: number;
  lineTotal: number;
  serviceDate: string | null;
  startTime: string | null;
  endTime: string | null;
};

export type SalesQuotationSummary = {
  draftCount: number;
  awaitingReviewCount: number;
  approvedCount: number;
  acceptedCount: number;
  expiredCount: number;
  totalQuotedValue: number;
  acceptedValue: number;
};

export type SalesQuotationListItem = {
  id: number;
  quotationNumber: string;
  subject: string | null;
  customerName: string;
  customerCode: string | null;
  organizationName: string | null;
  quotationDate: string;
  validUntil: string;
  status: string;
  grandTotal: number;
  currencySymbol: string;
  opportunityNumber: string | null;
  owner: string | null;
  salesOrderCreated: boolean;
  remainingValidityDays: number;
  isExpiringSoon: boolean;
};

export type SalesQuotationPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  currencySymbol: string;
  summary: SalesQuotationSummary;
  items: SalesQuotationListItem[];
};

export type SalesQuotationDetail = {
  id: number;
  quotationNumber: string;
  subject: string | null;
  status: string;
  quotationDate: string;
  validUntil: string;
  remainingValidityDays: number;
  customer: SalesCustomerRef | null;
  opportunity: SalesOpportunityRef | null;
  owner: string | null;
  currency: string;
  currencySymbol: string;
  subtotal: number;
  lineDiscountTotal: number;
  manualDiscountAmount: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  introduction: string | null;
  termsAndConditions: string | null;
  customerNotes: string | null;
  internalNotes: string | null;
  customerReference: string | null;
  salesOrderCreated: boolean;
  salesOrderId: number | null;
  salesOrderNumber: string | null;
  revisionNumber: number;
  sentAtUtc: string | null;
  viewedAtUtc: string | null;
  acceptedAtUtc: string | null;
  rejectedAtUtc: string | null;
  cancelledAtUtc: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  createdAtUtc: string;
  items: SalesLineItem[];
};

export type SalesOrderSummary = {
  draftCount: number;
  inProgressCount: number;
  readyForInvoiceCount: number;
  totalOrderValue: number;
};

export type SalesOrderListItem = {
  id: number;
  salesOrderNumber: string;
  subject: string | null;
  customerName: string;
  customerCode: string | null;
  organizationName: string | null;
  orderDate: string;
  serviceStartDate: string | null;
  serviceEndDate: string | null;
  status: string;
  grandTotal: number;
  currencySymbol: string;
  invoiceCreated: boolean;
  quotationNumber: string | null;
  opportunityNumber: string | null;
  sourceType: string;
  owner: string | null;
};

export type SalesOrderPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  currencySymbol: string;
  summary: SalesOrderSummary;
  items: SalesOrderListItem[];
};

export type SalesOrderDetail = {
  id: number;
  salesOrderNumber: string;
  subject: string | null;
  status: string;
  orderDate: string;
  serviceStartDate: string | null;
  serviceEndDate: string | null;
  customer: SalesCustomerRef | null;
  quotationId: number | null;
  quotationNumber: string | null;
  opportunity: SalesOpportunityRef | null;
  invoiceId: number | null;
  invoiceNumber: string | null;
  invoiceCreated: boolean;
  sourceType: string;
  owner: string | null;
  currency: string;
  currencySymbol: string;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  customerPurchaseOrderNumber: string | null;
  customerReference: string | null;
  termsAndConditions: string | null;
  customerNotes: string | null;
  internalNotes: string | null;
  cancellationReason: string | null;
  revisionNumber: number;
  confirmedAtUtc: string | null;
  fulfilledAtUtc: string | null;
  cancelledAtUtc: string | null;
  createdAtUtc: string;
  items: SalesLineItem[];
};

export type SalesInvoiceSummary = {
  draftCount: number;
  outstandingInvoiceCount: number;
  overdueCount: number;
  totalInvoiced: number;
  outstandingAmount: number;
  totalPaid: number;
};

export type SalesInvoiceListItem = {
  id: number;
  invoiceNumber: string;
  subject: string | null;
  sourceType: string;
  salesOrderNumber: string | null;
  customerName: string;
  customerCode: string | null;
  invoiceDate: string;
  dueDate: string;
  grandTotal: number;
  paidAmount: number;
  outstandingAmount: number;
  status: string;
  currencySymbol: string;
};

export type SalesInvoicePage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  currencySymbol: string;
  summary: SalesInvoiceSummary;
  items: SalesInvoiceListItem[];
};

export type SalesPaymentRef = {
  id: number;
  paymentNumber: string;
  paymentDate: string;
  amount: number;
  paymentMethod: string;
  status: string;
  referenceNumber: string | null;
};

export type SalesInvoiceDetail = {
  id: number;
  invoiceNumber: string;
  subject: string | null;
  status: string;
  sourceType: string;
  invoiceDate: string;
  dueDate: string;
  customer: SalesCustomerRef | null;
  salesOrderId: number | null;
  salesOrderNumber: string | null;
  salesQuotationId: number | null;
  salesQuotationNumber: string | null;
  opportunity: SalesOpportunityRef | null;
  owner: string | null;
  currency: string;
  currencySymbol: string;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  adjustmentAmount: number;
  grandTotal: number;
  paidAmount: number;
  outstandingAmount: number;
  billingAddress: string | null;
  paymentTerms: string | null;
  customerPurchaseOrderNumber: string | null;
  customerReference: string | null;
  termsAndConditions: string | null;
  customerNotes: string | null;
  internalNotes: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  voidReason: string | null;
  revisionNumber: number;
  issuedAtUtc: string | null;
  voidedAtUtc: string | null;
  createdAtUtc: string;
  items: SalesLineItem[];
  payments: SalesPaymentRef[];
};

export type SalesPaymentSummary = {
  recordedCount: number;
  refundedCount: number;
  totalReceived: number;
};

export type SalesPaymentListItem = {
  id: number;
  paymentNumber: string;
  invoiceNumber: string;
  customerName: string;
  customerCode: string | null;
  paymentDate: string;
  paymentMethod: string;
  amount: number;
  currencySymbol: string;
  status: string;
  receivedBy: string;
};

export type SalesPaymentPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  currencySymbol: string;
  summary: SalesPaymentSummary;
  items: SalesPaymentListItem[];
};

export type SalesInvoiceRef = {
  id: number;
  invoiceNumber: string;
  status: string;
  grandTotal: number;
  paidAmount: number;
  outstandingAmount: number;
  currencySymbol: string;
};

export type SalesAllocationItem = {
  invoiceId: number;
  invoiceNumber: string;
  amount: number;
};

export type SalesPaymentDetail = {
  id: number;
  paymentNumber: string;
  paymentDate: string;
  amount: number;
  currency: string;
  currencySymbol: string;
  paymentMethod: string;
  status: string;
  referenceNumber: string | null;
  notes: string | null;
  receivedBy: string;
  createdBy: string;
  createdAtUtc: string;
  invoice: SalesInvoiceRef | null;
  customer: SalesCustomerRef | null;
  allocations: SalesAllocationItem[];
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

function readNullableNumber(value: unknown): number | null {
  return readNumber(value);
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

function parseNullable<T>(value: unknown, parseItem: (entry: JsonObject) => T | null): T | null {
  if (value === null || value === undefined) {
    return null;
  }
  return isJsonObject(value) ? parseItem(value) : null;
}

type PageMeta = { page: number; pageSize: number; totalRecords: number; totalPages: number };

function parsePageMeta(value: JsonObject): PageMeta | null {
  const page = readNumber(value.page);
  const pageSize = readNumber(value.pageSize);
  const totalRecords = readNumber(value.totalRecords);
  const totalPages = readNumber(value.totalPages);
  if (page === null || pageSize === null || totalRecords === null || totalPages === null) {
    return null;
  }
  return { page, pageSize, totalRecords, totalPages };
}

function parseCustomerRef(entry: JsonObject): SalesCustomerRef | null {
  const id = readNumber(entry.id);
  const name = readText(entry.name);
  if (id === null || !name) {
    return null;
  }
  return {
    id,
    name,
    code: readText(entry.code),
    organizationName: readText(entry.organizationName),
    email: readText(entry.email),
    phone: readText(entry.phone),
  };
}

function parseOpportunityRef(entry: JsonObject): SalesOpportunityRef | null {
  const id = readNumber(entry.id);
  const number = readText(entry.number);
  const name = readText(entry.name);
  const stage = readText(entry.stage);
  if (id === null || !number || !name || !stage) {
    return null;
  }
  return { id, number, name, stage };
}

function parseLineItem(entry: JsonObject): SalesLineItem | null {
  const lineNumber = readNumber(entry.lineNumber);
  const itemType = readText(entry.itemType);
  const description = readText(entry.description);
  const quantity = readNumber(entry.quantity);
  const unitOfMeasure = readText(entry.unitOfMeasure);
  const unitPrice = readNumber(entry.unitPrice);
  const discountPercentage = readNumber(entry.discountPercentage);
  const discountAmount = readNumber(entry.discountAmount);
  const taxPercentage = readNumber(entry.taxPercentage);
  const taxAmount = readNumber(entry.taxAmount);
  const lineSubtotal = readNumber(entry.lineSubtotal);
  const lineTotal = readNumber(entry.lineTotal);
  if (
    lineNumber === null || !itemType || !description || quantity === null || !unitOfMeasure ||
    unitPrice === null || discountPercentage === null || discountAmount === null ||
    taxPercentage === null || taxAmount === null || lineSubtotal === null || lineTotal === null
  ) {
    return null;
  }
  return {
    lineNumber,
    itemType,
    description,
    quantity,
    unitOfMeasure,
    unitPrice,
    discountPercentage,
    discountAmount,
    taxPercentage,
    taxAmount,
    lineSubtotal,
    lineTotal,
    serviceDate: readText(entry.serviceDate),
    startTime: readText(entry.startTime),
    endTime: readText(entry.endTime),
  };
}

function parseRecentDocument(entry: JsonObject): SalesRecentDocument | null {
  const id = readNumber(entry.id);
  const number = readText(entry.number);
  const customerName = readText(entry.customerName);
  const status = readText(entry.status);
  const amount = readNumber(entry.amount);
  const currencySymbol = readText(entry.currencySymbol);
  const date = readText(entry.date);
  if (
    id === null || !number || !customerName || !status || amount === null ||
    !currencySymbol || !date
  ) {
    return null;
  }
  return { id, number, customerName, status, amount, currencySymbol, date };
}

function parseMetrics(value: unknown): SalesMetrics | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const keys = [
    'openQuotations',
    'quotationsExpiringSoon',
    'totalQuotedValue',
    'acceptedQuotationValue',
    'openSalesOrders',
    'ordersReadyForInvoice',
    'totalOrderValue',
    'unpaidInvoices',
    'overdueInvoices',
    'totalInvoiced',
    'invoiceOutstanding',
    'totalReceived',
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

function parseOverview(value: unknown): SalesOverview | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const currencySymbol = readText(value.currencySymbol);
  const generatedAtUtc = readText(value.generatedAtUtc);
  const metrics = parseMetrics(value.metrics);
  const recentQuotations = parseList(value.recentQuotations, parseRecentDocument);
  const recentOrders = parseList(value.recentOrders, parseRecentDocument);
  const recentInvoices = parseList(value.recentInvoices, parseRecentDocument);
  const recentPayments = parseList(value.recentPayments, parseRecentDocument);
  if (
    !currencySymbol || !generatedAtUtc || !metrics ||
    !recentQuotations || !recentOrders || !recentInvoices || !recentPayments
  ) {
    return null;
  }
  return {
    currencySymbol,
    generatedAtUtc,
    metrics,
    recentQuotations,
    recentOrders,
    recentInvoices,
    recentPayments,
  };
}

// ---- Quotations ----

function parseQuotationSummary(value: unknown): SalesQuotationSummary | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const draftCount = readNumber(value.draftCount);
  const awaitingReviewCount = readNumber(value.awaitingReviewCount);
  const approvedCount = readNumber(value.approvedCount);
  const acceptedCount = readNumber(value.acceptedCount);
  const expiredCount = readNumber(value.expiredCount);
  const totalQuotedValue = readNumber(value.totalQuotedValue);
  const acceptedValue = readNumber(value.acceptedValue);
  if (
    draftCount === null || awaitingReviewCount === null || approvedCount === null ||
    acceptedCount === null || expiredCount === null ||
    totalQuotedValue === null || acceptedValue === null
  ) {
    return null;
  }
  return {
    draftCount,
    awaitingReviewCount,
    approvedCount,
    acceptedCount,
    expiredCount,
    totalQuotedValue,
    acceptedValue,
  };
}

function parseQuotationListItem(entry: JsonObject): SalesQuotationListItem | null {
  const id = readNumber(entry.id);
  const quotationNumber = readText(entry.quotationNumber);
  const customerName = readText(entry.customerName);
  const quotationDate = readText(entry.quotationDate);
  const validUntil = readText(entry.validUntil);
  const status = readText(entry.status);
  const grandTotal = readNumber(entry.grandTotal);
  const currencySymbol = readText(entry.currencySymbol);
  const salesOrderCreated = readBoolean(entry.salesOrderCreated);
  const remainingValidityDays = readNumber(entry.remainingValidityDays);
  const isExpiringSoon = readBoolean(entry.isExpiringSoon);
  if (
    id === null || !quotationNumber || !customerName || !quotationDate || !validUntil ||
    !status || grandTotal === null || !currencySymbol || salesOrderCreated === null ||
    remainingValidityDays === null || isExpiringSoon === null
  ) {
    return null;
  }
  return {
    id,
    quotationNumber,
    subject: readText(entry.subject),
    customerName,
    customerCode: readText(entry.customerCode),
    organizationName: readText(entry.organizationName),
    quotationDate,
    validUntil,
    status,
    grandTotal,
    currencySymbol,
    opportunityNumber: readText(entry.opportunityNumber),
    owner: readText(entry.owner),
    salesOrderCreated,
    remainingValidityDays,
    isExpiringSoon,
  };
}

function parseQuotationPage(value: unknown): SalesQuotationPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const currencySymbol = readText(value.currencySymbol);
  const summary = parseQuotationSummary(value.summary);
  const items = parseList(value.items, parseQuotationListItem);
  if (!meta || !currencySymbol || !summary || !items) {
    return null;
  }
  return { ...meta, currencySymbol, summary, items };
}

function parseQuotationDetail(value: unknown): SalesQuotationDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const id = readNumber(value.id);
  const quotationNumber = readText(value.quotationNumber);
  const status = readText(value.status);
  const quotationDate = readText(value.quotationDate);
  const validUntil = readText(value.validUntil);
  const remainingValidityDays = readNumber(value.remainingValidityDays);
  const currency = readText(value.currency);
  const currencySymbol = readText(value.currencySymbol);
  const subtotal = readNumber(value.subtotal);
  const lineDiscountTotal = readNumber(value.lineDiscountTotal);
  const manualDiscountAmount = readNumber(value.manualDiscountAmount);
  const discountTotal = readNumber(value.discountTotal);
  const taxTotal = readNumber(value.taxTotal);
  const grandTotal = readNumber(value.grandTotal);
  const salesOrderCreated = readBoolean(value.salesOrderCreated);
  const revisionNumber = readNumber(value.revisionNumber);
  const createdAtUtc = readText(value.createdAtUtc);
  const items = parseList(value.items, parseLineItem);
  if (
    id === null || !quotationNumber || !status || !quotationDate || !validUntil ||
    remainingValidityDays === null || !currency || !currencySymbol ||
    subtotal === null || lineDiscountTotal === null || manualDiscountAmount === null ||
    discountTotal === null || taxTotal === null || grandTotal === null ||
    salesOrderCreated === null || revisionNumber === null || !createdAtUtc || !items
  ) {
    return null;
  }
  return {
    id,
    quotationNumber,
    subject: readText(value.subject),
    status,
    quotationDate,
    validUntil,
    remainingValidityDays,
    customer: parseNullable(value.customer, parseCustomerRef),
    opportunity: parseNullable(value.opportunity, parseOpportunityRef),
    owner: readText(value.owner),
    currency,
    currencySymbol,
    subtotal,
    lineDiscountTotal,
    manualDiscountAmount,
    discountTotal,
    taxTotal,
    grandTotal,
    introduction: readText(value.introduction),
    termsAndConditions: readText(value.termsAndConditions),
    customerNotes: readText(value.customerNotes),
    internalNotes: readText(value.internalNotes),
    customerReference: readText(value.customerReference),
    salesOrderCreated,
    salesOrderId: readNullableNumber(value.salesOrderId),
    salesOrderNumber: readText(value.salesOrderNumber),
    revisionNumber,
    sentAtUtc: readText(value.sentAtUtc),
    viewedAtUtc: readText(value.viewedAtUtc),
    acceptedAtUtc: readText(value.acceptedAtUtc),
    rejectedAtUtc: readText(value.rejectedAtUtc),
    cancelledAtUtc: readText(value.cancelledAtUtc),
    rejectionReason: readText(value.rejectionReason),
    cancellationReason: readText(value.cancellationReason),
    createdAtUtc,
    items,
  };
}

// ---- Sales orders ----

function parseOrderSummary(value: unknown): SalesOrderSummary | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const draftCount = readNumber(value.draftCount);
  const inProgressCount = readNumber(value.inProgressCount);
  const readyForInvoiceCount = readNumber(value.readyForInvoiceCount);
  const totalOrderValue = readNumber(value.totalOrderValue);
  if (
    draftCount === null || inProgressCount === null ||
    readyForInvoiceCount === null || totalOrderValue === null
  ) {
    return null;
  }
  return { draftCount, inProgressCount, readyForInvoiceCount, totalOrderValue };
}

function parseOrderListItem(entry: JsonObject): SalesOrderListItem | null {
  const id = readNumber(entry.id);
  const salesOrderNumber = readText(entry.salesOrderNumber);
  const customerName = readText(entry.customerName);
  const orderDate = readText(entry.orderDate);
  const status = readText(entry.status);
  const grandTotal = readNumber(entry.grandTotal);
  const currencySymbol = readText(entry.currencySymbol);
  const invoiceCreated = readBoolean(entry.invoiceCreated);
  const sourceType = readText(entry.sourceType);
  if (
    id === null || !salesOrderNumber || !customerName || !orderDate || !status ||
    grandTotal === null || !currencySymbol || invoiceCreated === null || !sourceType
  ) {
    return null;
  }
  return {
    id,
    salesOrderNumber,
    subject: readText(entry.subject),
    customerName,
    customerCode: readText(entry.customerCode),
    organizationName: readText(entry.organizationName),
    orderDate,
    serviceStartDate: readText(entry.serviceStartDate),
    serviceEndDate: readText(entry.serviceEndDate),
    status,
    grandTotal,
    currencySymbol,
    invoiceCreated,
    quotationNumber: readText(entry.quotationNumber),
    opportunityNumber: readText(entry.opportunityNumber),
    sourceType,
    owner: readText(entry.owner),
  };
}

function parseOrderPage(value: unknown): SalesOrderPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const currencySymbol = readText(value.currencySymbol);
  const summary = parseOrderSummary(value.summary);
  const items = parseList(value.items, parseOrderListItem);
  if (!meta || !currencySymbol || !summary || !items) {
    return null;
  }
  return { ...meta, currencySymbol, summary, items };
}

function parseOrderDetail(value: unknown): SalesOrderDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const id = readNumber(value.id);
  const salesOrderNumber = readText(value.salesOrderNumber);
  const status = readText(value.status);
  const orderDate = readText(value.orderDate);
  const invoiceCreated = readBoolean(value.invoiceCreated);
  const sourceType = readText(value.sourceType);
  const currency = readText(value.currency);
  const currencySymbol = readText(value.currencySymbol);
  const subtotal = readNumber(value.subtotal);
  const discountTotal = readNumber(value.discountTotal);
  const taxTotal = readNumber(value.taxTotal);
  const grandTotal = readNumber(value.grandTotal);
  const revisionNumber = readNumber(value.revisionNumber);
  const createdAtUtc = readText(value.createdAtUtc);
  const items = parseList(value.items, parseLineItem);
  if (
    id === null || !salesOrderNumber || !status || !orderDate || invoiceCreated === null ||
    !sourceType || !currency || !currencySymbol || subtotal === null ||
    discountTotal === null || taxTotal === null || grandTotal === null ||
    revisionNumber === null || !createdAtUtc || !items
  ) {
    return null;
  }
  return {
    id,
    salesOrderNumber,
    subject: readText(value.subject),
    status,
    orderDate,
    serviceStartDate: readText(value.serviceStartDate),
    serviceEndDate: readText(value.serviceEndDate),
    customer: parseNullable(value.customer, parseCustomerRef),
    quotationId: readNullableNumber(value.quotationId),
    quotationNumber: readText(value.quotationNumber),
    opportunity: parseNullable(value.opportunity, parseOpportunityRef),
    invoiceId: readNullableNumber(value.invoiceId),
    invoiceNumber: readText(value.invoiceNumber),
    invoiceCreated,
    sourceType,
    owner: readText(value.owner),
    currency,
    currencySymbol,
    subtotal,
    discountTotal,
    taxTotal,
    grandTotal,
    customerPurchaseOrderNumber: readText(value.customerPurchaseOrderNumber),
    customerReference: readText(value.customerReference),
    termsAndConditions: readText(value.termsAndConditions),
    customerNotes: readText(value.customerNotes),
    internalNotes: readText(value.internalNotes),
    cancellationReason: readText(value.cancellationReason),
    revisionNumber,
    confirmedAtUtc: readText(value.confirmedAtUtc),
    fulfilledAtUtc: readText(value.fulfilledAtUtc),
    cancelledAtUtc: readText(value.cancelledAtUtc),
    createdAtUtc,
    items,
  };
}

// ---- Invoices ----

function parseInvoiceSummary(value: unknown): SalesInvoiceSummary | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const draftCount = readNumber(value.draftCount);
  const outstandingInvoiceCount = readNumber(value.outstandingInvoiceCount);
  const overdueCount = readNumber(value.overdueCount);
  const totalInvoiced = readNumber(value.totalInvoiced);
  const outstandingAmount = readNumber(value.outstandingAmount);
  const totalPaid = readNumber(value.totalPaid);
  if (
    draftCount === null || outstandingInvoiceCount === null || overdueCount === null ||
    totalInvoiced === null || outstandingAmount === null || totalPaid === null
  ) {
    return null;
  }
  return {
    draftCount,
    outstandingInvoiceCount,
    overdueCount,
    totalInvoiced,
    outstandingAmount,
    totalPaid,
  };
}

function parseInvoiceListItem(entry: JsonObject): SalesInvoiceListItem | null {
  const id = readNumber(entry.id);
  const invoiceNumber = readText(entry.invoiceNumber);
  const sourceType = readText(entry.sourceType);
  const customerName = readText(entry.customerName);
  const invoiceDate = readText(entry.invoiceDate);
  const dueDate = readText(entry.dueDate);
  const grandTotal = readNumber(entry.grandTotal);
  const paidAmount = readNumber(entry.paidAmount);
  const outstandingAmount = readNumber(entry.outstandingAmount);
  const status = readText(entry.status);
  const currencySymbol = readText(entry.currencySymbol);
  if (
    id === null || !invoiceNumber || !sourceType || !customerName || !invoiceDate ||
    !dueDate || grandTotal === null || paidAmount === null || outstandingAmount === null ||
    !status || !currencySymbol
  ) {
    return null;
  }
  return {
    id,
    invoiceNumber,
    subject: readText(entry.subject),
    sourceType,
    salesOrderNumber: readText(entry.salesOrderNumber),
    customerName,
    customerCode: readText(entry.customerCode),
    invoiceDate,
    dueDate,
    grandTotal,
    paidAmount,
    outstandingAmount,
    status,
    currencySymbol,
  };
}

function parseInvoicePage(value: unknown): SalesInvoicePage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const currencySymbol = readText(value.currencySymbol);
  const summary = parseInvoiceSummary(value.summary);
  const items = parseList(value.items, parseInvoiceListItem);
  if (!meta || !currencySymbol || !summary || !items) {
    return null;
  }
  return { ...meta, currencySymbol, summary, items };
}

function parsePaymentRef(entry: JsonObject): SalesPaymentRef | null {
  const id = readNumber(entry.id);
  const paymentNumber = readText(entry.paymentNumber);
  const paymentDate = readText(entry.paymentDate);
  const amount = readNumber(entry.amount);
  const paymentMethod = readText(entry.paymentMethod);
  const status = readText(entry.status);
  if (
    id === null || !paymentNumber || !paymentDate || amount === null ||
    !paymentMethod || !status
  ) {
    return null;
  }
  return {
    id,
    paymentNumber,
    paymentDate,
    amount,
    paymentMethod,
    status,
    referenceNumber: readText(entry.referenceNumber),
  };
}

function parseInvoiceDetail(value: unknown): SalesInvoiceDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const id = readNumber(value.id);
  const invoiceNumber = readText(value.invoiceNumber);
  const status = readText(value.status);
  const sourceType = readText(value.sourceType);
  const invoiceDate = readText(value.invoiceDate);
  const dueDate = readText(value.dueDate);
  const currency = readText(value.currency);
  const currencySymbol = readText(value.currencySymbol);
  const subtotal = readNumber(value.subtotal);
  const discountTotal = readNumber(value.discountTotal);
  const taxTotal = readNumber(value.taxTotal);
  const adjustmentAmount = readNumber(value.adjustmentAmount);
  const grandTotal = readNumber(value.grandTotal);
  const paidAmount = readNumber(value.paidAmount);
  const outstandingAmount = readNumber(value.outstandingAmount);
  const revisionNumber = readNumber(value.revisionNumber);
  const createdAtUtc = readText(value.createdAtUtc);
  const items = parseList(value.items, parseLineItem);
  const payments = parseList(value.payments, parsePaymentRef);
  if (
    id === null || !invoiceNumber || !status || !sourceType || !invoiceDate || !dueDate ||
    !currency || !currencySymbol || subtotal === null || discountTotal === null ||
    taxTotal === null || adjustmentAmount === null || grandTotal === null ||
    paidAmount === null || outstandingAmount === null || revisionNumber === null ||
    !createdAtUtc || !items || !payments
  ) {
    return null;
  }
  return {
    id,
    invoiceNumber,
    subject: readText(value.subject),
    status,
    sourceType,
    invoiceDate,
    dueDate,
    customer: parseNullable(value.customer, parseCustomerRef),
    salesOrderId: readNullableNumber(value.salesOrderId),
    salesOrderNumber: readText(value.salesOrderNumber),
    salesQuotationId: readNullableNumber(value.salesQuotationId),
    salesQuotationNumber: readText(value.salesQuotationNumber),
    opportunity: parseNullable(value.opportunity, parseOpportunityRef),
    owner: readText(value.owner),
    currency,
    currencySymbol,
    subtotal,
    discountTotal,
    taxTotal,
    adjustmentAmount,
    grandTotal,
    paidAmount,
    outstandingAmount,
    billingAddress: readText(value.billingAddress),
    paymentTerms: readText(value.paymentTerms),
    customerPurchaseOrderNumber: readText(value.customerPurchaseOrderNumber),
    customerReference: readText(value.customerReference),
    termsAndConditions: readText(value.termsAndConditions),
    customerNotes: readText(value.customerNotes),
    internalNotes: readText(value.internalNotes),
    rejectionReason: readText(value.rejectionReason),
    cancellationReason: readText(value.cancellationReason),
    voidReason: readText(value.voidReason),
    revisionNumber,
    issuedAtUtc: readText(value.issuedAtUtc),
    voidedAtUtc: readText(value.voidedAtUtc),
    createdAtUtc,
    items,
    payments,
  };
}

// ---- Payments ----

function parsePaymentSummary(value: unknown): SalesPaymentSummary | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const recordedCount = readNumber(value.recordedCount);
  const refundedCount = readNumber(value.refundedCount);
  const totalReceived = readNumber(value.totalReceived);
  if (recordedCount === null || refundedCount === null || totalReceived === null) {
    return null;
  }
  return { recordedCount, refundedCount, totalReceived };
}

function parsePaymentListItem(entry: JsonObject): SalesPaymentListItem | null {
  const id = readNumber(entry.id);
  const paymentNumber = readText(entry.paymentNumber);
  const invoiceNumber = readText(entry.invoiceNumber);
  const customerName = readText(entry.customerName);
  const paymentDate = readText(entry.paymentDate);
  const paymentMethod = readText(entry.paymentMethod);
  const amount = readNumber(entry.amount);
  const currencySymbol = readText(entry.currencySymbol);
  const status = readText(entry.status);
  const receivedBy = readText(entry.receivedBy);
  if (
    id === null || !paymentNumber || !invoiceNumber || !customerName || !paymentDate ||
    !paymentMethod || amount === null || !currencySymbol || !status || !receivedBy
  ) {
    return null;
  }
  return {
    id,
    paymentNumber,
    invoiceNumber,
    customerName,
    customerCode: readText(entry.customerCode),
    paymentDate,
    paymentMethod,
    amount,
    currencySymbol,
    status,
    receivedBy,
  };
}

function parsePaymentPage(value: unknown): SalesPaymentPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const currencySymbol = readText(value.currencySymbol);
  const summary = parsePaymentSummary(value.summary);
  const items = parseList(value.items, parsePaymentListItem);
  if (!meta || !currencySymbol || !summary || !items) {
    return null;
  }
  return { ...meta, currencySymbol, summary, items };
}

function parseInvoiceRef(entry: JsonObject): SalesInvoiceRef | null {
  const id = readNumber(entry.id);
  const invoiceNumber = readText(entry.invoiceNumber);
  const status = readText(entry.status);
  const grandTotal = readNumber(entry.grandTotal);
  const paidAmount = readNumber(entry.paidAmount);
  const outstandingAmount = readNumber(entry.outstandingAmount);
  const currencySymbol = readText(entry.currencySymbol);
  if (
    id === null || !invoiceNumber || !status || grandTotal === null ||
    paidAmount === null || outstandingAmount === null || !currencySymbol
  ) {
    return null;
  }
  return {
    id,
    invoiceNumber,
    status,
    grandTotal,
    paidAmount,
    outstandingAmount,
    currencySymbol,
  };
}

function parseAllocation(entry: JsonObject): SalesAllocationItem | null {
  const invoiceId = readNumber(entry.invoiceId);
  const invoiceNumber = readText(entry.invoiceNumber);
  const amount = readNumber(entry.amount);
  if (invoiceId === null || !invoiceNumber || amount === null) {
    return null;
  }
  return { invoiceId, invoiceNumber, amount };
}

function parsePaymentDetail(value: unknown): SalesPaymentDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const id = readNumber(value.id);
  const paymentNumber = readText(value.paymentNumber);
  const paymentDate = readText(value.paymentDate);
  const amount = readNumber(value.amount);
  const currency = readText(value.currency);
  const currencySymbol = readText(value.currencySymbol);
  const paymentMethod = readText(value.paymentMethod);
  const status = readText(value.status);
  const receivedBy = readText(value.receivedBy);
  const createdBy = readText(value.createdBy);
  const createdAtUtc = readText(value.createdAtUtc);
  const allocations = parseList(value.allocations, parseAllocation);
  if (
    id === null || !paymentNumber || !paymentDate || amount === null || !currency ||
    !currencySymbol || !paymentMethod || !status || !receivedBy || !createdBy ||
    !createdAtUtc || !allocations
  ) {
    return null;
  }
  return {
    id,
    paymentNumber,
    paymentDate,
    amount,
    currency,
    currencySymbol,
    paymentMethod,
    status,
    referenceNumber: readText(value.referenceNumber),
    notes: readText(value.notes),
    receivedBy,
    createdBy,
    createdAtUtc,
    invoice: parseNullable(value.invoice, parseInvoiceRef),
    customer: parseNullable(value.customer, parseCustomerRef),
    allocations,
  };
}

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------

function buildQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return entries.length ? `?${entries.join('&')}` : '';
}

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
      'You are not signed in. Please sign out and sign in again to load sales data.',
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SALES_TIMEOUT_MS);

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
        `Sales data took more than ${SALES_TIMEOUT_MS / 1000} seconds to load. Check the backend and your connection, then try again.`,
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

export async function fetchSalesOverview(): Promise<SalesOverview> {
  return request(
    `${SALES_BASE_PATH}/overview`,
    parseOverview,
    'Sales data could not be loaded. Please try again.',
  );
}

export async function fetchSalesQuotations(params: {
  search?: string;
  status?: string;
  validity?: string;
  page?: number;
  pageSize?: number;
}): Promise<SalesQuotationPage> {
  const query = buildQuery({
    search: params.search,
    status: params.status,
    validity: params.validity,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${SALES_BASE_PATH}/quotations${query}`,
    parseQuotationPage,
    'Quotations could not be loaded. Please try again.',
  );
}

export async function fetchSalesQuotation(id: number): Promise<SalesQuotationDetail> {
  return request(
    `${SALES_BASE_PATH}/quotations/${id}`,
    parseQuotationDetail,
    'That quotation could not be loaded. Please try again.',
  );
}

export async function fetchSalesOrders(params: {
  search?: string;
  status?: string;
  invoiceState?: string;
  page?: number;
  pageSize?: number;
}): Promise<SalesOrderPage> {
  const query = buildQuery({
    search: params.search,
    status: params.status,
    invoiceState: params.invoiceState,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${SALES_BASE_PATH}/orders${query}`,
    parseOrderPage,
    'Sales orders could not be loaded. Please try again.',
  );
}

export async function fetchSalesOrder(id: number): Promise<SalesOrderDetail> {
  return request(
    `${SALES_BASE_PATH}/orders/${id}`,
    parseOrderDetail,
    'That sales order could not be loaded. Please try again.',
  );
}

export async function fetchSalesInvoices(params: {
  search?: string;
  status?: string;
  sourceType?: string;
  page?: number;
  pageSize?: number;
}): Promise<SalesInvoicePage> {
  const query = buildQuery({
    search: params.search,
    status: params.status,
    sourceType: params.sourceType,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${SALES_BASE_PATH}/invoices${query}`,
    parseInvoicePage,
    'Invoices could not be loaded. Please try again.',
  );
}

export async function fetchSalesInvoice(id: number): Promise<SalesInvoiceDetail> {
  return request(
    `${SALES_BASE_PATH}/invoices/${id}`,
    parseInvoiceDetail,
    'That invoice could not be loaded. Please try again.',
  );
}

export async function fetchSalesPayments(params: {
  search?: string;
  method?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<SalesPaymentPage> {
  const query = buildQuery({
    search: params.search,
    method: params.method,
    status: params.status,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${SALES_BASE_PATH}/payments${query}`,
    parsePaymentPage,
    'Payments could not be loaded. Please try again.',
  );
}

export async function fetchSalesPayment(id: number): Promise<SalesPaymentDetail> {
  return request(
    `${SALES_BASE_PATH}/payments/${id}`,
    parsePaymentDetail,
    'That payment could not be loaded. Please try again.',
  );
}
