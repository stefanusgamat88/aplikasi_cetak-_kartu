import JSZip from 'jszip';
import { CardSubject, Student, Teacher, ZipPhotoMatch } from '../types';

export interface ZipProcessResult {
  matches: ZipPhotoMatch[];
  matchedCount: number;
  unmatchedCount: number;
  totalImages: number;
}

function cleanString(str: string): string {
  return str
    .toLowerCase()
    .replace(/\.[^/.]+$/, '') // remove extension
    .replace(/[^a-z0-9]/g, ''); // alphanumeric only
}

export async function processZipPhotos(
  zipFile: File,
  subjects: (Student | Teacher | CardSubject)[]
): Promise<ZipProcessResult> {
  const zip = new JSZip();
  const loadedZip = await zip.loadAsync(zipFile);
  
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];
  const matches: ZipPhotoMatch[] = [];

  // Iterate over files in zip
  const fileEntries: { name: string; file: JSZip.JSZipObject }[] = [];
  loadedZip.forEach((relativePath, zipEntry) => {
    if (!zipEntry.dir) {
      const lower = relativePath.toLowerCase();
      if (imageExtensions.some(ext => lower.endsWith(ext))) {
        fileEntries.push({ name: relativePath, file: zipEntry });
      }
    }
  });

  for (const entry of fileEntries) {
    const blob = await entry.file.async('blob');
    const blobUrl = URL.createObjectURL(blob);
    
    // Extract base filename without path and extension
    const baseName = entry.name.split('/').pop() || entry.name;
    const cleanBase = cleanString(baseName);
    
    let matchedStudentId: string | null = null;
    let matchScore = 0;
    let matchReason = 'Tidak Cocok';

    // 1. Try exact NISN / NIP / NUPTK match
    for (const item of subjects) {
      const student = item as Student;
      const teacher = item as Teacher;

      const cleanNisn = student.nisn ? cleanString(student.nisn) : '';
      const cleanNip = teacher.nip ? cleanString(teacher.nip) : '';
      const cleanNuptk = teacher.nuptk ? cleanString(teacher.nuptk) : '';

      if (cleanNisn && cleanBase === cleanNisn) {
        matchedStudentId = item.id;
        matchScore = 100;
        matchReason = `Cocok NISN: ${student.nisn}`;
        break;
      }
      if (cleanNip && cleanBase === cleanNip) {
        matchedStudentId = item.id;
        matchScore = 100;
        matchReason = `Cocok NIP: ${teacher.nip}`;
        break;
      }
      if (cleanNuptk && cleanBase === cleanNuptk) {
        matchedStudentId = item.id;
        matchScore = 100;
        matchReason = `Cocok NUPTK: ${teacher.nuptk}`;
        break;
      }
    }

    // 2. Try exact Name match if not matched
    if (!matchedStudentId) {
      for (const item of subjects) {
        const cleanName = cleanString(item.name);
        if (cleanName && cleanBase === cleanName) {
          matchedStudentId = item.id;
          matchScore = 95;
          matchReason = `Cocok Nama Lengkap: ${item.name}`;
          break;
        }
      }
    }

    // 3. Try ID/Name included in filename
    if (!matchedStudentId) {
      for (const item of subjects) {
        const student = item as Student;
        const teacher = item as Teacher;
        const cleanNisn = student.nisn ? cleanString(student.nisn) : '';
        const cleanNip = teacher.nip ? cleanString(teacher.nip) : '';
        const cleanName = cleanString(item.name);
        
        if (cleanNisn && cleanNisn.length >= 6 && cleanBase.includes(cleanNisn)) {
          matchedStudentId = item.id;
          matchScore = 85;
          matchReason = `Mengandung NISN: ${student.nisn}`;
          break;
        }

        if (cleanNip && cleanNip.length >= 6 && cleanBase.includes(cleanNip)) {
          matchedStudentId = item.id;
          matchScore = 85;
          matchReason = `Mengandung NIP: ${teacher.nip}`;
          break;
        }
        
        if (cleanName.length > 5 && cleanBase.includes(cleanName)) {
          matchedStudentId = item.id;
          matchScore = 80;
          matchReason = `Mengandung Nama: ${item.name}`;
          break;
        }
      }
    }

    // 4. Try first word + second word of name
    if (!matchedStudentId) {
      for (const item of subjects) {
        // Strip titles like 'Drs.', 'S.Kom', 'M.Pd', etc.
        const cleanWords = item.name
          .replace(/^(drs\.|dra\.|dr\.|prof\.|h\.|hj\.)/i, '')
          .toLowerCase()
          .split(/[\s,.]+/)
          .filter(w => w.length > 2);

        if (cleanWords.length >= 2) {
          const combined = cleanWords[0] + cleanWords[1];
          if (cleanBase.includes(combined)) {
            matchedStudentId = item.id;
            matchScore = 70;
            matchReason = `Cocok Sebagian Nama (${cleanWords[0]} ${cleanWords[1]})`;
            break;
          }
        }
      }
    }

    matches.push({
      filename: baseName,
      blobUrl,
      matchedStudentId,
      matchScore,
      matchReason
    });
  }

  const matchedCount = matches.filter(m => m.matchedStudentId !== null).length;
  const unmatchedCount = matches.length - matchedCount;

  return {
    matches,
    matchedCount,
    unmatchedCount,
    totalImages: matches.length
  };
}
