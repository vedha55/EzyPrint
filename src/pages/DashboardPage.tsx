import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Bell,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  LayoutList,
  LogOut,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GatewaysTab } from '../components/dashboard/GatewaysTab';
import { PrintersTab } from '../components/dashboard/PrintersTab';
import { StandeeTab } from '../components/dashboard/StandeeTab';
import { api, type VendorOverview } from '../lib/api';
import { playOrderChime } from '../lib/audio';
import { PRICING_PLANS } from '../shared/catalog';
import { formatCurrency } from '../shared/pricing';
import type { Currency, JobStatus, PlanId, PrintJob, ShopProfile } from '../shared/types';

type DashTab = 'queue' | 'printers' | 'standee' | 'rates' | 'gateways' | 'alerts' | 'billing';

interface DashboardPageProps {
  token: string;
  initialSecretKey: string | null;
  onLogout: () => void;
  onOpenKiosk: (shopSlug: string) => void;
}

const SIDEBAR_ITEMS: Array<{ id: DashTab; label: string; icon: typeof LayoutList }> = [
  { id: 'queue', label: 'Live Print Queue', icon: LayoutList },
  { id: 'standee', label: 'QR Standee', icon: QrCode },
  { id: 'printers', label: 'Printers & Agent', icon: Printer },
  { id: 'rates', label: 'Print Rates', icon: IndianRupee },
  { id: 'gateways', label: 'Gateways & Webhooks', icon: CreditCard },
  { id: 'alerts', label: 'Telegram & Privacy', icon: Bell },
  { id: 'billing', label: 'Plan & Invoices', icon: ShieldCheck },
];

const STATUS_FILTERS: Array<{ id: 'all' | JobStatus; label: string }> = [
  { id: 'all', label: 'All Jobs' },
  { id: 'PENDING_APPROVAL', label: 'Pending Approval' },
  { id: 'PRINTING', label: 'Printing' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

export function DashboardPage({ token, initialSecretKey, onLogout, onOpenKiosk }: DashboardPageProps) {
  const [tab, setTab] = useState<DashTab>('queue');
  const [data, setData] = useState<VendorOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | JobStatus>('all');
  const [revealedSecretKey, setRevealedSecretKey] = useState<string | null>(initialSecretKey);
  const [audioOn, setAudioOn] = useState(true);
  const prevJobCountRef = useRef<number | null>(null);

  // Rates editor state
  const [ratesDraft, setRatesDraft] = useState<ShopProfile['rates'] | null>(null);
  const [currencyDraft, setCurrencyDraft] = useState<Currency>('INR');
  const [ratesSaved, setRatesSaved] = useState('');

  // Alerts editor state
  const [notifDraft, setNotifDraft] = useState<ShopProfile['notifications'] | null>(null);
  const [alertsSaved, setAlertsSaved] = useState('');

  const [upgradingPlan, setUpgradingPlan] = useState<PlanId | null>(null);

  const fetchOverview = useCallback(async () => {
    try {
      const overview = await api.getVendorOverview(token);
      if (
        prevJobCountRef.current !== null &&
        overview.jobs.length > prevJobCountRef.current &&
        audioOn
      ) {
        playOrderChime();
      }
      prevJobCountRef.current = overview.jobs.length;
      setData(overview);
      setRatesDraft((prev) => prev ?? overview.shop.rates);
      setCurrencyDraft(overview.shop.currency);
      setNotifDraft((prev) => prev ?? overview.shop.notifications);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, audioOn]);

  useEffect(() => {
    fetchOverview();
    const timer = window.setInterval(fetchOverview, 3000);
    return () => window.clearInterval(timer);
  }, [fetchOverview]);

  async function handleJobAction(jobId: string, action: 'approve' | 'retry' | 'cancel' | 'purge_file') {
    await api.jobAction(token, jobId, action);
    fetchOverview();
  }

  async function handleSaveRates(e: FormEvent) {
    e.preventDefault();
    if (!ratesDraft) return;
    setRatesSaved('');
    const res = await api.updateRates(token, ratesDraft, currencyDraft);
    setData((prev) => (prev ? { ...prev, shop: res.shop } : prev));
    setRatesSaved('Print rates updated live for all QR customers.');
  }

  async function handleSaveAlerts(e: FormEvent) {
    e.preventDefault();
    if (!notifDraft) return;
    setAlertsSaved('');
    const res = await api.updateNotifications(token, notifDraft);
    setData((prev) => (prev ? { ...prev, shop: res.shop } : prev));
    setAlertsSaved('Notification & privacy rules saved.');
  }

  async function handleUpgradePlan(planId: PlanId) {
    if (!data) return;
    setUpgradingPlan(planId);
    try {
      const gw = data.shop.currency === 'USD' ? 'paypal' : 'razorpay';
      const res = await api.upgradeSubscription(token, planId, gw);
      setData((prev) =>
        prev
          ? {
              ...prev,
              shop: res.shop,
              invoices: [res.invoice, ...prev.invoices],
            }
          : prev
      );
    } finally {
      setUpgradingPlan(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 md:px-6 py-16 text-center text-sm text-slate-500">
        Loading vendor dashboard…
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="max-w-lg mx-auto px-5 py-16 text-center">
        <h1 className="font-display text-xl font-bold text-[#0F1F26]">Dashboard Unavailable</h1>
        <p className="mt-2 text-sm text-rose-600">{error}</p>
        <button
          type="button"
          onClick={onLogout}
          className="mt-4 px-4 py-2 text-sm font-semibold bg-[#0F1F26] text-white rounded-xl cursor-pointer"
        >
          Return to Sign In
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { shop, jobs, paymentLogs, invoices, metrics, gatewayEnvStatus } = data;
  const filteredJobs =
    statusFilter === 'all' ? jobs : jobs.filter((j) => j.status === statusFilter);
  const currentPlan = PRICING_PLANS.find((p) => p.id === shop.subscription.planId) ?? PRICING_PLANS[0];

  function statusLabel(status: PrintJob['status']): { text: string; cls: string } {
    switch (status) {
      case 'PENDING_APPROVAL':
        return { text: 'Needs Approval', cls: 'text-amber-700 font-semibold' };
      case 'QUEUED':
        return { text: 'Queued', cls: 'text-sky-700 font-semibold' };
      case 'PRINTING':
        return { text: 'Printing', cls: 'text-[#0D7377] font-semibold' };
      case 'COMPLETED':
        return { text: 'Completed', cls: 'text-[#15803D] font-semibold' };
      case 'CANCELLED':
        return { text: 'Cancelled', cls: 'text-slate-500 font-medium' };
      case 'FAILED':
        return { text: 'Failed', cls: 'text-rose-600 font-semibold' };
      default:
        return { text: 'Awaiting Pay', cls: 'text-slate-500' };
    }
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation — Deep Pine Console */}
        <aside className="lg:col-span-3 no-print rounded-2xl bg-[#0F1F26] border border-[#1D323B] p-4 space-y-4 text-slate-200">
          <div className="pb-3 border-b border-[#1D323B]">
            <div className="text-xs text-slate-400">{shop.city}</div>
            <h1 className="font-display text-lg font-extrabold text-white leading-snug">
              {shop.name}
            </h1>
            <div className="mt-1 text-xs font-mono text-[#4CC3C7]">
              Plan: {currentPlan.name} · 0% Fee
            </div>
          </div>

          <nav aria-label="Vendor console" className="space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0D7377] text-white font-semibold'
                      : 'text-slate-300 hover:bg-[#192F38] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'queue' && metrics.pendingApprovals > 0 && (
                    <span className={`ml-auto font-mono text-xs font-bold tabular-nums ${active ? 'text-white' : 'text-[#4CC3C7]'}`}>
                      {metrics.pendingApprovals}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#1D323B] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setAudioOn((v) => !v);
                if (!audioOn) playOrderChime();
              }}
              aria-label={audioOn ? 'Mute counter chime' : 'Enable counter chime'}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              {audioOn ? <Volume2 className="w-4 h-4 text-[#4CC3C7]" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
              {audioOn ? 'Chime On' : 'Muted'}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-rose-400 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <div className="lg:col-span-9 space-y-6">
          {/* KPI Strip */}
          <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Paid Revenue</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#0F1F26] tabular-nums">
                {formatCurrency(metrics.todayRevenue, shop.currency)}
              </div>
              <div className="text-[11px] text-[#15803D]">0% platform fee</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Sheets Printed</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#0F1F26] tabular-nums">
                {metrics.totalSheetsPrinted}
              </div>
              <div className="text-[11px] text-slate-500">{shop.printers.length} printers configured</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Pending Cash Approval</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-amber-700 tabular-nums">
                {metrics.pendingApprovals}
              </div>
              <div className="text-[11px] text-slate-500">1-tap release to print</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Avg Spool Speed</div>
              <div className="mt-1 font-display text-2xl font-extrabold text-[#0F1F26] tabular-nums">
                {metrics.avgSpoolSpeedSec}s
              </div>
              <div className="text-[11px] text-slate-500">Auto-delete enabled</div>
            </div>
          </div>

          {/* Tab Content */}
          {tab === 'queue' && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F1F26]">Live Print Queue</h2>
                  <p className="text-xs text-slate-500">Updates automatically every 3 seconds.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenKiosk(shop.slug)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0D7377] border border-[#0D7377]/40 rounded-xl hover:bg-[#E9F5F5] cursor-pointer"
                  >
                    Open Kiosk
                  </button>
                  <button
                    type="button"
                    onClick={fetchOverview}
                    aria-label="Refresh print queue"
                    className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap gap-1.5">
                {STATUS_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                      statusFilter === f.id
                        ? 'bg-[#0F1F26] text-white'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Token</th>
                      <th className="px-4 py-3 font-semibold">Customer / File</th>
                      <th className="px-4 py-3 font-semibold">Printer</th>
                      <th className="px-4 py-3 font-semibold">Method</th>
                      <th className="px-4 py-3 font-semibold text-right">Amount</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredJobs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                          No print jobs match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredJobs.map((job) => {
                        const st = statusLabel(job.status);
                        return (
                          <tr key={job.id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3 font-mono font-bold text-[#0F1F26] whitespace-nowrap">
                              {job.token}
                            </td>
                            <td className="px-4 py-3 max-w-[230px]">
                              <div className="font-semibold text-[#0F1F26] truncate">{job.fileName}</div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {job.customerName} · {job.effectiveSheets} sheet(s)
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                              {job.assignedPrinterName}
                            </td>
                            <td className="px-4 py-3 font-mono uppercase text-[11px] text-slate-600 whitespace-nowrap">
                              {job.paymentMethod}
                            </td>
                            <td className="px-4 py-3 font-mono text-right tabular-nums text-[#0F1F26] whitespace-nowrap">
                              {formatCurrency(job.totalAmount, job.currency)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={st.cls}>
                                {st.text}
                                {job.status === 'PRINTING' ? ` ${job.progressPercent}%` : ''}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                              {job.status === 'PENDING_APPROVAL' && (
                                <button
                                  type="button"
                                  onClick={() => handleJobAction(job.id, 'approve')}
                                  className="px-2.5 py-1 text-[11px] font-semibold bg-[#15803D] hover:bg-emerald-700 text-white rounded-md cursor-pointer"
                                >
                                  Approve &amp; Print
                                </button>
                              )}
                              {job.status === 'COMPLETED' && !job.fileDeletedAt && (
                                <button
                                  type="button"
                                  onClick={() => handleJobAction(job.id, 'purge_file')}
                                  className="px-2 py-1 text-[11px] font-semibold border border-slate-300 text-slate-700 rounded-md inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Purge
                                </button>
                              )}
                              {job.status === 'FAILED' && (
                                <button
                                  type="button"
                                  onClick={() => handleJobAction(job.id, 'retry')}
                                  className="px-2.5 py-1 text-[11px] font-semibold bg-[#0D7377] text-white rounded-md cursor-pointer"
                                >
                                  Retry
                                </button>
                              )}
                              {(job.status === 'PENDING_APPROVAL' || job.status === 'PENDING_PAYMENT') && (
                                <button
                                  type="button"
                                  onClick={() => handleJobAction(job.id, 'cancel')}
                                  className="px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'standee' && (
            <StandeeTab shop={shop} onOpenKiosk={() => onOpenKiosk(shop.slug)} />
          )}

          {tab === 'printers' && (
            <PrintersTab
              token={token}
              shop={shop}
              revealedSecretKey={revealedSecretKey}
              onShopUpdated={(updated) => setData((prev) => (prev ? { ...prev, shop: updated } : prev))}
              onSecretRotated={(newKey, masked) => {
                setRevealedSecretKey(newKey);
                setData((prev) => (prev ? { ...prev, shop: { ...prev.shop, secretKeyMasked: masked } } : prev));
              }}
            />
          )}

          {tab === 'rates' && ratesDraft && (
            <form onSubmit={handleSaveRates} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F1F26]">Custom Print Rates</h2>
                  <p className="text-xs text-slate-600">Changes update live on every customer&apos;s mobile kiosk screen.</p>
                </div>
                <select
                  aria-label="Shop currency"
                  value={currencyDraft}
                  onChange={(e) => setCurrencyDraft(e.target.value as Currency)}
                  className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {(
                  [
                    ['bwSingle', 'B&W Single'],
                    ['bwDuplex', 'B&W Duplex'],
                    ['colorSingle', 'Color Single'],
                    ['colorDuplex', 'Color Duplex'],
                    ['legalSurcharge', 'Legal Surcharge'],
                    ['a3Multiplier', 'A3 Multiplier (×)'],
                    ['passportPack3', 'Passport Pack (3)'],
                    ['passportPack6', 'Passport Pack (6)'],
                    ['passportPack9', 'Passport Pack (9)'],
                    ['passportPack12', 'Passport Pack (12)'],
                    ['idCardXerox', 'ID Card Xerox'],
                    ['resumePrint', 'ATS Resume Print'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label htmlFor={`rate-${key}`} className="block text-xs font-medium text-slate-600 mb-1">
                      {label}
                    </label>
                    <input
                      id={`rate-${key}`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={ratesDraft[key]}
                      onChange={(e) =>
                        setRatesDraft({ ...ratesDraft, [key]: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-4 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold bg-[#0D7377] hover:bg-[#095659] text-white rounded-xl cursor-pointer"
                >
                  Save Live Rates
                </button>
                {ratesSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4" />
                    {ratesSaved}
                  </span>
                )}
              </div>
            </form>
          )}

          {tab === 'gateways' && (
            <GatewaysTab
              token={token}
              shop={shop}
              paymentLogs={paymentLogs}
              envStatus={gatewayEnvStatus}
              onShopUpdated={(updated) => setData((prev) => (prev ? { ...prev, shop: updated } : prev))}
              onLogAdded={(log) =>
                setData((prev) =>
                  prev ? { ...prev, paymentLogs: [log, ...prev.paymentLogs] } : prev
                )
              }
            />
          )}

          {tab === 'alerts' && notifDraft && (
            <form onSubmit={handleSaveAlerts} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F1F26]">Telegram Bot &amp; Auto-Delete Privacy</h2>
                <p className="text-xs text-slate-600">
                  Receive nightly profit statements at 10:00 PM and purge customer files automatically after printing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tg-handle" className="block text-xs font-semibold text-slate-700 mb-1">
                    Telegram Bot / Owner Handle
                  </label>
                  <input
                    id="tg-handle"
                    value={notifDraft.telegramHandle}
                    onChange={(e) => setNotifDraft({ ...notifDraft, telegramHandle: e.target.value })}
                    placeholder="@yourshop_printbot"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="tg-time" className="block text-xs font-semibold text-slate-700 mb-1">
                    Daily Profit Summary Time
                  </label>
                  <input
                    id="tg-time"
                    type="time"
                    value={notifDraft.dailyReportTime}
                    onChange={(e) => setNotifDraft({ ...notifDraft, dailyReportTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">Customer File Auto-Delete Policy</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['immediate', 'Immediate'],
                      ['1m', 'After 1 min'],
                      ['5m', 'After 5 min'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setNotifDraft({ ...notifDraft, autoDeletePolicy: val })}
                      className={`py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                        notifDraft.autoDeletePolicy === val
                          ? 'bg-[#0F1F26] text-white border-[#0F1F26]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
                <span>Enable instant Telegram alerts for paid jobs</span>
                <input
                  type="checkbox"
                  checked={notifDraft.instantPrintAlert}
                  onChange={(e) => setNotifDraft({ ...notifDraft, instantPrintAlert: e.target.checked })}
                  className="accent-[#0D7377]"
                />
              </label>

              {/* Daily Summary Preview */}
              <div className="rounded-xl border border-slate-200 bg-[#F6F8F9] p-4 font-mono text-xs text-slate-700 space-y-1">
                <div className="font-bold text-[#0F1F26]">Preview · Daily Report ({notifDraft.dailyReportTime})</div>
                <div>Shop: {shop.name}</div>
                <div>Paid Revenue: {formatCurrency(metrics.todayRevenue, shop.currency)} (0% fee)</div>
                <div>Sheets Printed: {metrics.totalSheetsPrinted} · Pending Cash: {metrics.pendingApprovals}</div>
                <div>Privacy Purge: {notifDraft.autoDeletePolicy} after completion</div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold bg-[#0D7377] hover:bg-[#095659] text-white rounded-xl cursor-pointer"
                >
                  Save Alert Settings
                </button>
                {alertsSaved && <span className="text-xs font-semibold text-[#15803D]">{alertsSaved}</span>}
              </div>
            </form>
          )}

          {tab === 'billing' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F1F26]">
                      Active Plan: {currentPlan.name}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Status: <strong className="text-[#15803D] capitalize">{shop.subscription.status}</strong> ·{' '}
                      {shop.subscription.jobsUsedThisCycle} jobs processed this cycle
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {PRICING_PLANS.filter((p) => p.id !== 'trial').map((plan) => {
                    const price = shop.currency === 'USD' ? plan.priceUSD : plan.priceINR;
                    const active = shop.subscription.planId === plan.id;
                    return (
                      <div
                        key={plan.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between ${
                          active ? 'border-[#0D7377] bg-[#E9F5F5]/50' : 'border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-[#0F1F26]">{plan.name}</div>
                          <div className="font-mono text-lg font-extrabold text-[#0F1F26] mt-1 tabular-nums">
                            {formatCurrency(price, shop.currency)}
                          </div>
                          <div className="text-[11px] text-slate-500">{plan.devicesLabel} · {plan.durationLabel}</div>
                        </div>
                        <button
                          type="button"
                          disabled={active || upgradingPlan !== null}
                          onClick={() => handleUpgradePlan(plan.id)}
                          className={`mt-3 w-full py-1.5 text-xs font-semibold rounded-xl cursor-pointer ${
                            active
                              ? 'bg-slate-200 text-slate-600 cursor-default'
                              : 'bg-[#0F1F26] hover:bg-slate-800 text-white'
                          }`}
                        >
                          {active ? 'Current Plan' : upgradingPlan === plan.id ? 'Activating…' : 'Switch Plan'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h3 className="font-display text-base font-bold text-[#0F1F26]">Subscription Invoices</h3>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Invoice</th>
                      <th className="px-4 py-2.5 font-semibold">Plan</th>
                      <th className="px-4 py-2.5 font-semibold">Gateway</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-4 py-2.5 font-mono text-[#0F1F26]">{inv.id}</td>
                        <td className="px-4 py-2.5 font-semibold text-[#0F1F26]">{inv.planName}</td>
                        <td className="px-4 py-2.5 uppercase font-mono text-slate-600">{inv.gateway}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#0F1F26]">
                          {formatCurrency(inv.amount, inv.currency)}
                        </td>
                        <td className="px-4 py-2.5 capitalize text-[#15803D] font-semibold">{inv.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
