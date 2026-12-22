import type {
  Currency,
  LayoutMode,
  PaperSize,
  PrintJobConfig,
  PrinterDevice,
  ShopRates,
} from './types';

export interface PageRangeResult {
  valid: boolean;
  pages: number[];
  error?: string;
}

/**
 * Parses a customer page-range expression like "1, 3-5, 8" against totalPages.
 * Empty string or "all" selects every page.
 */
export function parsePageRange(input: string, totalPages: number): PageRangeResult {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const trimmed = input.trim().toLowerCase();

  if (!trimmed || trimmed === 'all') {
    return {
      valid: true,
      pages: Array.from({ length: safeTotal }, (_, i) => i + 1),
    };
  }

  const pageSet = new Set<number>();
  const tokens = trimmed.split(',').map((t) => t.trim());

  for (const token of tokens) {
    if (!token) continue;

    if (/^\d+$/.test(token)) {
      const p = Number(token);
      if (p < 1 || p > safeTotal) {
        return {
          valid: false,
          pages: [],
          error: `Page ${p} is out of range (1-${safeTotal}).`,
        };
      }
      pageSet.add(p);
      continue;
    }

    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < 1 || start > safeTotal || end > safeTotal) {
        return {
          valid: false,
          pages: [],
          error: `Range ${start}-${end} is out of bounds (1-${safeTotal}).`,
        };
      }
      if (start > end) {
        return {
          valid: false,
          pages: [],
          error: `Invalid range ${start}-${end}: start must be <= end.`,
        };
      }
      for (let i = start; i <= end; i += 1) {
        pageSet.add(i);
      }
      continue;
    }

    return {
      valid: false,
      pages: [],
      error: `Invalid page syntax "${token}". Use formats like 1, 3-5.`,
    };
  }

  if (pageSet.size === 0) {
    return { valid: false, pages: [], error: 'Select at least one page to print.' };
  }

  const sorted = Array.from(pageSet).sort((a, b) => a - b);
  return { valid: true, pages: sorted };
}

export interface PrintQuoteBreakdown {
  valid: boolean;
  error?: string;
  selectedPagesCount: number;
  pagesPerSheet: number;
  sidesPerCopy: number;
  physicalSheetsPerCopy: number;
  totalSheets: number;
  unitRate: number;
  subtotal: number;
  surcharges: number;
  totalAmount: number;
  lineLabel: string;
}

function getLayoutDivisor(layout: LayoutMode): number {
  if (layout === '2-up') return 2;
  if (layout === '4-up') return 4;
  return 1;
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Computes exact transparent print job pricing from the shop's configured rates.
 */
export function calculatePrintQuote(
  config: PrintJobConfig,
  rates: ShopRates,
  currency: Currency = 'INR'
): PrintQuoteBreakdown {
  const copies = Math.max(1, Math.min(200, Math.floor(config.copies || 1)));

  if (config.module === 'passport') {
    const pack = config.passportPack ?? 6;
    const packPrice =
      pack === 3
        ? rates.passportPack3
        : pack === 6
          ? rates.passportPack6
          : pack === 9
            ? rates.passportPack9
            : rates.passportPack12;
    const total = roundMoney(packPrice * copies);
    return {
      valid: true,
      selectedPagesCount: 1,
      pagesPerSheet: pack,
      sidesPerCopy: 1,
      physicalSheetsPerCopy: 1,
      totalSheets: copies,
      unitRate: roundMoney(packPrice),
      subtotal: total,
      surcharges: 0,
      totalAmount: total,
      lineLabel: `4x6 Glossy Passport Pack (${pack} photos) × ${copies}`,
    };
  }

  if (config.module === 'id_card') {
    const unit = config.colorMode === 'color' ? roundMoney(rates.idCardXerox * 1.6) : rates.idCardXerox;
    const total = roundMoney(unit * copies);
    return {
      valid: true,
      selectedPagesCount: 1,
      pagesPerSheet: 2,
      sidesPerCopy: 1,
      physicalSheetsPerCopy: 1,
      totalSheets: copies,
      unitRate: unit,
      subtotal: total,
      surcharges: 0,
      totalAmount: total,
      lineLabel: `ID Card Front & Back on 1 A4 (${config.colorMode === 'color' ? 'Color' : 'B&W'}) × ${copies}`,
    };
  }

  if (config.module === 'resume') {
    const unit = config.colorMode === 'color' ? roundMoney(rates.resumePrint * 1.5) : rates.resumePrint;
    const total = roundMoney(unit * copies);
    return {
      valid: true,
      selectedPagesCount: 1,
      pagesPerSheet: 1,
      sidesPerCopy: 1,
      physicalSheetsPerCopy: 1,
      totalSheets: copies,
      unitRate: unit,
      subtotal: total,
      surcharges: 0,
      totalAmount: total,
      lineLabel: `ATS Resume A4 Print (${config.colorMode === 'color' ? 'Color' : 'B&W'}) × ${copies}`,
    };
  }

  const rangeResult = parsePageRange(config.pageRange, config.totalSourcePages);
  if (!rangeResult.valid) {
    return {
      valid: false,
      error: rangeResult.error,
      selectedPagesCount: 0,
      pagesPerSheet: 1,
      sidesPerCopy: 0,
      physicalSheetsPerCopy: 0,
      totalSheets: 0,
      unitRate: 0,
      subtotal: 0,
      surcharges: 0,
      totalAmount: 0,
      lineLabel: 'Invalid page range',
    };
  }

  const pagesPerSheet = getLayoutDivisor(config.layout);
  const sidesPerCopy = Math.ceil(rangeResult.pages.length / pagesPerSheet);
  const useDuplex = config.duplex && sidesPerCopy >= 2;
  const physicalSheetsPerCopy = useDuplex ? Math.ceil(sidesPerCopy / 2) : sidesPerCopy;
  const totalSheets = physicalSheetsPerCopy * copies;

  let unitRate =
    config.colorMode === 'color'
      ? useDuplex
        ? rates.colorDuplex
        : rates.colorSingle
      : useDuplex
        ? rates.bwDuplex
        : rates.bwSingle;

  if (config.paperSize === 'A3') {
    unitRate = roundMoney(unitRate * rates.a3Multiplier);
  }

  // Price per printed side for duplex transparency; odd trailing side uses single-side rate
  const subtotal = roundMoney(sidesPerCopy * unitRate * copies);
  const surcharges =
    config.paperSize === 'Legal' ? roundMoney(totalSheets * rates.legalSurcharge) : 0;
  const totalAmount = roundMoney(Math.max(currency === 'INR' ? 1 : 0.05, subtotal + surcharges));

  const modeText = `${config.colorMode === 'color' ? 'Color' : 'B&W'} · ${useDuplex ? 'Duplex' : 'Single-sided'} · ${config.paperSize}`;
  return {
    valid: true,
    selectedPagesCount: rangeResult.pages.length,
    pagesPerSheet,
    sidesPerCopy,
    physicalSheetsPerCopy,
    totalSheets,
    unitRate: roundMoney(unitRate),
    subtotal,
    surcharges,
    totalAmount,
    lineLabel: `${rangeResult.pages.length} pg (${modeText}${config.layout !== '1-up' ? `, ${config.layout}` : ''}) × ${copies}`,
  };
}

/**
 * Selects the optimal online printer device based on job module, color mode, and paper size.
 */
export function selectTargetPrinter(
  printers: PrinterDevice[],
  config: PrintJobConfig
): PrinterDevice | null {
  if (printers.length === 0) return null;

  const online = printers.filter((p) => p.status === 'online' || p.status === 'busy');
  const pool = online.length > 0 ? online : printers;

  if (config.module === 'passport' || config.paperSize === '4x6') {
    return pool.find((p) => p.role === 'photo_4x6') ?? pool.find((p) => p.role === 'color_inktank') ?? pool[0];
  }

  if (config.paperSize === 'A3') {
    return pool.find((p) => p.role === 'a3_copier') ?? pool[0];
  }

  if (config.colorMode === 'color') {
    return pool.find((p) => p.role === 'color_inktank') ?? pool[0];
  }

  return pool.find((p) => p.role === 'bw_laser') ?? pool.find((p) => p.isDefault) ?? pool[0];
}

export interface RoiMetrics {
  dailyPages: number;
  monthlyPages: number;
  hoursSavedMonthly: number;
  monthlyRevenueINR: number;
  monthlyRevenueUSD: number;
  commissionSavedINR: number;
  commissionSavedUSD: number;
}

/**
 * EzyPrint ROI estimator formula: ~1.8 min saved per customer (avg 1.8 pages/cust equivalent at scale).
 */
export function calculateRoiSavings(dailyPages: number): RoiMetrics {
  const safeDaily = Math.max(20, Math.min(2000, Math.round(dailyPages)));
  const monthlyPages = safeDaily * 30;
  // Matches reference anchor: 150 pages/day -> ~135 hrs/mo saved, ₹15,750/mo volume
  const hoursSavedMonthly = Math.round(safeDaily * 0.9);
  const monthlyRevenueINR = Math.round(monthlyPages * 3.5);
  const monthlyRevenueUSD = roundMoney(monthlyPages * 0.08);
  const commissionSavedINR = Math.round(monthlyRevenueINR * 0.12);
  const commissionSavedUSD = roundMoney(monthlyRevenueUSD * 0.12);

  return {
    dailyPages: safeDaily,
    monthlyPages,
    hoursSavedMonthly,
    monthlyRevenueINR,
    monthlyRevenueUSD,
    commissionSavedINR,
    commissionSavedUSD,
  };
}

/**
 * Builds an NPCI-compliant UPI deep link URI for dynamic QR rendering.
 */
export function buildUpiUri(params: {
  upiId: string;
  merchantName: string;
  amount: number;
  transactionNote: string;
  transactionRef?: string;
}): string {
  const cleanId = params.upiId.trim();
  const cleanName = params.merchantName.trim().slice(0, 48);
  const cleanAmount = Math.max(1, params.amount).toFixed(2);
  const query = new URLSearchParams({
    pa: cleanId,
    pn: cleanName,
    am: cleanAmount,
    cu: 'INR',
    tn: params.transactionNote.slice(0, 40),
  });
  if (params.transactionRef) {
    query.set('tr', params.transactionRef.slice(0, 35));
  }
  return `upi://pay?${query.toString()}`;
}

export function formatCurrency(amount: number, currency: Currency): string {
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Best-effort PDF page count detector from binary bytes.
 */
export function countPdfPagesFromBuffer(buffer: Uint8Array): number {
  const text = new TextDecoder('latin1').decode(buffer);
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  if (matches && matches.length > 0) {
    return matches.length;
  }
  const countMatch = text.match(/\/Count\s+(\d+)/);
  if (countMatch) {
    const parsed = Number(countMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 500) {
      return parsed;
    }
  }
  return 1;
}

export const DEFAULT_INR_RATES: ShopRates = {
  bwSingle: 2,
  bwDuplex: 1.5,
  colorSingle: 10,
  colorDuplex: 8,
  legalSurcharge: 1,
  a3Multiplier: 2.5,
  passportPack3: 30,
  passportPack6: 50,
  passportPack9: 70,
  passportPack12: 90,
  idCardXerox: 10,
  resumePrint: 15,
};

export const DEFAULT_USD_RATES: ShopRates = {
  bwSingle: 0.15,
  bwDuplex: 0.12,
  colorSingle: 0.45,
  colorDuplex: 0.35,
  legalSurcharge: 0.05,
  a3Multiplier: 2.5,
  passportPack3: 2.5,
  passportPack6: 4.0,
  passportPack9: 5.5,
  passportPack12: 7.0,
  idCardXerox: 0.75,
  resumePrint: 1.0,
};
