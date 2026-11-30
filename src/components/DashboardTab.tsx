import React, { useState, useMemo } from 'react';
import {
  Plus,
  DoorOpen,
  Users,
  BookOpen,
  HeartPulse,
  Sparkles,
  ChevronDown,
  Search
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot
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

/**
 * Mini 7-bar vertical sparkline matching the Uko row-2 stat cards
 */
const MiniSparklineBars: React.FC<{
  heights: number[];
  activeColor: string;
  trackColor?: string;
}> = ({ heights, activeColor, trackColor = '#E2E8F0' }) => (
  <div className="flex items-end justify-center gap-[5px] h-10 mb-2.5" aria-hidden="true">
    {heights.map((pct, idx) => (
      <div
        key={idx}
        className="w-[3px] h-10 rounded-full relative overflow-hidden"
        style={{ backgroundColor: trackColor }}
      >
        <div
          className="absolute bottom-0 inset-x-0 rounded-full transition-all duration-500"
          style={{
            height: `${pct}%`,
            backgroundColor: activeColor
          }}
        />
      </div>
    ))}
  </div>
);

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
  const [showDormDropdown, setShowDormDropdown] = useState(false);

  // Unique dorms
  const dormList = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.dorm && s.dorm.trim()) set.add(s.dorm.trim());
    });
    return Array.from(set).sort();
  }, [students]);

  // Filtered datasets
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesDorm = selectedDormFilter === 'ALL' || s.dorm === selectedDormFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.dorm && s.dorm.toLowerCase().includes(q)) ||
        (s.class && s.class.toLowerCase().includes(q)) ||
        (s.caretaker && s.caretaker.toLowerCase().includes(q));
      return matchesDorm && matchesSearch;
    });
  }, [students, selectedDormFilter, searchQuery]);

  const filteredStudentIds = useMemo(
    () => new Set(filteredStudents.map((s) => String(s.id))),
    [filteredStudents]
  );

  const filteredViolations = useMemo(() => {
    return violations.filter((v) => {
      if (selectedDormFilter !== 'ALL' && !filteredStudentIds.has(String(v.studentId))) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          v.studentName.toLowerCase().includes(q) ||
          v.violation.toLowerCase().includes(q) ||
          (v.sanction && v.sanction.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [violations, selectedDormFilter, filteredStudentIds, searchQuery]);

  const filteredCounseling = useMemo(() => {
    return counseling.filter((c) => {
      if (selectedDormFilter !== 'ALL' && !filteredStudentIds.has(String(c.studentId))) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          c.studentName.toLowerCase().includes(q) ||
          c.caseDescription.toLowerCase().includes(q) ||
          c.counselor.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [counseling, selectedDormFilter, filteredStudentIds, searchQuery]);

  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      if (selectedDormFilter !== 'ALL' && !filteredStudentIds.has(String(l.studentId))) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          l.studentName.toLowerCase().includes(q) ||
          l.reason.toLowerCase().includes(q) ||
          l.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leaves, selectedDormFilter, filteredStudentIds, searchQuery]);

  // Core KPIs
  const totalStudentsCount = filteredStudents.length;
  const activeCounselingCount = filteredCounseling.filter((c) => c.status !== 'Resolved').length;
  const activeLeavesCount = filteredLeaves.filter((l) => l.status === 'Active').length;

  const activeDormStudentsCount = useMemo(() => {
    const activeLeaveStudentIds = new Set(
      filteredLeaves
        .filter((l) => l.status === 'Active' && filteredStudentIds.has(String(l.studentId)))
        .map((l) => String(l.studentId))
    );
    return Math.max(0, totalStudentsCount - activeLeaveStudentIds.size);
  }, [filteredLeaves, filteredStudentIds, totalStudentsCount]);

  const openViolationsCount = useMemo(() => {
    return filteredViolations.filter((v) => (v as { status?: string }).status !== 'Resolved').length;
  }, [filteredViolations]);

  const studentsWithoutSevereViolations = useMemo(() => {
    const severeStudentIds = new Set(
      filteredViolations.filter((v) => v.level >= 3).map((v) => String(v.studentId))
    );
    return filteredStudents.filter((s) => !severeStudentIds.has(String(s.id))).length;
  }, [filteredStudents, filteredViolations]);

  const orderlyRate = useMemo(() => {
    if (totalStudentsCount === 0) return 86;
    return Math.round((studentsWithoutSevereViolations / totalStudentsCount) * 100);
  }, [studentsWithoutSevereViolations, totalStudentsCount]);

  const occupancyRate = useMemo(() => {
    if (totalStudentsCount === 0) return 88;
    return Math.round((activeDormStudentsCount / totalStudentsCount) * 100);
  }, [activeDormStudentsCount, totalStudentsCount]);

  const pendingTaskOrders = useMemo(
    () => (connectingJournals || []).filter((j) => j.status === 'Menunggu Respon'),
    [connectingJournals]
  );

  // Weekly spline chart dataset (Sun..Sat) matching the Uko wave curve
  const weeklyActivityData = useMemo(() => {
    const base = Math.max(20, activeDormStudentsCount || 120);
    return [
      { day: 'Min', value: Math.round(base * 0.45), label: 'Minggu' },
      { day: 'Sen', value: Math.round(base * 0.72), label: 'Senin' },
      { day: 'Sel', value: Math.round(base * 0.54), label: 'Selasa' },
      { day: 'Rab', value: base, label: 'Rabu', isPeak: true },
      { day: 'Kam', value: Math.round(base * 0.84), label: 'Kamis' },
      { day: 'Jum', value: Math.round(base * 1.15), label: 'Jumat' },
      { day: 'Sab', value: Math.round(base * 0.92), label: 'Sabtu' }
    ];
  }, [activeDormStudentsCount]);

  // Active Projects / Units list (Row 3 Right Card)
  const activeProjectsList = useMemo(
    () => [
      {
        id: 'students',
        title: 'Data Induk Siswa',
        subtitle: `${dormList.length || 6} Unit Asrama Aktif`,
        metric: `+${activeDormStudentsCount}`,
        subMetric: `items:${totalStudentsCount}`,
        bgClass: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300',
        icon: Users
      },
      {
        id: 'connecting-journal',
        title: 'Jurnal Penghubung',
        subtitle: 'Koordinasi Guru & Wali',
        metric: `+${(connectingJournals || []).length}`,
        subMetric: `items:${pendingTaskOrders.length}`,
        bgClass: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
        icon: BookOpen
      },
      {
        id: 'counseling',
        title: 'Pendampingan BK',
        subtitle: 'Konseling & Tata Tertib',
        metric: `+${filteredCounseling.length}`,
        subMetric: `items:${openViolationsCount}`,
        bgClass: 'bg-blue-50 dark:bg-blue-500/15 text-[#4E97FD]',
        icon: Sparkles
      },
      {
        id: 'medical',
        title: 'Klinik UKS & Izin',
        subtitle: 'Rekam Medis & Pesiar',
        metric: `+${medicalRecords.length + filteredLeaves.length}`,
        subMetric: `items:${activeLeavesCount}`,
        bgClass: 'bg-rose-50 dark:bg-rose-500/15 text-rose-500 dark:text-rose-300',
        icon: HeartPulse
      }
    ],
    [
      dormList.length,
      activeDormStudentsCount,
      totalStudentsCount,
      connectingJournals,
      pendingTaskOrders.length,
      filteredCounseling.length,
      openViolationsCount,
      medicalRecords.length,
      filteredLeaves.length,
      activeLeavesCount
    ]
  );

  const displayName = useMemo(() => {
    if (currentUser?.fullName) {
      return currentUser.fullName.split(',')[0];
    }
    return userRole === 'guru' ? 'Guru Pengampu' : 'Wali Asuh';
  }, [currentUser, userRole]);

  // Circular gauge math for Row 2 Right Card ("Followers / 86%" style)
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, orderlyRate)) / 100);

  // Dual segment ring math for Row 4 Right Card ("Monthly Profits" style)
  const profitRadius = 52;
  const profitCircumference = 2 * Math.PI * profitRadius;
  const blueSegmentPct = Math.min(82, Math.max(25, Math.round(occupancyRate * 0.65)));
  const coralSegmentPct = Math.min(35, Math.max(12, 100 - blueSegmentPct - 20));
  const blueArcLength = (blueSegmentPct / 100) * profitCircumference;
  const coralArcLength = (coralSegmentPct / 100) * profitCircumference;

  return (
    <div className="space-y-6 text-[#1E293B] dark:text-slate-100">
      {/* ROW 1: UKO WELCOME HERO BANNER CARD */}
      <div className="uko-card bg-white dark:bg-[#171E2E] rounded-[18px] px-6 py-6 sm:px-8 sm:py-6 flex flex-col lg:flex-row items-center justify-between gap-6 relative overflow-hidden">
        {/* Left: Welcome Back Greeting */}
        <div className="space-y-1.5 text-center lg:text-left max-w-md z-10">
          <h2 className="text-xl sm:text-[23px] font-extrabold text-[#1E293B] dark:text-white tracking-[-0.02em]">
            Welcome back, {displayName}
          </h2>
          <p className="text-xs sm:text-[13px] text-[#94A3B8] leading-relaxed">
            Selamat bertugas kembali di dashboard keasramaan Sekolah Rakyat.
          </p>
        </div>

        {/* Center: Uko Laptop Character & Desk Flat Vector Illustration */}
        <div className="flex items-center justify-center shrink-0 z-10">
          <svg
            viewBox="0 0 280 140"
            fill="none"
            className="w-60 sm:w-68 h-28 sm:h-32 overflow-visible"
            aria-hidden="true"
          >
            {/* Floating Left Status Pill */}
            <rect
              x="14"
              y="38"
              width="66"
              height="18"
              rx="5"
              fill={isDark ? '#1E293B' : '#FFFFFF'}
              stroke={isDark ? '#334155' : '#EEF0F7'}
            />
            <circle cx="24" cy="47" r="4" fill="#4E97FD" />
            <rect x="33" y="44" width="38" height="2.5" rx="1.25" fill="#94A3B8" />
            <rect x="33" y="49" width="26" height="2.5" rx="1.25" fill="#CBD5E1" />

            {/* Floating Right Status Pill */}
            <rect
              x="198"
              y="18"
              width="66"
              height="18"
              rx="5"
              fill={isDark ? '#1E293B' : '#FFFFFF'}
              stroke={isDark ? '#334155' : '#EEF0F7'}
            />
            <circle cx="208" cy="27" r="3.5" fill="#64748B" />
            <rect x="216" y="24" width="40" height="2.5" rx="1.25" fill="#94A3B8" />
            <rect x="216" y="29" width="28" height="2.5" rx="1.25" fill="#CBD5E1" />

            {/* Person Shoulders & Torso */}
            <path
              d="M104 95C104 71 118 58 140 58C162 58 176 71 176 95V128H104V95Z"
              fill="#C7D2FE"
            />
            {/* Neck & Head */}
            <rect x="134" y="42" width="12" height="18" rx="6" fill="#FDBA8C" />
            <circle cx="140" cy="32" r="14" fill="#FDBA8C" />
            {/* Hair */}
            <path
              d="M126 30C126 19 133 14 143 15C151 16 156 22 154 31C151 25 145 23 137 24C131 25 128 28 126 30Z"
              fill="#1E293B"
            />

            {/* Left Potted Plant */}
            <path
              d="M72 113C66 105 62 98 64 93C67 93 72 99 75 108Z"
              fill="#4E97FD"
            />
            <path
              d="M76 113C79 103 85 97 89 96C89 101 84 108 78 113Z"
              fill="#60A5FA"
            />
            <path d="M65 113H85L82 128H68L65 113Z" fill="#1E293B" />

            {/* Laptop Screen Back */}
            <rect x="108" y="84" width="64" height="42" rx="4" fill="#1E293B" />
            <circle cx="140" cy="105" r="4.5" fill="#4E97FD" />
            <rect x="100" y="124" width="80" height="4" rx="2" fill="#0F172A" />

            {/* Right Coffee Mug */}
            <rect x="206" y="106" width="18" height="22" rx="3" fill="#4E97FD" />
            <path
              d="M224 111H227C229.5 111 231 113 231 115.5C231 118 229.5 120 227 120H224"
              stroke="#4E97FD"
              strokeWidth="2.5"
            />
            {/* Desk Base Line */}
            <line
              x1="50"
              y1="128"
              x2="238"
              y2="128"
              stroke={isDark ? '#334155' : '#E2E8F0'}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Right: Dual Uko Action Buttons (Laporan Kasus + Scan Absen) */}
        <div className="flex flex-wrap items-center justify-center lg:justify-end gap-3 z-10 shrink-0">
          <button
            type="button"
            onClick={onOpenViolationModal}
            className="px-5 py-2.5 min-h-[40px] rounded-xl bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 text-[#64748B] dark:text-slate-200 text-xs font-bold shadow-[0_8px_20px_rgba(37,43,66,0.07)] border border-[#EEF0F7] dark:border-white/10 transition-all cursor-pointer whitespace-nowrap"
          >
            Laporan Kasus
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('prayer-attendance')}
            className="px-5 py-2.5 min-h-[40px] rounded-xl bg-[#4E97FD] hover:bg-[#3B82F6] text-white text-xs font-bold shadow-[0_8px_20px_rgba(78,151,253,0.35)] transition-all active:scale-98 cursor-pointer whitespace-nowrap"
          >
            Scan Absen
          </button>
        </div>
      </div>

      {/* ROW 2: 3 MINI SPARKLINE COLUMNS (7 COLS) + FOLLOWERS / KETERTIBAN RING CARD (5 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: 3 Sparkline Metrics Card */}
        <div className="lg:col-span-7 uko-card bg-white dark:bg-[#171E2E] rounded-[18px] p-6 sm:px-8 sm:py-7 flex items-center">
          <div className="w-full grid grid-cols-3 gap-4 divide-x divide-[#F1F5F9] dark:divide-white/10">
            {/* Metric 1: Coral Red Sparkline */}
            <button
              type="button"
              onClick={() => onNavigateTab('students')}
              className="flex flex-col items-center justify-center text-center px-2 group cursor-pointer"
            >
              <MiniSparklineBars
                heights={[55, 35, 78, 45, 92, 60, 48]}
                activeColor="#FF7E7E"
                trackColor={isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9'}
              />
              <span className="text-xs font-semibold text-[#94A3B8] group-hover:text-[#1E293B] dark:group-hover:text-white transition-colors">
                Siswa Aktif
              </span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#1E293B] dark:text-white tabular-nums mt-1">
                {activeDormStudentsCount.toLocaleString('id-ID')}
              </span>
            </button>

            {/* Metric 2: Purple Sparkline */}
            <button
              type="button"
              onClick={() => onNavigateTab('prayer-attendance')}
              className="flex flex-col items-center justify-center text-center px-2 group cursor-pointer"
            >
              <MiniSparklineBars
                heights={[70, 42, 85, 30, 65, 90, 52]}
                activeColor="#A78BFA"
                trackColor={isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9'}
              />
              <span className="text-xs font-semibold text-[#94A3B8] group-hover:text-[#1E293B] dark:group-hover:text-white transition-colors">
                Total Terdaftar
              </span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#1E293B] dark:text-white tabular-nums mt-1">
                {totalStudentsCount.toLocaleString('id-ID')}
              </span>
            </button>

            {/* Metric 3: Sky Blue Sparkline */}
            <button
              type="button"
              onClick={() => onNavigateTab('violations')}
              className="flex flex-col items-center justify-center text-center px-2 group cursor-pointer"
            >
              <MiniSparklineBars
                heights={[40, 62, 50, 82, 48, 75, 90]}
                activeColor="#4E97FD"
                trackColor={isDark ? 'rgba(255,255,255,0.1)' : '#F1F5F9'}
              />
              <span className="text-xs font-semibold text-[#94A3B8] group-hover:text-[#1E293B] dark:group-hover:text-white transition-colors">
                Kasus &amp; Izin
              </span>
              <span className="text-xl sm:text-2xl font-extrabold text-[#1E293B] dark:text-white tabular-nums mt-1">
                {(openViolationsCount + activeLeavesCount).toLocaleString('id-ID')}
              </span>
            </button>
          </div>
        </div>

        {/* Right 5 Cols: Circular Coral Progress Card ("Followers / 86%" Style) */}
        <div className="lg:col-span-5 uko-card bg-white dark:bg-[#171E2E] rounded-[18px] p-6 sm:px-7 sm:py-6 flex items-center justify-between gap-4">
          <div className="space-y-2 max-w-[230px]">
            <h3 className="text-sm font-bold text-[#1E293B] dark:text-white">
              Ketertiban Asrama
            </h3>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Indeks ketertiban dan kepatuhan siswa aktif di seluruh asrama hari ini.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab('live-monitor')}
              className="inline-block pt-1 text-xs font-bold text-[#FF8A65] hover:text-[#F97316] underline underline-offset-4 cursor-pointer"
            >
              Pelajari Detail
            </button>
          </div>

          {/* Circular Coral Ring Gauge */}
          <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9'}
                strokeWidth="6.5"
              />
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="#FF8A65"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700"
              />
            </svg>
            <span className="absolute text-base font-extrabold text-[#64748B] dark:text-slate-200 tabular-nums">
              {orderlyRate}%
            </span>
          </div>
        </div>
      </div>

      {/* ROW 3: USERS SPLINE CHART (7 COLS) + ACTIVE PROJECTS LIST (5 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Smooth Blue Area Chart ("Users in the last 6 hours" style) */}
        <div className="lg:col-span-7 uko-card bg-white dark:bg-[#171E2E] rounded-[18px] p-6 sm:p-7 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1E293B] dark:text-white">
              Aktivitas &amp; Presensi Siswa (7 Hari Terakhir)
            </h3>

            {/* Dormitory Filter Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowDormDropdown((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F3F4F9] dark:bg-white/5 text-xs font-semibold text-[#64748B] dark:text-slate-300 hover:text-[#1E293B] dark:hover:text-white transition-colors cursor-pointer"
              >
                <span className="max-w-[130px] truncate">
                  {selectedDormFilter === 'ALL' ? 'Semua Asrama' : selectedDormFilter}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
              </button>

              {showDormDropdown && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setShowDormDropdown(false)} />
                  <div className="absolute right-0 mt-2 w-52 glass-popover rounded-2xl py-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDormFilter('ALL');
                        setShowDormDropdown(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        selectedDormFilter === 'ALL'
                          ? 'bg-[#EEF5FF] dark:bg-[#4E97FD]/20 text-[#4E97FD] font-bold'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      Semua Asrama ({students.length})
                    </button>
                    {dormList.map((dorm) => (
                      <button
                        key={dorm}
                        type="button"
                        onClick={() => {
                          setSelectedDormFilter(dorm);
                          setShowDormDropdown(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          selectedDormFilter === dorm
                            ? 'bg-[#EEF5FF] dark:bg-[#4E97FD]/20 text-[#4E97FD] font-bold'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        {dorm}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Smooth Blue Spline Chart with Callout Badge */}
          <div className="relative h-[240px] w-full pt-4">
            {/* Floating Callout Pill above Wednesday/Peak matching the screenshot's "1250" pill */}
            <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-4 z-10 bg-white dark:bg-[#1E293B] px-3.5 py-1 rounded-full shadow-[0_8px_20px_rgba(78,151,253,0.22)] border border-[#EEF0F7] dark:border-white/10">
              <span className="text-xs font-extrabold text-[#4E97FD] tabular-nums">
                {activeDormStudentsCount} Siswa
              </span>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={weeklyActivityData}
                margin={{ top: 24, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="ukoBlueArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4E97FD" stopOpacity={0.24} />
                    <stop offset="85%" stopColor="#4E97FD" stopOpacity={0.03} />
                    <stop offset="100%" stopColor="#4E97FD" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke={isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'}
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 600 }}
                  dy={8}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload as (typeof weeklyActivityData)[number];
                    return (
                      <div className="bg-white dark:bg-[#1E293B] border border-[#EEF0F7] dark:border-white/10 rounded-xl px-3.5 py-2 shadow-lg text-xs">
                        <p className="font-bold text-[#1E293B] dark:text-white">{item.label}</p>
                        <p className="font-extrabold text-[#4E97FD] tabular-nums mt-0.5">
                          {item.value.toLocaleString('id-ID')} siswa hadir
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#4E97FD"
                  strokeWidth={2.5}
                  fill="url(#ukoBlueArea)"
                  activeDot={{
                    r: 5,
                    fill: '#4E97FD',
                    stroke: '#FFFFFF',
                    strokeWidth: 2.5
                  }}
                />
                <ReferenceDot
                  x="Rab"
                  y={activeDormStudentsCount || 120}
                  r={4.5}
                  fill="#4E97FD"
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 5 Cols: Active Projects Style Card ("Unit & Program Aktif") */}
        <div className="lg:col-span-5 uko-card bg-white dark:bg-[#171E2E] rounded-[18px] p-6 sm:p-7 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1E293B] dark:text-white">
              Unit &amp; Program Aktif
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('live-monitor')}
              className="text-xs font-semibold text-[#94A3B8] hover:text-[#4E97FD] underline underline-offset-4 transition-colors cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="space-y-4 my-auto">
            {activeProjectsList.map((proj) => {
              const Icon = proj.icon;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onNavigateTab(proj.id)}
                  className="w-full flex items-center justify-between gap-3 text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${proj.bgClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-[13px] font-bold text-[#1E293B] dark:text-white group-hover:text-[#4E97FD] transition-colors truncate">
                        {proj.title}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                        {proj.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs sm:text-[13px] font-extrabold text-[#4E97FD] tabular-nums">
                      {proj.metric}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums mt-0.5">
                      {proj.subMetric}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ROW 4: PROMO ACTION CARD (7 COLS) + MONTHLY PROFITS RING CARD (5 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Promotional / Action Spotlight Card ("Buy Uko & Get 15% Off" style) */}
        <div className="lg:col-span-7 uko-card bg-white dark:bg-[#171E2E] rounded-[18px] p-6 sm:px-8 sm:py-7 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-3 text-center sm:text-left max-w-sm z-10">
            <div className="space-y-1">
              <h3 className="text-lg sm:text-[21px] font-extrabold text-[#1E293B] dark:text-white tracking-[-0.02em]">
                Handover Shift &amp; Laporan
              </h3>
              <p className="text-xs sm:text-[13px] text-[#94A3B8] leading-relaxed">
                Serah terima shift Pagi, Sore &amp; Malam serta pencatatan kasus asrama lebih tertata.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab('special-chronology')}
                className="px-5 py-2.5 min-h-[40px] rounded-xl bg-[#4E97FD] hover:bg-[#3B82F6] text-white text-xs font-bold shadow-[0_8px_18px_rgba(78,151,253,0.35)] transition-all cursor-pointer whitespace-nowrap"
              >
                Buka Handover
              </button>
              <button
                type="button"
                onClick={onOpenViolationModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl bg-[#F3F4F9] dark:bg-white/10 hover:bg-[#E2E8F0] dark:hover:bg-white/15 text-[#1E293B] dark:text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#4E97FD]" />
                <span>Catat Kasus</span>
              </button>
              <button
                type="button"
                onClick={onOpenLeaveModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl bg-[#F3F4F9] dark:bg-white/10 hover:bg-[#E2E8F0] dark:hover:bg-white/15 text-[#1E293B] dark:text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <DoorOpen className="w-3.5 h-3.5 text-[#FF8A65]" />
                <span>Izin Keluar</span>
              </button>
            </div>
          </div>

          {/* Right Vector Illustration matching the bottom-left Uko card */}
          <div className="shrink-0 z-10">
            <svg
              viewBox="0 0 180 140"
              fill="none"
              className="w-40 sm:w-44 h-32 overflow-visible"
              aria-hidden="true"
            >
              {/* Pink/Coral Circle Accent */}
              <circle cx="62" cy="44" r="24" fill="#FB7185" />
              {/* Soft Grey Circle Backdrop */}
              <circle
                cx="92"
                cy="68"
                r="48"
                fill={isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'}
              />
              {/* Checklist Board */}
              <rect x="46" y="72" width="68" height="54" rx="4" fill="#94A3B8" />
              <rect x="53" y="80" width="9" height="9" rx="1.5" fill="#E2E8F0" />
              <line x1="68" y1="84" x2="104" y2="84" stroke="#E2E8F0" strokeWidth="2" />
              <rect x="53" y="95" width="9" height="9" rx="1.5" fill="#E2E8F0" />
              <line x1="68" y1="99" x2="104" y2="99" stroke="#E2E8F0" strokeWidth="2" />
              <rect x="53" y="110" width="9" height="9" rx="1.5" fill="#E2E8F0" />
              <line x1="68" y1="114" x2="96" y2="114" stroke="#E2E8F0" strokeWidth="2" />

              {/* Standing Character Figure on Right */}
              <circle cx="126" cy="34" r="7" fill="#1E293B" />
              <circle cx="122" cy="40" r="6" fill="#FDBA8C" />
              <path
                d="M110 54C113 48 128 48 133 55L137 78H113L110 54Z"
                fill="#C7D2FE"
              />
              <path
                d="M115 78H134L130 124H123L122 95L116 124H110L115 78Z"
                fill="#1E293B"
              />
            </svg>
          </div>
        </div>

        {/* Right 5 Cols: Monthly Profits Style Multi-Segment Ring Card ("Rekapitulasi Bulanan") */}
        <div className="lg:col-span-5 uko-card bg-white dark:bg-[#171E2E] rounded-[18px] p-6 sm:p-7 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[#1E293B] dark:text-white">
              Rekapitulasi Bulanan
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Indeks Kehadiran &amp; Ketertiban {orderlyRate}%
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 my-auto">
            {/* Left Legend Breakdown */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4E97FD] shrink-0" />
                  <span className="text-xs font-bold text-[#1E293B] dark:text-white">
                    Siswa Hadir Asrama
                  </span>
                </div>
                <p className="text-base font-extrabold text-[#4E97FD] tabular-nums pl-4.5 mt-1">
                  {occupancyRate}%
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF8A65] shrink-0" />
                  <span className="text-xs font-bold text-[#1E293B] dark:text-white">
                    Izin &amp; Konseling BK
                  </span>
                </div>
                <p className="text-base font-extrabold text-[#FF8A65] tabular-nums pl-4.5 mt-1">
                  {Math.max(0, 100 - occupancyRate)}%
                </p>
              </div>
            </div>

            {/* Right Multi-Segment Donut Ring */}
            <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90">
                {/* Base Track */}
                <circle
                  cx="60"
                  cy="60"
                  r={profitRadius}
                  fill="none"
                  stroke={isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
                  strokeWidth="6"
                />
                {/* Blue Arc */}
                <circle
                  cx="60"
                  cy="60"
                  r={profitRadius}
                  fill="none"
                  stroke="#4E97FD"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={`${blueArcLength} ${profitCircumference}`}
                  strokeDashoffset={0}
                />
                {/* Coral Arc */}
                <circle
                  cx="60"
                  cy="60"
                  r={profitRadius}
                  fill="none"
                  stroke="#FF8A65"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={`${coralArcLength} ${profitCircumference}`}
                  strokeDashoffset={-blueArcLength}
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-[11px] font-semibold text-[#94A3B8] block">
                  Total
                </span>
                <span className="text-base font-extrabold text-[#64748B] dark:text-white tabular-nums">
                  {totalStudentsCount.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 5: QUICK SEARCH & DAILY ACTIVITY TRACKER */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari siswa, asrama, kegiatan harian..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-xl bg-white dark:bg-[#171E2E] border border-[#EEF0F7] dark:border-white/10 text-xs text-[#1E293B] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#4E97FD] shadow-2xs transition-all"
            />
          </div>
        </div>

        <DailyActivityTracker
          dormList={dormList}
          selectedDormFilter={selectedDormFilter}
          searchQuery={searchQuery}
        />
      </div>
    </div>
  );
};
