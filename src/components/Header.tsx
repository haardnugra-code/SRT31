import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  RefreshCw,
  LogOut,
  Sun,
  Moon,
  UserCog,
  Users,
  HardDrive,
  Bell,
  PlusCircle,
  Search,
  Menu,
  PlayCircle
} from 'lucide-react';
import { AppConfig, UserAccount } from '../types';
import { getUserInitials, isSuperAdminUser } from '../services/userAccounts';
import { DataIntegrityReport } from '../utils/integrityVerifier';

interface HeaderProps {
  activeTabTitle: string;
  config: AppConfig;
  isSyncing: boolean;
  onSync: () => void;
  onOpenDriveModal?: () => void;
  onOpenTutorialVideo?: () => void;
  onQuickActionViolation?: () => void;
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

const QUICK_SEARCH_MODULES = [
  { id: 'dashboard', label: 'Beranda Dashboard' },
  { id: 'prayer-attendance', label: 'Scan Absen (Wajah & QR)' },
  { id: 'students', label: 'Data Induk Siswa & Profil' },
  { id: 'violations', label: 'Laporan Kasus & Pelanggaran' },
  { id: 'counseling', label: 'Pendampingan BK & Konseling' },
  { id: 'leaves', label: 'Surat Izin Keluar Asrama' },
  { id: 'special-chronology', label: 'Handover Shift Pagi/Sore/Malam' },
  { id: 'medical', label: 'Klinik UKS & Rekam Medis' },
  { id: 'connecting-journal', label: 'Jurnal Penghubung Guru & Wali' },
  { id: 'report-card', label: 'Rapor & Rekapitulasi Asrama' },
  { id: 'kemensos-logging', label: 'Pencatatan Kemensos RI' },
  { id: 'letter-generator', label: 'Generator Surat Resmi' },
  { id: 'psychology', label: 'Asesmen Psikologi Siswa' },
  { id: 'user-accounts', label: 'Profil & 18 Akun Pengguna' }
];

export const Header: React.FC<HeaderProps> = ({
  activeTabTitle,
  isSyncing,
  onSync,
  onOpenDriveModal,
  onOpenTutorialVideo,
  onQuickActionViolation,
  onToggleMobileSidebar,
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
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
        setIsSearchFocused(false);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isSuperAdmin = isSuperAdminUser(currentUser);

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const baseModules = QUICK_SEARCH_MODULES.map((m) =>
      m.id === 'user-accounts'
        ? { ...m, label: isSuperAdmin ? 'Profil Manajemen & 18 Akun' : 'Profil & Pengaturan Saya' }
        : m
    );
    const withAdminModules = isSuperAdmin
      ? [...baseModules, { id: 'settings', label: 'Panel Admin & Pengaturan Sistem' }]
      : baseModules;
    const list =
      userRole === 'guru'
        ? withAdminModules.filter((m) => !['students', 'report-card', 'settings'].includes(m.id))
        : withAdminModules;
    if (!q) return list.slice(0, 6);
    return list.filter((m) => m.label.toLowerCase().includes(q));
  }, [searchTerm, userRole, isSuperAdmin]);

  const shortTitle =
    activeTabTitle === 'Dashboard Ringkasan Asrama' ? 'Dashboard' : activeTabTitle;

  const displayName = currentUser
    ? currentUser.fullName.split(',')[0]
    : userRole === 'guru'
    ? 'Guru Pengampu'
    : 'Wali Asuh';

  return (
    <header className="no-print app-header bg-white/80 dark:bg-[#0c162b]/85 backdrop-blur-2xl border-b border-slate-200/80 dark:border-slate-700/40 h-16 md:rounded-t-[28px] flex items-center justify-between gap-3 px-4 sm:px-6 flex-shrink-0 sticky top-0 z-20 shadow-[0_2px_16px_rgba(15,23,42,0.04)]">
      {/* Left: Mobile Sidebar Toggle + Mobile Sekolah Rakyat Logo + Crisp Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Buka menu navigasi"
          className="md:hidden min-w-[38px] min-h-[38px] flex items-center justify-center text-blue-800 dark:text-sky-300 hover:bg-blue-50 dark:hover:bg-blue-500/15 rounded-lg cursor-pointer shrink-0 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <img
          src="/assets/aistudio/17525715352913_37e341b6.png"
          alt="Logo Sekolah Rakyat"
          referrerPolicy="no-referrer"
          className="md:hidden w-7 h-7 object-contain rounded-lg bg-gradient-to-br from-[#1e3a5f] to-blue-700 p-0.5 border border-blue-400/40 shrink-0"
        />

        <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-[19px] tracking-[-0.02em] truncate">
          {shortTitle}
        </h1>
      </div>

      {/* Right: Search Bar (⌘ K), Drive JSON, Bell, Plus Action, Theme, User Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Glass Search Input */}
        <div className="relative hidden lg:block w-56 xl:w-68" ref={searchContainerRef}>
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onFocus={() => setIsSearchFocused(true)}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari modul..."
            className="w-full h-9 pl-8 pr-14 rounded-xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/90 dark:border-slate-700/60 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 transition-all"
          />
          <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-blue-700/80 dark:text-sky-300 bg-blue-50/90 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-500/25 rounded">
              ⌘
            </kbd>
            <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-blue-700/80 dark:text-sky-300 bg-blue-50/90 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-500/25 rounded">
              K
            </kbd>
          </div>

          {isSearchFocused && (
            <div className="absolute right-0 mt-1.5 w-full rounded-xl glass-popover py-1.5 z-50">
              {searchResults.length === 0 ? (
                <p className="px-3.5 py-2 text-xs text-slate-400">Modul tidak ditemukan.</p>
              ) : (
                searchResults.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      onNavigateTab?.(mod.id);
                      setSearchTerm('');
                      setIsSearchFocused(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:text-blue-700 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {mod.label}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Video Ilustrasi Panduan Aplikasi */}
        {onOpenTutorialVideo && (
          <button
            type="button"
            onClick={onOpenTutorialVideo}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl bg-blue-50/90 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-blue-800 dark:text-sky-200 text-xs font-semibold border border-blue-200/80 dark:border-blue-400/30 transition-all cursor-pointer shrink-0 whitespace-nowrap"
            title="Tonton & Unduh Video Ilustrasi Penggunaan Aplikasi"
            aria-label="Video Ilustrasi Penggunaan Aplikasi"
          >
            <PlayCircle className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-sky-400" />
            <span className="hidden md:inline whitespace-nowrap">Video Panduan</span>
          </button>
        )}

        {/* Drive JSON Cloud Button (Royal Blue Institutional CTA) */}
        {onOpenDriveModal && (
          <button
            type="button"
            onClick={onOpenDriveModal}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700 text-white text-xs font-semibold border border-blue-400/30 shadow-sm shadow-blue-900/20 transition-all cursor-pointer shrink-0"
            title="Penyimpanan Database JSON Google Drive & Google Picker"
            aria-label="Penyimpanan Database JSON Google Drive"
          >
            <HardDrive className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Drive JSON</span>
          </button>
        )}

        {/* Notification Bell */}
        <button
          type="button"
          onClick={() => (onNavigateTab ? onNavigateTab('connecting-journal') : onSync())}
          title={
            pendingCount > 0
              ? `${pendingCount} agenda menunggu respon`
              : 'Jurnal Penghubung & Notifikasi'
          }
          aria-label="Notifikasi"
          className="relative w-8 h-8 rounded-xl bg-white/85 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/15 border border-slate-200/80 dark:border-slate-700/50 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Bell className="w-[16px] h-[16px] text-blue-700 dark:text-sky-400" />
          {pendingCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums shadow-xs">
              {pendingCount > 9 ? '9+' : pendingCount}
            </span>
          )}
        </button>

        {/* Plus Circle Quick Report Action */}
        <button
          type="button"
          onClick={() => {
            if (onQuickActionViolation) {
              onQuickActionViolation();
            } else {
              onNavigateTab?.('violations');
            }
          }}
          title="Catat Laporan Kasus Baru"
          aria-label="Catat Laporan Kasus Baru"
          className="w-8 h-8 rounded-xl bg-white/85 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/15 border border-slate-200/80 dark:border-slate-700/50 text-blue-700 dark:text-sky-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <PlusCircle className="w-[16px] h-[16px]" />
        </button>

        {/* Sync Cloud */}
        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          title="Sinkronisasi Cloud"
          aria-label="Sinkronisasi Cloud"
          className="hidden sm:flex w-8 h-8 rounded-xl bg-white/85 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/15 border border-slate-200/80 dark:border-slate-700/50 text-slate-700 dark:text-slate-200 items-center justify-center transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
        </button>

        {/* Theme Toggle */}
        {onToggleGlassTheme && (
          <button
            type="button"
            onClick={onToggleGlassTheme}
            title={glassTheme === 'glass-black' ? 'Mode Terang Biru Navy' : 'Mode Gelap Midnight'}
            aria-label={glassTheme === 'glass-black' ? 'Mode Terang' : 'Mode Gelap'}
            className="w-8 h-8 rounded-xl bg-white/85 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/15 border border-slate-200/80 dark:border-slate-700/50 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {glassTheme === 'glass-black' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-blue-700" />
            )}
          </button>
        )}

        <span className="hidden sm:block h-6 w-px bg-slate-200 dark:bg-slate-700/60" aria-hidden="true" />

        {/* User Profile Lockup */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 py-1 pl-2 pr-1 rounded-xl bg-white/80 dark:bg-white/5 hover:bg-blue-50/80 dark:hover:bg-blue-500/15 border border-slate-200/80 dark:border-slate-700/50 transition-colors cursor-pointer shrink-0"
            title={currentUser ? `${currentUser.fullName} (@${currentUser.username})` : 'Akun Pengguna'}
            aria-label="Menu akun pengguna"
            aria-expanded={isUserMenuOpen}
          >
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-xs font-bold text-slate-900 dark:text-white max-w-[130px] truncate">
                {displayName}
              </span>
              <span className="text-[11px] font-semibold text-blue-700 dark:text-sky-400 truncate max-w-[130px]">
                {currentUser ? currentUser.jobTitle : userRole === 'guru' ? 'Guru' : 'Wali Asuh'}
              </span>
            </div>

            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1e3a5f] to-blue-600 text-white text-xs font-bold flex items-center justify-center overflow-hidden shadow-xs shrink-0">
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
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl glass-popover py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-700/50">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {currentUser?.fullName || displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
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
                    className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-500/15 flex items-center gap-2.5 cursor-pointer transition-colors"
                  >
                    <UserCog className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
                    <span>Profil &amp; Pengaturan Saya</span>
                  </button>

                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenUserAccounts('directory');
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-500/15 flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <Users className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
                      <span>Profil Manajemen &amp; 18 Akun</span>
                    </button>
                  )}

                  {onOpenDriveModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onOpenDriveModal();
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-500/15 flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <HardDrive className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
                      <span>Google Drive &amp; Picker JSON</span>
                    </button>
                  )}
                </div>
              )}

              {onSetPrintBranch && (
                <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-700/50">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                    Cabang Cetak Dokumen
                  </p>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-100/90 dark:bg-white/5">
                    <button
                      type="button"
                      onClick={() => onSetPrintBranch('palembang')}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        printBranch === 'palembang'
                          ? 'bg-blue-700 text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-white'
                      }`}
                    >
                      Palembang
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetPrintBranch('oki')}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        printBranch === 'oki'
                          ? 'bg-blue-700 text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-white'
                      }`}
                    >
                      SRT 01 OKI
                    </button>
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 dark:border-slate-700/50 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full px-4 py-2 text-left text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 flex items-center gap-2.5 cursor-pointer transition-colors"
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
