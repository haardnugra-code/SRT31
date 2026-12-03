import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Student,
  Violation,
  Counseling,
  CounselingStatus,
  Leave,
  DailyJournal,
  ReportCardData,
  AppConfig,
  MedicalRecord,
  PrayerAttendance,
  ConnectingJournal,
  MenstruationRecord,
  MeetingMinute,
  SpecialChronologyCase,
  DormInspection,
  DormAsset,
  PsychologicalAssessment,
  AssessmentResult,
  OfficialLetter,
  KemensosLogRecord,
  StudentDatabaseLog,
  StudentDbLogAction,
  UserAccount
} from './types';
import {
  loadAppConfig,
  saveAppConfig,
  loadStudents,
  saveStudents,
  loadViolations,
  saveViolations,
  loadCounseling,
  saveCounseling,
  loadLeaves,
  saveLeaves,
  loadDailyJournals,
  saveDailyJournals,
  loadConnectingJournals,
  saveConnectingJournals,
  loadMeetingMinutes,
  saveMeetingMinutes,
  saveOfficialLetters,
  loadReports,
  saveReports,
  loadMedicalRecords,
  saveMedicalRecords,
  loadPrayerAttendance,
  savePrayerAttendance,
  loadMenstruationRecords,
  saveMenstruationRecords,
  loadKemensosLogRecords,
  saveKemensosLogRecords,
  loadSpecialChronologyCases,
  saveSpecialChronologyCases,
  loadDormInspections,
  saveDormInspections,
  loadDormAssets,
  saveDormAssets,
  loadPsychologicalAssessments,
  savePsychologicalAssessments,
  loadAssessmentResults,
  saveAssessmentResults,
  loadLastSyncTime,
  saveLastSyncTime,
  loadLastPushTime,
  saveLastPushTime,
  loadLastIntegrityReport,
  saveLastIntegrityReport,
  purgeAllDummyData,
  autoSaveJSONSnapshot,
  pushPendingSyncQueue,
  clearPendingSyncQueue,
  loadStudentDatabaseLogs,
  saveStudentDatabaseLogs,
  clearStudentDatabaseLogs,
  loadLastStudentDbSaveTime,
  saveLastStudentDbSaveTime
} from './services/storage';
import { reconcileAndSanitizeShadowData, ShadowDataAuditStats } from './utils/dataSanitizer';
import { verifyDataIntegrity, DataIntegrityReport, PreviousCountsSnapshot } from './utils/integrityVerifier';

import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ToastContainer, ToastMessage } from './components/Toast';
import { ConfirmModal } from './components/ConfirmModal';
import { LoginModal } from './components/LoginModal';
import { DataIntegrityModal } from './components/DataIntegrityModal';

import { DashboardTab } from './components/DashboardTab';
import { StudentProfileTab } from './components/StudentProfileTab';
import { PrayerAttendanceTab } from './components/PrayerAttendanceTab';
import { ChecklistTab } from './components/ChecklistTab';
import { StudentsTab } from './components/StudentsTab';
import { DisciplineAndCounselingTab } from './components/DisciplineAndCounselingTab';
import { LeavesTab } from './components/LeavesTab';
import { MedicalTab } from './components/MedicalTab';
import { ConnectingJournalTab } from './components/ConnectingJournalTab';
import { MenstruationTrackingTab } from './components/MenstruationTrackingTab';
import { ReportAndRecapTab } from './components/ReportAndRecapTab';
import { SettingsTab } from './components/SettingsTab';
import { MeetingMinutesTab } from './components/MeetingMinutesTab';
import { SpecialChronologyTab } from './components/SpecialChronologyTab';
import { DormInspectionTab } from './components/DormInspectionTab';
import { DormAssetTab } from './components/DormAssetTab';
import { LiveMonitorTab } from './components/LiveMonitorTab';
import { PsychologicalAssessmentTab } from './components/PsychologicalAssessmentTab';
import { StudentAssessmentPortalModal } from './components/StudentAssessmentPortalModal';
import { LetterGeneratorTab } from './components/LetterGeneratorTab';
import { KemensosLoggingTab } from './components/KemensosLoggingTab';
import { UserAccountsTab } from './components/UserAccountsTab';
import {
  formatUserNip,
  isSuperAdminUser,
  loadUserAccountsSync,
  saveUserAccountsJSONDatabase
} from './services/userAccounts';
import { GoogleDriveSyncModal } from './components/GoogleDriveSyncModal';
import { AppTutorialVideoModal } from './components/AppTutorialVideoModal';
import { CienaProposalModal } from './components/CienaProposalModal';
import {
  getDriveAccessToken,
  saveFullDatabaseToGoogleDrive
} from './services/googleDriveJsonService';
import { initAndroidLifecycle } from './utils/androidBridge';

export default function App() {
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>(loadUserAccountsSync);

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    const savedId = sessionStorage.getItem('sr_current_user_id');
    if (!savedId) return null;
    const accounts = loadUserAccountsSync();
    return accounts.find((u) => u.id === savedId && u.isActive) || null;
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    const savedId = sessionStorage.getItem('sr_current_user_id');
    if (!savedId) return false;
    const accounts = loadUserAccountsSync();
    return accounts.some((u) => u.id === savedId && u.isActive);
  });

  const [userRole, setUserRole] = useState<'admin' | 'guru'>(() => {
    const savedId = sessionStorage.getItem('sr_current_user_id');
    if (savedId) {
      const accounts = loadUserAccountsSync();
      const found = accounts.find((u) => u.id === savedId && u.isActive);
      if (found) return found.role;
    }
    return (sessionStorage.getItem('sr_user_role') as 'admin' | 'guru') || 'admin';
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [userAccountsSubTab, setUserAccountsSubTab] = useState<'profile' | 'directory'>('profile');
  const [profileStudentId, setProfileStudentId] = useState<string>('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isCollapsedDesktop, setIsCollapsedDesktop] = useState<boolean>(true);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState<boolean>(false);
  const [isTutorialVideoOpen, setIsTutorialVideoOpen] = useState<boolean>(false);
  const [isCienaProposalOpen, setIsCienaProposalOpen] = useState<boolean>(false);
  const [glassTheme, setGlassTheme] = useState<'frost-white' | 'glass-black'>(() => {
    try {
      const saved = localStorage.getItem('sr_ui_glass_theme_v3');
      return saved === 'glass-black' ? 'glass-black' : 'frost-white';
    } catch {
      return 'frost-white';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sr_ui_glass_theme_v3', glassTheme);
    } catch {
      // Ignore storage errors
    }
    const isDark = glassTheme === 'glass-black';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.glassTheme = glassTheme;
  }, [glassTheme]);

  const handleToggleGlassTheme = useCallback(() => {
    setGlassTheme((prev) => (prev === 'glass-black' ? 'frost-white' : 'glass-black'));
  }, []);

  const isSuperAdmin = useMemo(() => isSuperAdminUser(currentUser), [currentUser]);

  // Entities state
  const [config, setConfig] = useState<AppConfig>(loadAppConfig);
  const [printBranch, setPrintBranch] = useState<"palembang" | "oki">("palembang");
  const effectiveConfig = useMemo(() => {
    const userNip = formatUserNip(currentUser?.nip);
    const userScopedConfig: AppConfig = currentUser
      ? {
          ...config,
          defaultCaretakerName: currentUser.fullName || config.defaultCaretakerName || config.waliAsrama,
          defaultCaretakerNip: userNip || config.defaultCaretakerNip || '',
          defaultCaretakerTitle: currentUser.jobTitle || config.defaultCaretakerTitle || 'Wali Asuh'
        }
      : config;

    if (printBranch === "oki") {
      return {
        ...userScopedConfig,
        kopKanan: "SEKOLAH RAKYAT TERINTEGRASI 01 OKI\nDesa Mulyaguna, Serapek, Kecamatan Teluk Gelam\nKabupaten Ogan Komering Ilir Sumatera Selatan 30671"
      };
    }
    return userScopedConfig;
  }, [config, printBranch, currentUser]);
  const [students, setStudents] = useState<Student[]>(loadStudents);
  const [violations, setViolations] = useState<Violation[]>(loadViolations);
  const [counseling, setCounseling] = useState<Counseling[]>(loadCounseling);
  const [leaves, setLeaves] = useState<Leave[]>(loadLeaves);
  const [dailyJournals, setDailyJournals] = useState<DailyJournal[]>(loadDailyJournals);
  const [connectingJournals, setConnectingJournals] = useState<ConnectingJournal[]>(loadConnectingJournals);
  const [meetingMinutes, setMeetingMinutes] = useState<MeetingMinute[]>(loadMeetingMinutes);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>(loadMedicalRecords);
  const [prayerAttendance, setPrayerAttendance] = useState<PrayerAttendance[]>(loadPrayerAttendance);
  const prayerAttendanceRef = useRef<PrayerAttendance[]>(prayerAttendance);
  useEffect(() => {
    prayerAttendanceRef.current = prayerAttendance;
  }, [prayerAttendance]);
  const [menstruationRecords, setMenstruationRecords] = useState<MenstruationRecord[]>(loadMenstruationRecords);
  const [reports, setReports] = useState<Record<string, ReportCardData>>(loadReports);
  const [specialCases, setSpecialCases] = useState<SpecialChronologyCase[]>(loadSpecialChronologyCases);
  const [dormInspections, setDormInspections] = useState<DormInspection[]>(loadDormInspections);
  const [dormAssets, setDormAssets] = useState<DormAsset[]>(loadDormAssets);
  const [psychologicalAssessments, setPsychologicalAssessments] = useState<PsychologicalAssessment[]>(loadPsychologicalAssessments);
  const [assessmentResults, setAssessmentResults] = useState<AssessmentResult[]>(loadAssessmentResults);
  const [kemensosLogRecords, setKemensosLogRecords] = useState<KemensosLogRecord[]>(loadKemensosLogRecords);
  const [studentDbLogs, setStudentDbLogs] = useState<StudentDatabaseLog[]>(loadStudentDatabaseLogs);
  const [lastStudentDbSaveAt, setLastStudentDbSaveAt] = useState<string | null>(loadLastStudentDbSaveTime);
  const [isStudentAssessmentModalOpen, setIsStudentAssessmentModalOpen] = useState<boolean>(false);
  const [portalStudentId, setPortalStudentId] = useState<string | undefined>(undefined);

  useEffect(() => {
    return initAndroidLifecycle({
      onHardwareBack: () => {
        if (isStudentAssessmentModalOpen) {
          setIsStudentAssessmentModalOpen(false);
          setPortalStudentId(undefined);
          return true;
        }
        if (isCienaProposalOpen) {
          setIsCienaProposalOpen(false);
          return true;
        }
        if (isTutorialVideoOpen) {
          setIsTutorialVideoOpen(false);
          return true;
        }
        if (isDriveModalOpen) {
          setIsDriveModalOpen(false);
          return true;
        }
        if (isMobileSidebarOpen) {
          setIsMobileSidebarOpen(false);
          return true;
        }
        if (isLoggedIn && activeTab !== 'dashboard') {
          setActiveTab('dashboard');
          return true;
        }
        return false;
      }
    });
  }, [
    isStudentAssessmentModalOpen,
    isCienaProposalOpen,
    isTutorialVideoOpen,
    isDriveModalOpen,
    isMobileSidebarOpen,
    isLoggedIn,
    activeTab
  ]);

  const appendStudentDbLog = useCallback(
    (entry: {
      action: StudentDbLogAction;
      title: string;
      details: string;
      studentCount: number;
      format?: 'XLSX' | 'CSV' | 'JSON' | 'LOCAL+CLOUD' | 'LOCAL';
      fileName?: string;
      status?: 'success' | 'warning' | 'error';
    }) => {
      const actor =
        currentUser?.fullName ||
        (userRole === 'admin'
          ? config.waliAsrama || 'Admin Asrama'
          : 'Guru / Wali Asuh');
      const newLog: StudentDatabaseLog = {
        id: `SDBLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        action: entry.action,
        title: entry.title,
        details: entry.details,
        studentCount: entry.studentCount,
        format: entry.format,
        fileName: entry.fileName,
        actor,
        status: entry.status || 'success'
      };
      setStudentDbLogs((prev) => {
        const next = [newLog, ...prev].slice(0, 200);
        saveStudentDatabaseLogs(next);
        return next;
      });
    },
    [currentUser?.fullName, config.waliAsrama, userRole]
  );

  const handleRecordStudentExportLog = useCallback(
    (info: {
      format: 'XLSX' | 'CSV' | 'JSON';
      fileName: string;
      count: number;
      scopeLabel?: string;
    }) => {
      const actionMap: Record<'XLSX' | 'CSV' | 'JSON', StudentDbLogAction> = {
        XLSX: 'export_excel',
        CSV: 'export_csv',
        JSON: 'export_json'
      };
      const labelMap: Record<'XLSX' | 'CSV' | 'JSON', string> = {
        XLSX: 'Export Database Siswa (Excel)',
        CSV: 'Export Database Siswa (CSV)',
        JSON: 'Export Database Siswa (JSON)'
      };
      appendStudentDbLog({
        action: actionMap[info.format],
        title: labelMap[info.format],
        details: `Mengekspor ${info.count} data siswa (${info.scopeLabel || 'Seluruh Database'}) ke format ${info.format}.`,
        studentCount: info.count,
        format: info.format,
        fileName: info.fileName,
        status: 'success'
      });
    },
    [appendStudentDbLog]
  );

  const handleClearStudentDbLogs = useCallback(() => {
    setStudentDbLogs([]);
    clearStudentDatabaseLogs();
    autoSaveJSONSnapshot();
  }, []);

  const handleSaveKemensosLogRecord = useCallback((record: KemensosLogRecord, isEdit: boolean) => {
    setKemensosLogRecords((prev) => {
      let next: KemensosLogRecord[];
      if (isEdit) {
        next = prev.map((r) => (r.id === record.id ? record : r));
      } else {
        next = [record, ...prev];
      }
      saveKemensosLogRecords(next);
      autoSaveJSONSnapshot();
      return next;
    });
  }, []);

  const handleDeleteKemensosLogRecord = useCallback((id: string) => {
    setKemensosLogRecords((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveKemensosLogRecords(next);
      autoSaveJSONSnapshot();
      return next;
    });
  }, []);

  const handleReplaceAllKemensosLogRecords = useCallback((records: KemensosLogRecord[]) => {
    setKemensosLogRecords(records);
    saveKemensosLogRecords(records);
    autoSaveJSONSnapshot();
  }, []);

  const handleSavePsychologicalAssessment = useCallback((assessment: PsychologicalAssessment) => {
    setPsychologicalAssessments((prev) => {
      const idx = prev.findIndex((a) => a.id === assessment.id);
      let next: PsychologicalAssessment[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = assessment;
      } else {
        next = [assessment, ...prev];
      }
      savePsychologicalAssessments(next);
      return next;
    });

    if (config.googleScriptUrl) {
      fetch(config.googleScriptUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'addAssessment',
          data: assessment
        })
      }).catch((err) => console.error(err));
    }
  }, [config.googleScriptUrl]);

  const handleDeletePsychologicalAssessment = useCallback((id: string) => {
    setPsychologicalAssessments((prev) => {
      const next = prev.filter((a) => a.id !== id);
      savePsychologicalAssessments(next);
      return next;
    });

    if (config.googleScriptUrl) {
      fetch(config.googleScriptUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'deleteAssessment',
          data: { id }
        })
      }).catch((err) => console.error(err));
    }
  }, [config.googleScriptUrl]);


  const [announcement, setAnnouncement] = useState<string>(() => {
    return localStorage.getItem('sr_announcement_text') ||
      'Selamat Datang di Portal Sistem Keasramaan Sekolah Rakyat Terintegrasi 31 Palembang.';
  });

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(() => loadLastSyncTime());
  const [lastPushTime, setLastPushTime] = useState<string | null>(() => loadLastPushTime());

  // Real-time Connection Status State
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline' | 'checking'>('checking');
  const [lastPingTime, setLastPingTime] = useState<string | null>(null);

  // Data Integrity Verification Report State
  const [lastIntegrityReport, setLastIntegrityReport] = useState<DataIntegrityReport | null>(loadLastIntegrityReport);
  const [isIntegrityModalOpen, setIsIntegrityModalOpen] = useState<boolean>(false);

  // Toast State
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (
      title: string,
      message: string,
      type: 'success' | 'warning' | 'error' | 'info' = 'success',
      action?: { label: string; onClick: () => void },
      duration: number = 4000
    ) => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, title, message, type, action }]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem('sr_auth_status');
    sessionStorage.removeItem('sr_user_role');
    sessionStorage.removeItem('sr_current_user_id');
    setCurrentUser(null);
    setIsLoggedIn(false);
    showToast('Sign Out Berhasil', 'Anda telah keluar dari sistem.', 'success');
  }, [showToast]);

  const handleLoginSuccess = useCallback(
    (user: UserAccount) => {
      const nowIso = new Date().toISOString();
      const updatedUser: UserAccount = { ...user, lastLoginAt: nowIso };
      setUserAccounts((prev) => {
        const next = prev.map((u) => (u.id === user.id ? updatedUser : u));
        saveUserAccountsJSONDatabase(next);
        return next;
      });

      sessionStorage.setItem('sr_auth_status', 'logged_in');
      sessionStorage.setItem('sr_user_role', user.role);
      sessionStorage.setItem('sr_current_user_id', user.id);

      setCurrentUser(updatedUser);
      setUserRole(user.role);
      setIsLoggedIn(true);

      const superAdminLogin = isSuperAdminUser(updatedUser);
      if (user.role === 'guru' && ['students', 'report-card', 'settings'].includes(activeTab)) {
        setActiveTab('dashboard');
      } else if (!superAdminLogin && activeTab === 'settings') {
        setActiveTab('dashboard');
      }
      if (!superAdminLogin) {
        setUserAccountsSubTab('profile');
      }

      showToast(
        'Login Berhasil',
        `Selamat datang, ${user.fullName} (${user.jobTitle}). Identitas surat & laporan otomatis atas nama Anda.`,
        'success'
      );
    },
    [activeTab, showToast]
  );

  const handleUpdateUserAccounts = useCallback(
    (nextUsers: UserAccount[], updatedSelf?: UserAccount) => {
      if (!isSuperAdmin) {
        if (!currentUser || !updatedSelf || updatedSelf.id !== currentUser.id) {
          showToast(
            'Akses Ditolak',
            'Hanya Admin Utama (M ARDIAN NUGRAHA) yang dapat mengubah akun pengguna lain.',
            'error'
          );
          return;
        }
        const safeSelf: UserAccount = {
          ...updatedSelf,
          id: currentUser.id,
          role: currentUser.role,
          isActive: currentUser.isActive
        };
        setUserAccounts((prev) => {
          const safeNext = prev.map((u) => (u.id === currentUser.id ? safeSelf : u));
          saveUserAccountsJSONDatabase(safeNext);
          return safeNext;
        });
        autoSaveJSONSnapshot();
        setCurrentUser(safeSelf);
        return;
      }

      setUserAccounts(nextUsers);
      saveUserAccountsJSONDatabase(nextUsers);
      autoSaveJSONSnapshot();
      if (updatedSelf) {
        setCurrentUser(updatedSelf);
        setUserRole(updatedSelf.role);
        sessionStorage.setItem('sr_user_role', updatedSelf.role);
      }
    },
    [isSuperAdmin, currentUser, showToast]
  );

  // Enforce role & super-admin (M ARDIAN NUGRAHA) access control
  useEffect(() => {
    if (!isLoggedIn) return;
    if (!isSuperAdmin && userAccountsSubTab === 'directory') {
      setUserAccountsSubTab('profile');
    }
    if (!isSuperAdmin && activeTab === 'settings') {
      setActiveTab('dashboard');
      showToast(
        'Akses Panel Admin Dibatasi',
        'Hanya Admin Utama (M ARDIAN NUGRAHA) yang dapat mengakses Panel Admin & Pengaturan Sistem.',
        'warning'
      );
      return;
    }
    if (userRole === 'guru' && ['students', 'report-card'].includes(activeTab)) {
      setActiveTab('dashboard');
      showToast(
        'Akses Terbatas',
        'Role Guru tidak dapat mengakses Data Murid dan Rapor Keasramaan.',
        'warning'
      );
    }
  }, [userRole, isSuperAdmin, activeTab, userAccountsSubTab, isLoggedIn, showToast]);

  const handleUpdateAnnouncement = useCallback(async (msg: string) => {
    setAnnouncement(msg);
    localStorage.setItem('sr_announcement_text', msg);

    if (config.googleScriptUrl) {
      try {
        await fetch(config.googleScriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'saveAnnouncement',
            data: {
              id: 'ANN001',
              message: msg,
              status: 'Aktif'
            }
          })
        });
        showToast('Pengumuman Disimpan', 'Pengumuman berhasil diperbarui & disinkronkan ke database sheet.');
      } catch (err) {
        console.error('Error saving announcement:', err);
        showToast('Tersimpan Lokal', 'Pengumuman disimpan secara lokal.');
      }
    } else {
      showToast('Tersimpan Lokal', 'Pengumuman disimpan di penyimpanan browser.');
    }
  }, [config.googleScriptUrl, showToast]);

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmBtnText?: string;
    btnColorClass?: string;
    resolver?: (value: boolean) => void;
  }>({
    isOpen: false,
    title: '',
    message: ''
  });

  const askConfirm = useCallback((title: string, message: string): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmModal({
        isOpen: true,
        title,
        message,
        resolver: resolve
      });
    });
  }, []);

  const handleConfirmResolve = (result: boolean) => {
    if (confirmModal.resolver) {
      confirmModal.resolver(result);
    }
    setConfirmModal((prev) => ({ ...prev, isOpen: false, resolver: undefined }));
  };

  // External Modal Triggers from Hero Banner
  const [isViolationModalOpenExternal, setIsViolationModalOpenExternal] = useState(false);
  const [isLeaveModalOpenExternal, setIsLeaveModalOpenExternal] = useState(false);

  // Sync violation counts into students
  const studentsWithViolationCounts = useMemo(() => {
    return students.map((s) => {
      const sId = String(s.id).trim().toLowerCase();
      const sName = s.name ? s.name.trim().toLowerCase() : '';
      const count = violations.filter((v) => {
        const vId = v.studentId ? String(v.studentId).trim().toLowerCase() : '';
        const vName = v.studentName ? v.studentName.trim().toLowerCase() : '';
        return (vId && vId === sId) || (sName && vName && vName === sName);
      }).length;
      return { ...s, violationCount: count };
    });
  }, [students, violations]);

  // Record successful cloud push timestamp
  const recordDataPushSuccess = useCallback(() => {
    const now = new Date();
    const formatted =
      now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ', ' +
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
      ' WIB';
    setLastPushTime(formatted);
    saveLastPushTime(formatted);
  }, []);

  // Tab Titles
  const tabTitles: Record<string, string> = {
    dashboard: 'Dashboard Ringkasan Asrama',
    'live-monitor': 'Live Monitor Keasramaan Terpadu (Pusat Komando)',
    profile: 'Profil & Portofolio Siswa Terpadu',
    'connecting-journal': 'Jurnal Penghubung Materi & Task Order',
    'dorm-inspection': 'Penilaian Kebersihan & Kerapian Asrama (SOP Sekolah Rakyat)',
    'dorm-asset': 'Inventaris & Pemantauan Aset Asrama (SOP Sekolah Rakyat)',
    'meeting-minutes': 'Notulensi Rapat',
    'prayer-attendance': 'Absensi Presensi Asrama (Sholat, Makan & Kegiatan)',
    checklist: 'Jurnal & Ceklist Anak Asuh',
    menstruation: 'Tracking Menstruasi, Masa Bersuci & Ibadah Asrama Putri',
    students: 'Data Induk Murid Sekolah Rakyat',
    violations: 'Pelanggaran',
    'special-chronology': 'Laporan Shift & Handover',
    counseling: 'Pendampingan BK & Konseling',
    leaves: 'Surat Izin Keluar & Kepulangan Asrama (Pesiar, Berobat & Pulang)',
    medical: 'Klinik UKS & Rekam Medis Keasramaan',
    'report-card': 'Rapor & Rekapitulasi',
    recap: 'Rapor & Rekapitulasi',
    'kemensos-report': 'Format Pencatatan & Pelaporan Kemensos RI & Sekolah Rakyat',
    'user-accounts': isSuperAdmin
      ? 'Profil Manajemen & 18 Akun Pengguna (JSON)'
      : 'Profil & Pengaturan Pengguna',
    settings: 'Panel Admin & Pengaturan Sistem'
  };

  const backupDatabaseToDrive = useCallback(async () => {
    // 1. Direct Google Drive JSON Cloud Sync when user is authenticated with Google Drive OAuth
    if (getDriveAccessToken()) {
      saveFullDatabaseToGoogleDrive().catch((err) => {
        console.warn('Silent notice: Google Drive JSON auto-save skipped:', err);
      });
    }
    // 2. Legacy Apps Script Webhook backup if configured
    if (!config.googleScriptUrl) return;
    try {
      await fetch(config.googleScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'backupDrive' }),
        mode: 'no-cors'
      });
      console.log('Automated Drive backup triggered successfully.');
    } catch (e) {
      console.warn('Silent notice: automated Drive backup skipped due to network/offline status:', e);
    }
  }, [config.googleScriptUrl]);

  const handleDatabaseRestoredFromDrive = useCallback(() => {
    setConfig(loadAppConfig());
    setStudents(loadStudents());
    setViolations(loadViolations());
    setCounseling(loadCounseling());
    setLeaves(loadLeaves());
    setDailyJournals(loadDailyJournals());
    setConnectingJournals(loadConnectingJournals());
    setMeetingMinutes(loadMeetingMinutes());
    setMedicalRecords(loadMedicalRecords());
    setPrayerAttendance(loadPrayerAttendance());
    setMenstruationRecords(loadMenstruationRecords());
    setReports(loadReports());
    setSpecialCases(loadSpecialChronologyCases());
    setDormInspections(loadDormInspections());
    setDormAssets(loadDormAssets());
    setPsychologicalAssessments(loadPsychologicalAssessments());
    setAssessmentResults(loadAssessmentResults());
    setKemensosLogRecords(loadKemensosLogRecords());
    setStudentDbLogs(loadStudentDatabaseLogs());
    setUserAccounts(loadUserAccountsSync());
  }, []);


  const handleSaveAssessmentResult = useCallback((assessment: AssessmentResult) => {
    setAssessmentResults((prev) => {
      const idx = prev.findIndex((a) => a.id === assessment.id);
      let next: AssessmentResult[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = assessment;
      } else {
        next = [assessment, ...prev];
      }
      saveAssessmentResults(next);
      return next;
    });
    if (config.googleScriptUrl) {
      fetch(config.googleScriptUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'updateAssessment',
          data: assessment
        })
      })
      .then(() => {
        recordDataPushSuccess();
        backupDatabaseToDrive();
      })
      .catch((err) => console.error(err));
    }
  }, [config.googleScriptUrl, recordDataPushSuccess, backupDatabaseToDrive]);

  const handleDeleteAssessmentResult = useCallback((id: string) => {
    setAssessmentResults((prev) => {
      const next = prev.filter((a) => a.id !== id);
      saveAssessmentResults(next);
      return next;
    });
    if (config.googleScriptUrl) {
      fetch(config.googleScriptUrl, {
        method: 'POST',
        body: JSON.stringify({
          action: 'deleteAssessment',
          data: { id }
        })
      })
      .then(() => {
        recordDataPushSuccess();
        backupDatabaseToDrive();
      })
      .catch((err) => console.error(err));
    }
  }, [config.googleScriptUrl, recordDataPushSuccess, backupDatabaseToDrive]);

  // --- CRUD Handlers with Atomic LocalStorage Saves & Async Cloud Sync ---

  // 1. Student CRUD (Real-Time Cloud + Auto-Save JSON + Offline Resilient)
  const handleSaveStudent = useCallback(
    (student: Student, isEdit: boolean) => {
      const nowIso = new Date().toISOString();
      const cleanedStudent: Student = {
        ...student,
        id: String(student.id).trim(),
        name: String(student.name).trim(),
        rfidTag: student.rfidTag ? String(student.rfidTag).trim() : undefined,
        shirtSize: student.shirtSize ? String(student.shirtSize).trim() : undefined,
        pantsSize: student.pantsSize ? String(student.pantsSize).trim() : undefined,
        updatedAt: nowIso
      };

      setStudents((prev) => {
        let updated: Student[];
        if (isEdit) {
          updated = prev.map((s) => (String(s.id).trim() === cleanedStudent.id ? cleanedStudent : s));
        } else {
          const exists = prev.some((s) => String(s.id).trim() === cleanedStudent.id);
          if (exists) {
            updated = prev.map((s) => (String(s.id).trim() === cleanedStudent.id ? cleanedStudent : s));
          } else {
            updated = [cleanedStudent, ...prev];
          }
        }
        saveStudents(updated);
        autoSaveJSONSnapshot();
        return updated;
      });

      appendStudentDbLog({
        action: isEdit ? 'student_edit' : 'student_add',
        title: isEdit ? `Perbarui Data Siswa: ${cleanedStudent.name}` : `Registrasi Siswa Baru: ${cleanedStudent.name}`,
        details: `NISN ${cleanedStudent.id} · ${cleanedStudent.class} · ${cleanedStudent.dorm}`,
        studentCount: isEdit ? students.length : students.length + 1,
        format: config.googleScriptUrl ? 'LOCAL+CLOUD' : 'LOCAL',
        status: 'success'
      });

      // Real-time Cloud Push or Offline Queue Fallback
      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: isEdit ? 'updateStudent' : 'addStudent',
            data: cleanedStudent
          })
        })
        .then(() => {
          recordDataPushSuccess();
          backupDatabaseToDrive();
        })
        .catch((err) => {
          console.warn('Real-time save cloud pending offline queue:', err);
          pushPendingSyncQueue({
            id: cleanedStudent.id,
            type: 'student',
            action: isEdit ? 'updateStudent' : 'addStudent',
            data: cleanedStudent
          });
        });
      } else {
        // Mode Tanpa Database Cloud: data tetap tersimpan aman di local JSON snapshot & antrian offline
        pushPendingSyncQueue({
          id: cleanedStudent.id,
          type: 'student',
          action: isEdit ? 'updateStudent' : 'addStudent',
          data: cleanedStudent
        });
      }
    },
    [students.length, config.googleScriptUrl, recordDataPushSuccess, backupDatabaseToDrive, appendStudentDbLog]
  );

  const handleDeleteStudent = useCallback(
    (id: string) => {
      const trimmedId = String(id).trim();
      const targetStudent = students.find((s) => String(s.id).trim() === trimmedId);
      const targetName = targetStudent ? targetStudent.name : '';

      setStudents((prev) => {
        const updated = prev.filter((s) => String(s.id).trim() !== trimmedId);
        saveStudents(updated);
        autoSaveJSONSnapshot();
        return updated;
      });

      setViolations((prev) => {
        const updated = prev.filter(
          (v) =>
            String(v.studentId).trim() !== trimmedId &&
            (!targetName || v.studentName !== targetName)
        );
        saveViolations(updated);
        return updated;
      });

      setCounseling((prev) => {
        const updated = prev.filter(
          (c) =>
            String(c.studentId).trim() !== trimmedId &&
            (!targetName || c.studentName !== targetName)
        );
        saveCounseling(updated);
        return updated;
      });

      setLeaves((prev) => {
        const updated = prev.filter(
          (l) =>
            String(l.studentId).trim() !== trimmedId &&
            (!targetName || l.studentName !== targetName)
        );
        saveLeaves(updated);
        return updated;
      });

      setDailyJournals((prev) => {
        const updated = prev.filter(
          (j) =>
            String(j.studentId).trim() !== trimmedId &&
            (!targetName || j.studentName !== targetName)
        );
        saveDailyJournals(updated);
        return updated;
      });

      setMedicalRecords((prev) => {
        const updated = prev.filter(
          (m) =>
            String(m.studentId).trim() !== trimmedId &&
            (!targetName || m.studentName !== targetName)
        );
        saveMedicalRecords(updated);
        return updated;
      });

      setPrayerAttendance((prev) => {
        const updated = prev.filter((p) => String(p.studentId).trim() !== trimmedId);
        savePrayerAttendance(updated);
        return updated;
      });

      setReports((prev) => {
        const updated = { ...prev };
        delete updated[trimmedId];
        delete updated[id];
        saveReports(updated);
        return updated;
      });

      appendStudentDbLog({
        action: 'student_delete',
        title: `Hapus Data Siswa: ${targetName || trimmedId}`,
        details: `Menghapus data siswa NISN ${trimmedId} beserta riwayat terkait dari database.`,
        studentCount: Math.max(0, students.length - 1),
        format: config.googleScriptUrl ? 'LOCAL+CLOUD' : 'LOCAL',
        status: 'warning'
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteStudent',
            data: { id: trimmedId }
          })
        })
        .then(() => {
          recordDataPushSuccess();
          backupDatabaseToDrive();
        })
        .catch((err) => console.error(err));
      }
    },
    [students, config.googleScriptUrl, recordDataPushSuccess, backupDatabaseToDrive, appendStudentDbLog]
  );

  // 1b. Bulk Import Students from Excel (Replace as New Database or Merge)
  const handleBulkImportStudents = useCallback(
    (
      importedStudents: Student[],
      mode: 'replace' | 'merge',
      detectedDorms: string[] = [],
      meta?: { fileName?: string; isUndo?: boolean }
    ) => {
      let finalStudentsList: Student[];
      if (mode === 'replace') {
        finalStudentsList = importedStudents;
      } else {
        const map = new Map<string, Student>();
        students.forEach((s) => map.set(String(s.id).trim().toLowerCase(), s));
        importedStudents.forEach((s) => {
          const key = String(s.id).trim().toLowerCase();
          const existing = map.get(key);
          map.set(key, existing ? { ...existing, ...s } : s);
        });
        finalStudentsList = Array.from(map.values());
      }

      setStudents(finalStudentsList);
      saveStudents(finalStudentsList);
      const savedAt = saveLastStudentDbSaveTime();
      setLastStudentDbSaveAt(savedAt);
      autoSaveJSONSnapshot();

      // Automatically add any newly discovered dormitories from Excel to config.dormList
      if (detectedDorms.length > 0) {
        setConfig((prevConfig) => {
          const existingLower = new Set((prevConfig.dormList || []).map((d) => d.trim().toLowerCase()));
          const newDorms = detectedDorms.filter((d) => d.trim() && !existingLower.has(d.trim().toLowerCase()));
          if (newDorms.length === 0) return prevConfig;
          const nextConfig: AppConfig = {
            ...prevConfig,
            dormList: [...(prevConfig.dormList || []), ...newDorms]
          };
          saveAppConfig(nextConfig);
          return nextConfig;
        });
      }

      if (meta?.isUndo) {
        appendStudentDbLog({
          action: 'import_undo',
          title: 'Undo Import Database Siswa',
          details: `Mengembalikan database ke kondisi sebelum import (${finalStudentsList.length} siswa).`,
          studentCount: finalStudentsList.length,
          format: config.googleScriptUrl ? 'LOCAL+CLOUD' : 'LOCAL',
          fileName: meta.fileName,
          status: 'warning'
        });
      } else {
        appendStudentDbLog({
          action: mode === 'replace' ? 'import_replace' : 'import_merge',
          title:
            mode === 'replace'
              ? 'Import Excel: Database Siswa Baru'
              : 'Import Excel: Gabungkan Data Siswa',
          details:
            mode === 'replace'
              ? `Mengganti seluruh database dengan ${importedStudents.length} siswa dari file Excel.`
              : `Menggabungkan ${importedStudents.length} siswa dari file Excel (total aktif: ${finalStudentsList.length} siswa).`,
          studentCount: finalStudentsList.length,
          format: 'XLSX',
          fileName: meta?.fileName,
          status: 'success'
        });
      }

      if (!meta?.isUndo) {
        showToast(
          mode === 'replace' ? 'Database Siswa Baru Aktif' : 'Data Excel Berhasil Digabung',
          mode === 'replace'
            ? `${importedStudents.length} siswa dari file Excel langsung diterapkan sebagai database siswa baru.`
            : `${importedStudents.length} siswa dari file Excel berhasil ditambahkan/diperbarui ke database.`,
          'success'
        );
      }

      // Sync batch to cloud if Google Apps Script URL is configured
      if (config.googleScriptUrl && finalStudentsList.length > 0) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'updateData',
            type: 'students',
            data: finalStudentsList
          })
        })
          .then(() => {
            recordDataPushSuccess();
            backupDatabaseToDrive();
          })
          .catch((err) => console.warn('Cloud sync after Excel import skipped:', err));
      }
    },
    [students, config.googleScriptUrl, recordDataPushSuccess, backupDatabaseToDrive, showToast, appendStudentDbLog]
  );

  // 1c. Explicit Save Student Database Snapshot + Cloud Push + Activity Log
  const handleSaveStudentDatabase = useCallback(
    async (note?: string) => {
      saveStudents(students);
      saveAppConfig(config);
      const savedAt = saveLastStudentDbSaveTime();
      setLastStudentDbSaveAt(savedAt);
      autoSaveJSONSnapshot();

      const hasCloud = Boolean(config.googleScriptUrl);
      if (hasCloud) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'updateData',
            type: 'students',
            data: students
          })
        })
          .then(() => {
            recordDataPushSuccess();
            backupDatabaseToDrive();
          })
          .catch((err) => console.warn('Cloud sync during manual save skipped:', err));
      }

      appendStudentDbLog({
        action: 'save_data',
        title: 'Simpan Database Siswa',
        details:
          note && note.trim()
            ? note.trim()
            : hasCloud
            ? `Menyimpan ${students.length} data siswa ke penyimpanan lokal, snapshot JSON, dan sinkronisasi cloud.`
            : `Menyimpan ${students.length} data siswa ke penyimpanan lokal dan snapshot JSON.`,
        studentCount: students.length,
        format: hasCloud ? 'LOCAL+CLOUD' : 'LOCAL',
        status: 'success'
      });

      showToast(
        'Database Siswa Tersimpan',
        `${students.length} data siswa berhasil disimpan & tercatat di Log Database.`,
        'success'
      );
    },
    [students, config, recordDataPushSuccess, backupDatabaseToDrive, appendStudentDbLog, showToast]
  );

  // 2. Violation CRUD
  const handleSaveViolation = useCallback(
    (violation: Violation, isEdit: boolean) => {
      setViolations((prev) => {
        let updated: Violation[];
        if (isEdit) {
          updated = prev.map((v) => (v.id === violation.id ? violation : v));
        } else {
          updated = [violation, ...prev];
        }
        saveViolations(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addViolation',
            data: violation
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteViolation = useCallback(
    (id: string) => {
      setViolations((prev) => {
        const updated = prev.filter((v) => String(v.id).trim() !== String(id).trim());
        saveViolations(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteViolation',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // 3. Counseling CRUD
  const handleSaveCounseling = useCallback(
    (item: Counseling, isEdit: boolean) => {
      setCounseling((prev) => {
        let updated: Counseling[];
        if (isEdit) {
          updated = prev.map((c) => (c.id === item.id ? item : c));
        } else {
          updated = [item, ...prev];
        }
        saveCounseling(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addCounseling',
            data: item
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteCounseling = useCallback(
    (id: string) => {
      setCounseling((prev) => {
        const updated = prev.filter((c) => String(c.id).trim() !== String(id).trim());
        saveCounseling(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteCounseling',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleUpdateCounselingStatus = useCallback(
    (id: string, status: CounselingStatus) => {
      setCounseling((prev) => {
        const updated = prev.map((c) => (c.id === id ? { ...c, status } : c));
        saveCounseling(updated);
        return updated;
      });

      const updatedItem = counseling.find((c) => c.id === id);
      if (updatedItem && config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addCounseling',
            data: { ...updatedItem, status }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [counseling, config.googleScriptUrl, recordDataPushSuccess]
  );

  // 4. Leave CRUD
  const handleSaveLeave = useCallback(
    (leave: Leave, isEdit: boolean) => {
      setLeaves((prev) => {
        let updated: Leave[];
        if (isEdit) {
          updated = prev.map((l) => (l.id === leave.id ? leave : l));
        } else {
          updated = [leave, ...prev];
        }
        saveLeaves(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addLeave',
            data: leave
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteLeave = useCallback(
    (id: string) => {
      setLeaves((prev) => {
        const updated = prev.filter((l) => String(l.id).trim() !== String(id).trim());
        saveLeaves(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteLeave',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleUpdateLeaveStatus = useCallback(
    (id: string, status: 'Active' | 'Returned') => {
      setLeaves((prev) => {
        const updated = prev.map((l) => (l.id === id ? { ...l, status } : l));
        saveLeaves(updated);
        return updated;
      });

      const updatedItem = leaves.find((l) => l.id === id);
      if (updatedItem && config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addLeave',
            data: { ...updatedItem, status }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [leaves, config.googleScriptUrl, recordDataPushSuccess]
  );

  // 5. Daily Journal CRUD
  const handleSaveJournal = useCallback(
    (journal: DailyJournal) => {
      setDailyJournals((prev) => {
        const updated = [journal, ...prev];
        saveDailyJournals(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addJournal',
            data: journal
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteJournal = useCallback(
    (id: string) => {
      setDailyJournals((prev) => {
        const updated = prev.filter((j) => String(j.id).trim() !== String(id).trim());
        saveDailyJournals(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteJournal',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // 5b. Jurnal Penghubung & Task Order Guru-Wali Asuh CRUD
  const handleSaveConnectingJournal = useCallback(
    (journal: ConnectingJournal, isEdit: boolean) => {
      setConnectingJournals((prev) => {
        let updated: ConnectingJournal[];
        if (isEdit) {
          updated = prev.map((j) => (j.id === journal.id ? journal : j));
        } else {
          updated = [journal, ...prev];
        }
        saveConnectingJournals(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: isEdit ? 'updateConnectingJournal' : 'addConnectingJournal',
            data: journal
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
      showToast(
        isEdit ? 'Jurnal Diperbarui' : 'Task Order Dikirim',
        isEdit
          ? 'Data capaian pembelajaran berhasil diubah.'
          : 'Capaian materi dan task order berhasil disimpan & siap ditindaklanjuti wali asuh.',
        'success'
      );
    },
    [config.googleScriptUrl, recordDataPushSuccess, showToast]
  );

  const handleSaveMeetingMinute = useCallback(
    (minute: MeetingMinute, isEdit: boolean) => {
      setMeetingMinutes((prev) => {
        let updated: MeetingMinute[];
        if (isEdit) {
          updated = prev.map((m) => (m.id === minute.id ? minute : m));
        } else {
          updated = [minute, ...prev];
        }
        saveMeetingMinutes(updated);

        // Sync to cloud
        if (config.googleScriptUrl) {
          fetch(config.googleScriptUrl, {
            method: 'POST',
            body: JSON.stringify({
              action: 'updateData',
              type: 'meetingMinutes',
              data: updated,
            }),
          })
            .then(() => recordDataPushSuccess('meetingMinutes'))
            .catch((err) => console.error(err));
        }
        return updated;
      });
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteMeetingMinute = useCallback(
    (id: string) => {
      setMeetingMinutes((prev) => {
        const updated = prev.filter((m) => m.id !== id);
        saveMeetingMinutes(updated);
        // Sync to cloud
        if (config.googleScriptUrl) {
          fetch(config.googleScriptUrl, {
            method: 'POST',
            body: JSON.stringify({
              action: 'updateData',
              type: 'meetingMinutes',
              data: updated,
            }),
          })
            .then(() => recordDataPushSuccess('meetingMinutes'))
            .catch((err) => console.error(err));
        }
        return updated;
      });
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // Special Chronology Cases Handlers (Kasus Berat Psikiatri & Shift Log)
  const handleSaveSpecialCase = useCallback(
    (item: SpecialChronologyCase, isEdit: boolean) => {
      setSpecialCases((prev) => {
        let updated: SpecialChronologyCase[];
        if (isEdit) {
          updated = prev.map((c) => (c.id === item.id ? item : c));
        } else {
          updated = [item, ...prev];
        }
        saveSpecialChronologyCases(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: isEdit ? 'updateSpecialCase' : 'addSpecialCase',
            data: item
          })
        })
        .then(() => recordDataPushSuccess('specialCases'))
        .catch((err) => console.error(err));
      }

      showToast(
        isEdit ? 'Catatan Shift Diperbarui' : 'Catatan Kejadian & Handover Disimpan',
        isEdit
          ? 'Catatan kejadian dan serah terima tugas berhasil diperbarui di aplikasi & Google Sheets.'
          : 'Catatan kejadian shift dan instruksi serah terima tugas (handover) berhasil didokumentasikan ke Google Sheets.',
        'success'
      );
    },
    [showToast, config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteSpecialCase = useCallback(
    (id: string) => {
      setSpecialCases((prev) => {
        const updated = prev.filter((c) => c.id !== id);
        saveSpecialChronologyCases(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteSpecialCase',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess('specialCases'))
        .catch((err) => console.error(err));
      }

      showToast('Kasus Dihapus', 'Berkas kronologi kasus berhasil dihapus dari sistem & Google Sheets.', 'info');
    },
    [showToast, config.googleScriptUrl, recordDataPushSuccess]
  );

  // Dorm Inspection CRUD
  const handleSaveDormInspection = useCallback(
    (inspection: DormInspection) => {
      setDormInspections((prev) => {
        const exists = prev.some((i) => i.id === inspection.id);
        const updated = exists ? prev.map((i) => (i.id === inspection.id ? inspection : i)) : [inspection, ...prev];
        saveDormInspections(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addDormInspection',
            data: inspection
          })
        })
        .then(() => recordDataPushSuccess('dormInspections'))
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteDormInspection = useCallback(
    (id: string) => {
      setDormInspections((prev) => {
        const updated = prev.filter((i) => i.id !== id);
        saveDormInspections(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteDormInspection',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess('dormInspections'))
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // Dorm Asset CRUD
  const handleSaveDormAsset = useCallback(
    (asset: DormAsset) => {
      setDormAssets((prev) => {
        const exists = prev.some((a) => a.id === asset.id);
        const updated = exists
          ? prev.map((a) => (a.id === asset.id ? asset : a))
          : [asset, ...prev];
        saveDormAssets(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addDormAsset',
            data: asset
          })
        })
        .then(() => recordDataPushSuccess('dormAssets'))
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteDormAsset = useCallback(
    (id: string) => {
      setDormAssets((prev) => {
        const updated = prev.filter((a) => a.id !== id);
        saveDormAssets(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteDormAsset',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess('dormAssets'))
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteConnectingJournal = useCallback(
    (id: string) => {
      setConnectingJournals((prev) => {
        const updated = prev.filter((j) => j.id !== id);
        saveConnectingJournals(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteConnectingJournal',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
      showToast('Jurnal Dihapus', 'Entri jurnal materi berhasil dihapus.', 'success');
    },
    [config.googleScriptUrl, recordDataPushSuccess, showToast]
  );

  const handleRespondConnectingJournal = useCallback(
    (id: string, responseNotes: string, caretakerName: string, caretakerNip?: string) => {
      const responseDate = new Date().toISOString().split('T')[0];
      let updatedItem: ConnectingJournal | undefined;

      setConnectingJournals((prev) => {
        const updated = prev.map((j) => {
          if (j.id === id) {
            updatedItem = {
              ...j,
              followUp: responseNotes,
              caretakerName,
              caretakerNip: caretakerNip || '-',
              responseDate,
              status: 'Sudah Ditindaklanjuti' as const
            };
            return updatedItem;
          }
          return j;
        });
        saveConnectingJournals(updated);
        return updated;
      });

      if (config.googleScriptUrl && updatedItem) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'updateConnectingJournal',
            data: updatedItem
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // 6. Medical Record CRUD
  const handleSaveMedicalRecord = useCallback(
    (record: MedicalRecord) => {
      setMedicalRecords((prev) => {
        const exists = prev.some((r) => r.id === record.id);
        let updated: MedicalRecord[];
        if (exists) {
          updated = prev.map((r) => (r.id === record.id ? record : r));
        } else {
          updated = [record, ...prev];
        }
        saveMedicalRecords(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addMedicalRecord',
            data: record
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteMedicalRecord = useCallback(
    (id: string) => {
      setMedicalRecords((prev) => {
        const updated = prev.filter((r) => String(r.id).trim() !== String(id).trim());
        saveMedicalRecords(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteMedicalRecord',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // 7. Prayer Attendance Handler
  
  // 7. Prayer Attendance Handler
  const handleSavePrayerAttendance = useCallback(
    (records: PrayerAttendance[]) => {
      prayerAttendanceRef.current = records;
      setPrayerAttendance(records);
      savePrayerAttendance(records);
      showToast('Presensi Disimpan', 'Data presensi berhasil diperbarui.', 'success');
      
      if (config.googleScriptUrl && records.length > 0) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'saveAttendance',
            data: records.slice(0, 50)
          })
        })
        .then(() => recordDataPushSuccess('prayerAttendance'))
        .catch((err) => console.error(err));
      }
    },
    [showToast, config.googleScriptUrl, recordDataPushSuccess]
  );


  const handleDeletePrayerAttendanceItem = useCallback(
    (id: string) => {
      setPrayerAttendance((prev) => {
        const updated = prev.filter((p) => String(p.id).trim() !== String(id).trim());
        savePrayerAttendance(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deletePrayerAttendance',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // 8. Menstruation Record CRUD
  const handleSaveMenstruationRecord = useCallback(
    (record: MenstruationRecord, isEdit: boolean) => {
      setMenstruationRecords((prev) => {
        let updated: MenstruationRecord[];
        if (isEdit) {
          updated = prev.map((m) => (m.id === record.id ? record : m));
        } else {
          updated = [record, ...prev];
        }
        saveMenstruationRecords(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'addMenstruationRecord',
            data: record
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteMenstruationRecord = useCallback(
    (id: string) => {
      setMenstruationRecords((prev) => {
        const updated = prev.filter((m) => String(m.id).trim() !== String(id).trim());
        saveMenstruationRecords(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteMenstruationRecord',
            data: { id }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // 9. Report Card CRUD
  const handleSaveReport = useCallback(
    (studentId: string, data: ReportCardData) => {
      setReports((prev) => {
        const updated = { ...prev, [studentId]: data };
        saveReports(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'saveReportCard',
            data: { studentId, report: data }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  const handleDeleteReport = useCallback(
    (studentId: string) => {
      setReports((prev) => {
        const updated = { ...prev };
        delete updated[studentId];
        saveReports(updated);
        return updated;
      });

      if (config.googleScriptUrl) {
        fetch(config.googleScriptUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'deleteReportCard',
            data: { studentId, id: studentId }
          })
        })
        .then(() => recordDataPushSuccess())
        .catch((err) => console.error(err));
      }
    },
    [config.googleScriptUrl, recordDataPushSuccess]
  );

  // 7. App Config Save
  const handleSaveConfig = useCallback((newConfig: AppConfig) => {
    const configToSave = { ...newConfig };
    // Prevent saving overridden print branch values back to the global configuration
    if (printBranch === 'oki') {
      configToSave.kopKanan = config.kopKanan;
      configToSave.kopKiri = config.kopKiri;
    }
    setConfig(configToSave);
    saveAppConfig(configToSave);
  }, [config, printBranch]);

  // --- Shadow Data Prevention & Database Sheet Reconciliation Handler ---
  const handleReconcileShadowData = useCallback(
    async (purgeOrphans: boolean = true): Promise<ShadowDataAuditStats> => {
      const res = reconcileAndSanitizeShadowData(
        students,
        violations,
        counseling,
        leaves,
        dailyJournals,
        medicalRecords,
        prayerAttendance,
        reports,
        purgeOrphans
      );

      // Save sanitized states locally
      setStudents(res.students);
      saveStudents(res.students);

      setViolations(res.violations);
      saveViolations(res.violations);

      setCounseling(res.counseling);
      saveCounseling(res.counseling);

      setLeaves(res.leaves);
      saveLeaves(res.leaves);

      setDailyJournals(res.dailyJournals);
      saveDailyJournals(res.dailyJournals);

      setMedicalRecords(res.medicalRecords);
      saveMedicalRecords(res.medicalRecords);

      setPrayerAttendance(res.prayerAttendance);
      savePrayerAttendance(res.prayerAttendance);

      setReports(res.reports);
      saveReports(res.reports);

      // Trigger Cloud Google Apps Script cleanShadowData if URL exists
      if (config.googleScriptUrl) {
        fetch(`${config.googleScriptUrl}?action=cleanShadowData`).catch((err) => console.error(err));
      }

      showToast(
        'Pencegahan Data Shadow Selesai',
        `Diselaraskan: ${res.stats.fixedNamesCount} nama murid, ${res.stats.fixedClassDormCount} kelas/asrama. Duplikasi dibersihkan: ${res.stats.duplicateStudentsRemoved + res.stats.duplicateRecordsRemoved}${purgeOrphans ? `, Record yatim dihapus: ${res.stats.orphanedRecordsRemoved}` : ''}.`,
        'success'
      );

      return res.stats;
    },
    [students, violations, counseling, leaves, dailyJournals, medicalRecords, prayerAttendance, reports, config.googleScriptUrl, showToast]
  );


  // --- Push Cloud Data Sync ---
  const pushPrayerAttendanceToCloud = useCallback(async () => {
    if (!config.googleScriptUrl) {
      showToast('Push Gagal', 'URL Google Script belum dikonfigurasi', 'error');
      return;
    }
    
    setIsSyncing(true);
    showToast('Upload Absensi', 'Mengirim data absensi lokal ke server, mohon tunggu...', 'info');
    
    // We only send attendance from the last 2 days to avoid overloading the GAS quota
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
    const limitIso = twoDaysAgo.toISOString().split('T')[0];
    
    const recentRecords = prayerAttendance.filter(p => p.date >= limitIso);
    
    if (recentRecords.length === 0) {
      setIsSyncing(false);
      showToast('Selesai', 'Tidak ada data absensi terbaru untuk disinkronkan.', 'success');
      return;
    }
    
    try {
      // Chunk records to prevent timeout
      const chunkSize = 20;
      let successCount = 0;
      
      for (let i = 0; i < recentRecords.length; i += chunkSize) {
        const chunk = recentRecords.slice(i, i + chunkSize);
        const promises = chunk.map(record => 
          fetch(config.googleScriptUrl, {
            method: 'POST',
            body: JSON.stringify({
              action: 'addPrayerAttendance',
              data: record
            })
          })
        );
        await Promise.allSettled(promises);
        successCount += chunk.length;
      }
      
      showToast('Push Selesai', `Berhasil mensinkronkan ${successCount} data absensi lokal ke cloud.`, 'success');
      recordDataPushSuccess();
    } catch (e) {
      console.error('Error pushing attendance', e);
      showToast('Gagal Upload', 'Terjadi kesalahan saat upload absensi.', 'error');
    } finally {
      setIsSyncing(false);
    }
  }, [config.googleScriptUrl, prayerAttendance, showToast, recordDataPushSuccess]);

  // --- Fetch Cloud Data Sync ---
  const syncCloudData = useCallback(
    async (isManual = false) => {
      if (!config.googleScriptUrl) {
        if (isManual) {
          showToast('Sinkronisasi Terhambat', 'URL Google Apps Script belum dikonfigurasi.', 'warning');
        }
        return;
      }

      // Snapshot data metrics before synchronization for delta auditing
      const previousCounts: PreviousCountsSnapshot = {
        students: students.length,
        violations: violations.length,
        counseling: counseling.length,
        leaves: leaves.length,
        dailyJournals: dailyJournals.length,
        medicalRecords: medicalRecords.length,
        prayerAttendance: prayerAttendance.length,
        reports: Object.keys(reports).length,
        connectingJournals: connectingJournals.length,
        meetingMinutes: meetingMinutes.length,
        menstruationRecords: menstruationRecords.length,
        dormInspections: dormInspections.length,
        dormAssets: dormAssets.length,
        specialChronologies: specialCases.length
      };

      setIsSyncing(true);
      if (isManual) {
        showToast('Sinkronisasi Mulai', 'Menghubungkan ke cloud database...', 'warning');
      }

      try {
                // Call the GAS API to get all data from Google Sheet
        const response = await fetch(`${config.googleScriptUrl}?action=getAllData`);
        const resJson = await response.json();

        if (resJson.status === 'success' || !resJson.status) {
          // Extract all 18 tables supporting both lowercase (standard GAS) and uppercase/variant keys
          const rawStudents: any[] = resJson.students || resJson.Students || [];
          const rawViolations: any[] = resJson.violations || resJson.Violations || [];
          const rawCounseling: any[] = resJson.counseling || resJson.Counseling || [];
          const rawLeaves: any[] = resJson.leaves || resJson.Leaves || [];
          const rawJournals: any[] = resJson.dailyJournals || resJson.DailyJournals || resJson.journals || [];
          const rawMedical: any[] = resJson.medicalRecords || resJson.MedicalRecords || resJson.Medical || [];
          const rawReports: any[] = resJson.reportCards || resJson.ReportCards || [];
          const rawAnnouncements: any[] = resJson.announcements || resJson.Announcements || [];
          const rawPrayer: any[] = resJson.prayerAttendance || resJson.PrayerAttendance || [];
          const rawConnecting: any[] = resJson.connectingJournals || resJson.ConnectingJournals || [];
          const rawMenstruation: any[] = resJson.menstruationRecords || resJson.MenstruationRecords || resJson.Menstruation || [];
          const rawAssessments: any[] = resJson.assessments || resJson.Assessments || [];
          const rawSpecialCases: any[] = resJson.specialCases || resJson.SpecialCases || resJson.SpecialChronology || [];
          const rawDormInspections: any[] = resJson.dormInspections || resJson.DormInspections || resJson.DormInspection || [];
          const rawDormAssets: any[] = resJson.dormAssets || resJson.DormAssets || resJson.DormAsset || [];
          const rawMeetingMinutes: any[] = resJson.meetingMinutes || resJson.MeetingMinutes || [];
          const rawOfficialLetters: any[] = resJson.officialLetters || resJson.OfficialLetters || [];

          // Helper safe JSON parser
          const tryParse = (str: any, fallback: any = {}) => {
            if (!str) return fallback;
            if (typeof str === 'object') return str;
            try {
              return JSON.parse(str);
            } catch (e) {
              return fallback;
            }
          };

          // 1. Announcements
          if (Array.isArray(rawAnnouncements) && rawAnnouncements.length > 0) {
            const activeMsgs = rawAnnouncements
              .filter((a: any) => {
                const statusVal = a['Status Aktif'] ?? a['Status'] ?? a['status'] ?? a['aktif'] ?? a['Aktif'] ?? 'Aktif';
                const s = String(statusVal).trim().toLowerCase();
                return s === 'aktif' || s === 'true' || s === '1' || s === 'ya' || s === 'yes' || s === '';
              })
              .map((a: any) => a['Isi Pesan Running Text'] ?? a['Pesan'] ?? a['pesan'] ?? a['Pengumuman'] ?? a['pengumuman'] ?? a['Isi'] ?? '')
              .filter((msg: string) => String(msg).trim() !== '');

            if (activeMsgs.length > 0) {
              const combinedMsg = activeMsgs.join('  •  ');
              setAnnouncement(combinedMsg);
              localStorage.setItem('sr_announcement_text', combinedMsg);
            }
          }

          // 2. Students: When Sheet has students, adopt them fully as Master Student list!
          let activeStudentsList: Student[] = students;
          if (Array.isArray(rawStudents) && rawStudents.length > 0) {
            const fetchedStudents: Student[] = rawStudents
              .map((s: any, idx: number) => {
                const getVal = (...keys: string[]) => {
                  for (const k of keys) {
                    if (s[k] !== undefined && s[k] !== null && String(s[k]).trim() !== '') {
                      return String(s[k]).trim();
                    }
                  }
                  const lowerKeys = keys.map((k) => k.toLowerCase());
                  for (const actualKey of Object.keys(s)) {
                    if (lowerKeys.includes(actualKey.toLowerCase()) && s[actualKey] !== undefined && s[actualKey] !== null && String(s[actualKey]).trim() !== '') {
                      return String(s[actualKey]).trim();
                    }
                  }
                  return '';
                };

                let id = getVal('NISN/ID', 'NISN', 'ID', 'id', 'NIS', 'NIPD', 'No. Induk', 'ID Siswa', 'No', 'NO', 'No.');
                let name = getVal('Nama Lengkap', 'Nama Siswa', 'Nama Murid', 'Nama', 'name', 'Siswa', 'NAMA', 'NAMA LENGKAP', 'Siswa/i');

                if (!id && name) {
                  id = `SR-${String(idx + 1).padStart(4, '0')}`;
                }
                if (!name && id) {
                  name = `Siswa (${id})`;
                }

                const rfid = getVal('RFID Tag', 'rfidTag', 'RFID', 'Tag');
                const hRaw = getVal('Tinggi (cm)', 'Tinggi', 'height');
                const wRaw = getVal('Berat (kg)', 'Berat', 'weight');
                const shirt = getVal('Ukuran Baju', 'shirtSize', 'Baju');
                const pants = getVal('Ukuran Celana', 'pantsSize', 'Celana');
                const photo = getVal('Foto Profil', 'Foto', 'photo', 'avatar', 'URL Foto', 'Gambar');
                const gender = getVal('Jenis Kelamin', 'gender', 'JK', 'Gender');
                const parentPhone = getVal('Kontak Ortu', 'parentPhone', 'No HP Ortu', 'Telepon Ortu');

                return {
                  id,
                  name,
                  class: (getVal('Jenjang', 'Jenjang Pendidikan', 'Kelas', 'class', 'Tingkat') || 'SD') as any,
                  dorm: getVal('Asrama', 'Lokasi Asrama', 'Gedung Asrama', 'dorm', 'Gedung') || (config.dormList[0] || 'Asrama Terpadu'),
                  caretaker: getVal('Wali Asuh', 'Wali', 'caretaker', 'Pendamping') || '',
                  rfidTag: rfid || undefined,
                  height: hRaw && !isNaN(Number(hRaw)) ? Number(hRaw) : undefined,
                  weight: wRaw && !isNaN(Number(wRaw)) ? Number(wRaw) : undefined,
                  shirtSize: shirt || undefined,
                  pantsSize: pants || undefined,
                  photo: photo || undefined,
                  gender: gender ? (gender as any) : undefined,
                  parentPhone: parentPhone || undefined
                };
              })
              .filter((st: Student) => Boolean(st.id || st.name));

            if (fetchedStudents.length > 0) {
              activeStudentsList = fetchedStudents;
            }
          }

          // 3. Violations: When Sheet has violations, adopt them
          let fetchedViolations: Violation[] = violations;
          if (Array.isArray(rawViolations)) {
            if (rawViolations.length > 0) {
              fetchedViolations = rawViolations.map((v: any) => ({
                id: v['ID Kasus'] || v['id'] || v['ID'] || '',
                date: v['Tanggal'] || v['date'] || '',
                studentId: v['NISN/ID'] || v['studentId'] || '',
                studentName: v['Nama Siswa'] || v['studentName'] || '',
                level: parseInt(v['Tingkat Poin'] || v['Tingkat'] || v['level']) || 1,
                violation: v['Bentuk Pelanggaran'] || v['violation'] || '',
                sanction: v['Rekomendasi Sanksi'] || v['sanction'] || v['Sanksi'] || '',
                note: v['Catatan Kronologi'] || v['Catatan'] || v['note'] || '',
                reporter: v['Pelapor'] || v['reporter'] || '',
                photo: v['URL Bukti Foto (Drive)'] || v['URL Berkas Bukti'] || v['photo'] || ''
              }));
            } else if (rawStudents.length > 0) {
              fetchedViolations = [];
            }
          }

          // 4. Counseling: When Sheet has counseling, adopt them
          let fetchedCounseling: Counseling[] = counseling;
          if (Array.isArray(rawCounseling)) {
            if (rawCounseling.length > 0) {
              fetchedCounseling = rawCounseling.map((c: any) => ({
                id: c['ID Sesi'] || c['id'] || '',
                date: c['Tanggal'] || c['date'] || '',
                studentId: c['NISN/ID'] || c['studentId'] || '',
                studentName: c['Nama Siswa'] || c['studentName'] || '',
                caseDescription: c['Topik Permasalahan'] || c['Permasalahan'] || c['caseDescription'] || '',
                notes: c['Dinamika Sesi & Hasil Pembinaan'] || c['Hasil Sesi Konseling'] || c['Hasil Sesi'] || c['notes'] || '',
                followUp: c['Rencana Tindak Lanjut (RTL)'] || c['Rencana Tindak Lanjut'] || c['followUp'] || '',
                counselor: c['Guru BK / Konselor'] || c['Konselor/Wali'] || c['Konselor'] || c['counselor'] || '',
                status: c['Status Kasus'] || c['Status'] || c['status'] || 'Open'
              }));
            } else if (rawStudents.length > 0) {
              fetchedCounseling = [];
            }
          }

          // 5. Leaves: When Sheet has leaves, adopt them
          let fetchedLeaves: Leave[] = leaves;
          if (Array.isArray(rawLeaves)) {
            if (rawLeaves.length > 0) {
              fetchedLeaves = rawLeaves.map((l: any) => ({
                id: l['ID Surat'] || l['id'] || '',
                studentId: l['NISN/ID'] || l['studentId'] || '',
                studentName: l['Nama Siswa'] || l['studentName'] || '',
                type: l['Kategori Izin'] || l['Jenis Kepulangan'] || l['type'] || 'Reguler',
                reason: l['Alasan Kepulangan'] || l['Alasan'] || l['reason'] || '',
                leaveDate: l['Tgl Berangkat'] || l['leaveDate'] || '',
                returnDate: l['Tgl Kembali'] || l['returnDate'] || '',
                caretaker: l['Wali Asuh Pendamping'] || l['Wali Asuh'] || l['caretaker'] || '',
                status: l['Status Izin'] || l['Status'] || l['status'] || 'Active'
              }));
            } else if (rawStudents.length > 0) {
              fetchedLeaves = [];
            }
          }

          // 6. DailyJournals
          let fetchedJournals: DailyJournal[] = dailyJournals;
          if (Array.isArray(rawJournals)) {
            if (rawJournals.length > 0) {
              fetchedJournals = rawJournals.map((j: any) => ({
                id: j['ID Jurnal'] || j['id'] || '',
                date: j['Tanggal'] || j['date'] || '',
                studentId: j['NISN/ID'] || j['studentId'] || '',
                studentName: j['Nama Siswa'] || j['studentName'] || '',
                timeRange: j['Rentang Waktu'] || j['timeRange'] || '',
                tasksCompleted: parseInt(j['Total Tugas Selesai'] || j['Total Selesai'] || j['tasksCompleted']) || 0,
                totalTasks: parseInt(j['Total Target Tugas'] || j['Total Tugas'] || j['totalTasks']) || 0,
                notes: j['Catatan Wali Asuh'] || j['Catatan Wali'] || j['notes'] || '',
                tasksSnapshot: tryParse(j['Detail Snapshot JSON'] || j['Detail Snapshot (JSON)'], [])
              }));
            } else if (rawStudents.length > 0) {
              fetchedJournals = [];
            }
          }

          // 7. MedicalRecords
          let fetchedMedical: MedicalRecord[] = medicalRecords;
          if (Array.isArray(rawMedical)) {
            if (rawMedical.length > 0) {
              fetchedMedical = rawMedical.map((m: any) => ({
                id: m['ID Rekam Medis'] || m['id'] || '',
                studentId: m['NISN/ID'] || m['studentId'] || '',
                studentName: m['Nama Siswa'] || m['studentName'] || '',
                date: m['Tanggal Rawat'] || m['Tanggal'] || m['date'] || '',
                time: m['Waktu/Jam'] || m['time'] || '',
                location: m['Lokasi Penanganan'] || m['Lokasi'] || m['location'] || '',
                symptoms: m['Gejala & Keluhan'] || m['Gejala'] || m['symptoms'] || '',
                diagnosis: m['Diagnosa Medis'] || m['Diagnosa'] || m['diagnosis'] || '',
                treatment: m['Tindakan & Terapi Obat'] || m['Tindakan/Obat'] || m['treatment'] || '',
                restDays: parseInt(m['Lama Istirahat (Hari)'] || m['restDays']) || 0,
                isSickLeave: m['Surat Izin Sakit?'] === 'Ya' || m['Izin Istirahat?'] === 'Ya' || m['isSickLeave'] === true,
                status: m['Status Pemulihan'] || m['status'] || '',
                officer: m['Petugas Medis'] || m['officer'] || '',
                temperature: m['Suhu Tubuh (°C)'] || m['Suhu Tubuh'] || m['temperature'] || '',
                vitalSigns: m['Tanda Vital / Tekanan Darah'] || m['Tanda Vital/Tekanan Darah'] || m['vitalSigns'] || '',
                notes: m['Catatan Medis Tambahan'] || m['Catatan Medis'] || m['notes'] || ''
              }));
            } else if (rawStudents.length > 0) {
              fetchedMedical = [];
            }
          }

          // 8. Prayer Attendance
          let fetchedPrayer: PrayerAttendance[] = prayerAttendance;
          if (Array.isArray(rawPrayer)) {
            if (rawPrayer.length > 0) {
              fetchedPrayer = rawPrayer.map((p: any) => ({
                id: p['ID Presensi'] || p['id'] || `PRAY-${Date.now()}-${Math.random()}`,
                date: p['Tanggal'] || p['date'] || '',
                studentId: p['NISN/ID'] || p['studentId'] || '',
                studentName: p['Nama Siswa'] || p['studentName'] || '',
                class: (p['Kelas'] || p['class'] || 'SD') as any,
                dorm: p['Gedung Asrama'] || p['dorm'] || 'Asrama Terpadu',
                prayerTime: (p['Sesi Presensi'] || p['prayerTime'] || p['session'] || 'Subuh') as any,
                timestamp: p['Waktu Scan'] || p['timestamp'] || p['time'] || '05:00:00',
                status: (p['Status Kehadiran'] || p['Status'] || p['status'] || 'Hadir') as any,
                note: p['Catatan'] || p['note'] || '',
                scannedBy: p['Petugas / Scan By'] || p['scannedBy'] || p['officer'] || ''
              }));
            } else if (rawStudents.length > 0) {
              fetchedPrayer = [];
            }
          }

          // 9. Report Cards
          let fetchedReports: Record<string, ReportCardData> = reports;
          if (Array.isArray(rawReports) && rawReports.length > 0) {
            fetchedReports = {};
            rawReports.forEach((r: any) => {
              const studentId = r['NISN/ID'] || r['studentId'] || '';
              if (studentId) {
                fetchedReports[studentId] = {
                  grades: tryParse(r['Predikat Nilai JSON'] || r['Predikat Nilai (JSON)'], {}),
                  descriptions: tryParse(r['Deskripsi Nilai JSON'] || r['Deskripsi Nilai (JSON)'], {}),
                  specialNote: r['Catatan Perkembangan Khusus'] || r['Catatan Perkembangan'] || r['specialNote'] || '',
                  customCaretaker: r['Wali Asuh Penandatangan'] || r['Wali Asuh TTD'] || r['customCaretaker'] || '',
                  customCaretakerNip: r['NIP Wali Asuh'] || r['customCaretakerNip'] || ''
                };
              }
            });
          }

          // 10. Connecting Journals
          let fetchedConnecting: ConnectingJournal[] = connectingJournals;
          if (Array.isArray(rawConnecting)) {
            if (rawConnecting.length > 0) {
              fetchedConnecting = rawConnecting.map((cj: any) => ({
                id: cj['ID Jurnal'] || cj['id'] || '',
                date: cj['Tanggal'] || cj['date'] || '',
                targetClass: cj['Target Kelas'] || cj['Target/Kelas'] || cj['targetClass'] || 'Klasikal (SD)',
                studentId: cj['NISN/ID Siswa'] || cj['NISN/ID'] || cj['studentId'] || undefined,
                studentName: cj['Nama Siswa'] || cj['studentName'] || undefined,
                subject: cj['Mata Pelajaran'] || cj['subject'] || '',
                teacherName: cj['Nama Guru'] || cj['teacherName'] || '',
                teacherNip: cj['NIP Guru'] || cj['teacherNip'] || '-',
                learningAchievement: cj['Capaian Materi'] || cj['learningAchievement'] || '',
                taskOrder: cj['Task Order Asrama'] || cj['Task Order'] || cj['taskOrder'] || '',
                deadline: cj['Batas Waktu'] || cj['deadline'] || '',
                followUp: cj['Tindak Lanjut'] || cj['followUp'] || '',
                caretakerName: cj['Wali Asuh'] || cj['caretakerName'] || '',
                caretakerNip: cj['NIP Wali Asuh'] || cj['caretakerNip'] || '',
                responseDate: cj['Tanggal Respon'] || cj['Tgl Respon'] || cj['responseDate'] || '',
                status: cj['Status'] || cj['status'] || 'Menunggu Respon',
                notes: cj['Catatan Tambahan'] || cj['notes'] || ''
              }));
              setConnectingJournals(fetchedConnecting);
              saveConnectingJournals(fetchedConnecting);
            } else if (rawStudents.length > 0) {
              fetchedConnecting = [];
              setConnectingJournals([]);
              saveConnectingJournals([]);
            }
          }

          // 11. Menstruation Records
          if (Array.isArray(rawMenstruation)) {
            if (rawMenstruation.length > 0) {
              const fetchedMenstruation: MenstruationRecord[] = rawMenstruation.map((mr: any) => ({
                id: mr['ID Rekam'] || mr['id'] || '',
                studentId: mr['NISN/ID'] || mr['studentId'] || '',
                studentName: mr['Nama Siswa'] || mr['studentName'] || '',
                class: mr['Kelas'] || mr['class'] || '',
                dorm: mr['Asrama'] || mr['dorm'] || '',
                startDate: mr['Mulai Tgl'] || mr['startDate'] || '',
                startTime: mr['Mulai Jam'] || mr['startTime'] || '',
                endDate: mr['Selesai Tgl'] || mr['endDate'] || '',
                endTime: mr['Selesai Jam'] || mr['endTime'] || '',
                durationText: mr['Durasi Haid'] || mr['durationText'] || '',
                purificationDate: mr['Tgl Bersuci'] || mr['purificationDate'] || '',
                purificationTime: mr['Jam Bersuci'] || mr['purificationTime'] || '',
                purificationVerifiedBy: mr['Diverifikasi Oleh'] || mr['purificationVerifiedBy'] || '',
                status: mr['Status Siklus'] || mr['status'] || '',
                symptoms: mr['Keluhan / Gejala'] ? String(mr['Keluhan / Gejala']).split(',').map((s: string) => s.trim()) : [],
                painLevel: mr['Skala Nyeri'] || mr['painLevel'] || '',
                medicineOrCare: mr['Tindakan UKS'] || mr['medicineOrCare'] || '',
                sanitaryPadsProvided: mr['Jml Pembalut'] || mr['sanitaryPadsProvided'] || '',
                readyForWorshipDate: mr['Siap Ibadah Tgl'] || mr['readyForWorshipDate'] || ''
              }));
              setMenstruationRecords(fetchedMenstruation);
              saveMenstruationRecords(fetchedMenstruation);
            } else if (rawStudents.length > 0) {
              setMenstruationRecords([]);
              saveMenstruationRecords([]);
            }
          }

          // 12. Meeting Minutes
          if (Array.isArray(rawMeetingMinutes)) {
            if (rawMeetingMinutes.length > 0) {
              const fetchedMinutes: MeetingMinute[] = rawMeetingMinutes.map((mm: any) => ({
                id: mm['ID Notula'] || mm['id'] || `MIN-${Date.now()}-${Math.random()}`,
                agenda: mm['Agenda Rapat'] || mm['agenda'] || '',
                date: mm['Tanggal'] || mm['date'] || '',
                time: mm['Waktu/Jam'] || mm['time'] || '',
                location: mm['Lokasi'] || mm['location'] || '',
                leader: mm['Pimpinan Rapat'] || mm['leader'] || '',
                attendees: tryParse(mm['Daftar Hadir JSON'], mm.attendees || []),
                decisions: mm['Catatan & Keputusan Rapat'] || mm['decisions'] || mm['notes'] || '',
                status: (mm.status || 'published') as any,
                createdAt: typeof mm.createdAt === 'number' ? mm.createdAt : Date.now(),
                updatedAt: typeof mm.updatedAt === 'number' ? mm.updatedAt : Date.now()
              }));
              setMeetingMinutes(fetchedMinutes);
              saveMeetingMinutes(fetchedMinutes);
            } else if (rawStudents.length > 0) {
              setMeetingMinutes([]);
              saveMeetingMinutes([]);
            }
          }

          // 13. Assessment Results
          let fetchedAssessmentResults: AssessmentResult[] = assessmentResults;
          if (Array.isArray(rawAssessments)) {
            if (rawAssessments.length > 0) {
              fetchedAssessmentResults = rawAssessments.map((a: any) => ({
                id: a['ID Assessment'] || a.id || '',
                date: a['Tanggal'] || a.date || '',
                studentId: a['NISN/ID'] || a.studentId || '',
                studentName: a['Nama Siswa'] || a.studentName || '',
                assessmentType: a['Jenis Assessment'] || a.assessmentType || '',
                score: a['Skor'] || a.score || '',
                category: a['Kategori'] || a.category || '',
                strengths: a['Kelebihan'] || a.strengths || '',
                weaknesses: a['Kekurangan'] || a.weaknesses || '',
                recommendations: a['Rekomendasi'] || a.recommendations || '',
                additionalNotes: a['Catatan Tambahan'] || a.additionalNotes || '',
                fileUrl: a['URL Berkas (Drive)'] || a.fileUrl || '',
                assessor: a['Penguji / Assesor'] || a.assessor || ''
              }));
              setAssessmentResults(fetchedAssessmentResults);
              saveAssessmentResults(fetchedAssessmentResults);
            } else if (rawStudents.length > 0) {
              setAssessmentResults([]);
              saveAssessmentResults([]);
            }
          }

          // 14. Special Cases (Kronologi Kasus Khusus & Handover Shift)
          if (Array.isArray(rawSpecialCases)) {
            if (rawSpecialCases.length > 0) {
              const fetchedSpecial: SpecialChronologyCase[] = rawSpecialCases.map((sc: any) => ({
                id: sc['ID Kasus'] || sc['id'] || '',
                incidentDate: sc['Tanggal Kejadian'] || sc['incidentDate'] || '',
                incidentTime: sc['Waktu'] || sc['incidentTime'] || '',
                caseTitle: sc['Judul Kasus / Pokok Bahasan'] || sc['caseTitle'] || '',
                studentId: sc['NISN/ID'] || sc['studentId'] || '',
                studentName: sc['Nama Siswa'] || sc['studentName'] || '',
                class: sc['Kelas'] || sc['class'] || '',
                dorm: sc['Asrama'] || sc['dorm'] || '',
                shiftType: sc['Tipe Shift'] || sc['shiftType'] || '',
                caseCategory: sc['Kategori Kasus'] || sc['caseCategory'] || '',
                caseSeverity: sc['Tingkat Urgensi'] || sc['caseSeverity'] || 'Biasa',
                status: sc['Status'] || sc['status'] || 'Perlu Tindak Lanjut',
                primaryInvestigator: sc['Petugas Penyerah Shift'] || sc['primaryInvestigator'] || '',
                incomingOfficer: sc['Petugas Penerima Shift'] || sc['incomingOfficer'] || '',
                initialAssessmentSummary: sc['Ringkasan / Uraian Kejadian'] || sc['initialAssessmentSummary'] || '',
                handoverNotes: sc['Handover Notes'] || sc['handoverNotes'] || '',
                shifts: tryParse(sc['Log Riwayat Shift JSON'], [])
              }));
              setSpecialCases(fetchedSpecial);
              saveSpecialChronologyCases(fetchedSpecial);
            } else if (rawStudents.length > 0) {
              setSpecialCases([]);
              saveSpecialChronologyCases([]);
            }
          }

          // 15. Dorm Inspections (Penilaian SOP Kebersihan Asrama)
          if (Array.isArray(rawDormInspections)) {
            if (rawDormInspections.length > 0) {
              const fetchedInspections: DormInspection[] = rawDormInspections.map((di: any) => ({
                id: di['ID Inspeksi'] || di['id'] || '',
                date: di['Tanggal'] || di['date'] || '',
                time: di['Waktu/Jam'] || di['time'] || '',
                dorm: di['Gedung Asrama'] || di['dorm'] || '',
                roomNumber: di['Nomor Kamar'] || di['roomNumber'] || '',
                inspectionType: di['Jenis Inspeksi'] || di['inspectionType'] || 'Inspeksi Rutin Pagi',
                inspectorName: di['Nama Penilai'] || di['inspectorName'] || '',
                inspectorRole: di['Jabatan Penilai'] || di['inspectorRole'] || '',
                inspectorNip: di['NIP Penilai'] || di['inspectorNip'] || '',
                roomLeaderName: di['Ketua Kamar'] || di['roomLeaderName'] || '',
                studentNamesInRoom: di['Daftar Nama Siswa di Kamar'] || di['studentNamesInRoom'] || '',
                totalScore: Number(di['Total Skor (0-100)'] || di['totalScore']) || 0,
                grade: di['Predikat Huruf'] || di['grade'] || 'B',
                gradeLabel: di['Label Predikat'] || di['gradeLabel'] || 'Baik',
                findings: di['Catatan Temuan Khusus'] || di['findings'] || '',
                actionRequired: di['Tindak Lanjut SOP'] || di['actionRequired'] || 'Pertahankan Kerapian (SOP Terpenuhi)',
                actionDeadline: di['Batas Waktu'] || di['actionDeadline'] || '',
                actionNotes: di['Catatan Tambahan'] || di['actionNotes'] || '',
                items: tryParse(di['Detail Skor Kriteria JSON'], []),
                createdAt: di['Terakhir Diperbarui'] || di['createdAt'] || new Date().toISOString()
              }));
              setDormInspections(fetchedInspections);
              saveDormInspections(fetchedInspections);
            } else if (rawStudents.length > 0) {
              setDormInspections([]);
              saveDormInspections([]);
            }
          }

          // 16. Dorm Assets (Inventaris Aset BMN Asrama)
          if (Array.isArray(rawDormAssets)) {
            if (rawDormAssets.length > 0) {
              const fetchedAssets: DormAsset[] = rawDormAssets.map((da: any) => ({
                id: da['ID Aset'] || da['id'] || '',
                assetCode: da['Kode Aset BMN'] || da['assetCode'] || '',
                dormName: da['Nama Gedung Asrama'] || da['dormName'] || '',
                buildingBlock: da['Blok / Lantai'] || da['buildingBlock'] || '',
                roomNumber: da['Nomor Kamar / Ruang'] || da['roomNumber'] || '',
                itemName: da['Nama Barang / Sarana'] || da['itemName'] || '',
                brandSpec: da['Merk / Spesifikasi Teknis'] || da['brandSpec'] || '',
                category: da['Kategori Aset'] || da['category'] || 'Tempat Tidur & Kasur',
                procurementYear: da['Tahun Perolehan'] || da['procurementYear'] || '',
                fundingSource: da['Sumber Anggaran'] || da['fundingSource'] || '',
                totalQuantity: Number(da['Total Unit'] || da['totalQuantity']) || 1,
                goodQuantity: Number(da['Unit Kondisi Baik'] || da['goodQuantity']) || 0,
                damagedQuantity: Number(da['Unit Rusak'] || da['damagedQuantity']) || 0,
                damageSeverity: da['Tingkat Kerusakan'] || da['damageSeverity'] || 'tidak_ada',
                damageStatus: da['Rincian Kerusakan'] || da['damageStatus'] || '',
                gdriveLink: da['Link Foto / Kartu (Drive)'] || da['gdriveLink'] || '',
                actionPlan: da['Rencana Tindak Lanjut'] || da['actionPlan'] || 'Siap Digunakan (Layak)',
                inspectorName: da['Petugas Pendata'] || da['inspectorName'] || '',
                inspectionDate: da['Tanggal Pendataan'] || da['inspectionDate'] || '',
                notes: da['Catatan Tambahan'] || da['notes'] || '',
                createdAt: da['Terakhir Diperbarui'] || da['createdAt'] || new Date().toISOString()
              }));
              setDormAssets(fetchedAssets);
              saveDormAssets(fetchedAssets);
            } else if (rawStudents.length > 0) {
              setDormAssets([]);
              saveDormAssets([]);
            }
          }

          // 17. Official Letters
          if (Array.isArray(rawOfficialLetters) && rawOfficialLetters.length > 0) {
            const fetchedLetters: OfficialLetter[] = rawOfficialLetters.map((ol: any) => ({
              id: ol['ID Surat'] || ol['id'] || '',
              letterType: ol['Jenis Surat'] || ol['letterType'] || 'surat_kronologi_kasus',
              letterNumber: ol['Nomor Surat'] || ol['letterNumber'] || '',
              letterTitle: ol['Perihal / Judul Surat'] || ol['letterTitle'] || '',
              subject: ol['Perihal / Judul Surat'] || ol['letterTitle'] || ol['subject'] || 'Surat Keasramaan',
              letterDate: ol['Tanggal Surat'] || ol['letterDate'] || '',
              letterCity: ol['Kota Surat'] || ol['letterCity'] || 'Palembang',
              recipientName: ol['Nama Penerima'] || ol['recipientName'] || '',
              recipientTitle: ol['Jabatan Penerima'] || ol['recipientTitle'] || '',
              recipientOffice: ol['Instansi Penerima'] || ol['recipientOffice'] || '',
              authorName: ol['Nama Pembuat Surat'] || ol['authorName'] || '',
              authorRole: ol['Jabatan Pembuat'] || ol['authorRole'] || '',
              authorNipOrId: ol['NIP/ID Pembuat'] || ol['authorNipOrId'] || '',
              authorPhone: ol['authorPhone'] || '',
              studentId: ol['NISN/ID Siswa'] || ol['studentId'] || '',
              studentName: ol['Nama Siswa'] || ol['studentName'] || '',
              problemSummary: ol['Ringkasan Permasalahan'] || ol['problemSummary'] || '',
              psychologyTheoryName: ol['Teori Psikologi Anak'] || ol['psychologyTheoryName'] || '',
              psychologyTheoryAnalysis: ol['Analisis Teori Psikologis'] || ol['psychologyTheoryAnalysis'] || '',
              actionsTaken: ol['Tindakan Dilakukan'] || ol['actionsTaken'] || '',
              followUpActions: ol['Rencana Tindak Lanjut'] || ol['followUpActions'] || '',
              supplyPurpose: ol['Tujuan Pengajuan Barang'] || ol['supplyPurpose'] || '',
              supplyTotalEstimatedCost: Number(ol['Total Estimasi Biaya (Rp)'] || ol['supplyTotalEstimatedCost']) || 0,
              fileUrl: ol['URL File PDF (Drive)'] || ol['fileUrl'] || '',
              createdAt: ol['Terakhir Diperbarui'] || ol['createdAt'] || new Date().toISOString()
            }));
            saveOfficialLetters(fetchedLetters);
          }

          // AUTOMATIC SHADOW DATA PREVENTION RECONCILIATION
          const reconciled = reconcileAndSanitizeShadowData(
            activeStudentsList,
            fetchedViolations,
            fetchedCounseling,
            fetchedLeaves,
            fetchedJournals,
            fetchedMedical,
            fetchedPrayer,
            fetchedReports,
            true // purge orphan and invalid records so non-existent data is eliminated
          );

          setStudents(reconciled.students);
          saveStudents(reconciled.students);

          setViolations(reconciled.violations);
          saveViolations(reconciled.violations);

          setCounseling(reconciled.counseling);
          saveCounseling(reconciled.counseling);

          setLeaves(reconciled.leaves);
          saveLeaves(reconciled.leaves);

          setDailyJournals(reconciled.dailyJournals);
          saveDailyJournals(reconciled.dailyJournals);

          setMedicalRecords(reconciled.medicalRecords);
          saveMedicalRecords(reconciled.medicalRecords);

          setPrayerAttendance(reconciled.prayerAttendance);
          savePrayerAttendance(reconciled.prayerAttendance);

          setReports(reconciled.reports);
          saveReports(reconciled.reports);

          const nowIso = new Date().toISOString();
          saveLastSyncTime(nowIso);
          setLastSyncTime(nowIso);

          setConnectionStatus('online');
          setLastPingTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

          // 6-PILLAR DATA INTEGRITY AUDITING & VERIFICATION
          const integrityReport = verifyDataIntegrity(
            {
              students: reconciled.students,
              violations: reconciled.violations,
              counseling: reconciled.counseling,
              leaves: reconciled.leaves,
              dailyJournals: reconciled.dailyJournals,
              medicalRecords: reconciled.medicalRecords,
              prayerAttendance: reconciled.prayerAttendance,
              reports: reconciled.reports,
              connectingJournals: fetchedConnecting,
              meetingMinutes: rawMeetingMinutes.length > 0 ? meetingMinutes : [],
              menstruationRecords,
              dormInspections,
              dormAssets,
              specialChronologies: specialCases
            },
            previousCounts,
            reconciled.stats,
            config
          );

          saveLastIntegrityReport(integrityReport);
          setLastIntegrityReport(integrityReport);

          // Tampilkan notifikasi ringkasan data yang berhasil disinkronkan langsung dari Google Sheet
          if (rawStudents.length > 0) {
            showToast(
              'Sinkronisasi Sheet Selesai',
              `Database berhasil disesuaikan dengan Google Sheet! (${reconciled.students.length} siswa, ${reconciled.violations.length} pelanggaran, ${reconciled.counseling.length} konseling terverifikasi).`,
              'success',
              {
                label: 'Lihat Rincian Audit',
                onClick: () => setIsIntegrityModalOpen(true)
              },
              6000
            );
          } else {
            showToast(
              'Sinkronisasi Cloud Terhubung',
              'Terhubung ke Google Sheet. Belum ada entri siswa baru di Sheet, data lokal tetap dipertahankan.',
              'info'
            );
          }
          
          // Auto trigger backup after successful sync
          backupDatabaseToDrive();
        } else if (isManual) {
          showToast('Sinkronisasi Tertolak', resJson.message || 'Respon dari script backend gagal.', 'error');
        }
      } catch (err) {
        setConnectionStatus('offline');
        if (isManual) {
          showToast('Mode Offline', 'Gagal menghubungi database cloud. Aplikasi tetap beroperasi lokal.', 'warning');
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [
      config,
      showToast,
      students,
      violations,
      counseling,
      leaves,
      dailyJournals,
      medicalRecords,
      prayerAttendance,
      reports,
      connectingJournals,
      meetingMinutes,
      menstruationRecords,
      dormInspections,
      dormAssets,
      specialCases,
      psychologicalAssessments,
      backupDatabaseToDrive
    ]
  );

  // --- Real-Time Connection Ping Check ---
  const checkConnection = useCallback(async () => {
    if (!config.googleScriptUrl) {
      setConnectionStatus('offline');
      return;
    }

    setConnectionStatus('checking');
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(`${config.googleScriptUrl}?action=ping`, {
        method: 'GET',
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        setConnectionStatus('online');
        const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastPingTime(nowTime);
      } else {
        setConnectionStatus('offline');
      }
    } catch (err) {
      setConnectionStatus('offline');
    }
  }, [config.googleScriptUrl]);

  // Sync on initial mount & periodic real-time connection check
  useEffect(() => {
    if (config.googleScriptUrl) {
      checkConnection();
      syncCloudData(false);
    } else {
      setConnectionStatus('offline');
    }

    const interval = setInterval(() => {
      if (config.googleScriptUrl) {
        checkConnection();
      }
    }, 30000); // Check connection every 30 seconds

    const handleOnline = () => {
      if (config.googleScriptUrl) checkConnection();
    };
    const handleOffline = () => {
      setConnectionStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.googleScriptUrl]);

  const handlePurgeDummyAndReload = useCallback(async () => {
    const confirmed = await askConfirm(
      'Hapus Data Dummy & Muat Database Google Sheet',
      'Tindakan ini akan menghapus semua sisa data dummy / data shadow lokal di browser Anda dan memuat data murni secara langsung dari Google Sheet. Lanjutkan?'
    );
    if (!confirmed) return;

    purgeAllDummyData();
    setStudents([]);
    setViolations([]);
    setCounseling([]);
    setLeaves([]);
    setDailyJournals([]);
    setConnectingJournals([]);
    setMeetingMinutes([]);
    setMedicalRecords([]);
    setPrayerAttendance([]);
    setMenstruationRecords([]);
    setReports({});
    setSpecialCases([]);
    setDormInspections([]);
    setDormAssets([]);
    setPsychologicalAssessments([]);
    showToast('Data Dummy Dihapus', 'Semua data dummy berhasil dibersihkan. Mengambil database murni dari Google Sheet...', 'info');
    await syncCloudData(true);
  }, [askConfirm, showToast, syncCloudData]);

  return (
    <div className="glass-app-canvas glass-ui bg-[#F4F4F6] dark:bg-[#0C0C0E] text-[#111111] dark:text-zinc-100 min-h-screen flex flex-col font-sans selection:bg-[#111111] selection:text-white">
      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Confirmation Dialog Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={() => handleConfirmResolve(true)}
        onCancel={() => handleConfirmResolve(false)}
      />

      {/* Data Integrity Verification Modal */}
      <DataIntegrityModal
        isOpen={isIntegrityModalOpen}
        onClose={() => setIsIntegrityModalOpen(false)}
        report={lastIntegrityReport}
        onReverify={() => syncCloudData(true)}
        isVerifying={isSyncing}
        onShowToast={showToast}
      />

      {/* Login Screen Modal */}
      <AnimatePresence>
        {!isLoggedIn && (
          <LoginModal 
            isLoggedIn={isLoggedIn}
            users={userAccounts}
            onLoginSuccess={handleLoginSuccess} 
            onOpenStudentAssessment={() => setIsStudentAssessmentModalOpen(true)}
            onOpenTutorialVideo={() => setIsTutorialVideoOpen(true)}
            onOpenCienaProposal={() => setIsCienaProposalOpen(true)}
            glassTheme={glassTheme}
            onToggleGlassTheme={handleToggleGlassTheme}
          />
        )}
      </AnimatePresence>

      {/* Main Row Container */}
      <div className="flex flex-col md:flex-row min-h-screen flex-1 relative">
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            if (tab === 'user-accounts') {
              setUserAccountsSubTab('profile');
            }
            setActiveTab(tab);
          }}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          isCollapsedDesktop={isCollapsedDesktop}
          onToggleCollapseDesktop={() => setIsCollapsedDesktop((prev) => !prev)}
          onLogout={handleLogout}
          userRole={userRole}
          currentUser={currentUser}
          enableSpecialChronology={config.enableSpecialChronology}
          sidebarOrder={config.sidebarOrder}
        />

        {/* Main Content Workspace Panel (Inset Rounded Frosted White Sheet inside Royal Navy Frame) */}
        <main className="flex-1 flex flex-col min-w-0 evergreen-workspace md:my-3 md:mr-3 md:rounded-[28px] md:shadow-[0_20px_60px_rgba(15,23,42,0.28)] md:border md:border-white/75 dark:md:border-slate-700/40 overflow-x-clip">
          <Header
            activeTabTitle={tabTitles[activeTab] || 'Dashboard'}
            config={effectiveConfig}
            isSyncing={isSyncing}
            onSync={() => syncCloudData(true)}
            onToggleMobileSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            onToggleCollapseDesktop={() => setIsCollapsedDesktop((prev) => !prev)}
            onNavigateTab={setActiveTab}
            onQuickActionViolation={() => {
              setActiveTab('violations');
              setIsViolationModalOpenExternal(true);
            }}
            pendingCount={
              connectingJournals.filter((j) => j.status === 'Menunggu Respon').length +
              leaves.filter((l) => l.status === 'Active').length
            }
            onLogout={handleLogout}
            userRole={userRole}
            currentUser={currentUser}
            onOpenUserAccounts={(subTab = 'profile') => {
              setUserAccountsSubTab(isSuperAdmin ? subTab : 'profile');
              setActiveTab('user-accounts');
            }}
            onOpenDriveModal={() => setIsDriveModalOpen(true)}
            onOpenTutorialVideo={() => setIsTutorialVideoOpen(true)}
            connectionStatus={connectionStatus}
            lastPingTime={lastPingTime}
            lastPushTime={lastPushTime}
            printBranch={printBranch}
            onSetPrintBranch={setPrintBranch}
            lastSyncTime={lastSyncTime}
            lastIntegrityReport={lastIntegrityReport}
            onOpenIntegrityReport={() => setIsIntegrityModalOpen(true)}
            onCheckConnection={checkConnection}
            onShowToast={showToast}
            glassTheme={glassTheme}
            onToggleGlassTheme={handleToggleGlassTheme}
          />

          <div className="flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pb-24 md:px-6 md:pb-8 space-y-5 overflow-y-auto overflow-x-hidden">
            {currentUser?.mustChangePassword && activeTab !== 'user-accounts' && (
              <div className="no-print bg-amber-50 dark:bg-amber-500/12 border border-amber-200 dark:border-amber-500/30 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <p className="font-medium leading-snug">
                    Akun <strong>{currentUser.fullName}</strong> masih memakai sandi awal standar (<strong>313131</strong>). Segera ubah kata sandi pribadi Anda demi keamanan data.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUserAccountsSubTab('profile');
                    setActiveTab('user-accounts');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700 text-white font-semibold text-xs shrink-0 cursor-pointer transition-all shadow-xs"
                >
                  Ubah Password Sekarang
                </button>
              </div>
            )}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="w-full h-full"
              >
                {activeTab === 'dashboard' && (
              <DashboardTab
                students={studentsWithViolationCounts}
                violations={violations}
                counseling={counseling}
                leaves={leaves}
                medicalRecords={medicalRecords}
                connectingJournals={connectingJournals}
                announcement={announcement}
                userRole={userRole}
                currentUser={currentUser}
                glassTheme={glassTheme}
                onOpenViolationModal={() => {
                  setActiveTab('violations');
                  setIsViolationModalOpenExternal(true);
                }}
                onOpenLeaveModal={() => {
                  setActiveTab('leaves');
                  setIsLeaveModalOpenExternal(true);
                }}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'live-monitor' && (
              <LiveMonitorTab
                students={studentsWithViolationCounts}
                prayerAttendance={prayerAttendance}
                violations={violations}
                specialCases={specialCases}
                medicalRecords={medicalRecords}
                leaves={leaves}
                menstruationRecords={menstruationRecords}
                config={effectiveConfig}
                onNavigateTab={setActiveTab}
                onShowToast={showToast}
                onSyncCloud={() => syncCloudData(true)}
              />
            )}

            {activeTab === 'profile' && (
              <StudentProfileTab
                students={studentsWithViolationCounts}
                violations={violations}
                dailyJournals={dailyJournals}
                reports={reports}
                counseling={counseling}
                medicalRecords={medicalRecords}
                leaves={leaves}
                prayerAttendance={prayerAttendance}
                menstruationRecords={menstruationRecords}
                psychologicalAssessments={psychologicalAssessments}
                onStartPsychologicalTest={(sid) => {
                  setPortalStudentId(sid);
                  setIsStudentAssessmentModalOpen(true);
                }}
                config={effectiveConfig}
                currentUser={currentUser}
                initialStudentId={profileStudentId}
                onSaveStudent={handleSaveStudent}
                onDeleteStudent={handleDeleteStudent}
                onSaveJournal={handleSaveJournal}
                onSaveViolation={handleSaveViolation}
                onDeleteViolation={handleDeleteViolation}
                onNavigateTab={setActiveTab}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
              />
            )}

            {(activeTab === 'prayer-attendance' || activeTab === 'checklist') && (
              <PrayerAttendanceTab
                students={studentsWithViolationCounts}
                prayerAttendance={prayerAttendance}
                onSavePrayerAttendance={handleSavePrayerAttendance}
                onSaveStudent={handleSaveStudent}
                dailyJournals={dailyJournals}
                onSaveJournal={handleSaveJournal}
                onDeleteJournal={handleDeleteJournal}
                leaves={leaves}
                medicalRecords={medicalRecords}
                config={effectiveConfig}
                initialSubTab={activeTab === 'checklist' ? 'checklist' : 'face'}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
                onSync={pushPrayerAttendanceToCloud}
                isSyncing={isSyncing}
                currentUserName={currentUser?.fullName}
                menstruationRecords={menstruationRecords}
                violations={violations}
                onSaveViolation={handleSaveViolation}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'menstruation' && (
              <MenstruationTrackingTab
                students={studentsWithViolationCounts}
                records={menstruationRecords}
                config={effectiveConfig}
                userRole={userRole}
                currentUser={currentUser}
                onSaveRecord={handleSaveMenstruationRecord}
                onDeleteRecord={handleDeleteMenstruationRecord}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
              />
            )}

            {activeTab === 'students' && userRole === 'admin' && (
              <StudentsTab
                students={studentsWithViolationCounts}
                violations={violations}
                counseling={counseling}
                config={effectiveConfig}
                studentDbLogs={studentDbLogs}
                lastSavedAt={lastStudentDbSaveAt}
                onSaveStudent={handleSaveStudent}
                onDeleteStudent={handleDeleteStudent}
                onBulkImportStudents={handleBulkImportStudents}
                onSaveStudentDatabase={handleSaveStudentDatabase}
                onRecordStudentExportLog={handleRecordStudentExportLog}
                onClearStudentDbLogs={handleClearStudentDbLogs}
                onOpenViolationForStudent={(sid) => {
                  setActiveTab('violations');
                  setIsViolationModalOpenExternal(true);
                }}
                onOpenCounselingForStudent={(sid) => {
                  setActiveTab('counseling');
                }}
                onOpenProfileForStudent={(sid) => {
                  setProfileStudentId(sid);
                  setActiveTab('profile');
                }}
                onSaveViolation={handleSaveViolation}
                onSaveConnectingJournal={handleSaveConnectingJournal}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
              />
            )}

            {(activeTab === 'violations' || activeTab === 'counseling') && (
              <DisciplineAndCounselingTab
                students={studentsWithViolationCounts}
                violations={violations}
                counseling={counseling}
                config={effectiveConfig}
                initialSubTab={activeTab === 'counseling' ? 'counseling' : 'violations'}
                onSaveViolation={handleSaveViolation}
                onDeleteViolation={handleDeleteViolation}
                onSaveCounseling={handleSaveCounseling}
                onDeleteCounseling={handleDeleteCounseling}
                onUpdateCounselingStatus={handleUpdateCounselingStatus}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
                isViolationModalOpenExternal={isViolationModalOpenExternal}
                onCloseExternalModal={() => setIsViolationModalOpenExternal(false)}
                currentUserName={currentUser?.fullName}
                currentUser={currentUser}
              />
            )}

            {activeTab === 'leaves' && (
              <LeavesTab
                students={studentsWithViolationCounts}
                leaves={leaves}
                config={effectiveConfig}
                currentUser={currentUser}
                onSaveLeave={handleSaveLeave}
                onDeleteLeave={handleDeleteLeave}
                onUpdateStatus={handleUpdateLeaveStatus}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
                isModalOpenExternal={isLeaveModalOpenExternal}
                onCloseExternalModal={() => setIsLeaveModalOpenExternal(false)}
              />
            )}

            {activeTab === 'medical' && (
              <MedicalTab
                students={studentsWithViolationCounts}
                records={medicalRecords}
                onSaveRecord={handleSaveMedicalRecord}
                onDeleteRecord={handleDeleteMedicalRecord}
                config={effectiveConfig}
                currentUser={currentUser}
                onReconcileShadowData={handleReconcileShadowData}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'connecting-journal' && (
              <ConnectingJournalTab
                connectingJournals={connectingJournals}
                students={studentsWithViolationCounts}
                config={effectiveConfig}
                userRole={userRole}
                currentUser={currentUser}
                onSaveJournal={handleSaveConnectingJournal}
                onDeleteJournal={handleDeleteConnectingJournal}
                onRespondJournal={handleRespondConnectingJournal}
                showToast={showToast}
                askConfirm={askConfirm}
              />
            )}

            {activeTab === 'dorm-inspection' && (
              <DormInspectionTab
                config={effectiveConfig}
                students={studentsWithViolationCounts}
                inspections={dormInspections}
                onSaveInspection={handleSaveDormInspection}
                onDeleteInspection={handleDeleteDormInspection}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
                userRole={userRole}
                currentUser={currentUser}
              />
            )}

            {activeTab === 'dorm-asset' && (
              <DormAssetTab
                config={effectiveConfig}
                assets={dormAssets}
                onSaveAsset={handleSaveDormAsset}
                onDeleteAsset={handleDeleteDormAsset}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
                userRole={userRole}
                currentUser={currentUser}
              />
            )}

            {activeTab === 'meeting-minutes' && (
              <MeetingMinutesTab 
                showToast={showToast} 
                askConfirm={askConfirm} 
                config={effectiveConfig}
                currentUser={currentUser}
                meetingMinutes={meetingMinutes}
                onSaveMinute={handleSaveMeetingMinute}
                onDeleteMinute={handleDeleteMeetingMinute}
              />
            )}

            {(activeTab === 'report-card' || activeTab === 'recap' || activeTab === 'kemensos-report') && userRole === 'admin' && (
              <ReportAndRecapTab
                students={studentsWithViolationCounts}
                violations={violations}
                counseling={counseling}
                leaves={leaves}
                medicalRecords={medicalRecords}
                prayerAttendance={prayerAttendance}
                reports={reports}
                config={effectiveConfig}
                initialSubTab={activeTab === 'kemensos-report' ? 'kemensos-report' : activeTab === 'recap' ? 'recap' : 'report-card'}
                onSaveReport={handleSaveReport}
                onSaveConfig={handleSaveConfig}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'special-chronology' && (
              <SpecialChronologyTab
                students={studentsWithViolationCounts}
                violations={violations}
                leaves={leaves}
                medicalRecords={medicalRecords}
                cases={specialCases}
                config={effectiveConfig}
                currentUser={currentUser}
                printBranch={printBranch}
                onSaveCase={handleSaveSpecialCase}
                onDeleteCase={handleDeleteSpecialCase}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
              />
            )}

            {activeTab === 'kemensos-logging' && (
              <KemensosLoggingTab
                students={studentsWithViolationCounts}
                config={effectiveConfig}
                currentUser={currentUser}
                logRecords={kemensosLogRecords}
                onSaveLogRecord={handleSaveKemensosLogRecord}
                onDeleteLogRecord={handleDeleteKemensosLogRecord}
                onReplaceAllLogRecords={handleReplaceAllKemensosLogRecords}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
              />
            )}

            {activeTab === 'letter-generator' && (
              <LetterGeneratorTab
                students={studentsWithViolationCounts}
                prayerAttendance={prayerAttendance}
                config={effectiveConfig}
                currentUser={currentUser}
                onShowToast={showToast}
                initialStudentId={profileStudentId}
              />
            )}

            {activeTab === 'psychology' && (
              <PsychologicalAssessmentTab
                students={studentsWithViolationCounts}
                assessments={psychologicalAssessments}
                assessmentResults={assessmentResults}
                onSaveAssessmentResult={handleSaveAssessmentResult}
                onDeleteAssessmentResult={handleDeleteAssessmentResult}
                onSaveAssessment={handleSavePsychologicalAssessment}
                onDeleteAssessment={handleDeletePsychologicalAssessment}
                config={effectiveConfig}
                onOpenCounselingWithContext={(sid, contextNotes) => {
                  setProfileStudentId(sid);
                  setActiveTab('counseling');
                  setIsViolationModalOpenExternal(true);
                }}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'user-accounts' && currentUser && (
              <UserAccountsTab
                currentUser={currentUser}
                users={userAccounts}
                config={effectiveConfig}
                initialSubTab={isSuperAdmin ? userAccountsSubTab : 'profile'}
                onUpdateUsers={handleUpdateUserAccounts}
                onShowToast={showToast}
                onAskConfirm={askConfirm}
              />
            )}

            {activeTab === 'settings' && isSuperAdmin && (
              <SettingsTab
                config={config}
                onSaveConfig={handleSaveConfig}
                onShowToast={showToast}
                lastSyncTime={lastSyncTime}
                onSync={() => syncCloudData(true)}
                isSyncing={isSyncing}
              />
            )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {isLoggedIn && (
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenMenu={() => setIsMobileSidebarOpen(true)}
        />
      )}

      {/* Portal Self-Access Modal (Accessible from Login & Anywhere) */}
      <StudentAssessmentPortalModal
        isOpen={isStudentAssessmentModalOpen}
        onClose={() => {
          setIsStudentAssessmentModalOpen(false);
          setPortalStudentId(undefined);
        }}
        students={studentsWithViolationCounts}
        onSaveAssessment={handleSavePsychologicalAssessment}
        preselectedStudentId={portalStudentId}
        onShowToast={showToast}
      />

      {/* Google Drive JSON Storage & Google Picker Modal */}
      <GoogleDriveSyncModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        onDatabaseRestored={handleDatabaseRestoredFromDrive}
        onShowToast={showToast}
        onAskConfirm={askConfirm}
      />

      {/* Video Ilustrasi Penggunaan Aplikasi Modal (HD Canvas + Download) */}
      <AppTutorialVideoModal
        isOpen={isTutorialVideoOpen}
        onClose={() => setIsTutorialVideoOpen(false)}
        initialTrack={
          !isLoggedIn
            ? 'overview'
            : activeTab === 'special-chronology'
            ? 'shift-handover'
            : activeTab === 'violations' || activeTab === 'counseling'
            ? 'case-report'
            : 'overview'
        }
        currentUserName={currentUser?.fullName}
        totalUsers={userAccounts.filter((u) => u.isActive).length}
        users={userAccounts}
        onOpenCienaProposal={() => {
          setIsTutorialVideoOpen(false);
          setIsCienaProposalOpen(true);
        }}
        onShowToast={showToast}
      />

      {/* Proposal & Dek Presentasi Lomba Ciena Solutions Challenge (UNESCO) */}
      <CienaProposalModal
        isOpen={isCienaProposalOpen}
        onClose={() => setIsCienaProposalOpen(false)}
        presenterName={currentUser?.fullName}
        onShowToast={showToast}
      />
    </div>
  );
}
