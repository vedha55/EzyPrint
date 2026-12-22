import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUpiUri,
  calculatePrintQuote,
  calculateRoiSavings,
  countPdfPagesFromBuffer,
  DEFAULT_INR_RATES,
  parsePageRange,
  selectTargetPrinter,
} from './pricing';
import type { PrinterDevice } from './types';

test('parsePageRange handles empty, single, comma, and range expressions', () => {
  assert.deepEqual(parsePageRange('', 5), { valid: true, pages: [1, 2, 3, 4, 5] });
  assert.deepEqual(parsePageRange('all', 3), { valid: true, pages: [1, 2, 3] });
  assert.deepEqual(parsePageRange('1, 3-5, 3', 6), { valid: true, pages: [1, 3, 4, 5] });
  assert.equal(parsePageRange('0, 2', 5).valid, false);
  assert.equal(parsePageRange('4-2', 5).valid, false);
  assert.equal(parsePageRange('1, 9', 5).valid, false);
  assert.equal(parsePageRange('abc', 5).valid, false);
});

test('calculatePrintQuote computes B&W duplex, Color A3, 4-up, and studio packs accurately', () => {
  const bwDuplex = calculatePrintQuote(
    {
      module: 'document',
      colorMode: 'bw',
      duplex: true,
      copies: 2,
      pageRange: '1-4',
      totalSourcePages: 6,
      paperSize: 'A4',
      layout: '1-up',
    },
    DEFAULT_INR_RATES,
    'INR'
  );
  assert.equal(bwDuplex.valid, true);
  assert.equal(bwDuplex.selectedPagesCount, 4);
  assert.equal(bwDuplex.physicalSheetsPerCopy, 2);
  assert.equal(bwDuplex.totalSheets, 4);
  assert.equal(bwDuplex.totalAmount, 12); // 4 sides * 1.5 * 2 copies

  const colorFourUp = calculatePrintQuote(
    {
      module: 'document',
      colorMode: 'color',
      duplex: false,
      copies: 1,
      pageRange: '1-8',
      totalSourcePages: 8,
      paperSize: 'A4',
      layout: '4-up',
    },
    DEFAULT_INR_RATES,
    'INR'
  );
  assert.equal(colorFourUp.sidesPerCopy, 2);
  assert.equal(colorFourUp.totalAmount, 20); // 2 sides * 10

  const legalBw = calculatePrintQuote(
    {
      module: 'document',
      colorMode: 'bw',
      duplex: false,
      copies: 1,
      pageRange: '1-3',
      totalSourcePages: 3,
      paperSize: 'Legal',
      layout: '1-up',
    },
    DEFAULT_INR_RATES,
    'INR'
  );
  assert.equal(legalBw.subtotal, 6);
  assert.equal(legalBw.surcharges, 3);
  assert.equal(legalBw.totalAmount, 9);

  const passport = calculatePrintQuote(
    {
      module: 'passport',
      colorMode: 'color',
      duplex: false,
      copies: 2,
      pageRange: '1',
      totalSourcePages: 1,
      paperSize: '4x6',
      layout: '1-up',
      passportPack: 6,
    },
    DEFAULT_INR_RATES,
    'INR'
  );
  assert.equal(passport.totalAmount, 100);
});

test('selectTargetPrinter routes jobs to matching online printer roles', () => {
  const printers: PrinterDevice[] = [
    { id: 'p1', name: 'HP Laser', brand: 'HP', role: 'bw_laser', status: 'online', trayPaper: 'A4', pagesPrintedToday: 0, isDefault: true },
    { id: 'p2', name: 'Epson Color', brand: 'Epson', role: 'color_inktank', status: 'online', trayPaper: 'A4', pagesPrintedToday: 0, isDefault: false },
    { id: 'p3', name: 'Epson Photo', brand: 'Epson', role: 'photo_4x6', status: 'online', trayPaper: '4x6 Glossy', pagesPrintedToday: 0, isDefault: false },
    { id: 'p4', name: 'Canon A3', brand: 'Canon', role: 'a3_copier', status: 'offline', trayPaper: 'A3', pagesPrintedToday: 0, isDefault: false },
  ];

  const base = { duplex: false, copies: 1, pageRange: '1', totalSourcePages: 1, layout: '1-up' as const };
  assert.equal(selectTargetPrinter(printers, { ...base, module: 'document', colorMode: 'bw', paperSize: 'A4' })?.id, 'p1');
  assert.equal(selectTargetPrinter(printers, { ...base, module: 'document', colorMode: 'color', paperSize: 'A4' })?.id, 'p2');
  assert.equal(selectTargetPrinter(printers, { ...base, module: 'passport', colorMode: 'color', paperSize: '4x6' })?.id, 'p3');
  // Offline A3 copier falls back cleanly to an online printer
  assert.notEqual(selectTargetPrinter(printers, { ...base, module: 'document', colorMode: 'bw', paperSize: 'A3' })?.status, 'offline');
});

test('calculateRoiSavings matches EzyPrint anchor metrics at 150 pages/day', () => {
  const roi = calculateRoiSavings(150);
  assert.equal(roi.monthlyPages, 4500);
  assert.equal(roi.hoursSavedMonthly, 135);
  assert.equal(roi.monthlyRevenueINR, 15750);
});

test('buildUpiUri produces valid NPCI deep link parameters', () => {
  const uri = buildUpiUri({
    upiId: 'sharma@okaxis',
    merchantName: 'Sharma Cyber Cafe',
    amount: 24.5,
    transactionNote: 'Job QSP-101',
    transactionRef: 'QSP101',
  });
  assert.equal(uri.startsWith('upi://pay?'), true);
  assert.equal(uri.includes('pa=sharma%40okaxis'), true);
  assert.equal(uri.includes('am=24.50'), true);
  assert.equal(uri.includes('cu=INR'), true);
});

test('countPdfPagesFromBuffer counts /Type /Page tokens without matching /Pages', () => {
  const samplePdf = '%PDF-1.4\n1 0 obj << /Type /Pages /Count 3 >> endobj\n2 0 obj << /Type /Page >> endobj\n3 0 obj << /Type /Page >> endobj\n4 0 obj << /Type /Page >> endobj';
  assert.equal(countPdfPagesFromBuffer(new TextEncoder().encode(samplePdf)), 3);
});
