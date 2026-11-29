import React, { useState, useRef } from 'react';
import {
  X,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  Database,
  RotateCcw,
  RefreshCw,
  Users
} from 'lucide-react';
import { AppConfig, Student } from '../types';
import {
  downloadStudentExcelTemplate,
  exportCurrentStudentsToExcel,
  parseStudentsFromExcelFile,
  ExcelImportParseResult
} from '../utils/studentExcel';

interface StudentExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStudents: Student[];
  config: AppConfig;
  onBulkImportStudents: (
    students: Student[],
    mode: 'replace' | 'merge',
    detectedDorms?: string[],
    meta?: { fileName?: string; isUndo?: boolean }
  ) => void;
  onRecordExportLog?: (info: {
    format: 'XLSX' | 'CSV' | 'JSON';
    fileName: string;
    count: number;
    scopeLabel?: string;
  }) => void;
  onShowToast: (title: string, message: string, type?: 'success' | 'warning' | 'error') => void;
}

export const StudentExcelImportModal: React.FC<StudentExcelImportModalProps> = ({
  isOpen,
  onClose,
  currentStudents,
  config,
  onBulkImportStudents,
  onRecordExportLog,
  onShowToast
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [autoApplyOnUpload, setAutoApplyOnUpload] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ExcelImportParseResult | null>(null);
  const [appliedSummary, setAppliedSummary] = useState<{
    count: number;
    mode: 'replace' | 'merge';
    fileName: string;
    previousStudents: Student[];
  } | null>(null);

  if (!isOpen) return null;

  const resetModalState = () => {
    setParseError(null);
    setParseResult(null);
    setAppliedSummary(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

  const applyImportResult = (result: ExcelImportParseResult, mode: 'replace' | 'merge') => {
    const previousSnapshot = [...currentStudents];
    onBulkImportStudents(result.students, mode, result.detectedDorms, {
      fileName: result.fileName,
      isUndo: false
    });
    setAppliedSummary({
      count: result.students.length,
      mode,
      fileName: result.fileName,
      previousStudents: previousSnapshot
    });
  };

  const processFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
      setParseError('Format file tidak didukung. Gunakan file Excel (.xlsx, .xls) atau .csv.');
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setAppliedSummary(null);

    try {
      const result = await parseStudentsFromExcelFile(file, config);
      setParseResult(result);

      if (autoApplyOnUpload) {
        applyImportResult(result, importMode);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal membaca file Excel. Periksa format tabel Anda.';
      setParseError(message);
      setParseResult(null);
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleUndoImport = () => {
    if (!appliedSummary) return;
    onBulkImportStudents(appliedSummary.previousStudents, 'replace', [], {
      fileName: appliedSummary.fileName,
      isUndo: true
    });
    onShowToast(
      'Database Dikembalikan',
      `Database siswa berhasil dikembalikan ke kondisi sebelumnya (${appliedSummary.previousStudents.length} siswa).`,
      'warning'
    );
    setAppliedSummary(null);
  };

  const handleDownloadTemplate = () => {
    downloadStudentExcelTemplate(config);
    onShowToast(
      'Template Excel Diunduh',
      'File Template_Database_Siswa_Sekolah_Rakyat.xlsx siap diisi dan diupload kembali.',
      'success'
    );
  };

  const handleExportCurrent = () => {
    if (currentStudents.length === 0) {
      onShowToast('Belum Ada Data', 'Belum ada data siswa yang dapat diekspor saat ini.', 'warning');
      return;
    }
    const result = exportCurrentStudentsToExcel(currentStudents, 'Backup_Sebelum_Import');
    if (onRecordExportLog) {
      onRecordExportLog({
        format: result.format,
        fileName: result.fileName,
        count: result.count,
        scopeLabel: 'Backup Sebelum Import'
      });
    }
    onShowToast(
      'Backup Excel Diunduh',
      `${currentStudents.length} data siswa saat ini berhasil diekspor ke file Excel.`,
      'success'
    );
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-[#19191E] text-[#111111] dark:text-zinc-100 w-full max-w-3xl max-h-[90vh] rounded-[24px] border border-[#EAEAEF] dark:border-white/10 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#F1F1F4] dark:border-white/8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.06] border border-[#ECECF0] dark:border-white/10 flex items-center justify-center text-[#111111] dark:text-white shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-[#65A30D] dark:text-lime-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-white truncate">
                Database Siswa Otomatis dari Excel
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                Upload file .xlsx / .xls / .csv untuk langsung membentuk database siswa baru
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal import Excel"
            className="w-9 h-9 rounded-full border border-[#ECECF0] dark:border-white/10 flex items-center justify-center text-zinc-500 hover:text-[#111111] dark:hover:text-white hover:bg-[#F4F4F6] dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* 1. Template Download & Current Backup Strip */}
          <div className="bg-[#F7F7F9] dark:bg-white/[0.04] rounded-2xl border border-[#EFEFF2] dark:border-white/8 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-semibold text-[#111111] dark:text-white">
                Belum punya format Excel yang sesuai?
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Unduh template resmi lengkap dengan contoh baris &amp; sheet panduan pengisian.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Template Excel</span>
              </button>

              {currentStudents.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCurrent}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/12 border border-[#E4E4E7] dark:border-white/12 text-[#111111] dark:text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                  title="Backup database siswa yang ada sekarang ke file Excel"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span>Backup ({currentStudents.length})</span>
                </button>
              )}
            </div>
          </div>

          {/* 2. Import Mode Selector */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111111] dark:text-white">
                Mode Pembentukan Database
              </span>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoApplyOnUpload}
                  onChange={(e) => setAutoApplyOnUpload(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#111111] dark:accent-lime-400 cursor-pointer"
                />
                <span>Otomatis langsung terapkan saat file diupload</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  importMode === 'replace'
                    ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-[#111111] dark:border-white'
                    : 'bg-white dark:bg-white/[0.03] text-[#111111] dark:text-zinc-200 border-[#ECECF0] dark:border-white/10 hover:bg-[#F7F7F9] dark:hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-bold">Jadikan Database Baru</span>
                </div>
                <p
                  className={`text-[11px] mt-1 leading-relaxed ${
                    importMode === 'replace'
                      ? 'text-zinc-300 dark:text-zinc-600'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  Mengganti seluruh data siswa lama ({currentStudents.length}) dengan isi file Excel baru secara otomatis.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  importMode === 'merge'
                    ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-[#111111] dark:border-white'
                    : 'bg-white dark:bg-white/[0.03] text-[#111111] dark:text-zinc-200 border-[#ECECF0] dark:border-white/10 hover:bg-[#F7F7F9] dark:hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-bold">Tambahkan &amp; Perbarui</span>
                </div>
                <p
                  className={`text-[11px] mt-1 leading-relaxed ${
                    importMode === 'merge'
                      ? 'text-zinc-300 dark:text-zinc-600'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  Menambahkan siswa baru dari Excel dan memperbarui siswa dengan NISN yang sama tanpa menghapus data lama.
                </p>
              </button>
            </div>
          </div>

          {/* 3. Drag & Drop Upload Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-[#84CC16] bg-lime-50/70 dark:bg-lime-500/10'
                : 'border-[#DCDCE2] dark:border-white/15 bg-[#FAFAFC] dark:bg-white/[0.02] hover:border-[#111111] dark:hover:border-white/40 hover:bg-[#F5F5F7] dark:hover:bg-white/[0.05]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-white/[0.08] border border-[#ECECF0] dark:border-white/12 flex items-center justify-center mx-auto mb-3 text-[#111111] dark:text-white shadow-2xs">
              {isParsing ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>

            <p className="text-sm font-semibold text-[#111111] dark:text-white">
              {isParsing
                ? 'Membaca dan memproses file Excel...'
                : 'Klik untuk pilih file Excel atau seret ke area ini'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Mendukung .xlsx, .xls, dan .csv ·{' '}
              {autoApplyOnUpload
                ? importMode === 'replace'
                  ? 'Langsung menjadi database siswa baru'
                  : 'Langsung digabungkan ke database'
                : 'Tampilkan pratinjau sebelum disimpan'}
            </p>
          </div>

          {/* Error Banner */}
          {parseError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Auto-Applied Success Banner + Instant Undo */}
          {appliedSummary && (
            <div className="p-4 rounded-2xl bg-lime-50/90 dark:bg-lime-500/12 border border-lime-300/80 dark:border-lime-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-[#4D7C0F] dark:text-lime-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111111] dark:text-white">
                    {appliedSummary.mode === 'replace'
                      ? `Database Baru Aktif (${appliedSummary.count} Siswa)`
                      : `${appliedSummary.count} Data Siswa Berhasil Digabungkan`}
                  </p>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 truncate mt-0.5">
                    Sumber: {appliedSummary.fileName} · Tersimpan otomatis di penyimpanan lokal &amp; snapshot JSON.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleUndoImport}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-white/10 hover:bg-zinc-50 dark:hover:bg-white/15 border border-[#E4E4E7] dark:border-white/15 text-xs font-semibold text-[#111111] dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kembalikan Data Lama</span>
              </button>
            </div>
          )}

          {/* Parsed Data Preview Table */}
          {parseResult && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-zinc-600 dark:text-zinc-300">
                  <span className="font-semibold text-[#111111] dark:text-white">
                    Pratinjau Data ({parseResult.students.length} siswa)
                  </span>
                  {parseResult.detectedDorms.length > 0 && (
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {' '}· {parseResult.detectedDorms.length} unit asrama terdeteksi
                    </span>
                  )}
                  {parseResult.skippedRows > 0 && (
                    <span className="text-zinc-400">
                      {' '}· {parseResult.skippedRows} baris kosong dilewati
                    </span>
                  )}
                </div>

                {!appliedSummary && (
                  <button
                    type="button"
                    onClick={() => applyImportResult(parseResult, importMode)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>
                      {importMode === 'replace'
                        ? `Terapkan sebagai Database Baru (${parseResult.students.length})`
                        : `Gabungkan ${parseResult.students.length} Siswa`}
                    </span>
                  </button>
                )}
              </div>

              {parseResult.warnings.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-500/12 border border-amber-200 dark:border-amber-500/25 text-[11px] text-amber-800 dark:text-amber-300 space-y-1 max-h-24 overflow-y-auto">
                  {parseResult.warnings.slice(0, 5).map((w, i) => (
                    <p key={i}>• {w}</p>
                  ))}
                  {parseResult.warnings.length > 5 && (
                    <p className="font-semibold">
                      + {parseResult.warnings.length - 5} penyesuaian otomatis lainnya
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-[#EFEFF2] dark:border-white/10 overflow-hidden">
                <div className="overflow-x-auto max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-[#F7F7F9] dark:bg-white/[0.05] text-[11px] text-zinc-500 dark:text-zinc-400 sticky top-0">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">NISN / ID</th>
                        <th className="py-2.5 px-3 font-semibold">Nama Lengkap</th>
                        <th className="py-2.5 px-3 font-semibold">Jenjang</th>
                        <th className="py-2.5 px-3 font-semibold">Asrama</th>
                        <th className="py-2.5 px-3 font-semibold">Wali Asuh</th>
                        <th className="py-2.5 px-3 font-semibold">JK</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F1F4] dark:divide-white/8">
                      {parseResult.students.slice(0, 50).map((s) => (
                        <tr key={s.id} className="hover:bg-[#FAFAFC] dark:hover:bg-white/[0.03]">
                          <td className="py-2 px-3 font-mono tabular-nums text-[11px] text-zinc-600 dark:text-zinc-300">
                            {s.id}
                          </td>
                          <td className="py-2 px-3 font-semibold text-[#111111] dark:text-white">
                            {s.name}
                          </td>
                          <td className="py-2 px-3 text-zinc-600 dark:text-zinc-300">{s.class}</td>
                          <td className="py-2 px-3 text-zinc-600 dark:text-zinc-300">{s.dorm}</td>
                          <td className="py-2 px-3 text-zinc-600 dark:text-zinc-300 truncate max-w-[160px]">
                            {s.caretaker}
                          </td>
                          <td className="py-2 px-3 text-zinc-500 dark:text-zinc-400">
                            {s.gender || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parseResult.students.length > 50 && (
                  <div className="px-3 py-2 bg-[#F7F7F9] dark:bg-white/[0.04] border-t border-[#EFEFF2] dark:border-white/8 text-[11px] text-zinc-500 dark:text-zinc-400 text-center">
                    Menampilkan 50 dari {parseResult.students.length} siswa yang terbaca.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#F1F1F4] dark:border-white/8 flex items-center justify-between gap-3 shrink-0 bg-[#FAFAFC] dark:bg-white/[0.02]">
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
            Database aktif saat ini: <strong className="text-[#111111] dark:text-white">{currentStudents.length} siswa</strong>
          </span>

          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-white dark:bg-white/[0.08] hover:bg-[#F4F4F6] dark:hover:bg-white/15 border border-[#E4E4E7] dark:border-white/12 text-xs font-semibold text-[#111111] dark:text-white transition-colors cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
