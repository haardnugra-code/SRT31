import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  UserPlus,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Printer,
  HeartHandshake,
  CheckCircle2,
  Award,
  ExternalLink,
  UserCheck,
  User,
  Users,
  Camera,
  Zap,
  FileSpreadsheet,
  Upload,
  Download,
  Save,
  History,
  ChevronDown,
  FileJson,
  Check
} from 'lucide-react';
import { FaceRegistrationModal } from './FaceRegistrationModal';
import { StudentExcelImportModal } from './StudentExcelImportModal';
import { StudentDatabaseLogTab } from './StudentDatabaseLogTab';
import {
  downloadStudentExcelTemplate,
  exportCurrentStudentsToExcel,
  exportStudentsToCSV,
  exportStudentsToJSON
} from '../utils/studentExcel';
import { removeCachedStudentDescriptor } from '../services/faceRecognitionService';
import {
  Student,
  ClassLevel,
  AppConfig,
  Violation,
  Counseling,
  DailyJournal,
  ReportCardData,
  MedicalRecord,
  Leave,
  PrayerAttendance,
  ConnectingJournal,
  StudentDatabaseLog
} from '../types';
import { calculateStudentDisciplineScore } from '../services/storage';
import { formatDateIndonesian } from '../utils/dateFormatter';
import {
  generateViolationNoticePDF,
  generateStudentViolationHistoryPDF,
  generateStudentCardPDF,
  generateAllStudentCardsPDF,
  generateStudentCardSheetA4PDF
} from '../services/pdfGenerator';
import { consolidateDormList, getCanonicalDormName } from '../utils/dormHelper';
import { StudentProfileTab } from './StudentProfileTab';

interface StudentsTabProps {
  students: Student[];
  violations: Violation[];
  counseling: Counseling[];
  config: AppConfig;
  dailyJournals?: DailyJournal[];
  reports?: Record<string, ReportCardData>;
  medicalRecords?: MedicalRecord[];
  leaves?: Leave[];
  prayerAttendance?: PrayerAttendance[];
  initialSubView?: 'table' | 'profile' | 'logs';
  initialStudentId?: string;
  studentDbLogs?: StudentDatabaseLog[];
  lastSavedAt?: string | null;
  onSaveStudent: (student: Student, isEdit: boolean) => void;
  onDeleteStudent: (id: string) => void;
  onBulkImportStudents?: (
    students: Student[],
    mode: 'replace' | 'merge',
    detectedDorms?: string[],
    meta?: { fileName?: string; isUndo?: boolean }
  ) => void;
  onSaveStudentDatabase?: (note?: string) => void;
  onRecordStudentExportLog?: (info: {
    format: 'XLSX' | 'CSV' | 'JSON';
    fileName: string;
    count: number;
    scopeLabel?: string;
  }) => void;
  onClearStudentDbLogs?: () => void;
  onSaveJournal?: (journal: DailyJournal) => void;
  onNavigateTab?: (tabId: string) => void;
  onOpenViolationForStudent?: (studentId: string) => void;
  onOpenCounselingForStudent?: (studentId: string) => void;
  onOpenProfileForStudent?: (studentId: string) => void;
  onSaveViolation?: (violation: Violation) => void;
  onSaveConnectingJournal?: (journal: ConnectingJournal) => void;
  onShowToast: (title: string, message: string, type?: 'success' | 'warning' | 'error') => void;
  onAskConfirm: (title: string, message: string) => Promise<boolean>;
}

export const StudentsTab: React.FC<StudentsTabProps> = ({
  students,
  violations,
  counseling,
  config,
  dailyJournals,
  reports,
  medicalRecords,
  leaves,
  prayerAttendance,
  initialSubView = 'table',
  initialStudentId,
  studentDbLogs = [],
  lastSavedAt = null,
  onSaveStudent,
  onDeleteStudent,
  onBulkImportStudents,
  onSaveStudentDatabase,
  onRecordStudentExportLog,
  onClearStudentDbLogs,
  onSaveJournal,
  onNavigateTab,
  onOpenViolationForStudent,
  onOpenCounselingForStudent,
  onOpenProfileForStudent,
  onSaveViolation,
  onSaveConnectingJournal,
  onShowToast,
  onAskConfirm
}) => {
  const [activeSubView, setActiveSubView] = useState<'table' | 'profile' | 'logs'>(initialSubView);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState<boolean>(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState<boolean>(false);
  const [justSavedFeedback, setJustSavedFeedback] = useState<boolean>(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [selectedProfileStudentId, setSelectedProfileStudentId] = useState<string>(
    initialStudentId || students[0]?.id || ''
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    if (isExportMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isExportMenuOpen]);

  useEffect(() => {
    if (initialStudentId) {
      setSelectedProfileStudentId(initialStudentId);
    }
  }, [initialStudentId]);

  useEffect(() => {
    if (initialSubView) {
      setActiveSubView(initialSubView);
    }
  }, [initialSubView]);

  const handleSelectProfile = (studentId: string) => {
    setSelectedProfileStudentId(studentId);
    setActiveSubView('profile');
    if (onOpenProfileForStudent) {
      onOpenProfileForStudent(studentId);
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [dormFilter, setDormFilter] = useState('');
  const [faceFilter, setFaceFilter] = useState<'all' | 'registered' | 'unregistered'>('all');

  // Selected student for discipline history modal
  const [selectedStudentForHistory, setSelectedStudentForHistory] = useState<Student | null>(null);
  const [historyTab, setHistoryTab] = useState<'violations' | 'counseling'>('violations');

  // Modal State for Add/Edit Student
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  // Face Registration Modal State
  const [faceModalStudent, setFaceModalStudent] = useState<Student | null>(null);
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);

  // Quick Report State
  const [quickReportStudent, setQuickReportStudent] = useState<Student | null>(null);
  const [quickReportType, setQuickReportType] = useState<'violation' | 'journal'>('violation');
  const [qrLevel, setQrLevel] = useState<string>('1');
  const [qrViolation, setQrViolation] = useState<string>('');
  const [qrSanction, setQrSanction] = useState<string>('');
  const [qrNote, setQrNote] = useState<string>('');
  const [qrSubject, setQrSubject] = useState<string>('Bimbingan Asrama');
  const [qrAchievement, setQrAchievement] = useState<string>('');
  const [qrTaskOrder, setQrTaskOrder] = useState<string>('');

  const handleOpenQuickReport = (student: Student) => {
    setQuickReportStudent(student);
    setQuickReportType('violation');
    setQrLevel('1');
    setQrViolation('');
    setQrSanction('');
    setQrNote('');
    setQrAchievement('');
    setQrTaskOrder('');
  };

  const handleSubmitQuickReport = () => {
    if (!quickReportStudent) return;
    
    if (quickReportType === 'violation') {
      if (!qrViolation) {
        onShowToast('Gagal', 'Pelanggaran harus diisi', 'error');
        return;
      }
      if (onSaveViolation) {
        onSaveViolation({
          id: `V-${Date.now()}`,
          studentId: quickReportStudent.id,
          studentName: quickReportStudent.name,
          date: new Date().toISOString().split('T')[0],
          level: Number(qrLevel),
          violation: qrViolation,
          sanction: qrSanction,
          note: qrNote,
          reporter: config.waliAsrama || 'Pengasuh'
        });
        onShowToast('Berhasil', 'Pelanggaran berhasil dicatat', 'success');
      }
    } else {
      if (!qrAchievement) {
        onShowToast('Gagal', 'Catatan capaian/instruksi harus diisi', 'error');
        return;
      }
      if (onSaveConnectingJournal) {
        onSaveConnectingJournal({
          id: `CJ-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          targetClass: quickReportStudent.class,
          studentId: quickReportStudent.id,
          studentName: quickReportStudent.name,
          subject: qrSubject,
          teacherName: config.waliAsrama || 'Pengasuh',
          learningAchievement: qrAchievement,
          taskOrder: qrTaskOrder
        });
        onShowToast('Berhasil', 'Jurnal berhasil dicatat', 'success');
      }
    }
    
    setQuickReportStudent(null);
  };

  const [formName, setFormName] = useState('');
  const [formNisn, setFormNisn] = useState('');
  const [formRfidTag, setFormRfidTag] = useState('');
  const [formClass, setFormClass] = useState<ClassLevel>('SD');
  const [formDorm, setFormDorm] = useState(config.dormList[0] || 'Asrama Terpadu');
  const [isManualDormMode, setIsManualDormMode] = useState<boolean>(false);
  const [formCaretaker, setFormCaretaker] = useState(
    config.waliAsuhList[0]?.split('|')[0] || 'M. ARDIAN NUGRAHA, S.H'
  );
  const [formHeight, setFormHeight] = useState<string>('');
  const [formWeight, setFormWeight] = useState<string>('');
  const [formShirtSize, setFormShirtSize] = useState<string>('');
  const [formPantsSize, setFormPantsSize] = useState<string>('');
  const [formGender, setFormGender] = useState<'Laki-Laki' | 'Perempuan'>('Laki-Laki');
  const [formParentPhone, setFormParentPhone] = useState<string>('');

  const cleanWaliAsuh = config.waliAsuhList.map((item) => item.split('|')[0].trim());

  // List of dorm options following system configuration (config.dormList) - consolidated
  const dormListFromConfig = useMemo(() => {
    return consolidateDormList(
      config.dormList && config.dormList.length > 0
        ? config.dormList
        : ['Asrama Terpadu']
    );
  }, [config.dormList]);

  // Dorm options for form modal selection (includes current formDorm if not in system config)
  const formDormOptions = useMemo(() => {
    const rawOptions = formDorm ? [formDorm, ...dormListFromConfig] : dormListFromConfig;
    return consolidateDormList(rawOptions);
  }, [dormListFromConfig, formDorm]);

  // Dorm options for filter dropdown (consolidated into unique single dorm entities)
  const filterDormOptions = useMemo(() => {
    const allNames = [...dormListFromConfig, ...students.map((s) => s.dorm)];
    return consolidateDormList(allNames);
  }, [dormListFromConfig, students]);

  // Filtered Students using useMemo for zero input lag
  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return students.filter((s) => {
      const matchName =
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.rfidTag && s.rfidTag.toLowerCase().includes(q));
      const matchClass = classFilter === '' || s.class === classFilter;
      const canonicalStudentDorm = getCanonicalDormName(s.dorm, dormListFromConfig);
      const matchDorm =
        dormFilter === '' ||
        canonicalStudentDorm === dormFilter ||
        s.dorm === dormFilter;
      const hasFace = !!(s.faceDescriptor && s.faceDescriptor.length === 128);
      const matchFace =
        faceFilter === 'all' ||
        (faceFilter === 'registered' && hasFace) ||
        (faceFilter === 'unregistered' && !hasFace);
      return matchName && matchClass && matchDorm && matchFace;
    });
  }, [students, searchQuery, classFilter, dormFilter, faceFilter, dormListFromConfig]);

  // Multi-selection state for printing cards
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  const isAllFilteredSelected = useMemo(() => {
    if (filteredStudents.length === 0) return false;
    return filteredStudents.every((s) => selectedStudentIds.includes(s.id));
  }, [filteredStudents, selectedStudentIds]);

  const toggleSelectAll = () => {
    if (isAllFilteredSelected) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  const toggleSelectStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedStudentsToPrint = useMemo(() => {
    if (selectedStudentIds.length > 0) {
      return students.filter((s) => selectedStudentIds.includes(s.id));
    }
    return filteredStudents;
  }, [students, selectedStudentIds, filteredStudents]);

  const handleOpenAddModal = () => {
    setEditingStudentId(null);
    setFormName('');
    setFormNisn('');
    setFormRfidTag('');
    setFormClass('SD');
    setFormDorm(config.dormList[0] || 'Asrama Terpadu');
    setIsManualDormMode(false);
    setFormCaretaker(cleanWaliAsuh[0] || 'M. ARDIAN NUGRAHA, S.H');
    setFormHeight('');
    setFormWeight('');
    setFormShirtSize('');
    setFormPantsSize('');
    setFormGender('Laki-Laki');
    setFormParentPhone('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (student: Student) => {
    setEditingStudentId(student.id);
    setFormName(student.name);
    setFormNisn(student.id);
    setFormRfidTag(student.rfidTag || '');
    setFormClass(student.class);
    setFormDorm(student.dorm);
    const isStandardDorm = dormListFromConfig.includes(student.dorm);
    setIsManualDormMode(!isStandardDorm);
    setFormCaretaker(student.caretaker);
    setFormHeight(student.height !== undefined ? String(student.height) : '');
    setFormWeight(student.weight !== undefined ? String(student.weight) : '');
    setFormShirtSize(student.shirtSize || '');
    setFormPantsSize(student.pantsSize || '');
    setFormGender((student.gender as any) || 'Laki-Laki');
    setFormParentPhone(student.parentPhone || '');
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = formName.trim();
    const nisn = formNisn.trim();
    const rfidTag = formRfidTag.trim().toUpperCase();

    if (!name || !nisn) {
      onShowToast('Data Tidak Lengkap', 'Nama dan NISN/ID wajib diisi.', 'warning');
      return;
    }

    const heightVal = formHeight !== '' ? Number(formHeight) : undefined;
    const weightVal = formWeight !== '' ? Number(formWeight) : undefined;
    const shirtVal = formShirtSize.trim() || undefined;
    const pantsVal = formPantsSize.trim() || undefined;

    const canonicalFormDorm = isManualDormMode
      ? (formDorm.trim() || 'Asrama Terpadu')
      : getCanonicalDormName(formDorm, dormListFromConfig);

    if (editingStudentId) {
      const existing = students.find((s) => s.id === editingStudentId);
      const updatedStudent: Student = {
        ...existing,
        id: editingStudentId,
        name,
        rfidTag: rfidTag || undefined,
        class: formClass,
        dorm: canonicalFormDorm,
        caretaker: formCaretaker,
        height: heightVal,
        weight: weightVal,
        shirtSize: shirtVal,
        pantsSize: pantsVal,
        gender: formGender,
        parentPhone: formParentPhone.trim() || undefined
      };
      onSaveStudent(updatedStudent, true);
      onShowToast('Berhasil', `Data ${name} berhasil diperbarui.`, 'success');
    } else {
      if (students.some((s) => String(s.id) === String(nisn))) {
        onShowToast('Siswa Gagal Terdaftar', 'NISN / ID Registrasi sudah digunakan.', 'error');
        return;
      }
      const newStudent: Student = {
        id: nisn,
        name,
        rfidTag: rfidTag || undefined,
        class: formClass,
        dorm: canonicalFormDorm,
        caretaker: formCaretaker,
        height: heightVal,
        weight: weightVal,
        shirtSize: shirtVal,
        pantsSize: pantsVal,
        gender: formGender,
        parentPhone: formParentPhone.trim() || undefined,
        violationCount: 0
      };
      onSaveStudent(newStudent, false);
      onShowToast('Registrasi Berhasil', `${name} berhasil terdaftar.`, 'success');
    }

    setIsModalOpen(false);
  };

  const handleDelete = async (id: string, name: string) => {
    const confirmed = await onAskConfirm(
      'Hapus Murid?',
      `Apakah Anda yakin ingin menghapus data murid ${name} beserta seluruh riwayatnya?`
    );
    if (confirmed) {
      onDeleteStudent(id);
      onShowToast('Dihapus', `Data murid ${name} telah dihapus.`, 'success');
    }
  };

  // Helper badge for discipline status
  const getStatusBadgeClass = (badgeColor: string) => {
    switch (badgeColor) {
      case 'emerald':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'blue':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'amber':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'rose':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'red':
        return 'bg-red-200 text-red-900 border-red-300 animate-pulse';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  // Selected student's computed violations & counselings
  const studentViolations = useMemo(() => {
    if (!selectedStudentForHistory) return [];
    const sId = String(selectedStudentForHistory.id).trim().toLowerCase();
    const sName = selectedStudentForHistory.name ? String(selectedStudentForHistory.name).trim().toLowerCase() : '';
    return violations.filter((v) => {
      const vId = v.studentId ? String(v.studentId).trim().toLowerCase() : '';
      const vName = v.studentName ? String(v.studentName).trim().toLowerCase() : '';
      return (vId && vId === sId) || (sName && vName && vName === sName);
    });
  }, [selectedStudentForHistory, violations]);

  const studentCounselings = useMemo(() => {
    if (!selectedStudentForHistory) return [];
    const sId = String(selectedStudentForHistory.id).trim().toLowerCase();
    const sName = selectedStudentForHistory.name ? String(selectedStudentForHistory.name).trim().toLowerCase() : '';
    return counseling.filter((c) => {
      const cId = c.studentId ? String(c.studentId).trim().toLowerCase() : '';
      const cName = c.studentName ? String(c.studentName).trim().toLowerCase() : '';
      return (cId && cId === sId) || (sName && cName && cName === sName);
    });
  }, [selectedStudentForHistory, counseling]);

  const studentDisciplineInfo = useMemo(() => {
    if (!selectedStudentForHistory) return null;
    return calculateStudentDisciplineScore(
      selectedStudentForHistory.id,
      violations,
      config,
      undefined,
      undefined,
      selectedStudentForHistory.name
    );
  }, [selectedStudentForHistory, violations, config]);

  const handleTriggerSaveDatabase = () => {
    if (onSaveStudentDatabase) {
      onSaveStudentDatabase();
      setJustSavedFeedback(true);
      setTimeout(() => setJustSavedFeedback(false), 2400);
    }
  };

  const handleExportStudents = (
    format: 'XLSX' | 'CSV' | 'JSON',
    targetList: Student[],
    scopeLabel: string
  ) => {
    setIsExportMenuOpen(false);
    if (targetList.length === 0) {
      onShowToast('Belum Ada Data', 'Tidak ada data siswa yang dapat diekspor.', 'warning');
      return;
    }

    const result =
      format === 'XLSX'
        ? exportCurrentStudentsToExcel(targetList, scopeLabel)
        : format === 'CSV'
        ? exportStudentsToCSV(targetList, scopeLabel)
        : exportStudentsToJSON(targetList, config, scopeLabel);

    if (onRecordStudentExportLog) {
      onRecordStudentExportLog({
        format: result.format,
        fileName: result.fileName,
        count: result.count,
        scopeLabel
      });
    }

    onShowToast(
      `Export ${result.format} Berhasil`,
      `${result.count} data siswa (${scopeLabel}) berhasil diunduh ke ${result.fileName} & tercatat di Log.`,
      'success'
    );
  };

  const latestLog = studentDbLogs[0] || null;
  const hasActiveFilterOrSelection =
    selectedStudentIds.length > 0 ||
    searchQuery.trim() !== '' ||
    classFilter !== '' ||
    dormFilter !== '' ||
    faceFilter !== 'all';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Mode Sub-Tab Switcher: Data Siswa, Profil Siswa & Log Database */}
      <div className="no-print bg-white dark:bg-[#19191E] p-2.5 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveSubView('table')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              activeSubView === 'table'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-[#111111] shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/12'
            }`}
          >
            <Users className="w-4 h-4 text-amber-400" /> Data & Induk Siswa ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubView('profile')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              activeSubView === 'profile'
                ? 'bg-red-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/12'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Profil & Portofolio
          </button>
          <button
            type="button"
            onClick={() => setActiveSubView('logs')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              activeSubView === 'logs'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-[#111111] shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/12'
            }`}
          >
            <History className="w-4 h-4" /> Log Database ({studentDbLogs.length})
          </button>
        </div>

        {activeSubView === 'table' && (
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            {/* Explicit Save Database Button */}
            {onSaveStudentDatabase && (
              <button
                type="button"
                onClick={handleTriggerSaveDatabase}
                className={`text-xs font-bold px-3.5 py-2 rounded-xl transition active:scale-95 flex items-center gap-1.5 cursor-pointer border ${
                  justSavedFeedback
                    ? 'bg-lime-500 text-[#111111] border-lime-500'
                    : 'bg-[#111111] hover:bg-zinc-800 text-white border-[#111111] dark:bg-white dark:text-[#111111] dark:hover:bg-zinc-200 dark:border-white'
                }`}
                title="Simpan database siswa sekarang ke penyimpanan lokal, snapshot JSON, dan cloud"
              >
                {justSavedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Tersimpan</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Simpan Data</span>
                  </>
                )}
              </button>
            )}

            {/* Export Database Dropdown (Excel / CSV / JSON / Template) */}
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                className="bg-white dark:bg-white/[0.06] hover:bg-slate-50 dark:hover:bg-white/12 text-slate-800 dark:text-white border border-slate-200 dark:border-white/12 text-xs font-bold px-3.5 py-2 rounded-xl transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
                title="Export database siswa ke Excel, CSV, JSON atau unduh template"
              >
                <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Export DB</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isExportMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#1E1E24] border border-slate-200 dark:border-white/12 shadow-xl py-1.5 z-40">
                  <div className="px-3 py-1.5 border-b border-slate-100 dark:border-white/8">
                    <p className="text-[11px] font-bold text-slate-800 dark:text-white">
                      Export Database Siswa ({students.length})
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Setiap ekspor otomatis dicatat di Log Database
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExportStudents('XLSX', students, 'Semua_Siswa')}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-white/[0.06] flex items-center gap-2.5 text-slate-700 dark:text-zinc-200 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold">Export Excel (.xlsx)</p>
                      <p className="text-[10px] text-slate-400">Lengkap + lembar ringkasan</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportStudents('CSV', students, 'Semua_Siswa')}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-white/[0.06] flex items-center gap-2.5 text-slate-700 dark:text-zinc-200 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold">Export CSV (.csv)</p>
                      <p className="text-[10px] text-slate-400">Format tabel ringan universal</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportStudents('JSON', students, 'Semua_Siswa')}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-white/[0.06] flex items-center gap-2.5 text-slate-700 dark:text-zinc-200 cursor-pointer"
                  >
                    <FileJson className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold">Export Arsip JSON (.json)</p>
                      <p className="text-[10px] text-slate-400">Backup struktur data penuh</p>
                    </div>
                  </button>

                  {hasActiveFilterOrSelection && (
                    <div className="border-t border-slate-100 dark:border-white/8 mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleExportStudents(
                            'XLSX',
                            selectedStudentsToPrint,
                            selectedStudentIds.length > 0 ? 'Siswa_Terpilih' : 'Hasil_Filter'
                          )
                        }
                        className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-white/[0.06] flex items-center gap-2.5 text-slate-700 dark:text-zinc-200 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-amber-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold">
                            Export {selectedStudentIds.length > 0 ? 'Terpilih' : 'Terfilter'} ({selectedStudentsToPrint.length})
                          </p>
                          <p className="text-[10px] text-slate-400">Hanya siswa yang tampil/dicentang</p>
                        </div>
                      </button>
                    </div>
                  )}

                  <div className="border-t border-slate-100 dark:border-white/8 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsExportMenuOpen(false);
                        downloadStudentExcelTemplate(config);
                        onShowToast(
                          'Template Excel Diunduh',
                          'File Template_Database_Siswa_Sekolah_Rakyat.xlsx berhasil diunduh.',
                          'success'
                        );
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-white/[0.06] flex items-center gap-2.5 text-slate-700 dark:text-zinc-200 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-slate-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-semibold">Download Template Excel</p>
                        <p className="text-[10px] text-slate-400">Format kosong + panduan isi</p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsExcelImportModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
              title="Upload file Excel (.xlsx/.xls/.csv) untuk langsung membuat database siswa baru"
            >
              <Upload className="w-4 h-4" />
              <span>Import Excel</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddModal}
              className="bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl hover:bg-slate-800 shadow transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Registrasi Siswa
            </button>
          </div>
        )}
      </div>

      {activeSubView === 'profile' ? (
        <StudentProfileTab
          students={students}
          violations={violations}
          dailyJournals={dailyJournals || []}
          reports={reports || {}}
          counseling={counseling}
          medicalRecords={medicalRecords || []}
          leaves={leaves || []}
          prayerAttendance={prayerAttendance || []}
          config={config}
          initialStudentId={selectedProfileStudentId}
          onBackToTable={() => setActiveSubView('table')}
          onSaveStudent={onSaveStudent}
          onDeleteStudent={onDeleteStudent}
          onSaveJournal={onSaveJournal}
          onNavigateTab={onNavigateTab}
          onShowToast={onShowToast}
          onAskConfirm={onAskConfirm}
        />
      ) : activeSubView === 'logs' ? (
        <StudentDatabaseLogTab
          logs={studentDbLogs}
          studentCount={students.length}
          lastSavedAt={lastSavedAt}
          onSaveDatabaseNow={handleTriggerSaveDatabase}
          onClearLogs={() => onClearStudentDbLogs && onClearStudentDbLogs()}
          onBackToTable={() => setActiveSubView('table')}
          onShowToast={onShowToast}
          onAskConfirm={onAskConfirm}
        />
      ) : (
        <>
          {/* Compact Database Status & Latest Log Strip */}
          <div className="no-print bg-[#F7F7F9] dark:bg-white/[0.04] border border-[#ECECF0] dark:border-white/10 rounded-2xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0 text-zinc-600 dark:text-zinc-300">
              <History className="w-4 h-4 text-zinc-400 shrink-0" />
              {latestLog ? (
                <p className="truncate">
                  <span className="font-semibold text-[#111111] dark:text-white">
                    Log Terakhir:
                  </span>{' '}
                  {latestLog.title}
                  <span className="text-zinc-400">
                    {' '}·{' '}
                    {new Date(latestLog.timestamp).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </p>
              ) : (
                <p className="truncate text-zinc-500 dark:text-zinc-400">
                  {lastSavedAt
                    ? `Terakhir disimpan: ${new Date(lastSavedAt).toLocaleString('id-ID')}`
                    : 'Tekan "Simpan Data" atau "Export DB" untuk menyimpan snapshot & mencatat log aktivitas.'}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveSubView('logs')}
              className="text-xs font-semibold text-[#111111] dark:text-white hover:underline shrink-0 self-start sm:self-auto cursor-pointer"
            >
              Lihat Semua Log ({studentDbLogs.length}) →
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg md:text-xl font-bold text-slate-900">
                Daftar Induk Murid Asrama
              </h2>
              <p className="text-xs text-slate-500">
                Total {students.length} siswa terdaftar yang sedang menempuh masa pembinaan.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap self-start">
              {students.length > 0 && (
                <>
                  <button
                    onClick={() => {
                      const targetList = selectedStudentsToPrint;
                      if (targetList.length === 0) {
                        onShowToast('Pilih Siswa', 'Pilih minimal 1 siswa untuk dicetak!', 'warning');
                        return;
                      }
                      generateAllStudentCardsPDF(targetList, config);
                      onShowToast('Mencetak Kartu CR80', `Mencetak ${targetList.length} Kartu CR80 (85.6 x 54 mm)...`, 'success');
                    }}
                    className="bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold px-3 py-2.5 rounded-lg shadow transition active:scale-95 flex items-center gap-1.5"
                    title="Cetak Ukuran Standar ID Card CR80 (85.6 x 54 mm per halaman)"
                  >
                    <Printer className="w-4 h-4 text-indigo-200" />
                    {selectedStudentIds.length > 0
                      ? `Cetak Terpilih (${selectedStudentIds.length}) - CR80`
                      : `Cetak Semua (${filteredStudents.length}) - CR80`}
                  </button>
                  <button
                    onClick={() => {
                      const targetList = selectedStudentsToPrint;
                      if (targetList.length === 0) {
                        onShowToast('Pilih Siswa', 'Pilih minimal 1 siswa untuk dicetak!', 'warning');
                        return;
                      }
                      generateStudentCardSheetA4PDF(targetList, config);
                      onShowToast('Mencetak Grid A4', `Mencetak ${targetList.length} Kartu ke Lembar A4 (10 Kartu/Halaman)...`, 'success');
                    }}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-2.5 rounded-lg shadow transition active:scale-95 flex items-center gap-1.5"
                    title="Cetak Grid A4 (10 Kartu ID per Lembar Kertas A4 dengan Garis Potong)"
                  >
                    <Printer className="w-4 h-4 text-emerald-200" />
                    {selectedStudentIds.length > 0
                      ? `Cetak Terpilih (${selectedStudentIds.length}) - Grid A4`
                      : `Cetak Semua (${filteredStudents.length}) - Grid A4`}
                  </button>
                </>
              )}
              <button
                onClick={handleOpenAddModal}
                className="bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-lg hover:bg-slate-800 shadow transition active:scale-95 flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Registrasi Siswa Baru
              </button>
            </div>
          </div>

      {/* Filter & Multi-Selection Control Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari siswa berdasarkan nama atau NISN..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Semua Jenjang</option>
              <option value="SD">SD (Sekolah Dasar)</option>
              <option value="SMP">SMP (Sekolah Menengah Pertama)</option>
              <option value="SMA">SMA (Sekolah Menengah Atas)</option>
            </select>
            <select
              value={dormFilter}
              onChange={(e) => setDormFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Semua Gedung Asrama</option>
              {filterDormOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={faceFilter}
              onChange={(e) => setFaceFilter(e.target.value as any)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 font-medium"
            >
              <option value="all">Semua Status Wajah</option>
              <option value="registered">✓ Face ID Terdaftar</option>
              <option value="unregistered">Belum Face ID</option>
            </select>
          </div>
        </div>

        {/* Multi-Selection Control Row */}
        {filteredStudents.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs flex-wrap gap-2">
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isAllFilteredSelected}
                onChange={toggleSelectAll}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <span>Pilih Semua ({filteredStudents.length} Siswa)</span>
            </label>
            {selectedStudentIds.length > 0 ? (
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                  {selectedStudentIds.length} Siswa Terpilih
                </span>
                <button
                  onClick={() => setSelectedStudentIds([])}
                  className="text-slate-500 hover:text-slate-800 underline text-xs font-semibold"
                >
                  Batal Pilih
                </button>
              </div>
            ) : (
              <span className="text-slate-400 text-[11px]">
                Centang siswa yang ingin dicetak kartunya khusus (Cetak Terpilih).
              </span>
            )}
          </div>
        )}
      </div>

      {/* Grid of Student Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {filteredStudents.length === 0 ? (
          <div className="col-span-full bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-xs">
            Tidak ada data siswa yang cocok dengan kriteria pencarian.
          </div>
        ) : (
          filteredStudents.map((s) => {
            const disc = calculateStudentDisciplineScore(s.id, violations, config, undefined, undefined, s.name);
            const isSelected = selectedStudentIds.includes(s.id);
            return (
              <div
                key={s.id}
                className={`bg-white rounded-xl border shadow-sm p-4 sm:p-5 space-y-4 relative overflow-hidden flex flex-col justify-between transition ${
                  isSelected
                    ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-50/10'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Selection Checkbox */}
                <div className="absolute left-3 top-3 z-20 flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelectStudent(s.id)}
                    className="w-4.5 h-4.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    title="Pilih siswa untuk cetak kartu"
                  />
                </div>

                <div className="absolute right-2 top-2 flex items-center gap-1 z-20">
                  <button
                    onClick={() => {
                      setFaceModalStudent(s);
                      setIsFaceModalOpen(true);
                    }}
                    className={`w-7 h-7 flex items-center justify-center rounded-md transition ${
                      s.faceDescriptor && s.faceDescriptor.length === 128
                        ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                    }`}
                    title={s.faceDescriptor ? 'Face ID Terdaftar (Klik untuk ubah)' : 'Daftarkan Wajah (Face ID)'}
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleOpenEditModal(s)}
                    className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition"
                    title="Edit Data"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(s.id, s.name)}
                    className="w-7 h-7 flex items-center justify-center rounded-md bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-700 transition"
                    title="Hapus Data"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-slate-100 to-transparent -z-0 rounded-bl-full pointer-events-none" />

                <div className="flex items-start gap-3.5 relative z-10 min-w-0 pt-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center font-bold text-base flex-shrink-0">
                    {s.photo ? (
                      <img src={s.photo} alt={s.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-red-50 text-red-600 flex items-center justify-center font-black text-lg">
                        {s.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5 pr-10">
                    <h3
                      onClick={() => handleSelectProfile(s.id)}
                      className="font-bold text-slate-800 text-sm leading-snug truncate hover:text-red-600 cursor-pointer"
                      title={s.name}
                    >
                      {s.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">NISN: {s.id}</p>
                    <div className="flex items-center gap-1.5 flex-wrap mt-1">
                      <span className="inline-block text-[10px] font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                        {s.class} • {s.dorm}
                      </span>
                      <span className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${getStatusBadgeClass(disc.status.badgeColor)}`}>
                        {disc.score} Poin • {disc.status.label}
                      </span>
                      {s.faceDescriptor && s.faceDescriptor.length === 128 && (
                        <span className="inline-block text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                          Face ID ✓
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 text-center border-t border-b border-slate-100 py-2.5 gap-2">
                  <div className="min-w-0">
                    <span className="block text-[9px] sm:text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Pelanggaran
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-extrabold mt-0.5 block truncate ${
                        disc.violationCount > 3
                          ? 'text-red-600'
                          : disc.violationCount > 0
                          ? 'text-amber-500'
                          : 'text-emerald-500'
                      }`}
                    >
                      {disc.violationCount} Kasus (-{disc.totalDeducted}p)
                    </span>
                  </div>
                  <div className="min-w-0 border-l border-slate-100">
                    <span className="block text-[9px] sm:text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Wali Asuh
                    </span>
                    <span className="text-xs font-bold text-slate-700 mt-0.5 block truncate" title={s.caretaker || '-'}>
                      {s.caretaker || '-'}
                    </span>
                  </div>
                </div>

                {/* Physical Measurements & Uniform Sizes */}
                <div className="bg-slate-50 border border-slate-150 rounded-lg p-2.5 text-[11px] grid grid-cols-2 gap-2 text-slate-700">
                  <div className="space-y-0.5">
                    <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">
                      Tinggi & Berat
                    </span>
                    <span className="font-extrabold text-slate-800 block truncate">
                      {s.height ? `${s.height} cm` : '-'} / {s.weight ? `${s.weight} kg` : '-'}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">
                      Seragam (Baju/Celana)
                    </span>
                    <span className="font-extrabold text-slate-800 block truncate">
                      {s.shirtSize ? `Baju ${s.shirtSize}` : 'Baju -'} • {s.pantsSize ? `Cln ${s.pantsSize}` : 'Cln -'}
                    </span>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-1 grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => handleSelectProfile(s.id)}
                    className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold py-2 px-1 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1"
                    title="Profil"
                  >
                    <UserCheck className="w-3.5 h-3.5 shrink-0" /> Profil
                  </button>
                  <button
                    onClick={() => handleOpenQuickReport(s)}
                    className="bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold py-2 px-1 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1"
                    title="Lapor Cepat"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" /> Lapor
                  </button>
                  <button
                    onClick={() => {
                      setSelectedStudentForHistory(s);
                      setHistoryTab('violations');
                    }}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold py-2 px-1 rounded-lg transition-all shadow-xs flex items-center justify-center gap-1"
                    title="Riwayat"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Riwayat
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Student Discipline & Violation History Modal */}
      {selectedStudentForHistory && studentDisciplineInfo && (
        <div className="fixed inset-0 md:left-64 z-[40] bg-slate-50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center pb-24 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 flex items-start justify-between border-b border-slate-800">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 text-emerald-400 flex items-center justify-center font-black text-lg flex-shrink-0 shadow-inner">
                  {selectedStudentForHistory.name.charAt(0).toUpperCase()}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-extrabold text-base md:text-lg text-white">
                      {selectedStudentForHistory.name}
                    </h3>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${getStatusBadgeClass(studentDisciplineInfo.status.badgeColor)}`}>
                      {studentDisciplineInfo.score} Poin • {studentDisciplineInfo.status.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    NISN: <span className="font-mono text-slate-300">{selectedStudentForHistory.id}</span> • Kelas {selectedStudentForHistory.class} • Gedung {selectedStudentForHistory.dorm} • Wali Asuh: {selectedStudentForHistory.caretaker}
                  </p>
                  {(selectedStudentForHistory.height || selectedStudentForHistory.weight || selectedStudentForHistory.shirtSize || selectedStudentForHistory.pantsSize) && (
                    <p className="text-[11px] text-emerald-400 font-semibold pt-0.5">
                      📏 TB: {selectedStudentForHistory.height ? `${selectedStudentForHistory.height} cm` : '-'} • BB: {selectedStudentForHistory.weight ? `${selectedStudentForHistory.weight} kg` : '-'} • Ukuran Baju: {selectedStudentForHistory.shirtSize || '-'} • Celana: {selectedStudentForHistory.pantsSize || '-'}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setSelectedStudentForHistory(null)}
                className="text-slate-400 hover:text-white transition p-1 bg-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="overflow-y-auto flex-1 p-5 space-y-5">
              {/* Discipline Points Gauge / Progress Bar */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-600" /> Indikator Kedisiplinan Siswa
                  </span>
                  <span className="font-mono">{studentDisciplineInfo.score} / 100 Poin</span>
                </div>
                <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex">
                  <div
                    className={`h-full transition-all duration-500 ${
                      studentDisciplineInfo.score >= 90
                        ? 'bg-emerald-500'
                        : studentDisciplineInfo.score >= 75
                        ? 'bg-blue-500'
                        : studentDisciplineInfo.score >= 50
                        ? 'bg-amber-500'
                        : studentDisciplineInfo.score >= 25
                        ? 'bg-rose-500'
                        : 'bg-red-600'
                    }`}
                    style={{ width: `${studentDisciplineInfo.score}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 italic">
                  {studentDisciplineInfo.status.description} (Total Poin Terpotong: -{studentDisciplineInfo.totalDeducted} Poin dari {studentDisciplineInfo.violationCount} laporan pelanggaran).
                </p>
              </div>

              {/* Action Buttons & Tabs Header */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
                  <button
                    onClick={() => setHistoryTab('violations')}
                    className={`flex-1 sm:flex-none text-xs font-bold px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      historyTab === 'violations'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> Catatan Pelanggaran ({studentViolations.length})
                  </button>
                  <button
                    onClick={() => setHistoryTab('counseling')}
                    className={`flex-1 sm:flex-none text-xs font-bold px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      historyTab === 'counseling'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <HeartHandshake className="w-3.5 h-3.5 text-purple-600" /> Bimbingan BK ({studentCounselings.length})
                  </button>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                  <button
                    onClick={() => {
                      generateStudentViolationHistoryPDF(selectedStudentForHistory, studentViolations, config);
                      onShowToast('Mencetak Historis', `Membuat Buku Historis Pelanggaran & Disiplin ${selectedStudentForHistory.name}...`, 'success');
                    }}
                    className="bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold px-3 py-2 rounded-lg transition shadow-sm flex items-center gap-1"
                    title="Cetak Buku Historis Pelanggaran & Catatan Disiplin Siswa (PDF Resmi)"
                  >
                    <FileText className="w-3.5 h-3.5 text-rose-200" /> Cetak Buku Historis (PDF)
                  </button>
                  <button
                    onClick={() => {
                      generateStudentCardPDF(selectedStudentForHistory, config);
                      onShowToast('Mencetak Kartu', `Membuat Kartu Tanda Siswa ${selectedStudentForHistory.name}...`, 'success');
                    }}
                    className="bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold px-3 py-2 rounded-lg transition shadow-sm flex items-center gap-1"
                    title="Cetak Kartu Tanda Siswa RFID"
                  >
                    <Printer className="w-3.5 h-3.5 text-indigo-200" /> Cetak Kartu Siswa
                  </button>
                  {onOpenViolationForStudent && (
                    <button
                      onClick={() => {
                        const sid = selectedStudentForHistory.id;
                        setSelectedStudentForHistory(null);
                        onOpenViolationForStudent(sid);
                      }}
                      className="bg-red-600 text-white hover:bg-red-700 text-xs font-bold px-3 py-2 rounded-lg transition shadow-sm flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Catat Pelanggaran
                    </button>
                  )}
                  {onOpenCounselingForStudent && (
                    <button
                      onClick={() => {
                        const sid = selectedStudentForHistory.id;
                        setSelectedStudentForHistory(null);
                        onOpenCounselingForStudent(sid);
                      }}
                      className="bg-purple-600 text-white hover:bg-purple-700 text-xs font-bold px-3 py-2 rounded-lg transition shadow-sm flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Bimbingan BK
                    </button>
                  )}
                </div>
              </div>

              {/* Tab 1: Violations History */}
              {historyTab === 'violations' && (
                <div className="space-y-3">
                  {studentViolations.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                      <h4 className="text-sm font-bold text-slate-800">Siswa Bebas Pelanggaran</h4>
                      <p className="text-xs text-slate-500">
                        Tidak ditemukan riwayat atau catatan pelanggaran kedisiplinan yang tercatat untuk {selectedStudentForHistory.name}.
                      </p>
                    </div>
                  ) : (
                    studentViolations.map((v) => (
                      <div
                        key={v.id}
                        className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 hover:border-slate-300 transition"
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                              v.level === 1
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                : v.level === 2
                                ? 'bg-blue-100 text-blue-800 border-blue-200'
                                : v.level === 3
                                ? 'bg-amber-100 text-amber-800 border-amber-200'
                                : v.level === 4
                                ? 'bg-rose-100 text-rose-800 border-rose-200'
                                : 'bg-red-200 text-red-900 border-red-300'
                            }`}>
                              Tingkat {v.level}
                            </span>
                            <span className="text-xs font-bold text-slate-800">
                              {v.violation}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-500 font-medium">
                              {formatDateIndonesian(v.date)}
                            </span>
                            <button
                              onClick={() => {
                                generateViolationNoticePDF(v, selectedStudentForHistory, config);
                                onShowToast('Mencetak Surat', 'Surat pemberitahuan dibuat...', 'success');
                              }}
                              className="text-[10px] font-bold text-white bg-slate-900 hover:bg-slate-800 px-2.5 py-1 rounded-md transition flex items-center gap-1"
                              title="Cetak Surat Pemberitahuan Pelanggaran"
                            >
                              <Printer className="w-3 h-3" /> Surat
                            </button>
                          </div>
                        </div>

                        <div className="text-xs space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
                          <p className="text-slate-700">
                            <strong className="text-slate-900">Sanksi:</strong>{' '}
                            <span className="italic text-slate-800">{v.sanction}</span>
                          </p>
                          {v.note && (
                            <p className="text-slate-600">
                              <strong className="text-slate-800">Catatan Tambahan:</strong> {v.note}
                            </p>
                          )}
                          <p className="text-[11px] text-slate-400">
                            Dilaporkan oleh: {v.reporter || 'Wali Asrama'}
                          </p>
                        </div>

                        {v.photo && (
                          <div className="pt-1">
                            <span className="text-[10px] font-semibold text-slate-500 block mb-1">
                              Bukti Foto:
                            </span>
                            <img
                              src={v.photo}
                              alt="Bukti Pelanggaran"
                              className="h-20 w-auto object-cover rounded-lg border border-slate-200 shadow-sm"
                            />
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Counseling History */}
              {historyTab === 'counseling' && (
                <div className="space-y-3">
                  {studentCounselings.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <HeartHandshake className="w-10 h-10 text-purple-400 mx-auto" />
                      <h4 className="text-sm font-bold text-slate-800">Belum Ada Sesi Bimbingan BK</h4>
                      <p className="text-xs text-slate-500">
                        Tidak ada catatan konseling atau bimbingan khusus BK untuk siswa ini.
                      </p>
                    </div>
                  ) : (
                    studentCounselings.map((c) => (
                      <div
                        key={c.id}
                        className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 hover:border-slate-300 transition"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-purple-900 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                            {c.caseDescription || 'Pendampingan Rutin'}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {formatDateIndonesian(c.date)} • Konselor: {c.counselor}
                          </span>
                        </div>
                        <div className="text-xs space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
                          {c.notes && (
                            <p className="text-slate-700">
                              <strong>Hasil Diskusi:</strong> {c.notes}
                            </p>
                          )}
                          {c.followUp && (
                            <p className="text-slate-700">
                              <strong>Rencana Tindak Lanjut:</strong> {c.followUp}
                            </p>
                          )}
                          <p className="text-[10px] font-bold text-slate-500 mt-1">
                            Status: <span className="text-purple-700">{c.status}</span>
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedStudentForHistory(null)}
                className="bg-slate-900 text-white hover:bg-slate-800 font-bold text-xs px-5 py-2.5 rounded-xl shadow transition"
              >
                Tutup Riwayat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 md:left-64 z-[40] bg-slate-50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center pb-24 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col my-4 sm:my-8 animate-in fade-in zoom-in-95">
            <div className="bg-slate-950 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-red-500" />
                <h3 className="font-bold text-sm">
                  {editingStudentId ? 'Edit Data Siswa' : 'Registrasi Siswa Baru'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white transition p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Nama Lengkap Siswa *
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      placeholder="e.g. Ahmad Fauzi"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      NISN / ID Registrasi *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!!editingStudentId}
                      value={formNisn}
                      onChange={(e) => setFormNisn(e.target.value)}
                      className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:bg-slate-200 disabled:cursor-not-allowed"
                      placeholder="e.g. SR0088"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Jenis Kelamin
                    </label>
                    <select
                      value={formGender}
                      onChange={(e) => setFormGender(e.target.value as any)}
                      className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                    >
                      <option value="Laki-Laki">Laki-Laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Kontak Orang Tua / No HP
                    </label>
                    <input
                      type="tel"
                      value={formParentPhone}
                      onChange={(e) => setFormParentPhone(e.target.value)}
                      className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      placeholder="081234567890"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    RFID Tag / NFC Chip UID (Opsional untuk Kartu Smart RFID)
                  </label>
                  <input
                    type="text"
                    value={formRfidTag}
                    onChange={(e) => setFormRfidTag(e.target.value)}
                    className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-red-500/20"
                    placeholder="e.g. 1029384756 atau 04:A2:3B:8C (Tap kartu ke scanner RFID)"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Isi jika menggunakan kartu chip RFID (MFRC522/PN532/USB RFID Reader) atau tap langsung ke scanner.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Jenjang Pendidikan
                    </label>
                    <select
                      value={formClass}
                      onChange={(e) => setFormClass(e.target.value as ClassLevel)}
                      className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                    >
                      <option value="SD">SD (Sekolah Dasar)</option>
                      <option value="SMP">SMP (Sekolah Menengah Pertama)</option>
                      <option value="SMA">SMA (Sekolah Menengah Atas)</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700">
                        Lokasi Gedung Asrama
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !isManualDormMode;
                          setIsManualDormMode(next);
                          if (next && !formDorm) {
                            setFormDorm('');
                          }
                        }}
                        className="text-[11px] font-bold text-red-600 hover:text-red-700 underline flex items-center gap-1 transition"
                      >
                        {isManualDormMode ? '← Pilih dari Daftar Standar' : '✍️ Ketik Manual / Gedung Khusus'}
                      </button>
                    </div>

                    {isManualDormMode ? (
                      <div className="space-y-1">
                        <input
                          type="text"
                          value={formDorm}
                          onChange={(e) => setFormDorm(e.target.value)}
                          list="institutional-dorm-suggestions"
                          placeholder="Contoh: Wisma Sudirman, Paviliun A, Blok 2..."
                          className="w-full border border-red-300 bg-white rounded-lg px-3.5 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500/30"
                        />
                        <datalist id="institutional-dorm-suggestions">
                          {formDormOptions.map((d) => (
                            <option key={d} value={d} />
                          ))}
                          <option value="Wisma Tamu Instansi" />
                          <option value="Paviliun Transit" />
                          <option value="Gedung Asrama Utama" />
                        </datalist>
                        <p className="text-[10px] text-slate-500">
                          Pencatatan manual instansi: dapat mencatat wisma, paviliun, mess, atau kamar khusus secara fleksibel.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <select
                          value={formDorm}
                          onChange={(e) => {
                            if (e.target.value === '__custom__') {
                              setIsManualDormMode(true);
                              setFormDorm('');
                            } else {
                              setFormDorm(e.target.value);
                            }
                          }}
                          className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        >
                          {formDormOptions.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                          <option value="__custom__">+ Ketik Asrama Manual / Unit Baru...</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Wali Asuh Penanggung Jawab
                  </label>
                  <select
                    value={formCaretaker}
                    onChange={(e) => setFormCaretaker(e.target.value)}
                    className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3.5 py-2 text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  >
                    {cleanWaliAsuh.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Section Data Fisik & Ukuran Seragam */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    📏 Physical Measurements & Ukuran Seragam
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Tinggi (cm)
                      </label>
                      <input
                        type="number"
                        min="50"
                        max="220"
                        value={formHeight}
                        onChange={(e) => setFormHeight(e.target.value)}
                        className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        placeholder="e.g. 145"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Berat (kg)
                      </label>
                      <input
                        type="number"
                        min="10"
                        max="200"
                        value={formWeight}
                        onChange={(e) => setFormWeight(e.target.value)}
                        className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        placeholder="e.g. 38"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Ukuran Baju
                      </label>
                      <input
                        type="text"
                        value={formShirtSize}
                        onChange={(e) => setFormShirtSize(e.target.value)}
                        className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20 uppercase"
                        placeholder="e.g. S, M, L, XL"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Ukuran Celana
                      </label>
                      <input
                        type="text"
                        value={formPantsSize}
                        onChange={(e) => setFormPantsSize(e.target.value)}
                        className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20 uppercase"
                        placeholder="e.g. 28, 29, 30, M"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-xs px-4 py-2.5 rounded-lg transition active:scale-95"
                  >
                    Batalkan
                  </button>
                  <button
                    type="submit"
                    className="bg-slate-900 text-white hover:bg-slate-800 font-bold text-xs px-4 py-2.5 rounded-lg shadow transition active:scale-95"
                  >
                    Simpan Data
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Quick Report Modal */}
      {quickReportStudent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setQuickReportStudent(null)} />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg z-10 flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-br from-slate-900 to-slate-800 text-white flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="w-5 h-5 text-amber-400" />
                  <h3 className="font-extrabold text-lg tracking-tight">Quick Report</h3>
                </div>
                <p className="text-sm font-medium text-slate-300">
                  {quickReportStudent.name} <span className="opacity-50">({quickReportStudent.class})</span>
                </p>
              </div>
              <button 
                onClick={() => setQuickReportStudent(null)}
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Type Selector */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex gap-2 p-1 bg-slate-200/50 rounded-xl">
                <button
                  type="button"
                  onClick={() => setQuickReportType('violation')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    quickReportType === 'violation' 
                      ? 'bg-white text-red-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 inline-block mr-1.5" />
                  Pelanggaran
                </button>
                <button
                  type="button"
                  onClick={() => setQuickReportType('journal')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                    quickReportType === 'journal' 
                      ? 'bg-white text-amber-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <FileText className="w-4 h-4 inline-block mr-1.5" />
                  Jurnal / Catatan
                </button>
              </div>
            </div>

            {/* Form Content */}
            <div className="p-4 sm:p-5 overflow-y-auto max-h-[50vh]">
              {quickReportType === 'violation' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tingkat (Level)</label>
                    <select
                      value={qrLevel}
                      onChange={(e) => setQrLevel(e.target.value)}
                      className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:border-red-500 focus:ring-red-500"
                    >
                      {[1, 2, 3, 4, 5].map(lvl => (
                        <option key={lvl} value={lvl}>Tingkat {lvl}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Pelanggaran <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={qrViolation}
                      onChange={(e) => setQrViolation(e.target.value)}
                      className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:border-red-500 focus:ring-red-500 placeholder-slate-400"
                      placeholder="Contoh: Terlambat sholat subuh..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Sanksi / Tindakan</label>
                    <input
                      type="text"
                      value={qrSanction}
                      onChange={(e) => setQrSanction(e.target.value)}
                      className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:border-red-500 focus:ring-red-500 placeholder-slate-400"
                      placeholder="Contoh: Teguran lisan..."
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kategori / Subjek</label>
                    <input
                      type="text"
                      value={qrSubject}
                      onChange={(e) => setQrSubject(e.target.value)}
                      className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:border-amber-500 focus:ring-amber-500 placeholder-slate-400"
                      placeholder="Contoh: Bimbingan Karakter..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Capaian / Catatan <span className="text-red-500">*</span></label>
                    <textarea
                      value={qrAchievement}
                      onChange={(e) => setQrAchievement(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:border-amber-500 focus:ring-amber-500 placeholder-slate-400 resize-none"
                      placeholder="Tuliskan catatan perkembangan anak..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Instruksi Khusus (Opsional)</label>
                    <textarea
                      value={qrTaskOrder}
                      onChange={(e) => setQrTaskOrder(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:border-amber-500 focus:ring-amber-500 placeholder-slate-400 resize-none"
                      placeholder="Tuliskan instruksi pendampingan khusus jika ada..."
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setQuickReportStudent(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmitQuickReport}
                className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-sm transition flex items-center gap-2 ${
                  quickReportType === 'violation' ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Simpan Entri
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Face Registration Modal */}
      {isFaceModalOpen && faceModalStudent && (
        <FaceRegistrationModal
          student={faceModalStudent}
          isOpen={isFaceModalOpen}
          onClose={() => {
            setIsFaceModalOpen(false);
            setFaceModalStudent(null);
          }}
          onSaveFace={(studentId, photoDataUrl, descriptor) => {
            const target = students.find((st) => st.id === studentId);
            if (target) {
              const updated: Student = {
                ...target,
                photo: photoDataUrl,
                faceDescriptor: descriptor,
                faceRegisteredAt: new Date().toISOString(),
                faceDisabled: false,
              };
              onSaveStudent(updated, true);
            }
          }}
          onDeleteFace={(studentId) => {
            removeCachedStudentDescriptor(studentId);
            const target = students.find((st) => st.id === studentId);
            if (target) {
              const updated: Student = {
                ...target,
                faceDescriptor: undefined,
                faceRegisteredAt: undefined,
                faceDisabled: true,
              };
              onSaveStudent(updated, true);
              onShowToast('Face ID Dihapus', `Data biometrik wajah ${target.name} berhasil dihapus.`, 'info');
            }
          }}
          onShowToast={onShowToast}
        />
      )}

      {/* Excel Auto-Database Import & Template Modal */}
      {onBulkImportStudents && (
        <StudentExcelImportModal
          isOpen={isExcelImportModalOpen}
          onClose={() => setIsExcelImportModalOpen(false)}
          currentStudents={students}
          config={config}
          onBulkImportStudents={onBulkImportStudents}
          onRecordExportLog={onRecordStudentExportLog}
          onShowToast={onShowToast}
        />
      )}

      </>
      )}
    </div>
  );
};
