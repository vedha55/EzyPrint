import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Download, Scissors, Upload } from 'lucide-react';

interface PassportStudioProps {
  pack: 3 | 6 | 9 | 12;
  onPackChange: (pack: 3 | 6 | 9 | 12) => void;
  bgColor: string;
  onBgColorChange: (color: string) => void;
  cutLines: boolean;
  onCutLinesChange: (val: boolean) => void;
  onPhotoLabelChange: (name: string) => void;
}

const SAMPLE_PORTRAIT = '/src/assets/images/passport_sample_portrait_1797946767080.jpg';

const BG_OPTIONS = [
  { label: 'Pure White', hex: '#FFFFFF', ring: '#E2E8F0' },
  { label: 'Studio Blue', hex: '#1D4ED8', ring: '#1D4ED8' },
  { label: 'Official Red', hex: '#DC2626', ring: '#DC2626' },
  { label: 'Light Gray', hex: '#CBD5E1', ring: '#94A3B8' },
];

function processPortraitWithBg(imgSrc: string, bgColor: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 480;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(imgSrc);

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (bgColor.toUpperCase() === '#FFFFFF') {
        return resolve(canvas.toDataURL('image/png'));
      }

      const targetR = parseInt(bgColor.slice(1, 3), 16);
      const targetG = parseInt(bgColor.slice(3, 5), 16);
      const targetB = parseInt(bgColor.slice(5, 7), 16);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      // Replace near-white backdrop pixels connected to the top/side edges (flood-fill)
      const w = canvas.width;
      const h = canvas.height;
      const visited = new Uint8Array(w * h);
      const stack: number[] = [];

      const isNearWhite = (idx: number) => {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const spread = Math.max(r, g, b) - Math.min(r, g, b);
        return lum >= 218 && spread <= 28;
      };

      for (let x = 0; x < w; x += 1) {
        stack.push(x);
      }
      for (let y = 0; y < h; y += 1) {
        stack.push(y * w);
        stack.push(y * w + (w - 1));
      }

      while (stack.length > 0) {
        const idx = stack.pop()!;
        if (idx < 0 || idx >= w * h || visited[idx]) continue;
        visited[idx] = 1;
        if (!isNearWhite(idx)) continue;

        const p = idx * 4;
        const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
        const alphaBlend = lum > 240 ? 1 : Math.max(0.25, (lum - 210) / 30);
        data[p] = Math.round(data[p] * (1 - alphaBlend) + targetR * alphaBlend);
        data[p + 1] = Math.round(data[p + 1] * (1 - alphaBlend) + targetG * alphaBlend);
        data[p + 2] = Math.round(data[p + 2] * (1 - alphaBlend) + targetB * alphaBlend);

        const x = idx % w;
        const y = (idx - x) / w;
        if (x > 0) stack.push(idx - 1);
        if (x < w - 1) stack.push(idx + 1);
        if (y > 0) stack.push(idx - w);
        if (y < h - 1) stack.push(idx + w);
      }

      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(imgSrc);
    img.src = imgSrc;
  });
}

export function PassportStudio({
  pack,
  onPackChange,
  bgColor,
  onBgColorChange,
  cutLines,
  onCutLinesChange,
  onPhotoLabelChange,
}: PassportStudioProps) {
  const [rawPhotoSrc, setRawPhotoSrc] = useState<string>(SAMPLE_PORTRAIT);
  const [processedSrc, setProcessedSrc] = useState<string>(SAMPLE_PORTRAIT);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    processPortraitWithBg(rawPhotoSrc, bgColor).then((result) => {
      if (active) setProcessedSrc(result);
    });
    return () => {
      active = false;
    };
  }, [rawPhotoSrc, bgColor]);

  function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawPhotoSrc(reader.result);
        onPhotoLabelChange(`Passport_${pack}x_${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleDownloadSheet() {
    const canvas = document.createElement('canvas');
    canvas.width = 1800;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cols = pack === 12 ? 4 : 3;
    const rows = Math.ceil(pack / cols);
    const pad = 60;
    const gap = 36;
    const cellW = (canvas.width - pad * 2 - gap * (cols - 1)) / cols;
    const cellH = (canvas.height - pad * 2 - gap * (rows - 1)) / rows;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      for (let i = 0; i < pack; i += 1) {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const x = pad + c * (cellW + gap);
        const y = pad + r * (cellH + gap);

        ctx.fillStyle = bgColor;
        ctx.fillRect(x, y, cellW, cellH);

        const scale = Math.max(cellW / img.width, cellH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, cellW, cellH);
        ctx.clip();
        ctx.drawImage(img, x + (cellW - drawW) / 2, y, drawW, drawH);
        ctx.restore();

        if (cutLines) {
          ctx.strokeStyle = '#64748B';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cellW, cellH);
          ctx.setLineDash([]);
        }
      }
      const link = document.createElement('a');
      link.download = `passport-4x6-${pack}photos.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = processedSrc;
  }

  const cols = pack === 12 ? 4 : 3;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F1F26]">4×6 Passport Photo Studio</h2>
          <p className="text-xs text-slate-600">
            Upload a headshot or preview with our studio sample. Choose background color &amp; grid count.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl hover:border-slate-400 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Photo
          </button>
          <button
            type="button"
            onClick={handleDownloadSheet}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl hover:border-slate-400 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Save 4×6 PNG
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <div className="text-xs font-semibold text-slate-700 mb-2">Photo Pack Count</div>
          <div className="grid grid-cols-4 gap-1.5">
            {([3, 6, 9, 12] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onPackChange(n)}
                className={`py-2 text-xs font-mono font-semibold rounded-xl border cursor-pointer ${
                  pack === n
                    ? 'bg-[#0D7377] text-white border-[#0D7377]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-700 mb-2">Studio Background</div>
          <div className="flex items-center gap-2">
            {BG_OPTIONS.map((opt) => (
              <button
                key={opt.hex}
                type="button"
                title={opt.label}
                aria-label={`Set background to ${opt.label}`}
                onClick={() => onBgColorChange(opt.hex)}
                className={`w-9 h-9 rounded-xl border-2 cursor-pointer transition-transform ${
                  bgColor === opt.hex ? 'border-[#0D7377] scale-105' : 'border-slate-200'
                }`}
                style={{ backgroundColor: opt.hex }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() => onCutLinesChange(!cutLines)}
            className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
              cutLines
                ? 'border-[#0F1F26] bg-[#0F1F26] text-white'
                : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            {cutLines ? 'Cut Borders: ON' : 'Cut Borders: OFF'}
          </button>
        </div>
      </div>

      {/* 4x6 Glossy Print Sheet Preview */}
      <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 sm:p-6">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
          <span>4×6 IN (101 × 152 MM) GLOSSY SHEET PREVIEW</span>
          <span>{pack} PHOTOS</span>
        </div>
        <div
          className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 grid gap-2.5 mx-auto max-w-lg"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: pack }).map((_, idx) => (
            <div
              key={idx}
              className={`aspect-[3/4] overflow-hidden relative ${cutLines ? 'border border-dashed border-slate-400' : ''}`}
              style={{ backgroundColor: bgColor }}
            >
              <img
                src={processedSrc}
                alt={`Passport photo slot ${idx + 1}`}
                className="w-full h-full object-cover object-top"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
