import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
  className?: string;
  alt?: string;
}

export function QrCodeSvg({
  value,
  size = 180,
  darkColor = '#0F1F26',
  lightColor = '#FFFFFF',
  className = '',
  alt = 'Scannable QR code',
}: QrCodeSvgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: darkColor, light: lightColor },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size, darkColor, lightColor]);

  if (!dataUrl) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-xs text-slate-500 rounded-xl ${className}`}
        style={{ width: size, height: size }}
        aria-label={alt}
      >
        Generating QR…
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      className={`block rounded-xl ${className}`}
    />
  );
}

export async function downloadQrPng(value: string, filename: string, darkColor = '#0F1F26'): Promise<void> {
  const url = await QRCode.toDataURL(value, {
    width: 1024,
    margin: 3,
    errorCorrectionLevel: 'H',
    color: { dark: darkColor, light: '#FFFFFF' },
  });
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
