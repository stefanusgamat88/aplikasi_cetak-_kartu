import React, { useState, useRef } from 'react';
import { 
  Plus, 
  Upload, 
  FileSpreadsheet, 
  FolderArchive, 
  Download, 
  Trash2, 
  Edit3, 
  Search, 
  Filter, 
  CheckSquare, 
  Square, 
  UserCheck, 
  Camera, 
  CreditCard,
  AlertCircle,
  AlertTriangle,
  Eye,
  CheckCircle2,
  X,
  FileDown,
  Briefcase,
  GraduationCap,
  Sparkles,
  Award
} from 'lucide-react';
import { Teacher, ZipPhotoMatch } from '../types';
import { downloadSampleTeacherExcelTemplate, exportTeachersToExcel, parseTeacherExcel } from '../utils/excelHelper';
import { processZipPhotos } from '../utils/zipPhotoHelper';
import { PhotoMatcherModal } from './PhotoMatcherModal';
import { PhotoUploadModal } from './PhotoUploadModal';

interface TeacherManagerProps {
  teachers: Teacher[];
  onUpdateTeachers: (teachers: Teacher[]) => void;
  onSelectTeacherForPreview: (teacher: Teacher) => void;
  onNavigateToPrint: () => void;
}

export const TeacherManager: React.FC<TeacherManagerProps> = ({
  teachers,
  onUpdateTeachers,
  onSelectTeacherForPreview,
  onNavigateToPrint
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedPosition, setSelectedPosition] = useState('ALL');
  const [photoFilter, setPhotoFilter] = useState<'ALL' | 'HAS_PHOTO' | 'NO_PHOTO'>('ALL');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isZipLoading, setIsZipLoading] = useState(false);
  const [zipMatches, setZipMatches] = useState<ZipPhotoMatch[]>([]);
  const [isMatcherOpen, setIsMatcherOpen] = useState(false);

  // In-App Delete Confirmation Modal State
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    type: 'single' | 'bulk';
    id?: string;
    name?: string;
    count?: number;
  }>({
    isOpen: false,
    type: 'single'
  });

  // Manual / Webcam Photo Upload Modal State
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [targetTeacherForPhoto, setTargetTeacherForPhoto] = useState<Teacher | null>(null);
  const [isFormPhotoModalOpen, setIsFormPhotoModalOpen] = useState(false);

  // File input refs
  const excelInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  // Teacher Form State for Add / Edit
  const [formData, setFormData] = useState<Partial<Teacher>>({
    name: '',
    nip: '',
    nuptk: '',
    position: 'Guru Mata Pelajaran',
    subject: '',
    employmentStatus: 'PNS',
    rank: 'Penata Tk.I / III-d',
    birthPlace: 'Jakarta',
    birthDate: '15 Mei 1980',
    address: '',
    gender: 'L',
    phone: '',
    rfidUid: '',
    validUntil: '2028-12-31'
  });

  // Extract unique statuses and positions
  const uniqueStatuses: string[] = Array.from(new Set(teachers.map(t => t.employmentStatus).filter((s): s is string => Boolean(s))));
  const uniquePositions: string[] = Array.from(new Set(teachers.map(t => t.position).filter((p): p is string => Boolean(p))));

  // Filter teachers based on search and filters
  const filteredTeachers = teachers.filter(t => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      t.name.toLowerCase().includes(q) ||
      (t.nip && t.nip.toLowerCase().includes(q)) ||
      (t.nuptk && t.nuptk.toLowerCase().includes(q)) ||
      (t.position && t.position.toLowerCase().includes(q)) ||
      (t.subject && t.subject.toLowerCase().includes(q)) ||
      (t.rfidUid && t.rfidUid.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (selectedStatus !== 'ALL' && t.employmentStatus !== selectedStatus) return false;
    if (selectedPosition !== 'ALL' && t.position !== selectedPosition) return false;
    if (photoFilter === 'HAS_PHOTO' && !t.photoUrl) return false;
    if (photoFilter === 'NO_PHOTO' && t.photoUrl) return false;

    return true;
  });

  const selectedForPrintCount = teachers.filter(t => t.selectedForPrint).length;
  const isAllSelected = filteredTeachers.length > 0 && filteredTeachers.every(t => t.selectedForPrint);

  // Toggle single print selection
  const handleToggleSelectPrint = (id: string) => {
    onUpdateTeachers(
      teachers.map(t => (t.id === id ? { ...t, selectedForPrint: !t.selectedForPrint } : t))
    );
  };

  // Select all or deselect all
  const handleToggleSelectAll = () => {
    const newValue = !isAllSelected;
    const filteredIds = new Set(filteredTeachers.map(t => t.id));
    onUpdateTeachers(
      teachers.map(t => (filteredIds.has(t.id) ? { ...t, selectedForPrint: newValue } : t))
    );
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingTeacher(null);
    setFormData({
      name: '',
      nip: `19800${Math.floor(1000000000000 + Math.random() * 9000000000000)}`,
      nuptk: `${Math.floor(1000000000000000 + Math.random() * 9000000000000000)}`,
      position: 'Guru Mata Pelajaran',
      subject: 'Teknologi Informasi',
      employmentStatus: 'PNS',
      rank: 'Penata / III-c',
      birthPlace: 'Jakarta',
      birthDate: '15 Mei 1980',
      address: '',
      gender: 'L',
      phone: '',
      rfidUid: `T9801234${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      validUntil: '2028-12-31'
    });
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({ ...teacher });
    setIsAddModalOpen(true);
  };

  // Save teacher (Add or Edit)
  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    if (editingTeacher) {
      onUpdateTeachers(
        teachers.map(t => (t.id === editingTeacher.id ? ({ ...t, ...formData } as Teacher) : t))
      );
    } else {
      const newTeacher: Teacher = {
        id: `tch-${Date.now()}`,
        name: formData.name!.toUpperCase(),
        nip: formData.nip || '-',
        nuptk: formData.nuptk || '-',
        position: formData.position || 'Tenaga Pendidik',
        subject: formData.subject || '-',
        employmentStatus: formData.employmentStatus || 'PNS',
        rank: formData.rank || '-',
        birthPlace: formData.birthPlace || 'Jakarta',
        birthDate: formData.birthDate || '01 Januari 1980',
        address: formData.address || '',
        gender: formData.gender || 'L',
        phone: formData.phone || '',
        rfidUid: formData.rfidUid || `T9801234${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        validUntil: formData.validUntil || '2028-12-31',
        selectedForPrint: true,
        photoUrl: formData.photoUrl
      };
      onUpdateTeachers([newTeacher, ...teachers]);
    }

    setIsAddModalOpen(false);
  };

  // Prompt single teacher delete
  const handlePromptDeleteTeacher = (teacher: Teacher) => {
    setDeleteDialog({
      isOpen: true,
      type: 'single',
      id: teacher.id,
      name: teacher.name
    });
  };

  // Prompt bulk delete selected teachers
  const handlePromptDeleteSelected = () => {
    const selectedCount = teachers.filter(t => t.selectedForPrint).length;
    if (selectedCount === 0) return;
    setDeleteDialog({
      isOpen: true,
      type: 'bulk',
      count: selectedCount
    });
  };

  // Confirm delete execution (single or bulk)
  const handleConfirmDelete = () => {
    if (deleteDialog.type === 'single' && deleteDialog.id) {
      onUpdateTeachers(teachers.filter(t => t.id !== deleteDialog.id));
    } else if (deleteDialog.type === 'bulk') {
      const selectedIdSet = new Set(teachers.filter(t => t.selectedForPrint).map(t => t.id));
      onUpdateTeachers(teachers.filter(t => !selectedIdSet.has(t.id)));
    }
    setDeleteDialog({ isOpen: false, type: 'single' });
  };

  // Handle Excel Upload
  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const buffer = event.target?.result as ArrayBuffer;
      if (buffer) {
        const result = parseTeacherExcel(buffer);
        if (result.teachers.length > 0) {
          onUpdateTeachers([...result.teachers, ...teachers]);
          alert(`Berhasil mengimpor ${result.teachers.length} data guru/pegawai dari Excel!`);
        } else {
          alert('Tidak ada data guru yang valid ditemukan di file Excel.');
        }
      }
    };
    reader.readAsArrayBuffer(file);
    if (excelInputRef.current) excelInputRef.current.value = '';
    setIsExcelModalOpen(false);
  };

  // Handle ZIP Photo Upload
  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsZipLoading(true);
    try {
      const res = await processZipPhotos(file, teachers);
      setZipMatches(res.matches);
      setIsMatcherOpen(true);
    } catch (err) {
      console.error(err);
      alert('Gagal mengekstrak file ZIP foto guru. Pastikan format ZIP valid.');
    } finally {
      setIsZipLoading(false);
      if (zipInputRef.current) zipInputRef.current.value = '';
    }
  };

  // Apply matched photos from ZIP
  const handleApplyZipMatches = (appliedMatches: ZipPhotoMatch[]) => {
    const photoMap = new Map<string, string>();
    appliedMatches.forEach(m => {
      if (m.matchedStudentId && m.blobUrl) {
        photoMap.set(m.matchedStudentId, m.blobUrl);
      }
    });

    onUpdateTeachers(
      teachers.map(t => {
        if (photoMap.has(t.id)) {
          return { ...t, photoUrl: photoMap.get(t.id) };
        }
        return t;
      })
    );
  };

  // Handle Single Teacher Photo Replacement
  const handleOpenPhotoUploadModal = (teacher: Teacher) => {
    setTargetTeacherForPhoto(teacher);
    setIsPhotoModalOpen(true);
  };

  const handleApplySinglePhoto = (photoUrl: string) => {
    if (targetTeacherForPhoto) {
      onUpdateTeachers(
        teachers.map(t => (t.id === targetTeacherForPhoto.id ? { ...t, photoUrl } : t))
      );
    }
    setIsPhotoModalOpen(false);
    setTargetTeacherForPhoto(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={excelInputRef}
        onChange={handleExcelUpload}
        accept=".xlsx, .xls, .csv"
        className="hidden"
      />
      <input
        type="file"
        ref={zipInputRef}
        onChange={handleZipUpload}
        accept=".zip"
        className="hidden"
      />

      {/* Top Banner / Actions Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Guru & GTK</p>
            <h3 className="text-2xl font-black text-white mt-1">{teachers.length}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Foto Terpasang</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">
              {teachers.filter(t => t.photoUrl).length}{' '}
              <span className="text-xs text-slate-500 font-normal">/ {teachers.length}</span>
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Camera className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Status PNS / PPPK</p>
            <h3 className="text-2xl font-black text-sky-400 mt-1">
              {teachers.filter(t => t.employmentStatus === 'PNS' || t.employmentStatus === 'PPPK').length}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Siap Dicetak (RFID)</p>
            <h3 className="text-2xl font-black text-indigo-400 mt-1">{selectedForPrintCount}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* Main Action Bar */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari NIP, NUPTK, Nama Guru, Jabatan, Mapel..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Status */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">Semua Status Kepegawaian</option>
            <option value="PNS">PNS (Pegawai Negeri Sipil)</option>
            <option value="PPPK">PPPK (P3K)</option>
            <option value="GTY">GTY (Guru Tetap Yayasan)</option>
            <option value="GTT">GTT / Honorer</option>
            {uniqueStatuses.map(st => (
              !['PNS', 'PPPK', 'GTY', 'GTT'].includes(st || '') && (
                <option key={st} value={st}>{st}</option>
              )
            ))}
          </select>

          {/* Filter Foto */}
          <select
            value={photoFilter}
            onChange={e => setPhotoFilter(e.target.value as any)}
            className="px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">Semua Foto</option>
            <option value="HAS_PHOTO">Sudah Ada Foto</option>
            <option value="NO_PHOTO">Belum Ada Foto</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          
          {/* Toggle Select All */}
          <button
            onClick={handleToggleSelectAll}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-all"
          >
            {isAllSelected ? <CheckSquare className="w-4 h-4 text-amber-400" /> : <Square className="w-4 h-4 text-slate-400" />}
            <span>{isAllSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}</span>
          </button>

          {selectedForPrintCount > 0 && (
            <button
              onClick={handlePromptDeleteSelected}
              className="flex items-center gap-1.5 px-3 py-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30 text-xs font-semibold rounded-xl transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus Massal ({selectedForPrintCount})</span>
            </button>
          )}

          {/* Download Template Excel */}
          <button
            onClick={downloadSampleTeacherExcelTemplate}
            title="Download Template Excel Format Guru"
            className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 transition-all"
          >
            <FileDown className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Template Excel</span>
          </button>

          {/* Import Excel */}
          <button
            onClick={() => excelInputRef.current?.click()}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 hover:text-emerald-200 rounded-xl text-xs font-semibold border border-emerald-500/30 transition-all"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Import Excel</span>
          </button>

          {/* Upload Bulk ZIP Photos */}
          <button
            onClick={() => zipInputRef.current?.click()}
            disabled={isZipLoading}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 hover:text-sky-200 rounded-xl text-xs font-semibold border border-sky-500/30 transition-all disabled:opacity-50"
          >
            <FolderArchive className="w-4 h-4 text-sky-400" />
            <span>{isZipLoading ? 'Mengekstrak ZIP...' : 'Upload Foto ZIP'}</span>
          </button>

          {/* Add Teacher */}
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-amber-600/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Guru</span>
          </button>

        </div>

      </div>

      {/* Selected Batch Controls Bar */}
      {selectedForPrintCount > 0 && (
        <div className="bg-amber-950/40 border border-amber-500/30 px-5 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
            <p className="text-xs font-medium text-amber-200">
              <span className="font-bold text-white">{selectedForPrintCount}</span> Guru & Pegawai dipilih untuk dicetak kartu RFID.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportTeachersToExcel(teachers.filter(t => t.selectedForPrint))}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/80 hover:bg-slate-900 text-emerald-400 border border-emerald-500/30 text-xs font-semibold rounded-lg transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
            <button
              onClick={handlePromptDeleteSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30 text-xs font-semibold rounded-lg transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Terpilih</span>
            </button>
            <button
              onClick={onNavigateToPrint}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg shadow-md transition-all"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Cetak Kartu ({selectedForPrintCount})</span>
            </button>
          </div>
        </div>
      )}

      {/* Teachers Table View */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider font-semibold">
              <tr>
                <th className="p-4 w-12 text-center">
                  <button
                    onClick={handleToggleSelectAll}
                    title={isAllSelected ? 'Batalkan Semua' : 'Pilih Semua'}
                    className="text-slate-400 hover:text-white"
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="p-4 w-16 text-center">Foto</th>
                <th className="p-4">NIP / NUPTK & Nama Guru</th>
                <th className="p-4">Jabatan & Mata Pelajaran</th>
                <th className="p-4 hidden md:table-cell">Status & Golongan</th>
                <th className="p-4 hidden lg:table-cell">RFID UID</th>
                <th className="p-4 text-center">Status Cetak</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-500">
                    <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold">Tidak ada data guru atau GTK yang cocok.</p>
                    <p className="text-xs mt-1">Coba sesuaikan kata kunci pencarian atau tambahkan data guru baru.</p>
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher) => (
                  <tr
                    key={teacher.id}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      teacher.selectedForPrint ? 'bg-amber-950/10' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleSelectPrint(teacher.id)}
                        className="text-slate-400 hover:text-amber-400"
                      >
                        {teacher.selectedForPrint ? (
                          <CheckSquare className="w-4 h-4 text-amber-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    {/* Photo Avatar with Quick Upload Trigger */}
                    <td className="p-4 text-center">
                      <div className="relative group mx-auto w-10 h-12 rounded-lg overflow-hidden border border-slate-700 bg-slate-800 flex items-center justify-center">
                        {teacher.photoUrl ? (
                          <img
                            src={teacher.photoUrl}
                            alt={teacher.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-500">
                            {teacher.gender === 'P' ? '♀' : '♂'}
                          </span>
                        )}
                        <button
                          onClick={() => handleOpenPhotoUploadModal(teacher)}
                          title="Ganti/Upload Foto Guru (Webcam / File / URL)"
                          className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                        >
                          <Camera className="w-3.5 h-3.5 text-amber-400" />
                        </button>
                      </div>
                    </td>

                    {/* NIP / NUPTK & Name */}
                    <td className="p-4">
                      <div className="font-bold text-white tracking-wide">{teacher.name}</div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        {teacher.nip && teacher.nip !== '-' && (
                          <span className="font-mono text-xs font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                            NIP. {teacher.nip}
                          </span>
                        )}
                        {teacher.nuptk && teacher.nuptk !== '-' && (
                          <span className="font-mono text-[11px] text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded border border-sky-500/20">
                            NUPTK: {teacher.nuptk}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Position & Subject */}
                    <td className="p-4">
                      <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-amber-400" />
                        <span>{teacher.position}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 font-medium">
                        {teacher.subject || '-'}
                      </div>
                    </td>

                    {/* Status & Rank */}
                    <td className="p-4 hidden md:table-cell text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          teacher.employmentStatus === 'PNS'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : teacher.employmentStatus === 'PPPK'
                            ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                            : 'bg-slate-800 text-slate-300'
                        }`}>
                          {teacher.employmentStatus || 'PNS'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{teacher.rank || '-'}</div>
                    </td>

                    {/* RFID UID */}
                    <td className="p-4 hidden lg:table-cell font-mono text-xs text-amber-300">
                      <span className="bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                        {teacher.rfidUid || '-'}
                      </span>
                    </td>

                    {/* Print Status */}
                    <td className="p-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          teacher.selectedForPrint
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {teacher.selectedForPrint ? 'Siap Cetak' : 'Dilewati'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onSelectTeacherForPreview(teacher)}
                          title="Lihat Preview Kartu 3D"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-all"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(teacher)}
                          title="Edit Data Guru"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-all"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handlePromptDeleteTeacher(teacher)}
                          title="Hapus Guru"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="px-6 py-4 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <p>
            Menampilkan <span className="font-bold text-white">{filteredTeachers.length}</span> dari{' '}
            <span className="font-bold text-white">{teachers.length}</span> total guru & GTK.
          </p>
          <p>
            <span className="text-amber-400 font-bold">{selectedForPrintCount}</span> guru/GTK dipilih untuk cetak massal.
          </p>
        </div>
      </div>

      {/* Add / Edit Teacher Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
              <h3 className="text-lg font-bold text-white">
                {editingTeacher ? 'Edit Data Guru / Tenaga Kependidikan' : 'Tambah Data Guru & GTK Baru'}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Photo Upload Row */}
              <div className="flex flex-col sm:flex-row items-center gap-4 p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl">
                <div className="w-16 h-20 rounded-lg border border-slate-700 bg-slate-800 overflow-hidden flex items-center justify-center relative flex-shrink-0">
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="Preview Foto" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-slate-500 font-bold">{formData.gender === 'P' ? '♀ Ibu Guru' : '♂ Bpk Guru'}</span>
                  )}
                </div>
                <div className="flex-1 w-full space-y-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    Foto Resmi Guru / GTK (Webcam, Upload Berkas, atau URL)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFormPhotoModalOpen(true)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 text-xs font-semibold rounded-lg transition-all"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Ambil / Upload Foto</span>
                    </button>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photoUrl: '' })}
                        className="px-2.5 py-1.5 text-rose-400 hover:bg-rose-500/10 text-xs rounded-lg transition-all"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Nama Lengkap & Gelar */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nama Lengkap & Gelar *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={e => setFormData({ ...formData, name: e.target.value.toUpperCase() })}
                    placeholder="Contoh: DRS. H. AGUS PRASETYO, M.Pd."
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* NIP */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    NIP (Nomor Induk Pegawai)
                  </label>
                  <input
                    type="text"
                    value={formData.nip || ''}
                    onChange={e => setFormData({ ...formData, nip: e.target.value })}
                    placeholder="Contoh: 19750812 200003 1 004"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                {/* NUPTK */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    NUPTK (16 Digit)
                  </label>
                  <input
                    type="text"
                    value={formData.nuptk || ''}
                    onChange={e => setFormData({ ...formData, nuptk: e.target.value })}
                    placeholder="Contoh: 4538753655200012"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                {/* Jabatan */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Jabatan / Tugas</label>
                  <input
                    type="text"
                    value={formData.position || ''}
                    onChange={e => setFormData({ ...formData, position: e.target.value })}
                    placeholder="Contoh: Kepala Program Keahlian RPL"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Mata Pelajaran / Tugas Utama */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Mata Pelajaran yang Diampu</label>
                  <input
                    type="text"
                    value={formData.subject || ''}
                    onChange={e => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="Contoh: Pemrograman Web & Mobile"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Status Kepegawaian */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Status Kepegawaian</label>
                  <select
                    value={formData.employmentStatus || 'PNS'}
                    onChange={e => setFormData({ ...formData, employmentStatus: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="PNS">PNS (Pegawai Negeri Sipil)</option>
                    <option value="PPPK">PPPK (P3K)</option>
                    <option value="GTY">GTY (Guru Tetap Yayasan)</option>
                    <option value="GTT">GTT (Guru Tidak Tetap / Honorer)</option>
                    <option value="Tenaga Kependidikan">Tenaga Kependidikan / TU</option>
                  </select>
                </div>

                {/* Golongan / Pangkat */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Pangkat / Golongan</label>
                  <input
                    type="text"
                    value={formData.rank || ''}
                    onChange={e => setFormData({ ...formData, rank: e.target.value })}
                    placeholder="Contoh: Pembina / IV-a atau Penata / III-c"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Tempat Lahir */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Tempat Lahir</label>
                  <input
                    type="text"
                    value={formData.birthPlace || ''}
                    onChange={e => setFormData({ ...formData, birthPlace: e.target.value })}
                    placeholder="Contoh: Semarang"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Tanggal Lahir */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Tanggal Lahir</label>
                  <input
                    type="text"
                    value={formData.birthDate || ''}
                    onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
                    placeholder="Contoh: 12 Agustus 1975"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Jenis Kelamin */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Jenis Kelamin</label>
                  <select
                    value={formData.gender || 'L'}
                    onChange={e => setFormData({ ...formData, gender: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>

                {/* RFID UID */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">RFID UID / Chip Code</label>
                  <input
                    type="text"
                    value={formData.rfidUid || ''}
                    onChange={e => setFormData({ ...formData, rfidUid: e.target.value })}
                    placeholder="Contoh: T980123400000001A"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                {/* Masa Berlaku */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Masa Berlaku Kartu</label>
                  <input
                    type="date"
                    value={formData.validUntil || '2028-12-31'}
                    onChange={e => setFormData({ ...formData, validUntil: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* No Telepon */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">No. HP / WhatsApp</label>
                  <input
                    type="text"
                    value={formData.phone || ''}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Contoh: 081234567890"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

              </div>

              {/* Alamat */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Alamat Domisili (Opsional)</label>
                <textarea
                  rows={2}
                  value={formData.address || ''}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Contoh: Jl. Fatmawati Raya No. 42, Jakarta Selatan"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl shadow-lg shadow-amber-500/30"
                >
                  {editingTeacher ? 'Simpan Perubahan' : 'Tambahkan Guru'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Bulk ZIP Photo Matcher Modal */}
      {isMatcherOpen && (
        <PhotoMatcherModal
          isOpen={isMatcherOpen}
          onClose={() => setIsMatcherOpen(false)}
          matches={zipMatches}
          subjects={teachers}
          targetType="teacher"
          onApplyMatches={handleApplyZipMatches}
        />
      )}

      {/* Single Teacher Row Photo Modal */}
      {isPhotoModalOpen && targetTeacherForPhoto && (
        <PhotoUploadModal
          isOpen={isPhotoModalOpen}
          onClose={() => {
            setIsPhotoModalOpen(false);
            setTargetTeacherForPhoto(null);
          }}
          title={`Upload / Foto Guru - ${targetTeacherForPhoto.name}`}
          subtitle={`NIP: ${targetTeacherForPhoto.nip || '-'} | Jabatan: ${targetTeacherForPhoto.position}`}
          currentPhotoUrl={targetTeacherForPhoto.photoUrl}
          onSelectPhoto={handleApplySinglePhoto}
        />
      )}

      {/* Form Add/Edit Photo Modal */}
      {isFormPhotoModalOpen && (
        <PhotoUploadModal
          isOpen={isFormPhotoModalOpen}
          onClose={() => setIsFormPhotoModalOpen(false)}
          title={`Pilih / Ambil Foto Guru`}
          subtitle={formData.name ? `${formData.name} (${formData.nip || ''})` : 'Ambil foto dari webcam atau upload berkas'}
          currentPhotoUrl={formData.photoUrl}
          onSelectPhoto={(url) => {
            setFormData({ ...formData, photoUrl: url });
            setIsFormPhotoModalOpen(false);
          }}
        />
      )}

      {/* In-App Delete Confirmation Modal */}
      {deleteDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 flex-shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">
                  {deleteDialog.type === 'single' ? 'Hapus Data Guru / Pegawai?' : 'Hapus Data Guru Terpilih?'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {deleteDialog.type === 'single' ? (
                    <>
                      Apakah Anda yakin ingin menghapus data guru <strong className="text-white">{deleteDialog.name}</strong>? Tindakan ini akan menghapus data dari sistem dan cloud Firestore.
                    </>
                  ) : (
                    <>
                      Apakah Anda yakin ingin menghapus <strong className="text-rose-400">{deleteDialog.count}</strong> data guru & pegawai yang dipilih secara permanen?
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteDialog({ isOpen: false, type: 'single' })}
                className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-lg shadow-rose-600/30 transition-all flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Ya, Hapus Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
