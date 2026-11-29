import * as XLSX from 'xlsx';
import {
  Student,
  Leave,
  MedicalRecord,
  ShiftPeriodId,
  ShiftOfficerEntry,
  ShiftDormAttendanceRow,
  ShiftHandoverReport,
  SpecialChronologyCase,
  AppConfig
} from '../types';

export const SHIFT_HANDOVER_STORAGE_KEY = 'sr_shift_handover_reports_json';
export const SHIFT_REPORT_CASE_CATEGORY = 'Laporan Shift Resmi';

export interface OfficialShiftDefinition {
  id: ShiftPeriodId;
  shortName: string;
  label: string;
  timeRange: string;
  displayRange: string;
  startHour: number;
  endHour: number;
  isOvernight: boolean;
}

export const OFFICIAL_SHIFTS: OfficialShiftDefinition[] = [
  {
    id: 'pagi',
    shortName: 'Shift Pagi',
    label: 'Shift Pagi (07:00-15:00)',
    timeRange: '07:00-15:00',
    displayRange: '07:00 - 15:00 WIB',
    startHour: 7,
    endHour: 15,
    isOvernight: false
  },
  {
    id: 'sore',
    shortName: 'Shift Sore',
    label: 'Shift Sore (15:00-23:00)',
    timeRange: '15:00-23:00',
    displayRange: '15:00 - 23:00 WIB',
    startHour: 15,
    endHour: 23,
    isOvernight: false
  },
  {
    id: 'malam',
    shortName: 'Shift Malam',
    label: 'Shift Malam (23:00-07:00)',
    timeRange: '23:00-07:00',
    displayRange: '23:00 - 07:00 WIB',
    startHour: 23,
    endHour: 7,
    isOvernight: true
  }
];

export interface OfficialDormTemplate {
  key: string;
  label: string;
  aliases: string[];
}

export const OFFICIAL_SHIFT_DORMS: OfficialDormTemplate[] = [
  {
    key: 'PATTIMURA',
    label: 'PATTIMURA',
    aliases: ['pattimura', 'asrama pattimura', 'wisma pattimura', 'kapiten pattimura']
  },
  {
    key: 'KH. DEWANTARA',
    label: 'KH. DEWANTARA',
    aliases: ['dewantara', 'kh dewantara', 'kh. dewantara', 'ki hajar dewantara', 'asrama dewantara', 'asrama kh dewantara']
  },
  {
    key: 'TEUKU UMAR',
    label: 'TEUKU UMAR',
    aliases: ['teuku umar', 'asrama teuku umar', 'umar', 'wisma teuku umar']
  },
  {
    key: 'R.A. KARTINI',
    label: 'R.A. KARTINI',
    aliases: ['kartini', 'ra kartini', 'r.a. kartini', 'asrama kartini', 'asrama ra kartini', 'asrama r.a. kartini']
  },
  {
    key: 'DEWI SARTIKA',
    label: 'DEWI SARTIKA',
    aliases: ['sartika', 'dewi sartika', 'asrama dewi sartika', 'asrama sartika']
  },
  {
    key: 'CUT NYAK DIEN',
    label: 'CUT NYAK DIEN',
    aliases: ['cut nyak dien', 'cut nyak din', 'nyak dien', 'asrama cut nyak dien', 'dien']
  }
];

export function getShiftDefinition(shiftId: ShiftPeriodId): OfficialShiftDefinition {
  return OFFICIAL_SHIFTS.find((s) => s.id === shiftId) || OFFICIAL_SHIFTS[0];
}

export function detectCurrentShiftId(now: Date = new Date()): ShiftPeriodId {
  const hour = now.getHours();
  if (hour >= 7 && hour < 15) return 'pagi';
  if (hour >= 15 && hour < 23) return 'sore';
  return 'malam';
}

export function getLocalTodayISO(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToISO(isoDate: string, days: number): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalTodayISO(dt);
}

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function formatShiftDaySlashDate(isoDate: string): { dayName: string; slashDate: string } {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return { dayName: '-', slashDate: isoDate || '-' };
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayName = INDONESIAN_DAYS[dt.getDay()] || '-';
  const slashDate = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  return { dayName, slashDate };
}

export function matchDormTemplateKey(rawDorm?: string): string | null {
  if (!rawDorm) return null;
  const normalized = rawDorm.trim().toLowerCase().replace(/\s+/g, ' ');
  for (const dorm of OFFICIAL_SHIFT_DORMS) {
    if (
      normalized === dorm.key.toLowerCase() ||
      dorm.aliases.some((alias) => normalized.includes(alias))
    ) {
      return dorm.key;
    }
  }
  return null;
}

export function createEmptyOfficers(defaultFirstOfficer = ''): ShiftOfficerEntry[] {
  return [1, 2, 3, 4, 5].map((slot) => ({
    slot,
    name: slot === 1 ? defaultFirstOfficer : '',
    signatureDataUrl: '',
    signedAt: ''
  }));
}

export function createEmptyDormRows(): ShiftDormAttendanceRow[] {
  return OFFICIAL_SHIFT_DORMS.map((dorm) => ({
    dormKey: dorm.key,
    dormLabel: dorm.label,
    lk: 0,
    pr: 0,
    kbm: 0,
    sakitAsrama: 0,
    sakitUks: 0,
    izinPulang: 0,
    minggat: 0,
    lainnyaCount: 0,
    lainnyaNote: ''
  }));
}

function isStudentMale(student: Student): boolean {
  const g = (student.gender || '').trim().toLowerCase();
  if (g === 'l' || g.startsWith('laki') || g === 'pria' || g === 'male' || g === 'putra') return true;
  if (g === 'p' || g.startsWith('peremp') || g === 'wanita' || g === 'female' || g === 'putri') return false;
  // Fallback based on dorm gender convention if gender field is blank
  const dormKey = matchDormTemplateKey(student.dorm);
  if (dormKey === 'PATTIMURA' || dormKey === 'KH. DEWANTARA' || dormKey === 'TEUKU UMAR') return true;
  return false;
}

export function autoCalculateDormRows(
  students: Student[],
  leaves: Leave[],
  medicalRecords: MedicalRecord[],
  targetDate: string
): ShiftDormAttendanceRow[] {
  const rowsMap = new Map<string, ShiftDormAttendanceRow>();
  OFFICIAL_SHIFT_DORMS.forEach((d) => {
    rowsMap.set(d.key, {
      dormKey: d.key,
      dormLabel: d.label,
      lk: 0,
      pr: 0,
      kbm: 0,
      sakitAsrama: 0,
      sakitUks: 0,
      izinPulang: 0,
      minggat: 0,
      lainnyaCount: 0,
      lainnyaNote: ''
    });
  });

  // Track active leave & active sick student IDs for the target date
  const activeLeaveStudentIds = new Set<string>();
  leaves.forEach((lv) => {
    if (!lv.studentId) return;
    const isActiveStatus = lv.status === 'Active';
    const inDateWindow =
      lv.leaveDate &&
      lv.returnDate &&
      targetDate >= lv.leaveDate &&
      targetDate <= lv.returnDate;
    if (isActiveStatus || inDateWindow) {
      activeLeaveStudentIds.add(String(lv.studentId).trim());
    }
  });

  const sickAsramaStudentIds = new Set<string>();
  const sickUksStudentIds = new Set<string>();
  medicalRecords.forEach((med) => {
    if (!med.studentId) return;
    const sid = String(med.studentId).trim();
    const isOngoing =
      med.status === 'Dalam Perawatan' ||
      med.status === 'Istirahat di Kamar' ||
      med.status === 'Dirujuk ke RS/Klinik';
    if (!isOngoing && med.date !== targetDate) return;
    if (med.status === 'Sembuh / Kembali Sekolah') return;

    if (med.location === 'Istirahat di Kamar' || med.status === 'Istirahat di Kamar') {
      sickAsramaStudentIds.add(sid);
    } else {
      sickUksStudentIds.add(sid);
    }
  });

  students.forEach((student) => {
    const dormKey = matchDormTemplateKey(student.dorm);
    if (!dormKey) return;
    const row = rowsMap.get(dormKey);
    if (!row) return;

    if (isStudentMale(student)) {
      row.lk += 1;
    } else {
      row.pr += 1;
    }

    const sid = String(student.id).trim();
    if (activeLeaveStudentIds.has(sid)) {
      row.izinPulang += 1;
    } else if (sickUksStudentIds.has(sid)) {
      row.sakitUks += 1;
    } else if (sickAsramaStudentIds.has(sid)) {
      row.sakitAsrama += 1;
    } else {
      row.kbm += 1;
    }
  });

  return Array.from(rowsMap.values());
}

export function calculateDormTotals(rows: ShiftDormAttendanceRow[]) {
  return rows.reduce(
    (acc, r) => ({
      lk: acc.lk + (Number(r.lk) || 0),
      pr: acc.pr + (Number(r.pr) || 0),
      kbm: acc.kbm + (Number(r.kbm) || 0),
      sakitAsrama: acc.sakitAsrama + (Number(r.sakitAsrama) || 0),
      sakitUks: acc.sakitUks + (Number(r.sakitUks) || 0),
      izinPulang: acc.izinPulang + (Number(r.izinPulang) || 0),
      minggat: acc.minggat + (Number(r.minggat) || 0),
      lainnyaCount: acc.lainnyaCount + (Number(r.lainnyaCount) || 0)
    }),
    {
      lk: 0,
      pr: 0,
      kbm: 0,
      sakitAsrama: 0,
      sakitUks: 0,
      izinPulang: 0,
      minggat: 0,
      lainnyaCount: 0
    }
  );
}

export function createNewShiftHandoverReport(params: {
  shiftId?: ShiftPeriodId;
  date?: string;
  defaultOfficerName?: string;
  config?: AppConfig;
  printBranch?: 'palembang' | 'oki';
  students?: Student[];
  leaves?: Leave[];
  medicalRecords?: MedicalRecord[];
}): ShiftHandoverReport {
  const shiftId = params.shiftId || detectCurrentShiftId();
  const def = getShiftDefinition(shiftId);
  const date = params.date || getLocalTodayISO();
  const endDate = def.isOvernight ? addDaysToISO(date, 1) : undefined;
  const nowIso = new Date().toISOString();

  const dormRows =
    params.students && params.students.length > 0
      ? autoCalculateDormRows(
          params.students,
          params.leaves || [],
          params.medicalRecords || [],
          date
        )
      : createEmptyDormRows();

  const principalTitle =
    params.printBranch === 'oki'
      ? 'Kepala SRT 01 OKI,'
      : 'Kepala SRT 31 Palembang,';

  return {
    id: `HANDOVER-${date.replace(/-/g, '')}-${shiftId.toUpperCase()}-${Date.now().toString().slice(-4)}`,
    shiftId,
    shiftLabel: def.label,
    shiftTimeRange: def.timeRange,
    date,
    endDate,
    officers: createEmptyOfficers(params.defaultOfficerName || ''),
    dormRows,
    incidents: [],
    nextShiftNotes: '',
    status: 'Draft',
    principalTitle,
    principalName: params.config?.kepalaSekolah || 'YUNI ARSI, S.Pd',
    principalNip: params.config?.kepalaSekolahNip || '197206051999032002',
    createdBy: params.defaultOfficerName || 'Petugas Shift',
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

// --- LOCAL JSON PERSISTENCE ---

export function loadShiftHandoverReports(): ShiftHandoverReport[] {
  try {
    const raw = localStorage.getItem(SHIFT_HANDOVER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((r) => r && r.id && r.shiftId);
    }
  } catch (e) {
    console.error('Failed to load shift handover reports:', e);
  }
  return [];
}

export function saveShiftHandoverReports(reports: ShiftHandoverReport[]): void {
  try {
    localStorage.setItem(SHIFT_HANDOVER_STORAGE_KEY, JSON.stringify(reports));
  } catch (e) {
    console.error('Failed to save shift handover reports:', e);
  }
}

// --- ONLINE CLOUD BRIDGE VIA EXISTING SPECIAL CASES GOOGLE SHEETS ENDPOINT ---

export function buildSpecialCaseFromHandover(report: ShiftHandoverReport): SpecialChronologyCase {
  const totals = calculateDormTotals(report.dormRows);
  const totalStudents = totals.lk + totals.pr;
  const activeOfficers = report.officers
    .map((o) => o.name.trim())
    .filter(Boolean);

  const primaryOfficer = activeOfficers.join(', ') || report.createdBy || 'Petugas Shift';
  const def = getShiftDefinition(report.shiftId);

  const summaryParts = [
    `Total Penghuni: ${totalStudents} (Lk ${totals.lk}, Pr ${totals.pr})`,
    `KBM: ${totals.kbm}`,
    `Sakit Asrama: ${totals.sakitAsrama}`,
    `Sakit UKS: ${totals.sakitUks}`,
    `Izin Pulang: ${totals.izinPulang}`,
    `Minggat: ${totals.minggat}`,
    `Lainnya: ${totals.lainnyaCount}`,
    `Insiden: ${report.incidents.length}`
  ];

  // Store lightweight report payload inside `shifts` JSON array so existing Apps Script syncs it online cleanly!
  // Strip large signature base64 strings only if needed; small canvas PNGs (<15KB each) sync cleanly in Sheets cell (50k char limit).
  const safePayload: ShiftHandoverReport = {
    ...report,
    officers: report.officers.map((o) => ({
      ...o,
      signatureDataUrl:
        o.signatureDataUrl && o.signatureDataUrl.length <= 9000
          ? o.signatureDataUrl
          : undefined
    }))
  };

  return {
    id: report.id,
    caseTitle: `Laporan ${def.shortName} (${def.timeRange}) — ${formatShiftDaySlashDate(report.date).slashDate}`,
    incidentDate: report.date,
    incidentTime: def.timeRange.split('-')[0] || '07:00',
    shiftType: `${def.shortName} (${def.timeRange.replace('-', ' - ')})`,
    caseCategory: SHIFT_REPORT_CASE_CATEGORY,
    caseSeverity: report.incidents.length > 0 || totals.minggat > 0 ? 'Perhatian' : 'Biasa',
    status: report.status === 'Diterima' ? 'Selesai / Diterima' : 'Perlu Tindak Lanjut',
    primaryInvestigator: primaryOfficer,
    incomingOfficer: report.receivedBy || undefined,
    dorm: 'Semua Asrama',
    initialAssessmentSummary: summaryParts.join(' · '),
    handoverNotes: report.nextShiftNotes || 'Tidak ada catatan khusus untuk shift berikutnya.',
    shifts: [
      {
        id: `payload-${report.id}`,
        shift: report.shiftLabel,
        date: report.date,
        time: def.timeRange,
        officerName: primaryOfficer,
        handoverNotes: report.nextShiftNotes || '',
        // Embed serialized structured report inside incidentDetails using a recognizable prefix
        incidentDetails: `__SHIFT_REPORT_V1__:${JSON.stringify(safePayload)}`
      }
    ],
    createdAt: report.createdAt,
    updatedAt: report.updatedAt
  };
}

export function extractHandoverReportsFromSpecialCases(
  cases: SpecialChronologyCase[]
): ShiftHandoverReport[] {
  const extracted: ShiftHandoverReport[] = [];
  for (const c of cases) {
    if (!c || !Array.isArray(c.shifts)) continue;
    for (const s of c.shifts) {
      if (
        typeof s?.incidentDetails === 'string' &&
        s.incidentDetails.startsWith('__SHIFT_REPORT_V1__:')
      ) {
        try {
          const jsonStr = s.incidentDetails.slice('__SHIFT_REPORT_V1__:'.length);
          const parsed = JSON.parse(jsonStr) as ShiftHandoverReport;
          if (parsed && parsed.id && parsed.shiftId && Array.isArray(parsed.dormRows)) {
            extracted.push(parsed);
          }
        } catch (err) {
          console.error('Failed to parse cloud shift handover payload:', err);
        }
      }
    }
  }
  return extracted;
}

export function isOfficialShiftReportCase(c: SpecialChronologyCase): boolean {
  if (c.caseCategory === SHIFT_REPORT_CASE_CATEGORY) return true;
  if (
    Array.isArray(c.shifts) &&
    c.shifts.some(
      (s) =>
        typeof s?.incidentDetails === 'string' &&
        s.incidentDetails.startsWith('__SHIFT_REPORT_V1__:')
    )
  ) {
    return true;
  }
  return false;
}

export function mergeLocalAndCloudShiftReports(
  localReports: ShiftHandoverReport[],
  cloudCases: SpecialChronologyCase[]
): ShiftHandoverReport[] {
  const map = new Map<string, ShiftHandoverReport>();

  // First insert cloud reports
  const cloudReports = extractHandoverReportsFromSpecialCases(cloudCases);
  cloudReports.forEach((cr) => {
    map.set(cr.id, cr);
  });

  // Merge local reports (preserve local high-res signatures & newer updatedAt)
  localReports.forEach((lr) => {
    const existing = map.get(lr.id);
    if (!existing) {
      map.set(lr.id, lr);
    } else {
      const localTime = new Date(lr.updatedAt || 0).getTime();
      const cloudTime = new Date(existing.updatedAt || 0).getTime();
      if (localTime >= cloudTime) {
        map.set(lr.id, lr);
      } else {
        // Keep cloud data but restore any local signature data URLs if cloud stripped them
        const mergedOfficers = existing.officers.map((co, idx) => ({
          ...co,
          signatureDataUrl: co.signatureDataUrl || lr.officers[idx]?.signatureDataUrl
        }));
        map.set(lr.id, { ...existing, officers: mergedOfficers });
      }
    }
  });

  return Array.from(map.values()).sort((a, b) => {
    const dateDiff = (b.date || '').localeCompare(a.date || '');
    if (dateDiff !== 0) return dateDiff;
    const order: Record<ShiftPeriodId, number> = { malam: 3, sore: 2, pagi: 1 };
    const shiftDiff = (order[b.shiftId] || 0) - (order[a.shiftId] || 0);
    if (shiftDiff !== 0) return shiftDiff;
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}

// --- EXPORT JSON & EXCEL ---

export function downloadShiftReportsJSON(reports: ShiftHandoverReport[], singleReport?: ShiftHandoverReport): void {
  const payload = singleReport
    ? {
        schemaVersion: '1.0.0',
        exportedAt: new Date().toISOString(),
        type: 'single_shift_handover',
        report: singleReport
      }
    : {
        schemaVersion: '1.0.0',
        exportedAt: new Date().toISOString(),
        type: 'all_shift_handovers',
        totalReports: reports.length,
        reports
      };

  const fileSuffix = singleReport
    ? `${singleReport.date}_${singleReport.shiftId}`
    : `Semua_${getLocalTodayISO()}`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Laporan_Shift_Handover_${fileSuffix}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportShiftReportExcel(report: ShiftHandoverReport): void {
  const wb = XLSX.utils.book_new();
  const totals = calculateDormTotals(report.dormRows);
  const startFmt = formatShiftDaySlashDate(report.date);
  const endFmt = report.endDate ? formatShiftDaySlashDate(report.endDate) : null;

  // Sheet 1: Laporan Shift Lengkap
  const sheetRows: (string | number)[][] = [
    ['LAPORAN SHIFT WALI ASRAMA DAN WALI ASUH'],
    ['Shift', report.shiftLabel],
    [
      'Hari / Tanggal',
      endFmt
        ? `${startFmt.dayName} / ${startFmt.slashDate} s.d. ${endFmt.dayName} / ${endFmt.slashDate}`
        : `${startFmt.dayName} / ${startFmt.slashDate}`
    ],
    ['Status Handover', report.status],
    ['Diterima Oleh', report.receivedBy || '-'],
    [],
    ['A. IDENTITAS SHIFT — NAMA PETUGAS'],
    ['No', 'Nama Petugas', 'Status TTD'],
    ...report.officers.map((o) => [
      o.slot,
      o.name || '-',
      o.signatureDataUrl ? 'Sudah TTD Digital' : '-'
    ]),
    [],
    ['B. KEBERADAAN PENGHUNI ASRAMA'],
    ['ASRAMA', 'Lk', 'Pr', 'KBM', 'Sakit Asrama', 'Sakit UKS', 'Izin Pulang', 'Minggat', 'Lainnya (Jml)', 'Keterangan Lainnya'],
    ...report.dormRows.map((r) => [
      r.dormLabel,
      r.lk,
      r.pr,
      r.kbm,
      r.sakitAsrama,
      r.sakitUks,
      r.izinPulang,
      r.minggat,
      r.lainnyaCount,
      r.lainnyaNote || '-'
    ]),
    [
      'Total',
      totals.lk,
      totals.pr,
      totals.kbm,
      totals.sakitAsrama,
      totals.sakitUks,
      totals.izinPulang,
      totals.minggat,
      totals.lainnyaCount,
      ''
    ],
    [],
    ['C. CATATAN INSIDEN / KEJADIAN KHUSUS'],
    ['No', 'Nama Penghuni Asrama', 'Asrama', 'Permasalahan/Catatan', 'Tindak Lanjut'],
    ...(report.incidents.length > 0
      ? report.incidents.map((inc, idx) => [
          idx + 1,
          inc.studentName,
          inc.dorm,
          inc.problem,
          inc.followUp
        ])
      : [['-', 'Tidak ada insiden khusus', '-', '-', '-']]),
    [],
    ['D. CATATAN UNTUK SHIFT BERIKUTNYA'],
    [report.nextShiftNotes || '-']
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetRows);
  ws['!cols'] = [
    { wch: 20 },
    { wch: 24 },
    { wch: 18 },
    { wch: 28 },
    { wch: 26 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 24 }
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan Shift');
  XLSX.writeFile(wb, `Laporan_Shift_${report.shiftId.toUpperCase()}_${report.date}.xlsx`);
}
