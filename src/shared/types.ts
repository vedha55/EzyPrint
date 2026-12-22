export type Currency = 'INR' | 'USD';

export type PrintModule = 'document' | 'passport' | 'resume' | 'id_card';

export type ColorMode = 'bw' | 'color';

export type PaperSize = 'A4' | 'Legal' | 'A3' | '4x6';

export type LayoutMode = '1-up' | '2-up' | '4-up';

export type PaymentMethod = 'upi' | 'razorpay' | 'cashfree' | 'paypal' | 'cash';

export type JobStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_APPROVAL'
  | 'QUEUED'
  | 'PRINTING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type PrinterRole = 'bw_laser' | 'color_inktank' | 'photo_4x6' | 'a3_copier';

export type PlanId = 'trial' | 'monthly' | '6months' | '1year' | 'lifetime';

export interface ShopRates {
  bwSingle: number;
  bwDuplex: number;
  colorSingle: number;
  colorDuplex: number;
  legalSurcharge: number;
  a3Multiplier: number;
  passportPack3: number;
  passportPack6: number;
  passportPack9: number;
  passportPack12: number;
  idCardXerox: number;
  resumePrint: number;
}

export interface PrinterDevice {
  id: string;
  name: string;
  brand: 'HP' | 'Canon' | 'Epson' | 'Brother';
  role: PrinterRole;
  status: 'online' | 'offline' | 'busy' | 'paper_out';
  trayPaper: string;
  pagesPrintedToday: number;
  isDefault: boolean;
}

export interface GatewaySettings {
  upiId: string;
  upiMerchantName: string;
  enableUpi: boolean;
  enableRazorpay: boolean;
  razorpayKeyId: string;
  enableCashfree: boolean;
  cashfreeAppId: string;
  enablePaypal: boolean;
  paypalBusinessEmail: string;
  enableCashCounter: boolean;
  requireManualApprovalForPaid: boolean;
}

export interface NotificationSettings {
  telegramConnected: boolean;
  telegramHandle: string;
  dailyReportTime: string;
  instantPrintAlert: boolean;
  audioChimeEnabled: boolean;
  autoDeletePolicy: 'immediate' | '1m' | '5m';
}

export interface SubscriptionState {
  planId: PlanId;
  status: 'trial' | 'active' | 'expired';
  startedAt: string;
  expiresAt: string | null;
  jobsUsedThisCycle: number;
  jobsLimit: number | null;
}

export interface ShopProfile {
  id: string;
  slug: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  currency: Currency;
  secretKeyMasked: string;
  agentConnected: boolean;
  agentVersion: string;
  agentLastSeen: string;
  rates: ShopRates;
  printers: PrinterDevice[];
  gateways: GatewaySettings;
  notifications: NotificationSettings;
  subscription: SubscriptionState;
  createdAt: string;
}

export interface PublicShopSummary {
  id: string;
  slug: string;
  name: string;
  city: string;
  address: string;
  currency: Currency;
  agentConnected: boolean;
  rates: ShopRates;
  printers: Array<Pick<PrinterDevice, 'id' | 'name' | 'role' | 'status' | 'trayPaper'>>;
  gateways: {
    upiId: string;
    upiMerchantName: string;
    enableUpi: boolean;
    enableRazorpay: boolean;
    enableCashfree: boolean;
    enablePaypal: boolean;
    enableCashCounter: boolean;
  };
  gatewayEnvStatus: {
    razorpayLive: boolean;
    cashfreeLive: boolean;
    paypalLive: boolean;
  };
}

export interface PrintJobConfig {
  module: PrintModule;
  colorMode: ColorMode;
  duplex: boolean;
  copies: number;
  pageRange: string;
  totalSourcePages: number;
  paperSize: PaperSize;
  layout: LayoutMode;
  passportPack?: 3 | 6 | 9 | 12;
  passportBg?: string;
  passportCutLines?: boolean;
  resumeTemplate?: string;
  idFilter?: string;
}

export interface PrintJob {
  id: string;
  token: string;
  shopId: string;
  customerName: string;
  fileName: string;
  fileSizeBytes: number;
  module: PrintModule;
  config: PrintJobConfig;
  selectedPagesCount: number;
  effectiveSheets: number;
  totalAmount: number;
  currency: Currency;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'pending' | 'cash_due' | 'failed';
  paymentRef: string;
  status: JobStatus;
  assignedPrinterId: string;
  assignedPrinterName: string;
  progressPercent: number;
  fileDeletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  errorMessage?: string;
}

export interface PaymentEventLog {
  id: string;
  shopId: string;
  jobId: string | null;
  gateway: PaymentMethod;
  eventType: string;
  amount: number;
  currency: Currency;
  status: 'verified' | 'sandbox' | 'failed';
  reference: string;
  signatureValid: boolean;
  createdAt: string;
}

export interface PricingPlan {
  id: PlanId;
  name: string;
  tagline: string;
  badge?: string;
  durationLabel: string;
  priceINR: number;
  originalINR?: number;
  priceUSD: number;
  originalUSD?: number;
  jobsLimit: number | null;
  devicesLabel: string;
  features: string[];
  footnote: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    shopId: string;
  };
}

export interface InvoiceRecord {
  id: string;
  shopId: string;
  planId: PlanId;
  planName: string;
  amount: number;
  currency: Currency;
  gateway: PaymentMethod;
  reference: string;
  status: 'paid' | 'sandbox';
  createdAt: string;
}
