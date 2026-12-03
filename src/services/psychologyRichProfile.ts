import { PsychologicalAssessment, PsychologicalClinicalStatus } from '../types';

export interface RichDimensionVariable {
  key: string;
  shortLabel: string;
  name: string;
  score: number;
  maxScore: number;
  rawPercent: number;
  /** Always normalized 0-100 where higher = healthier / stronger */
  healthPercent: number;
  status: PsychologicalClinicalStatus;
  statusLabel: string;
  isStrengthScale: boolean;
  interpretation: string;
  variableAdvice: string;
}

export interface CrossVariableInsight {
  id: string;
  variablesInvolved: string[];
  title: string;
  tone: 'strength' | 'balance' | 'attention';
  analysis: string;
  actionTip: string;
}

export interface SevenDayMission {
  day: string;
  focus: string;
  task: string;
}

export interface RichPsychologyProfile {
  wellnessIndex: number; // 0 - 100
  grade: 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D';
  rawScore: number;
  maxRawScore: number;
  rawScoreSummary: string;
  persona: {
    title: string;
    tagline: string;
    accent: 'emerald' | 'blue' | 'amber' | 'rose';
  };
  variables: RichDimensionVariable[];
  strongestVariable: RichDimensionVariable | null;
  priorityFocusVariable: RichDimensionVariable | null;
  crossVariableInsights: CrossVariableInsight[];
  adviceByRole: {
    forStudent: string[];
    forCaretaker: string[];
    forTeacher: string[];
    forCounselorAndParent: string[];
  };
  sevenDayMissions: SevenDayMission[];
}

const SHORT_LABELS: Record<string, string> = {
  emotional_symptoms: 'Ketenangan Emosi',
  conduct_problems: 'Kontrol Perilaku',
  hyperactivity: 'Fokus & Atensi',
  peer_problems: 'Relasi Sebaya',
  prosocial_behavior: 'Empati Prososial',
  dorm_autonomy: 'Kemandirian',
  self_concept: 'Konsep Diri',
  emotional_coping: 'Koping Stres',
  social_attachment: 'Rasa Aman Sosial',
  L: 'Kejujuran (L)',
  F: 'Konsistensi (F)',
  K: 'Keterbukaan (K)',
  Hs: 'Ketenangan Fisik',
  D: 'Stabilitas Mood',
  Hy: 'Adaptasi Stres',
  Pd: 'Kepatuhan Norma',
  Mf: 'Fleksibilitas Peran',
  Pa: 'Kepercayaan Sosial',
  Pt: 'Bebas Cemas',
  Sc: 'Kejernihan Pikir',
  Ma: 'Kendali Energi',
  Si: 'Kenyamanan Sosial',
};

function getVariableSpecificAdvice(
  key: string,
  status: PsychologicalClinicalStatus,
  isStrength: boolean
): string {
  const map: Record<string, Record<PsychologicalClinicalStatus, string>> = {
    emotional_symptoms: {
      normal:
        'Pertahankan ketenangan batin dengan rutin beribadah, tidur cukup sebelum pukul 22.00 WIB, dan berbagi cerita ringan bersama teman.',
      borderline:
        'Saat mulai merasa cemas atau rindu rumah, praktikkan teknik napas tenang 4-7-8 (tarik 4 detik, tahan 7 detik, hembuskan 8 detik) dan catat perasaanmu di buku harian.',
      abnormal:
        'Jangan memendam rasa takut atau sedih sendirian. Jadwalkan obrolan rutin dari hati ke hati dengan Wali Asuh atau Guru BK agar beban pikiran terasa jauh lebih ringan.',
    },
    conduct_problems: {
      normal:
        'Kendali diri dan kedisiplinanmu sudah sangat baik. Jadilah teladan sikap tenang saat teman kamar sedang berselisih.',
      borderline:
        'Bila mulai tersulut emosi, biasakan jeda 10 detik sambil berwudhu atau minum air putih sebelum menanggapi ucapan teman.',
      abnormal:
        'Latih penyaluran amarah secara sehat (asertif) dengan mengungkapkan keberatan secara sopan, serta ikuti pendampingan manajemen emosi bersama Guru BK.',
    },
    hyperactivity: {
      normal:
        'Daya fokus dan ketenangan belajarmu terjaga baik. Pertahankan jadwal belajar malam terstruktur selama 45–60 menit.',
      borderline:
        'Gunakan teknik belajar Pomodoro (20 menit fokus, 5 menit peregangan) agar tidak mudah bosan saat belajar di kelas maupun asrama.',
      abnormal:
        'Salurkan energi fisikmu secara terarah melalui olahraga sore, kepanduan, atau senam pagi, dan pecah tugas belajar menjadi target kecil bertahap.',
    },
    peer_problems: {
      normal:
        'Hubungan pertemananmu di asrama hangat dan sehat. Terus jaga sikap saling menghargai antar penghuni kamar.',
      borderline:
        'Cobalah menyapa minimal dua teman baru setiap minggu dan terlibat aktif dalam kerja bakti atau piket bersama agar rasa canggung berkurang.',
      abnormal:
        'Mulailah membangun lingkaran pertemanan kecil bersama 1–2 teman yang suportif. Sampaikan segera kepada Wali Asuh bila pernah merasa tidak nyaman atau dijauhi.',
    },
    prosocial_behavior: {
      normal:
        'Empati dan kepedulian sosialmu luar biasa! Manfaatkan kekuatan ini dengan menjadi tutor sebaya atau penggerak kebaikan di kamarmu.',
      borderline:
        'Biasakan melakukan minimal satu aksi kebaikan kecil setiap hari—seperti membantu merapikan meja makan atau meminjamkan alat tulis kepada teman.',
      abnormal:
        'Latih kepekaan sosial dengan aktif mendengarkan cerita teman dan berpartisipasi dalam kerja kelompok asrama secara bergantian.',
    },
    dorm_autonomy: {
      normal:
        'Kemandirianmu mengurus perlengkapan pribadi dan jadwal asrama sudah matang. Kamu siap menjadi kakak asuh yang menginspirasi.',
      borderline:
        'Buat daftar periksa (checklist) kecil di pintu lemari untuk merapikan kasur, mencuci pakaian, dan menyiapkan buku sekolah setiap malam.',
      abnormal:
        'Minta bimbingan bertahap dari Wali Asuh atau teman sekamar untuk menyusun rutinitas pagi dan malam sederhana agar hidup berasrama terasa lebih mudah.',
    },
    self_concept: {
      normal:
        'Rasa percaya diri dan optimismemu sangat kokoh. Tetap rendah hati dan berani mencoba tantangan prestasi baru di sekolah.',
      borderline:
        'Tuliskan 3 hal kecil yang berhasil kamu lakukan setiap hari sebelum tidur untuk melatih pikiran menghargai proses belajarmu sendiri.',
      abnormal:
        'Ingat bahwa setiap kesalahan adalah bagian dari belajar, bukan kegagalan diri. Ikuti sesi penguatan percaya diri bersama Guru BK dan Wali Asuh.',
    },
    emotional_coping: {
      normal:
        'Daya lenting mentalmu saat menghadapi masalah sangat tangguh. Terus jaga pola istirahat, doa, dan refleksi positif harian.',
      borderline:
        'Siapkan "Kotak Tenang" pribadi berisi 3 aktivitas penenang saat stres (membaca Al-Qur\'an/doa, menggambar, atau olahraga ringan).',
      abnormal:
        'Bangun kebiasaan mengekspresikan emosi secara aman melalui jurnal harian atau curhat terjadwal bersama Wali Asuh agar tekanan batin tidak menumpuk.',
    },
    social_attachment: {
      normal:
        'Kamu sudah merasa aman dan menyatu dengan keluarga besar Sekolah Rakyat. Jaga kehangatan ini bersama pengasuh dan teman asrama.',
      borderline:
        'Ikuti kegiatan kebersamaan sore dan jangan ragu menyapa Wali Asuh untuk sekadar bercerita tentang aktivitas sekolah hari ini.',
      abnormal:
        'Bangun rasa aman secara perlahan bersama satu figur Wali Asuh yang paling membuatmu nyaman, dan jadwalkan komunikasi teratur dengan keluarga di rumah.',
    },
  };

  if (map[key]?.[status]) {
    return map[key][status];
  }

  // Fallback for MMPI scales or custom dimensions
  if (isStrength) {
    if (status === 'normal') {
      return 'Kekuatan pada aspek ini sangat baik—pertahankan melalui pembiasaan positif harian di lingkungan asrama.';
    }
    if (status === 'borderline') {
      return 'Aspek ini cukup berkembang namun perlu penguatan rutin melalui kegiatan terstruktur bersama pengasuh.';
    }
    return 'Aspek ini membutuhkan stimulasi dan pendampingan suportif berkala dari Wali Asuh serta Guru BK.';
  }

  if (status === 'normal') {
    return 'Skor berada dalam rentang stabil dan terkendali. Pertahankan pola pikir jernih serta manajemen stres yang sehat.';
  }
  if (status === 'borderline') {
    return 'Terdapat sinyal kehati-hatian moderat; disarankan melakukan refleksi rutin dan komunikasi terbuka dengan konselor BK.';
  }
  return 'Skor menonjol pada dimensi ini; sangat dianjurkan menjalani wawancara pendalaman terstruktur bersama Guru BK / Psikolog.';
}

export function buildRichPsychologyProfile(
  assessment: PsychologicalAssessment
): RichPsychologyProfile {
  const dimEntries = Object.values(assessment.dimensionScores || {});

  // 1. Enrich every dimension into a unified RichDimensionVariable
  const variables: RichDimensionVariable[] = dimEntries.map((dim) => {
    const isStrength = Boolean(dim.isStrengthScale);
    const safeMax = Math.max(1, dim.maxScore || 10);
    const rawPercent = Math.min(100, Math.max(0, Math.round((dim.score / safeMax) * 100)));
    // Health percent: higher = healthier/stronger
    const healthPercent = isStrength ? rawPercent : Math.max(0, 100 - rawPercent);

    return {
      key: dim.dimensionKey,
      shortLabel: SHORT_LABELS[dim.dimensionKey] || dim.dimensionName.split(' ')[0],
      name: dim.dimensionName,
      score: dim.score,
      maxScore: safeMax,
      rawPercent,
      healthPercent,
      status: dim.status,
      statusLabel: dim.statusLabel,
      isStrengthScale: isStrength,
      interpretation: dim.clinicalInterpretation,
      variableAdvice: getVariableSpecificAdvice(dim.dimensionKey, dim.status, isStrength),
    };
  });

  // 2. Compute unified 0-100 Wellness Index & Raw Score Summary
  let wellnessIndex = 75;
  let maxRawScore = 40;
  let rawScoreSummary = `${assessment.totalScore} / 40`;

  if (assessment.testType === 'sdq_25') {
    maxRawScore = 40;
    const diffScore = Math.min(40, Math.max(0, assessment.totalScore));
    const prosoc = assessment.dimensionScores['prosocial_behavior']?.score ?? 7;
    // 80% weight from inverted Total Difficulties + 20% from Prosocial Strength
    const diffHealth = ((40 - diffScore) / 40) * 80;
    const prosocBonus = (Math.min(10, prosoc) / 10) * 20;
    wellnessIndex = Math.round(Math.min(100, Math.max(5, diffHealth + prosocBonus)));
    rawScoreSummary = `Skor Kesulitan ${diffScore}/40 · Prososial ${prosoc}/10`;
  } else if (assessment.testType === 'resilience_growth_20') {
    maxRawScore = 40;
    wellnessIndex = Math.round(Math.min(100, Math.max(5, (assessment.totalScore / 40) * 100)));
    rawScoreSummary = `Total Resiliensi ${assessment.totalScore}/40`;
  } else {
    maxRawScore = 100;
    const avgHealth =
      variables.length > 0
        ? variables.reduce((acc, v) => acc + v.healthPercent, 0) / variables.length
        : 70;
    wellnessIndex = Math.round(Math.min(100, Math.max(5, avgHealth)));
    rawScoreSummary = `Indeks MMPI ${assessment.totalScore}/100`;
  }

  const grade: RichPsychologyProfile['grade'] =
    wellnessIndex >= 90
      ? 'A+'
      : wellnessIndex >= 80
      ? 'A'
      : wellnessIndex >= 70
      ? 'B+'
      : wellnessIndex >= 60
      ? 'B'
      : wellnessIndex >= 45
      ? 'C'
      : 'D';

  // 3. Sort variables to identify Strongest & Priority Focus
  const sortedByHealth = [...variables].sort((a, b) => b.healthPercent - a.healthPercent);
  const strongestVariable = sortedByHealth[0] || null;
  const priorityFocusVariable = sortedByHealth[sortedByHealth.length - 1] || null;

  // 4. Persona Archetype
  let persona: RichPsychologyProfile['persona'];
  if (wellnessIndex >= 85 && assessment.overallStatus === 'normal') {
    persona = {
      title: 'Bintang Teladan & Penyejuk Asrama',
      tagline:
        'Emosi stabil, empati kuat, dan kesiapan mental sangat matang untuk memimpin kebaikan di lingkungan Sekolah Rakyat.',
      accent: 'emerald',
    };
  } else if (wellnessIndex >= 72 && assessment.overallStatus === 'normal') {
    persona = {
      title: 'Sahabat Adaptif & Terus Bertumbuh',
      tagline:
        'Pondasi psikologis sehat dan seimbang; sedikit penguatan rutinitas harian akan melejitkan potensimu lebih jauh.',
      accent: 'blue',
    };
  } else if (assessment.overallStatus === 'borderline' || wellnessIndex >= 55) {
    persona = {
      title: 'Pejuang Tangguh dalam Proses Adaptasi',
      tagline:
        'Kamu memiliki kekuatan positif yang nyata, namun beberapa variabel sedang butuh dukungan hangat agar kembali seimbang.',
      accent: 'amber',
    };
  } else {
    persona = {
      title: 'Butuh Ruang Aman & Pendampingan Hangat',
      tagline:
        'Beban pikiran atau tantangan adaptasi sedang cukup terasa—Wali Asuh dan Guru BK siap mendampingi langkah demi langkah.',
      accent: 'rose',
    };
  }

  // 5. Cross-Variable Combination Analysis ("Saran dengan Berbagai Variabel")
  const crossVariableInsights: CrossVariableInsight[] = [];
  const byKey = (k: string) => variables.find((v) => v.key === k);

  if (assessment.testType === 'sdq_25') {
    const emo = byKey('emotional_symptoms');
    const cond = byKey('conduct_problems');
    const hyp = byKey('hyperactivity');
    const peer = byKey('peer_problems');
    const pros = byKey('prosocial_behavior');

    if (emo && peer && (emo.status !== 'normal' || peer.status !== 'normal')) {
      crossVariableInsights.push({
        id: 'sdq-emo-peer',
        variablesInvolved: ['Ketenangan Emosi', 'Relasi Sebaya'],
        title: 'Interaksi Kecemasan & Pergaulan Asrama',
        tone: emo.status === 'abnormal' || peer.status === 'abnormal' ? 'attention' : 'balance',
        analysis: `Kombinasi skor Emosi (${emo.score}/10) dan Relasi Sebaya (${peer.score}/10) menunjukkan perasaan cemas/rindu rumah dapat memengaruhi kenyamanan bergaul di kamar.`,
        actionTip:
          'Pasangkan siswa dengan satu teman sekamar yang hangat dalam piket bersama dan adakan sesi bincang santai 5 menit bersama Wali Asuh sebelum tidur.',
      });
    }

    if (hyp && cond && (hyp.status !== 'normal' || cond.status !== 'normal')) {
      crossVariableInsights.push({
        id: 'sdq-hyp-cond',
        variablesInvolved: ['Fokus & Atensi', 'Kontrol Perilaku'],
        title: 'Kanalisasi Energi & Regulasi Impuls',
        tone: cond.status === 'abnormal' ? 'attention' : 'balance',
        analysis: `Tingkat aktivitas motorik (${hyp.score}/10) bertemu dengan regulasi perilaku (${cond.score}/10). Energi besar yang tidak tersalurkan dapat memicu kejenuhan atau reaksi cepat.`,
        actionTip:
          'Arahkan energi ke aktivitas fisik terstruktur (olahraga sore/futsal/senam/pramuka) dan berikan jeda gerak 5 menit saat sesi belajar malam.',
      });
    }

    if (pros && emo && pros.healthPercent >= 70 && emo.healthPercent < 65) {
      crossVariableInsights.push({
        id: 'sdq-pros-emo',
        variablesInvolved: ['Empati Prososial', 'Ketenangan Emosi'],
        title: 'Hati Peka yang Perlu Menjaga Batas Energi',
        tone: 'balance',
        analysis: `Empatimu sangat tinggi (${pros.score}/10), namun beban emosional juga terasa (${emo.score}/10). Siswa berhati lembut sering ikut memikirkan masalah teman hingga lelah batin.`,
        actionTip:
          'Apresiasi jiwa penolongmu, sambil berlatih berkata "aku butuh istirahat sebentar" dan menyisihkan waktu tenang pribadi setiap sore.',
      });
    }

    if (pros && cond && pros.healthPercent >= 70 && cond.healthPercent >= 70) {
      crossVariableInsights.push({
        id: 'sdq-pros-cond',
        variablesInvolved: ['Empati Prososial', 'Kontrol Perilaku'],
        title: 'Potensi Kepemimpinan & Duta Damai Kamar',
        tone: 'strength',
        analysis: `Perpaduan kepedulian sosial tinggi (${pros.score}/10) dan kepatuhan diri sangat baik (${cond.score}/10) menjadikanmu sosok yang dipercaya teman dan pengasuh.`,
        actionTip:
          'Libatkan siswa sebagai koordinator piket, mentor adik kelas, atau pengurus kegiatan keagamaan asrama untuk mengasah jiwa kepemimpinan.',
      });
    }
  } else if (assessment.testType === 'resilience_growth_20') {
    const auto = byKey('dorm_autonomy');
    const self = byKey('self_concept');
    const cope = byKey('emotional_coping');
    const attach = byKey('social_attachment');

    if (auto && attach) {
      crossVariableInsights.push({
        id: 'res-auto-attach',
        variablesInvolved: ['Kemandirian', 'Rasa Aman Sosial'],
        title: 'Keseimbangan Kemandirian & Kehangatan Asrama',
        tone: auto.status === 'abnormal' || attach.status === 'abnormal' ? 'attention' : 'strength',
        analysis: `Kemandirian (${auto.score}/10) dan Rasa Aman Sosial (${attach.score}/10) saling menopang kenyamanan tinggal jauh dari orang tua.`,
        actionTip:
          auto.healthPercent < 70
            ? 'Gunakan daftar rutinitas bergambar di lemari dan dampingi secara bertahap bersama kakak asuh selama 2 minggu.'
            : 'Pertahankan kemandirian harian yang rapi sambil terus mempererat kebersamaan kamar saat waktu makan dan ibadah.',
      });
    }

    if (self && cope) {
      crossVariableInsights.push({
        id: 'res-self-cope',
        variablesInvolved: ['Konsep Diri', 'Koping Stres'],
        title: 'Ketangguhan Mental & Kepercayaan Diri',
        tone: self.status === 'abnormal' || cope.status === 'abnormal' ? 'attention' : 'strength',
        analysis: `Konsep Diri (${self.score}/10) berinteraksi langsung dengan Koping Stres (${cope.score}/10) dalam menentukan cara siswa bangkit setelah menghadapi kesulitan nilai atau pertemanan.`,
        actionTip:
          self.healthPercent < 70 || cope.healthPercent < 70
            ? 'Mulai buku "3 Hal Baik Hari Ini" setiap malam dan beri panggung apresiasi kecil di kelas untuk setiap kemajuan belajar.'
            : 'Ajak siswa mengikuti lomba akademik/keterampilan dan berbagi tips mengelola stres belajar kepada teman sekamar.',
      });
    }
  } else {
    // MMPI TNI/POLRI cross-variable synthesis
    const valKeys = ['L', 'F', 'K'].map((k) => byKey(k)).filter(Boolean) as RichDimensionVariable[];
    const highVal = valKeys.filter((v) => v.status !== 'normal');
    const clinicalVars = variables.filter((v) => !['L', 'F', 'K'].includes(v.key));
    const clinicalHigh = clinicalVars.filter((v) => v.status !== 'normal');

    crossVariableInsights.push({
      id: 'mmpi-val-clin',
      variablesInvolved: ['Skala Validitas (L/F/K)', 'Profil Klinis (10 Skala)'],
      title: 'Kejujuran Profil & Kesiapan Mental',
      tone: highVal.length > 0 || clinicalHigh.length >= 2 ? 'attention' : 'strength',
      analysis:
        highVal.length > 0
          ? `Skala validitas (${highVal.map((v) => v.key).join(', ')}) meningkat, menandakan sikap berhati-hati/defensif saat menjawab; perlu konfirmasi lewat wawancara.`
          : `Skala validitas terkendali dengan ${clinicalHigh.length} dimensi klinis pada ambang perhatian, mencerminkan keterbukaan dan stabilitas mental yang baik.`,
      actionTip:
        clinicalHigh.length > 0
          ? `Fokuskan sesi wawancara BK pada dimensi ${clinicalHigh.slice(0, 3).map((v) => v.shortLabel).join(', ')} serta latih ketahanan stres terukur.`
          : 'Pertahankan disiplin fisik, pola tidur teratur, dan simulasi ketenangan mental di bawah tekanan.',
    });
  }

  // Always guarantee at least 2 cross-variable insights by adding Strongest × Priority Focus synergy
  if (strongestVariable && priorityFocusVariable && strongestVariable.key !== priorityFocusVariable.key) {
    crossVariableInsights.push({
      id: 'synergy-strongest-focus',
      variablesInvolved: [strongestVariable.shortLabel, priorityFocusVariable.shortLabel],
      title: `Strategi Menguatkan ${priorityFocusVariable.shortLabel} lewat ${strongestVariable.shortLabel}`,
      tone: priorityFocusVariable.healthPercent >= 70 ? 'strength' : 'balance',
      analysis: `Modal terbesar saat ini ada pada ${strongestVariable.name} (${strongestVariable.healthPercent}%), sedangkan area yang paling bermanfaat untuk ditingkatkan adalah ${priorityFocusVariable.name} (${priorityFocusVariable.healthPercent}%).`,
      actionTip: `Gunakan kekuatan ${strongestVariable.shortLabel.toLowerCase()} sebagai jangkar percaya diri sambil menerapkan langkah kecil harian pada ${priorityFocusVariable.shortLabel.toLowerCase()}.`,
    });
  }

  // 6. Role-Based Actionable Advice (Merging computed + variable-driven tips)
  const forStudent: string[] = [];
  if (priorityFocusVariable) {
    forStudent.push(`Fokus Utama (${priorityFocusVariable.shortLabel}): ${priorityFocusVariable.variableAdvice}`);
  }
  if (strongestVariable && strongestVariable.key !== priorityFocusVariable?.key) {
    forStudent.push(`Pertahankan Kekuatan (${strongestVariable.shortLabel}): ${strongestVariable.variableAdvice}`);
  }
  forStudent.push(
    'Jaga rutinitas dasar penyeimbang mood: sholat tepat waktu, minum air putih cukup, olahraga sore 20 menit, dan tidur sebelum pukul 22.00 WIB.'
  );
  forStudent.push(
    'Bila merasa cemas, rindu rumah, atau ada masalah dengan teman kamar, segera bercerita kepada Wali Asuh atau Guru BK — bercerita adalah tanda keberanian.'
  );

  const forCaretaker = [
    ...(assessment.recommendations?.forCaretaker || []),
    priorityFocusVariable && priorityFocusVariable.healthPercent < 70
      ? `Berikan perhatian suportif pada variabel ${priorityFocusVariable.name} melalui sapaan hangat personal 1-on-1 minimal 2 kali seminggu.`
      : 'Berikan apresiasi verbal atas kebiasaan positif harian siswa agar motivasi disiplin tetap terjaga.',
  ];

  const forTeacher = [
    ...(assessment.recommendations?.forTeacher || []),
    priorityFocusVariable?.key === 'hyperactivity'
      ? 'Tempatkan siswa di bangku baris depan-tengah jauh dari distraksi jendela dan berikan tugas interaktif singkat.'
      : 'Berikan umpan balik positif atas usaha belajar siswa dan libatkan dalam diskusi kelompok yang suportif.',
  ];

  const forCounselorAndParent = [
    ...(assessment.recommendations?.forCounselor || []),
    assessment.recommendations?.referralAdvice ||
      'Lakukan evaluasi ulang asesmen psikologi dalam 1–3 bulan ke depan untuk memantau grafik perkembangan tiap variabel.',
    'Sampaikan perkembangan positif dan area dukungan siswa kepada orang tua secara empatik melalui Jurnal Penghubung.',
  ];

  // 7. Tailored 7-Day Micro-Habit Mission Plan
  const focusName = priorityFocusVariable?.shortLabel || 'Keseimbangan Emosi';
  const strongName = strongestVariable?.shortLabel || 'Kepedulian Sosial';
  const sevenDayMissions: SevenDayMission[] = [
    {
      day: 'Hari 1',
      focus: 'Kenali Perasaan',
      task: 'Tuliskan 1 kata yang menggambarkan perasaanmu hari ini dan 1 hal yang kamu syukuri sebelum tidur.',
    },
    {
      day: 'Hari 2',
      focus: focusName,
      task:
        priorityFocusVariable?.healthPercent && priorityFocusVariable.healthPercent < 70
          ? `Praktikkan 1 langkah kecil untuk ${focusName}: lakukan napas tenang 4-7-8 selama 2 menit saat merasa tegang.`
          : `Tingkatkan kualitas ${focusName} dengan menyelesaikan tugas belajar dan piket tepat waktu hari ini.`,
    },
    {
      day: 'Hari 3',
      focus: strongName,
      task: `Gunakan kekuatan ${strongName} milikmu dengan membantu 1 teman sekamar atau menyapa ramah teman yang sedang sendiri.`,
    },
    {
      day: 'Hari 4',
      focus: 'Energi & Fisik',
      task: 'Ikuti senam pagi atau olahraga sore minimal 20 menit untuk melepaskan hormon stres dan menyegarkan pikiran.',
    },
    {
      day: 'Hari 5',
      focus: 'Koneksi Hangat',
      task: 'Ceritakan 1 pengalaman menarik di sekolah minggu ini kepada Wali Asuh atau sahabat terdekatmu di asrama.',
    },
    {
      day: 'Hari 6',
      focus: 'Fokus & Apresiasi',
      task: 'Selesaikan satu target belajar/hafalan kecil lalu beri pujian pada dirimu sendiri karena sudah berusaha.',
    },
    {
      day: 'Hari 7',
      focus: 'Refleksi Mingguan',
      task: 'Evaluasi perasaanmu selama seminggu terakhir — rayakan kemajuan kecilmu dan siapkan niat baik untuk pekan depan!',
    },
  ];

  return {
    wellnessIndex,
    grade,
    rawScore: assessment.totalScore,
    maxRawScore,
    rawScoreSummary,
    persona,
    variables,
    strongestVariable,
    priorityFocusVariable,
    crossVariableInsights,
    adviceByRole: {
      forStudent: Array.from(new Set(forStudent)),
      forCaretaker: Array.from(new Set(forCaretaker)),
      forTeacher: Array.from(new Set(forTeacher)),
      forCounselorAndParent: Array.from(new Set(forCounselorAndParent)),
    },
    sevenDayMissions,
  };
}
