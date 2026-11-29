import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Sun,
  Sunset,
  Moon,
  Calendar,
  PenTool,
  Trash2,
  Plus,
  RefreshCw,
  Printer,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  Send,
  History,
  FileText,
  AlertTriangle,
  Search,
  Edit3,
  Clock,
  ArrowRight,
  X
} from 'lucide-react';
import {
  Student,
  Violation,
  Leave,
  MedicalRecord,
  AppConfig,
  UserAccount,
  ShiftPeriodId,
  ShiftHandoverReport,
  ShiftIncidentRow,
  SpecialChronologyCase
} from '../types';
import {
  OFFICIAL_SHIFTS,
  OFFICIAL_SHIFT_DORMS,
  getShiftDefinition,
  detectCurrentShiftId,
  getLocalTodayISO,
  addDaysToISO,
  formatShiftDaySlashDate,
  autoCalculateDormRows,
  calculateDormTotals,
  createNewShiftHandoverReport,
  loadShiftHandoverReports,
  saveShiftHandoverReports,
  mergeLocalAndCloudShiftReports,
  buildSpecialCaseFromHandover,
  downloadShiftReportsJSON,
  exportShiftReportExcel,
  matchDormTemplateKey
} from '../services/shiftHandoverStorage';
import { generateShiftHandoverOfficialPDF } from '../services/shiftHandoverPdf';
import { loadUserAccountsSync } from '../services/userAccounts';
import { SignaturePadModal } from './SignaturePadModal';

interface ShiftHandoverOnlineTabProps {
  students: Student[];
  violations: Violation[];
  leaves: Leave[];
  medicalRecords: MedicalRecord[];
  cases: SpecialChronologyCase[];
  config: AppConfig;
  currentUser?: UserAccount | null;
  printBranch?: 'palembang' | 'oki';
  onSaveCase: (caseItem: SpecialChronologyCase, isEdit: boolean) => void;
  onDeleteCase: (id: string) => void;
  onShowToast: (title: string, message: string, type?: 'success' | 'warning' | 'error') => void;
  onAskConfirm: (title: string, message: string) => Promise<boolean>;
}

const SHIFT_ICONS: Record<ShiftPeriodId, typeof Sun> = {
  pagi: Sun,
  sore: Sunset,
  malam: Moon
};

export const ShiftHandoverOnlineTab: React.FC<ShiftHandoverOnlineTabProps> = ({
  students,
  violations,
  leaves,
  medicalRecords,
  cases,
  config,
  currentUser = null,
  printBranch: rawPrintBranch = 'palembang',
  onSaveCase,
  onDeleteCase,
  onShowToast,
  onAskConfirm
}) => {
  const printBranch: 'palembang' | 'oki' = rawPrintBranch === 'oki' ? 'oki' : 'palembang';
  const [subView, setSubView] = useState<'form' | 'history'>('form');
  const [localReports, setLocalReports] = useState<ShiftHandoverReport[]>(() =>
    loadShiftHandoverReports()
  );

  // Merge local reports with cloud-synced reports from Google Sheets
  const reports = useMemo(
    () => mergeLocalAndCloudShiftReports(localReports, cases),
    [localReports, cases]
  );

  const defaultOfficerName = useMemo(() => {
    if (currentUser?.fullName) return currentUser.fullName;
    const first = config?.waliAsuhList?.[0] || '';
    return first.split('|')[0].trim();
  }, [currentUser, config]);

  // All available staff names (from 18 user accounts + config.waliAsuhList)
  const staffOptions = useMemo(() => {
    const set = new Set<string>();
    try {
      const users = loadUserAccountsSync();
      users.forEach((u) => {
        if (u.fullName?.trim()) set.add(u.fullName.trim());
      });
    } catch {
      // ignore
    }
    (config?.waliAsuhList || []).forEach((w) => {
      const name = w.split('|')[0].trim();
      if (name) set.add(name);
    });
    if (config?.waliAsrama?.trim()) set.add(config.waliAsrama.trim());
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [config]);

  // Active editable report state
  const [activeReport, setActiveReport] = useState<ShiftHandoverReport>(() =>
    createNewShiftHandoverReport({
      shiftId: detectCurrentShiftId(),
      date: getLocalTodayISO(),
      defaultOfficerName,
      config,
      printBranch,
      students,
      leaves,
      medicalRecords
    })
  );
  const [isEditingExisting, setIsEditingExisting] = useState<boolean>(false);

  // Signature modal state
  const [signingSlot, setSigningSlot] = useState<number | null>(null);

  // History filter states
  const [historySearch, setHistorySearch] = useState('');
  const [historyShiftFilter, setHistoryShiftFilter] = useState<'all' | ShiftPeriodId>('all');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | 'Draft' | 'Diserahkan' | 'Diterima'>('all');
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  // Keep local storage synced when cloud brings new reports
  useEffect(() => {
    if (reports.length > 0 && reports.length !== localReports.length) {
      saveShiftHandoverReports(reports);
    }
  }, [reports, localReports.length]);

  // Latest unacknowledged handover from previous shift
  const pendingIncomingHandover = useMemo(() => {
    return reports.find(
      (r) => r.status === 'Diserahkan' && r.id !== activeReport.id
    ) || null;
  }, [reports, activeReport.id]);

  // Check if a report already exists for selected (date, shiftId)
  const matchingExistingReport = useMemo(() => {
    return reports.find(
      (r) =>
        r.date === activeReport.date &&
        r.shiftId === activeReport.shiftId &&
        r.id !== activeReport.id
    ) || null;
  }, [reports, activeReport.date, activeReport.shiftId, activeReport.id]);

  const totals = useMemo(() => calculateDormTotals(activeReport.dormRows), [activeReport.dormRows]);
  const totalPenghuni = totals.lk + totals.pr;
  const totalKeterangan =
    totals.kbm +
    totals.sakitAsrama +
    totals.sakitUks +
    totals.izinPulang +
    totals.minggat +
    totals.lainnyaCount;
  const totalDiff = totalKeterangan - totalPenghuni;

  const startDateFmt = formatShiftDaySlashDate(activeReport.date);
  const endDateFmt = activeReport.endDate ? formatShiftDaySlashDate(activeReport.endDate) : null;
  const activeShiftDef = getShiftDefinition(activeReport.shiftId);

  // Handlers for Form fields
  const handleSelectShift = (shiftId: ShiftPeriodId) => {
    const def = getShiftDefinition(shiftId);
    setActiveReport((prev) => ({
      ...prev,
      shiftId,
      shiftLabel: def.label,
      shiftTimeRange: def.timeRange,
      endDate: def.isOvernight ? addDaysToISO(prev.date, 1) : undefined,
      updatedAt: new Date().toISOString()
    }));
  };

  const handleChangeDate = (newDate: string) => {
    const def = getShiftDefinition(activeReport.shiftId);
    setActiveReport((prev) => ({
      ...prev,
      date: newDate,
      endDate: def.isOvernight ? addDaysToISO(newDate, 1) : undefined,
      updatedAt: new Date().toISOString()
    }));
  };

  const handleOfficerNameChange = (slot: number, name: string) => {
    setActiveReport((prev) => ({
      ...prev,
      officers: prev.officers.map((o) => (o.slot === slot ? { ...o, name } : o)),
      updatedAt: new Date().toISOString()
    }));
  };

  const handleSaveSignature = (slot: number, dataUrl: string) => {
    setActiveReport((prev) => ({
      ...prev,
      officers: prev.officers.map((o) =>
        o.slot === slot
          ? {
              ...o,
              signatureDataUrl: dataUrl,
              signedAt: dataUrl ? new Date().toISOString() : ''
            }
          : o
      ),
      updatedAt: new Date().toISOString()
    }));
  };

  const handleDormCellChange = (
    dormKey: string,
    field:
      | 'lk'
      | 'pr'
      | 'kbm'
      | 'sakitAsrama'
      | 'sakitUks'
      | 'izinPulang'
      | 'minggat'
      | 'lainnyaCount'
      | 'lainnyaNote',
    rawVal: string
  ) => {
    setActiveReport((prev) => ({
      ...prev,
      dormRows: prev.dormRows.map((row) => {
        if (row.dormKey !== dormKey) return row;
        if (field === 'lainnyaNote') {
          return { ...row, lainnyaNote: rawVal };
        }
        const parsed = Math.max(0, parseInt(rawVal || '0', 10) || 0);
        return { ...row, [field]: parsed };
      }),
      updatedAt: new Date().toISOString()
    }));
  };

  const handleAutoFillDormData = () => {
    if (students.length === 0) {
      onShowToast(
        'Database Siswa Kosong',
        'Belum ada data siswa di sistem. Anda tetap dapat mengisi tabel keberadaan penghuni secara manual.',
        'warning'
      );
      return;
    }
    const calculated = autoCalculateDormRows(students, leaves, medicalRecords, activeReport.date);
    setActiveReport((prev) => ({
      ...prev,
      dormRows: calculated.map((calcRow) => {
        const existing = prev.dormRows.find((r) => r.dormKey === calcRow.dormKey);
        return {
          ...calcRow,
          minggat: existing?.minggat || 0,
          lainnyaCount: existing?.lainnyaCount || 0,
          lainnyaNote: existing?.lainnyaNote || '',
          kbm: Math.max(
            0,
            calcRow.lk +
              calcRow.pr -
              (calcRow.sakitAsrama +
                calcRow.sakitUks +
                calcRow.izinPulang +
                (existing?.minggat || 0) +
                (existing?.lainnyaCount || 0))
          )
        };
      }),
      updatedAt: new Date().toISOString()
    }));
    onShowToast(
      'Data Asrama Diperbarui',
      `Jumlah Lk/Pr, Izin Pulang, Sakit UKS/Asrama, dan KBM berhasil ditarik dari ${students.length} siswa.`,
      'success'
    );
  };

  const handleAddIncidentRow = () => {
    const newRow: ShiftIncidentRow = {
      id: `INC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentName: '',
      dorm: '',
      problem: '',
      followUp: ''
    };
    setActiveReport((prev) => ({
      ...prev,
      incidents: [...prev.incidents, newRow],
      updatedAt: new Date().toISOString()
    }));
  };

  const handleUpdateIncident = (
    id: string,
    field: keyof ShiftIncidentRow,
    value: string
  ) => {
    setActiveReport((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) => {
        if (inc.id !== id) return inc;
        const updated = { ...inc, [field]: value };
        if (field === 'studentName') {
          const matchedStudent = students.find(
            (s) => s.name.trim().toLowerCase() === value.trim().toLowerCase()
          );
          if (matchedStudent) {
            updated.studentId = matchedStudent.id;
            updated.dorm = matchDormTemplateKey(matchedStudent.dorm) || matchedStudent.dorm || '';
          }
        }
        return updated;
      }),
      updatedAt: new Date().toISOString()
    }));
  };

  const handleRemoveIncident = (id: string) => {
    setActiveReport((prev) => ({
      ...prev,
      incidents: prev.incidents.filter((inc) => inc.id !== id),
      updatedAt: new Date().toISOString()
    }));
  };

  const handlePullTodayIncidents = () => {
    const dateStr = activeReport.date;
    const endDateStr = activeReport.endDate;
    const matchesDate = (d?: string) => d === dateStr || (endDateStr && d === endDateStr);

    const existingKeys = new Set(
      activeReport.incidents.map(
        (i) => `${i.studentName.trim().toLowerCase()}|${i.problem.trim().toLowerCase()}`
      )
    );

    const newIncidents: ShiftIncidentRow[] = [];

    violations
      .filter((v) => matchesDate(v.date))
      .forEach((v) => {
        const key = `${(v.studentName || '').trim().toLowerCase()}|${(v.violation || '').trim().toLowerCase()}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        const st = students.find((s) => s.id === v.studentId);
        newIncidents.push({
          id: `INC-V-${v.id}`,
          studentId: v.studentId,
          studentName: v.studentName,
          dorm: matchDormTemplateKey(st?.dorm) || st?.dorm || '-',
          problem: `${v.violation}${v.note ? ` (${v.note})` : ''}`,
          followUp: v.sanction || 'Pembinaan wali asuh'
        });
      });

    medicalRecords
      .filter((m) => matchesDate(m.date) && m.status !== 'Sembuh / Kembali Sekolah')
      .forEach((m) => {
        const prob = `Sakit (${m.location}): ${m.symptoms || m.diagnosis}`;
        const key = `${(m.studentName || '').trim().toLowerCase()}|${prob.trim().toLowerCase()}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        const st = students.find((s) => s.id === m.studentId);
        newIncidents.push({
          id: `INC-M-${m.id}`,
          studentId: m.studentId,
          studentName: m.studentName,
          dorm: matchDormTemplateKey(st?.dorm) || st?.dorm || '-',
          problem: prob,
          followUp: m.treatment || m.status
        });
      });

    if (newIncidents.length === 0) {
      onShowToast(
        'Tidak Ada Insiden Baru',
        'Tidak ditemukan catatan pelanggaran atau rawat sakit baru pada tanggal shift ini.',
        'warning'
      );
      return;
    }

    setActiveReport((prev) => ({
      ...prev,
      incidents: [...prev.incidents, ...newIncidents],
      updatedAt: new Date().toISOString()
    }));
    onShowToast(
      'Insiden Berhasil Ditarik',
      `${newIncidents.length} catatan pelanggaran/medis ditambahkan ke bagian C.`,
      'success'
    );
  };

  // Persist report locally AND push online to Google Sheets
  const persistReport = (reportToSave: ShiftHandoverReport, markAsEdit: boolean) => {
    const updatedList = [
      reportToSave,
      ...reports.filter((r) => r.id !== reportToSave.id)
    ];
    setLocalReports(updatedList);
    saveShiftHandoverReports(updatedList);

    const cloudCase = buildSpecialCaseFromHandover(reportToSave);
    const existsInCloud = cases.some((c) => c.id === reportToSave.id);
    onSaveCase(cloudCase, markAsEdit || existsInCloud);
  };

  const handleSaveOnline = (targetStatus: 'Draft' | 'Diserahkan') => {
    const filledOfficers = activeReport.officers.filter((o) => o.name.trim().length > 0);
    if (filledOfficers.length === 0) {
      onShowToast(
        'Nama Petugas Kosong',
        'Isi minimal 1 nama petugas shift di bagian A sebelum menyimpan.',
        'warning'
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const cleanedIncidents = activeReport.incidents.filter(
      (inc) => inc.studentName.trim() || inc.problem.trim() || inc.followUp.trim()
    );

    const finalReport: ShiftHandoverReport = {
      ...activeReport,
      incidents: cleanedIncidents,
      status: targetStatus === 'Diserahkan' && activeReport.status === 'Diterima'
        ? 'Diterima'
        : targetStatus,
      updatedAt: nowIso
    };

    setActiveReport(finalReport);
    setIsEditingExisting(true);
    persistReport(finalReport, isEditingExisting);
  };

  const handleAcknowledgeHandover = (report: ShiftHandoverReport) => {
    const receiver = defaultOfficerName || 'Petugas Shift Berikutnya';
    const updated: ShiftHandoverReport = {
      ...report,
      status: 'Diterima',
      receivedBy: receiver,
      receivedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    persistReport(updated, true);
    if (activeReport.id === report.id) {
      setActiveReport(updated);
    }
    onShowToast(
      'Handover Diterima',
      `Laporan ${report.shiftLabel} tanggal ${formatShiftDaySlashDate(report.date).slashDate} telah diterima oleh ${receiver}.`,
      'success'
    );
  };

  const handleStartNewReport = () => {
    const fresh = createNewShiftHandoverReport({
      shiftId: detectCurrentShiftId(),
      date: getLocalTodayISO(),
      defaultOfficerName,
      config,
      printBranch,
      students,
      leaves,
      medicalRecords
    });
    setActiveReport(fresh);
    setIsEditingExisting(false);
    setSubView('form');
  };

  const handleOpenExistingReport = (report: ShiftHandoverReport) => {
    setActiveReport(report);
    setIsEditingExisting(true);
    setSubView('form');
  };

  const handleDeleteReport = async (report: ShiftHandoverReport) => {
    const ok = await onAskConfirm(
      'Hapus Laporan Shift?',
      `Hapus laporan ${report.shiftLabel} tanggal ${formatShiftDaySlashDate(report.date).slashDate}? Data yang dihapus tidak dapat dikembalikan.`
    );
    if (!ok) return;
    const next = reports.filter((r) => r.id !== report.id);
    setLocalReports(next);
    saveShiftHandoverReports(next);
    onDeleteCase(report.id);
    if (activeReport.id === report.id) {
      handleStartNewReport();
    }
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const importedList: ShiftHandoverReport[] = Array.isArray(parsed.reports)
          ? parsed.reports
          : parsed.report
          ? [parsed.report]
          : Array.isArray(parsed)
          ? parsed
          : [];
        if (importedList.length === 0) {
          onShowToast('Format Tidak Valid', 'File JSON tidak berisi data laporan shift.', 'error');
          return;
        }
        const merged = new Map<string, ShiftHandoverReport>();
        reports.forEach((r) => merged.set(r.id, r));
        importedList.forEach((r) => {
          if (r && r.id && r.shiftId) merged.set(r.id, r);
        });
        const finalArr = Array.from(merged.values());
        setLocalReports(finalArr);
        saveShiftHandoverReports(finalArr);
        onShowToast('Impor JSON Berhasil', `${importedList.length} laporan shift berhasil dimuat.`, 'success');
      } catch {
        onShowToast('Gagal Membaca File', 'Pastikan file JSON laporan shift valid.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Filtered history list
  const filteredHistory = useMemo(() => {
    return reports.filter((r) => {
      if (historyShiftFilter !== 'all' && r.shiftId !== historyShiftFilter) return false;
      if (historyStatusFilter !== 'all' && r.status !== historyStatusFilter) return false;
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        const officersText = r.officers.map((o) => o.name).join(' ').toLowerCase();
        const incText = r.incidents.map((i) => `${i.studentName} ${i.problem}`).join(' ').toLowerCase();
        const match =
          r.date.includes(q) ||
          r.shiftLabel.toLowerCase().includes(q) ||
          officersText.includes(q) ||
          (r.nextShiftNotes || '').toLowerCase().includes(q) ||
          incText.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [reports, historyShiftFilter, historyStatusFilter, historySearch]);

  const signingOfficer = signingSlot
    ? activeReport.officers.find((o) => o.slot === signingSlot)
    : null;

  return (
    <div className="space-y-5">
      {/* Incoming Shift Handover Banner */}
      {pendingIncomingHandover && (
        <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-500/[0.08] border border-amber-200 dark:border-amber-500/25 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                Handover Menunggu Penerimaan · {pendingIncomingHandover.shiftLabel} ({formatShiftDaySlashDate(pendingIncomingHandover.date).slashDate})
              </span>
            </div>
            <p className="text-xs text-amber-950/80 dark:text-amber-100/80 line-clamp-2">
              {pendingIncomingHandover.nextShiftNotes || 'Tidak ada catatan khusus, silakan cek keberadaan penghuni dan insiden.'}
            </p>
            <p className="text-[11px] text-amber-800/75 dark:text-amber-300/75">
              Petugas penyerah: {pendingIncomingHandover.officers.map((o) => o.name).filter(Boolean).join(', ') || pendingIncomingHandover.createdBy}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenExistingReport(pendingIncomingHandover)}
              className="px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-white/10 border border-amber-200 dark:border-white/15 text-amber-900 dark:text-amber-100 hover:bg-amber-100/60 dark:hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              Lihat Laporan
            </button>
            <button
              type="button"
              onClick={() => handleAcknowledgeHandover(pendingIncomingHandover)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#111111] dark:bg-white text-white dark:text-[#111111] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Terima Handover</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Mode Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.06] border border-[#E8E8ED] dark:border-white/10 self-start">
          <button
            type="button"
            onClick={() => setSubView('form')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subView === 'form'
                ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Formulir Laporan Shift</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('history')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              subView === 'history'
                ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white shadow-xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat Shift ({reports.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subView === 'form' ? (
            <>
              <button
                type="button"
                onClick={handleStartNewReport}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-white/[0.05] border border-[#E6E6EB] dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:bg-[#F7F7F9] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Shift Baru</span>
              </button>
              <button
                type="button"
                onClick={() => exportShiftReportExcel(activeReport)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-white/[0.05] border border-[#E6E6EB] dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:bg-[#F7F7F9] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => generateShiftHandoverOfficialPDF(activeReport, config)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-white/[0.08] border border-[#DCDCE2] dark:border-white/15 text-[#111111] dark:text-white hover:bg-[#F4F4F6] dark:hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak PDF Resmi</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveOnline('Diserahkan')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#111111] dark:bg-white text-white dark:text-[#111111] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Simpan &amp; Serahkan Online</span>
              </button>
            </>
          ) : (
            <>
              <input
                ref={jsonImportRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJSON}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => jsonImportRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white dark:bg-white/[0.05] border border-[#E6E6EB] dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:bg-[#F7F7F9] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Impor JSON</span>
              </button>
              <button
                type="button"
                onClick={() => downloadShiftReportsJSON(reports)}
                disabled={reports.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#111111] dark:bg-white text-white dark:text-[#111111] hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Backup JSON ({reports.length})</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* =================================================== */}
      {/* VIEW 1: ONLINE SHIFT HANDOVER FORM (EXACT TEMPLATE) */}
      {/* =================================================== */}
      {subView === 'form' && (
        <div className="space-y-5">
          {/* Shift Schedule & Date Selector Card */}
          <div className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#111111] dark:text-white tracking-tight">
                  Laporan Shift Wali Asrama dan Wali Asuh
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Pilih shift aktif, isi petugas &amp; tanda tangan, rekap keberadaan penghuni, dan catatan serah terima online.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E6E6EB] dark:border-white/10 text-xs text-zinc-700 dark:text-zinc-200">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <input
                    type="date"
                    value={activeReport.date}
                    onChange={(e) => handleChangeDate(e.target.value)}
                    className="bg-transparent focus:outline-none text-xs font-semibold text-[#111111] dark:text-white tabular-nums"
                  />
                </label>

                <div className="text-xs text-zinc-600 dark:text-zinc-300 px-3 py-2 rounded-xl bg-[#F7F7F9] dark:bg-white/[0.04] border border-[#EFEFF3] dark:border-white/8 tabular-nums">
                  <span className="font-semibold text-[#111111] dark:text-white">
                    {startDateFmt.dayName} / {startDateFmt.slashDate}
                  </span>
                  {endDateFmt && (
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {' '}→ {endDateFmt.dayName} / {endDateFmt.slashDate}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 3 Official Shift Selector Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {OFFICIAL_SHIFTS.map((shift) => {
                const Icon = SHIFT_ICONS[shift.id];
                const isSelected = activeReport.shiftId === shift.id;
                return (
                  <button
                    key={shift.id}
                    type="button"
                    onClick={() => handleSelectShift(shift.id)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-[#111111] dark:border-white'
                        : 'bg-[#FAFAFC] dark:bg-white/[0.03] text-zinc-700 dark:text-zinc-300 border-[#E8E8ED] dark:border-white/10 hover:bg-[#F2F2F5] dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{shift.shortName}</p>
                        <p
                          className={`text-[11px] tabular-nums ${
                            isSelected
                              ? 'text-white/75 dark:text-[#111111]/70'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {shift.displayRange}
                        </p>
                      </div>
                    </div>
                    {shift.isOvernight && (
                      <span
                        className={`text-[10px] font-medium whitespace-nowrap ${
                          isSelected
                            ? 'text-white/75 dark:text-[#111111]/70'
                            : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        Lintas Hari
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Existing report detection notice */}
            {matchingExistingReport && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E6E6EB] dark:border-white/10 text-xs">
                <span className="text-zinc-600 dark:text-zinc-300">
                  Sudah ada laporan tersimpan untuk <strong>{matchingExistingReport.shiftLabel}</strong> tanggal{' '}
                  <strong>{formatShiftDaySlashDate(matchingExistingReport.date).slashDate}</strong> ({matchingExistingReport.status}).
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenExistingReport(matchingExistingReport)}
                  className="text-xs font-semibold text-[#111111] dark:text-white underline underline-offset-2 cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  Muat Laporan Tersimpan
                </button>
              </div>
            )}
          </div>

          {/* SECTION A: IDENTITAS SHIFT */}
          <section className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#EFEFF3] dark:border-white/8 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                  A. Identitas Shift
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Petugas jaga {activeShiftDef.shortName} ({activeShiftDef.timeRange}) beserta tanda tangan digital.
                </p>
              </div>
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                {activeReport.officers.filter((o) => o.name.trim()).length} / 5 Petugas
              </span>
            </div>

            <datalist id="shift-staff-datalist">
              {staffOptions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Shift Column */}
              <div className="lg:col-span-3 p-4 bg-[#FAFAFC] dark:bg-white/[0.02] border-b lg:border-b-0 lg:border-r border-[#EFEFF3] dark:border-white/8 flex flex-col items-center justify-center text-center gap-1">
                <p className="text-sm font-bold text-[#111111] dark:text-white">
                  {activeShiftDef.shortName}
                </p>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                  ({activeShiftDef.timeRange})
                </p>
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
                  Status: {activeReport.status}
                </p>
              </div>

              {/* Officers & Digital Signatures Table */}
              <div className="lg:col-span-9 divide-y divide-[#F1F1F4] dark:divide-white/8">
                <div className="hidden sm:grid sm:grid-cols-12 bg-[#FAFAFC] dark:bg-white/[0.03] px-4 py-2 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  <div className="col-span-7">Nama Petugas</div>
                  <div className="col-span-5">Tanda Tangan</div>
                </div>

                {activeReport.officers.map((officer) => (
                  <div
                    key={officer.slot}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center px-4 py-2.5"
                  >
                    <div className="sm:col-span-7 flex items-center gap-2.5">
                      <span className="w-5 text-xs font-semibold text-zinc-400 tabular-nums shrink-0">
                        {officer.slot}.
                      </span>
                      <input
                        type="text"
                        list="shift-staff-datalist"
                        value={officer.name}
                        onChange={(e) => handleOfficerNameChange(officer.slot, e.target.value)}
                        placeholder={`Nama petugas shift ${officer.slot}...`}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#E8E8ED] dark:border-white/10 text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                      />
                    </div>

                    <div className="sm:col-span-5 flex items-center justify-between gap-2 pl-7 sm:pl-0">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="hidden sm:inline text-xs font-medium text-zinc-400 tabular-nums">
                          {officer.slot}.
                        </span>
                        {officer.signatureDataUrl ? (
                          <div className="h-9 w-28 rounded-lg bg-white border border-[#E6E6EB] flex items-center justify-center px-1 overflow-hidden shrink-0">
                            <img
                              src={officer.signatureDataUrl}
                              alt={`TTD ${officer.name || officer.slot}`}
                              className="max-h-8 max-w-full object-contain"
                            />
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate">
                            Belum TTD
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSigningSlot(officer.slot)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#F4F4F6] dark:bg-white/[0.08] hover:bg-[#E8E8EE] dark:hover:bg-white/15 text-[#111111] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <PenTool className="w-3 h-3" />
                          <span>{officer.signatureDataUrl ? 'Ubah' : 'TTD'}</span>
                        </button>
                        {officer.signatureDataUrl && (
                          <button
                            type="button"
                            onClick={() => handleSaveSignature(officer.slot, '')}
                            aria-label="Hapus tanda tangan"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION B: KEBERADAAN PENGHUNI ASRAMA */}
          <section className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#EFEFF3] dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                  B. Keberadaan Penghuni Asrama
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                  Total penghuni: {totalPenghuni} siswa (Lk {totals.lk} · Pr {totals.pr}) · Terdata keterangan: {totalKeterangan}
                  {totalPenghuni > 0 && totalDiff !== 0 && (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      {' '}· Selisih {totalDiff > 0 ? `+${totalDiff}` : totalDiff}
                    </span>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={handleAutoFillDormData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F4F4F6] dark:bg-white/[0.08] hover:bg-[#EAEAEF] dark:hover:bg-white/15 text-[#111111] dark:text-white transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tarik Data Otomatis</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-[#FAFAFC] dark:bg-white/[0.03] text-zinc-600 dark:text-zinc-300 border-b border-[#EFEFF3] dark:border-white/8">
                    <th
                      rowSpan={2}
                      className="text-left font-semibold px-4 py-2.5 border-r border-[#EFEFF3] dark:border-white/8 w-44"
                    >
                      ASRAMA
                    </th>
                    <th
                      colSpan={2}
                      className="text-center font-semibold px-2 py-1.5 border-r border-b border-[#EFEFF3] dark:border-white/8"
                    >
                      Jumlah
                    </th>
                    <th
                      colSpan={6}
                      className="text-center font-semibold px-2 py-1.5 border-b border-[#EFEFF3] dark:border-white/8"
                    >
                      Keterangan
                    </th>
                  </tr>
                  <tr className="bg-[#FAFAFC] dark:bg-white/[0.03] text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFF3] dark:border-white/8">
                    <th className="px-2 py-2 text-center w-16">Lk</th>
                    <th className="px-2 py-2 text-center w-16 border-r border-[#EFEFF3] dark:border-white/8">Pr</th>
                    <th className="px-2 py-2 text-center w-16">KBM</th>
                    <th className="px-2 py-2 text-center w-20">Sakit Asrama</th>
                    <th className="px-2 py-2 text-center w-20">Sakit UKS</th>
                    <th className="px-2 py-2 text-center w-20">Izin Pulang</th>
                    <th className="px-2 py-2 text-center w-20">Minggat</th>
                    <th className="px-3 py-2 text-left min-w-[180px]">Lainnya (Jml &amp; Ket.)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F1F4] dark:divide-white/8">
                  {activeReport.dormRows.map((row) => {
                    const dormTotal = row.lk + row.pr;
                    const rowBreakdown =
                      row.kbm +
                      row.sakitAsrama +
                      row.sakitUks +
                      row.izinPulang +
                      row.minggat +
                      row.lainnyaCount;
                    const hasMismatch = dormTotal > 0 && rowBreakdown !== dormTotal;

                    return (
                      <tr
                        key={row.dormKey}
                        className="hover:bg-[#FAFAFC] dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="px-4 py-2 font-semibold text-[#111111] dark:text-white border-r border-[#EFEFF3] dark:border-white/8 whitespace-nowrap">
                          <div>{row.dormLabel}</div>
                          {hasMismatch && (
                            <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                              Selisih {rowBreakdown - dormTotal > 0 ? `+${rowBreakdown - dormTotal}` : rowBreakdown - dormTotal}
                            </span>
                          )}
                        </td>
                        {(
                          [
                            'lk',
                            'pr',
                            'kbm',
                            'sakitAsrama',
                            'sakitUks',
                            'izinPulang',
                            'minggat'
                          ] as const
                        ).map((field) => (
                          <td
                            key={field}
                            className={`px-1.5 py-1.5 text-center ${
                              field === 'pr' ? 'border-r border-[#EFEFF3] dark:border-white/8' : ''
                            }`}
                          >
                            <input
                              type="number"
                              min={0}
                              value={row[field] === 0 ? '' : row[field]}
                              placeholder="-"
                              onChange={(e) =>
                                handleDormCellChange(row.dormKey, field, e.target.value)
                              }
                              className="w-14 text-center py-1.5 px-1 rounded-lg bg-[#FAFAFC] dark:bg-white/[0.04] border border-transparent hover:border-[#E2E2E8] dark:hover:border-white/15 focus:border-[#111111] dark:focus:border-white/40 focus:bg-white dark:focus:bg-[#19191E] text-xs font-medium text-[#111111] dark:text-white tabular-nums focus:outline-none"
                            />
                          </td>
                        ))}
                        <td className="px-2 py-1.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              value={row.lainnyaCount === 0 ? '' : row.lainnyaCount}
                              placeholder="0"
                              onChange={(e) =>
                                handleDormCellChange(row.dormKey, 'lainnyaCount', e.target.value)
                              }
                              className="w-12 text-center py-1.5 px-1 rounded-lg bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#EAEAEF] dark:border-white/10 focus:border-[#111111] dark:focus:border-white/40 text-xs font-medium text-[#111111] dark:text-white tabular-nums focus:outline-none shrink-0"
                            />
                            <input
                              type="text"
                              value={row.lainnyaNote}
                              onChange={(e) =>
                                handleDormCellChange(row.dormKey, 'lainnyaNote', e.target.value)
                              }
                              placeholder="cth: 1 Sentra, 4 Skorsing"
                              className="w-full py-1.5 px-2 rounded-lg bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#EAEAEF] dark:border-white/10 focus:border-[#111111] dark:focus:border-white/40 text-xs text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {/* Total Row */}
                  <tr className="bg-[#F7F7F9] dark:bg-white/[0.05] font-bold text-[#111111] dark:text-white border-t border-[#E6E6EB] dark:border-white/12 tabular-nums">
                    <td className="px-4 py-2.5 border-r border-[#E6E6EB] dark:border-white/10">
                      Total
                    </td>
                    <td className="px-2 py-2.5 text-center">{totals.lk}</td>
                    <td className="px-2 py-2.5 text-center border-r border-[#E6E6EB] dark:border-white/10">
                      {totals.pr}
                    </td>
                    <td className="px-2 py-2.5 text-center">{totals.kbm}</td>
                    <td className="px-2 py-2.5 text-center">{totals.sakitAsrama}</td>
                    <td className="px-2 py-2.5 text-center">{totals.sakitUks}</td>
                    <td className="px-2 py-2.5 text-center">{totals.izinPulang}</td>
                    <td className="px-2 py-2.5 text-center">{totals.minggat}</td>
                    <td className="px-3 py-2.5 text-left">
                      {totals.lainnyaCount}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* SECTION C: CATATAN INSIDEN / KEJADIAN KHUSUS */}
          <section className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#EFEFF3] dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                  C. Catatan Insiden / Kejadian Khusus
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Catat insiden penghuni asrama selama shift dan tindak lanjut yang sudah dilakukan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePullTodayIncidents}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F7F7F9] dark:bg-white/[0.05] hover:bg-[#EFEFF2] dark:hover:bg-white/10 border border-[#E6E6EB] dark:border-white/10 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Tarik Insiden Tanggal Ini</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddIncidentRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#111111] dark:bg-white text-white dark:text-[#111111] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris</span>
                </button>
              </div>
            </div>

            <datalist id="shift-students-datalist">
              {students.map((st) => (
                <option key={st.id} value={st.name} />
              ))}
            </datalist>

            <datalist id="shift-dorms-datalist">
              {OFFICIAL_SHIFT_DORMS.map((d) => (
                <option key={d.key} value={d.label} />
              ))}
            </datalist>

            {activeReport.incidents.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Tidak ada insiden khusus yang dicatat pada shift ini.
                </p>
                <button
                  type="button"
                  onClick={handleAddIncidentRow}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111] dark:text-white underline underline-offset-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Catatan Insiden</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-[#FAFAFC] dark:bg-white/[0.03] text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFF3] dark:border-white/8">
                      <th className="px-3 py-2.5 text-center w-10">No</th>
                      <th className="px-3 py-2.5 text-left w-48">Nama Penghuni Asrama</th>
                      <th className="px-3 py-2.5 text-left w-36">Asrama</th>
                      <th className="px-3 py-2.5 text-left">Permasalahan / Catatan</th>
                      <th className="px-3 py-2.5 text-left">Tindak Lanjut</th>
                      <th className="px-2 py-2.5 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F4] dark:divide-white/8">
                    {activeReport.incidents.map((inc, idx) => (
                      <tr key={inc.id} className="align-top">
                        <td className="px-3 py-2.5 text-center font-semibold text-zinc-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            list="shift-students-datalist"
                            value={inc.studentName}
                            onChange={(e) =>
                              handleUpdateIncident(inc.id, 'studentName', e.target.value)
                            }
                            placeholder="Nama penghuni..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#E8E8ED] dark:border-white/10 text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            list="shift-dorms-datalist"
                            value={inc.dorm}
                            onChange={(e) =>
                              handleUpdateIncident(inc.id, 'dorm', e.target.value)
                            }
                            placeholder="Asrama..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#E8E8ED] dark:border-white/10 text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <textarea
                            rows={2}
                            value={inc.problem}
                            onChange={(e) =>
                              handleUpdateIncident(inc.id, 'problem', e.target.value)
                            }
                            placeholder="Uraikan permasalahan / kejadian..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#E8E8ED] dark:border-white/10 text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40 resize-y"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <textarea
                            rows={2}
                            value={inc.followUp}
                            onChange={(e) =>
                              handleUpdateIncident(inc.id, 'followUp', e.target.value)
                            }
                            placeholder="Tindak lanjut yang dilakukan..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#E8E8ED] dark:border-white/10 text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40 resize-y"
                          />
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveIncident(inc.id)}
                            aria-label="Hapus baris insiden"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* SECTION D: CATATAN UNTUK SHIFT BERIKUTNYA + PENGESAHAN */}
          <section className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 p-4 sm:p-5 space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                D. Catatan Untuk Shift Berikutnya
              </h3>
              <textarea
                rows={4}
                value={activeReport.nextShiftNotes}
                onChange={(e) =>
                  setActiveReport((prev) => ({
                    ...prev,
                    nextShiftNotes: e.target.value,
                    updatedAt: new Date().toISOString()
                  }))
                }
                placeholder="Contoh: Banyak peserta didik terkena jamur kulit karena adanya serangga tomcat, diharapkan semua peserta didik membersihkan dan menyemprot lingkungan asrama..."
                className="w-full p-3.5 rounded-xl bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#E8E8ED] dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#111111] dark:focus:border-white/40 leading-relaxed"
              />
            </div>

            {/* Official Approval Footer & Save Actions */}
            <div className="pt-4 border-t border-[#EFEFF3] dark:border-white/8 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-0.5">
                <p>Diketahui Oleh, {activeReport.principalTitle || 'Kepala SRT 31 Palembang,'}</p>
                <p className="font-bold text-[#111111] dark:text-white">
                  {activeReport.principalName || config?.kepalaSekolah || 'YUNI ARSI, S.Pd'}
                </p>
                <p className="tabular-nums">
                  NIP. {(activeReport.principalNip || config?.kepalaSekolahNip || '197206051999032002').replace(/^NIP\.?\s*/i, '')}
                </p>
                {activeReport.receivedBy && (
                  <p className="text-emerald-600 dark:text-emerald-400 font-medium pt-1">
                    Diterima shift berikutnya: {activeReport.receivedBy}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveOnline('Draft')}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#F4F4F6] dark:bg-white/[0.08] hover:bg-[#EAEAEF] dark:hover:bg-white/15 text-[#111111] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Simpan Draft
                </button>
                <button
                  type="button"
                  onClick={() => generateShiftHandoverOfficialPDF(activeReport, config)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-white/[0.05] border border-[#DCDCE2] dark:border-white/15 text-[#111111] dark:text-white hover:bg-[#F7F7F9] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak PDF Resmi</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveOnline('Diserahkan')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#111111] dark:bg-white text-white dark:text-[#111111] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Simpan &amp; Serahkan Shift</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =================================================== */}
      {/* VIEW 2: SHIFT HANDOVER ARCHIVE / HISTORY            */}
      {/* =================================================== */}
      {subView === 'history' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Cari tanggal, nama petugas, insiden, atau catatan handover..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#FAFAFC] dark:bg-white/[0.04] border border-[#E8E8ED] dark:border-white/10 text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-0.5 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.06]">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'pagi', label: 'Pagi' },
                    { id: 'sore', label: 'Sore' },
                    { id: 'malam', label: 'Malam' }
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setHistoryShiftFilter(s.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      historyShiftFilter === s.id
                        ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <select
                value={historyStatusFilter}
                onChange={(e) => setHistoryStatusFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl text-xs font-medium bg-[#FAFAFC] dark:bg-[#19191E] border border-[#E8E8ED] dark:border-white/10 text-[#111111] dark:text-white focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="Diserahkan">Menunggu Diterima</option>
                <option value="Diterima">Sudah Diterima</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          {/* Archive List */}
          {filteredHistory.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111111] dark:text-white">
                Belum Ada Riwayat Laporan Shift
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Simpan formulir laporan shift untuk mulai membangun arsip handover online.
              </p>
              <button
                type="button"
                onClick={handleStartNewReport}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#111111] dark:bg-white text-white dark:text-[#111111] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Buat Laporan Shift Pertama</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((rep) => {
                const repTotals = calculateDormTotals(rep.dormRows);
                const dFmt = formatShiftDaySlashDate(rep.date);
                const eFmt = rep.endDate ? formatShiftDaySlashDate(rep.endDate) : null;
                const officerNames = rep.officers.map((o) => o.name.trim()).filter(Boolean);
                const signedCount = rep.officers.filter((o) => o.signatureDataUrl).length;

                return (
                  <div
                    key={rep.id}
                    className="rounded-2xl bg-white dark:bg-[#141417] border border-[#ECECF0] dark:border-white/10 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <span className="font-bold text-sm text-[#111111] dark:text-white">
                            {rep.shiftLabel}
                          </span>
                          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">·</span>
                          <span className="font-medium text-zinc-600 dark:text-zinc-300 tabular-nums">
                            {dFmt.dayName}, {dFmt.slashDate}
                            {eFmt ? ` – ${eFmt.dayName}, ${eFmt.slashDate}` : ''}
                          </span>
                          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">·</span>
                          <span
                            className={`font-semibold ${
                              rep.status === 'Diterima'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : rep.status === 'Diserahkan'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {rep.status}
                          </span>
                        </div>

                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          Petugas: <span className="text-[#111111] dark:text-zinc-200 font-medium">{officerNames.join(', ') || '-'}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{signedCount} TTD</span>
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums pt-0.5">
                          <span>Penghuni: <strong className="text-[#111111] dark:text-zinc-200">{repTotals.lk + repTotals.pr}</strong> (Lk {repTotals.lk}, Pr {repTotals.pr})</span>
                          <span>KBM: <strong className="text-[#111111] dark:text-zinc-200">{repTotals.kbm}</strong></span>
                          <span>Sakit: <strong className="text-[#111111] dark:text-zinc-200">{repTotals.sakitAsrama + repTotals.sakitUks}</strong></span>
                          <span>Izin: <strong className="text-[#111111] dark:text-zinc-200">{repTotals.izinPulang}</strong></span>
                          <span>Minggat: <strong className="text-[#111111] dark:text-zinc-200">{repTotals.minggat}</strong></span>
                          <span>Insiden: <strong className="text-[#111111] dark:text-zinc-200">{rep.incidents.length}</strong></span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {rep.status === 'Diserahkan' && (
                          <button
                            type="button"
                            onClick={() => handleAcknowledgeHandover(rep)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Terima</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenExistingReport(rep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F4F4F6] dark:bg-white/[0.08] hover:bg-[#EAEAEF] dark:hover:bg-white/15 text-[#111111] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Buka</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => generateShiftHandoverOfficialPDF(rep, config)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F4F4F6] dark:bg-white/[0.08] hover:bg-[#EAEAEF] dark:hover:bg-white/15 text-[#111111] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => exportShiftReportExcel(rep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F4F4F6] dark:bg-white/[0.08] hover:bg-[#EAEAEF] dark:hover:bg-white/15 text-[#111111] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Excel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReport(rep)}
                          aria-label="Hapus laporan shift"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {rep.nextShiftNotes && (
                      <div className="pt-2.5 border-t border-[#F1F1F4] dark:border-white/8 text-xs text-zinc-600 dark:text-zinc-300 flex items-start gap-2">
                        <ArrowRight className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                        <p className="leading-relaxed">{rep.nextShiftNotes}</p>
                      </div>
                    )}

                    {rep.receivedBy && (
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>
                          Diterima oleh {rep.receivedBy}
                          {rep.receivedAt
                            ? ` pada ${new Date(rep.receivedAt).toLocaleString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}`
                            : ''}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Digital Signature Canvas Modal */}
      <SignaturePadModal
        isOpen={signingSlot !== null}
        slotNumber={signingSlot || 1}
        officerName={signingOfficer?.name || ''}
        initialSignature={signingOfficer?.signatureDataUrl}
        onSave={(dataUrl) => {
          if (signingSlot !== null) {
            handleSaveSignature(signingSlot, dataUrl);
          }
        }}
        onClose={() => setSigningSlot(null)}
      />
    </div>
  );
};
