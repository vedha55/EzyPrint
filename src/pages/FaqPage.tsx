import { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { AppRoute } from '../components/Navbar';
import { FAQ_ITEMS, type FaqCategory } from '../shared/catalog';

interface FaqPageProps {
  onNavigate: (route: AppRoute) => void;
}

const CATEGORIES: Array<{ id: FaqCategory; label: string }> = [
  { id: 'all', label: 'All Questions' },
  { id: 'hardware', label: 'Hardware & Setup' },
  { id: 'payments', label: 'Billing & Payments' },
  { id: 'security', label: 'Security & Privacy' },
];

export function FaqPage({ onNavigate }: FaqPageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FaqCategory>('all');
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const normalized = query.trim().toLowerCase();
  const filtered = FAQ_ITEMS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!normalized) return true;
    return (
      item.question.toLowerCase().includes(normalized) ||
      item.answer.toLowerCase().includes(normalized)
    );
  });

  return (
    <div className="py-14 md:py-18">
      <div className="max-w-3xl mx-auto px-5 md:px-6">
        <div className="text-center">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F1F26]">
            Frequently Asked Questions
          </h1>
          <p className="mt-2.5 text-slate-600">
            Everything you need to know as a walk-in customer or print shop owner.
          </p>
        </div>

        <div className="mt-8 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search answers (payments, offline, printers, security)..."
            aria-label="Search FAQ answers"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D7377]/30 focus:border-[#0D7377]"
          />
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-2" role="tablist" aria-label="FAQ categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                category === cat.id
                  ? 'bg-[#0F1F26] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl px-5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No answers matched “{query}”. Try another keyword or contact support.
            </div>
          ) : (
            filtered.map((item) => {
              const expanded = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenId(expanded ? null : item.id)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-semibold text-[#0F1F26] cursor-pointer"
                  >
                    <span>{item.question}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${expanded ? 'rotate-180 text-[#0D7377]' : ''}`} />
                  </button>
                  {expanded && <p className="pb-4 text-sm text-slate-600 leading-relaxed">{item.answer}</p>}
                </div>
              );
            })
          )}
        </div>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-[#F6F8F9] p-6 text-center">
          <h2 className="font-display text-lg font-bold text-[#0F1F26]">Still have questions?</h2>
          <p className="mt-1 text-sm text-slate-600">
            Our onboarding desk helps configure printers, UPI, and Razorpay webhooks in minutes.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-4 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-xl text-[#0F1F26] hover:border-slate-400 cursor-pointer"
            >
              Contact Support Desk
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="px-4 py-2 text-sm font-semibold bg-[#0D7377] hover:bg-[#095659] text-white rounded-xl cursor-pointer"
            >
              Start 7-Day Free Trial
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
