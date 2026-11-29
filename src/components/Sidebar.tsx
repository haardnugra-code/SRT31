import React, { useState } from 'react';
import {
  LayoutGrid,
  Users,
  AlertTriangle,
  DoorOpen,
  HeartPulse,
  FileSignature,
  FileText,
  Sliders,
  X,
  Camera,
  BookOpen,
  CalendarHeart,
  ClipboardList,
  Sparkles,
  PackageCheck,
  Activity,
  Brain,
  FileSpreadsheet,
  FileCheck2,
  Monitor,
  LogOut,
  PanelLeft,
  UserCog
} from 'lucide-react';
import { UserAccount } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { DesktopInstallModal } from './DesktopInstallModal';

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onLogout?: () => void;
  userRole?: 'admin' | 'guru';
  currentUser?: UserAccount | null;
  enableSpecialChronology?: boolean;
  sidebarOrder?: string[];
}

const BrandStarMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path
      d="M14 3.5V10.5M14 17.5V24.5M5 8.75L11 12.25M17 15.75L23 19.25M23 8.75L17 12.25M11 15.75L5 19.25"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle cx="14" cy="14" r="3" fill="currentColor" />
    <circle cx="14" cy="3.5" r="1.75" fill="currentColor" />
    <circle cx="14" cy="24.5" r="1.75" fill="currentColor" />
    <circle cx="5" cy="8.75" r="1.75" fill="currentColor" />
    <circle cx="23" cy="19.25" r="1.75" fill="currentColor" />
    <circle cx="23" cy="8.75" r="1.75" fill="currentColor" />
    <circle cx="5" cy="19.25" r="1.75" fill="currentColor" />
  </svg>
);

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
  onLogout,
  userRole = 'admin',
  currentUser = null,
  sidebarOrder = []
}) => {
  const { isInstalled } = usePWAInstall();
  const [isDesktopModalOpen, setIsDesktopModalOpen] = useState(false);

  const allMainItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'students', label: 'Data Siswa & Profil', icon: Users, restrictedForGuru: true },
    { id: 'violations', label: 'Pelanggaran & BK', icon: AlertTriangle },
    { id: 'leaves', label: 'Surat Izin Keluar', icon: DoorOpen },
    { id: 'kemensos-logging', label: 'Pencatatan Kemensos', icon: FileCheck2 },
    { id: 'letter-generator', label: 'Generator Surat', icon: FileSpreadsheet },
    { id: 'live-monitor', label: 'Live Monitor', icon: Activity },
    { id: 'connecting-journal', label: 'Jurnal Penghubung', icon: BookOpen },
    { id: 'special-chronology', label: 'Handover Shift', icon: ClipboardList },
    { id: 'psychology', label: 'Asesmen Psikologi', icon: Brain },
    { id: 'prayer-attendance', label: 'Absensi Wajah & QR', icon: Camera },
    { id: 'medical', label: 'UKS & Rekam Medis', icon: HeartPulse },
    { id: 'dorm-inspection', label: 'Penilaian Asrama', icon: Sparkles },
    { id: 'dorm-asset', label: 'Aset Asrama', icon: PackageCheck },
    { id: 'meeting-minutes', label: 'Notulensi Rapat', icon: FileText },
    { id: 'menstruation', label: 'Tracking Menstruasi', icon: CalendarHeart },
    { id: 'report-card', label: 'Rapor & Rekap', icon: FileSignature, restrictedForGuru: true }
  ];

  let mainMenuItems =
    userRole === 'guru'
      ? allMainItems.filter((item) => !item.restrictedForGuru)
      : allMainItems;

  if (sidebarOrder && sidebarOrder.length > 0) {
    const orderMap = new Map(sidebarOrder.map((id, index) => [id, index]));
    mainMenuItems = [...mainMenuItems].sort((a, b) => {
      const indexA = orderMap.has(a.id) ? orderMap.get(a.id)! : 999;
      const indexB = orderMap.has(b.id) ? orderMap.get(b.id)! : 999;
      return indexA - indexB;
    });
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="no-print fixed inset-0 bg-black/40 backdrop-blur-xs z-40 md:hidden transition-all duration-200"
        />
      )}

      <aside
        className={`no-print app-sidebar w-[82vw] max-w-[280px] md:w-[244px] bg-[#F4F4F6] dark:bg-[#0C0C0E] text-[#111111] dark:text-zinc-100 flex-shrink-0 flex flex-col fixed md:sticky inset-y-0 left-0 transform ${
          isOpenMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } md:translate-x-0 transition-transform duration-200 ease-out z-50 md:z-30 h-dvh md:h-screen`}
      >
        {/* Brand Row */}
        <div className="px-4 pt-5 pb-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSelectTab('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left group cursor-pointer min-w-0"
          >
            <BrandStarMark className="w-6 h-6 text-[#111111] dark:text-white shrink-0" />
            <span className="font-bold text-[15px] tracking-[-0.02em] text-[#111111] dark:text-white truncate">
              Sekolah Rakyat
            </span>
          </button>

          {/* Desktop Quick Letter Shortcut / Mobile Close */}
          <button
            type="button"
            onClick={() => {
              onSelectTab('letter-generator');
              onCloseMobile();
            }}
            title="Buka Generator Surat Resmi"
            aria-label="Buka Generator Surat Resmi"
            className="hidden md:flex w-7 h-7 rounded-lg bg-white dark:bg-white/[0.06] border border-[#E6E6EB] dark:border-white/10 items-center justify-center text-zinc-500 dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-500 dark:text-zinc-300 hover:text-[#111111] dark:hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Nav Sections */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto no-scrollbar space-y-5">
          {/* Main Section */}
          <div>
            <p className="px-3 mb-2 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
              Utama
            </p>
            <div className="space-y-0.5">
              {mainMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeTab === item.id ||
                  (item.id === 'violations' && (activeTab === 'violations' || activeTab === 'counseling')) ||
                  (item.id === 'report-card' &&
                    (activeTab === 'report-card' || activeTab === 'recap' || activeTab === 'kemensos-report')) ||
                  (item.id === 'students' && activeTab === 'profile');

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 md:py-2 min-h-[44px] md:min-h-[38px] rounded-xl text-[13px] transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-white/[0.10] text-[#111111] dark:text-white font-semibold border border-[#E9E9EE] dark:border-white/12 shadow-[0_1px_3px_rgba(17,17,17,0.05)]'
                        : 'text-zinc-500 dark:text-zinc-400 font-medium hover:text-[#111111] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.05] border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#111111] dark:text-white' : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    />
                    <span className="truncate text-left flex-1">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Others Section */}
          <div className="pt-2 border-t border-[#E8E8ED] dark:border-white/8">
            <p className="px-3 mb-2 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
              Lainnya
            </p>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onSelectTab('user-accounts');
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 md:py-2 min-h-[44px] md:min-h-[38px] rounded-xl text-[13px] transition-all cursor-pointer ${
                  activeTab === 'user-accounts'
                    ? 'bg-white dark:bg-white/[0.10] text-[#111111] dark:text-white font-semibold border border-[#E9E9EE] dark:border-white/12 shadow-[0_1px_3px_rgba(17,17,17,0.05)]'
                    : 'text-zinc-500 dark:text-zinc-400 font-medium hover:text-[#111111] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                <UserCog className="w-4 h-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
                <span className="truncate text-left flex-1">
                  {userRole === 'admin' ? 'Profil & 18 Akun' : 'Profil & Sandi'}
                </span>
              </button>

              {userRole !== 'guru' && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('settings');
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 md:py-2 min-h-[44px] md:min-h-[38px] rounded-xl text-[13px] transition-all cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-white dark:bg-white/[0.10] text-[#111111] dark:text-white font-semibold border border-[#E9E9EE] dark:border-white/12 shadow-[0_1px_3px_rgba(17,17,17,0.05)]'
                      : 'text-zinc-500 dark:text-zinc-400 font-medium hover:text-[#111111] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <Sliders className="w-4 h-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
                  <span className="truncate text-left flex-1">Pengaturan</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsDesktopModalOpen(true)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 md:py-2 min-h-[44px] md:min-h-[38px] rounded-xl text-[13px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-all cursor-pointer"
              >
                <Monitor className="w-4 h-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
                <span className="truncate text-left flex-1">
                  {isInstalled ? 'Mode Desktop' : 'Aplikasi Desktop'}
                </span>
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 md:py-2 min-h-[44px] md:min-h-[38px] rounded-xl text-[13px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span className="truncate text-left flex-1">Keluar</span>
                </button>
              )}
            </div>
          </div>
        </nav>

        {/* Quiet Footer Active User Info */}
        <div className="px-4 py-3 border-t border-[#E8E8ED] dark:border-white/8 text-[11px] text-zinc-400 dark:text-zinc-500 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold text-zinc-700 dark:text-zinc-200">
              {currentUser ? currentUser.fullName.split(',')[0] : userRole === 'guru' ? 'Guru Pengampu' : 'Wali Asuh'}
            </p>
            <p className="truncate text-[10px] text-zinc-400">
              {currentUser ? currentUser.jobTitle : 'Sekolah Rakyat'}
            </p>
          </div>
          <span className="tabular-nums shrink-0">TA 25/26</span>
        </div>
      </aside>

      <DesktopInstallModal
        isOpen={isDesktopModalOpen}
        onClose={() => setIsDesktopModalOpen(false)}
      />
    </>
  );
};
