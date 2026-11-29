import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import QRCode from 'qrcode';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Student,
  PrayerAttendance,
  Leave,
  MedicalRecord,
  DailyJournal,
  AppConfig,
  MenstruationRecord,
  Violation
} from '../types';
import { ChecklistTab } from './ChecklistTab';
import { playAttendanceVoice, playChimeBeep, primeAttendanceAudio } from '../utils/attendanceAudio';
import { FaceAttendanceScanner } from './FaceAttendanceScanner';
import { FaceRegistrationModal } from './FaceRegistrationModal';
import { removeCachedStudentDescriptor } from '../services/faceRecognitionService';
import {
  QrCode,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Clock,
  UserX,
  Search,
  Printer,
  Download,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  RefreshCw,
  Award,
  Layers,
  GraduationCap,
  ShieldCheck,
  Check,
  Zap,
  Calendar,
  FileSpreadsheet,
  SwitchCamera,
  Smartphone,
  UserCheck,
  Users,
  CheckSquare,
  Square,
  Filter,
  ListFilter,
  Cpu,
  Radio,
  HardDrive,
  Terminal,
  Settings,
  Plug,
  Unplug,
  Copy,
  Code2,
  Laptop,
  Usb,
  Utensils,
  Coffee,
  Sun,
  Moon,
  Bookmark,
  Trash2,
  Lock,
  Unlock,
  ShieldAlert
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generateAllStudentCardsPDF, generateStudentCardSheetA4PDF, generatePrayerAttendanceReportPDF } from '../services/pdfGenerator';
import { downloadStudentCardPNG, downloadMultipleCardsPNG } from '../services/pngGenerator';
import { getCanonicalDormName, getDormKey } from '../utils/dormHelper';

export interface AttendanceSessionItem {
  id: string;
  name: string;
  category: 'Sholat' | 'Makan' | 'Kegiatan';
  icon: string;
  badgeBg: string;
  badgeText: string;
  defaultTimeRange: string;
}

export const ATTENDANCE_SESSIONS: AttendanceSessionItem[] = [
  // Sesi Sholat Berjamaah
  { id: 'Subuh', name: 'Sholat Subuh', category: 'Sholat', icon: '🕌', badgeBg: 'bg-emerald-50 border-emerald-200', badgeText: 'text-emerald-700', defaultTimeRange: '04:30 - 05:45' },
  { id: 'Dhuha', name: 'Sholat Dhuha', category: 'Sholat', icon: '☀️', badgeBg: 'bg-amber-50 border-amber-200', badgeText: 'text-amber-700', defaultTimeRange: '07:00 - 08:30' },
  { id: 'Dzuhur', name: 'Sholat Dzuhur', category: 'Sholat', icon: '🕌', badgeBg: 'bg-emerald-50 border-emerald-200', badgeText: 'text-emerald-700', defaultTimeRange: '12:00 - 13:15' },
  { id: 'Ashar', name: 'Sholat Ashar', category: 'Sholat', icon: '🕌', badgeBg: 'bg-emerald-50 border-emerald-200', badgeText: 'text-emerald-700', defaultTimeRange: '15:15 - 16:30' },
  { id: 'Maghrib', name: 'Sholat Maghrib', category: 'Sholat', icon: '🕌', badgeBg: 'bg-emerald-50 border-emerald-200', badgeText: 'text-emerald-700', defaultTimeRange: '18:00 - 19:15' },
  { id: 'Isya', name: 'Sholat Isya', category: 'Sholat', icon: '🕌', badgeBg: 'bg-emerald-50 border-emerald-200', badgeText: 'text-emerald-700', defaultTimeRange: '19:15 - 20:30' },
  { id: 'Tahajjud / Qiyamul Lail', name: 'Tahajjud / Qiyamul Lail', category: 'Sholat', icon: '🌙', badgeBg: 'bg-indigo-50 border-indigo-200', badgeText: 'text-indigo-700', defaultTimeRange: '03:15 - 04:30' },

  // Sesi Makan (Ruang Makan & Dapur Asrama)
  { id: 'Sarapan Pagi', name: 'Makan Pagi (Sarapan)', category: 'Makan', icon: '🍳', badgeBg: 'bg-orange-50 border-orange-200', badgeText: 'text-orange-700', defaultTimeRange: '06:00 - 07:15' },
  { id: 'Makan Siang', name: 'Makan Siang', category: 'Makan', icon: '🍱', badgeBg: 'bg-amber-50 border-amber-200', badgeText: 'text-amber-800', defaultTimeRange: '12:30 - 13:45' },
  { id: 'Makan Malam', name: 'Makan Malam', category: 'Makan', icon: '🍲', badgeBg: 'bg-red-50 border-red-200', badgeText: 'text-red-700', defaultTimeRange: '18:30 - 20:00' },
  { id: 'Sahur', name: 'Makan Sahur (Puasa)', category: 'Makan', icon: '🥣', badgeBg: 'bg-purple-50 border-purple-200', badgeText: 'text-purple-700', defaultTimeRange: '03:30 - 04:30' },
  { id: 'Buka Puasa', name: 'Buka Puasa / Ta\'jil', category: 'Makan', icon: '🌴', badgeBg: 'bg-amber-50 border-amber-200', badgeText: 'text-amber-700', defaultTimeRange: '18:00 - 18:45' },
  { id: 'Snack / Ekstra Gizi', name: 'Snack Sore / Ekstra Nutrisi', category: 'Makan', icon: '🥛', badgeBg: 'bg-sky-50 border-sky-200', badgeText: 'text-sky-700', defaultTimeRange: '16:30 - 17:15' },

  // Sesi Kegiatan Asrama
  { id: 'Kajian / Kegiatan', name: 'Kajian / Halaqah Qur\'an', category: 'Kegiatan', icon: '📖', badgeBg: 'bg-blue-50 border-blue-200', badgeText: 'text-blue-700', defaultTimeRange: '19:45 - 20:45' },
  { id: 'Apel / Baris Asrama', name: 'Apel Pagi / Malam Asrama', category: 'Kegiatan', icon: '📢', badgeBg: 'bg-slate-100 border-slate-300', badgeText: 'text-slate-700', defaultTimeRange: '06:30 / 21:00' },
  { id: 'Kebersihan / Ro\'an', name: 'Kerja Bakti / Ro\'an Asrama', category: 'Kegiatan', icon: '🧹', badgeBg: 'bg-teal-50 border-teal-200', badgeText: 'text-teal-700', defaultTimeRange: '08:00 - 10:00' },
];

export const getSessionDef = (sessionId: string): AttendanceSessionItem => {
  const found = ATTENDANCE_SESSIONS.find((s) => s.id === sessionId || s.name === sessionId);
  if (found) return found;
  if (
    sessionId.toLowerCase().includes('makan') ||
    sessionId.toLowerCase().includes('sarapan') ||
    sessionId.toLowerCase().includes('sahur') ||
    sessionId.toLowerCase().includes('puasa') ||
    sessionId.toLowerCase().includes('snack')
  ) {
    return {
      id: sessionId,
      name: sessionId,
      category: 'Makan',
      icon: '🍽️',
      badgeBg: 'bg-orange-50 border-orange-200',
      badgeText: 'text-orange-700',
      defaultTimeRange: '-'
    };
  }
  if (
    sessionId.toLowerCase().includes('sholat') ||
    sessionId.toLowerCase().includes('subuh') ||
    sessionId.toLowerCase().includes('dzuhur') ||
    sessionId.toLowerCase().includes('ashar') ||
    sessionId.toLowerCase().includes('maghrib') ||
    sessionId.toLowerCase().includes('isya') ||
    sessionId.toLowerCase().includes('tahajjud') ||
    sessionId.toLowerCase().includes('dhuha')
  ) {
    return {
      id: sessionId,
      name: sessionId,
      category: 'Sholat',
      icon: '🕌',
      badgeBg: 'bg-emerald-50 border-emerald-200',
      badgeText: 'text-emerald-700',
      defaultTimeRange: '-'
    };
  }
  return {
    id: sessionId,
    name: sessionId,
    category: 'Kegiatan',
    icon: '📋',
    badgeBg: 'bg-blue-50 border-blue-200',
    badgeText: 'text-blue-700',
    defaultTimeRange: '-'
  };
};

export const getSuggestedSession = (): string => {
  const hour = new Date().getHours();
  const minute = new Date().getMinutes();
  const timeNum = hour + minute / 60;

  if (timeNum >= 3.0 && timeNum < 4.5) return 'Sahur';
  if (timeNum >= 4.5 && timeNum < 6.0) return 'Subuh';
  if (timeNum >= 6.0 && timeNum < 7.5) return 'Sarapan Pagi';
  if (timeNum >= 7.5 && timeNum < 11.5) return 'Dhuha';
  if (timeNum >= 11.5 && timeNum < 12.75) return 'Dzuhur';
  if (timeNum >= 12.75 && timeNum < 14.5) return 'Makan Siang';
  if (timeNum >= 14.5 && timeNum < 17.0) return 'Ashar';
  if (timeNum >= 17.0 && timeNum < 18.5) return 'Maghrib';
  if (timeNum >= 18.5 && timeNum < 19.75) return 'Makan Malam';
  if (timeNum >= 19.75 && timeNum < 21.5) return 'Isya';
  return 'Isya';
};

interface PrayerAttendanceTabProps {
  students: Student[];
  prayerAttendance: PrayerAttendance[];
  onSavePrayerAttendance: (records: PrayerAttendance[]) => void;
  dailyJournals?: DailyJournal[];
  onSaveJournal?: (journal: DailyJournal) => void;
  onDeleteJournal?: (id: string) => void;
  leaves: Leave[];
  medicalRecords: MedicalRecord[];
  config: AppConfig;
  initialSubTab?: 'face' | 'scanner' | 'cards' | 'checklist' | 'recap';
  onSaveStudent?: (student: Student, isEdit: boolean) => void;
  onShowToast?: (title: string, message: string, type: 'success' | 'warning' | 'error' | 'info') => void;
  onAskConfirm?: (title: string, message: string) => Promise<boolean>;
  onSync?: () => void;
  isSyncing?: boolean;
  currentUserName?: string;
  menstruationRecords?: MenstruationRecord[];
  violations?: Violation[];
  onSaveViolation?: (violation: Violation, isEdit: boolean) => void;
  onNavigateTab?: (tab: string) => void;
}

interface StudentQRCodeProps {
  student: Student;
  payloadFormat?: 'id' | 'json';
  existingUrl?: string;
  className?: string;
  size?: number;
}

const StudentQRCode: React.FC<StudentQRCodeProps> = ({
  student,
  payloadFormat = 'id',
  existingUrl,
  className = 'w-16 h-16 object-contain',
  size = 400
}) => {
  const [dataUrl, setDataUrl] = useState<string>(existingUrl || '');

  useEffect(() => {
    if (existingUrl) {
      setDataUrl(existingUrl);
      return;
    }

    let isMounted = true;
    const studentKey = String(student?.id || '').trim();
    if (!studentKey) return;

    const qrPayload =
      payloadFormat === 'json'
        ? JSON.stringify({ id: studentKey, name: student.name, class: student.class, dorm: student.dorm })
        : studentKey;

    QRCode.toDataURL(qrPayload, {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#020617',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (isMounted) setDataUrl(url);
      })
      .catch((err) => {
        console.error('Gagal generate QR Code untuk student', student?.id, err);
      });

    return () => {
      isMounted = false;
    };
  }, [student, payloadFormat, existingUrl, size]);

  if (!dataUrl) {
    return (
      <div className={`bg-slate-200 animate-pulse rounded flex items-center justify-center text-[8px] font-mono text-slate-500 ${className}`}>
        QR...
      </div>
    );
  }

  return <img src={dataUrl} alt={`QR-${student?.id || ''}`} className={className} />;
};

interface StudentCardFrontProps {
  student: Student;
  config: AppConfig;
  qrPayloadFormat?: 'id' | 'json';
  qrUrl?: string;
  theme?: 'dark' | 'light';
  isPrint?: boolean;
  showCropMarks?: boolean;
}

const StudentCardFront: React.FC<StudentCardFrontProps> = ({
  student,
  config,
  qrPayloadFormat = 'id',
  qrUrl,
  theme = 'dark',
  isPrint = false,
  showCropMarks = false
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden select-none box-border ${
        isPrint
          ? `cr80-card-print p-[2.5mm] ${
              isDark
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-900 border border-slate-300'
            } ${showCropMarks ? 'ring-1 ring-slate-400' : ''}`
          : `w-full aspect-[85.6/54] p-3 ${
              isDark
                ? 'bg-slate-900 text-white rounded-2xl shadow-xl'
                : 'bg-white text-slate-900 border border-slate-200 rounded-2xl shadow-md'
            }`
      }`}
      style={isPrint ? { pageBreakInside: 'avoid', breakInside: 'avoid' } : undefined}
    >
      {/* Card Header Simple Banner */}
      <div className="flex items-center justify-between pb-1 mb-1 relative z-10">
        <div className="flex items-center gap-1.5 min-w-0">
          {config.logoKiriUrl ? (
            <img
              src={config.logoKiriUrl}
              alt="Logo"
              className="w-5 h-5 object-contain flex-shrink-0"
            />
          ) : (
            <GraduationCap className={`w-5 h-5 flex-shrink-0 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} />
          )}
          <div className="min-w-0 leading-tight">
            <h4
              className={`font-black text-[7.5px] uppercase tracking-wider truncate ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              KEMENTERIAN SOSIAL RI
            </h4>
            <p className={`text-[6px] font-bold uppercase truncate ${isDark ? 'text-sky-200' : 'text-sky-800'}`}>
              PUSAT PENDIDIKAN & PELATIHAN PROFESI
            </p>
            <p className={`text-[6.5px] font-extrabold uppercase truncate ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
              SEKOLAH RAKYAT TERINTEGRASI 31
            </p>
          </div>
        </div>
        <span
          className={`text-[6px] font-extrabold px-1.5 py-0.5 rounded uppercase flex-shrink-0 ${
            isDark ? 'bg-sky-900/60 text-sky-300' : 'bg-slate-100 text-slate-900'
          }`}
        >
          KARTU SISWA
        </span>
      </div>

      {/* Card Body */}
      <div className="flex items-center gap-2.5 my-auto relative z-10">
        <div className="p-1 rounded-xl text-center flex-shrink-0 bg-white shadow-xs">
          <StudentQRCode
            student={student}
            payloadFormat={qrPayloadFormat}
            existingUrl={qrUrl}
            className="w-13 h-13 object-contain"
            size={400}
          />
          <span className="text-[6.5px] font-mono font-black text-slate-900 block mt-0.5 leading-none">{student.id}</span>
        </div>

        <div className="space-y-0.5 flex-1 min-w-0">
          <div>
            <span
              className={`text-[6px] block font-bold leading-none uppercase ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              NAMA MURID:
            </span>
            <h3
              className={`font-extrabold text-[10.5px] leading-tight uppercase truncate ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {student.name}
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[8px]">
            <div>
              <span
                className={`text-[6px] block font-bold leading-none uppercase ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                KELAS:
              </span>
              <span className={`font-extrabold ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>{student.class}</span>
            </div>
            <div>
              <span
                className={`text-[6px] block font-bold leading-none uppercase ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                ASRAMA:
              </span>
              <span className={`font-bold truncate block ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
                {student.dorm || 'Asrama'}
              </span>
            </div>
          </div>
          <div>
            <span
              className={`text-[6px] block font-bold leading-none uppercase ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              WALI ASUH:
            </span>
            <span
              className={`font-medium text-[7px] truncate block ${
                isDark ? 'text-slate-300' : 'text-slate-800 font-bold'
              }`}
            >
              {student.caretaker || '-'}
            </span>
          </div>
        </div>
      </div>

      {/* Card Footer */}
      <div
        className={`pt-1 flex items-center justify-between text-[6.5px] font-medium relative z-10 ${
          isDark ? 'text-slate-400' : 'text-slate-600 font-bold'
        }`}
      >
        <span className="truncate">Sekolah Rakyat Terintegrasi 31 Palembang</span>
        <span className={`font-mono flex-shrink-0 ${isDark ? 'text-sky-300 font-bold' : ''}`}>ID: {student.id}</span>
      </div>
    </div>
  );
};

interface StudentCardBackProps {
  student: Student;
  qrPayloadFormat?: 'id' | 'json';
  qrUrl?: string;
  isPrint?: boolean;
  showCropMarks?: boolean;
}

const StudentCardBack: React.FC<StudentCardBackProps> = ({
  student,
  qrPayloadFormat = 'id',
  qrUrl,
  isPrint = false,
  showCropMarks = false
}) => {
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden select-none box-border ${
        isPrint
          ? `cr80-card-print p-[2.5mm] bg-white text-slate-900 border-2 border-slate-900 rounded-[3.18mm] ${
              showCropMarks ? 'ring-1 ring-slate-400' : ''
            }`
          : 'w-full aspect-[85.6/54] p-3 bg-white text-slate-900 border-2 border-slate-900 rounded-2xl shadow-md'
      }`}
      style={isPrint ? { pageBreakInside: 'avoid', breakInside: 'avoid' } : undefined}
    >
      <div className="text-center border-b border-slate-900 pb-1">
        <h4 className="font-extrabold text-[8.5px] uppercase text-slate-900 leading-tight">
          KETENTUAN & TATA TERTIB KEASRAMAAN
        </h4>
        <p className="text-[7px] font-bold text-red-700 uppercase">SEKOLAH RAKYAT KEMENSOS RI</p>
      </div>

      <ol className="list-decimal list-inside text-[7.5px] space-y-0.5 font-semibold text-slate-800 leading-tight my-auto">
        <li>Wajib membawa kartu ini saat presensi sholat 5 waktu berjamaah.</li>
        <li>Tanda pengenal resmi akses fasilitas & lingkungan asrama.</li>
        <li>Apabila kartu hilang/rusak, segera lapor ke Wali Asuh.</li>
      </ol>

      <div className="pt-1 border-t border-slate-300 flex items-center justify-between">
        <div className="text-[7px] space-y-0.5">
          <p className="font-bold">Palembang, 2026</p>
          <p className="font-bold text-slate-700">Kepala Wali Asuh,</p>
          <div className="h-2.5" />
          <p className="font-extrabold underline text-slate-900">Tim Wali Asuh SR</p>
        </div>

        <div className="text-center bg-slate-50 p-1 rounded border border-slate-300">
          <StudentQRCode
            student={student}
            payloadFormat={qrPayloadFormat}
            existingUrl={qrUrl}
            className="w-10 h-10 object-contain"
            size={300}
          />
          <span className="text-[6.5px] font-mono font-bold text-slate-800 block">NISN: {student.id}</span>
        </div>
      </div>
    </div>
  );
};

export const PrayerAttendanceTab: React.FC<PrayerAttendanceTabProps> = ({
  students,
  prayerAttendance,
  onSavePrayerAttendance,
  dailyJournals = [],
  onSaveJournal,
  onDeleteJournal,
  leaves,
  medicalRecords,
  config,
  initialSubTab = 'face',
  onSaveStudent,
  onShowToast,
  onAskConfirm,
  onSync,
  isSyncing,
  currentUserName,
  menstruationRecords = [],
  violations = [],
  onSaveViolation,
  onNavigateTab
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'face' | 'scanner' | 'cards' | 'checklist' | 'recap'>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Attendance Form & Scanner States
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedPrayerTime, setSelectedPrayerTime] = useState<string>(getSuggestedSession());
  const [sessionCategoryFilter, setSessionCategoryFilter] = useState<'Semua' | 'Sholat' | 'Makan' | 'Kegiatan'>('Semua');
  const [officerName, setOfficerName] = useState<string>(
    currentUserName || config.waliAsuhList[0]?.split('|')[0] || config.waliAsrama || 'Pembina Asrama'
  );

  // Auto-Late Cutoff & Session Lock / Finalization States (PRD Improvements)
  const DEFAULT_SESSION_CUTOFFS: Record<string, string> = {
    Subuh: '05:15',
    Dhuha: '07:45',
    Dzuhur: '12:30',
    Ashar: '15:45',
    Maghrib: '18:25',
    Isya: '19:45',
    'Tahajjud / Qiyamul Lail': '04:00'
  };
  const [autoLateEnabled, setAutoLateEnabled] = useState<boolean>(true);
  const [sessionCutoffTime, setSessionCutoffTime] = useState<string>(
    DEFAULT_SESSION_CUTOFFS[getSuggestedSession()] || ''
  );

  const SESSION_LOCKS_KEY = 'sr_prayer_session_locks';
  const [sessionLocks, setSessionLocks] = useState<Record<string, { lockedBy: string; lockedAt: string }>>(() => {
    try {
      const saved = localStorage.getItem(SESSION_LOCKS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const activeSessionKey = `${selectedDate}::${selectedPrayerTime}`;
  const activeSessionLock = sessionLocks[activeSessionKey] || null;

  useEffect(() => {
    setSessionCutoffTime(DEFAULT_SESSION_CUTOFFS[selectedPrayerTime] || '');
  }, [selectedPrayerTime]);

  useEffect(() => {
    if (currentUserName) {
      setOfficerName(currentUserName);
    }
  }, [currentUserName]);
  const [manualInputId, setManualInputId] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [lastScannedResult, setLastScannedResult] = useState<{
    student: Student;
    status: string;
    isLeave: boolean;
    isSick: boolean;
    timestamp: string;
    message: string;
  } | null>(null);

  // QR Scanner Instance & Camera Selection States
  const [isScannerActive, setIsScannerActive] = useState<boolean>(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');
  const [availableCameras, setAvailableCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const isTransitioningRef = useRef<boolean>(false);
  const [scannerError, setScannerError] = useState<string | null>(null);

  // Arduino & Web Serial RFID Scanner Hardware States
  const [isArduinoModalOpen, setIsArduinoModalOpen] = useState<boolean>(false);
  const [arduinoCodeTab, setArduinoCodeTab] = useState<'serial' | 'hid'>('serial');
  const [isSerialConnected, setIsSerialConnected] = useState<boolean>(false);
  const [serialPort, setSerialPort] = useState<any>(null);
  const [serialReader, setSerialReader] = useState<any>(null);
  const [serialBaudRate, setSerialBaudRate] = useState<number>(115200);
  const [serialLogs, setSerialLogs] = useState<string[]>([]);
  const [copiedCodeToast, setCopiedCodeToast] = useState<boolean>(false);

  // Enumerate cameras on component mount
  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((cameras) => {
        if (cameras && cameras.length > 0) {
          setAvailableCameras(cameras);
        }
      })
      .catch((err) => {
        console.log('Notice: camera enumeration fallback handled:', err);
      });
  }, []);

  // QR Card States & HD Customization
  const [cardSearch, setCardSearch] = useState<string>('');
  const [cardClassFilter, setCardClassFilter] = useState<string>('');
  const [selectedStudentIdsForCards, setSelectedStudentIdsForCards] = useState<string[]>([]);
  const [qrCodeDataUrls, setQrCodeDataUrls] = useState<Record<string, string>>({});
  const [singleCardPreviewStudent, setSingleCardPreviewStudent] = useState<Student | null>(null);
  const [previewSideModal, setPreviewSideModal] = useState<'front' | 'back'>('front');
  const [qrPayloadFormat, setQrPayloadFormat] = useState<'id' | 'json'>('id');
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  // HD Card Print Customization Options
  const [cardDesignTheme, setCardDesignTheme] = useState<'dark' | 'light'>('dark'); // 'dark' = Official Dark Luxury Gradient, 'light' = Clean White Minimalist
  const [cardPrintSide, setCardPrintSide] = useState<'front' | 'both'>('front'); // 'front' = Tampak Depan Saja, 'both' = 2 Sisi (Depan & Belakang CR80)
  const [cardColorMode, setCardColorMode] = useState<'full' | 'grayscale'>('full'); // 'full' = Full Color HD, 'grayscale' = Hemat Tinta
  const [showCropMarks, setShowCropMarks] = useState<boolean>(true); // Garis Potong Presisi (Crop Marks)

  // Interactive Checklist & Mass Actions States
  const [showChecklistModal, setShowChecklistModal] = useState<boolean>(false);
  const [checklistSearch, setChecklistSearch] = useState<string>('');
  const [checklistClassFilter, setChecklistClassFilter] = useState<string>('');
  const [checklistDormFilter, setChecklistDormFilter] = useState<string>('');
  const [checklistStatusFilter, setChecklistStatusFilter] = useState<string>('Semua');
  const [selectedChecklistIds, setSelectedChecklistIds] = useState<string[]>([]);

  // Live Log View States & Fast Attendance Features
  const [liveLogSearch, setLiveLogSearch] = useState<string>('');
  const [liveLogViewMode, setLiveLogViewMode] = useState<'scanned' | 'all'>('all');
  const [liveFilterTab, setLiveFilterTab] = useState<'ALL' | 'SD' | 'SMP' | 'SMA' | 'BELUM_SCAN' | 'ALPA'>('ALL');
  const [fastAlphaMode, setFastAlphaMode] = useState<boolean>(false);

  // Recap Filter States
  const [recapDateFilter, setRecapDateFilter] = useState<string>(new Date().toISOString().split('T')[0]);
  const [recapPrayerFilter, setRecapPrayerFilter] = useState<string>('Semua');
  const [recapClassFilter, setRecapClassFilter] = useState<string>('Semua');
  const [recapSearch, setRecapSearch] = useState<string>('');

  // Audio Beep Generator using high-performance dual-tone chime
  const playBeep = useCallback(
    (type: 'success' | 'warning' | 'error') => {
      if (!soundEnabled) return;
      playChimeBeep(type, soundEnabled);
    },
    [soundEnabled]
  );

  // Audio Voice Announcement: Loud Studio Audio ("Hadir", "Terlambat", "Sakit", dll.) + Nama Siswa
  const speakAttendance = useCallback(
    (
      studentName: string,
      statusType: 'Hadir' | 'Telat' | 'Sakit' | 'Izin Pulang' | 'Alpa' | 'Tidak Terdaftar' = 'Hadir'
    ) => {
      if (!soundEnabled) return;
      playAttendanceVoice(statusType, studentName, soundEnabled);
    },
    [soundEnabled]
  );

  // Generate QR Code data URL for each student in parallel
  useEffect(() => {
    let isCancelled = false;
    const generateAllQrs = async () => {
      if (!students || students.length === 0) {
        setQrCodeDataUrls({});
        return;
      }

      try {
        const results = await Promise.all(
          students.map(async (s) => {
            const studentKey = String(s.id).trim();
            const qrPayload =
              qrPayloadFormat === 'json'
                ? JSON.stringify({ id: studentKey, name: s.name, class: s.class, dorm: s.dorm })
                : studentKey;
            try {
              const url = await QRCode.toDataURL(qrPayload, {
                width: 400,
                margin: 1,
                errorCorrectionLevel: 'M',
                color: {
                  dark: '#020617',
                  light: '#ffffff'
                }
              });
              return { id: s.id, key: studentKey, url };
            } catch (err) {
              console.error('Gagal generate QR HD untuk student', s.id, err);
              return { id: s.id, key: studentKey, url: '' };
            }
          })
        );

        if (!isCancelled) {
          const map: Record<string, string> = {};
          for (const res of results) {
            if (res.url) {
              map[res.id] = res.url;
              map[res.key] = res.url;
            }
          }
          setQrCodeDataUrls(map);
        }
      } catch (err) {
        console.error('Error batch generating QR codes:', err);
      }
    };

    generateAllQrs();

    return () => {
      isCancelled = true;
    };
  }, [students, qrPayloadFormat]);

  // Maintain latest refs to avoid stale closure issues in scanner callback
  const prayerAttendanceRef = useRef(prayerAttendance);
  const studentsRef = useRef(students);
  const leavesRef = useRef(leaves);
  const medicalRecordsRef = useRef(medicalRecords);
  const menstruationRecordsRef = useRef(menstruationRecords);
  const selectedDateRef = useRef(selectedDate);
  const selectedPrayerTimeRef = useRef(selectedPrayerTime);
  const officerNameRef = useRef(officerName);
  const autoLateEnabledRef = useRef(autoLateEnabled);
  const sessionCutoffTimeRef = useRef(sessionCutoffTime);
  const activeSessionLockRef = useRef(activeSessionLock);
  const onSavePrayerAttendanceRef = useRef(onSavePrayerAttendance);

  useEffect(() => {
    prayerAttendanceRef.current = prayerAttendance;
    studentsRef.current = students;
    leavesRef.current = leaves;
    medicalRecordsRef.current = medicalRecords;
    menstruationRecordsRef.current = menstruationRecords;
    selectedDateRef.current = selectedDate;
    selectedPrayerTimeRef.current = selectedPrayerTime;
    officerNameRef.current = officerName;
    autoLateEnabledRef.current = autoLateEnabled;
    sessionCutoffTimeRef.current = sessionCutoffTime;
    activeSessionLockRef.current = activeSessionLock;
    onSavePrayerAttendanceRef.current = onSavePrayerAttendance;
  });

  const isStudentOnMenstruation = useCallback((studentId: string, studentName: string, records: MenstruationRecord[], prayerTime: string): boolean => {
    const sDef = getSessionDef(prayerTime);
    if (sDef.category !== 'Sholat') return false;
    const sid = String(studentId).trim().toLowerCase();
    const sname = String(studentName).trim().toLowerCase();
    return records.some(
      (r) =>
        r.status === 'Sedang Haid' &&
        (String(r.studentId).trim().toLowerCase() === sid ||
          String(r.studentName).trim().toLowerCase() === sname)
    );
  }, []);

  const isLateNowForSession = useCallback((dateStr: string): boolean => {
    if (!autoLateEnabledRef.current || !sessionCutoffTimeRef.current) return false;
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (dateStr !== localToday) return false;
    const currentHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return currentHHmm > sessionCutoffTimeRef.current;
  }, []);

  const handleToggleSessionLock = async () => {
    const key = activeSessionKey;
    if (activeSessionLock) {
      const ok = onAskConfirm
        ? await onAskConfirm(
            'Buka Kunci Sesi?',
            `Sesi ${selectedPrayerTime} (${selectedDate}) telah difinalisasi oleh ${activeSessionLock.lockedBy}. Buka kunci agar bisa diubah kembali?`
          )
        : true;
      if (!ok) return;
      const next = { ...sessionLocks };
      delete next[key];
      setSessionLocks(next);
      try {
        localStorage.setItem(SESSION_LOCKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      onShowToast?.('Kunci Sesi Dibuka', `Sesi ${selectedPrayerTime} kini dapat diedit kembali.`, 'info');
    } else {
      const ok = onAskConfirm
        ? await onAskConfirm(
            'Finalisasi & Kunci Sesi?',
            `Mengunci sesi ${selectedPrayerTime} (${selectedDate}) mencegah perubahan tidak sengaja oleh perangkat/petugas lain. Lanjutkan?`
          )
        : true;
      if (!ok) return;
      const next = {
        ...sessionLocks,
        [key]: {
          lockedBy: officerName || 'Petugas Asrama',
          lockedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        }
      };
      setSessionLocks(next);
      try {
        localStorage.setItem(SESSION_LOCKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      onShowToast?.('Sesi Difinalisasi', `Sesi ${selectedPrayerTime} dikunci oleh ${officerName}.`, 'success');
    }
  };

  const lastScanTimeRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });

  // Web Serial API Connection Handler for Arduino/ESP32 RFID Readers
  const connectWebSerial = async () => {
    if (!('serial' in navigator)) {
      onShowToast?.('Browser Tidak Didukung', 'Gunakan Google Chrome atau Microsoft Edge pada PC/Laptop untuk Web Serial API.', 'warning');
      return;
    }
    try {
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: serialBaudRate });
      setSerialPort(port);
      setIsSerialConnected(true);
      setSerialLogs((prev) => [
        `[${new Date().toLocaleTimeString()}] ✅ Terhubung ke Arduino/ESP32 Serial Port (${serialBaudRate} Baud)`,
        ...prev
      ]);
      readSerialStream(port);
    } catch (err: any) {
      console.error('Serial connect error:', err);
      setSerialLogs((prev) => [
        `[${new Date().toLocaleTimeString()}] ❌ Koneksi dibatalkan / gagal: ${err?.message || 'Error'}`,
        ...prev
      ]);
    }
  };

  const disconnectWebSerial = async () => {
    if (serialPort) {
      try {
        if (serialReader) {
          await serialReader.cancel();
        }
        await serialPort.close();
      } catch (err) {
        console.error('Serial close error:', err);
      }
      setSerialPort(null);
      setSerialReader(null);
      setIsSerialConnected(false);
      setSerialLogs((prev) => [`[${new Date().toLocaleTimeString()}] 🔌 Serial Port terputus.`, ...prev]);
    }
  };

  const readSerialStream = async (port: any) => {
    try {
      const textDecoder = new TextDecoderStream();
      port.readable.pipeTo(textDecoder.writable);
      const reader = textDecoder.readable.getReader();
      setSerialReader(reader);

      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += value;
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed) {
              setSerialLogs((prev) => [`[${new Date().toLocaleTimeString()}] 📥 RX: ${trimmed}`, ...prev.slice(0, 49)]);
              const cleanUid = trimmed.replace(/^(RFID:|UID:|CARD:)/i, '').trim();
              if (cleanUid) {
                handleProcessScan(cleanUid);
              }
            }
          }
        }
      }
    } catch (err) {
      console.error('Serial read stream stopped:', err);
    }
  };

  // Process a Scanned Student ID or RFID Tag UID (Supports Plain ID or JSON Payload)
  const handleProcessScan = (rawScannedCode: string) => {
    if (activeSessionLockRef.current) {
      playBeep('error');
      onShowToast?.(
        'Sesi Terkunci',
        `Sesi ${selectedPrayerTimeRef.current} sudah difinalisasi oleh ${activeSessionLockRef.current.lockedBy}. Buka kunci sesi untuk mengubah data.`,
        'warning'
      );
      return;
    }

    let extractedCode = rawScannedCode.trim();
    if (!extractedCode) return;

    // Check if raw scanned code is in JSON format e.g. {"id": "SR0001"}
    if (extractedCode.startsWith('{') && extractedCode.endsWith('}')) {
      try {
        const parsedObj = JSON.parse(extractedCode);
        const jsonId =
          parsedObj.id ||
          parsedObj.studentId ||
          parsedObj.nisn ||
          parsedObj.code ||
          parsedObj.rfidTag ||
          parsedObj.rfid ||
          parsedObj.nis;
        if (jsonId) {
          extractedCode = String(jsonId).trim();
        }
      } catch {
        // Fallback to raw string if JSON parsing fails
      }
    }

    const cleanId = extractedCode.toUpperCase();
    if (!cleanId) return;

    // Prevent duplicate rapid scanning of the same ID within 1.5s
    const now = Date.now();
    if (cleanId === lastScanTimeRef.current.code && now - lastScanTimeRef.current.time < 1500) {
      return;
    }
    lastScanTimeRef.current = { code: cleanId, time: now };

    const currentStudents = studentsRef.current;
    const currentAttendance = prayerAttendanceRef.current;
    const currentLeaves = leavesRef.current;
    const currentMedical = medicalRecordsRef.current;
    const currentMenstruation = menstruationRecordsRef.current;
    const curDate = selectedDateRef.current;
    const curPrayer = selectedPrayerTimeRef.current;
    const curOfficer = officerNameRef.current;

    // Find student by ID (NISN), RFID Tag UID, or exact Name match
    const foundStudent = currentStudents.find(
      (s) =>
        s.id.trim().toUpperCase() === cleanId ||
        (s.rfidTag && s.rfidTag.trim().toUpperCase() === cleanId) ||
        s.name.trim().toUpperCase() === cleanId
    );

    if (!foundStudent) {
      playBeep('error');
      speakAttendance(cleanId, 'Tidak Terdaftar');
      setLastScannedResult({
        student: { id: cleanId, name: 'ID Tidak Terdaftar', class: 'SD', dorm: '-', caretaker: '-' },
        status: 'Tidak Ditemukan',
        isLeave: false,
        isSick: false,
        timestamp: new Date().toLocaleTimeString('id-ID'),
        message: `ID/Kode "${cleanId}" tidak terdaftar dalam database murid.`
      });
      return;
    }

    // Check if student currently on active leave
    const onLeave = currentLeaves.some(
      (l) =>
        l.status === 'Active' &&
        (String(l.studentId).trim().toLowerCase() === String(foundStudent.id).trim().toLowerCase() ||
          String(l.studentName).trim().toLowerCase() === String(foundStudent.name).trim().toLowerCase())
    );

    // Check if student currently in UKS / sick
    const inUks = currentMedical.some(
      (m) =>
        (m.status === 'Dalam Perawatan' || m.status === 'Istirahat di Kamar') &&
        (String(m.studentId).trim().toLowerCase() === String(foundStudent.id).trim().toLowerCase() ||
          String(m.studentName).trim().toLowerCase() === String(foundStudent.name).trim().toLowerCase())
    );

    // Check active Udzur Syar'i / Haid for Sholat sessions
    const onMenstruation = isStudentOnMenstruation(foundStudent.id, foundStudent.name, currentMenstruation, curPrayer);
    const isLate = isLateNowForSession(curDate);

    let defaultStatus: PrayerAttendance['status'] = 'Hadir';
    let statusMessage = 'Presensi sholat berhasil dicatat (Hadir).';

    if (onLeave) {
      defaultStatus = 'Izin Pulang';
      statusMessage = 'Siswa terdeteksi sedang Izin Pulang (Presensi Otomatis Disesuaikan).';
      playBeep('warning');
      speakAttendance(foundStudent.name, 'Izin Pulang');
    } else if (inUks) {
      defaultStatus = 'Izin Sakit';
      statusMessage = 'Siswa terdeteksi sedang Perawatan / Sakit UKS (Presensi Otomatis Disesuaikan).';
      playBeep('warning');
      speakAttendance(foundStudent.name, 'Sakit');
    } else if (onMenstruation) {
      defaultStatus = 'Udzur Syar\'i / Haid';
      statusMessage = 'Siswi terdeteksi sedang Udzur Syar\'i / Haid (Presensi Otomatis Disesuaikan).';
      playBeep('warning');
      speakAttendance(foundStudent.name, 'Hadir');
    } else if (isLate) {
      defaultStatus = 'Terlambat';
      statusMessage = `Tercatat Terlambat (melewati batas waktu ${sessionCutoffTimeRef.current}).`;
      playBeep('warning');
      speakAttendance(foundStudent.name, 'Telat');
    } else {
      playBeep('success');
      speakAttendance(foundStudent.name, 'Hadir');
    }

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    // Strict deduplication: remove any old record for this student+date+prayer
    const existingRecord = currentAttendance.find(
      (p) =>
        p.date === curDate &&
        p.prayerTime === curPrayer &&
        String(p.studentId).trim().toLowerCase() === String(foundStudent.id).trim().toLowerCase()
    );
    const otherRecords = currentAttendance.filter(
      (p) =>
        !(
          p.date === curDate &&
          p.prayerTime === curPrayer &&
          String(p.studentId).trim().toLowerCase() === String(foundStudent.id).trim().toLowerCase()
        )
    );

    const nextRecord: PrayerAttendance = existingRecord
      ? {
          ...existingRecord,
          timestamp: nowTime,
          status: defaultStatus,
          method: 'QR',
          scannedBy: curOfficer
        }
      : {
          id: `PA-${Date.now().toString().slice(-6)}-${foundStudent.id}`,
          studentId: foundStudent.id,
          studentName: foundStudent.name,
          class: foundStudent.class,
          dorm: foundStudent.dorm,
          prayerTime: curPrayer,
          date: curDate,
          timestamp: nowTime,
          status: defaultStatus,
          method: 'QR',
          scannedBy: curOfficer
        };

    if (existingRecord) {
      statusMessage += ' (Data diperbarui)';
    }

    const updatedList = [nextRecord, ...otherRecords];
    prayerAttendanceRef.current = updatedList;
    onSavePrayerAttendanceRef.current(updatedList);
    setLastScannedResult({
      student: foundStudent,
      status: defaultStatus,
      isLeave: onLeave,
      isSick: inUks,
      timestamp: nowTime,
      message: statusMessage
    });
    setManualInputId('');
  };

  // Face Recognition Attendance Recording Handler
  const handleRecordFaceAttendance = useCallback(
    (student: Student, confidence: number, snapshotUrl?: string) => {
      if (activeSessionLockRef.current) {
        onShowToast?.(
          'Sesi Terkunci',
          `Sesi ${selectedPrayerTimeRef.current} sudah difinalisasi oleh ${activeSessionLockRef.current.lockedBy}.`,
          'warning'
        );
        return;
      }

      const curDate = selectedDateRef.current;
      const curPrayer = selectedPrayerTimeRef.current;
      const curOfficer = officerNameRef.current;
      const currentAttendance = prayerAttendanceRef.current;
      const currentLeaves = leavesRef.current;
      const currentMedical = medicalRecordsRef.current;
      const currentMenstruation = menstruationRecordsRef.current;

      const onLeave = currentLeaves.some(
        (l) =>
          l.status === 'Active' &&
          (String(l.studentId).trim().toLowerCase() === String(student.id).trim().toLowerCase() ||
            String(l.studentName).trim().toLowerCase() === String(student.name).trim().toLowerCase())
      );

      const inUks = currentMedical.some(
        (m) =>
          (m.status === 'Dalam Perawatan' || m.status === 'Istirahat di Kamar') &&
          (String(m.studentId).trim().toLowerCase() === String(student.id).trim().toLowerCase() ||
            String(m.studentName).trim().toLowerCase() === String(student.name).trim().toLowerCase())
      );

      const onMenstruation = isStudentOnMenstruation(student.id, student.name, currentMenstruation, curPrayer);
      const isLate = isLateNowForSession(curDate);

      let defaultStatus: PrayerAttendance['status'] = 'Hadir';
      if (onLeave) defaultStatus = 'Izin Pulang';
      else if (inUks) defaultStatus = 'Izin Sakit';
      else if (onMenstruation) defaultStatus = 'Udzur Syar\'i / Haid';
      else if (isLate) defaultStatus = 'Terlambat';

      const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      const existingRecord = currentAttendance.find(
        (p) =>
          p.date === curDate &&
          p.prayerTime === curPrayer &&
          String(p.studentId).trim().toLowerCase() === String(student.id).trim().toLowerCase()
      );
      const otherRecords = currentAttendance.filter(
        (p) =>
          !(
            p.date === curDate &&
            p.prayerTime === curPrayer &&
            String(p.studentId).trim().toLowerCase() === String(student.id).trim().toLowerCase()
          )
      );

      const nextRecord: PrayerAttendance = existingRecord
        ? {
            ...existingRecord,
            timestamp: nowTime,
            status: defaultStatus,
            method: 'Face',
            confidence,
            photo: snapshotUrl || existingRecord.photo,
            scannedBy: curOfficer
          }
        : {
            id: `PA-${Date.now().toString().slice(-6)}-${student.id}`,
            studentId: student.id,
            studentName: student.name,
            class: student.class,
            dorm: student.dorm,
            prayerTime: curPrayer,
            date: curDate,
            timestamp: nowTime,
            status: defaultStatus,
            method: 'Face',
            confidence,
            photo: snapshotUrl,
            scannedBy: curOfficer
          };

      const updatedList = [nextRecord, ...otherRecords];
      prayerAttendanceRef.current = updatedList;
      onSavePrayerAttendanceRef.current(updatedList);
    },
    [isLateNowForSession, isStudentOnMenstruation, onShowToast]
  );

  // Student Face Registration Callback
  const handleSaveStudentFace = useCallback(
    (studentId: string, photoUrl: string, descriptor: number[]) => {
      if (onSaveStudent) {
        const targetStudent = students.find((s) => String(s.id).trim() === String(studentId).trim());
        if (targetStudent) {
          const updated: Student = {
            ...targetStudent,
            photo: photoUrl,
            faceDescriptor: descriptor,
            faceRegisteredAt: new Date().toISOString(),
            faceDisabled: false,
          };
          onSaveStudent(updated, true);
        }
      }
    },
    [onSaveStudent, students]
  );

  // Student Face Deletion Callback
  const handleDeleteStudentFace = useCallback(
    (studentId: string) => {
      if (onSaveStudent) {
        const targetStudent = students.find((s) => String(s.id).trim() === String(studentId).trim());
        if (targetStudent) {
          removeCachedStudentDescriptor(studentId);
          const updated: Student = {
            ...targetStudent,
            faceDescriptor: undefined,
            faceRegisteredAt: undefined,
            faceDisabled: true,
          };
          onSaveStudent(updated, true);
          onShowToast?.('Face ID Dihapus', `Data biometrik wajah siswa ${targetStudent.name} berhasil dihapus.`, 'info');
        }
      }
    },
    [onSaveStudent, students, onShowToast]
  );

  // Start / Restart HTML5 QR Code Scanner with facing mode or exact device ID
  useEffect(() => {
    let isMounted = true;

    const startScanner = async () => {
      if (!isScannerActive || !isMounted || isTransitioningRef.current) return;
      
      // Ensure the target element exists
      const element = document.getElementById('qr-reader-element');
      if (!element) return;

      isTransitioningRef.current = true;
      try {
        // Initialize the scanner instance if not already done
        if (!qrScannerRef.current) {
          qrScannerRef.current = new Html5Qrcode('qr-reader-element');
        }

        const scanner = qrScannerRef.current;

        // If already scanning, stop it first
        if (scanner.isScanning) {
          await scanner.stop();
        }

        if (!isMounted || !isScannerActive) {
          isTransitioningRef.current = false;
          return;
        }

        const config = {
          fps: 10,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight);
            const qrboxSize = Math.floor(minEdgeSize * 0.7);
            return { width: qrboxSize, height: qrboxSize };
          },
          aspectRatio: 1.0
        };

        const cameraIdOrConfig = selectedCameraId 
          ? { deviceId: { exact: selectedCameraId } } 
          : { facingMode: cameraFacingMode };

        await scanner.start(
          cameraIdOrConfig,
          config,
          (decodedText) => handleProcessScan(decodedText),
          () => {}
        );
        
        if (isMounted) setScannerError(null);
      } catch (err: any) {
        console.error('QR Scanner Start Error:', err);
        if (isMounted) {
          setScannerError(err?.message || 'Gagal mengakses kamera.');
          setIsScannerActive(false);
        }
      } finally {
        isTransitioningRef.current = false;
      }
    };

    const stopScanner = async () => {
      if (qrScannerRef.current && qrScannerRef.current.isScanning && !isTransitioningRef.current) {
        isTransitioningRef.current = true;
        try {
          await qrScannerRef.current.stop();
        } catch (err) {
          console.error('Failed to stop scanner:', err);
        } finally {
          isTransitioningRef.current = false;
        }
      }
    };

    if (isScannerActive && activeSubTab === 'scanner') {
      const timer = setTimeout(startScanner, 300);
      return () => {
        clearTimeout(timer);
        isMounted = false;
        stopScanner();
      };
    } else {
      stopScanner();
    }
  }, [activeSubTab, isScannerActive, cameraFacingMode, selectedCameraId]);

  // Bulk Mark Unscanned as Alpa (Fast Session Close with Confirmation + Udzur/Haid Integration)
  const handleBulkMarkUnscannedAsAlpa = async (unit?: 'SD' | 'SMP' | 'SMA') => {
    const safeUnit = typeof unit === 'string' && (unit === 'SD' || unit === 'SMP' || unit === 'SMA') ? unit : undefined;

    if (activeSessionLock) {
      onShowToast?.('Sesi Terkunci', `Sesi ${selectedPrayerTime} sudah difinalisasi oleh ${activeSessionLock.lockedBy}.`, 'warning');
      return;
    }

    const currentList = prayerAttendanceRef.current;
    const existingForSession = currentList.filter(
      (p) => p.date === selectedDate && p.prayerTime === selectedPrayerTime
    );
    const scannedStudentIds = new Set(existingForSession.map((p) => String(p.studentId).trim().toLowerCase()));
    const targetStudents = safeUnit ? students.filter((s) => s.class === safeUnit) : students;
    const unscannedStudents = targetStudents.filter(
      (s) => !scannedStudentIds.has(String(s.id).trim().toLowerCase())
    );

    if (unscannedStudents.length === 0) {
      onShowToast?.(
        'Semua Sudah Terdata',
        `Semua murid ${safeUnit || ''} sudah memiliki status presensi pada sesi ${selectedPrayerTime}.`,
        'info'
      );
      return;
    }

    const confirmed = onAskConfirm
      ? await onAskConfirm(
          `Tutup Sesi ${selectedPrayerTime}?`,
          `Menandai ${unscannedStudents.length} murid${safeUnit ? ` (${safeUnit})` : ''} yang belum scan sebagai Alpa (siswi sedang Haid, siswa Izin Pulang, & sakit UKS tetap otomatis disesuaikan). Lanjutkan?`
        )
      : true;
    if (!confirmed) return;

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const newAlpaRecords: PrayerAttendance[] = [];
    let udzurCount = 0;
    let alpaCount = 0;

    unscannedStudents.forEach((s) => {
      const sid = String(s.id).trim().toLowerCase();
      const onLeave = leaves.some(
        (l) =>
          l.status === 'Active' &&
          (String(l.studentId).trim().toLowerCase() === sid || String(l.studentName).trim().toLowerCase() === String(s.name).trim().toLowerCase())
      );
      const inUks = medicalRecords.some(
        (m) =>
          (m.status === 'Dalam Perawatan' || m.status === 'Istirahat di Kamar') &&
          (String(m.studentId).trim().toLowerCase() === sid || String(m.studentName).trim().toLowerCase() === String(s.name).trim().toLowerCase())
      );
      const onMenstruation = isStudentOnMenstruation(s.id, s.name, menstruationRecords, selectedPrayerTime);

      let autoStatus: PrayerAttendance['status'] = 'Alpa / Tanpa Keterangan';
      if (onLeave) autoStatus = 'Izin Pulang';
      else if (inUks) autoStatus = 'Izin Sakit';
      else if (onMenstruation) {
        autoStatus = 'Udzur Syar\'i / Haid';
        udzurCount += 1;
      } else {
        alpaCount += 1;
      }

      newAlpaRecords.push({
        id: `PA-ALPA-${Date.now().toString().slice(-5)}-${s.id}`,
        studentId: s.id,
        studentName: s.name,
        class: s.class,
        dorm: s.dorm,
        prayerTime: selectedPrayerTime,
        date: selectedDate,
        timestamp: nowTime,
        status: autoStatus,
        method: 'Manual',
        note: autoStatus === 'Alpa / Tanpa Keterangan' ? 'Penutupan presensi belum scan' : undefined,
        scannedBy: officerName
      });
    });

    const finalAlpaRecords = [...newAlpaRecords, ...currentList];
    prayerAttendanceRef.current = finalAlpaRecords;
    onSavePrayerAttendance(finalAlpaRecords);
    playBeep('warning');
    onShowToast?.(
      'Presensi Sesi Ditutup',
      `${alpaCount} Alpa${udzurCount > 0 ? `, ${udzurCount} Udzur/Haid otomatis` : ''} berhasil dicatat oleh ${officerName}.`,
      'warning'
    );
  };

  // Mark All Students as Hadir for selected session & date (with confirmation & Udzur/Sakit/Pulang preservation)
  const handleMarkAllHadir = async (unit?: 'SD' | 'SMP' | 'SMA') => {
    const safeUnit = typeof unit === 'string' && (unit === 'SD' || unit === 'SMP' || unit === 'SMA') ? unit : undefined;

    if (activeSessionLock) {
      onShowToast?.('Sesi Terkunci', `Sesi ${selectedPrayerTime} sudah difinalisasi oleh ${activeSessionLock.lockedBy}.`, 'warning');
      return;
    }

    const targetStudents = safeUnit ? students.filter((s) => s.class === safeUnit) : students;
    const confirmed = onAskConfirm
      ? await onAskConfirm(
          `Tandai Hadir Massal${safeUnit ? ` (${safeUnit})` : ''}?`,
          `Menandai ${targetStudents.length} siswa pada sesi ${selectedPrayerTime} sebagai Hadir (Izin Pulang, Sakit UKS, & Udzur Haid tetap dipertahankan otomatis).`
        )
      : true;
    if (!confirmed) return;

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const currentList = prayerAttendanceRef.current;
    const existingForSession = currentList.filter(
      (p) => p.date === selectedDate && p.prayerTime === selectedPrayerTime
    );
    const existingMap = new Map<string, PrayerAttendance>(
      existingForSession.map((p) => [String(p.studentId).trim().toLowerCase(), p])
    );

    const newRecords: PrayerAttendance[] = targetStudents.map((s) => {
      const sid = String(s.id).trim().toLowerCase();
      const existing = existingMap.get(sid);

      const onLeave = leaves.some(
        (l) =>
          l.status === 'Active' &&
          (String(l.studentId).trim().toLowerCase() === sid || String(l.studentName).trim().toLowerCase() === String(s.name).trim().toLowerCase())
      );
      const inUks = medicalRecords.some(
        (m) =>
          (m.status === 'Dalam Perawatan' || m.status === 'Istirahat di Kamar') &&
          (String(m.studentId).trim().toLowerCase() === sid || String(m.studentName).trim().toLowerCase() === String(s.name).trim().toLowerCase())
      );
      const onMenstruation = isStudentOnMenstruation(s.id, s.name, menstruationRecords, selectedPrayerTime);

      let defaultStatus: PrayerAttendance['status'] = 'Hadir';
      if (onLeave) defaultStatus = 'Izin Pulang';
      else if (inUks) defaultStatus = 'Izin Sakit';
      else if (onMenstruation) defaultStatus = 'Udzur Syar\'i / Haid';

      const finalStatus: PrayerAttendance['status'] =
        existing?.status === 'Izin Sakit' ||
        existing?.status === 'Izin Pulang' ||
        existing?.status === 'Udzur Syar\'i / Haid'
          ? existing.status
          : defaultStatus;

      return {
        id: existing?.id || `PA-ALLHADIR-${Date.now().toString().slice(-5)}-${s.id}`,
        studentId: s.id,
        studentName: s.name,
        class: s.class,
        dorm: s.dorm,
        prayerTime: selectedPrayerTime,
        date: selectedDate,
        timestamp: nowTime,
        status: finalStatus,
        method: 'Manual',
        note: existing?.note || (safeUnit ? `Presensi Massal Hadir ${safeUnit}` : 'Presensi Massal Hadir Semua'),
        scannedBy: officerName
      };
    });

    const otherRecords = currentList.filter((p) => {
      if (!(p.date === selectedDate && p.prayerTime === selectedPrayerTime)) return true;
      if (safeUnit && p.class !== safeUnit) return true;
      return false;
    });

    const finalRecords = [...newRecords, ...otherRecords];
    prayerAttendanceRef.current = finalRecords;
    onSavePrayerAttendance(finalRecords);
    playBeep('success');
    onShowToast?.(
      'Presensi Massal Tersimpan',
      `${newRecords.length} murid${safeUnit ? ` (${safeUnit})` : ''} diperbarui pada sesi ${selectedPrayerTime}.`,
      'success'
    );
  };

  // Update status for a single student directly with strict deduplication
  const handleUpdateStudentStatus = (
    studentId: string,
    studentName: string,
    studentClass: Student['class'],
    studentDorm: string,
    newStatus: PrayerAttendance['status']
  ) => {
    if (activeSessionLock) {
      onShowToast?.('Sesi Terkunci', `Buka kunci sesi ${selectedPrayerTime} terlebih dahulu untuk mengubah status.`, 'warning');
      return;
    }

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const sid = String(studentId).trim().toLowerCase();
    const currentList = prayerAttendanceRef.current;

    const existing = currentList.find(
      (p) =>
        p.date === selectedDate &&
        p.prayerTime === selectedPrayerTime &&
        String(p.studentId).trim().toLowerCase() === sid
    );

    const newRecord: PrayerAttendance = {
      id: existing?.id || `PA-MANUAL-${Date.now().toString().slice(-5)}-${studentId}`,
      studentId: studentId,
      studentName: studentName,
      class: studentClass,
      dorm: studentDorm,
      prayerTime: selectedPrayerTime,
      date: selectedDate,
      timestamp: nowTime,
      status: newStatus,
      method: 'Manual',
      scannedBy: officerName
    };

    const filteredList = currentList.filter(
      (p) =>
        !(
          p.date === selectedDate &&
          p.prayerTime === selectedPrayerTime &&
          String(p.studentId).trim().toLowerCase() === sid
        )
    );

    const updatedList = [newRecord, ...filteredList];
    prayerAttendanceRef.current = updatedList;
    onSavePrayerAttendance(updatedList);

    if (newStatus === 'Hadir') {
      playBeep('success');
      speakAttendance(studentName, 'Hadir');
    } else if (newStatus === 'Alpa / Tanpa Keterangan') {
      playBeep('warning');
      speakAttendance(studentName, 'Alpa');
    } else if (newStatus === 'Terlambat') {
      playBeep('warning');
      speakAttendance(studentName, 'Telat');
    } else if (newStatus === 'Izin Sakit') {
      playBeep('warning');
      speakAttendance(studentName, 'Sakit');
    } else if (newStatus === 'Izin Pulang') {
      playBeep('warning');
      speakAttendance(studentName, 'Izin Pulang');
    } else if (newStatus === 'Udzur Syar\'i / Haid') {
      playBeep('warning');
    }
  };

  // 1-Click Fast Toggle (Hadir <-> Alpa)
  const handleToggleStudentHadirAlpa = (
    studentId: string,
    studentName: string,
    studentClass: Student['class'],
    studentDorm: string
  ) => {
    const sid = String(studentId).trim().toLowerCase();
    const existingRec = todaySessionMap.get(sid);
    const currentStatus = existingRec ? existingRec.status : 'Belum Scan';

    const nextStatus: PrayerAttendance['status'] =
      currentStatus === 'Hadir' ? 'Alpa / Tanpa Keterangan' : 'Hadir';

    handleUpdateStudentStatus(studentId, studentName, studentClass, studentDorm, nextStatus);
  };

  // Batch update for selected students in checklist modal
  const handleBatchSetStatus = (targetStatus: PrayerAttendance['status']) => {
    if (selectedChecklistIds.length === 0) return;
    if (activeSessionLock) {
      onShowToast?.('Sesi Terkunci', `Buka kunci sesi ${selectedPrayerTime} terlebih dahulu untuk mengubah status.`, 'warning');
      return;
    }

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const targetSet = new Set(selectedChecklistIds.map((id) => String(id).trim().toLowerCase()));
    const targetStudents = students.filter((s) => targetSet.has(String(s.id).trim().toLowerCase()));

    let updatedList = [...prayerAttendanceRef.current];

    targetStudents.forEach((s) => {
      const sid = String(s.id).trim().toLowerCase();
      const existing = updatedList.find(
        (p) =>
          p.date === selectedDate &&
          p.prayerTime === selectedPrayerTime &&
          String(p.studentId).trim().toLowerCase() === sid
      );
      updatedList = updatedList.filter(
        (p) =>
          !(
            p.date === selectedDate &&
            p.prayerTime === selectedPrayerTime &&
            String(p.studentId).trim().toLowerCase() === sid
          )
      );
      updatedList.unshift({
        id: existing?.id || `PA-BATCH-${Date.now().toString().slice(-5)}-${s.id}`,
        studentId: s.id,
        studentName: s.name,
        class: s.class,
        dorm: s.dorm,
        prayerTime: selectedPrayerTime,
        date: selectedDate,
        timestamp: nowTime,
        status: targetStatus,
        method: 'Manual',
        scannedBy: officerName
      });
    });

    prayerAttendanceRef.current = updatedList;
    onSavePrayerAttendance(updatedList);
    setSelectedChecklistIds([]);
    playBeep('success');
  };

  // Stats calculation for today's selected session (strictly deduplicated!)
  const todaySessionRecords = useMemo(() => {
    return prayerAttendance.filter(
      (p) => p.date === selectedDate && p.prayerTime === selectedPrayerTime
    );
  }, [prayerAttendance, selectedDate, selectedPrayerTime]);

  const todaySessionMap = useMemo(() => {
    const map = new Map<string, PrayerAttendance>();
    for (const p of todaySessionRecords) {
      const sid = String(p.studentId).trim().toLowerCase();
      if (!map.has(sid)) {
        map.set(sid, p);
      }
    }
    return map;
  }, [todaySessionRecords]);

  const uniqueSessionRecords = useMemo(
    () => Array.from(todaySessionMap.values()),
    [todaySessionMap]
  );

  const stats = useMemo(() => {
    const total = students.length;
    const recorded = uniqueSessionRecords.length;
    const hadir = uniqueSessionRecords.filter((p) => p.status === 'Hadir').length;
    const terlambat = uniqueSessionRecords.filter((p) => p.status === 'Terlambat').length;
    const izinSakit = uniqueSessionRecords.filter((p) => p.status === 'Izin Sakit').length;
    const izinPulang = uniqueSessionRecords.filter((p) => p.status === 'Izin Pulang').length;
    const udzurHaid = uniqueSessionRecords.filter((p) => p.status === 'Udzur Syar\'i / Haid').length;
    const alpa = uniqueSessionRecords.filter((p) => p.status === 'Alpa / Tanpa Keterangan').length;
    const belumScan = Math.max(0, total - recorded);

    return { total, recorded, hadir, terlambat, izinSakit, izinPulang, udzurHaid, alpa, belumScan };
  }, [students.length, uniqueSessionRecords]);

  // 1-Click Escalate Alpa Sholat -> Pelanggaran (with duplicate prevention!)
  const handleEscalateAlpaToViolations = async (singleStudent?: PrayerAttendance) => {
    if (!onSaveViolation) {
      onShowToast?.('Integrasi Tidak Tersedia', 'Handler penyimpanan pelanggaran belum aktif.', 'warning');
      return;
    }

    const targets = singleStudent
      ? [singleStudent]
      : uniqueSessionRecords.filter((r) => r.status === 'Alpa / Tanpa Keterangan');

    if (targets.length === 0) {
      onShowToast?.('Tidak Ada Siswa Alpa', `Belum ada siswa berstatus Alpa pada sesi ${selectedPrayerTime}.`, 'info');
      return;
    }

    const violationLabel = `Tidak mengikuti ${selectedPrayerTime} berjamaah tanpa keterangan (Alpa)`;
    const nonDuplicateTargets = targets.filter((rec) => {
      const sid = String(rec.studentId).trim().toLowerCase();
      return !violations.some(
        (v) =>
          String(v.studentId).trim().toLowerCase() === sid &&
          v.date === selectedDate &&
          v.violation.toLowerCase().includes(selectedPrayerTime.toLowerCase())
      );
    });

    if (nonDuplicateTargets.length === 0) {
      onShowToast?.(
        'Sudah Tercatat di Pelanggaran',
        `Seluruh siswa Alpa pada sesi ${selectedPrayerTime} (${selectedDate}) sudah tercatat di data pelanggaran.`,
        'info'
      );
      return;
    }

    const confirmed = onAskConfirm
      ? await onAskConfirm(
          'Catat Alpa Sholat ke Pelanggaran?',
          `Akan membuat ${nonDuplicateTargets.length} laporan pelanggaran Tingkat 1 untuk siswa Alpa sesi ${selectedPrayerTime} (${selectedDate}) atas nama pelapor ${officerName}. Lanjutkan?`
        )
      : true;
    if (!confirmed) return;

    nonDuplicateTargets.forEach((rec, idx) => {
      const newViolation: Violation = {
        id: `v-pa-${Date.now() + idx}-${rec.studentId}`,
        studentId: rec.studentId,
        studentName: rec.studentName,
        date: selectedDate,
        level: 1,
        violation: violationLabel,
        sanction: 'Teguran lisan, pembinaan ibadah, dan surat pernyataan disiplin sholat berjamaah.',
        note: `Otomatis terintegrasi dari Absen Sesi ${selectedPrayerTime} (${selectedDate}) — Asrama ${rec.dorm}.`,
        reporter: officerName || 'Petugas Asrama',
        semester: config.semester || 'Genap',
        academicYear: config.academicYear || '2025/2026',
        status: 'Baru'
      };
      onSaveViolation(newViolation, false);
    });

    onShowToast?.(
      'Tercatat di Modul Pelanggaran',
      `${nonDuplicateTargets.length} laporan pelanggaran Alpa ${selectedPrayerTime} berhasil dibuat.`,
      'success'
    );
  };

  // Card filter students
  const filteredStudentsForCards = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(cardSearch.toLowerCase()) ||
        s.id.toLowerCase().includes(cardSearch.toLowerCase()) ||
        s.dorm.toLowerCase().includes(cardSearch.toLowerCase());
      const matchClass = cardClassFilter === '' || s.class === cardClassFilter;
      return matchSearch && matchClass;
    });
  }, [students, cardSearch, cardClassFilter]);

  const toggleSelectAllCards = () => {
    if (selectedStudentIdsForCards.length === filteredStudentsForCards.length) {
      setSelectedStudentIdsForCards([]);
    } else {
      setSelectedStudentIdsForCards(filteredStudentsForCards.map((s) => s.id));
    }
  };

  const toggleSelectCard = (id: string) => {
    if (selectedStudentIdsForCards.includes(id)) {
      setSelectedStudentIdsForCards(selectedStudentIdsForCards.filter((x) => x !== id));
    } else {
      setSelectedStudentIdsForCards([...selectedStudentIdsForCards, id]);
    }
  };

  // Filtered Recap Records
  const filteredRecapRecords = useMemo(() => {
    return prayerAttendance.filter((p) => {
      const matchDate = !recapDateFilter || p.date === recapDateFilter;
      const matchPrayer = recapPrayerFilter === 'Semua' || p.prayerTime === recapPrayerFilter;
      const matchClass = recapClassFilter === 'Semua' || p.class === recapClassFilter;
      const q = recapSearch.toLowerCase();
      const matchSearch =
        p.studentName.toLowerCase().includes(q) ||
        p.studentId.toLowerCase().includes(q) ||
        p.dorm.toLowerCase().includes(q);
      return matchDate && matchPrayer && matchClass && matchSearch;
    });
  }, [prayerAttendance, recapDateFilter, recapPrayerFilter, recapClassFilter, recapSearch]);

  // Export & Save Prayer Attendance Data as JSON File
  const handleExportJSON = (dateOnly = false) => {
    const recordsToSave = dateOnly
      ? prayerAttendance.filter((p) => p.date === selectedDate)
      : prayerAttendance;

    if (recordsToSave.length === 0) {
      onShowToast?.('Data Kosong', 'Tidak ada data absensi sholat untuk disimpan atau diunduh.', 'warning');
      return;
    }

    const jsonString = JSON.stringify(recordsToSave, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = dateOnly
      ? `absensi_sholat_${selectedPrayerTime}_${selectedDate}.json`
      : `absensi_sholat_semua_${new Date().toISOString().split('T')[0]}.json`;

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast?.('JSON Absensi Diunduh', `${recordsToSave.length} rekam absensi disimpan ke ${filename}.`, 'success');
  };

  // Import Prayer Attendance Data from JSON File
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = evt.target?.result as string;
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed)) {
          onShowToast?.('Format JSON Tidak Valid', 'Isi file harus berupa daftar array rekam absensi sholat.', 'error');
          return;
        }

        const validRecords: PrayerAttendance[] = parsed.filter(
          (item: any) => item && item.studentId && item.studentName && item.prayerTime && item.date
        );

        if (validRecords.length === 0) {
          onShowToast?.('Data Kosong', 'File JSON tidak berisi rekam data absensi sholat yang valid.', 'warning');
          return;
        }

        // Merge without duplicate (date + prayerTime + studentId)
        const existingCompositeKeys = new Set(
          prayerAttendance.map((p) => `${p.date}|${p.prayerTime}|${String(p.studentId).trim().toLowerCase()}`)
        );
        const newRecords = validRecords.filter(
          (r) => !existingCompositeKeys.has(`${r.date}|${r.prayerTime}|${String(r.studentId).trim().toLowerCase()}`)
        );

        const combined = [...newRecords, ...prayerAttendance];
        prayerAttendanceRef.current = combined;
        onSavePrayerAttendance(combined);
        onShowToast?.(
          'Impor JSON Berhasil',
          `${newRecords.length} rekam absensi baru ditambahkan (total ${combined.length} data).`,
          'success'
        );
      } catch (err: any) {
        onShowToast?.('Gagal Impor JSON', err?.message || 'Format file JSON tidak valid.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Export Recap PDF with Official School Letterhead (Kop Surat)
  const handleExportRecapPDF = async () => {
    if (onShowToast) {
      onShowToast('Menyiapkan Dokumen', 'Membuat Laporan PDF Resmi dengan Kop Surat & Logo...', 'info');
    }
    try {
      const isAll = recapPrayerFilter === 'Semua';
      const targetSession = isAll ? 'Semua Sesi Presensi' : recapPrayerFilter;
      await generatePrayerAttendanceReportPDF(
        filteredRecapRecords,
        config,
        {
          date: recapDateFilter || new Date().toISOString().split('T')[0],
          prayerTime: targetSession,
          classFilter: recapClassFilter === 'Semua' ? 'Semua Jenjang' : recapClassFilter,
          dormFilter: 'Semua Asrama',
          officerName: officerName || 'Petugas / Pembina Asrama'
        },
        students
      );
      if (onShowToast) {
        onShowToast('Laporan Siap', 'Laporan Presensi Asrama resmi dengan Kop Surat telah diunduh.', 'success');
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) {
        onShowToast('Gagal', 'Terjadi kesalahan saat memproses laporan PDF.', 'error');
      }
    }
  };

  // Export Current Live Session PDF with Official Letterhead
  const handlePrintCurrentSessionPDF = async () => {
    const sDef = getSessionDef(selectedPrayerTime);
    if (onShowToast) {
      onShowToast('Menyiapkan Dokumen', `Membuat Lembar Presensi ${sDef.name} (${selectedDate}) dengan Kop Surat...`, 'info');
    }
    try {
      // Determine student scope based on current active filter
      const targetStudentList =
        liveFilterTab === 'SD' || liveFilterTab === 'SMP' || liveFilterTab === 'SMA'
          ? students.filter((s) => s.class === liveFilterTab)
          : students;

      // Construct a complete attendance list for all students in scope
      // Students who have not scanned yet are recorded as Alpa so the report and Total Siswa are 100% complete
      const fullRecordsToPrint: PrayerAttendance[] = targetStudentList.map((s) => {
        const existing = todaySessionMap.get(String(s.id).trim().toLowerCase());
        if (existing) return existing;
        return {
          id: `unscanned-${s.id}`,
          studentId: s.id,
          studentName: s.name,
          class: s.class,
          dorm: s.dorm,
          prayerTime: selectedPrayerTime,
          date: selectedDate,
          timestamp: '-',
          status: 'Alpa / Tanpa Keterangan',
          note: 'Belum Presensi'
        };
      });

      const recordsToSend = fullRecordsToPrint.length > 0 ? fullRecordsToPrint : todaySessionRecords;

      await generatePrayerAttendanceReportPDF(
        recordsToSend,
        config,
        {
          date: selectedDate,
          prayerTime: selectedPrayerTime,
          classFilter:
            liveFilterTab === 'SD' || liveFilterTab === 'SMP' || liveFilterTab === 'SMA'
              ? liveFilterTab
              : 'Semua Kelas',
          dormFilter: 'Semua Asrama',
          officerName: officerName || (sDef.category === 'Makan' ? 'Petugas Dapur / Pembina' : 'Pembina Asrama')
        },
        targetStudentList
      );
      if (onShowToast) {
        onShowToast('Presensi Siap', `Daftar hadir ${sDef.name} dengan Kop Surat berhasil diunduh.`, 'success');
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) {
        onShowToast('Gagal', 'Terjadi kesalahan saat mencetak presensi sesi.', 'error');
      }
    }
  };

  // Export Blank Attendance Checklist PDF with Letterhead for physical checking
  const handleExportBlankTemplatePDF = async () => {
    const sDef = getSessionDef(selectedPrayerTime);
    if (onShowToast) {
      onShowToast('Menyiapkan Dokumen', `Membuat Blanko Presensi ${sDef.name} (Kop Surat) untuk presensi manual...`, 'info');
    }
    try {
      await generatePrayerAttendanceReportPDF(
        [],
        config,
        {
          date: selectedDate,
          prayerTime: selectedPrayerTime,
          classFilter: 'Semua Kelas',
          dormFilter: 'Semua Asrama',
          officerName: officerName || (sDef.category === 'Makan' ? 'Petugas Dapur / Pembina' : 'Pembina Asrama'),
          isBlankTemplate: true
        },
        students
      );
      if (onShowToast) {
        onShowToast('Blanko Siap', `Blanko presensi ${sDef.name} dengan Kop Surat berhasil diunduh.`, 'success');
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) {
        onShowToast('Gagal', 'Terjadi kesalahan saat membuat blanko.', 'error');
      }
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Switcher Navigation Bar */}
      <div className="no-print bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
          <button
            onClick={() => setActiveSubTab('face')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all whitespace-nowrap ${
              activeSubTab === 'face'
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-md shadow-red-600/30'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Camera className={`w-4 h-4 ${activeSubTab === 'face' ? 'text-red-200' : 'text-slate-400'}`} />
            <span>Presensi Wajah AI</span>
            <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded-full font-mono uppercase font-black">
              Face ID
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('scanner')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all whitespace-nowrap ${
              activeSubTab === 'scanner'
                ? 'bg-red-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <QrCode className={`w-4 h-4 ${activeSubTab === 'scanner' ? 'text-red-200' : 'text-slate-400'}`} />
            <span>QR Scanner & RFID</span>
          </button>
          
          <button
            onClick={() => setActiveSubTab('cards')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all whitespace-nowrap ${
              activeSubTab === 'cards'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <QrCode className={`w-4 h-4 ${activeSubTab === 'cards' ? 'text-indigo-200' : 'text-slate-400'}`} />
            <span>Generator Kartu QR</span>
          </button>

          <button
            onClick={() => setActiveSubTab('checklist')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all whitespace-nowrap ${
              activeSubTab === 'checklist'
                ? 'bg-teal-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <CheckSquare className={`w-4 h-4 ${activeSubTab === 'checklist' ? 'text-teal-200' : 'text-slate-400'}`} />
            <span>Ceklist Harian</span>
          </button>

          <button
            onClick={() => setActiveSubTab('recap')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all whitespace-nowrap ${
              activeSubTab === 'recap'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileSpreadsheet className={`w-4 h-4 ${activeSubTab === 'recap' ? 'text-blue-200' : 'text-slate-400'}`} />
            <span>Laporan Rekap Hadir</span>
          </button>
        </div>

        <div className="flex items-center gap-2 pr-2">
          <button
            onClick={() => setIsArduinoModalOpen(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg font-bold transition-all whitespace-nowrap bg-amber-100 text-amber-700 hover:bg-amber-200 border border-amber-300 text-xs"
          >
            <Cpu className="w-4 h-4 text-amber-600" /> Hardware & Arduino RFID
          </button>
        </div>
      </div>

      {/* Hidden File Input for JSON Attendance Import */}
      <input
        type="file"
        ref={jsonFileInputRef}
        onChange={handleImportJSON}
        accept=".json,application/json"
        className="hidden"
      />

      {/* HEADER BANNER */}
      <div className="no-print bg-gradient-to-r from-slate-900 via-slate-800 to-red-950 text-white rounded-2xl p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-600/30 border border-red-500/40 rounded-full text-red-200 text-xs font-semibold mb-3 backdrop-blur-sm">
              <QrCode className="w-3.5 h-3.5 text-amber-300" /> Modul Presensi Asrama (Sholat, Makan & Kegiatan)
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">
              Presensi & Kartu QR Code Asrama
            </h1>
            <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
              Presensi digital terpadu untuk Sholat Berjamaah 5 Waktu, Ruang Makan / Dapur Asrama (Sarapan, Siang, Malam, Sahur), dan Kegiatan Asrama menggunakan Barcode Gun, Webcam QR Scanner, atau Arduino RFID.
            </p>
          </div>
        </div>
        <QrCode className="absolute right-4 -bottom-8 w-60 h-60 text-white/5 pointer-events-none" />
      </div>

      {/* SUB-TAB 0: FACE RECOGNITION AI ATTENDANCE */}
      {activeSubTab === 'face' && (
        <div className="no-print space-y-6">
          <FaceAttendanceScanner
            students={students}
            prayerAttendance={prayerAttendance}
            selectedDate={selectedDate}
            selectedPrayerTime={selectedPrayerTime}
            sessionCategoryFilter={sessionCategoryFilter}
            onDateChange={(d) => setSelectedDate(d)}
            onPrayerTimeChange={(s) => setSelectedPrayerTime(s)}
            onRecordAttendance={handleRecordFaceAttendance}
            onSaveStudentFace={handleSaveStudentFace}
            onDeleteStudentFace={handleDeleteStudentFace}
            onShowToast={onShowToast}
            onSwitchToQrScanner={() => setActiveSubTab('scanner')}
          />
        </div>
      )}

      {/* SUB-TAB 1: LIVE QR SCANNER & ATTENDANCE RECORDING */}
      {activeSubTab === 'scanner' && (
        <div className="no-print space-y-6">
          {/* Quick banner recommendation to try Face Recognition */}
          <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white rounded-2xl p-4 flex items-center justify-between gap-4 shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm leading-tight">
                  Coba Presensi Pengenal Wajah (Face Recognition AI)!
                </h4>
                <p className="text-xs text-red-100">
                  Presensi otomatis tanpa perlu bawa kartu atau scan QR. Siswa cukup berdiri di depan kamera.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSubTab('face')}
              className="bg-white text-red-700 hover:bg-red-50 font-black text-xs px-4 py-2 rounded-xl shrink-0 shadow transition active:scale-95"
            >
              Buka Presensi Wajah →
            </button>
          </div>
          {/* Controls Bar: Session Setup & Quick Stats */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            {/* Category Filter Pills & Active Session Info */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-600 mr-1 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5 text-red-600" /> Kategori Sesi:
                </span>
                {(['Semua', 'Sholat', 'Makan', 'Kegiatan'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSessionCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      sessionCategoryFilter === cat
                        ? cat === 'Makan'
                          ? 'bg-orange-600 text-white shadow-sm'
                          : cat === 'Sholat'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : cat === 'Kegiatan'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-900 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat === 'Sholat' ? '🕌 Sholat' : cat === 'Makan' ? '🍽️ Makan' : cat === 'Kegiatan' ? '📋 Kegiatan' : 'Semua'}
                  </button>
                ))}
              </div>

              {/* Active Session Badge */}
              {(() => {
                const sDef = getSessionDef(selectedPrayerTime);
                return (
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-extrabold border ${sDef.badgeBg} ${sDef.badgeText}`}>
                    <span>{sDef.icon}</span>
                    <span>Sesi Aktif: {sDef.name}</span>
                    <span className="opacity-70 text-[10px] font-normal font-mono">({sDef.defaultTimeRange})</span>
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-red-600" /> Tanggal Absensi:
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-red-600" /> Sesi Presensi (Sholat / Makan / Kegiatan):
                </label>
                <select
                  value={selectedPrayerTime}
                  onChange={(e) => setSelectedPrayerTime(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  {(sessionCategoryFilter === 'Semua' || sessionCategoryFilter === 'Sholat') && (
                    <optgroup label="🕌 Sholat Berjamaah">
                      <option value="Subuh">🕌 Sholat Subuh</option>
                      <option value="Dhuha">☀️ Sholat Dhuha</option>
                      <option value="Dzuhur">🕌 Sholat Dzuhur</option>
                      <option value="Ashar">🕌 Sholat Ashar</option>
                      <option value="Maghrib">🕌 Sholat Maghrib</option>
                      <option value="Isya">🕌 Sholat Isya</option>
                      <option value="Tahajjud / Qiyamul Lail">🌙 Tahajjud / Qiyamul Lail</option>
                    </optgroup>
                  )}
                  {(sessionCategoryFilter === 'Semua' || sessionCategoryFilter === 'Makan') && (
                    <optgroup label="🍽️ Ruang Makan & Dapur Asrama">
                      <option value="Sarapan Pagi">🍳 Makan Pagi (Sarapan)</option>
                      <option value="Makan Siang">🍱 Makan Siang</option>
                      <option value="Makan Malam">🍲 Makan Malam</option>
                      <option value="Sahur">🥣 Makan Sahur (Puasa)</option>
                      <option value="Buka Puasa">🌴 Buka Puasa / Ta'jil</option>
                      <option value="Snack / Ekstra Gizi">🥛 Snack Sore / Ekstra Nutrisi</option>
                    </optgroup>
                  )}
                  {(sessionCategoryFilter === 'Semua' || sessionCategoryFilter === 'Kegiatan') && (
                    <optgroup label="📋 Kegiatan Asrama">
                      <option value="Kajian / Kegiatan">📖 Kajian / Halaqah Qur'an</option>
                      <option value="Apel / Baris Asrama">📢 Apel Pagi / Malam Asrama</option>
                      <option value="Kebersihan / Ro'an">🧹 Kerja Bakti / Ro'an Asrama</option>
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-red-600" /> Petugas / Pembina:
                </label>
                <input
                  type="text"
                  value={officerName}
                  onChange={(e) => setOfficerName(e.target.value)}
                  placeholder="Nama Pembina / Wali Asuh / Petugas Dapur"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    primeAttendanceAudio();
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (next) {
                      speakAttendance(students[0]?.name || 'Ahmad Santoso', 'Hadir');
                    }
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-all border ${
                    soundEnabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-sm'
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}
                  title="Aktifkan/Nonaktifkan Suara Keras & Sebut Nama 'Hadir, [Nama]' Otomatis"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600 animate-pulse" /> : <VolumeX className="w-4 h-4" />}
                  {soundEnabled ? 'Suara & Nama: ON' : 'Suara: OFF'}
                </button>
                {soundEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      primeAttendanceAudio();
                      speakAttendance(students[0]?.name || 'Ahmad Santoso', 'Hadir');
                    }}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2 py-2 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 active:scale-95"
                    title="Tes Bunyi Keras & Suara 'Hadir, [Nama]'"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Tes
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleBulkMarkUnscannedAsAlpa()}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-3 py-2 rounded-lg text-xs shadow transition-all flex items-center justify-center gap-1.5"
                  title="Tandai sisa murid yang belum scan sebagai Alpa"
                >
                  <UserX className="w-3.5 h-3.5" /> Tutup Sesi (Alpa)
                </button>
              </div>
            </div>

            {/* Session Governance Bar: Auto-Terlambat Cutoff, Finalisasi/Kunci Sesi & Integrasi Pelanggaran */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoLateEnabled}
                    onChange={(e) => setAutoLateEnabled(e.target.checked)}
                    className="rounded accent-amber-600"
                  />
                  <span>Auto-Telat setelah:</span>
                </label>
                <input
                  type="time"
                  value={sessionCutoffTime}
                  onChange={(e) => setSessionCutoffTime(e.target.value)}
                  disabled={!autoLateEnabled}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-mono font-bold text-slate-800 disabled:opacity-50"
                  title="Scan setelah jam ini pada hari ini otomatis ditandai Terlambat"
                />
                {activeSessionLock && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 font-bold text-[11px]">
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    Difinalisasi oleh {activeSessionLock.lockedBy} ({activeSessionLock.lockedAt})
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onSaveViolation && stats.alpa > 0 && (
                  <button
                    type="button"
                    onClick={() => handleEscalateAlpaToViolations()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow transition-all active:scale-95"
                    title="Otomatis buat laporan pelanggaran untuk siswa yang Alpa pada sesi ini (anti-duplikat)"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Catat Pelanggaran Alpa ({stats.alpa})</span>
                  </button>
                )}
                {onNavigateTab && stats.alpa > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('violations')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 transition-all"
                  >
                    <span>Buka Pelanggaran →</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleSessionLock}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs border transition-all active:scale-95 ${
                    activeSessionLock
                      ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                      : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
                  }`}
                >
                  {activeSessionLock ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{activeSessionLock ? 'Buka Kunci Sesi' : 'Finalisasi / Kunci Sesi'}</span>
                </button>
              </div>
            </div>

            {/* Quick Action Row for Hadir Semua & Selecting Absent Students */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Zap className="w-4 h-4 text-amber-500 animate-bounce" /> Aksi Cepat Presensi Sesi Ini:
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMarkAllHadir('SD')}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Tandai seluruh murid SD sebagai HADIR sekaligus"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" /> Hadirkan Semua (SD)
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAllHadir('SMP')}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Tandai seluruh murid SMP sebagai HADIR sekaligus"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" /> Hadirkan Semua (SMP)
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAllHadir('SMA')}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Tandai seluruh murid SMA sebagai HADIR sekaligus"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" /> Hadirkan Semua (SMA)
                </button>

                <button
                  type="button"
                  onClick={() => setShowChecklistModal(true)}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 border border-slate-700 active:scale-95"
                  title="Buka checklist murid untuk memilih siapa saja yang tidak hadir / izin / sakit"
                >
                  <UserCheck className="w-4 h-4 text-amber-400" /> Pilih Siswa Tidak Hadir / Checklist
                </button>

                <button
                  type="button"
                  onClick={handlePrintCurrentSessionPDF}
                  className="bg-red-600 hover:bg-red-500 text-white font-bold px-3 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Cetak & Unduh Daftar Hadir Sholat Sesi Ini (PDF Resmi Ber-Kop Surat)"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak Presensi (Kop Surat)
                </button>

                <button
                  type="button"
                  onClick={handleExportBlankTemplatePDF}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3 py-2 rounded-xl text-xs border border-slate-300 transition-all flex items-center gap-1.5 active:scale-95"
                  title="Cetak Blanko Presensi Sholat Kosong Ber-Kop Surat untuk Musyrif/Imam di Masjid"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" /> Blanko Manual
                </button>

                <button
                  type="button"
                  onClick={() => handleExportJSON(true)}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Simpan & Unduh data absensi sholat sesi ini sebagai file JSON"
                >
                  <Download className="w-3.5 h-3.5" /> Simpan JSON Sesi Ini
                </button>

                <button
                  type="button"
                  onClick={() => handleExportJSON(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 border border-slate-700 active:scale-95"
                  title="Simpan & Unduh seluruh data absensi sholat sebagai file JSON"
                >
                  <HardDrive className="w-3.5 h-3.5 text-blue-400" /> Simpan JSON All
                </button>

                <button
                  type="button"
                  onClick={() => jsonFileInputRef.current?.click()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Impor rekam absensi dari file JSON"
                >
                  <Code2 className="w-3.5 h-3.5 text-indigo-200" /> Impor JSON
                </button>

                <button
                  type="button"
                  onClick={() => handleBulkMarkUnscannedAsAlpa()}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-3 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Tandai sisa murid yang belum scan sebagai Alpa"
                >
                  <UserX className="w-3.5 h-3.5" /> Tutup Sesi (Alpa)
                </button>
              </div>
            </div>

            {/* Live KPI Metric Cards for selected prayer / meal / activity */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-3 border-t border-slate-100">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-slate-600 font-bold uppercase tracking-wider block">Total Murid</span>
                <span className="text-2xl font-black text-slate-900 mt-1 block">{stats.total}</span>
                <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">Terdaftar</span>
              </div>
              <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-emerald-800 font-bold uppercase tracking-wider block">Total Hadir</span>
                <span className="text-2xl font-black text-emerald-700 mt-1 block">{stats.hadir}</span>
                <span className="text-[10px] text-emerald-600 font-medium mt-0.5 block">Tepat Waktu</span>
              </div>
              <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-amber-800 font-bold uppercase tracking-wider block">Terlambat</span>
                <span className="text-2xl font-black text-amber-700 mt-1 block">{stats.terlambat}</span>
                <span className="text-[10px] text-amber-600 font-medium mt-0.5 block">Susulan</span>
              </div>
              <div className="bg-pink-50/90 border border-pink-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-pink-800 font-bold uppercase tracking-wider block">Udzur / Haid</span>
                <span className="text-2xl font-black text-pink-700 mt-1 block">{stats.udzurHaid}</span>
                <span className="text-[10px] text-pink-600 font-medium mt-0.5 block">Otomatis Haid</span>
              </div>
              <div className="bg-purple-50/90 border border-purple-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-purple-800 font-bold uppercase tracking-wider block">Izin Pulang</span>
                <span className="text-2xl font-black text-purple-700 mt-1 block">{stats.izinPulang}</span>
                <span className="text-[10px] text-purple-600 font-medium mt-0.5 block">Di Luar Asrama</span>
              </div>
              <div className="bg-teal-50/90 border border-teal-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-teal-800 font-bold uppercase tracking-wider block">Izin Sakit</span>
                <span className="text-2xl font-black text-teal-700 mt-1 block">{stats.izinSakit}</span>
                <span className="text-[10px] text-teal-600 font-medium mt-0.5 block">UKS / Rawat</span>
              </div>
              <div className="bg-rose-50/90 border border-rose-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-rose-800 font-bold uppercase tracking-wider block">Alpa</span>
                <span className="text-2xl font-black text-rose-700 mt-1 block">{stats.alpa}</span>
                <span className="text-[10px] text-rose-600 font-medium mt-0.5 block">Tanpa Izin</span>
              </div>
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3 text-center shadow-sm">
                <span className="text-[11px] text-indigo-800 font-bold uppercase tracking-wider block">Belum Scan</span>
                <span className="text-2xl font-black text-indigo-700 mt-1 block">{stats.belumScan}</span>
                <span className="text-[10px] text-indigo-500 font-medium mt-0.5 block">Menunggu</span>
              </div>
            </div>
          </div>

          {/* MAIN SCANNER AREA & MANUAL INPUT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Arduino RFID Hardware, QR Webcam Scanner & USB Gun Input */}
            <div className="lg:col-span-6 space-y-4">
              {/* ARDUINO & WEB SERIAL RFID LIVE STATUS PANEL */}
              <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-4 shadow-md space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-amber-400" />
                    <span className="font-bold text-xs">Arduino / ESP32 RFID Web Serial Reader</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      isSerialConnected
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isSerialConnected ? '● Serial Connected' : 'Serial Disconnected'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3">
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    {isSerialConnected
                      ? `Mendengarkan data tap kartu RFID dari Arduino via Web Serial (${serialBaudRate} Baud)...`
                      : 'Hubungkan modul Arduino/ESP32 RFID via USB Serial untuk absensi tap kartu otomatis.'}
                  </p>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isSerialConnected ? (
                      <button
                        type="button"
                        onClick={disconnectWebSerial}
                        className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all shadow"
                      >
                        <Unplug className="w-3.5 h-3.5" /> Putuskan
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={connectWebSerial}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all shadow"
                      >
                        <Plug className="w-3.5 h-3.5" /> Hubungkan Serial
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsArduinoModalOpen(true)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold p-1.5 rounded-lg text-xs border border-slate-700 transition"
                      title="Pengaturan Hardware & Sketsa Arduino"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {serialLogs.length > 0 && (
                  <div className="bg-slate-950 rounded-xl p-2.5 border border-slate-800 font-mono text-[10px] text-emerald-400 max-h-24 overflow-y-auto space-y-0.5 shadow-inner">
                    {serialLogs.slice(0, 4).map((log, i) => (
                      <div key={i} className="truncate">{log}</div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-md space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Camera className="w-4 h-4 text-red-600" /> Pemindai QR Code Kamera
                  </h3>
                  <button
                    onClick={() => {
                      primeAttendanceAudio();
                      setIsScannerActive(!isScannerActive);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow ${
                      isScannerActive
                        ? 'bg-rose-600 text-white hover:bg-rose-500'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    {isScannerActive ? <X className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                    {isScannerActive ? 'Matikan Kamera' : 'Nyalakan Kamera Scanner'}
                  </button>
                </div>

                {/* Camera Selector (Depan / Belakang) Controls */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5">
                      <SwitchCamera className="w-4 h-4 text-red-600" /> Pilih Kamera:
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-red-100 text-red-700 uppercase">
                      {selectedCameraId
                        ? 'Kamera Spesifik'
                        : cameraFacingMode === 'environment'
                        ? 'Kamera Belakang'
                        : 'Kamera Depan'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCameraId('');
                        setCameraFacingMode('environment');
                      }}
                      className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all border text-xs ${
                        !selectedCameraId && cameraFacingMode === 'environment'
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5 text-amber-400" /> Kamera Belakang (Rear)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCameraId('');
                        setCameraFacingMode('user');
                      }}
                      className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all border text-xs ${
                        !selectedCameraId && cameraFacingMode === 'user'
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" /> Kamera Depan (Front)
                    </button>
                  </div>

                  {availableCameras.length > 0 && (
                    <div className="pt-1.5 border-t border-slate-200">
                      <label className="block text-[11px] text-slate-600 font-semibold mb-1">
                        Pilih perangkat kamera terdeteksi ({availableCameras.length}):
                      </label>
                      <select
                        value={selectedCameraId}
                        onChange={(e) => setSelectedCameraId(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      >
                        <option value="">-- Pilihan Kamera Depan / Belakang Otomatis --</option>
                        {availableCameras.map((cam, idx) => (
                          <option key={cam.id || idx} value={cam.id}>
                            {cam.label || `Kamera ${idx + 1} (${cam.id.substring(0, 8)})`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {isScannerActive ? (
                  <div className="space-y-2">
                    <div
                      id="qr-reader-element"
                      className="rounded-xl overflow-hidden border-2 border-red-500/40 bg-slate-950 min-h-[300px] relative"
                    >
                      {/* Scanning Animation Overlay */}
                      <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
                        <div className="w-48 h-48 border-2 border-red-500/30 rounded-lg relative overflow-hidden">
                          <div className="absolute top-0 left-0 w-full h-0.5 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-scanLine" />
                        </div>
                      </div>
                    </div>
                    {scannerError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" /> {scannerError}
                      </div>
                    )}
                    <p className="text-[11px] text-slate-500 text-center font-medium">
                      Arahkan QR Code Kartu Tanda Murid ke depan kamera. Scanner akan membaca kode secara otomatis.
                    </p>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl space-y-3">
                    <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full mx-auto flex items-center justify-center">
                      <Camera className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Kamera Scanner Non-Aktif</h4>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                        Klik tombol "Nyalakan Kamera Scanner" di atas untuk mengaktifkan pemindaian otomatis via webcam laptop/HP.
                      </p>
                    </div>
                  </div>
                )}

                {/* Hardware Gun / Manual Type Barcode Input */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-slate-600" /> Scanner Gun USB / Input Manual NISN:
                  </label>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleProcessScan(manualInputId);
                      setManualInputId('');
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={manualInputId}
                      onChange={(e) => setManualInputId(e.target.value)}
                      placeholder="Scan atau ketik NISN murid (cth: SR0001) lalu Enter..."
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs md:text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/30"
                    />
                    <button
                      type="submit"
                      className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow transition-all whitespace-nowrap"
                    >
                      Catat
                    </button>
                  </form>
                </div>
              </div>

              {/* Toast Card Result */}
              {lastScannedResult && (
                <div
                  className={`p-4 rounded-2xl border shadow-lg transition-all space-y-2 animate-fadeIn ${
                    lastScannedResult.status === 'Tidak Ditemukan'
                      ? 'bg-rose-950 text-rose-100 border-rose-500/50'
                      : lastScannedResult.isLeave || lastScannedResult.isSick
                      ? 'bg-amber-950 text-amber-100 border-amber-500/50'
                      : 'bg-emerald-950 text-emerald-100 border-emerald-500/50'
                  }`}
                >
                  <div className="flex items-start justify-between border-b border-white/10 pb-2">
                    <div className="flex items-center gap-2">
                      {lastScannedResult.status === 'Tidak Ditemukan' ? (
                        <AlertTriangle className="w-5 h-5 text-rose-400" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      )}
                      <span className="font-bold text-sm tracking-tight">{lastScannedResult.student.name}</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/10">
                      {lastScannedResult.timestamp}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-[10px] text-white/60 block">NISN / ID</span>
                      <span className="font-mono font-bold text-white">{lastScannedResult.student.id}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-white/60 block">Kelas & Asrama</span>
                      <span className="font-bold text-white">
                        {lastScannedResult.student.class} • {lastScannedResult.student.dorm}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-white/60 block">Status Presensi</span>
                      <span className="font-bold text-white uppercase">{lastScannedResult.status}</span>
                    </div>
                  </div>

                  <p className="text-[11px] font-medium pt-1 text-white/90 italic border-t border-white/10">
                    {lastScannedResult.message}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column: Live Scanned List & Interactive Checklist for selected session */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-md flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b pb-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Clock className="w-4 h-4 text-red-600" /> Log Absensi Sesi ({selectedPrayerTime} • {selectedDate})
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Daftar status presensi sholat murid terintegrasi ({stats.hadir} Hadir, {stats.alpa} Alpa, {stats.belumScan} Belum Scan).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMarkAllHadir('SD')}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1.5 rounded-lg text-[11px] shadow transition-all flex items-center gap-1 active:scale-95"
                      title="Tandai seluruh murid SD sebagai HADIR"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" /> Hadir SD
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarkAllHadir('SMP')}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1.5 rounded-lg text-[11px] shadow transition-all flex items-center gap-1 active:scale-95"
                      title="Tandai seluruh murid SMP sebagai HADIR"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" /> Hadir SMP
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkMarkUnscannedAsAlpa()}
                      className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-2.5 py-1.5 rounded-lg text-[11px] shadow transition-all flex items-center gap-1 active:scale-95"
                      title="Tandai semua siswa yang belum scan sebagai Alpa (Tidak Hadir)"
                    >
                      <UserX className="w-3.5 h-3.5 text-rose-200" /> Tutup Sesi (Alpa)
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowChecklistModal(true)}
                      className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-2.5 py-1.5 rounded-lg text-[11px] shadow transition-all flex items-center gap-1 active:scale-95"
                      title="Kelola & pilih siswa yang tidak hadir"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-amber-400" /> Filter Absen
                    </button>
                  </div>
                </div>

                {/* Fast Alpha Mode, View Mode Switcher & Search Bar */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex p-0.5 bg-slate-200 rounded-lg text-[11px] font-bold">
                        <button
                          onClick={() => setLiveLogViewMode('all')}
                          className={`px-3 py-1 rounded-md transition-all ${
                            liveLogViewMode === 'all'
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Semua Siswa ({students.length})
                        </button>
                        <button
                          onClick={() => setLiveLogViewMode('scanned')}
                          className={`px-3 py-1 rounded-md transition-all ${
                            liveLogViewMode === 'scanned'
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Terdata ({uniqueSessionRecords.length})
                        </button>
                      </div>

                      {/* Fast Alpha Mode Toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          const next = !fastAlphaMode;
                          setFastAlphaMode(next);
                          if (next) playBeep('warning');
                        }}
                        className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 ${
                          fastAlphaMode
                            ? 'bg-rose-600 text-white ring-2 ring-rose-400 animate-pulse'
                            : 'bg-white hover:bg-rose-50 text-rose-700 border border-rose-300'
                        }`}
                        title="Mode Alpha Cepat: Sekali klik nama/kartu murid langsung mengubah menjadi Alpa (Tidak Hadir) atau Hadir kembali"
                      >
                        <Zap className={`w-3.5 h-3.5 ${fastAlphaMode ? 'text-amber-200' : 'text-rose-600'}`} />
                        {fastAlphaMode ? '⚡ Mode Alpha Klik: AKTIF' : '⚡ Mode Alpha Klik'}
                      </button>
                    </div>

                    <div className="relative w-full sm:w-44">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        value={liveLogSearch}
                        onChange={(e) => setLiveLogSearch(e.target.value)}
                        placeholder="Cari siswa / NISN..."
                        className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-2.5 py-1 text-[11px] font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-red-500/30"
                      />
                    </div>
                  </div>

                  {/* Category Filter Pills (Semua, SD, SMP, Belum Scan, Alpa) */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setLiveFilterTab('ALL')}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-all ${
                        liveFilterTab === 'ALL'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Semua ({students.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveFilterTab('SD')}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-all ${
                        liveFilterTab === 'SD'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      SD ({students.filter((s) => s.class === 'SD').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveFilterTab('SMP')}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-all ${
                        liveFilterTab === 'SMP'
                          ? 'bg-blue-700 text-white'
                          : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200'
                      }`}
                    >
                      SMP ({students.filter((s) => s.class === 'SMP').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveFilterTab('BELUM_SCAN')}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-all ${
                        liveFilterTab === 'BELUM_SCAN'
                          ? 'bg-amber-600 text-white'
                          : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                      }`}
                    >
                      Belum Scan ({stats.belumScan})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveFilterTab('ALPA')}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-all ${
                        liveFilterTab === 'ALPA'
                          ? 'bg-rose-700 text-white'
                          : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                      }`}
                    >
                      Alpa ({stats.alpa})
                    </button>
                  </div>

                  {fastAlphaMode && (
                    <div className="bg-rose-100 border border-rose-300 text-rose-900 px-3 py-1.5 rounded-xl text-xs flex items-center justify-between animate-fadeIn">
                      <span className="flex items-center gap-1.5 font-bold">
                        <Zap className="w-3.5 h-3.5 text-rose-600 animate-bounce" />
                        Mode Alpha Cepat AKTIF: Klik pada baris / nama murid untuk langsung ubah Alpa ↔ Hadir!
                      </span>
                      <button
                        type="button"
                        onClick={() => setFastAlphaMode(false)}
                        className="text-[11px] font-bold text-rose-700 underline ml-2"
                      >
                        Matikan
                      </button>
                    </div>
                  )}
                </div>

                {/* Live Feed List */}
                <div className="max-h-[400px] overflow-y-auto space-y-2 pr-1">
                  {liveLogViewMode === 'scanned' ? (
                    /* MODE 1: SCANNED / RECORDED ONLY (DEDUPLICATED) */
                    uniqueSessionRecords.filter((rec) =>
                      rec.studentName.toLowerCase().includes(liveLogSearch.toLowerCase()) ||
                      rec.studentId.toLowerCase().includes(liveLogSearch.toLowerCase())
                    ).length === 0 ? (
                      <div className="text-center py-10 text-slate-400 space-y-2">
                        <QrCode className="w-10 h-10 mx-auto opacity-30 text-slate-500" />
                        <p className="text-xs font-medium">Belum ada data presensi untuk sholat {selectedPrayerTime}.</p>
                        <p className="text-[11px] text-slate-400">
                          Klik <button onClick={() => handleMarkAllHadir('SD')} className="text-emerald-600 font-bold underline">Hadir SD</button> atau <button onClick={() => handleMarkAllHadir('SMP')} className="text-emerald-600 font-bold underline">Hadir SMP</button> atau <button onClick={() => handleMarkAllHadir('SMA')} className="text-emerald-600 font-bold underline">Hadir SMA</button> atau beralih ke tab <button onClick={() => setLiveLogViewMode('all')} className="text-slate-800 font-bold underline">Semua Siswa</button> untuk pilih yang tidak hadir.
                        </p>
                      </div>
                    ) : (
                      uniqueSessionRecords
                        .filter((rec) =>
                          rec.studentName.toLowerCase().includes(liveLogSearch.toLowerCase()) ||
                          rec.studentId.toLowerCase().includes(liveLogSearch.toLowerCase())
                        )
                        .map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs hover:border-slate-300 transition-all gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                                  rec.status === 'Hadir'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : rec.status === 'Terlambat'
                                    ? 'bg-amber-100 text-amber-800'
                                    : rec.status === 'Izin Pulang' || rec.status === 'Izin Sakit'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {rec.studentName.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-slate-900 leading-tight truncate">{rec.studentName}</h4>
                                <p className="text-[10px] text-slate-500 font-medium truncate">
                                  {rec.studentId} • Kelas {rec.class} ({rec.dorm})
                                </p>
                              </div>
                            </div>

                            {/* Direct Status Selector */}
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <select
                                value={rec.status}
                                onChange={(e) =>
                                  handleUpdateStudentStatus(
                                    rec.studentId,
                                    rec.studentName,
                                    rec.class,
                                    rec.dorm,
                                    e.target.value as PrayerAttendance['status']
                                  )
                                }
                                className={`text-[10px] font-extrabold px-2 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                                  rec.status === 'Hadir'
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                    : rec.status === 'Terlambat'
                                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                                    : rec.status === 'Izin Sakit'
                                    ? 'bg-teal-100 text-teal-800 border-teal-300'
                                    : rec.status === 'Izin Pulang'
                                    ? 'bg-purple-100 text-purple-800 border-purple-300'
                                    : 'bg-rose-100 text-rose-800 border-rose-300'
                                }`}
                              >
                                <option value="Hadir">✓ Hadir</option>
                                <option value="Terlambat">⏱ Terlambat</option>
                                <option value="Udzur Syar'i / Haid">🌸 Udzur / Haid</option>
                                <option value="Izin Sakit">🤒 Izin Sakit</option>
                                <option value="Izin Pulang">🏖 Izin Pulang</option>
                                <option value="Alpa / Tanpa Keterangan">❌ Alpa / Absen</option>
                              </select>
                              {onSaveViolation && rec.status === 'Alpa / Tanpa Keterangan' && (
                                <button
                                  type="button"
                                  onClick={() => handleEscalateAlpaToViolations(rec)}
                                  className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold"
                                  title="Catat siswa Alpa ini ke Pelanggaran"
                                >
                                  + Pelanggaran
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                    )
                  ) : (
                    /* MODE 2: ALL REGISTERED STUDENTS CHECKLIST WITH 1-CLICK TOGGLE & FILTER */
                    students
                      .filter((s) => {
                        const matchSearch =
                          s.name.toLowerCase().includes(liveLogSearch.toLowerCase()) ||
                          s.id.toLowerCase().includes(liveLogSearch.toLowerCase()) ||
                          s.dorm.toLowerCase().includes(liveLogSearch.toLowerCase());
                        if (!matchSearch) return false;

                        const sid = String(s.id).trim().toLowerCase();
                        const existingRec = todaySessionMap.get(sid);
                        const currentStatus = existingRec ? existingRec.status : 'Belum Scan';

                        if (liveFilterTab === 'SD') return s.class === 'SD';
                        if (liveFilterTab === 'SMP') return s.class === 'SMP';
                        if (liveFilterTab === 'SMA') return s.class === 'SMA';
                        if (liveFilterTab === 'BELUM_SCAN') return currentStatus === 'Belum Scan';
                        if (liveFilterTab === 'ALPA') return currentStatus === 'Alpa / Tanpa Keterangan';
                        return true;
                      })
                      .map((s) => {
                        const sid = String(s.id).trim().toLowerCase();
                        const existingRec = todaySessionMap.get(sid);
                        const currentStatus = existingRec ? existingRec.status : 'Belum Scan';

                        return (
                          <div
                            key={s.id}
                            onClick={() => {
                              if (fastAlphaMode) {
                                handleToggleStudentHadirAlpa(s.id, s.name, s.class, s.dorm);
                              }
                            }}
                            className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-2.5 rounded-xl border text-xs transition-all gap-2 ${
                              fastAlphaMode ? 'cursor-pointer hover:ring-2 hover:ring-rose-400 select-none' : ''
                            } ${
                              currentStatus === 'Hadir'
                                ? 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300'
                                : currentStatus === 'Terlambat'
                                ? 'bg-amber-50/70 border-amber-200 hover:border-amber-300'
                                : currentStatus === 'Izin Sakit' || currentStatus === 'Izin Pulang'
                                ? 'bg-purple-50/70 border-purple-200 hover:border-purple-300'
                                : currentStatus === 'Alpa / Tanpa Keterangan'
                                ? 'bg-rose-50/80 border-rose-200 hover:border-rose-300'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleStudentHadirAlpa(s.id, s.name, s.class, s.dorm);
                                }}
                                title="Klik untuk beralih Hadir ↔ Alpa"
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 cursor-pointer transition-transform active:scale-90 ${
                                  currentStatus === 'Hadir'
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : currentStatus === 'Terlambat'
                                    ? 'bg-amber-600 text-white'
                                    : currentStatus === 'Izin Sakit' || currentStatus === 'Izin Pulang'
                                    ? 'bg-purple-600 text-white'
                                    : currentStatus === 'Alpa / Tanpa Keterangan'
                                    ? 'bg-rose-600 text-white ring-2 ring-rose-300 shadow-sm'
                                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                }`}
                              >
                                {currentStatus === 'Hadir' ? '✓' : currentStatus === 'Alpa / Tanpa Keterangan' ? '✕' : s.name.charAt(0)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="font-bold text-slate-900 leading-tight truncate text-[12px]">{s.name}</h4>
                                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-extrabold uppercase ${
                                    s.class === 'SD' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                                  }`}>
                                    {s.class}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500 font-medium truncate">
                                  {s.id} • {s.dorm}
                                  {existingRec?.timestamp && ` • Scan ${existingRec.timestamp}`}
                                </p>
                              </div>
                            </div>

                            {/* Direct Quick Toggle Buttons with 1-Tap Toggle */}
                            <div 
                              className="flex flex-wrap items-center gap-1 w-full sm:w-auto justify-end"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {/* 1-TAP PRIMARY TOGGLE BUTTON */}
                              <button
                                type="button"
                                onClick={() => handleToggleStudentHadirAlpa(s.id, s.name, s.class, s.dorm)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition-all flex items-center gap-1 shadow-xs active:scale-95 ${
                                  currentStatus === 'Hadir'
                                    ? 'bg-emerald-600 hover:bg-rose-600 text-white group ring-1 ring-emerald-500'
                                    : currentStatus === 'Alpa / Tanpa Keterangan'
                                    ? 'bg-rose-600 hover:bg-emerald-600 text-white group ring-1 ring-rose-500'
                                    : 'bg-slate-100 hover:bg-emerald-600 text-slate-700 hover:text-white border border-slate-300'
                                }`}
                                title="Klik 1 kali untuk beralih Hadir ↔ Alpa"
                              >
                                {currentStatus === 'Hadir' ? (
                                  <>
                                    <span>✓ Hadir</span>
                                    <span className="hidden sm:inline text-[9px] opacity-80 font-normal group-hover:inline">(klik: Alpa)</span>
                                  </>
                                ) : currentStatus === 'Alpa / Tanpa Keterangan' ? (
                                  <>
                                    <span>❌ Alpa</span>
                                    <span className="hidden sm:inline text-[9px] opacity-80 font-normal group-hover:inline">(klik: Hadir)</span>
                                  </>
                                ) : (
                                  <>
                                    <span>○ Hadirkan</span>
                                  </>
                                )}
                              </button>

                              {/* DIRECT ALPA BUTTON (if currently Hadir or Belum Scan) */}
                              {currentStatus !== 'Alpa / Tanpa Keterangan' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Alpa / Tanpa Keterangan')}
                                  className="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 transition-all active:scale-95"
                                  title="Tandai Alpa (Tidak Hadir)"
                                >
                                  ❌ Alpa
                                </button>
                              )}

                              {/* DIRECT HADIR BUTTON (if currently Alpa) */}
                              {currentStatus === 'Alpa / Tanpa Keterangan' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Hadir')}
                                  className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 transition-all active:scale-95"
                                  title="Tandai Hadir"
                                >
                                  ✓ Hadir
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Izin Sakit')}
                                className={`px-1.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                  currentStatus === 'Izin Sakit'
                                    ? 'bg-teal-600 text-white shadow-xs'
                                    : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200'
                                }`}
                                title="Izin Sakit"
                              >
                                🤒 Sakit
                              </button>

                              <button
                                type="button"
                                onClick={() => handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Izin Pulang')}
                                className={`px-1.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                  currentStatus === 'Izin Pulang'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200'
                                }`}
                                title="Izin Pulang"
                              >
                                🏖 Pulang
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Udzur Syar\'i / Haid')}
                                className={`px-1.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                  currentStatus === 'Udzur Syar\'i / Haid'
                                    ? 'bg-pink-600 text-white shadow-xs'
                                    : 'bg-pink-50 hover:bg-pink-100 text-pink-800 border border-pink-200'
                                }`}
                                title="Udzur Syar'i / Haid"
                              >
                                🌸 Haid
                              </button>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>

              {/* Bottom Footer Note */}
              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Presensi otomatis tersimpan.</span>
                <button
                  onClick={() => setActiveSubTab('recap')}
                  className="text-red-600 hover:underline font-bold flex items-center gap-1"
                >
                  Lihat Rekap Full &rarr;
                </button>
              </div>
            </div>
          </div>

          {/* INTERACTIVE MODAL CHECKLIST FOR SELECTING ABSENT STUDENTS */}
          {showChecklistModal && (
            <div className="no-print fixed inset-0 md:left-64 z-[40] bg-slate-50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center pb-24 animate-in fade-in slide-in-from-bottom-4">
              <div className="bg-white rounded-2xl max-w-4xl w-full my-4 sm:my-8 flex flex-col shadow-2xl overflow-hidden border border-slate-200">
                {/* Modal Header */}
                <div className="bg-slate-900 text-white p-5 flex items-start justify-between relative">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold border border-amber-500/30 mb-1">
                      <UserCheck className="w-3.5 h-3.5" /> Modul Presensi Cepat & Checklist Murid
                    </div>
                    <h3 className="font-extrabold text-lg text-white">
                      Kelola & Pilih Siswa Tidak Hadir
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Sesi Sholat <span className="font-bold text-amber-300">{selectedPrayerTime}</span> • Tanggal <span className="font-bold text-amber-300">{selectedDate}</span>
                    </p>
                  </div>

                  <button
                    onClick={() => setShowChecklistModal(false)}
                    className="p-1.5 text-slate-400 hover:text-white bg-white/10 rounded-full transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Quick Actions Toolbar */}
                <div className="bg-slate-50 border-b border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleMarkAllHadir('SD')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-200" /> Hadir Semua (SD)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkAllHadir('SMP')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-200" /> Hadir Semua (SMP)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkAllHadir('SMA')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-200" /> Hadir Semua (SMA)
                      </button>

                      {selectedChecklistIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-300 shadow-sm">
                          <span className="text-[11px] font-bold text-slate-700 px-2">
                            Aksi {selectedChecklistIds.length} Terpilih:
                          </span>
                          <button
                            type="button"
                            onClick={() => handleBatchSetStatus('Alpa / Tanpa Keterangan')}
                            className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-2.5 py-1 rounded-lg text-xs"
                          >
                            Set Alpa
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBatchSetStatus('Terlambat')}
                            className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-2.5 py-1 rounded-lg text-xs"
                          >
                            Set Terlambat
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBatchSetStatus('Izin Sakit')}
                            className="bg-teal-600 hover:bg-teal-500 text-white font-bold px-2.5 py-1 rounded-lg text-xs"
                          >
                            Set Sakit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBatchSetStatus('Izin Pulang')}
                            className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-2.5 py-1 rounded-lg text-xs"
                          >
                            Set Pulang
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBatchSetStatus('Udzur Syar\'i / Haid')}
                            className="bg-pink-600 hover:bg-pink-500 text-white font-bold px-2.5 py-1 rounded-lg text-xs"
                          >
                            Set Udzur/Haid
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="text-xs font-bold text-slate-700 flex items-center gap-3">
                      <span className="text-emerald-700">✓ Hadir: {stats.hadir}</span>
                      <span className="text-rose-700">❌ Alpa: {stats.alpa}</span>
                      <span className="text-slate-500">Belum Scan: {stats.belumScan}</span>
                    </div>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                    <div className="relative sm:col-span-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={checklistSearch}
                        onChange={(e) => setChecklistSearch(e.target.value)}
                        placeholder="Cari nama atau NISN..."
                        className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-1.5 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      />
                    </div>

                    <div>
                      <select
                        value={checklistClassFilter}
                        onChange={(e) => setChecklistClassFilter(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      >
                        <option value="">Semua Jenjang / Kelas</option>
                        <option value="SD">SD</option>
                        <option value="SMP">SMP</option>
                        <option value="SMA">SMA</option>
                      </select>
                    </div>

                    <div>
                      <select
                        value={checklistDormFilter}
                        onChange={(e) => setChecklistDormFilter(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      >
                        <option value="">Semua Gedung Asrama</option>
                        {Array.from(
                          (() => {
                            const map = new Map<string, string>();
                            [...(config.dormList || []), ...students.map((s) => s.dorm)].forEach((raw) => {
                              if (!raw || !raw.trim()) return;
                              const key = getDormKey(raw);
                              const canonical = getCanonicalDormName(raw, config?.dormList);
                              if (!map.has(key) || canonical.startsWith('Asrama ')) {
                                map.set(key, canonical);
                              }
                            });
                            return map.values();
                          })()
                        )
                          .sort((a, b) => a.localeCompare(b))
                          .map((dorm) => (
                            <option key={dorm} value={dorm}>
                              {dorm}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <select
                        value={checklistStatusFilter}
                        onChange={(e) => setChecklistStatusFilter(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                      >
                        <option value="Semua">Semua Status Presensi</option>
                        <option value="Belum Scan">Belum Scan / Absen</option>
                        <option value="Hadir">Hadir</option>
                        <option value="Terlambat">Terlambat</option>
                        <option value="Izin Sakit">Izin Sakit</option>
                        <option value="Izin Pulang">Izin Pulang</option>
                        <option value="Udzur Syar'i / Haid">Udzur Syar'i / Haid</option>
                        <option value="Alpa / Tanpa Keterangan">Alpa</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Modal Student Table List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto shadow-sm">
                    <table className="w-full text-left border-collapse text-xs min-w-[600px]">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-200">
                          <th className="p-3 w-10 text-center">
                            <input
                              type="checkbox"
                              checked={
                                selectedChecklistIds.length > 0 &&
                                selectedChecklistIds.length ===
                                  students.filter((s) => {
                                    const matchSearch =
                                      s.name.toLowerCase().includes(checklistSearch.toLowerCase()) ||
                                      s.id.toLowerCase().includes(checklistSearch.toLowerCase());
                                    const matchClass = !checklistClassFilter || s.class === checklistClassFilter;
                                    const matchDorm =
                                      !checklistDormFilter ||
                                      getDormKey(s.dorm) === getDormKey(checklistDormFilter);
                                    const sid = String(s.id).trim().toLowerCase();
                                    const rec = todaySessionMap.get(sid);
                                    const st = rec ? rec.status : 'Belum Scan';
                                    const matchStatus = checklistStatusFilter === 'Semua' || (checklistStatusFilter === 'Belum Scan' ? st === 'Belum Scan' : st === checklistStatusFilter);
                                    return matchSearch && matchClass && matchDorm && matchStatus;
                                  }).length
                              }
                              onChange={(e) => {
                                const matching = students.filter((s) => {
                                  const matchSearch =
                                    s.name.toLowerCase().includes(checklistSearch.toLowerCase()) ||
                                    s.id.toLowerCase().includes(checklistSearch.toLowerCase());
                                  const matchClass = !checklistClassFilter || s.class === checklistClassFilter;
                                  const matchDorm =
                                    !checklistDormFilter ||
                                    getDormKey(s.dorm) === getDormKey(checklistDormFilter);
                                  const sid = String(s.id).trim().toLowerCase();
                                  const rec = todaySessionMap.get(sid);
                                  const st = rec ? rec.status : 'Belum Scan';
                                  const matchStatus = checklistStatusFilter === 'Semua' || (checklistStatusFilter === 'Belum Scan' ? st === 'Belum Scan' : st === checklistStatusFilter);
                                  return matchSearch && matchClass && matchDorm && matchStatus;
                                });
                                if (e.target.checked) {
                                  setSelectedChecklistIds(matching.map((m) => m.id));
                                } else {
                                  setSelectedChecklistIds([]);
                                }
                              }}
                              className="rounded text-red-600 focus:ring-red-500"
                            />
                          </th>
                          <th className="p-3">Nama Murid & NISN</th>
                          <th className="p-3">Kelas & Asrama</th>
                          <th className="p-3">Status Saat Ini</th>
                          <th className="p-3 text-right">Aksi Ubah Status Cepat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-medium">
                        {students
                          .filter((s) => {
                            const matchSearch =
                              s.name.toLowerCase().includes(checklistSearch.toLowerCase()) ||
                              s.id.toLowerCase().includes(checklistSearch.toLowerCase());
                            const matchClass = !checklistClassFilter || s.class === checklistClassFilter;
                            const matchDorm =
                              !checklistDormFilter ||
                              getDormKey(s.dorm) === getDormKey(checklistDormFilter);

                            const sid = String(s.id).trim().toLowerCase();
                            const rec = todaySessionMap.get(sid);
                            const st = rec ? rec.status : 'Belum Scan';

                            const matchStatus =
                              checklistStatusFilter === 'Semua' ||
                              (checklistStatusFilter === 'Belum Scan' ? st === 'Belum Scan' : st === checklistStatusFilter);

                            return matchSearch && matchClass && matchDorm && matchStatus;
                          })
                          .map((s) => {
                            const sid = String(s.id).trim().toLowerCase();
                            const rec = todaySessionMap.get(sid);
                            const currentStatus = rec ? rec.status : 'Belum Scan';
                            const isChecked = selectedChecklistIds.includes(s.id);

                            return (
                              <tr
                                key={s.id}
                                className={`hover:bg-slate-50 transition-all ${
                                  isChecked ? 'bg-red-50/40' : ''
                                }`}
                              >
                                <td className="p-3 text-center">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedChecklistIds([...selectedChecklistIds, s.id]);
                                      } else {
                                        setSelectedChecklistIds(selectedChecklistIds.filter((id) => id !== s.id));
                                      }
                                    }}
                                    className="rounded text-red-600 focus:ring-red-500"
                                  />
                                </td>
                                <td className="p-3">
                                  <h4 className="font-bold text-slate-900 leading-tight">{s.name}</h4>
                                  <span className="text-[10px] font-mono font-bold text-slate-500">
                                    NISN: {s.id}
                                  </span>
                                </td>
                                <td className="p-3 text-slate-700">
                                  <span className="font-bold text-red-700">Kelas {s.class}</span>
                                  <span className="block text-[10px] text-slate-500">{s.dorm}</span>
                                </td>
                                <td className="p-3">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStudentHadirAlpa(s.id, s.name, s.class, s.dorm)}
                                    title="Klik cepat untuk beralih Hadir ↔ Alpa"
                                    className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase cursor-pointer hover:scale-105 active:scale-95 transition-all ${
                                      currentStatus === 'Hadir'
                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-rose-100 hover:text-rose-800'
                                        : currentStatus === 'Terlambat'
                                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                        : currentStatus === 'Izin Sakit' || currentStatus === 'Izin Pulang'
                                        ? 'bg-purple-100 text-purple-800 border border-purple-300'
                                        : currentStatus === 'Alpa / Tanpa Keterangan'
                                        ? 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-emerald-100 hover:text-emerald-800'
                                        : 'bg-slate-100 text-slate-600 border border-slate-300 hover:bg-emerald-100 hover:text-emerald-800'
                                    }`}
                                  >
                                    {currentStatus}
                                  </button>
                                </td>
                                <td className="p-3 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStudentHadirAlpa(s.id, s.name, s.class, s.dorm)}
                                      className={`px-2 py-1 rounded text-[10px] font-extrabold transition-all ${
                                        currentStatus === 'Hadir'
                                          ? 'bg-emerald-600 text-white shadow'
                                          : currentStatus === 'Alpa / Tanpa Keterangan'
                                          ? 'bg-rose-600 text-white shadow'
                                          : 'bg-slate-100 text-slate-700 hover:bg-emerald-100 border border-slate-300'
                                      }`}
                                      title="Klik untuk toggle Hadir ↔ Alpa"
                                    >
                                      {currentStatus === 'Hadir' ? '✓ Hadir' : currentStatus === 'Alpa / Tanpa Keterangan' ? '❌ Alpa' : '○ Hadirkan'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Hadir')
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                                        currentStatus === 'Hadir'
                                          ? 'bg-emerald-600 text-white shadow'
                                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                                      }`}
                                    >
                                      ✓
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Terlambat')
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                                        currentStatus === 'Terlambat'
                                          ? 'bg-amber-600 text-white shadow'
                                          : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                                      }`}
                                    >
                                      ⏱ Telat
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Izin Sakit')
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                                        currentStatus === 'Izin Sakit'
                                          ? 'bg-teal-600 text-white shadow'
                                          : 'bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200'
                                      }`}
                                    >
                                      🤒 Sakit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateStudentStatus(s.id, s.name, s.class, s.dorm, 'Izin Pulang')
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                                        currentStatus === 'Izin Pulang'
                                          ? 'bg-purple-600 text-white shadow'
                                          : 'bg-purple-50 text-purple-800 hover:bg-purple-100 border border-purple-200'
                                      }`}
                                    >
                                      🏖 Pulang
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateStudentStatus(
                                          s.id,
                                          s.name,
                                          s.class,
                                          s.dorm,
                                          'Alpa / Tanpa Keterangan'
                                        )
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                                        currentStatus === 'Alpa / Tanpa Keterangan'
                                          ? 'bg-rose-600 text-white shadow'
                                          : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                                      }`}
                                    >
                                      ❌ Alpa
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

                {/* Modal Footer */}
                <div className="bg-slate-100 border-t border-slate-200 p-4 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">
                    Total {students.length} murid terdaftar dalam sistem.
                  </span>
                  <button
                    onClick={() => setShowChecklistModal(false)}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2 rounded-xl text-xs shadow transition-all"
                  >
                    Selesai / Tutup Checklist
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: OFFICIAL STUDENT QR CODE CARD GENERATOR */}
      {activeSubTab === 'cards' && (
        <div className="space-y-6">
          {/* Controls Bar & HD Print Customization Panel */}
          <div className="no-print bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-red-600" /> Generator & Cetak Kartu Tanda Murid Official (CR80 HD)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Cetak Kartu Tanda Murid standar ID-1 / CR80 (85.6 x 54 mm) dengan QR Code resolusi tinggi untuk absensi sholat & keasramaan.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <button
                  onClick={toggleSelectAllCards}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3 py-2 rounded-xl text-xs transition-all border border-slate-200"
                >
                  {selectedStudentIdsForCards.length === filteredStudentsForCards.length && filteredStudentsForCards.length > 0
                    ? 'Batal Pilih Semua'
                    : `Pilih Semua Tampil (${filteredStudentsForCards.length})`}
                </button>

                <button
                  onClick={async () => {
                    const targetList = selectedStudentIdsForCards.length > 0
                      ? students.filter((s) => selectedStudentIdsForCards.includes(s.id))
                      : filteredStudentsForCards;
                    if (targetList.length === 0) {
                      onShowToast?.('Pilih Murid', 'Pilih minimal 1 murid untuk dicetak!', 'warning');
                      return;
                    }
                    onShowToast?.('Mengekspor PNG', `Membuat Gambar PNG ${targetList.length} Kartu...`, 'info');
                    await downloadMultipleCardsPNG(targetList, config, (cur, total) => {
                      onShowToast?.('Mengekspor PNG', `Proses ${cur}/${total} Kartu...`, 'info');
                    });
                    onShowToast?.('Selesai Ekspor PNG', `Berhasil mengunduh ${targetList.length} Gambar Kartu PNG (Resolusi Tinggi 300 DPI).`, 'success');
                  }}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
                  title="Unduh Kartu Tanda Murid sebagai Gambar PNG Resolusi Tinggi (1011x638 px)"
                >
                  <Download className="w-4 h-4 text-amber-100" />
                  {selectedStudentIdsForCards.length > 0
                    ? `Unduh Gambar PNG (${selectedStudentIdsForCards.length})`
                    : `Unduh Gambar PNG (${filteredStudentsForCards.length})`}
                </button>

                <button
                  onClick={async () => {
                    const targetList = selectedStudentIdsForCards.length > 0
                      ? students.filter((s) => selectedStudentIdsForCards.includes(s.id))
                      : filteredStudentsForCards;
                    if (targetList.length === 0) {
                      onShowToast?.('Pilih Murid', 'Pilih minimal 1 murid untuk dicetak!', 'warning');
                      return;
                    }
                    onShowToast?.('Mencetak PDF CR80', `Membuat PDF ${targetList.length} Kartu QR Absensi...`, 'info');
                    await generateAllStudentCardsPDF(targetList, config);
                    onShowToast?.('Mencetak PDF Selesai', `Berhasil mengekspor ${targetList.length} Kartu QR Absensi (CR80: 85.6 x 54 mm).`, 'success');
                  }}
                  className="bg-indigo-700 hover:bg-indigo-600 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
                  title="Cetak PDF Kartu QR Absensi Terpilih Ukuran CR80 (85.6 x 54 mm per halaman)"
                >
                  <Printer className="w-4 h-4 text-indigo-200" />
                  {selectedStudentIdsForCards.length > 0
                    ? `Cetak Terpilih PDF (${selectedStudentIdsForCards.length})`
                    : `Cetak Semua PDF (${filteredStudentsForCards.length})`}
                </button>

                <button
                  onClick={async () => {
                    const targetList = selectedStudentIdsForCards.length > 0
                      ? students.filter((s) => selectedStudentIdsForCards.includes(s.id))
                      : filteredStudentsForCards;
                    if (targetList.length === 0) {
                      onShowToast?.('Pilih Murid', 'Pilih minimal 1 murid untuk dicetak!', 'warning');
                      return;
                    }
                    onShowToast?.('Mencetak Grid A4', `Membuat PDF Grid A4 ${targetList.length} Kartu QR Absensi...`, 'info');
                    await generateStudentCardSheetA4PDF(targetList, config);
                    onShowToast?.('Mencetak PDF Selesai', `Berhasil mengekspor ${targetList.length} Kartu QR Absensi ke lembar A4 (10 Kartu/Halaman).`, 'success');
                  }}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3.5 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5"
                  title="Cetak Grid A4 (10 Kartu QR ID per Lembar Kertas dengan Garis Potong)"
                >
                  <Printer className="w-4 h-4 text-emerald-200" />
                  {selectedStudentIdsForCards.length > 0
                    ? `Cetak Grid A4 PDF (${selectedStudentIdsForCards.length})`
                    : `Cetak Grid A4 PDF (${filteredStudentsForCards.length})`}
                </button>

                <button
                  onClick={() => window.print()}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-2 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 border border-slate-700"
                  title="Cetak tampilan HTML langsung via dialog printer browser"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" /> Print Browser
                </button>
              </div>
            </div>

            {/* Filter Bar & HD Print Customization Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3 text-xs">
              <div className="relative col-span-1 sm:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={cardSearch}
                  onChange={(e) => setCardSearch(e.target.value)}
                  placeholder="Cari nama, NISN, atau gedung..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>

              <div>
                <select
                  value={cardClassFilter}
                  onChange={(e) => setCardClassFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="">Semua Kelas</option>
                  <option value="SD">Jenjang SD</option>
                  <option value="SMP">Jenjang SMP</option>
                  <option value="SMA">Jenjang SMA</option>
                </select>
              </div>

              <div>
                <select
                  value={cardDesignTheme}
                  onChange={(e) => setCardDesignTheme(e.target.value as 'dark' | 'light')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="dark">Desain: Dark Luxury</option>
                  <option value="light">Desain: Clean Minimalist</option>
                </select>
              </div>

              <div>
                <select
                  value={qrPayloadFormat}
                  onChange={(e) => setQrPayloadFormat(e.target.value as 'id' | 'json')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  title="Pilih format isi payload QR Code"
                >
                  <option value="id">QR: NISN / ID Plain</option>
                  <option value="json">QR: JSON Object</option>
                </select>
              </div>

              <div>
                <select
                  value={cardPrintSide}
                  onChange={(e) => setCardPrintSide(e.target.value as 'front' | 'both')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="front">Cetak: Tampak Depan</option>
                  <option value="both">Cetak: 2 Sisi (Depan & Belakang)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Cards Grid Display (Screen View - Authentic CR80 Sizing 85.6 x 54 mm ratio) */}
          <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredStudentsForCards.map((s) => {
              const isSelected = selectedStudentIdsForCards.includes(s.id);
              const qrUrl = qrCodeDataUrls[s.id];

              return (
                <div
                  key={s.id}
                  onClick={() => toggleSelectCard(s.id)}
                  className={`relative cursor-pointer transition-all ${
                    isSelected ? 'ring-4 ring-red-500 rounded-2xl scale-[1.01]' : 'opacity-95 hover:opacity-100'
                  }`}
                >
                  {/* Selection Checkbox Pill */}
                  <div className="absolute top-2.5 right-2.5 z-20">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                        isSelected ? 'bg-red-600 text-white shadow-md' : 'bg-black/30 text-transparent border border-white/40'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  </div>

                  <StudentCardFront
                    student={s}
                    config={config}
                    qrPayloadFormat={qrPayloadFormat}
                    qrUrl={qrUrl}
                    theme={cardDesignTheme}
                  />

                  {/* Card Footer Actions */}
                  <div className="mt-1 flex items-center justify-between text-[10px] px-1">
                    <span className="text-slate-400 font-medium">CR80 • 85.6x54mm</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSingleCardPreviewStudent(s);
                        setPreviewSideModal('front');
                      }}
                      className="text-red-600 hover:text-red-700 font-bold underline flex items-center gap-1"
                    >
                      Pratinjau HD &rarr;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Single Card Modal Preview HD */}
          {singleCardPreviewStudent && (
            <div className="no-print fixed inset-0 md:left-64 z-[40] bg-slate-50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center pb-24 animate-in fade-in slide-in-from-bottom-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
                <button
                  onClick={() => setSingleCardPreviewStudent(null)}
                  className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 bg-slate-100 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="text-center space-y-1">
                  <h3 className="font-bold text-slate-900 text-base">Pratinjau HD Kartu Tanda Murid</h3>
                  <p className="text-xs text-slate-500">Standar ID Card CR80 (85.6 x 54 mm) • Resolusi Tinggi</p>

                  {/* Side Switcher in Modal */}
                  <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1 mt-2 text-xs font-bold">
                    <button
                      onClick={() => setPreviewSideModal('front')}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        previewSideModal === 'front' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tampak Depan
                    </button>
                    <button
                      onClick={() => setPreviewSideModal('back')}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        previewSideModal === 'back' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Tampak Belakang
                    </button>
                  </div>
                </div>

                {/* Card Container Preview HD */}
                {previewSideModal === 'front' ? (
                  <StudentCardFront
                    student={singleCardPreviewStudent}
                    config={config}
                    qrPayloadFormat={qrPayloadFormat}
                    qrUrl={qrCodeDataUrls[singleCardPreviewStudent.id]}
                    theme={cardDesignTheme}
                  />
                ) : (
                  <StudentCardBack
                    student={singleCardPreviewStudent}
                    qrPayloadFormat={qrPayloadFormat}
                    qrUrl={qrCodeDataUrls[singleCardPreviewStudent.id]}
                  />
                )}

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <button
                    onClick={async () => {
                      if (!singleCardPreviewStudent) return;
                      onShowToast?.('Unduh Kartu PNG', `Mengunduh Kartu ${singleCardPreviewStudent.name}...`, 'info');
                      await downloadStudentCardPNG(singleCardPreviewStudent, config);
                      onShowToast?.('Selesai', 'Kartu PNG HD berhasil diunduh.', 'success');
                    }}
                    className="bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl text-xs text-center shadow transition-all flex items-center justify-center gap-1"
                  >
                    <Download className="w-4 h-4" /> Kartu PNG HD
                  </button>
                  <a
                    href={qrCodeDataUrls[singleCardPreviewStudent.id]}
                    download={`QR_Code_HD_${singleCardPreviewStudent.id}_${singleCardPreviewStudent.name}.png`}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-xl text-xs text-center shadow transition-all flex items-center justify-center gap-1"
                  >
                    <Download className="w-4 h-4" /> QR HD PNG
                  </a>
                  <button
                    onClick={() => {
                      setSelectedStudentIdsForCards([singleCardPreviewStudent.id]);
                      setTimeout(() => window.print(), 200);
                    }}
                    className="bg-indigo-700 hover:bg-indigo-600 text-white font-bold py-2.5 rounded-xl text-xs text-center shadow transition-all flex items-center justify-center gap-1"
                  >
                    <Printer className="w-4 h-4" /> Cetak Kartu
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BATCH PRINT CARD LAYOUT (Print stylesheet targets this section with HD CR80 dimensions) */}
          <div className="hidden print:block print-cards-container space-y-6">
            <div className="text-center pb-3 border-b-2 border-slate-900 mb-4">
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                KARTU TANDA MURID OFFICIAL - SEKOLAH RAKYAT
              </h1>
              <p className="text-xs text-slate-700 font-bold">
                Kartu Absensi Sholat & Keasramaan Berbasis QR Code Scanner HD (CR80: 85.6 x 54 mm) • Total:{' '}
                {(selectedStudentIdsForCards.length > 0
                  ? students.filter((s) => selectedStudentIdsForCards.includes(s.id))
                  : filteredStudentsForCards).length}{' '}
                Kartu
              </p>
            </div>

            <div className="cr80-print-grid">
              {(selectedStudentIdsForCards.length > 0
                ? students.filter((s) => selectedStudentIdsForCards.includes(s.id))
                : filteredStudentsForCards
              ).map((s) => {
                const qrUrl = qrCodeDataUrls[s.id];

                return (
                  <React.Fragment key={s.id}>
                    {/* FRONT SIDE CARD */}
                    <StudentCardFront
                      student={s}
                      config={config}
                      qrPayloadFormat={qrPayloadFormat}
                      qrUrl={qrUrl}
                      theme={cardDesignTheme}
                      isPrint={true}
                      showCropMarks={showCropMarks}
                    />

                    {/* BACK SIDE CARD */}
                    {cardPrintSide === 'both' && (
                      <StudentCardBack
                        student={s}
                        qrPayloadFormat={qrPayloadFormat}
                        qrUrl={qrUrl}
                        isPrint={true}
                        showCropMarks={showCropMarks}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: REKAPITULASI & LAPORAN ABSENSI TERPADU */}
      {activeSubTab === 'recap' && (
        <div className="no-print space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-red-600" /> Rekapitulasi & Laporan Presensi Asrama Terpadu
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Tinjau rekam jejak presensi sholat berjamaah, jadwal makan asrama, dan kegiatan harian, filter berdasarkan tanggal/sesi, dan unduh laporan PDF resmi ber-kop surat.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onSync && (
                  <button
                    onClick={onSync}
                    disabled={isSyncing}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3.5 py-2.5 rounded-xl text-xs shadow-sm transition-all flex items-center gap-1.5 border border-blue-500 active:scale-95 disabled:opacity-50"
                    title="Simpan data absensi lokal ke Cloud Google Sheet"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} /> {isSyncing ? 'Menyinkronkan...' : 'Sinkronisasi ke Cloud'}
                  </button>
                )}
                <button
                  onClick={async () => {
                    const confirmClear = await onAskConfirm?.('Hapus Cache Data Absensi?', 'Apakah Anda yakin ingin menghapus semua data presensi asrama? Tindakan ini tidak dapat dibatalkan.');
                    if (confirmClear) {
                      prayerAttendanceRef.current = [];
                      onSavePrayerAttendance([]);
                    }
                  }}
                  className="bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold px-3.5 py-2.5 rounded-xl text-xs shadow-sm transition-all flex items-center gap-1.5 border border-rose-200 active:scale-95"
                  title="Hapus seluruh cache data presensi"
                >
                  <Trash2 className="w-4 h-4" /> Hapus Cache
                </button>
                <button
                  onClick={() => handleExportJSON(false)}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3.5 py-2.5 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 border border-slate-700 active:scale-95"
                  title="Simpan & Unduh seluruh data rekap absensi sebagai file JSON"
                >
                  <Download className="w-4 h-4 text-blue-400" /> Simpan JSON Absensi
                </button>
                <button
                  onClick={() => jsonFileInputRef.current?.click()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3.5 py-2.5 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Impor file JSON rekap absensi"
                >
                  <Code2 className="w-4 h-4 text-indigo-200" /> Impor File JSON
                </button>
                <button
                  onClick={handleExportBlankTemplatePDF}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3.5 py-2.5 rounded-xl text-xs shadow-sm transition-all flex items-center gap-1.5 border border-slate-300 active:scale-95"
                  title="Cetak & Unduh Blanko Lembar Hadir Manual dengan Kop Surat Resmi Sekolah"
                >
                  <Printer className="w-4 h-4 text-slate-600" /> Cetak Blanko Manual (Kop Surat)
                </button>
                <button
                  onClick={handleExportRecapPDF}
                  className="bg-red-600 hover:bg-red-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow transition-all flex items-center gap-1.5 active:scale-95"
                  title="Unduh Laporan Rekapitulasi Presensi PDF Resmi dengan Kop Surat & TTD"
                >
                  <Download className="w-4 h-4" /> Unduh Laporan PDF Resmi Kop Sekolah
                </button>
              </div>
            </div>

            {/* Filter Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Filter Tanggal:</label>
                <input
                  type="date"
                  value={recapDateFilter}
                  onChange={(e) => setRecapDateFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Filter Sesi / Waktu:</label>
                <select
                  value={recapPrayerFilter}
                  onChange={(e) => setRecapPrayerFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="Semua">🌟 Semua Sesi Presensi</option>
                  <optgroup label="🕌 Sesi Sholat Berjamaah">
                    <option value="Subuh">🕌 Subuh</option>
                    <option value="Dhuha">☀️ Dhuha</option>
                    <option value="Dzuhur">🕌 Dzuhur</option>
                    <option value="Ashar">🕌 Ashar</option>
                    <option value="Maghrib">🕌 Maghrib</option>
                    <option value="Isya">🕌 Isya</option>
                    <option value="Tahajjud / Qiyamul Lail">🌙 Tahajjud / Qiyamul Lail</option>
                  </optgroup>
                  <optgroup label="🍽️ Sesi Makan Asrama">
                    <option value="Sarapan Pagi">🍳 Sarapan Pagi</option>
                    <option value="Makan Siang">🍱 Makan Siang</option>
                    <option value="Makan Malam">🍲 Makan Malam</option>
                    <option value="Sahur">🥣 Sahur</option>
                    <option value="Buka Puasa">🌴 Buka Puasa / Ta'jil</option>
                    <option value="Snack / Ekstra Gizi">🥛 Snack / Ekstra Gizi</option>
                  </optgroup>
                  <optgroup label="📋 Sesi Kegiatan">
                    <option value="Kajian / Kegiatan">📖 Kajian / Kegiatan</option>
                    <option value="Apel / Baris Asrama">📢 Apel / Baris Asrama</option>
                    <option value="Kebersihan / Ro'an">🧹 Kerja Bakti / Ro'an</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Filter Jenjang / Kelas:</label>
                <select
                  value={recapClassFilter}
                  onChange={(e) => setRecapClassFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="Semua">Semua Jenjang</option>
                  <option value="SD">Jenjang SD</option>
                  <option value="SMP">Jenjang SMP</option>
                  <option value="SMA">Jenjang SMA</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Cari Nama / NISN:</label>
                <input
                  type="text"
                  value={recapSearch}
                  onChange={(e) => setRecapSearch(e.target.value)}
                  placeholder="Ketik nama atau NISN..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>
            </div>
          </div>

          {/* Recap Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-md">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                Menampilkan {filteredRecapRecords.length} Catatan Presensi Asrama
              </span>
              <span className="text-slate-500 font-medium">
                Sistem Terhubung dengan LocalStorage & Cloud Sync
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 border-collapse">
                <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="p-3.5 text-center">No</th>
                    <th className="p-3.5">Tanggal & Waktu</th>
                    <th className="p-3.5">NISN / ID</th>
                    <th className="p-3.5">Nama Murid</th>
                    <th className="p-3.5">Kelas / Asrama</th>
                    <th className="p-3.5">Sesi Presensi</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5">Petugas Scan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecapRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-slate-400">
                        Tidak ada data presensi yang sesuai dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredRecapRecords.map((r, idx) => {
                      const sDef = getSessionDef(r.prayerTime);
                      return (
                        <tr key={r.id} className="hover:bg-slate-50 transition-all">
                          <td className="p-3.5 text-center font-bold text-slate-400">{idx + 1}</td>
                          <td className="p-3.5 font-medium">
                            <div>{r.date}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{r.timestamp}</div>
                          </td>
                          <td className="p-3.5 font-mono font-bold text-slate-900">{r.studentId}</td>
                          <td className="p-3.5 font-bold text-slate-900">{r.studentName}</td>
                          <td className="p-3.5">
                            <span className="font-bold text-red-700">{r.class}</span> • {r.dorm}
                          </td>
                          <td className="p-3.5 font-bold text-slate-800">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] bg-slate-100 border border-slate-200">
                              <span>{sDef.icon}</span>
                              <span>{r.prayerTime}</span>
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                r.status === 'Hadir'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : r.status === 'Terlambat'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : r.status === 'Izin Sakit' || r.status === 'Izin Pulang'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-300'
                                  : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600 font-medium">{r.scannedBy || '-'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CEKLIST & JURNAL RUTINITAS HARIAN */}
      {activeSubTab === 'checklist' && (
        <div className="no-print space-y-6">
          <ChecklistTab
            students={students}
            journals={dailyJournals}
            config={config}
            onSaveJournal={onSaveJournal || (() => {})}
            onDeleteJournal={onDeleteJournal || (() => {})}
            onShowToast={onShowToast ? (title, msg, type) => onShowToast(title, msg, (type as any) || 'info') : () => {}}
            onAskConfirm={onAskConfirm || (async () => true)}
          />
        </div>
      )}

      {/* ARDUINO & RFID HARDWARE CONFIGURATION MODAL */}
      {isArduinoModalOpen && (
        <div className="no-print fixed inset-0 md:left-64 z-[40] bg-slate-50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center pb-24 animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full my-4 sm:my-8 flex flex-col shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                    Integrasi Hardware Scanner RFID & Arduino
                  </h3>
                  <p className="text-xs text-slate-400">
                    Konfigurasi Pemindai RFID MFRC522, ESP32, atau Barcode Scanner USB Keyboard Wedge
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsArduinoModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-full transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs Navigation */}
            <div className="bg-slate-100 border-b border-slate-200 px-6 py-2 flex items-center gap-2 overflow-x-auto text-xs font-bold">
              <button
                type="button"
                onClick={() => setArduinoCodeTab('serial')}
                className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  arduinoCodeTab === 'serial'
                    ? 'bg-slate-900 text-amber-400 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Plug className="w-4 h-4" /> Mode Web Serial (Direct USB)
              </button>
              <button
                type="button"
                onClick={() => setArduinoCodeTab('hid')}
                className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  arduinoCodeTab === 'hid'
                    ? 'bg-slate-900 text-amber-400 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Usb className="w-4 h-4" /> Mode USB Keyboard Wedge (HID)
              </button>
            </div>

            {/* Modal Content Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
              {/* TAB 1: WEB SERIAL MODE */}
              {arduinoCodeTab === 'serial' && (
                <div className="space-y-5">
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs space-y-2">
                    <h4 className="font-extrabold text-amber-900 flex items-center gap-1.5 text-sm">
                      <Sparkles className="w-4 h-4 text-amber-600" /> Cara Kerja Mode Web Serial (Rekomendasi Utama)
                    </h4>
                    <p className="text-amber-800 leading-relaxed">
                      Arduino/ESP32 terhubung via kabel USB ke Komputer/Laptop. Web Serial API membaca data UID kartu RFID dari Serial Monitor secara langsung tanpa membutuhkan aplikasi driver tambahan di OS!
                    </p>
                  </div>

                  {/* Serial Connect Controls */}
                  <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <span className="text-xs text-slate-400 font-semibold uppercase block">Koneksi Hardware Serial</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`w-3 h-3 rounded-full ${isSerialConnected ? 'bg-emerald-400 animate-ping' : 'bg-rose-500'}`} />
                          <span className="font-extrabold text-sm text-white">
                            {isSerialConnected ? 'Status: Terhubung (Listening RFID Tap)' : 'Status: Belum Terhubung'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-400 font-bold">Baud Rate:</span>
                          <select
                            value={serialBaudRate}
                            onChange={(e) => setSerialBaudRate(Number(e.target.value))}
                            disabled={isSerialConnected}
                            className="bg-slate-800 text-white border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold focus:outline-none"
                          >
                            <option value={9600}>9600 Baud</option>
                            <option value={57600}>57600 Baud</option>
                            <option value={115200}>115200 Baud (Default)</option>
                          </select>
                        </div>

                        {isSerialConnected ? (
                          <button
                            type="button"
                            onClick={disconnectWebSerial}
                            className="bg-rose-600 hover:bg-rose-500 text-white font-extrabold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow"
                          >
                            <Unplug className="w-4 h-4" /> Putuskan Koneksi
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={connectWebSerial}
                            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow transition-all"
                          >
                            <Plug className="w-4 h-4" /> Pilih COM Port & Hubungkan
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Serial Monitor Log Window */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold">
                        <span className="flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5 text-emerald-400" /> Terminal Live Monitor (Rx Log):
                        </span>
                        <button
                          type="button"
                          onClick={() => setSerialLogs([])}
                          className="hover:text-white transition"
                        >
                          Bersihkan Log
                        </button>
                      </div>
                      <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 font-mono text-xs text-emerald-400 h-36 overflow-y-auto space-y-1">
                        {serialLogs.length === 0 ? (
                          <div className="text-slate-600 italic">Log data serial kosong. Tap kartu RFID pada reader untuk melihat data UID...</div>
                        ) : (
                          serialLogs.map((log, idx) => (
                            <div key={idx} className="leading-tight">{log}</div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* C++ Code Box */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                        <Code2 className="w-4 h-4 text-red-600" /> Sketsa Arduino C++ (Mode Web Serial MFRC522):
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const code = `#include <SPI.h>\n#include <MFRC522.h>\n\n#define SS_PIN 10\n#define RST_PIN 9\n#define BUZZER_PIN 8\n#define LED_PIN 7\n\nMFRC522 rfid(SS_PIN, RST_PIN);\n\nvoid setup() {\n  Serial.begin(115200);\n  SPI.begin();\n  rfid.PCD_Init();\n  pinMode(BUZZER_PIN, OUTPUT);\n  pinMode(LED_PIN, OUTPUT);\n}\n\nvoid loop() {\n  if (!rfid.PICC_IsNewCardPresent()) return;\n  if (!rfid.PICC_ReadCardSerial()) return;\n\n  String uidStr = "";\n  for (byte i = 0; i < rfid.uid.size; i++) {\n    if (rfid.uid.uidByte[i] < 0x10) uidStr += "0";\n    uidStr += String(rfid.uid.uidByte[i], HEX);\n  }\n  uidStr.toUpperCase();\n\n  Serial.println(uidStr);\n\n  digitalWrite(BUZZER_PIN, HIGH);\n  digitalWrite(LED_PIN, HIGH);\n  delay(120);\n  digitalWrite(BUZZER_PIN, LOW);\n  digitalWrite(LED_PIN, LOW);\n\n  rfid.PICC_HaltA();\n  rfid.PCD_StopCrypto1();\n  delay(1200);\n}`;
                          navigator.clipboard.writeText(code);
                          setCopiedCodeToast(true);
                          setTimeout(() => setCopiedCodeToast(false), 2000);
                        }}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition shadow"
                      >
                        <Copy className="w-3.5 h-3.5" /> {copiedCodeToast ? 'Terkopi!' : 'Salin Kode Arduino'}
                      </button>
                    </div>

                    <pre className="bg-slate-950 text-slate-200 p-4 rounded-xl text-xs font-mono overflow-x-auto border border-slate-800 leading-relaxed max-h-56">
{`/* 
 * SKETSA ARDUINO / ESP32 RFID SCANNER (Web Serial API)
 * Aplikasi: Sistem Absensi Sekolah Rakyat Kemensos RI
 */

#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN 10
#define RST_PIN 9
#define BUZZER_PIN 8
#define LED_PIN 7

MFRC522 rfid(SS_PIN, RST_PIN);

void setup() {
  Serial.begin(115200); // Baud rate 115200
  SPI.begin();
  rfid.PCD_Init();
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  String uidStr = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uidStr += "0";
    uidStr += String(rfid.uid.uidByte[i], HEX);
  }
  uidStr.toUpperCase();

  // Kirim UID Kartu ke Aplikasi Web via USB Serial
  Serial.println(uidStr);

  digitalWrite(BUZZER_PIN, HIGH);
  digitalWrite(LED_PIN, HIGH);
  delay(120);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_PIN, LOW);

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
  delay(1200);
}`}
                    </pre>
                  </div>
                </div>
              )}

              {/* TAB 2: USB KEYBOARD WEDGE MODE */}
              {arduinoCodeTab === 'hid' && (
                <div className="space-y-5">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs space-y-2">
                    <h4 className="font-extrabold text-emerald-900 flex items-center gap-1.5 text-sm">
                      <Usb className="w-4 h-4 text-emerald-600" /> Cara Kerja Mode USB Keyboard Wedge (HID)
                    </h4>
                    <p className="text-emerald-800 leading-relaxed">
                      Menggunakan Arduino Leonardo, Pro Micro, atau ESP32-S2/S3. Saat kartu RFID ditap, hardware bertindak seperti keyboard USB fisik yang mengetik UID kartu secara otomatis lalu menekan tombol Enter!
                    </p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
                    <h4 className="font-bold text-slate-900">Petunjuk Penggunaan USB Keyboard Wedge / Barcode Gun:</h4>
                    <ol className="list-decimal list-inside space-y-1.5 text-slate-700 font-medium">
                      <li>Colokkan Barcode Gun USB atau Arduino HID ke Laptop/PC.</li>
                      <li>Buka tab <strong>QR Scanner Live</strong> di aplikasi ini.</li>
                      <li>Arahkan kursor ke input box <strong>"Scanner Gun USB / Input Manual NISN"</strong>.</li>
                      <li>Tap Kartu RFID / scan Barcode. UID akan terisi otomatis dan memicu proses absensi seketika!</li>
                    </ol>
                  </div>

                  {/* C++ Code Box HID */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                        <Code2 className="w-4 h-4 text-red-600" /> Sketsa C++ Arduino Leonardo / HID Keyboard RFID:
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const code = `#include <SPI.h>\n#include <MFRC522.h>\n#include <Keyboard.h>\n\n#define SS_PIN 10\n#define RST_PIN 9\n#define BUZZER_PIN 8\n\nMFRC522 rfid(SS_PIN, RST_PIN);\n\nvoid setup() {\n  SPI.begin();\n  rfid.PCD_Init();\n  Keyboard.begin();\n  pinMode(BUZZER_PIN, OUTPUT);\n}\n\nvoid loop() {\n  if (!rfid.PICC_IsNewCardPresent()) return;\n  if (!rfid.PICC_ReadCardSerial()) return;\n\n  String uidStr = "";\n  for (byte i = 0; i < rfid.uid.size; i++) {\n    if (rfid.uid.uidByte[i] < 0x10) uidStr += "0";\n    uidStr += String(rfid.uid.uidByte[i], HEX);\n  }\n  uidStr.toUpperCase();\n\n  Keyboard.print(uidStr);\n  Keyboard.write(KEY_RETURN);\n\n  digitalWrite(BUZZER_PIN, HIGH);\n  delay(100);\n  digitalWrite(BUZZER_PIN, LOW);\n\n  rfid.PICC_HaltA();\n  rfid.PCD_StopCrypto1();\n  delay(1200);\n}`;
                          navigator.clipboard.writeText(code);
                          setCopiedCodeToast(true);
                          setTimeout(() => setCopiedCodeToast(false), 2000);
                        }}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition shadow"
                      >
                        <Copy className="w-3.5 h-3.5" /> {copiedCodeToast ? 'Terkopi!' : 'Salin Sketsa HID'}
                      </button>
                    </div>

                    <pre className="bg-slate-950 text-slate-200 p-4 rounded-xl text-xs font-mono overflow-x-auto border border-slate-800 leading-relaxed max-h-56">
{`/* 
 * ARDUINO LEONARDO / PRO MICRO USB KEYBOARD HID RFID
 */

#include <SPI.h>
#include <MFRC522.h>
#include <Keyboard.h>

#define SS_PIN 10
#define RST_PIN 9
#define BUZZER_PIN 8

MFRC522 rfid(SS_PIN, RST_PIN);

void setup() {
  SPI.begin();
  rfid.PCD_Init();
  Keyboard.begin();
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  String uidStr = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uidStr += "0";
    uidStr += String(rfid.uid.uidByte[i], HEX);
  }
  uidStr.toUpperCase();

  // Ketik UID ke input box aktif lalu Enter
  Keyboard.print(uidStr);
  Keyboard.write(KEY_RETURN);

  digitalWrite(BUZZER_PIN, HIGH);
  delay(100);
  digitalWrite(BUZZER_PIN, LOW);

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
  delay(1200);
}`}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-100 border-t border-slate-200 px-6 py-3 flex items-center justify-between text-xs font-bold">
              <span className="text-slate-500">Mendukung MFRC522 13.56MHz, PN532, EM4100, Barcode Gun USB</span>
              <button
                type="button"
                onClick={() => setIsArduinoModalOpen(false)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold px-5 py-2 rounded-xl text-xs shadow transition"
              >
                Tutup Window
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
