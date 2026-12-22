import { Check, Printer } from 'lucide-react';
import type { AppRoute } from '../components/Navbar';
import { HARDWARE_COMPATIBILITY, SETUP_STEPS } from '../shared/catalog';

interface SetupPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function SetupPage({ onNavigate }: SetupPageProps) {
  return (
    <div className="py-14 md:py-18">
      <div className="max-w-[1200px] mx-auto px-5 md:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold text-[#0D7377] mb-2">Onboarding Guide</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F1F26] [text-wrap:balance]">
            From Signup to Auto-Print in 6 Simple Steps
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            No technician visit, no extra hardware, and no complex network routing. If your Windows PC prints today, it works with EzyPrint in under 20 minutes.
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
              onClick={() => onNavigate('pricing')}
              className="px-5 py-2.5 text-sm font-semibold text-[#0F1F26] bg-white border border-slate-300 hover:border-slate-400 rounded-xl cursor-pointer"
            >
              View Pricing Plans
            </button>
          </div>
        </div>

        <ol className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {SETUP_STEPS.map((item) => (
            <li key={item.step} className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#0D7377]">Step 0{item.step}</span>
                  <span className="text-slate-500 font-mono">{item.time}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#0F1F26]">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
              <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                {item.tips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        {/* Universal Hardware Compatibility Matrix */}
        <section className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0F1F26]">
                Universal Printer Hardware Compatibility
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                If your printer connects via USB, LAN, or Wi-Fi on Windows 10/11, it works out of the box.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 whitespace-nowrap">
              Windows 10 / 11 / Server · &lt;25 MB RAM
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HARDWARE_COMPATIBILITY.map((hw) => (
              <div key={hw.brand} className="rounded-xl border border-slate-200 bg-[#F6F8F9] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg font-bold text-[#0F1F26] flex items-center gap-2">
                    <Printer className="w-4 h-4 text-[#0D7377]" />
                    {hw.brand}
                  </span>
                  <span className="text-xs font-medium text-[#15803D]">Verified</span>
                </div>
                <div className="mt-1 text-xs font-medium text-slate-500">{hw.category}</div>
                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">{hw.models}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
