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
  FileDown
} from 'lucide-react';
import { Student, ZipPhotoMatch } from '../types';
import { downloadSampleExcelTemplate, exportStudentsToExcel, parseStudentExcel } from '../utils/excelHelper';
import { processZipPhotos } from '../utils/zipPhotoHelper';
import { PhotoMatcherModal } from './PhotoMatcherModal';
import { PhotoUploadModal } from './PhotoUploadModal';

interface StudentManagerProps {
  students: Student[];
  onUpdateStudents: (students: Student[]) => void;
  onSelectStudentForPreview: (student: Student) => void;
  onNavigateToPrint: () => void;
}

export const StudentManager: React.FC<StudentManagerProps> = ({
  students,
  onUpdateStudents,
  onSelectStudentForPreview,
  onNavigateToPrint
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedMajor, setSelectedMajor] = useState('ALL');
  const [photoFilter, setPhotoFilter] = useState<'ALL' | 'HAS_PHOTO' | 'NO_PHOTO'>('ALL');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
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
  const [targetStudentForPhoto, setTargetStudentForPhoto] = useState<Student | null>(null);
  const [isFormPhotoModalOpen, setIsFormPhotoModalOpen] = useState(false);

  // File input refs
  const excelInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  // Student Form State for Add / Edit
  const [formData, setFormData] = useState<Partial<Student>>({
    name: '',
    nisn: '',
    birthPlace: 'Jakarta',
    birthDate: '15 Mei 2007',
    major: 'Rekayasa Perangkat Lunak',
    className: 'XII RPL 1',
    address: '',
    gender: 'L',
    phone: '',
    rfidUid: '',
    validUntil: '2026-06-30'
  });

  // Extract unique classes and majors for filter dropdowns
  const uniqueClasses = Array.from(new Set(students.map(s => s.className).filter(Boolean)));
  const uniqueMajors = Array.from(new Set(students.map(s => s.major).filter(Boolean)));

  // Filter students based on search and filters
  const filteredStudents = students.filter(s => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      s.name.toLowerCase().includes(q) ||
      s.nisn.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q) ||
      s.major.toLowerCase().includes(q) ||
      (s.rfidUid && s.rfidUid.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (selectedClass !== 'ALL' && s.className !== selectedClass) return false;
    if (selectedMajor !== 'ALL' && s.major !== selectedMajor) return false;
    if (photoFilter === 'HAS_PHOTO' && !s.photoUrl) return false;
    if (photoFilter === 'NO_PHOTO' && s.photoUrl) return false;

    return true;
  });

  const selectedForPrintCount = students.filter(s => s.selectedForPrint).length;
  const isAllSelected = filteredStudents.length > 0 && filteredStudents.every(s => s.selectedForPrint);

  // Toggle single print selection
  const handleToggleSelectPrint = (id: string) => {
    onUpdateStudents(
      students.map(s => (s.id === id ? { ...s, selectedForPrint: !s.selectedForPrint } : s))
    );
  };

  // Select all or deselect all
  const handleToggleSelectAll = () => {
    const newValue = !isAllSelected;
    const filteredIds = new Set(filteredStudents.map(s => s.id));
    onUpdateStudents(
      students.map(s => (filteredIds.has(s.id) ? { ...s, selectedForPrint: newValue } : s))
    );
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFormData({
      name: '',
      nisn: `00${Math.floor(10000000 + Math.random() * 90000000)}`,
      birthPlace: 'Jakarta',
      birthDate: '15 Mei 2007',
      major: uniqueMajors[0] || 'Rekayasa Perangkat Lunak',
      className: uniqueClasses[0] || 'XII RPL 1',
      address: '',
      gender: 'L',
      phone: '',
      rfidUid: `E2806894${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      validUntil: '2026-06-30'
    });
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({ ...student });
    setIsAddModalOpen(true);
  };

  // Save student (Add or Edit)
  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.nisn) return;

    if (editingStudent) {
      // Update
      onUpdateStudents(
        students.map(s => (s.id === editingStudent.id ? ({ ...s, ...formData } as Student) : s))
      );
    } else {
      // Create new
      const newStudent: Student = {
        id: `std-${Date.now()}`,
        name: formData.name!.toUpperCase(),
        nisn: formData.nisn!,
        birthPlace: formData.birthPlace || 'Jakarta',
        birthDate: formData.birthDate || '01 Januari 2007',
        major: formData.major || 'Umum',
        className: formData.className || 'X',
        address: formData.address || '',
        gender: formData.gender || 'L',
        phone: formData.phone || '',
        rfidUid: formData.rfidUid || `E2806894${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        validUntil: formData.validUntil || '2026-06-30',
        selectedForPrint: true,
        photoUrl: formData.photoUrl
      };
      onUpdateStudents([newStudent, ...students]);
    }

    setIsAddModalOpen(false);
  };

  // Prompt single student delete
  const handlePromptDeleteStudent = (student: Student) => {
    setDeleteDialog({
      isOpen: true,
      type: 'single',
      id: student.id,
      name: student.name
    });
  };

  // Prompt bulk delete selected students
  const handlePromptDeleteSelected = () => {
    const selectedCount = students.filter(s => s.selectedForPrint).length;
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
      onUpdateStudents(students.filter(s => s.id !== deleteDialog.id));
    } else if (deleteDialog.type === 'bulk') {
      const selectedIdSet = new Set(students.filter(s => s.selectedForPrint).map(s => s.id));
      onUpdateStudents(students.filter(s => !selectedIdSet.has(s.id)));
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
        const result = parseStudentExcel(buffer);
        if (result.students.length > 0) {
          // Merge imported students
          onUpdateStudents([...result.students, ...students]);
          alert(`Berhasil mengimpor ${result.students.length} data siswa dari Excel!`);
        } else {
          alert('Tidak ada data siswa yang valid ditemukan di file Excel.');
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
      const res = await processZipPhotos(file, students);
      setZipMatches(res.matches);
      setIsMatcherOpen(true);
    } catch (err) {
      console.error(err);
      alert('Gagal mengekstrak file ZIP foto. Pastikan format ZIP valid.');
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

    onUpdateStudents(
      students.map(s => {
        if (photoMap.has(s.id)) {
          return { ...s, photoUrl: photoMap.get(s.id) };
        }
        return s;
      })
    );
  };

  // Handle Single Student Photo Replacement (Webcam / File / URL)
  const handleOpenPhotoUploadModal = (student: Student) => {
    setTargetStudentForPhoto(student);
    setIsPhotoModalOpen(true);
  };

  const handleApplySinglePhoto = (photoUrl: string) => {
    if (targetStudentForPhoto) {
      onUpdateStudents(
        students.map(s => (s.id === targetStudentForPhoto.id ? { ...s, photoUrl } : s))
      );
    }
    setIsPhotoModalOpen(false);
    setTargetStudentForPhoto(null);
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
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Siswa Terdaftar</p>
            <h3 className="text-2xl font-black text-white mt-1">{students.length}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Foto Terpasang</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">
              {students.filter(s => !!s.photoUrl).length}{' '}
              <span className="text-xs font-normal text-slate-400">/ {students.length}</span>
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Siap Dicetak</p>
            <h3 className="text-2xl font-black text-sky-400 mt-1">
              {selectedForPrintCount}{' '}
              <span className="text-xs font-normal text-slate-400">kartu ({Math.ceil(selectedForPrintCount / 9)} lembar)</span>
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-900/60 via-slate-900 to-slate-900 border border-indigo-500/30 p-5 rounded-2xl flex flex-col justify-between shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">Aksi Cepat Cetak</p>
          <button
            onClick={onNavigateToPrint}
            className="w-full mt-2 py-2 px-4 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <span>Buka Studio Cetak A4/F4</span>
            <Eye className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Main Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4">
        
        {/* Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Add Student */}
            <button
              id="btn-add-student"
              onClick={handleOpenAdd}
              className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md shadow-indigo-600/30 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Siswa</span>
            </button>

            {/* Import Excel */}
            <button
              id="btn-import-excel"
              onClick={() => excelInputRef.current?.click()}
              className="flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 rounded-xl transition-all"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Import Excel (.xlsx)</span>
            </button>

            {/* Upload ZIP Photos */}
            <button
              id="btn-upload-zip"
              disabled={isZipLoading}
              onClick={() => zipInputRef.current?.click()}
              className="flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/30 text-sky-300 rounded-xl transition-all disabled:opacity-50"
            >
              <FolderArchive className="w-4 h-4 text-sky-400" />
              <span>{isZipLoading ? 'Mengekstrak ZIP...' : 'Upload Foto ZIP Massal'}</span>
            </button>

            {/* Download Template Excel */}
            <button
              onClick={downloadSampleExcelTemplate}
              title="Unduh format file Excel untuk input siswa"
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all border border-slate-700"
            >
              <FileDown className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden lg:inline">Template Excel</span>
            </button>

            {/* Export Current Students to Excel */}
            <button
              onClick={() => exportStudentsToExcel(students)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all border border-slate-700"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden lg:inline">Export Excel</span>
            </button>
          </div>

          {/* Bulk Selection tools */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleSelectAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 transition-all"
            >
              {isAllSelected ? <CheckSquare className="w-4 h-4 text-indigo-400" /> : <Square className="w-4 h-4 text-slate-400" />}
              <span>{isAllSelected ? 'Batal Pilih Semua' : 'Pilih Semua Cetak'}</span>
            </button>

            {selectedForPrintCount > 0 && (
              <button
                onClick={handlePromptDeleteSelected}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-rose-950/30 hover:bg-rose-900/50 border border-rose-800/50 text-rose-300 rounded-lg transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Terpilih ({selectedForPrintCount})</span>
              </button>
            )}
          </div>

        </div>

        {/* Filter and Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
          
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama, NISN, RFID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Major */}
          <div>
            <select
              value={selectedMajor}
              onChange={e => setSelectedMajor(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Semua Jurusan ({students.length})</option>
              {uniqueMajors.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Class */}
          <div>
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Semua Kelas</option>
              {uniqueClasses.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Photo Status */}
          <div>
            <select
              value={photoFilter}
              onChange={e => setPhotoFilter(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Status Foto (Semua)</option>
              <option value="HAS_PHOTO">Ada Foto ({students.filter(s => !!s.photoUrl).length})</option>
              <option value="NO_PHOTO">Belum Ada Foto ({students.filter(s => !s.photoUrl).length})</option>
            </select>
          </div>

        </div>

      </div>

      {/* Selected Batch Controls Bar */}
      {selectedForPrintCount > 0 && (
        <div className="bg-indigo-950/40 border border-indigo-500/30 px-5 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse"></span>
            <p className="text-xs font-medium text-indigo-200">
              <span className="font-bold text-white">{selectedForPrintCount}</span> Siswa dipilih untuk dicetak / dikelola.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportStudentsToExcel(students.filter(s => s.selectedForPrint))}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/80 hover:bg-slate-900 text-emerald-400 border border-emerald-500/30 text-xs font-semibold rounded-lg transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel Terpilih</span>
            </button>
            <button
              onClick={handlePromptDeleteSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30 text-xs font-semibold rounded-lg transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Massal ({selectedForPrintCount})</span>
            </button>
            <button
              onClick={onNavigateToPrint}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-md transition-all"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Cetak Kartu ({selectedForPrintCount})</span>
            </button>
          </div>
        </div>
      )}

      {/* Student Table List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase text-[11px] font-bold tracking-wider">
              <tr>
                <th className="p-4 w-10 text-center">
                  <button
                    onClick={handleToggleSelectAll}
                    title="Pilih semua"
                    className="text-slate-400 hover:text-white"
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-indigo-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="p-4 w-16 text-center">Foto</th>
                <th className="p-4">NISN & Nama Siswa</th>
                <th className="p-4">Jurusan & Kelas</th>
                <th className="p-4 hidden md:table-cell">Tempat, Tanggal Lahir</th>
                <th className="p-4 hidden lg:table-cell">RFID UID</th>
                <th className="p-4 text-center">Status Cetak</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-500">
                    <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold">Tidak ada data siswa yang cocok.</p>
                    <p className="text-xs mt-1">Coba sesuaikan kata kunci pencarian atau import data siswa.</p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, idx) => (
                  <tr
                    key={student.id}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      student.selectedForPrint ? 'bg-indigo-950/10' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleSelectPrint(student.id)}
                        className="text-slate-400 hover:text-indigo-400"
                      >
                        {student.selectedForPrint ? (
                          <CheckSquare className="w-4 h-4 text-indigo-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    {/* Photo Avatar with Quick Upload Trigger */}
                    <td className="p-4 text-center">
                      <div className="relative group mx-auto w-10 h-12 rounded-lg overflow-hidden border border-slate-700 bg-slate-800 flex items-center justify-center">
                        {student.photoUrl ? (
                          <img
                            src={student.photoUrl}
                            alt={student.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-500">
                            {student.gender === 'P' ? '♀' : '♂'}
                          </span>
                        )}
                        <button
                          onClick={() => handleOpenPhotoUploadModal(student)}
                          title="Ganti/Upload Foto (Webcam / File / URL)"
                          className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                        >
                          <Camera className="w-3.5 h-3.5 text-sky-400" />
                        </button>
                      </div>
                    </td>

                    {/* NISN & Name */}
                    <td className="p-4">
                      <div className="font-bold text-white tracking-wide">{student.name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-xs font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          {student.nisn}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {student.gender === 'P' ? 'Perempuan' : 'Laki-laki'}
                        </span>
                      </div>
                    </td>

                    {/* Major & Class */}
                    <td className="p-4">
                      <div className="font-semibold text-slate-200">{student.major}</div>
                      <div className="text-xs text-indigo-400 font-medium">{student.className}</div>
                    </td>

                    {/* TTL */}
                    <td className="p-4 hidden md:table-cell text-slate-400">
                      <div>{student.birthPlace}</div>
                      <div className="text-xs text-slate-500">{student.birthDate}</div>
                    </td>

                    {/* RFID UID */}
                    <td className="p-4 hidden lg:table-cell font-mono text-xs text-sky-300">
                      <span className="bg-sky-500/10 px-2 py-1 rounded border border-sky-500/20">
                        {student.rfidUid || '-'}
                      </span>
                    </td>

                    {/* Print Status */}
                    <td className="p-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          student.selectedForPrint
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {student.selectedForPrint ? 'Siap Cetak' : 'Dilewati'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onSelectStudentForPreview(student)}
                          title="Lihat Preview Kartu 3D"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-all"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(student)}
                          title="Edit Data Siswa"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-all"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handlePromptDeleteStudent(student)}
                          title="Hapus Siswa"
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
            Menampilkan <span className="font-bold text-white">{filteredStudents.length}</span> dari{' '}
            <span className="font-bold text-white">{students.length}</span> total siswa.
          </p>
          <p>
            <span className="text-emerald-400 font-bold">{selectedForPrintCount}</span> siswa dipilih untuk cetak massal.
          </p>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
              <h3 className="text-lg font-bold text-white">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Data Siswa Baru'}
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* NISN */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    NISN (Nomor Induk Siswa Nasional) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nisn || ''}
                    onChange={e => setFormData({ ...formData, nisn: e.target.value })}
                    placeholder="Contoh: 0065849120"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                {/* Nama Lengkap */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nama Lengkap Siswa *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name || ''}
                    onChange={e => setFormData({ ...formData, name: e.target.value.toUpperCase() })}
                    placeholder="Contoh: AHMAD RIZKY"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Tempat Lahir */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Tempat Lahir</label>
                  <input
                    type="text"
                    value={formData.birthPlace || ''}
                    onChange={e => setFormData({ ...formData, birthPlace: e.target.value })}
                    placeholder="Contoh: Jakarta"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Tanggal Lahir */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Tanggal Lahir</label>
                  <input
                    type="text"
                    value={formData.birthDate || ''}
                    onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
                    placeholder="Contoh: 15 Mei 2007"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Jurusan */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Jurusan / Program Keahlian</label>
                  <input
                    type="text"
                    value={formData.major || ''}
                    onChange={e => setFormData({ ...formData, major: e.target.value })}
                    placeholder="Contoh: Rekayasa Perangkat Lunak"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Kelas */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Kelas</label>
                  <input
                    type="text"
                    value={formData.className || ''}
                    onChange={e => setFormData({ ...formData, className: e.target.value })}
                    placeholder="Contoh: XII RPL 1"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Jenis Kelamin */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Jenis Kelamin</label>
                  <select
                    value={formData.gender || 'L'}
                    onChange={e => setFormData({ ...formData, gender: e.target.value as 'L' | 'P' })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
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
                    placeholder="Contoh: E280689400005001A"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                {/* Masa Berlaku */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Masa Berlaku Kartu</label>
                  <input
                    type="date"
                    value={formData.validUntil || '2026-06-30'}
                    onChange={e => setFormData({ ...formData, validUntil: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Foto Profil Siswa */}
                <div className="sm:col-span-2 flex flex-col sm:flex-row items-center gap-4 p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <div className="w-16 h-20 rounded-lg border border-slate-700 bg-slate-800 overflow-hidden flex items-center justify-center relative flex-shrink-0">
                    {formData.photoUrl ? (
                      <img src={formData.photoUrl} alt="Preview Foto" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-slate-500 font-bold">{formData.gender === 'P' ? '♀ Siswi' : '♂ Siswa'}</span>
                    )}
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <label className="block text-xs font-semibold text-slate-300">
                      Foto Profil Siswa (Upload File / Ambil dari Webcam / URL)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsFormPhotoModalOpen(true)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold rounded-lg transition-all"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Pilih / Foto Webcam</span>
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

              </div>

              {/* Alamat */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Alamat Tempat Tinggal (Opsional)</label>
                <textarea
                  rows={2}
                  value={formData.address || ''}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Contoh: Jl. Mawar No. 12, Tebet, Jakarta Selatan"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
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
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-600/30"
                >
                  {editingStudent ? 'Simpan Perubahan' : 'Tambahkan Siswa'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ZIP Matcher Modal */}
      {isMatcherOpen && (
        <PhotoMatcherModal
          isOpen={isMatcherOpen}
          onClose={() => setIsMatcherOpen(false)}
          matches={zipMatches}
          subjects={students}
          targetType="student"
          onApplyMatches={handleApplyZipMatches}
        />
      )}

      {/* Single Student Row Photo Modal */}
      {isPhotoModalOpen && targetStudentForPhoto && (
        <PhotoUploadModal
          isOpen={isPhotoModalOpen}
          onClose={() => {
            setIsPhotoModalOpen(false);
            setTargetStudentForPhoto(null);
          }}
          title={`Upload / Foto Siswa - ${targetStudentForPhoto.name}`}
          subtitle={`NISN: ${targetStudentForPhoto.nisn} | Kelas: ${targetStudentForPhoto.className}`}
          currentPhotoUrl={targetStudentForPhoto.photoUrl}
          onSelectPhoto={handleApplySinglePhoto}
        />
      )}

      {/* Form Add/Edit Photo Modal */}
      {isFormPhotoModalOpen && (
        <PhotoUploadModal
          isOpen={isFormPhotoModalOpen}
          onClose={() => setIsFormPhotoModalOpen(false)}
          title={`Pilih / Ambil Foto Siswa`}
          subtitle={formData.name ? `${formData.name} (${formData.nisn || ''})` : 'Ambil foto dari webcam atau upload berkas'}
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
                  {deleteDialog.type === 'single' ? 'Hapus Data Siswa?' : 'Hapus Data Siswa Terpilih?'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {deleteDialog.type === 'single' ? (
                    <>
                      Apakah Anda yakin ingin menghapus data siswa <strong className="text-white">{deleteDialog.name}</strong>? Tindakan ini akan menghapus data dari sistem dan cloud Firestore.
                    </>
                  ) : (
                    <>
                      Apakah Anda yakin ingin menghapus <strong className="text-rose-400">{deleteDialog.count}</strong> data siswa yang dipilih secara permanen?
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
