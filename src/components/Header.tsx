import React, { useState, useRef, useEffect } from 'react';
import {
  RefreshCw,
  LogOut,
  Sun,
  Moon,
  UserCog,
  Users,
  HardDrive,
  Bell,
  LayoutGrid
} from 'lucide-react';
import { AppConfig, UserAccount } from '../types';
import { getUserInitials } from '../services/userAccounts';
import { DataIntegrityReport } from '../utils/integrityVerifier';

interface HeaderProps {
  activeTabTitle: string;
  config: AppConfig;
  isSyncing: boolean;
  onSync: () => void;
  onOpenDriveModal?: () => void;
  onToggleMobileSidebar: () => void;
  onToggleCollapseDesktop?: () => void;
  onNavigateTab?: (tab: string) => void;
  pendingCount?: number;
  onLogout: () => void;
  userRole?: 'admin' | 'guru';
  currentUser?: UserAccount | null;
  onOpenUserAccounts?: (subTab?: 'profile' | 'directory') => void;
  connectionStatus?: 'online' | 'offline' | 'checking';
  printBranch?: 'palembang' | 'oki';
  onSetPrintBranch?: (branch: 'palembang' | 'oki') => void;
  lastPingTime?: string | null;
  lastPushTime?: string | null;
  lastSyncTime?: string | null;
  lastIntegrityReport?: DataIntegrityReport | null;
  onOpenIntegrityReport?: () => void;
  onCheckConnection?: () => void;
  onShowToast?: (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  glassTheme?: 'frost-white' | 'glass-black';
  onToggleGlassTheme?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTabTitle,
  isSyncing,
  onSync,
  onOpenDriveModal,
  onToggleMobileSidebar,
  onToggleCollapseDesktop,
  onNavigateTab,
  pendingCount = 0,
  onLogout,
  userRole = 'admin',
  currentUser = null,
  onOpenUserAccounts,
  printBranch = 'palembang',
  onSetPrintBranch,
  glassTheme = 'frost-white',
  onToggleGlassTheme
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
      }
    };
    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isUserMenuOpen]);

  const displayTitle =
    activeTabTitle === 'Dashboard Ringkasan Asrama' ? 'Dashboard' : activeTabTitle;

  return (
    <header className="no-print app-header bg-transparent h-16 md:h-20 flex items-center justify-between gap-3 px-4 sm:px-8 flex-shrink-0 sticky top-0 z-20 backdrop-blur-md">
      {/* Left: Uko Staggered Blue Hamburger Icon + Sekolah Rakyat Mobile Logo + Bold Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            if (window.innerWidth < 768) {
              onToggleMobileSidebar();
            } else if (onToggleCollapseDesktop) {
              onToggleCollapseDesktop();
            } else {
              onToggleMobileSidebar();
            }
          }}
          aria-label="Toggle navigasi sidebar"
          title="Buka / Perkecil Menu Navigasi"
          className="w-9 h-9 rounded-xl hover:bg-white/80 dark:hover:bg-white/10 flex flex-col items-start justify-center gap-[4px] p-2 transition-colors cursor-pointer shrink-0"
        >
          <span className="w-4 h-[2.5px] rounded-full bg-[#4E97FD]" />
          <span className="w-3 h-[2.5px] rounded-full bg-[#4E97FD]" />
          <span className="w-4 h-[2.5px] rounded-full bg-[#4E97FD]" />
        </button>

        <img
          src="/assets/aistudio/17525715352913_37e341b6.png"
          alt="Logo Sekolah Rakyat"
          referrerPolicy="no-referrer"
          className="md:hidden w-8 h-8 object-contain rounded-lg bg-[#111827] p-1 border border-slate-700 shrink-0"
        />

        <h1 className="font-extrabold text-[#1E293B] dark:text-white text-lg sm:text-[21px] tracking-[-0.02em] truncate">
          {displayTitle}
        </h1>
      </div>

      {/* Right: Uko Top Action Icons (Drive JSON, Sun Theme, Flag/Branch, Bell, Grid Menu) */}
      <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
        {onOpenDriveModal && (
          <button
            type="button"
            onClick={onOpenDriveModal}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-white dark:bg-[#171E2E] hover:bg-[#EEF5FF] dark:hover:bg-[#4E97FD]/20 text-[#4E97FD] text-xs font-bold border border-[#E2E8F0] dark:border-white/10 shadow-2xs transition-all cursor-pointer shrink-0"
            title="Penyimpanan Database JSON Google Drive & Google Picker"
            aria-label="Penyimpanan Database JSON Google Drive"
          >
            <HardDrive className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Drive JSON</span>
          </button>
        )}

        {/* Sun / Moon Theme Toggle (Uko Warm Yellow Sun Icon) */}
        {onToggleGlassTheme && (
          <button
            type="button"
            onClick={onToggleGlassTheme}
            className="w-9 h-9 rounded-full hover:bg-white dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title={glassTheme === 'glass-black' ? 'Mode Terang (Uko Light)' : 'Mode Gelap'}
            aria-label={glassTheme === 'glass-black' ? 'Mode Terang' : 'Mode Gelap'}
          >
            {glassTheme === 'glass-black' ? (
              <Sun className="w-5 h-5 text-amber-400 fill-amber-400" />
            ) : (
              <Sun className="w-5 h-5 text-amber-400 fill-amber-400" />
            )}
          </button>
        )}

        {/* Circular Branch / Indonesia Emblem Toggle */}
        <button
          type="button"
          onClick={() => {
            if (onSetPrintBranch) {
              onSetPrintBranch(printBranch === 'palembang' ? 'oki' : 'palembang');
            } else {
              onSync();
            }
          }}
          title={`Cabang Aktif: ${
            printBranch === 'oki' ? 'SRT 01 OKI' : 'SRT 31 Palembang'
          } (Klik untuk ganti)`}
          className="w-7 h-7 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-xs flex flex-col cursor-pointer shrink-0"
        >
          <span className="w-full h-1/2 bg-[#EF4444] block" />
          <span className="w-full h-1/2 bg-white block" />
        </button>

        {/* Notification Bell (Pending Tasks / Sync) */}
        <button
          type="button"
          onClick={() => {
            if (onNavigateTab) {
              onNavigateTab('connecting-journal');
            } else {
              onSync();
            }
          }}
          title={
            pendingCount > 0
              ? `${pendingCount} agenda / izin aktif memerlukan perhatian`
              : 'Jurnal Penghubung & Notifikasi'
          }
          aria-label="Notifikasi & Jurnal Penghubung"
          className="relative w-9 h-9 rounded-full hover:bg-white dark:hover:bg-white/10 text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Bell className="w-[19px] h-[19px]" />
          {pendingCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF8A65]" />
          )}
        </button>

        {/* Sync Button */}
        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          title="Sinkronisasi Cloud"
          aria-label="Sinkronisasi Cloud"
          className="hidden sm:flex w-9 h-9 rounded-full hover:bg-white dark:hover:bg-white/10 text-[#94A3B8] hover:text-[#4E97FD] items-center justify-center transition-colors disabled:opacity-60 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-[18px] h-[18px] ${isSyncing ? 'animate-spin text-[#4E97FD]' : ''}`} />
        </button>

        {/* Uko 4-Square Grid Icon -> Account & Quick Menu Popover */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-white dark:hover:bg-white/10 text-[#94A3B8] hover:text-[#4E97FD] transition-colors cursor-pointer shrink-0"
            title={currentUser ? `${currentUser.fullName} (@${currentUser.username})` : 'Menu Akun & Modul'}
            aria-label="Menu akun pengguna"
            aria-expanded={isUserMenuOpen}
          >
            <LayoutGrid className="w-5 h-5" />
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#171E2E] border border-[#EEF0F7] dark:border-white/10 shadow-xl py-2 z-50">
              <div className="px-4 py-2.5 border-b border-[#EEF0F7] dark:border-white/10 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#EEF5FF] dark:bg-[#4E97FD]/20 text-[#4E97FD] text-xs font-bold flex items-center justify-center shrink-0">
                  {currentUser
                    ? getUserInitials(currentUser.fullName)
                    : userRole === 'guru'
                    ? 'GP'
                    : 'WA'}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1E293B] dark:text-white truncate">
                    {currentUser?.fullName || (userRole === 'guru' ? 'Guru Pengampu' : 'Wali Asuh')}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                    {currentUser
                      ? `@${currentUser.username} · ${currentUser.jobTitle}`
                      : 'Pengguna Aktif'}
                  </p>
                </div>
              </div>

              {onOpenUserAccounts && (
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onOpenUserAccounts('profile');
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F7F8FC] dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <UserCog className="w-4 h-4 text-[#4E97FD] shrink-0" />
                    <span>Profil &amp; Ganti Password</span>
                  </button>

                  {userRole === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenUserAccounts('directory');
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F7F8FC] dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <Users className="w-4 h-4 text-[#4E97FD] shrink-0" />
                      <span>Kelola 18 Akun &amp; JSON</span>
                    </button>
                  )}

                  {onOpenDriveModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenDriveModal();
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F7F8FC] dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <HardDrive className="w-4 h-4 text-[#4E97FD] shrink-0" />
                      <span>Google Drive &amp; Picker JSON</span>
                    </button>
                  )}
                </div>
              )}

              {onSetPrintBranch && (
                <div className="px-4 py-2 border-t border-[#EEF0F7] dark:border-white/10">
                  <p className="text-[11px] text-[#94A3B8] mb-1.5">
                    Cabang Cetak Dokumen
                  </p>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[#F3F4F9] dark:bg-white/5">
                    <button
                      type="button"
                      onClick={() => onSetPrintBranch('palembang')}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        printBranch === 'palembang'
                          ? 'bg-[#4E97FD] text-white shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Palembang
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetPrintBranch('oki')}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        printBranch === 'oki'
                          ? 'bg-[#4E97FD] text-white shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      SRT 01 OKI
                    </button>
                  </div>
                </div>
              )}

              <div className="border-t border-[#EEF0F7] dark:border-white/10 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full px-4 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center gap-2.5 cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Keluar / Ganti Akun</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
