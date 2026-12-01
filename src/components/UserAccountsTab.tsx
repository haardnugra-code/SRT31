import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  User,
  Users,
  KeyRound,
  Save,
  Download,
  Upload,
  Search,
  Edit3,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Eye,
  EyeOff,
  FileJson,
  X,
  Plus,
  Camera,
  Lock,
  UserCheck,
  Code2,
  RotateCcw
} from 'lucide-react';
import { AppConfig, UserAccount, UserAccountRole } from '../types';
import {
  INITIAL_SETUP_PASSWORD,
  buildUserAccountsJSONDatabase,
  downloadUserAccountsJSON,
  getUserInitials,
  hashPassword,
  isSuperAdminUser,
  parseImportedUserAccountsJSON,
  resetAllUsersToDefaultPassword,
  resetSingleUserToDefaultPassword,
  sanitizePhotoUrl,
  verifyPassword
} from '../services/userAccounts';
import { compressImageFile } from '../services/storage';

interface UserAccountsTabProps {
  currentUser: UserAccount;
  users: UserAccount[];
  config: AppConfig;
  initialSubTab?: 'profile' | 'directory';
  onUpdateUsers: (nextUsers: UserAccount[], updatedCurrentUser?: UserAccount) => void;
  onShowToast: (title: string, message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
  onAskConfirm: (title: string, message: string) => Promise<boolean>;
}

export const UserAccountsTab: React.FC<UserAccountsTabProps> = ({
  currentUser,
  users,
  config,
  initialSubTab = 'profile',
  onUpdateUsers,
  onShowToast,
  onAskConfirm
}) => {
  const isSuperAdmin = isSuperAdminUser(currentUser);
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'directory'>(
    initialSubTab === 'directory' && isSuperAdmin ? 'directory' : 'profile'
  );

  useEffect(() => {
    setActiveSubTab(initialSubTab === 'directory' && isSuperAdmin ? 'directory' : 'profile');
  }, [initialSubTab, isSuperAdmin]);

  // Own profile edit state
  const [myFullName, setMyFullName] = useState(currentUser.fullName);
  const [myUsername, setMyUsername] = useState(currentUser.username);
  const [myNip, setMyNip] = useState(currentUser.nip || '');
  const [myJobTitle, setMyJobTitle] = useState(currentUser.jobTitle || '');
  const [myDorm, setMyDorm] = useState(currentUser.assignedDorm || 'Semua Asrama');
  const [myPhone, setMyPhone] = useState(currentUser.phone || '');
  const [myEmail, setMyEmail] = useState(currentUser.email || '');
  const [myPhoto, setMyPhoto] = useState(currentUser.photo || '');

  // Own password change state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [isChangingPwd, setIsChangingPwd] = useState(false);

  // Sync own profile inputs when currentUser changes
  useEffect(() => {
    setMyFullName(currentUser.fullName);
    setMyUsername(currentUser.username);
    setMyNip(currentUser.nip || '');
    setMyJobTitle(currentUser.jobTitle || '');
    setMyDorm(currentUser.assignedDorm || 'Semua Asrama');
    setMyPhone(currentUser.phone || '');
    setMyEmail(currentUser.email || '');
    setMyPhoto(currentUser.photo || '');
  }, [currentUser]);

  // Directory (18 Users) state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserAccountRole>('all');
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const jsonUploadRef = useRef<HTMLInputElement>(null);

  // Admin Edit / Add Modal state
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [isAddingNewUser, setIsAddingNewUser] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editNip, setEditNip] = useState('');
  const [editRole, setEditRole] = useState<UserAccountRole>('admin');
  const [editJobTitle, setEditJobTitle] = useState('');
  const [editDorm, setEditDorm] = useState('Semua Asrama');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState('');

  const dormOptions = useMemo(() => {
    const base = ['Semua Asrama', ...(config.dormList || [])];
    return Array.from(new Set(base.filter(Boolean)));
  }, [config.dormList]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      const matchQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q) ||
        u.assignedDorm.toLowerCase().includes(q);
      return matchRole && matchQuery;
    });
  }, [users, searchQuery, roleFilter]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 320, 0.78);
      setMyPhoto(compressed);
      onShowToast('Foto Siap Disimpan', 'Klik "Simpan Profil ke JSON" untuk menerapkan foto baru.', 'info');
    } catch {
      onShowToast('Gagal Memuat Foto', 'Pastikan file berupa gambar JPG/PNG yang valid.', 'error');
    }
    e.target.value = '';
  };

  const handleSaveMyProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = myFullName.trim();
    const cleanUsername = myUsername.trim().toLowerCase().replace(/\s+/g, '.');

    if (!cleanName || !cleanUsername) {
      onShowToast('Data Tidak Lengkap', 'Nama lengkap dan username wajib diisi.', 'warning');
      return;
    }

    if (!isSuperAdmin && cleanUsername === 'ardian.nugraha') {
      onShowToast('Username Dilindungi', 'Username tersebut khusus untuk Admin Utama.', 'error');
      return;
    }

    const duplicate = users.some(
      (u) => u.id !== currentUser.id && u.username.toLowerCase() === cleanUsername
    );
    if (duplicate) {
      onShowToast('Username Sudah Digunakan', `Username "${cleanUsername}" dipakai akun lain.`, 'error');
      return;
    }

    const nowIso = new Date().toISOString();
    const updatedUser: UserAccount = {
      ...currentUser,
      fullName: cleanName,
      username: cleanUsername,
      nip: myNip.trim() || '-',
      jobTitle: myJobTitle.trim() || currentUser.jobTitle,
      assignedDorm: myDorm,
      phone: myPhone.trim() || undefined,
      email: myEmail.trim() || undefined,
      photo: sanitizePhotoUrl(myPhoto),
      updatedAt: nowIso
    };

    const nextUsers = users.map((u) => (u.id === currentUser.id ? updatedUser : u));
    onUpdateUsers(nextUsers, updatedUser);
    onShowToast('Profil Tersimpan di JSON', `Profil ${updatedUser.fullName} berhasil diperbarui.`, 'success');
  };

  const handleChangeMyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPwd || !newPwd || !confirmPwd) {
      onShowToast('Lengkapi Form', 'Semua kolom kata sandi wajib diisi.', 'warning');
      return;
    }
    if (newPwd.length < 6) {
      onShowToast('Kata Sandi Terlalu Pendek', 'Kata sandi baru minimal 6 karakter.', 'warning');
      return;
    }
    if (newPwd !== confirmPwd) {
      onShowToast('Konfirmasi Tidak Cocok', 'Kata sandi baru dan konfirmasi harus sama.', 'error');
      return;
    }

    setIsChangingPwd(true);
    try {
      const validCurrent = await verifyPassword(currentPwd.trim(), currentUser.passwordHash);
      if (!validCurrent) {
        onShowToast('Kata Sandi Lama Salah', 'Periksa kembali kata sandi saat ini Anda.', 'error');
        return;
      }

      const nextHash = await hashPassword(newPwd.trim());
      const updatedUser: UserAccount = {
        ...currentUser,
        passwordHash: nextHash,
        mustChangePassword: false,
        updatedAt: new Date().toISOString()
      };
      const nextUsers = users.map((u) => (u.id === currentUser.id ? updatedUser : u));
      onUpdateUsers(nextUsers, updatedUser);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      onShowToast(
        'Password Diperbarui',
        'Password baru telah di-hash dengan SHA-256 dan disimpan ke database JSON.',
        'success'
      );
    } finally {
      setIsChangingPwd(false);
    }
  };

  const openEditUserModal = (user: UserAccount) => {
    if (!isSuperAdmin) return;
    setIsAddingNewUser(false);
    setEditingUser(user);
    setEditFullName(user.fullName);
    setEditUsername(user.username);
    setEditNip(user.nip || '');
    setEditRole(user.role);
    setEditJobTitle(user.jobTitle || '');
    setEditDorm(user.assignedDorm || 'Semua Asrama');
    setEditPhone(user.phone || '');
    setEditEmail(user.email || '');
    setEditIsActive(user.isActive);
    setEditNewPassword('');
  };

  const openAddUserModal = () => {
    if (!isSuperAdmin) return;
    const nextNum = users.length + 1;
    setIsAddingNewUser(true);
    setEditingUser(null);
    setEditFullName('');
    setEditUsername(`user.${String(nextNum).padStart(2, '0')}`);
    setEditNip('');
    setEditRole('admin');
    setEditJobTitle('Wali Asuh');
    setEditDorm(config.dormList?.[0] || 'Semua Asrama');
    setEditPhone('');
    setEditEmail('');
    setEditIsActive(true);
    setEditNewPassword('');
  };

  const handleSaveAdminUserModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      onShowToast('Akses Ditolak', 'Hanya Admin Utama (M ARDIAN NUGRAHA) yang dapat mengelola daftar akun.', 'error');
      return;
    }
    const cleanName = editFullName.trim();
    const cleanUsername = editUsername.trim().toLowerCase().replace(/\s+/g, '.');

    if (!cleanName || !cleanUsername) {
      onShowToast('Data Belum Lengkap', 'Nama lengkap dan username wajib diisi.', 'warning');
      return;
    }

    const duplicate = users.some(
      (u) =>
        (!editingUser || u.id !== editingUser.id) &&
        u.username.toLowerCase() === cleanUsername
    );
    if (duplicate) {
      onShowToast('Username Duplikat', `Username "${cleanUsername}" sudah digunakan.`, 'error');
      return;
    }

    const nowIso = new Date().toISOString();

    if (isAddingNewUser) {
      const rawNewPwd = editNewPassword.trim();
      if (rawNewPwd && rawNewPwd.length < 6) {
        onShowToast('Password Terlalu Pendek', 'Password akun baru minimal 6 karakter (atau kosongkan untuk sandi awal 313131).', 'warning');
        return;
      }
      const effectivePwd = rawNewPwd || INITIAL_SETUP_PASSWORD;
      const passwordHash = await hashPassword(effectivePwd);
      const newUser: UserAccount = {
        id: `USR-${String(users.length + 1).padStart(2, '0')}`,
        username: cleanUsername,
        fullName: cleanName,
        nip: editNip.trim() || '-',
        role: editRole,
        jobTitle: editJobTitle.trim() || (editRole === 'guru' ? 'Guru Pengampu' : 'Wali Asuh'),
        assignedDorm: editDorm,
        phone: editPhone.trim() || undefined,
        email: editEmail.trim() || undefined,
        passwordHash,
        mustChangePassword: !rawNewPwd,
        isActive: editIsActive,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      onUpdateUsers([...users, newUser]);
      onShowToast(
        'Akun Baru Ditambahkan',
        `${newUser.fullName} tersimpan ke database JSON${!rawNewPwd ? ` dengan sandi awal ${INITIAL_SETUP_PASSWORD}` : ''}.`,
        'success'
      );
      setIsAddingNewUser(false);
      return;
    }

    if (!editingUser) return;

    if (editNewPassword.trim() && editNewPassword.trim().length < 6) {
      onShowToast('Password Terlalu Pendek', 'Password baru minimal 6 karakter.', 'warning');
      return;
    }

    const nextHash = editNewPassword.trim()
      ? await hashPassword(editNewPassword.trim())
      : editingUser.passwordHash;

    const updated: UserAccount = {
      ...editingUser,
      fullName: cleanName,
      username: cleanUsername,
      nip: editNip.trim() || '-',
      role: editingUser.id === currentUser.id ? editingUser.role : editRole,
      jobTitle: editJobTitle.trim() || editingUser.jobTitle,
      assignedDorm: editDorm,
      phone: editPhone.trim() || undefined,
      email: editEmail.trim() || undefined,
      isActive: editingUser.id === currentUser.id ? true : editIsActive,
      passwordHash: nextHash,
      mustChangePassword: editNewPassword.trim() ? false : editingUser.mustChangePassword,
      updatedAt: nowIso
    };

    const nextUsers = users.map((u) => (u.id === updated.id ? updated : u));
    onUpdateUsers(nextUsers, updated.id === currentUser.id ? updated : undefined);
    onShowToast(
      'Akun Diperbarui',
      `${updated.fullName} berhasil disimpan ke database JSON${editNewPassword.trim() ? ' (termasuk password baru)' : ''}.`,
      'success'
    );
    setEditingUser(null);
  };

  const handleResetSinglePasswordToDefault = async (target: UserAccount) => {
    if (!isSuperAdmin) return;
    const confirmed = await onAskConfirm(
      'Reset ke Password Awal?',
      `Reset kata sandi akun "${target.fullName}" (@${target.username}) kembali ke kata sandi awal standar (${INITIAL_SETUP_PASSWORD})?`
    );
    if (!confirmed) return;

    const resetUser = await resetSingleUserToDefaultPassword(target);
    const nextUsers = users.map((u) => (u.id === target.id ? resetUser : u));
    onUpdateUsers(nextUsers, target.id === currentUser.id ? resetUser : undefined);
    onShowToast(
      'Password Direset ke 313131',
      `Akun ${target.fullName} kini memakai sandi awal ${INITIAL_SETUP_PASSWORD} dan ditandai wajib ganti sandi.`,
      'success'
    );
  };

  const handleResetAllPasswordsToDefault = async () => {
    if (!isSuperAdmin) return;
    const confirmed = await onAskConfirm(
      `Reset Seluruh ${users.length} Akun ke ${INITIAL_SETUP_PASSWORD}?`,
      `Semua ${users.length} akun akan diset ulang kata sandinya menjadi ${INITIAL_SETUP_PASSWORD} (terenkripsi SHA-256 baru di JSON). Lanjutkan?`
    );
    if (!confirmed) return;

    const resetList = await resetAllUsersToDefaultPassword(users);
    const updatedMe = resetList.find((u) => u.id === currentUser.id);
    onUpdateUsers(resetList, updatedMe);
    onShowToast(
      'Seluruh Sandi Direset',
      `Seluruh ${resetList.length} akun kini memakai sandi awal ${INITIAL_SETUP_PASSWORD} sebelum diubah masing-masing pengguna.`,
      'warning'
    );
  };

  const handleDownloadJson = () => {
    if (!isSuperAdmin) return;
    const fileName = downloadUserAccountsJSON(users);
    onShowToast(
      'Database User JSON Diunduh',
      `${users.length} akun tersimpan ke file ${fileName} (password ter-hash aman).`,
      'success'
    );
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!isSuperAdmin || !file) return;

    try {
      const text = await file.text();
      const parsed = parseImportedUserAccountsJSON(text);
      if (!parsed.success || !parsed.users) {
        onShowToast('Import JSON Gagal', parsed.error || 'Format JSON tidak valid.', 'error');
        return;
      }

      const confirmed = await onAskConfirm(
        'Terapkan Database User JSON?',
        `Memuat ${parsed.users.length} akun dari "${file.name}" dan menyimpannya sebagai database user aktif.`
      );
      if (!confirmed) return;

      const updatedCurrent = parsed.users.find((u) => u.id === currentUser.id);
      onUpdateUsers(parsed.users, updatedCurrent);
      onShowToast(
        'Database User Diperbarui',
        `${parsed.users.length} akun berhasil dimuat dari file JSON.`,
        'success'
      );
    } catch {
      onShowToast('Gagal Membaca File', 'File JSON tidak dapat dibaca.', 'error');
    }
  };

  const jsonPreviewText = useMemo(() => {
    if (!showJsonPreview) return '';
    return JSON.stringify(buildUserAccountsJSONDatabase(users), null, 2);
  }, [showJsonPreview, users]);

  const activeCount = users.filter((u) => u.isActive).length;
  const customizedPwdCount = users.filter((u) => !u.mustChangePassword).length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Sub-tab Switcher */}
      <div className="bg-white dark:bg-[#19191E] p-2.5 rounded-2xl border border-[#ECECF0] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveSubTab('profile')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeSubTab === 'profile'
                ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                : 'bg-[#F4F4F6] text-zinc-600 hover:text-[#111111] dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profil &amp; Pengaturan Saya</span>
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setActiveSubTab('directory')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeSubTab === 'directory'
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                  : 'bg-[#F4F4F6] text-zinc-600 hover:text-[#111111] dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Profil Manajemen ({users.length} Akun &amp; JSON)</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 px-2">
          <FileJson className="w-4 h-4 text-[#65A30D] dark:text-lime-400" />
          <span className="font-mono text-[11px]">sr_user_accounts_json</span>
        </div>
      </div>

      {/* First-login Password Reminder */}
      {currentUser.mustChangePassword && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/12 border border-amber-200 dark:border-amber-500/30 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">Password Awal Standar ({INITIAL_SETUP_PASSWORD}) Masih Aktif</p>
            <p className="mt-0.5 text-amber-800/90 dark:text-amber-200/80">
              Demi keamanan akun <strong>{currentUser.fullName}</strong>, segera ubah kata sandi awal Anda pada panel <strong>Ubah Kata Sandi</strong> di bawah ini agar akun tidak bisa diakses pihak lain.
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: OWN PROFILE & PASSWORD */}
      {activeSubTab === 'profile' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Profile Editor */}
          <form
            onSubmit={handleSaveMyProfile}
            className="lg:col-span-7 bg-white dark:bg-[#19191E] rounded-[22px] border border-[#ECECF0] dark:border-white/10 p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#F1F1F4] dark:border-white/8 pb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-14 h-14 rounded-2xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] font-bold text-base flex items-center justify-center overflow-hidden border border-[#ECECF0] dark:border-white/15">
                    {myPhoto ? (
                      <img src={myPhoto} alt={myFullName} className="w-full h-full object-cover" />
                    ) : (
                      <span>{getUserInitials(myFullName)}</span>
                    )}
                  </div>
                  <label
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-[#23232A] border border-[#E4E4E7] dark:border-white/15 flex items-center justify-center text-zinc-600 dark:text-zinc-200 hover:bg-[#F4F4F6] cursor-pointer shadow-xs"
                    title="Ganti foto profil"
                  >
                    <Camera className="w-3 h-3" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#111111] dark:text-white truncate">
                    {currentUser.fullName}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {currentUser.id} · @{currentUser.username} ·{' '}
                    {currentUser.role === 'admin' ? 'Admin / Wali Asuh' : 'Guru Pengampu / BK'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={myFullName}
                  onChange={(e) => setMyFullName(e.target.value)}
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Username Login
                </label>
                <input
                  type="text"
                  required
                  value={myUsername}
                  onChange={(e) => setMyUsername(e.target.value)}
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm font-mono text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  NIP / ID Pegawai
                </label>
                <input
                  type="text"
                  value={myNip}
                  onChange={(e) => setMyNip(e.target.value)}
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm font-mono text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Jabatan / Peran Tugas
                </label>
                <input
                  type="text"
                  value={myJobTitle}
                  onChange={(e) => setMyJobTitle(e.target.value)}
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Unit Asrama Binaan
                </label>
                <select
                  value={myDorm}
                  onChange={(e) => setMyDorm(e.target.value)}
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                >
                  {dormOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  No. WhatsApp / Telepon
                </label>
                <input
                  type="text"
                  value={myPhone}
                  onChange={(e) => setMyPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Email Instansi (Opsional)
                </label>
                <input
                  type="email"
                  value={myEmail}
                  onChange={(e) => setMyEmail(e.target.value)}
                  placeholder="nama@sekolahrakyat31.id"
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Identitas ini (Nama, NIP, Jabatan &amp; Asrama) otomatis digunakan di Surat Resmi, Pelapor Kasus/Pelanggaran, Surat Izin, Konseling, UKS, Inspeksi Asrama, Kemensos &amp; Aktivitas Harian.
              </p>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Profil ke JSON</span>
              </button>
            </div>
          </form>

          {/* Right: Change Password Card */}
          <form
            onSubmit={handleChangeMyPassword}
            className="lg:col-span-5 bg-white dark:bg-[#19191E] rounded-[22px] border border-[#ECECF0] dark:border-white/10 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#F1F1F4] dark:border-white/8 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.06] border border-[#ECECF0] dark:border-white/10 flex items-center justify-center text-[#111111] dark:text-white">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#111111] dark:text-white">
                    Ubah Kata Sandi
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Disimpan terenkripsi (SHA-256 + Salt) di JSON
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPwdFields((prev) => !prev)}
                className="p-2 rounded-lg text-zinc-400 hover:text-[#111111] dark:hover:text-white hover:bg-[#F4F4F6] dark:hover:bg-white/10 cursor-pointer"
                title={showPwdFields ? 'Sembunyikan sandi' : 'Lihat sandi'}
              >
                {showPwdFields ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Kata Sandi Saat Ini
                </label>
                <input
                  type={showPwdFields ? 'text' : 'password'}
                  required
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  placeholder="Masukkan kata sandi lama"
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Kata Sandi Baru (Min. 6 Karakter)
                </label>
                <input
                  type={showPwdFields ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="Buat kata sandi baru"
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type={showPwdFields ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/40"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isChangingPwd}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{isChangingPwd ? 'Memproses...' : 'Perbarui Kata Sandi'}</span>
            </button>
          </form>
        </div>
      ) : isSuperAdmin ? (
        /* TAB 2: ADMIN 18-USER DIRECTORY & JSON DATABASE (M ARDIAN NUGRAHA ONLY) */
        <div className="space-y-5">
          {/* Top Metrics + JSON Export/Import Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 grid grid-cols-3 gap-3">
              <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Total Akun</p>
                <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-white mt-1">
                  {users.length}
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">{activeCount} aktif</p>
              </div>
              <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Wali Asuh / Admin</p>
                <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-white mt-1">
                  {users.filter((u) => u.role === 'admin').length}
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  {users.filter((u) => u.role === 'guru').length} Guru / BK
                </p>
              </div>
              <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Password Privat</p>
                <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-white mt-1">
                  {customizedPwdCount}/{users.length}
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">Sudah diganti</p>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#111111] dark:text-white">
                  Database Akun JSON (SHA-256)
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Simpan, unduh, atau pulihkan seluruh 18 akun beserta profil dan hash sandinya.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => jsonUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/12 border border-[#E4E4E7] dark:border-white/12 text-[#111111] dark:text-white text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON</span>
                </button>
                <input
                  ref={jsonUploadRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJsonFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => setShowJsonPreview((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.06] hover:bg-[#EAEAEF] dark:hover:bg-white/12 text-zinc-700 dark:text-zinc-200 text-xs font-semibold cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{showJsonPreview ? 'Tutup JSON' : 'Lihat JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAllPasswordsToDefault}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-semibold cursor-pointer"
                  title={`Reset kata sandi semua akun kembali ke ${INITIAL_SETUP_PASSWORD}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Semua ({INITIAL_SETUP_PASSWORD})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Optional JSON Database Viewer */}
          {showJsonPreview && (
            <div className="bg-[#141417] text-zinc-200 rounded-2xl border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-lime-400">
                  sr_user_accounts_json ({users.length} users · SHA-256-SALTED)
                </span>
                <button
                  type="button"
                  onClick={() => setShowJsonPreview(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <pre className="text-[11px] font-mono overflow-auto max-h-64 leading-relaxed text-zinc-300">
                {jsonPreviewText}
              </pre>
            </div>
          )}

          {/* Filter & Add User Row */}
          <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, username, jabatan, asrama..."
                  className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#EAEAEF] dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#111111] dark:focus:border-white/30"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {(['all', 'admin', 'guru'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      roleFilter === r
                        ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                        : 'bg-[#F4F4F6] text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300'
                    }`}
                  >
                    {r === 'all' ? 'Semua' : r === 'admin' ? 'Wali Asuh / Admin' : 'Guru / BK'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={openAddUserModal}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah User</span>
            </button>
          </div>

          {/* 18-User Table */}
          <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#F7F7F9] dark:bg-white/[0.04] text-[11px] text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFF2] dark:border-white/8">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Akun &amp; Nama</th>
                    <th className="py-3 px-4 font-semibold">Username</th>
                    <th className="py-3 px-4 font-semibold">Peran &amp; Jabatan</th>
                    <th className="py-3 px-4 font-semibold">Unit Asrama</th>
                    <th className="py-3 px-4 font-semibold">Status &amp; Sandi</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F1F4] dark:divide-white/8">
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === currentUser.id;
                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-[#FAFAFC] dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-[11px] font-bold flex items-center justify-center overflow-hidden shrink-0">
                              {u.photo ? (
                                <img src={u.photo} alt={u.fullName} className="w-full h-full object-cover" />
                              ) : (
                                getUserInitials(u.fullName)
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#111111] dark:text-white truncate">
                                {u.fullName}{' '}
                                {isSelf && (
                                  <span className="text-[10px] font-bold text-[#4D7C0F] dark:text-lime-400">
                                    (Anda)
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-zinc-400 font-mono">
                                {u.id} · NIP {u.nip || '-'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-zinc-700 dark:text-zinc-300">
                          @{u.username}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            {u.role === 'admin' ? (
                              <ShieldCheck className="w-3.5 h-3.5 text-[#111111] dark:text-white shrink-0" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            )}
                            <span className="font-medium text-[#111111] dark:text-zinc-200">
                              {u.jobTitle}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-zinc-600 dark:text-zinc-300">
                          {u.assignedDorm}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                u.isActive
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                              }`}
                            >
                              {u.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                            {u.mustChangePassword ? (
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                Sandi Awal
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-[#F4F4F6] text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Privat
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => handleResetSinglePasswordToDefault(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 text-[11px] font-semibold transition-colors cursor-pointer"
                              title={`Reset sandi ${u.fullName} ke ${INITIAL_SETUP_PASSWORD}`}
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{INITIAL_SETUP_PASSWORD}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditUserModal(u)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F4F6] hover:bg-[#EAEAEF] dark:bg-white/[0.08] dark:hover:bg-white/15 text-[#111111] dark:text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit / Sandi</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* Admin Edit / Create User Modal (Super Admin Only) */}
      {isSuperAdmin && (editingUser || isAddingNewUser) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => {
            setEditingUser(null);
            setIsAddingNewUser(false);
          }}
        >
          <form
            onSubmit={handleSaveAdminUserModal}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#19191E] text-[#111111] dark:text-white w-full max-w-lg rounded-[24px] border border-[#ECECF0] dark:border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#F1F1F4] dark:border-white/8 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  {isAddingNewUser ? 'Tambah Akun User Baru' : `Edit Akun: ${editingUser?.fullName}`}
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Perubahan langsung disimpan ke database JSON terenkripsi
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null);
                  setIsAddingNewUser(false);
                }}
                className="w-8 h-8 rounded-full border border-[#ECECF0] dark:border-white/10 flex items-center justify-center text-zinc-500 hover:text-[#111111] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Username Login
                  </label>
                  <input
                    type="text"
                    required
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs font-mono text-[#111111] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    NIP / ID Pegawai
                  </label>
                  <input
                    type="text"
                    value={editNip}
                    onChange={(e) => setEditNip(e.target.value)}
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs font-mono text-[#111111] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Hak Akses (Role)
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserAccountRole)}
                    disabled={editingUser?.id === currentUser.id}
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-white disabled:opacity-60"
                  >
                    <option value="admin">Admin / Wali Asuh (Akses Penuh)</option>
                    <option value="guru">Guru Pengampu / BK (Terbatas)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    value={editJobTitle}
                    onChange={(e) => setEditJobTitle(e.target.value)}
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Unit Asrama
                  </label>
                  <select
                    value={editDorm}
                    onChange={(e) => setEditDorm(e.target.value)}
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-white"
                  >
                    {dormOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    No. HP / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    {isAddingNewUser
                      ? `Password Akun Baru (Opsional — kosongkan untuk sandi awal ${INITIAL_SETUP_PASSWORD})`
                      : 'Reset / Ubah Password (Kosongkan jika tidak diubah)'}
                  </label>
                  <input
                    type="password"
                    minLength={editNewPassword.trim() ? 6 : undefined}
                    value={editNewPassword}
                    onChange={(e) => setEditNewPassword(e.target.value)}
                    placeholder={
                      isAddingNewUser
                        ? `Kosongkan = ${INITIAL_SETUP_PASSWORD}, atau isi min. 6 karakter...`
                        : 'Isi jika ingin mengganti password akun ini...'
                    }
                    className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#E4E4E7] dark:border-white/12 rounded-xl px-3 py-2 text-xs text-[#111111] dark:text-white"
                  />
                </div>

                {!isAddingNewUser && editingUser?.id !== currentUser.id && (
                  <div className="sm:col-span-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editIsActive}
                        onChange={(e) => setEditIsActive(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#111111]"
                      />
                      <span>Akun aktif dan diizinkan login</span>
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#F1F1F4] dark:border-white/8 bg-[#FAFAFC] dark:bg-white/[0.02] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null);
                  setIsAddingNewUser(false);
                }}
                className="px-4 py-2 rounded-xl bg-white dark:bg-white/[0.08] border border-[#E4E4E7] dark:border-white/12 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:text-[#111111] text-white text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan ke JSON</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
