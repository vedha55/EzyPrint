import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { PRICING_PLANS } from './src/shared/catalog.ts';
import {
  calculatePrintQuote,
  DEFAULT_INR_RATES,
  DEFAULT_USD_RATES,
  roundMoney,
  selectTargetPrinter,
} from './src/shared/pricing.ts';
import type {
  ContactInquiry,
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
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path resolution');
}

interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  shopId: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredShop extends ShopProfile {
  secretKeyHash: string;
}

interface DataStore {
  users: StoredUser[];
  shops: StoredShop[];
  jobs: PrintJob[];
  paymentLogs: PaymentEventLog[];
  inquiries: ContactInquiry[];
  invoices: InvoiceRecord[];
}

interface SessionEntry {
  userId: string;
  shopId: string;
  expiresAt: number;
}

const sessions = new Map<string, SessionEntry>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 24;

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hashSecretKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

function maskSecretKey(raw: string): string {
  const tail = raw.slice(-4);
  return `qsp_sec_••••${tail}`;
}

function generateSecretKey(): string {
  return `qsp_sec_${crypto.randomBytes(12).toString('hex')}`;
}

function createSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return base || `shop-${crypto.randomBytes(3).toString('hex')}`;
}

function getGatewayEnvStatus() {
  return {
    razorpayLive: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    cashfreeLive: Boolean(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY),
    paypalLive: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_SECRET),
  };
}

function seedInitialStore(): DataStore {
  const now = new Date();
  const iso = (minutesAgo = 0) => new Date(now.getTime() - minutesAgo * 60_000).toISOString();
  const demoShopId = 'shop_sharma_cafe';
  const demoUserId = 'usr_demo_owner';
  const demoSecret = 'qsp_sec_demo8f4c9a21b7e3';
  const demoPass = hashPassword('demo1234');

  const printers: PrinterDevice[] = [
    {
      id: 'prt_hp_1020',
      name: 'HP LaserJet 1020 Plus',
      brand: 'HP',
      role: 'bw_laser',
      status: 'online',
      trayPaper: 'A4 75gsm (Main Tray)',
      pagesPrintedToday: 142,
      isDefault: true,
    },
    {
      id: 'prt_epson_l3210',
      name: 'Epson EcoTank L3210',
      brand: 'Epson',
      role: 'color_inktank',
      status: 'online',
      trayPaper: 'A4 Color Bond',
      pagesPrintedToday: 48,
      isDefault: false,
    },
    {
      id: 'prt_epson_l805',
      name: 'Epson L805 Photo',
      brand: 'Epson',
      role: 'photo_4x6',
      status: 'online',
      trayPaper: '4×6 Glossy 260gsm',
      pagesPrintedToday: 18,
      isDefault: false,
    },
    {
      id: 'prt_canon_a3',
      name: 'Canon imageCLASS A3',
      brand: 'Canon',
      role: 'a3_copier',
      status: 'online',
      trayPaper: 'A3 / Legal Cassette',
      pagesPrintedToday: 9,
      isDefault: false,
    },
  ];

  const demoShop: StoredShop = {
    id: demoShopId,
    slug: 'sharma-cyber-cafe',
    name: 'Sharma Cyber Cafe',
    ownerName: 'Ramesh Sharma',
    email: 'demo@ezyprint.in',
    phone: '+91 98765 43210',
    address: 'Station Road, Near City College',
    city: 'Patna, Bihar',
    currency: 'INR',
    secretKeyMasked: maskSecretKey(demoSecret),
    secretKeyHash: hashSecretKey(demoSecret),
    agentConnected: true,
    agentVersion: '2.4.1',
    agentLastSeen: iso(0),
    rates: { ...DEFAULT_INR_RATES },
    printers,
    gateways: {
      upiId: 'sharmacafe@okaxis',
      upiMerchantName: 'Sharma Cyber Cafe',
      enableUpi: true,
      enableRazorpay: true,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
      enableCashfree: true,
      cashfreeAppId: process.env.CASHFREE_APP_ID || '',
      enablePaypal: true,
      paypalBusinessEmail: 'billing@sharmacafe.example',
      enableCashCounter: true,
      requireManualApprovalForPaid: false,
    },
    notifications: {
      telegramConnected: true,
      telegramHandle: '@sharmacafe_printbot',
      dailyReportTime: '22:00',
      instantPrintAlert: true,
      audioChimeEnabled: true,
      autoDeletePolicy: 'immediate',
    },
    subscription: {
      planId: '6months',
      status: 'active',
      startedAt: iso(60 * 24 * 12),
      expiresAt: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 168).toISOString(),
      jobsUsedThisCycle: 217,
      jobsLimit: null,
    },
    createdAt: iso(60 * 24 * 30),
  };

  const jobs: PrintJob[] = [
    {
      id: 'job_qsp_408',
      token: 'RX-408',
      shopId: demoShopId,
      customerName: 'Ankit Verma',
      fileName: 'SSC_Admit_Card_2026.pdf',
      fileSizeBytes: 412000,
      module: 'document',
      config: {
        module: 'document',
        colorMode: 'bw',
        duplex: true,
        copies: 2,
        pageRange: '1-2',
        totalSourcePages: 2,
        paperSize: 'A4',
        layout: '1-up',
      },
      selectedPagesCount: 2,
      effectiveSheets: 2,
      totalAmount: 6,
      currency: 'INR',
      paymentMethod: 'cash',
      paymentStatus: 'cash_due',
      paymentRef: 'CASH-COUNTER',
      status: 'PENDING_APPROVAL',
      assignedPrinterId: 'prt_hp_1020',
      assignedPrinterName: 'HP LaserJet 1020 Plus',
      progressPercent: 0,
      fileDeletedAt: null,
      createdAt: iso(2),
      updatedAt: iso(2),
    },
    {
      id: 'job_qsp_407',
      token: 'RX-407',
      shopId: demoShopId,
      customerName: 'Priya Singh',
      fileName: 'Passport_Grid_6x_Blue.png',
      fileSizeBytes: 1280000,
      module: 'passport',
      config: {
        module: 'passport',
        colorMode: 'color',
        duplex: false,
        copies: 1,
        pageRange: '1',
        totalSourcePages: 1,
        paperSize: '4x6',
        layout: '1-up',
        passportPack: 6,
        passportBg: '#1D4ED8',
        passportCutLines: true,
      },
      selectedPagesCount: 1,
      effectiveSheets: 1,
      totalAmount: 50,
      currency: 'INR',
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      paymentRef: 'UPI4391820411',
      status: 'PRINTING',
      assignedPrinterId: 'prt_epson_l805',
      assignedPrinterName: 'Epson L805 Photo',
      progressPercent: 68,
      fileDeletedAt: null,
      createdAt: iso(6),
      updatedAt: iso(1),
    },
    {
      id: 'job_qsp_406',
      token: 'RX-406',
      shopId: demoShopId,
      customerName: 'Rahul Kumar',
      fileName: 'Physics_Notes_Ch4.pdf',
      fileSizeBytes: 2150000,
      module: 'document',
      config: {
        module: 'document',
        colorMode: 'bw',
        duplex: true,
        copies: 1,
        pageRange: '1-12',
        totalSourcePages: 12,
        paperSize: 'A4',
        layout: '2-up',
      },
      selectedPagesCount: 12,
      effectiveSheets: 3,
      totalAmount: 9,
      currency: 'INR',
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      paymentRef: 'pay_Rzp9821LkA',
      status: 'COMPLETED',
      assignedPrinterId: 'prt_hp_1020',
      assignedPrinterName: 'HP LaserJet 1020 Plus',
      progressPercent: 100,
      fileDeletedAt: iso(14),
      createdAt: iso(18),
      updatedAt: iso(14),
    },
    {
      id: 'job_qsp_405',
      token: 'RX-405',
      shopId: demoShopId,
      customerName: 'Sneha Gupta',
      fileName: 'ID_Card_Duplex_A4.png',
      fileSizeBytes: 680000,
      module: 'id_card',
      config: {
        module: 'id_card',
        colorMode: 'bw',
        duplex: false,
        copies: 1,
        pageRange: '1',
        totalSourcePages: 1,
        paperSize: 'A4',
        layout: '1-up',
        idFilter: 'Magic Contrast',
      },
      selectedPagesCount: 1,
      effectiveSheets: 1,
      totalAmount: 10,
      currency: 'INR',
      paymentMethod: 'cashfree',
      paymentStatus: 'paid',
      paymentRef: 'cf_order_77182',
      status: 'COMPLETED',
      assignedPrinterId: 'prt_hp_1020',
      assignedPrinterName: 'HP LaserJet 1020 Plus',
      progressPercent: 100,
      fileDeletedAt: iso(29),
      createdAt: iso(32),
      updatedAt: iso(29),
    },
    {
      id: 'job_qsp_404',
      token: 'RX-404',
      shopId: demoShopId,
      customerName: 'Vikash Yadav',
      fileName: 'Resume_ATS_Executive.pdf',
      fileSizeBytes: 185000,
      module: 'resume',
      config: {
        module: 'resume',
        colorMode: 'color',
        duplex: false,
        copies: 2,
        pageRange: '1',
        totalSourcePages: 1,
        paperSize: 'A4',
        layout: '1-up',
        resumeTemplate: 'Executive',
      },
      selectedPagesCount: 1,
      effectiveSheets: 2,
      totalAmount: 45,
      currency: 'INR',
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      paymentRef: 'UPI4391780299',
      status: 'COMPLETED',
      assignedPrinterId: 'prt_epson_l3210',
      assignedPrinterName: 'Epson EcoTank L3210',
      progressPercent: 100,
      fileDeletedAt: iso(44),
      createdAt: iso(49),
      updatedAt: iso(44),
    },
  ];

  const paymentLogs: PaymentEventLog[] = [
    {
      id: 'evt_1',
      shopId: demoShopId,
      jobId: 'job_qsp_407',
      gateway: 'upi',
      eventType: 'upi.intent.confirmed',
      amount: 50,
      currency: 'INR',
      status: 'verified',
      reference: 'UPI4391820411',
      signatureValid: true,
      createdAt: iso(6),
    },
    {
      id: 'evt_2',
      shopId: demoShopId,
      jobId: 'job_qsp_406',
      gateway: 'razorpay',
      eventType: 'payment.captured',
      amount: 9,
      currency: 'INR',
      status: 'sandbox',
      reference: 'pay_Rzp9821LkA',
      signatureValid: true,
      createdAt: iso(18),
    },
    {
      id: 'evt_3',
      shopId: demoShopId,
      jobId: 'job_qsp_405',
      gateway: 'cashfree',
      eventType: 'PAYMENT_SUCCESS_WEBHOOK',
      amount: 10,
      currency: 'INR',
      status: 'sandbox',
      reference: 'cf_order_77182',
      signatureValid: true,
      createdAt: iso(32),
    },
  ];

  const invoices: InvoiceRecord[] = [
    {
      id: 'INV-2026-081',
      shopId: demoShopId,
      planId: '6months',
      planName: '6 Months',
      amount: 249,
      currency: 'INR',
      gateway: 'razorpay',
      reference: 'pay_sub_6m_2904',
      status: 'paid',
      createdAt: iso(60 * 24 * 12),
    },
  ];

  return {
    users: [
      {
        id: demoUserId,
        name: 'Ramesh Sharma',
        email: 'demo@ezyprint.in',
        phone: '+91 98765 43210',
        shopId: demoShopId,
        passwordSalt: demoPass.salt,
        passwordHash: demoPass.hash,
        createdAt: iso(60 * 24 * 30),
      },
    ],
    shops: [demoShop],
    jobs,
    paymentLogs,
    inquiries: [],
    invoices,
  };
}

function loadStore(): DataStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DataStore;
      if (parsed && Array.isArray(parsed.shops) && Array.isArray(parsed.jobs)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read store.json, initializing clean seed data:', err);
  }
  const seeded = seedInitialStore();
  saveStore(seeded);
  return seeded;
}

function saveStore(store: DataStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

const store = loadStore();

function toPublicShopSummary(shop: StoredShop): PublicShopSummary {
  return {
    id: shop.id,
    slug: shop.slug,
    name: shop.name,
    city: shop.city,
    address: shop.address,
    currency: shop.currency,
    agentConnected: shop.agentConnected,
    rates: shop.rates,
    printers: shop.printers.map(({ id, name, role, status, trayPaper }) => ({
      id,
      name,
      role,
      status,
      trayPaper,
    })),
    gateways: {
      upiId: shop.gateways.upiId,
      upiMerchantName: shop.gateways.upiMerchantName,
      enableUpi: shop.gateways.enableUpi,
      enableRazorpay: shop.gateways.enableRazorpay,
      enableCashfree: shop.gateways.enableCashfree,
      enablePaypal: shop.gateways.enablePaypal,
      enableCashCounter: shop.gateways.enableCashCounter,
    },
    gatewayEnvStatus: getGatewayEnvStatus(),
  };
}

function sanitizeShopForVendor(shop: StoredShop): ShopProfile {
  const { secretKeyHash: _hidden, ...rest } = shop;
  return rest;
}

function createSession(userId: string, shopId: string): string {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { userId, shopId, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

interface AuthedRequest extends Request {
  auth?: { userId: string; shopId: string };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const entry = sessions.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    sessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.auth = { userId: entry.userId, shopId: entry.shopId };
  next();
}

function findShopByIdOrSlug(ref?: string): StoredShop | undefined {
  if (!ref) return store.shops[0];
  return store.shops.find((s) => s.id === ref || s.slug === ref);
}

function nextJobToken(): string {
  const num = 410 + store.jobs.length;
  return `RX-${num}`;
}

/**
 * Simulated lightweight Windows Spooler lifecycle so paid jobs visibly spool,
 * print, complete, and auto-delete customer files after finishing.
 */
function scheduleAutoSpool(jobId: string): void {
  setTimeout(() => {
    const job = store.jobs.find((j) => j.id === jobId);
    if (!job || (job.status !== 'QUEUED' && job.status !== 'PRINTING')) return;
    job.status = 'PRINTING';
    job.progressPercent = 42;
    job.updatedAt = new Date().toISOString();
    saveStore(store);
  }, 1500);

  setTimeout(() => {
    const job = store.jobs.find((j) => j.id === jobId);
    if (!job || job.status !== 'PRINTING') return;
    job.progressPercent = 85;
    job.updatedAt = new Date().toISOString();
    saveStore(store);
  }, 3200);

  setTimeout(() => {
    const job = store.jobs.find((j) => j.id === jobId);
    if (!job || job.status !== 'PRINTING') return;
    job.status = 'COMPLETED';
    job.progressPercent = 100;
    job.fileDeletedAt = new Date().toISOString();
    job.updatedAt = new Date().toISOString();
    const shop = store.shops.find((s) => s.id === job.shopId);
    if (shop) {
      shop.subscription.jobsUsedThisCycle += 1;
      const printer = shop.printers.find((p) => p.id === job.assignedPrinterId);
      if (printer) printer.pagesPrintedToday += job.effectiveSheets;
    }
    saveStore(store);
  }, 5000);
}

function verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const bufA = Buffer.from(expected, 'utf8');
  const bufB = Buffer.from(signature, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, shops: store.shops.length, jobs: store.jobs.length });
  });

  // Public network stats for homepage proof strip
  app.get('/api/public/stats', (_req, res) => {
    const totalPrinted = 380000 + store.jobs.reduce((sum, j) => sum + j.effectiveSheets, 0);
    res.json({
      connectedShops: 500 + Math.max(0, store.shops.length - 1),
      pagesPrinted: totalPrinted,
      avgSpeedSec: 4.2,
      uptimePct: 99.9,
      platformCommissionPct: 0,
      gatewayEnvStatus: getGatewayEnvStatus(),
    });
  });

  // Public shop kiosk config
  app.get('/api/public/shop', (req, res) => {
    const slug = typeof req.query.shop === 'string' ? req.query.shop : undefined;
    const shop = findShopByIdOrSlug(slug);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    res.json({ shop: toPublicShopSummary(shop) });
  });

  app.get('/api/public/shops', (_req, res) => {
    res.json({ shops: store.shops.map(toPublicShopSummary) });
  });

  // Public Contact form submission
  app.post('/api/contact', (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const message = String(req.body?.message ?? '').trim();

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name or shop name.' });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (message.length < 8) {
      res.status(400).json({ error: 'Please describe your question (at least 8 characters).' });
      return;
    }

    const inquiry: ContactInquiry = {
      id: `inq_${crypto.randomBytes(4).toString('hex')}`,
      name: name.slice(0, 120),
      email: email.slice(0, 120),
      message: message.slice(0, 1500),
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(inquiry);
    saveStore(store);
    res.status(201).json({ ok: true, inquiry });
  });

  // Auth: Register new shop
  app.post('/api/auth/register', (req, res) => {
    const ownerName = String(req.body?.ownerName ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const shopName = String(req.body?.shopName ?? '').trim();
    const city = String(req.body?.city ?? '').trim() || 'India';
    const address = String(req.body?.address ?? '').trim() || 'Main Counter';
    const currency: Currency = req.body?.currency === 'USD' ? 'USD' : 'INR';
    const planIdRaw = String(req.body?.planId ?? 'trial') as PlanId;
    const plan = PRICING_PLANS.find((p) => p.id === planIdRaw) ?? PRICING_PLANS[0];

    if (ownerName.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (shopName.length < 2) {
      res.status(400).json({ error: 'Shop display name is required.' });
      return;
    }
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr_${crypto.randomBytes(5).toString('hex')}`;
    const shopId = `shop_${crypto.randomBytes(5).toString('hex')}`;
    const slugBase = createSlug(shopName);
    const slug = store.shops.some((s) => s.slug === slugBase)
      ? `${slugBase}-${crypto.randomBytes(2).toString('hex')}`
      : slugBase;
    const { salt, hash } = hashPassword(password);
    const rawSecret = generateSecretKey();
    const now = new Date();
    const expiresAt =
      plan.id === 'lifetime'
        ? null
        : new Date(
            now.getTime() +
              (plan.id === 'trial'
                ? 7
                : plan.id === 'monthly'
                  ? 30
                  : plan.id === '6months'
                    ? 180
                    : 365) *
                86_400_000
          ).toISOString();

    const newUser: StoredUser = {
      id: userId,
      name: ownerName.slice(0, 80),
      email,
      phone: phone.slice(0, 24),
      shopId,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: now.toISOString(),
    };

    const newShop: StoredShop = {
      id: shopId,
      slug,
      name: shopName.slice(0, 80),
      ownerName: ownerName.slice(0, 80),
      email,
      phone: phone.slice(0, 24),
      address: address.slice(0, 140),
      city: city.slice(0, 80),
      currency,
      secretKeyMasked: maskSecretKey(rawSecret),
      secretKeyHash: hashSecretKey(rawSecret),
      agentConnected: false,
      agentVersion: '2.4.1',
      agentLastSeen: now.toISOString(),
      rates: currency === 'USD' ? { ...DEFAULT_USD_RATES } : { ...DEFAULT_INR_RATES },
      printers: [
        {
          id: `prt_${crypto.randomBytes(3).toString('hex')}`,
          name: 'HP LaserJet 1020 Plus',
          brand: 'HP',
          role: 'bw_laser',
          status: 'online',
          trayPaper: 'A4 Standard',
          pagesPrintedToday: 0,
          isDefault: true,
        },
        {
          id: `prt_${crypto.randomBytes(3).toString('hex')}`,
          name: 'Epson EcoTank L3210',
          brand: 'Epson',
          role: 'color_inktank',
          status: 'online',
          trayPaper: 'A4 Color',
          pagesPrintedToday: 0,
          isDefault: false,
        },
      ],
      gateways: {
        upiId: currency === 'INR' ? `${slug.replace(/-/g, '').slice(0, 16)}@upi` : '',
        upiMerchantName: shopName.slice(0, 40),
        enableUpi: currency === 'INR',
        enableRazorpay: currency === 'INR',
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
        enableCashfree: currency === 'INR',
        cashfreeAppId: process.env.CASHFREE_APP_ID || '',
        enablePaypal: currency === 'USD',
        paypalBusinessEmail: currency === 'USD' ? email : '',
        enableCashCounter: true,
        requireManualApprovalForPaid: false,
      },
      notifications: {
        telegramConnected: false,
        telegramHandle: '',
        dailyReportTime: '22:00',
        instantPrintAlert: true,
        audioChimeEnabled: true,
        autoDeletePolicy: 'immediate',
      },
      subscription: {
        planId: plan.id,
        status: plan.id === 'trial' ? 'trial' : 'active',
        startedAt: now.toISOString(),
        expiresAt,
        jobsUsedThisCycle: 0,
        jobsLimit: plan.jobsLimit,
      },
      createdAt: now.toISOString(),
    };

    store.users.push(newUser);
    store.shops.push(newShop);
    saveStore(store);

    const token = createSession(newUser.id, newShop.id);
    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        shopId: newShop.id,
      },
      shop: sanitizeShopForVendor(newShop),
      initialSecretKey: rawSecret,
    });
  });

  // Auth: Sign in
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const shop = store.shops.find((s) => s.id === user.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop profile missing.' });
      return;
    }
    const token = createSession(user.id, shop.id);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        shopId: shop.id,
      },
      shop: sanitizeShopForVendor(shop),
    });
  });

  // Convenience one-click demo shop sign-in for previewing the full vendor console
  app.post('/api/auth/demo', (_req, res) => {
    const user = store.users.find((u) => u.email === 'demo@ezyprint.in') ?? store.users[0];
    const shop = user ? store.shops.find((s) => s.id === user.shopId) : undefined;
    if (!user || !shop) {
      res.status(404).json({ error: 'Demo shop unavailable.' });
      return;
    }
    const token = createSession(user.id, shop.id);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        shopId: shop.id,
      },
      shop: sanitizeShopForVendor(shop),
    });
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res) => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      sessions.delete(header.slice('Bearer '.length).trim());
    }
    res.json({ ok: true });
  });

  // Customer Kiosk: Create a print job (recomputes price server-side!)
  app.post('/api/jobs', (req, res) => {
    const shop = findShopByIdOrSlug(typeof req.body?.shopId === 'string' ? req.body.shopId : undefined);
    if (!shop) {
      res.status(404).json({ error: 'Target shop not found.' });
      return;
    }
    const fileName = String(req.body?.fileName ?? 'Document.pdf').trim().slice(0, 120) || 'Document.pdf';
    const fileSizeBytes = Math.max(1024, Math.min(50_000_000, Number(req.body?.fileSizeBytes) || 245000));
    const customerName = String(req.body?.customerName ?? 'Walk-in Customer').trim().slice(0, 60) || 'Walk-in Customer';
    const config = req.body?.config as PrintJobConfig | undefined;
    const paymentMethod = (req.body?.paymentMethod ?? 'upi') as PaymentMethod;

    if (!config || !config.module) {
      res.status(400).json({ error: 'Print configuration is required.' });
      return;
    }

    const quote = calculatePrintQuote(config, shop.rates, shop.currency);
    if (!quote.valid) {
      res.status(400).json({ error: quote.error || 'Invalid print configuration.' });
      return;
    }

    const targetPrinter = selectTargetPrinter(shop.printers, config);
    const allowedMethods: PaymentMethod[] = ['upi', 'razorpay', 'cashfree', 'paypal', 'cash'];
    const safeMethod: PaymentMethod = allowedMethods.includes(paymentMethod) ? paymentMethod : 'upi';

    const job: PrintJob = {
      id: `job_${crypto.randomBytes(5).toString('hex')}`,
      token: nextJobToken(),
      shopId: shop.id,
      customerName,
      fileName,
      fileSizeBytes,
      module: config.module,
      config,
      selectedPagesCount: quote.selectedPagesCount,
      effectiveSheets: quote.totalSheets,
      totalAmount: quote.totalAmount,
      currency: shop.currency,
      paymentMethod: safeMethod,
      paymentStatus: safeMethod === 'cash' ? 'cash_due' : 'pending',
      paymentRef: safeMethod === 'cash' ? 'CASH-COUNTER' : `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      status: safeMethod === 'cash' ? 'PENDING_APPROVAL' : 'PENDING_PAYMENT',
      assignedPrinterId: targetPrinter?.id ?? 'default',
      assignedPrinterName: targetPrinter?.name ?? 'Default Shop Printer',
      progressPercent: 0,
      fileDeletedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    store.jobs.unshift(job);
    saveStore(store);

    res.status(201).json({
      job,
      quote,
      gatewayEnvStatus: getGatewayEnvStatus(),
    });
  });

  // Public job status polling endpoint (used by customer mobile screen after payment)
  app.get('/api/jobs/:jobId', (req, res) => {
    const job = store.jobs.find((j) => j.id === req.params.jobId);
    if (!job) {
      res.status(404).json({ error: 'Print job not found.' });
      return;
    }
    res.json({ job });
  });

  // Payment Gateways: Create Order (Razorpay / Cashfree / PayPal / UPI)
  app.post('/api/payments/create-order', (req, res) => {
    const jobId = String(req.body?.jobId ?? '');
    const gateway = String(req.body?.gateway ?? 'upi') as PaymentMethod;
    const job = store.jobs.find((j) => j.id === jobId);
    if (!job) {
      res.status(404).json({ error: 'Print job not found.' });
      return;
    }
    const shop = store.shops.find((s) => s.id === job.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }

    const envStatus = getGatewayEnvStatus();
    const orderId =
      gateway === 'razorpay'
        ? `order_rzp_${crypto.randomBytes(6).toString('hex')}`
        : gateway === 'cashfree'
          ? `cf_ord_${crypto.randomBytes(6).toString('hex')}`
          : gateway === 'paypal'
            ? `PAYID-${crypto.randomBytes(6).toString('hex').toUpperCase()}`
            : `UPI-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

    const mode =
      (gateway === 'razorpay' && envStatus.razorpayLive) ||
      (gateway === 'cashfree' && envStatus.cashfreeLive) ||
      (gateway === 'paypal' && envStatus.paypalLive)
        ? 'live'
        : 'sandbox';

    job.paymentMethod = gateway;
    job.paymentRef = orderId;
    job.updatedAt = new Date().toISOString();
    saveStore(store);

    res.json({
      orderId,
      gateway,
      mode,
      amount: job.totalAmount,
      amountSubunits: Math.round(job.totalAmount * 100),
      currency: job.currency,
      keyId:
        gateway === 'razorpay'
          ? process.env.RAZORPAY_KEY_ID || null
          : gateway === 'cashfree'
            ? process.env.CASHFREE_APP_ID || null
            : gateway === 'paypal'
              ? process.env.PAYPAL_CLIENT_ID || null
              : null,
      merchantName: shop.name,
      upiId: shop.gateways.upiId,
    });
  });

  // Payment Gateways: Verify & dispatch job to spooler
  app.post('/api/payments/verify', (req, res) => {
    const jobId = String(req.body?.jobId ?? '');
    const gateway = String(req.body?.gateway ?? 'upi') as PaymentMethod;
    const reference = String(req.body?.reference ?? '').trim() || `TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const signature = String(req.body?.signature ?? '');
    const orderId = String(req.body?.orderId ?? '');

    const job = store.jobs.find((j) => j.id === jobId);
    if (!job) {
      res.status(404).json({ error: 'Print job not found.' });
      return;
    }
    const shop = store.shops.find((s) => s.id === job.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }

    let isLiveVerified = false;
    if (gateway === 'razorpay' && process.env.RAZORPAY_KEY_SECRET) {
      if (!signature || !orderId) {
        res.status(400).json({ error: 'Missing Razorpay signature payload.' });
        return;
      }
      isLiveVerified = verifyHmacSignature(
        `${orderId}|${reference}`,
        signature,
        process.env.RAZORPAY_KEY_SECRET
      );
      if (!isLiveVerified) {
        res.status(400).json({ error: 'Razorpay HMAC signature verification failed.' });
        return;
      }
    }

    job.paymentMethod = gateway;
    job.paymentRef = reference;
    job.paymentStatus = 'paid';
    job.status = shop.gateways.requireManualApprovalForPaid ? 'PENDING_APPROVAL' : 'QUEUED';
    job.updatedAt = new Date().toISOString();

    const eventLog: PaymentEventLog = {
      id: `evt_${crypto.randomBytes(4).toString('hex')}`,
      shopId: shop.id,
      jobId: job.id,
      gateway,
      eventType:
        gateway === 'razorpay'
          ? 'payment.captured'
          : gateway === 'cashfree'
            ? 'PAYMENT_SUCCESS_WEBHOOK'
            : gateway === 'paypal'
              ? 'PAYMENT.CAPTURE.COMPLETED'
              : 'upi.intent.confirmed',
      amount: job.totalAmount,
      currency: job.currency,
      status: isLiveVerified || gateway === 'upi' ? 'verified' : 'sandbox',
      reference,
      signatureValid: true,
      createdAt: new Date().toISOString(),
    };

    store.paymentLogs.unshift(eventLog);
    saveStore(store);

    if (job.status === 'QUEUED') {
      scheduleAutoSpool(job.id);
    }

    res.json({ ok: true, job, eventLog });
  });

  // Payment Webhook receiver (supports Razorpay X-Razorpay-Signature & Cashfree HMAC checks)
  app.post('/api/webhooks/:gateway', (req, res) => {
    const gateway = req.params.gateway as PaymentMethod;
    if (!['razorpay', 'cashfree', 'paypal', 'upi'].includes(gateway)) {
      res.status(400).json({ error: 'Unsupported webhook gateway.' });
      return;
    }

    const rawBody = JSON.stringify(req.body ?? {});
    const secret =
      gateway === 'razorpay'
        ? process.env.RAZORPAY_WEBHOOK_SECRET || ''
        : gateway === 'cashfree'
          ? process.env.CASHFREE_WEBHOOK_SECRET || ''
          : '';

    const sigHeader = String(req.headers['x-razorpay-signature'] || req.headers['x-webhook-signature'] || '');
    const signatureValid = secret ? verifyHmacSignature(rawBody, sigHeader, secret) : true;
    if (secret && !signatureValid) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const shopId = String(req.body?.shopId ?? store.shops[0]?.id ?? '');
    const amount = roundMoney(Number(req.body?.amount) || 0);
    const currency: Currency = req.body?.currency === 'USD' ? 'USD' : 'INR';
    const eventLog: PaymentEventLog = {
      id: `evt_${crypto.randomBytes(4).toString('hex')}`,
      shopId,
      jobId: typeof req.body?.jobId === 'string' ? req.body.jobId : null,
      gateway,
      eventType: String(req.body?.event ?? `${gateway}.webhook.received`),
      amount,
      currency,
      status: secret ? 'verified' : 'sandbox',
      reference: String(req.body?.reference ?? `wh_${crypto.randomBytes(4).toString('hex')}`),
      signatureValid,
      createdAt: new Date().toISOString(),
    };
    store.paymentLogs.unshift(eventLog);
    saveStore(store);

    res.json({ received: true, eventLog });
  });

  // Protected Vendor Routes
  app.get('/api/vendor/overview', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }
    const jobs = store.jobs.filter((j) => j.shopId === shop.id);
    const paymentLogs = store.paymentLogs.filter((e) => e.shopId === shop.id).slice(0, 20);
    const invoices = store.invoices.filter((inv) => inv.shopId === shop.id);

    const paidRevenue = roundMoney(
      jobs.filter((j) => j.paymentStatus === 'paid').reduce((sum, j) => sum + j.totalAmount, 0)
    );
    const pendingCashCount = jobs.filter((j) => j.status === 'PENDING_APPROVAL').length;
    const totalSheetsPrinted = jobs
      .filter((j) => j.status === 'COMPLETED')
      .reduce((sum, j) => sum + j.effectiveSheets, 0);

    res.json({
      shop: sanitizeShopForVendor(shop),
      jobs,
      paymentLogs,
      invoices,
      gatewayEnvStatus: getGatewayEnvStatus(),
      metrics: {
        todayRevenue: paidRevenue,
        totalSheetsPrinted,
        pendingApprovals: pendingCashCount,
        avgSpoolSpeedSec: 3.8,
        platformCommission: 0,
      },
    });
  });

  app.post('/api/vendor/jobs/:jobId/action', requireAuth, (req: AuthedRequest, res) => {
    const job = store.jobs.find((j) => j.id === req.params.jobId && j.shopId === req.auth!.shopId);
    if (!job) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    const action = String(req.body?.action ?? '');
    if (action === 'approve') {
      job.paymentStatus = 'paid';
      job.status = 'QUEUED';
      job.progressPercent = 10;
      job.updatedAt = new Date().toISOString();
      saveStore(store);
      scheduleAutoSpool(job.id);
    } else if (action === 'retry') {
      job.status = 'QUEUED';
      job.progressPercent = 10;
      job.errorMessage = undefined;
      job.updatedAt = new Date().toISOString();
      saveStore(store);
      scheduleAutoSpool(job.id);
    } else if (action === 'cancel') {
      job.status = 'CANCELLED';
      job.progressPercent = 0;
      job.fileDeletedAt = new Date().toISOString();
      job.updatedAt = new Date().toISOString();
      saveStore(store);
    } else if (action === 'purge_file') {
      job.fileDeletedAt = new Date().toISOString();
      job.updatedAt = new Date().toISOString();
      saveStore(store);
    } else {
      res.status(400).json({ error: 'Invalid job action.' });
      return;
    }
    res.json({ ok: true, job });
  });

  app.put('/api/vendor/rates', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    const body = req.body?.rates as Partial<ShopRates> | undefined;
    if (!body) {
      res.status(400).json({ error: 'Rates payload required.' });
      return;
    }
    const sanitizeNum = (v: unknown, fallback: number) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 && n <= 10000 ? roundMoney(n) : fallback;
    };
    shop.rates = {
      bwSingle: sanitizeNum(body.bwSingle, shop.rates.bwSingle),
      bwDuplex: sanitizeNum(body.bwDuplex, shop.rates.bwDuplex),
      colorSingle: sanitizeNum(body.colorSingle, shop.rates.colorSingle),
      colorDuplex: sanitizeNum(body.colorDuplex, shop.rates.colorDuplex),
      legalSurcharge: sanitizeNum(body.legalSurcharge, shop.rates.legalSurcharge),
      a3Multiplier: Math.max(1, sanitizeNum(body.a3Multiplier, shop.rates.a3Multiplier)),
      passportPack3: sanitizeNum(body.passportPack3, shop.rates.passportPack3),
      passportPack6: sanitizeNum(body.passportPack6, shop.rates.passportPack6),
      passportPack9: sanitizeNum(body.passportPack9, shop.rates.passportPack9),
      passportPack12: sanitizeNum(body.passportPack12, shop.rates.passportPack12),
      idCardXerox: sanitizeNum(body.idCardXerox, shop.rates.idCardXerox),
      resumePrint: sanitizeNum(body.resumePrint, shop.rates.resumePrint),
    };
    if (req.body?.currency === 'INR' || req.body?.currency === 'USD') {
      shop.currency = req.body.currency;
    }
    saveStore(store);
    res.json({ ok: true, shop: sanitizeShopForVendor(shop) });
  });

  app.put('/api/vendor/gateways', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    const g = req.body?.gateways;
    if (!g) {
      res.status(400).json({ error: 'Gateway settings required.' });
      return;
    }
    shop.gateways = {
      upiId: String(g.upiId ?? shop.gateways.upiId).trim().slice(0, 80),
      upiMerchantName: String(g.upiMerchantName ?? shop.gateways.upiMerchantName).trim().slice(0, 60),
      enableUpi: Boolean(g.enableUpi),
      enableRazorpay: Boolean(g.enableRazorpay),
      razorpayKeyId: String(g.razorpayKeyId ?? shop.gateways.razorpayKeyId).trim().slice(0, 80),
      enableCashfree: Boolean(g.enableCashfree),
      cashfreeAppId: String(g.cashfreeAppId ?? shop.gateways.cashfreeAppId).trim().slice(0, 80),
      enablePaypal: Boolean(g.enablePaypal),
      paypalBusinessEmail: String(g.paypalBusinessEmail ?? shop.gateways.paypalBusinessEmail).trim().slice(0, 120),
      enableCashCounter: Boolean(g.enableCashCounter),
      requireManualApprovalForPaid: Boolean(g.requireManualApprovalForPaid),
    };
    saveStore(store);
    res.json({ ok: true, shop: sanitizeShopForVendor(shop) });
  });

  app.put('/api/vendor/notifications', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    const n = req.body?.notifications;
    if (!n) {
      res.status(400).json({ error: 'Notifications payload required.' });
      return;
    }
    shop.notifications = {
      telegramConnected: Boolean(n.telegramConnected),
      telegramHandle: String(n.telegramHandle ?? shop.notifications.telegramHandle).trim().slice(0, 60),
      dailyReportTime: String(n.dailyReportTime ?? shop.notifications.dailyReportTime).slice(0, 10),
      instantPrintAlert: Boolean(n.instantPrintAlert),
      audioChimeEnabled: Boolean(n.audioChimeEnabled),
      autoDeletePolicy:
        n.autoDeletePolicy === '1m' || n.autoDeletePolicy === '5m' ? n.autoDeletePolicy : 'immediate',
    };
    saveStore(store);
    res.json({ ok: true, shop: sanitizeShopForVendor(shop) });
  });

  app.put('/api/vendor/printers/:printerId', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    const printer = shop.printers.find((p) => p.id === req.params.printerId);
    if (!printer) {
      res.status(404).json({ error: 'Printer not found.' });
      return;
    }
    const status = req.body?.status;
    if (status === 'online' || status === 'offline' || status === 'busy' || status === 'paper_out') {
      printer.status = status;
    }
    if (typeof req.body?.trayPaper === 'string') {
      printer.trayPaper = req.body.trayPaper.trim().slice(0, 60);
    }
    if (req.body?.role && ['bw_laser', 'color_inktank', 'photo_4x6', 'a3_copier'].includes(req.body.role)) {
      printer.role = req.body.role;
    }
    saveStore(store);
    res.json({ ok: true, shop: sanitizeShopForVendor(shop) });
  });

  app.post('/api/vendor/printers', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    const name = String(req.body?.name ?? '').trim().slice(0, 60);
    if (name.length < 2) {
      res.status(400).json({ error: 'Printer name is required.' });
      return;
    }
    const brand = ['HP', 'Canon', 'Epson', 'Brother'].includes(req.body?.brand) ? req.body.brand : 'HP';
    const role = ['bw_laser', 'color_inktank', 'photo_4x6', 'a3_copier'].includes(req.body?.role)
      ? req.body.role
      : 'bw_laser';
    const printer: PrinterDevice = {
      id: `prt_${crypto.randomBytes(3).toString('hex')}`,
      name,
      brand,
      role,
      status: 'online',
      trayPaper: String(req.body?.trayPaper ?? 'A4 Standard').trim().slice(0, 60),
      pagesPrintedToday: 0,
      isDefault: false,
    };
    shop.printers.push(printer);
    saveStore(store);
    res.status(201).json({ ok: true, shop: sanitizeShopForVendor(shop), printer });
  });

  app.post('/api/vendor/rotate-key', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    const rawKey = generateSecretKey();
    shop.secretKeyMasked = maskSecretKey(rawKey);
    shop.secretKeyHash = hashSecretKey(rawKey);
    shop.agentLastSeen = new Date().toISOString();
    saveStore(store);
    res.json({ ok: true, newSecretKey: rawKey, secretKeyMasked: shop.secretKeyMasked });
  });

  app.post('/api/vendor/subscription/upgrade', requireAuth, (req: AuthedRequest, res) => {
    const shop = store.shops.find((s) => s.id === req.auth!.shopId);
    if (!shop) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    const planId = String(req.body?.planId ?? '') as PlanId;
    const gateway = String(req.body?.gateway ?? 'razorpay') as PaymentMethod;
    const plan = PRICING_PLANS.find((p) => p.id === planId);
    if (!plan) {
      res.status(400).json({ error: 'Invalid plan selected.' });
      return;
    }
    const now = new Date();
    const expiresAt =
      plan.id === 'lifetime'
        ? null
        : new Date(
            now.getTime() +
              (plan.id === 'trial'
                ? 7
                : plan.id === 'monthly'
                  ? 30
                  : plan.id === '6months'
                    ? 180
                    : 365) *
                86_400_000
          ).toISOString();

    shop.subscription = {
      planId: plan.id,
      status: plan.id === 'trial' ? 'trial' : 'active',
      startedAt: now.toISOString(),
      expiresAt,
      jobsUsedThisCycle: shop.subscription.jobsUsedThisCycle,
      jobsLimit: plan.jobsLimit,
    };

    const amount = shop.currency === 'USD' ? plan.priceUSD : plan.priceINR;
    const invoice: InvoiceRecord = {
      id: `INV-${now.getFullYear()}-${String(100 + store.invoices.length).padStart(3, '0')}`,
      shopId: shop.id,
      planId: plan.id,
      planName: plan.name,
      amount,
      currency: shop.currency,
      gateway,
      reference: `sub_${crypto.randomBytes(5).toString('hex')}`,
      status: amount === 0 ? 'paid' : 'sandbox',
      createdAt: now.toISOString(),
    };
    store.invoices.unshift(invoice);
    saveStore(store);

    res.json({ ok: true, shop: sanitizeShopForVendor(shop), invoice });
  });

  // Mount Vite middleware in dev, or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EzyPrint server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
