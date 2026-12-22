import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="no-print bg-[#0F1F26] text-slate-300 border-t border-[#1D323B]">
      <div className="max-w-[1220px] mx-auto px-5 md:px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl font-extrabold tracking-tight text-white cursor-pointer"
          >
            Ezy<span className="text-[#4CC3C7]">Print</span>
          </button>
          <p className="mt-3 text-sm text-slate-400 max-w-sm leading-relaxed">
            Smart QR self-service printing built for modern print shops and cyber cafes. Zero WhatsApp clutter, direct merchant payouts with 0% commission, and instant automatic routing.
          </p>
          <p className="mt-4 text-xs text-slate-400">
            Patna &amp; Raxaul, Bihar, India · support@ezyprint.in
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white mb-3.5">Platform</h3>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li><button type="button" onClick={() => onNavigate('features')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">Features</button></li>
            <li><button type="button" onClick={() => onNavigate('pricing')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">Pricing &amp; ROI</button></li>
            <li><button type="button" onClick={() => onNavigate('setup')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">How to Setup</button></li>
            <li><button type="button" onClick={() => onNavigate('kiosk')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">Customer Kiosk Demo</button></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white mb-3.5">Shop Owners</h3>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li><button type="button" onClick={() => onNavigate('auth')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">Sign In / Register</button></li>
            <li><button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">Vendor Dashboard</button></li>
            <li><button type="button" onClick={() => onNavigate('faq')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">FAQ</button></li>
            <li><button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#4CC3C7] transition-colors cursor-pointer">Contact Support</button></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#1D323B]">
        <div className="max-w-[1220px] mx-auto px-5 md:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© 2026 · EzyPrint · All rights reserved.</span>
          <span>Privacy · Auto-Delete Policy · Terms · 0% Print Commission</span>
        </div>
      </div>
    </footer>
  );
}
