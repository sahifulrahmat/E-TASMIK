// e-Tasmik Tahfiz Malaysia — Enjin Aplikasi Telefon Pintar (Mobile-First)
'use strict';

const STORAGE_KEY = 'etasmik_tahfiz_my_v1';

let state = loadState();
let ui = {
  view: 'dashboard',
  prevView: 'dashboard',
  selectedStudentId: null,
  profileStudentId: null,
  profileTab: 'history',
  // Tasmik form draft
  tasmikMode: 'sabaq', // sabaq | sabaqi | manzil | attendance
  tasmikDate: todayISO(),
  tasmikAttendance: 'Hadir',
  tasmikStartPage: 1,
  tasmikEndPage: 2,
  tasmikStartSurah: 1,
  tasmikStartAyat: 1,
  tasmikEndSurah: 2,
  tasmikEndAyat: 5,
  tasmikErrors: emptyErrors(),
  tasmikRemarks: '',
  tasmikEditingId: null,
  tasmikHistoryFilter: 'all',
  // Student list filter
  stuSearch: '',
  stuFilterSem: 'all',
  stuFilterHalaqah: 'all',
  // Exam view
  examSubView: 'list', // list | form
  examDraft: null,
  // Parent hub
  parentStudentId: null,
  parentReportType: 'latest', // latest | weekly | semester | exam | reminder
  parentCustomText: '',
  parentDirty: false,
  // Settings editor expanded semester
  editingSemId: null
};

// ============ Utilities ============
function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
}

function emptyErrors() {
  return { fatih: 0, tanbih: 0, tajwid: 0, fashahah: 0, waqaf: 0 };
}

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateMY(iso) {
  if (!iso) return '-';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function daysBetween(isoA, isoB) {
  const a = new Date(isoA + 'T00:00:00');
  const b = new Date(isoB + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}

function initials(name) {
  const cleaned = (name || '')
    .replace(/\b(bin|binti|bte|b\.|bt\.|muhammad|mohd|ahmad|nurul|nur|siti|dr\.|ustaz|ustazah)\b/gi, '')
    .trim();
  const parts = (cleaned || name || 'P').split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function shortName(fullName) {
  const words = (fullName || '').trim().split(/\s+/);
  if (words.length <= 2) return fullName;
  // Take up to 2 words skipping bin/binti
  const idx = words.findIndex(w => /^(bin|binti|bte|b\.|bt\.)$/i.test(w));
  if (idx > 0) return words.slice(0, Math.min(idx, 2)).join(' ');
  return words.slice(0, 2).join(' ');
}

function normalizePhoneMY(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('60')) return digits;
  if (digits.startsWith('0')) return '6' + digits;
  if (digits.startsWith('1')) return '60' + digits;
  return digits;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.settings && Array.isArray(parsed.students)) return parsed;
    }
  } catch (e) {
    console.warn('Gagal membaca localStorage:', e);
  }
  return buildInitialState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    toast('Storan telefon penuh! Sila buat sandaran JSON.', true);
  }
}

function toast(msg, isError = false) {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' error' : '');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 2800);
}

// ============ Domain Calculations ============
function calcMarkFromErrors(errors) {
  const p = state.settings.penalties;
  let totalDeduction = 0;
  ERROR_DEFINITIONS.forEach(def => {
    totalDeduction += (Number(errors?.[def.key]) || 0) * (Number(p[def.key]) || 0);
  });
  return Math.max(0, Math.round((100 - totalDeduction) * 10) / 10);
}

function getSemesterObj(semId) {
  return state.settings.semesters.find(s => s.id === semId) || state.settings.semesters[0] || {
    id: 'default', name: 'Semester 1', juzuks: rangeArray(1, 5), isRevision: false
  };
}

function getStudentTargetJuzuks(student) {
  if (student.customJuzuks && student.customJuzuks.length) {
    return student.customJuzuks;
  }
  const sem = getSemesterObj(student.semesterId);
  return sem ? sem.juzuks : rangeArray(1, 5);
}

function getStudentCoveredPages(studentId, types = ['sabaq']) {
  const pages = new Set();
  state.records.forEach(r => {
    if (r.studentId !== studentId) return;
    if (!types.includes(r.type)) return;
    if (r.attendance && r.attendance !== 'Hadir') return;
    const sp = Number(r.startPage) || 0;
    const ep = Number(r.endPage) || 0;
    if (sp <= 0 || ep <= 0) return;
    const lo = Math.min(sp, ep);
    const hi = Math.max(sp, ep);
    for (let p = Math.max(1, lo); p <= Math.min(604, hi); p++) pages.add(p);
  });
  return pages;
}

function getStudentTestedJuzuks(studentId) {
  const set = new Set();
  state.exams.forEach(ex => {
    if (ex.studentId !== studentId) return;
    (ex.juzuks || []).forEach(jz => set.add(Number(jz)));
    (ex.questions || []).forEach(q => { if (q.juzuk) set.add(Number(q.juzuk)); });
  });
  return set;
}

function getSemesterProgressWeek() {
  const s = state.settings;
  const totalWeeks = Math.max(1, Number(s.totalWeeks) || 14);
  const start = s.semesterStart || todayISO();
  const elapsedDays = daysBetween(start, todayISO());
  const currentWeek = Math.max(1, Math.min(totalWeeks, Math.floor(elapsedDays / 7) + 1));
  const expectedPct = Math.max(5, Math.min(100, Math.round((currentWeek / totalWeeks) * 100)));
  return { currentWeek, totalWeeks, expectedPct };
}

function getStudentStats(student) {
  const targetJuzuks = getStudentTargetJuzuks(student);
  const targetPagesSet = expandJuzuksToPages(targetJuzuks);
  const targetPagesCount = targetPagesSet.size || 1;
  const coveredSabaq = getStudentCoveredPages(student.id, ['sabaq']);
  const coveredInTarget = [...targetPagesSet].filter(p => coveredSabaq.has(p)).length;
  const pct = Math.min(100, Math.round((coveredInTarget / targetPagesCount) * 100));

  const studentRecs = state.records
    .filter(r => r.studentId === student.id)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id));

  const hadirRecs = studentRecs.filter(r => r.attendance === 'Hadir' && r.startPage > 0);
  const lastSabaq = hadirRecs.find(r => r.type === 'sabaq') || null;
  const lastAny = hadirRecs[0] || null;
  const nextStartPage = lastSabaq ? Math.min(604, Number(lastSabaq.endPage) + 1) : (targetJuzuks.length ? getJuzukInfo(targetJuzuks[0]).start : 1);

  const daysSinceLast = lastAny ? daysBetween(lastAny.date, todayISO()) : 999;

  // Weekly ulangan pages (last 7 days)
  const weekAgo = isoDateDaysAgo(6);
  let weeklyUlanganPages = 0;
  let weeklySabaqPages = 0;
  let weeklySessions = 0;
  studentRecs.forEach(r => {
    if (r.date >= weekAgo && r.attendance === 'Hadir' && r.startPage > 0) {
      weeklySessions++;
      const count = Math.abs(r.endPage - r.startPage) + 1;
      if (r.type === 'sabaq') weeklySabaqPages += count;
      else weeklyUlanganPages += count;
    }
  });

  // Average mark of recent records
  const markedRecs = hadirRecs.filter(r => r.mark !== null && r.mark !== undefined);
  const avgMark = markedRecs.length
    ? Math.round((markedRecs.reduce((sum, r) => sum + Number(r.mark), 0) / markedRecs.length) * 10) / 10
    : null;

  // Exams
  const stuExams = state.exams
    .filter(e => e.studentId === student.id)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const latestExam = stuExams[0] || null;

  // Pace status
  const { expectedPct } = getSemesterProgressWeek();
  let pace = { label: 'Ikut Jadual', badge: 'badge-green', barClass: '' };
  if (pct >= 100) pace = { label: 'Selesai Sasaran', badge: 'badge-gold', barClass: 'gold' };
  else if (pct >= expectedPct + 8) pace = { label: 'Mendahului', badge: 'badge-green', barClass: '' };
  else if (pct < expectedPct - 20) pace = { label: 'Perlu Bimbingan', badge: 'badge-danger', barClass: 'danger' };
  else if (pct < expectedPct - 8) pace = { label: 'Agak Perlahan', badge: 'badge-warn', barClass: 'warn' };

  return {
    targetJuzuks,
    targetPagesCount,
    coveredSabaq,
    coveredInTarget,
    pct,
    totalCoveredAll: coveredSabaq.size,
    lastSabaq,
    lastAny,
    nextStartPage,
    daysSinceLast,
    weeklyUlanganPages,
    weeklySabaqPages,
    weeklySessions,
    avgMark,
    stuExams,
    latestExam,
    studentRecs,
    pace
  };
}

function getAllHalaqahs() {
  const set = new Set();
  state.students.forEach(s => { if (s.halaqah) set.add(s.halaqah.trim()); });
  return [...set].sort();
}

// ============ Navigation & AppBar ============
function navigate(view, opts = {}) {
  ui.prevView = ui.view;
  ui.view = view;
  if (opts.studentId) {
    ui.selectedStudentId = opts.studentId;
    ui.parentStudentId = opts.studentId;
  }
  if (opts.profileStudentId) {
    ui.profileStudentId = opts.profileStudentId;
    ui.profileTab = opts.profileTab || 'history';
  }
  if (opts.tasmikMode) ui.tasmikMode = opts.tasmikMode;
  if (opts.prefillTasmik && opts.studentId) {
    prefillTasmikForStudent(opts.studentId, opts.prefillPage);
  }
  if (opts.parentReportType) {
    ui.parentReportType = opts.parentReportType;
    ui.parentDirty = false;
  }
  if (opts.openExamForm) {
    startNewExam(opts.studentId || ui.selectedStudentId);
  }
  if (opts.closeExamForm) {
    ui.examSubView = 'list';
  }

  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function updateAppBar() {
  const titleEl = document.getElementById('page-title');
  const subEl = document.getElementById('page-subtitle');
  const backBtn = document.getElementById('appbar-back');
  const logoEl = document.getElementById('appbar-logo');
  const settingsBtn = document.getElementById('btn-open-settings');

  const metaMap = {
    dashboard: { t: 'e-Tasmik Tahfiz', s: state.settings.institutionName, back: false },
    students: { t: 'Senarai Pelajar', s: `${state.students.length} pelajar berdaftar`, back: false },
    profile: { t: 'Profil Pelajar', s: 'Peta 30 Juzuk & Rekod', back: true },
    tasmik: { t: 'Tasmik & Ulangan', s: 'Rekod pantas halaqah', back: false },
    exams: { t: ui.examSubView === 'form' ? 'Borang Ujian Syafawi' : 'Ujian & Markah', s: 'Pemarkahan & rekod soalan', back: ui.examSubView === 'form' },
    parents: { t: 'Hantar ke Ibu Bapa', s: 'Laporan pantas WhatsApp', back: false },
    settings: { t: 'Sukatan & Tetapan', s: 'Proforma & potongan markah', back: true }
  };

  const info = metaMap[ui.view] || metaMap.dashboard;
  titleEl.textContent = info.t;
  subEl.textContent = info.s;
  backBtn.hidden = !info.back;
  logoEl.hidden = info.back;
  settingsBtn.classList.toggle('active', ui.view === 'settings');

  // Update bottom tabbar active state
  document.querySelectorAll('#tabbar .tab-item').forEach(btn => {
    const v = btn.dataset.view;
    const isActive = v === ui.view || (v === 'students' && ui.view === 'profile');
    btn.classList.toggle('active', isActive);
  });
}

// ============ Modal (Bottom Sheet) ============
function openSheet(title, htmlContent) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = htmlContent;
  document.getElementById('modal-backdrop').hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeSheet() {
  document.getElementById('modal-backdrop').hidden = true;
  document.body.style.overflow = '';
}

function confirmSheet(title, message, confirmLabel, onConfirm, isDanger = true) {
  openSheet(title, `
    <div class="stack-md">
      <p style="margin:0;color:var(--text-muted);font-size:14px;">${esc(message)}</p>
      <div class="grid-2">
        <button class="btn btn-outline" type="button" onclick="closeSheet()">Batal</button>
        <button class="btn ${isDanger ? 'btn-danger-soft' : 'btn-primary'}" type="button" id="confirm-yes-btn">${esc(confirmLabel)}</button>
      </div>
    </div>
  `);
  document.getElementById('confirm-yes-btn').onclick = () => {
    closeSheet();
    onConfirm();
  };
}

// ============ Render Router ============
function render() {
  updateAppBar();
  const main = document.getElementById('main-content');
  if (ui.view === 'dashboard') main.innerHTML = renderDashboard();
  else if (ui.view === 'students') main.innerHTML = renderStudents();
  else if (ui.view === 'profile') main.innerHTML = renderStudentProfile();
  else if (ui.view === 'tasmik') main.innerHTML = renderTasmik();
  else if (ui.view === 'exams') main.innerHTML = renderExams();
  else if (ui.view === 'parents') main.innerHTML = renderParents();
  else if (ui.view === 'settings') main.innerHTML = renderSettings();
  bindViewEvents();
}

// ============ VIEW 1: DASHBOARD ============
function renderDashboard() {
  const { currentWeek, totalWeeks, expectedPct } = getSemesterProgressWeek();
  const weekAgo = isoDateDaysAgo(6);
  const weekRecs = state.records.filter(r => r.date >= weekAgo && r.attendance === 'Hadir' && r.startPage > 0);
  const allStats = state.students.map(s => ({ student: s, stats: getStudentStats(s) }));
  const avgPct = allStats.length
    ? Math.round(allStats.reduce((sum, x) => sum + x.stats.pct, 0) / allStats.length)
    : 0;
  const avgExam = state.exams.length
    ? Math.round((state.exams.reduce((sum, e) => sum + Number(e.totalMark || 0), 0) / state.exams.length) * 10) / 10
    : null;

  // 7-day activity
  const dayNames = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
  const activity = [];
  for (let i = 6; i >= 0; i--) {
    const iso = isoDateDaysAgo(i);
    const d = new Date(iso + 'T00:00:00');
    const count = state.records.filter(r => r.date === iso && r.attendance === 'Hadir').length;
    activity.push({ iso, day: dayNames[d.getDay()], count });
  }
  const maxAct = Math.max(1, ...activity.map(a => a.count));

  // Attention list
  const attention = allStats.filter(x => x.stats.daysSinceLast >= 3 || x.stats.pace.label === 'Perlu Bimbingan');

  return `
    <section class="hero-card">
      <div class="hero-inner">
        <div class="hero-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
        <h2 class="hero-title">Assalamualaikum, ${esc(shortName(state.settings.lecturerName || 'Pensyarah'))}</h2>
        <div class="hero-meta">${esc(state.settings.programName)}</div>
        <div class="hero-pills">
          <span class="hero-pill">📅 Minggu ${currentWeek}/${totalWeeks} (${expectedPct}%)</span>
          <span class="hero-pill">📘 ${esc(state.settings.sessionLabel)}</span>
          <span class="hero-pill">👥 ${state.students.length} Pelajar</span>
        </div>
        <div class="hero-actions">
          <button class="btn btn-gold btn-sm" type="button" onclick="navigate('tasmik')">+ Rekod Tasmik</button>
          <button class="btn btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.22);" type="button" onclick="openAddStudentSheet()">+ Daftar Pelajar</button>
        </div>
      </div>
    </section>

    <section class="quick-grid" aria-label="Tindakan Pantas">
      <button class="quick-tile" type="button" onclick="navigate('tasmik', { tasmikMode: 'sabaq' })">
        <span class="quick-icon green">📖</span>
        <span>Tasmik Baru</span>
      </button>
      <button class="quick-tile" type="button" onclick="navigate('tasmik', { tasmikMode: 'manzil' })">
        <span class="quick-icon gold">🔁</span>
        <span>Ulangan</span>
      </button>
      <button class="quick-tile" type="button" onclick="navigate('exams', { openExamForm: true })">
        <span class="quick-icon blue">📝</span>
        <span>Rekod Ujian</span>
      </button>
      <button class="quick-tile" type="button" onclick="navigate('parents')">
        <span class="quick-icon wa">💬</span>
        <span>WhatsApp</span>
      </button>
    </section>

    <section class="kpi-grid">
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Sesi Minggu Ini</div>
          <div class="kpi-value">${weekRecs.length}</div>
          <div class="kpi-foot">Tasmik &amp; ulangan</div>
        </div>
        <div class="kpi-icon green">📚</div>
      </div>
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Purata Sasaran</div>
          <div class="kpi-value">${avgPct}%</div>
          <div class="kpi-foot">Jangkaan: ${expectedPct}%</div>
        </div>
        <div class="kpi-icon gold">🎯</div>
      </div>
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Purata Ujian</div>
          <div class="kpi-value">${avgExam !== null ? avgExam + '%' : '-'}</div>
          <div class="kpi-foot">${state.exams.length} kertas direkod</div>
        </div>
        <div class="kpi-icon blue">🏆</div>
      </div>
      <div class="kpi-card">
        <div>
          <div class="kpi-label">Perlu Perhatian</div>
          <div class="kpi-value">${attention.length}</div>
          <div class="kpi-foot">Lewat / perlahan</div>
        </div>
        <div class="kpi-icon warn">⚠️</div>
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <div>
          <h3 class="card-title">Aktiviti 7 Hari Terkini</h3>
          <p class="card-sub">Bilangan sesi tasmik &amp; ulangan direkod</p>
        </div>
      </div>
      <div class="activity-cols">
        ${activity.map(a => {
          const h = a.count ? Math.max(14, Math.round((a.count / maxAct) * 70)) : 6;
          return `
            <div class="act-col">
              <div class="act-num">${a.count || ''}</div>
              <div class="act-bar ${a.count === 0 ? 'zero' : ''}" style="height:${h}px"></div>
              <div class="act-day">${a.day}</div>
            </div>
          `;
        }).join('')}
      </div>
    </section>

    ${attention.length ? `
      <section class="card">
        <div class="card-head">
          <div>
            <h3 class="card-title">Perlu Perhatian Segera</h3>
            <p class="card-sub">Pelajar yang tertinggal sasaran atau ≥3 hari tidak tasmik</p>
          </div>
        </div>
        <div class="stack-xs">
          ${attention.slice(0, 4).map(({ student, stats }) => {
            const isDanger = stats.pace.label === 'Perlu Bimbingan';
            const reason = stats.daysSinceLast >= 999
              ? 'Belum ada rekod tasmik'
              : stats.daysSinceLast >= 3
                ? `${stats.daysSinceLast} hari tidak tasmik`
                : `${stats.pct}% (sasaran ${expectedPct}%)`;
            return `
              <div class="alert-item ${isDanger ? 'danger' : ''}">
                <div style="min-width:0;">
                  <div style="font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(shortName(student.name))}</div>
                  <div style="font-size:11.5px;color:var(--text-muted);">${esc(reason)}</div>
                </div>
                <div class="row-nowrap">
                  <button class="btn btn-primary btn-xs" type="button" onclick="navigate('tasmik', { studentId: '${student.id}', prefillTasmik: true })">Tasmik</button>
                  <button class="btn btn-whatsapp btn-xs" type="button" onclick="navigate('parents', { studentId: '${student.id}', parentReportType: 'reminder' })">WA</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    ` : ''}

    <section class="card">
      <div class="card-head">
        <div>
          <h3 class="card-title">Kemajuan Pelajar</h3>
          <p class="card-sub">Sentuh pelajar untuk peta 30 juzuk</p>
        </div>
        <button class="btn btn-ghost" type="button" onclick="navigate('students')">Lihat Semua</button>
      </div>
      ${allStats.length ? `
        <div class="stack-sm">
          ${allStats.slice(0, 6).map(({ student, stats }) => `
            <div class="stu-card" style="padding:11px 12px;">
              <div class="row-between" onclick="navigate('profile', { profileStudentId: '${student.id}' })" style="cursor:pointer;">
                <div class="row-nowrap" style="min-width:0;">
                  <div class="avatar ${student.customJuzuks ? 'gold' : ''}">${esc(initials(student.name))}</div>
                  <div style="min-width:0;">
                    <div class="stu-name">${esc(shortName(student.name))}</div>
                    <div class="stu-meta">${esc(formatJuzukList(stats.targetJuzuks))} • ${stats.coveredInTarget}/${stats.targetPagesCount} ms</div>
                  </div>
                </div>
                <span class="badge ${stats.pace.badge}">${stats.pct}%</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${stats.pace.barClass}" style="width:${stats.pct}%"></div>
              </div>
              <div class="row-between" style="font-size:11.5px;color:var(--text-muted);">
                <span>${stats.lastSabaq ? `Akhir: ms ${stats.lastSabaq.endPage} (J${getJuzukByPage(stats.lastSabaq.endPage)})` : 'Belum mula'}</span>
                <div class="row-nowrap" style="gap:6px;">
                  <button class="btn btn-soft btn-xs" type="button" onclick="navigate('tasmik', { studentId: '${student.id}', prefillTasmik: true })">+ Tasmik</button>
                  <button class="btn btn-whatsapp btn-xs" type="button" onclick="navigate('parents', { studentId: '${student.id}' })">WA</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-icon">👥</div>
          <div>Tiada pelajar berdaftar lagi.</div>
          <button class="btn btn-primary btn-sm" style="margin-top:10px;" type="button" onclick="openAddStudentSheet()">+ Daftar Pelajar Pertama</button>
        </div>
      `}
    </section>
  `;
}

// ============ VIEW 2: TASMIK & ULANGAN (FAST MOBILE RECORDER) ============
function prefillTasmikForStudent(studentId, overridePage = null) {
  const stu = state.students.find(s => s.id === studentId);
  if (!stu) return;
  ui.selectedStudentId = stu.id;
  ui.tasmikEditingId = null;
  const stats = getStudentStats(stu);
  const startP = overridePage || (ui.tasmikMode === 'sabaq' ? stats.nextStartPage : Math.max(1, (stats.lastSabaq?.endPage || 1) - 4));
  const clampedStart = Math.max(1, Math.min(604, Number(startP) || 1));
  const endP = Math.min(604, clampedStart + (ui.tasmikMode === 'manzil' ? 19 : ui.tasmikMode === 'sabaqi' ? 4 : 1));
  ui.tasmikStartPage = clampedStart;
  ui.tasmikEndPage = endP;
  const sSurah = getPrimarySurahByPage(clampedStart);
  const eSurah = getPrimarySurahByPage(endP);
  ui.tasmikStartSurah = sSurah.no;
  ui.tasmikStartAyat = 1;
  ui.tasmikEndSurah = eSurah.no;
  ui.tasmikEndAyat = Math.min(eSurah.ayat, 10);
  ui.tasmikErrors = emptyErrors();
  ui.tasmikRemarks = '';
  ui.tasmikAttendance = 'Hadir';
}

function renderTasmik() {
  if (!state.students.length) {
    return `
      <div class="card empty-state">
        <div class="empty-icon">📖</div>
        <h3 style="margin:0 0 6px;">Daftar Pelajar Dahulu</h3>
        <p style="margin:0 0 14px;font-size:13px;">Sila daftar sekurang-kurangnya seorang pelajar untuk mula merekod tasmik &amp; ulangan.</p>
        <button class="btn btn-primary" type="button" onclick="openAddStudentSheet()">+ Daftar Pelajar</button>
      </div>
    `;
  }

  if (!ui.selectedStudentId || !state.students.some(s => s.id === ui.selectedStudentId)) {
    prefillTasmikForStudent(state.students[0].id);
  }
  const stu = state.students.find(s => s.id === ui.selectedStudentId);
  const stats = getStudentStats(stu);
  const mark = calcMarkFromErrors(ui.tasmikErrors);
  const grade = getDefaultGrade(mark, state.settings.passMark);
  const jzStart = getJuzukByPage(ui.tasmikStartPage);
  const jzEnd = getJuzukByPage(ui.tasmikEndPage);
  const pageCount = Math.abs(Number(ui.tasmikEndPage) - Number(ui.tasmikStartPage)) + 1;

  const recentLogs = state.records
    .filter(r => ui.tasmikHistoryFilter === 'all' ? true : r.studentId === stu.id)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id))
    .slice(0, 12);

  return `
    <!-- Student Strip Picker -->
    <section class="stack-xs">
      <div class="row-between">
        <span style="font-size:12.5px;font-weight:800;color:var(--emerald-950);">1. Pilih Pelajar</span>
        <button class="btn btn-ghost" style="font-size:12px;color:var(--emerald-800);" type="button" onclick="openAddStudentSheet()">+ Pelajar Baru</button>
      </div>
      <div class="scroll-strip">
        ${state.students.map(s => {
          const st = getStudentStats(s);
          const active = s.id === stu.id;
          return `
            <button class="sp-chip ${active ? 'active' : ''}" type="button" onclick="selectTasmikStudent('${s.id}')">
              <div>
                <div class="sp-name">${esc(shortName(s.name))}</div>
                <div class="sp-meta">${st.pct}% • ms ${st.nextStartPage}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </section>

    <!-- Main Recorder Card -->
    <section class="card stack-md">
      <!-- Mode Tabs -->
      <div class="segmented" role="tablist">
        <button class="seg-btn ${ui.tasmikMode === 'sabaq' ? 'active' : ''}" type="button" onclick="setTasmikMode('sabaq')">Sabaq</button>
        <button class="seg-btn ${ui.tasmikMode === 'sabaqi' ? 'active' : ''}" type="button" onclick="setTasmikMode('sabaqi')">Sabaqi</button>
        <button class="seg-btn ${ui.tasmikMode === 'manzil' ? 'active' : ''}" type="button" onclick="setTasmikMode('manzil')">Manzil</button>
        <button class="seg-btn ${ui.tasmikMode === 'attendance' ? 'active' : ''}" type="button" onclick="setTasmikMode('attendance')">Hadir</button>
      </div>

      <!-- Mini Student Info Bar -->
      <div class="row-between" style="background:var(--emerald-50);padding:9px 12px;border-radius:12px;border:1px solid #D3E7DC;">
        <div style="min-width:0;">
          <div style="font-size:13px;font-weight:800;color:var(--emerald-950);">${esc(stu.name)}</div>
          <div style="font-size:11.5px;color:var(--emerald-800);">${esc(formatJuzukList(stats.targetJuzuks))} • Selesai ${stats.pct}%</div>
        </div>
        <span class="badge ${RECORD_TYPES[ui.tasmikMode]?.badge || 'badge-gray'}">
          ${ui.tasmikMode === 'attendance' ? 'Kehadiran' : RECORD_TYPES[ui.tasmikMode].label}
        </span>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="t-date">Tarikh Sesi</label>
          <input type="date" id="t-date" value="${esc(ui.tasmikDate)}" />
        </div>
        <div class="field">
          <label for="t-attendance">Status Kehadiran</label>
          <select id="t-attendance">
            ${ATTENDANCE_STATUSES.map(a => `<option value="${a.value}" ${ui.tasmikAttendance === a.value ? 'selected' : ''}>${a.label}</option>`).join('')}
          </select>
        </div>
      </div>

      ${ui.tasmikMode !== 'attendance' && ui.tasmikAttendance === 'Hadir' ? `
        <!-- Quick Juzuk/Page Input -->
        <div class="stack-xs">
          <div class="row-between">
            <span style="font-size:12.5px;font-weight:800;color:var(--emerald-950);">2. Julat Hafazan (Mushaf Uthmani)</span>
            <span class="badge badge-gold">${pageCount} ms • J${jzStart}${jzEnd !== jzStart ? `–${jzEnd}` : ''}</span>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="t-start-page">Muka Surat Mula</label>
              <input type="number" id="t-start-page" min="1" max="604" value="${ui.tasmikStartPage}" />
            </div>
            <div class="field">
              <label for="t-end-page">Muka Surat Akhir</label>
              <input type="number" id="t-end-page" min="1" max="604" value="${ui.tasmikEndPage}" />
            </div>
          </div>

          <!-- Quick Jump Pills -->
          <div class="chip-row">
            <button class="chip" type="button" onclick="quickExtendPages(0)">+1 ms</button>
            <button class="chip" type="button" onclick="quickExtendPages(1)">+2 ms</button>
            <button class="chip" type="button" onclick="quickExtendPages(4)">+5 ms</button>
            <button class="chip" type="button" onclick="quickExtendPages(9)">½ Juzuk</button>
            <button class="chip" type="button" onclick="quickExtendPages(19)">1 Juzuk</button>
          </div>

          <div class="grid-2" style="margin-top:4px;">
            <div class="field">
              <label for="t-start-surah">Surah Mula</label>
              <select id="t-start-surah">
                ${SURAH_LIST.map(s => `<option value="${s.no}" ${Number(ui.tasmikStartSurah) === s.no ? 'selected' : ''}>${s.no}. ${esc(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="t-start-ayat">Ayat Mula</label>
              <input type="number" id="t-start-ayat" min="1" max="286" value="${ui.tasmikStartAyat}" />
            </div>
          </div>

          <div class="grid-2">
            <div class="field">
              <label for="t-end-surah">Surah Akhir</label>
              <select id="t-end-surah">
                ${SURAH_LIST.map(s => `<option value="${s.no}" ${Number(ui.tasmikEndSurah) === s.no ? 'selected' : ''}>${s.no}. ${esc(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="t-end-ayat">Ayat Akhir</label>
              <input type="number" id="t-end-ayat" min="1" max="286" value="${ui.tasmikEndAyat}" />
            </div>
          </div>
        </div>

        <!-- Error Counters -->
        <div class="stack-xs">
          <div class="row-between">
            <span style="font-size:12.5px;font-weight:800;color:var(--emerald-950);">3. Kiraan Kesalahan</span>
            <button class="btn btn-ghost" style="font-size:12px;" type="button" onclick="resetTasmikErrors()">Set Semula</button>
          </div>
          <div class="counter-list">
            ${ERROR_DEFINITIONS.map(def => {
              const val = Number(ui.tasmikErrors[def.key]) || 0;
              const pen = Number(state.settings.penalties[def.key]) || 0;
              return `
                <div class="counter-row">
                  <div>
                    <div class="counter-title">${esc(def.label)}</div>
                    <div class="counter-sub">${esc(def.desc)} (−${pen} markah)</div>
                  </div>
                  <div class="counter-ctrl">
                    <button class="counter-btn" type="button" onclick="adjustTasmikError('${def.key}', -1)" aria-label="Kurang ${esc(def.label)}">−</button>
                    <span class="counter-val">${val}</span>
                    <button class="counter-btn plus" type="button" onclick="adjustTasmikError('${def.key}', 1)" aria-label="Tambah ${esc(def.label)}">+</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Live Mark Box -->
        <div class="live-score-box">
          <div>
            <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">Markah Semasa</div>
            <div class="live-score-num" id="live-tasmik-mark">${mark}%</div>
          </div>
          <div style="text-align:right;">
            <span class="badge ${grade.badge}" style="font-size:13px;padding:5px 12px;">${grade.code} • ${grade.predikat}</span>
            <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">Lulus minimum: ${state.settings.passMark}%</div>
          </div>
        </div>
      ` : ''}

      <!-- Quick Remarks -->
      <div class="field">
        <label for="t-remarks">Ulasan Pensyarah</label>
        <div class="chip-row" style="margin-bottom:4px;">
          ${QUICK_REMARKS.slice(0, 6).map(rem => `
            <button class="chip ${ui.tasmikRemarks === rem ? 'selected' : ''}" type="button" onclick="setTasmikRemark(${JSON.stringify(rem).replace(/"/g, '&quot;')})">${esc(rem)}</button>
          `).join('')}
        </div>
        <textarea id="t-remarks" placeholder="Catatan tambahan (ayat mutasyabihat, cadangan ulangan, sebab tidak hadir...)">${esc(ui.tasmikRemarks)}</textarea>
      </div>

      <!-- Save Actions -->
      <div class="stack-xs">
        <button class="btn btn-primary btn-block" type="button" onclick="saveTasmikRecord(false)">
          ${ui.tasmikEditingId ? '💾 Kemaskini Rekod' : '✓ Simpan Rekod'}
        </button>
        <button class="btn btn-whatsapp btn-block" type="button" onclick="saveTasmikRecord(true)">
          💬 Simpan &amp; Hantar WhatsApp Ibu Bapa
        </button>
      </div>
    </section>

    <!-- Recent Log History -->
    <section class="card stack-sm">
      <div class="row-between">
        <h3 class="card-title">Sejarah Rekod Terkini</h3>
        <div class="segmented" style="width:168px;">
          <button class="seg-btn ${ui.tasmikHistoryFilter === 'student' ? 'active' : ''}" style="min-height:30px;font-size:11px;" type="button" onclick="ui.tasmikHistoryFilter='student';render();">Pelajar Ini</button>
          <button class="seg-btn ${ui.tasmikHistoryFilter === 'all' ? 'active' : ''}" style="min-height:30px;font-size:11px;" type="button" onclick="ui.tasmikHistoryFilter='all';render();">Semua</button>
        </div>
      </div>
      ${recentLogs.length ? recentLogs.map(r => renderLogCard(r)).join('') : `
        <div class="empty-state" style="padding:18px;">Tiada rekod lagi.</div>
      `}
    </section>
  `;
}

function renderLogCard(r) {
  const s = state.students.find(x => x.id === r.studentId);
  const typeInfo = RECORD_TYPES[r.type] || RECORD_TYPES.sabaq;
  const att = ATTENDANCE_STATUSES.find(a => a.value === r.attendance) || ATTENDANCE_STATUSES[0];
  const sSurah = r.startSurahNo ? getSurahByNo(r.startSurahNo) : null;
  const eSurah = r.endSurahNo ? getSurahByNo(r.endSurahNo) : null;
  const rangeText = r.startPage > 0
    ? `ms ${r.startPage}–${r.endPage} (${Math.abs(r.endPage - r.startPage) + 1} ms)`
    : r.attendance;

  return `
    <div class="log-item">
      <div class="row-between">
        <div class="row-nowrap" style="gap:6px;min-width:0;">
          <span class="badge ${r.attendance === 'Hadir' ? typeInfo.badge : att.badge}">${r.attendance === 'Hadir' ? typeInfo.short : att.label}</span>
          <strong style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(s ? shortName(s.name) : 'Pelajar')}</strong>
        </div>
        <span style="font-size:11.5px;color:var(--text-light);flex-shrink:0;">${formatDateMY(r.date)}</span>
      </div>
      <div class="row-between" style="font-size:12.5px;">
        <span style="color:var(--emerald-950);font-weight:600;">
          ${esc(rangeText)}
          ${sSurah && r.startPage > 0 ? `<span style="color:var(--text-muted);font-weight:500;"> • ${esc(sSurah.name)}${eSurah && eSurah.no !== sSurah.no ? ' – ' + esc(eSurah.name) : ''}</span>` : ''}
        </span>
        ${r.mark !== null && r.mark !== undefined ? `<strong style="color:var(--emerald-800);">${r.mark}%</strong>` : ''}
      </div>
      ${r.remarks ? `<div style="font-size:12px;color:var(--text-muted);font-style:italic;">"${esc(r.remarks)}"</div>` : ''}
      <div class="row" style="justify-content:flex-end;gap:6px;margin-top:2px;">
        <button class="btn btn-ghost" style="min-height:28px;font-size:11.5px;color:var(--danger);" type="button" onclick="deleteRecord('${r.id}')">Padam</button>
      </div>
    </div>
  `;
}

// ============ Tasmik Interactive Handlers ============
function selectTasmikStudent(studentId) {
  prefillTasmikForStudent(studentId);
  render();
}

function setTasmikMode(mode) {
  ui.tasmikMode = mode;
  if (ui.selectedStudentId) prefillTasmikForStudent(ui.selectedStudentId);
  render();
}

function quickExtendPages(addCount) {
  const sp = Math.max(1, Math.min(604, Number(ui.tasmikStartPage) || 1));
  const ep = Math.min(604, sp + addCount);
  ui.tasmikEndPage = ep;
  const eSurah = getPrimarySurahByPage(ep);
  ui.tasmikEndSurah = eSurah.no;
  ui.tasmikEndAyat = Math.min(eSurah.ayat, 10);
  render();
}

function adjustTasmikError(key, delta) {
  ui.tasmikErrors[key] = Math.max(0, (Number(ui.tasmikErrors[key]) || 0) + delta);
  render();
}

function resetTasmikErrors() {
  ui.tasmikErrors = emptyErrors();
  render();
}

function setTasmikRemark(text) {
  ui.tasmikRemarks = text;
  render();
}

function saveTasmikRecord(sendWA) {
  const stu = state.students.find(s => s.id === ui.selectedStudentId);
  if (!stu) return toast('Sila pilih pelajar.', true);

  const isHadir = ui.tasmikAttendance === 'Hadir' && ui.tasmikMode !== 'attendance';
  const sp = isHadir ? Math.max(1, Math.min(604, Number(ui.tasmikStartPage) || 1)) : 0;
  const ep = isHadir ? Math.max(sp, Math.min(604, Number(ui.tasmikEndPage) || sp)) : 0;
  const mark = isHadir ? calcMarkFromErrors(ui.tasmikErrors) : null;

  const rec = {
    id: ui.tasmikEditingId || uid('r'),
    studentId: stu.id,
    date: ui.tasmikDate || todayISO(),
    type: ui.tasmikMode === 'attendance' ? 'sabaq' : ui.tasmikMode,
    attendance: ui.tasmikMode === 'attendance' && ui.tasmikAttendance === 'Hadir' ? 'Tidak Hadir' : ui.tasmikAttendance,
    startPage: sp,
    endPage: ep,
    startSurahNo: Number(ui.tasmikStartSurah) || 1,
    startAyat: Number(ui.tasmikStartAyat) || 1,
    endSurahNo: Number(ui.tasmikEndSurah) || 1,
    endAyat: Number(ui.tasmikEndAyat) || 1,
    errors: { ...ui.tasmikErrors },
    mark,
    remarks: ui.tasmikRemarks.trim()
  };

  if (ui.tasmikEditingId) {
    const idx = state.records.findIndex(x => x.id === ui.tasmikEditingId);
    if (idx !== -1) state.records[idx] = rec;
    ui.tasmikEditingId = null;
  } else {
    state.records.unshift(rec);
  }
  saveState();
  toast(`Rekod ${shortName(stu.name)} berjaya disimpan!`);

  if (sendWA) {
    navigate('parents', { studentId: stu.id, parentReportType: 'latest' });
  } else {
    prefillTasmikForStudent(stu.id);
    render();
  }
}

function deleteRecord(id) {
  confirmSheet('Padam Rekod?', 'Rekod tasmik/ulangan ini akan dipadam secara kekal.', 'Padam', () => {
    state.records = state.records.filter(r => r.id !== id);
    saveState();
    toast('Rekod telah dipadam.');
    render();
  });
}

// ============ VIEW 3: STUDENTS ============
function renderStudents() {
  const halaqahs = getAllHalaqahs();
  const q = ui.stuSearch.trim().toLowerCase();
  const filtered = state.students.filter(s => {
    if (q && !(`${s.name} ${s.matricNo || ''} ${s.parentName || ''}`).toLowerCase().includes(q)) return false;
    if (ui.stuFilterSem !== 'all' && s.semesterId !== ui.stuFilterSem) return false;
    if (ui.stuFilterHalaqah !== 'all' && s.halaqah !== ui.stuFilterHalaqah) return false;
    return true;
  });

  return `
    <section class="grid-2">
      <button class="btn btn-primary" type="button" onclick="openAddStudentSheet()">+ Daftar Pantas</button>
      <button class="btn btn-gold" type="button" onclick="openBatchAddSheet()">📋 Tampal Senarai</button>
    </section>

    <section class="card stack-sm" style="padding:12px;">
      <input type="search" id="stu-search" placeholder="🔍 Cari nama, matrik atau ibu bapa..." value="${esc(ui.stuSearch)}" />
      <div class="grid-2">
        <select id="stu-filter-sem">
          <option value="all">Semua Semester</option>
          ${state.settings.semesters.map(sem => `<option value="${sem.id}" ${ui.stuFilterSem === sem.id ? 'selected' : ''}>${esc(sem.name)}</option>`).join('')}
        </select>
        <select id="stu-filter-halaqah">
          <option value="all">Semua Halaqah</option>
          ${halaqahs.map(h => `<option value="${esc(h)}" ${ui.stuFilterHalaqah === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}
        </select>
      </div>
    </section>

    <section class="stack-sm">
      ${filtered.length ? filtered.map(s => {
        const st = getStudentStats(s);
        const sem = getSemesterObj(s.semesterId);
        return `
          <div class="stu-card">
            <div class="row-between" onclick="navigate('profile', { profileStudentId: '${s.id}' })" style="cursor:pointer;">
              <div class="row-nowrap" style="min-width:0;">
                <div class="avatar ${s.customJuzuks ? 'gold' : ''}">${esc(initials(s.name))}</div>
                <div style="min-width:0;">
                  <div class="stu-name">${esc(s.name)}</div>
                  <div class="stu-meta">${esc(sem.name)} ${s.matricNo ? '• ' + esc(s.matricNo) : ''}</div>
                  <div class="stu-meta" style="color:var(--emerald-800);font-weight:700;">
                    ${esc(formatJuzukList(st.targetJuzuks))} ${s.customJuzuks ? '(Khas)' : ''}
                  </div>
                </div>
              </div>
              <span class="badge ${st.pace.badge}">${st.pct}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${st.pace.barClass}" style="width:${st.pct}%"></div>
            </div>
            <div class="row-between" style="font-size:11.5px;color:var(--text-muted);">
              <span>${st.coveredInTarget}/${st.targetPagesCount} ms selesai</span>
              <span>${st.latestExam ? `Ujian akhir: <b>${st.latestExam.totalMark}%</b>` : 'Belum diuji'}</span>
            </div>
            <div class="stu-actions">
              <button class="btn btn-soft btn-xs" type="button" onclick="navigate('tasmik', { studentId: '${s.id}', prefillTasmik: true })">📖 Tasmik</button>
              <button class="btn btn-outline btn-xs" type="button" onclick="navigate('profile', { profileStudentId: '${s.id}' })">🗺 Peta 30J</button>
              <button class="btn btn-whatsapp btn-xs" type="button" onclick="navigate('parents', { studentId: '${s.id}' })">💬 Ibu Bapa</button>
            </div>
          </div>
        `;
      }).join('') : `
        <div class="card empty-state">
          <div class="empty-icon">🔍</div>
          <div>Tiada pelajar sepadan dengan carian.</div>
        </div>
      `}
    </section>
  `;
}

// ============ Quick Single & Batch Registration Sheets ============
function openAddStudentSheet(editStudent = null) {
  const isEdit = !!editStudent;
  const s = editStudent || {
    name: '',
    matricNo: '',
    halaqah: getAllHalaqahs()[0] || 'Halaqah A',
    semesterId: state.settings.semesters[0]?.id || '',
    customJuzuks: null,
    parentName: '',
    parentPhone: '',
    notes: ''
  };
  const customFrom = s.customJuzuks?.length ? Math.min(...s.customJuzuks) : '';
  const customTo = s.customJuzuks?.length ? Math.max(...s.customJuzuks) : '';

  openSheet(isEdit ? 'Kemaskini Pelajar' : 'Daftar Pelajar Pantas', `
    <form id="stu-form" class="stack-sm">
      <div class="field">
        <label for="sf-name">Nama Penuh Pelajar *</label>
        <input type="text" id="sf-name" required placeholder="Cth: Muhammad Amin bin Alias" value="${esc(s.name)}" />
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="sf-matric">No. Matrik / ID (Pilihan)</label>
          <input type="text" id="sf-matric" placeholder="Cth: DQ26-0110" value="${esc(s.matricNo || '')}" />
        </div>
        <div class="field">
          <label for="sf-sem">Semester / Tingkatan</label>
          <select id="sf-sem">
            ${state.settings.semesters.map(sem => `<option value="${sem.id}" ${s.semesterId === sem.id ? 'selected' : ''}>${esc(sem.name)} (${esc(formatJuzukList(sem.juzuks))})</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field">
        <label for="sf-halaqah">Halaqah / Kelas</label>
        <input type="text" id="sf-halaqah" placeholder="Cth: Halaqah A" value="${esc(s.halaqah || '')}" />
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="sf-pname">Nama Ibu Bapa / Penjaga</label>
          <input type="text" id="sf-pname" placeholder="Cth: Encik Alias" value="${esc(s.parentName || '')}" />
        </div>
        <div class="field">
          <label for="sf-pphone">No. WhatsApp Ibu Bapa</label>
          <input type="tel" id="sf-pphone" placeholder="0123456789" value="${esc(s.parentPhone || '')}" />
        </div>
      </div>
      <div style="background:var(--gold-50);border:1px solid #EBD7A1;border-radius:12px;padding:11px;">
        <div style="font-size:12px;font-weight:800;color:var(--gold-600);margin-bottom:6px;">Sasaran Juzuk Khas Individu (Pilihan)</div>
        <div class="grid-2">
          <input type="number" id="sf-jz-from" min="1" max="30" placeholder="Mula (cth: 1)" value="${customFrom}" />
          <input type="number" id="sf-jz-to" min="1" max="30" placeholder="Akhir (cth: 7)" value="${customTo}" />
        </div>
        <div class="hint" style="margin-top:4px;">Kosongkan jika ikut ketetapan semester.</div>
      </div>
      <div class="field">
        <label for="sf-notes">Catatan Guru (Pilihan)</label>
        <textarea id="sf-notes" style="min-height:64px;" placeholder="Nota ringkas kekuatan/kelemahan pelajar">${esc(s.notes || '')}</textarea>
      </div>
      <button class="btn btn-primary btn-block" type="submit">${isEdit ? 'Simpan Perubahan' : '✓ Daftar Pelajar'}</button>
      ${isEdit ? `<button class="btn btn-danger-soft btn-block" type="button" onclick="deleteStudent('${s.id}')">Padam Pelajar Ini</button>` : ''}
    </form>
  `);

  document.getElementById('stu-form').onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('sf-name').value.trim();
    if (!name) return;
    const jFrom = document.getElementById('sf-jz-from').value;
    const jTo = document.getElementById('sf-jz-to').value;
    const customJuzuks = (jFrom && jTo) ? rangeArray(jFrom, jTo) : null;

    const payload = {
      id: isEdit ? s.id : uid('stu'),
      name,
      matricNo: document.getElementById('sf-matric').value.trim(),
      semesterId: document.getElementById('sf-sem').value,
      halaqah: document.getElementById('sf-halaqah').value.trim() || 'Halaqah Utama',
      parentName: document.getElementById('sf-pname').value.trim(),
      parentPhone: document.getElementById('sf-pphone').value.trim(),
      customJuzuks,
      notes: document.getElementById('sf-notes').value.trim()
    };

    if (isEdit) {
      const idx = state.students.findIndex(x => x.id === s.id);
      if (idx !== -1) state.students[idx] = payload;
      toast('Maklumat pelajar dikemaskini.');
    } else {
      state.students.push(payload);
      ui.selectedStudentId = payload.id;
      toast(`${shortName(name)} berjaya didaftarkan!`);
    }
    saveState();
    closeSheet();
    render();
  };
}

function openBatchAddSheet() {
  openSheet('Daftar Berkelompok (Tampal)', `
    <form id="batch-form" class="stack-sm">
      <div class="hint" style="background:var(--emerald-50);padding:10px 12px;border-radius:10px;color:var(--emerald-900);line-height:1.45;">
        Tampal senarai nama terus dari <b>WhatsApp / Excel</b> (satu nama setiap baris). Anda juga boleh letak no. telefon ibu bapa dipisahkan dengan koma:<br/>
        <span style="font-family:monospace;font-size:11.5px;">Muhammad Ali, 0123456789<br/>Siti Aisyah, 0139876543</span>
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="bf-sem">Semester</label>
          <select id="bf-sem">
            ${state.settings.semesters.map(sem => `<option value="${sem.id}">${esc(sem.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="bf-halaqah">Halaqah</label>
          <input type="text" id="bf-halaqah" value="${esc(getAllHalaqahs()[0] || 'Halaqah A')}" />
        </div>
      </div>
      <div class="field">
        <label for="bf-list">Senarai Nama Pelajar</label>
        <textarea id="bf-list" style="min-height:150px;" required placeholder="Ahmad Faris bin Omar, 0191112222&#10;Nur Iman binti Azlan, 0173334444&#10;Zayd bin Khalid"></textarea>
      </div>
      <button class="btn btn-primary btn-block" type="submit">✓ Daftar Semua Pelajar</button>
    </form>
  `);

  document.getElementById('batch-form').onsubmit = (e) => {
    e.preventDefault();
    const raw = document.getElementById('bf-list').value;
    const semId = document.getElementById('bf-sem').value;
    const halaqah = document.getElementById('bf-halaqah').value.trim() || 'Halaqah Utama';
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let added = 0;
    lines.forEach(line => {
      const cleaned = line.replace(/^\d+[\.\)]\s*/, '');
      const parts = cleaned.split(/[,\t|]/).map(p => p.trim());
      const name = parts[0];
      if (!name) return;
      state.students.push({
        id: uid('stu'),
        name,
        matricNo: '',
        halaqah,
        semesterId: semId,
        customJuzuks: null,
        parentName: '',
        parentPhone: parts[1] || '',
        notes: ''
      });
      added++;
    });
    saveState();
    closeSheet();
    toast(`${added} orang pelajar berjaya didaftarkan!`);
    navigate('students');
  };
}

function deleteStudent(studentId) {
  closeSheet();
  confirmSheet('Padam Pelajar?', 'Semua rekod tasmik, ulangan dan ujian pelajar ini juga akan dipadam.', 'Ya, Padam', () => {
    state.students = state.students.filter(s => s.id !== studentId);
    state.records = state.records.filter(r => r.studentId !== studentId);
    state.exams = state.exams.filter(e => e.studentId !== studentId);
    saveState();
    toast('Pelajar telah dipadam.');
    navigate('students');
  });
}

// ============ VIEW 4: STUDENT PROFILE + 30 JUZUK MAP ============
function renderStudentProfile() {
  const s = state.students.find(x => x.id === ui.profileStudentId) || state.students[0];
  if (!s) return `<div class="card empty-state">Pelajar tidak dijumpai.</div>`;
  const st = getStudentStats(s);
  const sem = getSemesterObj(s.semesterId);
  const tested = getStudentTestedJuzuks(s.id);
  const targetSet = new Set(st.targetJuzuks);

  return `
    <section class="hero-card">
      <div class="hero-inner">
        <div class="row-between" style="align-items:flex-start;">
          <div style="min-width:0;">
            <div style="font-size:11.5px;color:var(--gold-400);font-weight:700;">${esc(sem.name)} • ${esc(s.halaqah || '')}</div>
            <h2 class="hero-title" style="margin-top:2px;">${esc(s.name)}</h2>
            <div class="hero-meta" style="margin-bottom:8px;">
              ${s.matricNo ? `Matrik: ${esc(s.matricNo)} • ` : ''}Sasaran: <b>${esc(formatJuzukList(st.targetJuzuks))}</b>
            </div>
          </div>
          <button class="btn btn-xs" style="background:rgba(255,255,255,0.18);color:#fff;" type="button" onclick="openEditStudentById('${s.id}')">Edit</button>
        </div>
        <div class="progress-track lg" style="background:rgba(255,255,255,0.2);margin-bottom:8px;">
          <div class="progress-fill gold" style="width:${st.pct}%"></div>
        </div>
        <div class="row-between" style="font-size:12px;">
          <span><b>${st.coveredInTarget}/${st.targetPagesCount}</b> ms sasaran (${st.pct}%)</span>
          <span>Jumlah keseluruhan: <b>${st.totalCoveredAll} ms</b></span>
        </div>
        <div class="hero-actions" style="margin-top:12px;">
          <button class="btn btn-gold btn-sm" type="button" onclick="navigate('tasmik', { studentId: '${s.id}', prefillTasmik: true })">+ Rekod Tasmik</button>
          <button class="btn btn-whatsapp btn-sm" type="button" onclick="navigate('parents', { studentId: '${s.id}', parentReportType: 'semester' })">💬 Hantar WA</button>
        </div>
      </div>
    </section>

    <section class="grid-3">
      <div class="card" style="padding:11px;text-align:center;">
        <div class="kpi-label">Purata Tasmik</div>
        <div style="font-size:19px;font-weight:800;color:var(--emerald-900);">${st.avgMark !== null ? st.avgMark + '%' : '-'}</div>
      </div>
      <div class="card" style="padding:11px;text-align:center;">
        <div class="kpi-label">Ulangan 7H</div>
        <div style="font-size:19px;font-weight:800;color:var(--gold-600);">${st.weeklyUlanganPages} ms</div>
      </div>
      <div class="card" style="padding:11px;text-align:center;">
        <div class="kpi-label">Ujian Akhir</div>
        <div style="font-size:19px;font-weight:800;color:var(--info);">${st.latestExam ? st.latestExam.totalMark + '%' : '-'}</div>
      </div>
    </section>

    <!-- 30 Juzuk Visual Map -->
    <section class="card stack-sm">
      <div class="row-between">
        <div>
          <h3 class="card-title">Peta 30 Juzuk</h3>
          <p class="card-sub">Sentuh petak juzuk untuk lihat / rekod</p>
        </div>
        <button class="btn btn-outline btn-xs" type="button" onclick="printStudentSlip('${s.id}')">🖨 Slip PDF</button>
      </div>
      <div class="juzuk-grid">
        ${JUZUK_PAGES.map(j => {
          const total = j.end - j.start + 1;
          let covered = 0;
          for (let p = j.start; p <= j.end; p++) if (st.coveredSabaq.has(p)) covered++;
          const jp = Math.round((covered / total) * 100);
          let cls = '';
          if (jp >= 100) cls = 'done';
          else if (jp > 0) cls = 'partial';
          else if (targetSet.has(j.juzuk)) cls = 'target';
          if (tested.has(j.juzuk)) cls += ' tested';
          return `
            <button class="juzuk-tile ${cls}" type="button" onclick="openJuzukDetailSheet('${s.id}', ${j.juzuk})">
              <span class="jz-num">${j.juzuk}</span>
              <span class="jz-pct">${jp}%</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="row" style="font-size:11px;color:var(--text-muted);gap:10px;justify-content:center;">
        <span>🟩 Selesai</span>
        <span>🟨 Sedang</span>
        <span>⬜ Sasaran</span>
        <span>★ Diuji</span>
      </div>
    </section>

    <!-- Profile Sub Tabs -->
    <div class="segmented">
      <button class="seg-btn ${ui.profileTab === 'history' ? 'active' : ''}" type="button" onclick="ui.profileTab='history';render();">Sejarah (${st.studentRecs.length})</button>
      <button class="seg-btn ${ui.profileTab === 'exams' ? 'active' : ''}" type="button" onclick="ui.profileTab='exams';render();">Ujian (${st.stuExams.length})</button>
    </div>

    ${ui.profileTab === 'history' ? `
      <section class="stack-sm">
        ${st.studentRecs.length ? st.studentRecs.slice(0, 20).map(r => renderLogCard(r)).join('') : `<div class="card empty-state">Tiada rekod tasmik lagi.</div>`}
      </section>
    ` : `
      <section class="stack-sm">
        <button class="btn btn-primary btn-sm" type="button" onclick="navigate('exams', { studentId: '${s.id}', openExamForm: true })">+ Rekod Ujian Baru</button>
        ${st.stuExams.length ? st.stuExams.map(ex => renderExamSummaryCard(ex)).join('') : `<div class="card empty-state">Belum ada ujian direkod untuk pelajar ini.</div>`}
      </section>
    `}
  `;
}

function openEditStudentById(id) {
  const s = state.students.find(x => x.id === id);
  if (s) openAddStudentSheet(s);
}

function openJuzukDetailSheet(studentId, juzuk) {
  const s = state.students.find(x => x.id === studentId);
  if (!s) return;
  const info = getJuzukInfo(juzuk);
  const covered = getStudentCoveredPages(studentId, ['sabaq']);
  const count = [];
  for (let p = info.start; p <= info.end; p++) if (covered.has(p)) count.push(p);
  const pct = Math.round((count.length / (info.end - info.start + 1)) * 100);
  const surahs = getSurahsInJuzuk(juzuk);

  openSheet(`Juzuk ${juzuk} — ${shortName(s.name)}`, `
    <div class="stack-sm">
      <div class="live-score-box">
        <div>
          <div style="font-size:12px;color:var(--text-muted);font-weight:700;">Muka Surat ${info.start}–${info.end}</div>
          <div style="font-size:24px;font-weight:800;color:var(--emerald-900);">${count.length}/${info.end - info.start + 1} ms (${pct}%)</div>
        </div>
        <span class="badge ${pct >= 100 ? 'badge-green' : pct > 0 ? 'badge-gold' : 'badge-gray'}">${pct >= 100 ? 'Selesai' : pct > 0 ? 'Sedang' : 'Belum'}</span>
      </div>
      <div style="font-size:12.5px;color:var(--text-muted);">
        <b>Surah dalam juzuk ini:</b> ${surahs.map(x => x.name).join(', ')}
      </div>
      <div class="grid-2">
        <button class="btn btn-primary" type="button" onclick="closeSheet();navigate('tasmik', { studentId: '${s.id}', tasmikMode: 'sabaq', prefillTasmik: true, prefillPage: ${info.start} })">Tasmik Juzuk Ini</button>
        <button class="btn btn-gold" type="button" onclick="closeSheet();navigate('tasmik', { studentId: '${s.id}', tasmikMode: 'manzil', prefillTasmik: true, prefillPage: ${info.start} })">Ulang (Manzil)</button>
      </div>
    </div>
  `);
}

// ============ VIEW 5: EXAMS & QUESTION RECORDER ============
function createEmptyQuestion(defaultJuzuk = 1) {
  const info = getJuzukInfo(defaultJuzuk);
  const surah = getPrimarySurahByPage(info.start);
  return {
    id: uid('q'),
    juzuk: defaultJuzuk,
    surahNo: surah.no,
    page: info.start,
    ayahPrompt: '',
    errors: emptyErrors(),
    score: 100,
    note: ''
  };
}

function startNewExam(studentId = null) {
  const stu = state.students.find(x => x.id === studentId) || state.students[0];
  const targetJz = stu ? getStudentTargetJuzuks(stu) : [1];
  const firstJz = targetJz[0] || 1;
  ui.examDraft = {
    id: null,
    studentId: stu ? stu.id : '',
    date: todayISO(),
    type: EXAM_TYPES[0],
    examiner: state.settings.lecturerName || '',
    juzuks: [...targetJz.slice(0, Math.min(3, targetJz.length))],
    mode: 'syafawi', // syafawi | tahriri
    manualMark: 85,
    questions: [createEmptyQuestion(firstJz), createEmptyQuestion(targetJz[1] || firstJz)],
    remarks: ''
  };
  ui.examSubView = 'form';
}

function renderExams() {
  if (ui.examSubView === 'form' && ui.examDraft) return renderExamForm();

  const sorted = [...state.exams].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return `
    <button class="btn btn-primary btn-block" type="button" onclick="startNewExam();render();">
      + Rekod Ujian &amp; Soalan Baru
    </button>

    ${sorted.length ? `
      <section class="stack-sm">
        ${sorted.map(ex => renderExamSummaryCard(ex)).join('')}
      </section>
    ` : `
      <div class="card empty-state">
        <div class="empty-icon">📝</div>
        <div style="font-weight:700;margin-bottom:4px;">Tiada rekod ujian lagi</div>
        <div style="font-size:12.5px;">Tekan butang di atas untuk merekod ujian syafawi, soalan yang ditanya dan markah automatik.</div>
      </div>
    `}
  `;
}

function renderExamSummaryCard(ex) {
  const s = state.students.find(x => x.id === ex.studentId);
  const g = getDefaultGrade(ex.totalMark, state.settings.passMark);
  return `
    <div class="card stack-sm" style="padding:14px;">
      <div class="row-between" style="align-items:flex-start;">
        <div style="min-width:0;">
          <div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">${esc(ex.type)} • ${formatDateMY(ex.date)}</div>
          <div style="font-size:15px;font-weight:800;color:var(--emerald-950);margin-top:2px;">${esc(s ? s.name : 'Pelajar')}</div>
          <div style="font-size:12px;color:var(--emerald-800);font-weight:600;">${esc(formatJuzukList(ex.juzuks))}</div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="font-size:22px;font-weight:800;color:var(--emerald-900);line-height:1;">${ex.totalMark}%</div>
          <span class="badge ${g.badge}" style="margin-top:4px;">${esc(ex.grade || g.code)} • ${esc(ex.status || 'Lulus')}</span>
        </div>
      </div>

      ${ex.questions?.length ? `
        <div class="stack-xs" style="border-top:1px solid var(--border);padding-top:9px;">
          <div style="font-size:11.5px;font-weight:800;color:var(--text-muted);">SOALAN DIREKOD (${ex.questions.length})</div>
          ${ex.questions.map((q, idx) => {
            const sur = getSurahByNo(q.surahNo);
            return `
              <div style="background:var(--surface-soft);border:1px solid var(--border);border-radius:10px;padding:8px 10px;font-size:12px;">
                <div class="row-between">
                  <b>S${idx + 1}: J${q.juzuk} • ${esc(sur.name)} (ms ${q.page})</b>
                  <b style="color:var(--emerald-800);">${q.score}%</b>
                </div>
                ${q.ayahPrompt ? `<div class="arabic" style="color:var(--emerald-950);font-size:14.5px;margin-top:2px;">${esc(q.ayahPrompt)}</div>` : ''}
                ${q.note ? `<div style="color:var(--text-muted);font-size:11.5px;margin-top:2px;">${esc(q.note)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${ex.remarks ? `<div style="font-size:12px;color:var(--text-muted);font-style:italic;">"${esc(ex.remarks)}"</div>` : ''}

      <div class="grid-3">
        <button class="btn btn-whatsapp btn-xs" type="button" onclick="navigate('parents', { studentId: '${ex.studentId}', parentReportType: 'exam' })">💬 WA</button>
        <button class="btn btn-outline btn-xs" type="button" onclick="printExamSlip('${ex.id}')">🖨 Cetak</button>
        <button class="btn btn-danger-soft btn-xs" type="button" onclick="deleteExam('${ex.id}')">Padam</button>
      </div>
    </div>
  `;
}

function renderExamForm() {
  const d = ui.examDraft;
  const totalMark = d.mode === 'tahriri'
    ? Number(d.manualMark) || 0
    : d.questions.length
      ? Math.round((d.questions.reduce((s, q) => s + Number(q.score || 0), 0) / d.questions.length) * 10) / 10
      : 0;
  const grade = getDefaultGrade(totalMark, state.settings.passMark);
  const status = totalMark >= state.settings.passMark ? 'Lulus' : 'Perlu Ulang';

  return `
    <section class="card stack-sm">
      <div class="field">
        <label for="ex-student">Pelajar</label>
        <select id="ex-student">
          ${state.students.map(s => `<option value="${s.id}" ${d.studentId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
        </select>
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="ex-type">Jenis Ujian</label>
          <select id="ex-type">
            ${EXAM_TYPES.map(t => `<option value="${esc(t)}" ${d.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="ex-date">Tarikh Ujian</label>
          <input type="date" id="ex-date" value="${esc(d.date)}" />
        </div>
      </div>
      <div class="field">
        <label for="ex-examiner">Nama Pemeriksa / Pensyarah</label>
        <input type="text" id="ex-examiner" value="${esc(d.examiner)}" />
      </div>

      <div class="segmented">
        <button class="seg-btn ${d.mode === 'syafawi' ? 'active' : ''}" type="button" onclick="ui.examDraft.mode='syafawi';render();">Syafawi (Dengan Soalan)</button>
        <button class="seg-btn ${d.mode === 'tahriri' ? 'active' : ''}" type="button" onclick="ui.examDraft.mode='tahriri';render();">Tahriri (Markah Terus)</button>
      </div>
    </section>

    ${d.mode === 'syafawi' ? `
      <section class="stack-sm">
        <div class="row-between">
          <span style="font-size:14px;font-weight:800;color:var(--emerald-950);">Senarai Soalan (${d.questions.length})</span>
          <button class="btn btn-soft btn-xs" type="button" onclick="addExamQuestion()">+ Tambah Soalan</button>
        </div>

        ${d.questions.map((q, idx) => `
          <div class="q-card">
            <div class="row-between">
              <span class="q-badge">Soalan ${idx + 1}</span>
              <div class="row-nowrap">
                <strong style="font-size:15px;color:var(--emerald-900);">${q.score}%</strong>
                ${d.questions.length > 1 ? `<button class="btn btn-ghost" style="color:var(--danger);font-size:12px;" type="button" onclick="removeExamQuestion(${idx})">Buang</button>` : ''}
              </div>
            </div>

            <div class="grid-3">
              <div class="field">
                <label>Juzuk</label>
                <select onchange="updateExamQ(${idx}, 'juzuk', this.value)">
                  ${JUZUK_PAGES.map(j => `<option value="${j.juzuk}" ${Number(q.juzuk) === j.juzuk ? 'selected' : ''}>Juz ${j.juzuk}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>Muka Surat</label>
                <input type="number" min="1" max="604" value="${q.page}" onchange="updateExamQ(${idx}, 'page', this.value)" />
              </div>
              <div class="field">
                <label>Surah</label>
                <select onchange="updateExamQ(${idx}, 'surahNo', this.value)">
                  ${SURAH_LIST.map(s => `<option value="${s.no}" ${Number(q.surahNo) === s.no ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="field">
              <label>Awal Ayat / Potongan Soalan</label>
              <input type="text" placeholder="Cth: Ayat 58 — وَإِذْ قُلْنَا ادْخُلُوا..." value="${esc(q.ayahPrompt)}" oninput="ui.examDraft.questions[${idx}].ayahPrompt=this.value" />
            </div>

            <div class="mini-err-grid">
              ${ERROR_DEFINITIONS.map(def => {
                const val = Number(q.errors[def.key]) || 0;
                const pen = Number(state.settings.penalties[def.key]) || 0;
                return `
                  <div class="mini-err">
                    <div>
                      <div class="mini-err-label">${esc(def.label.split(' / ')[0])}</div>
                      <div class="mini-err-pen">−${pen}</div>
                    </div>
                    <div class="mini-step">
                      <button class="mini-btn" type="button" onclick="adjustExamQError(${idx}, '${def.key}', -1)">−</button>
                      <span class="mini-val">${val}</span>
                      <button class="mini-btn plus" type="button" onclick="adjustExamQError(${idx}, '${def.key}', 1)">+</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <input type="text" placeholder="Nota soalan (cth: tersangkut ayat mutasyabihat)" value="${esc(q.note)}" oninput="ui.examDraft.questions[${idx}].note=this.value" />
          </div>
        `).join('')}

        <button class="btn btn-outline btn-block btn-sm" type="button" onclick="addExamQuestion()">+ Tambah Soalan Lagi</button>
      </section>
    ` : `
      <section class="card">
        <div class="field">
          <label for="ex-manual-mark">Markah Ujian Tahriri (0–100)</label>
          <input type="number" id="ex-manual-mark" min="0" max="100" step="0.5" value="${d.manualMark}" oninput="ui.examDraft.manualMark=Number(this.value)||0;updateExamLiveScore()" />
        </div>
      </section>
    `}

    <!-- Final Score Box -->
    <section class="card stack-sm">
      <div class="live-score-box">
        <div>
          <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);">MARKAH KESELURUHAN</div>
          <div class="live-score-num" id="ex-live-total">${totalMark}%</div>
        </div>
        <div style="text-align:right;">
          <span class="badge ${grade.badge}" id="ex-live-badge" style="font-size:12.5px;">${grade.code} • ${grade.predikat}</span>
          <div style="font-size:12px;font-weight:700;margin-top:4px;color:${status === 'Lulus' ? 'var(--emerald-800)' : 'var(--danger)'};" id="ex-live-status">${status}</div>
        </div>
      </div>

      <div class="field">
        <label for="ex-remarks">Ulasan Pemeriksa</label>
        <textarea id="ex-remarks" placeholder="Cadangan penambahbaikan atau tahniah kepada pelajar..." oninput="ui.examDraft.remarks=this.value">${esc(d.remarks)}</textarea>
      </div>

      <div class="stack-xs">
        <button class="btn btn-primary btn-block" type="button" onclick="saveExam(false)">✓ Simpan Keputusan Ujian</button>
        <button class="btn btn-whatsapp btn-block" type="button" onclick="saveExam(true)">💬 Simpan &amp; Hantar Ibu Bapa</button>
        <button class="btn btn-outline btn-block btn-sm" type="button" onclick="ui.examSubView='list';render();">Batal</button>
      </div>
    </section>
  `;
}

function updateExamLiveScore() {
  const d = ui.examDraft;
  const total = Number(d.manualMark) || 0;
  const g = getDefaultGrade(total, state.settings.passMark);
  const el = document.getElementById('ex-live-total');
  const b = document.getElementById('ex-live-badge');
  const s = document.getElementById('ex-live-status');
  if (el) el.textContent = total + '%';
  if (b) { b.className = 'badge ' + g.badge; b.textContent = `${g.code} • ${g.predikat}`; }
  if (s) {
    const pass = total >= state.settings.passMark;
    s.textContent = pass ? 'Lulus' : 'Perlu Ulang';
    s.style.color = pass ? 'var(--emerald-800)' : 'var(--danger)';
  }
}

function addExamQuestion() {
  const lastJz = ui.examDraft.questions[ui.examDraft.questions.length - 1]?.juzuk || 1;
  ui.examDraft.questions.push(createEmptyQuestion(lastJz));
  render();
}

function removeExamQuestion(idx) {
  ui.examDraft.questions.splice(idx, 1);
  render();
}

function updateExamQ(idx, field, val) {
  const q = ui.examDraft.questions[idx];
  if (!q) return;
  if (field === 'juzuk') {
    const jz = Number(val);
    q.juzuk = jz;
    const info = getJuzukInfo(jz);
    q.page = info.start;
    q.surahNo = getPrimarySurahByPage(info.start).no;
  } else if (field === 'page') {
    const p = Math.max(1, Math.min(604, Number(val) || 1));
    q.page = p;
    q.juzuk = getJuzukByPage(p);
    q.surahNo = getPrimarySurahByPage(p).no;
  } else if (field === 'surahNo') {
    const s = getSurahByNo(val);
    q.surahNo = s.no;
    q.page = s.startPage;
    q.juzuk = getJuzukByPage(s.startPage);
  }
  render();
}

function adjustExamQError(idx, key, delta) {
  const q = ui.examDraft.questions[idx];
  if (!q) return;
  q.errors[key] = Math.max(0, (Number(q.errors[key]) || 0) + delta);
  q.score = calcMarkFromErrors(q.errors);
  render();
}

function saveExam(sendWA) {
  const d = ui.examDraft;
  if (!d.studentId) return toast('Sila pilih pelajar.', true);

  const totalMark = d.mode === 'tahriri'
    ? Math.max(0, Math.min(100, Number(d.manualMark) || 0))
    : d.questions.length
      ? Math.round((d.questions.reduce((s, q) => s + Number(q.score || 0), 0) / d.questions.length) * 10) / 10
      : 0;
  const g = getDefaultGrade(totalMark, state.settings.passMark);
  const juzuks = d.mode === 'syafawi'
    ? [...new Set(d.questions.map(q => Number(q.juzuk)))].sort((a, b) => a - b)
    : getStudentTargetJuzuks(state.students.find(x => x.id === d.studentId));

  const record = {
    id: d.id || uid('ex'),
    studentId: d.studentId,
    date: d.date || todayISO(),
    type: d.type,
    examiner: d.examiner.trim() || state.settings.lecturerName,
    juzuks,
    mode: d.mode,
    questions: d.mode === 'syafawi' ? d.questions : [],
    totalMark,
    grade: g.code,
    predikat: g.predikat,
    status: totalMark >= state.settings.passMark ? 'Lulus' : 'Perlu Ulang',
    remarks: d.remarks.trim()
  };

  state.exams.unshift(record);
  saveState();
  ui.examSubView = 'list';
  toast(`Keputusan ujian disimpan (${totalMark}%).`);

  if (sendWA) {
    navigate('parents', { studentId: d.studentId, parentReportType: 'exam' });
  } else {
    render();
  }
}

function deleteExam(id) {
  confirmSheet('Padam Ujian?', 'Rekod ujian dan semua soalan berkaitan akan dipadam.', 'Padam', () => {
    state.exams = state.exams.filter(e => e.id !== id);
    saveState();
    toast('Rekod ujian dipadam.');
    render();
  });
}

// ============ VIEW 6: PARENT WHATSAPP HUB ============
function generateParentMessage(student, type) {
  const st = getStudentStats(student);
  const sem = getSemesterObj(student.semesterId);
  const parentGreeting = student.parentName ? `Tuan/Puan ${student.parentName}` : 'Tuan/Puan';
  const inst = state.settings.institutionName;
  const lecturer = state.settings.lecturerName || 'Pensyarah Tasmik';

  if (type === 'latest') {
    const rec = st.studentRecs[0];
    if (!rec) return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\nBelum ada rekod tasmik terkini bagi *${student.name}* (${sem.name}).\n\nTerima kasih.\n${lecturer}\n${inst}`;
    if (rec.attendance !== 'Hadir') {
      return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\n*MAKLUMAN KEHADIRAN TASMIK*\nNama: *${student.name}*\nTarikh: ${formatDateMY(rec.date)}\nStatus: *${rec.attendance}*\n${rec.remarks ? `Catatan: ${rec.remarks}\n` : ''}\nMohon makluman lanjut jika perlu. Terima kasih.\n\n_${lecturer}_\n_${inst}_`;
    }
    const typeInfo = RECORD_TYPES[rec.type] || RECORD_TYPES.sabaq;
    const sSur = getSurahByNo(rec.startSurahNo);
    const eSur = getSurahByNo(rec.endSurahNo);
    const g = getDefaultGrade(rec.mark, state.settings.passMark);
    return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\n*LAPORAN ${typeInfo.label.toUpperCase()} (${typeInfo.short.toUpperCase()})*\nNama: *${student.name}*\nTarikh: ${formatDateMY(rec.date)}\nBacaan: ms ${rec.startPage}–${rec.endPage} (${Math.abs(rec.endPage - rec.startPage) + 1} ms)\nSurah: ${sSur.name} (ay. ${rec.startAyat}) – ${eSur.name} (ay. ${rec.endAyat})\nMarkah: *${rec.mark}%* (${g.code} - ${g.predikat})\nKesalahan: Fatih ${rec.errors.fatih} | Tanbih ${rec.errors.tanbih} | Tajwid ${rec.errors.tajwid} | Fashahah ${rec.errors.fashahah}\nUlasan: _${rec.remarks || 'Teruskan usaha.'}_\n\nKemajuan ${sem.name}: *${st.pct}%* (${st.coveredInTarget}/${st.targetPagesCount} ms)\n\nTerima kasih atas sokongan & doa ibu bapa.\n_${lecturer}_\n_${inst}_`;
  }

  if (type === 'weekly') {
    return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\n*RINGKASAN MINGGUAN HAFAZAN*\nNama: *${student.name}*\nTempoh: 7 hari terkini\n\n• Sesi hadir: *${st.weeklySessions} sesi*\n• Hafazan baru (Sabaq): *${st.weeklySabaqPages} ms*\n• Ulangan (Sabaqi/Manzil): *${st.weeklyUlanganPages} ms*\n• Purata markah: *${st.avgMark !== null ? st.avgMark + '%' : '-'}*\n\n📊 Sasaran ${sem.name} (${formatJuzukList(st.targetJuzuks)}): *${st.pct}%*\nStatus: *${st.pace.label}*\n\nMohon terus memantau ulangan anak di rumah. Jazakallahu khairan.\n_${lecturer}_\n_${inst}_`;
  }

  if (type === 'semester') {
    const { currentWeek, totalWeeks, expectedPct } = getSemesterProgressWeek();
    return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\n*LAPORAN PENCAPAIAN SEMESTER*\nNama: *${student.name}*\nTahap: ${sem.name} (Minggu ${currentWeek}/${totalWeeks})\nSasaran: ${formatJuzukList(st.targetJuzuks)}\n\n• Pencapaian: *${st.coveredInTarget}/${st.targetPagesCount} ms (${st.pct}%)*\n• Jangkaan semasa: ${expectedPct}%\n• Status: *${st.pace.label}*\n• Purata markah tasmik: *${st.avgMark !== null ? st.avgMark + '%' : '-'}*\n• Ujian terkini: *${st.latestExam ? `${st.latestExam.totalMark}% (${st.latestExam.grade})` : 'Belum diuji'}*\n\nSemoga Allah memberkati & memudahkan hafazan ${shortName(student.name)}.\n_${lecturer}_\n_${inst}_`;
  }

  if (type === 'exam') {
    const ex = st.latestExam;
    if (!ex) return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\nBelum ada keputusan ujian direkod bagi *${student.name}*.\n\n_${lecturer}_\n_${inst}_`;
    const qLines = (ex.questions || []).map((q, i) => {
      const sur = getSurahByNo(q.surahNo);
      return `${i + 1}. J${q.juzuk} ${sur.name} (ms ${q.page}): *${q.score}%*${q.note ? ` — ${q.note}` : ''}`;
    }).join('\n');
    return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\n*KEPUTUSAN ${ex.type.toUpperCase()}*\nNama: *${student.name}*\nTarikh: ${formatDateMY(ex.date)}\nSkop: ${formatJuzukList(ex.juzuks)}\n\nMarkah: *${ex.totalMark}%* (${ex.grade} - ${ex.predikat})\nStatus: *${ex.status}*\n${qLines ? `\n*Pecahan Soalan:*\n${qLines}\n` : ''}\nUlasan: _${ex.remarks || '-'}_\n\n_${lecturer}_\n_${inst}_`;
  }

  // reminder
  const { expectedPct } = getSemesterProgressWeek();
  return `Assalamualaikum wrt. wbt. ${parentGreeting},\n\n*PERINGATAN MESRA HAFAZAN*\nNama: *${student.name}*\n${st.daysSinceLast >= 3 && st.daysSinceLast < 900 ? `Sudah *${st.daysSinceLast} hari* tiada rekod tasmik direkodkan.\n` : ''}Pencapaian semasa: *${st.pct}%* (jangkaan ${expectedPct}%).\n\nMohon kerjasama ibu bapa untuk memantau dan memberi dorongan kepada anak agar dapat mengulang hafazan secara konsisten di rumah.\n\nSekian, terima kasih.\n_${lecturer}_\n_${inst}_`;
}

function renderParents() {
  if (!state.students.length) {
    return `<div class="card empty-state">Tiada pelajar berdaftar lagi.</div>`;
  }
  if (!ui.parentStudentId || !state.students.some(s => s.id === ui.parentStudentId)) {
    ui.parentStudentId = state.students[0].id;
    ui.parentDirty = false;
  }
  const stu = state.students.find(s => s.id === ui.parentStudentId);
  const message = ui.parentDirty ? ui.parentCustomText : generateParentMessage(stu, ui.parentReportType);
  if (!ui.parentDirty) ui.parentCustomText = message;
  const phoneNorm = normalizePhoneMY(stu.parentPhone);
  const waUrl = phoneNorm
    ? `https://wa.me/${phoneNorm}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
  const today = todayISO();

  return `
    <!-- Quick Student Picker -->
    <section class="stack-xs">
      <div style="font-size:12.5px;font-weight:800;color:var(--emerald-950);">Pilih Pelajar (${state.students.length})</div>
      <div class="scroll-strip">
        ${state.students.map(s => {
          const sentToday = state.sentLog[s.id] === today;
          return `
            <button class="sp-chip ${s.id === stu.id ? 'active' : ''}" type="button" onclick="selectParentStudent('${s.id}')">
              <div>
                <div class="sp-name">${sentToday ? '✓ ' : ''}${esc(shortName(s.name))}</div>
                <div class="sp-meta">${s.parentPhone ? esc(s.parentPhone) : 'Tiada no.'}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </section>

    <!-- Report Type Selector -->
    <section class="card stack-sm">
      <div style="font-size:12.5px;font-weight:800;color:var(--emerald-950);">Jenis Laporan</div>
      <div class="chip-row">
        ${[
          ['latest', 'Terkini'],
          ['weekly', 'Mingguan'],
          ['semester', 'Semester'],
          ['exam', 'Ujian'],
          ['reminder', 'Peringatan']
        ].map(([k, lbl]) => `
          <button class="chip ${ui.parentReportType === k ? 'selected' : ''}" type="button" onclick="setParentReportType('${k}')">${lbl}</button>
        `).join('')}
      </div>

      <div class="row-between" style="font-size:12px;background:var(--surface-soft);padding:8px 11px;border-radius:10px;border:1px solid var(--border);">
        <span><b>Penjaga:</b> ${esc(stu.parentName || 'Belum diisi')}</span>
        <span style="color:var(--emerald-800);font-weight:700;">${esc(stu.parentPhone || 'Tiada no. telefon')}</span>
      </div>

      <!-- WhatsApp Bubble Preview -->
      <div class="wa-frame">
        <div class="wa-bubble" id="wa-preview">${esc(message)}</div>
      </div>

      <div class="field">
        <label for="wa-edit">Ubahsuai Mesej (Pilihan)</label>
        <textarea id="wa-edit" style="min-height:110px;font-size:14px;">${esc(message)}</textarea>
      </div>

      <div class="stack-xs">
        <a class="btn btn-whatsapp btn-block" id="wa-send-link" href="${waUrl}" target="_blank" rel="noopener" onclick="markSentToday('${stu.id}')">
          💬 Buka &amp; Hantar WhatsApp
        </a>
        <div class="grid-2">
          <button class="btn btn-primary btn-sm" type="button" onclick="shareNativeMessage()">↗ Kongsi</button>
          <button class="btn btn-outline btn-sm" type="button" onclick="copyParentMessage()">📋 Salin Teks</button>
        </div>
        <button class="btn btn-soft btn-sm btn-block" type="button" onclick="printStudentSlip('${stu.id}')">🖨 Cetak / Simpan PDF Slip</button>
      </div>
    </section>

    <!-- Checklist Status -->
    <section class="card stack-xs">
      <div class="card-title">Status Hantaran Hari Ini</div>
      <div class="card-sub" style="margin-bottom:4px;">Memudahkan anda semak ibu bapa yang sudah menerima laporan</div>
      ${state.students.map(s => {
        const sent = state.sentLog[s.id] === today;
        return `
          <div class="row-between" style="padding:7px 0;border-bottom:1px solid var(--border);">
            <span style="font-size:13px;font-weight:600;">${esc(shortName(s.name))}</span>
            <div class="row-nowrap">
              <span class="badge ${sent ? 'badge-green' : 'badge-gray'}">${sent ? 'Sudah ✓' : 'Belum'}</span>
              <button class="btn btn-xs btn-outline" type="button" onclick="selectParentStudent('${s.id}')">Pilih</button>
            </div>
          </div>
        `;
      }).join('')}
    </section>
  `;
}

function selectParentStudent(id) {
  ui.parentStudentId = id;
  ui.parentDirty = false;
  render();
}

function setParentReportType(type) {
  ui.parentReportType = type;
  ui.parentDirty = false;
  render();
}

function markSentToday(studentId) {
  state.sentLog[studentId] = todayISO();
  saveState();
  setTimeout(() => { if (ui.view === 'parents') render(); }, 400);
}

function copyParentMessage() {
  const txt = ui.parentCustomText || '';
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(txt).then(() => toast('Mesej berjaya disalin!')).catch(() => fallbackCopy(txt));
  } else {
    fallbackCopy(txt);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  toast('Mesej berjaya disalin!');
}

function shareNativeMessage() {
  const stu = state.students.find(s => s.id === ui.parentStudentId);
  const txt = ui.parentCustomText || '';
  if (navigator.share) {
    navigator.share({ title: `Rekod Tahfiz - ${stu?.name || ''}`, text: txt })
      .then(() => { if (stu) markSentToday(stu.id); })
      .catch(() => {});
  } else {
    copyParentMessage();
  }
}

// ============ VIEW 7: SETTINGS & PROFORMA ============
function renderSettings() {
  const s = state.settings;
  return `
    <!-- Institution Info -->
    <section class="card stack-sm">
      <h3 class="card-title">Maklumat Institusi &amp; Pensyarah</h3>
      <div class="field">
        <label for="set-inst">Nama Universiti / Sekolah / Maahad</label>
        <input type="text" id="set-inst" value="${esc(s.institutionName)}" />
      </div>
      <div class="field">
        <label for="set-lect">Nama Pensyarah / Guru Tasmik</label>
        <input type="text" id="set-lect" value="${esc(s.lecturerName)}" />
      </div>
      <div class="field">
        <label for="set-session">Sesi / Penggal Aktif</label>
        <input type="text" id="set-session" value="${esc(s.sessionLabel)}" />
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="set-start">Tarikh Mula Semester</label>
          <input type="date" id="set-start" value="${esc(s.semesterStart)}" />
        </div>
        <div class="field">
          <label for="set-weeks">Jumlah Minggu</label>
          <input type="number" id="set-weeks" min="1" max="52" value="${s.totalWeeks}" />
        </div>
      </div>
      <button class="btn btn-primary btn-sm" type="button" onclick="saveBasicSettings()">Simpan Maklumat</button>
    </section>

    <!-- Malaysian Proforma Presets -->
    <section class="card stack-sm">
      <div>
        <h3 class="card-title">Templat Proforma Tahfiz Malaysia</h3>
        <p class="card-sub">Sentuh untuk muatkan agihan juzuk rasmi</p>
      </div>
      <div class="stack-xs">
        ${PROFORMA_PRESETS.map(p => `
          <button class="preset-card ${s.presetId === p.id ? 'active' : ''}" type="button" onclick="applyPreset('${p.id}')">
            <div class="row-between">
              <strong style="font-size:13.5px;color:var(--emerald-950);">${esc(p.shortName)}</strong>
              <span class="badge ${s.presetId === p.id ? 'badge-green' : 'badge-gold'}">${s.presetId === p.id ? 'Aktif' : esc(p.badge)}</span>
            </div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">${esc(p.description)}</div>
          </button>
        `).join('')}
      </div>
    </section>

    <!-- Custom Semester Juzuk Manager -->
    <section class="card stack-sm">
      <div class="row-between">
        <div>
          <h3 class="card-title">Ubahsuai Juzuk Setiap Semester</h3>
          <p class="card-sub">Tetapkan 1–5, 1–7 atau apa sahaja ikut universiti</p>
        </div>
        <button class="btn btn-soft btn-xs" type="button" onclick="addSemester()">+ Semester</button>
      </div>

      <div class="stack-sm">
        ${s.semesters.map((sem, idx) => {
          const isOpen = ui.editingSemId === sem.id;
          const pagesCount = expandJuzuksToPages(sem.juzuks).size;
          return `
            <div class="q-card" style="padding:11px;">
              <div class="row-between" onclick="ui.editingSemId='${isOpen ? '' : sem.id}';render();" style="cursor:pointer;">
                <div style="min-width:0;">
                  <div style="font-size:13.5px;font-weight:800;color:var(--emerald-950);">${esc(sem.name)}</div>
                  <div style="font-size:12px;color:var(--emerald-800);font-weight:600;">${esc(formatJuzukList(sem.juzuks))} • ${sem.juzuks.length} juzuk (${pagesCount} ms)</div>
                </div>
                <span class="badge badge-gray">${isOpen ? 'Tutup ▲' : 'Ubah ▼'}</span>
              </div>

              ${isOpen ? `
                <div class="stack-sm" style="margin-top:6px;padding-top:10px;border-top:1px solid var(--border);">
                  <div class="field">
                    <label>Nama Semester / Tingkatan</label>
                    <input type="text" value="${esc(sem.name)}" onchange="updateSemName(${idx}, this.value)" />
                  </div>
                  <div style="background:var(--emerald-50);padding:9px;border-radius:10px;">
                    <div style="font-size:11.5px;font-weight:700;color:var(--emerald-900);margin-bottom:5px;">Tetap Julat Pantas (Cth: 1 hingga 5 / 1 hingga 7)</div>
                    <div class="row-nowrap">
                      <input type="number" id="sem-from-${idx}" min="1" max="30" placeholder="Mula" style="min-height:38px;" value="${sem.juzuks.length ? Math.min(...sem.juzuks) : 1}" />
                      <span style="font-weight:700;">–</span>
                      <input type="number" id="sem-to-${idx}" min="1" max="30" placeholder="Akhir" style="min-height:38px;" value="${sem.juzuks.length ? Math.max(...sem.juzuks) : 5}" />
                      <button class="btn btn-primary btn-xs" style="min-height:38px;" type="button" onclick="applySemRange(${idx})">Tetap</button>
                    </div>
                  </div>
                  <div>
                    <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);margin-bottom:5px;">Atau sentuh Juzuk pilihan (cth: TMUA 30, 1–5)</div>
                    <div class="juzuk-selector">
                      ${Array.from({ length: 30 }, (_, i) => i + 1).map(jz => `
                        <button class="jz-pick ${sem.juzuks.includes(jz) ? 'active' : ''}" type="button" onclick="toggleSemJuzuk(${idx}, ${jz})">${jz}</button>
                      `).join('')}
                    </div>
                  </div>
                  ${s.semesters.length > 1 ? `<button class="btn btn-danger-soft btn-xs" type="button" onclick="removeSemester(${idx})">Padam Semester Ini</button>` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </section>

    <!-- Grading & Penalties -->
    <section class="card stack-sm">
      <h3 class="card-title">Skema Potongan Markah &amp; Lulus</h3>
      <div class="field">
        <label for="set-pass">Markah Lulus Minimum (%)</label>
        <input type="number" id="set-pass" min="0" max="100" value="${s.passMark}" />
      </div>
      <div class="grid-2">
        ${ERROR_DEFINITIONS.map(def => `
          <div class="field">
            <label for="pen-${def.key}">${esc(def.label)}</label>
            <input type="number" id="pen-${def.key}" step="0.5" min="0" max="20" value="${s.penalties[def.key]}" />
          </div>
        `).join('')}
      </div>
      <button class="btn btn-primary btn-sm" type="button" onclick="savePenaltySettings()">Simpan Skema Markah</button>
    </section>

    <!-- Backup & Data -->
    <section class="card stack-sm">
      <h3 class="card-title">Sandaran Data (Backup)</h3>
      <div class="hint">Semua data disimpan dalam telefon ini secara luar talian (offline). Eksport sandaran JSON secara berkala supaya rekod selamat.</div>
      <div class="grid-2">
        <button class="btn btn-outline btn-sm" type="button" onclick="exportBackupJSON()">⬇ Eksport JSON</button>
        <label class="btn btn-outline btn-sm" style="cursor:pointer;">
          ⬆ Import JSON
          <input type="file" id="import-json-input" accept=".json,application/json" hidden />
        </label>
      </div>
      <button class="btn btn-soft btn-sm" type="button" onclick="exportStudentsCSV()">📊 Eksport Ringkasan Excel (CSV)</button>
      <div class="grid-2">
        <button class="btn btn-outline btn-xs" type="button" onclick="resetDemoData()">Muat Data Contoh</button>
        <button class="btn btn-danger-soft btn-xs" type="button" onclick="clearAllData()">Kosongkan Semua</button>
      </div>
    </section>
  `;
}

function saveBasicSettings() {
  state.settings.institutionName = document.getElementById('set-inst').value.trim() || 'Institusi Tahfiz';
  state.settings.lecturerName = document.getElementById('set-lect').value.trim() || 'Pensyarah Tasmik';
  state.settings.sessionLabel = document.getElementById('set-session').value.trim() || 'Sesi Semasa';
  state.settings.semesterStart = document.getElementById('set-start').value || todayISO();
  state.settings.totalWeeks = Math.max(1, Number(document.getElementById('set-weeks').value) || 14);
  saveState();
  toast('Maklumat institusi disimpan.');
  updateAppBar();
}

function applyPreset(presetId) {
  const preset = PROFORMA_PRESETS.find(p => p.id === presetId);
  if (!preset) return;
  confirmSheet('Tukar Templat Proforma?', `Sukatan semester akan ditukar kepada "${preset.shortName}". Rekod tasmik sedia ada TIDAK akan dipadam.`, 'Ya, Guna Templat', () => {
    state.settings.presetId = preset.id;
    state.settings.programName = preset.name;
    state.settings.totalWeeks = preset.defaultWeeks;
    state.settings.passMark = preset.passMark;
    state.settings.semesters = JSON.parse(JSON.stringify(preset.semesters));
    // Ensure students point to valid semester
    const firstSemId = state.settings.semesters[0].id;
    state.students.forEach(s => {
      if (!state.settings.semesters.some(sem => sem.id === s.semesterId)) {
        s.semesterId = firstSemId;
      }
    });
    saveState();
    toast(`Templat ${preset.shortName} diaktifkan!`);
    render();
  }, false);
}

function addSemester() {
  const num = state.settings.semesters.length + 1;
  const newSem = { id: uid('sem'), name: `Semester ${num}`, juzuks: rangeArray(1, 5), isRevision: false };
  state.settings.semesters.push(newSem);
  ui.editingSemId = newSem.id;
  saveState();
  render();
}

function updateSemName(idx, val) {
  if (!state.settings.semesters[idx]) return;
  state.settings.semesters[idx].name = val.trim() || `Semester ${idx + 1}`;
  state.settings.presetId = 'custom';
  saveState();
}

function applySemRange(idx) {
  const from = document.getElementById(`sem-from-${idx}`).value;
  const to = document.getElementById(`sem-to-${idx}`).value;
  state.settings.semesters[idx].juzuks = rangeArray(from, to);
  state.settings.presetId = 'custom';
  saveState();
  toast(`Sasaran ditetapkan: ${formatJuzukList(state.settings.semesters[idx].juzuks)}`);
  render();
}

function toggleSemJuzuk(idx, jz) {
  const sem = state.settings.semesters[idx];
  if (!sem) return;
  if (sem.juzuks.includes(jz)) {
    if (sem.juzuks.length <= 1) return toast('Sekurang-kurangnya 1 juzuk diperlukan.', true);
    sem.juzuks = sem.juzuks.filter(x => x !== jz);
  } else {
    sem.juzuks = [...sem.juzuks, jz].sort((a, b) => a - b);
  }
  state.settings.presetId = 'custom';
  saveState();
  render();
}

function removeSemester(idx) {
  if (state.settings.semesters.length <= 1) return;
  const removed = state.settings.semesters[idx];
  confirmSheet('Padam Semester?', `Padam "${removed.name}" daripada senarai sukatan?`, 'Padam', () => {
    state.settings.semesters.splice(idx, 1);
    const fallback = state.settings.semesters[0].id;
    state.students.forEach(s => { if (s.semesterId === removed.id) s.semesterId = fallback; });
    saveState();
    render();
  });
}

function savePenaltySettings() {
  state.settings.passMark = Math.max(0, Math.min(100, Number(document.getElementById('set-pass').value) || 60));
  ERROR_DEFINITIONS.forEach(def => {
    const val = Number(document.getElementById(`pen-${def.key}`).value);
    if (!isNaN(val) && val >= 0) state.settings.penalties[def.key] = val;
  });
  saveState();
  toast('Skema pemarkahan dikemaskini.');
}

function exportBackupJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `sandaran-etasmik-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Sandaran JSON dimuat turun.');
}

function exportStudentsCSV() {
  const rows = [['Nama', 'No. Matrik', 'Halaqah', 'Semester', 'Sasaran Juzuk', 'MS Selesai', 'Jumlah MS Sasaran', 'Peratus %', 'Purata Tasmik %', 'Ujian Terkini %', 'No. Ibu Bapa']];
  state.students.forEach(s => {
    const st = getStudentStats(s);
    const sem = getSemesterObj(s.semesterId);
    rows.push([
      s.name, s.matricNo || '', s.halaqah || '', sem.name,
      formatJuzukList(st.targetJuzuks), st.coveredInTarget, st.targetPagesCount,
      st.pct, st.avgMark ?? '', st.latestExam ? st.latestExam.totalMark : '', s.parentPhone || ''
    ]);
  });
  const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ringkasan-pelajar-tahfiz-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Fail Excel (CSV) dimuat turun.');
}

function resetDemoData() {
  confirmSheet('Muat Data Contoh?', 'Semua data semasa akan diganti dengan data contoh Malaysia.', 'Ya, Muat Contoh', () => {
    state = buildInitialState();
    saveState();
    ui.selectedStudentId = null;
    ui.parentStudentId = null;
    toast('Data contoh telah dimuatkan.');
    navigate('dashboard');
  }, false);
}

function clearAllData() {
  confirmSheet('Kosongkan Semua Data?', 'Semua pelajar, rekod tasmik dan ujian akan dipadam kekal.', 'Ya, Kosongkan', () => {
    state.students = [];
    state.records = [];
    state.exams = [];
    state.sentLog = {};
    saveState();
    ui.selectedStudentId = null;
    ui.parentStudentId = null;
    toast('Semua data telah dikosongkan.');
    navigate('dashboard');
  });
}

// ============ Printable A4 Slip ============
function printStudentSlip(studentId) {
  const s = state.students.find(x => x.id === studentId);
  if (!s) return;
  const st = getStudentStats(s);
  const sem = getSemesterObj(s.semesterId);
  const area = document.getElementById('print-area');
  area.innerHTML = `
    <div class="print-sheet">
      <div class="print-header">
        <div>
          <div class="print-brand">${esc(state.settings.institutionName)}</div>
          <div class="print-sub">${esc(state.settings.programName)} • ${esc(state.settings.sessionLabel)}</div>
        </div>
        <div style="text-align:right;font-size:12px;">Tarikh Cetak: ${formatDateMY(todayISO())}</div>
      </div>
      <div class="print-title">SLIP REKOD TASMIK &amp; PENCAPAIAN HAFAZAN PELAJAR</div>
      <div class="print-info-grid">
        <div><b>Nama Pelajar:</b> ${esc(s.name)}</div>
        <div><b>No. Matrik:</b> ${esc(s.matricNo || '-')}</div>
        <div><b>Semester / Tahap:</b> ${esc(sem.name)}</div>
        <div><b>Halaqah:</b> ${esc(s.halaqah || '-')}</div>
        <div><b>Sasaran Hafazan:</b> ${esc(formatJuzukList(st.targetJuzuks))}</div>
        <div><b>Pencapaian:</b> ${st.coveredInTarget}/${st.targetPagesCount} ms (${st.pct}%)</div>
      </div>
      <table class="print-table">
        <thead>
          <tr><th>Tarikh</th><th>Jenis</th><th>Julat (MS)</th><th>Surah</th><th>Markah</th><th>Ulasan</th></tr>
        </thead>
        <tbody>
          ${st.studentRecs.slice(0, 18).map(r => {
            const tp = RECORD_TYPES[r.type] || RECORD_TYPES.sabaq;
            const sur = getSurahByNo(r.startSurahNo);
            return `<tr>
              <td>${formatDateMY(r.date)}</td>
              <td>${r.attendance === 'Hadir' ? tp.short : r.attendance}</td>
              <td>${r.startPage > 0 ? `${r.startPage}–${r.endPage}` : '-'}</td>
              <td>${r.startPage > 0 ? esc(sur.name) : '-'}</td>
              <td>${r.mark !== null && r.mark !== undefined ? r.mark + '%' : '-'}</td>
              <td>${esc(r.remarks || '')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
      ${st.stuExams.length ? `
        <h4 style="margin:14px 0 4px;font-size:13px;">Rekod Ujian &amp; Peperiksaan</h4>
        <table class="print-table">
          <thead><tr><th>Tarikh</th><th>Jenis Ujian</th><th>Skop</th><th>Markah</th><th>Gred</th><th>Status</th></tr></thead>
          <tbody>
            ${st.stuExams.map(ex => `<tr>
              <td>${formatDateMY(ex.date)}</td>
              <td>${esc(ex.type)}</td>
              <td>${esc(formatJuzukList(ex.juzuks))}</td>
              <td>${ex.totalMark}%</td>
              <td>${esc(ex.grade)} (${esc(ex.predikat)})</td>
              <td>${esc(ex.status)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      ` : ''}
      <div class="print-sign">
        <div>Tandatangan Pensyarah Tasmik:<div class="sign-line">${esc(state.settings.lecturerName)}</div></div>
        <div>Tandatangan Ibu Bapa / Penjaga:<div class="sign-line">${esc(s.parentName || 'Nama & Tarikh')}</div></div>
      </div>
    </div>
  `;
  window.print();
}

function printExamSlip(examId) {
  const ex = state.exams.find(e => e.id === examId);
  if (!ex) return;
  const s = state.students.find(x => x.id === ex.studentId);
  const area = document.getElementById('print-area');
  area.innerHTML = `
    <div class="print-sheet">
      <div class="print-header">
        <div>
          <div class="print-brand">${esc(state.settings.institutionName)}</div>
          <div class="print-sub">${esc(state.settings.programName)}</div>
        </div>
        <div style="text-align:right;font-size:12px;">Tarikh: ${formatDateMY(ex.date)}</div>
      </div>
      <div class="print-title">BORANG MARKAH ${esc(ex.type.toUpperCase())}</div>
      <div class="print-info-grid">
        <div><b>Nama Pelajar:</b> ${esc(s ? s.name : '-')}</div>
        <div><b>Pemeriksa:</b> ${esc(ex.examiner)}</div>
        <div><b>Skop Juzuk:</b> ${esc(formatJuzukList(ex.juzuks))}</div>
        <div><b>Markah / Status:</b> ${ex.totalMark}% (${esc(ex.grade)} - ${esc(ex.status)})</div>
      </div>
      ${ex.questions?.length ? `
        <table class="print-table">
          <thead><tr><th>No</th><th>Juzuk &amp; Surah</th><th>MS</th><th>Potongan Soalan / Ayat</th><th>Markah</th><th>Catatan</th></tr></thead>
          <tbody>
            ${ex.questions.map((q, i) => `<tr>
              <td>${i + 1}</td>
              <td>J${q.juzuk} • ${esc(getSurahByNo(q.surahNo).name)}</td>
              <td>${q.page}</td>
              <td>${esc(q.ayahPrompt || '-')}</td>
              <td>${q.score}%</td>
              <td>${esc(q.note || '')}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      ` : ''}
      <p style="font-size:12px;margin-top:10px;"><b>Ulasan:</b> ${esc(ex.remarks || '-')}</p>
      <div class="print-sign">
        <div>Tandatangan Pemeriksa:<div class="sign-line">${esc(ex.examiner)}</div></div>
        <div>Tandatangan Ibu Bapa:<div class="sign-line">${esc(s?.parentName || 'Nama & Tarikh')}</div></div>
      </div>
    </div>
  `;
  window.print();
}

// ============ View Event Binding ============
function bindViewEvents() {
  if (ui.view === 'tasmik') {
    const tDate = document.getElementById('t-date');
    const tAtt = document.getElementById('t-attendance');
    const tSp = document.getElementById('t-start-page');
    const tEp = document.getElementById('t-end-page');
    const tSs = document.getElementById('t-start-surah');
    const tSa = document.getElementById('t-start-ayat');
    const tEs = document.getElementById('t-end-surah');
    const tEa = document.getElementById('t-end-ayat');
    const tRem = document.getElementById('t-remarks');

    if (tDate) tDate.onchange = () => { ui.tasmikDate = tDate.value; };
    if (tAtt) tAtt.onchange = () => { ui.tasmikAttendance = tAtt.value; render(); };
    if (tSp) tSp.onchange = () => {
      const v = Math.max(1, Math.min(604, Number(tSp.value) || 1));
      ui.tasmikStartPage = v;
      if (ui.tasmikEndPage < v) ui.tasmikEndPage = v;
      ui.tasmikStartSurah = getPrimarySurahByPage(v).no;
      render();
    };
    if (tEp) tEp.onchange = () => {
      const v = Math.max(ui.tasmikStartPage, Math.min(604, Number(tEp.value) || ui.tasmikStartPage));
      ui.tasmikEndPage = v;
      ui.tasmikEndSurah = getPrimarySurahByPage(v).no;
      render();
    };
    if (tSs) tSs.onchange = () => {
      const s = getSurahByNo(tSs.value);
      ui.tasmikStartSurah = s.no;
      ui.tasmikStartPage = s.startPage;
      if (ui.tasmikEndPage < s.startPage) {
        ui.tasmikEndPage = s.startPage;
        ui.tasmikEndSurah = s.no;
      }
      render();
    };
    if (tSa) tSa.oninput = () => { ui.tasmikStartAyat = Number(tSa.value) || 1; };
    if (tEs) tEs.onchange = () => {
      const s = getSurahByNo(tEs.value);
      ui.tasmikEndSurah = s.no;
      if (ui.tasmikEndPage < s.startPage) ui.tasmikEndPage = s.startPage;
      render();
    };
    if (tEa) tEa.oninput = () => { ui.tasmikEndAyat = Number(tEa.value) || 1; };
    if (tRem) tRem.oninput = () => { ui.tasmikRemarks = tRem.value; };
  }

  if (ui.view === 'students') {
    const search = document.getElementById('stu-search');
    const semF = document.getElementById('stu-filter-sem');
    const halF = document.getElementById('stu-filter-halaqah');
    if (search) {
      search.oninput = () => {
        const pos = search.selectionStart;
        ui.stuSearch = search.value;
        render();
        const el = document.getElementById('stu-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      };
    }
    if (semF) semF.onchange = () => { ui.stuFilterSem = semF.value; render(); };
    if (halF) halF.onchange = () => { ui.stuFilterHalaqah = halF.value; render(); };
  }

  if (ui.view === 'exams' && ui.examSubView === 'form') {
    const exS = document.getElementById('ex-student');
    const exT = document.getElementById('ex-type');
    const exD = document.getElementById('ex-date');
    const exE = document.getElementById('ex-examiner');
    if (exS) exS.onchange = () => { ui.examDraft.studentId = exS.value; };
    if (exT) exT.onchange = () => { ui.examDraft.type = exT.value; };
    if (exD) exD.onchange = () => { ui.examDraft.date = exD.value; };
    if (exE) exE.oninput = () => { ui.examDraft.examiner = exE.value; };
  }

  if (ui.view === 'parents') {
    const waEdit = document.getElementById('wa-edit');
    if (waEdit) {
      waEdit.oninput = () => {
        ui.parentDirty = true;
        ui.parentCustomText = waEdit.value;
        const preview = document.getElementById('wa-preview');
        const link = document.getElementById('wa-send-link');
        if (preview) preview.textContent = waEdit.value;
        const stu = state.students.find(s => s.id === ui.parentStudentId);
        const norm = normalizePhoneMY(stu?.parentPhone);
        if (link) {
          link.href = norm
            ? `https://wa.me/${norm}?text=${encodeURIComponent(waEdit.value)}`
            : `https://wa.me/?text=${encodeURIComponent(waEdit.value)}`;
        }
      };
    }
  }

  if (ui.view === 'settings') {
    const imp = document.getElementById('import-json-input');
    if (imp) {
      imp.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            if (!parsed.settings || !Array.isArray(parsed.students)) {
              return toast('Fail sandaran tidak sah.', true);
            }
            state = parsed;
            saveState();
            toast('Sandaran berjaya diimport!');
            render();
          } catch {
            toast('Gagal membaca fail JSON.', true);
          }
        };
        reader.readAsText(file);
      };
    }
  }
}

// ============ Bootstrap ============
function init() {
  document.querySelectorAll('#tabbar .tab-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      if (view === 'exams') ui.examSubView = 'list';
      navigate(view);
    });
  });

  document.getElementById('btn-open-settings').addEventListener('click', () => {
    if (ui.view === 'settings') navigate('dashboard');
    else navigate('settings');
  });

  document.getElementById('appbar-back').addEventListener('click', () => {
    if (ui.view === 'exams' && ui.examSubView === 'form') {
      ui.examSubView = 'list';
      render();
    } else if (ui.view === 'profile') {
      navigate('students');
    } else {
      navigate('dashboard');
    }
  });

  document.getElementById('modal-close').addEventListener('click', closeSheet);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeSheet();
  });

  render();
}

document.addEventListener('DOMContentLoaded', init);
