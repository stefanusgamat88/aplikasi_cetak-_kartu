import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  getDoc, 
  onSnapshot, 
  deleteDoc, 
  writeBatch,
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CardTemplate, SchoolProfile, Student, Teacher } from '../types';

// Initialize Firebase SDK
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null
    },
    operationType,
    path
  };
  console.warn('Firestore Operation Notification:', JSON.stringify(errInfo));
  return errInfo;
}

// Test Connection
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'school_profile', 'main'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Firebase client is currently in offline mode.");
    }
    return false;
  }
}

// ==================== STUDENTS SYNC ====================

export async function saveStudentToCloud(student: Student): Promise<void> {
  const path = `students/${student.id}`;
  try {
    await setDoc(doc(db, 'students', student.id), {
      ...student,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStudentFromCloud(studentId: string): Promise<void> {
  const path = `students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function bulkDeleteStudentsFromCloud(studentIds: string[]): Promise<void> {
  if (!studentIds || studentIds.length === 0) return;
  const path = 'students';
  try {
    const chunkSize = 400;
    for (let i = 0; i < studentIds.length; i += chunkSize) {
      const chunk = studentIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach(id => {
        batch.delete(doc(db, 'students', id));
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function bulkSyncStudentsToCloud(students: Student[]): Promise<void> {
  if (!students || students.length === 0) return;
  const path = 'students';
  try {
    const chunkSize = 400;
    for (let i = 0; i < students.length; i += chunkSize) {
      const chunk = students.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach(s => {
        const ref = doc(db, 'students', s.id);
        batch.set(ref, {
          ...s,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeStudentsFromCloud(onData: (students: Student[]) => void): () => void {
  const path = 'students';
  let isFirst = true;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty && isFirst) {
        isFirst = false;
        return;
      }
      isFirst = false;
      const cloudStudents: Student[] = [];
      snapshot.forEach(docSnap => {
        cloudStudents.push(docSnap.data() as Student);
      });
      onData(cloudStudents);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ==================== TEACHERS SYNC ====================

export async function saveTeacherToCloud(teacher: Teacher): Promise<void> {
  const path = `teachers/${teacher.id}`;
  try {
    await setDoc(doc(db, 'teachers', teacher.id), {
      ...teacher,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteTeacherFromCloud(teacherId: string): Promise<void> {
  const path = `teachers/${teacherId}`;
  try {
    await deleteDoc(doc(db, 'teachers', teacherId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function bulkDeleteTeachersFromCloud(teacherIds: string[]): Promise<void> {
  if (!teacherIds || teacherIds.length === 0) return;
  const path = 'teachers';
  try {
    const chunkSize = 400;
    for (let i = 0; i < teacherIds.length; i += chunkSize) {
      const chunk = teacherIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach(id => {
        batch.delete(doc(db, 'teachers', id));
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function bulkSyncTeachersToCloud(teachers: Teacher[]): Promise<void> {
  if (!teachers || teachers.length === 0) return;
  const path = 'teachers';
  try {
    const chunkSize = 400;
    for (let i = 0; i < teachers.length; i += chunkSize) {
      const chunk = teachers.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      teachers.forEach(t => {
        const ref = doc(db, 'teachers', t.id);
        batch.set(ref, {
          ...t,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeTeachersFromCloud(onData: (teachers: Teacher[]) => void): () => void {
  const path = 'teachers';
  let isFirst = true;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty && isFirst) {
        isFirst = false;
        return;
      }
      isFirst = false;
      const cloudTeachers: Teacher[] = [];
      snapshot.forEach(docSnap => {
        cloudTeachers.push(docSnap.data() as Teacher);
      });
      onData(cloudTeachers);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ==================== SCHOOL PROFILE SYNC ====================

export async function saveSchoolProfileToCloud(profile: SchoolProfile): Promise<void> {
  const path = 'school_profile/main';
  try {
    await setDoc(doc(db, 'school_profile', 'main'), {
      ...profile,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeSchoolProfileFromCloud(onData: (profile: SchoolProfile) => void): () => void {
  const path = 'school_profile/main';
  return onSnapshot(
    doc(db, 'school_profile', 'main'),
    (docSnap) => {
      if (docSnap.exists()) {
        onData(docSnap.data() as SchoolProfile);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

// ==================== TEMPLATES SYNC ====================

export async function saveTemplateToCloud(tpl: CardTemplate): Promise<void> {
  const path = `card_templates/${tpl.id}`;
  try {
    await setDoc(doc(db, 'card_templates', tpl.id), {
      ...tpl,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeTemplatesFromCloud(onData: (templates: CardTemplate[]) => void): () => void {
  const path = 'card_templates';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (!snapshot.empty) {
        const cloudTemplates: CardTemplate[] = [];
        snapshot.forEach(docSnap => {
          cloudTemplates.push(docSnap.data() as CardTemplate);
        });
        onData(cloudTemplates);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
