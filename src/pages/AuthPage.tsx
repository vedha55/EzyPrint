import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react';
import { api } from '../lib/api';
import { PRICING_PLANS } from '../shared/catalog';
import { formatCurrency } from '../shared/pricing';
import type { AuthSession, Currency, PlanId, ShopProfile } from '../shared/types';

interface AuthPageProps {
  currency: Currency;
  initialPlanId?: PlanId;
  onAuthenticated: (session: AuthSession, shop: ShopProfile, initialSecretKey?: string) => void;
}

export function AuthPage({ currency, initialPlanId = 'trial', onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup wizard fields
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [shopName, setShopName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [shopCurrency, setShopCurrency] = useState<Currency>(currency);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [planId, setPlanId] = useState<PlanId>(initialPlanId);

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleDemoLogin() {
    setError('');
    setBusy(true);
    try {
      const res = await api.demoLogin();
      onAuthenticated({ token: res.token, user: res.user }, res.shop);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open demo shop.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.login({ email: loginEmail, password: loginPassword });
      onAuthenticated({ token: res.token, user: res.user }, res.shop);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  function nextFromStep1() {
    setError('');
    if (ownerName.trim().length < 2) return setError('Please enter your full name.');
    if (!email.includes('@')) return setError('Please enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    setStep(2);
  }

  function nextFromStep2() {
    setError('');
    if (shopName.trim().length < 2) return setError('Please enter your shop display name.');
    if (!acceptedTerms) return setError('Please accept the privacy and terms policy to continue.');
    setStep(3);
  }

  async function handleCompleteSignup() {
    setError('');
    setBusy(true);
    try {
      const res = await api.register({
        ownerName,
        phone,
        email,
        password,
        shopName,
        city,
        address,
        currency: shopCurrency,
        planId,
      });
      onAuthenticated({ token: res.token, user: res.user }, res.shop, res.initialSecretKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="py-12 md:py-16 hero-wash min-h-[calc(100vh-4rem)]">
      <div className="max-w-lg mx-auto px-5">
        <div className="text-center mb-7">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F1F26]">
            {mode === 'login' ? 'Sign In to Vendor Console' : 'Register Your Print Shop'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {mode === 'login'
              ? 'Manage your live print queue, rates, QR standee, and payments.'
              : 'Start with a 7-day free trial or pick a flat plan.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-7 shadow-xs">
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`py-2 text-sm font-semibold rounded-md cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#0F1F26] shadow-xs' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); }}
              className={`py-2 text-sm font-semibold rounded-md cursor-pointer ${
                mode === 'signup' ? 'bg-white text-[#0F1F26] shadow-xs' : 'text-slate-600'
              }`}
            >
              Register Shop
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="demo@ezyprint.in"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                />
              </div>
              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                />
              </div>
              {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] disabled:opacity-60 rounded-xl cursor-pointer"
              >
                {busy ? 'Signing In…' : 'Sign In'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Step Indicator */}
              <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-100">
                <span className={step === 1 ? 'font-bold text-[#0D7377]' : 'text-slate-500'}>
                  1. Owner
                </span>
                <span className={step === 2 ? 'font-bold text-[#0D7377]' : 'text-slate-500'}>
                  2. Shop &amp; Terms
                </span>
                <span className={step === 3 ? 'font-bold text-[#0D7377]' : 'text-slate-500'}>
                  3. Plan
                </span>
                <span className="font-mono text-slate-400">Step {step}/3</span>
              </div>

              {step === 1 && (
                <div className="space-y-3.5">
                  <div>
                    <label htmlFor="su-name" className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      id="su-name"
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                    />
                  </div>
                  <div>
                    <label htmlFor="su-phone" className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                    <input
                      id="su-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                    />
                  </div>
                  <div>
                    <label htmlFor="su-email" className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                    <input
                      id="su-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="yourshop@gmail.com"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="su-pass" className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                      <div className="relative">
                        <input
                          id="su-pass"
                          type={showPass ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className="w-full pl-3 pr-9 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                        />
                        <button
                          type="button"
                          aria-label={showPass ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="su-confirm" className="block text-xs font-semibold text-slate-700 mb-1">Confirm</label>
                      <input
                        id="su-confirm"
                        type={showPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                      />
                    </div>
                  </div>
                  {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
                  <button
                    type="button"
                    onClick={nextFromStep1}
                    className="w-full py-2.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Next Step
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3.5">
                  <div>
                    <label htmlFor="su-shop" className="block text-xs font-semibold text-slate-700 mb-1">Shop Display Name</label>
                    <input
                      id="su-shop"
                      type="text"
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="e.g. Apex Digital Kendra"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="su-city" className="block text-xs font-semibold text-slate-700 mb-1">City / Region</label>
                      <input
                        id="su-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Patna, Bihar"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                      />
                    </div>
                    <div>
                      <label htmlFor="su-curr" className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
                      <select
                        id="su-curr"
                        value={shopCurrency}
                        onChange={(e) => setShopCurrency(e.target.value as Currency)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-[#0D7377]"
                      >
                        <option value="INR">INR (₹) · UPI / Razorpay</option>
                        <option value="USD">USD ($) · PayPal / Card</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="su-addr" className="block text-xs font-semibold text-slate-700 mb-1">Shop Address</label>
                    <input
                      id="su-addr"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Counter / Market address"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                    />
                  </div>
                  <label className="flex items-start gap-2.5 text-xs text-slate-600 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 accent-[#0D7377]"
                    />
                    <span>I agree to enable automatic file deletion after printing and follow EzyPrint terms.</span>
                  </label>
                  {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={nextFromStep2}
                      className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      Choose Plan
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    {PRICING_PLANS.map((p) => {
                      const active = planId === p.id;
                      const amt = shopCurrency === 'USD' ? p.priceUSD : p.priceINR;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlanId(p.id)}
                          className={`w-full text-left p-3 rounded-xl border flex items-center justify-between cursor-pointer ${
                            active
                              ? 'border-[#0D7377] bg-[#E9F5F5]'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-bold text-[#0F1F26] flex items-center gap-2">
                              {active && <Check className="w-4 h-4 text-[#0D7377]" />}
                              {p.name}
                            </div>
                            <div className="text-xs text-slate-500">{p.tagline} · {p.devicesLabel}</div>
                          </div>
                          <span className="font-mono text-sm font-bold text-[#0F1F26] tabular-nums">
                            {amt === 0 ? 'Free' : formatCurrency(amt, shopCurrency)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2.5 text-sm font-semibold border border-slate-300 rounded-xl text-slate-700 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCompleteSignup}
                      className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] disabled:opacity-60 rounded-xl cursor-pointer"
                    >
                      {busy ? 'Creating Shop…' : 'Launch Shop Dashboard'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* One-Click Demo Shop Access */}
          <div className="mt-6 pt-5 border-t border-slate-200 text-center">
            <p className="text-xs text-slate-500 mb-2.5">
              Want to explore the live vendor dashboard immediately?
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleDemoLogin}
              className="w-full py-2.5 text-sm font-semibold text-[#0F1F26] bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Open Demo Shop (Sharma Cyber Cafe)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
