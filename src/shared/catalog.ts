import type { PricingPlan, PrinterDevice } from './types';

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'trial',
    name: 'Free Trial',
    tagline: '7 days, no card needed',
    durationLabel: 'Trial',
    priceINR: 0,
    priceUSD: 0,
    jobsLimit: 100,
    devicesLabel: '1 PC Agent',
    features: [
      'Full platform access for trial period',
      '100 print jobs included',
      '1 PC Desktop Agent auto-print',
      'QR poster & dedicated shop page',
      'UPI payment testing at counter',
    ],
    footnote: 'Activates immediately after shop signup.',
  },
  {
    id: 'monthly',
    name: 'Monthly',
    tagline: 'Try it out for a month',
    durationLabel: '1 month',
    priceINR: 49,
    originalINR: 129,
    priceUSD: 0.99,
    originalUSD: 2.49,
    jobsLimit: null,
    devicesLabel: '1 Device',
    features: [
      'Everything in Free Trial',
      'Unlimited print jobs included',
      'Desktop agent + auto-print spooling',
      'Multi-printer role routing (B&W / Color)',
      'Vendor dashboard & ledger analytics',
      'AnyDesk Remote Setup Help included',
    ],
    footnote: 'Instant activation via UPI QR, Razorpay, Cashfree, or PayPal.',
  },
  {
    id: '6months',
    name: '6 Months',
    tagline: 'Half-year saver',
    badge: 'Most Popular',
    durationLabel: '6 months',
    priceINR: 249,
    originalINR: 499,
    priceUSD: 3.99,
    originalUSD: 6.99,
    jobsLimit: null,
    devicesLabel: '2 Devices',
    features: [
      'Everything in Monthly',
      'Unlimited print jobs included',
      'Priority WhatsApp & Remote Support',
      'Free customized QR poster design',
      'Save 15%+ vs monthly billing',
      'AnyDesk Remote Setup Help included',
    ],
    footnote: 'Save big compared to month-to-month billing.',
  },
  {
    id: '1year',
    name: '1 Year',
    tagline: 'Best value for regular shops',
    badge: 'Best Value',
    durationLabel: '1 year',
    priceINR: 499,
    originalINR: 999,
    priceUSD: 7.99,
    originalUSD: 15.99,
    jobsLimit: null,
    devicesLabel: '3 Devices',
    features: [
      'Everything in 6 Months',
      'Unlimited print jobs included',
      'Lowest effective monthly cost',
      'Early access to upcoming features',
      'Dedicated onboarding & priority desk',
      'AnyDesk Remote Setup Help included',
    ],
    footnote: 'Full year of automated printing with zero renewal stress.',
  },
  {
    id: 'lifetime',
    name: 'Lifetime',
    tagline: 'Pay once, use forever',
    badge: 'Limited Time Offer',
    durationLabel: 'forever',
    priceINR: 1499,
    originalINR: 2999,
    priceUSD: 24.99,
    originalUSD: 49.99,
    jobsLimit: null,
    devicesLabel: '5 Devices',
    features: [
      'Everything in 1 Year Plan',
      'One-time payment, never renew again',
      'Unlimited print jobs included',
      'All future major upgrades included',
      'VIP Founder mark on your shop page',
      'AnyDesk Remote Setup Help included',
    ],
    footnote: 'Never pay another renewal subscription.',
  },
];

export const FEATURE_MODULES = [
  {
    id: 'pdf',
    label: 'PDF & Docs',
    title: 'Touchless PDF & Document Printing',
    description:
      'Admit cards, government forms, bills, and study notes print straight from mobile phones in under 3 seconds.',
    bullets: [
      'Color or B&W mode with real-time price preview',
      'Single or Duplex back-to-back paper saving',
      'Custom page range selection (e.g. 1, 3-5)',
    ],
    spec: 'A4 & Legal · B&W / Color · Duplex',
    sampleFile: 'Admit_Card_2026.pdf',
    sampleMeta: '2 Pages · B&W Duplex',
    samplePriceINR: 4,
    samplePriceUSD: 0.3,
    kioskModule: 'document' as const,
  },
  {
    id: 'passport',
    label: 'Passport 4x6',
    title: '4×6 Passport Photo Studio',
    description:
      '1-click studio background tinting (White, Blue, Red, Light Gray) with 3, 6, 9, or 12 photo packs and cutting borders.',
    bullets: [
      'Instant portrait crop framing for official IDs',
      'Pack selection: 3, 6, 9, or 12 copies per sheet',
      'Crisp dotted scissor guides for fast cutting',
    ],
    spec: '4×6 Glossy Photo · Studio Backgrounds',
    sampleFile: 'Passport_Grid_6x.png',
    sampleMeta: '6 Photos · Royal Blue BG',
    samplePriceINR: 50,
    samplePriceUSD: 4,
    kioskModule: 'passport' as const,
  },
  {
    id: 'resume',
    label: 'Bio-Data & Resume',
    title: 'ATS Professional Resume Maker',
    description:
      '5 clean recruiter-ready templates. Customers type their details on mobile, preview live A4 formatting, and print immediately.',
    bullets: [
      'Classic, Modern Split, Executive, Minimal, and Compact layouts',
      'Live A4 typography and printable PDF output',
      'Direct one-tap send to counter laser printer',
    ],
    spec: 'A4 Resume · 5 Templates · Instant Print',
    sampleFile: 'Resume_ATS_Modern.pdf',
    sampleMeta: '1 Page · Laser Crisp A4',
    samplePriceINR: 15,
    samplePriceUSD: 1,
    kioskModule: 'resume' as const,
  },
  {
    id: 'id_card',
    label: 'ID Card & Aadhaar',
    title: 'ID Card & Aadhaar Front + Back Xerox',
    description:
      'Phone camera capture with crisp scan contrast enhancement and automatic Front & Back side placement on a single A4 page.',
    bullets: [
      'Auto-aligned side-by-side Front & Back layout',
      'Magic Contrast, B&W Xerox, and Original filters',
      'Zero manual Paint/Photoshop editing needed at counter',
    ],
    spec: 'Front + Back on 1 A4 · B&W / Color',
    sampleFile: 'ID_Card_Duplex_A4.png',
    sampleMeta: '1 Sheet · Magic Contrast',
    samplePriceINR: 10,
    samplePriceUSD: 0.75,
    kioskModule: 'id_card' as const,
  },
  {
    id: 'multi_printer',
    label: 'Multi-Printer Hub',
    title: 'Dual & Multi-Printer Auto Routing',
    description:
      'Route B&W PDFs straight to your fast Laser printer, Color pages to Ink-Tank, and 4×6 glossy photos to Photo Tray automatically.',
    bullets: [
      'Zero manual printer switching in Windows dialog',
      'Smart fallback if primary tray goes offline',
      'Works with HP, Canon, Epson, and Brother simultaneously',
    ],
    spec: 'Laser + Ink-Tank + 4×6 Photo Sync',
    sampleFile: 'Auto_Tray_Router.cfg',
    sampleMeta: '4 Trays Synced · Online',
    samplePriceINR: 0,
    samplePriceUSD: 0,
    kioskModule: 'document' as const,
  },
  {
    id: 'a3_legal',
    label: 'A3 / Legal Sizes',
    title: 'A3 Posters & Legal Court Paper',
    description:
      'Automatic tray routing and transparent per-sheet pricing for Legal stamp forms, blueprints, and wide-format A3 documents.',
    bullets: [
      'Configurable Legal surcharge and A3 multiplier',
      'Prevents wrong-tray printing mistakes',
      'Ideal for CSC centers, colleges, and notary desks',
    ],
    spec: 'A4 / Legal / A3 · Auto Tray Rules',
    sampleFile: 'Land_Registry_Legal.pdf',
    sampleMeta: '4 Pages · Legal B&W',
    samplePriceINR: 12,
    samplePriceUSD: 0.8,
    kioskModule: 'document' as const,
  },
  {
    id: 'multi_up',
    label: 'Mini Multiple-Up',
    title: '2-Up & 4-Up Paper Saver Sheets',
    description:
      'Students print lecture slides and exam revision handouts at 2 or 4 slides per A4 side to save up to 75% on paper cost.',
    bullets: [
      'Accurate sheet math shown before payment',
      'Combines seamlessly with duplex back-to-back printing',
      'Popular with campus copy centers & coaching hubs',
    ],
    spec: '1-Up · 2-Up · 4-Up Handout Mode',
    sampleFile: 'Physics_Slides_16p.pdf',
    sampleMeta: '16 Slides → 4 Sheets (4-up)',
    samplePriceINR: 8,
    samplePriceUSD: 0.6,
    kioskModule: 'document' as const,
  },
];

export const SETUP_STEPS = [
  {
    step: 1,
    time: '~2 min',
    title: 'Register your shop',
    description:
      'Sign up with your shop name, mobile number, and address. Your free trial activates immediately with no credit card required.',
    tips: [
      'Use your primary WhatsApp/calling number so customers can reach your counter if needed.',
      'Choose your display name carefully; it appears on your QR standee and payment receipts.',
    ],
  },
  {
    step: 2,
    time: '~3 min',
    title: 'Set your custom print rates',
    description:
      'Open your vendor dashboard to configure per-page prices for B&W, Color, Duplex, Legal, A3, Passport packs, and ID Xerox.',
    tips: [
      'Set competitive bulk rates for high-volume student B&W prints.',
      'Rates sync in real time to every walk-in customer scanning your QR code.',
    ],
  },
  {
    step: 3,
    time: '~5 min',
    title: 'Download & install the Windows agent',
    description:
      'Run our lightweight (~15MB) Windows desktop agent on the PC connected to your USB or LAN printers.',
    tips: [
      'Install on the counter computer that stays powered on during business hours.',
      'Runs quietly in the system tray on Windows 10 and 11 with under 25MB RAM.',
    ],
  },
  {
    step: 4,
    time: '~2 min',
    title: 'Pair with Shop ID & Secret Key',
    description:
      'Copy your unique Shop ID and Secret Key from the Printers & Agent tab to establish an encrypted TLS spooler link.',
    tips: [
      'Rotate your Secret Key anytime from your dashboard if you replace counter hardware.',
      'Verify printer role mapping for Laser B&W, Color Ink-Tank, and 4×6 Photo trays.',
    ],
  },
  {
    step: 5,
    time: '~5 min',
    title: 'Print & display your counter QR standee',
    description:
      'Generate your branded QR poster straight from the dashboard. Print and place it on your counter, acrylic standee, or glass door.',
    tips: [
      'Print in high-resolution color on glossy or A4 laminated sheet.',
      'Place a second standee near the entrance so waiting customers upload ahead of time.',
    ],
  },
  {
    step: 6,
    time: 'Live',
    title: 'Take your first automated print order',
    description:
      'Scan the QR with your phone, upload a PDF, complete a UPI or gateway payment, and watch your printer start automatically.',
    tips: [
      'Run one test job before opening hours to verify tray alignment and paper stock.',
      'Point walk-in customers to the standee instead of sharing your personal phone number.',
    ],
  },
];

export const HARDWARE_COMPATIBILITY: Array<{
  brand: PrinterDevice['brand'];
  category: string;
  models: string;
}> = [
  {
    brand: 'Canon',
    category: 'Laser & Ink-Tank',
    models: 'LBP 2900B, LBP 6030, imageCLASS MF series, PIXMA G series',
  },
  {
    brand: 'Epson',
    category: 'Ink-Tank & Photo',
    models: 'EcoTank L3110, L3210, L3250, L805 (Photo 4×6), M100/M200 Mono',
  },
  {
    brand: 'HP',
    category: 'Laser & Smart Tank',
    models: 'LaserJet 1020 Plus, 1005 MFP, Smart Tank 580/585, Ink Tank 415',
  },
  {
    brand: 'Brother',
    category: 'Laser & InkBenefit',
    models: 'HL-L2321D, DCP-L2520D, DCP-T520W, DCP-T820DW',
  },
];

export const TESTIMONIALS = [
  {
    quote:
      'Counter rush reduced by 80%! Earlier, downloading files from WhatsApp took too much time. Now customers scan, upload, and print themselves without waiting.',
    shop: 'Maa Online Center',
    location: 'Raxaul, Bihar',
  },
  {
    quote:
      'Passport photo and resume features are outstanding. Customers prepare photos right on their phones, print them instantly, and payments arrive directly with zero hassle.',
    shop: 'Sharma Cyber Cafe',
    location: 'Patna, Bihar',
  },
  {
    quote:
      'HP LaserJet and Epson EcoTank both connected at the same time. B&W goes to laser and color goes to Epson automatically with 0% platform commission.',
    shop: 'Apex Digital Kendra',
    location: 'Varanasi, Uttar Pradesh',
  },
];

export type FaqCategory = 'all' | 'hardware' | 'payments' | 'security';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is',
    category: 'hardware',
    question: 'What is EzyPrint and how does auto print software work?',
    answer:
      'EzyPrint is an automated cloud printing platform for cyber cafes and print shops. Customers scan your counter QR code, upload documents from their smartphone browser, choose B&W/Color/duplex options, pay directly, and the job routes straight to your Windows printers in 3 to 5 seconds.',
  },
  {
    id: 'printers',
    category: 'hardware',
    question: 'Does this self-service printing software support all printer brands?',
    answer:
      'Yes. Any printer that prints from Windows via USB, LAN, or Wi-Fi works out of the box—including HP LaserJet, Canon LBP/PIXMA, Epson EcoTank & L805 Photo, Brother, and Ricoh copiers.',
  },
  {
    id: 'offline-error',
    category: 'hardware',
    question: 'How does the software handle offline or error-state printers and internet outages?',
    answer:
      'If a printer is offline or out of paper, the queue holds the paid job safely and can route it to an online fallback tray or alert the shopkeeper. During brief internet outages, pending jobs stay queued and resume automatically upon reconnection.',
  },
  {
    id: 'page-ranges',
    category: 'hardware',
    question: 'Can customers print specific page ranges, multiple copies, and duplex from mobile?',
    answer:
      'Yes. Our kiosk parses custom page ranges like "1, 3-5", multi-copy counts, duplex back-to-back printing, A4/Legal/A3 paper sizes, and 2-up/4-up handout layouts with live pricing before checkout.',
  },
  {
    id: 'payments-collect',
    category: 'payments',
    question: 'Which payment gateways are supported and how much commission is charged?',
    answer:
      'EzyPrint charges 0% commission on customer print revenue. Shops in India can accept Direct UPI QR (PhonePe, GPay, Paytm, BHIM), Razorpay, and Cashfree directly to their merchant account. International shops can accept PayPal and card payments in USD. Cash at Counter with one-tap dashboard approval is also built in.',
  },
  {
    id: 'free-demo',
    category: 'payments',
    question: 'Is there really a free demo trial? What is included?',
    answer:
      'Yes. New shops start with a risk-free trial with no credit card required, including 100 print jobs, your QR standee page, desktop agent pairing, UPI/gateway testing, and full dashboard analytics.',
  },
  {
    id: 'per-print',
    category: 'payments',
    question: 'Do shop owners pay per print or a flat subscription?',
    answer:
      'Paid plans are flat subscriptions (Monthly, 6 Months, 1 Year, or Lifetime one-time payment) with unlimited print jobs and zero per-page platform fees.',
  },
  {
    id: 'privacy',
    category: 'security',
    question: 'Are customer documents secure and private when using EzyPrint?',
    answer:
      'Yes. Customers never save your personal WhatsApp number or email sensitive certificates. Uploaded documents travel over encrypted TLS and are automatically purged from cloud storage and the local PC right after printing completes.',
  },
  {
    id: 'key-rotation',
    category: 'security',
    question: 'How do shop owners protect or rotate their desktop agent API connection?',
    answer:
      'Every shop receives a unique Shop ID and Secret Key. You can rotate the Secret Key anytime in the Printers & Agent dashboard tab to immediately revoke old agent pairings.',
  },
  {
    id: 'telegram',
    category: 'security',
    question: 'How does Telegram reporting and instant counter alerting work?',
    answer:
      'Vendors can enable instant sound chimes and browser alerts for incoming jobs, plus automated daily 10:00 PM profit statements listing total prints, UPI/gateway collections, and cash approvals.',
  },
];
