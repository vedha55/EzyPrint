import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { PRICING_PLANS, FAQ_ITEMS } from '../shared/catalog';
import { calculateRoiSavings, formatCurrency } from '../shared/pricing';
import type { Currency, PlanId } from '../shared/types';

interface PricingPageProps {
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  onSelectPlan: (planId: PlanId) => void;
}

export function PricingPage({ currency, onCurrencyChange, onSelectPlan }: PricingPageProps) {
  const [dailyPages, setDailyPages] = useState(150);
  const [openFaq, setOpenFaq] = useState<string | null>('free-demo');
  const roi = calculateRoiSavings(dailyPages);
  const pricingFaqs = FAQ_ITEMS.filter((f) => f.category === 'payments' || f.id === 'printers');
  const paidPlans = PRICING_PLANS.filter((p) => p.id !== 'trial');

  return (
    <div className="py-14 md:py-18">
      <div className="max-w-[1200px] mx-auto px-5 md:px-6">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F1F26]">
            Simple pricing, <span className="text-[#0D7377]">serious value</span>
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Start free, then pick the flat plan that fits your shop. Zero per-print cuts, zero hidden charges.
          </p>

          {/* Currency / Region Toggle */}
          <div className="mt-6 inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => onCurrencyChange('INR')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                currency === 'INR'
                  ? 'bg-white text-[#0F1F26] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1F26]'
              }`}
            >
              India · INR (₹)
            </button>
            <button
              type="button"
              onClick={() => onCurrencyChange('USD')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                currency === 'USD'
                  ? 'bg-white text-[#0F1F26] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1F26]'
              }`}
            >
              Global · USD ($)
            </button>
          </div>
        </div>

        {/* Free Demo Banner */}
        <div className="mt-10 rounded-2xl border border-[#0D7377]/25 bg-[#E9F5F5] p-6 md:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <h2 className="font-display text-lg font-bold text-[#0F1F26]">
              48-Hour Free Demo — no card required
            </h2>
            <p className="mt-1 text-sm text-slate-700 leading-relaxed">
              Register your shop and a full demo activates instantly: QR page, desktop agent pairing, UPI / Razorpay / Cashfree / PayPal testing, and vendor dashboard. Test real print jobs before you pay.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectPlan('trial')}
            className="shrink-0 px-5 py-3 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl cursor-pointer whitespace-nowrap"
          >
            Start Free Demo →
          </button>
        </div>

        {/* 4 Paid Tiers */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {paidPlans.map((plan) => {
            const price = currency === 'USD' ? plan.priceUSD : plan.priceINR;
            const orig = currency === 'USD' ? plan.originalUSD : plan.originalINR;
            const discountPct = orig ? Math.round(((orig - price) / orig) * 100) : 0;
            const savings = orig ? orig - price : 0;
            const highlighted = plan.id === '6months';

            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 flex flex-col justify-between border bg-white ${
                  highlighted ? 'border-[#0D7377] ring-1 ring-[#0D7377]/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 min-h-[20px]">
                    <span className="text-xs font-medium text-slate-500">{plan.devicesLabel}</span>
                    {plan.badge && (
                      <span className="text-xs font-semibold text-[#0D7377]">{plan.badge}</span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#0F1F26]">{plan.name}</h3>
                  <p className="text-xs text-slate-500">{plan.tagline}</p>

                  <div className="mt-5">
                    <div className="flex items-baseline gap-2 flex-wrap tabular-nums">
                      {orig && (
                        <span className="text-sm text-slate-400 line-through">
                          {formatCurrency(orig, currency)}
                        </span>
                      )}
                      <span className="font-display text-3xl font-extrabold text-[#0F1F26]">
                        {formatCurrency(price, currency)}
                      </span>
                      <span className="text-xs text-slate-500">/ {plan.durationLabel}</span>
                    </div>
                    {discountPct > 0 && (
                      <p className="mt-1.5 text-xs font-semibold text-[#15803D] tabular-nums">
                        {discountPct}% off · Save {formatCurrency(savings, currency)}
                      </p>
                    )}
                  </div>

                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <p className="text-[11px] text-slate-500 mb-3">{plan.footnote}</p>
                  <button
                    type="button"
                    onClick={() => onSelectPlan(plan.id)}
                    className={`w-full py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                      highlighted
                        ? 'bg-[#0D7377] text-white hover:bg-[#095659]'
                        : 'bg-[#0F1F26] text-white hover:bg-slate-800'
                    }`}
                  >
                    Choose {plan.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          Indian payments via Direct UPI QR, Razorpay &amp; Cashfree (cards, netbanking, PhonePe, GPay, Paytm). International payments supported via PayPal in USD.
        </p>

        {/* ROI & Time Savings Calculator */}
        <section className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#0F1F26]">
              Calculate Your Shop&apos;s Time &amp; Cost Savings
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Eliminating manual WhatsApp downloads saves ~1.8 minutes per customer, stops duplicate print errors, and keeps 100% of revenue directly in your bank account.
            </p>

            <div className="mt-6">
              <div className="flex items-center justify-between text-sm mb-2">
                <label htmlFor="roi-slider" className="font-medium text-slate-700">
                  Daily Customer Print Volume
                </label>
                <span className="font-mono font-bold text-[#0D7377] tabular-nums">
                  {dailyPages} Pages / Day
                </span>
              </div>
              <input
                id="roi-slider"
                type="range"
                min={20}
                max={800}
                step={10}
                value={dailyPages}
                onChange={(e) => setDailyPages(Number(e.target.value))}
                className="w-full brand-range"
              />
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>20 (Small Counter)</span>
                <span>250 (Market Counter)</span>
                <span>800+ (Campus Hub)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="rounded-xl border border-slate-200 bg-[#F6F8F9] p-5">
              <div className="text-xs text-slate-500">Time Saved Monthly</div>
              <div className="mt-1 font-display text-3xl font-extrabold text-[#0F1F26] tabular-nums">
                ~{roi.hoursSavedMonthly} hrs
              </div>
              <div className="mt-1 text-xs text-slate-500">Freed from manual WhatsApp downloads</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F6F8F9] p-5">
              <div className="text-xs text-slate-500">Monthly Volume (0% Commission)</div>
              <div className="mt-1 font-display text-3xl font-extrabold text-[#15803D] tabular-nums">
                {currency === 'USD'
                  ? formatCurrency(roi.monthlyRevenueUSD, 'USD')
                  : formatCurrency(roi.monthlyRevenueINR, 'INR')}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {roi.monthlyPages.toLocaleString()} pages/mo · Direct to shop account
              </div>
            </div>
          </div>
        </section>

        {/* Pricing FAQs */}
        <section className="mt-14 max-w-3xl mx-auto">
          <h2 className="font-display text-2xl font-bold text-[#0F1F26] text-center">Pricing FAQs</h2>
          <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {pricingFaqs.map((item) => {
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
                    <ChevronDown className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${expanded ? 'rotate-180 text-[#0D7377]' : ''}`} />
                  </button>
                  {expanded && <p className="pb-4 text-sm text-slate-600 leading-relaxed">{item.answer}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
