import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  IdCard,
  Printer,
  ShieldCheck,
  Trash2,
  UserSquare2,
  X,
  Zap,
} from 'lucide-react';
import type { AppRoute } from '../components/Navbar';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { api, type NetworkStats } from '../lib/api';
import { FAQ_ITEMS, PRICING_PLANS, TESTIMONIALS } from '../shared/catalog';
import { formatCurrency } from '../shared/pricing';
import type { Currency, PlanId, PrintModule } from '../shared/types';

interface HomePageProps {
  currency: Currency;
  onNavigate: (route: AppRoute) => void;
  onOpenKioskModule: (module: PrintModule) => void;
  onSelectPlan: (planId: PlanId) => void;
}

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Scan Counter QR',
    sub: 'Any phone camera',
    heading: 'Counter Kiosk Session Active',
    detail: 'No mobile app install or saved WhatsApp contact needed. Opens your branded EzyPrint kiosk instantly.',
    tray: 'Session RX-412 · Ready',
    spooler: 'Spooler Standby',
  },
  {
    num: '02',
    title: 'Upload & Customize',
    sub: 'PDF, Photo, ID, CV',
    heading: 'Admit_Card_2026.pdf · 2 Pages',
    detail: 'Automatic page detection with B&W or Color toggle, duplex saving, page ranges, and live pricing.',
    tray: 'Quote: ₹4.00 · B&W Duplex',
    spooler: 'Encrypted Transfer',
  },
  {
    num: '03',
    title: 'Pay Directly',
    sub: 'UPI, Cards, Cash',
    heading: 'Zero-Commission Checkout',
    detail: 'Money settles directly via UPI QR, Razorpay, Cashfree, PayPal, or counter cash approval.',
    tray: 'Payment Verified · 0% Fee',
    spooler: 'Dispatching Print Token',
  },
  {
    num: '04',
    title: 'Auto-Print & Purge',
    sub: 'Hands-free output',
    heading: 'Printing on HP LaserJet 1020',
    detail: 'Routes B&W to Laser, Color to Ink-Tank, and 4×6 photos to Glossy tray, then erases the file automatically.',
    tray: '2/2 Sheets Outputted',
    spooler: 'Auto-Delete Complete',
  },
];

export function HomePage({ currency, onNavigate, onOpenKioskModule, onSelectPlan }: HomePageProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<string | null>(FAQ_ITEMS[0].id);
  const [stats, setStats] = useState<NetworkStats | null>(null);

  useEffect(() => {
    api.getPublicStats().then(setStats).catch(() => {});
  }, []);

  const step = WORKFLOW_STEPS[activeStep];
  const kioskDemoUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?view=kiosk&shop=sharma-cyber-cafe` : 'https://ezyprint.in/kiosk';
  const featuredPlans = PRICING_PLANS.filter((p) => ['trial', 'monthly', '6months'].includes(p.id));

  return (
    <div>
      {/* Hero Section — Architectural Grid + Deep Pine Counter Terminal */}
      <section className="hero-wash border-b border-[#DFE6E9]">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6 pt-12 pb-14 md:pt-16 md:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Block */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#0D7377] mb-3">
                Self-Service Cloud Printing for Print Shops
              </p>
              <h1 className="font-display font-extrabold tracking-tight text-[#0F1F26] text-[clamp(2.4rem,4.3vw,3.75rem)] leading-[1.06] [text-wrap:balance]">
                Scan. Pay. Print.{' '}
                <span className="text-[#0D7377]">Done in seconds.</span>
              </h1>
              <p className="mt-5 text-base md:text-[17px] text-[#475B63] leading-relaxed max-w-[54ch]">
                Replace WhatsApp queues with EzyPrint. Customers scan your counter QR code, upload PDFs, passport photos, or resumes, pay directly with 0% commission, and collect auto-printed sheets—with automatic file deletion.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl transition-colors cursor-pointer"
                >
                  Start 7-Day Free Trial
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('kiosk')}
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-[#0F1F26] hover:text-[#0D7377] border-b border-[#0F1F26]/30 hover:border-[#0D7377] transition-colors cursor-pointer"
                >
                  Try Live Kiosk Demo
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#475B63]">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#0D7377]" />
                  3–5s auto-routing
                </span>
                <span aria-hidden="true" className="text-[#BFCED3]">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
                  No WhatsApp needed
                </span>
                <span aria-hidden="true" className="text-[#BFCED3]">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 text-[#5D747E]" />
                  Auto-delete privacy
                </span>
              </div>
              <p className="mt-3 text-xs text-[#5D747E]">
                No card required · Works with HP, Canon, Epson &amp; Brother on Windows 10/11
              </p>
            </div>

            {/* Right Column: Deep-Pine EzyPrint Counter Terminal Showcase */}
            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl bg-[#0F1F26] border border-[#1D323B] overflow-hidden flex flex-col">
                <div className="relative h-60 sm:h-72 lg:flex-1 lg:min-h-[260px] bg-[#162932]">
                  <img
                    src="/src/assets/images/hero_print_kiosk_1797946766498.jpg"
                    alt="Modern print shop counter with QR standee, smartphone scanning, and dual printers"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F1F26] via-[#0F1F26]/25 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                    <div>
                      <div className="font-mono text-[11px] text-[#7BD3D6]">
                        Counter 01 · Step {step.num}
                      </div>
                      <div className="font-display text-lg font-bold text-white leading-snug">
                        {step.heading}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('kiosk')}
                      className="shrink-0 text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#0D7377] text-white hover:bg-[#118A8E] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Open Kiosk
                    </button>
                  </div>
                </div>

                {/* Integrated Dark Terminal Footer with Live QR */}
                <div className="p-5 flex items-center gap-4 border-t border-[#1D323B]">
                  <div className="shrink-0 p-1.5 rounded-xl bg-white">
                    <QrCodeSvg value={kioskDemoUrl} size={78} darkColor="#0F1F26" alt="Live EzyPrint kiosk QR code" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-300 leading-relaxed">{step.detail}</p>
                    <div className="mt-2.5 pt-2.5 border-t border-[#1D323B] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                      <span className="text-slate-300">{step.tray}</span>
                      <span className="text-[#4CC3C7] font-medium">{step.spooler}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Step Interactive Workflow Ribbon */}
          <div
            className="mt-10 rounded-2xl border border-[#DFE6E9] bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E6ECEF] overflow-hidden"
            role="tablist"
            aria-label="How EzyPrint works"
          >
            {WORKFLOW_STEPS.map((item, idx) => {
              const active = idx === activeStep;
              return (
                <button
                  key={item.num}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveStep(idx)}
                  className={`text-left px-5 py-4 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'bg-[#E9F5F5]/75 border-[#0D7377]'
                      : 'bg-white border-transparent hover:bg-[#F6F8F9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        active ? 'text-[#0D7377]' : 'text-[#738A94]'
                      }`}
                    >
                      {item.num}
                    </span>
                    <span className="text-[11px] text-[#5D747E] truncate">{item.sub}</span>
                  </div>
                  <div className="mt-1 font-display text-sm font-bold text-[#0F1F26] leading-tight">
                    {item.title}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dark Pine Proof Metrics Band */}
      <section className="bg-[#0F1F26] text-white border-b border-[#1D323B]">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6 py-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            <div>
              <div className="text-xs text-slate-400">Connected Shops</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {stats ? `${stats.connectedShops}+` : '500+'}
              </div>
              <div className="text-xs text-slate-400">Print Shops &amp; Cafes</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Pages Processed</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {stats ? `${stats.pagesPrinted.toLocaleString()}+` : '380,000+'}
              </div>
              <div className="text-xs text-slate-400">Without WhatsApp</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Average Spool</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                ~{stats ? stats.avgSpeedSec.toFixed(1) : '4.2'}s
              </div>
              <div className="text-xs text-slate-400">Scan to Tray Output</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Uptime Target</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                99.9%
              </div>
              <div className="text-xs text-slate-400">Monitored Core</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Platform Cut</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#4CC3C7] tabular-nums">
                0% Fee
              </div>
              <div className="text-xs text-slate-400">Direct Merchant Payout</div>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Bento Capabilities Grid */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#0D7377] mb-2">Built-In Kiosk Suite</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F1F26] [text-wrap:balance]">
                Four Self-Service Tools in Every Counter QR
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('features')}
              className="text-sm font-semibold text-[#0D7377] hover:text-[#095659] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Explore all capabilities
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Marquee Feature 1 — Col Span 7 */}
            <div className="lg:col-span-7 rounded-2xl border border-[#DFE6E9] bg-[#F6F8F9] p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <FileText className="w-6 h-6 text-[#0D7377]" />
                  <span className="text-xs font-mono text-[#5D747E]">Direct Win32 Routing</span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-bold text-[#0F1F26]">
                  01. Instant PDF &amp; Document Spooling
                </h3>
                <p className="mt-2.5 text-sm sm:text-base text-[#475B63] leading-relaxed max-w-[54ch]">
                  Customers pick B&amp;W or Color, duplex saving, custom page ranges, and paper sizes right from their mobile browser. Jobs auto-route to your fast Laser printer or Color Ink-Tank with live quote calculation before payment.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#DFE6E9] flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#5D747E]">PDF · DOCX · JPG · PNG · Multi-copy</span>
                <button
                  type="button"
                  onClick={() => onOpenKioskModule('document')}
                  className="text-sm font-semibold text-[#0D7377] hover:text-[#095659] whitespace-nowrap cursor-pointer"
                >
                  Launch PDF tool →
                </button>
              </div>
            </div>

            {/* Secondary Feature 2 — Col Span 5 */}
            <div className="lg:col-span-5 rounded-2xl border border-[#DFE6E9] bg-[#E9F5F5]/65 p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <UserSquare2 className="w-6 h-6 text-[#0D7377]" />
                  <span className="text-xs font-mono text-[#5D747E]">4×6 Glossy Grid</span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-[#0F1F26]">
                  02. Passport Photo Studio
                </h3>
                <p className="mt-2 text-sm text-[#334C56] leading-relaxed">
                  Swap plain backgrounds to Pure White, Studio Blue, Official Red, or Light Gray. Export 3, 6, 9, or 12-photo grids with scissor cut guides straight to your photo printer.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#C4DDDD] flex items-center justify-between">
                <span className="text-xs text-[#334C56]">101 × 152 mm print-ready</span>
                <button
                  type="button"
                  onClick={() => onOpenKioskModule('passport')}
                  className="text-sm font-semibold text-[#0D7377] hover:text-[#095659] whitespace-nowrap cursor-pointer"
                >
                  Open studio →
                </button>
              </div>
            </div>

            {/* Secondary Feature 3 — Col Span 5 */}
            <div className="lg:col-span-5 rounded-2xl border border-[#DFE6E9] bg-white p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <IdCard className="w-6 h-6 text-[#0D7377]" />
                  <span className="text-xs font-mono text-[#5D747E]">Front + Back A4</span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-[#0F1F26]">
                  03. ID Card &amp; Aadhaar Xerox
                </h3>
                <p className="mt-2 text-sm text-[#475B63] leading-relaxed">
                  Capture front and back sides on mobile, enhance legibility with Magic Contrast, and print both sides neatly aligned on a single A4 page.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#E6ECEF] flex items-center justify-between">
                <span className="text-xs text-[#5D747E]">Auto-crop &amp; contrast</span>
                <button
                  type="button"
                  onClick={() => onOpenKioskModule('id_card')}
                  className="text-sm font-semibold text-[#0D7377] hover:text-[#095659] whitespace-nowrap cursor-pointer"
                >
                  Try ID xerox →
                </button>
              </div>
            </div>

            {/* Marquee Feature 4 — Col Span 7 */}
            <div className="lg:col-span-7 rounded-2xl border border-[#DFE6E9] bg-[#0F1F26] text-white p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <Printer className="w-6 h-6 text-[#4CC3C7]" />
                  <span className="text-xs font-mono text-slate-400">Dual-Printer + Resume Maker</span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-bold text-white">
                  04. Smart Printer Routing &amp; Instant Resume Builder
                </h3>
                <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed max-w-[54ch]">
                  Walk-in students can compose a clean A4 resume in seconds, pay via UPI, Razorpay, Cashfree, or PayPal, and have every job routed automatically to the right tray with zero staff intervention.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#1D323B] flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">HP · Canon · Epson · Brother compatible</span>
                <button
                  type="button"
                  onClick={() => onOpenKioskModule('resume')}
                  className="text-sm font-semibold text-[#4CC3C7] hover:text-[#7BD3D6] whitespace-nowrap cursor-pointer"
                >
                  Open resume maker →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* High-Contrast Split Comparison */}
      <section className="py-16 md:py-20 bg-[#F6F8F9] border-y border-[#DFE6E9]">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F1F26] [text-wrap:balance]">
              Stop Running Your Counter Over WhatsApp
            </h2>
            <p className="mt-2.5 text-[#475B63]">
              Keep personal chats private, prevent counter PC clutter, and eliminate payment screenshot confusion.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-2xl border border-[#DFE6E9] bg-[#EEF3F4] p-7">
              <h3 className="font-display text-lg font-bold text-[#334C56]">
                Manual WhatsApp Counter
              </h3>
              <ul className="mt-5 space-y-3.5 text-sm text-[#475B63]">
                {[
                  'Customers must save your personal phone number just to print one page.',
                  'Counter PC collects unknown chat downloads and risks malware.',
                  'Staff spend minutes opening files, cropping IDs, and counting copies.',
                  'Sensitive certificates remain stuck inside your downloads folder.',
                  'Disputes over cash change and fake payment screenshots slow queues.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-[#0F1F26] text-white border border-[#1D323B] p-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-white">
                  EzyPrint Automated Counter
                </h3>
                <span className="text-xs font-semibold text-[#4CC3C7]">Recommended</span>
              </div>
              <ul className="mt-5 space-y-3.5 text-sm text-slate-200">
                {[
                  'Zero personal numbers shared—customers scan a single counter QR.',
                  'Files auto-spool straight to your Windows printers without manual clicks.',
                  'Direct upfront payments with 0% commission (UPI, Razorpay, Cashfree, PayPal, Cash).',
                  'Automatic purge deletes customer documents right after printing finishes.',
                  'Instant counter audio chimes and daily Telegram revenue summaries.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <Check className="w-4 h-4 text-[#4CC3C7] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#0D7377] mb-2">Flat Pricing · 0% Cut</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F1F26]">
                Keep 100% of Every Print You Sell
              </h2>
              <p className="mt-2 text-[#475B63]">
                Start free, then choose a flat plan designed for your daily print volume.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="text-sm font-semibold text-[#0D7377] hover:text-[#095659] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Full pricing &amp; ROI calculator
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {featuredPlans.map((plan) => {
              const price = currency === 'USD' ? plan.priceUSD : plan.priceINR;
              const popular = plan.id === '6months';
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between border ${
                    popular ? 'border-[#0D7377] bg-[#E9F5F5]/55' : 'border-[#DFE6E9] bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#5D747E]">{plan.durationLabel}</span>
                      {plan.badge && <span className="font-semibold text-[#0D7377]">{plan.badge}</span>}
                    </div>
                    <h3 className="mt-2 font-display text-xl font-bold text-[#0F1F26]">{plan.name}</h3>
                    <p className="text-sm text-[#5D747E]">{plan.tagline}</p>
                    <div className="mt-5 font-mono text-3xl font-bold text-[#0F1F26] tabular-nums">
                      {price === 0 ? 'Free' : formatCurrency(price, currency)}
                      {price > 0 && (
                        <span className="font-sans text-sm font-normal text-[#5D747E]"> / {plan.durationLabel}</span>
                      )}
                    </div>
                    <ul className="mt-6 space-y-2.5 text-sm text-[#334C56]">
                      {plan.features.slice(0, 5).map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-[#0D7377] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPlan(plan.id)}
                    className={`mt-7 w-full py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                      popular
                        ? 'bg-[#0D7377] text-white hover:bg-[#095659]'
                        : 'bg-[#0F1F26] text-white hover:bg-[#1E3540]'
                    }`}
                  >
                    {plan.id === 'trial' ? 'Start Free Demo' : `Choose ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 md:py-20 border-t border-[#DFE6E9] bg-[#F6F8F9]">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F1F26]">
            Trusted by Print Shops Across India
          </h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <figure key={t.shop} className="rounded-2xl border border-[#DFE6E9] bg-white p-6 flex flex-col justify-between">
                <blockquote className="text-sm text-[#334C56] leading-relaxed">“{t.quote}”</blockquote>
                <figcaption className="mt-5 pt-4 border-t border-[#E6ECEF] flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-[#0F1F26]">{t.shop}</div>
                    <div className="text-[#5D747E]">{t.location}</div>
                  </div>
                  <span className="text-[#15803D] font-medium">Verified Shop</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="py-16 md:py-20 bg-white border-t border-[#DFE6E9]">
        <div className="max-w-3xl mx-auto px-5 md:px-6">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F1F26]">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-[#475B63]">Everything shop owners ask before switching to EzyPrint.</p>
          </div>
          <div className="mt-8 divide-y divide-[#DFE6E9] border-y border-[#DFE6E9]">
            {FAQ_ITEMS.slice(0, 5).map((item) => {
              const expanded = openFaq === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenFaq(expanded ? null : item.id)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-semibold text-[#0F1F26] cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#5D747E] transition-transform ${expanded ? 'rotate-180 text-[#0D7377]' : ''}`}
                    />
                  </button>
                  {expanded && (
                    <p className="pb-4 text-sm text-[#475B63] leading-relaxed">{item.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-6 text-center text-sm">
            <button
              type="button"
              onClick={() => onNavigate('faq')}
              className="font-semibold text-[#0D7377] hover:text-[#095659] cursor-pointer"
            >
              View all questions →
            </button>
          </div>
        </div>
      </section>

      {/* Final Electric-Teal CTA Banner */}
      <section className="py-16 bg-[#0D7377] text-white">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
              Ready to Automate Your Print Counter with EzyPrint?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#D7F0F0]">
              No card required · Fast setup in under 20 minutes · 0% commission on print revenue.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-5 py-3 text-sm font-semibold bg-white text-[#0F1F26] hover:bg-[#E9F5F5] rounded-xl cursor-pointer transition-colors"
            >
              Start Free Trial
            </button>
            <button
              type="button"
              onClick={() => onNavigate('kiosk')}
              className="px-5 py-3 text-sm font-semibold bg-[#0F1F26]/30 hover:bg-[#0F1F26]/50 text-white border border-white/30 rounded-xl cursor-pointer transition-colors"
            >
              Try Live Counter Demo
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
