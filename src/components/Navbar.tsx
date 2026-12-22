import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppRoute = 'home' | 'features' | 'pricing' | 'setup' | 'faq' | 'contact' | 'kiosk' | 'auth' | 'dashboard';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isAuthed: boolean;
}

const NAV_LINKS: Array<{ route: AppRoute; label: string }> = [
  { route: 'features', label: 'Features' },
  { route: 'pricing', label: 'Pricing' },
  { route: 'setup', label: 'How to Setup' },
  { route: 'kiosk', label: 'Print Kiosk' },
  { route: 'contact', label: 'Contact' },
];

export function Navbar({ route, onNavigate, isAuthed }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleGo = (target: AppRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 no-print bg-white/95 backdrop-blur-md border-b border-[#DFE6E9]">
      <div className="max-w-[1220px] mx-auto px-5 md:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => handleGo('home')}
          className="font-display text-xl font-extrabold tracking-tight text-[#0F1F26] hover:text-[#0D7377] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]/40 rounded"
        >
          Ezy<span className="text-[#0D7377]">Print</span>
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleGo(item.route)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                  active
                    ? 'text-[#0D7377] border-[#0D7377]'
                    : 'text-[#475B63] border-transparent hover:text-[#0F1F26] hover:border-[#BFCED3]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleGo(isAuthed ? 'dashboard' : 'auth')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377]/50"
          >
            {isAuthed ? 'Dashboard' : 'Start Free Trial'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#334C56] hover:bg-[#EEF3F4] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#DFE6E9] bg-white px-5 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleGo(item.route)}
              className={`block w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium ${
                route === item.route
                  ? 'bg-[#E9F5F5] text-[#0D7377] font-semibold'
                  : 'text-[#334C56] hover:bg-[#F6F8F9]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleGo('faq')}
            className="block w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#334C56] hover:bg-[#F6F8F9]"
          >
            FAQ
          </button>
          <div className="pt-2 border-t border-[#EEF3F4]">
            <button
              type="button"
              onClick={() => handleGo(isAuthed ? 'dashboard' : 'auth')}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl"
            >
              {isAuthed ? 'Open Vendor Dashboard' : 'Start Free Trial'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
