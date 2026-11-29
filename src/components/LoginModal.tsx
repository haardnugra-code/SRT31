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
  ChevronDown
} from 'lucide-react';
import { motion } from 'motion/react';
import { UserAccount } from '../types';
import { authenticateUserAccount } from '../services/userAccounts';

interface LoginModalProps {
  isLoggedIn: boolean;
  users: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onOpenStudentAssessment?: () => void;
  glassTheme?: 'frost-white' | 'glass-black';
  onToggleGlassTheme?: () => void;
}

const BrandStarMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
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

export const LoginModal: React.FC<LoginModalProps> = ({
  users,
  onLoginSuccess,
  onOpenStudentAssessment,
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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#F4F4F6] dark:bg-[#0C0C0E] p-3 sm:p-6 overflow-y-auto"
    >
      {/* Top-right Theme Toggle */}
      {onToggleGlassTheme && (
        <div className="fixed top-4 right-4 z-20">
          <button
            type="button"
            onClick={onToggleGlassTheme}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-[#1A1A1F] border border-[#ECECF0] dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:bg-[#F7F7F9] dark:hover:bg-white/10 transition-colors shadow-xs cursor-pointer"
            title={glassTheme === 'glass-black' ? 'Mode Terang' : 'Mode Gelap'}
            aria-label={glassTheme === 'glass-black' ? 'Mode Terang' : 'Mode Gelap'}
          >
            {glassTheme === 'glass-black' ? (
              <Sun className="w-4 h-4 text-lime-300" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-700" />
            )}
          </button>
        </div>
      )}

      {/* Split-Screen Minimalist Card */}
      <div className="w-full max-w-[1040px] bg-white dark:bg-[#141417] rounded-[28px] border border-[#EAEAEF] dark:border-white/10 shadow-[0_24px_64px_rgba(17,17,17,0.06)] dark:shadow-black/60 p-3 sm:p-4 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT COLUMN: Editorial Hero Visual Panel */}
          <div className="lg:col-span-6 relative rounded-[22px] overflow-hidden min-h-[210px] sm:min-h-[260px] lg:min-h-[600px] flex flex-col justify-between p-6 sm:p-8 bg-[#EAE4D9] dark:bg-[#1B1D1A]">
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 75% 22%, rgba(234, 179, 8, 0.32) 0%, transparent 52%), radial-gradient(circle at 20% 82%, rgba(163, 230, 53, 0.34) 0%, transparent 56%), linear-gradient(155deg, #2B241D 0%, #5A4733 34%, #C6A984 68%, #EFECE3 100%)'
              }}
            />

            <svg
              viewBox="0 0 520 580"
              fill="none"
              className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <circle cx="385" cy="145" r="140" fill="url(#warmSun)" fillOpacity="0.55" />
              <rect x="64" y="138" width="236" height="150" rx="22" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeOpacity="0.24" />
              <rect x="92" y="168" width="94" height="12" rx="6" fill="#FFFFFF" fillOpacity="0.45" />
              <rect x="92" y="192" width="164" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.25" />
              <rect x="92" y="210" width="128" height="8" rx="4" fill="#FFFFFF" fillOpacity="0.2" />
              <rect x="92" y="242" width="76" height="22" rx="11" fill="#A3E635" fillOpacity="0.72" />
              <rect x="260" y="220" width="210" height="130" rx="22" fill="#111111" fillOpacity="0.24" stroke="#FFFFFF" strokeOpacity="0.22" />
              <rect x="284" y="294" width="20" height="32" rx="6" fill="#FFFFFF" fillOpacity="0.25" />
              <rect x="316" y="276" width="20" height="50" rx="6" fill="#FFFFFF" fillOpacity="0.32" />
              <rect x="348" y="256" width="20" height="70" rx="6" fill="#A3E635" fillOpacity="0.85" />
              <rect x="380" y="268" width="20" height="58" rx="6" fill="#FFFFFF" fillOpacity="0.38" />
              <rect x="412" y="248" width="20" height="78" rx="6" fill="#FFFFFF" fillOpacity="0.46" />
              <defs>
                <radialGradient id="warmSun" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(385 145) rotate(90) scale(140)">
                  <stop stopColor="#FEF08A" />
                  <stop offset="1" stopColor="#FEF08A" stopOpacity="0" />
                </radialGradient>
              </defs>
            </svg>

            <div
              className="absolute inset-x-0 bottom-0 h-3/5 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(244, 242, 234, 0) 0%, rgba(242, 240, 232, 0.86) 46%, rgba(244, 243, 236, 0.96) 100%)'
              }}
            />

            <div className="relative z-10 flex items-center gap-2.5 text-white">
              <BrandStarMark className="w-6 h-6 text-white drop-shadow-xs" />
              <span className="text-base font-bold tracking-tight drop-shadow-xs">
                Sekolah Rakyat
              </span>
            </div>

            <div className="relative z-10 max-w-sm space-y-2.5 pt-16 sm:pt-20">
              <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#111111] tracking-[-0.03em] leading-[1.12] [text-wrap:balance]">
                Kelola, pantau &amp; dampingi asrama.
              </h2>
              <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed">
                Sistem multi-akun individu ({activeUsers.length} pengguna aktif) untuk pencatatan absen sholat, pelanggaran, dan administrasi keasramaan yang akuntabel.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Centered Clean Individual Login Form */}
          <div className="lg:col-span-6 flex flex-col justify-between px-4 py-6 sm:px-10 sm:py-10">
            <div className="w-full max-w-[360px] mx-auto my-auto space-y-5">
              {/* Centered Brand Icon & Heading */}
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-11 h-11 rounded-2xl bg-[#F4F4F6] dark:bg-white/[0.06] border border-[#ECECF0] dark:border-white/10 flex items-center justify-center text-[#111111] dark:text-white mb-1">
                  <BrandStarMark className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-extrabold text-[#111111] dark:text-white tracking-[-0.025em]">
                  Masuk ke Akun Anda
                </h1>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                  Pilih atau ketik akun individu Anda ({activeUsers.length} akun terdaftar).
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Quick Account Picker Dropdown */}
                <div>
                  <label
                    htmlFor="login-account-select"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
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
                      className="w-full min-h-[44px] appearance-none bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl pl-3.5 pr-9 py-2 text-xs sm:text-sm font-medium text-[#111111] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#111111]/10 dark:focus:ring-white/20 focus:border-[#111111] dark:focus:border-white/40 transition-all cursor-pointer"
                    >
                      <option value="">— Ketik username manual di bawah —</option>
                      {activeUsers.map((u, idx) => (
                        <option key={u.id} value={u.username}>
                          {String(idx + 1).padStart(2, '0')}. {u.fullName} ({u.jobTitle})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Username Input */}
                <div>
                  <label
                    htmlFor="login-username-input"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      id="login-username-input"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full min-h-[44px] bg-white dark:bg-white/[0.04] border border-[#E4E4E7] dark:border-white/12 rounded-xl pl-10 pr-4 py-2 text-sm font-mono text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#111111]/10 dark:focus:ring-white/20 focus:border-[#111111] dark:focus:border-white/40 transition-all"
                      placeholder="contoh: ardian.nugraha"
                      autoComplete="username"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <label
                    htmlFor="login-password-input"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Kata Sandi Pribadi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                      id="login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full min-h-[44px] bg-white dark:bg-white/[0.04] border border-[#E4E4E7] dark:border-white/12 rounded-xl pl-10 pr-11 py-2 text-sm text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#111111]/10 dark:focus:ring-white/20 focus:border-[#111111] dark:focus:border-white/40 transition-all"
                      placeholder="Masukkan kata sandi akun Anda"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-zinc-400 hover:text-[#111111] dark:hover:text-white transition-colors cursor-pointer"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {selectedAccount?.mustChangePassword && !errorMessage && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300/90 mt-2 font-medium">
                      Akun ini masih memakai sandi awal standar (313131). Segera ubah kata sandi di menu Profil &amp; Akun setelah masuk.
                    </p>
                  )}
                  {errorMessage && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-2 font-medium flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errorMessage}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  className="w-full min-h-[46px] font-semibold text-sm px-4 py-2.5 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {isVerifying
                    ? 'Memverifikasi...'
                    : selectedAccount
                    ? `Masuk sebagai ${selectedAccount.fullName.split(',')[0]}`
                    : 'Masuk ke Sistem'}
                </button>
              </form>

              {/* Secondary Divider + Student Assessment Portal */}
              {onOpenStudentAssessment && (
                <div className="space-y-3 pt-1">
                  <div className="relative flex items-center justify-center">
                    <div className="border-t border-[#ECECF0] dark:border-white/10 w-full" />
                    <span className="px-3 text-[11px] text-zinc-400 bg-white dark:bg-[#141417] whitespace-nowrap">
                      atau akses mandiri
                    </span>
                    <div className="border-t border-[#ECECF0] dark:border-white/10 w-full" />
                  </div>

                  <button
                    type="button"
                    onClick={onOpenStudentAssessment}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white dark:bg-white/[0.04] hover:bg-[#F7F7F9] dark:hover:bg-white/[0.08] border border-[#E4E4E7] dark:border-white/12 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Brain className="w-4 h-4 text-[#65A30D] dark:text-lime-400 shrink-0" />
                      <span className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                        Portal Tes Psikologi Mandiri Siswa
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-[#111111] dark:group-hover:text-white transition-colors shrink-0" />
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Subtle Copyright */}
            <div className="pt-6 text-center lg:text-right">
              <p className="text-[11px] text-zinc-400">
                © Sekolah Rakyat · Kemensos RI 2026
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
