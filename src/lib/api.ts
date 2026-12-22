import type {
  AuthSession,
  Currency,
  InvoiceRecord,
  PaymentEventLog,
  PaymentMethod,
  PlanId,
  PrintJob,
  PrintJobConfig,
  PrinterDevice,
  PublicShopSummary,
  ShopProfile,
  ShopRates,
} from '../shared/types';

async function requestJson<T>(url: string, init?: RequestInit, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export interface NetworkStats {
  connectedShops: number;
  pagesPrinted: number;
  avgSpeedSec: number;
  uptimePct: number;
  platformCommissionPct: number;
  gatewayEnvStatus: {
    razorpayLive: boolean;
    cashfreeLive: boolean;
    paypalLive: boolean;
  };
}

export interface VendorOverview {
  shop: ShopProfile;
  jobs: PrintJob[];
  paymentLogs: PaymentEventLog[];
  invoices: InvoiceRecord[];
  gatewayEnvStatus: {
    razorpayLive: boolean;
    cashfreeLive: boolean;
    paypalLive: boolean;
  };
  metrics: {
    todayRevenue: number;
    totalSheetsPrinted: number;
    pendingApprovals: number;
    avgSpoolSpeedSec: number;
    platformCommission: number;
  };
}

export const api = {
  getPublicStats: () => requestJson<NetworkStats>('/api/public/stats'),

  getPublicShop: (shopSlug?: string) =>
    requestJson<{ shop: PublicShopSummary }>(
      shopSlug ? `/api/public/shop?shop=${encodeURIComponent(shopSlug)}` : '/api/public/shop'
    ),

  submitContact: (payload: { name: string; email: string; message: string }) =>
    requestJson<{ ok: boolean }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: {
    ownerName: string;
    phone: string;
    email: string;
    password: string;
    shopName: string;
    city: string;
    address: string;
    currency: Currency;
    planId: PlanId;
  }) =>
    requestJson<AuthSession & { shop: ShopProfile; initialSecretKey: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    requestJson<AuthSession & { shop: ShopProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoLogin: () =>
    requestJson<AuthSession & { shop: ShopProfile }>('/api/auth/demo', {
      method: 'POST',
    }),

  logout: (token: string | null) =>
    requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token),

  createJob: (payload: {
    shopId: string;
    customerName: string;
    fileName: string;
    fileSizeBytes: number;
    config: PrintJobConfig;
    paymentMethod: PaymentMethod;
  }) =>
    requestJson<{
      job: PrintJob;
      gatewayEnvStatus: NetworkStats['gatewayEnvStatus'];
    }>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getJob: (jobId: string) => requestJson<{ job: PrintJob }>(`/api/jobs/${encodeURIComponent(jobId)}`),

  createPaymentOrder: (payload: { jobId: string; gateway: PaymentMethod }) =>
    requestJson<{
      orderId: string;
      gateway: PaymentMethod;
      mode: 'live' | 'sandbox';
      amount: number;
      amountSubunits: number;
      currency: Currency;
      keyId: string | null;
      merchantName: string;
      upiId: string;
    }>('/api/payments/create-order', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyPayment: (payload: {
    jobId: string;
    gateway: PaymentMethod;
    orderId: string;
    reference: string;
    signature?: string;
  }) =>
    requestJson<{ ok: boolean; job: PrintJob; eventLog: PaymentEventLog }>('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  triggerTestWebhook: (gateway: PaymentMethod, payload: { shopId: string; amount: number; currency: Currency; event: string }) =>
    requestJson<{ received: boolean; eventLog: PaymentEventLog }>(`/api/webhooks/${gateway}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getVendorOverview: (token: string) => requestJson<VendorOverview>('/api/vendor/overview', undefined, token),

  jobAction: (token: string, jobId: string, action: 'approve' | 'retry' | 'cancel' | 'purge_file') =>
    requestJson<{ ok: boolean; job: PrintJob }>(
      `/api/vendor/jobs/${encodeURIComponent(jobId)}/action`,
      { method: 'POST', body: JSON.stringify({ action }) },
      token
    ),

  updateRates: (token: string, rates: ShopRates, currency: Currency) =>
    requestJson<{ ok: boolean; shop: ShopProfile }>(
      '/api/vendor/rates',
      { method: 'PUT', body: JSON.stringify({ rates, currency }) },
      token
    ),

  updateGateways: (token: string, gateways: ShopProfile['gateways']) =>
    requestJson<{ ok: boolean; shop: ShopProfile }>(
      '/api/vendor/gateways',
      { method: 'PUT', body: JSON.stringify({ gateways }) },
      token
    ),

  updateNotifications: (token: string, notifications: ShopProfile['notifications']) =>
    requestJson<{ ok: boolean; shop: ShopProfile }>(
      '/api/vendor/notifications',
      { method: 'PUT', body: JSON.stringify({ notifications }) },
      token
    ),

  updatePrinter: (token: string, printerId: string, patch: Partial<PrinterDevice>) =>
    requestJson<{ ok: boolean; shop: ShopProfile }>(
      `/api/vendor/printers/${encodeURIComponent(printerId)}`,
      { method: 'PUT', body: JSON.stringify(patch) },
      token
    ),

  addPrinter: (token: string, payload: { name: string; brand: PrinterDevice['brand']; role: PrinterDevice['role']; trayPaper: string }) =>
    requestJson<{ ok: boolean; shop: ShopProfile; printer: PrinterDevice }>(
      '/api/vendor/printers',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  rotateSecretKey: (token: string) =>
    requestJson<{ ok: boolean; newSecretKey: string; secretKeyMasked: string }>(
      '/api/vendor/rotate-key',
      { method: 'POST' },
      token
    ),

  upgradeSubscription: (token: string, planId: PlanId, gateway: PaymentMethod) =>
    requestJson<{ ok: boolean; shop: ShopProfile; invoice: InvoiceRecord }>(
      '/api/vendor/subscription/upgrade',
      { method: 'POST', body: JSON.stringify({ planId, gateway }) },
      token
    ),
};
