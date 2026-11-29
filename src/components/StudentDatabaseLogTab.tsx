import React, { useMemo, useState } from 'react';
import {
  History,
  Download,
  Save,
  Upload,
  UserPlus,
  Edit3,
  Trash2,
  RotateCcw,
  Search,
  FileSpreadsheet,
  FileJson,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock
} from 'lucide-react';
import { StudentDatabaseLog, StudentDbLogAction } from '../types';
import { exportStudentLogsToExcel } from '../utils/studentExcel';

interface StudentDatabaseLogTabProps {
  logs: StudentDatabaseLog[];
  studentCount: number;
  lastSavedAt: string | null;
  onSaveDatabaseNow: () => void;
  onClearLogs: () => void;
  onBackToTable: () => void;
  onShowToast: (title: string, message: string, type?: 'success' | 'warning' | 'error') => void;
  onAskConfirm: (title: string, message: string) => Promise<boolean>;
}

type LogCategoryFilter = 'all' | 'export' | 'save' | 'import' | 'crud';

function formatLogTimestamp(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: '-', time: '-' };
  }
  const date = d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const time = d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  return { date, time };
}

function getActionMeta(action: StudentDbLogAction): {
  label: string;
  category: LogCategoryFilter;
  icon: React.ReactNode;
  accentClass: string;
} {
  switch (action) {
    case 'export_excel':
      return {
        label: 'Export Excel',
        category: 'export',
        icon: <FileSpreadsheet className="w-4 h-4" />,
        accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25'
      };
    case 'export_csv':
      return {
        label: 'Export CSV',
        category: 'export',
        icon: <FileText className="w-4 h-4" />,
        accentClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/25'
      };
    case 'export_json':
      return {
        label: 'Export JSON',
        category: 'export',
        icon: <FileJson className="w-4 h-4" />,
        accentClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/25'
      };
    case 'save_data':
      return {
        label: 'Simpan Data',
        category: 'save',
        icon: <Save className="w-4 h-4" />,
        accentClass: 'bg-lime-50 text-lime-800 border-lime-200 dark:bg-lime-500/15 dark:text-lime-300 dark:border-lime-500/25'
      };
    case 'import_replace':
      return {
        label: 'Import DB Baru',
        category: 'import',
        icon: <Upload className="w-4 h-4" />,
        accentClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25'
      };
    case 'import_merge':
      return {
        label: 'Import Gabung',
        category: 'import',
        icon: <Upload className="w-4 h-4" />,
        accentClass: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/25'
      };
    case 'import_undo':
      return {
        label: 'Undo Import',
        category: 'import',
        icon: <RotateCcw className="w-4 h-4" />,
        accentClass: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/25'
      };
    case 'student_add':
      return {
        label: 'Tambah Siswa',
        category: 'crud',
        icon: <UserPlus className="w-4 h-4" />,
        accentClass: 'bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-white/10 dark:text-zinc-200 dark:border-white/15'
      };
    case 'student_edit':
      return {
        label: 'Edit Siswa',
        category: 'crud',
        icon: <Edit3 className="w-4 h-4" />,
        accentClass: 'bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-white/10 dark:text-zinc-200 dark:border-white/15'
      };
    case 'student_delete':
      return {
        label: 'Hapus Siswa',
        category: 'crud',
        icon: <Trash2 className="w-4 h-4" />,
        accentClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/25'
      };
  }
}

export const StudentDatabaseLogTab: React.FC<StudentDatabaseLogTabProps> = ({
  logs,
  studentCount,
  lastSavedAt,
  onSaveDatabaseNow,
  onClearLogs,
  onBackToTable,
  onShowToast,
  onAskConfirm
}) => {
  const [categoryFilter, setCategoryFilter] = useState<LogCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    let exportCount = 0;
    let saveCount = 0;
    let importCount = 0;
    let crudCount = 0;

    logs.forEach((item) => {
      const cat = getActionMeta(item.action).category;
      if (cat === 'export') exportCount++;
      else if (cat === 'save') saveCount++;
      else if (cat === 'import') importCount++;
      else if (cat === 'crud') crudCount++;
    });

    return {
      total: logs.length,
      exportCount,
      saveCount,
      importCount,
      crudCount
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      const meta = getActionMeta(log.action);
      const matchCat = categoryFilter === 'all' || meta.category === categoryFilter;
      const matchSearch =
        !q ||
        log.title.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        (log.fileName && log.fileName.toLowerCase().includes(q)) ||
        (log.actor && log.actor.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [logs, categoryFilter, searchQuery]);

  const handleExportLogs = () => {
    if (logs.length === 0) {
      onShowToast('Log Kosong', 'Belum ada catatan log database yang dapat diekspor.', 'warning');
      return;
    }
    const res = exportStudentLogsToExcel(logs);
    onShowToast(
      'Log Diekspor ke Excel',
      `${res.count} riwayat log berhasil diunduh (${res.fileName}).`,
      'success'
    );
  };

  const handleClearConfirm = async () => {
    if (logs.length === 0) return;
    const ok = await onAskConfirm(
      'Bersihkan Riwayat Log?',
      `Anda akan menghapus ${logs.length} catatan log aktivitas database siswa. Data siswa sendiri tidak akan terhapus.`
    );
    if (ok) {
      onClearLogs();
      onShowToast('Log Dibersihkan', 'Seluruh riwayat log database siswa telah dikosongkan.', 'success');
    }
  };

  const lastSavedFormatted = lastSavedAt ? formatLogTimestamp(lastSavedAt) : null;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold tracking-[-0.02em] text-[#111111] dark:text-white">
            Log Aktivitas Database Siswa
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Riwayat tersimpan untuk setiap ekspor database, penyimpanan data, impor Excel, dan perubahan profil siswa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSaveDatabaseNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Data Sekarang</span>
          </button>

          <button
            type="button"
            onClick={handleExportLogs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/12 border border-[#E4E4E7] dark:border-white/12 text-[#111111] dark:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export Log Excel</span>
          </button>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleClearConfirm}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-white/[0.06] hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-[#E4E4E7] dark:border-white/12 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Log</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Total Catatan Log</p>
          <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-white mt-1">
            {counts.total}
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">Database aktif: {studentCount} siswa</p>
        </div>

        <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Riwayat Simpan Data</p>
          <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-white mt-1">
            {counts.saveCount}
          </p>
          <p className="text-[11px] text-zinc-400 mt-1 truncate">
            {lastSavedFormatted
              ? `Terakhir: ${lastSavedFormatted.date}, ${lastSavedFormatted.time}`
              : 'Belum ada penyimpanan manual'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Total Ekspor Database</p>
          <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-white mt-1">
            {counts.exportCount}
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">Format Excel, CSV, &amp; JSON</p>
        </div>

        <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-4">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Import &amp; Perubahan Data</p>
          <p className="text-2xl font-bold tabular-nums text-[#111111] dark:text-white mt-1">
            {counts.importCount + counts.crudCount}
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">
            {counts.importCount} import · {counts.crudCount} tambah/edit/hapus
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Semua (${counts.total})` },
              { id: 'export', label: `Export (${counts.exportCount})` },
              { id: 'save', label: `Simpan (${counts.saveCount})` },
              { id: 'import', label: `Import (${counts.importCount})` },
              { id: 'crud', label: `Perubahan Siswa (${counts.crudCount})` }
            ] as { id: LogCategoryFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                  : 'bg-[#F4F4F6] text-zinc-600 hover:text-[#111111] dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari aktivitas atau nama file..."
            className="w-full bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#EAEAEF] dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#111111] dark:focus:border-white/30"
          />
        </div>
      </div>

      {/* Log Timeline / List */}
      <div className="bg-white dark:bg-[#19191E] rounded-2xl border border-[#ECECF0] dark:border-white/10 overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-[#F4F4F6] dark:bg-white/[0.06] border border-[#ECECF0] dark:border-white/10 flex items-center justify-center mx-auto text-zinc-400">
              <History className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#111111] dark:text-white">
              {logs.length === 0 ? 'Belum ada catatan log database' : 'Tidak ada log yang cocok dengan filter'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
              {logs.length === 0
                ? 'Setiap kali Anda menekan Simpan Data, Export Database, Import Excel, atau mengubah data siswa, riwayatnya otomatis tercatat di sini.'
                : 'Coba ubah kata kunci pencarian atau pilih kategori "Semua".'}
            </p>
            {logs.length === 0 && (
              <div className="pt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onSaveDatabaseNow}
                  className="px-4 py-2 rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:text-[#111111] text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan Snapshot Pertama
                </button>
                <button
                  type="button"
                  onClick={onBackToTable}
                  className="px-4 py-2 rounded-xl bg-[#F4F4F6] dark:bg-white/[0.08] text-xs font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                >
                  Kembali ke Data Siswa
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#F1F1F4] dark:divide-white/8">
            {filteredLogs.map((log) => {
              const meta = getActionMeta(log.action);
              const ts = formatLogTimestamp(log.timestamp);
              return (
                <div
                  key={log.id}
                  className="px-4 sm:px-5 py-3.5 hover:bg-[#FAFAFC] dark:hover:bg-white/[0.02] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.accentClass}`}
                    >
                      {meta.icon}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-white">
                          {log.title}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-[#F4F4F6] dark:bg-white/[0.08] text-zinc-600 dark:text-zinc-300">
                          {meta.label}
                        </span>
                        {log.format && (
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md border border-[#E4E4E7] dark:border-white/12 text-zinc-600 dark:text-zinc-300">
                            {log.format}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {log.details}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400 pt-0.5">
                        <span className="tabular-nums font-medium text-zinc-500 dark:text-zinc-400">
                          {log.studentCount} siswa
                        </span>
                        <span>•</span>
                        <span>Petugas: {log.actor}</span>
                        {log.fileName && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400 truncate max-w-[260px]">
                              {log.fileName}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0 pl-12 sm:pl-0">
                    <div className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                      <Clock className="w-3 h-3" />
                      <span>
                        {ts.date}, {ts.time}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" /> Berhasil
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="w-3 h-3" /> Peringatan
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
