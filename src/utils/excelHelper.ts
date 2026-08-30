import * as XLSX from 'xlsx';
import { Student, Teacher } from '../types';

export interface ExcelImportResult {
  students: Student[];
  errors: string[];
  totalRows: number;
}

export interface TeacherExcelImportResult {
  teachers: Teacher[];
  errors: string[];
  totalRows: number;
}

export function parseStudentExcel(fileData: ArrayBuffer): ExcelImportResult {
  const workbook = XLSX.read(fileData, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  
  const rawRows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  
  const students: Student[] = [];
  const errors: string[] = [];
  
  rawRows.forEach((row, index) => {
    // Flexible header mapping (supports Indonesian & English variations)
    const findValue = (keys: string[]): string => {
      for (const key of Object.keys(row)) {
        const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const candidate of keys) {
          if (cleanKey.includes(candidate)) {
            return String(row[key] ?? '').trim();
          }
        }
      }
      return '';
    };

    const nisn = findValue(['nisn', 'nis', 'nomorinduk', 'id']);
    const name = findValue(['nama', 'namalengkap', 'fullname', 'siswa', 'student']);
    const birthPlace = findValue(['tempatlahir', 'tempat', 'pob', 'birthplace']);
    const birthDate = findValue(['tanggallahir', 'tgllahir', 'dob', 'birthdate', 'tgl']);
    const major = findValue(['jurusan', 'kompetensi', 'program', 'keahlian', 'major']);
    const className = findValue(['kelas', 'tingkat', 'rombel', 'class']);
    const address = findValue(['alamat', 'address', 'domisili', 'tempattinggal']);
    const genderRaw = findValue(['jeniskelamin', 'jk', 'gender', 'sex']).toUpperCase();
    const phone = findValue(['telepon', 'telp', 'hp', 'phone', 'whatsapp']);
    const rfidUid = findValue(['rfid', 'uid', 'kartuid', 'rfiduid', 'chip']);
    const validUntil = findValue(['berlaku', 'valid', 'expiry', 'validuntil']) || '2026-06-30';

    if (!name && !nisn) {
      return;
    }

    if (!name) {
      errors.push(`Baris ${index + 2}: Nama siswa kosong.`);
      return;
    }

    const gender: 'L' | 'P' = genderRaw.startsWith('P') || genderRaw.startsWith('W') || genderRaw.startsWith('F') ? 'P' : 'L';

    students.push({
      id: `std-import-${Date.now()}-${index}`,
      nisn: nisn || `NISN${String(index + 1).padStart(6, '0')}`,
      name: name.toUpperCase(),
      birthPlace: birthPlace || 'Jakarta',
      birthDate: birthDate || '01 Januari 2007',
      major: major || 'Umum',
      className: className || 'X',
      address: address || '-',
      gender,
      phone: phone || '-',
      rfidUid: rfidUid || `E28068${String(Date.now()).slice(-6)}${index}`,
      validUntil: validUntil || '2026-06-30',
      selectedForPrint: true
    });
  });

  return {
    students,
    errors,
    totalRows: rawRows.length
  };
}

export function parseTeacherExcel(fileData: ArrayBuffer): TeacherExcelImportResult {
  const workbook = XLSX.read(fileData, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  
  const rawRows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  
  const teachers: Teacher[] = [];
  const errors: string[] = [];
  
  rawRows.forEach((row, index) => {
    const findValue = (keys: string[]): string => {
      for (const key of Object.keys(row)) {
        const cleanKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const candidate of keys) {
          if (cleanKey.includes(candidate)) {
            return String(row[key] ?? '').trim();
          }
        }
      }
      return '';
    };

    const nip = findValue(['nip', 'nomorindukpegawai', 'idpegawai']);
    const nuptk = findValue(['nuptk', 'idguru']);
    const name = findValue(['nama', 'namalengkap', 'fullname', 'guru', 'gtk', 'pegawai']);
    const position = findValue(['jabatan', 'posisi', 'tugas', 'role', 'position']);
    const subject = findValue(['mapel', 'matapelajaran', 'bidang', 'tugasutama', 'subject']);
    const employmentStatus = findValue(['status', 'kepegawaian', 'statuskepegawaian', 'pns', 'pppk', 'gty', 'honorer']);
    const rank = findValue(['golongan', 'pangkat', 'gol', 'rank']);
    const birthPlace = findValue(['tempatlahir', 'tempat', 'pob', 'birthplace']);
    const birthDate = findValue(['tanggallahir', 'tgllahir', 'dob', 'birthdate']);
    const address = findValue(['alamat', 'address', 'domisili']);
    const genderRaw = findValue(['jeniskelamin', 'jk', 'gender', 'sex']).toUpperCase();
    const phone = findValue(['telepon', 'telp', 'hp', 'phone', 'whatsapp', 'kontak']);
    const rfidUid = findValue(['rfid', 'uid', 'kartuid', 'rfiduid', 'chip']);
    const validUntil = findValue(['berlaku', 'valid', 'expiry', 'validuntil']) || '2028-12-31';

    if (!name && !nip) {
      return;
    }

    if (!name) {
      errors.push(`Baris ${index + 2}: Nama Guru/Pegawai kosong.`);
      return;
    }

    const gender: 'L' | 'P' = genderRaw.startsWith('P') || genderRaw.startsWith('W') || genderRaw.startsWith('F') ? 'P' : 'L';

    teachers.push({
      id: `tch-import-${Date.now()}-${index}`,
      nip: nip || '-',
      nuptk: nuptk || '-',
      name: name.toUpperCase(),
      position: position || 'Guru / Tenaga Pendidik',
      subject: subject || 'Guru Mata Pelajaran',
      employmentStatus: employmentStatus || 'PNS',
      rank: rank || '-',
      birthPlace: birthPlace || 'Jakarta',
      birthDate: birthDate || '01 Januari 1980',
      address: address || '-',
      gender,
      phone: phone || '-',
      rfidUid: rfidUid || `T98012${String(Date.now()).slice(-6)}${index}`,
      validUntil: validUntil || '2028-12-31',
      selectedForPrint: true
    });
  });

  return {
    teachers,
    errors,
    totalRows: rawRows.length
  };
}

export function downloadSampleExcelTemplate() {
  const sampleData = [
    {
      'NISN': '0065849120',
      'Nama Lengkap': 'MUHAMMAD RIZKY PRATAMA',
      'Tempat Lahir': 'Jakarta',
      'Tanggal Lahir': '15 Mei 2007',
      'Jurusan': 'Rekayasa Perangkat Lunak',
      'Kelas': 'XII RPL 1',
      'Jenis Kelamin': 'L',
      'Alamat': 'Jl. Mawar No. 12, Tebet, Jakarta Selatan',
      'No Telepon': '081298765432',
      'RFID UID': 'E280689400005001A',
      'Masa Berlaku': '2026-06-30'
    },
    {
      'NISN': '0067123456',
      'Nama Lengkap': 'ANINDYA PUTRI SALSABILA',
      'Tempat Lahir': 'Bandung',
      'Tanggal Lahir': '22 Agustus 2007',
      'Jurusan': 'Teknik Komputer & Jaringan',
      'Kelas': 'XII TKJ 2',
      'Jenis Kelamin': 'P',
      'Alamat': 'Jl. Melati Blok C No. 8, Cilandak',
      'No Telepon': '081345678901',
      'RFID UID': 'E280689400005002B',
      'Masa Berlaku': '2026-06-30'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet['!cols'] = [
    { wch: 15 },
    { wch: 30 },
    { wch: 18 },
    { wch: 18 },
    { wch: 28 },
    { wch: 12 },
    { wch: 14 },
    { wch: 35 },
    { wch: 16 },
    { wch: 20 },
    { wch: 15 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data_Siswa_RFID');
  XLSX.writeFile(workbook, 'Template_Import_Data_Siswa_RFID.xlsx');
}

export function downloadSampleTeacherExcelTemplate() {
  const sampleData = [
    {
      'NIP': '19750812 200003 1 004',
      'NUPTK': '4538753655200012',
      'Nama Lengkap': 'AGUS PRASETYO, S.Kom., M.T.',
      'Jabatan': 'Kepala Program Keahlian RPL',
      'Mata Pelajaran': 'Pemrograman Web & Mobile',
      'Status Kepegawaian': 'PNS',
      'Golongan / Pangkat': 'Pembina / IV-a',
      'Tempat Lahir': 'Semarang',
      'Tanggal Lahir': '12 Agustus 1975',
      'Jenis Kelamin': 'L',
      'Alamat': 'Jl. Fatmawati Raya No. 42, Jakarta Selatan',
      'No Telepon': '081234567890',
      'RFID UID': 'T980123400000001A',
      'Masa Berlaku': '2028-12-31'
    },
    {
      'NIP': '19820419 200801 2 015',
      'NUPTK': '7829760662210043',
      'Nama Lengkap': 'DRA. SITI NURHALIZA, M.Pd.',
      'Jabatan': 'Wakil Kepala Sekolah Kurikulum',
      'Mata Pelajaran': 'Bahasa Indonesia',
      'Status Kepegawaian': 'PNS',
      'Golongan / Pangkat': 'Penata Tk.I / III-d',
      'Tempat Lahir': 'Bandung',
      'Tanggal Lahir': '19 April 1982',
      'Jenis Kelamin': 'P',
      'Alamat': 'Jl. Tebet Barat Dalam No. 18, Tebet',
      'No Telepon': '081398765432',
      'RFID UID': 'T980123400000002B',
      'Masa Berlaku': '2028-12-31'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet['!cols'] = [
    { wch: 22 },
    { wch: 20 },
    { wch: 30 },
    { wch: 28 },
    { wch: 25 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 35 },
    { wch: 16 },
    { wch: 20 },
    { wch: 15 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data_Guru_GTK_RFID');
  XLSX.writeFile(workbook, 'Template_Import_Data_Guru_RFID.xlsx');
}

export function exportStudentsToExcel(students: Student[], filename = 'Data_Siswa_Kartu_RFID.xlsx') {
  const exportRows = students.map((s, idx) => ({
    'No': idx + 1,
    'NISN': s.nisn,
    'Nama Lengkap': s.name,
    'Tempat Lahir': s.birthPlace,
    'Tanggal Lahir': s.birthDate,
    'Jurusan': s.major,
    'Kelas': s.className,
    'Jenis Kelamin': s.gender,
    'Alamat': s.address || '-',
    'No Telepon': s.phone || '-',
    'RFID UID': s.rfidUid || '-',
    'Masa Berlaku': s.validUntil,
    'Status Foto': s.photoUrl ? 'Ada Foto' : 'Belum Ada Foto'
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data_Siswa');
  XLSX.writeFile(workbook, filename);
}

export function exportTeachersToExcel(teachers: Teacher[], filename = 'Data_Guru_GTK_RFID.xlsx') {
  const exportRows = teachers.map((t, idx) => ({
    'No': idx + 1,
    'NIP': t.nip || '-',
    'NUPTK': t.nuptk || '-',
    'Nama Lengkap': t.name,
    'Jabatan': t.position,
    'Mata Pelajaran': t.subject || '-',
    'Status Kepegawaian': t.employmentStatus || '-',
    'Golongan': t.rank || '-',
    'Tempat Lahir': t.birthPlace || '-',
    'Tanggal Lahir': t.birthDate || '-',
    'Jenis Kelamin': t.gender === 'L' ? 'Laki-laki' : 'Perempuan',
    'Alamat': t.address || '-',
    'No Telepon': t.phone || '-',
    'RFID UID': t.rfidUid || '-',
    'Masa Berlaku': t.validUntil,
    'Status Foto': t.photoUrl ? 'Ada Foto' : 'Belum Ada Foto'
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data_Guru_GTK');
  XLSX.writeFile(workbook, filename);
}
