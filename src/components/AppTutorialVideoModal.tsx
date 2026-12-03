import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Download,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Film,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Clock,
  ShieldAlert,
  LayoutGrid,
  FileText,
  Printer,
  Award,
} from 'lucide-react';
import { UserAccount } from '../types';
import {
  downloadOfficialManualDoc,
  printOfficialManualDoc,
} from '../services/manualDocGenerator';

export type TutorialTrackId = 'overview' | 'shift-handover' | 'case-report';

interface AppTutorialVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTrack?: TutorialTrackId;
  currentUserName?: string;
  totalUsers?: number;
  users?: UserAccount[];
  onOpenCienaProposal?: () => void;
  onShowToast?: (title: string, message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
}

interface TutorialScene {
  id: string;
  indexLabel: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  narration: string;
  startSec: number;
  endSec: number;
  chord: number[];
}

interface TutorialTrack {
  id: TutorialTrackId;
  label: string;
  shortLabel: string;
  headerBadge: string;
  filePrefix: string;
  scenes: TutorialScene[];
}

const CANVAS_W = 1280;
const CANVAS_H = 720;
const SCENE_DURATION = 6;

const LOGO_URL = '/assets/aistudio/17525715352913_37e341b6.png';
const HERO_ART_URL = '/assets/aistudio/file_000000009b1872078c3966c5f012000f_1ce43650.png';

const TUTORIAL_TRACKS: TutorialTrack[] = [
  {
    id: 'overview',
    label: 'Panduan Umum Aplikasi',
    shortLabel: 'Panduan Umum',
    headerBadge: 'VIDEO ILUSTRASI PANDUAN PENGGUNAAN APLIKASI ASRAMA',
    filePrefix: 'Video_Ilustrasi_Umum_Sekolah_Rakyat_31',
    scenes: [
      {
        id: 'login',
        indexLabel: '01 / 06',
        shortTitle: 'Login Akun',
        title: 'Login Akun Individu & Identitas Otomatis',
        subtitle: 'Pilih akun pengasuh atau admin untuk masuk — seluruh surat dan laporan otomatis memakai nama Anda.',
        narration: 'Langkah pertama, masuk menggunakan akun individu Anda. Setiap dokumen, laporan kasus, dan tanda tangan otomatis memakai identitas akun yang sedang login.',
        startSec: 0,
        endSec: 6,
        chord: [261.63, 329.63, 392.0, 523.25],
      },
      {
        id: 'dashboard',
        indexLabel: '02 / 06',
        shortTitle: 'Dashboard',
        title: 'Dashboard & Ringkasan Kondisi Asrama',
        subtitle: 'Pantau jumlah siswa, kehadiran ibadah, izin aktif, serta aktivitas harian asrama secara real-time.',
        narration: 'Setelah masuk, halaman dashboard menampilkan ringkasan kondisi asrama secara lengkap, mulai dari kehadiran ibadah, izin aktif, hingga jurnal penghubung harian.',
        startSec: 6,
        endSec: 12,
        chord: [293.66, 369.99, 440.0, 587.33],
      },
      {
        id: 'attendance',
        indexLabel: '03 / 06',
        shortTitle: 'Scan Absen',
        title: 'Scan Wajah & QR Absen Sholat',
        subtitle: 'Gunakan kamera depan atau belakang HP untuk verifikasi wajah siswa secara instan dan akurat.',
        narration: 'Pada menu Scan Absen, Anda dapat memakai kamera depan maupun belakang ponsel untuk memindai wajah siswa dan mencatat kehadiran sholat secara otomatis.',
        startSec: 12,
        endSec: 18,
        chord: [329.63, 415.3, 493.88, 659.25],
      },
      {
        id: 'cases',
        indexLabel: '04 / 06',
        shortTitle: 'Kasus & Izin',
        title: 'Laporan Kasus, Konseling BK & Surat Izin',
        subtitle: 'Catat kronologi pelanggaran, layanan BK, dan izin pulang dengan pelapor otomatis atas nama Wali Asuh.',
        narration: 'Untuk pencatatan kasus, layanan konseling, dan surat izin siswa, nama pelapor dan wali asuh langsung terisi otomatis sesuai akun Anda.',
        startSec: 18,
        endSec: 24,
        chord: [349.23, 440.0, 523.25, 698.46],
      },
      {
        id: 'letters',
        indexLabel: '05 / 06',
        shortTitle: 'Surat & PDF',
        title: 'Generator Surat Resmi & Pencatatan Kemensos',
        subtitle: 'Buat surat resmi berkop Sekolah Rakyat lengkap dengan tanda tangan Anda dan unduh PDF sekali klik.',
        narration: 'Di menu Generator Surat dan Pencatatan Kemensos, surat resmi langsung tersusun rapi beserta kop sekolah dan tanda tangan Anda, siap diunduh ke PDF.',
        startSec: 24,
        endSec: 30,
        chord: [392.0, 493.88, 587.33, 783.99],
      },
      {
        id: 'backup',
        indexLabel: '06 / 06',
        shortTitle: 'Drive JSON',
        title: 'Backup Google Drive JSON & Keamanan Akun',
        subtitle: 'Cadangkan seluruh database asrama ke Google Drive JSON dan kelola profil serta sandi Anda dengan aman.',
        narration: 'Terakhir, cadangkan seluruh data asrama ke Google Drive dalam format JSON dan kelola profil akun Anda kapan saja. Sekolah Rakyat Terintegrasi 31 Palembang.',
        startSec: 30,
        endSec: 36,
        chord: [261.63, 392.0, 493.88, 523.25],
      },
    ],
  },
  {
    id: 'shift-handover',
    label: 'Panduan Pergantian Shift',
    shortLabel: 'Pergantian Shift',
    headerBadge: 'VIDEO ILUSTRASI PROSEDUR PERGANTIAN SHIFT (HANDOVER ASRAMA)',
    filePrefix: 'Video_Ilustrasi_Pergantian_Shift_SR31',
    scenes: [
      {
        id: 'shift-select',
        indexLabel: '01 / 04',
        shortTitle: 'Pilih Shift',
        title: 'Pilih Jadwal Shift & Petugas Serah Otomatis',
        subtitle: 'Buka menu Handover Shift, tentukan Shift Pagi, Sore, atau Malam — nama petugas serah otomatis terisi sesuai akun login.',
        narration: 'Untuk melakukan pergantian shift, buka menu Handover Shift. Pilih jadwal Shift Pagi, Sore, atau Malam. Nama petugas yang menyerahkan tugas otomatis terisi sesuai akun Anda.',
        startSec: 0,
        endSec: 6,
        chord: [261.63, 329.63, 392.0, 493.88],
      },
      {
        id: 'shift-checklist',
        indexLabel: '02 / 04',
        shortTitle: 'Cek Kondisi',
        title: 'Rekap Otomatis Kondisi Siswa, Izin & UKS',
        subtitle: 'Sistem menarik jumlah siswa hadir, siswa izin pulang, pasien UKS, dan prioritas pengawasan agar tidak ada yang terlewat.',
        narration: 'Selanjutnya, periksa ringkasan kondisi asrama secara menyeluruh, mulai dari jumlah siswa hadir, siswa izin pulang, kondisi kesehatan di UKS, hingga status prioritas pengawasan.',
        startSec: 6,
        endSec: 12,
        chord: [293.66, 369.99, 440.0, 587.33],
      },
      {
        id: 'shift-notes',
        indexLabel: '03 / 04',
        shortTitle: 'Catatan Shift',
        title: 'Catat Kronologi & Pesan untuk Shift Berikutnya',
        subtitle: 'Tuliskan kejadian penting selama bertugas, tentukan tingkat prioritas, serta instruksi tindak lanjut bagi petugas berikutnya.',
        narration: 'Catat seluruh kejadian penting selama bertugas beserta pesan tindak lanjut yang harus dipantau oleh petugas shift berikutnya, lalu pilih nama petugas penerima shift.',
        startSec: 12,
        endSec: 18,
        chord: [329.63, 392.0, 493.88, 659.25],
      },
      {
        id: 'shift-pdf',
        indexLabel: '04 / 04',
        shortTitle: 'Serah & PDF',
        title: 'Verifikasi Serah Terima & Cetak Berita Acara PDF',
        subtitle: 'Konfirmasi serah terima ke petugas jaga baru dan unduh Berita Acara Pergantian Shift resmi berkop Sekolah Rakyat.',
        narration: 'Setelah diverifikasi oleh petugas penerima shift, status berubah menjadi selesai dan Berita Acara Pergantian Shift resmi siap dicetak atau diunduh dalam format PDF.',
        startSec: 18,
        endSec: 24,
        chord: [261.63, 392.0, 523.25, 659.25],
      },
    ],
  },
  {
    id: 'case-report',
    label: 'Panduan Laporan Kasus',
    shortLabel: 'Laporan Kasus',
    headerBadge: 'VIDEO ILUSTRASI PENCATATAN LAPORAN KASUS & PEMBINAAN BK',
    filePrefix: 'Video_Ilustrasi_Laporan_Kasus_SR31',
    scenes: [
      {
        id: 'case-student',
        indexLabel: '01 / 04',
        shortTitle: 'Pilih Siswa',
        title: 'Buka Laporan Kasus & Pilih Siswa Terkait',
        subtitle: 'Akses menu Laporan Kasus dari Dashboard atau tombol (+) di bar atas, lalu cari nama siswa dan lihat riwayat poinnya.',
        narration: 'Untuk mencatat laporan kasus, buka menu Laporan Kasus atau tekan tombol tambah cepat di bagian atas. Cari nama siswa terkait untuk melihat riwayat pembinaan sebelumnya.',
        startSec: 0,
        endSec: 6,
        chord: [293.66, 349.23, 440.0, 523.25],
      },
      {
        id: 'case-severity',
        indexLabel: '02 / 04',
        shortTitle: 'Kategori & Pelapor',
        title: 'Tentukan Kategori Kasus & Pelapor Otomatis',
        subtitle: 'Pilih tingkat pelanggaran (Ringan, Sedang, Berat) — nama pelapor dan Wali Asuh otomatis tercatat atas nama akun login.',
        narration: 'Pilih kategori serta tingkat pelanggaran, apakah ringan, sedang, atau berat. Nama pelapor dan wali asuh otomatis terisi sesuai akun Anda sehingga keaslian data terjaga.',
        startSec: 6,
        endSec: 12,
        chord: [329.63, 415.3, 493.88, 659.25],
      },
      {
        id: 'case-chronology',
        indexLabel: '03 / 04',
        shortTitle: 'Kronologi & BK',
        title: 'Isi Kronologi Factual, Pembinaan & Eskalasi BK',
        subtitle: 'Uraikan kronologi kejadian, tindakan pembinaan edukatif, dan teruskan langsung ke Layanan Konseling BK bila diperlukan.',
        narration: 'Tuliskan kronologi kejadian secara objektif beserta langkah pembinaan edukatif. Jika membutuhkan pendampingan psikologis, aktifkan rujukan langsung ke layanan Konseling BK.',
        startSec: 12,
        endSec: 18,
        chord: [349.23, 440.0, 523.25, 698.46],
      },
      {
        id: 'case-recap',
        indexLabel: '04 / 04',
        shortTitle: 'Rekap & Cetak',
        title: 'Pantau Rekap Peringkat & Cetak Berita Acara Kasus',
        subtitle: 'Data langsung masuk ke Peringkat & Rekap Kasus, siap dicetak menjadi Berita Acara Pembinaan resmi untuk orang tua & Kemensos.',
        narration: 'Laporan langsung tersimpan ke rekap peringkat kasus siswa dan siap dicetak menjadi Berita Acara Pembinaan resmi lengkap dengan tanda tangan Wali Asuh.',
        startSec: 18,
        endSec: 24,
        chord: [261.63, 392.0, 493.88, 523.25],
      },
    ],
  },
];

// --- Easing & Canvas Drawing Utilities ---
const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOutQuad = (t: number) => {
  const c = clamp(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  alignY = 0.25
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) * alignY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface LoadedAssets {
  logo: HTMLImageElement | null;
  heroArt: HTMLImageElement | null;
}

// --- Master 1280x720 Motion-Graphics Frame Renderer ---
function renderTutorialFrame(
  ctx: CanvasRenderingContext2D,
  track: TutorialTrack,
  timeSec: number,
  assets: LoadedAssets,
  activeUserLabel: string,
  totalUsers: number
) {
  const totalDuration = track.scenes.length * SCENE_DURATION;
  const t = clamp(timeSec, 0, totalDuration);
  const sceneIdx = Math.min(track.scenes.length - 1, Math.floor(t / SCENE_DURATION));
  const scene = track.scenes[sceneIdx];
  const localT = t - sceneIdx * SCENE_DURATION;
  const norm = clamp(localT / SCENE_DURATION);

  const enterAlpha = easeOutCubic(clamp(localT / 0.4));
  const exitAlpha =
    sceneIdx === track.scenes.length - 1
      ? 1
      : 1 - easeInOutQuad(clamp((localT - (SCENE_DURATION - 0.35)) / 0.35));
  const sceneAlpha = enterAlpha * exitAlpha;

  ctx.save();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // 1. Ambient Studio Canvas Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  bgGrad.addColorStop(0, '#eef4fc');
  bgGrad.addColorStop(0.5, '#f6f9fe');
  bgGrad.addColorStop(1, '#e6eef9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const orbColor1 =
    track.id === 'case-report'
      ? 'rgba(220, 38, 38, 0.11)'
      : track.id === 'shift-handover'
      ? 'rgba(217, 119, 6, 0.12)'
      : 'rgba(37, 99, 235, 0.14)';

  const orb1X = 180 + Math.sin(t * 0.45) * 40;
  const orb1Y = 140 + Math.cos(t * 0.35) * 24;
  const g1 = ctx.createRadialGradient(orb1X, orb1Y, 10, orb1X, orb1Y, 340);
  g1.addColorStop(0, orbColor1);
  g1.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const orb2X = 1090 + Math.cos(t * 0.4) * 35;
  const orb2Y = 520 + Math.sin(t * 0.35) * 28;
  const g2 = ctx.createRadialGradient(orb2X, orb2Y, 10, orb2X, orb2Y, 360);
  g2.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  g2.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle geometric dot grid
  ctx.fillStyle = 'rgba(23, 46, 80, 0.045)';
  for (let gx = 40; gx < CANVAS_W; gx += 44) {
    for (let gy = 80; gy < CANVAS_H - 90; gy += 44) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Top Video Brand Bar
  ctx.fillStyle = 'rgba(23, 46, 80, 0.96)';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(0, 63, CANVAS_W, 1);

  if (assets.logo) {
    ctx.save();
    drawRoundedRect(ctx, 32, 13, 38, 38, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.drawImage(assets.logo, 36, 17, 30, 30);
    ctx.restore();
  } else {
    drawRoundedRect(ctx, 32, 13, 38, 38, 10);
    ctx.fillStyle = '#2563eb';
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG', 84, 26);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(track.headerBadge, 84, 44);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(scene.indexLabel, CANVAS_W - 36, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(scene.title.toUpperCase(), CANVAS_W - 36, 44);
  ctx.textAlign = 'left';

  // 3. Main Stage Content
  ctx.save();
  ctx.globalAlpha = sceneAlpha;
  const slideOffset = (1 - enterAlpha) * 20;
  ctx.translate(0, slideOffset);

  if (track.id === 'overview') {
    if (sceneIdx === 0) {
      drawScene1Login(ctx, localT, norm, assets, activeUserLabel, totalUsers);
    } else if (sceneIdx === 1) {
      drawScene2Dashboard(ctx, localT, norm, assets, activeUserLabel);
    } else if (sceneIdx === 2) {
      drawScene3FaceScan(ctx, localT, norm);
    } else if (sceneIdx === 3) {
      drawScene4CasesAndPermits(ctx, localT, norm, activeUserLabel);
    } else if (sceneIdx === 4) {
      drawScene5LetterGenerator(ctx, localT, norm, assets, activeUserLabel);
    } else {
      drawScene6BackupAndClosing(ctx, localT, norm, assets, activeUserLabel);
    }
  } else if (track.id === 'shift-handover') {
    if (sceneIdx === 0) {
      drawShiftScene1Select(ctx, localT, activeUserLabel);
    } else if (sceneIdx === 1) {
      drawShiftScene2Checklist(ctx, localT);
    } else if (sceneIdx === 2) {
      drawShiftScene3Notes(ctx, localT, activeUserLabel);
    } else {
      drawShiftScene4SignOffPdf(ctx, localT, assets, activeUserLabel);
    }
  } else {
    if (sceneIdx === 0) {
      drawCaseScene1SelectStudent(ctx, localT);
    } else if (sceneIdx === 1) {
      drawCaseScene2CategoryReporter(ctx, localT, activeUserLabel);
    } else if (sceneIdx === 2) {
      drawCaseScene3ChronologyBK(ctx, localT, activeUserLabel);
    } else {
      drawCaseScene4RecapPdf(ctx, localT, assets, activeUserLabel);
    }
  }

  ctx.restore();

  // 4. Bottom Subtitle & Progress Cinema Strip
  const subGrad = ctx.createLinearGradient(0, 604, 0, CANVAS_H);
  subGrad.addColorStop(0, 'rgba(15, 29, 54, 0.94)');
  subGrad.addColorStop(1, 'rgba(11, 21, 40, 0.98)');
  ctx.fillStyle = subGrad;
  ctx.fillRect(0, 604, CANVAS_W, CANVAS_H - 604);

  ctx.fillStyle = 'rgba(147, 197, 253, 0.25)';
  ctx.fillRect(0, 604, CANVAS_W, 1.5);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`LANGKAH ${scene.indexLabel}  ·  ${scene.shortTitle.toUpperCase()}`, 44, 628);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
  const captionLines = wrapTextLines(ctx, scene.subtitle, CANVAS_W - 220);
  captionLines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 44, 656 + i * 25);
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px "Plus Jakarta Sans", monospace';
  const curS = Math.floor(t);
  const totS = Math.floor(totalDuration);
  ctx.fillText(
    `00:${String(curS).padStart(2, '0')} / 00:${String(totS).padStart(2, '0')}`,
    CANVAS_W - 44,
    632
  );
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, CANVAS_H - 7, CANVAS_W, 7);

  const progGrad = ctx.createLinearGradient(0, 0, CANVAS_W, 0);
  if (track.id === 'shift-handover') {
    progGrad.addColorStop(0, '#d97706');
    progGrad.addColorStop(0.55, '#38bdf8');
    progGrad.addColorStop(1, '#10b981');
  } else if (track.id === 'case-report') {
    progGrad.addColorStop(0, '#dc2626');
    progGrad.addColorStop(0.55, '#2563eb');
    progGrad.addColorStop(1, '#10b981');
  } else {
    progGrad.addColorStop(0, '#2563eb');
    progGrad.addColorStop(0.6, '#38bdf8');
    progGrad.addColorStop(1, '#34d399');
  }
  ctx.fillStyle = progGrad;
  ctx.fillRect(0, CANVAS_H - 7, (t / totalDuration) * CANVAS_W, 7);

  ctx.fillStyle = 'rgba(11, 21, 40, 0.7)';
  for (let i = 1; i < track.scenes.length; i++) {
    ctx.fillRect((i / track.scenes.length) * CANVAS_W - 1, CANVAS_H - 7, 2, 7);
  }

  ctx.restore();
}

// =========================================================================
// TRACK 1 (OVERVIEW) SCENES 1 - 6
// =========================================================================
function drawScene1Login(
  ctx: CanvasRenderingContext2D,
  localT: number,
  _norm: number,
  assets: LoadedAssets,
  activeUserLabel: string,
  totalUsers: number
) {
  const cardX = 96;
  const cardY = 96;
  const cardW = 1088;
  const cardH = 482;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.18)';
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.clip();

  const leftW = 520;
  ctx.fillStyle = '#172e50';
  ctx.fillRect(cardX, cardY, leftW, cardH);

  if (assets.heroArt) {
    const zoom = 1 + easeInOutQuad(localT / SCENE_DURATION) * 0.06;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cardX, cardY, leftW, cardH);
    ctx.clip();
    const zw = leftW * zoom;
    const zh = cardH * zoom;
    drawCoverImage(
      ctx,
      assets.heroArt,
      cardX - (zw - leftW) / 2,
      cardY - (zh - cardH) / 2,
      zw,
      zh,
      0.22
    );
    ctx.restore();
  }

  const scrim = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  scrim.addColorStop(0, 'rgba(17, 37, 68, 0.55)');
  scrim.addColorStop(0.45, 'rgba(17, 37, 68, 0.42)');
  scrim.addColorStop(1, 'rgba(12, 26, 48, 0.92)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY, leftW, cardH);

  if (assets.logo) {
    drawRoundedRect(ctx, cardX + 34, cardY + 32, 46, 46, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.drawImage(assets.logo, cardX + 39, cardY + 37, 36, 36);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SEKOLAH RAKYAT 31', cardX + 92, cardY + 48);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SISTEM PENGASUHAN ASRAMA', cardX + 92, cardY + 66);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Kelola, pantau &', cardX + 34, cardY + 340);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('dampingi asrama.', cardX + 34, cardY + 378);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
  ctx.font = '500 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `Mendukung ${totalUsers} akun staf & wali asuh dengan hak akses terstruktur.`,
    cardX + 34,
    cardY + 414
  );

  const rx = cardX + leftW + 46;
  const ry = cardY + 40;
  const rw = cardW - leftW - 92;

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Masuk ke Sistem', rx, ry + 18);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Pilih akun resmi pengasuh / admin untuk memulai sesi', rx, ry + 44);

  ctx.fillStyle = '#475569';
  ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('AKUN PENGGUNA', rx, ry + 82);

  const selectedStage = localT >= 2.1;
  drawRoundedRect(ctx, rx, ry + 94, rw, 50, 14);
  ctx.fillStyle = selectedStage ? '#eff6ff' : '#f8fafc';
  ctx.fill();
  ctx.lineWidth = selectedStage ? 2 : 1.2;
  ctx.strokeStyle = selectedStage ? '#2563eb' : '#cbd5e1';
  ctx.stroke();

  ctx.fillStyle = selectedStage ? '#0f172a' : '#64748b';
  ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    selectedStage ? `${activeUserLabel} · Wali Asuh` : '-- Pilih Akun Pengasuh (18 Akun) --',
    rx + 18,
    ry + 120
  );

  ctx.fillStyle = '#475569';
  ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KATA SANDI', rx, ry + 170);

  drawRoundedRect(ctx, rx, ry + 182, rw, 50, 14);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = localT >= 2.4 && localT < 3.6 ? '#2563eb' : '#cbd5e1';
  ctx.stroke();

  const dotCount = Math.floor(clamp((localT - 2.4) / 0.9) * 8);
  for (let i = 0; i < dotCount; i++) {
    ctx.beginPath();
    ctx.arc(rx + 24 + i * 16, ry + 207, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
  }

  const btnPressed = localT >= 3.85;
  const btnScale = btnPressed && localT < 4.15 ? 0.97 : 1;
  ctx.save();
  ctx.translate(rx + rw / 2, ry + 282);
  ctx.scale(btnScale, btnScale);
  drawRoundedRect(ctx, -rw / 2, -26, rw, 52, 14);
  const btnGrad = ctx.createLinearGradient(-rw / 2, 0, rw / 2, 0);
  if (localT >= 4.2) {
    btnGrad.addColorStop(0, '#059669');
    btnGrad.addColorStop(1, '#10b981');
  } else {
    btnGrad.addColorStop(0, '#1e3a8a');
    btnGrad.addColorStop(1, '#2563eb');
  }
  ctx.fillStyle = btnGrad;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    localT >= 4.2 ? 'BERHASIL MASUK · IDENTITAS AKTIF' : 'MASUK KE DASHBOARD',
    0,
    2
  );
  ctx.textAlign = 'left';
  ctx.restore();

  if (localT >= 4.1) {
    const pop = easeOutCubic((localT - 4.1) / 0.45);
    ctx.save();
    ctx.globalAlpha = pop;
    ctx.translate(0, (1 - pop) * 14);
    drawRoundedRect(ctx, rx, ry + 328, rw, 78, 16);
    ctx.fillStyle = '#f0fdf4';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#86efac';
    ctx.stroke();

    ctx.fillStyle = '#15803d';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('IDENTITAS PENGGUNA AKTIF OTOMATIS', rx + 18, ry + 354);
    ctx.fillStyle = '#166534';
    ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Surat, Laporan Kasus & Tanda Tangan memakai nama ${activeUserLabel}.`,
      rx + 18,
      ry + 380
    );
    ctx.restore();
  }

  if (localT >= 0.7 && localT < 2.25) {
    const dropOpen = easeOutCubic(clamp((localT - 0.7) / 0.35));
    const dropClose = localT > 1.95 ? 1 - clamp((localT - 1.95) / 0.3) : 1;
    const dAlpha = dropOpen * dropClose;
    ctx.save();
    ctx.globalAlpha = dAlpha;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(ctx, rx, ry + 150, rw, 154, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    ctx.shadowBlur = 0;

    const accounts = [
      { name: 'M ARDIAN NUGRAHA', role: 'Admin Utama · Panel Admin' },
      { name: activeUserLabel.toUpperCase(), role: 'Wali Asuh · Akses Penuh Modul' },
      { name: 'SITI RAHMAWATI, S.Pd', role: 'Wali Asuh Putri' },
    ];
    accounts.forEach((acc, idx) => {
      const itemY = ry + 160 + idx * 46;
      const isHovered = idx === 1 && localT >= 1.35;
      if (isHovered) {
        drawRoundedRect(ctx, rx + 8, itemY, rw - 16, 42, 10);
        ctx.fillStyle = '#dbeafe';
        ctx.fill();
      }
      ctx.fillStyle = isHovered ? '#1d4ed8' : '#0f172a';
      ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(acc.name, rx + 20, itemY + 16);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(acc.role, rx + 20, itemY + 32);
    });
    ctx.restore();
  }

  const cursorT1 = easeInOutQuad(clamp((localT - 0.8) / 0.7));
  const cursorT2 = easeInOutQuad(clamp((localT - 3.1) / 0.65));
  const cx = rx + rw * 0.62 - cursorT1 * 40 + cursorT2 * 20;
  const cy = ry + 118 + cursorT1 * 108 + cursorT2 * 60;
  if (localT >= 0.6 && localT <= 4.35) {
    [1.85, 3.85].forEach((clickTime) => {
      if (localT >= clickTime && localT < clickTime + 0.45) {
        const rp = (localT - clickTime) / 0.45;
        ctx.beginPath();
        ctx.arc(cx, cy, 8 + rp * 26, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(37, 99, 235, ${1 - rp})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    });
    drawPointerCursor(ctx, cx, cy);
  }

  ctx.restore();
}

function drawScene2Dashboard(
  ctx: CanvasRenderingContext2D,
  localT: number,
  _norm: number,
  assets: LoadedAssets,
  activeUserLabel: string
) {
  const frameX = 64;
  const frameY = 92;
  const frameW = 1152;
  const frameH = 492;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.16)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 24);
  ctx.clip();

  const railW = 224;
  const railGrad = ctx.createLinearGradient(frameX, frameY, frameX, frameY + frameH);
  railGrad.addColorStop(0, '#172e50');
  railGrad.addColorStop(1, '#10213d');
  ctx.fillStyle = railGrad;
  ctx.fillRect(frameX, frameY, railW, frameH);

  if (assets.logo) {
    drawRoundedRect(ctx, frameX + 20, frameY + 22, 34, 34, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.drawImage(assets.logo, frameX + 24, frameY + 26, 26, 26);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SR 31 PALEMBANG', frameX + 64, frameY + 35);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(activeUserLabel.slice(0, 20), frameX + 64, frameY + 51);

  const navItems = [
    'Dashboard Utama',
    'Scan Absen Wajah',
    'Handover Shift',
    'Laporan Kasus',
    'Konseling & BK',
    'Surat Izin Siswa',
    'Generator Surat',
    'Pencatatan Kemensos',
  ];
  const highlightIdx = Math.min(3, Math.floor(localT / 1.4));
  navItems.forEach((label, idx) => {
    const ny = frameY + 86 + idx * 44;
    const isActive = idx === highlightIdx;
    if (isActive) {
      drawRoundedRect(ctx, frameX + 14, ny, railW - 28, 36, 10);
      ctx.fillStyle = '#2563eb';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(frameX + 32, ny + 18, 4, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#ffffff' : 'rgba(148, 163, 184, 0.5)';
    ctx.fill();

    ctx.fillStyle = isActive ? '#ffffff' : '#cbd5e1';
    ctx.font = isActive
      ? '700 12.5px "Plus Jakarta Sans", system-ui, sans-serif'
      : '500 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(label, frameX + 46, ny + 19);
  });

  const mx = frameX + railW + 28;
  const my = frameY + 26;
  const mw = frameW - railW - 56;

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Selamat Datang, ${activeUserLabel}`, mx, my + 16);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Ringkasan kondisi asrama & layanan pengasuhan hari ini', mx, my + 39);

  const kpis = [
    { label: 'Total Siswa Asrama', target: 100, suffix: '', accent: '#2563eb' },
    { label: 'Kehadiran Ibadah', target: 98, suffix: '%', accent: '#059669' },
    { label: 'Izin Pulang Aktif', target: 3, suffix: ' Siswa', accent: '#d97706' },
    { label: 'Jurnal Hari Ini', target: 24, suffix: ' Log', accent: '#0284c7' },
  ];
  const cardGap = 16;
  const kpiW = (mw - cardGap * 3) / 4;
  const countProgress = easeOutCubic(clamp((localT - 0.3) / 1.8));

  kpis.forEach((k, i) => {
    const kx = mx + i * (kpiW + cardGap);
    const ky = my + 62;
    const appear = easeOutCubic(clamp((localT - i * 0.14) / 0.5));
    ctx.save();
    ctx.globalAlpha = appear;
    ctx.translate(0, (1 - appear) * 16);

    drawRoundedRect(ctx, kx, ky, kpiW, 102, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    drawRoundedRect(ctx, kx + 16, ky + 16, 32, 6, 3);
    ctx.fillStyle = k.accent;
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(k.label, kx + 16, ky + 42);

    const val = Math.round(k.target * countProgress);
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${val}${k.suffix}`, kx + 16, ky + 76);

    ctx.restore();
  });

  const rowY = my + 184;
  const rowH = 254;
  const chartW = mw * 0.62;
  const sideW = mw - chartW - 18;

  drawRoundedRect(ctx, mx, rowY, chartW, rowH, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Tren Kehadiran & Pembinaan (7 Hari Terakhir)', mx + 22, rowY + 30);

  const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const values = [0.86, 0.92, 0.89, 0.95, 0.98, 0.94, 0.97];
  const barGrow = easeOutCubic(clamp((localT - 0.8) / 1.5));
  const chartBaseY = rowY + rowH - 42;
  const chartMaxH = 148;
  const barSpacing = (chartW - 76) / days.length;

  days.forEach((day, i) => {
    const bx = mx + 36 + i * barSpacing;
    const bh = values[i] * chartMaxH * barGrow;
    const bw = 34;

    drawRoundedRect(ctx, bx, chartBaseY - chartMaxH, bw, chartMaxH, 8);
    ctx.fillStyle = '#f1f5f9';
    ctx.fill();

    const bGrad = ctx.createLinearGradient(bx, chartBaseY - bh, bx, chartBaseY);
    bGrad.addColorStop(0, i === 4 ? '#10b981' : '#2563eb');
    bGrad.addColorStop(1, i === 4 ? '#34d399' : '#60a5fa');
    drawRoundedRect(ctx, bx, chartBaseY - bh, bw, Math.max(8, bh), 8);
    ctx.fillStyle = bGrad;
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(day, bx + bw / 2, chartBaseY + 20);
    if (barGrow > 0.7) {
      ctx.fillStyle = '#1e293b';
      ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${Math.round(values[i] * 100)}%`, bx + bw / 2, chartBaseY - bh - 10);
    }
    ctx.textAlign = 'left';
  });

  const qx = mx + chartW + 18;
  drawRoundedRect(ctx, qx, rowY, sideW, rowH, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Akses Cepat Modul', qx + 20, rowY + 30);

  const actions = [
    { title: 'Scan Wajah Absen Sholat', sub: 'Kamera HP Depan & Belakang', color: '#2563eb' },
    { title: 'Handover Pergantian Shift', sub: 'Pagi, Sore & Malam + PDF', color: '#d97706' },
    { title: 'Catat Laporan Kasus', sub: 'Otomatis atas nama Wali Asuh', color: '#dc2626' },
  ];
  actions.forEach((act, idx) => {
    const ay = rowY + 56 + idx * 62;
    const ap = easeOutCubic(clamp((localT - 1.1 - idx * 0.25) / 0.5));
    ctx.save();
    ctx.globalAlpha = ap;
    drawRoundedRect(ctx, qx + 18, ay, sideW - 36, 52, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    drawRoundedRect(ctx, qx + 28, ay + 12, 8, 28, 4);
    ctx.fillStyle = act.color;
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(act.title, qx + 48, ay + 20);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(act.sub, qx + 48, ay + 37);
    ctx.restore();
  });

  ctx.restore();
}

function drawScene3FaceScan(
  ctx: CanvasRenderingContext2D,
  localT: number,
  _norm: number
) {
  const phoneX = 148;
  const phoneY = 92;
  const phoneW = 310;
  const phoneH = 492;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, phoneX, phoneY, phoneW, phoneH, 40);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.restore();

  const sx = phoneX + 12;
  const sy = phoneY + 12;
  const sw = phoneW - 24;
  const sh = phoneH - 24;

  ctx.save();
  drawRoundedRect(ctx, sx, sy, sw, sh, 30);
  ctx.clip();

  const camGrad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  camGrad.addColorStop(0, '#0f203c');
  camGrad.addColorStop(0.55, '#1e3a5f');
  camGrad.addColorStop(1, '#091426');
  ctx.fillStyle = camGrad;
  ctx.fillRect(sx, sy, sw, sh);

  drawRoundedRect(ctx, sx + sw / 2 - 42, sy + 10, 84, 18, 9);
  ctx.fillStyle = '#020617';
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SCAN WAJAH AI · SHOLAT SUBUH', sx + 22, sy + 50);

  drawRoundedRect(ctx, sx + 22, sy + 64, 168, 24, 8);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.fill();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Kamera Depan / Belakang Aktif', sx + 32, sy + 77);

  const faceCx = sx + sw / 2;
  const faceCy = sy + 225;

  ctx.beginPath();
  ctx.ellipse(faceCx, faceCy + 98, 72, 48, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#882834';
  ctx.fill();

  ctx.fillStyle = '#f2c49b';
  drawRoundedRect(ctx, faceCx - 14, faceCy + 34, 28, 30, 8);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(faceCx, faceCy, 46, 56, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f5cba7';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(faceCx - 4, faceCy - 42, 54, 24, -0.14, 0, Math.PI * 2);
  ctx.fillStyle = '#7f1d28';
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(faceCx - 16, faceCy - 2, 4.2, 0, Math.PI * 2);
  ctx.arc(faceCx + 16, faceCy - 2, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(faceCx, faceCy + 16, 14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#7c2d12';
  ctx.stroke();

  const isMatched = localT >= 2.75;
  const boxHalf = 82 - (isMatched ? 4 : 0);
  const bx1 = faceCx - boxHalf;
  const by1 = faceCy - boxHalf - 4;
  const bx2 = faceCx + boxHalf;
  const by2 = faceCy + boxHalf - 4;
  const cornerLen = 24;

  ctx.strokeStyle = isMatched ? '#34d399' : '#38bdf8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const corners: [number, number, number, number][] = [
    [bx1, by1, 1, 1],
    [bx2, by1, -1, 1],
    [bx1, by2, 1, -1],
    [bx2, by2, -1, -1],
  ];
  corners.forEach(([x, y, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x + dx * cornerLen, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * cornerLen);
    ctx.stroke();
  });

  if (!isMatched) {
    const scanY = by1 + ((Math.sin(localT * 4.2) + 1) / 2) * (by2 - by1);
    const beamGrad = ctx.createLinearGradient(bx1, scanY - 14, bx1, scanY + 14);
    beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    beamGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.9)');
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(bx1 + 6, scanY - 14, bx2 - bx1 - 12, 28);
  }

  if (localT >= 0.8) {
    const pts = [
      [-16, -2],
      [16, -2],
      [0, 10],
      [-14, 24],
      [14, 24],
      [0, -24],
    ];
    ctx.fillStyle = isMatched ? '#34d399' : '#7dd3fc';
    pts.forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(faceCx + px, faceCy + py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawRoundedRect(ctx, sx + 18, sy + sh - 108, sw - 36, 86, 16);
  ctx.fillStyle = isMatched ? 'rgba(5, 150, 105, 0.94)' : 'rgba(15, 23, 42, 0.86)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    isMatched ? 'WAJAH TERVERIFIKASI (98.4%)' : 'MENGANALISIS WAJAH SISWA...',
    sx + 34,
    sy + sh - 78
  );
  ctx.fillStyle = isMatched ? '#d1fae5' : '#94a3b8';
  ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    isMatched ? 'Yogi Saputra · Hadir Sholat Subuh' : 'Posisikan wajah di dalam bingkai kamera',
    sx + 34,
    sy + sh - 52
  );

  ctx.restore();

  const rx = 516;
  const ry = 104;
  const rw = 668;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.1)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, rx, ry, rw, 156, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#dbeafe';
  ctx.stroke();

  const ringCx = rx + 74;
  const ringCy = ry + 78;
  const ringProg = easeOutCubic(clamp((localT - 0.5) / 2.2)) * 0.984;

  ctx.beginPath();
  ctx.arc(ringCx, ringCy, 44, 0, Math.PI * 2);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 9;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ringCx, ringCy, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ringProg);
  ctx.strokeStyle = isMatched ? '#10b981' : '#2563eb';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${(ringProg * 100).toFixed(0)}%`, ringCx, ringCy + 2);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Kompatibel Seluruh Kamera HP', rx + 144, ry + 50);

  ctx.fillStyle = '#475569';
  ctx.font = '500 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Otomatis memilih kamera terbaik (depan/belakang),', rx + 144, ry + 78);
  ctx.fillText('mendukung scan wajah biometrik sekaligus fallback QR.', rx + 144, ry + 100);

  ctx.fillStyle = '#059669';
  ctx.font = '700 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('ANDROID  ·  IOS SAFARI  ·  DESKTOP WEBCAM', rx + 144, ry + 128);

  const ly = ry + 178;
  drawRoundedRect(ctx, rx, ly, rw, 286, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Log Kehadiran Real-Time · Sholat Subuh', rx + 26, ly + 34);

  const logs = [
    { name: 'Yogi Saputra', room: 'Kamar 01 · Kelas X', time: '04:48 WIB', appearAt: 2.7 },
    { name: 'M. Badril Munir', room: 'Kamar 02 · Kelas X', time: '04:49 WIB', appearAt: 3.4 },
    { name: 'M. Aqil Abdur Rasyid', room: 'Kamar 01 · Kelas XI', time: '04:50 WIB', appearAt: 4.1 },
  ];

  logs.forEach((entry, i) => {
    const itemY = ly + 58 + i * 70;
    const p = easeOutCubic(clamp((localT - entry.appearAt) / 0.5));
    ctx.save();
    ctx.globalAlpha = 0.25 + p * 0.75;
    ctx.translate((1 - p) * 24, 0);

    drawRoundedRect(ctx, rx + 22, itemY, rw - 44, 58, 14);
    ctx.fillStyle = p > 0.5 ? '#f0fdf4' : '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = p > 0.5 ? '#86efac' : '#e2e8f0';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rx + 48, itemY + 29, 13, 0, Math.PI * 2);
    ctx.fillStyle = p > 0.5 ? '#10b981' : '#cbd5e1';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', rx + 48, itemY + 30);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 14.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(entry.name, rx + 74, itemY + 22);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(entry.room, rx + 74, itemY + 41);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#15803d';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(p > 0.5 ? `HADIR · ${entry.time}` : 'MENUNGGU SCAN', rx + rw - 38, itemY + 30);
    ctx.textAlign = 'left';
    ctx.restore();
  });
}

function drawScene4CasesAndPermits(
  ctx: CanvasRenderingContext2D,
  localT: number,
  _norm: number,
  activeUserLabel: string
) {
  const leftX = 76;
  const topY = 98;
  const cardW = 548;
  const cardH = 478;
  const rightX = leftX + cardW + 32;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.12)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, leftX, topY, cardW, cardH, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  drawRoundedRect(ctx, leftX + 26, topY + 24, 42, 6, 3);
  ctx.fillStyle = '#dc2626';
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Laporan Kasus & Layanan BK', leftX + 26, topY + 54);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Kronologi pembinaan & tindak lanjut terdokumentasi rapi', leftX + 26, topY + 78);

  const fields = [
    { label: 'NAMA SISWA', val: 'Yogi Saputra · Kelas X', highlight: false, at: 0.4 },
    { label: 'KATEGORI PEMBINAAN', val: 'Kedisiplinan Jam Malam · Pembinaan Ringan', highlight: false, at: 0.9 },
    {
      label: 'PELAPOR / WALI ASUH (OTOMATIS AKUN LOGIN)',
      val: `${activeUserLabel}`,
      highlight: true,
      at: 1.5,
    },
    { label: 'TINDAK LANJUT BK', val: 'Konseling individu & komunikasi orang tua', highlight: false, at: 2.3 },
  ];

  fields.forEach((f, idx) => {
    const fy = topY + 106 + idx * 80;
    const fp = easeOutCubic(clamp((localT - f.at) / 0.5));
    ctx.save();
    ctx.globalAlpha = fp;
    ctx.translate(0, (1 - fp) * 10);

    ctx.fillStyle = f.highlight ? '#1d4ed8' : '#64748b';
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(f.label, leftX + 26, fy + 10);

    drawRoundedRect(ctx, leftX + 26, fy + 22, cardW - 52, 46, 12);
    ctx.fillStyle = f.highlight ? '#eff6ff' : '#f8fafc';
    ctx.fill();
    ctx.lineWidth = f.highlight ? 2 : 1.1;
    ctx.strokeStyle = f.highlight ? '#2563eb' : '#cbd5e1';
    ctx.stroke();

    ctx.fillStyle = f.highlight ? '#1e3a8a' : '#0f172a';
    ctx.font = f.highlight
      ? '800 14.5px "Plus Jakarta Sans", system-ui, sans-serif'
      : '600 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(f.val, leftX + 42, fy + 46);

    if (f.highlight) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#059669';
      ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('AUTO-FILL ✓', leftX + cardW - 40, fy + 46);
      ctx.textAlign = 'left';
    }
    ctx.restore();
  });

  if (localT >= 3.2) {
    const sp = easeOutCubic((localT - 3.2) / 0.45);
    ctx.save();
    ctx.globalAlpha = sp;
    drawRoundedRect(ctx, leftX + 26, topY + 418, cardW - 52, 38, 10);
    ctx.fillStyle = '#059669';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAPORAN TERSIMPAN & MASUK REKAP BIMBINGAN', leftX + cardW / 2, topY + 438);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.12)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, rightX, topY, cardW, cardH, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  drawRoundedRect(ctx, rightX + 26, topY + 24, 42, 6, 3);
  ctx.fillStyle = '#2563eb';
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Perizinan & Pantauan Kesehatan', rightX + 26, topY + 54);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Alur persetujuan izin pulang & catatan medis yang transparan', rightX + 26, topY + 78);

  const steps = [
    { num: '1', title: 'Pengajuan Izin', sub: 'Wali siswa / pengasuh', at: 0.8 },
    { num: '2', title: 'Verifikasi Wali Asuh', sub: activeUserLabel.slice(0, 18), at: 2.0 },
    { num: '3', title: 'Izin Disetujui', sub: 'Terbit kartu & log balik', at: 3.3 },
  ];

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rightX + 96, topY + 148);
  ctx.lineTo(rightX + cardW - 96, topY + 148);
  ctx.stroke();

  const lineFill = easeInOutQuad(clamp((localT - 0.8) / 2.6));
  ctx.strokeStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(rightX + 96, topY + 148);
  ctx.lineTo(rightX + 96 + (cardW - 192) * lineFill, topY + 148);
  ctx.stroke();

  steps.forEach((st, i) => {
    const sx = rightX + 96 + i * ((cardW - 192) / 2);
    const sy = topY + 148;
    const active = localT >= st.at;

    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fillStyle = active ? (i === 2 ? '#10b981' : '#2563eb') : '#e2e8f0';
    ctx.fill();

    ctx.fillStyle = active ? '#ffffff' : '#64748b';
    ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(active && i < 2 ? '✓' : st.num, sx, sy + 1);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.title, sx, sy + 40);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.sub, sx, sy + 57);
    ctx.textAlign = 'left';
  });

  const cards = [
    {
      title: 'Izin Pulang · M. Badril Munir',
      detail: 'Keperluan Keluarga · Kembali Minggu 17:00 WIB',
      status: 'DISETUJUI',
      color: '#059669',
      bg: '#ecfdf5',
      at: 2.2,
    },
    {
      title: 'Pantauan Kesehatan · UKS Asrama',
      detail: 'Pemeriksaan suhu & pemberian vitamin berkala',
      status: 'TERPANTAU',
      color: '#0284c7',
      bg: '#f0f9ff',
      at: 2.9,
    },
  ];

  cards.forEach((c, idx) => {
    const cy = topY + 244 + idx * 102;
    const cp = easeOutCubic(clamp((localT - c.at) / 0.55));
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - cp) * 14);
    drawRoundedRect(ctx, rightX + 26, cy, cardW - 52, 86, 16);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    ctx.fillStyle = c.color;
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.status, rightX + 44, cy + 24);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.title, rightX + 44, cy + 47);

    ctx.fillStyle = '#475569';
    ctx.font = '500 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.detail, rightX + 44, cy + 68);
    ctx.restore();
  });
}

function drawScene5LetterGenerator(
  ctx: CanvasRenderingContext2D,
  localT: number,
  _norm: number,
  assets: LoadedAssets,
  activeUserLabel: string
) {
  const docX = 112;
  const docY = 88;
  const docW = 470;
  const docH = 496;
  const docSlide = easeOutCubic(clamp(localT / 0.65));

  ctx.save();
  ctx.translate(0, (1 - docSlide) * 28);
  ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, docX, docY, docW, docH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(0, (1 - docSlide) * 28);

  if (assets.logo) {
    ctx.drawImage(assets.logo, docX + 32, docY + 24, 48, 48);
  }
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEMENTERIAN SOSIAL REPUBLIK INDONESIA', docX + docW / 2 + 18, docY + 36);
  ctx.font = '800 14.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG', docX + docW / 2 + 18, docY + 55);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 10px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Jl. Sosial Km. 5, Kota Palembang · Sumatera Selatan', docX + docW / 2 + 18, docY + 71);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(docX + 30, docY + 84, docW - 60, 2.5);
  ctx.fillRect(docX + 30, docY + 89, docW - 60, 1);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SURAT KETERANGAN PENDAMPINGAN ASRAMA', docX + docW / 2, docY + 118);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Nomor: 042/SRT-31/PLG/2026', docX + docW / 2, docY + 135);
  ctx.textAlign = 'left';

  const lineWidths = [0.88, 0.94, 0.82, 0.65, 0.9, 0.85, 0.72];
  lineWidths.forEach((wFrac, idx) => {
    const lp = easeOutCubic(clamp((localT - 0.5 - idx * 0.14) / 0.35));
    const ly = docY + 162 + idx * 21;
    drawRoundedRect(ctx, docX + 38, ly, (docW - 76) * wFrac * lp, 9, 4.5);
    ctx.fillStyle = idx === 3 ? 'rgba(37, 99, 235, 0.22)' : '#e2e8f0';
    ctx.fill();
  });

  const sigP = easeOutCubic(clamp((localT - 1.7) / 0.55));
  if (sigP > 0) {
    ctx.save();
    ctx.globalAlpha = sigP;
    const sigX = docX + docW - 224;
    const sigY = docY + 336;
    drawRoundedRect(ctx, sigX - 14, sigY - 12, 204, 134, 14);
    ctx.fillStyle = '#eff6ff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2563eb';
    ctx.stroke();

    ctx.fillStyle = '#1e3a8a';
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Palembang, Hari Ini', sigX, sigY + 8);
    ctx.fillText('Wali Asuh Penanggung Jawab,', sigX, sigY + 25);

    const inkP = clamp((localT - 2.2) / 0.8);
    if (inkP > 0) {
      ctx.beginPath();
      ctx.moveTo(sigX + 12, sigY + 66);
      ctx.bezierCurveTo(
        sigX + 35,
        sigY + 38,
        sigX + 64,
        sigY + 82,
        sigX + 12 + 125 * inkP,
        sigY + 56
      );
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(activeUserLabel, sigX, sigY + 98);
    ctx.fillStyle = '#475569';
    ctx.font = '600 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Otomatis sesuai akun login', sigX, sigY + 114);
    ctx.restore();
  }
  ctx.restore();

  const rx = 636;
  const ry = 104;
  const rw = 548;

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Administrasi Cepat & Resmi', rx, ry + 18);
  ctx.fillStyle = '#475569';
  ctx.font = '500 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Seluruh surat keterangan, berita acara, dan log Kemensos siap cetak.',
    rx,
    ry + 44
  );

  const items = [
    { title: 'Kop Surat & Nomor Otomatis', sub: 'Format standar Kementerian Sosial & SR 31 Palembang', at: 0.7 },
    { title: 'Tanda Tangan Akun Aktif', sub: `Penandatangan terisi otomatis atas nama ${activeUserLabel}`, at: 1.5 },
    { title: 'Sinkron Pencatatan Kemensos', sub: 'Laporan harian, aset kamar & inspeksi langsung terarsip', at: 2.3 },
  ];

  items.forEach((it, idx) => {
    const iy = ry + 78 + idx * 84;
    const ip = easeOutCubic(clamp((localT - it.at) / 0.5));
    ctx.save();
    ctx.globalAlpha = ip;
    ctx.translate((1 - ip) * 20, 0);

    drawRoundedRect(ctx, rx, iy, rw, 70, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rx + 32, iy + 35, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#2563eb';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', rx + 32, iy + 36);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(it.title, rx + 60, iy + 26);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(it.sub, rx + 60, iy + 47);
    ctx.restore();
  });

  const pdfY = ry + 344;
  const pdfProg = easeOutCubic(clamp((localT - 3.0) / 1.5));
  drawRoundedRect(ctx, rx, pdfY, rw, 108, 18);
  ctx.fillStyle = '#172e50';
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    pdfProg >= 0.99 ? 'DOKUMEN PDF RESMI SIAP DIUNDUH' : 'MENGHASILKAN DOKUMEN PDF A4...',
    rx + 24,
    pdfY + 34
  );

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 12px "Plus Jakarta Sans", monospace';
  ctx.fillText('Surat_Resmi_SR31_Palembang.pdf', rx + 24, pdfY + 56);

  drawRoundedRect(ctx, rx + 24, pdfY + 74, rw - 110, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  drawRoundedRect(ctx, rx + 24, pdfY + 74, Math.max(12, (rw - 110) * pdfProg), 12, 6);
  ctx.fillStyle = pdfProg >= 0.99 ? '#34d399' : '#38bdf8';
  ctx.fill();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${Math.round(pdfProg * 100)}%`, rx + rw - 24, pdfY + 81);
  ctx.textAlign = 'left';
}

function drawScene6BackupAndClosing(
  ctx: CanvasRenderingContext2D,
  localT: number,
  _norm: number,
  assets: LoadedAssets,
  activeUserLabel: string
) {
  const diagAlpha = localT < 3.6 ? 1 : 1 - easeInOutQuad((localT - 3.6) / 0.55);

  if (diagAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = diagAlpha;

    const cy = 266;
    const leftCardX = 94;
    const rightCardX = 816;
    const boxW = 370;
    const boxH = 224;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 31, 61, 0.12)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(ctx, leftCardX, cy - boxH / 2, boxW, boxH, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('DATABASE APLIKASI ASRAMA', leftCardX + 26, cy - 72);
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Seluruh Data Terpadu', leftCardX + 26, cy - 42);

    const dbList = ['Data Siswa & Absen Wajah', 'Handover Shift & Kasus BK', 'Pencatatan Kemensos & Jurnal'];
    dbList.forEach((d, idx) => {
      drawRoundedRect(ctx, leftCardX + 26, cy - 16 + idx * 38, boxW - 52, 30, 8);
      ctx.fillStyle = '#f1f5f9';
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`•  ${d}`, leftCardX + 40, cy - 1 + idx * 38);
    });

    const beamStartX = leftCardX + boxW + 18;
    const beamEndX = rightCardX - 18;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(beamStartX, cy);
    ctx.lineTo(beamEndX, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let p = 0; p < 3; p++) {
      const prog = (localT * 0.65 + p * 0.33) % 1;
      const px = beamStartX + prog * (beamEndX - beamStartX);
      ctx.beginPath();
      ctx.arc(px, cy, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#2563eb';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, cy, 16, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.2)';
      ctx.fill();
    }

    drawRoundedRect(ctx, (beamStartX + beamEndX) / 2 - 58, cy - 46, 116, 28, 14);
    ctx.fillStyle = '#172e50';
    ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 11.5px "Plus Jakarta Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SYNC .JSON', (beamStartX + beamEndX) / 2, cy - 31);
    ctx.textAlign = 'left';

    ctx.save();
    ctx.shadowColor = 'rgba(5, 150, 105, 0.16)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    drawRoundedRect(ctx, rightCardX, cy - boxH / 2, boxW, boxH, 22);
    ctx.fillStyle = '#172e50';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#34d399';
    ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('GOOGLE DRIVE CLOUD BACKUP', rightCardX + 26, cy - 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Cadangan Aman & Instan', rightCardX + 26, cy - 42);

    drawRoundedRect(ctx, rightCardX + 26, cy - 12, boxW - 52, 54, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12.5px "Plus Jakarta Sans", monospace';
    ctx.fillText('Backup_SR31_Terbaru.json', rightCardX + 42, cy + 10);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Sinkronisasi 1-Klik · Siap Pulihkan Kapan Saja', rightCardX + 42, cy + 30);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Akses Panel Admin khusus M. Ardian Nugraha', rightCardX + 26, cy + 74);

    drawRoundedRect(ctx, 210, 434, 860, 96, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#dbeafe';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Profil Pribadi & Keamanan Akses Per Pengguna', 244, 468);
    ctx.fillStyle = '#475569';
    ctx.font = '500 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Setiap staf (${activeUserLabel} & rekan) memiliki profil, NIP, dan sandi pribadi untuk menjaga keaslian laporan.`,
      244,
      498
    );

    ctx.restore();
  }

  if (localT >= 3.65) {
    const closeP = easeOutCubic(clamp((localT - 3.65) / 0.65));
    ctx.save();
    ctx.globalAlpha = closeP;
    ctx.translate(0, (1 - closeP) * 18);

    const cardX = 160;
    const cardY = 112;
    const cardW = 960;
    const cardH = 448;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 31, 61, 0.25)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 16;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 30);
    const cGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    cGrad.addColorStop(0, '#172e50');
    cGrad.addColorStop(0.55, '#1e3a8a');
    cGrad.addColorStop(1, '#0f2547');
    ctx.fillStyle = cGrad;
    ctx.fill();
    ctx.restore();

    if (assets.logo) {
      drawRoundedRect(ctx, CANVAS_W / 2 - 44, cardY + 52, 88, 88, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.drawImage(assets.logo, CANVAS_W / 2 - 34, cardY + 62, 68, 68);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('SISTEM PENGASUHAN & MANAJEMEN ASRAMA TERPADU', CANVAS_W / 2, cardY + 180);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Sekolah Rakyat Terintegrasi 31', CANVAS_W / 2, cardY + 230);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Palembang · Kementerian Sosial RI', CANVAS_W / 2, cardY + 272);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
    ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      'Kelola, pantau & dampingi masa depan siswa asrama secara modern dan akuntabel.',
      CANVAS_W / 2,
      cardY + 328
    );

    drawRoundedRect(ctx, CANVAS_W / 2 - 120, cardY + 372, 240, 38, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Siap Digunakan Kapan Saja', CANVAS_W / 2, cardY + 392);
    ctx.textAlign = 'left';

    ctx.restore();
  }
}

// =========================================================================
// TRACK 2: PERGANTIAN SHIFT (HANDOVER) — 4 DEDICATED SCENES
// =========================================================================
function drawShiftScene1Select(
  ctx: CanvasRenderingContext2D,
  localT: number,
  activeUserLabel: string
) {
  const cardX = 88;
  const cardY = 96;
  const cardW = 1104;
  const cardH = 482;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  // Header Banner
  ctx.fillStyle = '#d97706';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MODUL HANDOVER & PERGANTIAN SHIFT ASRAMA', cardX + 38, cardY + 42);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('1. Pilih Jadwal Shift & Zona Asrama', cardX + 38, cardY + 76);

  // 3 Shift Selection Cards (Pagi, Sore, Malam)
  const shifts = [
    {
      name: 'Shift Pagi',
      hours: '07:00 – 15:00 WIB',
      desc: 'Pengawasan sekolah, kebersihan kamar & kegiatan siang',
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fcd34d',
      badge: 'PAGI',
    },
    {
      name: 'Shift Sore',
      hours: '15:00 – 23:00 WIB',
      desc: 'Sholat Ashar–Isya, belajar malam & apel jam malam',
      color: '#ea580c',
      bg: '#fff7ed',
      border: '#fdba74',
      badge: 'SORE',
    },
    {
      name: 'Shift Malam',
      hours: '23:00 – 07:00 WIB',
      desc: 'Patroli keamanan asrama, bangun Subuh & persiapan pagi',
      color: '#4338ca',
      bg: '#eef2ff',
      border: '#a5b4fc',
      badge: 'MALAM',
    },
  ];

  // Animated selection moves from 0 -> 1 (Shift Sore selected at 1.6s+)
  const selectedIdx = localT < 1.6 ? 0 : 1;
  const gap = 22;
  const sw = (cardW - 76 - gap * 2) / 3;

  shifts.forEach((sh, i) => {
    const sx = cardX + 38 + i * (sw + gap);
    const sy = cardY + 114;
    const isSelected = i === selectedIdx;
    const pop = easeOutCubic(clamp((localT - i * 0.16) / 0.45));

    ctx.save();
    ctx.globalAlpha = pop;
    ctx.translate(0, (1 - pop) * 16 + (isSelected ? -4 : 0));

    drawRoundedRect(ctx, sx, sy, sw, 178, 20);
    ctx.fillStyle = isSelected ? sh.bg : '#f8fafc';
    ctx.fill();
    ctx.lineWidth = isSelected ? 2.5 : 1.2;
    ctx.strokeStyle = isSelected ? sh.color : '#e2e8f0';
    ctx.stroke();

    // Shift pill indicator
    drawRoundedRect(ctx, sx + 20, sy + 20, 74, 26, 8);
    ctx.fillStyle = isSelected ? sh.color : '#cbd5e1';
    ctx.fill();
    ctx.fillStyle = isSelected ? '#ffffff' : '#334155';
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sh.badge, sx + 57, sy + 34);
    ctx.textAlign = 'left';

    if (isSelected) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#059669';
      ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('DIPILIH ✓', sx + sw - 20, sy + 34);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(sh.name, sx + 20, sy + 76);

    ctx.fillStyle = sh.color;
    ctx.font = '700 13.5px "Plus Jakarta Sans", monospace';
    ctx.fillText(sh.hours, sx + 20, sy + 102);

    ctx.fillStyle = '#475569';
    ctx.font = '500 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapTextLines(ctx, sh.desc, sw - 40).forEach((ln, li) => {
      ctx.fillText(ln, sx + 20, sy + 130 + li * 18);
    });

    ctx.restore();
  });

  // Bottom Auto-Populated Officer & Dormitory Bar
  const barY = cardY + 324;
  const barP = easeOutCubic(clamp((localT - 2.0) / 0.55));
  ctx.save();
  ctx.globalAlpha = barP;
  ctx.translate(0, (1 - barP) * 14);

  drawRoundedRect(ctx, cardX + 38, barY, cardW - 76, 122, 20);
  ctx.fillStyle = '#eff6ff';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#93c5fd';
  ctx.stroke();

  // Left Info: Outgoing Officer Auto-Fill
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PETUGAS MENYERAHKAN SHIFT (OTOMATIS AKUN LOGIN)', cardX + 64, barY + 32);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(activeUserLabel, cardX + 64, barY + 64);

  ctx.fillStyle = '#475569';
  ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Zona Pengawasan: Semua Asrama (Putra & Putri) · Tanggal & Jam Terisi Otomatis', cardX + 64, barY + 94);

  // Right Status Tag
  drawRoundedRect(ctx, cardX + cardW - 260, barY + 36, 198, 50, 14);
  ctx.fillStyle = '#172e50';
  ctx.fill();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SIAP LANJUT CEK KONDISI →', cardX + cardW - 161, barY + 62);
  ctx.textAlign = 'left';

  ctx.restore();

  // Pointer cursor moving to Shift Sore
  if (localT >= 0.7 && localT <= 2.4) {
    const move = easeInOutQuad(clamp((localT - 0.7) / 0.8));
    const px = cardX + 200 + move * (sw + gap);
    const py = cardY + 210;
    if (localT >= 1.55 && localT < 2.0) {
      const rp = (localT - 1.55) / 0.45;
      ctx.beginPath();
      ctx.arc(px, py, 8 + rp * 26, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(234, 88, 12, ${1 - rp})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    drawPointerCursor(ctx, px, py);
  }
}

function drawShiftScene2Checklist(ctx: CanvasRenderingContext2D, localT: number) {
  const leftX = 76;
  const topY = 96;
  const leftW = 636;
  const cardH = 482;
  const rightX = leftX + leftW + 28;
  const rightW = 1280 - rightX - 76;

  // Left Panel: Live Dormitory Headcount & Condition Sync
  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.12)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, leftX, topY, leftW, cardH, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#0284c7';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SINKRONISASI DATA ASRAMA REAL-TIME', leftX + 28, topY + 34);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Checklist Kondisi Sebelum Serah Shift', leftX + 28, topY + 64);

  // 4 Live Stat Tiles inside Checklist
  const stats = [
    { label: 'Siswa Di Asrama', val: '96 / 100', color: '#059669', bg: '#ecfdf5', at: 0.4 },
    { label: 'Izin Pulang Aktif', val: '3 Siswa', color: '#d97706', bg: '#fffbeb', at: 0.8 },
    { label: 'Pantauan UKS', val: '1 Siswa', color: '#dc2626', bg: '#fef2f2', at: 1.2 },
    { label: 'Kamar Terkunci Aman', val: '100% Cek', color: '#2563eb', bg: '#eff6ff', at: 1.6 },
  ];

  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = leftX + 28 + col * 296;
    const sy = topY + 94 + row * 102;
    const p = easeOutCubic(clamp((localT - st.at) / 0.45));

    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(0, (1 - p) * 12);
    drawRoundedRect(ctx, sx, sy, 280, 86, 16);
    ctx.fillStyle = st.bg;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.label, sx + 18, sy + 28);

    ctx.fillStyle = st.color;
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(st.val, sx + 18, sy + 60);
    ctx.restore();
  });

  // Animated Verification Checklist Items
  const checks = [
    { text: 'Absensi Sholat Ashar & Maghrib lengkap tercatat', at: 2.2 },
    { text: 'Obat siswa UKS (Kamar 04) dijadwalkan pukul 20:00 WIB', at: 2.9 },
    { text: 'Kunci gerbang utama & inventaris piket lengkap', at: 3.6 },
  ];

  checks.forEach((ck, idx) => {
    const cy = topY + 314 + idx * 50;
    const checked = localT >= ck.at;
    drawRoundedRect(ctx, leftX + 28, cy, leftW - 56, 40, 12);
    ctx.fillStyle = checked ? '#f0fdf4' : '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = checked ? '#86efac' : '#e2e8f0';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(leftX + 52, cy + 20, 11, 0, Math.PI * 2);
    ctx.fillStyle = checked ? '#10b981' : '#cbd5e1';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(checked ? '✓' : '·', leftX + 52, cy + 21);
    ctx.textAlign = 'left';

    ctx.fillStyle = checked ? '#0f172a' : '#64748b';
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(ck.text, leftX + 74, cy + 21);
  });

  // Right Panel: Priority Levels Guide
  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.12)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, rightX, topY, rightW, cardH, 24);
  ctx.fillStyle = '#172e50';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KLASIFIKASI PRIORITAS SHIFT', rightX + 26, topY + 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Tandai Tingkat Urgensi', rightX + 26, topY + 68);

  const priorities = [
    {
      name: 'BIASA / KONDUSIF',
      desc: 'Seluruh kegiatan asrama berjalan aman & tertib tanpa kendala.',
      color: '#34d399',
      at: 1.0,
      selected: false,
    },
    {
      name: 'PERHATIAN KHUSUS',
      desc: 'Ada siswa sakit di UKS atau izin pulang menunggu kembali.',
      color: '#fbbf24',
      at: 1.8,
      selected: true,
    },
    {
      name: 'MENDESAK / DARURAT',
      desc: 'Butuh penanganan segera oleh petugas jaga & pimpinan asrama.',
      color: '#f87171',
      at: 2.6,
      selected: false,
    },
  ];

  priorities.forEach((pr, idx) => {
    const py = topY + 104 + idx * 116;
    const pp = easeOutCubic(clamp((localT - pr.at) / 0.5));
    const highlight = pr.selected && localT >= 3.2;

    ctx.save();
    ctx.globalAlpha = pp;
    drawRoundedRect(ctx, rightX + 24, py, rightW - 48, 98, 16);
    ctx.fillStyle = highlight ? 'rgba(251, 191, 36, 0.18)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.lineWidth = highlight ? 2.2 : 1;
    ctx.strokeStyle = highlight ? '#fbbf24' : 'rgba(255, 255, 255, 0.14)';
    ctx.stroke();

    drawRoundedRect(ctx, rightX + 40, py + 18, 10, 62, 5);
    ctx.fillStyle = pr.color;
    ctx.fill();

    ctx.fillStyle = pr.color;
    ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(pr.name, rightX + 64, py + 32);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapTextLines(ctx, pr.desc, rightW - 108).forEach((ln, li) => {
      ctx.fillText(ln, rightX + 64, py + 56 + li * 18);
    });
    ctx.restore();
  });
}

function drawShiftScene3Notes(
  ctx: CanvasRenderingContext2D,
  localT: number,
  activeUserLabel: string
) {
  const cardX = 88;
  const cardY = 96;
  const cardW = 1104;
  const cardH = 482;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#2563eb';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('FORMULIR CATATAN SERAH TERIMA SHIFT SORE → MALAM', cardX + 36, cardY + 38);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Catat Kejadian Penting & Instruksi Petugas Berikutnya', cardX + 36, cardY + 70);

  // Two-column form layout
  const colW = (cardW - 100) / 2;
  const leftX = cardX + 36;
  const rightX = leftX + colW + 28;

  // Field 1: Kejadian Penting Shift
  ctx.fillStyle = '#475569';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KEJADIAN / LAPORAN SELAMA SHIFT SORE', leftX, cardY + 112);

  drawRoundedRect(ctx, leftX, cardY + 124, colW, 146, 16);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = localT < 2.5 ? '#2563eb' : '#cbd5e1';
  ctx.stroke();

  const note1Full =
    '1. Seluruh 96 siswa mengikuti Sholat Maghrib & Isya berjamaah tertib. 2. Ananda Raka (Kamar 04) demam ringan 37.8°C, sudah diberi parasetamol di UKS pukul 19:30 WIB.';
  const note1Chars = Math.floor(clamp((localT - 0.3) / 1.9) * note1Full.length);
  const note1Text = note1Full.slice(0, note1Chars);
  ctx.fillStyle = '#0f172a';
  ctx.font = '500 14px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapTextLines(ctx, note1Text, colW - 34).forEach((ln, li) => {
    ctx.fillText(ln, leftX + 18, cardY + 150 + li * 22);
  });

  // Field 2: Pesan Tindak Lanjut untuk Shift Malam
  ctx.fillStyle = '#d97706';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('INSTRUKSI TINDAK LANJUT SHIFT BERIKUTNYA', rightX, cardY + 112);

  drawRoundedRect(ctx, rightX, cardY + 124, colW, 146, 16);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = localT >= 2.0 && localT < 4.2 ? '#d97706' : '#fcd34d';
  ctx.stroke();

  const note2Full =
    'Mohon cek ulang suhu tubuh Ananda Raka pukul 23:30 WIB dan pastikan 3 siswa izin pulang sudah kembali besok sebelum apel pagi pukul 06:30 WIB.';
  const note2Chars = Math.floor(clamp((localT - 2.0) / 1.8) * note2Full.length);
  const note2Text = note2Full.slice(0, note2Chars);
  ctx.fillStyle = '#78350f';
  ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapTextLines(ctx, note2Text, colW - 34).forEach((ln, li) => {
    ctx.fillText(ln, rightX + 18, cardY + 150 + li * 22);
  });

  // Bottom Row: Handover Officer Pair Transfer Bar
  const trY = cardY + 306;
  const trP = easeOutCubic(clamp((localT - 3.4) / 0.65));
  ctx.save();
  ctx.globalAlpha = 0.3 + trP * 0.7;

  // Outgoing Officer Card
  drawRoundedRect(ctx, leftX, trY, 410, 134, 18);
  ctx.fillStyle = '#eff6ff';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#3b82f6';
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PETUGAS MENYERAHKAN (SHIFT SORE)', leftX + 20, trY + 28);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(activeUserLabel, leftX + 20, trY + 60);
  ctx.fillStyle = '#475569';
  ctx.font = '600 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Terisi otomatis dari akun login aktif', leftX + 20, trY + 90);

  // Center Animated Arrow
  const midX = cardX + cardW / 2;
  const arrowSlide = Math.sin(localT * 5) * 6;
  ctx.fillStyle = '#172e50';
  drawRoundedRect(ctx, midX - 66, trY + 42, 132, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SERAH  →', midX + arrowSlide * 0.4, trY + 68);
  ctx.textAlign = 'left';

  // Incoming Officer Card
  const incX = cardX + cardW - 36 - 410;
  drawRoundedRect(ctx, incX, trY, 410, 134, 18);
  ctx.fillStyle = '#f0fdf4';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#10b981';
  ctx.stroke();

  ctx.fillStyle = '#059669';
  ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PETUGAS PENERIMA (SHIFT MALAM)', incX + 20, trY + 28);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Ahmad Fauzan, S.Pd', incX + 20, trY + 60);
  ctx.fillStyle = '#15803d';
  ctx.font = '700 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Status: Siap Menerima & Melanjutkan Tugas ✓', incX + 20, trY + 90);

  ctx.restore();
}

function drawShiftScene4SignOffPdf(
  ctx: CanvasRenderingContext2D,
  localT: number,
  assets: LoadedAssets,
  activeUserLabel: string
) {
  // Left: Official Shift Handover PDF Document
  const docX = 104;
  const docY = 90;
  const docW = 500;
  const docH = 492;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, docX, docY, docW, docH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  if (assets.logo) {
    ctx.drawImage(assets.logo, docX + 28, docY + 22, 46, 46);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG', docX + docW / 2 + 16, docY + 38);
  ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('BERITA ACARA PERGANTIAN SHIFT ASRAMA', docX + docW / 2 + 16, docY + 58);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(docX + 28, docY + 78, docW - 56, 2.5);

  // Compact metadata table inside PDF
  const rows = [
    ['Jadwal Shift', 'Shift Sore (15:00 – 23:00 WIB) → Shift Malam'],
    ['Kondisi Siswa', '96 Hadir · 3 Izin Pulang · 1 Pantauan UKS'],
    ['Prioritas', 'PERHATIAN KHUSUS (Cek Suhu Kamar 04)'],
    ['Status Handover', localT >= 2.1 ? 'SERAH TERIMA SELESAI ✓' : 'MENUNGGU VERIFIKASI'],
  ];

  rows.forEach(([k, v], i) => {
    const ry = docY + 98 + i * 38;
    drawRoundedRect(ctx, docX + 28, ry, docW - 56, 30, 6);
    ctx.fillStyle = i === 3 && localT >= 2.1 ? '#ecfdf5' : '#f8fafc';
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(k, docX + 40, ry + 16);
    ctx.fillStyle = i === 3 && localT >= 2.1 ? '#059669' : '#0f172a';
    ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(v, docX + 162, ry + 16);
  });

  // Dual Signature Blocks (Petugas Serah & Petugas Terima)
  const sigY = docY + 278;
  const sigBoxW = 208;
  const drawSigBox = (x: number, role: string, name: string, signDelay: number) => {
    drawRoundedRect(ctx, x, sigY, sigBoxW, 146, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = localT >= signDelay ? '#2563eb' : '#cbd5e1';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(role, x + sigBoxW / 2, sigY + 24);

    const ink = clamp((localT - signDelay) / 0.7);
    if (ink > 0) {
      ctx.beginPath();
      ctx.moveTo(x + 36, sigY + 76);
      ctx.bezierCurveTo(x + 68, sigY + 46, x + 108, sigY + 94, x + 36 + 132 * ink, sigY + 66);
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(name.slice(0, 22), x + sigBoxW / 2, sigY + 116);
    ctx.fillStyle = '#059669';
    ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(ink >= 1 ? 'TERVERIFIKASI ✓' : 'MENANDATANGANI...', x + sigBoxW / 2, sigY + 133);
    ctx.textAlign = 'left';
  };

  drawSigBox(docX + 28, 'Petugas Menyerahkan', activeUserLabel, 0.7);
  drawSigBox(docX + docW - 28 - sigBoxW, 'Petugas Menerima', 'Ahmad Fauzan, S.Pd', 1.7);

  // Stamp verified
  if (localT >= 2.6) {
    const stP = easeOutCubic((localT - 2.6) / 0.45);
    ctx.save();
    ctx.globalAlpha = stP;
    drawRoundedRect(ctx, docX + 28, docY + 440, docW - 56, 36, 10);
    ctx.fillStyle = '#059669';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('ARSIP DIGITAL HANDOVER TERSIMPAN & SIAP CETAK PDF', docX + docW / 2, docY + 459);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // Right: Benefits & Action Summary Panel
  const rx = 648;
  const ry = 104;
  const rw = 534;

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Serah Terima Akuntabel 24 Jam', rx, ry + 20);
  ctx.fillStyle = '#475569';
  ctx.font = '500 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Tidak ada lagi catatan penting asrama yang terputus antar shift.', rx, ry + 48);

  const summaryPoints = [
    {
      title: 'Riwayat Shift Lengkap & Terfilter',
      desc: 'Filter cepat berdasarkan Shift Pagi/Sore/Malam, Status, dan Prioritas.',
      color: '#d97706',
      at: 0.6,
    },
    {
      title: 'Tindak Lanjut Terpantau Jelas',
      desc: 'Tugas tertunda otomatis tampil menonjol bagi petugas shift baru.',
      color: '#2563eb',
      at: 1.4,
    },
    {
      title: 'Cetak PDF Satuan & Rekap Harian',
      desc: 'Unduh Berita Acara Serah Terima Shift resmi berkop Kemensos RI.',
      color: '#059669',
      at: 2.2,
    },
  ];

  summaryPoints.forEach((pt, idx) => {
    const py = ry + 84 + idx * 96;
    const p = easeOutCubic(clamp((localT - pt.at) / 0.5));
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate((1 - p) * 20, 0);
    drawRoundedRect(ctx, rx, py, rw, 80, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    drawRoundedRect(ctx, rx + 18, py + 18, 8, 44, 4);
    ctx.fillStyle = pt.color;
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 15.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(pt.title, rx + 40, py + 31);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(pt.desc, rx + 40, py + 54);
    ctx.restore();
  });

  // PDF Export Banner
  const pdfY = ry + 382;
  const pdfProg = easeOutCubic(clamp((localT - 2.9) / 1.4));
  drawRoundedRect(ctx, rx, pdfY, rw, 84, 18);
  ctx.fillStyle = '#172e50';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    pdfProg >= 0.99 ? 'BERITA ACARA SHIFT PDF SIAP DIUNDUH ✓' : 'MENYUSUN BERITA ACARA SHIFT PDF...',
    rx + 24,
    pdfY + 30
  );
  drawRoundedRect(ctx, rx + 24, pdfY + 50, rw - 110, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  drawRoundedRect(ctx, rx + 24, pdfY + 50, Math.max(12, (rw - 110) * pdfProg), 12, 6);
  ctx.fillStyle = pdfProg >= 0.99 ? '#34d399' : '#fbbf24';
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${Math.round(pdfProg * 100)}%`, rx + rw - 24, pdfY + 57);
  ctx.textAlign = 'left';
}

// =========================================================================
// TRACK 3: LAPORAN KASUS & PEMBINAAN BK — 4 DEDICATED SCENES
// =========================================================================
function drawCaseScene1SelectStudent(ctx: CanvasRenderingContext2D, localT: number) {
  const cardX = 88;
  const cardY = 96;
  const cardW = 1104;
  const cardH = 482;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  // Top Header Bar mimicking DisciplineAndCounselingTab switcher
  drawRoundedRect(ctx, cardX + 32, cardY + 26, 250, 44, 12);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Peringkat & Laporan Kasus', cardX + 54, cardY + 49);

  drawRoundedRect(ctx, cardX + 294, cardY + 26, 224, 44, 12);
  ctx.fillStyle = '#f1f5f9';
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Layanan Konseling & BK', cardX + 322, cardY + 49);

  // Right CTA Button "+ Catat Kasus Baru"
  drawRoundedRect(ctx, cardX + cardW - 234, cardY + 26, 202, 44, 12);
  ctx.fillStyle = '#172e50';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('+ Catat Laporan Kasus', cardX + cardW - 133, cardY + 49);
  ctx.textAlign = 'left';

  // Left: Animated Search Box & Student List
  const sx = cardX + 32;
  const sy = cardY + 96;
  const sw = 520;

  ctx.fillStyle = '#475569';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CARI & PILIH SISWA TERKAIT', sx, sy + 10);

  drawRoundedRect(ctx, sx, sy + 24, sw, 48, 14);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#2563eb';
  ctx.stroke();

  const queryFull = 'Yogi Saputra';
  const typed = queryFull.slice(0, Math.floor(clamp((localT - 0.3) / 1.1) * queryFull.length));
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(typed || 'Ketik nama siswa atau kamar...', sx + 18, sy + 49);

  const candidates = [
    { name: 'Yogi Saputra', meta: 'Kelas X · Kamar Putra 01 · NISN 00981234', points: '10 Poin', chosen: true },
    { name: 'M. Badril Munir', meta: 'Kelas X · Kamar Putra 02 · NISN 00981241', points: '0 Poin', chosen: false },
    { name: 'M. Aqil Abdur Rasyid', meta: 'Kelas XI · Kamar Putra 01 · NISN 00874512', points: '5 Poin', chosen: false },
  ];

  candidates.forEach((c, idx) => {
    const cy = sy + 90 + idx * 82;
    const isPicked = c.chosen && localT >= 2.0;
    drawRoundedRect(ctx, sx, cy, sw, 68, 16);
    ctx.fillStyle = isPicked ? '#fef2f2' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = isPicked ? 2 : 1.2;
    ctx.strokeStyle = isPicked ? '#dc2626' : '#e2e8f0';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.name, sx + 18, cy + 26);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(c.meta, sx + 18, cy + 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = isPicked ? '#dc2626' : '#475569';
    ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(isPicked ? 'DIPILIH ✓' : c.points, sx + sw - 18, cy + 36);
    ctx.textAlign = 'left';
  });

  // Right: Selected Student Dossier Preview Card
  const rx = sx + sw + 32;
  const rw = cardW - sw - 96;
  const cardPop = easeOutCubic(clamp((localT - 2.0) / 0.6));

  ctx.save();
  ctx.globalAlpha = 0.25 + cardPop * 0.75;
  drawRoundedRect(ctx, rx, sy + 24, rw, 336, 22);
  ctx.fillStyle = '#172e50';
  ctx.fill();

  ctx.fillStyle = '#fca5a5';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('RINGKASAN PROFIL & RIWAYAT PEMBINAAN', rx + 26, sy + 56);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Yogi Saputra', rx + 26, sy + 92);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Kelas X · Asrama Putra Kamar 01', rx + 26, sy + 118);

  const infoRows = [
    ['Akumulasi Poin Saat Ini', '10 Poin (Kategori Pantauan Ringan)'],
    ['Kasus Sebelumnya', '1 Catatan · Sudah Selesai Dibina'],
    ['Wali Asuh Pembina', 'Terhubung ke Buku Penghubung & BK'],
  ];
  infoRows.forEach(([k, v], i) => {
    const iy = sy + 150 + i * 56;
    drawRoundedRect(ctx, rx + 26, iy, rw - 52, 46, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(k, rx + 40, iy + 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(v, rx + 40, iy + 34);
  });

  ctx.restore();

  if (localT >= 1.2 && localT <= 2.6) {
    const move = easeInOutQuad(clamp((localT - 1.2) / 0.7));
    const px = sx + 220;
    const py = sy + 50 + move * 74;
    drawPointerCursor(ctx, px, py);
  }
}

function drawCaseScene2CategoryReporter(
  ctx: CanvasRenderingContext2D,
  localT: number,
  activeUserLabel: string
) {
  const cardX = 88;
  const cardY = 96;
  const cardW = 1104;
  const cardH = 482;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KLASIFIKASI KASUS & IDENTITAS PELAPOR', cardX + 38, cardY + 40);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 25px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('2. Tentukan Kategori Pelanggaran & Pelapor Otomatis', cardX + 38, cardY + 74);

  // 3 Severity Cards
  const levels = [
    {
      label: 'RINGAN',
      pts: '+5 – 10 Poin',
      desc: 'Terlambat apel, kerapian kamar, lupa piket harian',
      color: '#d97706',
      bg: '#fffbeb',
    },
    {
      label: 'SEDANG',
      pts: '+15 – 25 Poin',
      desc: 'Keluar area tanpa izin, pelanggaran jam malam berulang',
      color: '#ea580c',
      bg: '#fff7ed',
    },
    {
      label: 'BERAT',
      pts: '+30 – 50 Poin',
      desc: 'Konflik fisik, perundungan, atau kasus khusus ke BK & Ortu',
      color: '#dc2626',
      bg: '#fef2f2',
    },
  ];

  const chosenLevel = localT >= 1.5 ? 1 : 0;
  const gap = 22;
  const lw = (cardW - 76 - gap * 2) / 3;

  levels.forEach((lv, i) => {
    const lx = cardX + 38 + i * (lw + gap);
    const ly = cardY + 108;
    const active = i === chosenLevel;
    drawRoundedRect(ctx, lx, ly, lw, 166, 20);
    ctx.fillStyle = active ? lv.bg : '#f8fafc';
    ctx.fill();
    ctx.lineWidth = active ? 2.5 : 1.2;
    ctx.strokeStyle = active ? lv.color : '#e2e8f0';
    ctx.stroke();

    drawRoundedRect(ctx, lx + 20, ly + 20, 88, 26, 8);
    ctx.fillStyle = active ? lv.color : '#cbd5e1';
    ctx.fill();
    ctx.fillStyle = active ? '#ffffff' : '#334155';
    ctx.font = '800 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lv.label, lx + 64, ly + 34);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(lv.pts, lx + 20, ly + 78);

    ctx.fillStyle = '#475569';
    ctx.font = '500 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapTextLines(ctx, lv.desc, lw - 40).forEach((ln, li) => {
      ctx.fillText(ln, lx + 20, ly + 106 + li * 18);
    });
  });

  // Auto-filled Reporter Identity Banner
  const repY = cardY + 308;
  const repP = easeOutCubic(clamp((localT - 1.9) / 0.55));
  ctx.save();
  ctx.globalAlpha = repP;
  ctx.translate(0, (1 - repP) * 14);

  drawRoundedRect(ctx, cardX + 38, repY, cardW - 76, 138, 22);
  ctx.fillStyle = '#eff6ff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2563eb';
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PELAPOR / WALI ASUH PENANGGUNG JAWAB (TERISI OTOMATIS)', cardX + 64, repY + 34);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(activeUserLabel, cardX + 64, repY + 72);

  ctx.fillStyle = '#334155';
  ctx.font = '600 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Nama pelapor dan NIP otomatis mengikuti akun login Anda — mencegah salah pencatatan petugas.',
    cardX + 64,
    repY + 106
  );

  drawRoundedRect(ctx, cardX + cardW - 224, repY + 42, 162, 46, 12);
  ctx.fillStyle = '#059669';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AUTO-FILL AKTIF ✓', cardX + cardW - 143, repY + 66);
  ctx.textAlign = 'left';

  ctx.restore();
}

function drawCaseScene3ChronologyBK(
  ctx: CanvasRenderingContext2D,
  localT: number,
  activeUserLabel: string
) {
  const leftX = 76;
  const topY = 96;
  const leftW = 632;
  const cardH = 482;
  const rightX = leftX + leftW + 28;
  const rightW = 1280 - rightX - 76;

  // Left: Structured Chronology & Constructive Action Form
  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.12)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, leftX, topY, leftW, cardH, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#2563eb';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('DOKUMENTASI KRONOLOGI & PEMBINAAN EDUKATIF', leftX + 28, topY + 34);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Isi Kronologi Kejadian & Tindak Lanjut', leftX + 28, topY + 66);

  // Field 1: Kronologi
  ctx.fillStyle = '#475569';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('URAIAN KRONOLOGI KEJADIAN', leftX + 28, topY + 106);

  drawRoundedRect(ctx, leftX + 28, topY + 118, leftW - 56, 124, 14);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  const chText =
    'Pukul 21:40 WIB siswa belum kembali ke kamar saat apel malam. Setelah dicek oleh Wali Asuh, siswa berada di area lapangan bersama teman tanpa melapor ke petugas piket.';
  const chVisible = chText.slice(0, Math.floor(clamp((localT - 0.3) / 1.8) * chText.length));
  ctx.fillStyle = '#0f172a';
  ctx.font = '500 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapTextLines(ctx, chVisible, leftW - 88).forEach((ln, li) => {
    ctx.fillText(ln, leftX + 44, topY + 144 + li * 21);
  });

  // Field 2: Tindakan Pembinaan
  ctx.fillStyle = '#059669';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('TINDAKAN PEMBINAAN & KESAPAKATAN SISWA', leftX + 28, topY + 266);

  drawRoundedRect(ctx, leftX + 28, topY + 278, leftW - 56, 108, 14);
  ctx.fillStyle = '#f0fdf4';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#86efac';
  ctx.stroke();

  const actText =
    'Diberikan nasihat persuasif oleh ' +
    activeUserLabel +
    ', siswa menandatangani komitmen disiplin jam malam serta dijadwalkan sesi konseling BK.';
  const actVisible = actText.slice(0, Math.floor(clamp((localT - 1.9) / 1.6) * actText.length));
  ctx.fillStyle = '#14532d';
  ctx.font = '600 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapTextLines(ctx, actVisible, leftW - 88).forEach((ln, li) => {
    ctx.fillText(ln, leftX + 44, topY + 304 + li * 21);
  });

  // Escalation Toggle Bar at bottom
  const toggleOn = localT >= 3.2;
  drawRoundedRect(ctx, leftX + 28, topY + 408, leftW - 56, 48, 14);
  ctx.fillStyle = toggleOn ? '#eef2ff' : '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = toggleOn ? '#6366f1' : '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = toggleOn ? '#3730a3' : '#475569';
  ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Teruskan Otomatis ke Layanan Konseling & BK', leftX + 46, topY + 433);

  // Toggle pill switch
  const swX = leftX + leftW - 92;
  const swY = topY + 420;
  drawRoundedRect(ctx, swX, swY, 46, 24, 12);
  ctx.fillStyle = toggleOn ? '#4f46e5' : '#cbd5e1';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(toggleOn ? swX + 34 : swX + 12, swY + 12, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Right: Counseling Escalation Workflow Preview
  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.14)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, rightX, topY, rightW, cardH, 24);
  ctx.fillStyle = '#172e50';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#a5b4fc';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('ALUR PENDAMPINGAN TERINTEGRASI', rightX + 26, topY + 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Sinergi Wali Asuh & BK', rightX + 26, topY + 68);

  const flow = [
    { step: '01', title: 'Laporan Kasus Tercatat', sub: 'Masuk log siswa & poin terbarui', doneAt: 1.0 },
    { step: '02', title: 'Rujukan Konseling BK', sub: 'Guru BK menerima konteks kasus', doneAt: 3.3 },
    { step: '03', title: 'Komunikasi Orang Tua', sub: 'Sinkron ke Jurnal Penghubung', doneAt: 4.1 },
    { step: '04', title: 'Status Kasus Selesai', sub: 'Terarsip dalam rapor pembinaan', doneAt: 4.8 },
  ];

  flow.forEach((fl, i) => {
    const fy = topY + 106 + i * 88;
    const active = localT >= fl.doneAt;
    drawRoundedRect(ctx, rightX + 24, fy, rightW - 48, 72, 16);
    ctx.fillStyle = active ? 'rgba(99, 102, 241, 0.25)' : 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.lineWidth = active ? 1.8 : 1;
    ctx.strokeStyle = active ? '#818cf8' : 'rgba(255, 255, 255, 0.12)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rightX + 52, fy + 36, 15, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#34d399' : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(active ? '✓' : fl.step, rightX + 52, fy + 37);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(fl.title, rightX + 80, fy + 26);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(fl.sub, rightX + 80, fy + 48);
  });
}

function drawCaseScene4RecapPdf(
  ctx: CanvasRenderingContext2D,
  localT: number,
  assets: LoadedAssets,
  activeUserLabel: string
) {
  // Left: Real-time Case Leaderboard & Status Tracker
  const lx = 76;
  const ty = 96;
  const lw = 560;
  const ch = 482;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 31, 61, 0.12)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, lx, ty, lw, ch, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('MONITORING & REKAPITULASI REAL-TIME', lx + 26, ty + 34);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Peringkat & Progres Kasus Asrama', lx + 26, ty + 64);

  const items = [
    {
      name: 'Yogi Saputra',
      caseTitle: 'Kedisiplinan Jam Malam · Sedang',
      status: 'DALAM PEMBINAAN BK',
      pts: '25 Poin',
      color: '#4f46e5',
      bg: '#eef2ff',
      at: 0.5,
    },
    {
      name: 'M. Aqil Abdur Rasyid',
      caseTitle: 'Kerapian Lemari Kamar · Ringan',
      status: 'SELESAI DIBINA',
      pts: '5 Poin',
      color: '#059669',
      bg: '#ecfdf5',
      at: 1.2,
    },
    {
      name: 'Raka Pratama',
      caseTitle: 'Terlambat Apel Pagi · Ringan',
      status: 'SELESAI DIBINA',
      pts: '5 Poin',
      color: '#059669',
      bg: '#ecfdf5',
      at: 1.9,
    },
  ];

  items.forEach((it, idx) => {
    const iy = ty + 96 + idx * 116;
    const p = easeOutCubic(clamp((localT - it.at) / 0.5));
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(0, (1 - p) * 14);
    drawRoundedRect(ctx, lx + 24, iy, lw - 48, 98, 16);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = idx === 0 ? '#a5b4fc' : '#e2e8f0';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(it.name, lx + 42, iy + 28);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(it.caseTitle, lx + 42, iy + 52);

    drawRoundedRect(ctx, lx + 42, iy + 66, 174, 22, 6);
    ctx.fillStyle = it.bg;
    ctx.fill();
    ctx.fillStyle = it.color;
    ctx.font = '800 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(it.status, lx + 52, iy + 78);

    ctx.textAlign = 'right';
    ctx.fillStyle = idx === 0 ? '#dc2626' : '#334155';
    ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(it.pts, lx + lw - 42, iy + 30);
    ctx.textAlign = 'left';
    ctx.restore();
  });

  // Right: Official Case Berita Acara PDF Preview
  const rx = lx + lw + 32;
  const rw = 1280 - rx - 76;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, rx, ty, rw, ch, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  if (assets.logo) {
    ctx.drawImage(assets.logo, rx + 28, ty + 24, 46, 46);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG', rx + rw / 2 + 16, ty + 38);
  ctx.font = '800 14.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('BERITA ACARA LAPORAN KASUS & PEMBINAAN', rx + rw / 2 + 16, ty + 58);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(rx + 28, ty + 78, rw - 56, 2.5);

  // Content summary rows
  const pdfRows = [
    ['Nama Siswa', 'Yogi Saputra (Kelas X · Kamar Putra 01)'],
    ['Kategori / Poin', 'Sedang · Kedisiplinan Jam Malam (+15 Poin)'],
    ['Pelapor / Wali Asuh', `${activeUserLabel} (Otomatis)`],
    ['Tindak Lanjut', 'Pembinaan Persuasif & Rujukan Konseling BK'],
  ];

  pdfRows.forEach(([k, v], i) => {
    const ry = ty + 100 + i * 44;
    drawRoundedRect(ctx, rx + 28, ry, rw - 56, 36, 8);
    ctx.fillStyle = i === 2 ? '#eff6ff' : '#f8fafc';
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(k, rx + 42, ry + 19);
    ctx.fillStyle = i === 2 ? '#1d4ed8' : '#0f172a';
    ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(v, rx + 180, ry + 19);
  });

  // Signature block & Export bar
  const sigY = ty + 292;
  drawRoundedRect(ctx, rx + rw - 246, sigY, 218, 96, 12);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Wali Asuh Pelapor,', rx + rw - 137, sigY + 20);

  const inkP = clamp((localT - 1.4) / 0.8);
  if (inkP > 0) {
    ctx.beginPath();
    ctx.moveTo(rx + rw - 208, sigY + 54);
    ctx.bezierCurveTo(rx + rw - 180, sigY + 32, rx + rw - 140, sigY + 68, rx + rw - 208 + 138 * inkP, sigY + 48);
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(activeUserLabel.slice(0, 24), rx + rw - 137, sigY + 82);
  ctx.textAlign = 'left';

  // Bottom PDF export progress inside right panel
  const expY = ty + 404;
  const expP = easeOutCubic(clamp((localT - 2.3) / 1.4));
  drawRoundedRect(ctx, rx + 28, expY, rw - 56, 56, 14);
  ctx.fillStyle = '#172e50';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    expP >= 0.99 ? 'PDF BERITA ACARA KASUS SIAP CETAK ✓' : 'MENYUSUN PDF LAPORAN KASUS...',
    rx + 46,
    expY + 22
  );
  drawRoundedRect(ctx, rx + 46, expY + 35, rw - 150, 9, 4.5);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fill();
  drawRoundedRect(ctx, rx + 46, expY + 35, Math.max(10, (rw - 150) * expP), 9, 4.5);
  ctx.fillStyle = expP >= 0.99 ? '#34d399' : '#38bdf8';
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${Math.round(expP * 100)}%`, rx + rw - 44, expY + 40);
  ctx.textAlign = 'left';
}

function drawPointerCursor(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(6, 17);
  ctx.lineTo(11, 26);
  ctx.lineTo(15, 24);
  ctx.lineTo(10, 15);
  ctx.lineTo(17, 15);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();
  ctx.restore();
}

// --- Web Audio Gentle Chime Synth ---
function playSceneChord(
  audioCtx: AudioContext,
  dest: AudioNode,
  frequencies: number[]
) {
  const now = audioCtx.currentTime;
  frequencies.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.055);
    gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
    gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.055 + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 1.6);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now + idx * 0.055);
    osc.stop(now + idx * 0.055 + 1.7);
  });
}

export const AppTutorialVideoModal: React.FC<AppTutorialVideoModalProps> = ({
  isOpen,
  onClose,
  initialTrack = 'overview',
  currentUserName,
  totalUsers = 18,
  users = [],
  onOpenCienaProposal,
  onShowToast,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<LoadedAssets>({ logo: null, heroArt: null });
  const rafRef = useRef<number | null>(null);
  const lastFrameTsRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);
  const lastTriggeredSceneRef = useRef<number>(-1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const exportRecorderRef = useRef<MediaRecorder | null>(null);
  const exportCancelledRef = useRef<boolean>(false);

  const [activeTrackId, setActiveTrackId] = useState<TutorialTrackId>(initialTrack);
  const [isDownloadingDoc, setIsDownloadingDoc] = useState<boolean>(false);
  const [isPrintingDoc, setIsPrintingDoc] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [narrationEnabled, setNarrationEnabled] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportDone, setExportDone] = useState<boolean>(false);

  const activeTrack =
    TUTORIAL_TRACKS.find((tr) => tr.id === activeTrackId) || TUTORIAL_TRACKS[0];
  const totalDuration = activeTrack.scenes.length * SCENE_DURATION;
  const activeUserLabel = currentUserName?.trim() || 'Siti Rahmawati, S.Pd';
  const currentSceneIdx = Math.min(
    activeTrack.scenes.length - 1,
    Math.floor(clamp(currentTime, 0, totalDuration - 0.001) / SCENE_DURATION)
  );
  const currentScene = activeTrack.scenes[currentSceneIdx];

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const speakSceneNarration = useCallback(
    (track: TutorialTrack, sceneIndex: number) => {
      if (!narrationEnabled || isExporting) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const targetScene = track.scenes[sceneIndex];
      if (!targetScene) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(targetScene.narration);
        utter.lang = 'id-ID';
        utter.rate = 1.04;
        utter.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
        if (idVoice) utter.voice = idVoice;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore
      }
    },
    [narrationEnabled, isExporting]
  );

  const triggerSceneAudio = useCallback(
    (track: TutorialTrack, sceneIndex: number) => {
      const targetScene = track.scenes[sceneIndex];
      if (!targetScene) return;
      if (soundEnabled && !isExporting) {
        try {
          if (!audioCtxRef.current) {
            const Ctx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (Ctx) audioCtxRef.current = new Ctx();
          }
          if (audioCtxRef.current) {
            if (audioCtxRef.current.state === 'suspended') {
              audioCtxRef.current.resume().catch(() => {});
            }
            playSceneChord(audioCtxRef.current, audioCtxRef.current.destination, targetScene.chord);
          }
        } catch {
          // ignore
        }
      }
      speakSceneNarration(track, sceneIndex);
    },
    [soundEnabled, isExporting, speakSceneNarration]
  );

  const paintCanvas = useCallback(
    (tSec: number, trackOverride?: TutorialTrack) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderTutorialFrame(
        ctx,
        trackOverride || activeTrack,
        tSec,
        assetsRef.current,
        activeUserLabel,
        totalUsers
      );
    },
    [activeTrack, activeUserLabel, totalUsers]
  );

  // Preload branding images
  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    const loadImg = (url: string, key: 'logo' | 'heroArt') => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!mounted) return;
        assetsRef.current[key] = img;
        paintCanvas(timeRef.current);
      };
      img.src = url;
    };
    if (!assetsRef.current.logo) loadImg(LOGO_URL, 'logo');
    if (!assetsRef.current.heroArt) loadImg(HERO_ART_URL, 'heroArt');
    return () => {
      mounted = false;
    };
  }, [isOpen, paintCanvas]);

  // Reset on open/close
  useEffect(() => {
    if (isOpen) {
      setActiveTrackId(initialTrack);
      timeRef.current = 0;
      setCurrentTime(0);
      setIsPlaying(true);
      setExportDone(false);
      lastTriggeredSceneRef.current = -1;
      lastFrameTsRef.current = null;
      const target = TUTORIAL_TRACKS.find((tr) => tr.id === initialTrack) || TUTORIAL_TRACKS[0];
      paintCanvas(0, target);
    } else {
      stopSpeech();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (exportRecorderRef.current && exportRecorderRef.current.state !== 'inactive') {
        exportCancelledRef.current = true;
        exportRecorderRef.current.stop();
      }
      setIsExporting(false);
    }
  }, [isOpen, initialTrack, paintCanvas, stopSpeech]);

  // Handle switching between the 3 illustrated video tracks
  const handleSelectTrack = (trackId: TutorialTrackId) => {
    if (isExporting || trackId === activeTrackId) return;
    stopSpeech();
    const nextTrack = TUTORIAL_TRACKS.find((tr) => tr.id === trackId) || TUTORIAL_TRACKS[0];
    setActiveTrackId(trackId);
    timeRef.current = 0;
    setCurrentTime(0);
    setExportDone(false);
    lastTriggeredSceneRef.current = -1;
    lastFrameTsRef.current = null;
    setIsPlaying(true);
    paintCanvas(0, nextTrack);
  };

  useEffect(() => {
    if (!narrationEnabled || !isPlaying) {
      stopSpeech();
    } else if (isOpen && isPlaying && !isExporting) {
      speakSceneNarration(activeTrack, currentSceneIdx);
    }
  }, [
    narrationEnabled,
    isPlaying,
    isOpen,
    isExporting,
    activeTrack,
    currentSceneIdx,
    stopSpeech,
    speakSceneNarration,
  ]);

  // Playback loop
  useEffect(() => {
    if (!isOpen || isExporting) return;

    if (!isPlaying) {
      paintCanvas(timeRef.current);
      return;
    }

    lastFrameTsRef.current = null;
    const tick = (now: number) => {
      if (lastFrameTsRef.current === null) {
        lastFrameTsRef.current = now;
      }
      const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;

      let nextT = timeRef.current + dt;
      if (nextT >= totalDuration) {
        nextT = totalDuration;
        timeRef.current = nextT;
        setCurrentTime(nextT);
        paintCanvas(nextT);
        setIsPlaying(false);
        return;
      }

      timeRef.current = nextT;
      setCurrentTime(nextT);
      paintCanvas(nextT);

      const sIdx = Math.min(activeTrack.scenes.length - 1, Math.floor(nextT / SCENE_DURATION));
      if (sIdx !== lastTriggeredSceneRef.current) {
        lastTriggeredSceneRef.current = sIdx;
        triggerSceneAudio(activeTrack, sIdx);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isOpen, isPlaying, isExporting, activeTrack, totalDuration, paintCanvas, triggerSceneAudio]);

  const seekTo = useCallback(
    (targetSec: number, autoPlay?: boolean) => {
      if (isExporting) return;
      const clamped = clamp(targetSec, 0, totalDuration);
      timeRef.current = clamped;
      setCurrentTime(clamped);
      paintCanvas(clamped);
      const sIdx = Math.min(activeTrack.scenes.length - 1, Math.floor(clamped / SCENE_DURATION));
      lastTriggeredSceneRef.current = sIdx;
      if (autoPlay !== undefined) {
        setIsPlaying(autoPlay);
      }
      if (autoPlay ?? isPlaying) {
        triggerSceneAudio(activeTrack, sIdx);
      }
    },
    [isExporting, totalDuration, activeTrack, isPlaying, paintCanvas, triggerSceneAudio]
  );

  const handleTogglePlay = () => {
    if (isExporting) return;
    if (!isPlaying && timeRef.current >= totalDuration - 0.05) {
      seekTo(0, true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    if (isExporting) return;
    seekTo(0, true);
  };

  const handleStepScene = (delta: number) => {
    if (isExporting) return;
    const nextIdx = clamp(currentSceneIdx + delta, 0, activeTrack.scenes.length - 1);
    seekTo(nextIdx * SCENE_DURATION, true);
  };

  const handleDownloadVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isExporting) return;

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      onShowToast?.(
        'Browser Tidak Mendukung Rekam',
        'Gunakan Chrome, Edge, atau Safari versi terbaru untuk mengunduh file video HD.',
        'warning'
      );
      return;
    }

    stopSpeech();
    setIsPlaying(false);
    setIsExporting(true);
    setExportDone(false);
    setExportProgress(0);
    exportCancelledRef.current = false;

    const recordingTrack = activeTrack;
    const recDuration = recordingTrack.scenes.length * SCENE_DURATION;

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const selectedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const isMp4 = selectedMime.includes('mp4');

    let exportAudioCtx: AudioContext | null = null;
    try {
      const videoStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      let audioDest: MediaStreamAudioDestinationNode | null = null;
      if (soundEnabled) {
        try {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (Ctx) {
            exportAudioCtx = new Ctx();
            audioDest = exportAudioCtx.createMediaStreamDestination();
            tracks.push(...audioDest.stream.getAudioTracks());
          }
        } catch {
          exportAudioCtx = null;
          audioDest = null;
        }
      }

      const combinedStream = new MediaStream(tracks);
      const recorder = new MediaRecorder(
        combinedStream,
        selectedMime
          ? { mimeType: selectedMime, videoBitsPerSecond: 4_500_000 }
          : { videoBitsPerSecond: 4_500_000 }
      );
      exportRecorderRef.current = recorder;

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        videoStream.getTracks().forEach((tr) => tr.stop());
        if (exportAudioCtx) {
          exportAudioCtx.close().catch(() => {});
        }
        exportRecorderRef.current = null;
        setIsExporting(false);

        if (exportCancelledRef.current) {
          setExportProgress(0);
          return;
        }

        const blob = new Blob(chunks, {
          type: selectedMime || 'video/webm',
        });
        const ext = isMp4 ? 'mp4' : 'webm';
        const fileName = `${recordingTrack.filePrefix}.${ext}`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);

        setExportDone(true);
        setExportProgress(100);
        onShowToast?.(
          'Video Berhasil Diunduh',
          `File ${fileName} (HD 720p) telah disimpan ke perangkat Anda.`,
          'success'
        );
      };

      recorder.start(250);

      const startPerf = performance.now();
      let lastExportScene = -1;

      const renderExportLoop = (now: number) => {
        if (exportCancelledRef.current) {
          if (recorder.state !== 'inactive') recorder.stop();
          return;
        }
        const elapsed = (now - startPerf) / 1000;
        const clampedT = Math.min(elapsed, recDuration);

        timeRef.current = clampedT;
        setCurrentTime(clampedT);
        paintCanvas(clampedT, recordingTrack);
        setExportProgress(Math.min(99, Math.round((clampedT / recDuration) * 100)));

        const sIdx = Math.min(recordingTrack.scenes.length - 1, Math.floor(clampedT / SCENE_DURATION));
        if (sIdx !== lastExportScene && exportAudioCtx && audioDest) {
          lastExportScene = sIdx;
          playSceneChord(exportAudioCtx, audioDest, recordingTrack.scenes[sIdx].chord);
        }

        if (elapsed < recDuration + 0.15) {
          rafRef.current = requestAnimationFrame(renderExportLoop);
        } else {
          if (recorder.state !== 'inactive') recorder.stop();
        }
      };

      rafRef.current = requestAnimationFrame(renderExportLoop);
    } catch {
      if (exportAudioCtx) exportAudioCtx.close().catch(() => {});
      setIsExporting(false);
      onShowToast?.(
        'Gagal Merekam Video',
        'Terjadi kendala saat menyiapkan perekam video di browser Anda.',
        'error'
      );
    }
  };

  const handleCancelExport = () => {
    exportCancelledRef.current = true;
    if (exportRecorderRef.current && exportRecorderRef.current.state !== 'inactive') {
      exportRecorderRef.current.stop();
    }
    setIsExporting(false);
    setExportProgress(0);
  };

  const handleDownloadManualDoc = async () => {
    if (isDownloadingDoc) return;
    setIsDownloadingDoc(true);
    try {
      const fileName = await downloadOfficialManualDoc({ users });
      onShowToast?.(
        'Buku Panduan (.DOC) Diunduh',
        `Naskah dinas ${fileName} berhasil dibuat dan siap dibuka di Microsoft Word / Google Docs.`,
        'success'
      );
    } catch {
      onShowToast?.(
        'Gagal Mengunduh Dokumen',
        'Terjadi kendala saat menyusun file Buku Panduan .DOC.',
        'error'
      );
    } finally {
      setIsDownloadingDoc(false);
    }
  };

  const handlePrintManualDoc = async () => {
    if (isPrintingDoc) return;
    setIsPrintingDoc(true);
    try {
      await printOfficialManualDoc({ users });
    } catch {
      onShowToast?.(
        'Gagal Membuka Cetak',
        'Silakan gunakan tombol Unduh .DOC untuk mencetak melalui Microsoft Word.',
        'warning'
      );
    } finally {
      setIsPrintingDoc(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto overflow-x-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Video Ilustrasi Panduan Penggunaan Aplikasi"
    >
      <div className="min-h-full w-full flex items-start md:items-center justify-center p-2.5 sm:p-5 py-4">
        <div className="w-full max-w-5xl rounded-2xl sm:rounded-3xl bg-[#0e1b33] border border-white/15 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.65)] overflow-hidden text-white my-auto">
          {/* Top Modal Header */}
          <div className="flex items-center justify-between gap-2.5 px-4 sm:px-6 py-3 bg-[#122342] border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-400/30 flex items-center justify-center shrink-0 text-sky-300">
                <Film className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  {activeTrack.label}
                </h2>
                <p className="text-[11px] sm:text-xs font-medium text-blue-200/80 truncate">
                  {currentScene.indexLabel} · {currentScene.title} · HD 1280×720
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadManualDoc}
                disabled={isDownloadingDoc || isExporting}
                title="Unduh Buku Panduan Operasional Lengkap Format Naskah Dinas (.DOC)"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-950/40 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {isDownloadingDoc ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                <span className="hidden md:inline">Unduh Buku Panduan (.DOC)</span>
                <span className="md:hidden">.DOC</span>
              </button>

              <button
                type="button"
                onClick={handlePrintManualDoc}
                disabled={isPrintingDoc || isExporting}
                title="Cetak langsung Buku Panduan Format Naskah Dinas (A4)"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 text-xs font-bold border border-white/15 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Cetak</span>
              </button>

              {onOpenCienaProposal && (
                <button
                  type="button"
                  onClick={onOpenCienaProposal}
                  disabled={isExporting}
                  title="Buka Proposal & Slide Presentasi Lomba Ciena Solutions Challenge (UNESCO)"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Proposal Ciena</span>
                  <span className="md:hidden">Proposal</span>
                </button>
              )}

              {isExporting ? (
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Batalkan ({exportProgress}%)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadVideo}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-900/40 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {exportDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{exportDone ? 'Unduh Lagi' : 'Video HD'}</span>
                  <span className="sm:hidden">Video</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Tutup video ilustrasi"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* 3-Video Playlist Switcher Bar (Umum, Pergantian Shift, Laporan Kasus) */}
          <div className="px-3 sm:px-6 py-2.5 bg-[#0c182e] border-b border-white/10 flex items-center gap-2 overflow-x-auto">
            {TUTORIAL_TRACKS.map((tr) => {
              const isSelected = tr.id === activeTrackId;
              const durationSec = tr.scenes.length * SCENE_DURATION;
              const TrackIcon =
                tr.id === 'shift-handover'
                  ? Clock
                  : tr.id === 'case-report'
                  ? ShieldAlert
                  : LayoutGrid;
              return (
                <button
                  key={tr.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleSelectTrack(tr.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                    isSelected
                      ? 'bg-blue-600 text-white border-sky-400/70 shadow-sm shadow-blue-950/50'
                      : 'bg-white/5 text-blue-100/80 border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <TrackIcon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected
                        ? 'text-sky-200'
                        : tr.id === 'shift-handover'
                        ? 'text-amber-400'
                        : tr.id === 'case-report'
                        ? 'text-rose-400'
                        : 'text-sky-400'
                    }`}
                  />
                  <span>{tr.shortLabel}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      isSelected ? 'text-sky-100' : 'text-slate-400'
                    }`}
                  >
                    {durationSec}d
                  </span>
                </button>
              );
            })}
          </div>

          {/* 16:9 HD Canvas Video Stage */}
          <div className="relative bg-slate-950 aspect-video w-full overflow-hidden">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onClick={handleTogglePlay}
              className="w-full h-full block cursor-pointer select-none"
            />

            {!isPlaying && !isExporting && (
              <button
                type="button"
                onClick={handleTogglePlay}
                className="absolute inset-0 flex items-center justify-center bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer"
                aria-label="Putar video"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-blue-600/95 hover:bg-blue-500 text-white flex items-center justify-center shadow-2xl shadow-blue-950/60 border-2 border-white/40 transition-transform hover:scale-105">
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 ml-1 fill-current" />
                </div>
              </button>
            )}

            {isExporting && (
              <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-slate-950/90 backdrop-blur-md border border-blue-400/40 rounded-2xl px-4 py-2.5 flex items-center gap-3 shadow-xl">
                <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
                <div className="text-left">
                  <p className="text-xs font-extrabold text-white">
                    Merekam {activeTrack.shortLabel}... {exportProgress}%
                  </p>
                  <p className="text-[11px] font-medium text-blue-200/80">
                    Mohon tunggu {Math.max(1, Math.ceil(totalDuration - currentTime))} detik hingga selesai
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Cinema Controls Bar */}
          <div className="px-4 sm:px-6 py-3.5 bg-[#122342] border-t border-white/10 space-y-3">
            {/* Interactive Timeline Scrubber */}
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold font-mono text-blue-200 w-10 shrink-0">
                00:{String(Math.floor(currentTime)).padStart(2, '0')}
              </span>
              <input
                type="range"
                min={0}
                max={totalDuration}
                step={0.05}
                value={currentTime}
                disabled={isExporting}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-white/15 rounded-lg appearance-none cursor-pointer accent-sky-400 disabled:opacity-50"
                aria-label="Timeline video"
              />
              <span className="text-[11px] font-bold font-mono text-blue-200 w-10 text-right shrink-0">
                00:{String(totalDuration).padStart(2, '0')}
              </span>
            </div>

            {/* Transport & Audio Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-900 hover:bg-blue-50 text-xs font-extrabold transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{isPlaying ? 'Jeda' : currentTime >= totalDuration - 0.1 ? 'Putar Ulang' : 'Putar'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestart}
                  disabled={isExporting}
                  title="Ulangi dari awal"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleStepScene(-1)}
                  disabled={isExporting || currentSceneIdx === 0}
                  title="Babak sebelumnya"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 transition-colors disabled:opacity-35 cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleStepScene(1)}
                  disabled={isExporting || currentSceneIdx === activeTrack.scenes.length - 1}
                  title="Babak berikutnya"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 transition-colors disabled:opacity-35 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  disabled={isExporting}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    soundEnabled
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/35'
                      : 'bg-white/10 text-slate-300 border border-white/10'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>Audio</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNarrationEnabled((prev) => !prev)}
                  disabled={isExporting}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    narrationEnabled
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                      : 'bg-white/10 text-slate-300 border border-white/10'
                  }`}
                >
                  {narrationEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  <span>Narasi Suara</span>
                </button>
              </div>
            </div>

            {/* Dynamic Chapter Navigation Grid for the Active Video */}
            <div
              className={`grid gap-1.5 pt-1 ${
                activeTrack.scenes.length === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
              }`}
            >
              {activeTrack.scenes.map((sc, idx) => {
                const isActive = idx === currentSceneIdx;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => seekTo(sc.startSec, true)}
                    className={`text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer disabled:opacity-50 ${
                      isActive
                        ? 'bg-blue-600/35 border-sky-400/70 text-white shadow-sm'
                        : 'bg-white/5 border-white/10 text-blue-100/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="text-[10px] font-extrabold text-sky-300 tracking-wider">
                      {sc.indexLabel}
                    </div>
                    <div className="text-xs font-bold truncate mt-0.5">{sc.shortTitle}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
