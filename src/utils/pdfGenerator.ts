import jsPDF from 'jspdf';
import { CardSubject, CardTemplate, PaperSize, PrintConfig, SchoolProfile, Student, Teacher } from '../types';
import { CARD_CORNER_RADIUS_MM, CARD_HEIGHT_MM, CARD_WIDTH_MM, renderCardToCanvas } from './cardRenderer';

export interface PdfGenerationProgress {
  currentPage: number;
  totalPages: number;
  currentStudent: string;
  percentage: number;
}

export async function generatePrintPdf(
  students: (Student | Teacher | CardSubject)[],
  template: CardTemplate,
  school: SchoolProfile,
  config: PrintConfig,
  onProgress?: (progress: PdfGenerationProgress) => void
): Promise<Blob> {
  const isCardPortrait = template.orientation === 'portrait';
  const cardW = isCardPortrait ? CARD_HEIGHT_MM : CARD_WIDTH_MM; // 54 or 85.6
  const cardH = isCardPortrait ? CARD_WIDTH_MM : CARD_HEIGHT_MM; // 85.6 or 54

  // Paper dimensions (in mm)
  const isA4 = config.paperSize === 'A4';
  const rawPaperWidth = isA4 ? 210 : 215; // A4 vs F4
  const rawPaperHeight = isA4 ? 297 : 330; // A4 vs F4

  // Match page orientation to card orientation to achieve 3x3 (9 cards/page)
  const isPageLandscape = !isCardPortrait;
  const pageWidth = isPageLandscape ? rawPaperHeight : rawPaperWidth;
  const pageHeight = isPageLandscape ? rawPaperWidth : rawPaperHeight;

  // Grid layout: 3 columns x 3 rows = 9 cards
  const cols = 3;
  const rows = 3;
  const cardsPerPage = cols * rows;

  const totalStudents = students.length;
  const totalPrintPages = Math.ceil(totalStudents / cardsPerPage);
  const totalPdfPages = config.printSide === 'both' ? totalPrintPages * 2 : totalPrintPages;

  // Initialize jsPDF (unit in mm, high precision)
  const pdf = new jsPDF({
    orientation: isPageLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [pageWidth, pageHeight],
    compress: true
  });

  // Calculate centered margins & grid spacing
  const gridTotalWidth = cols * cardW + (cols - 1) * config.cardGapMm;
  const gridTotalHeight = rows * cardH + (rows - 1) * config.cardGapMm;

  const marginX = config.marginLeftMm > 0 ? config.marginLeftMm : (pageWidth - gridTotalWidth) / 2;
  const marginY = config.marginTopMm > 0 ? config.marginTopMm : (pageHeight - gridTotalHeight) / 2;

  // Offscreen canvas for 300 DPI rendering
  const canvas = document.createElement('canvas');

  let pdfPageCount = 0;

  for (let pageIdx = 0; pageIdx < totalPrintPages; pageIdx++) {
    const pageStudents = students.slice(pageIdx * cardsPerPage, (pageIdx + 1) * cardsPerPage);

    // 1. Render Front Side (if front or both)
    if (config.printSide === 'front' || config.printSide === 'both') {
      if (pdfPageCount > 0) {
        pdf.addPage([pageWidth, pageHeight], isPageLandscape ? 'landscape' : 'portrait');
      }
      pdfPageCount++;

      // Draw page header/metadata info in non-printable margin
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text(
        `${school.name} - Lembar Cetak Kartu RFID (Muka Depan) - Halaman ${pageIdx + 1}/${totalPrintPages} [${config.mode === 'sticker' ? 'MODE STIKER RFID' : 'DIRECT PVC'}]`,
        marginX,
        Math.max(6, marginY - 4)
      );

      for (let i = 0; i < pageStudents.length; i++) {
        const student = pageStudents[i];
        const col = i % cols;
        const row = Math.floor(i / cols);

        const x = marginX + col * (cardW + config.cardGapMm);
        const y = marginY + row * (cardH + config.cardGapMm);

        if (onProgress) {
          onProgress({
            currentPage: pdfPageCount,
            totalPages: totalPdfPages,
            currentStudent: student.name,
            percentage: Math.round((pdfPageCount / totalPdfPages) * 100)
          });
        }

        // Render card at 300 DPI
        await renderCardToCanvas(canvas, template, student, school, 'front', 300);
        const imgData = canvas.toDataURL('image/jpeg', 0.95);

        // Draw card image to PDF
        pdf.addImage(imgData, 'JPEG', x, y, cardW, cardH, undefined, 'FAST');

        // Draw cutting lines & guides
        if (config.showCuttingGuides) {
          drawCardGuides(pdf, x, y, cardW, cardH, config);
        }
      }
    }

    // 2. Render Back Side (if back or both)
    if (config.printSide === 'back' || config.printSide === 'both') {
      if (pdfPageCount > 0) {
        pdf.addPage([pageWidth, pageHeight], isPageLandscape ? 'landscape' : 'portrait');
      }
      pdfPageCount++;

      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.text(
        `${school.name} - Lembar Cetak Kartu RFID (Muka Belakang - Dibalik Kolom untuk Duplex) - Hal ${pageIdx + 1}/${totalPrintPages}`,
        marginX,
        Math.max(6, marginY - 4)
      );

      for (let i = 0; i < pageStudents.length; i++) {
        const student = pageStudents[i];
        const rawCol = i % cols;
        // For duplex back printing, mirror the columns horizontally so when flipped on long edge, front and back match!
        const col = config.printSide === 'both' ? (cols - 1 - rawCol) : rawCol;
        const row = Math.floor(i / cols);

        const x = marginX + col * (cardW + config.cardGapMm);
        const y = marginY + row * (cardH + config.cardGapMm);

        if (onProgress) {
          onProgress({
            currentPage: pdfPageCount,
            totalPages: totalPdfPages,
            currentStudent: `${student.name} (Belakang)`,
            percentage: Math.round((pdfPageCount / totalPdfPages) * 100)
          });
        }

        // Render back side at 300 DPI
        await renderCardToCanvas(canvas, template, student, school, 'back', 300);
        const imgData = canvas.toDataURL('image/jpeg', 0.95);

        pdf.addImage(imgData, 'JPEG', x, y, cardW, cardH, undefined, 'FAST');

        if (config.showCuttingGuides) {
          drawCardGuides(pdf, x, y, cardW, cardH, config);
        }
      }
    }
  }

  return pdf.output('blob');
}

// Draw cutting guides, crosshairs, and sticker border
function drawCardGuides(
  pdf: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  config: PrintConfig
) {
  pdf.saveGraphicsState();
  pdf.setDrawColor(config.cuttingLineColor || '#94a3b8');
  pdf.setLineWidth(0.15); // Fine cutting guide

  const crossLen = 3; // 3mm crosshair mark

  if (config.cuttingLineStyle === 'dashed') {
    pdf.setLineDashPattern([1.5, 1], 0);
    pdf.rect(x, y, w, h);
  } else if (config.cuttingLineStyle === 'solid') {
    pdf.setLineDashPattern([], 0);
    pdf.rect(x, y, w, h);
  }

  // Crosshair registration marks at 4 corners
  pdf.setLineDashPattern([], 0);
  
  // Top-Left
  pdf.line(x - crossLen, y, x, y);
  pdf.line(x, y - crossLen, x, y);

  // Top-Right
  pdf.line(x + w, y, x + w + crossLen, y);
  pdf.line(x + w, y - crossLen, x + w, y);

  // Bottom-Left
  pdf.line(x - crossLen, y + h, x, y + h);
  pdf.line(x, y + h, x, y + h + crossLen);

  // Bottom-Right
  pdf.line(x + w, y + h, x + w + crossLen, y + h);
  pdf.line(x + w, y + h, x + w, y + h + crossLen);

  // If in sticker mode, draw rounded corner preview mark (3.18mm)
  if (config.mode === 'sticker' && config.cornerRounding) {
    pdf.setDrawColor(148, 163, 184);
    pdf.setLineDashPattern([0.5, 0.5], 0);
    pdf.roundedRect(x, y, w, h, CARD_CORNER_RADIUS_MM, CARD_CORNER_RADIUS_MM);
  }

  pdf.restoreGraphicsState();
}
