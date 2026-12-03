import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Brain,
  Sparkles,
  HeartHandshake,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  X,
  Search,
  BookOpen,
  ArrowRight,
  RefreshCw,
  Activity,
  Zap,
  LayoutGrid,
  Award,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Student, PsychologicalAssessment, PsychologicalTestType } from '../types';
import {
  PSYCHOLOGICAL_TESTS,
  calculateAssessmentResult,
} from '../services/psychologicalBattery';
import { PsychologyRadarVisual } from './PsychologyRadarVisual';

interface StudentAssessmentPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  onSaveAssessment: (assessment: PsychologicalAssessment) => void;
  preselectedStudentId?: string;
  onShowToast: (title: string, message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
}

export const StudentAssessmentPortalModal: React.FC<StudentAssessmentPortalModalProps> = ({
  isOpen,
  onClose,
  students,
  onSaveAssessment,
  preselectedStudentId,
  onShowToast,
}) => {
  const [step, setStep] = useState<'select_student' | 'taking_test' | 'result_feedback'>(
    preselectedStudentId ? 'taking_test' : 'select_student'
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string>(preselectedStudentId || '');
  const [selectedTestType, setSelectedTestType] = useState<PsychologicalTestType>('sdq_25');
  const [searchStudentQuery, setSearchStudentQuery] = useState('');

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [completedAssessment, setCompletedAssessment] = useState<PsychologicalAssessment | null>(null);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [showQuestionMap, setShowQuestionMap] = useState<boolean>(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const testDef = PSYCHOLOGICAL_TESTS[selectedTestType];

  useEffect(() => {
    if (preselectedStudentId) {
      setSelectedStudentId(preselectedStudentId);
    }
  }, [preselectedStudentId]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const currentStudent = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId);
  }, [students, selectedStudentId]);

  const filteredStudents = useMemo(() => {
    if (!searchStudentQuery.trim()) return students.slice(0, 12);
    const q = searchStudentQuery.toLowerCase();
    return students
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.dorm.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [students, searchStudentQuery]);

  if (!isOpen) return null;

  const totalQuestions = testDef.questions.length;
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round((answeredCount / Math.max(1, totalQuestions)) * 100);

  const handleStartTest = () => {
    if (!currentStudent) {
      onShowToast('Pilih Nama Terlebih Dahulu', 'Silakan pilih nama siswa sebelum memulai tes.', 'warning');
      return;
    }
    setAnswers({});
    setCurrentQuestionIndex(0);
    setShowQuestionMap(false);
    setStep('taking_test');
  };

  const handleSelectAnswer = (questionId: string, value: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));

    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
    }

    if (autoAdvance && currentQuestionIndex < totalQuestions - 1) {
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        setCurrentQuestionIndex((prev) => Math.min(totalQuestions - 1, prev + 1));
      }, 260);
    }
  };

  const handleFinishTest = () => {
    if (answeredCount < totalQuestions) {
      const unansweredIndex = testDef.questions.findIndex((q) => answers[q.id] === undefined);
      if (unansweredIndex !== -1) {
        setCurrentQuestionIndex(unansweredIndex);
        onShowToast(
          'Pertanyaan Belum Lengkap',
          `Masih ada pertanyaan yang belum dijawab (No. ${unansweredIndex + 1}). Silakan lengkapi ya!`,
          'warning'
        );
        return;
      }
    }

    if (!currentStudent) return;

    const result = calculateAssessmentResult(
      selectedTestType,
      answers,
      {
        id: currentStudent.id,
        name: currentStudent.name,
        class: currentStudent.class,
        dorm: currentStudent.dorm,
      },
      'student',
      currentStudent.name
    );

    onSaveAssessment(result);
    setCompletedAssessment(result);
    setStep('result_feedback');
    onShowToast(
      'Tes Berhasil Disimpan',
      'Skor dan saran multi-variabel kamu sudah siap dilihat!',
      'success'
    );
  };

  const currentQuestion = testDef.questions[currentQuestionIndex];
  const isCurrentAnswered = currentQuestion && answers[currentQuestion.id] !== undefined;
  const currentDimension = testDef.dimensions.find(
    (d) => d.key === currentQuestion?.dimensionKey
  );

  const milestoneMessage =
    progressPercent >= 75
      ? 'Sedikit lagi selesai! Tetap jujur pada perasaanmu ya.'
      : progressPercent >= 50
      ? 'Sudah setengah jalan! Kamu hebat mengenali dirimu sendiri.'
      : progressPercent >= 25
      ? 'Awal yang keren! Teruskan menjawab dengan santai.'
      : null;

  const testCards: Array<{
    type: PsychologicalTestType;
    icon: typeof Brain;
    duration: string;
    accentBg: string;
    accentBorder: string;
    iconTone: string;
  }> = [
    {
      type: 'sdq_25',
      icon: Brain,
      duration: '25 Soal · ±10 mnt',
      accentBg: 'bg-blue-50/85',
      accentBorder: 'border-blue-600 ring-1 ring-blue-500/40',
      iconTone: 'bg-blue-100 text-blue-700',
    },
    {
      type: 'resilience_growth_20',
      icon: HeartHandshake,
      duration: '20 Soal · ±7 mnt',
      accentBg: 'bg-emerald-50/85',
      accentBorder: 'border-emerald-600 ring-1 ring-emerald-500/40',
      iconTone: 'bg-emerald-100 text-emerald-700',
    },
    {
      type: 'mmpi_tni_polri',
      icon: Activity,
      duration: '100 Soal · ±40 mnt',
      accentBg: 'bg-indigo-50/85',
      accentBorder: 'border-indigo-600 ring-1 ring-indigo-500/40',
      iconTone: 'bg-indigo-100 text-indigo-700',
    },
  ];

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-md overflow-y-auto overflow-x-hidden">
      <div className="min-h-full w-full flex items-start md:items-center justify-center p-2.5 sm:p-5 py-4">
        <div
          className={`bg-white rounded-3xl w-full shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-200 my-auto transition-all ${
            step === 'result_feedback' ? 'max-w-4xl' : 'max-w-2xl'
          }`}
        >
          {/* Top Royal Navy Header Bar */}
          <div className="bg-gradient-to-r from-[#172e50] via-[#1e3a8a] to-blue-700 px-4 sm:px-6 py-4 text-white flex items-center justify-between gap-3 shrink-0 shadow-md">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-sky-200 shrink-0">
                <Brain className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-sm sm:text-base leading-tight tracking-tight truncate">
                    Pojok Asesmen &amp; Profil Psikologi Siswa
                  </h2>
                </div>
                <p className="text-[11px] sm:text-xs text-sky-100/90 font-medium truncate">
                  Skor Interaktif, Peta Radar Variabel &amp; Saran Personal Sekolah Rakyat 31
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-sky-100 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
              title="Tutup Portal"
              aria-label="Tutup Portal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content Body */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 bg-slate-50/70">
            {/* STEP 1: SELECT STUDENT & TEST */}
            {step === 'select_student' && (
              <div className="space-y-5">
                {/* Empathetic Intro Banner */}
                <div className="bg-gradient-to-br from-blue-50 to-sky-50/70 border border-blue-200/80 p-4 rounded-2xl flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <Sparkles className="w-4.5 h-4.5" />
                  </div>
                  <div className="text-xs text-slate-700 leading-relaxed">
                    <p className="font-extrabold text-sm mb-1 text-slate-900">
                      Halo Siswa Sekolah Rakyat!
                    </p>
                    <p>
                      Ini bukan ujian nilai hafalan dan <strong>tidak ada jawaban benar atau salah</strong>. Setelah selesai, kamu akan langsung melihat <strong>Skor Indeks Kesejahteraan (0–100)</strong>, <strong>Peta Radar Variabel</strong>, saran khusus berdasarkan kombinasi variabelmu, serta <strong>Misi Positif 7 Hari</strong>.
                    </p>
                  </div>
                </div>

                {/* Step 1.1: Choose Student */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">
                    1. Pilih Nama Kamu (Siswa)
                  </label>
                  <div className="relative mb-2.5">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Ketik nama kamu, NISN, atau nama asrama..."
                      value={searchStudentQuery}
                      onChange={(e) => setSearchStudentQuery(e.target.value)}
                      className="w-full min-h-[42px] bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-600 shadow-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200">
                    {filteredStudents.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center col-span-2 py-5">
                        Nama siswa tidak ditemukan. Coba ketik kata kunci lain.
                      </p>
                    ) : (
                      filteredStudents.map((s) => {
                        const active = selectedStudentId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedStudentId(s.id)}
                            className={`text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer ${
                              active
                                ? 'bg-blue-50 border-blue-600 shadow-xs ring-1 ring-blue-500/50'
                                : 'bg-white border-slate-200 hover:border-blue-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                                {s.name}
                              </p>
                              <p className="text-[10.5px] text-slate-500 truncate mt-0.5">
                                Kelas {s.class} · {s.dorm}
                              </p>
                            </div>
                            {active && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Step 1.2: Choose Psychological Test Battery */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">
                    2. Pilih Paket Tes Psikologi &amp; Variabel yang Diukur
                  </label>
                  <div className="grid grid-cols-1 gap-2.5">
                    {testCards.map((card) => {
                      const def = PSYCHOLOGICAL_TESTS[card.type];
                      const Icon = card.icon;
                      const isSelected = selectedTestType === card.type;
                      return (
                        <button
                          key={card.type}
                          type="button"
                          onClick={() => setSelectedTestType(card.type)}
                          className={`text-left p-3.5 sm:p-4 rounded-2xl border transition cursor-pointer flex items-start gap-3.5 ${
                            isSelected
                              ? `${card.accentBg} ${card.accentBorder} shadow-xs`
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className={`p-2.5 rounded-xl shrink-0 ${card.iconTone}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="font-extrabold text-xs sm:text-sm text-slate-900">
                                {def.title}
                              </h3>
                              <span className="text-[10.5px] font-bold text-slate-600">
                                {card.duration}
                              </span>
                            </div>
                            <p className="text-[11.5px] text-slate-600 mt-1 leading-snug">
                              {def.description}
                            </p>
                            <p className="text-[10.5px] font-semibold text-blue-700 mt-2">
                              Variabel ({def.dimensions.length}):{' '}
                              <span className="text-slate-600 font-medium">
                                {def.dimensions
                                  .slice(0, 5)
                                  .map((d) => d.name.split('(')[0].trim())
                                  .join(' · ')}
                                {def.dimensions.length > 5 ? ` +${def.dimensions.length - 5} lainnya` : ''}
                              </span>
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Start Button */}
                <div className="pt-1">
                  <button
                    type="button"
                    disabled={!currentStudent}
                    onClick={handleStartTest}
                    className={`w-full min-h-[48px] font-extrabold text-sm py-3.5 rounded-2xl transition flex items-center justify-center gap-2 text-white shadow-lg cursor-pointer ${
                      currentStudent
                        ? 'bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700 active:scale-[0.99] shadow-blue-900/25'
                        : 'bg-slate-300 cursor-not-allowed text-slate-500 shadow-none'
                    }`}
                  >
                    <span>Mulai Mengerjakan Tes</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: TAKING TEST (INTERACTIVE & ENGAGING) */}
            {step === 'taking_test' && currentQuestion && (
              <div className="space-y-4">
                {/* Progress, Auto-Advance & Question Map Bar */}
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-700 min-w-0">
                      <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="truncate">
                        <strong className="text-slate-900">{currentStudent?.name}</strong>{' '}
                        <span className="text-slate-400 font-medium">({currentStudent?.dorm})</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setAutoAdvance((prev) => !prev)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                          autoAdvance
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                        title="Otomatis lanjut ke soal berikutnya setelah memilih jawaban"
                      >
                        <Zap className="w-3 h-3" />
                        <span>Lanjut Otomatis: {autoAdvance ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowQuestionMap((prev) => !prev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                      >
                        <LayoutGrid className="w-3 h-3" />
                        <span>
                          {currentQuestionIndex + 1}/{totalQuestions}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Smooth Progress Bar */}
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-[#1e3a8a] via-blue-600 to-sky-400 h-full transition-all duration-300 rounded-full"
                      style={{ width: `${Math.max(4, progressPercent)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Terjawab <strong className="text-slate-800">{answeredCount}</strong> dari{' '}
                      {totalQuestions} soal ({progressPercent}%)
                    </span>
                    {currentDimension && (
                      <span className="font-semibold text-blue-700 truncate max-w-[220px]">
                        Variabel: {currentDimension.name.split('(')[0].trim()}
                      </span>
                    )}
                  </div>

                  {/* Optional Quick Question Map */}
                  {showQuestionMap && (
                    <div className="pt-2 border-t border-slate-100 grid grid-cols-10 gap-1 max-h-28 overflow-y-auto">
                      {testDef.questions.map((q, idx) => {
                        const isAns = answers[q.id] !== undefined;
                        const isCur = idx === currentQuestionIndex;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => {
                              setCurrentQuestionIndex(idx);
                              setShowQuestionMap(false);
                            }}
                            className={`h-7 rounded-lg text-[10.5px] font-bold transition cursor-pointer ${
                              isCur
                                ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                                : isAns
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Motivational Milestone Strip */}
                {milestoneMessage && (
                  <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{milestoneMessage}</span>
                  </div>
                )}

                {/* Animated Question Card */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentQuestion.id}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-md space-y-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#172e50] to-blue-700 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        {currentQuestion.number}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm sm:text-base font-extrabold text-slate-900 leading-relaxed">
                          "{currentQuestion.text}"
                        </p>
                        {currentQuestion.hint && (
                          <p className="text-xs text-slate-500 italic mt-1.5">
                            Catatan: {currentQuestion.hint}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Interactive Tactile Options */}
                    <div className="space-y-2.5 pt-1">
                      {currentQuestion.options.map((option) => {
                        const isSelected = answers[currentQuestion.id] === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleSelectAnswer(currentQuestion.id, option.value)}
                            className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 active:scale-[0.99] ${
                              isSelected
                                ? 'bg-blue-50 border-blue-600 text-blue-950 font-bold shadow-sm ring-2 ring-blue-400/50'
                                : 'bg-slate-50/80 border-slate-200 hover:bg-blue-50/40 text-slate-700 hover:border-blue-300'
                            }`}
                          >
                            <div className="text-xl shrink-0">{option.emoji || '•'}</div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-bold">{option.label}</p>
                              {option.description && (
                                <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                                  {option.description}
                                </p>
                              )}
                            </div>
                            {isSelected && (
                              <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    disabled={currentQuestionIndex === 0}
                    onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                      currentQuestionIndex === 0
                        ? 'text-slate-300 cursor-not-allowed'
                        : 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer shadow-xs'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Sebelumnya</span>
                  </button>

                  {currentQuestionIndex < totalQuestions - 1 ? (
                    <button
                      type="button"
                      disabled={!isCurrentAnswered}
                      onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                      className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition text-white shadow-sm cursor-pointer ${
                        isCurrentAnswered
                          ? 'bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700'
                          : 'bg-slate-300 cursor-not-allowed text-slate-500 shadow-none'
                      }`}
                    >
                      <span>Pertanyaan Berikutnya</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleFinishTest}
                      className="px-6 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition bg-emerald-600 hover:bg-emerald-700 text-white shadow-md cursor-pointer active:scale-95"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Lihat Skor &amp; Saran Saya</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: RICH SCORE GAUGE, RADAR & MULTI-VARIABLE ADVICE */}
            {step === 'result_feedback' && completedAssessment && (
              <div className="space-y-4">
                {/* Warm Celebration Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
                      Hasil Asesmen Tersimpan · {completedAssessment.testTitle}
                    </p>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5 truncate">
                      Terima Kasih, Ananda {completedAssessment.studentName}!
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Kelas {completedAssessment.studentClass} · {completedAssessment.studentDorm} ·{' '}
                      {completedAssessment.overallStatusLabel}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('select_student');
                        setCompletedAssessment(null);
                        setAnswers({});
                      }}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Tes Lain</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-blue-600 hover:from-[#172e50] hover:to-blue-700 text-white text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap"
                    >
                      Selesai
                    </button>
                  </div>
                </div>

                {/* Full Interactive Multi-Variable Score, Radar Chart & Advice Dashboard */}
                <PsychologyRadarVisual
                  assessment={completedAssessment}
                  viewerMode="student"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
