import React, { useRef } from 'react';
import { 
  School, 
  Upload, 
  Trash2, 
  FileText, 
  Check, 
  Image as ImageIcon,
  Shield,
  Save
} from 'lucide-react';
import { SchoolProfile } from '../types';

interface SchoolProfileModalProps {
  school: SchoolProfile;
  onUpdateSchool: (school: SchoolProfile) => void;
}

export const SchoolProfileModal: React.FC<SchoolProfileModalProps> = ({
  school,
  onUpdateSchool
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'signatureUrl' | 'stampUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const url = event.target?.result as string;
      if (url) {
        onUpdateSchool({
          ...school,
          [field]: url
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRuleChange = (index: number, value: string) => {
    const newRules = [...school.cardRules];
    newRules[index] = value;
    onUpdateSchool({ ...school, cardRules: newRules });
  };

  const handleAddRule = () => {
    onUpdateSchool({
      ...school,
      cardRules: [...school.cardRules, 'Tata tertib baru kartu pelajar...']
    });
  };

  const handleDeleteRule = (index: number) => {
    const newRules = school.cardRules.filter((_, i) => i !== index);
    onUpdateSchool({ ...school, cardRules: newRules });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Hidden File inputs */}
      <input
        type="file"
        ref={logoInputRef}
        onChange={e => handleFileUpload(e, 'logoUrl')}
        accept="image/*"
        className="hidden"
      />
      <input
        type="file"
        ref={signatureInputRef}
        onChange={e => handleFileUpload(e, 'signatureUrl')}
        accept="image/*"
        className="hidden"
      />
      <input
        type="file"
        ref={stampInputRef}
        onChange={e => handleFileUpload(e, 'stampUrl')}
        accept="image/*"
        className="hidden"
      />

      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <School className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">Profil & Identitas Sekolah</h2>
            <p className="text-xs text-slate-400">
              Konfigurasi data kop sekolah, logo resmi, tanda tangan kepala sekolah, stempel, dan tata tertib kartu.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* LEFT / Form (2 columns) */}
        <div className="md:col-span-2 space-y-6">
          
          {/* 1. General School Info */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">Identitas Lembaga / Sekolah</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Resmi Sekolah *</label>
                <input
                  type="text"
                  value={school.name}
                  onChange={e => onUpdateSchool({ ...school, name: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white font-bold focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">NPSN</label>
                <input
                  type="text"
                  value={school.npsn}
                  onChange={e => onUpdateSchool({ ...school, npsn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nomor Telepon</label>
                <input
                  type="text"
                  value={school.phone}
                  onChange={e => onUpdateSchool({ ...school, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">Judul Kartu (Header)</label>
                <input
                  type="text"
                  value={school.cardTitle}
                  onChange={e => onUpdateSchool({ ...school, cardTitle: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">Sub-Judul Kartu</label>
                <input
                  type="text"
                  value={school.cardSubtitle}
                  onChange={e => onUpdateSchool({ ...school, cardSubtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">Alamat Lengkap Sekolah</label>
                <textarea
                  rows={2}
                  value={school.address}
                  onChange={e => onUpdateSchool({ ...school, address: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

            </div>
          </div>

          {/* 2. Headmaster Info */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">Pengesahan Kepala Sekolah</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Lengkap Kepala Sekolah</label>
                <input
                  type="text"
                  value={school.headmasterName}
                  onChange={e => onUpdateSchool({ ...school, headmasterName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">NIP Kepala Sekolah</label>
                <input
                  type="text"
                  value={school.headmasterNip}
                  onChange={e => onUpdateSchool({ ...school, headmasterNip: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* 3. Card Rules (Tata Tertib Belakang) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                Tata Tertib Kartu Pelajar (Muka Belakang)
              </h3>
              <button
                onClick={handleAddRule}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                + Tambah Poin
              </button>
            </div>

            <div className="space-y-2">
              {school.cardRules.map((rule, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 w-5 text-right">{idx + 1}.</span>
                  <input
                    type="text"
                    value={rule}
                    onChange={e => handleRuleChange(idx, e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  {school.cardRules.length > 1 && (
                    <button
                      onClick={() => handleDeleteRule(idx)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* RIGHT / Assets Uploaders (Logo, Stamp, Signature) */}
        <div className="space-y-5">
          
          {/* Logo Sekolah */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Logo Sekolah (PNG Transparan)</h3>
            <div className="flex flex-col items-center justify-center p-4 bg-slate-950 border border-dashed border-slate-700 rounded-xl">
              {school.logoUrl ? (
                <div className="relative group w-20 h-20 flex items-center justify-center mb-2">
                  <img src={school.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                  <button
                    onClick={() => onUpdateSchool({ ...school, logoUrl: '' })}
                    className="absolute top-0 right-0 p-1 bg-rose-600 rounded-full text-white opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-2 text-slate-500">
                  <ImageIcon className="w-8 h-8 opacity-40" />
                </div>
              )}

              <button
                onClick={() => logoInputRef.current?.click()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-lg border border-slate-700"
              >
                {school.logoUrl ? 'Ganti Logo' : 'Upload Logo'}
              </button>
            </div>
          </div>

          {/* Tanda Tangan Kepala Sekolah */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Tanda Tangan Kepsek</h3>
            <div className="flex flex-col items-center justify-center p-4 bg-slate-950 border border-dashed border-slate-700 rounded-xl">
              {school.signatureUrl ? (
                <div className="relative group w-28 h-14 flex items-center justify-center mb-2 bg-white/5 rounded p-1">
                  <img src={school.signatureUrl} alt="TTD" className="max-w-full max-h-full object-contain filter invert" />
                  <button
                    onClick={() => onUpdateSchool({ ...school, signatureUrl: '' })}
                    className="absolute top-0 right-0 p-1 bg-rose-600 rounded-full text-white opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-20 h-10 rounded bg-slate-800 flex items-center justify-center mb-2 text-slate-500">
                  <span className="text-[10px] font-mono">TTD Digital</span>
                </div>
              )}

              <button
                onClick={() => signatureInputRef.current?.click()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-lg border border-slate-700"
              >
                {school.signatureUrl ? 'Ganti TTD' : 'Upload TTD'}
              </button>
            </div>
          </div>

          {/* Stempel Sekolah */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Stempel Resmi Sekolah</h3>
            <div className="flex flex-col items-center justify-center p-4 bg-slate-950 border border-dashed border-slate-700 rounded-xl">
              {school.stampUrl ? (
                <div className="relative group w-20 h-20 flex items-center justify-center mb-2">
                  <img src={school.stampUrl} alt="Stempel" className="max-w-full max-h-full object-contain" />
                  <button
                    onClick={() => onUpdateSchool({ ...school, stampUrl: '' })}
                    className="absolute top-0 right-0 p-1 bg-rose-600 rounded-full text-white opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-2 text-slate-500">
                  <Shield className="w-8 h-8 opacity-40" />
                </div>
              )}

              <button
                onClick={() => stampInputRef.current?.click()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-lg border border-slate-700"
              >
                {school.stampUrl ? 'Ganti Stempel' : 'Upload Stempel'}
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
