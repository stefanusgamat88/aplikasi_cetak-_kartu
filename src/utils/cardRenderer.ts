import { CardSubject, CardTemplate, SchoolProfile, Student, Teacher } from '../types';
import { generateBarcodeDataUrl, generateQrDataUrl } from './qrHelper';

// RFID CR80 standard dimensions (mm)
export const CARD_WIDTH_MM = 85.6;
export const CARD_HEIGHT_MM = 54;
export const CARD_CORNER_RADIUS_MM = 3.18; // standard CR80 corner radius

// Preloaded images cache for fast rendering
const imageCache = new Map<string, HTMLImageElement>();

export function preloadImage(src: string): Promise<HTMLImageElement> {
  if (imageCache.has(src)) {
    const cached = imageCache.get(src)!;
    if (cached.complete) return Promise.resolve(cached);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      // Return a fallback or reject gracefully
      resolve(img);
    };
    img.src = src;
  });
}

export async function renderCardToCanvas(
  canvas: HTMLCanvasElement,
  template: CardTemplate,
  person: CardSubject | Student | Teacher,
  school: SchoolProfile,
  side: 'front' | 'back' = 'front',
  dpi = 300
): Promise<void> {
  const isPortrait = template.orientation === 'portrait';
  const widthMm = isPortrait ? CARD_HEIGHT_MM : CARD_WIDTH_MM;
  const heightMm = isPortrait ? CARD_WIDTH_MM : CARD_HEIGHT_MM;

  // Cast or extract fields
  const student = person as Student;
  const teacher = person as Teacher;
  const isTeacher = !!(teacher.position || teacher.nip || teacher.nuptk || (person as any).personType === 'teacher');

  // Pixels calculation at specified DPI (1 inch = 25.4 mm)
  const dpmm = dpi / 25.4;
  const canvasWidth = Math.round(widthMm * dpmm);
  const canvasHeight = Math.round(heightMm * dpmm);

  canvas.width = canvasWidth;
  canvas.height = canvasHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Enable high-quality smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Draw Background
  const isFront = side === 'front';
  const bgType = isFront ? template.bgFrontType : template.bgBackType;
  const bgColor = isFront ? template.bgFrontColor : template.bgBackColor;
  const bgGradient = isFront ? template.bgFrontGradient : template.bgBackGradient;
  const bgImage = isFront ? template.bgFrontImage : template.bgBackImage;

  if (bgType === 'image' && bgImage) {
    try {
      const img = await preloadImage(bgImage);
      ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
    } catch {
      ctx.fillStyle = bgColor || '#0f172a';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
  } else if (bgType === 'gradient' && bgGradient) {
    // Parse or create standard linear gradient
    const grad = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    if (bgGradient.includes('#')) {
      const hexMatches = bgGradient.match(/#[a-fA-F0-9]{6}|#[a-fA-F0-9]{3}/g);
      if (hexMatches && hexMatches.length >= 2) {
        grad.addColorStop(0, hexMatches[0]);
        if (hexMatches.length === 3) {
          grad.addColorStop(0.5, hexMatches[1]);
          grad.addColorStop(1, hexMatches[2]);
        } else {
          grad.addColorStop(1, hexMatches[hexMatches.length - 1]);
        }
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = bgColor;
      }
    } else {
      ctx.fillStyle = bgColor;
    }
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  } else {
    ctx.fillStyle = bgColor || '#0f172a';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  // Draw subtle modern geometric background accents for aesthetic depth
  if (!bgImage) {
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 * (dpi / 96);
    
    // Wave lines / circuit lines
    ctx.beginPath();
    ctx.arc(canvasWidth * 0.9, canvasHeight * 0.1, canvasWidth * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(canvasWidth * 0.1, canvasHeight * 0.9, canvasWidth * 0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.04;
    for (let i = 0; i < canvasHeight; i += 18 * (dpi / 96)) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(canvasWidth, i);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Render Elements
  const elements = isFront ? template.elementsFront : template.elementsBack;

  for (const el of elements) {
    if (!el.visible) continue;

    const elX = (el.x / 100) * canvasWidth;
    const elY = (el.y / 100) * canvasHeight;
    const elW = (el.width / 100) * canvasWidth;
    const elH = (el.height / 100) * canvasHeight;

    ctx.save();

    // Scale font size according to DPI (1 pt ~ 1.333 px at 96 DPI, scale up for 300 DPI)
    const scaledFontSize = Math.max(8, (el.fontSize * (dpi / 72)));
    const fontWeight = el.fontWeight === 'bold' ? '700' : el.fontWeight === '800' ? '800' : el.fontWeight === '600' ? '600' : el.fontWeight === '500' ? '500' : '400';
    const fontFamily = el.fontFamily || 'Plus Jakarta Sans, sans-serif';
    ctx.font = `${fontWeight} ${scaledFontSize}px ${fontFamily}`;
    ctx.fillStyle = el.color || '#ffffff';
    ctx.textAlign = el.align || 'left';
    ctx.textBaseline = 'middle';

    switch (el.type) {
      case 'school_logo': {
        const logoSrc = school.logoUrl;
        if (logoSrc) {
          try {
            const logoImg = await preloadImage(logoSrc);
            const size = Math.min(elW, elH);
            ctx.drawImage(logoImg, elX - size / 2, elY - size / 2, size, size);
          } catch {
            drawDefaultSchoolEmblem(ctx, elX, elY, Math.min(elW, elH));
          }
        } else {
          drawDefaultSchoolEmblem(ctx, elX, elY, Math.min(elW, elH));
        }
        break;
      }

      case 'school_name': {
        let text = school.name || 'SMK NEGERI 1 TEKNOLOGI';
        if (el.textTransform === 'uppercase') text = text.toUpperCase();
        drawTextFit(ctx, text, elX, elY, elW * 1.1, scaledFontSize, el.align);
        break;
      }

      case 'card_title': {
        const text = isTeacher 
          ? 'KARTU IDENTITAS GURU & PEGAWAI'
          : (school.cardTitle || 'KARTU TANDA PELAJAR RFID');
        drawTextFit(ctx, text, elX, elY, elW * 1.1, scaledFontSize, el.align);
        break;
      }

      case 'school_sub': {
        const text = school.cardSubtitle || 'TERINTEGRASI SISTEM RFID';
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'rfid_badge': {
        // RFID Smart Chip icon / Contactless wave symbol
        drawRfidChipBadge(ctx, elX, elY, elW, elH, el.color || template.accentColor);
        break;
      }

      case 'photo': {
        const photoW = elW;
        const photoH = elH;
        const photoX = el.align === 'center' ? elX - photoW / 2 : elX;
        const photoY = elY - photoH / 2;
        const radius = (el.borderRadius || 3) * dpmm;

        // Draw photo border / container
        ctx.save();
        roundedRect(ctx, photoX, photoY, photoW, photoH, radius);
        ctx.clip();

        const photoUrl = person.photoUrl;
        if (photoUrl) {
          try {
            const photoImg = await preloadImage(photoUrl);
            ctx.drawImage(photoImg, photoX, photoY, photoW, photoH);
          } catch {
            drawDefaultStudentAvatar(ctx, photoX, photoY, photoW, photoH, person.gender);
          }
        } else {
          drawDefaultStudentAvatar(ctx, photoX, photoY, photoW, photoH, person.gender);
        }
        ctx.restore();

        // Stroke around photo
        ctx.save();
        roundedRect(ctx, photoX, photoY, photoW, photoH, radius);
        ctx.strokeStyle = el.color || template.accentColor || '#38bdf8';
        ctx.lineWidth = 2 * (dpi / 96);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'name': {
        let text = person.name || (isTeacher ? 'NAMA GURU' : 'NAMA SISWA');
        if (el.textTransform === 'uppercase') text = text.toUpperCase();
        drawTextFit(ctx, text, elX, elY, elW * 1.15, scaledFontSize, el.align);
        break;
      }

      case 'nisn': {
        const value = isTeacher ? '' : (student.nisn || '-');
        if (!value && isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'nip': {
        const value = isTeacher ? (teacher.nip || '-') : '';
        if (!value && !isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'nuptk': {
        const value = isTeacher ? (teacher.nuptk || '-') : '';
        if (!value && !isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'position': {
        const value = isTeacher ? (teacher.position || 'Tenaga Pendidik') : '';
        if (!value && !isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'subject': {
        const value = isTeacher ? (teacher.subject || '-') : '';
        if (!value && !isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'rank': {
        const value = isTeacher ? (teacher.rank || '-') : '';
        if (!value && !isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'employment_status': {
        const value = isTeacher ? (teacher.employmentStatus || '-') : '';
        if (!value && !isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'major': {
        const value = isTeacher ? '' : (student.major || '-');
        if (!value && isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'class': {
        const value = isTeacher ? '' : (student.className || '-');
        if (!value && isTeacher) break;
        const text = `${el.prefix || ''}${value}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'ttl': {
        const text = `${el.prefix || ''}${person.birthPlace || 'Kota'}, ${person.birthDate || '01-01-1990'}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'address': {
        const text = `${el.prefix || ''}${person.address || '-'}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'valid_thru': {
        const text = `${el.prefix || 'BERLAKU: '}${person.validUntil || '2028-12-31'}${el.suffix || ''}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'custom_text': {
        const text = el.customText || el.label || '';
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'headmaster_name': {
        const text = school.headmasterName || 'Drs. H. Kepala Sekolah';
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'headmaster_nip': {
        const text = `${el.prefix || 'NIP. '}${school.headmasterNip || '19700101 199501 1 001'}`;
        drawTextFit(ctx, text, elX, elY, elW, scaledFontSize, el.align);
        break;
      }

      case 'rules_text': {
        // Multi-line rules rendering
        const rules = school.cardRules && school.cardRules.length > 0
          ? school.cardRules
          : [
              '1. Kartu ini milik sekolah dan kartu identitas resmi.',
              '2. Wajib dibawa saat berada di lingkungan sekolah.',
              '3. Dilarang meminjamkan atau memindahtangankan kartu ini.',
              '4. Jika kartu hilang, segera lapor ke pihak sekolah.'
            ];

        const startX = elX - elW / 2;
        const startY = elY - elH / 2;
        const lineHeight = scaledFontSize * 1.45;
        let currentRuleY = startY;

        ctx.font = `normal ${scaledFontSize * 0.9}px ${fontFamily}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        rules.forEach((rule, rIdx) => {
          const ruleText = `${rIdx + 1}. ${rule}`;
          const words = ruleText.split(' ');
          let line = '';

          for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            if (metrics.width > elW && n > 0) {
              ctx.fillText(line, startX, currentRuleY);
              line = '   ' + words[n] + ' ';
              currentRuleY += lineHeight;
            } else {
              line = testLine;
            }
          }
          ctx.fillText(line, startX, currentRuleY);
          currentRuleY += lineHeight + (2 * (dpi / 96));
        });
        break;
      }

      case 'qr': {
        // QR Code encoding Identifier + Info + RFID
        const qrPayload = JSON.stringify({
          id: (student.nisn || teacher.nip || teacher.id),
          name: person.name,
          rfid: person.rfidUid,
          type: isTeacher ? 'TEACHER' : 'STUDENT',
          school: school.name,
          valid: person.validUntil
        });
        const qrDataUrl = await generateQrDataUrl(qrPayload, '#0f172a', '#ffffff');
        if (qrDataUrl) {
          const qrImg = await preloadImage(qrDataUrl);
          const size = Math.min(elW, elH);
          const qX = el.align === 'center' ? elX - size / 2 : elX;
          const qY = elY - size / 2;

          // White rounded background card for QR Code
          ctx.save();
          ctx.fillStyle = '#ffffff';
          roundedRect(ctx, qX - 2, qY - 2, size + 4, size + 4, 3 * (dpi / 96));
          ctx.fill();
          ctx.drawImage(qrImg, qX, qY, size, size);
          ctx.restore();
        }
        break;
      }

      case 'barcode': {
        const barcodeVal = student.nisn || teacher.nip || person.rfidUid || '0000000000';
        const barcodeDataUrl = generateBarcodeDataUrl(barcodeVal, 300, 70);
        if (barcodeDataUrl) {
          const bImg = await preloadImage(barcodeDataUrl);
          const bW = elW;
          const bH = elH;
          const bX = el.align === 'center' ? elX - bW / 2 : elX;
          const bY = elY - bH / 2;

          ctx.drawImage(bImg, bX, bY, bW, bH);
        }
        break;
      }

      case 'signature': {
        if (school.signatureUrl) {
          try {
            const sigImg = await preloadImage(school.signatureUrl);
            const sW = elW;
            const sH = elH;
            const sX = el.align === 'center' ? elX - sW / 2 : elX;
            const sY = elY - sH / 2;
            ctx.drawImage(sigImg, sX, sY, sW, sH);
          } catch {
            drawDefaultSignature(ctx, elX, elY, elW, elH);
          }
        } else {
          drawDefaultSignature(ctx, elX, elY, elW, elH);
        }
        break;
      }

      case 'stamp': {
        if (school.stampUrl) {
          try {
            const stampImg = await preloadImage(school.stampUrl);
            const sW = Math.min(elW, elH);
            ctx.drawImage(stampImg, elX - sW / 2, elY - sW / 2, sW, sW);
          } catch {
            drawDefaultSchoolStamp(ctx, elX, elY, Math.min(elW, elH), school.name);
          }
        } else {
          drawDefaultSchoolStamp(ctx, elX, elY, Math.min(elW, elH), school.name);
        }
        break;
      }
    }

    ctx.restore();
  }
}

// Helper: Rounded Rectangle path
export function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

// Draw auto-fit text (scales font down if text exceeds maximum width)
function drawTextFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  initialFontSize: number,
  align: 'left' | 'center' | 'right' = 'left'
) {
  let fontSize = initialFontSize;
  ctx.textAlign = align;

  const fontParts = ctx.font.split(' ');
  const fontFamily = fontParts.slice(fontParts.length - 2).join(' ');
  const fontStyle = fontParts.slice(0, fontParts.length - 2).join(' ');

  let metrics = ctx.measureText(text);
  while (metrics.width > maxWidth && fontSize > 6) {
    fontSize -= 0.5;
    ctx.font = `${fontStyle} ${fontSize}px ${fontFamily}`;
    metrics = ctx.measureText(text);
  }

  ctx.fillText(text, x, y);
}

// Default graphical school emblem if no custom logo provided
function drawDefaultSchoolEmblem(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  const radius = size / 2;
  
  // Golden shield/circle
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0284c7';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#facc15';
  ctx.stroke();

  // Inner star & book icon
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y - radius * 0.2, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();

  // Book base
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(x - radius * 0.5, y + radius * 0.4);
  ctx.lineTo(x, y + radius * 0.1);
  ctx.lineTo(x + radius * 0.5, y + radius * 0.4);
  ctx.lineTo(x, y + radius * 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// Default avatar placeholder for student photo
function drawDefaultStudentAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  gender: 'L' | 'P'
) {
  ctx.save();
  // Neutral background
  ctx.fillStyle = gender === 'P' ? '#be185d' : '#0369a1';
  ctx.fillRect(x, y, w, h);

  // Simple head & shoulders
  ctx.fillStyle = '#f8fafc';
  
  // Head
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.4, w * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 1.1, w * 0.45, Math.PI, 0, false);
  ctx.fill();

  ctx.restore();
}

// RFID Smart badge graphic
function drawRfidChipBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accentColor: string
) {
  ctx.save();
  const radius = Math.min(w, h) / 2;

  // Contactless RFID wave arches
  ctx.strokeStyle = accentColor || '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';

  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(x, y, radius * (i * 0.3), -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  }

  // Small RFID Chip box
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x - radius * 0.3, y - radius * 0.3, radius * 0.6, radius * 0.6);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - radius * 0.3, y - radius * 0.3, radius * 0.6, radius * 0.6);

  ctx.restore();
}

// Default cursive signature
function drawDefaultSignature(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const startX = x - w * 0.35;
  const startY = y;

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.bezierCurveTo(startX + w * 0.2, startY - h * 0.4, startX + w * 0.3, startY + h * 0.4, startX + w * 0.5, startY - h * 0.2);
  ctx.bezierCurveTo(startX + w * 0.6, startY + h * 0.3, startX + w * 0.8, startY - h * 0.1, startX + w * 0.85, startY + h * 0.1);
  ctx.stroke();

  // Underline flourish
  ctx.beginPath();
  ctx.moveTo(startX, startY + h * 0.3);
  ctx.lineTo(startX + w * 0.8, startY + h * 0.3);
  ctx.stroke();

  ctx.restore();
}

// Default stamp badge
function drawDefaultSchoolStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  schoolName: string
) {
  ctx.save();
  const radius = size / 2;

  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, radius * 0.8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = 'bold 8px sans-serif';
  ctx.fillStyle = '#0284c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TERVERIFIKASI', x, y);

  ctx.restore();
}

// Export single card to High-Res PNG Data URL
export async function exportCardAsPng(
  template: CardTemplate,
  person: CardSubject | Student | Teacher,
  school: SchoolProfile,
  side: 'front' | 'back' = 'front',
  dpi = 300
): Promise<string> {
  const canvas = document.createElement('canvas');
  await renderCardToCanvas(canvas, template, person, school, side, dpi);
  return canvas.toDataURL('image/png', 1.0);
}
