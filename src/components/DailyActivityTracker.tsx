import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Clock,
  Pin,
  Trash2,
  RotateCcw,
  Calendar,
  Send
} from 'lucide-react';
import { DailyActivityCategory, DailyActivityEvent } from '../types';
import {
  loadDailyActivities,
  saveDailyActivities,
  autoSaveJSONSnapshot
} from '../services/storage';
import { formatDateIndonesian } from '../utils/dateFormatter';

interface DailyActivityTrackerProps {
  dormList: string[];
  selectedDormFilter: string;
  searchQuery?: string;
  currentUserName?: string;
}

const CATEGORY_META: Record<
  DailyActivityCategory,
  { label: string; color: string; shortLabel: string }
> = {
  milestone: {
    label: 'Tonggak & Pencapaian',
    shortLabel: 'Tonggak',
    color: '#84cc16'
  },
  event: {
    label: 'Agenda & Kegiatan',
    shortLabel: 'Agenda',
    color: '#111111'
  },
  facility: {
    label: 'Fasilitas & Logistik',
    shortLabel: 'Fasilitas',
    color: '#d97706'
  },
  visitor: {
    label: 'Kunjungan & Tamu',
    shortLabel: 'Tamu',
    color: '#6366f1'
  },
  general: {
    label: 'Catatan Umum',
    shortLabel: 'Umum',
    color: '#71717a'
  }
};

const QUICK_TEMPLATES: {
  label: string;
  title: string;
  category: DailyActivityCategory;
  notes: string;
}[] = [
  {
    label: 'Apel & Pembinaan',
    title: 'Apel pagi dan pengecekan kerapian seluruh kamar asrama',
    category: 'event',
    notes: 'Seluruh penghuni hadir lengkap, situasi kondusif dan tertib.'
  },
  {
    label: 'Kerja Bakti',
    title: 'Kerja bakti kebersihan halaman dan ruang belajar bersama',
    category: 'milestone',
    notes: 'Kamar, lorong, dan area taman asrama selesai dibersihkan.'
  },
  {
    label: 'Kunjungan Tamu',
    title: 'Kunjungan koordinasi tamu / wali murid di pos piket asrama',
    category: 'visitor',
    notes: 'Buku tamu tercatat dan diterima langsung oleh petugas piket.'
  },
  {
    label: 'Cek Fasilitas',
    title: 'Pengecekan rutin instalasi listrik, air bersih, dan lampu lorong',
    category: 'facility',
    notes: 'Seluruh fasilitas utama berfungsi normal tanpa kendala.'
  }
];

function getLocalTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCurrentTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const DailyActivityTracker: React.FC<DailyActivityTrackerProps> = ({
  dormList,
  selectedDormFilter,
  searchQuery = '',
  currentUserName
}) => {
  const todayISO = useMemo(() => getLocalTodayISO(), []);

  const [activities, setActivities] = useState<DailyActivityEvent[]>(() =>
    loadDailyActivities()
  );

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState<DailyActivityCategory>('event');
  const [eventTime, setEventTime] = useState(() => getCurrentTimeHHMM());
  const [eventDate, setEventDate] = useState(todayISO);
  const [dormScope, setDormScope] = useState<string>(
    selectedDormFilter === 'ALL' ? 'Semua Asrama' : selectedDormFilter
  );
  const [author, setAuthor] = useState<string>(() => {
    if (currentUserName) return currentUserName;
    try {
      return localStorage.getItem('sr_daily_activity_last_author') || 'Wali Asuh Piket';
    } catch {
      return 'Wali Asuh Piket';
    }
  });

  useEffect(() => {
    if (currentUserName) {
      setAuthor(currentUserName);
    }
  }, [currentUserName]);

  const [dateScope, setDateScope] = useState<'today' | 'all'>('today');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DailyActivityCategory>('all');
  const [recentlyDeleted, setRecentlyDeleted] = useState<DailyActivityEvent | null>(null);
  const [formFeedback, setFormFeedback] = useState<string | null>(null);

  useEffect(() => {
    setDormScope(selectedDormFilter === 'ALL' ? 'Semua Asrama' : selectedDormFilter);
  }, [selectedDormFilter]);

  const persistActivities = (next: DailyActivityEvent[]) => {
    setActivities(next);
    saveDailyActivities(next);
    autoSaveJSONSnapshot();
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const cleanAuthor = author.trim() || currentUserName || 'Wali Asuh Piket';
    try {
      localStorage.setItem('sr_daily_activity_last_author', cleanAuthor);
    } catch {
      // Ignore storage quota errors
    }

    const newItem: DailyActivityEvent = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: eventDate || todayISO,
      time: eventTime || getCurrentTimeHHMM(),
      title: trimmedTitle,
      notes: notes.trim() || undefined,
      category,
      dorm: dormScope || 'Semua Asrama',
      author: cleanAuthor,
      pinned: false,
      createdAt: new Date().toISOString()
    };

    persistActivities([newItem, ...activities]);
    setTitle('');
    setNotes('');
    setEventTime(getCurrentTimeHHMM());
    if (newItem.date !== todayISO) {
      setDateScope('all');
    }
    setFormFeedback('Aktivitas berhasil dicatat ke linimasa harian.');
    window.setTimeout(() => setFormFeedback(null), 3000);
  };

  const handleApplyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setNotes(tpl.notes);
    setCategory(tpl.category);
    setEventTime(getCurrentTimeHHMM());
  };

  const handleTogglePin = (id: string) => {
    const next = activities.map((item) =>
      item.id === id ? { ...item, pinned: !item.pinned } : item
    );
    persistActivities(next);
  };

  const handleDelete = (item: DailyActivityEvent) => {
    const next = activities.filter((a) => a.id !== item.id);
    setRecentlyDeleted(item);
    persistActivities(next);
  };

  const handleUndoDelete = () => {
    if (!recentlyDeleted) return;
    persistActivities([recentlyDeleted, ...activities]);
    setRecentlyDeleted(null);
  };

  const todayCount = useMemo(
    () => activities.filter((a) => a.date === todayISO).length,
    [activities, todayISO]
  );

  const pinnedCount = useMemo(
    () => activities.filter((a) => a.pinned).length,
    [activities]
  );

  const visibleFeed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities
      .filter((item) => {
        if (dateScope === 'today' && item.date !== todayISO) return false;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (
          selectedDormFilter !== 'ALL' &&
          item.dorm &&
          item.dorm !== 'Semua Asrama' &&
          item.dorm !== selectedDormFilter
        ) {
          return false;
        }
        if (q) {
          return (
            item.title.toLowerCase().includes(q) ||
            (item.notes && item.notes.toLowerCase().includes(q)) ||
            item.author.toLowerCase().includes(q) ||
            (item.dorm && item.dorm.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) {
          return a.pinned ? -1 : 1;
        }
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        const timeCmp = b.time.localeCompare(a.time);
        if (timeCmp !== 0) return timeCmp;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [activities, dateScope, todayISO, categoryFilter, selectedDormFilter, searchQuery]);

  return (
    <section
      aria-label="Daily Activity Tracker"
      className="bg-white dark:bg-[#19191E] rounded-[22px] border border-[#EFEFF2] dark:border-white/8 p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1F1F4] dark:border-white/8">
        <div className="space-y-0.5">
          <h3 className="text-[15px] font-semibold text-[#111111] dark:text-white tracking-[-0.01em]">
            Daily Activity Tracker
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Linimasa kejadian &amp; agenda harian asrama</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{todayCount} hari ini</span>
            {pinnedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{pinnedCount} disematkan</span>
              </>
            )}
          </div>
        </div>

        {/* Scope Switcher */}
        <div
          role="tablist"
          aria-label="Rentang waktu linimasa aktivitas"
          className="grid grid-cols-2 sm:inline-flex items-center gap-0.5 p-1 bg-[#F4F4F6] dark:bg-white/[0.06] rounded-xl w-full sm:w-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={dateScope === 'today'}
            onClick={() => setDateScope('today')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer text-center ${
              dateScope === 'today'
                ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white font-semibold shadow-2xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            Hari Ini ({todayCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={dateScope === 'all'}
            onClick={() => setDateScope('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer text-center ${
              dateScope === 'all'
                ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white font-semibold shadow-2xs'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            Semua ({activities.length})
          </button>
        </div>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 5 COLS: Fast Staff Input */}
        <form
          onSubmit={handleAddActivity}
          className="lg:col-span-5 space-y-4 lg:pr-6 lg:border-r lg:border-[#F1F1F4] dark:lg:border-white/8"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="daily-activity-title"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Peristiwa atau Tonggak Kegiatan
            </label>
            <input
              id="daily-activity-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Persiapan lomba kebersihan kamar, kedatangan logistik..."
              required
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#ECECF0] dark:border-white/10 text-xs text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:bg-white dark:focus:bg-white/[0.08] focus:border-[#111111] dark:focus:border-white/30 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="daily-activity-notes"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Catatan Singkat <span className="font-normal text-zinc-400">(opsional)</span>
            </label>
            <textarea
              id="daily-activity-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ringkasan situasi, tindak lanjut, atau pihak yang terlibat..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#ECECF0] dark:border-white/10 text-xs text-[#111111] dark:text-white placeholder:text-zinc-400 focus:outline-none focus:bg-white dark:focus:bg-white/[0.08] focus:border-[#111111] dark:focus:border-white/30 transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="daily-activity-category"
                className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
              >
                Kategori
              </label>
              <select
                id="daily-activity-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as DailyActivityCategory)}
                className="w-full px-3 py-2 min-h-[38px] rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#ECECF0] dark:border-white/10 text-xs font-medium text-[#111111] dark:text-white focus:outline-none focus:bg-white dark:focus:bg-white/[0.08] focus:border-[#111111]"
              >
                {(Object.keys(CATEGORY_META) as DailyActivityCategory[]).map((key) => (
                  <option key={key} value={key} className="text-zinc-900">
                    {CATEGORY_META[key].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="daily-activity-dorm"
                className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
              >
                Unit Asrama
              </label>
              <select
                id="daily-activity-dorm"
                value={dormScope}
                onChange={(e) => setDormScope(e.target.value)}
                className="w-full px-3 py-2 min-h-[38px] rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#ECECF0] dark:border-white/10 text-xs font-medium text-[#111111] dark:text-white focus:outline-none focus:bg-white dark:focus:bg-white/[0.08] focus:border-[#111111]"
              >
                <option value="Semua Asrama" className="text-zinc-900">Semua Asrama</option>
                {dormList.map((dorm) => (
                  <option key={dorm} value={dorm} className="text-zinc-900">
                    Asrama {dorm}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="daily-activity-time"
                className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
              >
                Waktu
              </label>
              <input
                id="daily-activity-time"
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className="w-full px-3 py-2 min-h-[38px] rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#ECECF0] dark:border-white/10 text-xs font-mono tabular-nums text-[#111111] dark:text-white focus:outline-none focus:bg-white dark:focus:bg-white/[0.08] focus:border-[#111111]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="daily-activity-author"
                className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400"
              >
                Dicatat Oleh
              </label>
              <input
                id="daily-activity-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Nama petugas"
                className="w-full px-3 py-2 min-h-[38px] rounded-xl bg-[#F7F7F9] dark:bg-white/[0.05] border border-[#ECECF0] dark:border-white/10 text-xs text-[#111111] dark:text-white focus:outline-none focus:bg-white dark:focus:bg-white/[0.08] focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Quick-Fill Presets */}
          <div className="space-y-1.5 pt-0.5">
            <p className="text-[11px] font-medium text-zinc-400">Isi cepat agenda rutin:</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F7F7F9] dark:bg-white/[0.06] hover:bg-[#ECECF0] dark:hover:bg-white/12 border border-[#ECECF0] dark:border-white/10 text-zinc-700 dark:text-zinc-200 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-[#F1F1F4] dark:border-white/8">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              <input
                type="date"
                aria-label="Tanggal aktivitas"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="text-xs font-mono tabular-nums text-zinc-600 dark:text-zinc-300 bg-transparent border-none focus:outline-none cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={!title.trim()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-[38px] rounded-xl bg-[#111111] hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed text-white dark:text-[#111111] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Catat Aktivitas</span>
            </button>
          </div>

          {formFeedback && (
            <p className="text-xs font-medium text-[#4D7C0F] dark:text-lime-400" role="status">
              {formFeedback}
            </p>
          )}
        </form>

        {/* RIGHT 7 COLS: Running Chronological Feed */}
        <div className="lg:col-span-7 space-y-3">
          {/* Single-line scrollable category filter bar */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 p-1 bg-[#F4F4F6] dark:bg-white/[0.06] rounded-xl overflow-x-auto no-scrollbar max-w-full">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white font-semibold shadow-2xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                Semua
              </button>
              {(Object.keys(CATEGORY_META) as DailyActivityCategory[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryFilter(key)}
                  className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === key
                      ? 'bg-white dark:bg-white/15 text-[#111111] dark:text-white font-semibold shadow-2xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white'
                  }`}
                >
                  {CATEGORY_META[key].shortLabel}
                </button>
              ))}
            </div>

            <span className="text-xs text-zinc-400 tabular-nums shrink-0 hidden sm:inline">
              {visibleFeed.length} catatan
            </span>
          </div>

          {/* Undo Banner */}
          {recentlyDeleted && (
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs">
              <span className="truncate">
                Catatan &ldquo;{recentlyDeleted.title}&rdquo; dihapus.
              </span>
              <button
                type="button"
                onClick={handleUndoDelete}
                className="inline-flex items-center gap-1 font-semibold text-lime-300 dark:text-lime-700 hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Batalkan</span>
              </button>
            </div>
          )}

          {/* Running Feed List */}
          {visibleFeed.length === 0 ? (
            <div className="py-10 px-6 text-center rounded-2xl bg-[#F7F7F9] dark:bg-white/[0.03] border border-dashed border-[#E4E4E7] dark:border-white/12 space-y-2.5">
              <p className="text-xs font-semibold text-[#111111] dark:text-zinc-200">
                {dateScope === 'today'
                  ? 'Belum ada catatan aktivitas harian untuk hari ini'
                  : 'Belum ada catatan aktivitas yang cocok dengan filter'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                Catat agenda rutin, kunjungan tamu, pengecekan fasilitas, atau tonggak kegiatan asrama di panel sebelah kiri.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleApplyTemplate(QUICK_TEMPLATES[0])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Gunakan Contoh Cepat</span>
                </button>
                {dateScope === 'today' && activities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDateScope('all')}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-white/10 border border-[#E4E4E7] dark:border-white/15 text-[#111111] dark:text-white text-xs font-medium hover:bg-[#F4F4F6] transition-colors cursor-pointer"
                  >
                    Lihat Semua Hari ({activities.length})
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {visibleFeed.map((item) => {
                const meta = CATEGORY_META[item.category] || CATEGORY_META.general;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-[#FAFAFC] dark:bg-white/[0.03] border border-[#EFEFF2] dark:border-white/8 flex items-start justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {/* Time Column */}
                      <div className="w-11 shrink-0 pt-0.5 text-right">
                        <span className="font-mono text-xs font-semibold text-[#111111] dark:text-white tabular-nums">
                          {item.time}
                        </span>
                        {dateScope === 'all' && (
                          <span className="block text-[10px] text-zinc-400 tabular-nums mt-0.5">
                            {item.date === todayISO ? 'Hari ini' : formatDateIndonesian(item.date)}
                          </span>
                        )}
                      </div>

                      {/* Event Content */}
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs sm:text-[13px] font-semibold text-[#111111] dark:text-white leading-snug">
                            {item.title}
                          </h4>
                          {item.pinned && (
                            <span className="text-[11px] font-semibold text-[#65A30D] dark:text-lime-400">
                              · Disematkan
                            </span>
                          )}
                        </div>

                        {item.notes && (
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                            {item.notes}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                          <span className="font-medium text-zinc-600 dark:text-zinc-300">{meta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.dorm || 'Semua Asrama'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.author}</span>
                          {dateScope === 'today' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3" />
                                {formatDateIndonesian(item.date)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(item.id)}
                        title={item.pinned ? 'Lepas sematan' : 'Sematkan di atas'}
                        aria-label={item.pinned ? 'Lepas sematan' : 'Sematkan di atas'}
                        className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                          item.pinned
                            ? 'border-lime-400/60 bg-lime-100/70 dark:bg-lime-500/15 text-[#4D7C0F] dark:text-lime-300'
                            : 'border-[#ECECF0] dark:border-white/10 text-zinc-400 hover:text-[#111111] dark:hover:text-white hover:bg-white dark:hover:bg-white/10'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Hapus catatan aktivitas"
                        aria-label="Hapus catatan aktivitas"
                        className="w-7 h-7 rounded-full border border-[#ECECF0] dark:border-white/10 flex items-center justify-center text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
