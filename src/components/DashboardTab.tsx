import React, { useState, useMemo } from 'react';
import {
  Users,
  Building2,
  Activity,
  ShieldAlert,
  HeartPulse,
  Check,
  QrCode,
  AlertTriangle,
  Search,
  Clock,
  ClipboardCheck,
  ShieldCheck,
  HeartHandshake,
  MapPin,
  Award,
  ArrowUpRight,
  FileText,
  SlidersHorizontal,
  Calendar
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import {
  Student,
  Violation,
  Counseling,
  Leave,
  MedicalRecord,
  ConnectingJournal,
  UserAccount
} from '../types';
import { formatDateIndonesian, parseLocalDate } from '../utils/dateFormatter';
import { DailyActivityTracker } from './DailyActivityTracker';

interface DashboardTabProps {
  students: Student[];
  violations: Violation[];
  counseling: Counseling[];
  leaves: Leave[];
  medicalRecords?: MedicalRecord[];
  connectingJournals?: ConnectingJournal[];
  announcement: string;
  userRole?: 'admin' | 'guru';
  currentUser?: UserAccount | null;
  glassTheme?: 'frost-white' | 'glass-black';
  onOpenViolationModal: () => void;
  onOpenLeaveModal: () => void;
  onNavigateTab: (tab: string) => void;
}

const PdfSheetIcon: React.FC = () => (
  <div className="w-9 h-10 rounded-xl bg-white/95 dark:bg-white/5 border border-slate-200/90 dark:border-slate-700/50 flex flex-col items-center justify-center relative shrink-0 shadow-2xs">
    <span className="w-4 h-[2px] bg-slate-200 dark:bg-slate-600 rounded-full mb-0.5" />
    <span className="w-4 h-[2px] bg-slate-200 dark:bg-slate-600 rounded-full mb-1" />
    <span className="px-1 py-[1px] rounded-[3px] bg-red-600 text-white text-[7px] font-extrabold tracking-wide leading-none">
      PDF
    </span>
  </div>
);

interface CircularRingProps {
  percentage: number;
  isDark: boolean;
  gradientId: string;
  variant: 'emerald' | 'blue';
  children: React.ReactNode;
}

const CircularRing: React.FC<CircularRingProps> = ({
  percentage,
  isDark,
  gradientId,
  variant,
  children
}) => {
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));
  const offset = circumference * (1 - clamped / 100);

  const stops =
    variant === 'emerald'
      ? ['#047857', '#10B981', '#34D399']
      : ['#1E3A8A', '#2563EB', '#38BDF8'];

  const trackColor = isDark
    ? 'rgba(255,255,255,0.09)'
    : variant === 'emerald'
    ? '#D1FAE5'
    : '#DBEAFE';

  const innerBadgeClasses =
    variant === 'emerald'
      ? 'bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/75 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
      : 'bg-blue-50/90 dark:bg-blue-500/15 border-blue-200/75 dark:border-blue-500/25 text-blue-700 dark:text-sky-300';

  return (
    <div className="relative w-[74px] h-[74px] shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="55%" stopColor={stops[1]} />
            <stop offset="100%" stopColor={stops[2]} />
          </linearGradient>
        </defs>
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth="5.5"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`w-11 h-11 rounded-full border flex items-center justify-center shadow-2xs ${innerBadgeClasses}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export const DashboardTab: React.FC<DashboardTabProps> = ({
  students,
  violations,
  counseling,
  leaves,
  medicalRecords = [],
  connectingJournals = [],
  userRole = 'admin',
  currentUser = null,
  glassTheme = 'frost-white',
  onOpenViolationModal,
  onOpenLeaveModal,
  onNavigateTab
}) => {
  const isDark = glassTheme === 'glass-black';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDormFilter, setSelectedDormFilter] = useState<string>('ALL');
  const [activeDormTab, setActiveDormTab] = useState<string>('ALL');
  const [activityPeriod, setActivityPeriod] = useState<'semester' | 'monthly'>('semester');

  const dormList = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.dorm && s.dorm.trim()) set.add(s.dorm.trim());
    });
    return Array.from(set).sort();
  }, [students]);

  const totalStudentsCount = students.length;
  const activeLeavesList = useMemo(() => leaves.filter((l) => l.status === 'Active'), [leaves]);
  const activeLeavesCount = activeLeavesList.length;

  const activeDormStudentsCount = useMemo(() => {
    const activeLeaveStudentIds = new Set(activeLeavesList.map((l) => String(l.studentId)));
    return Math.max(0, totalStudentsCount - activeLeaveStudentIds.size);
  }, [activeLeavesList, totalStudentsCount]);

  const openViolationsCount = useMemo(
    () => violations.filter((v) => (v as { status?: string }).status !== 'Resolved').length,
    [violations]
  );

  const activeCounselingCount = useMemo(
    () => counseling.filter((c) => c.status !== 'Resolved').length,
    [counseling]
  );

  const studentMedicalCount = medicalRecords.length;

  const occupancyRate = useMemo(() => {
    if (totalStudentsCount === 0) return 92;
    return Math.round((activeDormStudentsCount / totalStudentsCount) * 100);
  }, [activeDormStudentsCount, totalStudentsCount]);

  const orderlyRate = useMemo(() => {
    if (totalStudentsCount === 0) return 94;
    const severeStudentIds = new Set(
      violations.filter((v) => v.level >= 3).map((v) => String(v.studentId))
    );
    const orderlyStudents = students.filter((s) => !severeStudentIds.has(String(s.id))).length;
    return Math.round((orderlyStudents / totalStudentsCount) * 100);
  }, [students, violations, totalStudentsCount]);

  const currentShiftLabel = useMemo(() => {
    const hr = new Date().getHours();
    if (hr >= 7 && hr < 15) return 'Shift Pagi (07:00–15:00)';
    if (hr >= 15 && hr < 23) return 'Shift Sore (15:00–23:00)';
    return 'Shift Malam (23:00–07:00)';
  }, []);

  const displayName = useMemo(() => {
    if (currentUser?.fullName) return currentUser.fullName.split(',')[0];
    return userRole === 'guru' ? 'Guru Pengampu' : 'Wali Asuh';
  }, [currentUser, userRole]);

  const activeDormStats = useMemo(() => {
    const scopedStudents =
      activeDormTab === 'ALL'
        ? students
        : students.filter((s) => (s.dorm || '').trim() === activeDormTab);
    const scopedIds = new Set(scopedStudents.map((s) => String(s.id)));
    const scopedLeaves = activeLeavesList.filter((l) => scopedIds.has(String(l.studentId))).length;
    const scopedViolations = violations.filter((v) => scopedIds.has(String(v.studentId))).length;
    const present = Math.max(0, scopedStudents.length - scopedLeaves);
    return {
      title: activeDormTab === 'ALL' ? 'Seluruh Unit Asrama SRT 31' : activeDormTab,
      total: scopedStudents.length,
      present,
      leaves: scopedLeaves,
      violations: scopedViolations
    };
  }, [activeDormTab, students, activeLeavesList, violations]);

  // Dual-curve smooth activity data (Royal Sapphire & Warm Amber)
  const activitySeries = useMemo(() => {
    const baseOcc = Math.max(52, Math.min(96, occupancyRate));
    const caseWeight = Math.min(48, Math.max(18, openViolationsCount * 3 + activeLeavesCount * 4 + 22));

    if (activityPeriod === 'monthly') {
      return [
        { label: 'Mgg 1', kehadiran: Math.max(40, baseOcc - 16), kasus: Math.min(78, caseWeight + 14) },
        { label: 'Mgg 2', kehadiran: Math.max(44, baseOcc - 6), kasus: Math.min(82, caseWeight + 24) },
        { label: 'Mgg 3', kehadiran: Math.max(50, baseOcc - 12), kasus: Math.max(20, caseWeight - 2) },
        { label: 'Mgg 4', kehadiran: Math.min(98, baseOcc + 2), kasus: Math.max(16, caseWeight - 8) }
      ];
    }

    return [
      { label: 'Agu', kehadiran: Math.max(42, baseOcc - 36), kasus: Math.min(72, caseWeight + 20) },
      { label: 'Sep', kehadiran: Math.max(38, baseOcc - 48), kasus: Math.min(82, caseWeight + 34) },
      { label: 'Okt', kehadiran: Math.max(54, baseOcc - 20), kasus: Math.min(64, caseWeight + 18) },
      { label: 'Nov', kehadiran: Math.max(56, baseOcc - 28), kasus: Math.max(22, caseWeight - 4) },
      { label: 'Des', kehadiran: Math.min(96, baseOcc), kasus: Math.max(20, caseWeight - 10) },
      { label: 'Jan', kehadiran: Math.max(62, baseOcc - 22), kasus: Math.max(16, caseWeight - 16) }
    ];
  }, [occupancyRate, openViolationsCount, activeLeavesCount, activityPeriod]);

  const highlightLabel = activityPeriod === 'monthly' ? 'Mgg 3' : 'Nov';

  // Preserved Timeline Items ("Jadwal & Aktivitas")
  const timelineItems = useMemo(() => {
    interface TimelineEntry {
      id: string;
      title: string;
      dateText: string;
      actor: string;
      isCurrent: boolean;
      targetTab: string;
      sortTime: number;
    }

    const entries: TimelineEntry[] = [];

    (connectingJournals || []).slice(0, 2).forEach((j) => {
      const d = parseLocalDate(j.date) || new Date();
      entries.push({
        id: `cj-${j.id}`,
        title: j.taskInstruction || j.chronology || 'Koordinasi Jurnal Penghubung',
        dateText: j.date ? formatDateIndonesian(j.date) : 'Hari ini',
        actor: j.teacherName || j.studentName || 'Guru & Wali Asuh',
        isCurrent: j.status === 'Menunggu Respon',
        targetTab: 'connecting-journal',
        sortTime: d.getTime()
      });
    });

    counseling.slice(0, 2).forEach((c) => {
      const d = parseLocalDate(c.date) || new Date();
      entries.push({
        id: `cs-${c.id}`,
        title: `Konseling BK · ${c.studentName}`,
        dateText: c.date ? formatDateIndonesian(c.date) : 'Terjadwal',
        actor: c.counselor || 'Guru BK',
        isCurrent: c.status !== 'Resolved',
        targetTab: 'counseling',
        sortTime: d.getTime()
      });
    });

    activeLeavesList.slice(0, 2).forEach((l) => {
      const d = parseLocalDate(l.returnDate || l.leaveDate) || new Date();
      entries.push({
        id: `lv-${l.id}`,
        title: `Izin ${l.type} · ${l.studentName}`,
        dateText: l.returnDate ? `Kembali ${formatDateIndonesian(l.returnDate)}` : 'Aktif',
        actor: l.reason || 'Izin Keluar Asrama',
        isCurrent: true,
        targetTab: 'leaves',
        sortTime: d.getTime()
      });
    });

    if (entries.length < 4) {
      const defaults: TimelineEntry[] = [
        {
          id: 'shift-pagi',
          title: 'Serah Terima Shift Pagi',
          dateText: '07:00 – 15:00 WIB',
          actor: currentUser?.fullName?.split(',')[0] || 'Tim Wali Asuh',
          isCurrent: false,
          targetTab: 'special-chronology',
          sortTime: 1
        },
        {
          id: 'absen-sholat',
          title: 'Presensi Sholat & Apel Harian',
          dateText: 'Berjamaah · Wajah & QR',
          actor: `${activeDormStudentsCount} siswa aktif`,
          isCurrent: false,
          targetTab: 'prayer-attendance',
          sortTime: 2
        },
        {
          id: 'shift-sore',
          title: 'Monitoring Shift Sore & Belajar',
          dateText: '15:00 – 23:00 WIB',
          actor: 'Asrama Putra & Putri',
          isCurrent: false,
          targetTab: 'special-chronology',
          sortTime: 3
        },
        {
          id: 'shift-aktif',
          title: currentShiftLabel,
          dateText: 'Status Operasional Aktif',
          actor: currentUser?.fullName?.split(',')[0] || 'Petugas Piket Aktif',
          isCurrent: true,
          targetTab: 'special-chronology',
          sortTime: 4
        }
      ];
      defaults.forEach((d) => {
        if (entries.length < 4) entries.push(d);
      });
    }

    const sliced = entries.slice(0, 4);
    return sliced.map((item, idx) => ({
      ...item,
      isCurrent: idx === sliced.length - 1
    }));
  }, [connectingJournals, counseling, activeLeavesList, currentUser, activeDormStudentsCount, currentShiftLabel]);

  // Preserved Official Documents ("Dokumen & Arsip Resmi")
  const officialDocuments = useMemo(
    () => [
      {
        id: 'special-chronology',
        title: 'Laporan Handover Shift',
        subtitle: 'Format Pagi, Sore & Malam · PDF',
        targetTab: 'special-chronology'
      },
      {
        id: 'report-card',
        title: 'Rapor & Rekapitulasi Asrama',
        subtitle: `${totalStudentsCount} profil siswa · PDF`,
        targetTab: userRole === 'guru' ? 'live-monitor' : 'report-card'
      },
      {
        id: 'kemensos-logging',
        title: 'Pencatatan Resmi Kemensos RI',
        subtitle: 'Modul 7 & Arsip JSON · PDF',
        targetTab: 'kemensos-logging'
      },
      {
        id: 'letter-generator',
        title: 'Surat Perizinan & Pemanggilan',
        subtitle: `${leaves.length} surat izin tercatat · PDF`,
        targetTab: 'letter-generator'
      }
    ],
    [totalStudentsCount, leaves.length, userRole]
  );

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* =====================================================================
          SECTION 1: 2-COLUMN ROYAL NAVY & FROSTED ICE-WHITE BENTO
         ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (xl:col-span-5): Greeting + Agenda Hari Ini + Unit Asrama */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          {/* Greeting */}
          <div className="pt-1">
            <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white leading-tight">
              Halo, {displayName}
            </h2>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed max-w-md">
              Selamat bertugas kembali di Sekolah Rakyat Terintegrasi 31 Palembang. Pantau presensi, ketertiban, dan layanan asrama hari ini.
            </p>
          </div>

          {/* Agenda Hari Ini (2 Progress Cards with Scan Absen & Laporan Kasus) */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white tracking-[-0.01em]">
                Agenda Hari Ini
              </h3>
              <span className="text-[11px] font-semibold text-blue-700 dark:text-sky-400">
                {currentShiftLabel.split('(')[0].trim()}
              </span>
            </div>

            {/* Card 1: Presensi & Scan Absen (Emerald Progress Ring) */}
            <div className="evergreen-card rounded-[20px] p-4 sm:p-5 transition-all hover:border-emerald-300/80 dark:hover:border-emerald-500/35">
              <div className="flex items-center gap-4">
                <CircularRing
                  percentage={occupancyRate}
                  isDark={isDark}
                  gradientId="agendaPresensiEmeraldGrad"
                  variant="emerald"
                >
                  <QrCode className="w-5 h-5" />
                </CircularRing>

                <div className="min-w-0 flex-1">
                  <h4 className="text-[14px] font-bold text-slate-900 dark:text-white truncate">
                    Presensi &amp; Scan Absen
                  </h4>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
                      <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      {activeDormStudentsCount} siswa aktif
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      Wajah &amp; QR
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
                      <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      {dormList.length || 6} unit asrama
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
                      <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      {activeLeavesCount} izin keluar
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/40 flex items-center justify-between gap-3">
                <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">
                  {occupancyRate}%
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenLeaveModal}
                    className="px-3.5 py-2 rounded-xl bg-white/90 dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Izin Keluar
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('prayer-attendance')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm shadow-emerald-600/25 transition-all cursor-pointer whitespace-nowrap"
                  >
                    Scan Absen
                  </button>
                </div>
              </div>
            </div>

            {/* Card 2: Ketertiban & Laporan Kasus (Royal Blue Progress Ring) */}
            <div className="evergreen-card rounded-[20px] p-4 sm:p-5 transition-all hover:border-blue-300/80 dark:hover:border-blue-500/35">
              <div className="flex items-center gap-4">
                <CircularRing
                  percentage={orderlyRate}
                  isDark={isDark}
                  gradientId="agendaKetertibanBlueGrad"
                  variant="blue"
                >
                  <ShieldCheck className="w-5 h-5" />
                </CircularRing>

                <div className="min-w-0 flex-1">
                  <h4 className="text-[14px] font-bold text-slate-900 dark:text-white truncate">
                    Ketertiban &amp; Laporan Kasus
                  </h4>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      {openViolationsCount} kasus aktif
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
                      <HeartHandshake className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                      {activeCounselingCount} sesi BK
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
                      <HeartPulse className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                      {studentMedicalCount} rekam UKS
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
                      <Users className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                      {totalStudentsCount} total siswa
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/40 flex items-center justify-between gap-3">
                <span className="text-2xl font-extrabold text-blue-700 dark:text-sky-400 tabular-nums leading-none">
                  {orderlyRate}%
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('counseling')}
                    className="px-3.5 py-2 rounded-xl bg-white/90 dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Kelola BK
                  </button>
                  <button
                    type="button"
                    onClick={onOpenViolationModal}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-900/20 transition-all cursor-pointer whitespace-nowrap"
                  >
                    Laporan Kasus
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Unit Asrama (Underline Tabs + Warm Sand-Sky Summary Card) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white tracking-[-0.01em]">
                Unit Asrama
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab(userRole === 'guru' ? 'live-monitor' : 'students')}
                className="w-8 h-8 rounded-xl bg-blue-50/90 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-500/25 text-blue-700 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-blue-500/25 flex items-center justify-center transition-colors cursor-pointer"
                title="Kelola Data Unit Asrama"
                aria-label="Kelola Data Unit Asrama"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Clean horizontal underline tabs */}
            <div className="flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-slate-200/80 dark:border-slate-700/40 pb-1.5">
              <button
                type="button"
                onClick={() => setActiveDormTab('ALL')}
                className={`relative pb-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeDormTab === 'ALL'
                    ? 'text-blue-700 dark:text-sky-300 after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-[7px] after:h-[2px] after:rounded-full after:bg-blue-700 dark:after:bg-sky-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-sky-300'
                }`}
              >
                Semua
              </button>
              {dormList.slice(0, 4).map((dorm) => (
                <button
                  key={dorm}
                  type="button"
                  onClick={() => setActiveDormTab(dorm)}
                  className={`relative pb-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    activeDormTab === dorm
                      ? 'text-blue-700 dark:text-sky-300 after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-[7px] after:h-[2px] after:rounded-full after:bg-blue-700 dark:after:bg-sky-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-sky-300'
                  }`}
                >
                  {dorm}
                </button>
              ))}
            </div>

            {/* Soft Warm Sand & Sky Highlighted Summary Card */}
            <button
              type="button"
              onClick={() => onNavigateTab(userRole === 'guru' ? 'live-monitor' : 'students')}
              className="w-full text-left rounded-[20px] p-4 bg-gradient-to-r from-amber-50/80 via-sky-50/60 to-white/90 dark:from-slate-800/70 dark:via-[#111e38]/80 dark:to-[#0d172c]/90 border border-amber-200/65 dark:border-slate-700/60 hover:border-blue-300 dark:hover:border-sky-500/40 backdrop-blur-xl shadow-xs flex items-center gap-4 transition-all cursor-pointer group"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#172e50] to-blue-700 p-2.5 border border-blue-400/35 shadow-sm shadow-blue-900/20 flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/17525715352913_37e341b6.png"
                  alt="Logo Sekolah Rakyat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain drop-shadow-xs"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="text-[14px] font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors truncate">
                  {activeDormStats.title}
                </h4>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 tabular-nums truncate">
                    <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    {activeDormStats.present} hadir di asrama
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums truncate">
                    <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                    {activeDormStats.total} total siswa
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums truncate">
                    <ClipboardCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    {activeDormStats.leaves} izin keluar
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums truncate">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    {activeDormStats.violations} catatan kasus
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN (xl:col-span-7): Soft Frosted Ice-Slate Well */}
        <div className="xl:col-span-7 rounded-[26px] bg-slate-100/75 dark:bg-white/[0.03] border border-slate-200/75 dark:border-slate-700/35 p-4 sm:p-5 space-y-5 backdrop-blur-xl shadow-inner">
          {/* Top Sub-Grid: Profile Card + (Score Card + 2 Vibrant Action Cards) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Profile Card (md:col-span-5) */}
            <div className="md:col-span-5 evergreen-card rounded-[20px] p-4 flex flex-col justify-between">
              <div>
                {/* Geometric Royal Navy & Sky Header Banner */}
                <div className="relative h-28 rounded-2xl overflow-hidden bg-gradient-to-br from-[#172e50] via-[#1d4ed8] to-[#0284c7] shadow-inner">
                  <svg
                    viewBox="0 0 260 120"
                    className="w-full h-full opacity-95"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="geoSkyOrb" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.92" />
                        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.55" />
                      </linearGradient>
                      <linearGradient id="geoNavyBar" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
                        <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.25" />
                      </linearGradient>
                    </defs>
                    <circle cx="42" cy="48" r="28" fill="url(#geoSkyOrb)" />
                    <circle cx="215" cy="30" r="36" fill="#FFFFFF" fillOpacity="0.16" />
                    <circle cx="150" cy="76" r="22" fill="#34D399" fillOpacity="0.4" />
                    <rect
                      x="96"
                      y="-8"
                      width="26"
                      height="68"
                      rx="13"
                      transform="rotate(28 96 -8)"
                      fill="url(#geoNavyBar)"
                    />
                    <rect
                      x="188"
                      y="58"
                      width="48"
                      height="24"
                      rx="12"
                      transform="rotate(-24 188 58)"
                      fill="#FCD34D"
                      fillOpacity="0.35"
                    />
                    <circle
                      cx="126"
                      cy="38"
                      r="14"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity="0.5"
                      strokeWidth="5"
                    />
                  </svg>
                </div>

                {/* Overlapping Logo / Profile Emblem */}
                <div className="relative -mt-9 flex justify-center">
                  <div className="w-[70px] h-[70px] rounded-2xl bg-white dark:bg-[#0d172c] p-1.5 shadow-lg shadow-slate-900/15 border-2 border-white dark:border-slate-700 flex items-center justify-center overflow-hidden">
                    {currentUser?.photo ? (
                      <img
                        src={currentUser.photo}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover rounded-xl"
                      />
                    ) : (
                      <div className="w-full h-full rounded-xl bg-gradient-to-br from-[#172e50] to-blue-700 p-2 flex items-center justify-center">
                        <img
                          src="/assets/aistudio/17525715352913_37e341b6.png"
                          alt="Logo Sekolah Rakyat"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Profile Name & Location */}
                <div className="text-center mt-3">
                  <h4 className="text-[15px] font-bold text-slate-900 dark:text-white leading-snug truncate">
                    {displayName}
                  </h4>
                  <p className="inline-flex items-center justify-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    <MapPin className="w-3 h-3 text-blue-600 dark:text-sky-400 shrink-0" />
                    <span>SRT 31 Palembang, Sumsel</span>
                  </p>
                </div>
              </div>

              {/* 2 Stat Tiles (Total Siswa & Unit Asrama) */}
              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={() => onNavigateTab(userRole === 'guru' ? 'live-monitor' : 'students')}
                  className="rounded-xl bg-blue-50/75 dark:bg-white/[0.04] hover:bg-blue-100/80 dark:hover:bg-blue-500/15 border border-blue-100 dark:border-slate-700/50 p-3 text-left transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4 text-blue-700 dark:text-sky-400 mb-2" />
                  <p className="text-xl font-extrabold text-blue-800 dark:text-white tabular-nums leading-none">
                    {totalStudentsCount}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
                    Total Siswa
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateTab('dorm-inspection')}
                  className="rounded-xl bg-blue-50/75 dark:bg-white/[0.04] hover:bg-blue-100/80 dark:hover:bg-blue-500/15 border border-blue-100 dark:border-slate-700/50 p-3 text-left transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-blue-700 dark:text-sky-400 mb-2" />
                  <p className="text-xl font-extrabold text-blue-800 dark:text-white tabular-nums leading-none">
                    {dormList.length || 6}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
                    Unit Asrama
                  </p>
                </button>
              </div>
            </div>

            {/* Right Stack (md:col-span-7): Score Card + 2 Vibrant Square Action Cards */}
            <div className="md:col-span-7 flex flex-col gap-4 justify-between">
              {/* Top Wide Score Card (Indeks Ketertiban) */}
              <div className="evergreen-card rounded-[20px] p-4 flex items-center gap-4">
                <div className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-2xl bg-gradient-to-br from-amber-50 via-amber-100/70 to-emerald-50 dark:from-amber-500/15 dark:to-emerald-900/25 border border-amber-200/75 dark:border-amber-500/25 flex items-center justify-center shrink-0 shadow-xs">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/30">
                    <Award className="w-6 h-6" />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-blue-800 dark:text-sky-300 tabular-nums leading-none">
                      {orderlyRate}%
                    </span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Stabil
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                    Indeks Ketertiban Asrama
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('live-monitor')}
                      className="px-3 py-1.5 rounded-xl bg-white/90 dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Live Monitor
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('special-chronology')}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold shadow-sm shadow-emerald-600/25 transition-all cursor-pointer whitespace-nowrap"
                    >
                      Handover Shift
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom 2 Side-by-Side Vibrant Square Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                {/* Action Card A: Warm Amber (Konseling BK) */}
                <button
                  type="button"
                  onClick={() => onNavigateTab('counseling')}
                  className="text-left rounded-[20px] p-4 bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25 hover:shadow-lg hover:shadow-amber-500/35 hover:-translate-y-0.5 transition-all flex flex-col justify-between min-h-[146px] cursor-pointer group border border-white/25"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center">
                      <HeartHandshake className="w-5 h-5 text-white" />
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                      <ArrowUpRight className="w-4 h-4 text-white" />
                    </span>
                  </div>

                  <div className="mt-4">
                    <h4 className="text-[15px] font-bold text-white leading-snug">
                      Konseling BK
                    </h4>
                    <p className="text-[11px] text-white/90 mt-1 leading-relaxed">
                      Pendampingan intensif &amp; {activeCounselingCount} sesi aktif berjalan.
                    </p>
                  </div>
                </button>

                {/* Action Card B: Deep Teal-Ocean (Handover Shift) */}
                <button
                  type="button"
                  onClick={() => onNavigateTab('special-chronology')}
                  className="text-left rounded-[20px] p-4 bg-gradient-to-br from-teal-600 via-cyan-600 to-sky-600 text-white shadow-md shadow-teal-700/25 hover:shadow-lg hover:shadow-teal-700/35 hover:-translate-y-0.5 transition-all flex flex-col justify-between min-h-[146px] cursor-pointer group border border-white/25"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-white" />
                    </span>
                    <span className="w-7 h-7 rounded-lg bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
                      <ArrowUpRight className="w-4 h-4 text-white" />
                    </span>
                  </div>

                  <div className="mt-4">
                    <h4 className="text-[15px] font-bold text-white leading-snug">
                      Handover Shift
                    </h4>
                    <p className="text-[11px] text-white/90 mt-1 leading-relaxed">
                      Serah terima piket pagi, sore &amp; malam terstruktur.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Wide Card inside Right Well: Smooth Dual-Curve Aktivitas Asrama */}
          <div className="evergreen-card rounded-[20px] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-white tracking-[-0.01em]">
                Aktivitas Asrama
              </h3>

              {/* Center Legend Dots */}
              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-700" />
                  Kehadiran
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Kasus &amp; Izin
                </span>
              </div>

              {/* Period Switcher */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-200/80 dark:border-slate-700/50 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <Calendar className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                <select
                  value={activityPeriod}
                  onChange={(e) => setActivityPeriod(e.target.value as 'semester' | 'monthly')}
                  aria-label="Pilih periode aktivitas asrama"
                  className="bg-transparent focus:outline-none cursor-pointer pr-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="semester" className="text-slate-900">Semester Genap</option>
                  <option value="monthly" className="text-slate-900">Bulan Berjalan</option>
                </select>
              </div>
            </div>

            {/* Smooth Dual-Curve AreaChart */}
            <div className="relative h-[220px] w-full">
              {/* Floating Highlight Badge */}
              <div className="pointer-events-none hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-[#172e50] to-blue-700 text-white text-[11px] font-bold shadow-md shadow-blue-900/25 absolute right-[28%] top-3 z-10 tabular-nums">
                <span>{activeDormStudentsCount} siswa aktif</span>
              </div>

              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activitySeries}
                  margin={{ top: 18, right: 12, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="sapphireAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.26} />
                      <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="amberAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(30,58,95,0.08)'}
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 20, 40, 60, 80, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  />
                  <ReferenceLine
                    x={highlightLabel}
                    stroke="#1D4ED8"
                    strokeDasharray="4 4"
                    strokeOpacity={0.45}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      return (
                        <div className="glass-popover rounded-xl px-3 py-2 text-[11px] space-y-1">
                          <p className="font-bold text-slate-900 dark:text-white">{label}</p>
                          {payload.map((entry) => (
                            <p
                              key={String(entry.dataKey)}
                              className="flex items-center justify-between gap-3 tabular-nums"
                            >
                              <span className="text-slate-600 dark:text-slate-300">
                                {entry.name}:
                              </span>
                              <span className="font-bold text-blue-700 dark:text-sky-400">
                                {entry.value}%
                              </span>
                            </p>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="kasus"
                    name="Kasus & Izin"
                    stroke="#F59E0B"
                    strokeWidth={2.5}
                    fill="url(#amberAreaGrad)"
                    activeDot={{ r: 5, fill: '#F59E0B', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="kehadiran"
                    name="Kehadiran"
                    stroke="#1D4ED8"
                    strokeWidth={2.8}
                    fill="url(#sapphireAreaGrad)"
                    activeDot={{ r: 5.5, fill: '#1D4ED8', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          SECTION 2 (PRESERVED): RINGKASAN KONDISI & LAYANAN
         ===================================================================== */}
      <section className="evergreen-card rounded-[20px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-700/40 flex items-center justify-between gap-2 bg-white/50 dark:bg-white/[0.02]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-[-0.01em]">
            Ringkasan Kondisi &amp; Layanan
          </h2>
          <button
            type="button"
            onClick={onOpenLeaveModal}
            className="text-xs font-bold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
          >
            + Buat Izin Keluar
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-700/40">
          <button
            type="button"
            onClick={() => onNavigateTab('prayer-attendance')}
            className="p-5 text-left hover:bg-emerald-50/45 dark:hover:bg-emerald-500/10 transition-colors cursor-pointer group"
          >
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/90 dark:bg-emerald-500/15 flex items-center justify-center text-emerald-700 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <Activity className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                  Presensi &amp; Sholat
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed tabular-nums">
                  {activeDormStudentsCount} siswa aktif hadir ({occupancyRate}%) terpantau melalui scan wajah &amp; QR.
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('violations')}
            className="p-5 text-left hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors cursor-pointer group"
          >
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/90 dark:bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-400 group-hover:bg-amber-500 group-hover:text-white transition-colors shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                  Pelanggaran &amp; BK
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed tabular-nums">
                  {openViolationsCount} catatan tata tertib terbuka dan {activeCounselingCount} sesi konseling berjalan.
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('medical')}
            className="p-5 text-left hover:bg-sky-50/55 dark:hover:bg-sky-500/10 transition-colors cursor-pointer group"
          >
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl border border-teal-200/80 dark:border-teal-500/25 bg-teal-50/90 dark:bg-teal-500/15 flex items-center justify-center text-teal-700 dark:text-teal-400 group-hover:bg-teal-600 group-hover:text-white transition-colors shrink-0">
                <HeartPulse className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                  Klinik UKS &amp; Izin
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed tabular-nums">
                  {studentMedicalCount} rekam medis klinik UKS serta {activeLeavesCount} izin keluar aktif.
                </p>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3 (PRESERVED): JADWAL & AKTIVITAS + DOKUMEN & ARSIP RESMI
         ===================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* JADWAL & AKTIVITAS */}
        <section className="evergreen-card rounded-[20px] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-700/40 flex items-center justify-between bg-white/50 dark:bg-white/[0.02]">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-[-0.01em]">
              Jadwal &amp; Aktivitas
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('special-chronology')}
              className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Handover Shift
            </button>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-center">
            <div className="space-y-0">
              {timelineItems.map((item, idx) => {
                const isLast = idx === timelineItems.length - 1;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateTab(item.targetTab)}
                    className="w-full text-left flex items-stretch gap-3.5 group cursor-pointer"
                  >
                    <div className="flex flex-col items-center shrink-0">
                      {item.isCurrent ? (
                        <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-500/25 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-700 dark:bg-sky-400" />
                        </span>
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-teal-400/90 dark:bg-teal-500/55 text-white flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </span>
                      )}
                      {!isLast && (
                        <span
                          className="w-[1.5px] flex-1 bg-slate-200 dark:bg-slate-700/60 my-1 min-h-[26px]"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-4'}`}>
                      <p
                        className={`text-[13px] font-bold leading-snug truncate transition-colors ${
                          item.isCurrent
                            ? 'text-blue-700 dark:text-sky-400'
                            : 'text-slate-700 dark:text-slate-300 group-hover:text-blue-700 dark:group-hover:text-white'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 tabular-nums ${
                          item.isCurrent
                            ? 'text-slate-900 dark:text-slate-100 font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.dateText}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.actor}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* DOKUMEN & ARSIP RESMI */}
        <section className="evergreen-card rounded-[20px] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-700/40 flex items-center justify-between bg-white/50 dark:bg-white/[0.02]">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-[-0.01em]">
              Dokumen &amp; Arsip Resmi
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('letter-generator')}
              className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Cetak Surat
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-700/40 flex-1 flex flex-col justify-center">
            {officialDocuments.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onNavigateTab(doc.targetTab)}
                className="w-full px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-blue-50/55 dark:hover:bg-blue-500/10 transition-colors cursor-pointer group"
              >
                <PdfSheetIcon />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors truncate">
                    {doc.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
                    {doc.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* =====================================================================
          SECTION 4: DAILY ACTIVITY TRACKER
         ===================================================================== */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kegiatan harian atau unit asrama..."
              className="w-full pl-10 pr-4 py-2 min-h-[38px] rounded-xl bg-white/85 dark:bg-[#0c162b]/85 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/50 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600 transition-colors"
            />
          </div>

          {dormList.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedDormFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedDormFilter === 'ALL'
                    ? 'bg-gradient-to-r from-[#1e3a8a] to-blue-600 text-white shadow-xs shadow-blue-900/20'
                    : 'bg-white/85 dark:bg-[#0c162b]/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-blue-50'
                }`}
              >
                Semua Asrama
              </button>
              {dormList.slice(0, 4).map((dorm) => (
                <button
                  key={dorm}
                  type="button"
                  onClick={() => setSelectedDormFilter(dorm)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    selectedDormFilter === dorm
                      ? 'bg-gradient-to-r from-[#1e3a8a] to-blue-600 text-white shadow-xs shadow-blue-900/20'
                      : 'bg-white/85 dark:bg-[#0c162b]/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-blue-50'
                  }`}
                >
                  {dorm}
                </button>
              ))}
            </div>
          )}
        </div>

        <DailyActivityTracker
          dormList={dormList}
          selectedDormFilter={selectedDormFilter}
          searchQuery={searchQuery}
          currentUserName={currentUser?.fullName}
        />
      </div>
    </div>
  );
};
