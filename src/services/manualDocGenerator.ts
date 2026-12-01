import { UserAccount } from '../types';

export interface OfficialManualDocOptions {
  users?: UserAccount[];
  schoolName?: string;
  schoolAddress?: string;
  headmasterName?: string;
  headmasterNip?: string;
  wardenName?: string;
  wardenNip?: string;
  adminName?: string;
  adminNip?: string;
  academicYear?: string;
  documentNumber?: string;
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

export function buildOfficialManualHtml(
  options: OfficialManualDocOptions = {},
  embeddedLogoDataUrl = ''
): string {
  const schoolName = options.schoolName || 'SEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG';
  const schoolAddress =
    options.schoolAddress || 'Jl. Komp. Sosial Km. 5 Sukabangun, Kota Palembang, Sumatera Selatan';
  const headmasterName = options.headmasterName || 'YUNI ARSI, S.Pd';
  const headmasterNip = options.headmasterNip || '197206051999032002';
  const wardenName = options.wardenName || 'HISNUL HASHIN, SE';
  const wardenNip = options.wardenNip || '197406262025211027';
  const adminName = options.adminName || 'M ARDIAN NUGRAHA';
  const adminNip = options.adminNip || '199202042026221001';
  const academicYear = options.academicYear || '2025/2026';
  const docNumber = options.documentNumber || '001/PED-ASR/SRT-31/PLG/2026';

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const activeUsers = (options.users || []).filter((u) => u.isActive);

  const fallbackUsers: Array<{
    id: string;
    username: string;
    fullName: string;
    nip: string;
    jobTitle: string;
    assignedDorm: string;
  }> = [
    { id: 'USR-01', username: 'yuni.arsi', fullName: 'YUNI ARSI, S.Pd', nip: '197206051999032002', jobTitle: 'Kepala Sekolah', assignedDorm: 'Semua Asrama' },
    { id: 'USR-02', username: 'hisnul.hashin', fullName: 'HISNUL HASHIN, SE', nip: '197406262025211027', jobTitle: 'Wali Asrama Mandiri', assignedDorm: 'Semua Asrama' },
    { id: 'USR-03', username: 'ardian.nugraha', fullName: 'M ARDIAN NUGRAHA', nip: '199202042026221001', jobTitle: 'Wali Asuh (Super Admin)', assignedDorm: 'Asrama Dewantara' },
    { id: 'USR-04', username: 'ulpa.jayanti', fullName: 'ULPA JAYANTI', nip: '199412032026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Cut Nyak Dien' },
    { id: 'USR-05', username: 'muhamad.isroni', fullName: 'Muhamad Isroni', nip: '199311082026221001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Pattimura' },
    { id: 'USR-06', username: 'jepri.julianto', fullName: 'Jepri Julianto', nip: '200007292026221001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Teuku Umar' },
    { id: 'USR-07', username: 'yuniarti.anggraini', fullName: 'Yuniarti Anggraini', nip: '199106092026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama RA Kartini' },
    { id: 'USR-08', username: 'sri.agustina', fullName: 'SRI AGUSTINA', nip: '199808262026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Dewi Sartika' },
    { id: 'USR-09', username: 'yogi.antoni', fullName: 'Yogi Antoni', nip: '199208202026221002', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Dewantara' },
    { id: 'USR-10', username: 'oktra.suhri', fullName: 'Oktra Suhri', nip: '199210172026221001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Pattimura' },
    { id: 'USR-11', username: 'muhammad.irfan', fullName: 'Muhammad Irfan', nip: '199801202026221001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Teuku Umar' },
    { id: 'USR-12', username: 'angginta.ginting', fullName: 'Angginta Christia Ginting', nip: '198611172026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Cut Nyak Dien' },
    { id: 'USR-13', username: 'umi.kulsum', fullName: 'Umi Kulsum', nip: '199305112026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama RA Kartini' },
    { id: 'USR-14', username: 'denok.permatasari', fullName: 'Denok Permatasari Heri', nip: '199707202026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Dewi Sartika' },
    { id: 'USR-15', username: 'vivin.oktasari', fullName: 'Vivin Dian Oktasari', nip: '199706162026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama Cut Nyak Dien' },
    { id: 'USR-16', username: 'nurul.huda', fullName: 'Nurul Huda', nip: '198903202026222001', jobTitle: 'Wali Asuh', assignedDorm: 'Asrama RA Kartini' },
    { id: 'USR-17', username: 'guru.bk', fullName: 'Koordinator Guru BK', nip: '199001012026221017', jobTitle: 'Guru Bimbingan & Konseling', assignedDorm: 'Semua Asrama' },
    { id: 'USR-18', username: 'guru.pengampu', fullName: 'Koordinator Guru Pengampu', nip: '199001012026221018', jobTitle: 'Guru Pengampu Kelas', assignedDorm: 'Semua Asrama' },
  ];

  const userList =
    activeUsers.length > 0
      ? activeUsers.map((u) => ({
          id: u.id,
          username: u.username,
          fullName: u.fullName,
          nip: u.nip || '-',
          jobTitle:
            u.username.toLowerCase() === 'ardian.nugraha'
              ? `${u.jobTitle} (Super Admin)`
              : u.jobTitle,
          assignedDorm: u.assignedDorm || 'Semua Asrama',
        }))
      : fallbackUsers;

  const userRowsHtml = userList
    .map(
      (u, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td style="text-align:center;font-family:Consolas,monospace;">${escapeHtml(u.username)}</td>
        <td><strong>${escapeHtml(u.fullName)}</strong><br/><span style="font-size:9pt;color:#475569;">NIP. ${escapeHtml(u.nip)}</span></td>
        <td>${escapeHtml(u.jobTitle)}</td>
        <td>${escapeHtml(u.assignedDorm)}</td>
      </tr>`
    )
    .join('');

  const logoCell = embeddedLogoDataUrl
    ? `<img src="${embeddedLogoDataUrl}" width="74" height="74" alt="Logo Sekolah Rakyat" style="width:74px;height:74px;object-fit:contain;" />`
    : `<div style="width:68px;height:68px;border:1.5pt solid #172e50;text-align:center;line-height:68px;font-weight:bold;font-size:10pt;color:#172e50;">SR 31</div>`;

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40"
      lang="id">
<head>
  <meta charset="utf-8" />
  <title>Buku Panduan Operasional Naskah Dinas - ${escapeHtml(schoolName)}</title>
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
      margin: 2.5cm 2.2cm 2.5cm 2.8cm;
      mso-header-margin: 1.2cm;
      mso-footer-margin: 1.2cm;
    }
    div.Section1 { page: Section1; }
    body {
      font-family: "Bookman Old Style", "Times New Roman", Arial, serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #0f172a;
      margin: 0;
      padding: 0;
    }
    .kop-table {
      width: 100%;
      border-collapse: collapse;
      border-bottom: 3pt double #0f172a;
      margin-bottom: 14pt;
    }
    .kop-table td {
      border: none;
      padding: 2pt 4pt 8pt 4pt;
      vertical-align: middle;
    }
    .kop-kementerian {
      font-size: 12pt;
      font-weight: bold;
      letter-spacing: 0.4pt;
      text-transform: uppercase;
      margin: 0;
    }
    .kop-unit {
      font-size: 10.5pt;
      font-weight: bold;
      text-transform: uppercase;
      margin: 2pt 0 0 0;
    }
    .kop-sekolah {
      font-size: 13.5pt;
      font-weight: bold;
      text-transform: uppercase;
      margin: 2pt 0 0 0;
      color: #0f172a;
    }
    .kop-alamat {
      font-size: 9.5pt;
      font-style: italic;
      margin: 3pt 0 0 0;
      color: #334155;
    }
    .doc-title-box {
      text-align: center;
      margin: 18pt 0 14pt 0;
    }
    .doc-title {
      font-size: 13.5pt;
      font-weight: bold;
      text-transform: uppercase;
      margin: 0 0 4pt 0;
    }
    .doc-subtitle {
      font-size: 11.5pt;
      font-weight: bold;
      text-transform: uppercase;
      margin: 0 0 8pt 0;
    }
    .doc-number {
      font-size: 10.5pt;
      font-weight: bold;
      margin: 0;
    }
    h2.bab-title {
      font-size: 12pt;
      font-weight: bold;
      text-align: center;
      text-transform: uppercase;
      margin: 18pt 0 10pt 0;
      page-break-after: avoid;
    }
    h3.sub-title {
      font-size: 11pt;
      font-weight: bold;
      margin: 12pt 0 4pt 0;
      page-break-after: avoid;
    }
    p {
      text-align: justify;
      margin: 0 0 8pt 0;
    }
    ol, ul {
      margin: 4pt 0 10pt 0;
      padding-left: 20pt;
    }
    li {
      text-align: justify;
      margin-bottom: 4pt;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 8pt 0 12pt 0;
      font-size: 9.5pt;
    }
    table.data-table th {
      background-color: #172e50;
      color: #ffffff;
      font-weight: bold;
      text-align: center;
      border: 0.75pt solid #334155;
      padding: 6pt 5pt;
    }
    table.data-table td {
      border: 0.75pt solid #64748b;
      padding: 5pt 6pt;
      vertical-align: top;
    }
    table.sign-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 14pt;
      font-size: 10pt;
      page-break-inside: avoid;
    }
    table.sign-table td {
      border: none;
      width: 33.33%;
      text-align: center;
      vertical-align: top;
      padding: 4pt 6pt;
    }
    .callout-box {
      border: 1pt solid #1e3a8a;
      background-color: #eff6ff;
      padding: 9pt 12pt;
      margin: 10pt 0 12pt 0;
      font-size: 10pt;
    }
    .page-break {
      page-break-before: always;
    }
  </style>
</head>
<body>
<div class="Section1">

  <!-- KOP NASKAH DINAS RESMI -->
  <table class="kop-table">
    <tr>
      <td style="width:84px;text-align:center;">${logoCell}</td>
      <td style="text-align:center;">
        <p class="kop-kementerian" style="text-align:center;">KEMENTERIAN SOSIAL REPUBLIK INDONESIA</p>
        <p class="kop-unit" style="text-align:center;">PUSAT PENDIDIKAN, PELATIHAN, DAN PENGEMBANGAN PROFESI</p>
        <p class="kop-sekolah" style="text-align:center;">${escapeHtml(schoolName)}</p>
        <p class="kop-alamat" style="text-align:center;">${escapeHtml(schoolAddress)}</p>
      </td>
      <td style="width:24px;">&nbsp;</td>
    </tr>
  </table>

  <!-- JUDUL DOKUMEN -->
  <div class="doc-title-box">
    <p class="doc-title" style="text-align:center;">BUKU PANDUAN OPERASIONAL DAN PROSEDUR STANDAR (SOP)</p>
    <p class="doc-subtitle" style="text-align:center;">PENGGUNAAN SISTEM INFORMASI MANAJEMEN KEASRAMAAN TERPADU</p>
    <p class="doc-number" style="text-align:center;">NOMOR: ${escapeHtml(docNumber)}</p>
    <p style="text-align:center;font-size:10pt;margin-top:4pt;">TAHUN PELAJARAN ${escapeHtml(academicYear)}</p>
  </div>

  <!-- LEMBAR PENGESAHAN -->
  <div class="callout-box">
    <strong>LEMBAR PENGESAHAN</strong><br/>
    Buku Panduan Operasional dan Prosedur Standar (SOP) Penggunaan Sistem Informasi Manajemen Keasramaan Terpadu ${escapeHtml(schoolName)} ini ditetapkan sebagai pedoman resmi bagi Kepala Sekolah, Wali Asrama Mandiri, Wali Asuh, Guru Bimbingan dan Konseling (BK), serta Guru Pengampu dalam melaksanakan tata kelola pengasuhan dan administrasi keasramaan berbasis digital.
  </div>

  <p style="text-align:right;margin:10pt 0 6pt 0;">
    Ditetapkan di Palembang, pada tanggal ${escapeHtml(todayFormatted)}
  </p>

  <table class="sign-table">
    <tr>
      <td>
        Disusun Oleh,<br/>
        <strong>Administrator Sistem / Wali Asuh</strong>
        <br/><br/><br/><br/>
        <strong><u>${escapeHtml(adminName)}</u></strong><br/>
        NIP. ${escapeHtml(adminNip)}
      </td>
      <td>
        Diperiksa Oleh,<br/>
        <strong>Wali Asrama Mandiri</strong>
        <br/><br/><br/><br/>
        <strong><u>${escapeHtml(wardenName)}</u></strong><br/>
        NIP. ${escapeHtml(wardenNip)}
      </td>
      <td>
        Disahkan Oleh,<br/>
        <strong>Kepala Sekolah</strong>
        <br/><br/><br/><br/>
        <strong><u>${escapeHtml(headmasterName)}</u></strong><br/>
        NIP. ${escapeHtml(headmasterNip)}
      </td>
    </tr>
  </table>

  <!-- BAB I -->
  <div class="page-break"></div>
  <h2 class="bab-title">BAB I<br/>PENDAHULUAN</h2>

  <h3 class="sub-title">1.1 Latar Belakang</h3>
  <p>
    Penyelenggaraan pendidikan berasrama di ${escapeHtml(schoolName)} menuntut pengawasan, pendampingan karakter, layanan kesehatan, serta administrasi pelaporan kepada Kementerian Sosial Republik Indonesia secara akurat, cepat, dan akuntabel selama 24 (dua puluh empat) jam. Sistem Informasi Manajemen Keasramaan Terpadu dikembangkan untuk menyatukan seluruh pencatatan operasional harian—meliputi absensi ibadah biometrik (Scan Wajah &amp; QR), serah terima pergantian shift pengasuhan, laporan kasus dan konseling BK, perizinan siswa, rekam medis UKS, penerbitan surat dinas resmi PDF, hingga pencadangan basis data awan (Google Drive JSON).
  </p>

  <h3 class="sub-title">1.2 Dasar Hukum</h3>
  <ol>
    <li>Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional.</li>
    <li>Peraturan Pemerintah Nomor 17 Tahun 2010 tentang Pengelolaan dan Penyelenggaraan Pendidikan.</li>
    <li>Peraturan Menteri Sosial Republik Indonesia tentang Tata Naskah Dinas di Lingkungan Kementerian Sosial.</li>
    <li>Pedoman Penyelenggaraan dan Pengasuhan Sekolah Rakyat Kementerian Sosial Republik Indonesia.</li>
    <li>Kebijakan Internal Tata Kelola Asrama ${escapeHtml(schoolName)} Tahun Pelajaran ${escapeHtml(academicYear)}.</li>
  </ol>

  <h3 class="sub-title">1.3 Maksud dan Tujuan</h3>
  <ol>
    <li><strong>Maksud</strong>: Menetapkan standar operasional yang seragam dan sah secara kedinasan dalam mengoperasikan aplikasi manajemen keasramaan.</li>
    <li><strong>Tujuan</strong>:
      <ul>
        <li>Mewujudkan akuntabilitas administrasi melalui identitas akun individu otomatis pada setiap laporan, berita acara, dan tanda tangan surat dinas.</li>
        <li>Menjamin kesinambungan pengawasan siswa antar petugas pada pergantian Shift Pagi, Shift Sore, dan Shift Malam.</li>
        <li>Mempercepat penyusunan dokumen resmi berkop Kementerian Sosial RI dalam format siap cetak (PDF/DOC).</li>
        <li>Menjamin keamanan dan ketersediaan arsip data melalui cadangan berkala Google Drive JSON.</li>
      </ul>
    </li>
  </ol>

  <h3 class="sub-title">1.4 Ruang Lingkup</h3>
  <p>
    Pedoman ini berlaku bagi seluruh <strong>${userList.length} pemegang akun resmi</strong> yang bertugas pada <strong>6 (enam) gedung asrama</strong>, yaitu:
  </p>
  <ul>
    <li><strong>Asrama Putra</strong>: Asrama Dewantara, Asrama Pattimura, dan Asrama Teuku Umar.</li>
    <li><strong>Asrama Putri</strong>: Asrama Cut Nyak Dien, Asrama RA Kartini, dan Asrama Dewi Sartika.</li>
  </ul>

  <!-- BAB II -->
  <h2 class="bab-title">BAB II<br/>STRUKTUR HAK AKSES DAN DAFTAR ${userList.length} AKUN PETUGAS</h2>

  <h3 class="sub-title">2.1 Pembagian Kewenangan Sistem (RBAC)</h3>
  <ol>
    <li><strong>Administrator Utama / Super Admin (${escapeHtml(adminName)} — <code>ardian.nugraha</code>)</strong>: Memiliki hak akses eksklusif untuk membuka <em>Panel Admin (Pengaturan Sistem)</em> dan <em>Direktori Profil Manajemen Akun</em> guna mengatur konfigurasi kop dinas, bobot pelanggaran, dan pengelolaan akun petugas.</li>
    <li><strong>Kepala Sekolah &amp; Wali Asrama Mandiri</strong>: Memiliki akses penuh untuk memantau seluruh kondisi asrama, rekapitulasi pelanggaran, rapor asrama, serta pencatatan Kemensos RI.</li>
    <li><strong>Wali Asuh (14 Petugas)</strong>: Memiliki akses penuh terhadap modul operasional harian (Absen Wajah/QR, Handover Shift, Laporan Kasus, Surat Izin, UKS, Jurnal Penghubung, Inspeksi/Aset Kamar, Generator Surat, dan Pengaturan Profil Pribadi).</li>
    <li><strong>Koordinator Guru BK &amp; Guru Pengampu</strong>: Memiliki akses terfokus pada Layanan Konseling BK, Laporan Kasus, Jurnal Penghubung, Asesmen Psikologi, dan Profil Pribadi.</li>
  </ol>

  <div class="callout-box">
    <strong>Prinsip Identitas Otomatis:</strong> Setiap petugas dilarang meminjamkan akun kepada pihak lain. Nama lengkap, jabatan, dan NIP akun yang sedang login secara otomatis tercatat sebagai <em>Pelapor Kasus, Petugas Serah Shift, Pemberi Izin,</em> dan <em>Penandatangan Surat Resmi</em>.
  </div>

  <h3 class="sub-title">2.2 Daftar Akun Resmi Terdaftar</h3>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:6%;">No</th>
        <th style="width:20%;">Username</th>
        <th style="width:32%;">Nama Lengkap &amp; NIP</th>
        <th style="width:22%;">Jabatan</th>
        <th style="width:20%;">Unit Asrama</th>
      </tr>
    </thead>
    <tbody>
      ${userRowsHtml}
    </tbody>
  </table>

  <!-- BAB III -->
  <div class="page-break"></div>
  <h2 class="bab-title">BAB III<br/>PROSEDUR OPERASIONAL STANDAR (SOP) MODUL UTAMA</h2>

  <h3 class="sub-title">3.1 SOP Masuk Sistem (Login) dan Keamanan Kata Sandi</h3>
  <ol>
    <li>Buka tautan aplikasi melalui peramban Chrome (Android/Desktop) atau Safari (iOS), lalu pasang pintasan ke layar utama HP (<em>Add to Home Screen</em>).</li>
    <li>Pilih akun pada daftar <strong>Pilih Akun Petugas / Guru</strong> atau ketik username pribadi secara manual.</li>
    <li>Masukkan kata sandi pribadi (kata sandi awal standar: <strong>313131</strong>) lalu tekan tombol <strong>Masuk</strong>.</li>
    <li>Pada login pertama kali, petugas wajib segera membuka menu <strong>Profil &amp; Akun Saya</strong> untuk mengubah kata sandi awal menjadi kata sandi rahasia pribadi.</li>
    <li>Apabila menggunakan komputer bersama di ruang piket, petugas wajib menekan tombol <strong>Keluar (Logout)</strong> setelah selesai mencatat data.</li>
  </ol>

  <h3 class="sub-title">3.2 SOP Scan Wajah dan QR Absensi Sholat Berjamaah</h3>
  <ol>
    <li>Buka menu <strong>Scan Absen (Wajah &amp; QR)</strong>, lalu pilih waktu ibadah (<em>Subuh, Dzuhur, Ashar, Maghrib, atau Isya</em>).</li>
    <li>Berikan izin akses kamera pada ponsel. Gunakan tombol <strong>Ganti Kamera (Depan/Belakang)</strong> sesuai posisi pengawasan antrean siswa.</li>
    <li>Pastikan pencahayaan merata di depan wajah siswa (hindari membelakangi lampu). Arahkan wajah ke bingkai pemindai hingga status hijau <strong>Hadir</strong> terekam otomatis.</li>
    <li>Apabila pencahayaan sangat redup atau terjadi kendala teknis kamera HP, segera alihkan ke mode <strong>Scan QR</strong> atau centang absensi manual agar antrean ibadah tetap tertib.</li>
    <li>Pastikan siswa yang tidak hadir karena sakit (UKS), izin pulang, atau udzur syar'i (haid putri) diberi keterangan lengkap sebelum sesi ibadah ditutup.</li>
  </ol>

  <h3 class="sub-title">3.3 SOP Surat Izin, Rekam Medis UKS, dan Jurnal Penghubung</h3>
  <ol>
    <li><strong>Surat Izin Keluar/Pulang</strong>: Catat identitas siswa, alasan izin, nama penjemput, waktu berangkat, dan batas kembali. Saat siswa kembali ke asrama, ubah status izin menjadi <strong>Sudah Kembali</strong>.</li>
    <li><strong>Klinik UKS &amp; Rekam Medis</strong>: Rekam setiap keluhan kesehatan, pemeriksaan suhu, obat yang diberikan, dan rekomendasi istirahat kamar agar langsung muncul pada ringkasan serah terima shift.</li>
    <li><strong>Jurnal Penghubung</strong>: Gunakan sebagai saluran komunikasi resmi antara Wali Asuh, Guru Pengampu, dan Guru BK. Pantau ikon lonceng notifikasi di bar atas untuk pesan berstatus <em>Menunggu Respon</em>.</li>
  </ol>

  <h3 class="sub-title">3.4 SOP Generator Surat Resmi, Pencatatan Kemensos, dan Portal Psikologi</h3>
  <ol>
    <li><strong>Generator Surat Resmi</strong>: Pilih jenis surat (Surat Keterangan, Surat Peringatan, Berita Acara), pilih nama siswa, periksa pratinjau Kop Dinas dan blok tanda tangan akun login, lalu cetak/unduh PDF.</li>
    <li><strong>Pencatatan Kemensos RI &amp; Rapor Asrama</strong>: Mutakhirkan rekap kegiatan harian, inspeksi kebersihan, aset kamar, serta laporan bulanan untuk pelaporan resmi ke Kementerian Sosial RI.</li>
    <li><strong>Portal Tes Psikologi Siswa</strong>: Siswa dapat mengerjakan asesmen psikologi mandiri langsung dari halaman depan aplikasi tanpa login staf; hasil otomatis masuk ke menu <em>Asesmen Psikologi</em> Guru BK.</li>
  </ol>

  <!-- BAB IV -->
  <div class="page-break"></div>
  <h2 class="bab-title">BAB IV<br/>SOP PERGANTIAN SHIFT (HANDOVER) DAN LAPORAN KASUS</h2>

  <h3 class="sub-title">4.1 Prosedur Pergantian Shift Pengasuhan 24 Jam</h3>
  <p>Pengawasan asrama dilaksanakan secara berkesinambungan melalui 3 (tiga) jadwal shift resmi:</p>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:22%;">Nama Shift</th>
        <th style="width:23%;">Jam Dinas (WIB)</th>
        <th style="width:55%;">Fokus Pengawasan Utama</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Shift Pagi</strong></td>
        <td style="text-align:center;">07.00 – 15.00 WIB</td>
        <td>Keberangkatan sekolah, kebersihan &amp; inspeksi kamar, layanan izin siang, dan penyambutan kepulangan sekolah.</td>
      </tr>
      <tr>
        <td><strong>Shift Sore</strong></td>
        <td style="text-align:center;">15.00 – 23.00 WIB</td>
        <td>Absensi Sholat Ashar–Maghrib–Isya, makan malam, pendampingan belajar malam, apel malam, dan penertiban jam malam.</td>
      </tr>
      <tr>
        <td><strong>Shift Malam</strong></td>
        <td style="text-align:center;">23.00 – 07.00 WIB</td>
        <td>Patroli keamanan malam, pemantauan siswa sakit/UKS, persiapan Sholat Subuh, senam/apel pagi, dan Backup Drive JSON harian.</td>
      </tr>
    </tbody>
  </table>

  <p><strong>Langkah Wajib Handover ("No Handover, No Leave"):</strong></p>
  <ol>
    <li>Maksimal 15 menit sebelum pergantian shift, petugas jaga membuka menu <strong>Handover Shift</strong>.</li>
    <li>Pilih jadwal shift berjalan dan zona asrama; kolom <strong>Petugas Menyerahkan</strong> terisi otomatis atas nama akun aktif.</li>
    <li>Verifikasi ringkasan siswa hadir, siswa izin pulang aktif, pasien UKS, dan tentukan tingkat prioritas (<em>Biasa, Perhatian,</em> atau <em>Mendesak</em>).</li>
    <li>Tuliskan seluruh kejadian penting serta instruksi tindak lanjut yang harus dipantau oleh shift berikutnya, lalu pilih <strong>Petugas Penerima Shift</strong>.</li>
    <li>Lakukan verifikasi bersama hingga status handover berubah menjadi <strong>Selesai / Diterima</strong>, lalu unduh <strong>Berita Acara Pergantian Shift (PDF)</strong> sebagai arsip resmi.</li>
  </ol>

  <h3 class="sub-title">4.2 Prosedur Pencatatan Laporan Kasus, Poin Pelanggaran, dan Rujukan BK</h3>
  <ol>
    <li>Buka menu <strong>Laporan Kasus</strong> (atau tombol <strong>+</strong> di bar atas), cari nama siswa, dan tinjau akumulasi poin disiplin siswa saat ini.</li>
    <li>Tentukan klasifikasi pelanggaran berdasarkan <strong>5 Tingkat Pelanggaran Baku</strong> berikut:</li>
  </ol>

  <table class="data-table">
    <thead>
      <tr>
        <th style="width:18%;">Tingkat</th>
        <th style="width:14%;">Potongan Poin</th>
        <th style="width:34%;">Contoh Kategori Pelanggaran</th>
        <th style="width:34%;">Sanksi &amp; Tindak Lanjut Baku</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Tingkat 1</strong> (Ringan)</td>
        <td style="text-align:center;">-5 Poin</td>
        <td>Terlambat apel, lalai piket, seragam tidak rapi, gaduh ringan.</td>
        <td>Teguran lisan &amp; tugas piket pembinaan asrama.</td>
      </tr>
      <tr>
        <td><strong>Tingkat 2</strong> (Sedang)</td>
        <td style="text-align:center;">-10 Poin</td>
        <td>Tidak sholat berjamaah tanpa udzur, bolos, barang elektronik non-edukasi, rusak fasilitas ringan.</td>
        <td>Surat Peringatan 1 (SP1), pembinaan tugas sosial, rujukan BK.</td>
      </tr>
      <tr>
        <td><strong>Tingkat 3</strong> (Berat)</td>
        <td style="text-align:center;">-25 Poin</td>
        <td>Keluar asrama tanpa izin, merokok/vape, perkelahian ringan, bullying verbal.</td>
        <td>SP2, pemanggilan orang tua, skorsing 3 hari &amp; konseling BK intensif.</td>
      </tr>
      <tr>
        <td><strong>Tingkat 4</strong> (Sangat Berat)</td>
        <td style="text-align:center;">-50 Poin</td>
        <td>Mencuri, membawa senjata tajam, pelanggaran norma susila ringan, bullying fisik.</td>
        <td>SP3 (Peringatan Akhir), pemanggilan orang tua &amp; skorsing 2 minggu.</td>
      </tr>
      <tr>
        <td><strong>Tingkat 5</strong> (Luar Biasa)</td>
        <td style="text-align:center;">-100 Poin</td>
        <td>Narkoba/miras, tindak asusila berat, tindak kriminalitas/pidana.</td>
        <td>Dikeluarkan dengan Tidak Hormat (DO) &amp; pelaporan pihak berwajib.</td>
      </tr>
    </tbody>
  </table>

  <ol start="3">
    <li>Pastikan identitas <strong>Pelapor / Wali Asuh</strong> telah terisi otomatis sesuai akun login, lalu uraikan kronologi kejadian secara objektif dan tuliskan kesepakatan pembinaan.</li>
    <li>Apabila skor siswa turun di bawah 75 (<em>Perlu Pembinaan BK</em>) atau kasus Tingkat 2 ke atas, teruskan ke sub-tab <strong>Layanan Konseling &amp; BK</strong> untuk pendampingan terpadu oleh Guru BK.</li>
    <li>Cetak <strong>Berita Acara Laporan Kasus &amp; Pembinaan (PDF)</strong> untuk arsip pembinaan atau pemanggilan orang tua.</li>
  </ol>

  <!-- BAB V -->
  <div class="page-break"></div>
  <h2 class="bab-title">BAB V<br/>TATA KELOLA DATA, BACKUP GOOGLE DRIVE JSON, DAN KEAMANAN</h2>

  <ol>
    <li><strong>Sinkronisasi Cloud Setiap Akhir Shift</strong>: Setiap petugas wajib menekan tombol <strong>Sinkronisasi Cloud</strong> di bar atas aplikasi sebelum mengakhiri jam dinas agar seluruh catatan tersinkron dengan baik.</li>
    <li><strong>Jadwal Pencadangan Google Drive JSON</strong>: Petugas piket Shift Malam (pukul 06.30 WIB) dan/atau Super Admin wajib membuka tombol <strong>Drive JSON</strong> untuk menyimpan salinan penuh basis data (<code>Backup_SR31_...json</code>) ke akun Google Drive resmi sekolah.</li>
    <li><strong>Pemulihan Data Darurat</strong>: Apabila terjadi penggantian perangkat atau pembersihan cache browser, Super Admin dapat memulihkan seluruh data dalam hitungan detik melalui fitur <strong>Pulihkan Database JSON</strong> pada modal Drive JSON.</li>
    <li><strong>Kerahasiaan Dokumen Terbatas</strong>: Data biometrik wajah siswa, catatan kesehatan UKS, pantauan menstruasi putri, hasil tes psikologi, dan kronologi kasus BK bersifat rahasia kedinasan dan dilarang keras disebarluaskan di luar keperluan pembinaan resmi.</li>
  </ol>

  <!-- BAB VI -->
  <h2 class="bab-title">BAB VI<br/>STRATEGI IMPLEMENTASI LAPANGAN (ROADMAP 30 HARI &amp; MITIGASI RISIKO)</h2>

  <h3 class="sub-title">6.1 Tahapan Penerapan Bertahap (30 Hari Pertama)</h3>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:18%;">Fase &amp; Waktu</th>
        <th style="width:32%;">Fokus Kegiatan Lapangan</th>
        <th style="width:50%;">Target Keluaran (Deliverable)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Fase 1</strong><br/>Hari 1 – 5</td>
        <td>Persiapan Data, Foto Wajah &amp; Sosialisasi 18 Akun</td>
        <td>100% Data Induk Siswa &amp; foto referensi terunggah; seluruh 18 staf menonton Video Panduan dan mengganti sandi awal (<code>313131</code>).</td>
      </tr>
      <tr>
        <td><strong>Fase 2</strong><br/>Hari 6 – 14</td>
        <td>Aktivasi Operasional Inti Harian</td>
        <td>Penerapan wajib Scan Wajah/QR Absen Sholat 5 waktu, Handover Shift Pagi–Sore–Malam, Surat Izin, dan pencatatan UKS.</td>
      </tr>
      <tr>
        <td><strong>Fase 3</strong><br/>Hari 15 – 23</td>
        <td>Pembinaan Kasus, BK &amp; Administrasi Resmi</td>
        <td>Aktivasi penuh Laporan Kasus 5 Tingkat, rujukan Konseling BK, Jurnal Penghubung, Generator Surat PDF, Inspeksi Kamar, dan Portal Psikologi Siswa.</td>
      </tr>
      <tr>
        <td><strong>Fase 4</strong><br/>Hari 24 – 30</td>
        <td>Audit Data, Laporan Kemensos &amp; Rutinitas Backup</td>
        <td>Pencatatan Kemensos RI &amp; Rapor Asrama berjalan penuh; rutinitas Backup Google Drive JSON harian &amp; evaluasi KPI bersama Kepala Sekolah.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="sub-title">6.2 Analisis Risiko Lapangan dan Mitigasi</h3>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:28%;">Potensi Risiko Lapangan</th>
        <th style="width:30%;">Dampak Operasional</th>
        <th style="width:42%;">Langkah Mitigasi Standar</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Petugas lupa mengisi handover saat ganti shift</td>
        <td>Informasi siswa sakit/izin terputus ke shift berikutnya</td>
        <td>Terapkan aturan <em>No Handover, No Leave</em>; verifikasi status diterima sebelum meninggalkan pos jaga.</td>
      </tr>
      <tr>
        <td>Pencahayaan redup atau antrean padat saat Sholat Subuh</td>
        <td>Deteksi wajah melambat</td>
        <td>Gunakan kamera belakang/tripod di titik terang, serta manfaatkan fallback Scan QR atau absen manual cepat.</td>
      </tr>
      <tr>
        <td>Cache browser HP terhapus sebelum sinkronisasi</td>
        <td>Risiko kehilangan catatan lokal sementara</td>
        <td>Wajib klik <strong>Sinkronisasi Cloud</strong> setiap akhir shift dan Backup <strong>Drive JSON</strong> rutin setiap pukul 06.30 WIB.</td>
      </tr>
      <tr>
        <td>Perbedaan standar poin pelanggaran antar 6 asrama</td>
        <td>Ketimpangan penilaian kedisiplinan siswa</td>
        <td>Wajib merujuk tunggal pada Template 5 Tingkat Pelanggaran bawaan sistem di semua asrama.</td>
      </tr>
    </tbody>
  </table>

  <h3 class="sub-title">6.3 Indikator Keberhasilan Implementasi (KPI 30 Hari)</h3>
  <ol>
    <li><strong>100%</strong> dari ${userList.length} akun aktif telah mengganti kata sandi awal dan login menggunakan akun pribadi.</li>
    <li><strong>Minimal 95%</strong> kehadiran sholat berjamaah terekam secara digital setiap hari.</li>
    <li><strong>100%</strong> pergantian 3 shift terdokumentasi dengan Berita Acara Handover PDF berkala.</li>
    <li><strong>0 (Nol)</strong> laporan kasus atau surat izin yang tercecer di catatan kertas lepas tanpa entri sistem.</li>
    <li><strong>100%</strong> cadangan basis data <code>.json</code> tersimpan aman di Google Drive minimal 1 kali setiap hari.</li>
  </ol>

  <!-- BAB VII -->
  <h2 class="bab-title">BAB VII<br/>PENUTUP</h2>
  <p>
    Buku Panduan Operasional dan Prosedur Standar (SOP) ini mulai berlaku sejak tanggal ditetapkan dan wajib menjadi pedoman pelaksanaan tugas bagi seluruh pengelola asrama dan guru di lingkungan ${escapeHtml(schoolName)}. Apabila di kemudian hari terdapat pembaruan sistem atau ketentuan baru dari Kementerian Sosial Republik Indonesia, pedoman ini akan disempurnakan sebagaimana mestinya.
  </p>

  <table class="sign-table" style="margin-top:20pt;">
    <tr>
      <td>&nbsp;</td>
      <td>&nbsp;</td>
      <td>
        Palembang, ${escapeHtml(todayFormatted)}<br/>
        <strong>Kepala ${escapeHtml(schoolName)}</strong>
        <br/><br/><br/><br/>
        <strong><u>${escapeHtml(headmasterName)}</u></strong><br/>
        NIP. ${escapeHtml(headmasterNip)}
      </td>
    </tr>
  </table>

</div>
</body>
</html>`;
}

export async function downloadOfficialManualDoc(
  options: OfficialManualDocOptions = {}
): Promise<string> {
  const logoDataUrl = await fetchImageAsDataUrl(DEFAULT_LOGO_PATH);
  const html = buildOfficialManualHtml(options, logoDataUrl);
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const fileName = 'Buku_Panduan_Naskah_Dinas_SR31_Palembang.doc';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return fileName;
}

export async function printOfficialManualDoc(
  options: OfficialManualDocOptions = {}
): Promise<void> {
  const logoDataUrl = await fetchImageAsDataUrl(DEFAULT_LOGO_PATH);
  const html = buildOfficialManualHtml(options, logoDataUrl);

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
