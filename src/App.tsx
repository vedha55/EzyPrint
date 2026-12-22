import { useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar, type AppRoute } from './components/Navbar';
import { api } from './lib/api';
import { AuthPage } from './pages/AuthPage';
import { ContactPage } from './pages/ContactPage';
import { DashboardPage } from './pages/DashboardPage';
import { FaqPage } from './pages/FaqPage';
import { FeaturesPage } from './pages/FeaturesPage';
import { HomePage } from './pages/HomePage';
import { KioskPage } from './pages/KioskPage';
import { PricingPage } from './pages/PricingPage';
import { SetupPage } from './pages/SetupPage';
import type { AuthSession, Currency, PlanId, PrintModule, ShopProfile } from './shared/types';

function readInitialUrlState(): { route: AppRoute; shopSlug?: string } {
  if (typeof window === 'undefined') return { route: 'home' };
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') as AppRoute | null;
  const shop = params.get('shop') ?? undefined;
  const valid: AppRoute[] = ['home', 'features', 'pricing', 'setup', 'faq', 'contact', 'kiosk', 'auth', 'dashboard'];
  if (view && valid.includes(view)) {
    return { route: view, shopSlug: shop };
  }
  return { route: 'home', shopSlug: shop };
}

export default function App() {
  const initial = readInitialUrlState();
  const [route, setRoute] = useState<AppRoute>(initial.route);
  const [currency, setCurrency] = useState<Currency>('INR');
  const [kioskModule, setKioskModule] = useState<PrintModule>('document');
  const [kioskShopSlug, setKioskShopSlug] = useState<string | undefined>(initial.shopSlug);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('trial');

  // Session token held strictly in React memory (never localStorage)
  const [session, setSession] = useState<AuthSession | null>(null);
  const [initialSecretKey, setInitialSecretKey] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route]);

  function navigate(next: AppRoute) {
    setRoute(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next === 'home') {
        url.searchParams.delete('view');
      } else {
        url.searchParams.set('view', next);
      }
      window.history.replaceState({}, '', url.toString());
    }
  }

  function handleOpenKioskModule(mod: PrintModule) {
    setKioskModule(mod);
    navigate('kiosk');
  }

  function handleSelectPlan(planId: PlanId) {
    setSelectedPlan(planId);
    navigate(session ? 'dashboard' : 'auth');
  }

  function handleAuthenticated(nextSession: AuthSession, _shop: ShopProfile, secretKey?: string) {
    setSession(nextSession);
    setInitialSecretKey(secretKey ?? null);
    navigate('dashboard');
  }

  async function handleLogout() {
    const token = session?.token ?? null;
    setSession(null);
    setInitialSecretKey(null);
    api.logout(token).catch(() => {});
    navigate('home');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F9] text-[#0F1F26]">
      <Navbar route={route} onNavigate={navigate} isAuthed={Boolean(session)} />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            currency={currency}
            onNavigate={navigate}
            onOpenKioskModule={handleOpenKioskModule}
            onSelectPlan={handleSelectPlan}
          />
        )}
        {route === 'features' && (
          <FeaturesPage
            currency={currency}
            onNavigate={navigate}
            onOpenKioskModule={handleOpenKioskModule}
          />
        )}
        {route === 'pricing' && (
          <PricingPage
            currency={currency}
            onCurrencyChange={setCurrency}
            onSelectPlan={handleSelectPlan}
          />
        )}
        {route === 'setup' && <SetupPage onNavigate={navigate} />}
        {route === 'faq' && <FaqPage onNavigate={navigate} />}
        {route === 'contact' && <ContactPage />}
        {route === 'kiosk' && (
          <KioskPage initialModule={kioskModule} shopSlug={kioskShopSlug} />
        )}
        {route === 'auth' && (
          <AuthPage
            currency={currency}
            initialPlanId={selectedPlan}
            onAuthenticated={handleAuthenticated}
          />
        )}
        {route === 'dashboard' &&
          (session ? (
            <DashboardPage
              token={session.token}
              initialSecretKey={initialSecretKey}
              onLogout={handleLogout}
              onOpenKiosk={(slug) => {
                setKioskShopSlug(slug);
                navigate('kiosk');
              }}
            />
          ) : (
            <AuthPage
              currency={currency}
              initialPlanId={selectedPlan}
              onAuthenticated={handleAuthenticated}
            />
          ))}
      </main>

      {route !== 'dashboard' && <Footer onNavigate={navigate} />}
    </div>
  );
}
