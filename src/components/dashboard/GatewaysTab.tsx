import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { api } from '../../lib/api';
import { formatCurrency } from '../../shared/pricing';
import type { PaymentEventLog, PaymentMethod, ShopProfile } from '../../shared/types';

interface GatewaysTabProps {
  token: string;
  shop: ShopProfile;
  paymentLogs: PaymentEventLog[];
  envStatus: { razorpayLive: boolean; cashfreeLive: boolean; paypalLive: boolean };
  onShopUpdated: (shop: ShopProfile) => void;
  onLogAdded: (log: PaymentEventLog) => void;
}

export function GatewaysTab({
  token,
  shop,
  paymentLogs,
  envStatus,
  onShopUpdated,
  onLogAdded,
}: GatewaysTabProps) {
  const [form, setForm] = useState(shop.gateways);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [testingGw, setTestingGw] = useState<PaymentMethod | null>(null);
  const [webhookMsg, setWebhookMsg] = useState('');

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await api.updateGateways(token, form);
      onShopUpdated(res.shop);
      setSavedMsg('Payment gateway settings saved.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTestWebhook(gateway: PaymentMethod) {
    setTestingGw(gateway);
    setWebhookMsg('');
    try {
      const res = await api.triggerTestWebhook(gateway, {
        shopId: shop.id,
        amount: shop.currency === 'USD' ? 2.5 : 25,
        currency: shop.currency,
        event:
          gateway === 'razorpay'
            ? 'payment.captured'
            : gateway === 'cashfree'
              ? 'PAYMENT_SUCCESS_WEBHOOK'
              : 'PAYMENT.CAPTURE.COMPLETED',
      });
      onLogAdded(res.eventLog);
      setWebhookMsg(`${gateway.toUpperCase()} webhook verified & logged (${res.eventLog.reference}).`);
    } finally {
      setTestingGw(null);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F1F26]">Payment Gateways &amp; Direct Payouts</h2>
            <p className="text-xs text-slate-600">
              0% platform commission. Live merchant secret keys stay strictly in server environment variables.
            </p>
          </div>
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              {savedMsg}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Direct UPI */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#0F1F26]">Direct UPI QR (India)</span>
              <input
                type="checkbox"
                checked={form.enableUpi}
                onChange={(e) => setForm({ ...form, enableUpi: e.target.checked })}
                aria-label="Enable Direct UPI QR"
                className="accent-[#0D7377]"
              />
            </div>
            <div>
              <label htmlFor="gw-upi" className="block text-xs text-slate-600 mb-1">Merchant UPI ID</label>
              <input
                id="gw-upi"
                value={form.upiId}
                onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                placeholder="yourshop@okaxis"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="gw-upiname" className="block text-xs text-slate-600 mb-1">Payee Name</label>
              <input
                id="gw-upiname"
                value={form.upiMerchantName}
                onChange={(e) => setForm({ ...form, upiMerchantName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          {/* Razorpay */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#0F1F26]">Razorpay</span>
              <div className="flex items-center gap-2 text-[11px]">
                <span className={envStatus.razorpayLive ? 'text-[#15803D] font-semibold' : 'text-amber-700'}>
                  {envStatus.razorpayLive ? 'Live' : 'Sandbox'}
                </span>
                <input
                  type="checkbox"
                  checked={form.enableRazorpay}
                  onChange={(e) => setForm({ ...form, enableRazorpay: e.target.checked })}
                  aria-label="Enable Razorpay"
                  className="accent-[#0D7377]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="gw-rzp" className="block text-xs text-slate-600 mb-1">Public Key ID (Optional)</label>
              <input
                id="gw-rzp"
                value={form.razorpayKeyId}
                onChange={(e) => setForm({ ...form, razorpayKeyId: e.target.value })}
                placeholder="rzp_live_..."
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl"
              />
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              Webhook: /api/webhooks/razorpay
            </p>
          </div>

          {/* Cashfree */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#0F1F26]">Cashfree Payments</span>
              <div className="flex items-center gap-2 text-[11px]">
                <span className={envStatus.cashfreeLive ? 'text-[#15803D] font-semibold' : 'text-amber-700'}>
                  {envStatus.cashfreeLive ? 'Live' : 'Sandbox'}
                </span>
                <input
                  type="checkbox"
                  checked={form.enableCashfree}
                  onChange={(e) => setForm({ ...form, enableCashfree: e.target.checked })}
                  aria-label="Enable Cashfree"
                  className="accent-[#0D7377]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="gw-cf" className="block text-xs text-slate-600 mb-1">App ID (Optional)</label>
              <input
                id="gw-cf"
                value={form.cashfreeAppId}
                onChange={(e) => setForm({ ...form, cashfreeAppId: e.target.value })}
                placeholder="CF_APP_..."
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl"
              />
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              Webhook: /api/webhooks/cashfree
            </p>
          </div>

          {/* PayPal & Cash */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#0F1F26]">PayPal (Global USD)</span>
              <div className="flex items-center gap-2 text-[11px]">
                <span className={envStatus.paypalLive ? 'text-[#15803D] font-semibold' : 'text-amber-700'}>
                  {envStatus.paypalLive ? 'Live' : 'Sandbox'}
                </span>
                <input
                  type="checkbox"
                  checked={form.enablePaypal}
                  onChange={(e) => setForm({ ...form, enablePaypal: e.target.checked })}
                  aria-label="Enable PayPal"
                  className="accent-[#0D7377]"
                />
              </div>
            </div>
            <input
              type="email"
              value={form.paypalBusinessEmail}
              onChange={(e) => setForm({ ...form, paypalBusinessEmail: e.target.value })}
              placeholder="merchant@example.com"
              aria-label="PayPal business email"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
            />
            <label className="flex items-center justify-between text-xs text-slate-700 pt-1 cursor-pointer">
              <span>Allow Cash at Counter orders</span>
              <input
                type="checkbox"
                checked={form.enableCashCounter}
                onChange={(e) => setForm({ ...form, enableCashCounter: e.target.checked })}
                className="accent-[#0D7377]"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
              <span>Require manual approval for paid jobs</span>
              <input
                type="checkbox"
                checked={form.requireManualApprovalForPaid}
                onChange={(e) => setForm({ ...form, requireManualApprovalForPaid: e.target.checked })}
                className="accent-[#0D7377]"
              />
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold bg-[#0D7377] hover:bg-[#095659] text-white rounded-xl cursor-pointer"
        >
          {saving ? 'Saving…' : 'Save Gateway Settings'}
        </button>
      </form>

      {/* Webhook Test Simulator */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F1F26]">Webhook Callback Tester &amp; Event Log</h3>
            <p className="text-xs text-slate-600">
              Send a test event to verify your server webhook handler logs and validates payloads.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['razorpay', 'cashfree', 'paypal'] as const).map((gw) => (
              <button
                key={gw}
                type="button"
                disabled={testingGw !== null}
                onClick={() => handleTestWebhook(gw)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded-xl inline-flex items-center gap-1.5 capitalize cursor-pointer"
              >
                <Send className="w-3 h-3 text-[#0D7377]" />
                Test {gw}
              </button>
            ))}
          </div>
        </div>

        {webhookMsg && <p className="text-xs font-semibold text-[#15803D]">{webhookMsg}</p>}

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Gateway</th>
                <th className="px-4 py-2.5 font-semibold">Event</th>
                <th className="px-4 py-2.5 font-semibold">Reference</th>
                <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                <th className="px-4 py-2.5 font-semibold">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paymentLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No payment webhook events yet.
                  </td>
                </tr>
              ) : (
                paymentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold uppercase text-[#0F1F26]">{log.gateway}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{log.eventType}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{log.reference}</td>
                    <td className="px-4 py-2.5 font-mono text-right tabular-nums text-[#0F1F26]">
                      {formatCurrency(log.amount, log.currency)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={log.status === 'verified' ? 'text-[#15803D] font-semibold' : 'text-amber-700 font-medium'}>
                        {log.status === 'verified' ? 'Verified' : 'Sandbox'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
