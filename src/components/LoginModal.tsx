import React, { useMemo, useState } from 'react';
import {
  Lock,
  AlertCircle,
  Brain,
  ArrowUpRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  User,
  ChevronDown,
  PlayCircle,
  Award
} from 'lucide-react';
import { motion } from 'motion/react';
import { UserAccount } from '../types';
import { authenticateUserAccount } from '../services/userAccounts';

interface LoginModalProps {
  isLoggedIn: boolean;
  users: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onOpenStudentAssessment?: () => void;
  onOpenTutorialVideo?: () => void;
  onOpenCienaProposal?: () => void;
  glassTheme?: 'frost-white' | 'glass-black';
  onToggleGlassTheme?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  users,
  onLoginSuccess,
  onOpenStudentAssessment,
  onOpenTutorialVideo,
  onOpenCienaProposal,
  glassTheme = 'frost-white',
  onToggleGlassTheme
}) => {
  const activeUsers = useMemo(() => users.filter((u) => u.isActive), [users]);
  const [username, setUsername] = useState<string>(activeUsers[0]?.username || 'yuni.arsi');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedAccount = useMemo(
    () => activeUsers.find((u) => u.username.toLowerCase() === username.trim().toLowerCase()) || null,
    [activeUsers, username]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsVerifying(true);
    try {
      const result = await authenticateUserAccount(users, username, password);
      if (result.success && result.user) {
        onLoginSuccess(result.user);
      } else {
        setErrorMessage(result.error || 'Username atau kata sandi salah.');
        setPassword('');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] evergreen-workspace overflow-y-auto overflow-x-hidden"
    >
      <div className="min-h-full w-full flex items-start md:items-center justify-center p-2.5 sm:p-5 md:p-6 py-4 sm:py-6">
        {/* Split-Screen Royal Navy & Frosted Ice-White Card */}
        <div className="w-full max-w-[1040px] bg-white/88 dark:bg-[#0c162b]/92 backdrop-blur-2xl rounded-[22px] sm:rounded-[26px] border border-slate-200/80 dark:border-slate-700/50 shadow-[0_24px_64px_rgba(15,23,42,0.14)] dark:shadow-black/60 p-2.5 sm:p-4 relative z-10 my-auto">
          {/* Card-integrated Theme Toggle (never overlaps brand lockup or clips on scroll) */}
          {onToggleGlassTheme && (
            <button
              type="button"
              onClick={onToggleGlassTheme}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 z-20 flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 dark:bg-[#0c162b]/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/60 text-blue-700 dark:text-amber-400 hover:bg-blue-50 dark:hover:bg-blue-500/20 transition-colors shadow-sm cursor-pointer"
              title={glassTheme === 'glass-black' ? 'Mode Terang Biru Navy' : 'Mode Gelap Midnight'}
              aria-label={glassTheme === 'glass-black' ? 'Mode Terang' : 'Mode Gelap'}
            >
              {glassTheme === 'glass-black' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-blue-700" />
              )}
            </button>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
            {/* LEFT COLUMN: Illustrated Asrama Hero Panel */}
            <div className="lg:col-span-6 relative rounded-[16px] sm:rounded-[20px] overflow-hidden min-h-[215px] sm:min-h-[270px] md:min-h-[300px] lg:min-h-[580px] flex flex-col justify-between p-4 sm:p-6 lg:p-7 bg-gradient-to-br from-[#172e50] via-[#1e3a8a] to-[#0f172a] border border-blue-400/25 text-white">
              {/* Uploaded Custom Illustration Backdrop */}
              <img
                src="/assets/aistudio/file_000000009b1872078c3966c5f012000f_1ce43650.png"
                alt="Ilustrasi Wali Asuh dan Siswa Sekolah Rakyat"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-[50%_15%] sm:object-[50%_18%] lg:object-[50%_22%] scale-[1.01] select-none pointer-events-none"
              />

              {/* Subtle top vignette for header legibility without hiding upper classroom details */}
              <div
                className="absolute inset-x-0 top-0 h-24 sm:h-28 bg-gradient-to-b from-[#091326]/65 via-[#091326]/20 to-transparent pointer-events-none"
                aria-hidden="true"
              />

              {/* Measured bottom contrast scrim behind headline & description */}
              <div
                className="absolute inset-x-0 bottom-0 h-[66%] sm:h-[62%] bg-gradient-to-t from-[#091326]/95 via-[#0f1f3d]/80 to-transparent pointer-events-none"
                aria-hidden="true"
              />

              {/* Top Brand Lockup — compact frosted glass with safe right margin for mobile theme toggle */}
              <div className="relative z-10 inline-flex items-center gap-2.5 sm:gap-3 self-start max-w-[calc(100%-3rem)] lg:max-w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl bg-[#0b172d]/60 backdrop-blur-md border border-white/25 shadow-lg shadow-slate-950/25">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/30 p-1 sm:p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src="/assets/aistudio/17525715352913_37e341b6.png"
                    alt="Logo Sekolah Rakyat"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-xs sm:text-base font-bold tracking-tight text-white block leading-tight truncate">
                    Sekolah Rakyat
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-sky-100/95 font-medium block truncate">
                    Kemensos RI · Sistem Keasramaan Terpadu
                  </span>
                </div>
              </div>

              {/* Bottom Hero Headline & Description */}
              <div className="relative z-10 max-w-md space-y-1.5 sm:space-y-2.5 pt-14 sm:pt-20 md:pt-24 lg:pt-36">
                <h2 className="text-xl sm:text-2xl md:text-[28px] lg:text-[32px] font-bold text-white tracking-[-0.025em] leading-[1.15] [text-wrap:balance] drop-shadow-[0_2px_10px_rgba(9,19,38,0.65)]">
                  Kelola, pantau &amp; dampingi asrama.
                </h2>
                <p className="text-[11px] sm:text-sm text-slate-100/95 leading-relaxed drop-shadow-[0_1px_6px_rgba(9,19,38,0.6)]">
                  Sistem multi-akun individu ({activeUsers.length} pengguna aktif) untuk pencatatan absen sholat, pelanggaran, handover shift, dan database JSON Google Drive.
                </p>
              </div>
            </div>

            {/* RIGHT COLUMN: Centered Clean White Glass Individual Login Form */}
            <div className="lg:col-span-6 flex flex-col justify-between px-3 py-4 sm:px-8 sm:py-7 lg:px-10 lg:py-9">
              <div className="w-full max-w-md lg:max-w-[380px] mx-auto my-auto space-y-4 sm:space-y-5">
                <div className="flex flex-col items-center text-center space-y-1.5 sm:space-y-2">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 rounded-2xl bg-gradient-to-br from-[#172e50] to-blue-700 border border-blue-400/35 p-2 sm:p-2.5 flex items-center justify-center shadow-md shadow-blue-900/25 mb-0.5">
                    <img
                      src="/assets/aistudio/17525715352913_37e341b6.png"
                      alt="Logo Sekolah Rakyat"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-[-0.025em]">
                    Masuk ke Akun Anda
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Pilih atau ketik akun individu Anda ({activeUsers.length} akun terdaftar).
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
                  <div>
                    <label
                      htmlFor="login-account-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Pilih Akun Petugas / Guru
                    </label>
                    <div className="relative">
                      <select
                        id="login-account-select"
                        value={selectedAccount ? selectedAccount.username : ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            setUsername(e.target.value);
                            setErrorMessage(null);
                          }
                        }}
                        className="w-full min-h-[44px] appearance-none bg-white/90 dark:bg-white/5 border border-slate-200/90 dark:border-slate-700/60 rounded-xl pl-3.5 pr-9 py-2 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all cursor-pointer truncate"
                      >
                        <option value="">— Ketik username manual di bawah —</option>
                        {activeUsers.map((u, idx) => (
                          <option key={u.id} value={u.username}>
                            {String(idx + 1).padStart(2, '0')}. {u.fullName} ({u.jobTitle})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-blue-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-username-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Username
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-700 dark:text-sky-400" />
                      <input
                        id="login-username-input"
                        type="text"
                        required
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className="w-full min-h-[44px] bg-white/90 dark:bg-white/5 border border-slate-200/90 dark:border-slate-700/60 rounded-xl pl-10 pr-4 py-2 text-base sm:text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                        placeholder="contoh: ardian.nugraha"
                        autoComplete="username"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password-input"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Kata Sandi Pribadi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-700 dark:text-sky-400" />
                      <input
                        id="login-password-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className="w-full min-h-[44px] bg-white/90 dark:bg-white/5 border border-slate-200/90 dark:border-slate-700/60 rounded-xl pl-10 pr-11 py-2 text-base sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                        placeholder="Masukkan kata sandi akun Anda"
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-400 hover:text-blue-700 dark:hover:text-white transition-colors cursor-pointer"
                        tabIndex={-1}
                        aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {selectedAccount?.mustChangePassword && !errorMessage && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1.5 font-medium leading-snug">
                        Akun ini masih memakai sandi awal standar (313131). Segera ubah kata sandi di menu Profil &amp; Akun setelah masuk.
                      </p>
                    )}
                    {errorMessage && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1.5 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errorMessage}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="w-full min-h-[46px] font-bold text-sm px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700 text-white shadow-md shadow-blue-900/25 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer truncate"
                  >
                    {isVerifying
                      ? 'Memverifikasi...'
                      : selectedAccount
                      ? `Masuk sebagai ${selectedAccount.fullName.split(',')[0]}`
                      : 'Masuk ke Sistem'}
                  </button>
                </form>

                {(onOpenStudentAssessment || onOpenTutorialVideo || onOpenCienaProposal) && (
                  <div className="space-y-2.5 pt-1">
                    <div className="relative flex items-center justify-center">
                      <div className="border-t border-slate-200 dark:border-slate-700/50 w-full" />
                      <span className="px-3 text-[11px] text-slate-400 bg-white/88 dark:bg-[#0c162b] whitespace-nowrap">
                        panduan &amp; akses mandiri
                      </span>
                      <div className="border-t border-slate-200 dark:border-slate-700/50 w-full" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                      {onOpenTutorialVideo && (
                        <button
                          type="button"
                          onClick={onOpenTutorialVideo}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600/20 hover:bg-slate-800 dark:hover:bg-blue-600/30 border border-slate-800 dark:border-blue-400/35 text-white transition-colors flex items-center justify-between gap-2.5 group cursor-pointer shadow-sm"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <PlayCircle className="w-4 h-4 text-sky-400 shrink-0" />
                            <span className="text-xs font-semibold text-white truncate">
                              Video Panduan Aplikasi
                            </span>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-sky-300 group-hover:text-white transition-colors shrink-0" />
                        </button>
                      )}

                      {onOpenStudentAssessment && (
                        <button
                          type="button"
                          onClick={onOpenStudentAssessment}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-blue-50/70 dark:bg-white/5 hover:bg-blue-100/80 dark:hover:bg-blue-500/15 border border-blue-200/70 dark:border-slate-700/50 transition-colors flex items-center justify-between gap-2.5 group cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Brain className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
                            <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              Portal Tes Psikologi Siswa
                            </span>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-blue-500 group-hover:text-blue-700 transition-colors shrink-0" />
                        </button>
                      )}

                      {onOpenCienaProposal && (
                        <button
                          type="button"
                          onClick={onOpenCienaProposal}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-500/10 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 border border-amber-200/80 dark:border-amber-400/30 transition-colors flex items-center justify-between gap-2.5 group cursor-pointer sm:col-span-2 lg:col-span-1"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Award className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                            <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              Proposal Lomba Ciena (UNESCO)
                            </span>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-amber-600 group-hover:text-amber-800 transition-colors shrink-0" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 sm:pt-5 text-center lg:text-right">
                <p className="text-[11px] text-slate-400">
                  © Sekolah Rakyat · Kemensos RI 2026
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
