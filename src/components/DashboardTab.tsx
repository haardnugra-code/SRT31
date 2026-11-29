import React, { useState, useMemo } from 'react';
import {
  Plus,
  DoorOpen,
  Search,
  ChevronDown,
  ArrowUpRight,
  QrCode,
  Users,
  BarChart3,
  PieChart as PieChartIcon,
  Calendar,
  FileSpreadsheet,
  Activity,
  Sparkles,
  MessageSquare,
  CheckCircle2,
  Building2,
  FileCheck2,
  Brain
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import {
  Student,
  Violation,
  Counseling,
  Leave,
  MedicalRecord,
  ConnectingJournal,
  StudentProfileHistoryNote
} from '../types';
import { loadStudentProfileNotes } from '../services/storage';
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
  glassTheme?: 'frost-white' | 'glass-black';
  onOpenViolationModal: () => void;
  onOpenLeaveModal: () => void;
  onNavigateTab: (tab: string) => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  students,
  violations,
  counseling,
  leaves,
  medicalRecords = [],
  connectingJournals = [],
  announcement,
  userRole = 'admin',
  glassTheme = 'frost-white',
  onOpenViolationModal,
  onOpenLeaveModal,
  onNavigateTab
}) => {
  const isDark = glassTheme === 'glass-black';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDormFilter, setSelectedDormFilter] = useState<string>('ALL');
  const [showDormDropdown, setShowDormDropdown] = useState(false);
  const [messageFilter, setMessageFilter] = useState<'all' | 'journal' | 'counseling' | 'profile'>('all');
  const [summaryChartType, setSummaryChartType] = useState<'bar' | 'pie'>('bar');

  // Saved JSON profile notes
  const profileNotes: StudentProfileHistoryNote[] = useMemo(() => {
    try {
      return loadStudentProfileNotes();
    } catch {
      return [];
    }
  }, [students, violations]);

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

  const filteredProfileNotes = useMemo(() => {
    return profileNotes.filter((n) => {
      if (selectedDormFilter !== 'ALL' && !filteredStudentIds.has(String(n.studentId))) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          n.studentName.toLowerCase().includes(q) ||
          n.title.toLowerCase().includes(q) ||
          n.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [profileNotes, selectedDormFilter, filteredStudentIds, searchQuery]);

  // Core KPIs
  const totalStudentsCount = filteredStudents.length;
  const activeCounselingCount = filteredCounseling.filter((c) => c.status !== 'Resolved').length;
  const resolvedCounselingCount = filteredCounseling.filter((c) => c.status === 'Resolved').length;
  const activeLeavesCount = filteredLeaves.filter((l) => l.status === 'Active').length;
  const severeViolationsCount = filteredViolations.filter((v) => v.level >= 4).length;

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

  const pendingCounselingCount = activeCounselingCount;
  const openCounselingOnlyCount = useMemo(
    () => filteredCounseling.filter((c) => c.status === 'Open').length,
    [filteredCounseling]
  );
  const inProgressCounselingCount = useMemo(
    () => filteredCounseling.filter((c) => c.status === 'In Progress' || c.status === 'Referred').length,
    [filteredCounseling]
  );

  // Operational summary chart dataset (SkillHub lime + neutral charcoal palette)
  const dormSummaryChartData = useMemo(
    () => [
      {
        key: 'active_dorm',
        name: 'Siswa Aktif di Asrama',
        shortName: 'Aktif Asrama',
        value: activeDormStudentsCount,
        color: '#84cc16',
        pieColor: '#84cc16',
        detail: `${activeDormStudentsCount} dari ${totalStudentsCount} siswa · ${activeLeavesCount} izin keluar`,
        targetTab: 'students',
        isHighlight: true
      },
      {
        key: 'open_violations',
        name: 'Pelanggaran Terbuka',
        shortName: 'Pelanggaran',
        value: openViolationsCount,
        color: isDark ? '#52525b' : '#e4e4e7',
        pieColor: isDark ? '#f4f4f5' : '#18181b',
        detail:
          severeViolationsCount > 0
            ? `${severeViolationsCount} kasus berat (T4–T5) · perlu pembinaan`
            : `${openViolationsCount} catatan tata tertib tercatat`,
        targetTab: 'violations',
        isHighlight: false
      },
      {
        key: 'pending_counseling',
        name: 'Konseling Menunggu',
        shortName: 'Konseling BK',
        value: pendingCounselingCount,
        color: isDark ? '#3f3f46' : '#f1f1f4',
        pieColor: isDark ? '#71717a' : '#d4d4d8',
        detail: `${openCounselingOnlyCount} baru · ${inProgressCounselingCount} dalam proses`,
        targetTab: 'counseling',
        isHighlight: false
      }
    ],
    [
      activeDormStudentsCount,
      totalStudentsCount,
      activeLeavesCount,
      openViolationsCount,
      severeViolationsCount,
      pendingCounselingCount,
      openCounselingOnlyCount,
      inProgressCounselingCount,
      isDark
    ]
  );

  const summaryTotalItems = useMemo(
    () => dormSummaryChartData.reduce((sum, item) => sum + item.value, 0),
    [dormSummaryChartData]
  );

  // Rates for Course Performance / Performa Ketertiban gauge
  const studentsWithoutSevereViolations = useMemo(() => {
    const severeStudentIds = new Set(
      filteredViolations.filter((v) => v.level >= 3).map((v) => String(v.studentId))
    );
    return filteredStudents.filter((s) => !severeStudentIds.has(String(s.id))).length;
  }, [filteredStudents, filteredViolations]);

  const orderlyRate = useMemo(() => {
    if (totalStudentsCount === 0) return 100;
    return Math.round((studentsWithoutSevereViolations / totalStudentsCount) * 100);
  }, [studentsWithoutSevereViolations, totalStudentsCount]);

  const occupancyRate = useMemo(() => {
    if (totalStudentsCount === 0) return 100;
    return Math.round((activeDormStudentsCount / totalStudentsCount) * 100);
  }, [activeDormStudentsCount, totalStudentsCount]);

  const handlingRate = useMemo(() => {
    const totalCases = filteredCounseling.length + filteredViolations.length;
    if (totalCases === 0) return 96;
    const handled = resolvedCounselingCount + filteredViolations.filter((v) => Boolean(v.sanction)).length;
    return Math.min(100, Math.max(12, Math.round((handled / totalCases) * 100)));
  }, [filteredCounseling, filteredViolations, resolvedCounselingCount]);

  // Leave urgency
  const getLeaveUrgency = (returnDateStr: string) => {
    if (!returnDateStr) return { status: 'safe', label: 'Normal', diffDays: 99 };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const returnD = parseLocalDate(returnDateStr);
    if (!returnD) return { status: 'safe', label: 'Normal', diffDays: 99 };
    returnD.setHours(0, 0, 0, 0);
    const diffTime = returnD.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { status: 'overdue', label: `Terlambat ${Math.abs(diffDays)} hr`, diffDays };
    if (diffDays === 0) return { status: 'today', label: 'Kembali hari ini', diffDays };
    if (diffDays <= 2) return { status: 'near', label: `H-${diffDays} kembali`, diffDays };
    return { status: 'safe', label: `Aman · H-${diffDays}`, diffDays };
  };

  const activeLeavesWithUrgency = useMemo(() => {
    return filteredLeaves
      .filter((l) => l.status === 'Active')
      .map((l) => {
        const student = students.find((s) => String(s.id) === String(l.studentId));
        return {
          ...l,
          dorm: student?.dorm || 'Utama',
          urgency: getLeaveUrgency(l.returnDate)
        };
      });
  }, [filteredLeaves, students]);

  const overdueLeaves = activeLeavesWithUrgency.filter((l) => l.urgency.status === 'overdue');
  const pendingTaskOrders = (connectingJournals || []).filter((j) => j.status === 'Menunggu Respon');

  const onTimeLeaveRate = useMemo(() => {
    if (activeLeavesWithUrgency.length === 0) return 100;
    const onTime = activeLeavesWithUrgency.length - overdueLeaves.length;
    return Math.round((onTime / activeLeavesWithUrgency.length) * 100);
  }, [activeLeavesWithUrgency.length, overdueLeaves.length]);

  // Recent Feed Messages (Jurnal, BK, Profil Baik)
  const feedMessages = useMemo(() => {
    interface FeedItem {
      id: string;
      title: string;
      author: string;
      categoryLabel: string;
      category: 'journal' | 'counseling' | 'profile';
      dateLabel: string;
      date: Date;
      targetTab: string;
    }

    const list: FeedItem[] = [];

    (connectingJournals || []).forEach((j) => {
      const d = parseLocalDate(j.date) || new Date(0);
      list.push({
        id: `cj-${j.id}`,
        title: j.taskInstruction || j.chronology || 'Pemantauan belajar malam asrama',
        author: j.studentName || j.teacherName || 'Guru & Wali Asuh',
        categoryLabel: j.status === 'Menunggu Respon' ? 'Task Guru' : 'Jurnal Selesai',
        category: 'journal',
        dateLabel: j.date ? formatDateIndonesian(j.date) : 'Baru saja',
        date: d,
        targetTab: 'connecting-journal'
      });
    });

    filteredCounseling.forEach((c) => {
      const d = parseLocalDate(c.date) || new Date(0);
      list.push({
        id: `cs-${c.id}`,
        title: c.caseDescription || `Sesi konseling ${c.studentName}`,
        author: `${c.studentName} (${c.counselor})`,
        categoryLabel: c.status === 'Resolved' ? 'BK Tuntas' : 'Konseling BK',
        category: 'counseling',
        dateLabel: c.date ? formatDateIndonesian(c.date) : 'Baru saja',
        date: d,
        targetTab: 'counseling'
      });
    });

    filteredProfileNotes.forEach((n) => {
      const d = parseLocalDate(n.date) || new Date(0);
      list.push({
        id: `pn-${n.id}`,
        title: `${n.title}${n.description ? ` — ${n.description}` : ''}`,
        author: n.studentName,
        categoryLabel: `+${n.points || 10} Poin Baik`,
        category: 'profile',
        dateLabel: n.date ? formatDateIndonesian(n.date) : 'Tersimpan',
        date: d,
        targetTab: 'profile'
      });
    });

    if (list.length === 0) {
      filteredStudents.slice(0, 4).forEach((s, idx) => {
        list.push({
          id: `st-${s.id}`,
          title: `Pemantauan rutin siswa asrama ${s.dorm || 'Utama'}`,
          author: s.name,
          categoryLabel: s.caretaker ? `Wali: ${s.caretaker}` : 'Terdaftar',
          category: 'profile',
          dateLabel: 'Aktif',
          date: new Date(Date.now() - idx * 3600000),
          targetTab: 'profile'
        });
      });
    }

    const filtered = messageFilter === 'all' ? list : list.filter((item) => item.category === messageFilter);
    return filtered.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 4);
  }, [connectingJournals, filteredCounseling, filteredProfileNotes, filteredStudents, messageFilter]);

  // Dormitory Summary Cards for Bottom Strip
  const dormSummaryList = useMemo(() => {
    const dormNames = dormList.length > 0 ? dormList : ['Wisma Putra A', 'Wisma Putri B', 'Wisma Nusantara'];
    return dormNames.slice(0, 4).map((dormName) => {
      const dormStudents = students.filter((s) => (s.dorm || '').trim() === dormName);
      const count = dormStudents.length;
      const studentIds = new Set(dormStudents.map((s) => String(s.id)));
      const activeDormLeaves = leaves.filter(
        (l) => l.status === 'Active' && studentIds.has(String(l.studentId))
      ).length;
      return {
        name: dormName,
        present: Math.max(0, count - activeDormLeaves),
        total: count
      };
    });
  }, [dormList, students, leaves]);

  const formattedToday = useMemo(() => {
    const now = new Date();
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }, []);

  // Semicircle gauge geometry (Course Performance style)
  const gaugeRadius = 64;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCircumference * (1 - Math.min(100, Math.max(0, orderlyRate)) / 100);

  // Segmented bar fill percentage (Growth Overview style)
  const tickCount = 30;
  const filledRatio = Math.min(100, Math.max(12, occupancyRate));

  return (
    <div className="space-y-6 text-[#111111] dark:text-zinc-100">
      {/* 1. CLEAN SEARCH & GREETING HEADER (SkillHub Style) */}
      <div className="space-y-4">
        {/* Top Row: Minimal Search Input + Dorm Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari siswa, asrama, catatan..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-xl bg-[#F5F5F7] dark:bg-white/[0.06] border border-transparent focus:border-[#D4D4D8] dark:focus:border-white/20 focus:bg-white dark:focus:bg-white/[0.09] text-xs sm:text-[13px] text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none transition-all"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
              {formattedToday}
            </span>

            {/* Dorm Filter Dropdown ("This Month v" style) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowDormDropdown((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-white dark:bg-white/[0.05] border border-[#E6E6EB] dark:border-white/12 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-[#F7F7F9] dark:hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="max-w-[130px] truncate">
                  {selectedDormFilter === 'ALL' ? 'Semua Asrama' : `Asrama ${selectedDormFilter}`}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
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
                          ? 'bg-[#F4F4F6] dark:bg-white/10 text-[#111111] dark:text-white font-semibold'
                          : 'text-zinc-600 dark:text-zinc-300 hover:bg-[#F7F7F9] dark:hover:bg-white/8'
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
                            ? 'bg-[#F4F4F6] dark:bg-white/10 text-[#111111] dark:text-white font-semibold'
                            : 'text-zinc-600 dark:text-zinc-300 hover:bg-[#F7F7F9] dark:hover:bg-white/8'
                        }`}
                      >
                        Asrama {dorm}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Greeting Display Row + Dominant Pure Black CTA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#111111] dark:text-white leading-tight">
              Selamat datang, {userRole === 'guru' ? 'Guru Pengampu' : 'Wali Asuh'}!
            </h2>
            <p className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400">
              {selectedDormFilter === 'ALL' ? 'Ringkasan seluruh unit asrama' : `Fokus unit Asrama ${selectedDormFilter}`}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{totalStudentsCount} siswa terdaftar</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{medicalRecords.length} catatan UKS</span>
            </p>
          </div>

          {/* Action Strip: 1 Primary Black CTA + 2 Clean Bordered Quick Actions */}
          <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={onOpenViolationModal}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 min-h-[42px] rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold transition-all active:scale-[0.99] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Catat Kasus</span>
            </button>
            <button
              type="button"
              onClick={onOpenLeaveModal}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white dark:bg-white/[0.05] hover:bg-[#F7F7F9] dark:hover:bg-white/10 border border-[#E6E6EB] dark:border-white/12 text-[#111111] dark:text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <DoorOpen className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span className="truncate">Izin Keluar</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('prayer-attendance')}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white dark:bg-white/[0.05] hover:bg-[#F7F7F9] dark:hover:bg-white/10 border border-[#E6E6EB] dark:border-white/12 text-[#111111] dark:text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span className="truncate">Absensi</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. SIGNATURE SKILLHUB 3-CARD ANALYTICS BENTO ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* CARD 1: GROWTH OVERVIEW STYLE (Ringkasan Asrama + Segmented Gradient Tick Bar) */}
        <div className="lg:col-span-4 bg-white dark:bg-[#19191E] rounded-[22px] border border-[#EFEFF2] dark:border-white/8 p-5 sm:p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-[#111111] dark:text-white tracking-[-0.01em]">
              Ringkasan Asrama
            </h3>
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 border border-[#ECECF0] dark:border-white/10 rounded-lg px-2.5 py-1">
              {occupancyRate}% Hadir
            </span>
          </div>

          <div className="space-y-5">
            <div>
              <p className="text-4xl font-bold tracking-[-0.03em] text-[#111111] dark:text-white tabular-nums leading-none">
                {activeDormStudentsCount.toLocaleString('id-ID')}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5">
                Siswa Aktif di Asrama
              </p>
            </div>

            <div className="flex items-end justify-between gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('violations')}
                className="text-left group cursor-pointer"
              >
                <p className="text-xl font-bold text-[#111111] dark:text-white tabular-nums group-hover:text-[#65A30D] dark:group-hover:text-lime-400 transition-colors">
                  {openViolationsCount.toLocaleString('id-ID')}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Pelanggaran Terbuka
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('counseling')}
                className="text-right group cursor-pointer"
              >
                <p className="text-xl font-bold text-[#111111] dark:text-white tabular-nums group-hover:text-[#65A30D] dark:group-hover:text-lime-400 transition-colors">
                  {pendingCounselingCount.toLocaleString('id-ID')}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Konseling Menunggu
                </p>
              </button>
            </div>
          </div>

          {/* Signature SkillHub Segmented Tick Bar with Pastel Rose-Peach-to-Lime Gradient Fill */}
          <div className="space-y-2">
            <div className="relative h-9 w-full rounded-md overflow-hidden flex items-stretch justify-between gap-[3px]">
              {/* Background Micro Ticks */}
              {Array.from({ length: tickCount }).map((_, idx) => (
                <span
                  key={idx}
                  className="flex-1 bg-[#EAEAEF] dark:bg-white/10 rounded-[1px]"
                />
              ))}

              {/* Active Gradient Overlay + Sharp Lime Cap */}
              <div
                className="absolute inset-y-0 left-0 rounded-l-md transition-all duration-500"
                style={{
                  width: `${filledRatio}%`,
                  background:
                    'linear-gradient(90deg, rgba(251, 207, 202, 0.85) 0%, rgba(254, 240, 199, 0.85) 52%, rgba(190, 242, 100, 0.88) 100%)',
                  borderRight: '2.5px solid #84CC16'
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
              <span>{activeLeavesCount} siswa izin keluar</span>
              <span className="font-semibold text-[#4D7C0F] dark:text-lime-400">
                +{orderlyRate}% tertib
              </span>
            </div>
          </div>
        </div>

        {/* CARD 2: LEARNING PROGRESS OVERVIEW STYLE (Operational Summary Recharts Bar/Pie) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#19191E] rounded-[22px] border border-[#EFEFF2] dark:border-white/8 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[#111111] dark:text-white tracking-[-0.01em]">
                Statistik Operasional
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                Siswa aktif · pelanggaran · antrean konseling
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Segmented Bar / Pie Toggle */}
              <div
                role="tablist"
                aria-label="Mode tampilan grafik"
                className="inline-flex items-center gap-0.5 p-1 bg-[#F4F4F6] dark:bg-white/[0.06] rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={summaryChartType === 'bar'}
                  onClick={() => setSummaryChartType('bar')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    summaryChartType === 'bar'
                      ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white shadow-2xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Bar</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={summaryChartType === 'pie'}
                  onClick={() => setSummaryChartType('pie')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    summaryChartType === 'pie'
                      ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white shadow-2xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  <PieChartIcon className="w-3.5 h-3.5" />
                  <span>Pie</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigateTab('report-card')}
                title="Buka Rekapitulasi Lengkap"
                aria-label="Buka Rekapitulasi Lengkap"
                className="w-8 h-8 rounded-full border border-[#ECECF0] dark:border-white/12 flex items-center justify-center text-zinc-500 dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white hover:bg-[#F7F7F9] dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Recharts Visualization */}
          <div className="w-full">
            {summaryTotalItems === 0 ? (
              <div className="h-[200px] rounded-2xl bg-[#F7F7F9] dark:bg-white/[0.03] border border-dashed border-[#E4E4E7] dark:border-white/12 flex flex-col items-center justify-center text-center px-5 space-y-2">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  Belum ada data yang sesuai filter
                </p>
                {(selectedDormFilter !== 'ALL' || searchQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDormFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-semibold cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : summaryChartType === 'bar' ? (
              <div className="h-[205px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dormSummaryChartData}
                    margin={{ top: 14, right: 8, left: -18, bottom: 0 }}
                    barCategoryGap="24%"
                  >
                    <defs>
                      <linearGradient id="skillhubLimeBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#A3E635" stopOpacity={0.92} />
                        <stop offset="55%" stopColor="#D9F99D" stopOpacity={0.48} />
                        <stop offset="100%" stopColor="#ECFCCB" stopOpacity={0.08} />
                      </linearGradient>
                      <linearGradient id="skillhubGrayBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={isDark ? '#52525b' : '#D4D4D8'} stopOpacity={0.7} />
                        <stop offset="100%" stopColor={isDark ? '#27272a' : '#F4F4F6'} stopOpacity={0.25} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={isDark ? 'rgba(255,255,255,0.06)' : '#F1F1F4'}
                    />
                    <XAxis
                      dataKey="shortName"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: isDark ? '#a1a1aa' : '#71717a', fontSize: 11, fontWeight: 500 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: isDark ? '#71717a' : '#a1a1aa', fontSize: 11 }}
                    />
                    <Tooltip
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : '#F7F7F9' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const entry = payload[0].payload as (typeof dormSummaryChartData)[number];
                        return (
                          <div className="bg-[#111111] text-white rounded-xl px-3.5 py-2.5 shadow-lg text-xs space-y-0.5">
                            <p className="font-semibold text-white">{entry.name}</p>
                            <p className="font-mono text-sm font-bold tabular-nums text-lime-300">
                              {entry.value.toLocaleString('id-ID')}
                            </p>
                            <p className="text-[11px] text-zinc-400">{entry.detail}</p>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="value"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={54}
                      onClick={(data) => {
                        const targetTab = (data as unknown as { targetTab?: string })?.targetTab;
                        if (targetTab) onNavigateTab(targetTab);
                      }}
                      className="cursor-pointer"
                    >
                      {dormSummaryChartData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={entry.isHighlight ? 'url(#skillhubLimeBar)' : 'url(#skillhubGrayBar)'}
                          stroke={entry.isHighlight ? '#84CC16' : isDark ? '#52525b' : '#D4D4D8'}
                          strokeWidth={1.2}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[205px] w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dormSummaryChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={3}
                      stroke={isDark ? '#19191E' : '#ffffff'}
                      strokeWidth={2}
                      onClick={(data) => {
                        const targetTab = (data as unknown as { targetTab?: string })?.targetTab;
                        if (targetTab) onNavigateTab(targetTab);
                      }}
                      className="cursor-pointer"
                    >
                      {dormSummaryChartData.map((entry) => (
                        <Cell key={entry.key} fill={entry.pieColor} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const entry = payload[0].payload as (typeof dormSummaryChartData)[number];
                        const pct =
                          summaryTotalItems > 0 ? Math.round((entry.value / summaryTotalItems) * 100) : 0;
                        return (
                          <div className="bg-[#111111] text-white rounded-xl px-3.5 py-2.5 shadow-lg text-xs space-y-0.5">
                            <p className="font-semibold">{entry.name}</p>
                            <p className="font-mono text-sm font-bold tabular-nums text-lime-300">
                              {entry.value.toLocaleString('id-ID')} ({pct}%)
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-zinc-400">Total</span>
                  <span className="text-xl font-bold text-[#111111] dark:text-white tabular-nums">
                    {summaryTotalItems.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CARD 3: COURSE PERFORMANCE STYLE (Semicircle Lime Gauge + Breakdown Rows) */}
        <div className="lg:col-span-3 bg-white dark:bg-[#19191E] rounded-[22px] border border-[#EFEFF2] dark:border-white/8 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-[#111111] dark:text-white tracking-[-0.01em]">
              Performa Asrama
            </h3>
            <Calendar className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>

          {/* Semicircular Lime Gauge SVG */}
          <div className="relative flex flex-col items-center justify-center pt-1">
            <svg viewBox="0 0 160 95" className="w-44 h-26 overflow-visible">
              <defs>
                <linearGradient id="skillhubGaugeArc" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ECFCCB" />
                  <stop offset="45%" stopColor="#BEF264" />
                  <stop offset="100%" stopColor="#84CC16" />
                </linearGradient>
              </defs>
              {/* Track Arc */}
              <path
                d="M 16 84 A 64 64 0 0 1 144 84"
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.08)' : '#F1F1F4'}
                strokeWidth="16"
                strokeLinecap="round"
              />
              {/* Progress Arc */}
              <path
                d="M 16 84 A 64 64 0 0 1 144 84"
                fill="none"
                stroke="url(#skillhubGaugeArc)"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={gaugeCircumference}
                strokeDashoffset={gaugeOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute bottom-1 text-center">
              <p className="text-2xl font-bold text-[#111111] dark:text-white tabular-nums leading-none">
                {orderlyRate}%
              </p>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                Indeks Ketertiban
              </p>
            </div>
          </div>

          {/* Clean Percentage Breakdown List */}
          <div className="space-y-2 pt-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400 truncate">Kehadiran Asrama</span>
              <span className="font-semibold text-[#111111] dark:text-white tabular-nums">
                {occupancyRate}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400 truncate">Penanganan Kasus</span>
              <span className="font-semibold text-[#111111] dark:text-white tabular-nums">
                {handlingRate}%
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400 truncate">Izin Tepat Waktu</span>
              <span className="font-semibold text-[#111111] dark:text-white tabular-nums">
                {onTimeLeaveRate}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. LEARNING COMMUNITY SPLIT: FEATURED SPOTLIGHT (5 COLS) + RECENT FEED (7 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT 5 COLS: Soft Neutral Featured Spotlight Card */}
        <div className="lg:col-span-5 bg-[#F7F7F9] dark:bg-[#19191E] rounded-[22px] border border-[#EFEFF2] dark:border-white/8 p-6 flex flex-col justify-between gap-6 relative overflow-hidden">
          {/* Subtle Geometric Pastel Accent Illustration Top-Right */}
          <svg
            viewBox="0 0 180 120"
            fill="none"
            className="w-36 h-24 self-end pointer-events-none select-none"
            aria-hidden="true"
          >
            <rect x="64" y="12" width="96" height="62" rx="31" fill="url(#peachOrb)" fillOpacity="0.88" />
            <rect x="26" y="42" width="94" height="58" rx="29" fill="url(#limeOrb)" fillOpacity="0.9" />
            <circle cx="56" cy="71" r="4" fill="#111111" fillOpacity="0.22" />
            <circle cx="73" cy="71" r="4" fill="#111111" fillOpacity="0.22" />
            <circle cx="90" cy="71" r="4" fill="#111111" fillOpacity="0.22" />
            <defs>
              <linearGradient id="peachOrb" x1="64" y1="12" x2="160" y2="74" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FBCFE8" />
                <stop offset="1" stopColor="#FDE68A" />
              </linearGradient>
              <linearGradient id="limeOrb" x1="26" y1="42" x2="120" y2="100" gradientUnits="userSpaceOnUse">
                <stop stopColor="#D9F99D" />
                <stop offset="1" stopColor="#86EFAC" />
              </linearGradient>
            </defs>
          </svg>

          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {overdueLeaves.length > 0
                  ? 'Perlu Perhatian Segera'
                  : pendingTaskOrders.length > 0
                  ? 'Koordinasi Guru & Wali Asuh'
                  : 'Sorotan Operasional Hari Ini'}
              </p>
              <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[#111111] dark:text-white leading-snug [text-wrap:balance]">
                {overdueLeaves.length > 0
                  ? `${overdueLeaves.length} siswa melewati batas waktu kembali izin asrama`
                  : pendingTaskOrders.length > 0
                  ? `${pendingTaskOrders.length} instruksi Task Order menunggu tindak lanjut`
                  : announcement || 'Pantau ketertiban, izin, dan layanan cetak administrasi dalam satu pusat.'}
              </h3>
            </div>

            {/* Clean Unboxed Inline Stats */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                {totalStudentsCount} siswa
              </span>
              <span className="inline-flex items-center gap-1.5">
                <DoorOpen className="w-3.5 h-3.5" />
                {activeLeavesCount} izin aktif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                {pendingTaskOrders.length} task guru
              </span>
            </div>

            {/* Dual SkillHub CTA Buttons (Solid Obsidian + Crisp White Bordered) */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  onNavigateTab(
                    overdueLeaves.length > 0
                      ? 'leaves'
                      : pendingTaskOrders.length > 0
                      ? 'connecting-journal'
                      : 'live-monitor'
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {overdueLeaves.length > 0
                    ? 'Tinjau Izin Terlambat'
                    : pendingTaskOrders.length > 0
                    ? 'Buka Task Order'
                    : 'Buka Live Monitor'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('letter-generator')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/12 border border-[#E4E4E7] dark:border-white/12 text-[#111111] dark:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                <span>Generator Surat</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT 7 COLS: Recent Discussions Style List (Jurnal, BK & Profil Baik) */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-[#111111] dark:text-white tracking-[-0.01em]">
              Jurnal &amp; Konseling Terbaru
            </h3>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-0.5 p-1 bg-[#F4F4F6] dark:bg-white/[0.06] rounded-xl">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'journal', label: 'Jurnal' },
                    { id: 'counseling', label: 'BK' },
                    { id: 'profile', label: 'Profil' }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMessageFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      messageFilter === tab.id
                        ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white font-semibold shadow-2xs'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigateTab('connecting-journal')}
                className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Lihat semua
              </button>
            </div>
          </div>

          <div className="space-y-2.5 flex-1">
            {feedMessages.map((msg) => (
              <button
                key={msg.id}
                type="button"
                onClick={() => onNavigateTab(msg.targetTab)}
                className="w-full text-left bg-white dark:bg-[#19191E] hover:bg-[#FAFAFC] dark:hover:bg-white/[0.05] rounded-2xl border border-[#EFEFF2] dark:border-white/8 hover:border-[#DCDCE2] dark:hover:border-white/15 px-4 py-3.5 flex items-center justify-between gap-4 transition-all group cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs sm:text-[13px] font-semibold text-[#111111] dark:text-white truncate">
                    {msg.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="truncate max-w-[160px]">{msg.author}</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{msg.dateLabel}</span>
                  </div>
                </div>

                <span className="w-8 h-8 rounded-full border border-[#ECECF0] dark:border-white/12 flex items-center justify-center text-zinc-500 dark:text-zinc-400 group-hover:text-[#111111] dark:group-hover:text-white group-hover:border-[#111111] dark:group-hover:border-white/30 transition-colors shrink-0">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. DAILY ACTIVITY TRACKER */}
      <DailyActivityTracker
        dormList={dormList}
        selectedDormFilter={selectedDormFilter}
        searchQuery={searchQuery}
      />

      {/* 5. BOTTOM 3-COLUMN STRIP (Trending Topics / Top Contributors / Upcoming Event Style) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Column 1: Unit Asrama */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
              Unit Asrama
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('students')}
              className="text-xs font-medium text-zinc-500 hover:text-[#111111] dark:hover:text-white transition-colors cursor-pointer"
            >
              Kelola
            </button>
          </div>

          <div className="space-y-2">
            {dormSummaryList.map((dorm) => (
              <button
                key={dorm.name}
                type="button"
                onClick={() => {
                  setSelectedDormFilter(dorm.name);
                }}
                className="w-full text-left bg-white dark:bg-[#19191E] hover:bg-[#FAFAFC] dark:hover:bg-white/[0.05] rounded-2xl border border-[#EFEFF2] dark:border-white/8 px-3.5 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.06] flex items-center justify-center text-zinc-500 dark:text-zinc-300 shrink-0">
                    <Building2 className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                    Asrama {dorm.name}
                  </span>
                </div>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                  {dorm.present}/{dorm.total} siswa
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Column 2: Izin Keluar Aktif */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
              Izin Keluar Aktif
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('leaves')}
              className="text-xs font-medium text-zinc-500 hover:text-[#111111] dark:hover:text-white transition-colors cursor-pointer"
            >
              Semua ({activeLeavesWithUrgency.length})
            </button>
          </div>

          <div className="space-y-2">
            {activeLeavesWithUrgency.length === 0 ? (
              <div className="bg-[#F7F7F9] dark:bg-[#19191E] rounded-2xl border border-[#EFEFF2] dark:border-white/8 px-4 py-6 text-center space-y-1">
                <CheckCircle2 className="w-5 h-5 text-[#65A30D] dark:text-lime-400 mx-auto" />
                <p className="text-xs font-semibold text-[#111111] dark:text-white">
                  Semua siswa berada di asrama
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Tidak ada izin keluar aktif saat ini.
                </p>
              </div>
            ) : (
              activeLeavesWithUrgency.slice(0, 3).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onNavigateTab('leaves')}
                  className="w-full text-left bg-white dark:bg-[#19191E] hover:bg-[#FAFAFC] dark:hover:bg-white/[0.05] rounded-2xl border border-[#EFEFF2] dark:border-white/8 px-3.5 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                      {l.studentName}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {l.type} · {l.urgency.label}
                    </p>
                  </div>
                  <span className="w-7 h-7 rounded-full border border-[#ECECF0] dark:border-white/12 flex items-center justify-center text-zinc-400 group-hover:text-[#111111] dark:group-hover:text-white shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Modul Administrasi & Profil Baik */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#111111] dark:text-white">
              Modul Cepat
            </h3>
            <span className="text-xs text-zinc-400 tabular-nums">
              {filteredProfileNotes.length} arsip JSON
            </span>
          </div>

          <div className="space-y-2">
            {[
              {
                id: 'kemensos-logging',
                title: 'Pencatatan Kemensos',
                subtitle: 'Modul 7 & ekspor arsip JSON',
                icon: FileCheck2
              },
              {
                id: 'profile',
                title: 'Riwayat Profil Baik',
                subtitle: `${filteredProfileNotes.length} catatan tersimpan`,
                icon: Sparkles
              },
              {
                id: 'psychology',
                title: 'Asesmen Psikologi',
                subtitle: 'SDQ 25 & evaluasi tumbuh kembang',
                icon: Brain
              }
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigateTab(mod.id)}
                  className="w-full text-left bg-white dark:bg-[#19191E] hover:bg-[#FAFAFC] dark:hover:bg-white/[0.05] rounded-2xl border border-[#EFEFF2] dark:border-white/8 px-3.5 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.06] flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                        {mod.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {mod.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full border border-[#ECECF0] dark:border-white/12 flex items-center justify-center text-zinc-400 group-hover:text-[#111111] dark:group-hover:text-white shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
