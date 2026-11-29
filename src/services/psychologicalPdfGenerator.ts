import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PsychologicalAssessment, AssessmentResult, AppConfig, CustomPrintSignatoryConfig } from '../types';
import { formatDateIndonesian } from '../utils/dateFormatter';

function renderAssessmentSignatures(
  doc: jsPDF,
  startY: number,
  dateStr: string,
  config: AppConfig,
  assessorFallback: string,
  customPrint?: CustomPrintSignatoryConfig
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  const sigMode = customPrint?.signatureMode || 'dual';
  const neededSpace = sigMode === 'triple' ? 75 : 42;

  let sigY = startY;
  if (sigY > pageHeight - neededSpace) {
    doc.addPage();
    sigY = 20;
  }

  if (customPrint?.customNote && customPrint.customNote.trim()) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const noteLines = doc.splitTextToSize(`Catatan Tambahan: ${customPrint.customNote.trim()}`, pageWidth - margin * 2);
    doc.text(noteLines, margin, sigY);
    sigY += noteLines.length * 3.8 + 4;
    if (sigY > pageHeight - neededSpace) {
      doc.addPage();
      sigY = 20;
    }
  }

  const city = customPrint?.city?.trim() || config.printCity || 'Palembang';
  const finalDateStr = customPrint?.printDate?.trim() || dateStr;

  const rightLabel = customPrint?.rightSignerLabel ?? `${city}, ${formatDateIndonesian(finalDateStr)}`;
  const rightTitle =
    customPrint?.rightSignerTitle ||
    config.kepalaSekolahTitle ||
    'Kepala Sekolah Rakyat Terintegrasi 31';
  const rightName = customPrint?.rightSignerName || config.kepalaSekolah || 'Drs. H. Iskandar Muda, M.Pd';
  const rightNip =
    customPrint?.rightSignerNip !== undefined
      ? customPrint.rightSignerNip
      : config.kepalaSekolahNip || '-';

  const leftLabel = customPrint?.leftSignerLabel || 'Mengetahui / Pemeriksa,';
  const leftTitle =
    customPrint?.leftSignerTitle ||
    config.waliAsramaTitle ||
    'Konselor / Guru BK / Wali Asrama';
  const leftName =
    customPrint?.leftSignerName ||
    assessorFallback ||
    config.bkCounselorName ||
    config.waliAsrama ||
    'Hisnul Hashin, SE';
  const leftNip =
    customPrint?.leftSignerNip !== undefined
      ? customPrint.leftSignerNip
      : config.bkCounselorNip || config.waliAsramaNip || '-';

  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  if (sigMode === 'dual' || sigMode === 'triple') {
    doc.setFont('helvetica', 'normal');
    doc.text(leftLabel, margin + 8, sigY);
    doc.text(leftTitle, margin + 8, sigY + 4.2);
    doc.setFont('helvetica', 'bold');
    doc.text(leftName, margin + 8, sigY + 21);
    doc.setFont('helvetica', 'normal');
    if (leftNip) {
      doc.text(leftNip.startsWith('NIP') ? leftNip : `NIP. ${leftNip}`, margin + 8, sigY + 25);
    }
  }

  const rightX = pageWidth - margin - 62;
  doc.setFont('helvetica', 'normal');
  doc.text(
    customPrint?.rightSignerLabel
      ? `${city}, ${formatDateIndonesian(finalDateStr)}`
      : rightLabel,
    rightX,
    sigY
  );
  doc.text(rightTitle, rightX, sigY + 4.2);
  doc.setFont('helvetica', 'bold');
  doc.text(rightName, rightX, sigY + 21);
  doc.setFont('helvetica', 'normal');
  if (rightNip) {
    doc.text(rightNip.startsWith('NIP') ? rightNip : `NIP. ${rightNip}`, rightX, sigY + 25);
  }

  if (sigMode === 'triple') {
    const centerY = sigY + 34;
    const centerLabel = customPrint?.centerSignerLabel || 'Mengesahkan,';
    const centerTitle =
      customPrint?.centerSignerTitle ||
      'Kepala Sentra / Pejabat Pengesah';
    const centerName =
      customPrint?.centerSignerName ||
      config.kepalaSekolah ||
      'Pejabat Berwenang';
    const centerNip =
      customPrint?.centerSignerNip !== undefined
        ? customPrint.centerSignerNip
        : config.kepalaSekolahNip || '';

    doc.setFont('helvetica', 'normal');
    doc.text(centerLabel, pageWidth / 2, centerY, { align: 'center' });
    doc.text(centerTitle, pageWidth / 2, centerY + 4.2, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.text(centerName, pageWidth / 2, centerY + 21, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    if (centerNip) {
      doc.text(
        centerNip.startsWith('NIP') ? centerNip : `NIP. ${centerNip}`,
        pageWidth / 2,
        centerY + 25,
        { align: 'center' }
      );
    }
  }
}

export async function generatePsychologicalReportPDF(
  assessment: PsychologicalAssessment,
  config: AppConfig,
  customPrint?: CustomPrintSignatoryConfig
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // Header Letterhead (Supports Custom Kop)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);

  const kopKiriSource = customPrint?.kopKiri?.trim() || config.kopKiri;
  const kopKananSource = customPrint?.kopKanan?.trim() || config.kopKanan;

  const kopLines = kopKiriSource.split('\n');
  let y = 14;
  kopLines.forEach((line) => {
    doc.text(line.trim(), pageWidth / 2, y, { align: 'center' });
    y += 4.5;
  });

  doc.setFontSize(11);
  doc.setTextColor(220, 38, 38);
  const kopKananLines = kopKananSource.split('\n');
  kopKananLines.forEach((line) => {
    doc.text(line.trim(), pageWidth / 2, y, { align: 'center' });
    y += 4.5;
  });

  // Divider Line
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.2);
  doc.line(margin, y + 1, pageWidth - margin, y + 1);

  y += 7;

  // Document Title (Supports Custom Title & Subtitle)
  const defaultTitle =
    assessment.testType === 'mmpi_tni_polri'
      ? 'LAPORAN EVALUASI PSIKOLOGI KLINIS (MMPI) KANDIDAT SELEKSI'
      : 'LAPORAN HASIL ASESMEN PSIKOLOGI & TUMBUH KEMBANG KEJIWAAN';
  const docTitle = customPrint?.customTitle?.trim() || defaultTitle;
  const docSubtitle = customPrint?.customSubtitle?.trim() || `Instrumen: ${assessment.testTitle}`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(docTitle, pageWidth / 2, y, { align: 'center' });
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(docSubtitle, pageWidth / 2, y, { align: 'center' });

  y += 6;

  // Student Identity Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 22, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.text(assessment.testType === 'mmpi_tni_polri' ? 'Nama Peserta' : 'Nama Siswa', margin + 4, y + 6);
  doc.text(assessment.testType === 'mmpi_tni_polri' ? 'Nomor Seleksi' : 'NISN / ID', margin + 4, y + 11);
  doc.text(assessment.testType === 'mmpi_tni_polri' ? 'Polda/Panda' : 'Kelas & Asrama', margin + 4, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.text(`: ${assessment.studentName}`, margin + 30, y + 6);
  doc.text(`: ${assessment.studentId}`, margin + 30, y + 11);
  doc.text(`: Kelas ${assessment.studentClass} | ${assessment.studentDorm}`, margin + 30, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.text('Tanggal Tes', pageWidth / 2 + 10, y + 6);
  doc.text('Pelaksana / Asesor', pageWidth / 2 + 10, y + 11);
  doc.text('Status Pengisian', pageWidth / 2 + 10, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.text(`: ${formatDateIndonesian(assessment.date)}`, pageWidth / 2 + 45, y + 6);
  doc.text(`: ${assessment.assessorName}`, pageWidth / 2 + 45, y + 11);
  doc.text(
    `: ${assessment.filledBy === 'student' ? (assessment.testType === 'mmpi_tni_polri' ? 'CAT (Computer Assisted Test) Mandiri' : 'Akses Mandiri Siswa') : 'Didampingi Pengasuh/BK'}`,
    pageWidth / 2 + 45, y + 16
  );

  y += 26;

  // Overall Status Banner
  const isNormal = assessment.overallStatus === 'normal';
  const isBorderline = assessment.overallStatus === 'borderline';

  if (isNormal) {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
  } else if (isBorderline) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
  } else {
    doc.setFillColor(255, 241, 242);
    doc.setDrawColor(244, 63, 94);
  }

  doc.roundedRect(margin, y, pageWidth - margin * 2, 14, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  if (isNormal) doc.setTextColor(6, 95, 70);
  else if (isBorderline) doc.setTextColor(146, 64, 14);
  else doc.setTextColor(159, 18, 57);

  doc.text(`KESIMPULAN STATUS KEJIWAAN UMUM: ${assessment.overallStatusLabel.toUpperCase()}`, margin + 4, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Total Skor ${assessment.testType === 'mmpi_tni_polri' ? 'Klinis & Validitas (MMPI)' : 'Kesulitan/Resiliensi'}: ${assessment.totalScore} poin. Tanggal Evaluasi: ${assessment.date}`,
    margin + 4,
    y + 10.5
  );

  y += 18;

  // Dimension Scores Table
  const tableRows = Object.values(assessment.dimensionScores).map((dim) => {
    return [
      dim.dimensionName,
      `${dim.score} / ${dim.maxScore}`,
      dim.statusLabel,
      dim.clinicalInterpretation
    ];
  });

  autoTable(doc, {
    startY: y,
    head: [['Dimensi Psikologis / Kejiwaan', 'Skor', 'Klasifikasi', 'Interpretasi Klinis & Tumbuh Kembang']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left'
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [51, 65, 85]
    },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 32, fontStyle: 'bold' },
      3: { cellWidth: 'auto' }
    },
    margin: { left: margin, right: margin }
  });

  y = (doc as any).lastAutoTable.finalY + 6;

  // Check page overflow
  if (y > pageHeight - 75) {
    doc.addPage();
    y = 15;
  }

  // Psychological Considerations Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(
    assessment.testType === 'mmpi_tni_polri' 
      ? 'I. PERTIMBANGAN KLINIS & PROFIL KEPRIBADIAN (MMPI)'
      : 'I. PERTIMBANGAN KEJIWAAN & DINAMIKA TUMBUH KEMBANG ANAK', 
    margin, y
  );
  y += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  const insightLines = doc.splitTextToSize(assessment.developmentalInsights, pageWidth - margin * 2);
  doc.text(insightLines, margin, y);
  y += insightLines.length * 3.8 + 2;

  assessment.psychologicalConsiderations.forEach((item) => {
    if (y > pageHeight - 30) {
      doc.addPage();
      y = 15;
    }
    const lines = doc.splitTextToSize(`• ${item}`, pageWidth - margin * 2 - 4);
    doc.text(lines, margin + 2, y);
    y += lines.length * 3.6;
  });

  y += 4;

  // Strengths & Risk Factors
  if (y > pageHeight - 50) {
    doc.addPage();
    y = 15;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(
    assessment.testType === 'mmpi_tni_polri'
      ? 'II. SKALA VALIDITAS (KEJUJURAN) & KERENTANAN KLINIS'
      : 'II. FAKTOR PROTEKTIF (KEKUATAN) & AREA KERENTANAN PSIKOLOGIS',
    margin, y
  );
  y += 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(16, 185, 129);
  doc.text(
    assessment.testType === 'mmpi_tni_polri' ? 'Indikator Positif / Validitas:' : 'Kekuatan & Potensi Positif Anak:', 
    margin + 2, y
  );
  y += 3.5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  assessment.prosocialStrengths.forEach((str) => {
    const lines = doc.splitTextToSize(`+ ${str}`, pageWidth - margin * 2 - 6);
    doc.text(lines, margin + 4, y);
    y += lines.length * 3.5;
  });

  y += 2;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(225, 29, 72);
  doc.text('Area Kerentanan yang Perlu Diwaspadai:', margin + 2, y);
  y += 3.5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  assessment.riskFactors.forEach((rf) => {
    const lines = doc.splitTextToSize(`! ${rf}`, pageWidth - margin * 2 - 6);
    doc.text(lines, margin + 4, y);
    y += lines.length * 3.5;
  });

  y += 4;

  // Recommendations Section
  if (y > pageHeight - 55) {
    doc.addPage();
    y = 15;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(
    assessment.testType === 'mmpi_tni_polri'
      ? 'III. REKOMENDASI KELAYAKAN (ADMINISTRASI SELEKSI)'
      : 'III. REKOMENDASI TINDAK LANJUT TERPADU',
    margin, y
  );
  y += 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text('1. Untuk Wali Asuh di Asrama:', margin + 2, y);
  y += 3.5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  assessment.recommendations.forCaretaker.forEach((r) => {
    const lines = doc.splitTextToSize(`- ${r}`, pageWidth - margin * 2 - 6);
    doc.text(lines, margin + 4, y);
    y += lines.length * 3.5;
  });

  y += 2;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('2. Untuk Guru BK & Pendamping Khusus:', margin + 2, y);
  y += 3.5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  assessment.recommendations.forCounselor.forEach((r) => {
    const lines = doc.splitTextToSize(`- ${r}`, pageWidth - margin * 2 - 6);
    doc.text(lines, margin + 4, y);
    y += lines.length * 3.5;
  });

  if (assessment.recommendations.referralAdvice) {
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(190, 24, 93);
    const refLines = doc.splitTextToSize(`* ${assessment.recommendations.referralAdvice}`, pageWidth - margin * 2 - 4);
    doc.text(refLines, margin + 2, y);
    y += refLines.length * 3.5;
  }

  y += 8;

  // Render Customizable Signatories
  renderAssessmentSignatures(
    doc,
    y,
    assessment.date,
    config,
    assessment.assessorName,
    customPrint
  );

  // Download PDF
  const cleanName = assessment.studentName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Laporan_Psikologi_${cleanName}_${assessment.date}.pdf`);
}

export async function generateManualAssessmentResultPDF(
  result: AssessmentResult,
  config: AppConfig,
  customPrint?: CustomPrintSignatoryConfig
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  // Header Letterhead
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);

  const kopKiriSource = customPrint?.kopKiri?.trim() || config.kopKiri;
  const kopKananSource = customPrint?.kopKanan?.trim() || config.kopKanan;

  let y = 14;
  kopKiriSource.split('\n').forEach((line) => {
    doc.text(line.trim(), pageWidth / 2, y, { align: 'center' });
    y += 4.5;
  });

  doc.setFontSize(11);
  doc.setTextColor(220, 38, 38);
  kopKananSource.split('\n').forEach((line) => {
    doc.text(line.trim(), pageWidth / 2, y, { align: 'center' });
    y += 4.5;
  });

  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.2);
  doc.line(margin, y + 1, pageWidth - margin, y + 1);

  y += 8;

  const docTitle =
    customPrint?.customTitle?.trim() ||
    'LAPORAN HASIL ASSESSMENT & EVALUASI KOMPREHENSIF SISWA';
  const docSubtitle =
    customPrint?.customSubtitle?.trim() ||
    `Kategori: ${result.category} | Jenis Assessment: ${result.assessmentType}`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(docTitle, pageWidth / 2, y, { align: 'center' });
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(docSubtitle, pageWidth / 2, y, { align: 'center' });
  y += 7;

  autoTable(doc, {
    startY: y,
    head: [['Atribut Identitas & Parameter Assessment', 'Keterangan / Hasil Evaluasi']],
    body: [
      ['Nama Lengkap Siswa', result.studentName],
      ['Nomor Induk / ID Siswa', result.studentId],
      ['Tanggal Pelaksanaan Assessment', formatDateIndonesian(result.date)],
      ['Jenis / Instrumen Assessment', result.assessmentType],
      ['Kategori Evaluasi', result.category],
      ['Skor / Predikat Capaian', result.score ? String(result.score) : '-'],
      ['Asesor / Petugas Pemeriksa', result.assessor || config.waliAsrama || '-'],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { cellWidth: 65, fontStyle: 'bold', fillColor: [248, 250, 252] },
      1: { cellWidth: 'auto' },
    },
    margin: { left: margin, right: margin },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Strengths & Weaknesses Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('I. KEKUATAN (STRENGTHS), AREA PERKEMBANGAN & CATATAN OBSERVASI', margin, y);
  y += 4;

  const combinedObservation = [
    `Kekuatan / Potensi Utama: ${result.strengths || '-'}`,
    `Area yang Perlu Ditingkatkan: ${result.weaknesses || '-'}`,
    ...(result.additionalNotes ? [`Catatan Tambahan: ${result.additionalNotes}`] : []),
  ].join('\n\n');

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  const summaryLines = doc.splitTextToSize(combinedObservation, pageWidth - margin * 2 - 8);
  const summaryBoxH = Math.max(22, summaryLines.length * 4.5 + 8);
  doc.roundedRect(margin, y, pageWidth - margin * 2, summaryBoxH, 2, 2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(summaryLines, margin + 4, y + 6);
  y += summaryBoxH + 7;

  // Recommendations Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('II. REKOMENDASI & RENCANA TINDAK LANJUT PEMBINAAN', margin, y);
  y += 4;

  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(16, 185, 129);
  const recLines = doc.splitTextToSize(result.recommendations || '-', pageWidth - margin * 2 - 8);
  const recBoxH = Math.max(18, recLines.length * 4.5 + 8);
  doc.roundedRect(margin, y, pageWidth - margin * 2, recBoxH, 2, 2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(6, 95, 70);
  doc.text(recLines, margin + 4, y + 6);
  y += recBoxH + 10;

  renderAssessmentSignatures(
    doc,
    y,
    result.date,
    config,
    result.assessor || config.waliAsrama,
    customPrint
  );

  const cleanName = result.studentName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Hasil_Assessment_${cleanName}_${result.date}.pdf`);
}
