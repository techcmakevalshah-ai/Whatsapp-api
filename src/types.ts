export type ContactSource = 'sheet' | 'flowlu';
export type ContactLanguage = 'Hindi' | 'Gujarati' | 'English';
export type LanguageFilter = 'all' | ContactLanguage | 'unassigned';

export type Contact = {
  id: string;
  name: string;
  phone: string;
  category: string;
  country?: string;
  language?: ContactLanguage;
  status: 'Active' | 'Inactive';
  source?: ContactSource;
  flowluId?: number;
  categoryId?: number | null;
  email?: string | null;
  description?: string | null;
  address?: string | null;
  ownerId?: number | null;
  sourceUpdatedAt?: string | null;
};

export type FlowluOption = {
  id: number;
  name: string;
  active: boolean;
  pipelineId?: number | null;
  ordering?: number;
  color?: string | null;
};

export type FlowluSalesMeta = {
  pipelines: FlowluOption[];
  stages: FlowluOption[];
  sources: FlowluOption[];
  users: FlowluOption[];
};

export type FlowluLeadContext = {
  accountId: number;
  leadId: number;
  leadName: string;
  pipelineId: number | null;
  stageId: number | null;
  budget: number;
  assigneeId: number | null;
  sourceId: number | null;
  status: 'in_progress' | 'lost' | 'won';
  accountName?: string;
  accountPhone?: string;
  startDate?: string;
  deadline?: string;
  commentCount?: number;
};

export type FlowluLossReason = {
  id: number;
  name: string;
  active: boolean;
};

export type FlowluOpportunity = {
  id: number;
  name: string;
  active: number;
  pipelineId: number | null;
  stageId: number | null;
  sourceId: number | null;
  assigneeId: number | null;
  budget: number;
  description: string;
  startDate: string;
  deadline: string;
  closingDate: string;
  closingStatusId: number | null;
  closingComment: string;
};

export type WhatsAppTemplate = {
  id: string;
  name: string;
  language: string;
  status: string;
  category?: string;
  body: string;
  variables: number;
  headerType?: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'TEXT' | null;
};

export type RecipientStatus = {
  id: string;
  name: string;
  phone: string;
  status: 'Queued' | 'Processing' | 'Sent' | 'Delivered' | 'Read' | 'Failed' | 'Cancelled';
  sentAt?: string | null;
  deliveredAt?: string | null;
  readAt?: string | null;
  error?: string | null;
};

export type CampaignSummary = {
  id: string;
  name: string;
  templateName: string;
  status: string;
  deliveryStatus?: string;
  scheduledAt?: string | null;
  timezone?: string | null;
  canceledAt?: string | null;
  schedulerError?: string | null;
  createdAt: string;
  totalRecipients: number;
  sentCount?: number;
  deliveredCount?: number;
  readCount?: number;
  failedCount?: number;
  queuedCount?: number;
  processingCount?: number;
  cancelledCount?: number;
};

export type ManagedWhatsAppTemplate = {
  id: string;
  providerTemplateId?: string | null;
  name: string;
  language: string;
  category: 'MARKETING' | 'UTILITY' | 'AUTHENTICATION' | string;
  body: string;
  footer?: string | null;
  status: 'DRAFT' | 'APPROVED' | 'SUBMITTED' | 'PENDING' | 'REJECTED' | 'PAUSED' | 'DISABLED' | string;
  variables: number;
  headerType?: 'IMAGE' | 'VIDEO' | null;
  folderId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RecurringCampaignSummary = {
  id: string;
  name: string;
  templateName: string;
  status: 'active' | 'paused' | 'completed' | 'canceled' | string;
  timezone: string;
  startAt: string;
  nextRunAt?: string | null;
  totalDays: number;
  runsCreated: number;
  lastRunAt?: string | null;
  schedulerError?: string | null;
  createdAt: string;
  totalRecipients: number;
};

export type MessageSeriesStep = {
  id?: string;
  dayNumber: number;
  templateName: string;
  templateLanguage: string;
  headerType?: 'IMAGE' | 'VIDEO' | null;
  mediaUrl?: string | null;
  variableValues: Record<string, string>;
  sendTime?: string | null;
};

export type MessageSeries = {
  id: string;
  name: string;
  description?: string | null;
  status: 'READY' | 'INACTIVE' | string;
  createdAt: string;
  updatedAt: string;
  steps: MessageSeriesStep[];
};

export type MessageSeriesScheduleSummary = {
  id: string;
  seriesId: string;
  seriesName: string;
  name: string;
  status: 'active' | 'paused' | 'completed' | 'canceled' | string;
  timezone: string;
  startAt: string;
  nextRunAt?: string | null;
  totalDays: number;
  runsCreated: number;
  lastRunAt?: string | null;
  schedulerError?: string | null;
  createdAt: string;
  totalRecipients: number;
};

export type TemplateFolder = {
  id: string;
  name: string;
  description?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StaffProfile = {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'staff';
  mustSetPassword: boolean;
};

export type StaffUserProfile = StaffProfile & {
  active: boolean;
  revokedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  emailConfirmedAt?: string | null;
  invitedAt?: string | null;
  lastSignInAt?: string | null;
  authStatus: 'invited' | 'registered' | string;
};

export type DashboardDailyPoint = {
  day: string;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
};

export type DashboardRecentCampaign = {
  id: string;
  name: string;
  templateName: string;
  status: string;
  createdAt: string;
  scheduledAt?: string | null;
  totalRecipients: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
};

export type DashboardStats = {
  campaignsTotal: number;
  messagesTotal: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
  scheduled: number;
  activeRecurring: number;
  activeSeries: number;
  daily: DashboardDailyPoint[];
  recentCampaigns: DashboardRecentCampaign[];
};
