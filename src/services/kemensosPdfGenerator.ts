import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AppConfig,
  CustomPrintSignatoryConfig,
  KemensosFindingRecord,
  KemensosCaseRecord,
  KemensosMonevRecord,
  KemensosRapidAssessmentRecord,
} from '../types';

/**
 * Add Official Header KOP for Kemensos Reports (Supports Custom Kop & Custom Title)
 */
function addKemensosHeader(
  doc: jsPDF,
  config: AppConfig,
  titleText: string,
  subTitleText?: string,
  customPrint?: CustomPrintSignatoryConfig
) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Logos if available
  if (config.logoKiriUrl) {
    try {
      doc.addImage(config.logoKiriUrl, 'PNG', 14, 10, 18, 18);
    } catch {
      // Fallback if image fails
    }
  }

  if (config.logoKananUrl) {
    try {
      doc.addImage(config.logoKananUrl, 'PNG', pageWidth - 32, 10, 18, 18);
    } catch {
      // Fallback
    }
  }

  const kopLines = (
    customPrint?.kopKiri ||
    config.kopKiri ||
    'KEMENTERIAN SOSIAL REPUBLIK INDONESIA\nPUSAT PENDIDIKAN, PELATIHAN, DAN PENGEMBANGAN PROFESI\nSEKOLAH RAKYAT TERINTEGRASI 31 PALEMBANG'
  )
    .split('\n')
    .filter((l) => l.trim().length > 0);

  const addrLines = (
    customPrint?.kopKanan ||
    config.kopKanan ||
    'Jl. Komp Sosial Km 5 Sukabangun, Palembang, Sumatera Selatan'
  )
    .split('\n')
    .filter((l) => l.trim().length > 0);

  let textY = 13.5;
  doc.setFont('Helvetica', 'bold');
  kopLines.forEach((line, idx) => {
    if (idx === kopLines.length - 1) {
      doc.setFontSize(10);
      doc.setTextColor(185, 28, 28); // red-700
    } else {
      doc.setFontSize(idx === 0 ? 10 : 9);
      doc.setTextColor(30, 41, 59); // slate-800
    }
    doc.text(line.trim(), pageWidth / 2, textY, { align: 'center' });
    textY += 4.5;
  });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139); // slate-500
  addrLines.forEach((line) => {
    doc.text(line.trim(), pageWidth / 2, textY - 0.5, { align: 'center' });
    textY += 3.5;
  });

  const sepY = Math.max(30, textY + 0.5);

  // Double Line Separator
  doc.setLineWidth(1.2);
  doc.setDrawColor(30, 41, 59);
  doc.line(14, sepY, pageWidth - 14, sepY);
  doc.setLineWidth(0.4);
  doc.line(14, sepY + 1.2, pageWidth - 14, sepY + 1.2);

  const bannerY = sepY + 4.5;

  // Document Title Banner
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(14, bannerY, pageWidth - 28, 8, 2, 2, 'F');

  const finalTitle = customPrint?.customTitle?.trim() ? customPrint.customTitle.trim() : titleText;
  const finalSubTitle =
    customPrint?.customSubtitle !== undefined ? customPrint.customSubtitle : subTitleText;

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(finalTitle.toUpperCase(), pageWidth / 2, bannerY + 5.3, { align: 'center' });

  if (finalSubTitle) {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(finalSubTitle, pageWidth / 2, bannerY + 11.5, { align: 'center' });
    return bannerY + 13.5;
  }

  return bannerY + 10; // Return start Y position for body content
}

/**
 * Add Customizable Footer Signatures (Supports 1, 2, or 3 Signatories)
 */
function addKemensosFooter(
  doc: jsPDF,
  config: AppConfig,
  startY: number,
  authorName: string,
  authorRole = 'Wali Asuh Pendamping',
  customPrint?: CustomPrintSignatoryConfig
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const sigMode = customPrint?.signatureMode || 'dual';
  const neededHeight = sigMode === 'triple' ? 68 : 38;

  let currentY = startY + 8;
  if (currentY + neededHeight > pageHeight - 10) {
    doc.addPage();
    currentY = 25;
  }

  // Optional Custom Note before signatures
  if (customPrint?.customNote && customPrint.customNote.trim()) {
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const splitNote = doc.splitTextToSize(`Catatan Tambahan: ${customPrint.customNote.trim()}`, pageWidth - 28);
    doc.text(splitNote, 14, currentY);
    currentY += splitNote.length * 3.8 + 4;
  }

  const formattedDate = customPrint?.printDate
    ? new Date(customPrint.printDate + 'T00:00:00').toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  const cityStr = customPrint?.city || config.printCity || 'Palembang';
  const rightTopText = customPrint?.rightSignerLabel?.trim()
    ? customPrint.rightSignerLabel.trim()
    : `${cityStr}, ${formattedDate}`;
  const rightRoleText = customPrint?.rightSignerTitle?.trim()
    ? customPrint.rightSignerTitle.trim()
    : authorRole;
  const rightNameText = customPrint?.rightSignerName?.trim()
    ? customPrint.rightSignerName.trim()
    : authorName;
  const rightNipText =
    customPrint?.rightSignerNip !== undefined
      ? customPrint.rightSignerNip
      : config.defaultCaretakerNip || 'NIP/NPT: -';

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  // Right Side - Author / Pencatat Signature
  const rightX = pageWidth - 45;
  doc.text(rightTopText, rightX, currentY, { align: 'center' });
  doc.text(rightRoleText, rightX, currentY + 4.5, { align: 'center' });

  doc.setFont('Helvetica', 'bold');
  doc.text(rightNameText, rightX, currentY + 23, { align: 'center' });
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);
  if (rightNipText) {
    doc.text(
      rightNipText.startsWith('NIP') || rightNipText.startsWith('ID') ? rightNipText : `NIP/NPT: ${rightNipText}`,
      rightX,
      currentY + 27,
      { align: 'center' }
    );
  }

  // Left Side - Acknowledgement / Wali Asrama (When dual or triple)
  if (sigMode === 'dual' || sigMode === 'triple') {
    const leftX = 45;
    const leftTopText =
      customPrint?.leftSignerLabel !== undefined ? customPrint.leftSignerLabel : 'Mengetahui,';
    const leftRoleText =
      customPrint?.leftSignerTitle || config.waliAsramaTitle || 'Wali Asrama Mandiri';
    const leftNameText =
      customPrint?.leftSignerName || config.waliAsrama || 'HISNUL HASHIN, SE';
    const leftNipText =
      customPrint?.leftSignerNip !== undefined
        ? customPrint.leftSignerNip
        : config.waliAsramaNip || 'NIP. 197406262025211027';

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    if (leftTopText) {
      doc.text(leftTopText, leftX, currentY, { align: 'center' });
    }
    doc.text(leftRoleText, leftX, currentY + 4.5, { align: 'center' });

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(leftNameText, leftX, currentY + 23, { align: 'center' });
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    if (leftNipText) {
      doc.text(
        leftNipText.startsWith('NIP') || leftNipText.startsWith('ID') ? leftNipText : `NIP. ${leftNipText}`,
        leftX,
        currentY + 27,
        { align: 'center' }
      );
    }
  }

  // Center / Bottom - Approval / Kepala Sekolah (When triple)
  if (sigMode === 'triple') {
    const centerY = currentY + 34;
    const centerX = pageWidth / 2;
    const centerTopText =
      customPrint?.centerSignerLabel !== undefined
        ? customPrint.centerSignerLabel
        : 'Menyetujui / Mengesahkan,';
    const centerRoleText =
      customPrint?.centerSignerTitle ||
      config.kepalaSekolahTitle ||
      'Kepala Sekolah Rakyat Terintegrasi 31';
    const centerNameText =
      customPrint?.centerSignerName || config.kepalaSekolah || 'YUNI ARSI, S.Pd';
    const centerNipText =
      customPrint?.centerSignerNip !== undefined
        ? customPrint.centerSignerNip
        : config.kepalaSekolahNip || 'NIP. 197206051999032002';

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    if (centerTopText) {
      doc.text(centerTopText, centerX, centerY, { align: 'center' });
    }
    doc.text(centerRoleText, centerX, centerY + 4.5, { align: 'center' });

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(centerNameText, centerX, centerY + 22, { align: 'center' });
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    if (centerNipText) {
      doc.text(
        centerNipText.startsWith('NIP') || centerNipText.startsWith('ID') ? centerNipText : `NIP. ${centerNipText}`,
        centerX,
        centerY + 26,
        { align: 'center' }
      );
    }
  }
}

/**
 * 1. FORMULIR PENCATATAN INFORMASI TEMUAN PESERTA DIDIK (Pages 24-25)
 */
export function generateKemensosFindingPDF(
  record: KemensosFindingRecord,
  config: AppConfig,
  customPrint?: CustomPrintSignatoryConfig
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = addKemensosHeader(
    doc,
    config,
    'FORMULIR PENCATATAN INFORMASI TEMUAN PESERTA DIDIK',
    'Modul 7 Kemensos 2026 - Pengasuhan Asrama Sekolah Rakyat',
    customPrint
  );

  y += 2;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'A. IDENTITAS PESERTA DIDIK', colSpan: 2 }]],
    body: [
      ['Nama Peserta Didik', `: ${record.studentName || '-'}`],
      ['Usia / Jenis Kelamin', `: ${record.studentAge ? record.studentAge + ' Tahun' : '-'} / ${record.studentGender || '-'}`],
      ['Kelas & Jenjang', `: ${record.studentClass || '-'}`],
      ['Kamar & Asrama', `: ${record.studentDorm || '-'}`],
    ],
    columnStyles: { 0: { cellWidth: 45, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'B. WAKTU DAN TEMPAT KEJADIAN', colSpan: 2 }]],
    body: [
      ['Hari / Tanggal', `: ${record.incidentDate || record.date || '-'}`],
      ['Jam Kejadian', `: ${record.incidentTime || record.time || '-'}`],
      ['Lokasi Kejadian', `: ${record.incidentLocation || '-'}`],
    ],
    columnStyles: { 0: { cellWidth: 45, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  const sections = [
    { title: 'C. URAIAN KEJADIAN', content: record.incidentDescription },
    { title: 'D. PERNYATAAN PESERTA DIDIK DAN / ATAU PIHAK LAIN', content: record.studentOrOtherStatements },
    { title: 'E. DESKRIPSI KONDISI / PERILAKU YANG TAMPAK', content: record.observedBehavior },
    { title: 'F. PIHAK ATAU SAKSI YANG RELEVAN', content: record.relevantWitnesses },
    { title: 'G. LANGKAH AWAL YANG TELAH DILAKUKAN WALI ASUH', content: record.initialActionsTaken },
  ];

  sections.forEach((sec) => {
    if (y + 25 > doc.internal.pageSize.getHeight()) {
      doc.addPage();
      y = 20;
    }

    autoTable(doc, {
      startY: y,
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 3.5 },
      head: [[sec.title]],
      body: [[sec.content && sec.content.trim() ? sec.content : '-']],
    });

    y = (doc as any).lastAutoTable.finalY + 3.5;
  });

  addKemensosFooter(
    doc,
    config,
    y,
    record.caretakerName || config.waliAsrama || 'Wali Asuh Pendamping',
    'Wali Asuh Pendamping',
    customPrint
  );

  doc.save(`Form_Temuan_Peserta_Didik_${record.studentName || record.id}.pdf`);
}

/**
 * 2. CATATAN PENANGANAN KASUS ANAK SEKOLAH RAKYAT (Pages 13-17) - Lampiran 7
 */
export function generateKemensosCasePDF(
  record: KemensosCaseRecord,
  config: AppConfig,
  customPrint?: CustomPrintSignatoryConfig
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = addKemensosHeader(
    doc,
    config,
    'LAMPIRAN 7: CATATAN PENANGANAN KASUS ANAK',
    'Modul 7 Kemensos 2026 - Formulir Penanganan Kasus',
    customPrint
  );

  y += 2;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'IDENTITAS KASUS & ANAK', colSpan: 2 }]],
    body: [
      ['Nama Sekolah Rakyat', `: ${record.schoolName || 'Sekolah Rakyat Terintegrasi 31 Palembang'}`],
      ['Nama Wali Asuh', `: ${record.caretakerName || '-'}`],
      ['Tanggal Pembukaan Kasus', `: ${record.caseOpeningDate || '-'}`],
      ['Nama Anak (Inisial)', `: ${record.studentName || '-'}`],
      ['Usia / Jenis Kelamin', `: ${record.studentAge ? record.studentAge + ' Tahun' : '-'} / ${record.studentGender || '-'}`],
      ['Kelas & Jenjang', `: ${record.studentClass || '-'}`],
    ],
    columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 3 },
    head: [[{ content: '1. GAMBARAN PERMASALAHAN', colSpan: 2 }]],
    body: [
      ['a. Permasalahan Utama & Gejala', record.mainProblem || '-'],
      ['b. Penyebab Masalah', record.problemCause || '-'],
      ['c. Dampak: Kondisi Biologis / Fisik', record.impactPhysical || '-'],
      ['Dampak: Kondisi Psikologis', record.impactPsychological || '-'],
      ['Dampak: Kondisi Sosial', record.impactSocial || '-'],
      ['Dampak: Kondisi Spiritual', record.impactSpiritual || '-'],
    ],
    columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  const specGoalsText = Array.isArray(record.specificGoals) && record.specificGoals.length > 0
    ? record.specificGoals.map((g, i) => `${i + 1}. ${g}`).join('\n')
    : '-';

  const plannedActText = Array.isArray(record.plannedActivities) && record.plannedActivities.length > 0
    ? record.plannedActivities.map((g, i) => `${i + 1}. ${g}`).join('\n')
    : '-';

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 3 },
    head: [[{ content: '2. RENCANA INTERVENSI', colSpan: 2 }]],
    body: [
      ['a. Tujuan Umum', record.generalGoal || '-'],
      ['b. Tujuan Khusus', specGoalsText],
      ['c. Rencana Kegiatan', plannedActText],
    ],
    columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  const execText = Array.isArray(record.interventionsExecuted) && record.interventionsExecuted.length > 0
    ? record.interventionsExecuted.map((g, i) => `Kegiatan ${i + 1}: ${g}`).join('\n')
    : '-';

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 3 },
    head: [[{ content: '3. INTERVENSI YANG DILAKUKAN', colSpan: 1 }]],
    body: [[execText]],
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  const monevMethodsText = Array.isArray(record.monevMethods) ? record.monevMethods.join(', ') : '-';
  const mr = record.monevResults || {};

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2.5 },
    head: [[{ content: '4. MONITORING DAN EVALUASI (MONEV)', colSpan: 2 }]],
    body: [
      ['a. Metode Monev', monevMethodsText],
      ['b. Hasil Monev Minggu 1', mr.week1 || '-'],
      ['Hasil Monev Minggu 2', mr.week2 || '-'],
      ['Hasil Monev Minggu 3', mr.week3 || '-'],
      ['Hasil Monev Minggu 4', mr.week4 || '-'],
      ['Hasil Monev Minggu 5', mr.week5 || '-'],
    ],
    columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2.5 },
    head: [[{ content: '5. TERMINASI (PENGAKHIRAN KASUS)', colSpan: 2 }]],
    body: [
      ['a. Kondisi Biologis / Fisik', record.terminationBiological || '-'],
      ['Kondisi Psikologis', record.terminationPsychological || '-'],
      ['Kondisi Sosial', record.terminationSocial || '-'],
      ['Kondisi Spiritual', record.terminationSpiritual || '-'],
      ['b. Kesimpulan Penanganan', record.caseConclusion || '-'],
      ['Tanggal Penutupan Kasus', record.caseClosingDate || '-'],
    ],
    columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  addKemensosFooter(
    doc,
    config,
    y,
    record.caretakerName || config.waliAsrama || 'Wali Asuh Pendamping',
    'Wali Asuh Pendamping',
    customPrint
  );

  doc.save(`Catatan_Penanganan_Kasus_${record.studentName || record.id}.pdf`);
}

/**
 * 3. MONITORING PERKEMBANGAN ANAK ASUH (Pages 18-21) - Lampiran 4
 */
export function generateKemensosMonevPDF(
  record: KemensosMonevRecord,
  config: AppConfig,
  customPrint?: CustomPrintSignatoryConfig
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = addKemensosHeader(
    doc,
    config,
    'LAMPIRAN 4: MONITORING PERKEMBANGAN ANAK ASUH',
    'Modul 7 Kemensos 2026 - Lembar Assessment 59 Indikator',
    customPrint
  );

  y += 2;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'IDENTITAS MONITORING', colSpan: 4 }]],
    body: [
      ['NAMA SAKIT / ANAK ASUH', `: ${record.studentName || '-'}`, 'MONEV KE-', `: ${record.monevNumber || 1}`],
      ['NO. REGISTER / NISN', `: ${record.registerNo || record.studentId || '-'}`, 'BULAN / TAHUN', `: ${record.monthYear || '-'}`],
    ],
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 32, fontStyle: 'bold' },
      3: { cellWidth: 'auto' },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  // Likert Indicator Table items
  const scores = record.scores || {};

  const indicators = [
    { cat: 'A. Perilaku Activities Daily Living (ADL)', items: [
      { id: 'a1', label: '1. Bangun Tidur' },
      { id: 'a2', label: '2. BAB - BAK' },
      { id: 'a3', label: '3. Mandi (termasuk mencuci rambut)' },
      { id: 'a4', label: '4. Gosok Gigi' },
      { id: 'a5', label: '5. Kebersihan diri (potong kuku, kerapihan rambut)' },
      { id: 'a6', label: '6. Kerapihan Pakaian' },
      { id: 'a7', label: '7. Makan dan Minum' },
      { id: 'a8', label: '8. Tidur (ditempat tidur / diluar)' },
      { id: 'a9', label: '9. Menjaga Kesehatan Diri' },
    ]},
    { cat: 'B. PERILAKU DENGAN ASPEK SOSIAL', items: [
      { id: 'b1a', label: '1a. Tingkat Empati' },
      { id: 'b1b', label: '1b. Tingkat Simpati' },
      { id: 'b1c', label: '1c. Keakraban Berkomunikasi' },
      { id: 'b1d', label: '1d. Keramahan / Kesopanan' },
      { id: 'b1e', label: '1e. Kemampuan Menyesuaikan Diri' },
      { id: 'b1f', label: '1f. Kemampuan Mengungkapkan Perasaan' },
      { id: 'b2', label: '2. Kemampuan Memahami Masalah Diri' },
      { id: 'b3', label: '3. Kemampuan Pengambilan Keputusan' },
      { id: 'b4', label: '4. Keterlibatan Aktivitas Bersama' },
      { id: 'b5', label: '5. Keterlibatan Aktivitas Masyarakat/Panti' },
      { id: 'b6', label: '6. Pemahaman Terhadap Orang Tua/Keluarga' },
      { id: 'b7', label: '7. Pemahaman Terhadap Kelompok' },
    ]},
    { cat: 'C. PERILAKU ASPEK MENTAL (PSIKO & SPIRITUAL)', items: [
      { id: 'c1', label: '1. Penghayatan Nilai Agama' },
      { id: 'c2', label: '2. Penghayatan Ibadah Harian' },
      { id: 'c3', label: '3. Penghayatan Ilmu Agama' },
      { id: 'c4', label: '4. Stabilitas Emosional' },
      { id: 'c5', label: '5. Daya Ingat & Penalaran' },
      { id: 'c6', label: '6. Pengendalian Diri & Disiplin' },
      { id: 'c7', label: '7. Tanggung Jawab Pribadi & Sosial' },
      { id: 'c8', label: '8. Pemahaman Terhadap Diri Sendiri (PD)' },
    ]},
    { cat: 'D. PERILAKU ASPEK VOKASIONAL & KERJA', items: [
      { id: 'd1', label: '1. Minat Kegiatan & Keterampilan' },
      { id: 'd2', label: '2. Kesungguhan Mengikuti Keterampilan' },
      { id: 'd3', label: '3. Dorongan Semangat & Disiplin Kerja' },
      { id: 'd4', label: '4. Tanggung Jawab & Kecermatan Kerja' },
      { id: 'd5', label: '5. Kerja Sama & Partisipasi Kerja' },
    ]},
  ];

  const tableBody: any[] = [];

  indicators.forEach((group) => {
    tableBody.push([{ content: group.cat, colSpan: 6, styles: { fillColor: [226, 232, 240], fontStyle: 'bold', textColor: [30, 41, 59] } }]);
    group.items.forEach((item) => {
      const val = scores[item.id] || 3;
      tableBody.push([
        item.label,
        val === 1 ? '✓' : '',
        val === 2 ? '✓' : '',
        val === 3 ? '✓' : '',
        val === 4 ? '✓' : '',
        val === 5 ? '✓' : '',
      ]);
    });
  });

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5, halign: 'center' },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59], cellPadding: 1.5 },
    head: [['ASPEK PERILAKU & KINERJA', 'Sangat Kurang (1)', 'Kurang (2)', 'Cukup (3)', 'Baik (4)', 'Sangat Baik (5)']],
    body: tableBody,
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 20, halign: 'center' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' },
    },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2.5 },
    head: [[{ content: 'E. PERKEMBANGAN PEMECAHAN MASALAH / KASUS', colSpan: 2 }]],
    body: [
      ['1. Permasalahan', record.problemDescription || '-'],
      ['2. Penyebab', record.problemCause || '-'],
      ['3. Akibat', record.problemEffect || '-'],
      ['4. Langkah-Langkah yang Ditempuh', record.actionsTaken || '-'],
      ['5. Rencana Tindak Lanjut', record.followUpPlan || '-'],
    ],
    columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2.5 },
    head: [[{ content: 'F. PENILAIAN SECARA UMUM', colSpan: 2 }]],
    body: [
      ['1. Kegiatan positif & Hadiah yang diperoleh', record.positiveActivitiesAndRewards || '-'],
      ['2. Pelanggaran & Sanksi yang diperoleh', record.violationsAndSanctions || '-'],
    ],
    columnStyles: { 0: { cellWidth: 65, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  addKemensosFooter(
    doc,
    config,
    y,
    record.caretakerName || config.waliAsrama || 'Wali Asuh Pendamping',
    'Wali Asuh Pendamping',
    customPrint
  );

  doc.save(`Monev_Perkembangan_${record.studentName || record.studentId}.pdf`);
}

/**
 * 4. RAPID ASSESSMENT FORM (Pages 22-23) - Lampiran 3
 */
export function generateKemensosRapidAssessmentPDF(
  record: KemensosRapidAssessmentRecord,
  config: AppConfig,
  customPrint?: CustomPrintSignatoryConfig
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = addKemensosHeader(
    doc,
    config,
    'LAMPIRAN 3: FORMULIR MENDATA / MENGKAJI CEPAT',
    'Rapid Assessment Form Pekerja Sosial & Wali Asuh',
    customPrint
  );

  y += 2;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'IDENTITAS BERTUGAS & KLIEN (PPKS)', colSpan: 2 }]],
    body: [
      ['Nama Pekerja Sosial / Wali Asuh', `: ${record.peksosName || '-'}`],
      ['Hari / Tanggal & Waktu Bertugas', `: ${record.dutyDate || '-'} pukul ${record.dutyTime || '-'}`],
      ['Tempat / Lokasi Bertugas', `: ${record.dutyLocation || '-'}`],
      ['Situasi Area saat Bertugas', `: ${record.areaCondition || '-'}`],
      ['Kategori Kelompok Rentan', `: ${record.vulnerableCategory || '-'}`],
      ['Nama Klien (PPKS)', `: ${record.clientName || '-'}`],
    ],
    columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  const rights = record.rightsFulfillment || {};
  const rightsRows = [
    ['1. Hak Hidup', rights.hakHidup || 'Terpenuhi baik'],
    ['2. Kelangsungan Hidup', rights.kelangsunganHidup || 'Terpenuhi baik'],
    ['3. Perkembangan Tumbuh-Kembang', rights.tumbuhKembang || 'Sesuai jenjang usia'],
    ['4. Pengasuhan Keluarga Inti / Asrama', rights.pengasuhan || 'Dalam pendampingan asrama'],
    ['5. Hak Identitas & Akta', rights.identitas || 'Lengkap terdaftar'],
    ['6. Hak Berpendapat & Berekspresi', rights.pendapat || 'Aktif mengekspresikan diri'],
    ['7. Hak Kesehatan & Pendidikan', rights.kesehatan || 'Terlayani di sekolah & UKS'],
  ];

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'ISU TERKAIT PEMENUHAN HAK ANAK', colSpan: 2 }]],
    body: rightsRows,
    columnStyles: { 0: { cellWidth: 65, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  const prot = record.protectionIssues || {};
  const protRows = [
    ['Kekerasan Fisik / Verbal', prot.kekerasan || 'Tidak ditemukan temuan kekerasan'],
    ['Eksploitasi', prot.eksploitasi || 'Aman dari eksploitasi'],
    ['Penelantaran', prot.penelantaran || 'Dalam pengasuhan penuh'],
    ['Perlakuan Salah', prot.perlakuanSalah || 'Tidak ada indikasi perlakuan salah'],
  ];

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'ISU TERKAIT PERLINDUNGAN ANAK', colSpan: 2 }]],
    body: protRows,
    columnStyles: { 0: { cellWidth: 65, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  if (y + 35 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 20;
  }

  const urgent = record.urgentNotes || {};
  const urgentRows = [
    ['Keselamatan (Safety)', urgent.safety || 'Lingkungan aman & kondusif'],
    ['Kelekatan (Attachment)', urgent.attachment || 'Terjalin hubungan positif dengan wali asuh'],
    ['Kesejahteraan Diri (Wellbeing)', urgent.wellbeing || 'Kondisi fisik & psikologis stabil'],
    ['Keajegan / Permanency', urgent.permanency || 'Program pengasuhan berlanjut'],
  ];

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 2 },
    head: [[{ content: 'CATATAN PENTING & MENDESAK DARI PEKSOS', colSpan: 2 }]],
    body: urgentRows,
    columnStyles: { 0: { cellWidth: 65, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
  });

  y = (doc as any).lastAutoTable.finalY + 4;

  addKemensosFooter(
    doc,
    config,
    y,
    record.peksosName || 'Pekerja Sosial Bertugas',
    'Pekerja Sosial / Wali Asuh',
    customPrint
  );

  doc.save(`Rapid_Assessment_${record.clientName || record.id}.pdf`);
}
