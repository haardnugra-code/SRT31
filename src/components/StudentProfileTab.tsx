import React, { useState, useMemo, useEffect } from 'react';
import {
  User,
  Search,
  Edit2,
  Printer,
  ShieldCheck,
  AlertTriangle,
  CheckSquare,
  FileSignature,
  HeartPulse,
  DoorOpen,
  QrCode,
  Calendar,
  Phone,
  Home,
  Award,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  XCircle,
  FileText,
  Activity,
  Plus,
  X,
  ExternalLink,
  MessageSquare,
  MailWarning,
  ArrowLeft,
  Camera,
  Brain,
  Download,
  Upload,
  Copy,
  Database,
  Code2,
  Trash2,
  Star,
  ThumbsUp,
  BookOpen
} from 'lucide-react';
import { FaceRegistrationModal } from './FaceRegistrationModal';
import { removeCachedStudentDescriptor } from '../services/faceRecognitionService';
import {
  Student,
  Violation,
  DailyJournal,
  ReportCardData,
  Counseling,
  MedicalRecord,
  Leave,
  PrayerAttendance,
  MenstruationRecord,
  AppConfig,
  ClassLevel,
  PsychologicalAssessment,
  StudentProfileHistoryNote,
  ProfileHistoryRecordCategory,
  UserAccount
} from '../types';
import {
  calculateStudentDisciplineScore,
  ROUTINE_TASKS,
  loadStudentProfileNotes,
  saveStudentProfileNotes,
  saveViolations,
  buildStudentProfileJSONArchive,
  downloadStudentProfileHistoryJSON,
  downloadAllStudentsProfileHistoryJSON,
  getViolationTemplates,
  autoSaveJSONSnapshot
} from '../services/storage';
import { formatDateIndonesian } from '../utils/dateFormatter';
import {
  generateStudentCardPDF,
  generateStudentViolationHistoryPDF,
  generateViolationNoticePDF,
  printReportCardPDF,
  printJournalPDF,
  printSickLeavePDF,
  printLeavePassPDF,
  generateSingleStudentMenstruationCardPDF,
  generateStudentComprehensiveProfileHistoryPDF,
  RAPOR_STRUCTURE
} from '../services/pdfGenerator';
import { ParentSummonsModal } from './ParentSummonsModal';
import { consolidateDormList, getCanonicalDormName } from '../utils/dormHelper';

interface StudentProfileTabProps {
  students: Student[];
  violations: Violation[];
  dailyJournals: DailyJournal[];
  reports: Record<string, ReportCardData>;
  counseling: Counseling[];
  medicalRecords: MedicalRecord[];
  leaves: Leave[];
  prayerAttendance: PrayerAttendance[];
  menstruationRecords?: MenstruationRecord[];
  psychologicalAssessments?: PsychologicalAssessment[];
  onStartPsychologicalTest?: (studentId: string) => void;
  config: AppConfig;
  currentUser?: UserAccount | null;
  initialStudentId?: string;
  onBackToTable?: () => void;
  onSaveStudent: (student: Student, isEdit: boolean) => void;
  onDeleteStudent?: (id: string) => void;
  onSaveJournal?: (journal: DailyJournal) => void;
  profileNotes?: StudentProfileHistoryNote[];
  onSaveProfileNote?: (note: StudentProfileHistoryNote, isEdit: boolean) => void;
  onDeleteProfileNote?: (id: string) => void;
  onSaveViolation?: (violation: Violation, isEdit?: boolean) => void;
  onDeleteViolation?: (id: string) => void;
  onNavigateTab?: (tabId: string) => void;
  onShowToast: (title: string, message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
  onAskConfirm: (title: string, message: string) => Promise<boolean>;
}

const GOOD_PROFILE_QUICK_PRESETS: {
  id: string;
  label: string;
  category: ProfileHistoryRecordCategory;
  title: string;
  description: string;
  pointsBonus: number;
  followUp: string;
}[] = [
  {
    id: 'sholat_teladan',
    label: '1. Teladan Sholat Berjamaah (+10)',
    category: 'profil_baik',
    title: 'Teladan Disiplin Ibadah & Sholat 5 Waktu Berjamaah',
    description: 'Siswa selalu hadir paling awal di masjid/mushola asrama sebelum adzan, mengajak teman sekamar berjamaah, dan tertib mengikuti dzikir serta halaqah.',
    pointsBonus: 10,
    followUp: 'Diberikan apresiasi poin profil baik dan ditunjuk menjadi koordinator ibadah kamar.',
  },
  {
    id: 'empati_menolong',
    label: '2. Menolong Teman & Empati Tinggi (+10)',
    category: 'profil_baik',
    title: 'Kepedulian Sosial & Menolong Teman Sekamar yang Sakit/Kesulitan',
    description: 'Menunjukkan sikap empati tinggi dengan merawat, mengambilkan makan dari dapur asrama, dan mendampingi teman sekamar yang sedang kurang sehat.',
    pointsBonus: 10,
    followUp: 'Pencatatan perilaku prososial teladan pada buku induk profil siswa.',
  },
  {
    id: 'kamar_terbersih',
    label: '3. Disiplin Piket & Kamar Rapi (+5)',
    category: 'profil_baik',
    title: 'Kemandirian ADL & Kebersihan Tempat Tidur / Loker Terbaik',
    description: 'Tempat tidur, lipatan pakaian di lemari/loker, dan kebersihan lantai kamar selalu rapi setiap pemeriksaan pagi tanpa perlu diingatkan pengasuh.',
    pointsBonus: 5,
    followUp: 'Apresiasi bintang kebersihan kamar mingguan.',
  },
  {
    id: 'prestasi_akademik',
    label: '4. Prestasi Akademik / Vokasi (+15)',
    category: 'prestasi',
    title: 'Prestasi Unggul Kegiatan Belajar & Keterampilan Vokasional',
    description: 'Menunjukkan ketekunan luar biasa saat jam belajar mandiri malam dan menghasilkan karya/capaian terbaik di kelas maupun praktik keterampilan Sekolah Rakyat.',
    pointsBonus: 15,
    followUp: 'Piagam apresiasi asrama dan rekomendasi pembinaan bakat lanjutan.',
  },
  {
    id: 'kepemimpinan_asrama',
    label: '5. Kepemimpinan & Penggerak Positif (+15)',
    category: 'prestasi',
    title: 'Kepemimpinan Positif & Menjaga Kerukunan Penghuni Asrama',
    description: 'Berhasil memimpin kegiatan gotong royong dan menjadi penengah yang bijaksana serta santun saat ada perbedaan pendapat antar teman.',
    pointsBonus: 15,
    followUp: 'Dipercaya sebagai Ketua Kamar / Pengurus Organisasi Asrama.',
  },
  {
    id: 'perubahan_positif',
    label: '6. Perubahan Perilaku & Emosi Stabil (+10)',
    category: 'perkembangan',
    title: 'Kemajuan Signifikan Regulasi Emosi & Kepatuhan Tata Tertib',
    description: 'Menunjukkan perubahan sikap yang sangat positif, lebih tenang, santun kepada wali asuh, dan konsisten mematuhi jam malam asrama.',
    pointsBonus: 10,
    followUp: 'Pemulihan skor integritas disiplin dan penguatan motivasi positif.',
  },
  {
    id: 'catatan_wali_harian',
    label: '7. Catatan Evaluasi Wali Asuh (+5)',
    category: 'catatan_wali',
    title: 'Evaluasi Harian Wali Asuh: Adaptasi & Kemandirian Baik',
    description: 'Berdasarkan pemantauan wali asuh, kondisi fisik, mental, sosial, dan spiritual anak di asrama berjalan stabil, sehat, dan kooperatif.',
    pointsBonus: 5,
    followUp: 'Pendampingan rutin berkelanjutan oleh wali asuh.',
  },
  {
    id: 'bantu_pengasuh',
    label: '8. Inisiatif Membantu Pengasuh (+10)',
    category: 'profil_baik',
    title: 'Inisiatif Tinggi Membantu Kegiatan Dapur Umum & Logistik Asrama',
    description: 'Dengan sukarela dan penuh tanggung jawab membantu wali asuh menata ruang makan bersama serta merapikan inventaris kegiatan asrama.',
    pointsBonus: 10,
    followUp: 'Pemberian apresiasi teladan kemandirian.',
  },
];

export const StudentProfileTab: React.FC<StudentProfileTabProps> = ({
  students,
  violations,
  dailyJournals,
  reports,
  counseling,
  medicalRecords,
  leaves,
  prayerAttendance,
  menstruationRecords = [],
  psychologicalAssessments = [],
  onStartPsychologicalTest,
  config,
  currentUser = null,
  initialStudentId,
  onBackToTable,
  onSaveStudent,
  onSaveJournal,
  profileNotes: externalProfileNotes,
  onSaveProfileNote,
  onDeleteProfileNote,
  onSaveViolation,
  onDeleteViolation,
  onNavigateTab,
  onShowToast,
  onAskConfirm
}) => {
  // Active Selected Student
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudentId || students[0]?.id || ''
  );

  const prevInitialIdRef = React.useRef(initialStudentId);
  useEffect(() => {
    if (initialStudentId && initialStudentId !== prevInitialIdRef.current) {
      prevInitialIdRef.current = initialStudentId;
      setSelectedStudentId(initialStudentId);
    }
  }, [initialStudentId]);

  // Search & Filter state for student selector
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('');
  const [dormFilter, setDormFilter] = useState<string>('');

  // Active Sub-Tab
  const [activeSubTab, setActiveSubTab] = useState<
    'overview' | 'profile-json' | 'violations' | 'checklist' | 'report-card' | 'counseling' | 'psychology' | 'medical' | 'leaves' | 'attendance'
  >('overview');

  // Local fallback state for profile notes & violations when not controlled externally
  const [localProfileNotes, setLocalProfileNotes] = useState<StudentProfileHistoryNote[]>(() =>
    loadStudentProfileNotes()
  );
  const [localViolationsOverride, setLocalViolationsOverride] = useState<Violation[] | null>(null);

  const effectiveProfileNotes = externalProfileNotes ?? localProfileNotes;
  const effectiveViolations = localViolationsOverride ?? violations;
  useEffect(() => {
    setLocalViolationsOverride(null);
  }, [violations]);

  // Inline Form State for Riwayat Profil Baik, Catatan & Pelanggaran (JSON)
  const [historyInputMode, setHistoryInputMode] = useState<'good_note' | 'violation'>('good_note');
  const [historyFilterType, setHistoryFilterType] = useState<'all' | 'good' | 'wali' | 'violation'>('all');
  const [showRawJsonPreview, setShowRawJsonPreview] = useState<boolean>(false);

  // Good Profile / Caretaker Note Form State
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDate, setNoteDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [noteCategory, setNoteCategory] = useState<ProfileHistoryRecordCategory>('profil_baik');
  const [noteTitle, setNoteTitle] = useState<string>('');
  const [noteDescription, setNoteDescription] = useState<string>('');
  const [notePointsBonus, setNotePointsBonus] = useState<number>(10);
  const [noteFollowUp, setNoteFollowUp] = useState<string>('');
  const defaultLoggedRecorder = currentUser?.fullName || config.defaultCaretakerName || '';
  const [noteRecorderName, setNoteRecorderName] = useState<string>(defaultLoggedRecorder);

  // Inline Violation Form State
  const [editingViolationId, setEditingViolationId] = useState<string | null>(null);
  const [vDate, setVDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [vLevel, setVLevel] = useState<number>(1);
  const [vText, setVText] = useState<string>('');
  const [vSanction, setVSanction] = useState<string>('Teguran lisan & pembinaan wali asuh');
  const [vNote, setVNote] = useState<string>('');
  const [vReporter, setVReporter] = useState<string>(defaultLoggedRecorder);
  const jsonFileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editingNoteId && defaultLoggedRecorder) {
      setNoteRecorderName(defaultLoggedRecorder);
    }
    if (!editingViolationId && defaultLoggedRecorder) {
      setVReporter(defaultLoggedRecorder);
    }
  }, [defaultLoggedRecorder, editingNoteId, editingViolationId]);

  // Quick Daily Checklist Form State
  const [isQuickChecklistOpen, setIsQuickChecklistOpen] = useState(false);
  const [checklistTimeStart, setChecklistTimeStart] = useState('04:30');
  const [checklistTimeEnd, setChecklistTimeEnd] = useState('21:30');
  const [checklistNotes, setChecklistNotes] = useState('');
  const [quickTaskStates, setQuickTaskStates] = useState<Record<number, boolean>>({});

  // Edit Student Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Face Registration Modal State
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formNisn, setFormNisn] = useState('');
  const [formRfidTag, setFormRfidTag] = useState('');
  const [formClass, setFormClass] = useState<ClassLevel>('SD');
  const [formDorm, setFormDorm] = useState('');
  const [isManualDormMode, setIsManualDormMode] = useState(false);
  const [formCaretaker, setFormCaretaker] = useState('');
  const [formHeight, setFormHeight] = useState('');
  const [formWeight, setFormWeight] = useState('');
  const [formShirtSize, setFormShirtSize] = useState('');
  const [formPantsSize, setFormPantsSize] = useState('');
  const [formGender, setFormGender] = useState<'L' | 'P' | 'Laki-Laki' | 'Perempuan'>('Laki-Laki');
  const [formParentPhone, setFormParentPhone] = useState('');
  const [formBirthDate, setFormBirthDate] = useState('');

  // Parent Summons Generator Modal State
  const [isSummonsModalOpen, setIsSummonsModalOpen] = useState(false);
  const [selectedSummonsViolation, setSelectedSummonsViolation] = useState<Violation | null>(null);

  // Clean dorm & wali asuh list (consolidated)
  const dormList = useMemo(() => consolidateDormList(config.dormList || ['Asrama Terpadu']), [config.dormList]);
  const cleanWaliAsuh = (config.waliAsuhList || []).map((w) => w.split('|')[0].trim());

  // List of all unique dorms from both config and existing students (consolidated into single dorms)
  const availableDorms = useMemo(() => {
    return consolidateDormList([
      ...(config.dormList || []),
      ...students.map((s) => s.dorm)
    ]);
  }, [config.dormList, students]);

  // List of all unique classes from students & standard levels
  const availableClasses = useMemo(() => {
    const set = new Set<string>(['SD', 'SMP', 'SMA']);
    students.forEach((s) => {
      if (s.class && String(s.class).trim()) set.add(String(s.class).trim().toUpperCase());
    });
    return Array.from(set);
  }, [students]);

  // Filtered student list for selector
  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return students.filter((s) => {
      const matchQuery =
        !q ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.id && String(s.id).toLowerCase().includes(q)) ||
        (s.rfidTag && String(s.rfidTag).toLowerCase().includes(q)) ||
        (s.class && String(s.class).toLowerCase().includes(q)) ||
        (s.dorm && String(s.dorm).toLowerCase().includes(q)) ||
        (s.caretaker && String(s.caretaker).toLowerCase().includes(q)) ||
        (s.parentName && String(s.parentName).toLowerCase().includes(q)) ||
        (s.parentPhone && String(s.parentPhone).toLowerCase().includes(q));

      const matchClass =
        !classFilter ||
        String(s.class).trim().toUpperCase() === String(classFilter).trim().toUpperCase();

      const canonicalStudentDorm = getCanonicalDormName(s.dorm, availableDorms);
      const matchDorm =
        !dormFilter ||
        canonicalStudentDorm.toLowerCase() === String(dormFilter).trim().toLowerCase() ||
        String(s.dorm || '').trim().toLowerCase() === String(dormFilter).trim().toLowerCase();

      return matchQuery && matchClass && matchDorm;
    });
  }, [students, searchQuery, classFilter, dormFilter, availableDorms]);

  // Current Selected Student Object
  const currentStudent = useMemo(() => {
    if (students.length === 0) return null;
    // 1. First search in filtered list
    const foundInFiltered = filteredStudents.find(
      (s) => String(s.id).trim().toLowerCase() === String(selectedStudentId).trim().toLowerCase()
    );
    if (foundInFiltered) return foundInFiltered;

    // 2. If filtered list has results but current selection doesn't match, choose first filtered student
    if (filteredStudents.length > 0) {
      return filteredStudents[0];
    }

    // 3. If filtered list is empty, fallback to find in full students list
    const foundInAll = students.find(
      (s) => String(s.id).trim().toLowerCase() === String(selectedStudentId).trim().toLowerCase()
    );
    return foundInAll || null;
  }, [filteredStudents, students, selectedStudentId]);

  // Synchronize selectedStudentId whenever currentStudent changes
  useEffect(() => {
    if (currentStudent && String(currentStudent.id).trim() !== String(selectedStudentId).trim()) {
      setSelectedStudentId(currentStudent.id);
    }
  }, [currentStudent, selectedStudentId]);

  // Navigation Index based on filtered list
  const currentFilteredIndex = useMemo(() => {
    if (!currentStudent || filteredStudents.length === 0) return -1;
    return filteredStudents.findIndex(
      (s) => String(s.id).trim().toLowerCase() === String(currentStudent.id).trim().toLowerCase()
    );
  }, [filteredStudents, currentStudent]);

  const handlePrevStudent = () => {
    if (currentFilteredIndex > 0) {
      setSelectedStudentId(filteredStudents[currentFilteredIndex - 1].id);
    }
  };

  const handleNextStudent = () => {
    if (currentFilteredIndex >= 0 && currentFilteredIndex < filteredStudents.length - 1) {
      setSelectedStudentId(filteredStudents[currentFilteredIndex + 1].id);
    }
  };

  // Connected Student Data
  const studentViolations = useMemo(() => {
    if (!currentStudent) return [];
    return effectiveViolations
      .filter((v) => String(v.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [effectiveViolations, currentStudent]);

  const studentProfileNotes = useMemo(() => {
    if (!currentStudent) return [];
    return effectiveProfileNotes
      .filter((n) => String(n.studentId).trim().toLowerCase() === String(currentStudent.id).trim().toLowerCase())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [effectiveProfileNotes, currentStudent]);

  const studentDisciplineScore = useMemo(() => {
    if (!currentStudent) {
      return { score: 100, status: config.disciplineThresholds?.[0], totalDeducted: 0, violationCount: 0, filteredViolations: [] };
    }
    return calculateStudentDisciplineScore(
      currentStudent.id,
      effectiveViolations,
      config,
      config.semester || 'Genap',
      config.academicYear || '2025/2026',
      currentStudent.name
    );
  }, [currentStudent, effectiveViolations, config]);

  const totalPositiveBonus = useMemo(() => {
    return studentProfileNotes.reduce((sum, item) => sum + (Number(item.pointsBonus) || 0), 0);
  }, [studentProfileNotes]);

  const netGoodProfileScore = useMemo(() => {
    return Math.min(100, Math.max(0, studentDisciplineScore.score + totalPositiveBonus));
  }, [studentDisciplineScore.score, totalPositiveBonus]);

  const currentStudentJSONArchive = useMemo(() => {
    if (!currentStudent) return null;
    return buildStudentProfileJSONArchive(
      currentStudent,
      effectiveViolations,
      effectiveProfileNotes,
      dailyJournals,
      counseling,
      medicalRecords,
      leaves,
      config
    );
  }, [
    currentStudent,
    effectiveViolations,
    effectiveProfileNotes,
    dailyJournals,
    counseling,
    medicalRecords,
    leaves,
    config,
  ]);

  const studentJournals = useMemo(() => {
    if (!currentStudent) return [];
    return dailyJournals
      .filter((j) => String(j.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [dailyJournals, currentStudent]);

  const studentReport = useMemo(() => {
    if (!currentStudent) return null;
    return reports[currentStudent.id] || null;
  }, [reports, currentStudent]);

  const studentCounseling = useMemo(() => {
    if (!currentStudent) return [];
    return counseling
      .filter((c) => String(c.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [counseling, currentStudent]);

  const studentPsychology = useMemo(() => {
    if (!currentStudent || !psychologicalAssessments) return [];
    return psychologicalAssessments
      .filter((p) => String(p.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [psychologicalAssessments, currentStudent]);

  const studentMedical = useMemo(() => {
    if (!currentStudent) return [];
    return medicalRecords
      .filter((m) => String(m.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [medicalRecords, currentStudent]);

  const studentLeaves = useMemo(() => {
    if (!currentStudent) return [];
    return leaves
      .filter((l) => String(l.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.leaveDate).getTime() - new Date(a.leaveDate).getTime());
  }, [leaves, currentStudent]);

  const studentAttendance = useMemo(() => {
    if (!currentStudent) return [];
    return prayerAttendance
      .filter((p) => String(p.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [prayerAttendance, currentStudent]);

  const studentMenstruation = useMemo(() => {
    if (!currentStudent) return [];
    return menstruationRecords
      .filter((m) => String(m.studentId).trim() === String(currentStudent.id).trim())
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  }, [menstruationRecords, currentStudent]);

  // Overall Statistics
  const journalStats = useMemo(() => {
    if (studentJournals.length === 0) return { totalDays: 0, avgCompleted: 0, complianceRate: 0 };
    let totalCompleted = 0;
    let totalTasks = 0;
    studentJournals.forEach((j) => {
      totalCompleted += j.tasksCompleted || 0;
      totalTasks += j.totalTasks || 8;
    });
    const avgCompleted = (totalCompleted / studentJournals.length).toFixed(1);
    const complianceRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;
    return { totalDays: studentJournals.length, avgCompleted, complianceRate };
  }, [studentJournals]);

  const attendanceStats = useMemo(() => {
    if (studentAttendance.length === 0) return { totalSessions: 0, presentCount: 0, rate: 100 };
    const presentCount = studentAttendance.filter((a) => a.status === 'Hadir').length;
    const rate = Math.round((presentCount / studentAttendance.length) * 100);
    return { totalSessions: studentAttendance.length, presentCount, rate };
  }, [studentAttendance]);

  // BMI Calculation
  const bmiInfo = useMemo(() => {
    if (!currentStudent?.height || !currentStudent?.weight) return null;
    const heightInMeters = currentStudent.height / 100;
    const bmi = +(currentStudent.weight / (heightInMeters * heightInMeters)).toFixed(1);
    let category = 'Ideal / Normal';
    let colorClass = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (bmi < 18.5) {
      category = 'Kurang Berat Badan';
      colorClass = 'text-amber-700 bg-amber-50 border-amber-200';
    } else if (bmi >= 25 && bmi < 30) {
      category = 'Kelebihan Berat Badan';
      colorClass = 'text-amber-700 bg-amber-50 border-amber-200';
    } else if (bmi >= 30) {
      category = 'Obesitas';
      colorClass = 'text-red-700 bg-red-50 border-red-200';
    }
    return { bmi, category, colorClass };
  }, [currentStudent]);

  // Quick Daily Checklist Save
  const handleSaveQuickChecklist = () => {
    if (!currentStudent || !onSaveJournal) return;

    let completedTasksCount = 0;
    const tasksSnapshot = ROUTINE_TASKS.map((item) => {
      const isDone = !!quickTaskStates[item.id];
      if (isDone) completedTasksCount++;
      return { task: item.task, done: isDone };
    });

    const date = new Date().toISOString().split('T')[0];
    const newJournal: DailyJournal = {
      id: `jnl-${Date.now()}`,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      date,
      timeRange: `${checklistTimeStart} - ${checklistTimeEnd}`,
      tasksCompleted: completedTasksCount,
      totalTasks: ROUTINE_TASKS.length,
      notes: checklistNotes.trim() || 'Pemeriksaan rutin keasramaan terpadu.',
      tasksSnapshot
    };

    onSaveJournal(newJournal);
    setIsQuickChecklistOpen(false);
    setChecklistNotes('');
    setQuickTaskStates({});
    onShowToast('Ceklist Disimpan', `Jurnal harian untuk ${currentStudent.name} berhasil dicatat.`, 'success');
  };

  // --- HANDLERS FOR RIWAYAT PROFIL BAIK, PELANGGARAN & CATATAN (JSON STORAGE) ---
  const applyGoodProfileQuickPreset = (presetId: string) => {
    const preset = GOOD_PROFILE_QUICK_PRESETS.find((p) => p.id === presetId);
    if (!preset || !currentStudent) return;
    setNoteCategory(preset.category);
    setNoteTitle(preset.title);
    setNoteDescription(preset.description);
    setNotePointsBonus(preset.pointsBonus);
    setNoteFollowUp(preset.followUp);
    if (!noteRecorderName) {
      setNoteRecorderName(defaultLoggedRecorder || currentStudent.caretaker || config.waliAsrama || 'Wali Asuh');
    }
    onShowToast('Auto-Fill Profil Baik', `Contoh catatan "${preset.label}" dimuat ke kolom form.`, 'info');
  };

  const handleSaveGoodProfileNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent) return;
    if (!noteTitle.trim() || !noteDescription.trim()) {
      onShowToast('Kolom Belum Lengkap', 'Judul catatan dan uraian keterangan wajib diisi.', 'warning');
      return;
    }

    const isEdit = !!editingNoteId;
    const newNote: StudentProfileHistoryNote = {
      id: editingNoteId || `PRF-NOTE-${Date.now()}`,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      studentClass: currentStudent.class,
      studentDorm: currentStudent.dorm,
      date: noteDate || new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      category: noteCategory,
      title: noteTitle.trim(),
      description: noteDescription.trim(),
      pointsBonus: Number(notePointsBonus) || 0,
      followUpOrAppreciation: noteFollowUp.trim() || 'Tercatat dalam arsip JSON portofolio siswa.',
      recorderName: noteRecorderName.trim() || defaultLoggedRecorder || currentStudent.caretaker || config.waliAsrama || 'Wali Asuh',
      semester: config.semester || 'Genap',
      academicYear: config.academicYear || '2025/2026',
      createdAt: new Date().toISOString(),
    };

    if (onSaveProfileNote) {
      onSaveProfileNote(newNote, isEdit);
    } else {
      setLocalProfileNotes((prev) => {
        const next = isEdit ? prev.map((n) => (n.id === newNote.id ? newNote : n)) : [newNote, ...prev];
        saveStudentProfileNotes(next);
        autoSaveJSONSnapshot();
        return next;
      });
    }

    setEditingNoteId(null);
    setNoteTitle('');
    setNoteDescription('');
    setNoteFollowUp('');
    onShowToast(
      isEdit ? 'Catatan Profil Diperbarui' : 'Tersimpan ke JSON',
      `Catatan profil baik "${newNote.title}" berhasil disimpan ke database JSON.`,
      'success'
    );
  };

  const handleEditGoodProfileNote = (note: StudentProfileHistoryNote) => {
    setHistoryInputMode('good_note');
    setEditingNoteId(note.id);
    setNoteDate(note.date);
    setNoteCategory(note.category);
    setNoteTitle(note.title);
    setNoteDescription(note.description);
    setNotePointsBonus(note.pointsBonus ?? 10);
    setNoteFollowUp(note.followUpOrAppreciation || '');
    setNoteRecorderName(note.recorderName || '');
    onShowToast('Mode Edit Catatan', `Memuat catatan "${note.title}" ke form inline.`, 'info');
  };

  const handleRemoveGoodProfileNote = async (note: StudentProfileHistoryNote) => {
    const ok = await onAskConfirm(
      'Hapus Catatan Profil?',
      `Apakah Anda yakin ingin menghapus catatan "${note.title}" dari riwayat JSON siswa?`
    );
    if (!ok) return;
    if (onDeleteProfileNote) {
      onDeleteProfileNote(note.id);
    } else {
      setLocalProfileNotes((prev) => {
        const next = prev.filter((n) => n.id !== note.id);
        saveStudentProfileNotes(next);
        autoSaveJSONSnapshot();
        return next;
      });
    }
    onShowToast('Catatan Dihapus', 'Catatan profil berhasil dihapus dari database JSON.', 'info');
  };

  const handleSaveInlineViolation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent) return;
    if (!vText.trim()) {
      onShowToast('Kolom Belum Lengkap', 'Bentuk pelanggaran wajib diisi.', 'warning');
      return;
    }

    const isEdit = !!editingViolationId;
    const newViolation: Violation = {
      id: editingViolationId || `V-JSON-${Date.now()}`,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      date: vDate || new Date().toISOString().split('T')[0],
      level: vLevel,
      violation: vText.trim(),
      sanction: vSanction.trim() || 'Teguran lisan & pembinaan wali asuh',
      note: vNote.trim() || 'Tercatat melalui riwayat profil terpadu.',
      reporter: vReporter.trim() || currentStudent.caretaker || config.waliAsrama || 'Wali Asuh',
      semester: config.semester || 'Genap',
      academicYear: config.academicYear || '2025/2026',
    };

    if (onSaveViolation) {
      onSaveViolation(newViolation, isEdit);
    } else {
      const next = isEdit
        ? effectiveViolations.map((v) => (v.id === newViolation.id ? newViolation : v))
        : [newViolation, ...effectiveViolations];
      setLocalViolationsOverride(next);
      saveViolations(next);
      autoSaveJSONSnapshot();
    }

    setEditingViolationId(null);
    setVText('');
    setVNote('');
    onShowToast(
      isEdit ? 'Pelanggaran Diperbarui' : 'Pelanggaran Tersimpan di JSON',
      `Catatan pelanggaran untuk ${currentStudent.name} berhasil disimpan ke JSON.`,
      'success'
    );
  };

  const handleEditInlineViolation = (v: Violation) => {
    setHistoryInputMode('violation');
    setEditingViolationId(v.id);
    setVDate(v.date);
    setVLevel(v.level);
    setVText(v.violation);
    setVSanction(v.sanction || '');
    setVNote(v.note || '');
    setVReporter(v.reporter || '');
    onShowToast('Mode Edit Pelanggaran', `Memuat data pelanggaran "${v.violation}" ke form inline.`, 'info');
  };

  const handleRemoveInlineViolation = async (v: Violation) => {
    const ok = await onAskConfirm(
      'Hapus Catatan Pelanggaran?',
      `Apakah Anda yakin ingin menghapus catatan pelanggaran "${v.violation}" dari riwayat JSON?`
    );
    if (!ok) return;
    if (onDeleteViolation) {
      onDeleteViolation(v.id);
    } else {
      const next = effectiveViolations.filter((item) => item.id !== v.id);
      setLocalViolationsOverride(next);
      saveViolations(next);
      autoSaveJSONSnapshot();
    }
    onShowToast('Pelanggaran Dihapus', 'Data pelanggaran berhasil dihapus dari arsip JSON.', 'info');
  };

  const handleCopyStudentJSON = () => {
    if (!currentStudentJSONArchive) return;
    navigator.clipboard.writeText(JSON.stringify(currentStudentJSONArchive, null, 2));
    onShowToast(
      'JSON Disalin ke Clipboard',
      `Data JSON riwayat profil & pelanggaran ${currentStudent?.name} berhasil disalin.`,
      'success'
    );
  };

  const handleImportProfileJSONFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = String(ev.target?.result || '');
        const parsed = JSON.parse(text);

        let importedNotes: StudentProfileHistoryNote[] = [];
        let importedViolations: Violation[] = [];

        // Support single student archive format, full all-students archive format, or full DB backup format
        if (Array.isArray(parsed.profileHistoryNotes)) {
          importedNotes = parsed.profileHistoryNotes;
        } else if (Array.isArray(parsed.studentProfileNotes)) {
          importedNotes = parsed.studentProfileNotes;
        } else if (Array.isArray(parsed.studentProfiles)) {
          parsed.studentProfiles.forEach((sp: any) => {
            if (Array.isArray(sp.profileHistoryNotes)) {
              importedNotes.push(...sp.profileHistoryNotes);
            }
            if (Array.isArray(sp.violations)) {
              importedViolations.push(...sp.violations);
            }
          });
        }

        if (Array.isArray(parsed.violations)) {
          importedViolations.push(...parsed.violations);
        }

        if (importedNotes.length === 0 && importedViolations.length === 0) {
          onShowToast(
            'File JSON Kosong / Tidak Sesuai',
            'File JSON tidak berisi data profileHistoryNotes atau violations.',
            'warning'
          );
          return;
        }

        // Merge notes by ID
        if (importedNotes.length > 0) {
          const mergedNotesMap = new Map<string, StudentProfileHistoryNote>();
          effectiveProfileNotes.forEach((n) => mergedNotesMap.set(n.id, n));
          importedNotes.forEach((n) => {
            if (n && n.id) {
              mergedNotesMap.set(n.id, n);
              if (onSaveProfileNote) onSaveProfileNote(n, false);
            }
          });
          const mergedNotes = Array.from(mergedNotesMap.values());
          setLocalProfileNotes(mergedNotes);
          saveStudentProfileNotes(mergedNotes);
        }

        // Merge violations by ID
        if (importedViolations.length > 0) {
          const mergedVMap = new Map<string, Violation>();
          effectiveViolations.forEach((v) => mergedVMap.set(v.id, v));
          importedViolations.forEach((v) => {
            if (v && v.id) {
              mergedVMap.set(v.id, v);
              if (onSaveViolation) onSaveViolation(v, false);
            }
          });
          const mergedViolations = Array.from(mergedVMap.values());
          setLocalViolationsOverride(mergedViolations);
          saveViolations(mergedViolations);
        }

        autoSaveJSONSnapshot();
        onShowToast(
          'Impor JSON Berhasil!',
          `Berhasil memulihkan ${importedNotes.length} catatan profil & ${importedViolations.length} catatan pelanggaran dari file JSON.`,
          'success'
        );
      } catch (err) {
        onShowToast('Gagal Membaca JSON', 'Format file JSON tidak valid.', 'error');
      } finally {
        if (jsonFileInputRef.current) jsonFileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  // Open Edit Modal
  const handleOpenEditModal = () => {
    if (!currentStudent) return;
    setFormName(currentStudent.name);
    setFormNisn(currentStudent.id);
    setFormRfidTag(currentStudent.rfidTag || '');
    setFormClass(currentStudent.class);
    const studentDorm = currentStudent.dorm || dormList[0] || 'Asrama Terpadu';
    setFormDorm(studentDorm);
    const isStandard = dormList.includes(studentDorm);
    setIsManualDormMode(!isStandard);
    setFormCaretaker(currentStudent.caretaker || cleanWaliAsuh[0] || '');
    setFormHeight(currentStudent.height ? String(currentStudent.height) : '');
    setFormWeight(currentStudent.weight ? String(currentStudent.weight) : '');
    setFormShirtSize(currentStudent.shirtSize || '');
    setFormPantsSize(currentStudent.pantsSize || '');
    setFormGender(currentStudent.gender || 'Laki-Laki');
    setFormParentPhone(currentStudent.parentPhone || '');
    setFormBirthDate(currentStudent.birthDate || '');
    setIsEditModalOpen(true);
  };

  const handleSaveEditedStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent) return;

    if (!formName.trim() || !formNisn.trim()) {
      onShowToast('Form Tidak Lengkap', 'Nama siswa dan NISN/ID wajib diisi.', 'warning');
      return;
    }

    const updatedStudent: Student = {
      ...currentStudent,
      id: formNisn.trim(),
      name: formName.trim(),
      class: formClass,
      dorm: isManualDormMode ? (formDorm.trim() || 'Asrama Terpadu') : getCanonicalDormName(formDorm, availableDorms),
      caretaker: formCaretaker,
      rfidTag: formRfidTag.trim() || undefined,
      height: formHeight ? Number(formHeight) : undefined,
      weight: formWeight ? Number(formWeight) : undefined,
      shirtSize: formShirtSize.trim() || undefined,
      pantsSize: formPantsSize.trim() || undefined,
      gender: formGender,
      parentPhone: formParentPhone.trim() || undefined,
      birthDate: formBirthDate || undefined
    };

    onSaveStudent(updatedStudent, true);
    setIsEditModalOpen(false);
    onShowToast('Data Diperbarui', `Biodata ${formName} berhasil disimpan.`, 'success');
  };

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm max-w-xl mx-auto space-y-4">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Belum Ada Data Murid</h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Tambahkan data murid terlebih dahulu di menu <strong>Data Murid</strong> untuk melihat profil lengkap, foto, dan integrasi riwayat keasramaan.
        </p>
        {onNavigateTab && (
          <button
            onClick={() => onNavigateTab('students')}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-md transition-all inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Buka Data Murid
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. STUDENT SELECTOR & SEARCH BAR */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Left: Quick Search & Filter */}
        <div className="flex flex-1 flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 sm:gap-2.5">
          {onBackToTable && (
            <button
              onClick={onBackToTable}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5 active:scale-95 shrink-0"
              title="Kembali ke Tabel Data Siswa"
            >
              <ArrowLeft className="w-4 h-4" /> Data Siswa
            </button>
          )}

          <div className="relative flex-1 min-w-0 sm:min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama, NISN, RFID, kelas, asrama, wali asuh..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-red-500 focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="flex-1 sm:flex-initial py-2 px-2.5 sm:px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-red-500 focus:outline-none font-medium cursor-pointer"
            >
              <option value="">Semua Jenjang</option>
              {availableClasses.map((cls) => (
                <option key={cls} value={cls}>
                  Jenjang {cls}
                </option>
              ))}
            </select>

            <select
              value={dormFilter}
              onChange={(e) => setDormFilter(e.target.value)}
              className="flex-1 sm:flex-initial py-2 px-2.5 sm:px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-red-500 focus:outline-none font-medium cursor-pointer"
            >
              <option value="">Semua Asrama</option>
              {availableDorms.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {(searchQuery || classFilter || dormFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setClassFilter('');
                  setDormFilter('');
                }}
                className="px-2.5 py-2 bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 shrink-0 active:scale-95"
                title="Reset semua filter"
              >
                <X className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        {/* Right: Active Student Dropdown & Prev/Next */}
        <div className="flex items-center justify-between sm:justify-start gap-1.5 border-t lg:border-t-0 pt-2 lg:pt-0 border-slate-100 w-full lg:w-auto">
          <button
            type="button"
            onClick={handlePrevStudent}
            disabled={currentFilteredIndex <= 0}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-xl transition-all active:scale-95 shrink-0"
            title="Siswa Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={currentStudent ? currentStudent.id : ''}
            onChange={(e) => {
              const val = e.target.value;
              if (val) setSelectedStudentId(val);
            }}
            disabled={filteredStudents.length === 0}
            className="flex-1 lg:flex-initial py-2 px-2.5 sm:px-3 bg-red-50 hover:bg-red-100/80 border border-red-200 font-bold text-xs text-red-950 rounded-xl focus:ring-2 focus:ring-red-500 focus:outline-none min-w-0 max-w-full sm:max-w-[260px] truncate cursor-pointer disabled:opacity-50"
          >
            {filteredStudents.length === 0 ? (
              <option value="">Tidak ada siswa</option>
            ) : (
              filteredStudents.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.id} - {st.class})
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            onClick={handleNextStudent}
            disabled={currentFilteredIndex < 0 || currentFilteredIndex >= filteredStudents.length - 1}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:hover:bg-slate-100 rounded-xl transition-all active:scale-95 shrink-0"
            title="Siswa Berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="text-[11px] font-bold text-slate-500 pl-1 whitespace-nowrap shrink-0">
            {filteredStudents.length > 0
              ? `${currentFilteredIndex + 1}/${filteredStudents.length}`
              : `0/${students.length}`}
          </span>
        </div>
      </div>

      {!currentStudent && (
        <div className="bg-white rounded-3xl p-10 border border-slate-200 shadow-sm text-center max-w-lg mx-auto space-y-4 my-8">
          <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <Search className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Siswa Tidak Ditemukan</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Tidak ada data siswa yang cocok dengan kriteria filter saat ini.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setClassFilter('');
              setDormFilter('');
            }}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow transition-all inline-flex items-center gap-2 active:scale-95"
          >
            <X className="w-4 h-4" /> Reset Filter & Tampilkan Semua
          </button>
        </div>
      )}

      {currentStudent && (
        <>
          {/* 2. HERO PROFILE BANNER & IDENTITY CARD */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            {/* Top Decorative Header Accent */}
            <div className="h-24 sm:h-28 bg-gradient-to-r from-slate-900 via-red-950 to-slate-900 relative px-4 sm:px-6 py-3 sm:py-4 flex items-end justify-between">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
              <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 text-white/80 text-[11px] sm:text-xs font-semibold truncate">
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span className="truncate">Portofolio Keasramaan Terpadu • Sekolah Rakyat 31 Palembang</span>
              </div>
              <div className="relative z-10 hidden sm:flex items-center gap-2 shrink-0">
                <span className="px-3 py-1 bg-white/10 backdrop-blur-md text-white text-[11px] font-bold rounded-full border border-white/20">
                  {config.semester || 'Genap'} • TA {config.academicYear || '2025/2026'}
                </span>
              </div>
            </div>

            {/* Profile Content Body */}
            <div className="p-4 sm:p-6 md:p-8 pt-0 -mt-10 sm:-mt-12 relative z-20">
              <div className="flex flex-col lg:flex-row items-center sm:items-start lg:items-end justify-between gap-5 sm:gap-6 pb-5 sm:pb-6 border-b border-slate-100">
                {/* Avatar & Main Info */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 w-full text-center sm:text-left">
                  {/* Avatar Container */}
                  <div className="shrink-0">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-2xl sm:rounded-3xl border-4 border-white shadow-xl bg-gradient-to-br from-red-600 to-red-800 text-white flex items-center justify-center font-extrabold text-2xl sm:text-3xl md:text-4xl shadow-red-900/20 overflow-hidden relative">
                      {currentStudent.photo ? (
                        <img src={currentStudent.photo} alt={currentStudent.name} className="w-full h-full object-cover" />
                      ) : (
                        currentStudent.name.charAt(0).toUpperCase()
                      )}
                    </div>
                  </div>

                  {/* Student Title & Badges */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
                      <span className="px-2.5 py-0.5 bg-red-100 text-red-800 font-bold text-xs rounded-lg">
                        Kelas {currentStudent.class}
                      </span>
                      <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 font-semibold text-xs rounded-lg flex items-center gap-1">
                        <Home className="w-3 h-3 text-slate-500" /> {currentStudent.dorm}
                      </span>
                      {currentStudent.rfidTag && (
                        <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono text-xs font-bold rounded-lg flex items-center gap-1">
                          <QrCode className="w-3 h-3 text-indigo-500" /> RFID: {currentStudent.rfidTag}
                        </span>
                      )}
                      {currentStudent.faceDescriptor && currentStudent.faceDescriptor.length === 128 && (
                        <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Face ID Aktif
                        </span>
                      )}
                    </div>

                    <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                      {currentStudent.name}
                    </h1>

                    <div className="text-xs text-slate-500 flex flex-wrap items-center justify-center sm:justify-start gap-x-3 sm:gap-x-4 gap-y-1">
                      <span>NISN / ID: <strong className="text-slate-800 font-mono">{currentStudent.id}</strong></span>
                      <span>•</span>
                      <span>Wali Asuh: <strong className="text-slate-800">{currentStudent.caretaker || '-'}</strong></span>
                      {currentStudent.gender && (
                        <>
                          <span>•</span>
                          <span>JK: <strong className="text-slate-800">{currentStudent.gender}</strong></span>
                        </>
                      )}
                      {currentStudent.parentPhone && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1 text-emerald-700 font-medium">
                            <Phone className="w-3 h-3" /> {currentStudent.parentPhone}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-4 lg:flex lg:flex-wrap items-center gap-2 w-full lg:w-auto">
                  <button
                    onClick={() => setIsFaceModalOpen(true)}
                    className={`px-3.5 py-2.5 sm:py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer ${
                      currentStudent.faceDescriptor && currentStudent.faceDescriptor.length === 128
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                    }`}
                    title="Pendaftaran & Pengaturan Biometrik Wajah AI"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{currentStudent.faceDescriptor && currentStudent.faceDescriptor.length === 128 ? 'Kelola Face ID' : 'Daftar Face ID'}</span>
                  </button>

                  <button
                    onClick={handleOpenEditModal}
                    className="px-3.5 py-2.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-slate-600" /> Edit Biodata
                  </button>

                  <button
                    onClick={() => generateStudentCardPDF(currentStudent, config)}
                    className="px-3.5 py-2.5 sm:py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    title="Cetak KTA Kartu Siswa & QR"
                  >
                    <QrCode className="w-3.5 h-3.5 text-amber-400" /> Cetak KTA
                  </button>

                  <button
                    onClick={() =>
                      generateStudentViolationHistoryPDF(currentStudent, violations, config)
                    }
                    className="px-3.5 py-2.5 sm:py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    title="Cetak Buku Historis Pelanggaran PDF"
                  >
                    <Printer className="w-3.5 h-3.5" /> Cetak Historis
                  </button>
                </div>
              </div>

              {/* Physical Biometrics & Uniform Badges */}
              <div className="mt-4 sm:mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 text-center">
                  <span className="text-[10px] font-semibold text-slate-500 block uppercase">Tinggi Badan</span>
                  <span className="text-sm sm:text-base font-bold text-slate-800">
                    {currentStudent.height ? `${currentStudent.height} cm` : '-'}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200/70 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 text-center">
                  <span className="text-[10px] font-semibold text-slate-500 block uppercase">Berat Badan</span>
                  <span className="text-sm sm:text-base font-bold text-slate-800">
                    {currentStudent.weight ? `${currentStudent.weight} kg` : '-'}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200/70 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 text-center">
                  <span className="text-[10px] font-semibold text-slate-500 block uppercase">Status BMI</span>
                  <span className={`text-xs font-bold block truncate mt-0.5 ${bmiInfo ? bmiInfo.category.includes('Normal') ? 'text-emerald-700' : 'text-amber-700' : 'text-slate-400'}`}>
                    {bmiInfo ? `${bmiInfo.bmi} (${bmiInfo.category})` : '-'}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200/70 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 text-center">
                  <span className="text-[10px] font-semibold text-slate-500 block uppercase">Ukuran Baju</span>
                  <span className="text-sm sm:text-base font-bold text-slate-800">
                    {currentStudent.shirtSize || '-'}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200/70 rounded-xl sm:rounded-2xl p-2.5 sm:p-3 text-center col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-semibold text-slate-500 block uppercase">Ukuran Celana</span>
                  <span className="text-sm sm:text-base font-bold text-slate-800">
                    {currentStudent.pantsSize || '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. 4-PILLAR KPI SUMMARY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* 1. Discipline Score KPI */}
            <div
              onClick={() => setActiveSubTab('violations')}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs hover:border-red-300 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Skor Disiplin</span>
                <div className="p-2 bg-red-50 text-red-600 rounded-xl group-hover:scale-110 transition-transform">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900">
                  {studentDisciplineScore.score}
                </span>
                <span className="text-xs text-slate-400 font-bold">/ 100</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] font-bold text-red-600">
                  {studentDisciplineScore.status?.label || 'Sangat Baik'}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {studentViolations.length} Kasus Tercatat
                </span>
              </div>
            </div>

            {/* 2. Daily Checklist Compliance KPI */}
            <div
              onClick={() => setActiveSubTab('checklist')}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ceklist Harian</span>
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:scale-110 transition-transform">
                  <CheckSquare className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900">
                  {journalStats.complianceRate}%
                </span>
                <span className="text-xs text-slate-400 font-bold">Kepatuhan</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-700">
                  Rata-rata {journalStats.avgCompleted} / 8 Tugas
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {journalStats.totalDays} Hari Terisi
                </span>
              </div>
            </div>

            {/* 3. Report Card Status KPI */}
            <div
              onClick={() => setActiveSubTab('report-card')}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rapor Keasramaan</span>
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl group-hover:scale-110 transition-transform">
                  <FileSignature className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                  {studentReport ? 'Terbit & Tercatat' : 'Belum Terisi'}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-700">
                  {studentReport ? `${Object.keys(studentReport.grades || {}).length} Kategori Dinilai` : 'Siap Diinput'}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  Semester {config.semester || 'Genap'}
                </span>
              </div>
            </div>

            {/* 4. Attendance & Health KPI */}
            <div
              onClick={() => setActiveSubTab('attendance')}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Presensi Sholat</span>
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl group-hover:scale-110 transition-transform">
                  <QrCode className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900">
                  {attendanceStats.rate}%
                </span>
                <span className="text-xs text-slate-400 font-bold">Kehadiran</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-blue-700">
                  {attendanceStats.presentCount} / {attendanceStats.totalSessions} Sesi
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {studentMedical.length} Rekam Medis
                </span>
              </div>
            </div>
          </div>

          {/* 4. TAB NAVIGATION STRIP */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
            <button
              onClick={() => setActiveSubTab('overview')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                activeSubTab === 'overview'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Ringkasan Terpadu
            </button>

            <button
              onClick={() => setActiveSubTab('profile-json')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                activeSubTab === 'profile-json'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <Database className="w-3.5 h-3.5" /> Riwayat Profil Baik, Pelanggaran & JSON ({studentProfileNotes.length + studentViolations.length})
            </button>

            <button
              onClick={() => setActiveSubTab('violations')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                activeSubTab === 'violations'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Pelanggaran ({studentViolations.length})
            </button>

            <button
              onClick={() => setActiveSubTab('checklist')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeSubTab === 'checklist'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" /> Ceklist Harian ({studentJournals.length})
            </button>

            <button
              onClick={() => setActiveSubTab('report-card')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeSubTab === 'report-card'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileSignature className="w-3.5 h-3.5" /> Rapor Keasramaan
            </button>

            <button
              onClick={() => setActiveSubTab('counseling')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeSubTab === 'counseling'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Konseling BK ({studentCounseling.length})
            </button>

            <button
              onClick={() => setActiveSubTab('psychology')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeSubTab === 'psychology'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Brain className="w-3.5 h-3.5" /> Asesmen Jiwa & Psikologi ({studentPsychology.length})
            </button>

            <button
              onClick={() => setActiveSubTab('medical')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeSubTab === 'medical'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" /> UKS & Kesehatan ({studentMedical.length})
            </button>

            <button
              onClick={() => setActiveSubTab('leaves')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeSubTab === 'leaves'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <DoorOpen className="w-3.5 h-3.5" /> Izin Keluar ({studentLeaves.length})
            </button>

            <button
              onClick={() => setActiveSubTab('attendance')}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap flex items-center gap-2 ${
                activeSubTab === 'attendance'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" /> Presensi Sholat ({studentAttendance.length})
            </button>
          </div>

          {/* 5. TAB CONTENT CONTAINER */}
          <div className="space-y-6">
            {/* === SUB-TAB 1: RINGKASAN TERPADU (OVERVIEW) === */}
            {activeSubTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Discipline & Habits Snapshot */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Discipline Status Card */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-red-50 text-red-600 rounded-xl">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800 text-sm">Status Ketertiban & Disiplin Siswa</h3>
                          <p className="text-xs text-slate-500">
                            Poin Akumulasi: <strong className="text-red-700">{studentDisciplineScore.totalDeducted} Poin Pelanggaran</strong>
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => generateStudentViolationHistoryPDF(currentStudent, violations, config)}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" /> Cetak Historis PDF
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>Skor Integritas Disiplin</span>
                        <span className="text-red-700 font-bold">{studentDisciplineScore.score} / 100</span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            studentDisciplineScore.score >= 80
                              ? 'bg-emerald-500'
                              : studentDisciplineScore.score >= 60
                              ? 'bg-amber-500'
                              : 'bg-red-600'
                          }`}
                          style={{ width: `${studentDisciplineScore.score}%` }}
                        />
                      </div>
                    </div>

                    {/* Recent 3 Violations */}
                    {studentViolations.length > 0 ? (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                          Catatan Pelanggaran Terakhir
                        </span>
                        <div className="space-y-2">
                          {studentViolations.slice(0, 3).map((v) => (
                            <div
                              key={v.id}
                              className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 bg-red-100 text-red-800 font-bold rounded text-[10px]">
                                    Tingkat {v.level}
                                  </span>
                                  <span className="font-bold text-slate-800">{v.violation}</span>
                                </div>
                                <p className="text-slate-500 text-[11px]">
                                  Sanksi: <strong className="text-slate-700">{v.sanction || '-'}</strong>
                                </p>
                              </div>
                              <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                                {formatDateIndonesian(v.date, false)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Siswa teladan! Tidak ada catatan pelanggaran tata tertib pada semester ini.</span>
                      </div>
                    )}
                  </div>

                  {/* Daily Habits & Checklist Snapshot */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                          <CheckSquare className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800 text-sm">Aktivitas & Ceklist Harian Asrama</h3>
                          <p className="text-xs text-slate-500">
                            Kepatuhan Rata-rata: <strong className="text-emerald-700">{journalStats.complianceRate}%</strong>
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setIsQuickChecklistOpen(true)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" /> Catat Ceklist Hari Ini
                      </button>
                    </div>

                    {studentJournals.length > 0 ? (
                      <div className="space-y-3">
                        {studentJournals.slice(0, 3).map((j) => (
                          <div key={j.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-800">
                                {formatDateIndonesian(j.date, true)} ({j.timeRange})
                              </span>
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] rounded-full">
                                {j.tasksCompleted} / {j.totalTasks} Tugas Selesai
                              </span>
                            </div>

                            {j.notes && (
                              <p className="text-[11px] text-slate-600 italic bg-white p-2 rounded-lg border border-slate-100">
                                "{j.notes}"
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl text-xs text-center space-y-2">
                        <p>Belum ada rekaman jurnal ceklist harian untuk siswa ini.</p>
                        <button
                          onClick={() => setIsQuickChecklistOpen(true)}
                          className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl"
                        >
                          Catat Sekarang
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Col: Report Card & Quick Actions */}
                <div className="space-y-6">
                  {/* Report Card Snapshot */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-500" />
                        <h3 className="font-bold text-slate-800 text-sm">Rapor Asrama</h3>
                      </div>
                      {studentReport && (
                        <button
                          onClick={() =>
                            printReportCardPDF(
                              currentStudent,
                              studentReport,
                              studentViolations,
                              config,
                              studentCounseling,
                              studentMedical
                            )
                          }
                          className="p-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg transition-colors"
                          title="Cetak Rapor PDF"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {studentReport ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(studentReport.grades || {}).map(([catKey, grade]) => (
                            <div key={catKey} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                              <span className="text-[10px] font-semibold text-slate-500 block truncate capitalize">
                                {catKey}
                              </span>
                              <span className="text-lg font-black text-amber-600">{grade || '-'}</span>
                            </div>
                          ))}
                        </div>

                        {studentReport.specialNote && (
                          <div className="p-3 bg-amber-50/60 border border-amber-200/70 rounded-xl text-xs space-y-1">
                            <span className="text-[10px] font-bold text-amber-900 uppercase">Catatan Wali Asuh:</span>
                            <p className="text-slate-700 italic text-[11px]">{studentReport.specialNote}</p>
                          </div>
                        )}

                        <button
                          onClick={() =>
                            printReportCardPDF(
                              currentStudent,
                              studentReport,
                              studentViolations,
                              config,
                              studentCounseling,
                              studentMedical
                            )
                          }
                          className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
                        >
                          <Printer className="w-3.5 h-3.5" /> Cetak Rapor Keasramaan (PDF)
                        </button>
                      </div>
                    ) : (
                      <div className="p-5 bg-slate-50 border border-slate-200 text-slate-500 rounded-xl text-xs text-center space-y-2">
                        <p>Rapor keasramaan semester ini belum diisi.</p>
                        {onNavigateTab && (
                          <button
                            onClick={() => onNavigateTab('report-card')}
                            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all"
                          >
                            Buka Menu Rapor
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Medical & Leave Snapshot */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <Activity className="w-4 h-4 text-slate-600" /> Ringkasan Medis & Izin
                    </h3>

                    <div className="space-y-2 text-xs text-slate-600">
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span>Total Kunjungan UKS</span>
                        <strong className="text-slate-800 font-bold">{studentMedical.length} Kali</strong>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span>Surat Izin Keluar Aktif</span>
                        <strong className="text-slate-800 font-bold">
                          {studentLeaves.filter((l) => l.status === 'Active').length} Izin
                        </strong>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                        <span>Sesi Bimbingan BK</span>
                        <strong className="text-slate-800 font-bold">{studentCounseling.length} Sesi</strong>
                      </div>
                    </div>
                  </div>

                  {/* Menstruation Records Snapshot (For Female Students) */}
                  {true && (
                    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <HeartPulse className="w-5 h-5 text-rose-500" />
                          <h3 className="font-bold text-slate-800 text-sm">Rekam Menstruasi</h3>
                        </div>
                        {studentMenstruation.length > 0 && (
                          <button
                            onClick={() =>
                              generateSingleStudentMenstruationCardPDF(currentStudent, studentMenstruation, config)
                            }
                            className="p-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg transition-colors"
                            title="Cetak Kartu Rekam PDF"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {studentMenstruation.length > 0 ? (
                        <div className="space-y-3">
                          {studentMenstruation.slice(0, 3).map((m) => (
                            <div key={m.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center text-xs">
                              <div className="space-y-0.5">
                                <span className={`font-bold ${
                                  m.status === 'Suci / Siap Beribadah' ? 'text-emerald-700' :
                                  m.status === 'Masa Bersuci' ? 'text-amber-700' : 'text-rose-700'
                                }`}>
                                  {m.status}
                                </span>
                                <span className="block text-[11px] text-slate-500">
                                  {formatDateIndonesian(m.startDate)} - {m.endDate ? formatDateIndonesian(m.endDate) : 'Sekarang'}
                                </span>
                              </div>
                              <span className="font-bold text-slate-700 text-[10px] bg-white px-2 py-1 rounded border border-slate-200">
                                {m.durationText || (m.durationDays ? `${m.durationDays} Hari` : '-')}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-slate-50 border border-slate-200 text-slate-600 rounded-xl text-xs text-center space-y-2">
                          <p>Belum ada riwayat menstruasi.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick Snapshot: Riwayat Profil Baik & Arsip JSON */}
                  <div className="bg-gradient-to-br from-emerald-900 via-slate-900 to-slate-900 text-white rounded-2xl p-5 border border-emerald-700/50 shadow-md space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-400" />
                        <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-300">
                          Riwayat Profil Baik & JSON
                        </h3>
                      </div>
                      <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-[10px] font-bold">
                        Skor Akhir: {netGoodProfileScore}/100
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Tersimpan <strong>{studentProfileNotes.length} Catatan Profil Baik/Wali Asuh</strong> (+{totalPositiveBonus} poin) & <strong>{studentViolations.length} Pelanggaran</strong> (-{studentDisciplineScore.totalDeducted} poin) di dalam format JSON.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveSubTab('profile-json')}
                        className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Kelola Catatan & JSON
                      </button>
                      {currentStudentJSONArchive && (
                        <button
                          type="button"
                          onClick={() => downloadStudentProfileHistoryJSON(currentStudentJSONArchive)}
                          className="py-2 px-3 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                          title="Unduh File JSON Profil Siswa"
                        >
                          <Download className="w-3.5 h-3.5 text-amber-400" /> JSON
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* === SUB-TAB 1B: RIWAYAT PROFIL BAIK, PELANGGARAN & CATATAN (ARSIP JSON) === */}
            {activeSubTab === 'profile-json' && currentStudent && (
              <div className="space-y-6">
                {/* 1. Banner & JSON Storage Actions */}
                <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-5 sm:p-6 border border-slate-700 shadow-lg space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-black uppercase tracking-wider">
                        <Database className="w-3.5 h-3.5" />
                        Database Riwayat Profil Terpadu (Tersimpan Otomatis di JSON)
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-white">
                        Riwayat Profil Baik, Catatan Wali Asuh & Pelanggaran • {currentStudent.name}
                      </h3>
                      <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                        Seluruh catatan perilaku baik/teladan, prestasi, evaluasi wali asuh, maupun pelanggaran disiplin siswa ini otomatis disimpan dalam struktur JSON. Anda dapat menambah catatan secara langsung di bawah ini, mencetak buku PDF, atau mengunduh/mengimpor file <code className="text-amber-300 font-mono">.json</code>.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {currentStudentJSONArchive && (
                        <>
                          <button
                            type="button"
                            onClick={() => generateStudentComprehensiveProfileHistoryPDF(currentStudentJSONArchive, config)}
                            className="px-3.5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1.5 shadow transition cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                            <span>Cetak Buku Riwayat (PDF)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadStudentProfileHistoryJSON(currentStudentJSONArchive)}
                            className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                            <span>Simpan JSON Siswa Ini</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          downloadAllStudentsProfileHistoryJSON(
                            students,
                            effectiveViolations,
                            effectiveProfileNotes,
                            dailyJournals,
                            counseling,
                            medicalRecords,
                            leaves,
                            config
                          )
                        }
                        className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-amber-400" />
                        <span>JSON Semua Siswa</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => jsonFileInputRef.current?.click()}
                        className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-emerald-300" />
                        <span>Impor File JSON</span>
                      </button>
                      <input
                        ref={jsonFileInputRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={handleImportProfileJSONFile}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => setShowRawJsonPreview((prev) => !prev)}
                        className="px-3 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Code2 className="w-4 h-4" />
                        <span>{showRawJsonPreview ? 'Tutup Kode JSON' : 'Lihat Struktur JSON'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Summary Metrics Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-slate-300 font-bold block">
                        Skor Akhir Profil Baik
                      </span>
                      <span className="text-xl font-black text-emerald-400">
                        {netGoodProfileScore} <span className="text-xs font-normal text-slate-300">/ 100</span>
                      </span>
                      <span className="text-[10px] text-slate-300 block mt-0.5">
                        Dasar 100 - {studentDisciplineScore.totalDeducted} + {totalPositiveBonus} Bonus
                      </span>
                    </div>

                    <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold block">
                        Catatan Profil Baik & Wali
                      </span>
                      <span className="text-xl font-black text-white">
                        {studentProfileNotes.length} <span className="text-xs font-normal text-slate-300">Catatan</span>
                      </span>
                      <span className="text-[10px] text-emerald-300 block mt-0.5">
                        Total Apresiasi: +{totalPositiveBonus} Poin
                      </span>
                    </div>

                    <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-rose-300 font-bold block">
                        Riwayat Pelanggaran
                      </span>
                      <span className="text-xl font-black text-rose-400">
                        {studentViolations.length} <span className="text-xs font-normal text-slate-300">Kasus</span>
                      </span>
                      <span className="text-[10px] text-rose-300 block mt-0.5">
                        Pengurangan: -{studentDisciplineScore.totalDeducted} Poin
                      </span>
                    </div>

                    <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3 border border-white/10">
                      <span className="text-[10px] uppercase tracking-wider text-amber-300 font-bold block">
                        Status Penyimpanan JSON
                      </span>
                      <span className="text-sm font-black text-amber-300 block mt-0.5">
                        Aktif & Tersinkronisasi
                      </span>
                      <span className="text-[10px] text-slate-300 block mt-1">
                        Total {effectiveProfileNotes.length + effectiveViolations.length} entri JSON sistem
                      </span>
                    </div>
                  </div>

                  {/* Collapsible Raw JSON Inspector */}
                  {showRawJsonPreview && currentStudentJSONArchive && (
                    <div className="bg-slate-950 rounded-2xl p-4 border border-slate-700 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-2">
                          <Code2 className="w-4 h-4" />
                          <span>Live JSON Data Preview ({currentStudent.name} - {currentStudent.id}.json)</span>
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyStudentJSON}
                          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Salin JSON</span>
                        </button>
                      </div>
                      <pre className="text-[11px] font-mono text-slate-200 overflow-x-auto max-h-72 p-3 bg-slate-900/90 rounded-xl border border-slate-800">
                        {JSON.stringify(currentStudentJSONArchive, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>

                {/* 2. INLINE FORM: INPUT CATATAN PROFIL BAIK / CATATAN WALI ASUH ATAU PELANGGARAN */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-emerald-600" />
                        <span>Input Langsung Riwayat Profil Siswa (Otomatis Disimpan ke JSON)</span>
                      </h4>
                      <p className="text-xs text-slate-500">
                        Pilih jenis pencatatan di bawah ini. Pengisian langsung pada halaman tanpa pop-up.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                      <button
                        type="button"
                        onClick={() => setHistoryInputMode('good_note')}
                        className={`px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          historyInputMode === 'good_note'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>+ Catat Profil Baik / Catatan Wali</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryInputMode('violation')}
                        className={`px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          historyInputMode === 'violation'
                            ? 'bg-red-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>+ Catat Pelanggaran Disiplin</span>
                      </button>
                    </div>
                  </div>

                  {historyInputMode === 'good_note' ? (
                    <form onSubmit={handleSaveGoodProfileNote} className="space-y-4">
                      {/* Quick Auto-Fill Presets */}
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Quick Auto-Fill Contoh Catatan Profil Baik, Prestasi & Evaluasi Wali Asuh:</span>
                          </span>
                          {editingNoteId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(null);
                                setNoteTitle('');
                                setNoteDescription('');
                                setNoteFollowUp('');
                              }}
                              className="text-[11px] font-bold text-red-600 hover:underline"
                            >
                              Batal Edit
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {GOOD_PROFILE_QUICK_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => applyGoodProfileQuickPreset(preset.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-600 hover:text-white text-emerald-900 border border-emerald-200 text-[11px] font-bold transition shadow-2xs cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Kategori Catatan Profil</label>
                          <select
                            value={noteCategory}
                            onChange={(e) => setNoteCategory(e.target.value as ProfileHistoryRecordCategory)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800"
                          >
                            <option value="profil_baik">🌟 Profil Baik / Perilaku Teladan</option>
                            <option value="prestasi">🏆 Prestasi & Penghargaan</option>
                            <option value="catatan_wali">📋 Catatan Evaluasi Wali Asuh</option>
                            <option value="perkembangan">📈 Perkembangan Karakter Positif</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Pencatatan</label>
                          <input
                            type="date"
                            value={noteDate}
                            onChange={(e) => setNoteDate(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Poin Bonus Apresiasi (+)</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={notePointsBonus}
                            onChange={(e) => setNotePointsBonus(Number(e.target.value))}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-emerald-700"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Nama Pencatat / Wali Asuh</label>
                          <input
                            type="text"
                            value={noteRecorderName}
                            onChange={(e) => setNoteRecorderName(e.target.value)}
                            placeholder={currentStudent.caretaker || config.waliAsrama || 'Wali Asuh'}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Judul Perilaku Baik / Prestasi / Catatan Wali Asuh *
                          </label>
                          <input
                            type="text"
                            required
                            value={noteTitle}
                            onChange={(e) => setNoteTitle(e.target.value)}
                            placeholder="Contoh: Teladan Sholat Berjamaah & Menolong Kawan Sekamar..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Bentuk Apresiasi / Rencana Tindak Lanjut (Opsional)
                          </label>
                          <input
                            type="text"
                            value={noteFollowUp}
                            onChange={(e) => setNoteFollowUp(e.target.value)}
                            placeholder="Contoh: Diberikan pujian saat apel malam & piagam bintang asrama..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Uraian Lengkap Catatan / Kronologi Perilaku Positif Siswa *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={noteDescription}
                          onChange={(e) => setNoteDescription(e.target.value)}
                          placeholder="Tuliskan detail catatan perilaku baik, perkembangan karakter, atau catatan khusus wali asuh yang akan disimpan ke riwayat JSON..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                        >
                          <Star className="w-4 h-4" />
                          <span>{editingNoteId ? 'Simpan Perubahan Catatan ke JSON' : 'Simpan Catatan Profil Baik ke JSON'}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={handleSaveInlineViolation} className="space-y-4">
                      {/* Quick Violation Templates */}
                      <div className="bg-red-50/70 border border-red-200 rounded-2xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-red-900">
                            Pilih Cepat Template Pelanggaran Tingkat {vLevel}:
                          </span>
                          {editingViolationId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingViolationId(null);
                                setVText('');
                                setVNote('');
                              }}
                              className="text-[11px] font-bold text-red-600 hover:underline"
                            >
                              Batal Edit
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(getViolationTemplates(config)[vLevel] || []).map((tpl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setVText(tpl.text);
                                setVSanction(tpl.sanction);
                                setVNote(tpl.explanation);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-red-600 hover:text-white text-red-900 border border-red-200 text-[11px] font-bold transition cursor-pointer"
                            >
                              {tpl.text}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Tingkat Pelanggaran</label>
                          <select
                            value={vLevel}
                            onChange={(e) => setVLevel(Number(e.target.value))}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-red-700"
                          >
                            <option value={1}>Tingkat 1 (Ringan / -5 Poin)</option>
                            <option value={2}>Tingkat 2 (Sedang / -10 Poin)</option>
                            <option value={3}>Tingkat 3 (Berat / -25 Poin)</option>
                            <option value={4}>Tingkat 4 (Sangat Berat / -50 Poin)</option>
                            <option value={5}>Tingkat 5 (Kritis / -100 Poin)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Kejadian</label>
                          <input
                            type="date"
                            value={vDate}
                            onChange={(e) => setVDate(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Sanksi / Pembinaan</label>
                          <input
                            type="text"
                            value={vSanction}
                            onChange={(e) => setVSanction(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Pelapor / Wali Asuh</label>
                          <input
                            type="text"
                            value={vReporter}
                            onChange={(e) => setVReporter(e.target.value)}
                            placeholder={currentStudent.caretaker || config.waliAsrama || 'Wali Asuh'}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Bentuk Pelanggaran *</label>
                          <input
                            type="text"
                            required
                            value={vText}
                            onChange={(e) => setVText(e.target.value)}
                            placeholder="Ketik bentuk pelanggaran tata tertib..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Catatan Kronologi Singkat</label>
                          <input
                            type="text"
                            value={vNote}
                            onChange={(e) => setVNote(e.target.value)}
                            placeholder="Keterangan waktu/tempat dan tindak lanjut..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          <span>{editingViolationId ? 'Perbarui Data Pelanggaran di JSON' : 'Simpan Pelanggaran ke JSON'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* 3. UNIFIED TIMELINE: DAFTAR RIWAYAT PROFIL BAIK, CATATAN WALI ASUH & PELANGGARAN */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-base">
                        Timeline Riwayat Profil Siswa Tersimpan ({studentProfileNotes.length + studentViolations.length} Rekaman JSON)
                      </h4>
                      <p className="text-xs text-slate-500">
                        Menampilkan seluruh rekam jejak perilaku baik, prestasi, catatan wali asuh, dan pelanggaran siswa.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `Semua (${studentProfileNotes.length + studentViolations.length})` },
                          { id: 'good', label: `Profil Baik & Prestasi (${studentProfileNotes.filter((n) => n.category !== 'catatan_wali').length})` },
                          { id: 'wali', label: `Catatan Wali (${studentProfileNotes.filter((n) => n.category === 'catatan_wali').length})` },
                          { id: 'violation', label: `Pelanggaran (${studentViolations.length})` },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setHistoryFilterType(tab.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            historyFilterType === tab.id
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Good Profile Notes & Caretaker Notes List */}
                  {(historyFilterType === 'all' || historyFilterType === 'good' || historyFilterType === 'wali') && (
                    <div className="space-y-3">
                      <h5 className="text-xs font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-emerald-600" />
                        <span>Catatan Profil Baik, Prestasi & Evaluasi Wali Asuh</span>
                      </h5>

                      {studentProfileNotes.filter((n) =>
                        historyFilterType === 'good'
                          ? n.category !== 'catatan_wali'
                          : historyFilterType === 'wali'
                          ? n.category === 'catatan_wali'
                          : true
                      ).length === 0 ? (
                        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                          Belum ada catatan profil baik / catatan wali asuh pada filter ini. Gunakan tombol Quick Auto-Fill di atas untuk menambahkan.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {studentProfileNotes
                            .filter((n) =>
                              historyFilterType === 'good'
                                ? n.category !== 'catatan_wali'
                                : historyFilterType === 'wali'
                                ? n.category === 'catatan_wali'
                                : true
                            )
                            .map((note) => (
                              <div
                                key={note.id}
                                className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200/80 flex flex-col justify-between gap-3 hover:shadow-xs transition"
                              >
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                                      {note.category === 'profil_baik'
                                        ? '🌟 Profil Baik'
                                        : note.category === 'prestasi'
                                        ? '🏆 Prestasi'
                                        : note.category === 'catatan_wali'
                                        ? '📋 Catatan Wali Asuh'
                                        : '📈 Perkembangan'}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      {note.pointsBonus ? (
                                        <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-black text-[10px]">
                                          +{note.pointsBonus} Poin
                                        </span>
                                      ) : null}
                                      <span className="text-[11px] font-semibold text-slate-500">
                                        {formatDateIndonesian(note.date, false)}
                                      </span>
                                    </div>
                                  </div>

                                  <h6 className="font-extrabold text-sm text-slate-900">{note.title}</h6>
                                  <p className="text-xs text-slate-700 leading-relaxed bg-white p-2.5 rounded-xl border border-emerald-100">
                                    {note.description}
                                  </p>
                                  {note.followUpOrAppreciation && (
                                    <p className="text-[11px] text-emerald-800 font-medium">
                                      <strong>Tindak Lanjut / Apresiasi:</strong> {note.followUpOrAppreciation}
                                    </p>
                                  )}
                                </div>

                                <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between text-[11px] text-slate-500">
                                  <span>Pencatat: <strong className="text-slate-700">{note.recorderName}</strong></span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleEditGoodProfileNote(note)}
                                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                      <Edit2 className="w-3 h-3" /> Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveGoodProfileNote(note)}
                                      className="px-2.5 py-1 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-600 font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" /> Hapus
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Violations List inside Unified View */}
                  {(historyFilterType === 'all' || historyFilterType === 'violation') && (
                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <h5 className="text-xs font-black uppercase tracking-wider text-red-800 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <span>Riwayat Pelanggaran Disiplin Tersimpan di JSON ({studentViolations.length})</span>
                      </h5>

                      {studentViolations.length === 0 ? (
                        <div className="p-6 rounded-2xl bg-emerald-50/50 border border-emerald-200 text-center text-xs text-emerald-800 font-semibold">
                          Siswa teladan! Tidak ada catatan pelanggaran tata tertib yang tercatat.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {studentViolations.map((v) => (
                            <div
                              key={v.id}
                              className="p-4 rounded-2xl bg-red-50/40 border border-red-200/80 flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-100 text-red-800 border border-red-300">
                                    Pelanggaran Tingkat {v.level}
                                  </span>
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    {formatDateIndonesian(v.date, false)}
                                  </span>
                                </div>
                                <h6 className="font-extrabold text-sm text-slate-900">{v.violation}</h6>
                                <p className="text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-red-100">
                                  <strong>Sanksi:</strong> {v.sanction || '-'}
                                  {v.note ? ` — ${v.note}` : ''}
                                </p>
                              </div>

                              <div className="pt-2 border-t border-red-200/60 flex items-center justify-between text-[11px] text-slate-500">
                                <span>Pelapor: <strong className="text-slate-700">{v.reporter || 'Wali Asuh'}</strong></span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => generateViolationNoticePDF(v, currentStudent, config)}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Printer className="w-3 h-3 text-red-600" /> PDF
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleEditInlineViolation(v)}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit2 className="w-3 h-3" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveInlineViolation(v)}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-600 font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" /> Hapus
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* === SUB-TAB 2: DETAIL PELANGGARAN & DISIPLIN === */}
            {activeSubTab === 'violations' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Historis Lengkap Pelanggaran & Tata Tertib</h3>
                    <p className="text-xs text-slate-500">
                      Seluruh catatan kasus, tingkat sanksi, dan pengurangan poin kedisiplinan siswa.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => {
                        setSelectedSummonsViolation(studentViolations[0] || null);
                        setIsSummonsModalOpen(true);
                      }}
                      className="flex-1 sm:flex-initial px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                      title="Buat Surat Panggilan Orang Tua Resmi"
                    >
                      <MailWarning className="w-3.5 h-3.5" /> Buat Surat Panggilan Ortu
                    </button>
                    <button
                      onClick={() => generateStudentViolationHistoryPDF(currentStudent, violations, config)}
                      className="flex-1 sm:flex-initial px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Cetak Buku Historis (PDF)
                    </button>
                  </div>
                </div>

                {studentViolations.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white">
                          <th className="p-3 rounded-l-xl font-bold">Tanggal</th>
                          <th className="p-3 font-bold">Tingkat</th>
                          <th className="p-3 font-bold">Bentuk Pelanggaran</th>
                          <th className="p-3 font-bold">Sanksi / Pembinaan</th>
                          <th className="p-3 font-bold">Catatan Kronologi</th>
                          <th className="p-3 font-bold">Pelapor</th>
                          <th className="p-3 rounded-r-xl font-bold text-center">Aksi Dokumen</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {studentViolations.map((v) => (
                          <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="p-3 font-medium text-slate-700 whitespace-nowrap">
                              {formatDateIndonesian(v.date, true)}
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              <span className="px-2.5 py-1 bg-red-100 text-red-800 font-bold rounded-lg text-[11px]">
                                Tingkat {v.level}
                              </span>
                            </td>
                            <td className="p-3 font-bold text-slate-900">{v.violation}</td>
                            <td className="p-3 text-slate-700 font-medium">{v.sanction || '-'}</td>
                            <td className="p-3 text-slate-500 max-w-xs">{v.note || '-'}</td>
                            <td className="p-3 text-slate-600 whitespace-nowrap">{v.reporter || 'Wali Asuh'}</td>
                            <td className="p-3 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setSelectedSummonsViolation(v);
                                    setIsSummonsModalOpen(true);
                                  }}
                                  className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-bold transition-colors inline-flex items-center gap-1"
                                  title="Buat & Cetak Surat Panggilan Orang Tua Resmi"
                                >
                                  <MailWarning className="w-3 h-3 text-amber-600" /> Panggilan Ortu
                                </button>
                                <button
                                  onClick={() =>
                                    generateViolationNoticePDF(v, currentStudent, config)
                                  }
                                  className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-[11px] font-bold transition-colors inline-flex items-center gap-1"
                                  title="Cetak Surat Pemberitahuan Pelanggaran Ortu"
                                >
                                  <Printer className="w-3 h-3" /> Surat Ortu
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto" />
                    <h4 className="font-bold text-slate-700">Tidak Ada Catatan Pelanggaran</h4>
                    <p className="text-xs text-slate-500">
                      Siswa memiliki integritas kedisiplinan yang prima tanpa pelanggaran tata tertib.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* === SUB-TAB 3: DETAIL CEKLIST HARIAN === */}
            {activeSubTab === 'checklist' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Riwayat Ceklist & Kebiasaan Mandiri</h3>
                    <p className="text-xs text-slate-500">
                      Rekaman kepatuhan aktivitas ibadah, kebersihan kamar, belajar mandiri, dan kedisiplinan harian.
                    </p>
                  </div>

                  <button
                    onClick={() => setIsQuickChecklistOpen(true)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Catat Ceklist Baru
                  </button>
                </div>

                {studentJournals.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {studentJournals.map((j) => (
                      <div key={j.id} className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-200/60 pb-2.5">
                          <div>
                            <span className="text-xs font-bold text-slate-800 block">
                              {formatDateIndonesian(j.date, true)}
                            </span>
                            <span className="text-[10px] text-slate-500 font-medium">Rentang: {j.timeRange}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-lg text-xs">
                              {j.tasksCompleted} / {j.totalTasks} Selesai
                            </span>
                            <button
                              onClick={() => printJournalPDF(j, currentStudent, config)}
                              className="p-1.5 bg-white text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200"
                              title="Cetak Jurnal PDF"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Task List Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                          {(j.tasksSnapshot || []).map((t, idx) => (
                            <div
                              key={idx}
                              className={`p-2 rounded-lg flex items-center gap-2 ${
                                t.done ? 'bg-emerald-50 text-emerald-900 font-medium' : 'bg-slate-100 text-slate-400 line-through'
                              }`}
                            >
                              {t.done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              <span className="truncate">{t.task}</span>
                            </div>
                          ))}
                        </div>

                        {j.notes && (
                          <div className="p-2.5 bg-white rounded-xl border border-slate-100 text-xs text-slate-600 italic">
                            "{j.notes}"
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <CheckSquare className="w-12 h-12 text-slate-300 mx-auto" />
                    <h4 className="font-bold text-slate-700">Belum Ada Rekaman Ceklist</h4>
                    <p className="text-xs text-slate-500">
                      Gunakan tombol "Catat Ceklist Baru" untuk mencatat tugas harian siswa.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* === SUB-TAB 4: RAPOR KEASRAMAAN === */}
            {activeSubTab === 'report-card' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Rapor Penilaian Pembinaan Keasramaan</h3>
                    <p className="text-xs text-slate-500">
                      Semester {config.semester || 'Genap'} • Tahun Ajaran {config.academicYear || '2025/2026'}
                    </p>
                  </div>

                  {studentReport && (
                    <button
                      onClick={() =>
                        printReportCardPDF(
                          currentStudent,
                          studentReport,
                          studentViolations,
                          config,
                          studentCounseling,
                          studentMedical
                        )
                      }
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-2"
                    >
                      <Printer className="w-4 h-4" /> Cetak Rapor Lengkap (PDF)
                    </button>
                  )}
                </div>

                {studentReport ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {RAPOR_STRUCTURE.map((cat) => {
                        const grade = studentReport.grades?.[cat.name] || studentReport.grades?.[cat.key] || '-';
                        const desc = studentReport.descriptions?.[cat.name] || studentReport.descriptions?.[cat.key] || '';
                        return (
                          <div key={cat.key} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="font-bold text-xs text-slate-800 capitalize">{cat.name}</h4>
                              <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 font-black text-sm rounded-lg">
                                {grade}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed bg-white p-2.5 rounded-xl border border-slate-100 min-h-[50px]">
                              {desc || 'Belum ada uraian deskripsi capaian.'}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Special Growth Notes */}
                    <div className="p-5 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2">
                      <h4 className="font-bold text-xs text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-600" /> Catatan Perkembangan & Rekomendasi Wali Asuh
                      </h4>
                      <p className="text-xs text-amber-900 leading-relaxed italic">
                        "{studentReport.specialNote || 'Siswa menunjukkan komitmen yang baik dalam mengikuti seluruh ritme pembinaan asrama.'}"
                      </p>
                      <div className="pt-2 border-t border-amber-200/60 text-[11px] text-amber-800 font-semibold flex justify-between">
                        <span>Wali Asuh: {studentReport.customCaretaker || currentStudent.caretaker || '-'}</span>
                        <span>{studentReport.customCaretakerNip || '-'}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 space-y-3">
                    <FileSignature className="w-12 h-12 text-slate-300 mx-auto" />
                    <h4 className="font-bold text-slate-700">Rapor Belum Terisi</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Silakan buka menu Rapor Keasramaan untuk mengisi nilai predikat, deskripsi capaian, dan catatan wali asuh.
                    </p>
                    {onNavigateTab && (
                      <button
                        onClick={() => onNavigateTab('report-card')}
                        className="px-4 py-2 bg-amber-600 text-white text-xs font-bold rounded-xl"
                      >
                        Buka Menu Rapor Keasramaan
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* === SUB-TAB 5: KONSELING BK === */}
            {activeSubTab === 'counseling' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Riwayat Bimbingan & Konseling (BK)</h3>
                    <p className="text-xs text-slate-500">
                      Catatan pembinaan emosional, adaptasi, dan rencana tindak lanjut.
                    </p>
                  </div>
                </div>

                {studentCounseling.length > 0 ? (
                  <div className="space-y-3">
                    {studentCounseling.map((c) => (
                      <div key={c.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">{formatDateIndonesian(c.date, true)}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {c.status}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900">Masalah: <span className="font-normal text-slate-700">{c.caseDescription}</span></p>
                          <p className="font-semibold text-slate-900">Hasil Sesi: <span className="font-normal text-slate-700">{c.notes}</span></p>
                          <p className="font-semibold text-slate-900">Rencana Tindak Lanjut: <span className="font-normal text-slate-700">{c.followUp || '-'}</span></p>
                        </div>
                        <div className="text-[10px] text-slate-500 font-medium pt-1 border-t border-slate-200/50">
                          Konselor / Pembina: {c.counselor}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400">
                    <p className="text-xs">Tidak ada catatan sesi konseling untuk siswa ini.</p>
                  </div>
                )}
              </div>
            )}

            {/* === SUB-TAB 5B: ASESMEN PSIKOLOGI & TUMBUH KEMBANG KEJIWAAN === */}
            {activeSubTab === 'psychology' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                      <Brain className="w-5 h-5 text-red-600" />
                      <span>Riwayat Asesmen Psikologi & Tumbuh Kembang Siswa</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hasil tes psikometri klinis (SDQ-25 / Resiliensi) sebagai pertimbangan kejiwaan & tumbuh kembang anak.
                    </p>
                  </div>
                  {onStartPsychologicalTest && currentStudent && (
                    <button
                      type="button"
                      onClick={() => onStartPsychologicalTest(currentStudent.id)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Mulai Tes Psikologi Baru</span>
                    </button>
                  )}
                </div>

                {studentPsychology.length > 0 ? (
                  <div className="space-y-4">
                    {studentPsychology.map((p) => {
                      const isNormal = p.overallStatus === 'normal';
                      const isBorderline = p.overallStatus === 'borderline';

                      return (
                        <div
                          key={p.id}
                          className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-3.5 text-xs shadow-xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-sm text-slate-900">{p.testTitle}</span>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Tanggal Pelaksanaan: <span className="font-medium text-slate-700">{formatDateIndonesian(p.date, true)}</span> • Diisi oleh: {p.filledBy === 'student' ? 'Akses Mandiri Siswa' : 'Didampingi Pengasuh'}
                              </p>
                            </div>
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-black uppercase shrink-0 ${
                                isNormal
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isBorderline
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {p.overallStatusLabel}
                            </span>
                          </div>

                          {/* Insights */}
                          <div className="p-3 bg-white rounded-xl border border-slate-200/70 text-slate-700 leading-relaxed">
                            <p className="font-bold text-slate-800 mb-1">
                              📌 Dinamika & Tumbuh Kembang:
                            </p>
                            <p>{p.developmentalInsights}</p>
                          </div>

                          {/* Dimension Chips */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {(Object.values(p.dimensionScores) as any[]).map((dim) => (
                              <div
                                key={dim.dimensionKey}
                                className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col justify-between"
                              >
                                <span className="text-[11px] font-semibold text-slate-700 truncate">
                                  {dim.dimensionName}
                                </span>
                                <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-100">
                                  <span className="font-mono font-bold text-slate-900">
                                    {dim.score}/{dim.maxScore}
                                  </span>
                                  <span
                                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                                      dim.status === 'normal'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : dim.status === 'borderline'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {dim.status === 'normal' ? 'Normal' : dim.status === 'borderline' ? 'Border' : 'Risiko'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Considerations */}
                          {p.psychologicalConsiderations.length > 0 && (
                            <div className="bg-amber-50/70 border border-amber-200/80 p-3 rounded-xl space-y-1">
                              <p className="text-[11px] font-bold text-amber-950">
                                💡 Pertimbangan Kejiwaan Siswa:
                              </p>
                              <ul className="text-[11px] text-amber-900 space-y-1 list-disc list-inside">
                                {p.psychologicalConsiderations.map((c, idx) => (
                                  <li key={idx}>{c}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 space-y-3">
                    <Brain className="w-10 h-10 mx-auto opacity-30" />
                    <div>
                      <p className="text-xs font-bold text-slate-600">Belum Ada Riwayat Tes Psikologi</p>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto mt-1">
                        Ananda belum pernah mengisi asesmen psikologi atau tumbuh kembang. Klik tombol di atas untuk memulai.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* === SUB-TAB 6: UKS & KESEHATAN === */}
            {activeSubTab === 'medical' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Rekam Medis & Layanan UKS</h3>
                    <p className="text-xs text-slate-500">
                      Riwayat pemeriksaan keluhan kesehatan, diagnosa, dan izin istirahat sakit.
                    </p>
                  </div>
                </div>

                {studentMedical.length > 0 ? (
                  <div className="space-y-3">
                    {studentMedical.map((m) => (
                      <div key={m.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">{formatDateIndonesian(m.date, true)} ({m.time || '08:00'})</span>
                            <span className="px-2 py-0.5 bg-rose-100 text-rose-800 font-bold rounded text-[10px]">{m.location}</span>
                          </div>
                          {m.isSickLeave && (
                            <button
                              onClick={() => printSickLeavePDF(m, currentStudent, config)}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1"
                            >
                              <Printer className="w-3 h-3" /> Surat Izin Sakit
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-700">
                          <div><strong>Keluhan / Gejala:</strong> {m.symptoms}</div>
                          <div><strong>Diagnosa:</strong> {m.diagnosis}</div>
                          <div><strong>Tindakan / Obat:</strong> {m.treatment}</div>
                          <div><strong>Suhu & Vital:</strong> Suhu: {m.temperature || '-'} | {m.vitalSigns || '-'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400">
                    <p className="text-xs">Belum ada catatan keluhan kesehatan di UKS.</p>
                  </div>
                )}
              </div>
            )}

            {/* === SUB-TAB 7: PERIZINAN KELUAR ASRAMA === */}
            {activeSubTab === 'leaves' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Riwayat Surat Izin Keluar & Kepulangan</h3>
                    <p className="text-xs text-slate-500">
                      Surat izin berobat, pesiar, maupun kepulangan bermalam siswa asrama.
                    </p>
                  </div>
                </div>

                {studentLeaves.length > 0 ? (
                  <div className="space-y-3">
                    {studentLeaves.map((l) => (
                      <div key={l.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{l.type} - {l.reason}</span>
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              l.status === 'Active' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {l.status === 'Active' ? 'Sedang Izin' : 'Telah Kembali'}
                            </span>
                            <button
                              onClick={() => printLeavePassPDF(l, currentStudent, config)}
                              className="p-1 bg-white border border-slate-200 text-slate-600 rounded-lg hover:text-slate-900"
                              title="Cetak Surat Izin"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="text-slate-600 text-[11px] space-y-0.5">
                          <p>Berangkat: <strong>{formatDateIndonesian(l.leaveDate, true)} {l.leaveTime || ''}</strong></p>
                          <p>Kembali: <strong>{formatDateIndonesian(l.returnDate, true)} {l.returnTime || ''}</strong></p>
                          <p>Pendamping: {l.caretaker || '-'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400">
                    <p className="text-xs">Tidak ada riwayat surat izin keluar tercatat.</p>
                  </div>
                )}
              </div>
            )}

            {/* === SUB-TAB 8: PRESENSI SHOLAT & KEGIATAN === */}
            {activeSubTab === 'attendance' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">Presensi Sholat & Aktivitas Asrama</h3>
                    <p className="text-xs text-slate-500">
                      Rekaman kehadiran melalui RFID Scanner, QR Code, atau presensi wali asrama.
                    </p>
                  </div>
                </div>

                {studentAttendance.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white">
                          <th className="p-3 rounded-l-xl font-bold">Tanggal & Waktu</th>
                          <th className="p-3 font-bold">Sesi Aktivitas</th>
                          <th className="p-3 font-bold">Status Kehadiran</th>
                          <th className="p-3 rounded-r-xl font-bold">Petugas / Scan By</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {studentAttendance.map((a) => (
                          <tr key={a.id} className="hover:bg-slate-50/80">
                            <td className="p-3 font-medium text-slate-700">
                              {formatDateIndonesian(a.date, true)} ({a.timestamp})
                            </td>
                            <td className="p-3 font-bold text-slate-900">{a.prayerTime}</td>
                            <td className="p-3">
                              <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                                a.status === 'Hadir'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : a.status === 'Izin Sakit'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}>
                                {a.status}
                              </span>
                            </td>
                            <td className="p-3 text-slate-500">{a.scannedBy || 'QR Reader'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400">
                    <p className="text-xs">Belum ada riwayat absensi tercatat untuk siswa ini.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Empty State when no student matches search filter */}
      {!currentStudent && (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm max-w-xl mx-auto space-y-4 my-8">
          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Siswa Tidak Ditemukan</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Tidak ditemukan data siswa yang cocok dengan pencarian{' '}
            {searchQuery && (
              <span>
                &quot;<strong className="text-slate-700">{searchQuery}</strong>&quot;
              </span>
            )}
            {classFilter && ` di jenjang ${classFilter}`}
            {dormFilter && ` di asrama ${dormFilter}`}.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setClassFilter('');
              setDormFilter('');
            }}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all inline-flex items-center gap-2 active:scale-95"
          >
            <X className="w-4 h-4" /> Reset Semua Filter
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL QUICK CEKLIST HARIAN (INPUT LANGSUNG DARI PROFIL) */}
      {/* ========================================================================= */}
      {isQuickChecklistOpen && currentStudent && (
        <div className="fixed inset-0 md:left-64 z-[40] bg-slate-50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center pb-24 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200 my-4 sm:my-8 flex flex-col">
            <div className="px-6 py-4 bg-emerald-700 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5" />
                <h3 className="font-bold text-sm">Catat Ceklist Harian • {currentStudent.name}</h3>
              </div>
              <button onClick={() => setIsQuickChecklistOpen(false)} className="p-1 text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Jam Mulai</label>
                  <input
                    type="time"
                    value={checklistTimeStart}
                    onChange={(e) => setChecklistTimeStart(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Jam Selesai</label>
                  <input
                    type="time"
                    value={checklistTimeEnd}
                    onChange={(e) => setChecklistTimeEnd(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Tasks List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Daftar Tugas & Kebiasaan Mandiri</span>
                  <button
                    type="button"
                    onClick={() => {
                      const allDone: Record<number, boolean> = {};
                      ROUTINE_TASKS.forEach((t) => (allDone[t.id] = true));
                      setQuickTaskStates(allDone);
                    }}
                    className="text-[11px] text-emerald-700 hover:underline"
                  >
                    Centang Semua Selesai
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {ROUTINE_TASKS.map((item) => {
                    const isChecked = !!quickTaskStates[item.id];
                    return (
                      <label
                        key={item.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-medium'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              setQuickTaskStates((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id]
                              }))
                            }
                            className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                          />
                          <span>{item.task}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isChecked ? 'bg-emerald-200/70 text-emerald-800' : 'bg-slate-200 text-slate-500'
                        }`}>
                          {isChecked ? 'Selesai' : 'Belum'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="font-semibold text-slate-700 text-xs block mb-1">Catatan Evaluasi / Pembinaan</label>
                <textarea
                  rows={2}
                  value={checklistNotes}
                  onChange={(e) => setChecklistNotes(e.target.value)}
                  placeholder="Catatan perkembangan khusus siswa hari ini..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsQuickChecklistOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveQuickChecklist}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm"
              >
                Simpan Jurnal Ceklist
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. MODAL EDIT BIODATA SISWA (DILENGKAPI FOTO & BIO LENGKAP) */}
      {/* ========================================================================= */}
      {isEditModalOpen && currentStudent && (
        <div className="fixed inset-0 md:left-64 z-[40] bg-slate-50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center pb-24 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200 my-4 sm:my-8 flex flex-col">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-red-500" />
                <h3 className="font-bold text-sm">Edit Biodata Murid • {currentStudent.name}</h3>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedStudent} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">Nama Lengkap Siswa *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">NISN / Nomor Induk *</label>
                  <input
                    type="text"
                    required
                    value={formNisn}
                    onChange={(e) => setFormNisn(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 font-mono focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">RFID / NFC Card UID</label>
                  <input
                    type="text"
                    placeholder="Contoh: 1029384756"
                    value={formRfidTag}
                    onChange={(e) => setFormRfidTag(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 font-mono focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Jenjang Pendidikan</label>
                  <select
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value as ClassLevel)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  >
                    <option value="SD">SD (Sekolah Dasar)</option>
                    <option value="SMP">SMP (Sekolah Menengah Pertama)</option>
                    <option value="SMA">SMA (Sekolah Menengah Atas)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Jenis Kelamin</label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as any)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  >
                    <option value="Laki-Laki">Laki-Laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Gedung Asrama</label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isManualDormMode;
                        setIsManualDormMode(next);
                        if (next && !formDorm) {
                          setFormDorm('');
                        }
                      }}
                      className="text-xs font-bold text-red-600 hover:text-red-700 underline flex items-center gap-1 transition"
                    >
                      {isManualDormMode ? '← Pilih dari Daftar Standar' : '✍️ Ketik Manual / Unit Khusus'}
                    </button>
                  </div>

                  {isManualDormMode ? (
                    <div className="space-y-1">
                      <input
                        type="text"
                        value={formDorm}
                        onChange={(e) => setFormDorm(e.target.value)}
                        list="profile-dorm-suggestions"
                        placeholder="Contoh: Wisma Sudirman, Paviliun A, Blok 2..."
                        className="w-full p-2.5 border border-red-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-red-500 focus:outline-none text-sm"
                      />
                      <datalist id="profile-dorm-suggestions">
                        {dormList.map((d) => (
                          <option key={d} value={d} />
                        ))}
                        <option value="Wisma Tamu Instansi" />
                        <option value="Paviliun Transit" />
                        <option value="Gedung Asrama Utama" />
                      </datalist>
                      <p className="text-[10px] text-slate-500">
                        Mode manual instansi: dapat mencatat wisma, paviliun, mess, atau kamar khusus.
                      </p>
                    </div>
                  ) : (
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
                      className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none text-sm"
                    >
                      {dormList.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                      <option value="__custom__">+ Ketik Asrama Manual / Unit Baru...</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Wali Asuh Pendamping</label>
                  <select
                    value={formCaretaker}
                    onChange={(e) => setFormCaretaker(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  >
                    {cleanWaliAsuh.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tinggi Badan (cm)</label>
                  <input
                    type="number"
                    value={formHeight}
                    onChange={(e) => setFormHeight(e.target.value)}
                    placeholder="Contoh: 145"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Berat Badan (kg)</label>
                  <input
                    type="number"
                    value={formWeight}
                    onChange={(e) => setFormWeight(e.target.value)}
                    placeholder="Contoh: 38"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ukuran Baju</label>
                  <input
                    type="text"
                    value={formShirtSize}
                    onChange={(e) => setFormShirtSize(e.target.value)}
                    placeholder="S / M / L / XL"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ukuran Celana</label>
                  <input
                    type="text"
                    value={formPantsSize}
                    onChange={(e) => setFormPantsSize(e.target.value)}
                    placeholder="28 / 29 / 30 / M"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="font-semibold text-slate-700 block mb-1">Kontak Orang Tua / Wali</label>
                  <input
                    type="tel"
                    value={formParentPhone}
                    onChange={(e) => setFormParentPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-2 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generator Surat Panggilan Orang Tua Modal */}
      <ParentSummonsModal
        isOpen={isSummonsModalOpen}
        onClose={() => {
          setIsSummonsModalOpen(false);
          setSelectedSummonsViolation(null);
        }}
        students={students}
        violations={violations}
        config={config}
        selectedViolation={selectedSummonsViolation}
        selectedStudentId={selectedStudentId}
        onShowToast={onShowToast}
      />

      {/* Face Registration Modal */}
      {isFaceModalOpen && currentStudent && (
        <FaceRegistrationModal
          student={currentStudent}
          isOpen={isFaceModalOpen}
          onClose={() => setIsFaceModalOpen(false)}
          onSaveFace={(studentId, photoDataUrl, descriptor) => {
            const updated: Student = {
              ...currentStudent,
              photo: photoDataUrl,
              faceDescriptor: descriptor,
              faceRegisteredAt: new Date().toISOString(),
              faceDisabled: false,
            };
            onSaveStudent(updated, true);
          }}
          onDeleteFace={() => {
            removeCachedStudentDescriptor(currentStudent.id);
            const updated: Student = {
              ...currentStudent,
              faceDescriptor: undefined,
              faceRegisteredAt: undefined,
              faceDisabled: true,
            };
            onSaveStudent(updated, true);
            onShowToast('Face ID Dihapus', `Data biometrik wajah ${currentStudent.name} berhasil dihapus.`, 'info');
          }}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
};
