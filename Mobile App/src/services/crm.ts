import { API_BASE_URL } from '../config/env';
import { getAccessToken } from './session';

const CRM_TIMEOUT_MS = 15000;
const CRM_BASE_PATH = '/api/mobile/crm';

export type CrmMetrics = {
  openLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  conversionRate: number;
  newWebsiteInquiries: number;
  openOpportunities: number;
  pipelineValue: number;
  weightedPipeline: number;
  wonOpportunities: number;
  overdueOpportunities: number;
  overdueFollowUps: number;
  followUpsDueToday: number;
  activeCustomers: number;
};

export type CrmLead = {
  id: number;
  leadNumber: string;
  customerName: string;
  status: string;
  source: string;
  daysOpen: number;
  createdAtUtc: string;
};

export type CrmOpportunity = {
  id: number;
  opportunityNumber: string;
  name: string;
  customerName: string;
  stage: string;
  expectedValue: number;
  probabilityPercentage: number;
  expectedCloseDate: string;
  isOverdue: boolean;
};

export type CrmFollowUp = {
  activityId: number;
  parentId: number;
  recordType: string;
  number: string;
  customer: string;
  subject: string;
  dueAtUtc: string;
  isOverdue: boolean;
};

export type CrmOverview = {
  currencySymbol: string;
  generatedAtUtc: string;
  metrics: CrmMetrics;
  recentLeads: CrmLead[];
  openOpportunities: CrmOpportunity[];
  followUps: CrmFollowUp[];
};

export type CrmLeadListItem = {
  id: number;
  leadNumber: string;
  customerName: string;
  email: string | null;
  phone: string | null;
  organizationName: string | null;
  source: string;
  status: string;
  priority: string;
  assignedTo: string | null;
  nextFollowUpAtUtc: string | null;
  createdAtUtc: string;
  daysOpen: number;
  isWebsiteInquiry: boolean;
  isConverted: boolean;
  convertedOpportunityId: number | null;
};

export type CrmLeadPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  items: CrmLeadListItem[];
};

export type CrmActivity = {
  id: number;
  type: string;
  subject: string;
  description: string | null;
  activityDateUtc: string;
  followUpDueAtUtc: string | null;
  isCompleted: boolean;
  createdBy: string;
  createdAtUtc: string;
};

export type CrmLeadDetail = {
  id: number;
  leadNumber: string;
  customerName: string;
  email: string | null;
  phone: string | null;
  whatsAppNumber: string | null;
  organizationName: string | null;
  source: string;
  serviceInterest: string;
  sportName: string | null;
  facilityName: string | null;
  courtName: string | null;
  membershipPlanName: string | null;
  preferredDate: string | null;
  preferredStartTime: string | null;
  expectedPlayerCount: number | null;
  inquirySubject: string | null;
  inquiryDetails: string | null;
  assignedTo: string | null;
  status: string;
  priority: string;
  nextFollowUpAtUtc: string | null;
  lastContactedAtUtc: string | null;
  qualificationNotes: string | null;
  disqualificationReason: string | null;
  internalNotes: string | null;
  tags: string | null;
  isConverted: boolean;
  convertedOpportunityId: number | null;
  qualifiedAtUtc: string | null;
  disqualifiedAtUtc: string | null;
  convertedAtUtc: string | null;
  isWebsiteInquiry: boolean;
  publicReferenceNumber: string | null;
  customerId: number | null;
  customerCode: string | null;
  createdAtUtc: string;
  daysOpen: number;
  activities: CrmActivity[];
};

export type CrmOpportunityListItem = {
  id: number;
  opportunityNumber: string;
  name: string;
  customerName: string;
  type: string;
  stage: string;
  expectedValue: number;
  weightedValue: number;
  probabilityPercentage: number;
  expectedCloseDate: string;
  isOverdue: boolean;
  assignedTo: string | null;
  nextFollowUpAtUtc: string | null;
};

export type CrmOpportunityStage = {
  stage: string;
  label: string;
  count: number;
  value: number;
};

export type CrmOpportunityPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  currencySymbol: string;
  summary: {
    openCount: number;
    pipelineValue: number;
    weightedPipeline: number;
    overdueCount: number;
  };
  pipeline: CrmOpportunityStage[];
  items: CrmOpportunityListItem[];
};

export type CrmLeadSummary = {
  id: number;
  leadNumber: string;
  customerName: string;
  email: string | null;
  phone: string | null;
  status: string;
};

export type CrmCustomerSummary = {
  id: number;
  customerCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
};

export type CrmOpportunityDetail = {
  id: number;
  opportunityNumber: string;
  name: string;
  type: string;
  stage: string;
  currencySymbol: string;
  expectedValue: number;
  weightedValue: number;
  probabilityPercentage: number;
  expectedCloseDate: string;
  actualCloseDate: string | null;
  isOverdue: boolean;
  customerRequirement: string | null;
  proposedSolution: string | null;
  competitorInformation: string | null;
  lossReason: string | null;
  tags: string | null;
  quotationCreated: boolean;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  wonAtUtc: string | null;
  lostAtUtc: string | null;
  nextFollowUpAtUtc: string | null;
  assignedTo: string | null;
  sportName: string | null;
  facilityName: string | null;
  courtName: string | null;
  membershipPlanName: string | null;
  lead: CrmLeadSummary;
  customer: CrmCustomerSummary | null;
  activities: CrmActivity[];
};

export type CrmFollowUpListItem = {
  activityId: number;
  recordType: string;
  parentId: number;
  number: string;
  customer: string;
  subject: string;
  activityType: string;
  dueAtUtc: string;
  isOverdue: boolean;
  owner: string | null;
};

export type CrmFollowUpGroups = {
  overdueCount: number;
  dueTodayCount: number;
  upcomingCount: number;
  overdue: CrmFollowUpListItem[];
  dueToday: CrmFollowUpListItem[];
  upcoming: CrmFollowUpListItem[];
};

export type CrmFollowUpDetail = {
  activityId: number;
  recordType: string;
  activityType: string;
  subject: string;
  description: string | null;
  activityDateUtc: string;
  dueAtUtc: string | null;
  isCompleted: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  owner: string | null;
  createdBy: string;
  parentId: number;
  parentNumber: string;
  parentCustomer: string;
  parentStatus: string | null;
  parentStage: string | null;
  parentAssignedTo: string | null;
  leadId: number;
  customerId: number | null;
};

export type CrmCustomerListItem = {
  id: number;
  customerCode: string;
  fullName: string;
  initials: string;
  primaryPhone: string;
  email: string | null;
  city: string | null;
  customerType: string;
  isMember: boolean;
  membershipStatus: string;
  outstandingBalance: number;
  loyaltyPoints: number;
  isBlacklisted: boolean;
  isActive: boolean;
  createdAtUtc: string;
  lastVisitAtUtc: string | null;
};

export type CrmCustomerPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  currencySymbol: string;
  items: CrmCustomerListItem[];
};

export type CrmCustomerBooking = {
  bookingNumber: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  courtName: string;
  sportName: string;
  status: string;
  totalAmount: number;
  balanceAmount: number;
};

export type CrmRelatedOpportunity = {
  id: number;
  opportunityNumber: string;
  name: string;
  stage: string;
  expectedValue: number;
  expectedCloseDate: string;
  isOverdue: boolean;
};

export type CrmRelatedLead = {
  id: number;
  leadNumber: string;
  customerName: string;
  status: string;
  source: string;
  createdAtUtc: string;
};

export type CrmCustomerDetail = {
  id: number;
  customerCode: string;
  fullName: string;
  initials: string;
  preferredName: string | null;
  profileImageUrl: string | null;
  primaryPhone: string;
  secondaryPhone: string | null;
  whatsAppNumber: string | null;
  email: string | null;
  gender: string;
  dateOfBirth: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  stateProvince: string | null;
  postalCode: string | null;
  country: string;
  organizationName: string | null;
  occupation: string | null;
  customerType: string;
  customerSource: string;
  preferredContactMethod: string;
  isMember: boolean;
  membershipStatus: string;
  membershipNumber: string | null;
  membershipStartDate: string | null;
  membershipExpiryDate: string | null;
  loyaltyPoints: number;
  outstandingBalance: number;
  creditLimit: number | null;
  currencySymbol: string;
  isBlacklisted: boolean;
  blacklistReason: string | null;
  internalNotes: string | null;
  customerTags: string | null;
  isActive: boolean;
  hasOnlineAccount: boolean;
  createdAtUtc: string;
  lastVisitAtUtc: string | null;
  metrics: {
    totalBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    openLeads: number;
    opportunities: number;
    pipelineValue: number;
    totalSpent: number;
  };
  recentBookings: CrmCustomerBooking[];
  opportunities: CrmRelatedOpportunity[];
  leads: CrmRelatedLead[];
};

export type CrmInquiryListItem = {
  id: number;
  leadNumber: string;
  customerName: string;
  email: string | null;
  phone: string | null;
  inquirySubject: string | null;
  status: string;
  priority: string;
  publicReferenceNumber: string | null;
  submittedBy: string | null;
  createdAtUtc: string;
  daysOpen: number;
};

export type CrmInquiryPage = {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  items: CrmInquiryListItem[];
};

export type CrmErrorKind =
  | 'config'
  | 'session'
  | 'timeout'
  | 'network'
  | 'server'
  | 'unexpected';

export class CrmError extends Error {
  readonly kind: CrmErrorKind;

  constructor(kind: CrmErrorKind, message: string) {
    super(message);
    this.name = 'CrmError';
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

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readNullableText(value: unknown): string | null {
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

function parseMetrics(value: unknown): CrmMetrics | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const keys = [
    'openLeads',
    'newLeads',
    'qualifiedLeads',
    'convertedLeads',
    'conversionRate',
    'newWebsiteInquiries',
    'openOpportunities',
    'pipelineValue',
    'weightedPipeline',
    'wonOpportunities',
    'overdueOpportunities',
    'overdueFollowUps',
    'followUpsDueToday',
    'activeCustomers',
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

function parseLeadItem(entry: JsonObject): CrmLead | null {
  const id = readNumber(entry.id);
  const leadNumber = readText(entry.leadNumber);
  const customerName = readText(entry.customerName);
  const status = readText(entry.status);
  const source = readText(entry.source);
  const daysOpen = readNumber(entry.daysOpen);
  const createdAtUtc = readText(entry.createdAtUtc);
  if (id === null || !leadNumber || !customerName || !status || !source || daysOpen === null || !createdAtUtc) {
    return null;
  }
  return { id, leadNumber, customerName, status, source, daysOpen, createdAtUtc };
}

function parseOpportunityItem(entry: JsonObject): CrmOpportunity | null {
  const id = readNumber(entry.id);
  const opportunityNumber = readText(entry.opportunityNumber);
  const name = readText(entry.name);
  const customerName = readText(entry.customerName);
  const stage = readText(entry.stage);
  const expectedValue = readNumber(entry.expectedValue);
  const probabilityPercentage = readNumber(entry.probabilityPercentage);
  const expectedCloseDate = readText(entry.expectedCloseDate);
  const isOverdue = readBoolean(entry.isOverdue);
  if (
    id === null || !opportunityNumber || !name || !customerName || !stage ||
    expectedValue === null || probabilityPercentage === null ||
    !expectedCloseDate || isOverdue === null
  ) {
    return null;
  }
  return {
    id,
    opportunityNumber,
    name,
    customerName,
    stage,
    expectedValue,
    probabilityPercentage,
    expectedCloseDate,
    isOverdue,
  };
}

function parseFollowUpItem(entry: JsonObject): CrmFollowUp | null {
  const activityId = readNumber(entry.activityId);
  const parentId = readNumber(entry.parentId);
  const recordType = readText(entry.recordType);
  const number = readText(entry.number);
  const customer = readText(entry.customer);
  const subject = readText(entry.subject);
  const dueAtUtc = readText(entry.dueAtUtc);
  const isOverdue = readBoolean(entry.isOverdue);
  if (
    activityId === null || parentId === null || !recordType || !number ||
    !customer || !subject || !dueAtUtc || isOverdue === null
  ) {
    return null;
  }
  return { activityId, parentId, recordType, number, customer, subject, dueAtUtc, isOverdue };
}

function parseOverview(value: unknown): CrmOverview | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const currencySymbol = readText(value.currencySymbol);
  const generatedAtUtc = readText(value.generatedAtUtc);
  const metrics = parseMetrics(value.metrics);
  const recentLeads = parseList(value.recentLeads, parseLeadItem);
  const openOpportunities = parseList(value.openOpportunities, parseOpportunityItem);
  const followUps = parseList(value.followUps, parseFollowUpItem);
  if (!currencySymbol || !generatedAtUtc || !metrics || !recentLeads || !openOpportunities || !followUps) {
    return null;
  }
  return { currencySymbol, generatedAtUtc, metrics, recentLeads, openOpportunities, followUps };
}

function parseLeadListItem(entry: JsonObject): CrmLeadListItem | null {
  const id = readNumber(entry.id);
  const leadNumber = readText(entry.leadNumber);
  const customerName = readText(entry.customerName);
  const source = readText(entry.source);
  const status = readText(entry.status);
  const priority = readText(entry.priority);
  const createdAtUtc = readText(entry.createdAtUtc);
  const daysOpen = readNumber(entry.daysOpen);
  const isWebsiteInquiry = readBoolean(entry.isWebsiteInquiry);
  const isConverted = readBoolean(entry.isConverted);
  if (
    id === null || !leadNumber || !customerName || !source || !status || !priority ||
    !createdAtUtc || daysOpen === null || isWebsiteInquiry === null || isConverted === null
  ) {
    return null;
  }
  return {
    id,
    leadNumber,
    customerName,
    email: readNullableText(entry.email),
    phone: readNullableText(entry.phone),
    organizationName: readNullableText(entry.organizationName),
    source,
    status,
    priority,
    assignedTo: readNullableText(entry.assignedTo),
    nextFollowUpAtUtc: readNullableText(entry.nextFollowUpAtUtc),
    createdAtUtc,
    daysOpen,
    isWebsiteInquiry,
    isConverted,
    convertedOpportunityId: readNullableNumber(entry.convertedOpportunityId),
  };
}

function parseActivity(entry: JsonObject): CrmActivity | null {
  const id = readNumber(entry.id);
  const type = readText(entry.type);
  const subject = readText(entry.subject);
  const activityDateUtc = readText(entry.activityDateUtc);
  const isCompleted = readBoolean(entry.isCompleted);
  const createdBy = readText(entry.createdBy);
  const createdAtUtc = readText(entry.createdAtUtc);
  if (
    id === null || !type || !subject || !activityDateUtc ||
    isCompleted === null || !createdBy || !createdAtUtc
  ) {
    return null;
  }
  return {
    id,
    type,
    subject,
    description: readNullableText(entry.description),
    activityDateUtc,
    followUpDueAtUtc: readNullableText(entry.followUpDueAtUtc),
    isCompleted,
    createdBy,
    createdAtUtc,
  };
}

function parseLeadDetail(value: unknown): CrmLeadDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const id = readNumber(value.id);
  const leadNumber = readText(value.leadNumber);
  const customerName = readText(value.customerName);
  const source = readText(value.source);
  const serviceInterest = readText(value.serviceInterest);
  const status = readText(value.status);
  const priority = readText(value.priority);
  const createdAtUtc = readText(value.createdAtUtc);
  const daysOpen = readNumber(value.daysOpen);
  const isConverted = readBoolean(value.isConverted);
  const isWebsiteInquiry = readBoolean(value.isWebsiteInquiry);
  const activities = parseList(value.activities, parseActivity);
  if (
    id === null || !leadNumber || !customerName || !source || !serviceInterest ||
    !status || !priority || !createdAtUtc || daysOpen === null ||
    isConverted === null || isWebsiteInquiry === null || !activities
  ) {
    return null;
  }
  return {
    id,
    leadNumber,
    customerName,
    email: readNullableText(value.email),
    phone: readNullableText(value.phone),
    whatsAppNumber: readNullableText(value.whatsAppNumber),
    organizationName: readNullableText(value.organizationName),
    source,
    serviceInterest,
    sportName: readNullableText(value.sportName),
    facilityName: readNullableText(value.facilityName),
    courtName: readNullableText(value.courtName),
    membershipPlanName: readNullableText(value.membershipPlanName),
    preferredDate: readNullableText(value.preferredDate),
    preferredStartTime: readNullableText(value.preferredStartTime),
    expectedPlayerCount: readNullableNumber(value.expectedPlayerCount),
    inquirySubject: readNullableText(value.inquirySubject),
    inquiryDetails: readNullableText(value.inquiryDetails),
    assignedTo: readNullableText(value.assignedTo),
    status,
    priority,
    nextFollowUpAtUtc: readNullableText(value.nextFollowUpAtUtc),
    lastContactedAtUtc: readNullableText(value.lastContactedAtUtc),
    qualificationNotes: readNullableText(value.qualificationNotes),
    disqualificationReason: readNullableText(value.disqualificationReason),
    internalNotes: readNullableText(value.internalNotes),
    tags: readNullableText(value.tags),
    isConverted,
    convertedOpportunityId: readNullableNumber(value.convertedOpportunityId),
    qualifiedAtUtc: readNullableText(value.qualifiedAtUtc),
    disqualifiedAtUtc: readNullableText(value.disqualifiedAtUtc),
    convertedAtUtc: readNullableText(value.convertedAtUtc),
    isWebsiteInquiry,
    publicReferenceNumber: readNullableText(value.publicReferenceNumber),
    customerId: readNullableNumber(value.customerId),
    customerCode: readNullableText(value.customerCode),
    createdAtUtc,
    daysOpen,
    activities,
  };
}

function parseLeadPage(value: unknown): CrmLeadPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const items = parseList(value.items, parseLeadListItem);
  if (!meta || !items) {
    return null;
  }
  return { ...meta, items };
}

function parseOpportunityListItem(entry: JsonObject): CrmOpportunityListItem | null {
  const id = readNumber(entry.id);
  const opportunityNumber = readText(entry.opportunityNumber);
  const name = readText(entry.name);
  const customerName = readText(entry.customerName);
  const type = readText(entry.type);
  const stage = readText(entry.stage);
  const expectedValue = readNumber(entry.expectedValue);
  const weightedValue = readNumber(entry.weightedValue);
  const probabilityPercentage = readNumber(entry.probabilityPercentage);
  const expectedCloseDate = readText(entry.expectedCloseDate);
  const isOverdue = readBoolean(entry.isOverdue);
  if (
    id === null || !opportunityNumber || !name || !customerName || !type || !stage ||
    expectedValue === null || weightedValue === null || probabilityPercentage === null ||
    !expectedCloseDate || isOverdue === null
  ) {
    return null;
  }
  return {
    id,
    opportunityNumber,
    name,
    customerName,
    type,
    stage,
    expectedValue,
    weightedValue,
    probabilityPercentage,
    expectedCloseDate,
    isOverdue,
    assignedTo: readNullableText(entry.assignedTo),
    nextFollowUpAtUtc: readNullableText(entry.nextFollowUpAtUtc),
  };
}

function parseOpportunityPage(value: unknown): CrmOpportunityPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const currencySymbol = readText(value.currencySymbol);
  const summary = isJsonObject(value.summary) ? value.summary : null;
  const items = parseList(value.items, parseOpportunityListItem);
  const pipeline = parseList(value.pipeline, (entry) => {
    const stage = readText(entry.stage);
    const label = readText(entry.label);
    const count = readNumber(entry.count);
    const value = readNumber(entry.value);
    if (!stage || !label || count === null || value === null) {
      return null;
    }
    return { stage, label, count, value };
  });
  if (!meta || !currencySymbol || !summary || !items || !pipeline) {
    return null;
  }
  const openCount = readNumber(summary.openCount);
  const pipelineValue = readNumber(summary.pipelineValue);
  const weightedPipeline = readNumber(summary.weightedPipeline);
  const overdueCount = readNumber(summary.overdueCount);
  if (openCount === null || pipelineValue === null || weightedPipeline === null || overdueCount === null) {
    return null;
  }
  return {
    ...meta,
    currencySymbol,
    summary: { openCount, pipelineValue, weightedPipeline, overdueCount },
    pipeline,
    items,
  };
}

function parseOpportunityDetail(value: unknown): CrmOpportunityDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const id = readNumber(value.id);
  const opportunityNumber = readText(value.opportunityNumber);
  const name = readText(value.name);
  const type = readText(value.type);
  const stage = readText(value.stage);
  const currencySymbol = readText(value.currencySymbol);
  const expectedValue = readNumber(value.expectedValue);
  const weightedValue = readNumber(value.weightedValue);
  const probabilityPercentage = readNumber(value.probabilityPercentage);
  const expectedCloseDate = readText(value.expectedCloseDate);
  const isOverdue = readBoolean(value.isOverdue);
  const quotationCreated = readBoolean(value.quotationCreated);
  const isActive = readBoolean(value.isActive);
  const createdAtUtc = readText(value.createdAtUtc);
  const lead = isJsonObject(value.lead) ? value.lead : null;
  const activities = parseList(value.activities, parseActivity);
  if (
    id === null || !opportunityNumber || !name || !type || !stage || !currencySymbol ||
    expectedValue === null || weightedValue === null || probabilityPercentage === null ||
    !expectedCloseDate || isOverdue === null || quotationCreated === null ||
    isActive === null || !createdAtUtc || !lead || !activities
  ) {
    return null;
  }
  const leadId = readNumber(lead.id);
  const leadNumber = readText(lead.leadNumber);
  const leadCustomerName = readText(lead.customerName);
  const leadStatus = readText(lead.status);
  if (leadId === null || !leadNumber || !leadCustomerName || !leadStatus) {
    return null;
  }
  let customer: CrmCustomerSummary | null = null;
  if (isJsonObject(value.customer)) {
    const customerId = readNumber(value.customer.id);
    const customerCode = readText(value.customer.customerCode);
    const fullName = readText(value.customer.fullName);
    if (customerId !== null && customerCode && fullName) {
      customer = {
        id: customerId,
        customerCode,
        fullName,
        email: readNullableText(value.customer.email),
        phone: readNullableText(value.customer.phone),
      };
    }
  }
  return {
    id,
    opportunityNumber,
    name,
    type,
    stage,
    currencySymbol,
    expectedValue,
    weightedValue,
    probabilityPercentage,
    expectedCloseDate,
    actualCloseDate: readNullableText(value.actualCloseDate),
    isOverdue,
    customerRequirement: readNullableText(value.customerRequirement),
    proposedSolution: readNullableText(value.proposedSolution),
    competitorInformation: readNullableText(value.competitorInformation),
    lossReason: readNullableText(value.lossReason),
    tags: readNullableText(value.tags),
    quotationCreated,
    isActive,
    createdAtUtc,
    updatedAtUtc: readNullableText(value.updatedAtUtc),
    wonAtUtc: readNullableText(value.wonAtUtc),
    lostAtUtc: readNullableText(value.lostAtUtc),
    nextFollowUpAtUtc: readNullableText(value.nextFollowUpAtUtc),
    assignedTo: readNullableText(value.assignedTo),
    sportName: readNullableText(value.sportName),
    facilityName: readNullableText(value.facilityName),
    courtName: readNullableText(value.courtName),
    membershipPlanName: readNullableText(value.membershipPlanName),
    lead: {
      id: leadId,
      leadNumber,
      customerName: leadCustomerName,
      email: readNullableText(lead.email),
      phone: readNullableText(lead.phone),
      status: leadStatus,
    },
    customer,
    activities,
  };
}

function parseFollowUpListItem(entry: JsonObject): CrmFollowUpListItem | null {
  const activityId = readNumber(entry.activityId);
  const parentId = readNumber(entry.parentId);
  const recordType = readText(entry.recordType);
  const number = readText(entry.number);
  const customer = readText(entry.customer);
  const subject = readText(entry.subject);
  const activityType = readText(entry.activityType);
  const dueAtUtc = readText(entry.dueAtUtc);
  const isOverdue = readBoolean(entry.isOverdue);
  if (
    activityId === null || parentId === null || !recordType || !number || !customer ||
    !subject || !activityType || !dueAtUtc || isOverdue === null
  ) {
    return null;
  }
  return {
    activityId,
    parentId,
    recordType,
    number,
    customer,
    subject,
    activityType,
    dueAtUtc,
    isOverdue,
    owner: readNullableText(entry.owner),
  };
}

function parseFollowUpGroups(value: unknown): CrmFollowUpGroups | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const overdueCount = readNumber(value.overdueCount);
  const dueTodayCount = readNumber(value.dueTodayCount);
  const upcomingCount = readNumber(value.upcomingCount);
  const overdue = parseList(value.overdue, parseFollowUpListItem);
  const dueToday = parseList(value.dueToday, parseFollowUpListItem);
  const upcoming = parseList(value.upcoming, parseFollowUpListItem);
  if (
    overdueCount === null || dueTodayCount === null || upcomingCount === null ||
    !overdue || !dueToday || !upcoming
  ) {
    return null;
  }
  return { overdueCount, dueTodayCount, upcomingCount, overdue, dueToday, upcoming };
}

function parseFollowUpDetail(value: unknown): CrmFollowUpDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const activityId = readNumber(value.activityId);
  const recordType = readText(value.recordType);
  const activityType = readText(value.activityType);
  const subject = readText(value.subject);
  const activityDateUtc = readText(value.activityDateUtc);
  const isCompleted = readBoolean(value.isCompleted);
  const createdAtUtc = readText(value.createdAtUtc);
  const createdBy = readText(value.createdBy);
  const parentId = readNumber(value.parentId);
  const parentNumber = readText(value.parentNumber);
  const parentCustomer = readText(value.parentCustomer);
  const leadId = readNumber(value.leadId);
  if (
    activityId === null || !recordType || !activityType || !subject || !activityDateUtc ||
    isCompleted === null || !createdAtUtc || !createdBy || parentId === null ||
    !parentNumber || !parentCustomer || leadId === null
  ) {
    return null;
  }
  return {
    activityId,
    recordType,
    activityType,
    subject,
    description: readNullableText(value.description),
    activityDateUtc,
    dueAtUtc: readNullableText(value.dueAtUtc),
    isCompleted,
    createdAtUtc,
    updatedAtUtc: readNullableText(value.updatedAtUtc),
    owner: readNullableText(value.owner),
    createdBy,
    parentId,
    parentNumber,
    parentCustomer,
    parentStatus: readNullableText(value.parentStatus),
    parentStage: readNullableText(value.parentStage),
    parentAssignedTo: readNullableText(value.parentAssignedTo),
    leadId,
    customerId: readNullableNumber(value.customerId),
  };
}

function parseCustomerListItem(entry: JsonObject): CrmCustomerListItem | null {
  const id = readNumber(entry.id);
  const customerCode = readText(entry.customerCode);
  const fullName = readText(entry.fullName);
  const initials = readText(entry.initials);
  const primaryPhone = readText(entry.primaryPhone);
  const customerType = readText(entry.customerType);
  const membershipStatus = readText(entry.membershipStatus);
  const outstandingBalance = readNumber(entry.outstandingBalance);
  const loyaltyPoints = readNumber(entry.loyaltyPoints);
  const isMember = readBoolean(entry.isMember);
  const isBlacklisted = readBoolean(entry.isBlacklisted);
  const isActive = readBoolean(entry.isActive);
  const createdAtUtc = readText(entry.createdAtUtc);
  if (
    id === null || !customerCode || !fullName || !initials || !primaryPhone ||
    !customerType || !membershipStatus || outstandingBalance === null ||
    loyaltyPoints === null || isMember === null || isBlacklisted === null ||
    isActive === null || !createdAtUtc
  ) {
    return null;
  }
  return {
    id,
    customerCode,
    fullName,
    initials,
    primaryPhone,
    email: readNullableText(entry.email),
    city: readNullableText(entry.city),
    customerType,
    isMember,
    membershipStatus,
    outstandingBalance,
    loyaltyPoints,
    isBlacklisted,
    isActive,
    createdAtUtc,
    lastVisitAtUtc: readNullableText(entry.lastVisitAtUtc),
  };
}

function parseCustomerPage(value: unknown): CrmCustomerPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const currencySymbol = readText(value.currencySymbol);
  const items = parseList(value.items, parseCustomerListItem);
  if (!meta || !currencySymbol || !items) {
    return null;
  }
  return { ...meta, currencySymbol, items };
}

function parseCustomerDetail(value: unknown): CrmCustomerDetail | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const id = readNumber(value.id);
  const customerCode = readText(value.customerCode);
  const fullName = readText(value.fullName);
  const initials = readText(value.initials);
  const primaryPhone = readText(value.primaryPhone);
  const gender = readText(value.gender);
  const country = readText(value.country);
  const customerType = readText(value.customerType);
  const customerSource = readText(value.customerSource);
  const preferredContactMethod = readText(value.preferredContactMethod);
  const membershipStatus = readText(value.membershipStatus);
  const loyaltyPoints = readNumber(value.loyaltyPoints);
  const outstandingBalance = readNumber(value.outstandingBalance);
  const currencySymbol = readText(value.currencySymbol);
  const isMember = readBoolean(value.isMember);
  const isBlacklisted = readBoolean(value.isBlacklisted);
  const isActive = readBoolean(value.isActive);
  const hasOnlineAccount = readBoolean(value.hasOnlineAccount);
  const createdAtUtc = readText(value.createdAtUtc);
  const metrics = isJsonObject(value.metrics) ? value.metrics : null;
  const recentBookings = parseList(value.recentBookings, (entry) => {
    const bookingNumber = readText(entry.bookingNumber);
    const bookingDate = readText(entry.bookingDate);
    const startTime = readText(entry.startTime);
    const endTime = readText(entry.endTime);
    const courtName = readText(entry.courtName);
    const sportName = readText(entry.sportName);
    const status = readText(entry.status);
    const totalAmount = readNumber(entry.totalAmount);
    const balanceAmount = readNumber(entry.balanceAmount);
    if (
      !bookingNumber || !bookingDate || !startTime || !endTime || !courtName ||
      !sportName || !status || totalAmount === null || balanceAmount === null
    ) {
      return null;
    }
    return {
      bookingNumber, bookingDate, startTime, endTime, courtName, sportName,
      status, totalAmount, balanceAmount,
    };
  });
  const opportunities = parseList(value.opportunities, (entry) => {
    const opportunityId = readNumber(entry.id);
    const opportunityNumber = readText(entry.opportunityNumber);
    const name = readText(entry.name);
    const stage = readText(entry.stage);
    const expectedValue = readNumber(entry.expectedValue);
    const expectedCloseDate = readText(entry.expectedCloseDate);
    const isOverdue = readBoolean(entry.isOverdue);
    if (
      opportunityId === null || !opportunityNumber || !name || !stage ||
      expectedValue === null || !expectedCloseDate || isOverdue === null
    ) {
      return null;
    }
    return {
      id: opportunityId, opportunityNumber, name, stage, expectedValue,
      expectedCloseDate, isOverdue,
    };
  });
  const leads = parseList(value.leads, (entry) => {
    const leadId = readNumber(entry.id);
    const leadNumber = readText(entry.leadNumber);
    const customerName = readText(entry.customerName);
    const status = readText(entry.status);
    const source = readText(entry.source);
    const leadCreatedAt = readText(entry.createdAtUtc);
    if (leadId === null || !leadNumber || !customerName || !status || !source || !leadCreatedAt) {
      return null;
    }
    return {
      id: leadId, leadNumber, customerName, status, source,
      createdAtUtc: leadCreatedAt,
    };
  });
  if (
    id === null || !customerCode || !fullName || !initials || !primaryPhone ||
    !gender || !country || !customerType || !customerSource ||
    !preferredContactMethod || !membershipStatus || loyaltyPoints === null ||
    outstandingBalance === null || !currencySymbol || isMember === null ||
    isBlacklisted === null || isActive === null || hasOnlineAccount === null ||
    !createdAtUtc || !metrics || !recentBookings || !opportunities || !leads
  ) {
    return null;
  }
  const totalBookings = readNumber(metrics.totalBookings);
  const completedBookings = readNumber(metrics.completedBookings);
  const cancelledBookings = readNumber(metrics.cancelledBookings);
  const openLeads = readNumber(metrics.openLeads);
  const opportunityCount = readNumber(metrics.opportunities);
  const pipelineValue = readNumber(metrics.pipelineValue);
  const totalSpent = readNumber(metrics.totalSpent);
  if (
    totalBookings === null || completedBookings === null || cancelledBookings === null ||
    openLeads === null || opportunityCount === null || pipelineValue === null ||
    totalSpent === null
  ) {
    return null;
  }
  return {
    id,
    customerCode,
    fullName,
    initials,
    preferredName: readNullableText(value.preferredName),
    profileImageUrl: readNullableText(value.profileImageUrl),
    primaryPhone,
    secondaryPhone: readNullableText(value.secondaryPhone),
    whatsAppNumber: readNullableText(value.whatsAppNumber),
    email: readNullableText(value.email),
    gender,
    dateOfBirth: readNullableText(value.dateOfBirth),
    addressLine1: readNullableText(value.addressLine1),
    addressLine2: readNullableText(value.addressLine2),
    city: readNullableText(value.city),
    stateProvince: readNullableText(value.stateProvince),
    postalCode: readNullableText(value.postalCode),
    country,
    organizationName: readNullableText(value.organizationName),
    occupation: readNullableText(value.occupation),
    customerType,
    customerSource,
    preferredContactMethod,
    isMember,
    membershipStatus,
    membershipNumber: readNullableText(value.membershipNumber),
    membershipStartDate: readNullableText(value.membershipStartDate),
    membershipExpiryDate: readNullableText(value.membershipExpiryDate),
    loyaltyPoints,
    outstandingBalance,
    creditLimit: readNullableNumber(value.creditLimit),
    currencySymbol,
    isBlacklisted,
    blacklistReason: readNullableText(value.blacklistReason),
    internalNotes: readNullableText(value.internalNotes),
    customerTags: readNullableText(value.customerTags),
    isActive,
    hasOnlineAccount,
    createdAtUtc,
    lastVisitAtUtc: readNullableText(value.lastVisitAtUtc),
    metrics: {
      totalBookings,
      completedBookings,
      cancelledBookings,
      openLeads,
      opportunities: opportunityCount,
      pipelineValue,
      totalSpent,
    },
    recentBookings,
    opportunities,
    leads,
  };
}

function parseInquiryListItem(entry: JsonObject): CrmInquiryListItem | null {
  const id = readNumber(entry.id);
  const leadNumber = readText(entry.leadNumber);
  const customerName = readText(entry.customerName);
  const status = readText(entry.status);
  const priority = readText(entry.priority);
  const createdAtUtc = readText(entry.createdAtUtc);
  const daysOpen = readNumber(entry.daysOpen);
  if (id === null || !leadNumber || !customerName || !status || !priority || !createdAtUtc || daysOpen === null) {
    return null;
  }
  return {
    id,
    leadNumber,
    customerName,
    email: readNullableText(entry.email),
    phone: readNullableText(entry.phone),
    inquirySubject: readNullableText(entry.inquirySubject),
    status,
    priority,
    publicReferenceNumber: readNullableText(entry.publicReferenceNumber),
    submittedBy: readNullableText(entry.submittedBy),
    createdAtUtc,
    daysOpen,
  };
}

function parseInquiryPage(value: unknown): CrmInquiryPage | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const meta = parsePageMeta(value);
  const items = parseList(value.items, parseInquiryListItem);
  if (!meta || !items) {
    return null;
  }
  return { ...meta, items };
}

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
      'You are not signed in. Please sign out and sign in again to load CRM data.',
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CRM_TIMEOUT_MS);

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
        `CRM data took more than ${CRM_TIMEOUT_MS / 1000} seconds to load. Check the backend and your connection, then try again.`,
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

export async function fetchCrmOverview(): Promise<CrmOverview> {
  return request(`${CRM_BASE_PATH}/overview`, parseOverview, 'CRM data could not be loaded. Please try again.');
}

export async function fetchCrmLeads(params: {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<CrmLeadPage> {
  const query = buildQuery({
    search: params.search,
    status: params.status,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(`${CRM_BASE_PATH}/leads${query}`, parseLeadPage, 'Leads could not be loaded. Please try again.');
}

export async function fetchCrmLead(id: number): Promise<CrmLeadDetail> {
  return request(`${CRM_BASE_PATH}/leads/${id}`, parseLeadDetail, 'That lead could not be loaded. Please try again.');
}

export async function fetchCrmOpportunities(params: {
  search?: string;
  stage?: string;
  page?: number;
  pageSize?: number;
}): Promise<CrmOpportunityPage> {
  const query = buildQuery({
    search: params.search,
    stage: params.stage,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${CRM_BASE_PATH}/opportunities${query}`,
    parseOpportunityPage,
    'Opportunities could not be loaded. Please try again.',
  );
}

export async function fetchCrmOpportunity(id: number): Promise<CrmOpportunityDetail> {
  return request(
    `${CRM_BASE_PATH}/opportunities/${id}`,
    parseOpportunityDetail,
    'That opportunity could not be loaded. Please try again.',
  );
}

export async function fetchCrmFollowUps(): Promise<CrmFollowUpGroups> {
  return request(
    `${CRM_BASE_PATH}/followups`,
    parseFollowUpGroups,
    'Follow-ups could not be loaded. Please try again.',
  );
}

export async function fetchCrmFollowUp(
  recordType: string,
  activityId: number,
): Promise<CrmFollowUpDetail> {
  return request(
    `${CRM_BASE_PATH}/followups/${encodeURIComponent(recordType)}/${activityId}`,
    parseFollowUpDetail,
    'That follow-up could not be loaded. Please try again.',
  );
}

export async function fetchCrmCustomers(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<CrmCustomerPage> {
  const query = buildQuery({
    search: params.search,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${CRM_BASE_PATH}/customers${query}`,
    parseCustomerPage,
    'Customers could not be loaded. Please try again.',
  );
}

export async function fetchCrmCustomer(id: number): Promise<CrmCustomerDetail> {
  return request(
    `${CRM_BASE_PATH}/customers/${id}`,
    parseCustomerDetail,
    'That customer could not be loaded. Please try again.',
  );
}

export async function fetchCrmInquiries(params: {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<CrmInquiryPage> {
  const query = buildQuery({
    search: params.search,
    status: params.status,
    page: params.page,
    pageSize: params.pageSize,
  });
  return request(
    `${CRM_BASE_PATH}/inquiries${query}`,
    parseInquiryPage,
    'Website inquiries could not be loaded. Please try again.',
  );
}
