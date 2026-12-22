import { useState } from 'react';
import { ArrowRight, Check, CreditCard, Printer, ShieldCheck, Smartphone } from 'lucide-react';
import type { AppRoute } from '../components/Navbar';
import { FEATURE_MODULES } from '../shared/catalog';
import { formatCurrency } from '../shared/pricing';
import type { Currency, PrintModule } from '../shared/types';

interface FeaturesPageProps {
  currency: Currency;
  onNavigate: (route: AppRoute) => void;
  onOpenKioskModule: (module: PrintModule) => void;
}

export function FeaturesPage({ currency, onNavigate, onOpenKioskModule }: FeaturesPageProps) {
  const [selectedId, setSelectedId] = useState(FEATURE_MODULES[0].id);
  const current = FEATURE_MODULES.find((m) => m.id === selectedId) ?? FEATURE_MODULES[0];
  const samplePrice = currency === 'USD' ? current.samplePriceUSD : current.samplePriceINR;

  return (
    <div className="py-14 md:py-18">
      <div className="max-w-[1200px] mx-auto px-5 md:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold text-[#0D7377] mb-2">Platform Capabilities</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F1F26] [text-wrap:balance]">
            Everything Your Cyber Cafe Needs — In One Unified Platform
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            From touchless QR uploads and multi-gateway digital payments to dual-printer hardware routing, replace WhatsApp chaos with a fully automated self-service print station.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl cursor-pointer"
            >
              Start 48-Hour Free Demo
            </button>
            <button
              type="button"
              onClick={() => onNavigate('setup')}
              className="px-5 py-2.5 text-sm font-semibold text-[#0F1F26] bg-white border border-slate-300 hover:border-slate-400 rounded-xl cursor-pointer"
            >
              How to Setup in 5 Min
            </button>
          </div>
        </div>

        {/* 7-Format Interactive Switcher */}
        <section className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="font-display text-2xl font-bold text-[#0F1F26]">
            Self-Service Print Formats &amp; Tools
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Select any format below to see how EzyPrint prepares, prices, and routes the job.
          </p>

          <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Print formats">
            {FEATURE_MODULES.map((mod) => {
              const active = mod.id === selectedId;
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(mod.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0D7377] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {mod.label}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <h3 className="font-display text-2xl font-bold text-[#0F1F26]">{current.title}</h3>
              <p className="mt-2.5 text-slate-600 leading-relaxed">{current.description}</p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                {current.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs font-medium text-slate-500">{current.spec}</p>
              <button
                type="button"
                onClick={() => onOpenKioskModule(current.kioskModule)}
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0D7377] hover:text-[#095659] cursor-pointer"
              >
                Open in live customer kiosk
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#F6F8F9] p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Sample Kiosk Job</span>
                <span className="font-mono text-[#15803D]">Spooler Ready</span>
              </div>
              <div className="mt-3 font-mono text-sm font-semibold text-[#0F1F26] break-all">
                {current.sampleFile}
              </div>
              <div className="mt-1.5 text-xs text-slate-600">{current.sampleMeta}</div>
              <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500">Calculated Total</span>
                <span className="font-mono text-xl font-bold text-[#0F1F26] tabular-nums">
                  {samplePrice === 0 ? 'Auto-Route' : formatCurrency(samplePrice, currency)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Three Core Pillars with Workspace Image */}
        <section className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 min-h-[280px]">
            <img
              src="/src/assets/images/shop_workspace_desk_1797946769616.jpg"
              alt="Desktop laser printer and color ink-tank printer outputting documents beside a laptop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200 flex flex-col justify-center">
            {[
              {
                icon: Smartphone,
                title: 'Zero-touch printing for customers',
                body: 'Each shop gets a unique scannable QR standee. PDFs, images, resumes, and ID scans upload directly over HTTPS without any app install or saved phone numbers.',
              },
              {
                icon: CreditCard,
                title: 'Multi-gateway direct payments (0% commission)',
                body: 'Accept Direct UPI QR (PhonePe, GPay, Paytm, BHIM), Razorpay, and Cashfree in India, or PayPal and cards internationally—plus Counter Cash with one-tap vendor approval.',
              },
              {
                icon: Printer,
                title: 'Universal Win32 Spooler & multi-tray sync',
                body: 'Lightweight 15MB Windows agent (<25MB RAM) compatible with Canon LBP, HP LaserJet, Epson EcoTank & L805 Photo, and Brother printers with automatic failover.',
              },
              {
                icon: ShieldCheck,
                title: 'Strict auto-delete privacy & webhook verification',
                body: 'HMAC-verified payment callbacks release jobs only after confirmed payment. Uploaded files erase automatically after printing completes.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="py-5 flex items-start gap-4">
                  <Icon className="w-5 h-5 text-[#0D7377] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F1F26]">{item.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
