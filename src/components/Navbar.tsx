import React from 'react';
import { 
  CreditCard, 
  Users, 
  GraduationCap,
  Palette, 
  Printer, 
  School, 
  Eye, 
  FileSpreadsheet, 
  ShieldCheck, 
  Download,
  Sparkles,
  Cloud,
  CloudOff
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'students' | 'teachers' | 'editor' | 'preview3d' | 'print' | 'school';
  onTabChange: (tab: 'students' | 'teachers' | 'editor' | 'preview3d' | 'print' | 'school') => void;
  studentCount: number;
  teacherCount: number;
  selectedPrintCount: number;
  isAdminMode: boolean;
  onToggleAdmin: () => void;
  onOpenQuickExport: () => void;
  isFirebaseSynced?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  studentCount,
  teacherCount,
  selectedPrintCount,
  isAdminMode,
  onToggleAdmin,
  onOpenQuickExport,
  isFirebaseSynced = true
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-sky-500 to-emerald-400 p-0.5 shadow-lg shadow-indigo-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-sky-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-sky-300 bg-clip-text text-transparent">
                  RFID Card Studio
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  CR80 300 DPI
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium hidden sm:block">
                Cetak Kartu Siswa & Guru RFID ISO/IEC 7810
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-950/80 p-1.5 rounded-xl border border-slate-800/80 shadow-inner">
            
            {/* 1. Data Siswa */}
            <button
              id="nav-tab-students"
              onClick={() => onTabChange('students')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs xl:text-sm font-semibold transition-all ${
                activeTab === 'students'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Data Siswa</span>
              <span className={`text-xs px-1.5 py-0.2 rounded-full font-bold ${
                activeTab === 'students' ? 'bg-indigo-800 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {studentCount}
              </span>
            </button>

            {/* 2. Data Guru / GTK */}
            <button
              id="nav-tab-teachers"
              onClick={() => onTabChange('teachers')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs xl:text-sm font-semibold transition-all ${
                activeTab === 'teachers'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Data Guru</span>
              <span className={`text-xs px-1.5 py-0.2 rounded-full font-bold ${
                activeTab === 'teachers' ? 'bg-amber-700 text-white' : 'bg-slate-800 text-slate-400'
              }`}>
                {teacherCount}
              </span>
            </button>

            {/* 3. Desain Template */}
            <button
              id="nav-tab-editor"
              onClick={() => onTabChange('editor')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs xl:text-sm font-semibold transition-all ${
                activeTab === 'editor'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span>Desain Template</span>
            </button>

            {/* 4. Preview 3D */}
            <button
              id="nav-tab-preview"
              onClick={() => onTabChange('preview3d')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs xl:text-sm font-semibold transition-all ${
                activeTab === 'preview3d'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>Preview 3D</span>
            </button>

            {/* 5. Cetak Massal */}
            <button
              id="nav-tab-print"
              onClick={() => onTabChange('print')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs xl:text-sm font-semibold transition-all ${
                activeTab === 'print'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Massal</span>
              {selectedPrintCount > 0 && (
                <span className="text-xs px-1.5 py-0.2 rounded-full font-bold bg-emerald-500 text-slate-950">
                  {selectedPrintCount}
                </span>
              )}
            </button>

            {/* 6. Profil Sekolah */}
            <button
              id="nav-tab-school"
              onClick={() => onTabChange('school')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs xl:text-sm font-semibold transition-all ${
                activeTab === 'school'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <School className="w-4 h-4" />
              <span>Sekolah</span>
            </button>
          </nav>

          {/* Right Action Tools */}
          <div className="flex items-center gap-2.5">
            
            {/* Firebase Sync Indicator */}
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-400">
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-semibold text-emerald-400">Firebase Cloud Sync</span>
            </div>

            {/* Quick Export PDF button */}
            <button
              id="btn-quick-export-pdf"
              onClick={onOpenQuickExport}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export PDF</span>
              <span className="sm:hidden">PDF</span>
            </button>

            {/* Operator / Admin Mode Switch */}
            <button
              id="btn-toggle-admin"
              onClick={onToggleAdmin}
              title={isAdminMode ? 'Mode Admin (Akses Penuh)' : 'Mode Operator (Hanya Cetak)'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isAdminMode
                  ? 'bg-slate-800 border-amber-500/40 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{isAdminMode ? 'Admin' : 'Operator'}</span>
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Navigation bar */}
      <div className="lg:hidden flex items-center justify-around bg-slate-950 border-t border-slate-800/80 px-2 py-2 overflow-x-auto">
        <button
          onClick={() => onTabChange('students')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium p-1 shrink-0 ${
            activeTab === 'students' ? 'text-indigo-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Siswa ({studentCount})</span>
        </button>
        <button
          onClick={() => onTabChange('teachers')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium p-1 shrink-0 ${
            activeTab === 'teachers' ? 'text-amber-400 font-bold' : 'text-slate-400'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Guru ({teacherCount})</span>
        </button>
        <button
          onClick={() => onTabChange('editor')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium p-1 shrink-0 ${
            activeTab === 'editor' ? 'text-indigo-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>Editor</span>
        </button>
        <button
          onClick={() => onTabChange('preview3d')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium p-1 shrink-0 ${
            activeTab === 'preview3d' ? 'text-indigo-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>3D</span>
        </button>
        <button
          onClick={() => onTabChange('print')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium p-1 shrink-0 ${
            activeTab === 'print' ? 'text-indigo-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>Cetak</span>
        </button>
        <button
          onClick={() => onTabChange('school')}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium p-1 shrink-0 ${
            activeTab === 'school' ? 'text-indigo-400 font-bold' : 'text-slate-400'
          }`}
        >
          <School className="w-4 h-4" />
          <span>Sekolah</span>
        </button>
      </div>
    </header>
  );
};
