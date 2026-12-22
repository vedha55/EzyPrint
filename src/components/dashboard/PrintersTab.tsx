import { useState, type FormEvent } from 'react';
import { Copy, Download, KeyRound, Plus, Printer, RefreshCw } from 'lucide-react';
import { api } from '../../lib/api';
import type { PrinterDevice, PrinterRole, ShopProfile } from '../../shared/types';

interface PrintersTabProps {
  token: string;
  shop: ShopProfile;
  revealedSecretKey: string | null;
  onShopUpdated: (shop: ShopProfile) => void;
  onSecretRotated: (newKey: string, masked: string) => void;
}

const ROLE_LABELS: Record<PrinterRole, string> = {
  bw_laser: 'B&W Laser',
  color_inktank: 'Color Ink-Tank',
  photo_4x6: '4×6 Photo',
  a3_copier: 'A3 / Legal',
};

export function PrintersTab({
  token,
  shop,
  revealedSecretKey,
  onShopUpdated,
  onSecretRotated,
}: PrintersTabProps) {
  const [rotating, setRotating] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState<PrinterDevice['brand']>('Epson');
  const [newRole, setNewRole] = useState<PrinterRole>('color_inktank');
  const [newTray, setNewTray] = useState('A4 Color Tray');

  async function handleToggleStatus(printer: PrinterDevice) {
    const nextStatus = printer.status === 'online' ? 'offline' : 'online';
    const res = await api.updatePrinter(token, printer.id, { status: nextStatus });
    onShopUpdated(res.shop);
  }

  async function handleAddPrinter(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await api.addPrinter(token, {
      name: newName.trim(),
      brand: newBrand,
      role: newRole,
      trayPaper: newTray.trim() || 'A4 Standard',
    });
    onShopUpdated(res.shop);
    setNewName('');
  }

  async function handleRotateKey() {
    setRotating(true);
    try {
      const res = await api.rotateSecretKey(token);
      onSecretRotated(res.newSecretKey, res.secretKeyMasked);
    } finally {
      setRotating(false);
    }
  }

  function handleDownloadConfig() {
    const payload = JSON.stringify(
      {
        shopId: shop.id,
        shopSlug: shop.slug,
        apiBase: typeof window !== 'undefined' ? window.location.origin : 'https://ezyprint.in',
        secretKeyHint: shop.secretKeyMasked,
        agentVersion: shop.agentVersion,
        printers: shop.printers.map(({ id, name, role, trayPaper }) => ({ id, name, role, trayPaper })),
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ezyprint-agent-${shop.slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Desktop Agent Pairing */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F1F26]">Windows Desktop Agent Pairing</h2>
            <p className="text-xs text-slate-600">
              Lightweight Win32 GDI spooler agent (&lt;25MB RAM) · v{shop.agentVersion}
            </p>
          </div>
          <span className={`text-xs font-semibold ${shop.agentConnected ? 'text-[#15803D]' : 'text-amber-700'}`}>
            {shop.agentConnected ? 'Agent Connected' : 'Waiting for First Pairing'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-[#F6F8F9] p-4">
            <div className="text-[11px] font-semibold text-slate-500 mb-1">Shop ID</div>
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-xs text-[#0F1F26] break-all">{shop.id}</code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shop.id).catch(() => {});
                  setCopiedId(true);
                  window.setTimeout(() => setCopiedId(false), 1500);
                }}
                className="text-xs font-semibold text-[#0D7377] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedId ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F6F8F9] p-4">
            <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
              <KeyRound className="w-3 h-3" />
              Agent Secret Key
            </div>
            <div className="flex items-center justify-between gap-2">
              <code className="font-mono text-xs text-[#0F1F26] break-all">
                {revealedSecretKey ?? shop.secretKeyMasked}
              </code>
              <button
                type="button"
                disabled={rotating}
                onClick={handleRotateKey}
                className="text-xs font-semibold text-[#0D7377] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
                Rotate
              </button>
            </div>
            {revealedSecretKey && (
              <p className="mt-1.5 text-[11px] text-amber-800">
                Save this rotated key in your Windows agent now—it is hidden again after refresh.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadConfig}
          className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded-xl inline-flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#0D7377]" />
          Download Pairing Config JSON
        </button>
      </div>

      {/* Assigned Printer Devices */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h3 className="font-display text-lg font-bold text-[#0F1F26]">Multi-Printer Role Routing</h3>
          <p className="text-xs text-slate-600">
            Toggle any printer online/offline to test automatic job failover routing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shop.printers.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-[#0D7377] shrink-0" />
                  <span className="font-display text-sm font-bold text-[#0F1F26] truncate">{p.name}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {ROLE_LABELS[p.role]} · {p.trayPaper}
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                  {p.pagesPrintedToday} sheets today
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleToggleStatus(p)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border shrink-0 cursor-pointer ${
                  p.status === 'online'
                    ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
                    : 'border-slate-300 bg-slate-100 text-slate-600'
                }`}
              >
                {p.status === 'online' ? 'Online' : 'Offline'}
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddPrinter} className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="prt-name" className="block text-xs font-medium text-slate-600 mb-1">Printer Name</label>
            <input
              id="prt-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Canon LBP 2900B"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label htmlFor="prt-brand" className="block text-xs font-medium text-slate-600 mb-1">Brand</label>
            <select
              id="prt-brand"
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value as PrinterDevice['brand'])}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="HP">HP</option>
              <option value="Canon">Canon</option>
              <option value="Epson">Epson</option>
              <option value="Brother">Brother</option>
            </select>
          </div>
          <div>
            <label htmlFor="prt-role" className="block text-xs font-medium text-slate-600 mb-1">Tray Role</label>
            <select
              id="prt-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as PrinterRole)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="bw_laser">B&amp;W Laser</option>
              <option value="color_inktank">Color Ink-Tank</option>
              <option value="photo_4x6">4×6 Photo</option>
              <option value="a3_copier">A3 / Legal</option>
            </select>
          </div>
          <button
            type="submit"
            className="py-2 px-3 text-xs font-semibold bg-[#0F1F26] hover:bg-slate-800 text-white rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Printer
          </button>
          <div className="sm:col-span-4">
            <label htmlFor="prt-tray" className="block text-xs font-medium text-slate-600 mb-1">Paper Tray Description</label>
            <input
              id="prt-tray"
              value={newTray}
              onChange={(e) => setNewTray(e.target.value)}
              className="w-full sm:w-1/2 px-3 py-2 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
