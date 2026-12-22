import { useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Globe,
  Loader2,
  Printer,
  QrCode,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { buildUpiUri, formatCurrency } from '../shared/pricing';
import type { PaymentMethod, PrintJob, PublicShopSummary } from '../shared/types';
import { QrCodeSvg } from './QrCodeSvg';

interface CheckoutModalProps {
  shop: PublicShopSummary;
  job: PrintJob;
  onClose: () => void;
  onJobUpdated: (job: PrintJob) => void;
}

const METHOD_META: Record<
  PaymentMethod,
  { label: string; subtitle: string; icon: typeof QrCode }
> = {
  upi: { label: 'Direct UPI QR', subtitle: 'GPay · PhonePe · Paytm · BHIM', icon: QrCode },
  razorpay: { label: 'Razorpay', subtitle: 'UPI · Cards · Netbanking', icon: CreditCard },
  cashfree: { label: 'Cashfree', subtitle: 'Instant Settlement · UPI', icon: ShieldCheck },
  paypal: { label: 'PayPal / Card', subtitle: 'International USD Checkout', icon: Globe },
  cash: { label: 'Cash at Counter', subtitle: 'Approve at shop desk', icon: Banknote },
};

export function CheckoutModal({ shop, job, onClose, onJobUpdated }: CheckoutModalProps) {
  const availableMethods: PaymentMethod[] = [];
  if (shop.gateways.enableUpi) availableMethods.push('upi');
  if (shop.gateways.enableRazorpay) availableMethods.push('razorpay');
  if (shop.gateways.enableCashfree) availableMethods.push('cashfree');
  if (shop.gateways.enablePaypal) availableMethods.push('paypal');
  if (shop.gateways.enableCashCounter) availableMethods.push('cash');
  if (availableMethods.length === 0) availableMethods.push('cash');

  const [selected, setSelected] = useState<PaymentMethod>(
    availableMethods.includes(job.paymentMethod) ? job.paymentMethod : availableMethods[0]
  );
  const [phase, setPhase] = useState<'select' | 'processing' | 'tracking'>(
    job.paymentStatus === 'paid' || job.status === 'PENDING_APPROVAL' ? 'tracking' : 'select'
  );
  const [liveJob, setLiveJob] = useState<PrintJob>(job);
  const [orderInfo, setOrderInfo] = useState<{
    orderId: string;
    mode: 'live' | 'sandbox';
  } | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [error, setError] = useState('');

  // Poll job progress while printing/queued or awaiting cash approval
  useEffect(() => {
    if (phase !== 'tracking') return;
    if (liveJob.status === 'COMPLETED' || liveJob.status === 'CANCELLED' || liveJob.status === 'FAILED') {
      return;
    }
    const timer = window.setInterval(() => {
      api
        .getJob(liveJob.id)
        .then((res) => {
          setLiveJob(res.job);
          onJobUpdated(res.job);
        })
        .catch(() => {});
    }, 1100);
    return () => window.clearInterval(timer);
  }, [phase, liveJob.id, liveJob.status, onJobUpdated]);

  const upiUri = buildUpiUri({
    upiId: shop.gateways.upiId || 'ezyprint@upi',
    merchantName: shop.gateways.upiMerchantName || shop.name,
    amount: liveJob.totalAmount,
    transactionNote: `Print ${liveJob.token}`,
    transactionRef: liveJob.token.replace(/[^A-Z0-9]/g, ''),
  });

  const isSelectedLive =
    (selected === 'razorpay' && shop.gatewayEnvStatus.razorpayLive) ||
    (selected === 'cashfree' && shop.gatewayEnvStatus.cashfreeLive) ||
    (selected === 'paypal' && shop.gatewayEnvStatus.paypalLive);

  async function handleConfirmPayment() {
    setError('');
    if (selected === 'cash') {
      setPhase('tracking');
      return;
    }

    setPhase('processing');
    try {
      const order = await api.createPaymentOrder({ jobId: liveJob.id, gateway: selected });
      setOrderInfo({ orderId: order.orderId, mode: order.mode });

      const ref =
        selected === 'upi' && utrInput.trim()
          ? `UTR${utrInput.trim().slice(0, 18)}`
          : `${selected === 'razorpay' ? 'pay_' : selected === 'cashfree' ? 'cf_' : selected === 'paypal' ? 'pp_' : 'upi_'}${Date.now().toString(36)}`;

      const verified = await api.verifyPayment({
        jobId: liveJob.id,
        gateway: selected,
        orderId: order.orderId,
        reference: ref,
      });

      setLiveJob(verified.job);
      onJobUpdated(verified.job);
      setPhase('tracking');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment confirmation failed.');
      setPhase('select');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F26]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout and Print Status"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F1F26]">
              {phase === 'tracking' ? `Order ${liveJob.token}` : 'Complete Direct Payment'}
            </h2>
            <p className="text-xs text-slate-500">
              {shop.name} · 0% platform commission · Auto-deletes after print
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout dialog"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Job Summary Bar */}
          <div className="rounded-xl border border-slate-200 bg-[#F6F8F9] p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono text-xs text-slate-500">{liveJob.token} · {liveJob.assignedPrinterName}</div>
              <div className="font-semibold text-sm text-[#0F1F26] truncate">{liveJob.fileName}</div>
              <div className="text-xs text-slate-600 tabular-nums">
                {liveJob.effectiveSheets} sheet(s) · {liveJob.config.colorMode === 'color' ? 'Color' : 'B&W'} · {liveJob.config.paperSize}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] text-slate-500">Total Due</div>
              <div className="font-mono text-2xl font-bold text-[#0F1F26] tabular-nums">
                {formatCurrency(liveJob.totalAmount, liveJob.currency)}
              </div>
            </div>
          </div>

          {phase === 'select' && (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-600 mb-2">Choose Payment Gateway</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {availableMethods.map((method, idx) => {
                    const meta = METHOD_META[method];
                    const Icon = meta.icon;
                    const active = selected === method;
                    const isOddLast =
                      availableMethods.length % 2 === 1 && idx === availableMethods.length - 1;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelected(method)}
                        className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                          isOddLast ? 'sm:col-span-2' : ''
                        } ${
                          active
                            ? 'border-[#0D7377] bg-[#E9F5F5]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-[#0D7377]' : 'text-slate-500'}`} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0F1F26]">{meta.label}</div>
                          <div className="text-[11px] text-slate-500 truncate">{meta.subtitle}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selected === 'upi' && (
                <div className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center gap-4">
                  <div className="p-1.5 border border-slate-200 rounded-xl bg-white shrink-0">
                    <QrCodeSvg value={upiUri} size={132} alt="Dynamic UPI payment QR code" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="text-sm font-bold text-[#0F1F26]">
                      Scan with PhonePe, GPay, Paytm or BHIM
                    </div>
                    <div className="font-mono text-xs text-slate-600 break-all">
                      UPI ID: {shop.gateways.upiId || 'ezyprint@upi'}
                    </div>
                    <div>
                      <label htmlFor="upi-utr" className="block text-[11px] font-medium text-slate-600 mb-1">
                        Optional 12-digit UTR (for manual receipt log)
                      </label>
                      <input
                        id="upi-utr"
                        type="text"
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value)}
                        placeholder="e.g. 439182041122"
                        className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(selected === 'razorpay' || selected === 'cashfree' || selected === 'paypal') && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 leading-relaxed">
                  <div className="font-semibold text-[#0F1F26]">
                    {METHOD_META[selected].label} ·{' '}
                    <span className={isSelectedLive ? 'text-[#15803D]' : 'text-amber-700'}>
                      {isSelectedLive ? 'Live Keys Connected' : 'Sandbox Test Verification Mode'}
                    </span>
                  </div>
                  <p className="mt-1">
                    {isSelectedLive
                      ? 'Order creation and HMAC-SHA256 signature verification run securely on the server.'
                      : 'Live merchant API secrets are not set in the server environment yet. Clicking Pay runs the real backend order + verification + auto-spool pipeline in sandbox mode.'}
                  </p>
                </div>
              )}

              {selected === 'cash' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 leading-relaxed">
                  Your print job will be queued as <strong>Pending Cash Approval</strong>. Show token{' '}
                  <strong className="font-mono">{liveJob.token}</strong> at the shop counter to pay and release printing in 1 tap.
                </div>
              )}

              {error && <p className="text-sm text-rose-600 font-medium">{error}</p>}

              <button
                type="button"
                onClick={handleConfirmPayment}
                className="w-full py-3 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] rounded-xl transition-colors cursor-pointer"
              >
                {selected === 'cash'
                  ? `Queue Order for Counter Cash (${formatCurrency(liveJob.totalAmount, liveJob.currency)})`
                  : selected === 'upi'
                    ? `Confirm UPI Payment · ${formatCurrency(liveJob.totalAmount, liveJob.currency)}`
                    : `Pay ${formatCurrency(liveJob.totalAmount, liveJob.currency)} via ${METHOD_META[selected].label}`}
              </button>
            </>
          )}

          {phase === 'processing' && (
            <div className="py-10 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#0D7377] animate-spin mx-auto" />
              <div className="font-display font-bold text-[#0F1F26]">Verifying Payment &amp; Dispatching…</div>
              <p className="text-xs text-slate-500">Checking gateway callback signature and waking printer spooler.</p>
            </div>
          )}

          {phase === 'tracking' && (
            <div className="space-y-4">
              {liveJob.status === 'PENDING_APPROVAL' ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center space-y-1.5">
                  <div className="font-mono text-xs uppercase text-amber-700 font-semibold">Counter Token</div>
                  <div className="font-display text-3xl font-extrabold text-amber-950 tabular-nums">{liveJob.token}</div>
                  <p className="text-sm text-amber-900">
                    Waiting for shopkeeper approval in the Vendor Dashboard. This screen updates automatically once approved.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-display font-bold text-[#0F1F26] flex items-center gap-2">
                      {liveJob.status === 'COMPLETED' ? (
                        <CheckCircle2 className="w-5 h-5 text-[#15803D]" />
                      ) : (
                        <Printer className="w-5 h-5 text-[#0D7377]" />
                      )}
                      {liveJob.status === 'COMPLETED'
                        ? 'Print Completed!'
                        : liveJob.status === 'PRINTING'
                          ? `Printing on ${liveJob.assignedPrinterName}`
                          : 'Spooling Job to Printer'}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#0F1F26]">
                      {liveJob.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        liveJob.status === 'COMPLETED' ? 'bg-[#15803D]' : 'bg-[#0D7377]'
                      }`}
                      style={{ width: `${Math.max(8, liveJob.progressPercent)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-600">
                    <div className="font-medium text-[#15803D]">1. Payment Verified</div>
                    <div className={liveJob.progressPercent >= 40 ? 'font-medium text-[#15803D]' : ''}>
                      2. Win32 Spooler
                    </div>
                    <div className={liveJob.status === 'COMPLETED' ? 'font-medium text-[#15803D]' : ''}>
                      3. Output Complete
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-600 border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                  {liveJob.fileDeletedAt
                    ? 'Customer file auto-deleted from server & PC'
                    : 'Scheduled for automatic deletion right after printing'}
                </span>
                {orderInfo && (
                  <span className="font-mono text-[11px] text-slate-500">
                    {orderInfo.mode === 'sandbox' ? 'Sandbox' : 'Verified'} · {liveJob.paymentRef}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 text-sm font-semibold bg-[#0F1F26] hover:bg-slate-800 text-white rounded-xl cursor-pointer"
              >
                Done &amp; Return to Kiosk
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
