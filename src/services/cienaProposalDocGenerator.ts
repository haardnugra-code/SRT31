import { printHtmlCompat, saveBlobCompat } from '../utils/androidBridge';

export interface CienaProposalOptions {
  schoolName?: string;
  schoolAddress?: string;
  presenterName?: string;
  teamMembers?: string;
  city?: string;
}

const DEFAULT_LOGO_PATH = '/assets/aistudio/17525715352913_37e341b6.png';

async function fetchImageAsDataUrl(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    if (!res.ok) return '';
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface CienaSlideItem {
  number: string;
  phase: 'Pembuka' | 'Engage' | 'Investigate' | 'Act — Solusi Inti' | 'Act — Media & APK' | 'Dampak & Penutup';
  title: string;
  headline: string;
  bullets: string[];
  visualProof: string;
  speakerScript: string;
}

export const CIENA_PITCH_SLIDES: CienaSlideItem[] = [
  {
    number: '01',
    phase: 'Pembuka',
    title: 'SAHABAT ASRAMA (Sistem Keasramaan Sekolah Rakyat 31)',
    headline: 'Menjawab Ciena Solutions Challenge (UNESCO) dengan Ekosistem Digital Pengasuhan Inklusif 24 Jam',
    bullets: [
      'Mengubah tantangan nyata pengasuhan asrama siswa keluarga prasejahtera menjadi produk digital berdampak.',
      'Menerapkan penuh 3 Fase Challenge-Based Learning (CBL): Engage, Investigate, dan Act.',
      'Menggabungkan Produk Perangkat Digital (Web PWA, Desktop, Android APK) + Kampanye Literasi Media Video.'
    ],
    visualProof: 'Platform aktif dipakai oleh 18 tenaga pendidik/pengasuh lintas 6 gedung asrama Putra & Putri.',
    speakerScript:
      'Selamat pagi/siang Dewan Juri Ciena Solutions Challenge. Sekolah Rakyat hadir untuk anak-anak dari keluarga paling rentan. Namun di balik misi mulia tersebut, ada tantangan pengasuhan 24 jam di asrama. Hari ini kami mempersembahkan SAHABAT ASRAMA — solusi digital nyata yang lahir langsung dari kerangka Challenge-Based Learning UNESCO.'
  },
  {
    number: '02',
    phase: 'Engage',
    title: 'Fase 1: Engage — Gagasan Besar & Pertanyaan Esensial',
    headline: 'Bagaimana Menjaga 6 Asrama Tetap Aman, Inklusif, dan Manusiawi Selama 24 Jam Nonstop?',
    bullets: [
      'Gagasan Besar (Big Idea): Pengasuhan berasrama berbasis perlindungan anak, kesehatan mental, dan akuntabilitas digital.',
      'Pertanyaan Mendalam (Essential Question): Bagaimana mencegah informasi kesehatan/emosi siswa terputus saat pengasuh berganti shift Pagi–Sore–Malam?',
      'Keterlibatan Multi-Pihak: Kepala Sekolah, Wali Asrama, 14 Wali Asuh, Guru BK, Guru Pengampu, dan Siswa sendiri.'
    ],
    visualProof: 'Login RBAC 18 akun personal dengan identitas pelapor & penandatangan otomatis pada setiap dokumen.',
    speakerScript:
      'Pada fase Engage, kami berangkat dari gagasan besar bahwa setiap anak di Sekolah Rakyat berhak atas pengasuhan yang setara, aman secara psikologis, dan bebas kelalaian. Kami mengajukan pertanyaan mendalam: bagaimana memastikan pergantian 3 shift pengasuh di 6 asrama tetap tersambung tanpa informasi yang tercecer?'
  },
  {
    number: '03',
    phase: 'Investigate',
    title: 'Fase 2: Investigate — Telaah 5 Tantangan Kritis Lapangan',
    headline: 'Audit Masalah Operasional Asrama Sebelum Digitalisasi',
    bullets: [
      'Putus Informasi Antar Shift: Catatan siswa sakit UKS atau izin sering tertinggal di buku tulis meja piket.',
      'Antrean & Titip Absen Ibadah: Absensi manual ratusan siswa saat Subuh dan Maghrib memakan waktu lama.',
      'Deteksi Dini Psikologis Terlambat: Tekanan emosi, konflik sebaya, dan stres adaptasi siswa asrama sulit dipetakan cepat.',
      'Risiko Kehilangan Arsip Kertas & Inkonsistensi Poin: Penilaian pelanggaran berbeda antar gedung asrama.'
    ],
    visualProof: 'Pemetaan alur 3 Shift (07.00–15.00, 15.00–23.00, 23.00–07.00 WIB) & 5 Tingkat Pelanggaran Baku.',
    speakerScript:
      'Melalui investigasi langsung di asrama, kami menemukan bahwa masalah terbesarnya bukan kurangnya kepedulian guru, melainkan terputusnya alur data: buku piket yang tidak terbaca shift berikutnya, antrean absen ibadah yang panjang, serta kerentanan emosional siswa yang baru diketahui setelah muncul masalah.'
  },
  {
    number: '04',
    phase: 'Act — Solusi Inti',
    title: 'Fase 3 (Act): Biometrik Scan Wajah AI & Handover Shift 24 Jam',
    headline: 'Presensi Cepat Semua Kamera HP + Aturan "No Handover, No Leave"',
    bullets: [
      'AI Face Recognition & QR Scanner: Berjalan langsung di browser & APK Android menggunakan kamera depan/belakang HP apa saja.',
      'Handover Shift Digital: Otomatis menarik data siswa sakit UKS, izin keluar aktif, dan prioritas pengawasan sebelum petugas pulang.',
      'Identitas Pelapor Otomatis: Nama, NIP, dan jabatan akun aktif otomatis melekat di Berita Acara Handover & Surat Dinas PDF.'
    ],
    visualProof: 'Modul Scan Absen Wajah & Berita Acara Pergantian Shift PDF berkop Kemensos RI.',
    speakerScript:
      'Pada fase Act, kami membangun solusi konkret. Pertama, Scan Wajah AI yang kompatibel di kamera HP apa pun untuk memotong antrean ibadah dan makan. Kedua, Handover Shift Digital berprinsip No Handover No Leave — petugas tidak mengakhiri dinas sebelum status siswa sakit dan izin diserahkan ke shift berikut dan dicetak ke Berita Acara.'
  },
  {
    number: '05',
    phase: 'Act — Solusi Inti',
    title: 'Fase 3 (Act): Asesmen Psikologi Multi-Variabel & Misi 7 Hari',
    headline: 'Mengubah Tes Psikologi Menjadi Peta Radar Kesejahteraan Mental Siswa',
    bullets: [
      'Portal Mandiri Siswa Tanpa Login Staf: Siswa menjawab instrumen SDQ-25, Resilience-20, dan MMPI-Adaptif dengan antarmuka ramah.',
      'Skoring Otomatis & Analisis Kombinasi Variabel: Menghasilkan Indeks Kesejahteraan 0–100, Predikat A+–D, dan Grafik Radar.',
      'Saran Berbasis 4 Peran + Misi Positif 7 Hari: Rekomendasi spesifik bagi Siswa, Wali Asuh, Guru Pengampu, dan rujukan cepat ke Guru BK.'
    ],
    visualProof: 'Radar Kesejahteraan Interaktif, Kartu Karakter Positif, & Checklist Misi Harian 7 Hari.',
    speakerScript:
      'Inovasi unggulan berikutnya adalah Portal Psikologi Siswa. Tes ini tidak berhenti pada angka, tetapi menyajikan grafik radar multi-variabel, analisis interaksi emosi dengan relasi sebaya, saran aksi khusus bagi siswa maupun wali asuh, serta misi positif 7 hari yang langsung terhubung dengan Guru BK.'
  },
  {
    number: '06',
    phase: 'Act — Media & APK',
    title: 'Fase 3 (Act): Kampanye Literasi Media & Kesiapan APK Android Studio',
    headline: 'Melampaui Aplikasi Web: Hadir sebagai Video Edukasi, Naskah Dinas, & APK Mobile',
    bullets: [
      '3 Video Ilustrasi HD Interaktif Bawaan Aplikasi: Panduan Umum, Pergantian Shift, dan Laporan Kasus lengkap dengan narasi suara Indonesia.',
      'Buku Panduan Operasional Format Naskah Dinas: Siap unduh format .DOC dan cetak resmi sebagai SOP kelembagaan.',
      'Siap Export APK Android Studio (Capacitor) & Desktop (.EXE): Tetap andal offline di HP petugas dengan cadangan hybrid Google Drive JSON.'
    ],
    visualProof: 'Proyek Android Studio (/android + MainActivity + AndroidManifest Kamera) + Generator DOC + 3 Video HD.',
    speakerScript:
      'Sesuai kriteria Ciena Solutions Challenge yang memperbolehkan penggabungan produk digital dan materi media, aplikasi kami juga memuat 3 Video Ilustrasi HD dengan narasi suara, Buku Panduan Naskah Dinas siap cetak, serta telah siap dikompilasi menjadi APK Android Studio agar mudah dipakai pengasuh di lapangan.'
  },
  {
    number: '07',
    phase: 'Dampak & Penutup',
    title: 'Dampak Terukur, SDGs, dan Rencana Keberlanjutan',
    headline: 'Menjawab Mandat UNESCO untuk Pendidikan Berkualitas & Kesehatan Mental Inklusif',
    bullets: [
      'Kontribusi SDGs: SDG 4 (Pendidikan Berkualitas), SDG 3 (Kesehatan Mental & Fisik Siswa), SDG 10 (Kesetaraan Akses Siswa Prasejahtera).',
      'Target Dampak 30 Hari: 100% serah terima shift terdokumentasi PDF, ≥95% absensi digital tertib, dan 0 kasus tertinggal di kertas lepas.',
      'Skalabilitas Nasional: Siap direplikasi ke puluhan unit Sekolah Rakyat Kemensos RI di seluruh Indonesia secara berbiaya rendah.'
    ],
    visualProof: 'Arsitektur tanpa biaya lisensi server mahal: React + Vite + Apps Script + Google Drive JSON.',
    speakerScript:
      'Dengan arsitektur ringan dan cadangan Google Drive JSON, SAHABAT ASRAMA tidak memerlukan server berbiaya mahal sehingga mudah direplikasi di seluruh Sekolah Rakyat Indonesia. Inilah bukti nyata bahwa Challenge-Based Learning mampu melahirkan teknologi yang memanusiakan pengasuhan anak bangsa.'
  },
  {
    number: '08',
    phase: 'Dampak & Penutup',
    title: 'Penutup & Demonstrasi Langsung Aplikasi',
    headline: 'Dari Tantangan Nyata Asrama Menuju Generasi Emas Indonesia 2045',
    bullets: [
      'Engage: Kepedulian pada hak pengasuhan & kesehatan mental siswa berasrama.',
      'Investigate: Pemetaan masalah 3 shift, kedisiplinan, & psikologi di 6 asrama.',
      'Act: Produk nyata lintas Web, Desktop, & APK Android lengkap dengan media panduan.',
      'Mari wujudkan asrama Sekolah Rakyat yang lebih aman, peduli, dan berbasis data.'
    ],
    visualProof: 'Siap Demo Langsung: Login -> Scan Wajah -> Handover Shift -> Radar Psikologi -> Unduh Surat/Proposal.',
    speakerScript:
      'Terima kasih atas perhatian Dewan Juri. Kini kami siap mendemonstrasikan langsung bagaimana SAHABAT ASRAMA bekerja dari ponsel maupun laptop pengasuh. Kami terbuka untuk pertanyaan dan masukan.'
  }
];

export const CIENA_JURY_QA: Array<{ q: string; a: string }> = [
  {
    q: 'Mengapa aplikasi ini relevan untuk Ciena Solutions Challenge dari UNESCO?',
    a: 'Poster challenge menuntut penerapan metode Challenge-Based Learning (Engage, Investigate, Act) untuk merancang produk digital atau media yang menjawab masalah nyata komunitas. Sekolah Rakyat merupakan komunitas pendidikan berasrama bagi anak keluarga prasejahtera; aplikasi kami langsung memecahkan masalah putus informasi antar shift, deteksi dini kesehatan mental siswa, dan tata kelola pengasuhan non-kekerasan.'
  },
  {
    q: 'Apa keunggulan inovasi aplikasi ini dibanding sistem absensi sekolah biasa?',
    a: 'Bukan sekadar absen: aplikasi ini menyatukan 3 hal krusial asrama—(1) Biometrik Scan Wajah AI yang kompatibel di semua kamera HP, (2) Sistem Handover 3 Shift 24 jam ("No Handover, No Leave") terhubung dengan klinik UKS dan izin pulang, serta (3) Asesmen Psikologi Multi-Variabel yang menghasilkan Grafik Radar, saran berbasis 4 peran, dan Misi Positif 7 Hari.'
  },
  {
    q: 'Bagaimana solusi jika koneksi internet di asrama lambat atau petugas ganti HP?',
    a: 'Aplikasi berjalan sebagai PWA, Desktop App, dan Android Studio APK dengan penyimpanan lokal instan. Seluruh database juga dapat dicadangkan kapan saja dalam 1 file JSON ke Google Drive sekolah dan disinkronkan ke Google Sheets, tanpa biaya sewa server bulanan yang mahal.'
  },
  {
    q: 'Bagaimana kesiapan adopsi agar guru atau pengasuh senior tidak gagap teknologi?',
    a: 'Di dalam aplikasi sudah tertanam 3 Video Ilustrasi Panduan HD bersuara bahasa Indonesia (Panduan Umum, Pergantian Shift, dan Laporan Kasus) serta Buku Panduan Naskah Dinas siap cetak/unduh (.DOC) dengan jadwal adopsi bertahap 30 hari.'
  }
];

export function buildCienaProposalHtml(
  options: CienaProposalOptions = {},
  embeddedLogoDataUrl = ''
): string {
  const schoolName = options.schoolName || 'SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG';
  const schoolAddress =
    options.schoolAddress || 'Jl. Komp. Sosial Km. 5 Sukabangun, Kota Palembang, Sumatera Selatan';
  const presenterName = options.presenterName || 'Tim Inovasi Sekolah Rakyat Terintegrasi 31 Palembang';
  const teamMembers =
    options.teamMembers || 'Wali Asuh, Guru BK, Pengelola Asrama, & Peserta Didik Sekolah Rakyat 31';
  const city = options.city || 'Palembang';

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const logoCell = embeddedLogoDataUrl
    ? `<img src="${embeddedLogoDataUrl}" width="78" height="78" alt="Logo Sekolah Rakyat" style="width:78px;height:78px;object-fit:contain;" />`
    : `<div style="width:72px;height:72px;border:1.5pt solid #172e50;text-align:center;line-height:72px;font-weight:bold;color:#172e50;">SR 31</div>`;

  const slidesRowsHtml = CIENA_PITCH_SLIDES.map(
    (s) => `
    <tr>
      <td style="text-align:center;font-weight:bold;">Slide ${escapeHtml(s.number)}<br/><span style="font-size:8.5pt;color:#1e40af;">(${escapeHtml(s.phase)})</span></td>
      <td><strong>${escapeHtml(s.title)}</strong><br/><span style="font-size:9pt;color:#334155;">${escapeHtml(s.headline)}</span></td>
      <td>${escapeHtml(s.speakerScript)}</td>
    </tr>`
  ).join('');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40"
      lang="id">
<head>
  <meta charset="utf-8" />
  <title>Proposal Lomba Ciena Solutions Challenge (UNESCO) - ${escapeHtml(schoolName)}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 21cm 29.7cm;
      margin: 2.3cm 2.2cm 2.3cm 2.5cm;
    }
    div.Section1 { page: Section1; }
    body {
      font-family: "Bookman Old Style", "Times New Roman", Georgia, serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #0f172a;
      margin: 0;
      padding: 0;
    }
    .cover-box {
      border: 2pt solid #172e50;
      padding: 24pt 22pt;
      text-align: center;
      margin-bottom: 16pt;
    }
    .kicker {
      font-size: 10pt;
      font-weight: bold;
      letter-spacing: 0.8pt;
      text-transform: uppercase;
      color: #1e3a8a;
      margin: 0 0 8pt 0;
    }
    .main-title {
      font-size: 16pt;
      font-weight: bold;
      text-transform: uppercase;
      color: #0f172a;
      margin: 8pt 0 10pt 0;
      line-height: 1.3;
    }
    .sub-title-cover {
      font-size: 11.5pt;
      color: #1e293b;
      margin: 0 0 18pt 0;
      line-height: 1.45;
    }
    h2.bab {
      font-size: 12.5pt;
      font-weight: bold;
      text-transform: uppercase;
      color: #172e50;
      border-bottom: 1.5pt solid #172e50;
      padding-bottom: 4pt;
      margin: 18pt 0 10pt 0;
      page-break-after: avoid;
    }
    h3.sub {
      font-size: 11pt;
      font-weight: bold;
      color: #1e3a8a;
      margin: 12pt 0 5pt 0;
      page-break-after: avoid;
    }
    p {
      text-align: justify;
      margin: 0 0 8pt 0;
    }
    ul, ol {
      margin: 4pt 0 10pt 0;
      padding-left: 20pt;
    }
    li {
      text-align: justify;
      margin-bottom: 4pt;
    }
    .callout {
      border: 1pt solid #1e3a8a;
      background-color: #eff6ff;
      padding: 10pt 12pt;
      margin: 10pt 0 12pt 0;
      font-size: 10pt;
    }
    table.grid {
      width: 100%;
      border-collapse: collapse;
      margin: 8pt 0 14pt 0;
      font-size: 9.5pt;
    }
    table.grid th {
      background-color: #172e50;
      color: #ffffff;
      font-weight: bold;
      text-align: center;
      border: 0.75pt solid #334155;
      padding: 6pt;
    }
    table.grid td {
      border: 0.75pt solid #64748b;
      padding: 6pt;
      vertical-align: top;
    }
    .page-break {
      page-break-before: always;
    }
  </style>
</head>
<body>
<div class="Section1">

  <!-- HALAMAN SAMPUL PROPOSAL LOMBA -->
  <div class="cover-box">
    <p class="kicker" style="text-align:center;">PROPOSAL LOMBA PRESENTASI — CIENA SOLUTIONS CHALLENGE (UNESCO INDONESIA)</p>
    <div style="margin:14pt auto;">${logoCell}</div>
    <p class="main-title" style="text-align:center;">
      SAHABAT ASRAMA (SISTEM KEASRAMAAN TERPADU)<br/>
      EKOSISTEM DIGITAL PENGASUHAN INKLUSIF, DETEKSI DINI PSIKOLOGIS, DAN TATA KELOLA ASRAMA 24 JAM
    </p>
    <p class="sub-title-cover" style="text-align:center;">
      Implementasi Nyata Metode <em>Challenge-Based Learning (Engage, Investigate, Act)</em> pada Lingkungan Pendidikan Berasrama ${escapeHtml(schoolName)}
    </p>

    <table style="width:100%;border-collapse:collapse;margin-top:16pt;font-size:10pt;text-align:left;">
      <tr>
        <td style="width:32%;padding:4pt 6pt;font-weight:bold;">Tim Pengusul</td>
        <td style="padding:4pt 6pt;">: ${escapeHtml(presenterName)}</td>
      </tr>
      <tr>
        <td style="padding:4pt 6pt;font-weight:bold;">Kolaborator Lapangan</td>
        <td style="padding:4pt 6pt;">: ${escapeHtml(teamMembers)}</td>
      </tr>
      <tr>
        <td style="padding:4pt 6pt;font-weight:bold;">Unit Pelaksana</td>
        <td style="padding:4pt 6pt;">: ${escapeHtml(schoolName)} — Kementerian Sosial RI</td>
      </tr>
      <tr>
        <td style="padding:4pt 6pt;font-weight:bold;">Alamat Lembaga</td>
        <td style="padding:4pt 6pt;">: ${escapeHtml(schoolAddress)}</td>
      </tr>
      <tr>
        <td style="padding:4pt 6pt;font-weight:bold;">Kerangka Lomba</td>
        <td style="padding:4pt 6pt;">: Ciena Solutions Challenge — <em>Engage · Investigate · Act</em> (Produk Digital &amp; Media Edukasi)</td>
      </tr>
      <tr>
        <td style="padding:4pt 6pt;font-weight:bold;">Tanggal Penyusunan</td>
        <td style="padding:4pt 6pt;">: ${escapeHtml(city)}, ${escapeHtml(todayFormatted)}</td>
      </tr>
    </table>
  </div>

  <div class="callout">
    <strong>RINGKASAN EKSEKUTIF — MENGAPA APLIKASI INI MENJAWAB PERTANYAAN CIENA SOLUTIONS CHALLENGE?</strong><br/>
    Poster resmi <em>Ciena Solutions Challenge</em> (UNESCO Indonesia) menantang tim untuk menggunakan metode <strong>Challenge-Based Learning (Engage, Investigate, Act)</strong> dalam merancang solusi nyata—baik berupa <em>produk perangkat digital, kampanye/materi media, maupun tata ruang lingkungan</em>. Aplikasi <strong>SAHABAT ASRAMA</strong> menjawab tantangan tersebut secara paripurna karena bukan sekadar konsep di atas kertas, melainkan <strong>produk perangkat digital yang sudah berfungsi penuh</strong> (Web PWA, Desktop, serta Proyek Siap Export APK Android Studio) <strong>sekaligus dilengkapi materi media kampanye literasi pengasuh</strong> (3 Video Ilustrasi HD bersuara + Buku Panduan Naskah Dinas) untuk melindungi kesehatan fisik, psikologis, dan pendidikan anak berasrama dari keluarga prasejahtera.
  </div>

  <h2 class="bab">BAB I. KESESUAIAN DENGAN KERANGKA CHALLENGE-BASED LEARNING (CBL)</h2>

  <table class="grid">
    <thead>
      <tr>
        <th style="width:20%;">Fase CBL UNESCO</th>
        <th style="width:36%;">Pertanyaan &amp; Langkah Challenge</th>
        <th style="width:44%;">Bukti Implementasi pada Aplikasi SAHABAT ASRAMA</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>FASE 1:<br/>ENGAGE</strong><br/><em>(Gagasan Besar &amp; Pertanyaan Mendalam)</em></td>
        <td>Mengeksplorasi gagasan besar dan mengajukan pertanyaan esensial yang menyentuh kehidupan nyata komunitas sekolah.</td>
        <td>
          <strong>Gagasan Besar:</strong> Pengasuhan berasrama yang aman, manusiawi, inklusif, dan bebas kelalaian.<br/>
          <strong>Pertanyaan Mendalam:</strong> <em>"Bagaimana menjaga keselamatan fisik, kesehatan mental, dan kedisiplinan karakter ratusan siswa di 6 gedung asrama selama 24 jam penuh tanpa putus informasi antar pergantian shift?"</em>
        </td>
      </tr>
      <tr>
        <td><strong>FASE 2:<br/>INVESTIGATE</strong><br/><em>(Menelaah Tantangan Nyata)</em></td>
        <td>Mengidentifikasi akar masalah operasional, kesenjangan akses, dan kebutuhan pemangku kepentingan di lapangan.</td>
        <td>
          Pemetaan 5 tantangan kritis di Sekolah Rakyat: (1) terputusnya catatan siswa sakit/izin saat ganti Shift Pagi–Sore–Malam, (2) antrean panjang &amp; titip absen saat ibadah, (3) lambatnya deteksi stres/masalah sebaya siswa, (4) tercecernya arsip kasus &amp; surat kertas, (5) belum seragamnya pembinaan 18 petugas di 6 asrama.
        </td>
      </tr>
      <tr>
        <td><strong>FASE 3:<br/>ACT</strong><br/><em>(Menciptakan Solusi Digital &amp; Media)</em></td>
        <td>Merancang produk perangkat digital, materi media, dan tindakan terukur yang langsung dapat diterapkan dan dievaluasi dampaknya.</td>
        <td>
          Pembangunan ekosistem <strong>Web + Desktop + Android Studio APK</strong> berisi Scan Wajah AI, Handover Shift 24 Jam, Portal Psikologi Radar Multi-Variabel + Misi Positif 7 Hari, Generator Naskah Dinas PDF, 3 Video Ilustrasi HD, dan Backup Google Drive JSON.
        </td>
      </tr>
    </tbody>
  </table>

  <div class="page-break"></div>

  <h2 class="bab">BAB II. FASE INVESTIGATE — ANALISIS MENDALAM TANTANGAN DI ASRAMA</h2>
  <p>
    Sebagai sekolah berasrama di bawah binaan Kementerian Sosial RI, ${escapeHtml(schoolName)} mendampingi peserta didik dari keluarga prasejahtera yang tinggal jauh dari orang tua. Berdasarkan investigasi lapangan bersama 18 petugas (Kepala Sekolah, Wali Asrama, 14 Wali Asuh, Guru BK, dan Guru Pengampu), ditemukan kesenjangan yang menjadi dasar perancangan fitur aplikasi:
  </p>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:6%;">No</th>
        <th style="width:28%;">Tantangan Nyata Lapangan</th>
        <th style="width:32%;">Dampak Jika Tidak Ditangani</th>
        <th style="width:34%;">Solusi Terukur di Dalam Aplikasi</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="text-align:center;">1</td>
        <td><strong>Diskontinuitas Pergantian 3 Shift (24 Jam)</strong></td>
        <td>Siswa yang dirawat di UKS atau sedang izin keluar rumah berisiko luput dari pantauan petugas shift berikutnya.</td>
        <td><strong>Modul Handover Shift ("No Handover, No Leave")</strong> yang menarik otomatis data UKS, izin aktif, &amp; prioritas kasus ke Berita Acara PDF.</td>
      </tr>
      <tr>
        <td style="text-align:center;">2</td>
        <td><strong>Antrean Padat &amp; Rawannya Titip Absen Ibadah/Makan</strong></td>
        <td>Waktu efektif pembinaan karakter tersita untuk pemanggilan nama manual di 6 asrama.</td>
        <td><strong>Biometrik Scan Wajah AI &amp; QR</strong> yang mendukung seluruh kamera depan/belakang HP petugas beserta fallback offline cepat.</td>
      </tr>
      <tr>
        <td style="text-align:center;">3</td>
        <td><strong>Keterlambatan Deteksi Masalah Kesehatan Mental &amp; Sosial</strong></td>
        <td>Siswa yang mengalami kecemasan, kerinduan keluarga, atau konflik teman sebaya baru terdeteksi setelah melanggar aturan.</td>
        <td><strong>Portal Asesmen Psikologi Siswa</strong> (SDQ-25, Resilience-20, MMPI-Adaptif) lengkap dengan Indeks 0–100, Grafik Radar, Saran 4 Peran, dan Misi 7 Hari.</td>
      </tr>
      <tr>
        <td style="text-align:center;">4</td>
        <td><strong>Subjektivitas Laporan Kasus &amp; Lambatnya Surat Dinas</strong></td>
        <td>Standar poin pelanggaran berbeda antar gedung asrama dan pengetikan surat memakan waktu berjam-jam.</td>
        <td><strong>5 Tingkat Pelanggaran Baku</strong> + Identitas otomatis akun login (RBAC 18 akun) + <strong>Generator Surat Resmi PDF</strong> sekali klik.</td>
      </tr>
      <tr>
        <td style="text-align:center;">5</td>
        <td><strong>Kesenjangan Literasi Digital &amp; Keamanan Basis Data</strong></td>
        <td>Pengasuh baru kesulitan memahami SOP dan data lokal berisiko hilang saat pergantian perangkat.</td>
        <td><strong>3 Video Ilustrasi HD + Buku Panduan Naskah Dinas (.DOC)</strong> serta <strong>Backup Google Drive JSON &amp; Google Sheets</strong>.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="bab">BAB III. FASE ACT — INOVASI PRODUK PERANGKAT DIGITAL &amp; MEDIA EDUKASI</h2>
  <p>
    Kriteria Ciena Solutions Challenge menegaskan bahwa peserta dapat merancang produk/perangkat, materi media, atau lingkungan dengan memanfaatkan perangkat digital. Tim mengembangkan keempat pilar inovasi berikut secara terpadu:
  </p>
  <ol>
    <li><strong>Produk Perangkat Digital Multi-Platform (Web PWA, Desktop Electron, &amp; Android Studio APK)</strong>: Aplikasi berjalan fleksibel di ponsel Wali Asuh saat patroli asrama, komputer ruang piket, maupun sebagai paket APK Android mandiri (<em>package ID: id.go.kemensos.sekolahrakyat.sr31</em>) dengan dukungan tombol kembali native dan izin kamera terintegrasi.</li>
    <li><strong>Kecerdasan Buatan Lokal untuk Absensi &amp; Profil Kesejahteraan Mental</strong>: Pemrosesan pengenalan wajah (<code>face-api</code>) dan skoring psikometri multi-variabel berjalan cepat tanpa membebani kuota internet asrama, sekaligus memetakan interaksi antar-dimensi psikologis siswa.</li>
    <li><strong>Tata Kelola Akuntabilitas RBAC (18 Akun Petugas)</strong>: Panel Admin dan Direktori Manajemen Profil terlindungi khusus bagi Administrator Utama, sementara setiap Wali Asuh dan Guru masuk menggunakan akun masing-masing sehingga nama pelapor kasus, penyerah shift, dan penandatangan surat terekam sah secara otomatis.</li>
    <li><strong>Kampanye &amp; Media Pembelajaran Internal</strong>: Tersedia fitur Video Ilustrasi Interaktif bersuara narasi bahasa Indonesia untuk pelatihan cepat petugas pergantian shift dan laporan kasus, didampingi Buku Panduan SOP berformat Naskah Dinas Kemensos RI.</li>
  </ol>

  <h2 class="bab">BAB IV. DAMPAK SOSIAL, KETERKAITAN SDGs, DAN KEBERLANJUTAN</h2>
  <ul>
    <li><strong>SDG 4 (Pendidikan Berkualitas &amp; Inklusif)</strong>: Menjamin siswa berasrama dari keluarga rentan memperoleh pendampingan belajar, kedisiplinan positif, dan lingkungan tumbuh kembang yang tertib.</li>
    <li><strong>SDG 3 (Kehidupan Sehat &amp; Sejahtera)</strong>: Mengintegrasikan rekam medis UKS, pemantauan kesehatan siswi, dan skrining kesehatan mental psikologis secara berkala.</li>
    <li><strong>SDG 10 (Berkurangnya Kesenjangan)</strong>: Menghadirkan teknologi tata kelola sekolah modern bertaraf tinggi ke lingkungan Sekolah Rakyat tanpa bergantung pada anggaran infrastruktur server mahal.</li>
    <li><strong>Indikator Keberhasilan (KPI 30 Hari Implementasi)</strong>: 100% akun petugas aktif dengan kata sandi pribadi; minimal 95% presensi ibadah tercatat digital; 100% pergantian 3 shift memiliki Berita Acara PDF; 0 laporan kasus tercecer; dan 100% database tercadangkan ke Google Drive JSON setiap hari.</li>
  </ul>

  <div class="page-break"></div>

  <h2 class="bab">BAB V. NASKAH PRESENTASI LOMBA (PITCH DECK 8 SLIDE)</h2>
  <p>
    Berikut susunan naskah presentasi berdurasi 5–7 menit yang siap dibawakan di hadapan Dewan Juri <em>Ciena Solutions Challenge</em>:
  </p>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:16%;">Slide &amp; Fase</th>
        <th style="width:32%;">Judul &amp; Pesan Kunci</th>
        <th style="width:52%;">Naskah Bicara Presenter (Talking Points)</th>
      </tr>
    </thead>
    <tbody>
      ${slidesRowsHtml}
    </tbody>
  </table>

</div>
</body>
</html>`;
}

export async function downloadCienaProposalDoc(
  options: CienaProposalOptions = {}
): Promise<string> {
  const logoDataUrl = await fetchImageAsDataUrl(DEFAULT_LOGO_PATH);
  const html = buildCienaProposalHtml(options, logoDataUrl);
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const fileName = 'Proposal_Lomba_Ciena_Solutions_Challenge_SR31.doc';
  await saveBlobCompat(blob, fileName);
  return fileName;
}

export async function printCienaProposalDoc(
  options: CienaProposalOptions = {}
): Promise<void> {
  const logoDataUrl = await fetchImageAsDataUrl(DEFAULT_LOGO_PATH);
  const html = buildCienaProposalHtml(options, logoDataUrl);

  if (printHtmlCompat(html, 'Proposal Lomba Ciena Solutions Challenge SR31')) {
    return;
  }

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 1500);
    }
  }, 350);
}
