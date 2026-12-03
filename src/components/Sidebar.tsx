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
  UserCog,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { UserAccount } from '../types';
import { isSuperAdminUser } from '../services/userAccounts';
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
    className={`object-contain rounded-xl bg-white/15 backdrop-blur-md p-1.5 border border-white/30 shadow-sm ${className}`}
  />
);

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
  isCollapsedDesktop = true,
  onToggleCollapseDesktop,
  onLogout,
  userRole = 'admin',
  currentUser = null,
  sidebarOrder = []
}) => {
  const { isInstalled } = usePWAInstall();
  const [isDesktopModalOpen, setIsDesktopModalOpen] = useState(false);
  const isSuperAdmin = isSuperAdminUser(currentUser);

  interface SidebarMenuItem {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    restrictedForGuru?: boolean;
  }

  const allMainItems: SidebarMenuItem[] = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutGrid },
    { id: 'students', label: 'Data Siswa', icon: Users, restrictedForGuru: true },
    { id: 'prayer-attendance', label: 'Scan Absen', icon: Camera },
    { id: 'connecting-journal', label: 'Jurnal Penghubung', icon: BookOpen },
    { id: 'violations', label: 'Pelanggaran & BK', icon: AlertTriangle },
    { id: 'special-chronology', label: 'Handover Shift', icon: ClipboardList },
    { id: 'leaves', label: 'Surat Izin Keluar', icon: DoorOpen },
    { id: 'medical', label: 'Klinik UKS & Medis', icon: HeartPulse },
    { id: 'live-monitor', label: 'Live Monitor', icon: Activity },
    { id: 'psychology', label: 'Asesmen Psikologi', icon: Brain },
    { id: 'kemensos-logging', label: 'Pencatatan Kemensos', icon: FileCheck2 },
    { id: 'letter-generator', label: 'Generator Surat', icon: FileSpreadsheet },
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

  const isItemActive = (id: string) =>
    activeTab === id ||
    (id === 'violations' && (activeTab === 'violations' || activeTab === 'counseling')) ||
    (id === 'report-card' &&
      (activeTab === 'report-card' || activeTab === 'recap' || activeTab === 'kemensos-report')) ||
    (id === 'students' && activeTab === 'profile');

  return (
    <>
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="no-print fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 md:hidden transition-all duration-200"
        />
      )}

      {/* Royal Navy Rail / Expandable Sidebar matching the reference image's iconic colored left rail */}
      <aside
        className={`no-print app-sidebar w-[82vw] max-w-[264px] ${
          isCollapsedDesktop ? 'md:w-[82px]' : 'md:w-[238px]'
        } bg-gradient-to-b from-[#172e50] via-[#1e3a8a] to-[#1e3a5f] md:bg-none md:bg-transparent dark:bg-[#091326] md:dark:bg-transparent text-white flex-shrink-0 flex flex-col fixed md:sticky inset-y-0 left-0 transform ${
          isOpenMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } md:translate-x-0 transition-all duration-200 ease-out z-50 md:z-30 h-dvh md:h-screen`}
      >
        {/* Top Brand Row — Preserving Sekolah Rakyat Logo */}
        <div
          className={`pt-6 pb-4 flex items-center ${
            isCollapsedDesktop ? 'md:justify-center px-4 md:px-2' : 'justify-between px-4'
          } gap-2 shrink-0`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectTab('dashboard');
              onCloseMobile();
            }}
            title="Sekolah Rakyat — Beranda"
            className="flex items-center gap-2.5 text-left group cursor-pointer min-w-0"
          >
            <SekolahRakyatLogo className="w-10 h-10 shrink-0 transition-transform group-hover:scale-105" />
            <div className={`min-w-0 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
              <span className="font-bold text-[15px] tracking-[-0.02em] text-white block truncate">
                Sekolah Rakyat
              </span>
              <span className="text-[10px] text-sky-100/85 font-medium block truncate">
                SRT 31 Palembang
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="md:hidden min-w-[38px] min-h-[38px] flex items-center justify-center text-white/80 hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Desktop Expand/Collapse Pill */}
        {onToggleCollapseDesktop && (
          <div className={`hidden md:flex ${isCollapsedDesktop ? 'justify-center' : 'justify-end px-4'} pb-2`}>
            <button
              type="button"
              onClick={onToggleCollapseDesktop}
              aria-label={isCollapsedDesktop ? 'Perluas menu sidebar' : 'Perkecil menu sidebar'}
              title={isCollapsedDesktop ? 'Perluas menu sidebar' : 'Perkecil menu sidebar'}
              className="w-7 h-7 rounded-lg bg-white/12 hover:bg-white/22 border border-white/20 flex items-center justify-center text-white/90 transition-colors cursor-pointer"
            >
              {isCollapsedDesktop ? (
                <ChevronRight className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}

        {/* Scrollable Navigation Icons */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto no-scrollbar flex flex-col justify-between gap-4">
          <div className="space-y-1">
            {mainMenuItems.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center ${
                    isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3'
                  } gap-3 py-2.5 min-h-[42px] rounded-xl text-[13px] transition-all cursor-pointer group ${
                    active
                      ? 'bg-white text-blue-800 font-bold shadow-md shadow-slate-950/20'
                      : 'text-white/75 font-medium hover:text-white hover:bg-white/12'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      active ? 'text-blue-700' : 'text-white/80 group-hover:text-white'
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

          {/* Bottom Utility Actions */}
          <div className="pt-3 border-t border-white/15 space-y-1 pb-3">
            <button
              type="button"
              title={isSuperAdmin ? 'Profil Manajemen & 18 Akun' : 'Profil & Pengaturan Saya'}
              onClick={() => {
                onSelectTab('user-accounts');
                onCloseMobile();
              }}
              className={`w-full flex items-center ${
                isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3'
              } gap-3 py-2.5 min-h-[42px] rounded-xl text-[13px] transition-all cursor-pointer ${
                activeTab === 'user-accounts'
                  ? 'bg-white text-blue-800 font-bold shadow-md'
                  : 'text-white/75 font-medium hover:text-white hover:bg-white/12'
              }`}
            >
              <UserCog className={`w-[18px] h-[18px] shrink-0 ${activeTab === 'user-accounts' ? 'text-blue-700' : ''}`} />
              <span className={`truncate text-left flex-1 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
                {isSuperAdmin ? 'Profil & 18 Akun' : 'Profil & Pengaturan'}
              </span>
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                title="Panel Admin & Pengaturan Sistem"
                onClick={() => {
                  onSelectTab('settings');
                  onCloseMobile();
                }}
                className={`w-full flex items-center ${
                  isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3'
                } gap-3 py-2.5 min-h-[42px] rounded-xl text-[13px] transition-all cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-white text-blue-800 font-bold shadow-md'
                    : 'text-white/75 font-medium hover:text-white hover:bg-white/12'
                }`}
              >
                <Sliders className={`w-[18px] h-[18px] shrink-0 ${activeTab === 'settings' ? 'text-blue-700' : ''}`} />
                <span className={`truncate text-left flex-1 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
                  Panel Admin
                </span>
              </button>
            )}

            <button
              type="button"
              title={isInstalled ? 'Mode Desktop / APK' : 'Aplikasi & Export APK'}
              onClick={() => setIsDesktopModalOpen(true)}
              className={`w-full flex items-center ${
                isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3'
              } gap-3 py-2.5 min-h-[42px] rounded-xl text-[13px] font-medium text-white/75 hover:text-white hover:bg-white/12 transition-colors cursor-pointer`}
            >
              <Monitor className="w-[18px] h-[18px] shrink-0" />
              <span className={`truncate text-left flex-1 ${isCollapsedDesktop ? 'md:hidden' : 'block'}`}>
                {isInstalled ? 'Mode Desktop' : 'Aplikasi & APK'}
              </span>
            </button>

            {onLogout && (
              <button
                type="button"
                title="Keluar"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                className={`w-full flex items-center ${
                  isCollapsedDesktop ? 'md:justify-center px-3 md:px-0' : 'px-3'
                } gap-3 py-2.5 min-h-[42px] rounded-xl text-[13px] font-semibold text-sky-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer`}
              >
                <LogOut className="w-[18px] h-[18px] shrink-0" />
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
