import React, { useState, useRef, useEffect } from 'react';
import { 
  Palette, 
  Type, 
  Image as ImageIcon, 
  QrCode, 
  Layers, 
  Sparkles, 
  RotateCw, 
  Save, 
  Upload, 
  Trash2, 
  Eye, 
  EyeOff, 
  Move, 
  Sliders, 
  Check, 
  Undo, 
  Plus, 
  Download, 
  Smartphone, 
  CreditCard,
  ZoomIn,
  ZoomOut,
  RefreshCcw,
  Sparkle,
  GraduationCap,
  Users,
  Briefcase,
  Award,
  BookOpen,
  Hash,
  MapPin,
  Calendar,
  FileCheck,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { CardElement, CardOrientation, CardTemplate, ElementType, SchoolProfile, Student, Teacher } from '../types';
import { 
  PRESET_TEMPLATES, 
  TEMPLATE_LANDSCAPE, 
  TEMPLATE_PORTRAIT, 
  TEMPLATE_TEACHER_LANDSCAPE, 
  TEMPLATE_TEACHER_PORTRAIT 
} from '../utils/defaultData';
import { exportCardAsPng, renderCardToCanvas } from '../utils/cardRenderer';

interface CardVisualEditorProps {
  studentTemplate: CardTemplate;
  teacherTemplate: CardTemplate;
  onUpdateStudentTemplate: (template: CardTemplate) => void;
  onUpdateTeacherTemplate: (template: CardTemplate) => void;
  activeTargetType: 'student' | 'teacher';
  onChangeTargetType: (target: 'student' | 'teacher') => void;
  sampleStudent: Student;
  sampleTeacher: Teacher;
  school: SchoolProfile;
  savedTemplates: CardTemplate[];
  onSaveTemplatePreset: (template: CardTemplate) => void;
}

export const CardVisualEditor: React.FC<CardVisualEditorProps> = ({
  studentTemplate,
  teacherTemplate,
  onUpdateStudentTemplate,
  onUpdateTeacherTemplate,
  activeTargetType,
  onChangeTargetType,
  sampleStudent,
  sampleTeacher,
  school,
  savedTemplates,
  onSaveTemplatePreset
}) => {
  // Current active template & sample person based on mode
  const isTeacherMode = activeTargetType === 'teacher';
  const template = isTeacherMode ? teacherTemplate : studentTemplate;
  const samplePerson = isTeacherMode ? sampleTeacher : sampleStudent;

  const onUpdateTemplate = (updated: CardTemplate) => {
    if (isTeacherMode) {
      onUpdateTeacherTemplate({ ...updated, targetType: 'teacher' });
    } else {
      onUpdateStudentTemplate({ ...updated, targetType: 'student' });
    }
  };

  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [activeSidebarTab, setActiveSidebarTab] = useState<'presets' | 'elements' | 'background' | 'properties'>('presets');
  const [presetFilter, setPresetFilter] = useState<'all' | 'student' | 'teacher'>(activeTargetType);
  const [zoomLevel, setZoomLevel] = useState(1.4);
  const [isSavedToast, setIsSavedToast] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgImageInputRef = useRef<HTMLInputElement>(null);
  const templateJsonInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentElements = activeSide === 'front' ? template.elementsFront : template.elementsBack;
  const selectedElement = currentElements.find(e => e.id === selectedElementId) || null;

  // Sync preset filter when target type changes
  useEffect(() => {
    setPresetFilter(activeTargetType);
    setSelectedElementId(null);
  }, [activeTargetType]);

  // Render preview canvas whenever template, side, person, or school changes
  useEffect(() => {
    if (canvasRef.current && template && samplePerson) {
      renderCardToCanvas(canvasRef.current, template, samplePerson, school, activeSide, 250);
    }
  }, [template, samplePerson, school, activeSide]);

  // Update selected element property
  const updateElement = (id: string, updates: Partial<CardElement>) => {
    const isFront = activeSide === 'front';
    const targetElements = isFront ? template.elementsFront : template.elementsBack;

    const newElements = targetElements.map(el => (el.id === id ? { ...el, ...updates } : el));

    onUpdateTemplate({
      ...template,
      [isFront ? 'elementsFront' : 'elementsBack']: newElements
    });
  };

  // Add new element to card
  const handleAddElement = (type: ElementType, customLabel?: string, defaultPrefix?: string) => {
    const newId = `el-${type}-${Date.now()}`;
    let newEl: CardElement = {
      id: newId,
      type,
      label: customLabel || type.toUpperCase(),
      x: 50,
      y: 50,
      width: 40,
      height: 5,
      fontSize: 5,
      fontWeight: '600',
      color: '#ffffff',
      align: 'center',
      visible: true,
      fontFamily: 'Plus Jakarta Sans',
      prefix: defaultPrefix || ''
    };

    if (type === 'photo') {
      newEl = {
        ...newEl,
        label: isTeacherMode ? 'Foto Guru' : 'Foto Siswa',
        width: 25,
        height: 25,
        borderRadius: 3.5,
        border: isTeacherMode ? '2px solid #fbbf24' : '2px solid #38bdf8'
      };
    } else if (type === 'name') {
      newEl = {
        ...newEl,
        label: isTeacherMode ? 'Nama Guru' : 'Nama Siswa',
        fontSize: 7,
        fontWeight: '800',
        fontFamily: 'Outfit',
        textTransform: 'uppercase'
      };
    } else if (type === 'nip') {
      newEl = {
        ...newEl,
        label: 'NIP Guru',
        prefix: 'NIP: ',
        fontSize: 5.2,
        fontWeight: '600',
        color: '#facc15',
        fontFamily: 'Space Grotesk'
      };
    } else if (type === 'nisn') {
      newEl = {
        ...newEl,
        label: 'NISN Siswa',
        prefix: 'NISN : ',
        fontSize: 5.2,
        fontWeight: '600',
        color: '#facc15',
        fontFamily: 'Space Grotesk'
      };
    } else if (type === 'position') {
      newEl = {
        ...newEl,
        label: 'Jabatan Guru',
        fontSize: 4.8,
        color: '#38bdf8'
      };
    } else if (type === 'subject') {
      newEl = {
        ...newEl,
        label: 'Mata Pelajaran',
        prefix: 'Mapel: ',
        fontSize: 4.8,
        color: '#cbd5e1'
      };
    } else if (type === 'qr') {
      newEl = {
        ...newEl,
        label: 'QR Code Verifikasi',
        width: 14,
        height: 14
      };
    } else if (type === 'rfid_badge') {
      newEl = {
        ...newEl,
        label: 'Simbol RFID',
        width: 7,
        height: 7,
        color: template.accentColor || '#38bdf8'
      };
    } else if (type === 'custom_text') {
      newEl = {
        ...newEl,
        label: 'Teks Kustom',
        customText: 'TEKS KUSTOM ANDA'
      };
    }

    const isFront = activeSide === 'front';
    const currentList = isFront ? template.elementsFront : template.elementsBack;

    onUpdateTemplate({
      ...template,
      [isFront ? 'elementsFront' : 'elementsBack']: [...currentList, newEl]
    });

    setSelectedElementId(newId);
    setActiveSidebarTab('properties');
  };

  // Delete element
  const handleDeleteElement = (id: string) => {
    const isFront = activeSide === 'front';
    const currentList = isFront ? template.elementsFront : template.elementsBack;

    onUpdateTemplate({
      ...template,
      [isFront ? 'elementsFront' : 'elementsBack']: currentList.filter(el => el.id !== id)
    });

    if (selectedElementId === id) setSelectedElementId(null);
  };

  // Toggle orientation (Portrait <-> Landscape) for active template
  const handleToggleOrientation = (newOrientation: CardOrientation) => {
    if (newOrientation === template.orientation) return;

    if (isTeacherMode) {
      if (newOrientation === 'portrait') {
        onUpdateTemplate({
          ...TEMPLATE_TEACHER_PORTRAIT,
          id: template.id,
          name: `${template.name} (Portrait)`
        });
      } else {
        onUpdateTemplate({
          ...TEMPLATE_TEACHER_LANDSCAPE,
          id: template.id,
          name: `${template.name} (Landscape)`
        });
      }
    } else {
      if (newOrientation === 'portrait') {
        onUpdateTemplate({
          ...TEMPLATE_PORTRAIT,
          id: template.id,
          name: `${template.name} (Portrait)`
        });
      } else {
        onUpdateTemplate({
          ...TEMPLATE_LANDSCAPE,
          id: template.id,
          name: `${template.name} (Landscape)`
        });
      }
    }
  };

  // Background Image Upload handler
  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const url = event.target?.result as string;
      if (url) {
        if (activeSide === 'front') {
          onUpdateTemplate({
            ...template,
            bgFrontType: 'image',
            bgFrontImage: url
          });
        } else {
          onUpdateTemplate({
            ...template,
            bgBackType: 'image',
            bgBackImage: url
          });
        }
      }
    };
    reader.readAsDataURL(file);
    if (bgImageInputRef.current) bgImageInputRef.current.value = '';
  };

  // Save current template to preset
  const handleSaveCurrentTemplate = () => {
    const customTemplate = {
      ...template,
      id: `custom-template-${activeTargetType}-${Date.now()}`,
      targetType: activeTargetType,
      name: `${template.name} (${isTeacherMode ? 'Guru' : 'Siswa'} Kustom ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})`
    };
    onSaveTemplatePreset(customTemplate);
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 3000);
  };

  // Export Template JSON
  const handleExportTemplateJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(template, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute('href', dataStr);
    dlAnchorElem.setAttribute('download', `Template_RFID_${activeTargetType}_${template.name.replace(/\s+/g, '_')}.json`);
    dlAnchorElem.click();
  };

  // Import Template JSON
  const handleImportTemplateJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const imported = JSON.parse(event.target?.result as string) as CardTemplate;
        if (imported && imported.elementsFront) {
          onUpdateTemplate({
            ...imported,
            targetType: activeTargetType
          });
          alert('Template berhasil diimpor!');
        }
      } catch (err) {
        alert('File template JSON tidak valid.');
      }
    };
    reader.readAsText(file);
    if (templateJsonInputRef.current) templateJsonInputRef.current.value = '';
  };

  // Quick download current card design as high-res PNG
  const handleDownloadPreviewPng = async () => {
    const dataUrl = await exportCardAsPng(template, samplePerson, school, activeSide, 300);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `Kartu_RFID_${activeTargetType}_${samplePerson.name}_${activeSide}.png`;
    link.click();
  };

  // Filter templates list
  const allTemplatesList = [...savedTemplates, ...PRESET_TEMPLATES].reduce((acc: CardTemplate[], curr) => {
    if (!acc.some(t => t.id === curr.id)) acc.push(curr);
    return acc;
  }, []);

  const filteredPresets = allTemplatesList.filter(p => {
    if (presetFilter === 'all') return true;
    if (presetFilter === 'teacher') return p.targetType === 'teacher' || p.category?.toLowerCase().includes('guru') || p.category?.toLowerCase().includes('gtk');
    if (presetFilter === 'student') return p.targetType !== 'teacher' && !p.category?.toLowerCase().includes('guru');
    return true;
  });

  // Card display dimensions in px for UI
  const isPortrait = template.orientation === 'portrait';
  const baseW = isPortrait ? 270 : 428;
  const baseH = isPortrait ? 428 : 270;
  const cardW = baseW * zoomLevel;
  const cardH = baseH * zoomLevel;

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Master Target Separator (Siswa vs Guru) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Target Desain Kartu Aktif:</span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
              isTeacherMode 
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
            }`}>
              {isTeacherMode ? <Users className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
              <span>{isTeacherMode ? 'Template Guru & GTK (NIP / Jabatan)' : 'Template Siswa (NISN / Kelas)'}</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isTeacherMode
              ? '⚡ Mengedit template Guru. Pengaturan NIP, Jabatan, & Mapel tersimpan terpisah dan TIDAK akan mempengaruhi kartu siswa.'
              : '⚡ Mengedit template Siswa. Pengaturan NISN, Kelas, & Jurusan tersimpan terpisah dan TIDAK akan mempengaruhi kartu guru.'}
          </p>
        </div>

        {/* Big Switcher Tabs */}
        <div className="flex items-center bg-slate-950 p-1.5 rounded-xl border border-slate-800 shadow-inner w-full md:w-auto">
          <button
            onClick={() => onChangeTargetType('student')}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold transition-all ${
              !isTeacherMode
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 ring-1 ring-indigo-400/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <GraduationCap className="w-4 h-4 text-indigo-300" />
            <span>Desain Kartu Siswa</span>
          </button>

          <button
            onClick={() => onChangeTargetType('teacher')}
            className={`flex-1 md:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold transition-all ${
              isTeacherMode
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30 ring-1 ring-amber-400/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Users className="w-4 h-4 text-amber-300" />
            <span>Desain Kartu Guru & GTK</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Controls (4 cols) & Right Canvas (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Hidden File Inputs */}
        <input
          type="file"
          ref={bgImageInputRef}
          onChange={handleBgImageUpload}
          accept="image/*"
          className="hidden"
        />
        <input
          type="file"
          ref={templateJsonInputRef}
          onChange={handleImportTemplateJson}
          accept=".json"
          className="hidden"
        />

        {/* LEFT: Editor Controls & Toolbar */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
          
          {/* Tab Headers */}
          <div className="flex border-b border-slate-800 bg-slate-950/80 p-1.5 gap-1 text-xs font-semibold">
            <button
              onClick={() => setActiveSidebarTab('presets')}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeSidebarTab === 'presets'
                  ? (isTeacherMode ? 'bg-amber-600 text-white shadow' : 'bg-indigo-600 text-white shadow')
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Preset</span>
            </button>

            <button
              onClick={() => setActiveSidebarTab('elements')}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeSidebarTab === 'elements'
                  ? (isTeacherMode ? 'bg-amber-600 text-white shadow' : 'bg-indigo-600 text-white shadow')
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Elemen</span>
            </button>

            <button
              onClick={() => setActiveSidebarTab('background')}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeSidebarTab === 'background'
                  ? (isTeacherMode ? 'bg-amber-600 text-white shadow' : 'bg-indigo-600 text-white shadow')
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Warna & Bg</span>
            </button>

            <button
              onClick={() => setActiveSidebarTab('properties')}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeSidebarTab === 'properties'
                  ? (isTeacherMode ? 'bg-amber-600 text-white shadow' : 'bg-indigo-600 text-white shadow')
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Format</span>
            </button>
          </div>

          {/* Sidebar Content Area */}
          <div className="p-4 flex-1 overflow-y-auto space-y-4">
            
            {/* TAB 1: PRESETS */}
            {activeSidebarTab === 'presets' && (
              <div className="space-y-4">
                
                {/* Orientation Switcher */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Orientasi Kartu {isTeacherMode ? 'Guru' : 'Siswa'} (CR80 85.6 × 54 mm)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleToggleOrientation('portrait')}
                      className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all ${
                        template.orientation === 'portrait'
                          ? (isTeacherMode ? 'bg-amber-600/20 border-amber-500 text-amber-300' : 'bg-indigo-600/20 border-indigo-500 text-indigo-300')
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>Portrait (Tegak)</span>
                    </button>

                    <button
                      onClick={() => handleToggleOrientation('landscape')}
                      className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all ${
                        template.orientation === 'landscape'
                          ? (isTeacherMode ? 'bg-amber-600/20 border-amber-500 text-amber-300' : 'bg-indigo-600/20 border-indigo-500 text-indigo-300')
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Landscape (Mendatar)</span>
                    </button>
                  </div>
                </div>

                {/* Preset Target Filter */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-300">Pilih Preset Template</label>
                    <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                      <button
                        onClick={() => setPresetFilter('student')}
                        className={`px-2 py-0.5 rounded ${presetFilter === 'student' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400'}`}
                      >
                        Siswa
                      </button>
                      <button
                        onClick={() => setPresetFilter('teacher')}
                        className={`px-2 py-0.5 rounded ${presetFilter === 'teacher' ? 'bg-amber-600 text-white font-bold' : 'text-slate-400'}`}
                      >
                        Guru & GTK
                      </button>
                      <button
                        onClick={() => setPresetFilter('all')}
                        className={`px-2 py-0.5 rounded ${presetFilter === 'all' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400'}`}
                      >
                        Semua
                      </button>
                    </div>
                  </div>

                  {/* Ready Preset Designs */}
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {filteredPresets.map(p => {
                      const isTeacherPreset = p.targetType === 'teacher' || p.category?.toLowerCase().includes('guru');
                      const isCurrentlyActive = template.id === p.id || template.name === p.name;

                      return (
                        <button
                          key={p.id}
                          onClick={() => onUpdateTemplate({ ...p, id: template.id, targetType: activeTargetType })}
                          className={`w-full flex items-center justify-between p-3 rounded-xl border text-left text-xs transition-all ${
                            isCurrentlyActive
                              ? (isTeacherMode ? 'bg-amber-950/40 border-amber-500 text-white shadow' : 'bg-indigo-950/40 border-indigo-500 text-white shadow')
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div>
                            <div className="font-bold flex items-center gap-1.5">
                              <span>{p.name}</span>
                              <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                                isTeacherPreset ? 'bg-amber-500/20 text-amber-300' : 'bg-indigo-500/20 text-indigo-300'
                              }`}>
                                {isTeacherPreset ? 'GURU' : 'SISWA'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 capitalize">
                              {p.orientation} • {p.category || 'Standard'}
                            </div>
                          </div>
                          <div
                            className="w-6 h-6 rounded-full border border-white/20 shadow flex-shrink-0"
                            style={{ backgroundColor: p.bgFrontColor }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Save / Export JSON actions */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <button
                    onClick={handleSaveCurrentTemplate}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 transition-all shadow-md ${
                      isTeacherMode 
                        ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20' 
                        : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'
                    }`}
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Template {isTeacherMode ? 'Guru' : 'Siswa'} Ini</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleExportTemplateJson}
                      className="py-2 px-3 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center gap-1.5 border border-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export JSON</span>
                    </button>
                    <button
                      onClick={() => templateJsonInputRef.current?.click()}
                      className="py-2 px-3 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center gap-1.5 border border-slate-700"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Import JSON</span>
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* TAB 2: ADD ELEMENTS (CLEAN SEPARATION BETWEEN SISWA & GURU) */}
            {activeSidebarTab === 'elements' && (
              <div className="space-y-4">
                
                {/* Section 1: Siswa Elements */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 mb-2">
                    <GraduationCap className="w-4 h-4" />
                    <span>Elemen Khusus Siswa</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleAddElement('photo', 'Foto Siswa')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                      <span className="truncate">+ Foto Siswa</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('name', 'Nama Siswa')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Type className="w-3.5 h-3.5 text-indigo-300 flex-shrink-0" />
                      <span className="truncate">+ Nama Siswa</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('nisn', 'NISN Siswa', 'NISN : ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Hash className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">+ NISN Siswa</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('major', 'Jurusan Siswa', 'Jurusan: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                      <span className="truncate">+ Jurusan</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('class', 'Kelas Siswa', 'Kelas: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Layers className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="truncate">+ Kelas</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('ttl', 'TTL Siswa', 'TTL: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Calendar className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                      <span className="truncate">+ TTL Siswa</span>
                    </button>
                  </div>
                </div>

                {/* Section 2: Guru & GTK Elements */}
                <div className="pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 mb-2">
                    <Users className="w-4 h-4" />
                    <span>Elemen Khusus Guru & GTK</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleAddElement('photo', 'Foto Guru')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">+ Foto Guru</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('name', 'Nama Lengkap Guru')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Type className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                      <span className="truncate">+ Nama Guru</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('nip', 'NIP Guru', 'NIP: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Hash className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">+ NIP Guru</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('nuptk', 'NUPTK Guru', 'NUPTK: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">+ NUPTK</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('position', 'Jabatan Guru', '')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Briefcase className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                      <span className="truncate">+ Jabatan</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('subject', 'Mata Pelajaran', 'Mapel: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="truncate">+ Mata Pelajaran</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('employment_status', 'Status Kepegawaian', 'Status: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
                      <span className="truncate">+ Status Pegawai</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('rank', 'Pangkat / Golongan', 'Gol: ')}
                      className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500 rounded-xl text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
                    >
                      <Award className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                      <span className="truncate">+ Pangkat/Gol</span>
                    </button>
                  </div>
                </div>

                {/* Section 3: General & School Elements */}
                <div className="pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mb-2">
                    <Sparkle className="w-4 h-4 text-sky-400" />
                    <span>Elemen Identitas Sekolah & RFID</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleAddElement('school_logo', 'Logo Sekolah')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <Sparkle className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                      <span className="truncate">+ Logo Sekolah</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('school_name', 'Nama Sekolah')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <Type className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                      <span className="truncate">+ Nama Sekolah</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('card_title', 'Judul Kartu')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <Type className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">+ Judul Kartu</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('rfid_badge', 'Simbol RFID')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="truncate">+ Simbol RFID</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('qr', 'QR Code Verifikasi')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <QrCode className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="truncate">+ QR Code</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('barcode', 'Barcode RFID')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />
                      <span className="truncate">+ Barcode</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('signature', 'TTD Kepala Sekolah')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <Type className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                      <span className="truncate">+ TTD Kepsek</span>
                    </button>

                    <button
                      onClick={() => handleAddElement('custom_text', 'Teks Kustom')}
                      className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-medium text-slate-300 flex items-center gap-2 truncate"
                    >
                      <Type className="w-3.5 h-3.5 text-white flex-shrink-0" />
                      <span className="truncate">+ Teks Bebas</span>
                    </button>
                  </div>
                </div>

                {/* Elements Layer Manager */}
                <div className="pt-3 border-t border-slate-800">
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Daftar Lapisan Elemen Muka {activeSide === 'front' ? 'Depan' : 'Belakang'} ({currentElements.length})
                  </label>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {currentElements.map(el => (
                      <div
                        key={el.id}
                        onClick={() => {
                          setSelectedElementId(el.id);
                          setActiveSidebarTab('properties');
                        }}
                        className={`flex items-center justify-between p-2 rounded-lg text-xs cursor-pointer transition-all ${
                          selectedElementId === el.id
                            ? (isTeacherMode ? 'bg-amber-600 text-white font-bold' : 'bg-indigo-600 text-white font-bold')
                            : 'bg-slate-950 hover:bg-slate-800/80 text-slate-300 border border-slate-800/60'
                        }`}
                      >
                        <span className="truncate">{el.label || el.type}</span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              updateElement(el.id, { visible: !el.visible });
                            }}
                            className="p-1 hover:text-white"
                          >
                            {el.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-50" />}
                          </button>
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              handleDeleteElement(el.id);
                            }}
                            className="p-1 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* TAB 3: BACKGROUND & COLORS */}
            {activeSidebarTab === 'background' && (
              <div className="space-y-4">
                
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Tipe Latar Belakang ({activeSide === 'front' ? 'Muka Depan' : 'Muka Belakang'})
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() =>
                        onUpdateTemplate({
                          ...template,
                          [activeSide === 'front' ? 'bgFrontType' : 'bgBackType']: 'gradient'
                        })
                      }
                      className={`p-2 rounded-lg text-xs font-semibold border ${
                        (activeSide === 'front' ? template.bgFrontType : template.bgBackType) === 'gradient'
                          ? (isTeacherMode ? 'bg-amber-600 border-amber-500 text-white' : 'bg-indigo-600 border-indigo-500 text-white')
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Gradasi
                    </button>
                    <button
                      onClick={() =>
                        onUpdateTemplate({
                          ...template,
                          [activeSide === 'front' ? 'bgFrontType' : 'bgBackType']: 'color'
                        })
                      }
                      className={`p-2 rounded-lg text-xs font-semibold border ${
                        (activeSide === 'front' ? template.bgFrontType : template.bgBackType) === 'color'
                          ? (isTeacherMode ? 'bg-amber-600 border-amber-500 text-white' : 'bg-indigo-600 border-indigo-500 text-white')
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      Solid
                    </button>
                    <button
                      onClick={() => bgImageInputRef.current?.click()}
                      className={`p-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1 ${
                        (activeSide === 'front' ? template.bgFrontType : template.bgBackType) === 'image'
                          ? (isTeacherMode ? 'bg-amber-600 border-amber-500 text-white' : 'bg-indigo-600 border-indigo-500 text-white')
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload</span>
                    </button>
                  </div>
                </div>

                {/* Color Pickers */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Warna Utama Background</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={activeSide === 'front' ? template.bgFrontColor : template.bgBackColor}
                        onChange={e =>
                          onUpdateTemplate({
                            ...template,
                            [activeSide === 'front' ? 'bgFrontColor' : 'bgBackColor']: e.target.value
                          })
                        }
                        className="w-10 h-10 rounded-lg cursor-pointer bg-slate-950 border border-slate-700"
                      />
                      <input
                        type="text"
                        value={activeSide === 'front' ? template.bgFrontColor : template.bgBackColor}
                        onChange={e =>
                          onUpdateTemplate({
                            ...template,
                            [activeSide === 'front' ? 'bgFrontColor' : 'bgBackColor']: e.target.value
                          })
                        }
                        className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white uppercase font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Warna Aksen / Highlight</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={template.accentColor || '#38bdf8'}
                        onChange={e => onUpdateTemplate({ ...template, accentColor: e.target.value })}
                        className="w-10 h-10 rounded-lg cursor-pointer bg-slate-950 border border-slate-700"
                      />
                      <input
                        type="text"
                        value={template.accentColor || '#38bdf8'}
                        onChange={e => onUpdateTemplate({ ...template, accentColor: e.target.value })}
                        className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white uppercase font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Upload Custom BG image button */}
                <div>
                  <button
                    onClick={() => bgImageInputRef.current?.click()}
                    className="w-full py-3 px-4 rounded-xl border border-dashed border-slate-700 hover:border-indigo-500 bg-slate-950/60 hover:bg-slate-900 text-xs font-semibold text-slate-300 flex flex-col items-center justify-center gap-1 transition-all"
                  >
                    <Upload className="w-5 h-5 text-indigo-400" />
                    <span>Upload Background Gambar Kustom (PNG/JPG)</span>
                    <span className="text-[10px] text-slate-500">Rasio 85.6 × 54 mm (CR80)</span>
                  </button>

                  {(activeSide === 'front' ? template.bgFrontImage : template.bgBackImage) && (
                    <button
                      onClick={() =>
                        onUpdateTemplate({
                          ...template,
                          [activeSide === 'front' ? 'bgFrontImage' : 'bgBackImage']: undefined,
                          [activeSide === 'front' ? 'bgFrontType' : 'bgBackType']: 'gradient'
                        })
                      }
                      className="mt-2 w-full py-1.5 text-xs text-rose-400 hover:underline text-center"
                    >
                      Hapus Gambar Background Kustom
                    </button>
                  )}
                </div>

              </div>
            )}

            {/* TAB 4: ELEMENT PROPERTIES */}
            {activeSidebarTab === 'properties' && (
              <div className="space-y-4">
                {selectedElement ? (
                  <>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <span className="text-xs font-bold text-white uppercase tracking-wider">
                        Edit {selectedElement.label || selectedElement.type}
                      </span>
                      <button
                        onClick={() => handleDeleteElement(selectedElement.id)}
                        className="text-xs text-rose-400 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>

                    {/* Position Coordinates */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Posisi X ({selectedElement.x}%)
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={selectedElement.x}
                          onChange={e => updateElement(selectedElement.id, { x: Number(e.target.value) })}
                          className="w-full accent-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          Posisi Y ({selectedElement.y}%)
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={selectedElement.y}
                          onChange={e => updateElement(selectedElement.id, { y: Number(e.target.value) })}
                          className="w-full accent-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Font Size & Weight (for text elements) */}
                    {selectedElement.type !== 'photo' && selectedElement.type !== 'qr' && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                              Ukuran Font ({selectedElement.fontSize} pt)
                            </label>
                            <input
                              type="range"
                              min={3}
                              max={20}
                              step={0.5}
                              value={selectedElement.fontSize}
                              onChange={e =>
                                updateElement(selectedElement.id, { fontSize: Number(e.target.value) })
                              }
                              className="w-full accent-indigo-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Ketebalan Font</label>
                            <select
                              value={selectedElement.fontWeight || 'normal'}
                              onChange={e => updateElement(selectedElement.id, { fontWeight: e.target.value as any })}
                              className="w-full px-2 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                            >
                              <option value="normal">Normal (400)</option>
                              <option value="500">Medium (500)</option>
                              <option value="600">Semibold (600)</option>
                              <option value="bold">Bold (700)</option>
                              <option value="800">Extrabold (800)</option>
                            </select>
                          </div>
                        </div>

                        {/* Font Family Selection */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Pilihan Jenis Font</label>
                          <select
                            value={selectedElement.fontFamily || 'Plus Jakarta Sans'}
                            onChange={e => updateElement(selectedElement.id, { fontFamily: e.target.value })}
                            className="w-full px-2 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                          >
                            <option value="Plus Jakarta Sans">Plus Jakarta Sans (Modern & Clean)</option>
                            <option value="Space Grotesk">Space Grotesk (Tech & Numbers)</option>
                            <option value="Outfit">Outfit (Display Heading)</option>
                            <option value="Arial">Arial (Standard)</option>
                            <option value="Times New Roman">Times New Roman (Formal)</option>
                          </select>
                        </div>

                        {/* Text Align & Color */}
                        <div className="grid grid-cols-2 gap-3 items-center">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Alignment</label>
                            <div className="flex rounded-lg bg-slate-950 border border-slate-700 p-0.5 text-xs">
                              <button
                                onClick={() => updateElement(selectedElement.id, { align: 'left' })}
                                className={`flex-1 py-1 rounded text-center ${
                                  selectedElement.align === 'left' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400'
                                }`}
                              >
                                Kiri
                              </button>
                              <button
                                onClick={() => updateElement(selectedElement.id, { align: 'center' })}
                                className={`flex-1 py-1 rounded text-center ${
                                  selectedElement.align === 'center' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400'
                                }`}
                              >
                                Tengah
                              </button>
                              <button
                                onClick={() => updateElement(selectedElement.id, { align: 'right' })}
                                className={`flex-1 py-1 rounded text-center ${
                                  selectedElement.align === 'right' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400'
                                }`}
                              >
                                Kanan
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Warna Teks</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={selectedElement.color || '#ffffff'}
                                onChange={e => updateElement(selectedElement.id, { color: e.target.value })}
                                className="w-8 h-8 rounded-lg cursor-pointer bg-slate-950 border border-slate-700"
                              />
                              <span className="text-xs font-mono text-slate-300 uppercase">{selectedElement.color}</span>
                            </div>
                          </div>
                        </div>

                        {/* Custom Text / Prefix / Suffix */}
                        {selectedElement.type === 'custom_text' && (
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Isi Teks Kustom</label>
                            <input
                              type="text"
                              value={selectedElement.customText || ''}
                              onChange={e => updateElement(selectedElement.id, { customText: e.target.value })}
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                            />
                          </div>
                        )}

                        {selectedElement.type !== 'custom_text' && (
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Awalan (Prefix)</label>
                              <input
                                type="text"
                                value={selectedElement.prefix || ''}
                                onChange={e => updateElement(selectedElement.id, { prefix: e.target.value })}
                                placeholder={isTeacherMode ? "Contoh: NIP: " : "Contoh: NISN : "}
                                className="w-full px-2 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Akhiran (Suffix)</label>
                              <input
                                type="text"
                                value={selectedElement.suffix || ''}
                                onChange={e => updateElement(selectedElement.id, { suffix: e.target.value })}
                                className="w-full px-2 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {/* Photo / QR Size properties */}
                    {(selectedElement.type === 'photo' || selectedElement.type === 'qr' || selectedElement.type === 'school_logo') && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Lebar ({selectedElement.width}%)
                          </label>
                          <input
                            type="range"
                            min={5}
                            max={60}
                            value={selectedElement.width}
                            onChange={e => updateElement(selectedElement.id, { width: Number(e.target.value) })}
                            className="w-full accent-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Tinggi ({selectedElement.height}%)
                          </label>
                          <input
                            type="range"
                            min={5}
                            max={60}
                            value={selectedElement.height}
                            onChange={e => updateElement(selectedElement.id, { height: Number(e.target.value) })}
                            className="w-full accent-indigo-500"
                          />
                        </div>
                      </div>
                    )}

                  </>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <Sliders className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-xs">Klik elemen pada kartu untuk mengubah posisi, font, warna, dan ukuran.</p>
                  </div>
                )}
              </div>
            )}

          </div>

        </div>

        {/* RIGHT / MAIN CANVAS WORKSPACE */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Workspace Toolbar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
            
            {/* Front / Back Toggle Buttons */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveSide('front')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeSide === 'front'
                    ? (isTeacherMode ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30' : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30')
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Muka Depan (Front)
              </button>
              <button
                onClick={() => setActiveSide('back')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeSide === 'back'
                    ? (isTeacherMode ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30' : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30')
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Muka Belakang (Back)
              </button>
            </div>

            {/* Current Sample Person Tag */}
            <div className="hidden sm:flex items-center gap-2 text-xs bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-slate-300">
              <span className="text-slate-500">Pratinjau Data:</span>
              <strong className="text-white truncate max-w-[160px]">{samplePerson.name}</strong>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${isTeacherMode ? 'bg-amber-500/20 text-amber-300' : 'bg-indigo-500/20 text-indigo-300'}`}>
                {isTeacherMode ? 'GURU' : 'SISWA'}
              </span>
            </div>

            {/* Zoom & Action buttons */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-950 rounded-xl border border-slate-800 p-0.5">
                <button
                  onClick={() => setZoomLevel(Math.max(0.8, zoomLevel - 0.2))}
                  className="p-1.5 text-slate-400 hover:text-white"
                  title="Perkecil Preview"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs px-2 text-slate-300 font-mono">{Math.round(zoomLevel * 100)}%</span>
                <button
                  onClick={() => setZoomLevel(Math.min(2.2, zoomLevel + 0.2))}
                  className="p-1.5 text-slate-400 hover:text-white"
                  title="Perbesar Preview"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={handleDownloadPreviewPng}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-xl border border-slate-700 transition-all"
                title="Unduh file PNG kartu ini (300 DPI)"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download PNG</span>
              </button>
            </div>

          </div>

          {/* Live Canvas Visual Display Container */}
          <div
            ref={containerRef}
            className="relative bg-slate-950 border border-slate-800 rounded-3xl p-8 min-h-[480px] flex items-center justify-center overflow-auto shadow-2xl"
            style={{
              backgroundImage: 'radial-gradient(#1e293b 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }}
          >
            
            {/* Card Frame (Exact ISO/IEC 7810 85.6 x 54 mm aspect ratio) */}
            <div
              className="relative transition-all duration-200 shadow-2xl rounded-2xl overflow-hidden border border-slate-700/80 group"
              style={{
                width: `${cardW}px`,
                height: `${cardH}px`
              }}
            >
              
              {/* Realtime Canvas Rendering */}
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain pointer-events-none"
              />

              {/* Interactive Clickable Overlays for Drag & Select on Canvas */}
              <div className="absolute inset-0 z-10">
                {currentElements.map(el => {
                  if (!el.visible) return null;
                  const isSelected = selectedElementId === el.id;

                  return (
                    <div
                      key={el.id}
                      onClick={e => {
                        e.stopPropagation();
                        setSelectedElementId(el.id);
                        setActiveSidebarTab('properties');
                      }}
                      style={{
                        left: `${el.x}%`,
                        top: `${el.y}%`,
                        transform: 'translate(-50%, -50%)',
                        width: `${el.width}%`,
                        height: `${el.height}%`
                      }}
                      className={`absolute cursor-pointer border rounded transition-all flex items-center justify-center ${
                        isSelected
                          ? (isTeacherMode ? 'border-amber-400 bg-amber-500/20 shadow-lg ring-2 ring-amber-400/50' : 'border-indigo-400 bg-indigo-500/20 shadow-lg ring-2 ring-indigo-400/50')
                          : 'border-transparent hover:border-sky-400/60 hover:bg-sky-500/10'
                      }`}
                    >
                      {isSelected && (
                        <span className={`absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-white px-1.5 py-0.2 rounded shadow whitespace-nowrap ${
                          isTeacherMode ? 'bg-amber-600' : 'bg-indigo-600'
                        }`}>
                          {el.label || el.type}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* RFID Chip hologram reflection */}
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/5 to-transparent opacity-60" />

            </div>

          </div>

          {/* Card Spec Details & Dimensions */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <CreditCard className={`w-4 h-4 ${isTeacherMode ? 'text-amber-400' : 'text-sky-400'}`} />
              <span>
                Format Desain:{' '}
                <strong className="text-white">
                  {isPortrait ? '54.0 mm × 85.6 mm (Portrait)' : '85.6 mm × 54.0 mm (Landscape)'}
                </strong>
                {' '}• Target:{' '}
                <strong className={isTeacherMode ? 'text-amber-300' : 'text-indigo-300'}>
                  {isTeacherMode ? 'Guru & GTK (Mandiri)' : 'Siswa (Mandiri)'}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-4">
              <span>Resolusi: <strong className="text-emerald-400">300 DPI</strong></span>
              <span>Corner Radius: <strong className="text-slate-300">3.18 mm (CR80)</strong></span>
            </div>
          </div>

          {/* Saved notification banner */}
          {isSavedToast && (
            <div className="fixed bottom-6 right-6 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce">
              <Check className="w-4 h-4" />
              <span>Template {isTeacherMode ? 'Guru' : 'Siswa'} berhasil disimpan ke daftar preset!</span>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
