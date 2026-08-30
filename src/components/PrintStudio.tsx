import React, { useState, useEffect, useRef } from 'react';
import { 
  Printer, 
  Download, 
  Settings2, 
  FileText, 
  Layers, 
  Scissors, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle,
  FolderArchive,
  RefreshCcw,
  Sliders,
  GraduationCap,
  Users,
  LayoutTemplate
} from 'lucide-react';
import confetti from 'canvas-confetti';
import JSZip from 'jszip';
import { CardSubject, CardTemplate, PaperSize, PrintConfig, SchoolProfile, Student, Teacher } from '../types';
import { CARD_CORNER_RADIUS_MM, CARD_HEIGHT_MM, CARD_WIDTH_MM, exportCardAsPng, renderCardToCanvas } from '../utils/cardRenderer';
import { generatePrintPdf, PdfGenerationProgress } from '../utils/pdfGenerator';

interface PrintStudioProps {
  students: Student[];
  teachers?: Teacher[];
  templates: CardTemplate[];
  activeTemplate: CardTemplate;
  studentTemplate?: CardTemplate;
  teacherTemplate?: CardTemplate;
  school: SchoolProfile;
  initialTarget?: 'student' | 'teacher';
}

export const PrintStudio: React.FC<PrintStudioProps> = ({
  students,
  teachers = [],
  templates,
  activeTemplate,
  studentTemplate,
  teacherTemplate,
  school,
  initialTarget = 'student'
}) => {
  const [printTarget, setPrintTarget] = useState<'student' | 'teacher'>(initialTarget);
  
  const defaultForTarget = printTarget === 'teacher' 
    ? (teacherTemplate || activeTemplate) 
    : (studentTemplate || activeTemplate);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(defaultForTarget.id);

  // When printTarget changes, update selected template to match the target type if appropriate
  useEffect(() => {
    const targetDefault = printTarget === 'teacher'
      ? (teacherTemplate || activeTemplate)
      : (studentTemplate || activeTemplate);
    setSelectedTemplateId(targetDefault.id);
  }, [printTarget, studentTemplate, teacherTemplate, activeTemplate]);

  // Pick current template based on selection or fallback
  const currentTemplate = templates.find(t => t.id === selectedTemplateId) || defaultForTarget;

  // Selected subjects for print
  const printSubjects: CardSubject[] = (
    printTarget === 'teacher'
      ? teachers.filter(t => t.selectedForPrint)
      : students.filter(s => s.selectedForPrint)
  ) as CardSubject[];

  const [printConfig, setPrintConfig] = useState<PrintConfig>({
    paperSize: 'A4',
    paperOrientation: currentTemplate.orientation === 'portrait' ? 'portrait' : 'landscape',
    cardsPerPage: 9,
    mode: 'sticker', // sticker vs direct
    showCuttingGuides: true,
    cuttingLineStyle: 'dashed',
    cuttingLineColor: '#94a3b8',
    bleedMarginMm: 0.5,
    cardGapMm: 2,
    marginTopMm: 12,
    marginLeftMm: 12,
    printSide: 'front', // 'front' | 'back' | 'both'
    selectedStudentIds: printSubjects.map(s => s.id),
    cornerRounding: true
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<PdfGenerationProgress | null>(null);

  const sheetCanvasRef = useRef<HTMLCanvasElement>(null);

  // Cards per page calculation (3 x 3 = 9)
  const cardsPerPage = 9;
  const totalPages = Math.max(1, Math.ceil(printSubjects.length / cardsPerPage));
  const currentSheetSubjects = printSubjects.slice((currentPage - 1) * cardsPerPage, currentPage * cardsPerPage);

  // Update paper orientation when template orientation changes
  useEffect(() => {
    setPrintConfig(prev => ({
      ...prev,
      paperOrientation: currentTemplate.orientation === 'portrait' ? 'portrait' : 'landscape'
    }));
  }, [currentTemplate.orientation]);

  // Reset current page when target or count changes
  useEffect(() => {
    setCurrentPage(1);
  }, [printTarget, printSubjects.length]);

  // Render current sheet preview on canvas
  useEffect(() => {
    renderSheetPreview();
  }, [printConfig, currentTemplate, currentSheetSubjects, school, currentPage, printTarget]);

  const renderSheetPreview = async () => {
    const canvas = sheetCanvasRef.current;
    if (!canvas) return;

    const isCardPortrait = currentTemplate.orientation === 'portrait';
    const cardW_mm = isCardPortrait ? CARD_HEIGHT_MM : CARD_WIDTH_MM; // 54 or 85.6
    const cardH_mm = isCardPortrait ? CARD_WIDTH_MM : CARD_HEIGHT_MM; // 85.6 or 54

    const isA4 = printConfig.paperSize === 'A4';
    const rawW = isA4 ? 210 : 215;
    const rawH = isA4 ? 297 : 330;

    const isLandscape = !isCardPortrait;
    const sheetW_mm = isLandscape ? rawH : rawW;
    const sheetH_mm = isLandscape ? rawW : rawH;

    // Render scale for preview
    const scale = 3;
    canvas.width = Math.round(sheetW_mm * scale);
    canvas.height = Math.round(sheetH_mm * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw clean white paper sheet background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw subtle paper margins guide
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(5 * scale, 5 * scale, canvas.width - 10 * scale, canvas.height - 10 * scale);

    // Draw Header in Margin
    const titleText = printTarget === 'teacher' ? 'KARTU PEGAWAI / GURU RFID' : 'KARTU PELAJAR RFID';
    ctx.font = `bold ${8 * scale}px Plus Jakarta Sans, sans-serif`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(
      `${school.name} - Lembar Cetak ${titleText} (Hal ${currentPage}/${totalPages}) [${printConfig.mode === 'sticker' ? 'MODE STIKER RFID' : 'DIRECT PVC'}]`,
      12 * scale,
      9 * scale
    );

    // 3 x 3 Grid math
    const cols = 3;
    const rows = 3;
    const gridTotalW = cols * cardW_mm + (cols - 1) * printConfig.cardGapMm;
    const gridTotalH = rows * cardH_mm + (rows - 1) * printConfig.cardGapMm;

    const startX_mm = printConfig.marginLeftMm > 0 ? printConfig.marginLeftMm : (sheetW_mm - gridTotalW) / 2;
    const startY_mm = printConfig.marginTopMm > 0 ? printConfig.marginTopMm : (sheetH_mm - gridTotalH) / 2;

    const cardCanvas = document.createElement('canvas');

    for (let i = 0; i < currentSheetSubjects.length; i++) {
      const subject = currentSheetSubjects[i];
      const col = i % cols;
      const row = Math.floor(i / cols);

      const x_mm = startX_mm + col * (cardW_mm + printConfig.cardGapMm);
      const y_mm = startY_mm + row * (cardH_mm + printConfig.cardGapMm);

      const x_px = x_mm * scale;
      const y_px = y_mm * scale;
      const w_px = cardW_mm * scale;
      const h_px = cardH_mm * scale;

      // Render individual card
      const side = printConfig.printSide === 'back' ? 'back' : 'front';
      await renderCardToCanvas(cardCanvas, currentTemplate, subject, school, side, 150);

      // Draw card on sheet
      ctx.drawImage(cardCanvas, x_px, y_px, w_px, h_px);

      // Draw cutting lines & guides if enabled
      if (printConfig.showCuttingGuides) {
        ctx.save();
        ctx.strokeStyle = printConfig.cuttingLineColor || '#94a3b8';
        ctx.lineWidth = 1;

        if (printConfig.cuttingLineStyle === 'dashed') {
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(x_px, y_px, w_px, h_px);
        } else if (printConfig.cuttingLineStyle === 'solid') {
          ctx.setLineDash([]);
          ctx.strokeRect(x_px, y_px, w_px, h_px);
        }

        // Crosshairs at corners
        const cross = 6;
        ctx.setLineDash([]);
        // TL
        ctx.beginPath(); ctx.moveTo(x_px - cross, y_px); ctx.lineTo(x_px, y_px); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x_px, y_px - cross); ctx.lineTo(x_px, y_px); ctx.stroke();
        // TR
        ctx.beginPath(); ctx.moveTo(x_px + w_px, y_px); ctx.lineTo(x_px + w_px + cross, y_px); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x_px + w_px, y_px - cross); ctx.lineTo(x_px + w_px, y_px); ctx.stroke();
        // BL
        ctx.beginPath(); ctx.moveTo(x_px - cross, y_px + h_px); ctx.lineTo(x_px, y_px + h_px); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x_px, y_px + h_px); ctx.lineTo(x_px, y_px + h_px + cross); ctx.stroke();
        // BR
        ctx.beginPath(); ctx.moveTo(x_px + w_px, y_px + h_px); ctx.lineTo(x_px + w_px + cross, y_px + h_px); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x_px + w_px, y_px + h_px); ctx.lineTo(x_px + w_px, y_px + h_px + cross); ctx.stroke();

        ctx.restore();
      }
    }
  };

  // Export 300 DPI PDF Ready for Print
  const handleExportPdf = async () => {
    if (printSubjects.length === 0) {
      alert(`Pilih minimal 1 ${printTarget === 'teacher' ? 'guru' : 'siswa'} untuk dicetak.`);
      return;
    }

    setIsGeneratingPdf(true);
    try {
      const pdfBlob = await generatePrintPdf(
        printSubjects,
        currentTemplate,
        school,
        printConfig,
        progress => {
          setPdfProgress(progress);
        }
      );

      const targetLabel = printTarget === 'teacher' ? 'GURU_GTK' : 'PELAJAR';
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `KARTU_${targetLabel}_RFID_${school.name.replace(/\s+/g, '_')}_${printConfig.paperSize}_300DPI.pdf`;
      link.click();
      URL.revokeObjectURL(url);

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Terjadi kesalahan saat membuat file PDF.');
    } finally {
      setIsGeneratingPdf(false);
      setPdfProgress(null);
    }
  };

  // Export all cards to ZIP of PNGs
  const handleExportZipPng = async () => {
    if (printSubjects.length === 0) return;

    setIsExportingZip(true);
    try {
      const zip = new JSZip();
      const folderFront = zip.folder('Muka_Depan_300DPI');
      const folderBack = zip.folder('Muka_Belakang_300DPI');

      for (const subject of printSubjects) {
        const idCode = 'nisn' in subject ? (subject as Student).nisn : ((subject as Teacher).nip || (subject as Teacher).nuptk || subject.id);
        const nameCode = subject.name.replace(/\s+/g, '_');

        // Front
        const frontPng = await exportCardAsPng(currentTemplate, subject, school, 'front', 300);
        const frontBase64 = frontPng.split(',')[1];
        folderFront?.file(`${idCode}_${nameCode}_DEPAN.png`, frontBase64, { base64: true });

        // Back
        const backPng = await exportCardAsPng(currentTemplate, subject, school, 'back', 300);
        const backBase64 = backPng.split(',')[1];
        folderBack?.file(`${idCode}_${nameCode}_BELAKANG.png`, backBase64, { base64: true });
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const targetLabel = printTarget === 'teacher' ? 'Guru' : 'Siswa';
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Foto_Kartu_${targetLabel}_RFID_${school.name.replace(/\s+/g, '_')}_PNG.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Gagal mengekspor ZIP PNG.');
    } finally {
      setIsExportingZip(false);
    }
  };

  // Direct Browser Print
  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner Control Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-emerald-500/20">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-white">Studio Cetak Massal Kartu RFID (300 DPI)</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                HD Print Ready
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Format lembar {printConfig.paperSize} • Grid 3 × 3 (9 kartu per lembar) • Presisi RFID 85.6 × 54 mm
            </p>
          </div>
        </div>

        {/* Action Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          
          <button
            onClick={handleExportZipPng}
            disabled={isExportingZip || printSubjects.length === 0}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 transition-all disabled:opacity-50"
          >
            <FolderArchive className="w-4 h-4 text-sky-400" />
            <span>{isExportingZip ? 'Mengemas ZIP...' : 'Export Semua PNG (.ZIP)'}</span>
          </button>

          <button
            id="btn-generate-pdf-main"
            onClick={handleExportPdf}
            disabled={isGeneratingPdf || printSubjects.length === 0}
            className="flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 rounded-xl shadow-lg shadow-emerald-500/20 transition-all active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {isGeneratingPdf
                ? `Menyiapkan PDF 300 DPI (${pdfProgress?.percentage || 0}%)...`
                : `Export PDF Siap Cetak (${printSubjects.length} Kartu)`}
            </span>
          </button>

          <button
            onClick={handleBrowserPrint}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Direct Print</span>
          </button>

        </div>

      </div>

      {/* Main Workspace Layout (Settings on Left, Sheet Live Preview on Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT: Print Settings Panel (4 columns) */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
          
          {/* Target Selector (Siswa vs Guru) */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Pilih Kategori Kartu yang Dicetak</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPrintTarget('student')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  printTarget === 'student'
                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-md'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4 text-indigo-400" />
                <span>Kartu Siswa ({students.filter(s => s.selectedForPrint).length})</span>
              </button>

              <button
                onClick={() => setPrintTarget('teacher')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  printTarget === 'teacher'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-md'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-amber-400" />
                <span>Kartu Guru ({teachers.filter(t => t.selectedForPrint).length})</span>
              </button>
            </div>
          </div>

          {/* Template Selection for Printing */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <LayoutTemplate className="w-3.5 h-3.5 text-sky-400" />
                <span>Pilih Template Kartu</span>
              </span>
              <span className="text-[10px] text-slate-500 uppercase">{currentTemplate.orientation}</span>
            </label>
            <select
              value={selectedTemplateId}
              onChange={e => setSelectedTemplateId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {templates.map(tmpl => (
                <option key={tmpl.id} value={tmpl.id}>
                  {tmpl.name} ({tmpl.orientation === 'portrait' ? '🟦 Portrait' : '🟩 Landscape'})
                </option>
              ))}
            </select>
          </div>

          {/* 1. Paper Size Selector (A4 vs F4) */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Ukuran Kertas Cetak</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPrintConfig({ ...printConfig, paperSize: 'A4' })}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-left ${
                  printConfig.paperSize === 'A4'
                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div>Kertas A4</div>
                <div className="text-[10px] text-slate-500 font-normal mt-0.5">210 mm × 297 mm</div>
              </button>

              <button
                onClick={() => setPrintConfig({ ...printConfig, paperSize: 'F4' })}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-left ${
                  printConfig.paperSize === 'F4'
                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div>Kertas F4 / Folio</div>
                <div className="text-[10px] text-slate-500 font-normal mt-0.5">215 mm × 330 mm</div>
              </button>
            </div>
          </div>

          {/* 2. Print Mode (Sticker vs Direct PVC) */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Mode Cetak Kartu</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPrintConfig({ ...printConfig, mode: 'sticker' })}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-left ${
                  printConfig.mode === 'sticker'
                    ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div>🏷️ Mode Tempel (Stiker)</div>
                <div className="text-[10px] text-slate-500 font-normal mt-0.5">Ditempel ke kartu RFID kosong</div>
              </button>

              <button
                onClick={() => setPrintConfig({ ...printConfig, mode: 'direct' })}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-left ${
                  printConfig.mode === 'direct'
                    ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div>🪪 Direct Print PVC</div>
                <div className="text-[10px] text-slate-500 font-normal mt-0.5">Cetak langsung ke kartu PVC</div>
              </button>
            </div>
          </div>

          {/* 3. Print Side (Muka Depan / Muka Belakang / Bolak-Balik) */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Sisi yang Dicetak</label>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              <button
                onClick={() => setPrintConfig({ ...printConfig, printSide: 'front' })}
                className={`p-2 rounded-lg border font-semibold ${
                  printConfig.printSide === 'front'
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Depan Saja
              </button>
              <button
                onClick={() => setPrintConfig({ ...printConfig, printSide: 'back' })}
                className={`p-2 rounded-lg border font-semibold ${
                  printConfig.printSide === 'back'
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Belakang Saja
              </button>
              <button
                onClick={() => setPrintConfig({ ...printConfig, printSide: 'both' })}
                className={`p-2 rounded-lg border font-semibold ${
                  printConfig.printSide === 'both'
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Bolak-Balik (Duplex)
              </button>
            </div>
          </div>

          {/* 4. Cutting Lines & Guides Settings */}
          <div className="space-y-3 pt-3 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Scissors className="w-3.5 h-3.5 text-amber-400" />
                <span>Garis Bantu Potong (Cutting Line)</span>
              </label>
              <input
                type="checkbox"
                checked={printConfig.showCuttingGuides}
                onChange={e => setPrintConfig({ ...printConfig, showCuttingGuides: e.target.checked })}
                className="accent-indigo-600 rounded"
              />
            </div>

            {printConfig.showCuttingGuides && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Gaya Garis</label>
                  <select
                    value={printConfig.cuttingLineStyle}
                    onChange={e => setPrintConfig({ ...printConfig, cuttingLineStyle: e.target.value as any })}
                    className="w-full px-2 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-xs"
                  >
                    <option value="dashed">Garis Putus-putus</option>
                    <option value="solid">Garis Lurus Solid</option>
                    <option value="crosshair">Tanda Silang Sudut</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Warna Garis</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={printConfig.cuttingLineColor}
                      onChange={e => setPrintConfig({ ...printConfig, cuttingLineColor: e.target.value })}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-slate-950 border border-slate-700"
                    />
                    <span className="text-xs font-mono text-slate-400">{printConfig.cuttingLineColor}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 5. Calibrated Margins */}
          <div className="space-y-3 pt-3 border-t border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-sky-400" />
                <span>Kalibrasi Margin Kertas</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Margin Atas ({printConfig.marginTopMm} mm)
                </label>
                <input
                  type="range"
                  min={2}
                  max={30}
                  value={printConfig.marginTopMm}
                  onChange={e => setPrintConfig({ ...printConfig, marginTopMm: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Margin Kiri ({printConfig.marginLeftMm} mm)
                </label>
                <input
                  type="range"
                  min={2}
                  max={30}
                  value={printConfig.marginLeftMm}
                  onChange={e => setPrintConfig({ ...printConfig, marginLeftMm: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Jarak Antar Kartu ({printConfig.cardGapMm} mm)
              </label>
              <input
                type="range"
                min={0}
                max={10}
                value={printConfig.cardGapMm}
                onChange={e => setPrintConfig({ ...printConfig, cardGapMm: Number(e.target.value) })}
                className="w-full accent-indigo-500"
              />
            </div>
          </div>

        </div>

        {/* RIGHT: Live Sheet Preview (8 columns) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Pagination & Sheet Nav Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="text-xs font-bold text-white px-2">
                Halaman {currentPage} dari {totalPages} ({currentSheetSubjects.length} kartu di lembar ini)
              </span>

              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-400 font-medium hidden sm:block">
              Total {printSubjects.length} {printTarget === 'teacher' ? 'guru/GTK' : 'siswa'} siap cetak ({totalPages} lembar {printConfig.paperSize})
            </div>
          </div>

          {/* Interactive Sheet Preview Canvas */}
          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 flex items-center justify-center overflow-auto shadow-2xl min-h-[500px]">
            <div className="bg-white rounded-lg shadow-2xl p-1 border border-slate-400/50 max-w-full overflow-auto">
              <canvas
                ref={sheetCanvasRef}
                className="max-w-full h-auto object-contain mx-auto block"
              />
            </div>
          </div>

          {/* Precision Printing Guide note */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-400">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white mb-0.5">Petunjuk Cetak Presisi 100%:</p>
              <p>
                Saat mencetak dari file PDF, pastikan opsi cetak printer Anda diatur ke <strong className="text-emerald-300">"Actual Size"</strong> atau <strong className="text-emerald-300">"Scale 100%"</strong> (bukan "Fit to Page") agar ukuran kartu tetap presisi 85.6 mm × 54 mm dan pas dengan kartu RFID PVC standar.
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
