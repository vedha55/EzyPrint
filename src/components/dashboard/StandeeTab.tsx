import { useState } from 'react';
import { Copy, Download, ExternalLink, Printer } from 'lucide-react';
import { downloadQrPng, QrCodeSvg } from '../QrCodeSvg';
import { formatCurrency } from '../../shared/pricing';
import type { ShopProfile } from '../../shared/types';

interface StandeeTabProps {
  shop: ShopProfile;
  onOpenKiosk: () => void;
}

type StandeeTheme = 'teal' | 'pine' | 'minimal';

export function StandeeTab({ shop, onOpenKiosk }: StandeeTabProps) {
  const [theme, setTheme] = useState<StandeeTheme>('teal');
  const [copied, setCopied] = useState(false);

  const kioskUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?view=kiosk&shop=${encodeURIComponent(shop.slug)}`
      : `https://ezyprint.in/?view=kiosk&shop=${encodeURIComponent(shop.slug)}`;

  const themeHeader =
    theme === 'teal'
      ? 'bg-[#0D7377] text-white'
      : theme === 'pine'
        ? 'bg-[#0F1F26] text-white'
        : 'bg-[#EEF3F4] text-[#0F1F26] border-b border-[#DFE6E9]';

  const qrDark = theme === 'teal' ? '#095659' : '#0F1F26';

  function handleCopy() {
    navigator.clipboard?.writeText(kioskUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-5 no-print">
        <div className="rounded-2xl border border-[#DFE6E9] bg-white p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F1F26]">Counter QR Standee</h2>
          <p className="text-sm text-[#475B63]">
            Print this high-resolution poster on A4 laminated paper or place it in a counter acrylic standee.
          </p>

          <div>
            <div className="text-xs font-semibold text-[#334C56] mb-2">Standee Theme</div>
            <div className="grid grid-cols-3 gap-2">
              {(['teal', 'pine', 'minimal'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`py-2 text-xs font-semibold capitalize rounded-xl border cursor-pointer ${
                    theme === t
                      ? 'bg-[#0F1F26] text-white border-[#0F1F26]'
                      : 'bg-white text-[#334C56] border-[#DFE6E9] hover:border-[#0D7377]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#334C56] mb-1.5">Dedicated Shop Kiosk URL</div>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={kioskUrl}
                aria-label="Shop kiosk URL"
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-[#F6F8F9] border border-[#DFE6E9] rounded-xl text-[#334C56]"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-2 text-xs font-semibold border border-[#DFE6E9] rounded-xl bg-white hover:bg-[#F6F8F9] text-[#0F1F26] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="py-2.5 px-4 text-xs font-semibold bg-[#0D7377] hover:bg-[#095659] text-white rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Standee
            </button>
            <button
              type="button"
              onClick={() => downloadQrPng(kioskUrl, `${shop.slug}-ezyprint-qr.png`, qrDark)}
              className="py-2.5 px-4 text-xs font-semibold border border-[#DFE6E9] bg-white hover:bg-[#F6F8F9] text-[#0F1F26] rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenKiosk}
            className="w-full py-2 text-xs font-semibold text-[#0D7377] hover:text-[#095659] inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            Preview Customer Kiosk
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Printable Standee Poster */}
      <div className="lg:col-span-7 flex justify-center">
        <div className="print-only-sheet w-full max-w-sm rounded-2xl border border-[#DFE6E9] bg-white overflow-hidden shadow-md">
          <div className={`px-6 py-5 text-center ${themeHeader}`}>
            <div className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-80">
              EzyPrint · Self-Service
            </div>
            <h3 className="mt-1 font-display text-2xl font-extrabold tracking-tight">{shop.name}</h3>
            <p className="mt-0.5 text-xs opacity-90">Scan to Print Instantly · No WhatsApp Needed</p>
          </div>

          <div className="p-6 text-center space-y-4">
            <div className="inline-block p-3 rounded-2xl border-2 border-[#DFE6E9] bg-white">
              <QrCodeSvg value={kioskUrl} size={196} darkColor={qrDark} alt={`EzyPrint QR standee for ${shop.name}`} />
            </div>

            <div className="text-xs font-semibold text-[#0F1F26]">
              1. Scan QR · 2. Upload File · 3. Pay Direct · 4. Collect Print
            </div>

            <div className="rounded-xl border border-[#DFE6E9] bg-[#F6F8F9] p-3 text-xs tabular-nums">
              <div className="grid grid-cols-2 gap-y-1.5 text-left">
                <span className="text-[#5D747E]">B&amp;W Single</span>
                <span className="font-mono font-semibold text-right text-[#0F1F26]">
                  {formatCurrency(shop.rates.bwSingle, shop.currency)}/pg
                </span>
                <span className="text-[#5D747E]">Color Single</span>
                <span className="font-mono font-semibold text-right text-[#0F1F26]">
                  {formatCurrency(shop.rates.colorSingle, shop.currency)}/pg
                </span>
                <span className="text-[#5D747E]">Passport (6 pcs)</span>
                <span className="font-mono font-semibold text-right text-[#0F1F26]">
                  {formatCurrency(shop.rates.passportPack6, shop.currency)}
                </span>
                <span className="text-[#5D747E]">ID Card Xerox</span>
                <span className="font-mono font-semibold text-right text-[#0F1F26]">
                  {formatCurrency(shop.rates.idCardXerox, shop.currency)}
                </span>
              </div>
            </div>

            <p className="text-[10px] text-[#5D747E]">
              {shop.address}, {shop.city} · Files auto-deleted after print
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
