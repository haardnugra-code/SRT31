import React, { useState, useRef, useEffect } from 'react';
import {
  RefreshCw,
  Menu,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  UserCog,
  Users
} from 'lucide-react';
import { AppConfig, UserAccount } from '../types';
import { getUserInitials } from '../services/userAccounts';
import { DataIntegrityReport } from '../utils/integrityVerifier';

interface HeaderProps {
  activeTabTitle: string;
  config: AppConfig;
  isSyncing: boolean;
  onSync: () => void;
  onToggleMobileSidebar: () => void;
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
  onToggleMobileSidebar,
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

  return (
    <header className="no-print app-header bg-white dark:bg-[#141417] border-b border-[#F1F1F4] dark:border-white/8 h-14 md:h-16 flex items-center justify-between gap-4 px-3.5 sm:px-6 flex-shrink-0 sticky top-0 z-20">
      {/* Left: Mobile Sidebar Toggle + Active Page Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Buka menu navigasi"
          className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-[#F4F4F6] dark:hover:bg-white/10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 cursor-pointer shrink-0 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h1 className="font-semibold text-[#111111] dark:text-white text-sm sm:text-[15px] tracking-[-0.01em] truncate">
          {activeTabTitle}
        </h1>
      </div>

      {/* Right: Essential Controls Only (Sync, Theme, User Account) */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          className="w-9 h-9 rounded-full bg-white dark:bg-white/[0.05] hover:bg-[#F4F4F6] dark:hover:bg-white/10 border border-[#ECECF0] dark:border-white/10 text-zinc-600 dark:text-zinc-300 flex items-center justify-center transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 cursor-pointer shrink-0"
          title="Sinkronisasi Data"
          aria-label="Sinkronisasi Data"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-[#111111] dark:text-white' : ''}`} />
        </button>

        {onToggleGlassTheme && (
          <button
            type="button"
            onClick={onToggleGlassTheme}
            className="w-9 h-9 rounded-full bg-white dark:bg-white/[0.05] hover:bg-[#F4F4F6] dark:hover:bg-white/10 border border-[#ECECF0] dark:border-white/10 text-zinc-600 dark:text-zinc-300 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 cursor-pointer shrink-0"
            title={glassTheme === 'glass-black' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            aria-label={glassTheme === 'glass-black' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
          >
            {glassTheme === 'glass-black' ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-600" />
            )}
          </button>
        )}

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 pl-1 pr-1.5 sm:pr-2.5 h-9 rounded-full bg-[#F7F7F9] dark:bg-white/[0.06] hover:bg-[#EFEFF2] dark:hover:bg-white/12 border border-[#ECECF0] dark:border-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 cursor-pointer shrink-0 whitespace-nowrap"
            title={currentUser ? `${currentUser.fullName} (@${currentUser.username})` : 'Akun Pengguna'}
            aria-label="Menu akun pengguna"
            aria-expanded={isUserMenuOpen}
          >
            <span className="w-7 h-7 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-[11px] font-bold flex items-center justify-center overflow-hidden shrink-0">
              {currentUser?.photo ? (
                <img
                  src={currentUser.photo}
                  alt={currentUser.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>
                  {currentUser
                    ? getUserInitials(currentUser.fullName)
                    : userRole === 'guru'
                    ? 'GP'
                    : 'WA'}
                </span>
              )}
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-[#111111] dark:text-white max-w-[125px] truncate">
              {currentUser
                ? currentUser.fullName.split(',')[0]
                : userRole === 'guru'
                ? 'Guru'
                : 'Wali Asuh'}
            </span>
            <ChevronDown
              className={`hidden sm:inline w-3 h-3 text-zinc-400 shrink-0 transition-transform ${
                isUserMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#19191E] border border-[#ECECF0] dark:border-white/12 shadow-xl py-1.5 z-50">
              <div className="px-3.5 py-2.5 border-b border-[#F1F1F4] dark:border-white/8">
                <p className="text-xs font-bold text-[#111111] dark:text-white truncate">
                  {currentUser?.fullName || (userRole === 'guru' ? 'Guru Pengampu' : 'Wali Asuh')}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                  {currentUser
                    ? `@${currentUser.username} · ${currentUser.jobTitle}`
                    : 'Pengguna Aktif'}
                </p>
              </div>

              {onOpenUserAccounts && (
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onOpenUserAccounts('profile');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-[#F7F7F9] dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <UserCog className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>Profil &amp; Ganti Password</span>
                  </button>

                  {userRole === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenUserAccounts('directory');
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-[#F7F7F9] dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <Users className="w-4 h-4 text-zinc-400 shrink-0" />
                      <span>Kelola 18 Akun &amp; JSON</span>
                    </button>
                  )}
                </div>
              )}

              {onSetPrintBranch && (
                <div className="px-3.5 py-2 border-t border-[#F1F1F4] dark:border-white/8">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Cabang Cetak
                  </p>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#F4F4F6] dark:bg-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => onSetPrintBranch('palembang')}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        printBranch === 'palembang'
                          ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      Palembang
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetPrintBranch('oki')}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        printBranch === 'oki'
                          ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      SRT 01 OKI
                    </button>
                  </div>
                </div>
              )}

              <div className="border-t border-[#F1F1F4] dark:border-white/8 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/12 flex items-center gap-2.5 cursor-pointer transition-colors"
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
