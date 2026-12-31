// Pemetaan Mushaf Resm Uthmani (Standard Madinah 604 muka surat — diguna pakai di Malaysia)

const JUZUK_PAGES = [
  { juzuk: 1,  start: 1,   end: 21  },
  { juzuk: 2,  start: 22,  end: 41  },
  { juzuk: 3,  start: 42,  end: 61  },
  { juzuk: 4,  start: 62,  end: 81  },
  { juzuk: 5,  start: 82,  end: 101 },
  { juzuk: 6,  start: 102, end: 121 },
  { juzuk: 7,  start: 122, end: 141 },
  { juzuk: 8,  start: 142, end: 161 },
  { juzuk: 9,  start: 162, end: 181 },
  { juzuk: 10, start: 182, end: 201 },
  { juzuk: 11, start: 202, end: 221 },
  { juzuk: 12, start: 222, end: 241 },
  { juzuk: 13, start: 242, end: 261 },
  { juzuk: 14, start: 262, end: 281 },
  { juzuk: 15, start: 282, end: 301 },
  { juzuk: 16, start: 302, end: 321 },
  { juzuk: 17, start: 322, end: 341 },
  { juzuk: 18, start: 342, end: 361 },
  { juzuk: 19, start: 362, end: 381 },
  { juzuk: 20, start: 382, end: 401 },
  { juzuk: 21, start: 402, end: 421 },
  { juzuk: 22, start: 422, end: 441 },
  { juzuk: 23, start: 442, end: 461 },
  { juzuk: 24, start: 462, end: 481 },
  { juzuk: 25, start: 482, end: 501 },
  { juzuk: 26, start: 502, end: 521 },
  { juzuk: 27, start: 522, end: 541 },
  { juzuk: 28, start: 542, end: 561 },
  { juzuk: 29, start: 562, end: 581 },
  { juzuk: 30, start: 582, end: 604 }
];

// [no, nama, arab, mukaSuratMula, jumlahAyat]
const SURAH_LIST_RAW = [
  [1, "Al-Fatihah", "الفاتحة", 1, 7],
  [2, "Al-Baqarah", "البقرة", 2, 286],
  [3, "Ali 'Imran", "آل عمران", 50, 200],
  [4, "An-Nisa'", "النساء", 77, 176],
  [5, "Al-Ma'idah", "المائدة", 106, 120],
  [6, "Al-An'am", "الأنعام", 128, 165],
  [7, "Al-A'raf", "الأعراف", 151, 206],
  [8, "Al-Anfal", "الأنفال", 177, 75],
  [9, "At-Taubah", "التوبة", 187, 129],
  [10, "Yunus", "يونس", 208, 109],
  [11, "Hud", "هود", 221, 123],
  [12, "Yusuf", "يوسف", 235, 111],
  [13, "Ar-Ra'd", "الرعد", 249, 43],
  [14, "Ibrahim", "إبراهيم", 255, 52],
  [15, "Al-Hijr", "الحجر", 262, 99],
  [16, "An-Nahl", "النحل", 267, 128],
  [17, "Al-Isra'", "الإسراء", 282, 111],
  [18, "Al-Kahf", "الكهف", 293, 110],
  [19, "Maryam", "مريم", 305, 98],
  [20, "Taha", "طه", 312, 135],
  [21, "Al-Anbiya'", "الأنبياء", 322, 112],
  [22, "Al-Hajj", "الحج", 332, 78],
  [23, "Al-Mu'minun", "المؤمنون", 342, 118],
  [24, "An-Nur", "النور", 350, 64],
  [25, "Al-Furqan", "الفرقان", 359, 77],
  [26, "Asy-Syu'ara'", "الشعراء", 367, 227],
  [27, "An-Naml", "النمل", 377, 93],
  [28, "Al-Qasas", "القصص", 385, 88],
  [29, "Al-'Ankabut", "العنكبوت", 396, 69],
  [30, "Ar-Rum", "الروم", 404, 60],
  [31, "Luqman", "لقمان", 411, 34],
  [32, "As-Sajdah", "السجدة", 415, 30],
  [33, "Al-Ahzab", "الأحزاب", 418, 73],
  [34, "Saba'", "سبأ", 428, 54],
  [35, "Fatir", "فاطر", 434, 45],
  [36, "Yasin", "يس", 440, 83],
  [37, "As-Saffat", "الصافات", 446, 182],
  [38, "Sad", "ص", 453, 88],
  [39, "Az-Zumar", "الزمر", 458, 75],
  [40, "Ghafir", "غافر", 467, 85],
  [41, "Fussilat", "فصلت", 477, 54],
  [42, "Asy-Syura", "الشورى", 483, 53],
  [43, "Az-Zukhruf", "الزخرف", 489, 89],
  [44, "Ad-Dukhan", "الدخان", 496, 59],
  [45, "Al-Jasiyah", "الجاثية", 499, 37],
  [46, "Al-Ahqaf", "الأحقاف", 502, 35],
  [47, "Muhammad", "محمد", 507, 38],
  [48, "Al-Fath", "الفتح", 511, 29],
  [49, "Al-Hujurat", "الحجرات", 515, 18],
  [50, "Qaf", "ق", 518, 45],
  [51, "Az-Zariyat", "الذاريات", 520, 60],
  [52, "At-Tur", "الطور", 523, 49],
  [53, "An-Najm", "النجم", 526, 62],
  [54, "Al-Qamar", "القمر", 528, 55],
  [55, "Ar-Rahman", "الرحمن", 531, 78],
  [56, "Al-Waqi'ah", "الواقعة", 534, 96],
  [57, "Al-Hadid", "الحديد", 537, 29],
  [58, "Al-Mujadilah", "المجادلة", 542, 22],
  [59, "Al-Hasyr", "الحشر", 545, 24],
  [60, "Al-Mumtahanah", "الممتحنة", 549, 13],
  [61, "As-Saff", "الصف", 551, 14],
  [62, "Al-Jumu'ah", "الجمعة", 553, 11],
  [63, "Al-Munafiqun", "المنافقون", 554, 11],
  [64, "At-Taghabun", "التغابن", 556, 18],
  [65, "At-Talaq", "الطلاق", 558, 12],
  [66, "At-Tahrim", "التحريم", 560, 12],
  [67, "Al-Mulk", "الملك", 562, 30],
  [68, "Al-Qalam", "القلم", 564, 52],
  [69, "Al-Haqqah", "الحاقة", 566, 52],
  [70, "Al-Ma'arij", "المعارج", 568, 44],
  [71, "Nuh", "نوح", 570, 28],
  [72, "Al-Jinn", "الجن", 572, 28],
  [73, "Al-Muzzammil", "المزمل", 574, 20],
  [74, "Al-Muddassir", "المدثر", 575, 56],
  [75, "Al-Qiyamah", "القيامة", 577, 40],
  [76, "Al-Insan", "الإنسان", 578, 31],
  [77, "Al-Mursalat", "المرسلات", 580, 50],
  [78, "An-Naba'", "النبأ", 582, 40],
  [79, "An-Nazi'at", "النازعات", 583, 46],
  [80, "'Abasa", "عبس", 585, 42],
  [81, "At-Takwir", "التكوير", 586, 29],
  [82, "Al-Infitar", "الانفطار", 587, 19],
  [83, "Al-Mutaffifin", "المطففين", 587, 36],
  [84, "Al-Insyiqaq", "الانشقاق", 589, 25],
  [85, "Al-Buruj", "البروج", 590, 22],
  [86, "At-Tariq", "الطارق", 591, 17],
  [87, "Al-A'la", "الأعلى", 591, 19],
  [88, "Al-Ghasyiyah", "الغاشية", 592, 26],
  [89, "Al-Fajr", "الفجر", 593, 30],
  [90, "Al-Balad", "البلد", 594, 20],
  [91, "Asy-Syams", "الشمس", 595, 15],
  [92, "Al-Lail", "الليل", 595, 21],
  [93, "Ad-Duha", "الضحى", 596, 11],
  [94, "Asy-Syarh", "الشرح", 596, 8],
  [95, "At-Tin", "التين", 597, 8],
  [96, "Al-'Alaq", "العلق", 597, 19],
  [97, "Al-Qadr", "القدر", 598, 5],
  [98, "Al-Bayyinah", "البينة", 598, 8],
  [99, "Az-Zalzalah", "الزلزلة", 599, 8],
  [100, "Al-'Adiyat", "العاديات", 599, 11],
  [101, "Al-Qari'ah", "القارعة", 600, 11],
  [102, "At-Takasur", "التكاثر", 600, 8],
  [103, "Al-'Asr", "العصر", 601, 3],
  [104, "Al-Humazah", "الهمزة", 601, 9],
  [105, "Al-Fil", "الفيل", 601, 5],
  [106, "Quraisy", "قريش", 602, 4],
  [107, "Al-Ma'un", "الماعون", 602, 7],
  [108, "Al-Kausar", "الكوثر", 602, 3],
  [109, "Al-Kafirun", "الكافرون", 603, 6],
  [110, "An-Nasr", "النصر", 603, 3],
  [111, "Al-Masad", "المسد", 603, 5],
  [112, "Al-Ikhlas", "الإخلاص", 604, 4],
  [113, "Al-Falaq", "الفلق", 604, 5],
  [114, "An-Nas", "الناس", 604, 6]
];

const SURAH_LIST = SURAH_LIST_RAW.map((s, idx) => {
  const nextStart = SURAH_LIST_RAW[idx + 1] ? SURAH_LIST_RAW[idx + 1][3] : 605;
  const endPage = nextStart > s[3] ? nextStart - 1 : s[3];
  return {
    no: s[0],
    name: s[1],
    arabic: s[2],
    startPage: s[3],
    endPage,
    ayat: s[4]
  };
});

function getJuzukByPage(page) {
  const p = Math.max(1, Math.min(604, Number(page) || 1));
  const found = JUZUK_PAGES.find(j => p >= j.start && p <= j.end);
  return found ? found.juzuk : 1;
}

function getJuzukInfo(juzuk) {
  return JUZUK_PAGES.find(j => j.juzuk === Number(juzuk)) || JUZUK_PAGES[0];
}

function getSurahByNo(no) {
  return SURAH_LIST.find(s => s.no === Number(no)) || SURAH_LIST[0];
}

function getPrimarySurahByPage(page) {
  const p = Math.max(1, Math.min(604, Number(page) || 1));
  let matched = SURAH_LIST[0];
  for (const s of SURAH_LIST) {
    if (s.startPage <= p) matched = s;
    else break;
  }
  return matched;
}

function getSurahsInJuzuk(juzuk) {
  const info = getJuzukInfo(juzuk);
  return SURAH_LIST.filter(s => s.startPage <= info.end && s.endPage >= info.start);
}

function expandJuzuksToPages(juzukArray) {
  const pages = new Set();
  (juzukArray || []).forEach(jz => {
    const info = getJuzukInfo(jz);
    if (!info) return;
    for (let p = info.start; p <= info.end; p++) pages.add(p);
  });
  return pages;
}

function formatJuzukList(juzukArray) {
  if (!juzukArray || !juzukArray.length) return 'Tiada';
  const sorted = [...new Set(juzukArray.map(Number))].sort((a, b) => a - b);
  if (sorted.length === 30) return 'Juzuk 1–30 (Khatam)';
  const ranges = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
  return `Juzuk ${ranges.join(', ')}`;
}

function rangeArray(from, to) {
  const a = Math.max(1, Math.min(30, Number(from) || 1));
  const b = Math.max(1, Math.min(30, Number(to) || 1));
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const arr = [];
  for (let i = lo; i <= hi; i++) arr.push(i);
  return arr;
}
