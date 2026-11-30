import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  HardDrive,
  CloudUpload,
  FolderSearch,
  Download,
  Trash2,
  RefreshCw,
  LogOut,
  CheckCircle2,
  FileJson,
  ExternalLink
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  initGoogleDriveAuth,
  googleDriveSignIn,
  googleDriveLogout,
  getDriveAccessToken,
  getCurrentGoogleUser,
  listDriveDatabaseJsonFiles,
  saveFullDatabaseToGoogleDrive,
  downloadAndRestoreFromGoogleDrive,
  deleteDriveJsonFile,
  openGoogleDriveJsonPicker,
  DriveJsonFileMeta,
  DRIVE_MASTER_JSON_FILENAME
} from '../services/googleDriveJsonService';
import {
  exportFullDatabaseJSON,
  downloadDatabaseJSONFile
} from '../services/storage';

interface GoogleDriveSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDatabaseRestored: () => void;
  onShowToast: (
    title: string,
    message: string,
    type?: 'success' | 'warning' | 'error' | 'info'
  ) => void;
  onAskConfirm: (title: string, message: string) => Promise<boolean>;
}

export const GoogleDriveSyncModal: React.FC<GoogleDriveSyncModalProps> = ({
  isOpen,
  onClose,
  onDatabaseRestored,
  onShowToast,
  onAskConfirm
}) => {
  const [needsAuth, setNeedsAuth] = useState<boolean>(!getDriveAccessToken());
  const [googleUser, setGoogleUser] = useState<User | null>(getCurrentGoogleUser());
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(false);
  const [isSavingToDrive, setIsSavingToDrive] = useState<boolean>(false);
  const [isRestoringId, setIsRestoringId] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveJsonFileMeta[]>([]);
  const [lastSavedDriveMeta, setLastSavedDriveMeta] = useState<DriveJsonFileMeta | null>(null);

  const fetchFiles = useCallback(async () => {
    if (!getDriveAccessToken()) {
      setNeedsAuth(true);
      return;
    }
    setIsLoadingFiles(true);
    try {
      const files = await listDriveDatabaseJsonFiles();
      setDriveFiles(files);
      const master = files.find((f) => f.name === DRIVE_MASTER_JSON_FILENAME);
      if (master) setLastSavedDriveMeta(master);
    } catch (err: any) {
      if (err?.message === 'NO_ACCESS_TOKEN') {
        setNeedsAuth(true);
      } else {
        onShowToast('Gagal Memuat File Drive', String(err?.message || err), 'error');
      }
    } finally {
      setIsLoadingFiles(false);
    }
  }, [onShowToast]);

  useEffect(() => {
    const unsub = initGoogleDriveAuth(
      (user) => {
        setGoogleUser(user);
        setNeedsAuth(false);
      },
      () => {
        setGoogleUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (isOpen && getDriveAccessToken()) {
      setNeedsAuth(false);
      setGoogleUser(getCurrentGoogleUser());
      fetchFiles();
    }
  }, [isOpen, fetchFiles]);

  if (!isOpen) return null;

  const snapshotSummary = exportFullDatabaseJSON();

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleDriveSignIn();
      if (res) {
        setGoogleUser(res.user);
        setNeedsAuth(false);
        onShowToast(
          'Google Drive Terhubung',
          `Berhasil masuk sebagai ${res.user.displayName || res.user.email}.`,
          'success'
        );
        await fetchFiles();
      }
    } catch (err: any) {
      onShowToast(
        'Login Google Dibatalkan',
        err?.message || 'Gagal menghubungkan akun Google Drive.',
        'warning'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await googleDriveLogout();
    setGoogleUser(null);
    setNeedsAuth(true);
    setDriveFiles([]);
    onShowToast('Akun Terputus', 'Sesi Google Drive telah diputuskan.', 'info');
  };

  const handleSaveMasterToDrive = async (asNewDatedSnapshot = false) => {
    if (!getDriveAccessToken()) {
      setNeedsAuth(true);
      return;
    }

    const existingMaster = driveFiles.find(
      (f) => f.name === DRIVE_MASTER_JSON_FILENAME
    );

    if (!asNewDatedSnapshot && existingMaster) {
      const confirmed = await onAskConfirm(
        'Perbarui File JSON di Google Drive?',
        `Apakah Anda ingin memperbarui isi file "${DRIVE_MASTER_JSON_FILENAME}" di Google Drive dengan seluruh data terbaru (${snapshotSummary.students.length} siswa, ${snapshotSummary.violations.length} pelanggaran, ${snapshotSummary.prayerAttendance.length} absensi, ${snapshotSummary.shiftHandoverReports?.length || 0} laporan shift, dan 18 akun)?`
      );
      if (!confirmed) return;
    }

    setIsSavingToDrive(true);
    try {
      const dateTag = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const customName = asNewDatedSnapshot
        ? `Database_Sekolah_Rakyat_${dateTag}.json`
        : undefined;

      const saved = await saveFullDatabaseToGoogleDrive({
        existingFileId: asNewDatedSnapshot ? undefined : existingMaster?.id,
        customFileName: customName
      });

      setLastSavedDriveMeta(saved);
      onShowToast(
        'Tersimpan di Google Drive',
        `Seluruh database JSON berhasil disimpan ke "${saved.name}".`,
        'success'
      );
      await fetchFiles();
    } catch (err: any) {
      if (err?.message === 'NO_ACCESS_TOKEN') {
        setNeedsAuth(true);
      } else {
        onShowToast('Gagal Menyimpan ke Drive', String(err?.message || err), 'error');
      }
    } finally {
      setIsSavingToDrive(false);
    }
  };

  const handleRestoreFile = async (fileId: string, fileName: string) => {
    const confirmed = await onAskConfirm(
      'Pulihkan Database dari Google Drive?',
      `Apakah Anda yakin ingin memuat dan menimpa seluruh data aplikasi dari file "${fileName}" di Google Drive?`
    );
    if (!confirmed) return;

    setIsRestoringId(fileId);
    try {
      const res = await downloadAndRestoreFromGoogleDrive(fileId);
      if (res.success) {
        onDatabaseRestored();
        onShowToast('Database Dipulihkan', res.message, 'success');
      } else {
        onShowToast('Gagal Memulihkan JSON', res.message, 'error');
      }
    } catch (err: any) {
      if (err?.message === 'NO_ACCESS_TOKEN') {
        setNeedsAuth(true);
      } else {
        onShowToast('Gagal Mengunduh dari Drive', String(err?.message || err), 'error');
      }
    } finally {
      setIsRestoringId(null);
    }
  };

  const handleDeleteFile = async (file: DriveJsonFileMeta) => {
    const confirmed = await onAskConfirm(
      'Hapus File JSON dari Google Drive?',
      `Apakah Anda yakin ingin menghapus file "${file.name}" secara permanen dari Google Drive Anda? Tindakan ini tidak dapat dibatalkan.`
    );
    if (!confirmed) return;

    try {
      await deleteDriveJsonFile(file.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== file.id));
      onShowToast('File Dihapus', `"${file.name}" telah dihapus dari Google Drive.`, 'info');
    } catch (err: any) {
      if (err?.message === 'NO_ACCESS_TOKEN') {
        setNeedsAuth(true);
      } else {
        onShowToast('Gagal Menghapus File', String(err?.message || err), 'error');
      }
    }
  };

  const handleOpenPicker = async () => {
    if (!getDriveAccessToken()) {
      setNeedsAuth(true);
      return;
    }
    try {
      await openGoogleDriveJsonPicker(async (picked) => {
        await handleRestoreFile(picked.id, picked.name);
      });
    } catch (err: any) {
      if (err?.message === 'NO_ACCESS_TOKEN') {
        setNeedsAuth(true);
      } else {
        onShowToast('Google Picker Gagal Dibuka', String(err?.message || err), 'error');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-[#110809]/95 text-white border border-red-500/30 shadow-[0_24px_64px_rgba(220,38,38,0.22)] overflow-hidden my-auto">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-red-500/20 flex items-center justify-between gap-3 bg-gradient-to-r from-red-950/60 via-[#15090B] to-black">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Penyimpanan Database JSON Google Drive
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                Simpan &amp; pulihkan seluruh data Sekolah Rakyat melalui file JSON di Google Drive
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal Google Drive"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Summary of Full JSON Payload */}
          <div className="rounded-xl bg-white/[0.03] border border-red-500/20 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-red-300 flex items-center gap-1.5">
                <FileJson className="w-4 h-4 text-red-400" />
                <span>Cakupan Seluruh Data JSON Aktif</span>
              </span>
              <button
                type="button"
                onClick={downloadDatabaseJSONFile}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh File JSON Lokal</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
              <div className="px-3 py-2 rounded-lg bg-black/50 border border-white/8">
                <span className="text-zinc-400 block text-[11px]">Data Siswa</span>
                <span className="font-bold text-white text-sm">{snapshotSummary.students.length}</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-black/50 border border-white/8">
                <span className="text-zinc-400 block text-[11px]">Absensi &amp; Sholat</span>
                <span className="font-bold text-white text-sm">{snapshotSummary.prayerAttendance.length}</span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-black/50 border border-white/8">
                <span className="text-zinc-400 block text-[11px]">Pelanggaran &amp; BK</span>
                <span className="font-bold text-white text-sm">
                  {snapshotSummary.violations.length + snapshotSummary.counseling.length}
                </span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-black/50 border border-white/8">
                <span className="text-zinc-400 block text-[11px]">Shift &amp; 18 Akun</span>
                <span className="font-bold text-white text-sm">
                  {(snapshotSummary.shiftHandoverReports?.length || 0) +
                    (snapshotSummary.userAccounts?.length || 18)}
                </span>
              </div>
            </div>
          </div>

          {/* Auth Check: Official Sign in with Google button if not authenticated */}
          {needsAuth ? (
            <div className="rounded-2xl bg-gradient-to-b from-red-950/35 to-black/70 border border-red-500/25 p-5 sm:p-6 text-center space-y-4">
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Hubungkan Akun Google Drive Anda
                </h3>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Masuk dengan akun Google untuk menyimpan cadangan JSON seluruh data ke Google Drive atau memilih file JSON melalui Google Picker.
                </p>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isLoggingIn}
                  className="gsi-material-button inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white hover:bg-zinc-100 text-[#1f1f1f] font-medium text-sm shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  <div className="gsi-material-button-state" />
                  <div className="gsi-material-button-content-wrapper flex items-center gap-3">
                    <div className="gsi-material-button-icon w-5 h-5 shrink-0">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-5 h-5 block"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents font-semibold">
                      {isLoggingIn ? 'Menghubungkan...' : 'Sign in with Google'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Connected User Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {googleUser?.displayName || 'Akun Google Terhubung'}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {googleUser?.email || 'Google Drive siap digunakan'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 hover:text-white bg-white/5 hover:bg-red-500/20 border border-white/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Ganti Akun</span>
                </button>
              </div>

              {/* Primary Drive Actions: Save JSON + Google Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSaveMasterToDrive(false)}
                  disabled={isSavingToDrive}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white shadow-lg shadow-red-950/50 transition-all cursor-pointer disabled:opacity-60"
                >
                  <CloudUpload className={`w-4 h-4 ${isSavingToDrive ? 'animate-bounce' : ''}`} />
                  <span>{isSavingToDrive ? 'Menyimpan...' : 'Simpan Master JSON'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveMasterToDrive(true)}
                  disabled={isSavingToDrive}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/15 border border-red-500/30 text-white transition-colors cursor-pointer disabled:opacity-60"
                >
                  <FileJson className="w-4 h-4 text-red-400" />
                  <span>Simpan Snapshot Baru</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenPicker}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/15 border border-white/15 text-white transition-colors cursor-pointer"
                >
                  <FolderSearch className="w-4 h-4 text-red-400" />
                  <span>Pilih via Google Picker</span>
                </button>
              </div>

              {lastSavedDriveMeta && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
                  <span>
                    File utama: <strong>{lastSavedDriveMeta.name}</strong>
                  </span>
                  {lastSavedDriveMeta.webViewLink && (
                    <a
                      href={lastSavedDriveMeta.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:underline"
                    >
                      <span>Buka di Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Saved JSON Files List in Google Drive */}
              <div className="rounded-xl bg-black/40 border border-white/10 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200">
                    File Database JSON di Google Drive ({driveFiles.length})
                  </span>
                  <button
                    type="button"
                    onClick={fetchFiles}
                    disabled={isLoadingFiles}
                    className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                    <span>Segarkan</span>
                  </button>
                </div>

                {driveFiles.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-400">
                    {isLoadingFiles
                      ? 'Memuat daftar file JSON dari Google Drive...'
                      : 'Belum ada file JSON yang disimpan ke Google Drive dari aplikasi ini.'}
                  </div>
                ) : (
                  <div className="divide-y divide-white/8 max-h-56 overflow-y-auto">
                    {driveFiles.map((file) => (
                      <div
                        key={file.id}
                        className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white/[0.03]"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-zinc-400 tabular-nums">
                            {file.modifiedTime
                              ? new Date(file.modifiedTime).toLocaleString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : 'Tersimpan di Drive'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRestoreFile(file.id, file.name)}
                            disabled={isRestoringId === file.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600/25 hover:bg-red-600/40 border border-red-500/35 text-red-200 transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {isRestoringId === file.id ? 'Memuat...' : 'Pulihkan'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteFile(file)}
                            aria-label="Hapus file dari Drive"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
