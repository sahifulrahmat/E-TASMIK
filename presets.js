// Templat Proforma Tahfiz Malaysia & Data Contoh

const PROFORMA_PRESETS = [
  {
    id: 'darul-quran',
    name: 'Diploma Tahfiz Darul Quran (JAKIM)',
    shortName: 'Darul Quran (JAKIM)',
    badge: '6 Semester • 6 Juzuk/Sem',
    description: 'Agihan standard 6 semester: 6 juzuk setiap semester (Sem 1–5) dan pengukuhan 30 juzuk pada Semester 6.',
    defaultWeeks: 14,
    passMark: 60,
    dailyTargetPages: 2,
    weeklyUlanganPages: 20,
    semesters: [
      { id: 'sem-1', name: 'Semester 1', juzuks: rangeArray(1, 6), isRevision: false },
      { id: 'sem-2', name: 'Semester 2', juzuks: rangeArray(7, 12), isRevision: false },
      { id: 'sem-3', name: 'Semester 3', juzuks: rangeArray(13, 18), isRevision: false },
      { id: 'sem-4', name: 'Semester 4', juzuks: rangeArray(19, 24), isRevision: false },
      { id: 'sem-5', name: 'Semester 5', juzuks: rangeArray(25, 30), isRevision: false },
      { id: 'sem-6', name: 'Semester 6 (Pengukuhan)', juzuks: rangeArray(1, 30), isRevision: true }
    ]
  },
  {
    id: 'tmua-kpm',
    name: 'Tahfiz Model Ulul Albab (TMUA / KBT KPM)',
    shortName: 'Sekolah Menengah TMUA',
    badge: 'Tingkatan 1–5 • 30 Juzuk',
    description: 'Kurikulum Bersepadu Tahfiz KPM: Ting. 1 (Juzuk 30, 1–5), Ting. 2 (6–12), Ting. 3 (13–18), Ting. 4 (19–25), Ting. 5 (26–29).',
    defaultWeeks: 20,
    passMark: 60,
    dailyTargetPages: 1.5,
    weeklyUlanganPages: 15,
    semesters: [
      { id: 't1', name: 'Tingkatan 1', juzuks: [30, 1, 2, 3, 4, 5], isRevision: false },
      { id: 't2', name: 'Tingkatan 2', juzuks: rangeArray(6, 12), isRevision: false },
      { id: 't3', name: 'Tingkatan 3', juzuks: rangeArray(13, 18), isRevision: false },
      { id: 't4', name: 'Tingkatan 4', juzuks: rangeArray(19, 25), isRevision: false },
      { id: 't5', name: 'Tingkatan 5', juzuks: rangeArray(26, 29), isRevision: false }
    ]
  },
  {
    id: 'uni-5juzuk',
    name: 'Diploma / Universiti (5 Juzuk Setiap Semester)',
    shortName: 'Tahfiz Universiti (5 Juzuk)',
    badge: '6 Semester • 1–5, 6–10...',
    description: 'Agihan seimbang 5 juzuk bagi setiap semester sepanjang 3 tahun (Semester 1 bermula Juzuk 1 hingga 5).',
    defaultWeeks: 14,
    passMark: 60,
    dailyTargetPages: 2,
    weeklyUlanganPages: 20,
    semesters: [
      { id: 'sem-1', name: 'Semester 1', juzuks: rangeArray(1, 5), isRevision: false },
      { id: 'sem-2', name: 'Semester 2', juzuks: rangeArray(6, 10), isRevision: false },
      { id: 'sem-3', name: 'Semester 3', juzuks: rangeArray(11, 15), isRevision: false },
      { id: 'sem-4', name: 'Semester 4', juzuks: rangeArray(16, 20), isRevision: false },
      { id: 'sem-5', name: 'Semester 5', juzuks: rangeArray(21, 25), isRevision: false },
      { id: 'sem-6', name: 'Semester 6', juzuks: rangeArray(26, 30), isRevision: false }
    ]
  },
  {
    id: 'intensif-7juzuk',
    name: 'Program Intensif / Maahad Tahfiz Pantas',
    shortName: 'Maahad Tahfiz Intensif',
    badge: '4 Semester • 7–8 Juzuk/Sem',
    description: 'Laluan pantas 2 tahun: Sem 1 (Juzuk 1–7), Sem 2 (8–15), Sem 3 (16–23), Sem 4 (24–30).',
    defaultWeeks: 16,
    passMark: 70,
    dailyTargetPages: 3,
    weeklyUlanganPages: 25,
    semesters: [
      { id: 'sem-1', name: 'Semester 1', juzuks: rangeArray(1, 7), isRevision: false },
      { id: 'sem-2', name: 'Semester 2', juzuks: rangeArray(8, 15), isRevision: false },
      { id: 'sem-3', name: 'Semester 3', juzuks: rangeArray(16, 23), isRevision: false },
      { id: 'sem-4', name: 'Semester 4', juzuks: rangeArray(24, 30), isRevision: false }
    ]
  }
];

const QUICK_REMARKS = [
  'Sangat lancar & yakin',
  'Makhraj dan tajwid kemas',
  'Perlu perkemas hukum mad & dengung',
  'Banyak berhenti / teragak-agak',
  'Berhati-hati ayat mutasyabihat',
  'Ulang semula sebelum maju',
  'Suara jelas dan tertib',
  'Usaha lagi di luar waktu halaqah'
];

const ERROR_DEFINITIONS = [
  { key: 'fatih', label: 'Lupa / Fatih', desc: 'Dibantu guru', defaultPenalty: 5 },
  { key: 'tanbih', label: 'Tukar Ayat / Kalimat', desc: 'Teguran / baris', defaultPenalty: 2 },
  { key: 'tajwid', label: 'Tajwid', desc: 'Mad / ghunnah / hukum', defaultPenalty: 1 },
  { key: 'fashahah', label: 'Fashahah / Makhraj', desc: 'Sebutan huruf', defaultPenalty: 1 },
  { key: 'waqaf', label: 'Waqaf & Ibtida\'', desc: 'Tempat berhenti', defaultPenalty: 0.5 }
];

const EXAM_TYPES = [
  'Ujian Syafawi Bulanan',
  'Ujian Pertengahan Semester',
  'Ujian Akhir Semester (Syafawi)',
  'Ujian Ulangan Tasmik',
  'Ujian Pengukuhan / Muraja\'ah',
  'Ujian Khatam 30 Juzuk',
  'Ujian Tahriri (Bertulis)'
];

const RECORD_TYPES = {
  sabaq: { label: 'Tasmik Baru', short: 'Sabaq', badge: 'badge-green', color: '#0F5132' },
  sabaqi: { label: 'Ulangan Baru', short: 'Sabaqi', badge: 'badge-blue', color: '#1B5E9B' },
  manzil: { label: 'Ulangan Lama', short: 'Manzil', badge: 'badge-gold', color: '#9E7820' }
};

const ATTENDANCE_STATUSES = [
  { value: 'Hadir', label: 'Hadir', badge: 'badge-green' },
  { value: 'Tidak Hadir', label: 'Tidak Hadir', badge: 'badge-danger' },
  { value: 'Sakit', label: 'Sakit / MC', badge: 'badge-warn' },
  { value: 'Program', label: 'Cuti / Program', badge: 'badge-gray' }
];

function getDefaultGrade(mark, passMark = 60) {
  const m = Number(mark) || 0;
  if (m >= 90) return { code: 'A+', predikat: 'Mumtaz', badge: 'badge-green' };
  if (m >= 80) return { code: 'A', predikat: 'Mumtaz', badge: 'badge-green' };
  if (m >= 75) return { code: 'A-', predikat: 'Jayyid Jiddan', badge: 'badge-green' };
  if (m >= 70) return { code: 'B+', predikat: 'Jayyid Jiddan', badge: 'badge-blue' };
  if (m >= 65) return { code: 'B', predikat: 'Jayyid', badge: 'badge-blue' };
  if (m >= passMark) return { code: 'C+', predikat: 'Maqbul', badge: 'badge-gold' };
  if (m >= 50) return { code: 'C', predikat: 'Perlu Ulang', badge: 'badge-warn' };
  return { code: 'F', predikat: 'Dhaif / Ulang', badge: 'badge-danger' };
}

function isoDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function buildInitialState() {
  const preset = PROFORMA_PRESETS[0];
  const semStart = isoDateDaysAgo(42); // minggu ke-7 semester
  const semEndDate = new Date();
  semEndDate.setDate(semEndDate.getDate() + 56);
  const semEnd = semEndDate.toISOString().slice(0, 10);

  return {
    version: 1,
    settings: {
      presetId: preset.id,
      institutionName: 'Darul Quran JAKIM (Contoh)',
      programName: preset.name,
      lecturerName: 'Ustaz Muhammad Firdaus bin Hassan',
      sessionLabel: 'Sesi 2026/2027',
      semesterStart: semStart,
      semesterEnd: semEnd,
      totalWeeks: preset.defaultWeeks,
      passMark: preset.passMark,
      dailyTargetPages: preset.dailyTargetPages,
      weeklyUlanganPages: preset.weeklyUlanganPages,
      penalties: {
        fatih: 5,
        tanbih: 2,
        tajwid: 1,
        fashahah: 1,
        waqaf: 0.5
      },
      semesters: JSON.parse(JSON.stringify(preset.semesters))
    },
    students: [
      {
        id: 'stu-1',
        name: 'Muhammad Amirul Hakim bin Rosli',
        matricNo: 'DQ26-0101',
        halaqah: 'Halaqah A (Ustaz Firdaus)',
        semesterId: 'sem-1',
        customJuzuks: null,
        parentName: 'Encik Rosli bin Ismail',
        parentPhone: '0123456789',
        notes: 'Bacaan lancar, aktif dalam muraja\'ah kumpulan.'
      },
      {
        id: 'stu-2',
        name: 'Aisyah Humaira binti Kamarudin',
        matricNo: 'DQ26-0102',
        halaqah: 'Halaqah A (Ustaz Firdaus)',
        semesterId: 'sem-1',
        customJuzuks: null,
        parentName: 'Puan Salmah binti Aziz',
        parentPhone: '0139876543',
        notes: 'Sangat teliti pada tajwid dan waqaf.'
      },
      {
        id: 'stu-3',
        name: 'Ahmad Danial bin Mohd Yusof',
        matricNo: 'DQ26-0103',
        halaqah: 'Halaqah A (Ustaz Firdaus)',
        semesterId: 'sem-1',
        customJuzuks: rangeArray(1, 7),
        parentName: 'Encik Mohd Yusof bin Othman',
        parentPhone: '0192233445',
        notes: 'Sasaran individu dipertingkat ke Juzuk 1–7.'
      },
      {
        id: 'stu-4',
        name: 'Nurul Izzati binti Zulkifli',
        matricNo: 'DQ26-0104',
        halaqah: 'Halaqah B (Ustazah Aminah)',
        semesterId: 'sem-1',
        customJuzuks: null,
        parentName: 'Encik Zulkifli bin Ahmad',
        parentPhone: '0175566778',
        notes: 'Perlu bimbingan konsisten pada ayat mutasyabihat Surah Al-Baqarah.'
      },
      {
        id: 'stu-5',
        name: 'Harith Iskandar bin Nazri',
        matricNo: 'DQ26-0105',
        halaqah: 'Halaqah B (Ustazah Aminah)',
        semesterId: 'sem-1',
        customJuzuks: null,
        parentName: 'Puan Rohana binti Daud',
        parentPhone: '01122334455',
        notes: 'Cepat menghafaz, perlu perbanyakkan ulangan lama (Manzil).'
      },
      {
        id: 'stu-6',
        name: 'Fatimah Az-Zahra binti Halim',
        matricNo: 'DQ26-0106',
        halaqah: 'Halaqah A (Ustaz Firdaus)',
        semesterId: 'sem-2',
        customJuzuks: null,
        parentName: 'Dr. Halim bin Rahman',
        parentPhone: '0164455667',
        notes: 'Telah selesai Juzuk 1–6 pada semester lepas.'
      }
    ],
    records: [
      // stu-1 (Juzuk 1-3 selesai sebagian)
      { id: 'r-1', studentId: 'stu-1', date: isoDateDaysAgo(21), type: 'sabaq', attendance: 'Hadir', startPage: 1, endPage: 21, startSurahNo: 1, startAyat: 1, endSurahNo: 2, endAyat: 141, errors: { fatih: 0, tanbih: 1, tajwid: 1, fashahah: 0, waqaf: 0 }, mark: 97, remarks: 'Sangat lancar & yakin' },
      { id: 'r-2', studentId: 'stu-1', date: isoDateDaysAgo(10), type: 'sabaq', attendance: 'Hadir', startPage: 22, endPage: 41, startSurahNo: 2, startAyat: 142, endSurahNo: 2, endAyat: 252, errors: { fatih: 0, tanbih: 1, tajwid: 2, fashahah: 1, waqaf: 1 }, mark: 94.5, remarks: 'Makhraj dan tajwid kemas' },
      { id: 'r-3', studentId: 'stu-1', date: isoDateDaysAgo(2), type: 'sabaq', attendance: 'Hadir', startPage: 42, endPage: 56, startSurahNo: 2, startAyat: 253, endSurahNo: 3, endAyat: 52, errors: { fatih: 0, tanbih: 0, tajwid: 1, fashahah: 0, waqaf: 1 }, mark: 98.5, remarks: 'Sangat lancar & yakin' },
      { id: 'r-4', studentId: 'stu-1', date: isoDateDaysAgo(1), type: 'sabaqi', attendance: 'Hadir', startPage: 32, endPage: 41, startSurahNo: 2, startAyat: 203, endSurahNo: 2, endAyat: 252, errors: { fatih: 0, tanbih: 0, tajwid: 0, fashahah: 0, waqaf: 0 }, mark: 100, remarks: 'Sangat lancar & yakin' },
      { id: 'r-5', studentId: 'stu-1', date: isoDateDaysAgo(0), type: 'manzil', attendance: 'Hadir', startPage: 1, endPage: 21, startSurahNo: 1, startAyat: 1, endSurahNo: 2, endAyat: 141, errors: { fatih: 0, tanbih: 1, tajwid: 1, fashahah: 0, waqaf: 0 }, mark: 97, remarks: 'Ulangan Juzuk 1 mantap' },

      // stu-2 (mendahului sasaran)
      { id: 'r-6', studentId: 'stu-2', date: isoDateDaysAgo(25), type: 'sabaq', attendance: 'Hadir', startPage: 1, endPage: 41, startSurahNo: 1, startAyat: 1, endSurahNo: 2, endAyat: 252, errors: { fatih: 0, tanbih: 0, tajwid: 1, fashahah: 0, waqaf: 0 }, mark: 99, remarks: 'Makhraj dan tajwid kemas' },
      { id: 'r-7', studentId: 'stu-2', date: isoDateDaysAgo(6), type: 'sabaq', attendance: 'Hadir', startPage: 42, endPage: 68, startSurahNo: 2, startAyat: 253, endSurahNo: 3, endAyat: 148, errors: { fatih: 0, tanbih: 1, tajwid: 0, fashahah: 0, waqaf: 1 }, mark: 97.5, remarks: 'Sangat lancar & yakin' },
      { id: 'r-8', studentId: 'stu-2', date: isoDateDaysAgo(1), type: 'sabaq', attendance: 'Hadir', startPage: 69, endPage: 72, startSurahNo: 3, startAyat: 149, endSurahNo: 3, endAyat: 173, errors: { fatih: 0, tanbih: 0, tajwid: 0, fashahah: 0, waqaf: 0 }, mark: 100, remarks: 'Suara jelas dan tertib' },
      { id: 'r-9', studentId: 'stu-2', date: isoDateDaysAgo(0), type: 'manzil', attendance: 'Hadir', startPage: 22, endPage: 41, startSurahNo: 2, startAyat: 142, endSurahNo: 2, endAyat: 252, errors: { fatih: 0, tanbih: 0, tajwid: 1, fashahah: 0, waqaf: 0 }, mark: 99, remarks: 'Sangat lancar & yakin' },

      // stu-3 (sasaran khas 1-7)
      { id: 'r-10', studentId: 'stu-3', date: isoDateDaysAgo(18), type: 'sabaq', attendance: 'Hadir', startPage: 1, endPage: 41, startSurahNo: 1, startAyat: 1, endSurahNo: 2, endAyat: 252, errors: { fatih: 1, tanbih: 1, tajwid: 2, fashahah: 0, waqaf: 0 }, mark: 91, remarks: 'Berhati-hati ayat mutasyabihat' },
      { id: 'r-11', studentId: 'stu-3', date: isoDateDaysAgo(3), type: 'sabaq', attendance: 'Hadir', startPage: 42, endPage: 61, startSurahNo: 2, startAyat: 253, endSurahNo: 3, endAyat: 92, errors: { fatih: 0, tanbih: 2, tajwid: 1, fashahah: 1, waqaf: 0 }, mark: 94, remarks: 'Perlu perkemas hukum mad & dengung' },
      { id: 'r-12', studentId: 'stu-3', date: isoDateDaysAgo(2), type: 'sabaqi', attendance: 'Hadir', startPage: 50, endPage: 61, startSurahNo: 3, startAyat: 1, endSurahNo: 3, endAyat: 92, errors: { fatih: 0, tanbih: 1, tajwid: 1, fashahah: 0, waqaf: 0 }, mark: 97, remarks: 'Lancar' },

      // stu-4 (perlu bimbingan & sudah lama tidak tasmik)
      { id: 'r-13', studentId: 'stu-4', date: isoDateDaysAgo(16), type: 'sabaq', attendance: 'Hadir', startPage: 1, endPage: 18, startSurahNo: 1, startAyat: 1, endSurahNo: 2, endAyat: 119, errors: { fatih: 2, tanbih: 3, tajwid: 3, fashahah: 1, waqaf: 2 }, mark: 79, remarks: 'Banyak berhenti / teragak-agak' },
      { id: 'r-14', studentId: 'stu-4', date: isoDateDaysAgo(5), type: 'sabaq', attendance: 'Hadir', startPage: 19, endPage: 22, startSurahNo: 2, startAyat: 120, endSurahNo: 2, endAyat: 145, errors: { fatih: 3, tanbih: 2, tajwid: 2, fashahah: 2, waqaf: 1 }, mark: 76.5, remarks: 'Ulang semula sebelum maju' },
      { id: 'r-15', studentId: 'stu-4', date: isoDateDaysAgo(1), type: 'sabaq', attendance: 'Sakit', startPage: 0, endPage: 0, startSurahNo: 2, startAyat: 1, endSurahNo: 2, endAyat: 1, errors: { fatih: 0, tanbih: 0, tajwid: 0, fashahah: 0, waqaf: 0 }, mark: null, remarks: 'Demam, surat cuti sakit dihantar.' },

      // stu-5
      { id: 'r-16', studentId: 'stu-5', date: isoDateDaysAgo(14), type: 'sabaq', attendance: 'Hadir', startPage: 1, endPage: 34, startSurahNo: 1, startAyat: 1, endSurahNo: 2, endAyat: 219, errors: { fatih: 1, tanbih: 2, tajwid: 2, fashahah: 1, waqaf: 0 }, mark: 88, remarks: 'Usaha lagi di luar waktu halaqah' },
      { id: 'r-17', studentId: 'stu-5', date: isoDateDaysAgo(4), type: 'sabaq', attendance: 'Hadir', startPage: 35, endPage: 44, startSurahNo: 2, startAyat: 220, endSurahNo: 2, endAyat: 264, errors: { fatih: 1, tanbih: 1, tajwid: 1, fashahah: 0, waqaf: 1 }, mark: 91.5, remarks: 'Peningkatan baik minggu ini' },

      // stu-6 (Sem 2 — dah selesai 1-6 dan mula 7-8)
      { id: 'r-18', studentId: 'stu-6', date: isoDateDaysAgo(35), type: 'sabaq', attendance: 'Hadir', startPage: 1, endPage: 121, startSurahNo: 1, startAyat: 1, endSurahNo: 5, endAyat: 81, errors: { fatih: 0, tanbih: 1, tajwid: 1, fashahah: 0, waqaf: 0 }, mark: 97, remarks: 'Rekod hafazan semester 1 dibawa ke hadapan' },
      { id: 'r-19', studentId: 'stu-6', date: isoDateDaysAgo(1), type: 'sabaq', attendance: 'Hadir', startPage: 122, endPage: 158, startSurahNo: 5, startAyat: 82, endSurahNo: 7, endAyat: 67, errors: { fatih: 0, tanbih: 1, tajwid: 1, fashahah: 0, waqaf: 1 }, mark: 96.5, remarks: 'Makhraj dan tajwid kemas' },
      { id: 'r-20', studentId: 'stu-6', date: isoDateDaysAgo(0), type: 'manzil', attendance: 'Hadir', startPage: 102, endPage: 121, startSurahNo: 4, startAyat: 148, endSurahNo: 5, endAyat: 81, errors: { fatih: 0, tanbih: 0, tajwid: 1, fashahah: 0, waqaf: 0 }, mark: 99, remarks: 'Sangat lancar & yakin' }
    ],
    exams: [
      {
        id: 'ex-1',
        studentId: 'stu-1',
        date: isoDateDaysAgo(8),
        type: 'Ujian Syafawi Bulanan',
        examiner: 'Ustaz Muhammad Firdaus',
        juzuks: [1, 2],
        mode: 'syafawi',
        questions: [
          {
            id: 'q-1',
            juzuk: 1,
            surahNo: 2,
            page: 9,
            ayahPrompt: 'Ayat 58 — وَإِذْ قُلْنَا ادْخُلُوا هَٰذِهِ الْقَرْيَةَ...',
            errors: { fatih: 0, tanbih: 1, tajwid: 1, fashahah: 0, waqaf: 0 },
            score: 97,
            note: 'Sedikit teragak-agak pada sambungan ayat 60.'
          },
          {
            id: 'q-2',
            juzuk: 2,
            surahNo: 2,
            page: 28,
            ayahPrompt: 'Ayat 183 — يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ...',
            errors: { fatih: 0, tanbih: 0, tajwid: 1, fashahah: 0, waqaf: 1 },
            score: 98.5,
            note: 'Bacaan lancar dan fasih.'
          },
          {
            id: 'q-3',
            juzuk: 2,
            surahNo: 2,
            page: 37,
            ayahPrompt: 'Ayat 230 — فَإِن طَلَّقَهَا فَلَا تَحِلُّ لَهُ مِن بَعْدُ...',
            errors: { fatih: 1, tanbih: 0, tajwid: 1, fashahah: 1, waqaf: 0 },
            score: 93,
            note: 'Diberi 1 fatih pada awal muka surat 38.'
          }
        ],
        totalMark: 96.2,
        grade: 'A+',
        predikat: 'Mumtaz',
        status: 'Lulus',
        remarks: 'Prestasi cemerlang! Kekalkan disiplin muraja\'ah harian.'
      },
      {
        id: 'ex-2',
        studentId: 'stu-4',
        date: isoDateDaysAgo(6),
        type: 'Ujian Ulangan Tasmik',
        examiner: 'Ustazah Aminah binti Salleh',
        juzuks: [1],
        mode: 'syafawi',
        questions: [
          {
            id: 'q-4',
            juzuk: 1,
            surahNo: 2,
            page: 6,
            ayahPrompt: 'Ayat 30 — وَإِذْ قَالَ رَبُّكَ لِلْمَلَائِكَةِ إِنِّي جَاعِلٌ فِي الْأَرْضِ خَلِيفَةً...',
            errors: { fatih: 2, tanbih: 2, tajwid: 3, fashahah: 1, waqaf: 2 },
            score: 81,
            note: 'Perlu ulang baris dan hukum mad.'
          },
          {
            id: 'q-5',
            juzuk: 1,
            surahNo: 2,
            page: 14,
            ayahPrompt: 'Ayat 89 — وَلَمَّا جَاءَهُمْ كِتَابٌ مِّنْ عِندِ اللَّهِ...',
            errors: { fatih: 5, tanbih: 4, tajwid: 3, fashahah: 2, waqaf: 2 },
            score: 61,
            note: 'Banyak lupa pada ayat mutasyabihat Bani Israil.'
          }
        ],
        totalMark: 71,
        grade: 'B+',
        predikat: 'Jayyid Jiddan',
        status: 'Lulus',
        remarks: 'Lulus tetapi perlu sesi pengukuhan tambahan bagi Juzuk 1 sebelum ujian pertengahan semester.'
      }
    ],
    sentLog: {} // studentId -> last sent ISO date
  };
}
