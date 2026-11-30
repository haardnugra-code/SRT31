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
  isCollapsedDesktop?: boolean;
  onToggleCollapseDesktop?: () => void;
  onLogout?: () => void;
  userRole?: 'admin' | 'guru';
  currentUser?: UserAccount | null;
  enableSpecialChronology?: boolean;
  sidebarOrder?: string[];
}

const SekolahRakyatLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <img
    src="/assets/aistudio/17525715352913_37e341b6.png"
    alt="Logo Sekolah Rakyat"
    referrerPolicy="no-referrer"
    className={`object-contain rounded-xl bg-[#111827] p-1.5 border border-slate-800 shadow-sm ${className}`}
  />
);

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
  isCollapsedDesktop = true,
  onLogout,
  userRole = 'admin',
  currentUser = null,
  sidebarOrder = []
}) => {
  const { isInstalled } = usePWAInstall();
  const [isDesktopModalOpen, setIsDesktopModalOpen] = useState(false);

  const allMainItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'live-monitor', label: 'Live Monitor', icon: Activity },
    { id: 'students', label: 'Data Siswa & Profil', icon: Users, restrictedForGuru: true },
    { id: 'dorm-asset', label: 'Aset & Inventaris', icon: PackageCheck },
    { id: 'connecting-journal', label: 'Jurnal Penghubung', icon: BookOpen },
    { id: 'special-chronology', label: 'Handover Shift', icon: ClipboardList },
    { id: 'prayer-attendance', label: 'Absensi Wajah & QR', icon: Camera },
    { id: 'violations', label: 'Pelanggaran & BK', icon: AlertTriangle },
    { id: 'leaves', label: 'Surat Izin Keluar', icon: DoorOpen },
    { id: 'medical', label: 'UKS & Rekam Medis', icon: HeartPulse },
    { id: 'dorm-inspection', label: 'Penilaian Asrama', icon: Sparkles },
    { id: 'psychology', label: 'Asesmen Psikologi', icon: Brain },
    { id: 'kemensos-logging', label: 'Pencatatan Kemensos', icon: FileCheck2 },
    { id: 'letter-generator', label: 'Generator Surat', icon: FileSpreadsheet },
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
          className="no-print fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden transition-all duration-200"
        />
      )}

      <aside
        className={`no-print app-sidebar w-[82vw] max-w-[272px] ${
          isCollapsedDesktop ? 'md:w-[84px]' : 'md:w-[248px]'
        } bg-white dark:bg-[#171E2E] text-slate-700 dark:text-slate-200 border-r border-[#EEF0F7] dark:border-white/10 flex-shrink-0 flex flex-col fixed md:sticky inset-y-0 left-0 transform ${
          isOpenMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } md:translate-x-0 transition-all duration-200 ease-out z-50 md:z-30 h-dvh md:h-screen`}
      >
        {/* Top Brand Row — Preserving Sekolah Rakyat Logo */}
        <div
          className={`pt-6 pb-4 flex items-center ${
            isCollapsedDesktop ? 'md:justify-center px-4 md:px-2' : 'justify-between px-5'
          } gap-2`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectTab('dashboard');
              onCloseMobile();
            }}
            title="Sekolah Rakyat — Dashboard"
            className="flex items-center gap-3 text-left group cursor-pointer min-w-0"
          >
            <SekolahRakyatLogo className="w-10 h-10 shrink-0 transition-transform group-hover:scale-105" />
            <div className={`min-w-0 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
              <span className="font-bold text-[15px] tracking-[-0.02em] text-[#1E293B] dark:text-white block truncate">
                Sekolah Rakyat
              </span>
              <span className="text-[11px] text-[#4E97FD] font-semibold block truncate">
                SRT 31 Palembang
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation Icons / Items */}
        <nav className="flex-1 px-3 py-3 overflow-y-auto no-scrollbar flex flex-col justify-between gap-6">
          {/* Upper Navigation Group */}
          <div className="space-y-1.5">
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
                  title={item.label}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`relative w-full flex items-center ${
                    isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3.5'
                  } gap-3 py-2.5 min-h-[44px] rounded-xl text-[13px] transition-all cursor-pointer group ${
                    isActive
                      ? 'bg-[#EEF5FF] dark:bg-[#4E97FD]/15 text-[#4E97FD] font-bold'
                      : 'text-[#94A3B8] dark:text-slate-400 font-medium hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#4E97FD]" />
                  )}
                  <Icon
                    className={`w-[19px] h-[19px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#4E97FD]'
                        : 'text-[#94A3B8] dark:text-slate-400 group-hover:text-[#4E97FD]'
                    }`}
                  />
                  <span
                    className={`truncate text-left flex-1 ${
                      isCollapsedDesktop ? 'md:hidden' : 'block'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom Utility Icons (Uko Style Bottom Stack) */}
          <div className="pt-3 border-t border-[#EEF0F7] dark:border-white/10 space-y-1.5">
            <button
              type="button"
              title={userRole === 'admin' ? 'Profil & 18 Akun' : 'Profil & Sandi'}
              onClick={() => {
                onSelectTab('user-accounts');
                onCloseMobile();
              }}
              className={`relative w-full flex items-center ${
                isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3.5'
              } gap-3 py-2.5 min-h-[44px] rounded-xl text-[13px] transition-all cursor-pointer group ${
                activeTab === 'user-accounts'
                  ? 'bg-[#EEF5FF] dark:bg-[#4E97FD]/15 text-[#4E97FD] font-bold'
                  : 'text-[#94A3B8] dark:text-slate-400 font-medium hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
            >
              <UserCog className="w-[19px] h-[19px] shrink-0" />
              <span className={`truncate text-left flex-1 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
                {userRole === 'admin' ? 'Profil & 18 Akun' : 'Profil & Sandi'}
              </span>
            </button>

            {userRole !== 'guru' && (
              <button
                type="button"
                title="Pengaturan Sistem"
                onClick={() => {
                  onSelectTab('settings');
                  onCloseMobile();
                }}
                className={`relative w-full flex items-center ${
                  isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3.5'
                } gap-3 py-2.5 min-h-[44px] rounded-xl text-[13px] transition-all cursor-pointer group ${
                  activeTab === 'settings'
                    ? 'bg-[#EEF5FF] dark:bg-[#4E97FD]/15 text-[#4E97FD] font-bold'
                    : 'text-[#94A3B8] dark:text-slate-400 font-medium hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <Sliders className="w-[19px] h-[19px] shrink-0" />
                <span className={`truncate text-left flex-1 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
                  Pengaturan
                </span>
              </button>
            )}

            <button
              type="button"
              title={isInstalled ? 'Mode Desktop' : 'Aplikasi Desktop'}
              onClick={() => setIsDesktopModalOpen(true)}
              className={`w-full flex items-center ${
                isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3.5'
              } gap-3 py-2.5 min-h-[44px] rounded-xl text-[13px] font-medium text-[#94A3B8] dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5 transition-all cursor-pointer`}
            >
              <Monitor className="w-[19px] h-[19px] shrink-0" />
              <span className={`truncate text-left flex-1 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
                {isInstalled ? 'Mode Desktop' : 'Aplikasi Desktop'}
              </span>
            </button>

            {onLogout && (
              <button
                type="button"
                title={`Keluar (${currentUser ? currentUser.fullName.split(',')[0] : 'Akun'})`}
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                className={`w-full flex items-center ${
                  isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3.5'
                } gap-3 py-2.5 min-h-[44px] rounded-xl text-[13px] font-medium text-[#94A3B8] hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all cursor-pointer`}
              >
                <LogOut className="w-[19px] h-[19px] shrink-0" />
                <span className={`truncate text-left flex-1 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
                  Keluar
                </span>
              </button>
            )}
          </div>
        </nav>
      </aside>

      <DesktopInstallModal
        isOpen={isDesktopModalOpen}
        onClose={() => setIsDesktopModalOpen(false)}
      />
    </>
  );
};
