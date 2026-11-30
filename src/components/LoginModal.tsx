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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#F3F4F9] dark:bg-[#0F1420] p-3 sm:p-6 overflow-y-auto"
    >
      {/* Top-right Theme Toggle */}
      {onToggleGlassTheme && (
        <div className="fixed top-4 right-4 z-20">
          <button
            type="button"
            onClick={onToggleGlassTheme}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-[#171E2E] border border-[#EEF0F7] dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors shadow-sm cursor-pointer"
            title={glassTheme === 'glass-black' ? 'Mode Terang' : 'Mode Gelap'}
            aria-label={glassTheme === 'glass-black' ? 'Mode Terang' : 'Mode Gelap'}
          >
            {glassTheme === 'glass-black' ? (
              <Sun className="w-4 h-4 text-amber-400 fill-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-[#4E97FD]" />
            )}
          </button>
        </div>
      )}

      {/* Split-Screen Uko Soft Card */}
      <div className="w-full max-w-[1040px] bg-white dark:bg-[#171E2E] rounded-[28px] border border-[#EEF0F7] dark:border-white/10 shadow-[0_24px_64px_rgba(37,43,66,0.08)] dark:shadow-black/60 p-3 sm:p-4 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT COLUMN: Uko Soft Hero Visual Panel */}
          <div className="lg:col-span-6 relative rounded-[22px] overflow-hidden min-h-[220px] sm:min-h-[260px] lg:min-h-[600px] flex flex-col justify-between p-6 sm:p-8 bg-[#EEF5FF] dark:bg-[#1E293B]">
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 80% 20%, rgba(78, 151, 253, 0.25) 0%, transparent 55%), radial-gradient(circle at 18% 82%, rgba(255, 138, 101, 0.22) 0%, transparent 55%)'
              }}
            />

            <svg
              viewBox="0 0 520 580"
              fill="none"
              className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <circle cx="385" cy="145" r="120" fill="#4E97FD" fillOpacity="0.14" />
              <circle cx="120" cy="390" r="140" fill="#FF8A65" fillOpacity="0.12" />
              {/* Uko Floating Dashboard Preview Card 1 */}
              <rect x="58" y="140" width="240" height="145" rx="20" fill="#FFFFFF" stroke="#E2E8F0" />
              <circle cx="92" cy="176" r="10" fill="#4E97FD" />
              <rect x="112" y="170" width="96" height="10" rx="5" fill="#1E293B" fillOpacity="0.8" />
              <rect x="82" y="198" width="164" height="8" rx="4" fill="#94A3B8" fillOpacity="0.45" />
              <rect x="82" y="216" width="128" height="8" rx="4" fill="#94A3B8" fillOpacity="0.3" />
              <rect x="82" y="242" width="84" height="24" rx="8" fill="#4E97FD" />
              {/* Uko Floating Sparkline Card 2 */}
              <rect x="246" y="230" width="218" height="135" rx="20" fill="#FFFFFF" stroke="#E2E8F0" />
              <rect x="278" y="302" width="16" height="34" rx="5" fill="#FF8A65" />
              <rect x="308" y="282" width="16" height="54" rx="5" fill="#A78BFA" />
              <rect x="338" y="264" width="16" height="72" rx="5" fill="#4E97FD" />
              <rect x="368" y="276" width="16" height="60" rx="5" fill="#FF8A65" fillOpacity="0.7" />
              <rect x="398" y="254" width="16" height="82" rx="5" fill="#4E97FD" />
            </svg>

            <div className="relative z-10 flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#111827] border border-slate-700 p-1.5 flex items-center justify-center shadow-md">
                <img
                  src="/assets/aistudio/17525715352913_37e341b6.png"
                  alt="Logo Sekolah Rakyat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-[#1E293B] dark:text-white block leading-tight">
                  Sekolah Rakyat
                </span>
                <span className="text-[11px] text-[#4E97FD] font-semibold block">
                  Kemensos RI · Sistem Keasramaan Terpadu
                </span>
              </div>
            </div>

            <div className="relative z-10 max-w-sm space-y-2.5 pt-12 sm:pt-20">
              <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-extrabold text-[#1E293B] dark:text-white tracking-[-0.03em] leading-[1.15] [text-wrap:balance]">
                Kelola, pantau &amp; dampingi asrama.
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                Sistem multi-akun individu ({activeUsers.length} pengguna aktif) untuk pencatatan absen sholat, pelanggaran, handover shift, dan database JSON Google Drive.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Centered Clean Individual Login Form */}
          <div className="lg:col-span-6 flex flex-col justify-between px-4 py-6 sm:px-10 sm:py-10">
            <div className="w-full max-w-[360px] mx-auto my-auto space-y-5">
              {/* Centered Brand Icon (Sekolah Rakyat Logo preserved) & Heading */}
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-16 h-16 rounded-2xl bg-[#111827] border border-slate-800 p-2 flex items-center justify-center shadow-md mb-1">
                  <img
                    src="/assets/aistudio/17525715352913_37e341b6.png"
                    alt="Logo Sekolah Rakyat"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <h1 className="text-2xl font-extrabold text-[#1E293B] dark:text-white tracking-[-0.025em]">
                  Masuk ke Akun Anda
                </h1>
                <p className="text-xs sm:text-sm text-[#94A3B8]">
                  Pilih atau ketik akun individu Anda ({activeUsers.length} akun terdaftar).
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Quick Account Picker Dropdown */}
                <div>
                  <label
                    htmlFor="login-account-select"
                    className="block text-xs font-bold text-[#64748B] dark:text-slate-300 mb-1.5"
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
                      className="w-full min-h-[44px] appearance-none bg-[#F7F8FC] dark:bg-white/5 border border-[#E2E8F0] dark:border-white/10 rounded-xl pl-3.5 pr-9 py-2 text-xs sm:text-sm font-semibold text-[#1E293B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4E97FD]/25 focus:border-[#4E97FD] transition-all cursor-pointer"
                    >
                      <option value="">— Ketik username manual di bawah —</option>
                      {activeUsers.map((u, idx) => (
                        <option key={u.id} value={u.username}>
                          {String(idx + 1).padStart(2, '0')}. {u.fullName} ({u.jobTitle})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Username Input */}
                <div>
                  <label
                    htmlFor="login-username-input"
                    className="block text-xs font-bold text-[#64748B] dark:text-slate-300 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4E97FD]" />
                    <input
                      id="login-username-input"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full min-h-[44px] bg-white dark:bg-white/5 border border-[#E2E8F0] dark:border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm font-mono text-[#1E293B] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4E97FD]/25 focus:border-[#4E97FD] transition-all"
                      placeholder="contoh: ardian.nugraha"
                      autoComplete="username"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <label
                    htmlFor="login-password-input"
                    className="block text-xs font-bold text-[#64748B] dark:text-slate-300 mb-1.5"
                  >
                    Kata Sandi Pribadi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4E97FD]" />
                    <input
                      id="login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full min-h-[44px] bg-white dark:bg-white/5 border border-[#E2E8F0] dark:border-white/10 rounded-xl pl-10 pr-11 py-2 text-sm text-[#1E293B] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4E97FD]/25 focus:border-[#4E97FD] transition-all"
                      placeholder="Masukkan kata sandi akun Anda"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-white transition-colors cursor-pointer"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {selectedAccount?.mustChangePassword && !errorMessage && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-300 mt-2 font-medium">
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
                  className="w-full min-h-[46px] font-bold text-sm px-4 py-2.5 rounded-xl bg-[#4E97FD] hover:bg-[#3B82F6] text-white shadow-[0_8px_20px_rgba(78,151,253,0.35)] transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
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
                    <div className="border-t border-[#EEF0F7] dark:border-white/10 w-full" />
                    <span className="px-3 text-[11px] text-[#94A3B8] bg-white dark:bg-[#171E2E] whitespace-nowrap">
                      atau akses mandiri
                    </span>
                    <div className="border-t border-[#EEF0F7] dark:border-white/10 w-full" />
                  </div>

                  <button
                    type="button"
                    onClick={onOpenStudentAssessment}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#F7F8FC] dark:bg-white/5 hover:bg-[#EEF5FF] dark:hover:bg-white/10 border border-[#E2E8F0] dark:border-white/10 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Brain className="w-4 h-4 text-[#4E97FD] shrink-0" />
                      <span className="text-xs font-bold text-[#1E293B] dark:text-white truncate">
                        Portal Tes Psikologi Mandiri Siswa
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#4E97FD] transition-colors shrink-0" />
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Subtle Copyright */}
            <div className="pt-6 text-center lg:text-right">
              <p className="text-[11px] text-[#94A3B8]">
                © Sekolah Rakyat · Kemensos RI 2026
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
