import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { StudentManager } from './components/StudentManager';
import { TeacherManager } from './components/TeacherManager';
import { CardVisualEditor } from './components/CardVisualEditor';
import { Card3DPreview } from './components/Card3DPreview';
import { PrintStudio } from './components/PrintStudio';
import { SchoolProfileModal } from './components/SchoolProfileModal';
import { 
  CardSubject,
  CardTemplate, 
  SchoolProfile, 
  Student, 
  Teacher 
} from './types';
import { 
  DEFAULT_SCHOOL_PROFILE, 
  DEFAULT_STUDENTS, 
  DEFAULT_TEACHERS,
  DEFAULT_STUDENT_TEMPLATE,
  DEFAULT_TEACHER_TEMPLATE,
  PRESET_TEMPLATES, 
  TEMPLATE_PORTRAIT,
  TEMPLATE_TEACHER_PORTRAIT
} from './utils/defaultData';
import { 
  subscribeStudentsFromCloud, 
  subscribeTeachersFromCloud, 
  subscribeSchoolProfileFromCloud, 
  subscribeTemplatesFromCloud,
  bulkSyncStudentsToCloud,
  bulkDeleteStudentsFromCloud,
  bulkSyncTeachersToCloud,
  bulkDeleteTeachersFromCloud,
  saveSchoolProfileToCloud,
  saveTemplateToCloud
} from './lib/firebase';
import { RotateCcw, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<'students' | 'teachers' | 'editor' | 'preview3d' | 'print' | 'school'>('students');
  const [selectedSubjectForPreview, setSelectedSubjectForPreview] = useState<CardSubject | null>(null);
  const [previewTargetType, setPreviewTargetType] = useState<'student' | 'teacher'>('student');
  const [editorTargetType, setEditorTargetType] = useState<'student' | 'teacher'>('student');
  const [isAdminMode, setIsAdminMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('rfid_is_admin');
    return saved !== null ? JSON.parse(saved) : true;
  });

  // Students Data State
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem('rfid_students_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_STUDENTS;
  });

  // Teachers Data State
  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    try {
      const saved = localStorage.getItem('rfid_teachers_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_TEACHERS;
  });

  // Active Student Template State (Completely decoupled from Teacher template)
  const [studentTemplate, setStudentTemplate] = useState<CardTemplate>(() => {
    try {
      const saved = localStorage.getItem('rfid_active_student_template') || localStorage.getItem('rfid_active_template');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.targetType === 'student' || !parsed.targetType) {
          const photoEl = parsed.elementsFront?.find((e: any) => e.type === 'photo');
          if (photoEl && (photoEl.height > 28 || photoEl.y - photoEl.height / 2 < 20 || parsed.id === 'template-portrait-modern')) {
            const preset = PRESET_TEMPLATES.find(p => p.id === parsed.id && p.targetType !== 'teacher');
            if (preset) return preset;
          }
          return { ...parsed, targetType: 'student' };
        }
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_STUDENT_TEMPLATE;
  });

  // Active Teacher Template State (Completely decoupled from Student template)
  const [teacherTemplate, setTeacherTemplate] = useState<CardTemplate>(() => {
    try {
      const saved = localStorage.getItem('rfid_active_teacher_template');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.targetType === 'teacher') {
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_TEACHER_TEMPLATE;
  });

  // School Profile State
  const [school, setSchool] = useState<SchoolProfile>(() => {
    try {
      const saved = localStorage.getItem('rfid_school_profile');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_SCHOOL_PROFILE;
  });

  // Saved Templates list
  const [savedTemplates, setSavedTemplates] = useState<CardTemplate[]>(() => {
    try {
      const saved = localStorage.getItem('rfid_saved_templates');
      if (saved) {
        const parsed: CardTemplate[] = JSON.parse(saved);
        return parsed.map(t => {
          const fresh = PRESET_TEMPLATES.find(p => p.id === t.id);
          return fresh || t;
        });
      }
    } catch (e) {
      console.error(e);
    }
    return PRESET_TEMPLATES;
  });

  // Firebase Realtime Subscriptions
  useEffect(() => {
    const unsubStudents = subscribeStudentsFromCloud((cloudStudents) => {
      if (cloudStudents) {
        setStudents(cloudStudents);
        localStorage.setItem('rfid_students_data', JSON.stringify(cloudStudents));
      }
    });

    const unsubTeachers = subscribeTeachersFromCloud((cloudTeachers) => {
      if (cloudTeachers) {
        setTeachers(cloudTeachers);
        localStorage.setItem('rfid_teachers_data', JSON.stringify(cloudTeachers));
      }
    });

    const unsubSchool = subscribeSchoolProfileFromCloud((cloudSchool) => {
      if (cloudSchool) {
        setSchool(cloudSchool);
      }
    });

    const unsubTemplates = subscribeTemplatesFromCloud((cloudTemplates) => {
      if (cloudTemplates && cloudTemplates.length > 0) {
        setSavedTemplates(cloudTemplates);
      }
    });

    return () => {
      unsubStudents();
      unsubTeachers();
      unsubSchool();
      unsubTemplates();
    };
  }, []);

  // Sync to LocalStorage and Cloud
  const handleUpdateStudents = (newStudents: Student[]) => {
    // Find deleted student IDs if any
    const newIdSet = new Set(newStudents.map(s => s.id));
    const deletedIds = students.filter(s => !newIdSet.has(s.id)).map(s => s.id);
    
    setStudents(newStudents);
    localStorage.setItem('rfid_students_data', JSON.stringify(newStudents));
    
    if (deletedIds.length > 0) {
      bulkDeleteStudentsFromCloud(deletedIds);
    }
    if (newStudents.length > 0) {
      bulkSyncStudentsToCloud(newStudents);
    }
  };

  const handleUpdateTeachers = (newTeachers: Teacher[]) => {
    // Find deleted teacher IDs if any
    const newIdSet = new Set(newTeachers.map(t => t.id));
    const deletedIds = teachers.filter(t => !newIdSet.has(t.id)).map(t => t.id);

    setTeachers(newTeachers);
    localStorage.setItem('rfid_teachers_data', JSON.stringify(newTeachers));
    
    if (deletedIds.length > 0) {
      bulkDeleteTeachersFromCloud(deletedIds);
    }
    if (newTeachers.length > 0) {
      bulkSyncTeachersToCloud(newTeachers);
    }
  };

  const handleUpdateSchool = (newSchool: SchoolProfile) => {
    setSchool(newSchool);
    localStorage.setItem('rfid_school_profile', JSON.stringify(newSchool));
    saveSchoolProfileToCloud(newSchool);
  };

  const handleUpdateStudentTemplate = (newTemplate: CardTemplate) => {
    const finalized = { ...newTemplate, targetType: 'student' as const };
    setStudentTemplate(finalized);
    localStorage.setItem('rfid_active_student_template', JSON.stringify(finalized));
    saveTemplateToCloud(finalized);
  };

  const handleUpdateTeacherTemplate = (newTemplate: CardTemplate) => {
    const finalized = { ...newTemplate, targetType: 'teacher' as const };
    setTeacherTemplate(finalized);
    localStorage.setItem('rfid_active_teacher_template', JSON.stringify(finalized));
    saveTemplateToCloud(finalized);
  };

  const handleSaveTemplatePreset = (newTemplate: CardTemplate) => {
    const updated = [newTemplate, ...savedTemplates.filter(t => t.id !== newTemplate.id)];
    setSavedTemplates(updated);
    localStorage.setItem('rfid_saved_templates', JSON.stringify(updated));
    saveTemplateToCloud(newTemplate);
  };

  useEffect(() => {
    localStorage.setItem('rfid_is_admin', JSON.stringify(isAdminMode));
  }, [isAdminMode]);

  // Handlers for preview navigation
  const handleSelectStudentForPreview = (student: Student) => {
    setSelectedSubjectForPreview(student);
    setPreviewTargetType('student');
    setEditorTargetType('student');
    setActiveTab('preview3d');
  };

  const handleSelectTeacherForPreview = (teacher: Teacher) => {
    setSelectedSubjectForPreview(teacher);
    setPreviewTargetType('teacher');
    setEditorTargetType('teacher');
    setActiveTab('preview3d');
  };

  // Reset to initial demo data
  const handleResetDemoData = () => {
    if (window.confirm('Reset semua data kembali ke data contoh bawaan sistem? Data kustom Anda akan diperbarui.')) {
      handleUpdateStudents(DEFAULT_STUDENTS);
      handleUpdateTeachers(DEFAULT_TEACHERS);
      handleUpdateStudentTemplate(TEMPLATE_PORTRAIT);
      handleUpdateTeacherTemplate(TEMPLATE_TEACHER_PORTRAIT);
      handleUpdateSchool(DEFAULT_SCHOOL_PROFILE);
      setSavedTemplates(PRESET_TEMPLATES);
      localStorage.setItem('rfid_saved_templates', JSON.stringify(PRESET_TEMPLATES));
      alert('Data berhasil di-reset ke pengaturan standar dan tersinkron ke cloud.');
    }
  };

  const selectedForPrintCount = 
    students.filter(s => s.selectedForPrint).length + 
    teachers.filter(t => t.selectedForPrint).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        onTabChange={tab => setActiveTab(tab)}
        studentCount={students.length}
        teacherCount={teachers.length}
        selectedPrintCount={selectedForPrintCount}
        isAdminMode={isAdminMode}
        onToggleAdmin={() => setIsAdminMode(!isAdminMode)}
        onOpenQuickExport={() => setActiveTab('print')}
        isFirebaseSynced={true}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Tab 1: Data Siswa */}
        {activeTab === 'students' && (
          <StudentManager
            students={students}
            onUpdateStudents={handleUpdateStudents}
            onSelectStudentForPreview={handleSelectStudentForPreview}
            onNavigateToPrint={() => setActiveTab('print')}
          />
        )}

        {/* Tab 2: Data Guru & Tenaga Kependidikan */}
        {activeTab === 'teachers' && (
          <TeacherManager
            teachers={teachers}
            onUpdateTeachers={handleUpdateTeachers}
            onSelectTeacherForPreview={handleSelectTeacherForPreview}
            onNavigateToPrint={() => setActiveTab('print')}
          />
        )}

        {/* Tab 3: Editor Desain Template (Terpisah Antara Guru & Siswa) */}
        {activeTab === 'editor' && (
          <CardVisualEditor
            studentTemplate={studentTemplate}
            teacherTemplate={teacherTemplate}
            onUpdateStudentTemplate={handleUpdateStudentTemplate}
            onUpdateTeacherTemplate={handleUpdateTeacherTemplate}
            activeTargetType={editorTargetType}
            onChangeTargetType={setEditorTargetType}
            sampleStudent={
              (selectedSubjectForPreview && 'nisn' in selectedSubjectForPreview) 
                ? (selectedSubjectForPreview as Student) 
                : (students[0] || DEFAULT_STUDENTS[0])
            }
            sampleTeacher={
              (selectedSubjectForPreview && !('nisn' in selectedSubjectForPreview))
                ? (selectedSubjectForPreview as Teacher)
                : (teachers[0] || DEFAULT_TEACHERS[0])
            }
            school={school}
            savedTemplates={savedTemplates}
            onSaveTemplatePreset={handleSaveTemplatePreset}
          />
        )}

        {/* Tab 4: Preview 3D Flip Card */}
        {activeTab === 'preview3d' && (
          <Card3DPreview
            students={students}
            teachers={teachers}
            studentTemplate={studentTemplate}
            teacherTemplate={teacherTemplate}
            school={school}
            initialSubjectId={selectedSubjectForPreview?.id}
            initialTarget={previewTargetType}
          />
        )}

        {/* Tab 5: Cetak Massal (A4 / F4 / 300 DPI) */}
        {activeTab === 'print' && (
          <PrintStudio
            students={students}
            teachers={teachers}
            templates={savedTemplates}
            activeTemplate={editorTargetType === 'teacher' ? teacherTemplate : studentTemplate}
            studentTemplate={studentTemplate}
            teacherTemplate={teacherTemplate}
            school={school}
            initialTarget={previewTargetType}
          />
        )}

        {/* Tab 6: Profil Sekolah & Pengaturan */}
        {activeTab === 'school' && (
          <SchoolProfileModal
            school={school}
            onUpdateSchool={handleUpdateSchool}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-4 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-400">Kartu Siswa & Guru RFID Studio</span>
            <span>•</span>
            <span>Standar Presisi ISO/IEC 7810 ID-1 CR80 (85.6 mm × 54.0 mm)</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleResetDemoData}
              className="text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data Demo</span>
            </button>
            <span className="text-slate-600">|</span>
            <span className="text-emerald-400 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Firebase Cloud Sync & Engine 300 DPI Aktif</span>
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}
