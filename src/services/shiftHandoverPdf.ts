import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppConfig, ShiftHandoverReport } from '../types';
import {
  calculateDormTotals,
  formatShiftDaySlashDate,
  getShiftDefinition
} from './shiftHandoverStorage';

/**
 * Generates an official A4 PDF replicating the exact "LAPORAN SHIFT WALI ASRAMA DAN WALI ASUH" template.
 */
export function generateShiftHandoverOfficialPDF(
  report: ShiftHandoverReport,
  config?: AppConfig
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const def = getShiftDefinition(report.shiftId);

  // --- HEADER TITLE ---
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text('LAPORAN SHIFT', pageWidth / 2, 16, { align: 'center' });
  doc.text('WALI ASRAMA DAN WALI ASUH', pageWidth / 2, 22, { align: 'center' });

  // --- HARI / TANGGAL ---
  const startFmt = formatShiftDaySlashDate(report.date);
  const endFmt = report.endDate ? formatShiftDaySlashDate(report.endDate) : null;

  let y = 29;
  doc.setFontSize(10.5);
  doc.setFont('times', 'bold');
  doc.text('Hari/Tanggal :', marginX + 26, y);

  doc.setFont('times', 'normal');
  doc.text(`${startFmt.dayName}`, marginX + 54, y);
  doc.line(marginX + 52, y + 1, marginX + 86, y + 1);
  doc.text(`/  ${startFmt.slashDate}`, marginX + 89, y);
  doc.line(marginX + 92, y + 1, marginX + 126, y + 1);

  if (endFmt) {
    y += 6;
    doc.text(`${endFmt.dayName}`, marginX + 54, y);
    doc.line(marginX + 52, y + 1, marginX + 86, y + 1);
    doc.text(`/  ${endFmt.slashDate}`, marginX + 89, y);
    doc.line(marginX + 92, y + 1, marginX + 126, y + 1);
  }

  // --- SECTION A. IDENTITAS SHIFT ---
  y += 8;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('A. IDENTITAS SHIFT', marginX, y);
  y += 2.5;

  const officers = [1, 2, 3, 4, 5].map((slot) => {
    const found = report.officers.find((o) => o.slot === slot);
    return {
      slot,
      name: found?.name?.trim() || '',
      signatureDataUrl: found?.signatureDataUrl || ''
    };
  });

  const shiftLeftText = `${def.shortName}\n(${def.timeRange})`;
  const leftColWidth = 36;
  const midColWidth = 74;
  const rightColWidth = contentWidth - leftColWidth - midColWidth;
  const headerH = 7;
  const rowH = 8.2;
  const tableAHeight = headerH + rowH * 5;

  // Outer frame & header fill
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.setFillColor(217, 217, 217);
  doc.rect(marginX + leftColWidth, y, midColWidth + rightColWidth, headerH, 'FD');
  doc.setFillColor(245, 245, 245);
  doc.rect(marginX, y, leftColWidth, tableAHeight, 'FD');

  // Column vertical borders
  doc.rect(marginX, y, contentWidth, tableAHeight);
  doc.line(marginX + leftColWidth, y, marginX + leftColWidth, y + tableAHeight);
  doc.line(
    marginX + leftColWidth + midColWidth,
    y,
    marginX + leftColWidth + midColWidth,
    y + tableAHeight
  );

  // Header labels
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.text('Nama Petugas', marginX + leftColWidth + midColWidth / 2, y + 4.8, { align: 'center' });
  doc.text(
    'Tanda Tangan',
    marginX + leftColWidth + midColWidth + rightColWidth / 2,
    y + 4.8,
    { align: 'center' }
  );

  // Left merged shift text
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text(shiftLeftText, marginX + leftColWidth / 2, y + tableAHeight / 2 - 1, {
    align: 'center'
  });

  // Officer rows 1..5
  officers.forEach((off, idx) => {
    const rowY = y + headerH + idx * rowH;
    doc.setFont('times', 'normal');
    doc.setFontSize(10);
    doc.text(`${off.slot}.  ${off.name}`, marginX + leftColWidth + 3, rowY + 5.6);
    doc.text(
      `${off.slot}.`,
      marginX + leftColWidth + midColWidth + 3,
      rowY + 5.6
    );

    if (off.signatureDataUrl && off.signatureDataUrl.startsWith('data:image/')) {
      try {
        doc.addImage(
          off.signatureDataUrl,
          'PNG',
          marginX + leftColWidth + midColWidth + 10,
          rowY + 0.6,
          26,
          rowH - 1.2
        );
      } catch (err) {
        console.warn('Signature image render skipped:', err);
      }
    }
  });

  // --- SECTION B. KEBERADAAN PENGHUNI ASRAMA ---
  y += tableAHeight + 6.5;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('B. KEBERADAAN PENGHUNI ASRAMA', marginX, y);
  y += 2;

  const totals = calculateDormTotals(report.dormRows);
  const fmtNum = (val: number) => (val > 0 ? String(val) : '-');

  const dormBody = report.dormRows.map((row) => {
    const lainnyaCell =
      row.lainnyaNote && row.lainnyaNote.trim()
        ? row.lainnyaCount > 0 && !row.lainnyaNote.match(/\d/)
          ? `${row.lainnyaCount} (${row.lainnyaNote.trim()})`
          : row.lainnyaNote.trim()
        : fmtNum(row.lainnyaCount);

    return [
      row.dormLabel,
      fmtNum(row.lk),
      fmtNum(row.pr),
      fmtNum(row.kbm),
      fmtNum(row.sakitAsrama),
      fmtNum(row.sakitUks),
      fmtNum(row.izinPulang),
      fmtNum(row.minggat),
      lainnyaCell
    ];
  });

  dormBody.push([
    'Total',
    fmtNum(totals.lk),
    fmtNum(totals.pr),
    fmtNum(totals.kbm),
    fmtNum(totals.sakitAsrama),
    fmtNum(totals.sakitUks),
    fmtNum(totals.izinPulang),
    fmtNum(totals.minggat),
    fmtNum(totals.lainnyaCount)
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    head: [
      [
        { content: 'ASRAMA', rowSpan: 2, styles: { valign: 'middle', halign: 'center' } },
        { content: 'Jumlah', colSpan: 2, styles: { halign: 'center' } },
        { content: 'Keterangan', colSpan: 6, styles: { halign: 'center' } }
      ],
      [
        { content: 'Lk', styles: { halign: 'center' } },
        { content: 'Pr', styles: { halign: 'center' } },
        { content: 'KBM', styles: { halign: 'center' } },
        { content: 'Sakit\nAsrama', styles: { halign: 'center' } },
        { content: 'Sakit\nUKS', styles: { halign: 'center' } },
        { content: 'Izin\nPulang', styles: { halign: 'center' } },
        { content: 'Minggat', styles: { halign: 'center' } },
        { content: 'Lainnya', styles: { halign: 'center' } }
      ]
    ],
    body: dormBody,
    styles: {
      font: 'times',
      fontSize: 9.5,
      textColor: [0, 0, 0],
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      cellPadding: 1.8,
      valign: 'middle'
    },
    headStyles: {
      fillColor: [217, 217, 217],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      halign: 'center'
    },
    columnStyles: {
      0: { cellWidth: 36, halign: 'left' },
      1: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 12, halign: 'center' },
      3: { cellWidth: 15, halign: 'center' },
      4: { cellWidth: 16, halign: 'center' },
      5: { cellWidth: 14, halign: 'center' },
      6: { cellWidth: 17, halign: 'center' },
      7: { cellWidth: 18, halign: 'center' },
      8: { cellWidth: 'auto', halign: 'center' }
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === dormBody.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        if (data.column.index === 0) {
          data.cell.styles.halign = 'center';
        }
      }
    }
  });

  // --- SECTION C. CATATAN INSIDEN / KEJADIAN KHUSUS ---
  y = (doc as any).lastAutoTable.finalY + 6;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('C. CATATAN INSIDEN / KEJADIAN KHUSUS', marginX, y);
  y += 2;

  const incidentBody =
    report.incidents.length > 0
      ? report.incidents.map((inc, i) => [
          String(i + 1),
          inc.studentName || '-',
          inc.dorm || '-',
          inc.problem || '-',
          inc.followUp || '-'
        ])
      : [
          ['', '', '', '', ''],
          ['', '', '', '', ''],
          ['', '', '', '', '']
        ];

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    head: [
      [
        'No',
        'Nama Penghuni\nAsrama',
        'Asrama',
        'Permasalahan/Catatan',
        'Tindak Lanjut'
      ]
    ],
    body: incidentBody,
    styles: {
      font: 'times',
      fontSize: 9.5,
      textColor: [0, 0, 0],
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      cellPadding: 2,
      minCellHeight: report.incidents.length > 0 ? 7.5 : 8.5,
      valign: 'top'
    },
    headStyles: {
      fillColor: [217, 217, 217],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 36 },
      2: { cellWidth: 28 },
      3: { cellWidth: 56 },
      4: { cellWidth: 'auto' }
    }
  });

  // --- SECTION D. CATATAN UNTUK SHIFT BERIKUTNYA ---
  y = (doc as any).lastAutoTable.finalY + 6;
  const remainingHeight = doc.internal.pageSize.getHeight() - y;
  if (remainingHeight < 65) {
    doc.addPage();
    y = 18;
  }

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('D. CATATAN UNTUK SHIFT BERIKUTNYA', marginX, y);
  y += 2.5;

  const noteText = report.nextShiftNotes?.trim() || '-';
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  const splitNotes = doc.splitTextToSize(noteText, contentWidth - 8);
  const boxHeight = Math.max(24, splitNotes.length * 5.2 + 8);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.rect(marginX, y, contentWidth, boxHeight);
  doc.text(splitNotes, marginX + 4, y + 6);

  if (report.receivedBy) {
    doc.setFont('times', 'italic');
    doc.setFontSize(8.5);
    doc.text(
      `Diterima oleh shift berikutnya: ${report.receivedBy}${
        report.receivedAt
          ? ` (${new Date(report.receivedAt).toLocaleString('id-ID', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit'
            })})`
          : ''
      }`,
      marginX + 4,
      y + boxHeight - 2.5
    );
  }

  // --- FOOTER APPROVAL BLOCK ---
  y += boxHeight + 10;
  if (y + 34 > doc.internal.pageSize.getHeight()) {
    doc.addPage();
    y = 22;
  }

  const principalTitle = report.principalTitle || 'Kepala SRT 31 Palembang,';
  const principalName = report.principalName || config?.kepalaSekolah || 'YUNI ARSI, S.Pd';
  const rawNip = report.principalNip || config?.kepalaSekolahNip || '197206051999032002';
  const principalNip = rawNip.toUpperCase().startsWith('NIP') ? rawNip : `NIP. ${rawNip}`;

  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('Diketahui Oleh,', pageWidth / 2, y, { align: 'center' });
  doc.text(principalTitle, pageWidth / 2, y + 5.5, { align: 'center' });

  doc.setFont('times', 'bold');
  doc.text(principalName, pageWidth / 2, y + 26, { align: 'center' });
  doc.setFont('times', 'normal');
  doc.text(principalNip, pageWidth / 2, y + 31.2, { align: 'center' });

  const fileName = `Laporan_Shift_${def.shortName.replace(/\s+/g, '_')}_${report.date}.pdf`;
  doc.save(fileName);
}
