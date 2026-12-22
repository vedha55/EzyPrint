import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  FileText,
  IdCard,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  Upload,
  UserSquare2,
} from 'lucide-react';
import { CheckoutModal } from '../components/CheckoutModal';
import { IdCardXerox } from '../components/kiosk/IdCardXerox';
import { PassportStudio } from '../components/kiosk/PassportStudio';
import { ResumeBuilder } from '../components/kiosk/ResumeBuilder';
import { api } from '../lib/api';
import {
  calculatePrintQuote,
  countPdfPagesFromBuffer,
  formatCurrency,
  selectTargetPrinter,
} from '../shared/pricing';
import type {
  ColorMode,
  LayoutMode,
  PaperSize,
  PrintJob,
  PrintJobConfig,
  PrintModule,
  PrinterDevice,
  PublicShopSummary,
} from '../shared/types';

interface KioskPageProps {
  initialModule?: PrintModule;
  shopSlug?: string;
}

const MODULE_TABS: Array<{ id: PrintModule; label: string; icon: typeof FileText }> = [
  { id: 'document', label: 'PDF & Docs', icon: FileText },
  { id: 'passport', label: 'Passport 4×6', icon: UserSquare2 },
  { id: 'resume', label: 'Resume Maker', icon: FileText },
  { id: 'id_card', label: 'ID Card Xerox', icon: IdCard },
];

export function KioskPage({ initialModule = 'document', shopSlug }: KioskPageProps) {
  const [shop, setShop] = useState<PublicShopSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [module, setModule] = useState<PrintModule>(initialModule);
  const [customerName, setCustomerName] = useState('');

  // Document settings
  const [fileName, setFileName] = useState('Admit_Card_2026.pdf');
  const [fileSizeBytes, setFileSizeBytes] = useState(412000);
  const [totalSourcePages, setTotalSourcePages] = useState(4);
  const [colorMode, setColorMode] = useState<ColorMode>('bw');
  const [duplex, setDuplex] = useState(true);
  const [copies, setCopies] = useState(1);
  const [pageRange, setPageRange] = useState('all');
  const [paperSize, setPaperSize] = useState<PaperSize>('A4');
  const [layout, setLayout] = useState<LayoutMode>('1-up');

  // Studio module states
  const [passportPack, setPassportPack] = useState<3 | 6 | 9 | 12>(6);
  const [passportBg, setPassportBg] = useState('#1D4ED8');
  const [passportCutLines, setPassportCutLines] = useState(true);
  const [resumeTemplate, setResumeTemplate] = useState('Modern Split');
  const [idFilter, setIdFilter] = useState('Magic Contrast');

  const [creatingJob, setCreatingJob] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [activeJob, setActiveJob] = useState<PrintJob | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setModule(initialModule);
  }, [initialModule]);

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    api
      .getPublicShop(shopSlug)
      .then((res) => setShop(res.shop))
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Unable to load shop kiosk.'))
      .finally(() => setLoading(false));
  }, [shopSlug]);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileSizeBytes(file.size);
    setPageRange('all');

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      const buf = new Uint8Array(await file.arrayBuffer());
      const pages = countPdfPagesFromBuffer(buf);
      setTotalSourcePages(pages);
    } else {
      setTotalSourcePages(1);
    }
  }

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 md:px-6 py-16 text-center text-sm text-slate-500">
        Loading shop print kiosk…
      </div>
    );
  }

  if (loadError || !shop) {
    return (
      <div className="max-w-lg mx-auto px-5 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F1F26]">Shop Kiosk Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">{loadError || 'No active print shop found.'}</p>
      </div>
    );
  }

  const effectiveFileName =
    module === 'passport'
      ? `Passport_4x6_${passportPack}photos.png`
      : module === 'resume'
        ? `Resume_ATS_${resumeTemplate.replace(/\s+/g, '_')}.pdf`
        : module === 'id_card'
          ? `ID_Card_Duplex_${idFilter.replace(/\s+/g, '_')}.png`
          : fileName;

  const config: PrintJobConfig = {
    module,
    colorMode: module === 'passport' ? 'color' : colorMode,
    duplex: module === 'document' ? duplex : false,
    copies,
    pageRange: module === 'document' ? pageRange : '1',
    totalSourcePages: module === 'document' ? totalSourcePages : 1,
    paperSize: module === 'passport' ? '4x6' : module === 'document' ? paperSize : 'A4',
    layout: module === 'document' ? layout : '1-up',
    passportPack,
    passportBg,
    passportCutLines,
    resumeTemplate,
    idFilter,
  };

  const quote = calculatePrintQuote(config, shop.rates, shop.currency);
  const targetPrinter = selectTargetPrinter(
    shop.printers.map((p) => ({ ...p, brand: 'HP', pagesPrintedToday: 0, isDefault: false })) as PrinterDevice[],
    config
  );

  async function handleProceedToPay() {
    if (!shop || !quote.valid) return;
    setSubmitError('');
    setCreatingJob(true);
    try {
      const res = await api.createJob({
        shopId: shop.id,
        customerName: customerName.trim() || 'Walk-in Customer',
        fileName: effectiveFileName,
        fileSizeBytes,
        config,
        paymentMethod: shop.gateways.enableUpi ? 'upi' : shop.gateways.enableRazorpay ? 'razorpay' : 'cash',
      });
      setActiveJob(res.job);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to prepare print job.');
    } finally {
      setCreatingJob(false);
    }
  }

  return (
    <div className="py-10 md:py-12">
      <div className="max-w-[1200px] mx-auto px-5 md:px-6">
        {/* Kiosk Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#0D7377]">Self-Service Counter Kiosk</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F1F26]">
              {shop.name}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {shop.address}, {shop.city} · Zero WhatsApp · Auto-deletes after printing
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
            <span>B&amp;W: {formatCurrency(shop.rates.bwSingle, shop.currency)}/pg</span>
            <span>·</span>
            <span>Color: {formatCurrency(shop.rates.colorSingle, shop.currency)}/pg</span>
            <span>·</span>
            <span className={shop.agentConnected ? 'text-[#15803D] font-semibold' : 'text-amber-700'}>
              {shop.agentConnected ? 'Spooler Ready' : 'Standby'}
            </span>
          </div>
        </div>

        {/* 4 Module Tabs */}
        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Self-service print modules">
          {MODULE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = module === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setModule(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0D7377] text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main Kiosk Split */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
            {module === 'document' && (
              <div className="space-y-6">
                {/* Upload Dropzone */}
                <div className="rounded-xl border-2 border-dashed border-slate-300 bg-[#F6F8F9] p-6 text-center hover:border-[#0D7377]/60 transition-colors">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.txt"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-[#0D7377] mx-auto" />
                  <div className="mt-2 font-display text-sm font-bold text-[#0F1F26] break-all">
                    {fileName}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {totalSourcePages} page(s) detected · {(fileSizeBytes / 1024).toFixed(0)} KB · Auto-deleted after printing
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3 px-4 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-xl text-[#0F1F26] hover:border-slate-400 cursor-pointer"
                  >
                    Upload Your File (PDF / Image / Doc)
                  </button>
                </div>

                {/* Print Options Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">Color Mode</div>
                    <div className="grid grid-cols-2 gap-2">
                      {(['bw', 'color'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setColorMode(m)}
                          className={`py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
                            colorMode === m
                              ? 'bg-[#0F1F26] text-white border-[#0F1F26]'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {m === 'bw' ? 'Black & White' : 'Full Color'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">Sides (Paper Saver)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDuplex(false)}
                        className={`py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
                          !duplex
                            ? 'bg-[#0F1F26] text-white border-[#0F1F26]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        Single-Sided
                      </button>
                      <button
                        type="button"
                        onClick={() => setDuplex(true)}
                        className={`py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
                          duplex
                            ? 'bg-[#0F1F26] text-white border-[#0F1F26]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        Duplex (Both)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="page-range" className="block text-xs font-semibold text-slate-700 mb-2">
                      Page Range (1–{totalSourcePages} or “all”)
                    </label>
                    <input
                      id="page-range"
                      type="text"
                      value={pageRange}
                      onChange={(e) => setPageRange(e.target.value)}
                      placeholder="e.g. all, 1, 3-4"
                      className={`w-full px-3.5 py-2.5 text-sm font-mono border rounded-xl focus:outline-none ${
                        !quote.valid
                          ? 'border-rose-500 focus:ring-2 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#0D7377]'
                      }`}
                    />
                    {!quote.valid && (
                      <p className="mt-1 text-xs text-rose-600">{quote.error}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="source-pages" className="block text-xs font-semibold text-slate-700 mb-2">
                      Detected Document Pages
                    </label>
                    <input
                      id="source-pages"
                      type="number"
                      min={1}
                      max={500}
                      value={totalSourcePages}
                      onChange={(e) => setTotalSourcePages(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
                    />
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">Paper Size</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['A4', 'Legal', 'A3'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setPaperSize(sz)}
                          className={`py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                            paperSize === sz
                              ? 'bg-[#0D7377] text-white border-[#0D7377]'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">Pages Per Sheet</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['1-up', '2-up', '4-up'] as const).map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setLayout(l)}
                          className={`py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                            layout === l
                              ? 'bg-[#0D7377] text-white border-[#0D7377]'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {module === 'passport' && (
              <PassportStudio
                pack={passportPack}
                onPackChange={setPassportPack}
                bgColor={passportBg}
                onBgColorChange={setPassportBg}
                cutLines={passportCutLines}
                onCutLinesChange={setPassportCutLines}
                onPhotoLabelChange={setFileName}
              />
            )}

            {module === 'resume' && (
              <ResumeBuilder template={resumeTemplate} onTemplateChange={setResumeTemplate} />
            )}

            {module === 'id_card' && (
              <IdCardXerox filter={idFilter} onFilterChange={setIdFilter} />
            )}
          </div>

          {/* Sticky Order Summary & Pay Sidebar */}
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 lg:sticky lg:top-20">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F1F26]">Order Summary</h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">{effectiveFileName}</p>
            </div>

            <div>
              <label htmlFor="customer-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Name / Counter Label (Optional)
              </label>
              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Copies</span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease copies"
                  onClick={() => setCopies((c) => Math.max(1, c - 1))}
                  className="w-8 h-8 rounded-xl border border-slate-300 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-sm font-bold w-8 text-center tabular-nums">{copies}</span>
                <button
                  type="button"
                  aria-label="Increase copies"
                  onClick={() => setCopies((c) => Math.min(200, c + 1))}
                  className="w-8 h-8 rounded-xl border border-slate-300 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {module !== 'document' && module !== 'passport' && (
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">Print Output</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['bw', 'color'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setColorMode(m)}
                      className={`py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                        colorMode === m
                          ? 'bg-[#0F1F26] text-white border-[#0F1F26]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {m === 'bw' ? 'B&W' : 'Color'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-4 border-t border-slate-200 text-sm">
              <div className="flex justify-between gap-3 text-slate-600">
                <span className="text-xs leading-snug">{quote.lineLabel}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {formatCurrency(quote.subtotal, shop.currency)}
                </span>
              </div>
              {quote.surcharges > 0 && (
                <div className="flex justify-between text-slate-600 text-xs">
                  <span>Legal paper surcharge</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(quote.surcharges, shop.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5" />
                  Auto-route
                </span>
                <span className="font-medium text-[#0F1F26] truncate max-w-[160px]">
                  {targetPrinter?.name || 'Default Printer'}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-display font-bold text-[#0F1F26]">Total Payable</span>
                <span className="font-mono text-2xl font-extrabold text-[#0F1F26] tabular-nums">
                  {formatCurrency(quote.totalAmount, shop.currency)}
                </span>
              </div>
            </div>

            {submitError && <p className="text-xs text-rose-600 font-medium">{submitError}</p>}

            <button
              type="button"
              disabled={!quote.valid || creatingJob}
              onClick={handleProceedToPay}
              className="w-full py-3 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
            >
              {creatingJob
                ? 'Preparing Order…'
                : `Pay ${formatCurrency(quote.totalAmount, shop.currency)} & Auto-Print`}
            </button>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              <span>
                UPI, Razorpay, Cashfree, PayPal &amp; Counter Cash supported. Files auto-delete right after print completes.
              </span>
            </div>
          </aside>
        </div>
      </div>

      {activeJob && (
        <CheckoutModal
          shop={shop}
          job={activeJob}
          onClose={() => setActiveJob(null)}
          onJobUpdated={setActiveJob}
        />
      )}
    </div>
  );
}
