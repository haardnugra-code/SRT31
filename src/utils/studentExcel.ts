import * as XLSX from 'xlsx';
import { AppConfig, ClassLevel, Student, StudentDatabaseLog } from '../types';

export interface ExcelImportParseResult {
  students: Student[];
  warnings: string[];
  skippedRows: number;
  detectedDorms: string[];
  detectedCaretakers: string[];
  fileName: string;
}

export interface StudentExportResult {
  fileName: string;
  count: number;
  format: 'XLSX' | 'CSV' | 'JSON';
}

const TEMPLATE_HEADERS = [
  'NISN / ID',
  'Nama Lengkap',
  'Jenjang (SD/SMP/SMA)',
  'Asrama',
  'Wali Asuh',
  'Jenis Kelamin (L/P)',
  'Tag RFID',
  'Tinggi Badan (cm)',
  'Berat Badan (kg)',
  'Ukuran Baju',
  'Ukuran Celana',
  'Tempat Lahir',
  'Tanggal Lahir (YYYY-MM-DD)',
  'Nama Orang Tua / Wali',
  'No HP Orang Tua',
  'Alamat',
  'Golongan Darah',
  'Saldo E-Money'
];

function normalizeHeaderKey(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeClassLevel(raw: unknown): ClassLevel {
  const val = String(raw || '').trim().toUpperCase();
  if (val.includes('SMA') || val.includes('MA') || val.includes('SMK') || /\b(10|11|12|X|XI|XII)\b/.test(val)) {
    return 'SMA';
  }
  if (val.includes('SMP') || val.includes('MTS') || /\b(7|8|9|VII|VIII|IX)\b/.test(val)) {
    return 'SMP';
  }
  if (val.includes('SD') || val.includes('MI') || /\b(1|2|3|4|5|6|I|II|III|IV|V|VI)\b/.test(val)) {
    return 'SD';
  }
  return 'SMP';
}

function normalizeGender(raw: unknown): 'Laki-Laki' | 'Perempuan' | undefined {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return undefined;
  if (val === 'l' || val.startsWith('laki') || val === 'pria' || val === 'putra' || val === 'male' || val === 'm') {
    return 'Laki-Laki';
  }
  if (val === 'p' || val.startsWith('perempuan') || val === 'wanita' || val === 'putri' || val === 'female' || val === 'f') {
    return 'Perempuan';
  }
  return undefined;
}

function parseOptionalNumber(raw: unknown): number | undefined {
  if (raw === null || raw === undefined || raw === '') return undefined;
  const cleaned = String(raw).replace(/[^0-9.,-]/g, '').replace(',', '.');
  if (!cleaned) return undefined;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseExcelDate(raw: unknown): string | undefined {
  if (raw === null || raw === undefined || raw === '') return undefined;

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const y = String(parsed.y).padStart(4, '0');
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const str = String(raw).trim();
  if (!str) return undefined;

  // Match DD/MM/YYYY or DD-MM-YYYY
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }

  // Match YYYY-MM-DD or YYYY/MM/DD
  const ymd = str.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (ymd) {
    return `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
  }

  return str;
}

function pickCellValue(row: Record<string, unknown>, normalizedMap: Map<string, string>, aliases: string[]): unknown {
  for (const alias of aliases) {
    const exactKey = normalizedMap.get(alias);
    if (exactKey !== undefined) {
      const v = row[exactKey];
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        return v;
      }
    }
  }
  // Fallback substring match for slightly custom headers
  for (const [normKey, origKey] of normalizedMap.entries()) {
    for (const alias of aliases) {
      if (alias.length >= 4 && normKey.includes(alias)) {
        const v = row[origKey];
        if (v !== undefined && v !== null && String(v).trim() !== '') {
          return v;
        }
      }
    }
  }
  return undefined;
}

export function downloadStudentExcelTemplate(config: AppConfig): void {
  const defaultDorm1 = config.dormList?.[0] || 'Asrama Putra A';
  const defaultDorm2 = config.dormList?.[1] || 'Asrama Putri B';
  const defaultCaretaker1 = config.waliAsuhList?.[0]?.split('|')[0]?.trim() || 'M. ARDIAN NUGRAHA, S.H';
  const defaultCaretaker2 = config.waliAsuhList?.[1]?.split('|')[0]?.trim() || defaultCaretaker1;

  const sampleRows = [
    [
      '0091234501',
      'Ahmad Fauzan Pratama',
      'SMP',
      defaultDorm1,
      defaultCaretaker1,
      'Laki-Laki',
      'RF-1001',
      158,
      47,
      'M',
      '29',
      'Palembang',
      '2012-04-15',
      'Budi Santoso',
      '081234567801',
      'Jl. Merdeka No. 12, Palembang',
      'O',
      50000
    ],
    [
      '0091234502',
      'Siti Aisyah Rahmawati',
      'SMA',
      defaultDorm2,
      defaultCaretaker2,
      'Perempuan',
      'RF-1002',
      154,
      45,
      'M',
      'M',
      'Ogan Komering Ilir',
      '2010-08-22',
      'Hasan Basri',
      '081234567802',
      'Desa Mulyaguna, Teluk Gelam',
      'A',
      75000
    ],
    [
      '0091234503',
      'Muhammad Rizky Ramadhan',
      'SD',
      defaultDorm1,
      defaultCaretaker1,
      'Laki-Laki',
      '',
      138,
      33,
      'S',
      '26',
      'Palembang',
      '2015-01-10',
      'Slamet Riyadi',
      '081234567803',
      'Jl. Veteran No. 8, Palembang',
      'B',
      25000
    ]
  ];

  const wb = XLSX.utils.book_new();

  // Sheet 1: Data_Siswa
  const dataSheet = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, ...sampleRows]);
  dataSheet['!cols'] = [
    { wch: 16 }, // NISN
    { wch: 28 }, // Nama Lengkap
    { wch: 22 }, // Jenjang
    { wch: 22 }, // Asrama
    { wch: 26 }, // Wali Asuh
    { wch: 20 }, // Jenis Kelamin
    { wch: 14 }, // Tag RFID
    { wch: 18 }, // Tinggi
    { wch: 17 }, // Berat
    { wch: 14 }, // Ukuran Baju
    { wch: 15 }, // Ukuran Celana
    { wch: 18 }, // Tempat Lahir
    { wch: 24 }, // Tanggal Lahir
    { wch: 24 }, // Nama Ortu
    { wch: 18 }, // No HP Ortu
    { wch: 32 }, // Alamat
    { wch: 16 }, // Gol Darah
    { wch: 15 }  // Saldo
  ];
  XLSX.utils.book_append_sheet(wb, dataSheet, 'Data_Siswa');

  // Sheet 2: Panduan_Pengisian
  const guideRows = [
    ['PANDUAN PENGISIAN TEMPLATE DATABASE SISWA SEKOLAH RAKYAT'],
    [''],
    ['Kolom', 'Status', 'Keterangan / Contoh Pengisian'],
    ['NISN / ID', 'Disarankan Wajib', 'Nomor Induk Siswa Nasional atau ID unik siswa. Jika dikosongkan akan dibuat otomatis oleh sistem.'],
    ['Nama Lengkap', 'WAJIB', 'Nama lengkap peserta didik. Baris tanpa nama akan dilewati saat import.'],
    ['Jenjang (SD/SMP/SMA)', 'Wajib', 'Isi salah satu: SD, SMP, atau SMA (default otomatis: SMP).'],
    ['Asrama', 'Disarankan Wajib', `Nama gedung/wisma asrama, contoh: ${defaultDorm1}. Asrama baru di Excel otomatis ditambahkan ke filter.`],
    ['Wali Asuh', 'Opsional', `Nama Wali Asuh penanggung jawab, contoh: ${defaultCaretaker1}.`],
    ['Jenis Kelamin (L/P)', 'Opsional', 'Bisa diisi L, P, Laki-Laki, atau Perempuan.'],
    ['Tag RFID', 'Opsional', 'UID kartu RFID / NFC siswa jika sudah tersedia.'],
    ['Tinggi Badan (cm) & Berat Badan (kg)', 'Opsional', 'Isi angka saja, misal 158 dan 47.'],
    ['Ukuran Baju & Ukuran Celana', 'Opsional', 'Misal S, M, L, XL, XXL atau nomor celana 28, 29, 30.'],
    ['Tanggal Lahir (YYYY-MM-DD)', 'Opsional', 'Format YYYY-MM-DD atau format tanggal Excel standar (misal 2012-04-15).'],
    ['Saldo E-Money', 'Opsional', 'Saldo awal kartu siswa dalam angka tanpa Rp/titik (misal 50000).'],
    [''],
    ['CARA UPLOAD KE APLIKASI:'],
    ['1. Hapus 3 baris contoh di sheet "Data_Siswa" lalu isi dengan data siswa sebenarnya.'],
    ['2. Simpan file dalam format .xlsx atau .csv.'],
    ['3. Buka menu Data Siswa & Profil -> klik "Import Excel (Database Baru)".'],
    ['4. Upload file ini, maka sistem otomatis menjadikannya database siswa baru secara langsung.']
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 34 }, { wch: 18 }, { wch: 82 }];
  XLSX.utils.book_append_sheet(wb, guideSheet, 'Panduan_Pengisian');

  XLSX.writeFile(wb, 'Template_Database_Siswa_Sekolah_Rakyat.xlsx');
}

function buildExportTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}_${hh}${mm}`;
}

function buildStudentRows(students: Student[]): (string | number)[][] {
  return students.map((s) => [
    s.id || '',
    s.name || '',
    s.class || 'SMP',
    s.dorm || '',
    s.caretaker || '',
    s.gender || '',
    s.rfidTag || '',
    s.height ?? '',
    s.weight ?? '',
    s.shirtSize || '',
    s.pantsSize || '',
    s.birthPlace || '',
    s.birthDate || '',
    s.parentName || '',
    s.parentPhone || '',
    s.address || '',
    s.bloodType || '',
    s.balance ?? ''
  ]);
}

export function exportCurrentStudentsToExcel(
  students: Student[],
  scopeLabel?: string
): StudentExportResult {
  const rows = buildStudentRows(students);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, ...rows]);
  ws['!cols'] = [
    { wch: 16 },
    { wch: 28 },
    { wch: 18 },
    { wch: 22 },
    { wch: 26 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 15 },
    { wch: 18 },
    { wch: 18 },
    { wch: 24 },
    { wch: 18 },
    { wch: 32 },
    { wch: 14 },
    { wch: 14 }
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Data_Siswa');

  // Sheet 2: Ringkasan_Database
  const sdCount = students.filter((s) => s.class === 'SD').length;
  const smpCount = students.filter((s) => s.class === 'SMP').length;
  const smaCount = students.filter((s) => s.class === 'SMA').length;
  const uniqueDorms = Array.from(new Set(students.map((s) => s.dorm).filter(Boolean)));
  const summaryRows = [
    ['RINGKASAN EKSPOR DATABASE SISWA'],
    [''],
    ['Waktu Ekspor', new Date().toLocaleString('id-ID')],
    ['Cakupan Data', scopeLabel || 'Seluruh Database Siswa'],
    ['Total Siswa', students.length],
    ['Jenjang SD', sdCount],
    ['Jenjang SMP', smpCount],
    ['Jenjang SMA', smaCount],
    ['Jumlah Unit Asrama', uniqueDorms.length],
    ['Daftar Asrama', uniqueDorms.join(', ') || '-']
  ];
  const summaryWs = XLSX.utils.aoa_to_sheet(summaryRows);
  summaryWs['!cols'] = [{ wch: 24 }, { wch: 52 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Ringkasan_Database');

  const suffix = scopeLabel ? `_${scopeLabel.replace(/[^a-zA-Z0-9]+/g, '_')}` : '';
  const fileName = `Database_Siswa${suffix}_${buildExportTimestamp()}.xlsx`;
  XLSX.writeFile(wb, fileName);

  return { fileName, count: students.length, format: 'XLSX' };
}

export function exportStudentsToCSV(
  students: Student[],
  scopeLabel?: string
): StudentExportResult {
  const rows = buildStudentRows(students);
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    TEMPLATE_HEADERS.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(','))
  ].join('\r\n');

  const suffix = scopeLabel ? `_${scopeLabel.replace(/[^a-zA-Z0-9]+/g, '_')}` : '';
  const fileName = `Database_Siswa${suffix}_${buildExportTimestamp()}.csv`;
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { fileName, count: students.length, format: 'CSV' };
}

export function exportStudentsToJSON(
  students: Student[],
  config: AppConfig,
  scopeLabel?: string
): StudentExportResult {
  const payload = {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    scope: scopeLabel || 'Seluruh Database Siswa',
    institution: config.kopKanan?.split('\n')[0] || 'Sekolah Rakyat',
    semester: config.semester || '',
    academicYear: config.academicYear || '',
    totalStudents: students.length,
    students
  };

  const suffix = scopeLabel ? `_${scopeLabel.replace(/[^a-zA-Z0-9]+/g, '_')}` : '';
  const fileName = `Database_Siswa${suffix}_${buildExportTimestamp()}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { fileName, count: students.length, format: 'JSON' };
}

export function exportStudentLogsToExcel(logs: StudentDatabaseLog[]): StudentExportResult {
  const headers = [
    'Waktu',
    'Aksi',
    'Judul Aktivitas',
    'Detail',
    'Jumlah Siswa',
    'Format / Media',
    'Nama File',
    'Petugas',
    'Status'
  ];
  const rows = logs.map((l) => [
    new Date(l.timestamp).toLocaleString('id-ID'),
    l.action,
    l.title,
    l.details,
    l.studentCount,
    l.format || '-',
    l.fileName || '-',
    l.actor || '-',
    l.status.toUpperCase()
  ]);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 22 },
    { wch: 16 },
    { wch: 28 },
    { wch: 48 },
    { wch: 14 },
    { wch: 16 },
    { wch: 36 },
    { wch: 24 },
    { wch: 12 }
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Log_Database_Siswa');

  const fileName = `Log_Database_Siswa_${buildExportTimestamp()}.xlsx`;
  XLSX.writeFile(wb, fileName);

  return { fileName, count: logs.length, format: 'XLSX' };
}

export async function parseStudentsFromExcelFile(
  file: File,
  config: AppConfig
): Promise<ExcelImportParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });

  if (!workbook.SheetNames.length) {
    throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
  }

  // Prefer sheet named Data_Siswa or Siswa if present, otherwise first sheet
  const preferredSheetName =
    workbook.SheetNames.find((name) => /data.?siswa|siswa|murid|student/i.test(name)) ||
    workbook.SheetNames[0];

  const worksheet = workbook.Sheets[preferredSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: ''
  });

  if (rawRows.length === 0) {
    throw new Error('Sheet Excel kosong. Pastikan data siswa dimulai tepat di bawah baris judul kolom.');
  }

  const defaultDorm = config.dormList?.[0] || 'Asrama Terpadu';
  const defaultCaretaker = config.waliAsuhList?.[0]?.split('|')[0]?.trim() || 'Wali Asuh';
  const nowIso = new Date().toISOString();

  const parsedStudents: Student[] = [];
  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const detectedDormsSet = new Set<string>();
  const detectedCaretakersSet = new Set<string>();
  let skippedRows = 0;

  rawRows.forEach((row, index) => {
    const rowNumber = index + 2; // 1-based + header row
    const normalizedMap = new Map<string, string>();
    Object.keys(row).forEach((key) => {
      normalizedMap.set(normalizeHeaderKey(key), key);
    });

    const rawName = pickCellValue(row, normalizedMap, [
      'nama lengkap',
      'nama siswa',
      'nama murid',
      'nama',
      'student name',
      'full name',
      'name'
    ]);

    const name = rawName ? String(rawName).trim() : '';
    if (!name) {
      skippedRows++;
      return;
    }

    const rawId = pickCellValue(row, normalizedMap, [
      'nisn id',
      'nisn',
      'no induk',
      'nomor induk',
      'nis',
      'id siswa',
      'id',
      'student id'
    ]);

    let id = rawId ? String(rawId).trim().replace(/\.0$/, '') : '';
    if (!id) {
      id = `SR${Date.now().toString().slice(-6)}${String(index + 1).padStart(3, '0')}`;
      warnings.push(`Baris ${rowNumber} (${name}): NISN kosong, ID dibuat otomatis (${id}).`);
    }

    if (seenIds.has(id.toLowerCase())) {
      const uniqueId = `${id}-${index + 1}`;
      warnings.push(`Baris ${rowNumber} (${name}): NISN duplikat "${id}", disesuaikan menjadi "${uniqueId}".`);
      id = uniqueId;
    }
    seenIds.add(id.toLowerCase());

    const rawClass = pickCellValue(row, normalizedMap, [
      'jenjang',
      'kelas',
      'tingkat',
      'class',
      'level',
      'grade'
    ]);
    const studentClass = normalizeClassLevel(rawClass);

    const rawDorm = pickCellValue(row, normalizedMap, [
      'asrama',
      'gedung asrama',
      'gedung',
      'wisma',
      'kamar',
      'dorm',
      'dormitory'
    ]);
    const dorm = rawDorm ? String(rawDorm).trim() : defaultDorm;
    if (dorm) detectedDormsSet.add(dorm);

    const rawCaretaker = pickCellValue(row, normalizedMap, [
      'wali asuh',
      'pengasuh',
      'pembina',
      'pendamping',
      'caretaker'
    ]);
    const caretaker = rawCaretaker ? String(rawCaretaker).trim() : defaultCaretaker;
    if (caretaker) detectedCaretakersSet.add(caretaker);

    const rawGender = pickCellValue(row, normalizedMap, [
      'jenis kelamin',
      'kelamin',
      'jk',
      'l p',
      'gender',
      'sex'
    ]);
    const gender = normalizeGender(rawGender);

    const rawRfid = pickCellValue(row, normalizedMap, [
      'tag rfid',
      'rfid',
      'rfid tag',
      'nfc',
      'kartu'
    ]);
    const rfidTag = rawRfid ? String(rawRfid).trim() : undefined;

    const height = parseOptionalNumber(
      pickCellValue(row, normalizedMap, ['tinggi badan', 'tinggi', 'tb', 'height'])
    );
    const weight = parseOptionalNumber(
      pickCellValue(row, normalizedMap, ['berat badan', 'berat', 'bb', 'weight'])
    );
    const balance = parseOptionalNumber(
      pickCellValue(row, normalizedMap, ['saldo e money', 'saldo', 'balance', 'emoney'])
    );

    const rawShirt = pickCellValue(row, normalizedMap, ['ukuran baju', 'baju', 'shirt size', 'seragam']);
    const rawPants = pickCellValue(row, normalizedMap, ['ukuran celana', 'celana', 'pants size']);
    const rawBirthPlace = pickCellValue(row, normalizedMap, ['tempat lahir', 'birth place']);
    const rawBirthDate = pickCellValue(row, normalizedMap, ['tanggal lahir', 'tgl lahir', 'birth date', 'dob']);
    const rawParentName = pickCellValue(row, normalizedMap, [
      'nama orang tua wali',
      'nama orang tua',
      'orang tua',
      'wali murid',
      'parent name'
    ]);
    const rawParentPhone = pickCellValue(row, normalizedMap, [
      'no hp orang tua',
      'hp orang tua',
      'no hp',
      'telepon',
      'whatsapp',
      'wa ortu',
      'parent phone'
    ]);
    const rawAddress = pickCellValue(row, normalizedMap, ['alamat', 'address', 'domisili']);
    const rawBlood = pickCellValue(row, normalizedMap, ['golongan darah', 'gol darah', 'blood type']);

    const student: Student = {
      id,
      name,
      class: studentClass,
      dorm,
      caretaker,
      gender,
      rfidTag,
      height,
      weight,
      shirtSize: rawShirt ? String(rawShirt).trim() : undefined,
      pantsSize: rawPants ? String(rawPants).trim() : undefined,
      birthPlace: rawBirthPlace ? String(rawBirthPlace).trim() : undefined,
      birthDate: parseExcelDate(rawBirthDate),
      parentName: rawParentName ? String(rawParentName).trim() : undefined,
      parentPhone: rawParentPhone ? String(rawParentPhone).trim() : undefined,
      address: rawAddress ? String(rawAddress).trim() : undefined,
      bloodType: rawBlood ? String(rawBlood).trim().toUpperCase() : undefined,
      balance,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    parsedStudents.push(student);
  });

  if (parsedStudents.length === 0) {
    throw new Error(
      'Tidak ada baris siswa valid ditemukan. Pastikan kolom "Nama Lengkap" terisi pada file Excel Anda.'
    );
  }

  return {
    students: parsedStudents,
    warnings,
    skippedRows,
    detectedDorms: Array.from(detectedDormsSet),
    detectedCaretakers: Array.from(detectedCaretakersSet),
    fileName: file.name
  };
}
