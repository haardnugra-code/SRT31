import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Award,
  TrendingUp,
  Target,
  Users,
  HeartHandshake,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ShieldCheck,
  Compass,
  Layers,
} from 'lucide-react';
import { PsychologicalAssessment } from '../types';
import {
  buildRichPsychologyProfile,
  RichDimensionVariable,
} from '../services/psychologyRichProfile';

interface PsychologyRadarVisualProps {
  assessment: PsychologicalAssessment;
  viewerMode?: 'student' | 'staff';
}

export const PsychologyRadarVisual: React.FC<PsychologyRadarVisualProps> = ({
  assessment,
  viewerMode = 'student',
}) => {
  const profile = useMemo(() => buildRichPsychologyProfile(assessment), [assessment]);
  const [activeTab, setActiveTab] = useState<'variables' | 'cross' | 'roles' | 'missions'>('variables');
  const [hoveredVarKey, setHoveredVarKey] = useState<string | null>(null);
  const [completedMissions, setCompletedMissions] = useState<Record<string, boolean>>({});

  // Radar SVG geometry (take up to 8 dimensions cleanly for polygon readability)
  const radarVars: RichDimensionVariable[] = useMemo(() => {
    if (profile.variables.length <= 8) return profile.variables;
    // For MMPI 13 scales, plot the 8 most informative scales (highest deviation + key stability scales)
    const sorted = [...profile.variables].sort((a, b) => a.healthPercent - b.healthPercent);
    return sorted.slice(0, 8);
  }, [profile.variables]);

  const cx = 150;
  const cy = 140;
  const maxR = 92;
  const levels = [0.25, 0.5, 0.75, 1];

  const getPoint = (index: number, total: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / Math.max(3, total) - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const polygonPoints = radarVars
    .map((v, i) => {
      const p = getPoint(i, radarVars.length, Math.max(0.14, v.healthPercent / 100));
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  // Circular score gauge math
  const gaugeRadius = 46;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference * (1 - Math.min(100, Math.max(0, profile.wellnessIndex)) / 100);

  const accentPalette = {
    emerald: {
      ring: '#10b981',
      bg: 'from-[#0f2b2d] via-[#134e4a] to-[#0f172a]',
      badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
      radarFill: 'rgba(16, 185, 129, 0.24)',
      radarStroke: '#10b981',
    },
    blue: {
      ring: '#38bdf8',
      bg: 'from-[#172e50] via-[#1e3a8a] to-[#0f172a]',
      badge: 'bg-sky-500/20 text-sky-200 border-sky-400/35',
      radarFill: 'rgba(37, 99, 235, 0.22)',
      radarStroke: '#2563eb',
    },
    amber: {
      ring: '#f59e0b',
      bg: 'from-[#1f2937] via-[#78350f] to-[#0f172a]',
      badge: 'bg-amber-500/20 text-amber-200 border-amber-400/35',
      radarFill: 'rgba(245, 158, 11, 0.22)',
      radarStroke: '#d97706',
    },
    rose: {
      ring: '#fb7185',
      bg: 'from-[#1f1d2e] via-[#881337] to-[#0f172a]',
      badge: 'bg-rose-500/20 text-rose-200 border-rose-400/35',
      radarFill: 'rgba(225, 29, 72, 0.22)',
      radarStroke: '#e11d48',
    },
  }[profile.persona.accent];

  const hoveredVar = radarVars.find((v) => v.key === hoveredVarKey) || null;

  const toggleMission = (day: string) => {
    setCompletedMissions((prev) => ({ ...prev, [day]: !prev[day] }));
  };

  return (
    <div className="space-y-4 text-left">
      {/* 1. HERO SCORE GAUGE + PERSONA + RADAR CHART */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Left: Animated Score Gauge & Persona */}
        <div
          className={`md:col-span-7 rounded-2xl p-5 text-white bg-gradient-to-br ${accentPalette.bg} border border-white/15 shadow-lg flex flex-col justify-between gap-4`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-sky-200/90">
                Profil Psikologis &amp; Skor Indeks
              </p>
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-white mt-1 leading-snug">
                {profile.persona.title}
              </h3>
              <p className="text-xs text-slate-200/90 mt-1.5 leading-relaxed">
                {profile.persona.tagline}
              </p>
            </div>

            {/* Animated Circular Gauge */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r={gaugeRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="9"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={gaugeRadius}
                  fill="none"
                  stroke={accentPalette.ring}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCircumference}
                  strokeDashoffset={gaugeDashOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black leading-none tabular-nums">
                  {profile.wellnessIndex}
                </span>
                <span className="text-[10px] font-bold text-slate-300 mt-0.5">/ 100</span>
                <span className="text-[10px] font-extrabold text-sky-300 mt-0.5">
                  Grade {profile.grade}
                </span>
              </div>
            </div>
          </div>

          {/* Key Numeric Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-white/10">
            <div className="rounded-xl bg-white/10 px-3 py-2">
              <p className="text-[10px] text-slate-300 font-semibold">Skor Instrumen</p>
              <p className="text-xs font-extrabold text-white mt-0.5 truncate" title={profile.rawScoreSummary}>
                {profile.rawScoreSummary}
              </p>
            </div>
            {profile.strongestVariable && (
              <div className="rounded-xl bg-white/10 px-3 py-2">
                <p className="text-[10px] text-emerald-300 font-semibold">Variabel Terkuat</p>
                <p className="text-xs font-extrabold text-white mt-0.5 truncate">
                  {profile.strongestVariable.shortLabel} ({profile.strongestVariable.healthPercent}%)
                </p>
              </div>
            )}
            {profile.priorityFocusVariable && (
              <div className="rounded-xl bg-white/10 px-3 py-2 col-span-2 sm:col-span-1">
                <p className="text-[10px] text-amber-300 font-semibold">Fokus Penguatan</p>
                <p className="text-xs font-extrabold text-white mt-0.5 truncate">
                  {profile.priorityFocusVariable.shortLabel} ({profile.priorityFocusVariable.healthPercent}%)
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Interactive SVG Radar Polygon */}
        <div className="md:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              Peta Radar Variabel
            </span>
            <span className="text-[10px] font-semibold text-slate-400">
              {radarVars.length} Dimensi
            </span>
          </div>

          <svg viewBox="0 0 300 280" className="w-full max-w-[260px] h-auto select-none">
            {/* Concentric Grid Polygons */}
            {levels.map((lvl) => {
              const pts = radarVars
                .map((_, i) => {
                  const p = getPoint(i, radarVars.length, lvl);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={lvl}
                  points={pts}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
              );
            })}

            {/* Axis Spokes & Labels */}
            {radarVars.map((v, i) => {
              const outer = getPoint(i, radarVars.length, 1);
              const lbl = getPoint(i, radarVars.length, 1.24);
              const anchor =
                lbl.x < cx - 12 ? 'end' : lbl.x > cx + 12 ? 'start' : 'middle';
              const isHov = hoveredVarKey === v.key;
              return (
                <g key={v.key}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="#cbd5e1"
                    strokeWidth="1"
                  />
                  <text
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor={anchor}
                    dominantBaseline="middle"
                    className={`text-[9.5px] font-bold transition-colors cursor-pointer ${
                      isHov ? 'fill-blue-700' : 'fill-slate-600'
                    }`}
                    onMouseEnter={() => setHoveredVarKey(v.key)}
                    onMouseLeave={() => setHoveredVarKey(null)}
                  >
                    {v.shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Data Polygon */}
            <polygon
              points={polygonPoints}
              fill={accentPalette.radarFill}
              stroke={accentPalette.radarStroke}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Interactive Data Dots */}
            {radarVars.map((v, i) => {
              const pt = getPoint(i, radarVars.length, Math.max(0.14, v.healthPercent / 100));
              const isHov = hoveredVarKey === v.key;
              return (
                <circle
                  key={`pt-${v.key}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={isHov ? 6 : 4}
                  fill={isHov ? '#1e3a8a' : accentPalette.radarStroke}
                  stroke="#ffffff"
                  strokeWidth="1.8"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredVarKey(v.key)}
                  onMouseLeave={() => setHoveredVarKey(null)}
                />
              );
            })}
          </svg>

          <div className="w-full text-center min-h-[28px] flex items-center justify-center rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-1">
            {hoveredVar ? (
              <p className="text-[11px] font-bold text-slate-700">
                {hoveredVar.name}:{' '}
                <span className="text-blue-700">
                  {hoveredVar.score}/{hoveredVar.maxScore}
                </span>{' '}
                (Keseimbangan {hoveredVar.healthPercent}%)
              </p>
            ) : (
              <p className="text-[10.5px] text-slate-500">
                Arahkan kursor ke titik radar untuk melihat detail skor tiap variabel.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 2. INTERACTIVE MULTI-VARIABLE EXPLORER TABS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center gap-1.5 p-2 bg-slate-50 border-b border-slate-200 overflow-x-auto">
          {[
            { id: 'variables' as const, label: 'Skor & Saran Variabel', icon: Layers },
            { id: 'cross' as const, label: 'Kombinasi Antar Variabel', icon: Sparkles },
            { id: 'roles' as const, label: 'Saran Per Peran', icon: Users },
            { id: 'missions' as const, label: 'Misi Positif 7 Hari', icon: CalendarCheck2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#172e50] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-5">
          {/* TAB A: PER-VARIABLE SCORES & TAILORED ADVICE */}
          {activeTab === 'variables' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {profile.variables.map((v) => {
                const barColor =
                  v.status === 'normal'
                    ? 'bg-emerald-500'
                    : v.status === 'borderline'
                    ? 'bg-amber-500'
                    : 'bg-rose-500';
                const statusTone =
                  v.status === 'normal'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : v.status === 'borderline'
                    ? 'text-amber-800 bg-amber-50 border-amber-200'
                    : 'text-rose-700 bg-rose-50 border-rose-200';
                return (
                  <div
                    key={v.key}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-3.5 space-y-2.5 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 leading-tight">
                          {v.name}
                        </p>
                        <p className="text-[10.5px] font-semibold text-slate-500 mt-0.5">
                          {v.statusLabel}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-black px-2 py-0.5 rounded-lg border shrink-0 tabular-nums ${statusTone}`}
                      >
                        {v.score}/{v.maxScore}
                      </span>
                    </div>

                    {/* Visual Score Bar (shows health balance percentage) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                        <span>Indeks Keseimbangan Variabel</span>
                        <span className="font-bold text-slate-800 tabular-nums">
                          {v.healthPercent}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${Math.max(6, v.healthPercent)}%` }}
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {v.interpretation}
                    </p>

                    <div className="rounded-xl bg-white border border-blue-100 p-2.5 text-[11px] text-slate-700 leading-relaxed">
                      <span className="font-extrabold text-blue-700">Saran Variabel: </span>
                      {v.variableAdvice}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB B: CROSS-VARIABLE INSIGHTS */}
          {activeTab === 'cross' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Analisis ini menggabungkan interaksi antar variabel psikologis untuk memberikan saran yang lebih presisi dibanding membaca satu skor saja.
              </p>
              <div className="grid grid-cols-1 gap-3">
                {profile.crossVariableInsights.map((insight) => {
                  const borderTone =
                    insight.tone === 'strength'
                      ? 'border-emerald-200 bg-emerald-50/45'
                      : insight.tone === 'attention'
                      ? 'border-rose-200 bg-rose-50/45'
                      : 'border-blue-200 bg-blue-50/45';
                  const accentText =
                    insight.tone === 'strength'
                      ? 'text-emerald-800'
                      : insight.tone === 'attention'
                      ? 'text-rose-800'
                      : 'text-blue-800';

                  return (
                    <div
                      key={insight.id}
                      className={`rounded-2xl border p-4 space-y-2 ${borderTone}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className={`text-xs sm:text-sm font-extrabold ${accentText}`}>
                          {insight.title}
                        </h4>
                        <span className="text-[10.5px] font-bold text-slate-600 bg-white/90 px-2.5 py-0.5 rounded-lg border border-slate-200">
                          {insight.variablesInvolved.join(' × ')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{insight.analysis}</p>
                      <div className="pt-1.5 border-t border-slate-200/70 flex items-start gap-2 text-xs text-slate-800">
                        <Target className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <p className="font-semibold leading-relaxed">{insight.actionTip}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB C: ROLE-BASED RECOMMENDATIONS */}
          {activeTab === 'roles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <h4 className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span>{viewerMode === 'student' ? 'Saran Khusus Untuk Kamu' : 'Saran Untuk Ananda (Siswa)'}</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-emerald-950/90 leading-relaxed list-disc pl-4">
                  {profile.adviceByRole.forStudent.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
                <h4 className="text-xs font-extrabold text-blue-900 flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-blue-600" />
                  <span>Saran Untuk Wali Asuh (Asrama)</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-blue-950/90 leading-relaxed list-disc pl-4">
                  {profile.adviceByRole.forCaretaker.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                <h4 className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  <span>Saran Untuk Guru Pengampu (Kelas)</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-amber-950/90 leading-relaxed list-disc pl-4">
                  {profile.adviceByRole.forTeacher.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
                <h4 className="text-xs font-extrabold text-indigo-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>Saran Untuk Guru BK &amp; Orang Tua</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-indigo-950/90 leading-relaxed list-disc pl-4">
                  {profile.adviceByRole.forCounselorAndParent.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* TAB D: INTERACTIVE 7-DAY POSITIVE CHALLENGE */}
          {activeTab === 'missions' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Misi kecil 7 hari yang disesuaikan dengan hasil variabelmu. Klik kotak untuk menandai target yang siap kamu jalankan!
                </p>
                <span className="text-xs font-extrabold text-blue-700 tabular-nums">
                  {Object.values(completedMissions).filter(Boolean).length} / 7 Ditandai
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {profile.sevenDayMissions.map((m) => {
                  const done = Boolean(completedMissions[m.day]);
                  return (
                    <button
                      key={m.day}
                      type="button"
                      onClick={() => toggleMission(m.day)}
                      className={`text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                        done
                          ? 'bg-emerald-50 border-emerald-400 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200 hover:border-blue-300 hover:bg-white'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          done ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-black text-blue-700">{m.day}</span>
                          <span className="text-[10.5px] font-bold text-slate-500">· {m.focus}</span>
                        </div>
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            done ? 'text-emerald-950 font-semibold' : 'text-slate-700'
                          }`}
                        >
                          {m.task}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-center gap-2.5 text-xs text-blue-900">
                <TrendingUp className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  Lakukan langkah kecil secara konsisten setiap hari—perubahan besar berawal dari kebiasaan baik yang sederhana.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
