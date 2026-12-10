import type {
  AiChannel,
  AiGeneratedRule,
  AlertChannel,
  AlertLog,
  AlertSubscription,
  AuthUser,
  DashboardData,
  LoginAuditLog,
  SyncLog,
  SyncSource,
  TimeRange,
  VendorSummary,
  VulnFilterState,
  VulnerabilityDetail,
  VulnerabilityItem,
} from './types';

const TOKEN_STORAGE_KEY = 'vulnhub_auth_token';

export function getStoredToken(): string {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
  else localStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) msg = errBody.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json();
}

export function fetchDashboard(range: TimeRange): Promise<DashboardData> {
  return fetchJson<DashboardData>(`/api/dashboard?range=${encodeURIComponent(range)}`);
}

export interface VulnListSummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  kev: number;
  exploitable: number;
}

export function fetchVulnerabilities(filters: VulnFilterState): Promise<{
  total: number;
  summary?: VulnListSummary;
  page: number;
  pageSize: number;
  totalPages: number;
  items: VulnerabilityItem[];
}> {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.severity) params.set('severity', filters.severity);
  if (filters.is_kev) params.set('is_kev', '1');
  if (filters.has_public_exploit) params.set('has_public_exploit', '1');
  if (filters.is_remotely_exploitable) params.set('is_remotely_exploitable', '1');
  if (filters.is_solvable) params.set('is_solvable', '1');
  if (filters.poc_source) params.set('poc_source', filters.poc_source);
  if (filters.ecosystem) params.set('ecosystem', filters.ecosystem);
  if (filters.vendor) params.set('vendor', filters.vendor);
  if (filters.cvss_min) params.set('cvss_min', filters.cvss_min);
  if (filters.venn_region) params.set('venn_region', filters.venn_region);
  if (filters.range) params.set('range', filters.range);
  if (filters.date_from) params.set('date_from', filters.date_from);
  if (filters.date_to) params.set('date_to', filters.date_to);
  if (filters.sort) params.set('sort', filters.sort);
  params.set('page', String(filters.page || 1));
  params.set('pageSize', String(filters.pageSize || 15));

  return fetchJson(`/api/vulnerabilities?${params.toString()}`);
}

export function fetchSuggestions(q: string): Promise<{
  cves: Array<{
    cve_id: string;
    avd_id: string;
    title: string;
    severity: string;
    cvss_v3_score: number | null;
    is_kev: number;
    has_public_exploit: number;
  }>;
  vendors: Array<{ vendor: string; count: number }>;
}> {
  return fetchJson(`/api/vulnerabilities/suggest?q=${encodeURIComponent(q)}`);
}

export function fetchVulnerabilityDetail(cveId: string): Promise<VulnerabilityDetail> {
  return fetchJson<VulnerabilityDetail>(`/api/vulnerabilities/${encodeURIComponent(cveId)}`);
}

export interface VendorRiskSummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  kev: number;
}

export function fetchVendors(params?: {
  range?: string;
  date_from?: string;
  date_to?: string;
}): Promise<{
  vendors: VendorSummary[];
  ecosystems: Array<{ ecosystem: string; count: number }>;
  summary?: VendorRiskSummary;
}> {
  const qs = new URLSearchParams();
  if (params?.range) qs.set('range', params.range);
  if (params?.date_from) qs.set('date_from', params.date_from);
  if (params?.date_to) qs.set('date_to', params.date_to);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return fetchJson(`/api/vendors${suffix}`);
}

export function fetchSyncSources(): Promise<{ sources: SyncSource[]; logs: SyncLog[] }> {
  return fetchJson('/api/sync/sources');
}

export function createSyncSource(payload: Partial<SyncSource>): Promise<{ source: SyncSource }> {
  return fetchJson('/api/sync/sources', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateSyncSource(id: string, payload: Partial<SyncSource>): Promise<{ source: SyncSource }> {
  return fetchJson(`/api/sync/sources/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteSyncSource(id: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/sync/sources/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function triggerSyncSource(sourceId = 'all'): Promise<{
  ok: boolean;
  syncedAt: string;
  results: Array<{ id: string; status: string; note?: string; message?: string }>;
  sources: SyncSource[];
  logs: SyncLog[];
}> {
  return fetchJson('/api/sync/trigger', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceId }),
  });
}

// Alerts API
export function fetchAlertsOverview(): Promise<{
  channels: AlertChannel[];
  subscriptions: AlertSubscription[];
  logs: AlertLog[];
}> {
  return fetchJson('/api/alerts/overview');
}

export function createAlertChannel(payload: Partial<AlertChannel>): Promise<{ channel: AlertChannel }> {
  return fetchJson('/api/alerts/channels', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateAlertChannel(id: string, payload: Partial<AlertChannel>): Promise<{ channel: AlertChannel }> {
  return fetchJson(`/api/alerts/channels/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteAlertChannel(id: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/alerts/channels/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function testAlertChannel(id: string): Promise<{ ok: boolean; result: any }> {
  return fetchJson(`/api/alerts/channels/${encodeURIComponent(id)}/test`, { method: 'POST' });
}

export function createAlertSubscription(payload: Partial<AlertSubscription>): Promise<{ subscription: AlertSubscription }> {
  return fetchJson('/api/alerts/subscriptions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateAlertSubscription(id: string, payload: Partial<AlertSubscription>): Promise<{ subscription: AlertSubscription }> {
  return fetchJson(`/api/alerts/subscriptions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteAlertSubscription(id: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/alerts/subscriptions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function dispatchAlertSubscription(id: string): Promise<{ ok: boolean; matchedCount: number; dispatches: any[] }> {
  return fetchJson(`/api/alerts/subscriptions/${encodeURIComponent(id)}/dispatch`, { method: 'POST' });
}

// AI Channels & Rule Generation API
export function fetchAiOverview(): Promise<{ channels: AiChannel[]; rules: AiGeneratedRule[] }> {
  return fetchJson('/api/ai/overview');
}

export function createAiChannel(payload: Partial<AiChannel>): Promise<{ channel: AiChannel }> {
  return fetchJson('/api/ai/channels', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateAiChannel(id: string, payload: Partial<AiChannel>): Promise<{ channel: AiChannel }> {
  return fetchJson(`/api/ai/channels/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteAiChannel(id: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/ai/channels/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export interface AiTestResult {
  ok: boolean;
  httpStatus: number;
  durationMs: number;
  endpoint: string;
  model?: string;
  reply?: string;
  errorCategory?: string;
  rawError?: string;
}

export function testAiChannel(id: string): Promise<AiTestResult> {
  return fetchJson(`/api/ai/channels/${encodeURIComponent(id)}/test`, { method: 'POST' });
}

export function testAiChannelDraft(payload: {
  id?: string | null;
  provider: string;
  base_url: string;
  api_key: string;
  model_name: string;
}): Promise<AiTestResult> {
  return fetchJson('/api/ai/channels/test-draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function generateAiRule(payload: {
  cveId?: string;
  aiChannelId?: string;
  ruleType: string;
  inputPoc?: string;
  forceRegenerate?: boolean;
}): Promise<{ ok: boolean; reused?: boolean; rule: AiGeneratedRule }> {
  return fetchJson('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteAiRule(id: string): Promise<{ ok: boolean }> {
  return fetchJson(`/api/ai/rules/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// Auth & Login Audit API
export function fetchCaptcha(): Promise<{ captchaId: string; svg: string }> {
  return fetchJson('/api/auth/captcha');
}

export function registerAccount(payload: {
  username: string;
  password: string;
  captchaId: string;
  captchaCode: string;
}): Promise<{ ok: boolean; token: string; user: AuthUser }> {
  return fetchJson('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function loginWithPassword(payload: {
  account: string;
  password: string;
  captchaId: string;
  captchaCode: string;
}): Promise<{
  ok: boolean;
  token: string;
  user: AuthUser;
}> {
  return fetchJson('/api/auth/login/password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(): Promise<{ authenticated: boolean; user: AuthUser | null }> {
  return fetchJson('/api/auth/me');
}

export function logoutAccount(): Promise<{ ok: boolean }> {
  return fetchJson('/api/auth/logout', { method: 'POST' });
}

export function fetchLoginAuditLogs(params?: {
  status?: string;
  method?: string;
  q?: string;
}): Promise<{
  logs: LoginAuditLog[];
  stats: {
    today_events: number;
    total_failed: number;
    active_sessions: number;
    total_users: number;
    mfa_users: number;
  };
  users: AuthUser[];
}> {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.method) qs.set('method', params.method);
  if (params?.q) qs.set('q', params.q);
  return fetchJson(`/api/auth/audit-logs?${qs.toString()}`);
}

export interface SystemMetrics {
  cpuPct: number;
  memPct: number;
  memUsedGb: number;
  memTotalGb: number;
  dbSize: string;
  onlineUsers: number;
}

export function fetchSystemMetrics(): Promise<SystemMetrics> {
  return fetchJson('/api/system/metrics');
}
