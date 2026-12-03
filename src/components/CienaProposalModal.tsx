import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Award,
  Layers,
  MessageSquare,
  Presentation,
  CheckCircle2,
  Volume2
} from 'lucide-react';
import {
  CIENA_PITCH_SLIDES,
  CIENA_JURY_QA,
  downloadCienaProposalDoc,
  printCienaProposalDoc
} from '../services/cienaProposalDocGenerator';

interface CienaProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  presenterName?: string;
  onShowToast?: (title: string, message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
}

export const CienaProposalModal: React.FC<CienaProposalModalProps> = ({
  isOpen,
  onClose,
  presenterName,
  onShowToast
}) => {
  const [activeView, setActiveView] = useState<'slides' | 'matrix' | 'qa'>('slides');
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPitchFullscreen, setIsPitchFullscreen] = useState(false);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);
  const [isExportingDoc, setIsExportingDoc] = useState(false);

  const currentSlide = CIENA_PITCH_SLIDES[slideIdx] || CIENA_PITCH_SLIDES[0];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPitchFullscreen) {
          setIsPitchFullscreen(false);
        } else {
          onClose();
        }
      } else if (activeView === 'slides' && e.key === 'ArrowRight') {
        setSlideIdx((prev) => Math.min(CIENA_PITCH_SLIDES.length - 1, prev + 1));
      } else if (activeView === 'slides' && e.key === 'ArrowLeft') {
        setSlideIdx((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isPitchFullscreen, activeView, onClose]);

  if (!isOpen) return null;

  const handleDownloadDoc = async () => {
    setIsExportingDoc(true);
    try {
      const fileName = await downloadCienaProposalDoc({ presenterName });
      onShowToast?.(
        'Proposal Lomba Siap',
        `File ${fileName} berhasil diunduh dalam format Word (.DOC) siap cetak.`,
        'success'
      );
    } catch {
      onShowToast?.('Gagal Mengunduh', 'Terjadi kendala saat membuat file proposal .DOC.', 'error');
    } finally {
      setIsExportingDoc(false);
    }
  };

  const handlePrintPdf = async () => {
    try {
      await printCienaProposalDoc({ presenterName });
      onShowToast?.(
        'Dialog Cetak Dibuka',
        'Pilih "Save as PDF" atau printer Anda untuk menyimpan proposal ukuran A4.',
        'info'
      );
    } catch {
      onShowToast?.('Gagal Mencetak', 'Browser tidak dapat membuka dialog cetak otomatis.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-2 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
        onClick={() => {
          if (!isPitchFullscreen) onClose();
        }}
      />

      <div
        className={`relative z-10 flex flex-col overflow-hidden bg-white dark:bg-[#0d172c] border border-slate-200 dark:border-slate-700/60 shadow-2xl transition-all ${
          isPitchFullscreen
            ? 'w-screen h-dvh rounded-none'
            : 'w-full max-w-6xl max-h-[92dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        {/* Top Bar */}
        <div className="bg-gradient-to-r from-[#172e50] via-[#1e3a8a] to-[#0f172a] text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/17525715352913_37e341b6.png"
              alt="Logo Sekolah Rakyat"
              referrerPolicy="no-referrer"
              className="w-10 h-10 object-contain rounded-xl bg-white/10 border border-white/20 p-1 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-sky-200 font-medium">
                <span>Ciena Solutions Challenge</span>
                <span aria-hidden="true">·</span>
                <span>UNESCO Challenge-Based Learning</span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                Proposal &amp; Dek Presentasi Lomba Sekolah Rakyat 31
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadDoc}
              disabled={isExportingDoc}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-900 hover:bg-blue-50 text-xs font-bold transition whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-blue-700" />
              <span>{isExportingDoc ? 'Menyusun...' : 'Unduh Proposal (.DOC)'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold transition whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cetak / PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Proposal"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Sub-Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveView('slides')}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                activeView === 'slides'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Slide Presentasi (8)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('matrix')}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                activeView === 'matrix'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Matriks CBL (Engage–Investigate–Act)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('qa')}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                activeView === 'qa'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Tanya-Jawab Juri</span>
            </button>
          </div>

          {activeView === 'slides' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSpeakerNotes((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                <span>{showSpeakerNotes ? 'Sembunyikan Naskah' : 'Tampilkan Naskah'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPitchFullscreen((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg bg-[#172e50] text-white hover:bg-[#1e3a8a] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {isPitchFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
                <span>{isPitchFullscreen ? 'Keluar Layar Penuh' : 'Mode Presentasi'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Content Viewport */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeView === 'slides' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Slide Selector Rail */}
              <div className="lg:col-span-3 space-y-1.5 order-2 lg:order-1">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 px-1 pb-1">
                  Daftar Slide (Tekan ← / →)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
                  {CIENA_PITCH_SLIDES.map((slide, idx) => {
                    const active = idx === slideIdx;
                    return (
                      <button
                        key={slide.number}
                        type="button"
                        onClick={() => setSlideIdx(idx)}
                        className={`text-left px-3 py-2.5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-slate-900 dark:text-white'
                            : 'bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-blue-700 dark:text-sky-400 font-bold">
                          <span>Slide {slide.number}</span>
                          <span className="font-sans font-medium truncate ml-2">{slide.phase}</span>
                        </div>
                        <div className="text-xs font-bold truncate mt-0.5">{slide.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Slide Canvas + Presenter Notes */}
              <div className="lg:col-span-9 space-y-4 order-1 lg:order-2">
                <div className="rounded-2xl bg-gradient-to-br from-[#172e50] via-[#1e3a8a] to-[#0f172a] text-white p-6 sm:p-8 border border-blue-900/50 shadow-xl min-h-[340px] flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-sky-200 font-medium border-b border-white/15 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums font-bold text-white">
                          Slide {currentSlide.number} / 08
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{currentSlide.phase}</span>
                      </div>
                      <span>SAHABAT ASRAMA — SR 31 Palembang</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug">
                        {currentSlide.title}
                      </h3>
                      <p className="text-sm sm:text-base text-sky-100/90 font-medium leading-relaxed">
                        {currentSlide.headline}
                      </p>
                    </div>

                    <ul className="space-y-2.5 pt-1">
                      {currentSlide.bullets.map((bullet, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2.5 text-sm text-slate-100 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0 mt-1" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="text-sky-200">
                      <strong className="text-white">Bukti Nyata di Aplikasi:</strong> {currentSlide.visualProof}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSlideIdx((p) => Math.max(0, p - 1))}
                        disabled={slideIdx === 0}
                        className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Prev</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((p) => Math.min(CIENA_PITCH_SLIDES.length - 1, p + 1))}
                        disabled={slideIdx === CIENA_PITCH_SLIDES.length - 1}
                        className="px-3 py-1.5 rounded-lg bg-white text-slate-900 hover:bg-blue-50 font-bold disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {showSpeakerNotes && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/60 p-4 sm:p-5 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-sky-300">
                      <Award className="w-4 h-4" />
                      <span>Naskah Bicara Presenter (Talking Points Slide {currentSlide.number})</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      “{currentSlide.speakerScript}”
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeView === 'matrix' && (
            <div className="space-y-5 max-w-4xl mx-auto">
              <div className="rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 p-5 space-y-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Mengapa Aplikasi Kita Menjawab Langsung Poster Ciena Solutions Challenge (UNESCO)?
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Dalam tantangan resmi UNESCO Indonesia, tim diminta menerapkan metode <strong>Challenge-Based Learning (Engage, Investigate, Act)</strong> untuk merancang solusi nyata menggunakan perangkat digital maupun materi media. Aplikasi <strong>SAHABAT ASRAMA</strong> memenuhi ketiga fase tersebut sekaligus membuktikan dampak sosial langsung bagi siswa keluarga prasejahtera di Sekolah Rakyat.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-5 space-y-2.5">
                  <div className="text-xs font-mono font-bold text-blue-700 dark:text-sky-400">01 · ENGAGE</div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Gagasan Besar &amp; Pertanyaan Esensial
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong>Gagasan Besar:</strong> Pengasuhan asrama 24 jam yang aman, bebas kekerasan, dan menjaga kesehatan mental siswa rentan.<br /><br />
                    <strong>Pertanyaan:</strong> Bagaimana memastikan tidak ada siswa sakit, stres, atau izin yang luput dari pengawasan di tengah pergantian 3 shift pengasuh pada 6 gedung asrama?
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-5 space-y-2.5">
                  <div className="text-xs font-mono font-bold text-blue-700 dark:text-sky-400">02 · INVESTIGATE</div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Telaah Masalah Nyata Asrama
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Riset bersama 18 petugas menemukan: informasi buku piket terputus saat ganti shift, antrean panjang absen sholat manual, lambatnya deteksi kecemasan/konflik siswa, dan perbedaan standar pelanggaran antar asrama.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-5 space-y-2.5">
                  <div className="text-xs font-mono font-bold text-blue-700 dark:text-sky-400">03 · ACT</div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Produk Digital &amp; Materi Media
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Solusi nyata: Scan Wajah AI multi-kamera HP, Handover Shift Digital PDF, Portal Psikologi Radar + Misi 7 Hari, Generator Surat Dinas, 3 Video Ilustrasi HD, Buku Panduan Naskah Dinas (.DOC), dan siap export APK Android Studio.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeView === 'qa' && (
            <div className="space-y-3.5 max-w-4xl mx-auto">
              <div className="pb-1">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Simulasi Tanya-Jawab Dewan Juri (Q&amp;A Defense)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Gunakan poin jawaban terstruktur ini saat sesi tanya-jawab presentasi lomba.
                </p>
              </div>
              {CIENA_JURY_QA.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-4 sm:p-5 space-y-2"
                >
                  <div className="text-xs font-mono font-bold text-blue-700 dark:text-sky-400">
                    Pertanyaan Juri #{idx + 1}
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{item.q}</h4>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
