import { useRef, useState, type ChangeEvent } from 'react';
import { Camera } from 'lucide-react';

interface IdCardXeroxProps {
  filter: string;
  onFilterChange: (filter: string) => void;
}

const FILTERS: Array<{ id: string; label: string; css: string }> = [
  { id: 'Magic Contrast', label: 'Magic Contrast', css: 'contrast-125 brightness-105 saturate-110' },
  { id: 'B&W Xerox', label: 'B&W Xerox', css: 'grayscale contrast-150 brightness-110' },
  { id: 'Crisp Scan', label: 'Crisp Scan', css: 'grayscale contrast-125 brightness-105' },
  { id: 'Original', label: 'Original', css: '' },
];

export function IdCardXerox({ filter, onFilterChange }: IdCardXeroxProps) {
  const [frontSrc, setFrontSrc] = useState<string | null>(null);
  const [backSrc, setBackSrc] = useState<string | null>(null);
  const frontRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLInputElement>(null);

  const activeFilter = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];

  function loadFile(e: ChangeEvent<HTMLInputElement>, setter: (val: string) => void) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0F1F26]">ID Card &amp; Aadhaar Front + Back Xerox</h2>
        <p className="text-xs text-slate-600">
          Snap Front and Back of any ID card. Auto-aligned cleanly onto one A4 sheet with scan enhancement.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input ref={frontRef} type="file" accept="image/*" onChange={(e) => loadFile(e, setFrontSrc)} className="hidden" />
        <button
          type="button"
          onClick={() => frontRef.current?.click()}
          className="p-3 rounded-xl border border-dashed border-slate-300 bg-white hover:border-[#0D7377] text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Camera className="w-4 h-4 text-[#0D7377]" />
          {frontSrc ? 'Replace Front Side' : 'Upload Front Side Photo'}
        </button>

        <input ref={backRef} type="file" accept="image/*" onChange={(e) => loadFile(e, setBackSrc)} className="hidden" />
        <button
          type="button"
          onClick={() => backRef.current?.click()}
          className="p-3 rounded-xl border border-dashed border-slate-300 bg-white hover:border-[#0D7377] text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Camera className="w-4 h-4 text-[#0D7377]" />
          {backSrc ? 'Replace Back Side' : 'Upload Back Side Photo'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onFilterChange(f.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border cursor-pointer ${
              filter === f.id
                ? 'bg-[#0F1F26] text-white border-[#0F1F26]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Single A4 Sheet Dual Layout Preview */}
      <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 sm:p-6">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
          <span>A4 SHEET PREVIEW · FRONT &amp; BACK ALIGNED</span>
          <span>{activeFilter.label.toUpperCase()}</span>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-md mx-auto space-y-5 shadow-xs">
          <div className={`aspect-[1.58/1] rounded-xl border border-slate-300 overflow-hidden bg-slate-50 flex items-center justify-center ${activeFilter.css}`}>
            {frontSrc ? (
              <img src={frontSrc} alt="ID Card front side preview" className="w-full h-full object-cover" />
            ) : (
              <div className="p-4 w-full h-full flex flex-col justify-between text-[10px] text-slate-600">
                <div className="flex justify-between font-bold text-[#0F1F26] border-b border-slate-200 pb-1">
                  <span>IDENTITY CARD — FRONT</span>
                  <span className="font-mono">SAMPLE</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-14 rounded bg-slate-200 border border-slate-300 shrink-0" />
                  <div className="space-y-1 flex-1">
                    <div className="font-semibold text-[#0F1F26] text-xs">Ramesh Kumar</div>
                    <div>DOB: 14 / 08 / 1998</div>
                    <div className="font-mono text-[11px] text-[#0F1F26]">XXXX XXXX 4920</div>
                  </div>
                </div>
                <div className="text-[9px] text-slate-400">Auto-cropped · 1:1 Actual Physical Scale</div>
              </div>
            )}
          </div>

          <div className={`aspect-[1.58/1] rounded-xl border border-slate-300 overflow-hidden bg-slate-50 flex items-center justify-center ${activeFilter.css}`}>
            {backSrc ? (
              <img src={backSrc} alt="ID Card back side preview" className="w-full h-full object-cover" />
            ) : (
              <div className="p-4 w-full h-full flex flex-col justify-between text-[10px] text-slate-600">
                <div className="flex justify-between font-bold text-[#0F1F26] border-b border-slate-200 pb-1">
                  <span>IDENTITY CARD — BACK</span>
                  <span className="font-mono">ADDRESS</span>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-[#0F1F26]">Address:</div>
                  <p>Station Road, Near City College, Patna, Bihar — 800001</p>
                </div>
                <div className="font-mono text-[10px] text-slate-400">Aligned directly below front side on A4</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
