import QRCode from 'qrcode';

// In-memory cache for QR code data URLs
const qrCache = new Map<string, string>();

export async function generateQrDataUrl(text: string, color = '#000000', bgColor = '#ffffff'): Promise<string> {
  const cacheKey = `${text}_${color}_${bgColor}`;
  if (qrCache.has(cacheKey)) {
    return qrCache.get(cacheKey)!;
  }

  try {
    const url = await QRCode.toDataURL(text, {
      width: 300,
      margin: 1,
      color: {
        dark: color,
        light: bgColor === 'transparent' ? '#00000000' : bgColor
      },
      errorCorrectionLevel: 'M'
    });
    qrCache.set(cacheKey, url);
    return url;
  } catch (err) {
    console.error('Failed to generate QR Code:', err);
    return '';
  }
}

// Generate simple 1D barcode pattern on canvas for NISN
export function generateBarcodeDataUrl(text: string, width = 300, height = 70): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#0f172a';
  
  // Deterministic bar widths based on char codes
  let currentX = 15;
  const barHeight = height - 20;

  // Start guard
  ctx.fillRect(currentX, 6, 2, barHeight); currentX += 4;
  ctx.fillRect(currentX, 6, 2, barHeight); currentX += 6;

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const pattern = [(code % 3) + 1, ((code >> 1) % 3) + 1, ((code >> 2) % 3) + 1, 2];
    
    for (let j = 0; j < pattern.length; j++) {
      const w = pattern[j];
      if (j % 2 === 0) {
        ctx.fillRect(currentX, 6, w * 1.6, barHeight);
      }
      currentX += (w * 1.6) + 1.8;
      if (currentX > width - 25) break;
    }
  }

  // End guard
  ctx.fillRect(width - 15, 6, 2, barHeight);
  ctx.fillRect(width - 10, 6, 2, barHeight);

  // Text label below bars
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`* ${text} *`, width / 2, height - 4);

  return canvas.toDataURL('image/png');
}
