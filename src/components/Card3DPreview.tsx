import React, { useState, useEffect, useRef } from 'react';
import { 
  RotateCw, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Eye, 
  CreditCard, 
  Sparkles, 
  QrCode, 
  Radio, 
  CheckCircle2,
  Share2,
  GraduationCap,
  Users
} from 'lucide-react';
import { CardSubject, CardTemplate, SchoolProfile, Student, Teacher } from '../types';
import { exportCardAsPng, renderCardToCanvas } from '../utils/cardRenderer';

interface Card3DPreviewProps {
  students: Student[];
  teachers?: Teacher[];
  studentTemplate?: CardTemplate;
  teacherTemplate?: CardTemplate;
  template?: CardTemplate;
  school: SchoolProfile;
  initialSubjectId?: string;
  initialTarget?: 'student' | 'teacher';
}

export const Card3DPreview: React.FC<Card3DPreviewProps> = ({
  students,
  teachers = [],
  studentTemplate,
  teacherTemplate,
  template,
  school,
  initialSubjectId,
  initialTarget = 'student'
}) => {
  const [targetType, setTargetType] = useState<'student' | 'teacher'>(initialTarget);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const activeTemplate = targetType === 'teacher'
    ? (teacherTemplate || template!)
    : (studentTemplate || template!);

  const frontCanvasRef = useRef<HTMLCanvasElement>(null);
  const backCanvasRef = useRef<HTMLCanvasElement>(null);

  const currentList: CardSubject[] = (targetType === 'teacher' ? teachers : students) as CardSubject[];

  // Set initial subject if provided
  useEffect(() => {
    if (initialSubjectId) {
      const studentIdx = students.findIndex(s => s.id === initialSubjectId);
      if (studentIdx !== -1) {
        setTargetType('student');
        setSelectedIndex(studentIdx);
        return;
      }
      const teacherIdx = teachers.findIndex(t => t.id === initialSubjectId);
      if (teacherIdx !== -1) {
        setTargetType('teacher');
        setSelectedIndex(teacherIdx);
      }
    }
  }, [initialSubjectId, students, teachers]);

  const currentSubject = currentList[selectedIndex] || currentList[0];

  // Re-render both front and back canvas when current subject or template changes
  useEffect(() => {
    if (frontCanvasRef.current && currentSubject) {
      renderCardToCanvas(frontCanvasRef.current, activeTemplate, currentSubject, school, 'front', 300);
    }
    if (backCanvasRef.current && currentSubject) {
      renderCardToCanvas(backCanvasRef.current, activeTemplate, currentSubject, school, 'back', 300);
    }
  }, [currentSubject, activeTemplate, school, targetType]);

  const handlePrev = () => {
    setSelectedIndex(prev => (prev > 0 ? prev - 1 : currentList.length - 1));
  };

  const handleNext = () => {
    setSelectedIndex(prev => (prev < currentList.length - 1 ? prev + 1 : 0));
  };

  const handleDownloadSinglePng = async (side: 'front' | 'back') => {
    if (!currentSubject) return;
    setIsDownloading(true);
    try {
      const dataUrl = await exportCardAsPng(activeTemplate, currentSubject, school, side, 300);
      const link = document.createElement('a');
      link.href = dataUrl;
      const idCode = 'nisn' in currentSubject ? (currentSubject as Student).nisn : ((currentSubject as Teacher).nip || currentSubject.id);
      link.download = `Kartu_RFID_${idCode}_${currentSubject.name.replace(/\s+/g, '_')}_${side}.png`;
      link.click();
    } finally {
      setIsDownloading(false);
    }
  };

  const isPortrait = activeTemplate.orientation === 'portrait';
  const cardWidth = isPortrait ? 300 : 476;
  const cardHeight = isPortrait ? 476 : 300;

  return (
    <div className="space-y-6">
      
      {/* Top Header & Subject Navigator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-4">
        
        {/* Target Switcher & Selector */}
        <div className="flex flex-wrap items-center gap-3">
          
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => {
                setTargetType('student');
                setSelectedIndex(0);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                targetType === 'student'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Siswa ({students.length})</span>
            </button>
            <button
              onClick={() => {
                setTargetType('teacher');
                setSelectedIndex(0);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                targetType === 'teacher'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Guru / GTK ({teachers.length})</span>
            </button>
          </div>

          <div>
            <select
              value={currentSubject?.id || ''}
              onChange={e => {
                const idx = currentList.findIndex(s => s.id === e.target.value);
                if (idx !== -1) setSelectedIndex(idx);
              }}
              className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white font-semibold focus:outline-none focus:border-indigo-500"
            >
              {currentList.map((subject, idx) => (
                <option key={subject.id} value={subject.id}>
                  {idx + 1}. {subject.name} - {'nisn' in subject ? `NISN: ${(subject as Student).nisn}` : `NIP: ${(subject as Teacher).nip || '-'}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Carousel & Flip controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-all"
            title="Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs text-slate-400 font-bold px-2">
            {selectedIndex + 1} / {currentList.length}
          </span>
          <button
            onClick={handleNext}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-all"
            title="Selanjutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            id="btn-flip-card-3d"
            onClick={() => setIsFlipped(!isFlipped)}
            className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-bold rounded-xl transition-all ml-2"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Putar Kartu (Bolak-Balik)</span>
          </button>
        </div>

      </div>

      {/* Main 3D Stage */}
      <div className="bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-12 shadow-2xl flex flex-col items-center justify-center min-h-[520px] relative overflow-hidden">
        
        {/* Glow ambient background effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* RFID Signal Antenna Indicator */}
        <div className="absolute top-6 left-6 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-[11px] text-sky-400 font-mono font-semibold">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>RFID 13.56 MHz (ISO 14443A)</span>
        </div>

        <div className="absolute top-6 right-6 text-xs text-slate-500 flex items-center gap-1.5 font-medium">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Klik kartu untuk membalik posisi</span>
        </div>

        {/* 3D Flippable Card Object */}
        <div
          onClick={() => setIsFlipped(!isFlipped)}
          className="cursor-pointer transition-transform duration-700 ease-out hover:scale-105 select-none"
          style={{
            perspective: '1200px',
            width: `${cardWidth}px`,
            height: `${cardHeight}px`
          }}
        >
          <div
            className="w-full h-full relative transition-transform duration-700"
            style={{
              transformStyle: 'preserve-3d',
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
            }}
          >
            {/* FRONT FACE */}
            <div
              className="absolute inset-0 rounded-2xl overflow-hidden shadow-2xl border border-slate-700/60 bg-slate-950"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden'
              }}
            >
              <canvas
                ref={frontCanvasRef}
                className="w-full h-full object-cover"
              />
              {/* Glossy PVC reflection overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/15 pointer-events-none"></div>
            </div>

            {/* BACK FACE */}
            <div
              className="absolute inset-0 rounded-2xl overflow-hidden shadow-2xl border border-slate-700/60 bg-slate-950"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)'
              }}
            >
              <canvas
                ref={backCanvasRef}
                className="w-full h-full object-cover"
              />
              {/* Glossy PVC reflection overlay */}
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/15 pointer-events-none"></div>
            </div>

          </div>
        </div>

        {/* Action Controls below Card */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 z-10">
          <button
            onClick={() => handleDownloadSinglePng('front')}
            disabled={isDownloading}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold rounded-xl transition-all shadow-md"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>Download PNG (Muka Depan)</span>
          </button>

          <button
            onClick={() => handleDownloadSinglePng('back')}
            disabled={isDownloading}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold rounded-xl transition-all shadow-md"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            <span>Download PNG (Muka Belakang)</span>
          </button>
        </div>

      </div>

    </div>
  );
};
