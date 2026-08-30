import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Image as ImageIcon, 
  Search, 
  Sparkles, 
  ArrowRight,
  UserCheck
} from 'lucide-react';
import { CardSubject, Student, Teacher, ZipPhotoMatch } from '../types';

interface PhotoMatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  matches: ZipPhotoMatch[];
  subjects: (Student | Teacher | CardSubject)[];
  targetType?: 'student' | 'teacher';
  onApplyMatches: (updatedMatches: ZipPhotoMatch[]) => void;
}

export const PhotoMatcherModal: React.FC<PhotoMatcherModalProps> = ({
  isOpen,
  onClose,
  matches: initialMatches,
  subjects,
  targetType = 'student',
  onApplyMatches
}) => {
  const [matches, setMatches] = useState<ZipPhotoMatch[]>(initialMatches);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'matched' | 'unmatched'>('all');

  if (!isOpen) return null;

  const isTeacherMode = targetType === 'teacher';
  const entityLabel = isTeacherMode ? 'Guru / GTK' : 'Siswa';

  const handleSubjectSelect = (filename: string, subjectId: string) => {
    setMatches(prev =>
      prev.map(m => {
        if (m.filename === filename) {
          const person = subjects.find(s => s.id === subjectId);
          const student = person as Student;
          const teacher = person as Teacher;
          const identifier = student?.nisn || teacher?.nip || '';

          return {
            ...m,
            matchedStudentId: subjectId ? subjectId : null,
            matchScore: subjectId ? 100 : 0,
            matchReason: subjectId ? `Manual: ${person?.name} (${identifier})` : 'Manual Tidak Dipasangkan'
          };
        }
        return m;
      })
    );
  };

  const matchedCount = matches.filter(m => m.matchedStudentId !== null).length;
  const unmatchedCount = matches.length - matchedCount;

  const filteredMatches = matches.filter(m => {
    const person = subjects.find(s => s.id === m.matchedStudentId);
    const student = person as Student;
    const teacher = person as Teacher;
    const identifier = student?.nisn || teacher?.nip || '';

    const matchesSearch =
      m.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (person && (
        person.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        identifier.includes(searchQuery)
      ));

    if (!matchesSearch) return false;

    if (filterType === 'matched') return m.matchedStudentId !== null;
    if (filterType === 'unmatched') return m.matchedStudentId === null;
    return true;
  });

  const handleApply = () => {
    onApplyMatches(matches);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Hasil Pencocokan Foto Massal (.ZIP) - {entityLabel}</h2>
              <p className="text-xs text-slate-400">
                Sistem otomatis mencocokkan foto berdasarkan nama file ({isTeacherMode ? 'NIP / NUPTK / Nama Guru' : 'NISN / Nama Siswa'}).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats & Filters Bar */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-lg text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>{matchedCount} Terhubung Otomatis</span>
            </div>
            {unmatchedCount > 0 && (
              <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-lg text-amber-400 text-xs font-semibold">
                <AlertCircle className="w-4 h-4" />
                <span>{unmatchedCount} Perlu Dicek Manual</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari file atau nama..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex rounded-lg bg-slate-900 border border-slate-700 p-0.5 text-xs">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  filterType === 'all' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Semua ({matches.length})
              </button>
              <button
                onClick={() => setFilterType('matched')}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  filterType === 'matched' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Cocok ({matchedCount})
              </button>
              <button
                onClick={() => setFilterType('unmatched')}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  filterType === 'unmatched' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Belum Cocok ({unmatchedCount})
              </button>
            </div>
          </div>
        </div>

        {/* Matches Grid List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {filteredMatches.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-40" />
              <p>Tidak ada foto yang sesuai dengan filter.</p>
            </div>
          ) : (
            filteredMatches.map((item, idx) => {
              const matchedPerson = subjects.find(s => s.id === item.matchedStudentId);
              const isMatched = !!matchedPerson;

              return (
                <div
                  key={`${item.filename}-${idx}`}
                  className={`flex flex-col sm:flex-row items-center justify-between gap-4 p-3.5 rounded-xl border transition-all ${
                    isMatched
                      ? 'bg-slate-950/40 border-slate-800 hover:border-emerald-500/40'
                      : 'bg-amber-950/10 border-amber-500/30'
                  }`}
                >
                  {/* Photo & File Name */}
                  <div className="flex items-center gap-3 w-full sm:w-1/3">
                    <img
                      src={item.blobUrl}
                      alt={item.filename}
                      className="w-14 h-16 object-cover rounded-lg border border-slate-700 bg-slate-800 shadow-sm"
                    />
                    <div className="overflow-hidden">
                      <p className="text-xs font-semibold text-white truncate" title={item.filename}>
                        {item.filename}
                      </p>
                      <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded font-medium ${
                        isMatched
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {item.matchReason}
                      </span>
                    </div>
                  </div>

                  {/* Arrow Indicator */}
                  <div className="hidden sm:flex text-slate-600">
                    <ArrowRight className="w-4 h-4" />
                  </div>

                  {/* Target Person Selector */}
                  <div className="w-full sm:w-1/2 flex items-center gap-2">
                    <select
                      value={item.matchedStudentId || ''}
                      onChange={e => handleSubjectSelect(item.filename, e.target.value)}
                      className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition-all ${
                        isMatched
                          ? 'bg-slate-900 border-slate-700 text-white focus:border-indigo-500'
                          : 'bg-amber-950/20 border-amber-500/50 text-amber-200 focus:border-amber-400'
                      }`}
                    >
                      <option value="">-- Pilih {entityLabel} Secara Manual --</option>
                      {subjects.map(s => {
                        const student = s as Student;
                        const teacher = s as Teacher;
                        const subInfo = isTeacherMode 
                          ? `${teacher.position || 'Guru'} (${teacher.nip || '-'})` 
                          : `${student.className || '-'} (${student.nisn || '-'})`;
                        return (
                          <option key={s.id} value={s.id}>
                            {s.name} - {subInfo}
                          </option>
                        );
                      })}
                    </select>

                    {item.matchedStudentId && (
                      <button
                        onClick={() => handleSubjectSelect(item.filename, '')}
                        title="Lepas tautan"
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900 flex items-center justify-between">
          <p className="text-xs text-slate-400">
            {matchedCount} dari {matches.length} foto siap diterapkan ke data {entityLabel}.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-all"
            >
              Batal
            </button>
            <button
              onClick={handleApply}
              className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 rounded-lg shadow-lg shadow-indigo-600/30 transition-all"
            >
              <UserCheck className="w-4 h-4" />
              <span>Terapkan {matchedCount} Foto ke Data {entityLabel}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
