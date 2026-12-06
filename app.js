(function () {
  'use strict';

  const STORAGE_KEY = 'habipet.v1';
  const MAX_HABITS = 3;

  const EMOJIS = ['💧', '🏋️', '📚', '🧘', '🥗', '😴', '🚶', '✍️', '🎸', '💊', '🧹', '💸', '☀️', '🦷'];
  const COLORS = ['#4AA3DF', '#E2793D', '#8C6BD9', '#2F9E79', '#D95D8A', '#E0A93A'];
  const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const DAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const DAY_NAMES_CAP = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const BANDS = {
    happy: { label: '¡Saludable!', color: 'var(--happy)' },
    care: { label: 'Necesita cuidados', color: 'var(--care)' },
    sick: { label: 'Enfermo', color: 'var(--sick)' },
    urgent: { label: '¡Urgencias!', color: 'var(--urgent)' },
    idle: { label: 'Sin datos', color: 'var(--idle)' }
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const dom = {
    petCard: $('#pet-card'),
    petName: $('#pet-name'),
    petStage: $('#pet-stage'),
    petSvgTitle: $('#pet-svg-title'),
    statusPill: $('#status-pill'),
    scorePct: $('#score-pct'),
    scoreSub: $('#score-sub'),
    ringFg: $('#ring-fg'),
    snackCount: $('#snack-count'),
    streakCount: $('#streak-count'),
    improvements: $('#improvements-list'),
    weekLabel: $('#week-label'),
    weekSub: $('#week-sub'),
    nextWeek: $('#next-week'),
    habitsList: $('#habits-list'),
    habitCount: $('#habit-count'),
    addHabitBtn: $('#add-habit-btn'),
    statGrid: $('#stat-grid'),
    metricsSub: $('#metrics-sub'),
    weekMetrics: $('#week-metrics'),
    monthMetrics: $('#month-metrics'),
    historyChart: $('#history-chart'),
    breakdown: $('#breakdown'),
    monthLabel: $('#month-label'),
    monthSub: $('#month-sub'),
    nextMonth: $('#next-month'),
    monthStatGrid: $('#month-stat-grid'),
    monthCalendar: $('#month-calendar'),
    monthChart: $('#month-chart'),
    monthBreakdown: $('#month-breakdown'),
    habitModal: $('#habit-modal'),
    habitModalTitle: $('#habit-modal-title'),
    habitForm: $('#habit-form'),
    habitName: $('#habit-name'),
    weeklyCountField: $('#weekly-count-field'),
    weeklyCount: $('#weekly-count'),
    emojiGrid: $('#emoji-grid'),
    colorGrid: $('#color-grid'),
    deleteHabitBtn: $('#delete-habit-btn'),
    settingsModal: $('#settings-modal'),
    settingsForm: $('#settings-form'),
    petNameInput: $('#pet-name-input'),
    remindersCheck: $('#reminders-check'),
    reminderTime: $('#reminder-time'),
    permissionStatus: $('#permission-status'),
    toasts: $('#toasts'),
    liveRegion: $('#live-region')
  };

  /* ---------- dates ---------- */
  function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function todayStart() { return startOfDay(new Date()); }

  function addDays(date, amount) {
    const d = new Date(date);
    d.setDate(d.getDate() + amount);
    return d;
  }

  function startOfWeek(date) {
    const d = startOfDay(date);
    const day = (d.getDay() + 6) % 7; // Monday = 0
    return addDays(d, -day);
  }

  function startOfMonth(date) {
    const d = startOfDay(date);
    d.setDate(1);
    return d;
  }

  function addMonths(date, amount) {
    return new Date(date.getFullYear(), date.getMonth() + amount, 1);
  }

  function daysInMonth(date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }

  function formatMonth(date) {
    const name = monthLong.format(date);
    return name.charAt(0).toUpperCase() + name.slice(1) + ' ' + date.getFullYear();
  }

  function formatMonthRange(monthStart) {
    return '1–' + daysInMonth(monthStart) + ' ' + monthShort.format(monthStart).replace('.', '');
  }

  function formatGoal(value) {
    if (Number.isInteger(value)) return String(value);
    return value.toFixed(1).replace('.', ',');
  }

  function diffDays(a, b) {
    return Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function isoDate(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function parseISO(text) {
    const parts = String(text).split('-').map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  const monthShort = new Intl.DateTimeFormat('es-ES', { month: 'short' });
  const monthLong = new Intl.DateTimeFormat('es-ES', { month: 'long' });
  const weekdayLong = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });

  function formatShortDate(date) {
    return date.getDate() + ' ' + monthShort.format(date).replace('.', '');
  }

  function formatWeekRange(weekStart) {
    const end = addDays(weekStart, 6);
    const startMonth = monthShort.format(weekStart).replace('.', '');
    const endMonth = monthShort.format(end).replace('.', '');
    if (startMonth === endMonth) return weekStart.getDate() + '–' + end.getDate() + ' ' + startMonth;
    return weekStart.getDate() + ' ' + startMonth + ' – ' + end.getDate() + ' ' + endMonth;
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID().slice(0, 8);
    }
    return Math.random().toString(36).slice(2, 10);
  }

  /* ---------- state ---------- */
  function emptyState() {
    return {
      version: 1,
      habits: [],
      logs: {},
      pet: { name: 'Mochi' },
      settings: { reminders: false, reminderTime: '20:00', lastNotified: '' }
    };
  }

  function normalizeState(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== 'object') return base;
    const out = Object.assign(base, raw);
    out.pet = Object.assign({ name: 'Mochi' }, raw.pet || {});
    out.settings = Object.assign({ reminders: false, reminderTime: '20:00', lastNotified: '' }, raw.settings || {});
    out.habits = Array.isArray(raw.habits)
      ? raw.habits.filter(function (h) { return h && h.id && h.name; }).slice(0, MAX_HABITS).map(function (h) {
          return {
            id: String(h.id),
            name: String(h.name).slice(0, 42),
            emoji: String(h.emoji || '⭐').slice(0, 8),
            color: /^#[0-9a-f]{6}$/i.test(h.color || '') ? h.color : COLORS[0],
            type: h.type === 'weekly' ? 'weekly' : 'daily',
            target: h.type === 'weekly' ? Math.min(7, Math.max(1, parseInt(h.target, 10) || 3)) : 7,
            createdAt: h.createdAt || isoDate(todayStart())
          };
        })
      : [];
    out.logs = (raw.logs && typeof raw.logs === 'object') ? raw.logs : {};
    out.habits.forEach(function (h) {
      if (!out.logs[h.id] || typeof out.logs[h.id] !== 'object') out.logs[h.id] = {};
    });
    return out;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildSeedState();
      return normalizeState(JSON.parse(raw));
    } catch (err) {
      console.warn('No se pudo leer localStorage; se usarán datos de ejemplo.', err);
      return buildSeedState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('No se pudo guardar en localStorage.', err);
      toast('No se pudo guardar: revisa el almacenamiento del navegador.');
    }
  }

  function buildSeedState() {
    const s = emptyState();
    const created = isoDate(addDays(todayStart(), -42));
    const defs = [
      ['Beber 2L de agua', '💧', '#4AA3DF', 'daily', 7],
      ['Entrenar', '🏋️', '#E2793D', 'weekly', 3],
      ['Leer 20 minutos', '📚', '#8C6BD9', 'daily', 7]
    ];
    defs.forEach(function (def) {
      const habit = { id: uid(), name: def[0], emoji: def[1], color: def[2], type: def[3], target: def[4], createdAt: created };
      s.habits.push(habit);
      s.logs[habit.id] = {};
    });

    const water = s.habits[0];
    const gym = s.habits[1];
    const read = s.habits[2];
    const currentWeek = startOfWeek(new Date());
    const patterns = [
      { water: [0, 1, 2, 4, 5, 6], read: [0, 2, 3, 5], gym: [1, 3] },
      { water: [0, 1, 2, 3, 5, 6], read: [0, 1, 3, 4, 6], gym: [0, 2, 4] },
      { water: [1, 2, 3, 4, 5, 6], read: [0, 1, 2, 4, 5, 6], gym: [1, 2, 4] },
      { water: [0, 1, 2, 3, 4, 5], read: [0, 1, 2, 3, 5, 6], gym: [0, 3, 4] }
    ];
    patterns.forEach(function (pattern, index) {
      const weekStart = addDays(currentWeek, -7 * (4 - index));
      pattern.water.forEach(function (i) { s.logs[water.id][isoDate(addDays(weekStart, i))] = 1; });
      pattern.read.forEach(function (i) { s.logs[read.id][isoDate(addDays(weekStart, i))] = 1; });
      pattern.gym.forEach(function (i) { s.logs[gym.id][isoDate(addDays(weekStart, i))] = 1; });
    });

    const elapsed = diffDays(currentWeek, todayStart()) + 1;
    for (let i = 0; i < elapsed; i++) {
      const date = addDays(currentWeek, i);
      if (i !== 0) {
        s.logs[water.id][isoDate(date)] = 1;
        s.logs[read.id][isoDate(date)] = 1;
      }
      if (i > 0 && i < 3) s.logs[gym.id][isoDate(date)] = 1;
    }
    s.logs[water.id][isoDate(todayStart())] = 1;
    s.logs[read.id][isoDate(todayStart())] = 1;
    return s;
  }

  let state = loadState();
  let viewWeekStart = startOfWeek(new Date());
  let viewMonthStart = startOfMonth(new Date());
  let viewMode = 'week';
  let lastDayKey = isoDate(todayStart());
  let editingId = null;
  let modalEmoji = EMOJIS[0];
  let modalColor = COLORS[0];

  /* ---------- calculations ---------- */
  function getLogs(habitId) {
    if (!state.logs[habitId]) state.logs[habitId] = {};
    return state.logs[habitId];
  }

  function habitDone(habit, weekStart) {
    const logs = getLogs(habit.id);
    let total = 0;
    for (let i = 0; i < 7; i++) {
      total += Number(logs[isoDate(addDays(weekStart, i))]) || 0;
    }
    return total;
  }

  function fullGoalForWeek(habit, weekStart) {
    const created = startOfDay(parseISO(habit.createdAt));
    const weekEnd = addDays(weekStart, 6);
    if (weekEnd < created) return 0;
    const start = created > weekStart ? created : weekStart;
    const daysAvailable = diffDays(start, weekEnd) + 1;
    if (habit.type === 'daily') return daysAvailable;
    return Math.min(habit.target, daysAvailable);
  }

  function effectiveGoalForWeek(habit, weekStart, today) {
    const created = startOfDay(parseISO(habit.createdAt));
    const weekEnd = addDays(weekStart, 6);
    const start = created > weekStart ? created : weekStart;
    const end = today < weekEnd ? today : weekEnd;
    if (end < start) return 0;
    const full = fullGoalForWeek(habit, weekStart);
    if (full <= 0) return 0;
    const daysSoFar = diffDays(start, end) + 1;
    if (habit.type === 'daily') return Math.min(daysSoFar, full);
    const totalDays = diffDays(start, weekEnd) + 1;
    return Math.max(1, Math.min(full, Math.ceil((full * daysSoFar) / totalDays)));
  }

  function computeWeekStats(weekStart, isCurrent) {
    const today = todayStart();
    let goal = 0;
    let done = 0;
    let fullGoal = 0;
    let fullDone = 0;
    const entries = [];
    state.habits.forEach(function (habit) {
      const full = fullGoalForWeek(habit, weekStart);
      if (full <= 0) return;
      const g = isCurrent ? effectiveGoalForWeek(habit, weekStart, today) : full;
      if (g <= 0) return;
      const raw = habitDone(habit, weekStart);
      const capped = Math.min(raw, g);
      goal += g;
      done += capped;
      fullGoal += full;
      fullDone += Math.min(raw, full);
      entries.push({ habit: habit, goal: g, done: raw, cappedDone: capped, fullGoal: full, pct: g > 0 ? capped / g : 0 });
    });
    return {
      goal: goal,
      done: done,
      fullGoal: fullGoal,
      fullDone: fullDone,
      pct: goal > 0 ? done / goal : 0,
      entries: entries
    };
  }

  function moodFor(pct) {
    if (pct >= 0.8) return 'happy';
    if (pct >= 0.5) return 'care';
    if (pct >= 0.3) return 'sick';
    return 'urgent';
  }

  function anyDoneOn(date) {
    const key = isoDate(date);
    return state.habits.some(function (habit) {
      return (state.logs[habit.id] || {})[key] > 0;
    });
  }

  function globalStreak() {
    let date = todayStart();
    if (!anyDoneOn(date)) date = addDays(date, -1);
    let count = 0;
    while (anyDoneOn(date) && count < 3650) {
      count += 1;
      date = addDays(date, -1);
    }
    return count;
  }

  function habitStreak(habit) {
    const today = todayStart();
    const created = startOfDay(parseISO(habit.createdAt));
    if (habit.type === 'daily') {
      let date = today;
      if (!((state.logs[habit.id] || {})[isoDate(date)] > 0)) date = addDays(date, -1);
      let count = 0;
      while (date >= created && (state.logs[habit.id] || {})[isoDate(date)] > 0) {
        count += 1;
        date = addDays(date, -1);
      }
      return count;
    }
    const currentWeek = startOfWeek(today);
    let count = 0;
    const currentGoal = fullGoalForWeek(habit, currentWeek);
    if (currentGoal > 0 && habitDone(habit, currentWeek) >= currentGoal) count += 1;
    let week = addDays(currentWeek, -7);
    const createdWeek = startOfWeek(created);
    while (week >= createdWeek) {
      const goal = fullGoalForWeek(habit, week);
      if (goal > 0 && habitDone(habit, week) >= goal) {
        count += 1;
        week = addDays(week, -7);
      } else {
        break;
      }
    }
    return count;
  }

  function pendingHabitsToday() {
    const today = todayStart();
    const key = isoDate(today);
    const currentWeek = startOfWeek(today);
    return state.habits.filter(function (habit) {
      if (startOfDay(parseISO(habit.createdAt)) > today) return false;
      if ((state.logs[habit.id] || {})[key] > 0) return false;
      if (habit.type === 'weekly') {
        const goal = fullGoalForWeek(habit, currentWeek);
        if (goal > 0 && habitDone(habit, currentWeek) >= goal) return false;
      }
      return true;
    });
  }

  function historyWeeks(count) {
    const current = startOfWeek(todayStart());
    const weeks = [];
    for (let i = count - 1; i >= 0; i--) {
      const start = addDays(current, -7 * i);
      const isCurrent = i === 0;
      const stats = computeWeekStats(start, isCurrent);
      weeks.push({ start: start, isCurrent: isCurrent, stats: stats, pct: stats.goal > 0 ? stats.pct : null });
    }
    return weeks;
  }

  function computeMonthStats(monthStart, isCurrent) {
    const today = todayStart();
    const totalDays = daysInMonth(monthStart);
    let goal = 0;
    let done = 0;
    const entries = [];

    state.habits.forEach(function (habit) {
      const created = startOfDay(parseISO(habit.createdAt));
      const logs = getLogs(habit.id);
      let activeDays = 0;
      let rawDone = 0;

      for (let day = 1; day <= totalDays; day++) {
        const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), day);
        if (date < created) continue;
        if (isCurrent && date > today) continue;
        activeDays += 1;
        rawDone += Number(logs[isoDate(date)]) || 0;
      }

      if (activeDays <= 0) return;
      const dailyRate = habit.type === 'daily' ? 1 : habit.target / 7;
      const habitGoal = activeDays * dailyRate;
      const capped = Math.min(rawDone, habitGoal);
      goal += habitGoal;
      done += capped;
      entries.push({
        habit: habit,
        goal: habitGoal,
        done: rawDone,
        cappedDone: capped,
        activeDays: activeDays,
        pct: habitGoal > 0 ? capped / habitGoal : 0
      });
    });

    const endDay = isCurrent ? Math.min(totalDays, today.getDate()) : totalDays;
    let activeDayCount = 0;
    let bestStreak = 0;
    let run = 0;
    for (let day = 1; day <= endDay; day++) {
      const key = isoDate(new Date(monthStart.getFullYear(), monthStart.getMonth(), day));
      const hasActivity = state.habits.some(function (habit) {
        return ((state.logs[habit.id] || {})[key] || 0) > 0;
      });
      if (hasActivity) {
        activeDayCount += 1;
        run += 1;
        bestStreak = Math.max(bestStreak, run);
      } else {
        run = 0;
      }
    }

    return {
      goal: goal,
      done: done,
      pct: goal > 0 ? done / goal : 0,
      entries: entries,
      activeDayCount: activeDayCount,
      bestStreak: bestStreak
    };
  }

  function historyMonths(count) {
    const current = startOfMonth(todayStart());
    const months = [];
    for (let i = count - 1; i >= 0; i--) {
      const start = addMonths(current, -i);
      const isCurrent = i === 0;
      const stats = computeMonthStats(start, isCurrent);
      months.push({ start: start, isCurrent: isCurrent, stats: stats, pct: stats.goal > 0 ? stats.pct : null });
    }
    return months;
  }

  /* ---------- rendering ---------- */
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function toast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    if (dom.toasts.children.length >= 3) dom.toasts.removeChild(dom.toasts.firstChild);
    dom.toasts.appendChild(el);
    dom.liveRegion.textContent = message;
    window.setTimeout(function () {
      el.classList.add('leaving');
      window.setTimeout(function () { el.remove(); }, 280);
    }, 3200);
  }

  function render() {
    const today = todayStart();
    const currentWeek = startOfWeek(today);
    const isCurrent = sameDay(viewWeekStart, currentWeek);
    const stats = computeWeekStats(viewWeekStart, isCurrent);
    renderHeader(isCurrent);
    renderPet(stats, isCurrent);
    renderHabits(stats, isCurrent);
    renderMetrics(stats, isCurrent);
  }

  function renderHeader(isCurrent) {
    dom.weekLabel.textContent = isCurrent ? 'Esta semana' : 'Semana del ' + formatShortDate(viewWeekStart);
    dom.weekSub.textContent = formatWeekRange(viewWeekStart) + (isCurrent ? ' · en curso' : ' · solo lectura');
    dom.nextWeek.disabled = isCurrent;
  }

  function renderPet(stats, isCurrent) {
    const hasGoal = stats.goal > 0;
    const mood = hasGoal ? moodFor(stats.pct) : 'idle';
    const petName = state.pet.name || 'Mochi';
    const band = BANDS[mood];

    dom.petName.textContent = petName;
    dom.petSvgTitle.textContent = 'Mascota ' + petName;
    dom.petCard.dataset.mood = mood;
    dom.petStage.dataset.mood = mood;
    dom.petStage.setAttribute('aria-label', petName + ' está ' + ariaMood(mood));
    dom.statusPill.textContent = band.label;
    dom.scorePct.textContent = hasGoal ? Math.round(stats.pct * 100) + '%' : '—';
    dom.scoreSub.textContent = isCurrent ? 'avance hasta hoy' : 'resultado final';
    const ratio = hasGoal ? Math.max(0, Math.min(1, stats.pct)) : 0;
    dom.ringFg.style.strokeDashoffset = String(314.16 * (1 - ratio));
    dom.snackCount.textContent = String(stats.fullDone);
    dom.streakCount.textContent = String(globalStreak());
    dom.improvements.innerHTML = renderImprovements(stats, isCurrent, mood, hasGoal);
  }

  function ariaMood(mood) {
    if (mood === 'happy') return 'saludable';
    if (mood === 'care') return 'necesitando cuidados';
    if (mood === 'sick') return 'enferma';
    if (mood === 'urgent') return 'en urgencias';
    return 'sin datos todavía';
  }

  function renderImprovements(stats, isCurrent, mood, hasGoal) {
    const petName = esc(state.pet.name || 'Mochi');
    const items = [];

    if (!state.habits.length) {
      items.push({ icon: '🌱', text: 'Aún no tienes hábitos. Crea hasta <strong>3</strong> y empieza a alimentar a ' + petName + '.' });
      if (isCurrent) items.push({ icon: '➕', text: 'Elige algo pequeño que puedas sostener esta semana.', action: 'add-habit', label: 'Crear' });
      return wrapImprovements(items);
    }

    if (!hasGoal) {
      items.push({ icon: '🌙', text: 'Esta semana no había hábitos activos. Nada que evaluar.' });
      items.push({ icon: '↩️', text: 'Vuelve a la semana actual para seguir cuidando de ' + petName + '.', action: 'this-week', label: 'Ir' });
      return wrapImprovements(items);
    }

    if (!isCurrent) {
      items.push({ icon: '🔎', text: 'Vista histórica: la mascota terminó la semana <strong>' + BANDS[mood].label.toLowerCase() + '</strong>.' });
      items.push({ icon: '↩️', text: 'Vuelve a la semana actual para registrar tus hábitos.', action: 'this-week', label: 'Volver' });
      return wrapImprovements(items);
    }

    const pending = pendingHabitsToday();
    if (pending.length) {
      items.push({ icon: '📌', text: 'Hoy te falta: <strong>' + pending.map(function (h) { return esc(h.name); }).join(', ') + '</strong>.' });
    } else {
      items.push({ icon: '✅', text: '¡Hoy ya completaste todo lo pendiente! Buen trabajo.' });
    }

    const needed = Math.max(0, Math.ceil(stats.goal * 0.8) - stats.done);
    if (mood !== 'happy') {
      items.push({
        icon: '🎯',
        text: 'Te falta' + (needed === 1 ? '' : 'n') + ' <strong>' + needed + '</strong> registro' + (needed === 1 ? '' : 's') +
          ' para llegar al 80% y poner a ' + petName + ' saludable.'
      });
    } else {
      items.push({ icon: '💚', text: '¡' + petName + ' está saludable! Mantén el 80% hasta el domingo.' });
    }

    let weakest = null;
    stats.entries.forEach(function (entry) {
      if (entry.pct < 0.999 && (!weakest || entry.pct < weakest.pct)) weakest = entry;
    });
    if (weakest) {
      const left = Math.max(0, weakest.goal - Math.min(weakest.done, weakest.goal));
      items.push({
        icon: '💪',
        text: 'Refuerza <strong>' + esc(weakest.habit.name) + '</strong>: te queda' + (left === 1 ? '' : 'n') + ' <strong>' + left + '</strong> para su meta' + (isCurrent ? ' de hoy' : '') + '.'
      });
    }

    const notificationState = getNotificationState();
    if (state.settings.reminders && notificationState === 'granted') {
      items.push({ icon: '⏰', text: 'Recordatorio activo a las <strong>' + esc(state.settings.reminderTime) + '</strong>, con la pestaña abierta.' });
    } else if (notificationState === 'unsupported') {
      items.push({ icon: '🔔', text: 'Este navegador no soporta notificaciones web.' });
    } else if (notificationState === 'denied') {
      items.push({ icon: '🔔', text: 'Las notificaciones están bloqueadas en el navegador.', action: 'enable-notifications', label: 'Revisar' });
    } else if (notificationState === 'insecure' || notificationState === 'file') {
      items.push({ icon: '🔔', text: 'Abre la app en localhost o HTTPS para activar notificaciones.', action: 'enable-notifications', label: 'Revisar' });
    } else {
      items.push({ icon: '🔔', text: 'Activa recordatorios para no perder la racha.', action: 'enable-notifications', label: 'Activar' });
    }

    return wrapImprovements(items);
  }

  function wrapImprovements(items) {
    return items.map(function (item) {
      return '<div class="improve-item">' +
        '<span class="improve-icon">' + item.icon + '</span>' +
        '<span class="improve-text">' + item.text + '</span>' +
        (item.action ? '<button class="improve-btn" type="button" data-action="' + item.action + '">' + item.label + '</button>' : '') +
        '</div>';
    }).join('');
  }

  function renderHabits(stats, isCurrent) {
    dom.habitCount.textContent = state.habits.length + ' de ' + MAX_HABITS + ' cupos';
    const atLimit = state.habits.length >= MAX_HABITS;
    dom.addHabitBtn.disabled = atLimit || !isCurrent;
    dom.addHabitBtn.textContent = atLimit ? 'Límite alcanzado' : '+ Nuevo hábito';
    dom.addHabitBtn.title = !isCurrent
      ? 'Vuelve a la semana actual para crear hábitos'
      : (atLimit ? 'Máximo 3 hábitos para que sea sostenible' : 'Crear un hábito');

    let html = '';
    if (!isCurrent) {
      html += '<div class="readonly-banner"><span>👀 Estás viendo una semana pasada. Solo lectura.</span>' +
        '<button class="btn btn-soft" type="button" data-action="this-week">Volver</button></div>';
    }

    const active = state.habits.filter(function (habit) {
      return fullGoalForWeek(habit, viewWeekStart) > 0;
    });

    if (!state.habits.length) {
      html += emptyStateHTML(isCurrent);
    } else if (!active.length) {
      html += '<div class="empty-state"><span class="empty-emoji">🌙</span>' +
        '<h3>Sin hábitos esa semana</h3>' +
        '<p>Tus hábitos actuales se crearon después. Vuelve a la semana actual para verlos.</p>' +
        '<button class="btn btn-primary" type="button" data-action="this-week">Ir a la semana actual</button></div>';
    } else {
      active.forEach(function (habit) {
        html += habitCardHTML(habit, isCurrent);
      });
    }

    dom.habitsList.innerHTML = html;
  }

  function emptyStateHTML(isCurrent) {
    return '<div class="empty-state">' +
      '<span class="empty-emoji">🐣</span>' +
      '<h3>Tu mascota está esperando</h3>' +
      '<p>Crea hasta 3 hábitos. Cada registro le da un snack y mueve su estado de salud semanal.</p>' +
      (isCurrent ? '<button class="btn btn-primary" type="button" data-action="add-habit">Crear mi primer hábito</button>' : '') +
      '</div>';
  }

  function habitCardHTML(habit, isCurrent) {
    const today = todayStart();
    const created = startOfDay(parseISO(habit.createdAt));
    const fullGoal = fullGoalForWeek(habit, viewWeekStart);
    const goal = isCurrent ? effectiveGoalForWeek(habit, viewWeekStart, today) : fullGoal;
    const done = habitDone(habit, viewWeekStart);
    const pct = goal > 0 ? Math.min(1, done / goal) : 0;
    const pctText = Math.round(pct * 100);
    const logs = getLogs(habit.id);
    const streak = habitStreak(habit);
    const metFullGoal = fullGoal > 0 && done >= fullGoal;

    const days = DAY_LABELS.map(function (label, index) {
      const date = addDays(viewWeekStart, index);
      const key = isoDate(date);
      const isDone = (logs[key] || 0) > 0;
      const isToday = sameDay(date, today);
      const isFuture = date > today;
      const beforeCreation = date < created;
      const allowed = isCurrent && !isFuture && !beforeCreation;
      const classes = ['day'];
      if (isDone) classes.push('done');
      if (isToday) classes.push('today');
      if (isFuture && isCurrent) classes.push('future');
      if (isCurrent && !allowed && !isDone) classes.push('off');
      return '<button class="' + classes.join(' ') + '" type="button" data-action="toggle-day" data-id="' + esc(habit.id) + '" data-date="' + key + '"' +
        (allowed ? '' : ' disabled') +
        ' aria-pressed="' + (isDone ? 'true' : 'false') + '"' +
        ' aria-label="' + (isDone ? 'Desmarcar' : 'Marcar') + ' ' + DAY_NAMES_CAP[index] + ' ' + formatShortDate(date) + ' de ' + esc(habit.name) + '">' +
        '<span class="day-name">' + label + '</span>' +
        '<span class="day-mark">' + (isDone ? '✓' : '') + '</span>' +
        '</button>';
    }).join('');

    const meta = habit.type === 'daily'
      ? 'Diario · meta 7/semana'
      : habit.target + ' ve' + (habit.target === 1 ? 'z' : 'ces') + '/semana';
    const streakText = habit.type === 'daily'
      ? '🔥 ' + streak + ' día' + (streak === 1 ? '' : 's') + ' de racha'
      : '🔥 ' + streak + ' semana' + (streak === 1 ? '' : 's') + ' de racha';
    const readOnly = !isCurrent;
    const goalLabel = isCurrent ? 'hasta hoy' : 'final';

    return '<article class="habit' + (readOnly ? ' readonly' : '') + '" style="--hcolor:' + esc(habit.color) + '">' +
      '<div class="habit-top">' +
        '<span class="habit-emoji">' + esc(habit.emoji) + '</span>' +
        '<div class="habit-title"><h3>' + esc(habit.name) + '</h3><p>' + meta + '</p></div>' +
        '<div class="habit-pct"><strong>' + pctText + '%</strong><span>' + goalLabel + '</span></div>' +
        '<button class="habit-edit" type="button" data-action="edit-habit" data-id="' + esc(habit.id) + '" aria-label="Editar ' + esc(habit.name) + '">⋯</button>' +
      '</div>' +
      '<div class="habit-days">' + days + '</div>' +
      '<div class="habit-bar"><span style="width:' + (pct * 100) + '%"></span></div>' +
      '<div class="habit-foot">' +
        '<span>' + streakText + '</span>' +
        '<span>' + (metFullGoal ? '<span class="badge-done">Meta ✓</span>' : '') + ' ' + done + ' de ' + goal + '</span>' +
      '</div>' +
    '</article>';
  }

  function renderMetrics(stats, isCurrent) {
    const monthMode = viewMode === 'month';
    dom.weekMetrics.hidden = monthMode;
    dom.monthMetrics.hidden = !monthMode;
    $$('.view-tab').forEach(function (tab) {
      const active = tab.dataset.action === (monthMode ? 'set-view-month' : 'set-view-week');
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
    if (monthMode) {
      renderMonthMetrics();
    } else {
      renderWeekMetrics(stats, isCurrent);
    }
  }

  function renderWeekMetrics(stats, isCurrent) {
    const pct = stats.goal > 0 ? Math.round(stats.pct * 100) : 0;
    dom.metricsSub.textContent = isCurrent
      ? 'Avance hasta hoy · meta final: ' + stats.fullGoal + ' registros'
      : 'Resultado final de la semana';

    dom.statGrid.innerHTML = [
      statCard('✅', 'Completados', String(stats.done), 'de ' + stats.goal + ' hasta hoy'),
      statCard('📈', 'Cumplimiento', pct + '%', stats.goal > 0 ? 'meta semanal ' + stats.fullGoal : 'sin datos'),
      statCard('🔥', 'Racha', String(globalStreak()), 'días seguidos')
    ].join('');

    renderHistory();
    renderBreakdown(stats, isCurrent);
  }

  function statCard(icon, label, value, sub) {
    return '<div class="stat">' +
      '<span class="stat-label">' + icon + ' ' + label + '</span>' +
      '<strong class="stat-value">' + value + '</strong>' +
      '<span class="stat-sub">' + sub + '</span>' +
      '</div>';
  }

  function renderHistory() {
    const weeks = historyWeeks(8);
    dom.historyChart.innerHTML = weeks.map(function (week) {
      const pct = week.pct === null ? 0 : Math.round(week.pct * 100);
      const mood = week.pct === null ? 'idle' : moodFor(week.pct);
      const color = 'var(--' + mood + ')';
      const label = week.start.getDate() + '/' + (week.start.getMonth() + 1);
      const title = 'Semana ' + formatWeekRange(week.start) + ': ' + (week.pct === null ? 'sin datos' : pct + '%');
      return '<button class="chart-col' + (week.isCurrent ? ' current' : '') + (week.pct === null ? ' empty' : '') + '"' +
        ' type="button" data-action="goto-week" data-date="' + isoDate(week.start) + '"' +
        ' title="' + esc(title) + '" aria-label="' + esc(title) + ' · abrir semana">' +
        '<span class="chart-track"><span class="chart-bar" style="height:' + Math.max(pct, 2) + '%;--bar:' + color + '"></span></span>' +
        '<span class="chart-label">' + label + '</span>' +
        '</button>';
    }).join('');
  }

  function renderMonthMetrics() {
    const today = todayStart();
    const currentMonth = startOfMonth(today);
    const isCurrent = sameDay(viewMonthStart, currentMonth);
    const stats = computeMonthStats(viewMonthStart, isCurrent);
    const pct = stats.goal > 0 ? Math.round(stats.pct * 100) : 0;
    const goalText = formatGoal(stats.goal);

    dom.metricsSub.textContent = isCurrent
      ? 'Avance del mes hasta hoy · meta final: ' + goalText + ' registros'
      : 'Resultado final del mes';
    dom.monthLabel.textContent = isCurrent ? 'Este mes' : formatMonth(viewMonthStart);
    dom.monthSub.textContent = formatMonthRange(viewMonthStart) + (isCurrent ? ' · en curso' : '');
    dom.nextMonth.disabled = isCurrent;

    dom.monthStatGrid.innerHTML = [
      statCard('✅', 'Completados', String(stats.done), 'de ' + goalText + ' del mes'),
      statCard('📈', 'Cumplimiento', pct + '%', stats.goal > 0 ? 'meta mensual ' + goalText : 'sin datos'),
      statCard('🗓️', 'Días activos', String(stats.activeDayCount), 'con al menos un registro'),
      statCard('🔥', 'Mejor racha', String(stats.bestStreak), 'días seguidos')
    ].join('');

    renderMonthCalendar(isCurrent);
    renderMonthChart();
    renderMonthBreakdown(stats);
  }

  function renderMonthCalendar(isCurrent) {
    const today = todayStart();
    const totalDays = daysInMonth(viewMonthStart);
    const offset = (viewMonthStart.getDay() + 6) % 7;
    let html = DAY_LABELS.map(function (label) {
      return '<span class="month-dow" role="columnheader">' + label + '</span>';
    }).join('');

    for (let i = 0; i < offset; i++) {
      html += '<span class="month-day is-blank" aria-hidden="true"></span>';
    }

    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(viewMonthStart.getFullYear(), viewMonthStart.getMonth(), day);
      const key = isoDate(date);
      const isFuture = date > today;
      let active = 0;
      let done = 0;
      if (!isFuture) {
        state.habits.forEach(function (habit) {
          const created = startOfDay(parseISO(habit.createdAt));
          if (date < created) return;
          active += 1;
          done += Number((state.logs[habit.id] || {})[key]) || 0;
        });
      }

      const ratio = active > 0 ? Math.min(1, done / active) : 0;
      let level = 0;
      if (active > 0 && done > 0) {
        level = ratio >= 0.999 ? 4 : ratio >= 0.66 ? 3 : ratio >= 0.34 ? 2 : 1;
      }

      const classes = ['month-day', 'level-' + level];
      if (isFuture) classes.push('is-future');
      if (sameDay(date, today)) classes.push('is-today');
      const dayName = weekdayLong.format(date);
      let title;
      if (isFuture) {
        title = day + ' ' + monthShort.format(date).replace('.', '') + ' · día futuro';
      } else if (active === 0) {
        title = day + ' ' + monthShort.format(date).replace('.', '') + ' · sin hábitos activos';
      } else {
        title = day + ' ' + monthShort.format(date).replace('.', '') + ' · ' + done + ' registro' + (done === 1 ? '' : 's') + ' · ' + active + ' hábito' + (active === 1 ? '' : 's') + ' activo' + (active === 1 ? '' : 's');
      }

      html += '<div class="' + classes.join(' ') + '" role="gridcell"' +
        ' title="' + esc(dayName + ' ' + title) + '" aria-label="' + esc(dayName + ' ' + title) + '">' +
        '<span class="month-day-num">' + day + '</span>' +
        (done > 0 ? '<span class="month-day-count">' + done + '</span>' : '') +
        '</div>';
    }

    dom.monthCalendar.innerHTML = html;
  }

  function renderMonthChart() {
    const months = historyMonths(6);
    dom.monthChart.innerHTML = months.map(function (month) {
      const pct = month.pct === null ? 0 : Math.round(month.pct * 100);
      const mood = month.pct === null ? 'idle' : moodFor(month.pct);
      const color = 'var(--' + mood + ')';
      const label = monthShort.format(month.start).replace('.', '');
      const title = formatMonth(month.start) + ': ' + (month.pct === null ? 'sin datos' : pct + '%');
      return '<button class="chart-col' + (month.isCurrent ? ' current' : '') + (month.pct === null ? ' empty' : '') + '"' +
        ' type="button" data-action="goto-month" data-date="' + isoDate(month.start) + '"' +
        ' title="' + esc(title) + '" aria-label="' + esc(title) + ' · abrir mes">' +
        '<span class="chart-track"><span class="chart-bar" style="height:' + Math.max(pct, 2) + '%;--bar:' + color + '"></span></span>' +
        '<span class="chart-label">' + label + '</span>' +
        '</button>';
    }).join('');
  }

  function renderMonthBreakdown(stats) {
    if (!stats.entries.length) {
      dom.monthBreakdown.innerHTML = '<p class="break-empty">No hay hábitos activos este mes.</p>';
      return;
    }

    dom.monthBreakdown.innerHTML = stats.entries.map(function (entry) {
      const pct = Math.round(entry.pct * 100);
      return '<div class="break-row" style="--hcolor:' + esc(entry.habit.color) + '">' +
        '<span class="break-emoji">' + esc(entry.habit.emoji) + '</span>' +
        '<span class="break-name" title="' + esc(entry.habit.name) + '">' + esc(entry.habit.name) + '</span>' +
        '<span class="break-track"><span class="break-fill" style="width:' + (entry.pct * 100) + '%"></span></span>' +
        '<span class="break-pct">' + pct + '%</span>' +
        '</div>';
    }).join('');
  }

  function renderBreakdown(stats, isCurrent) {
    const entries = state.habits.map(function (habit) {
      const full = fullGoalForWeek(habit, viewWeekStart);
      if (full <= 0) return null;
      const goal = isCurrent ? effectiveGoalForWeek(habit, viewWeekStart, todayStart()) : full;
      const done = Math.min(habitDone(habit, viewWeekStart), goal);
      return { habit: habit, goal: goal, done: done, pct: goal > 0 ? done / goal : 0 };
    }).filter(Boolean);

    if (!entries.length) {
      dom.breakdown.innerHTML = '<p class="break-empty">No hay hábitos activos en esta semana.</p>';
      return;
    }

    dom.breakdown.innerHTML = entries.map(function (entry) {
      const pct = Math.round(entry.pct * 100);
      return '<div class="break-row" style="--hcolor:' + esc(entry.habit.color) + '">' +
        '<span class="break-emoji">' + esc(entry.habit.emoji) + '</span>' +
        '<span class="break-name" title="' + esc(entry.habit.name) + '">' + esc(entry.habit.name) + '</span>' +
        '<span class="break-track"><span class="break-fill" style="width:' + (entry.pct * 100) + '%"></span></span>' +
        '<span class="break-pct">' + pct + '%</span>' +
        '</div>';
    }).join('');
  }

  /* ---------- interactions ---------- */
  function feedPet() {
    dom.petStage.classList.remove('feeding');
    void dom.petStage.offsetWidth;
    dom.petStage.classList.add('feeding');
    window.setTimeout(function () { dom.petStage.classList.remove('feeding'); }, 1200);
  }

  function burstConfetti(x, y) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#2FAE7D', '#E0A93A', '#DE7A3A', '#8C6BD9', '#4AA3DF', '#D95D8A'];
    for (let i = 0; i < 18; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti';
      piece.style.left = x + 'px';
      piece.style.top = y + 'px';
      piece.style.background = colors[i % colors.length];
      document.body.appendChild(piece);
      const dx = (Math.random() - 0.5) * 220;
      const dy = -(50 + Math.random() * 150);
      const rotate = Math.round(Math.random() * 720 - 360);
      const animation = piece.animate([
        { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rotate + 'deg)', opacity: 1, offset: 0.6 },
        { transform: 'translate(' + (dx * 1.15) + 'px,' + (dy + 230) + 'px) rotate(' + (rotate * 1.4) + 'deg)', opacity: 0 }
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' });
      animation.onfinish = function () { piece.remove(); };
    }
  }

  function toggleDay(habitId, dateKey, el) {
    const habit = state.habits.find(function (h) { return h.id === habitId; });
    if (!habit) return;
    const size = el.getBoundingClientRect();
    const currentWeek = startOfWeek(new Date());
    if (!sameDay(viewWeekStart, currentWeek)) return;
    const date = parseISO(dateKey);
    if (date > todayStart()) return;
    if (startOfDay(parseISO(habit.createdAt)) > date) return;

    const logs = getLogs(habit.id);
    const wasDone = (logs[dateKey] || 0) > 0;
    if (wasDone) delete logs[dateKey];
    else logs[dateKey] = 1;
    saveState();
    render();

    if (!wasDone) {
      burstConfetti(size.left + size.width / 2, size.top + size.height / 2);
      feedPet();
      const pending = pendingHabitsToday().length;
      const petName = state.pet.name || 'Mochi';
      if (pending === 0) toast('¡Día completo! ' + petName + ' está feliz 🍎');
      else toast('¡+1 snack para ' + petName + '! Quedan ' + pending + ' hábito' + (pending === 1 ? '' : 's') + ' hoy.');
    } else {
      toast('Registro desmarcado.');
    }
  }

  function fillPickers() {
    dom.emojiGrid.innerHTML = EMOJIS.map(function (emoji) {
      return '<button class="emoji-opt' + (emoji === modalEmoji ? ' is-selected' : '') + '" type="button" data-action="pick-emoji" data-value="' + emoji + '" aria-label="Icono ' + emoji + '" aria-pressed="' + (emoji === modalEmoji) + '">' + emoji + '</button>';
    }).join('');
    dom.colorGrid.innerHTML = COLORS.map(function (color) {
      return '<button class="color-opt' + (color === modalColor ? ' is-selected' : '') + '" type="button" data-action="pick-color" data-value="' + color + '" style="--c:' + color + '" aria-label="Color ' + color + '" aria-pressed="' + (color === modalColor) + '"></button>';
    }).join('');
  }

  function openModal(el) {
    el.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeModal(el) {
    el.hidden = true;
    if (dom.habitModal.hidden && dom.settingsModal.hidden) document.body.classList.remove('modal-open');
  }

  function openHabitModal(habit) {
    if (!habit && state.habits.length >= MAX_HABITS) {
      toast('Máximo 3 hábitos: menos es más para sostener la racha.');
      return;
    }
    editingId = habit ? habit.id : null;
    modalEmoji = habit ? habit.emoji : EMOJIS[0];
    modalColor = habit ? habit.color : COLORS[state.habits.length % COLORS.length];
    dom.habitModalTitle.textContent = habit ? 'Editar hábito' : 'Nuevo hábito';
    dom.habitName.value = habit ? habit.name : '';
    dom.deleteHabitBtn.hidden = !habit;
    const type = habit ? habit.type : 'daily';
    $$('input[name="type"]', dom.habitForm).forEach(function (radio) {
      radio.checked = radio.value === type;
    });
    dom.weeklyCount.value = habit && habit.type === 'weekly' ? String(habit.target) : '3';
    updateWeeklyField();
    fillPickers();
    openModal(dom.habitModal);
    window.setTimeout(function () { dom.habitName.focus(); }, 60);
  }

  function closeHabitModal() {
    closeModal(dom.habitModal);
    editingId = null;
  }

  function updateWeeklyField() {
    const checked = $('input[name="type"]:checked', dom.habitForm);
    dom.weeklyCountField.hidden = !checked || checked.value !== 'weekly';
  }

  function deleteHabit() {
    const habit = state.habits.find(function (h) { return h.id === editingId; });
    if (!habit) return;
    if (!window.confirm('¿Eliminar "' + habit.name + '"? Se perderá su historial.')) return;
    state.habits = state.habits.filter(function (h) { return h.id !== habit.id; });
    delete state.logs[habit.id];
    saveState();
    closeHabitModal();
    render();
    toast('Hábito eliminado.');
  }

  function openSettings() {
    dom.petNameInput.value = state.pet.name || 'Mochi';
    dom.remindersCheck.checked = !!state.settings.reminders && getNotificationState() === 'granted';
    dom.reminderTime.value = state.settings.reminderTime || '20:00';
    updatePermissionStatus();
    openModal(dom.settingsModal);
  }

  function closeSettings() {
    closeModal(dom.settingsModal);
  }

  function getNotificationState() {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    if (Notification.permission === 'granted') return 'granted';
    if (!window.isSecureContext) return 'insecure';
    if (location.protocol === 'file:') return 'file';
    return 'default';
  }

  function notificationFailureMessage() {
    const notificationState = getNotificationState();
    if (notificationState === 'unsupported') return 'Este navegador no soporta notificaciones web.';
    if (notificationState === 'insecure') return 'Abre la app en localhost o HTTPS para activar notificaciones.';
    if (notificationState === 'file') return 'Abre la app con localhost o HTTPS: con file:// el permiso de notificaciones no es fiable.';
    if (notificationState === 'denied') return 'Notificaciones bloqueadas. Desbloquéalas en los ajustes del navegador.';
    return 'No se concedió permiso para mostrar notificaciones.';
  }

  function updatePermissionStatus() {
    const notificationState = getNotificationState();
    let text = 'Permiso de notificaciones: no solicitado.';
    let tone = '';

    if (notificationState === 'unsupported') {
      text = 'Este navegador no soporta notificaciones web.';
      tone = 'is-warn';
    } else if (notificationState === 'insecure') {
      text = 'Abre la app en localhost o HTTPS para activar notificaciones.';
      tone = 'is-warn';
    } else if (notificationState === 'file') {
      text = 'Abre la app con localhost o HTTPS: con file:// el permiso no es fiable.';
      tone = 'is-warn';
    } else if (notificationState === 'denied') {
      text = 'Permiso bloqueado. Desbloquéalo en los ajustes del navegador.';
      tone = 'is-warn';
    } else if (notificationState === 'granted') {
      text = state.settings.reminders
        ? 'Permiso concedido · recordatorio diario a las ' + (state.settings.reminderTime || '20:00') + ' con la pestaña abierta.'
        : 'Permiso concedido. Activa el interruptor para recibir recordatorios.';
      tone = 'is-ok';
    } else {
      text = 'Permiso no solicitado. Guarda los ajustes o pulsa "Probar notificación" para pedirlo.';
    }

    dom.permissionStatus.textContent = text;
    dom.permissionStatus.classList.toggle('is-ok', tone === 'is-ok');
    dom.permissionStatus.classList.toggle('is-warn', tone === 'is-warn');
    dom.remindersCheck.disabled = notificationState === 'unsupported' || notificationState === 'insecure' || notificationState === 'file';
  }

  function requestNotifications() {
    const notificationState = getNotificationState();
    if (notificationState === 'granted') return Promise.resolve(true);
    if (notificationState !== 'default') return Promise.resolve(false);
    try {
      return Notification.requestPermission().then(function (permission) {
        return permission === 'granted';
      }).catch(function () { return false; });
    } catch (err) {
      return Promise.resolve(false);
    }
  }

  function showNotification(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    try {
      new Notification(title, { body: body, tag: 'habipet-reminder', lang: 'es' });
      return true;
    } catch (err) {
      return false;
    }
  }

  function enableRemindersFromSuggestion() {
    const notificationState = getNotificationState();
    if (notificationState === 'unsupported' || notificationState === 'denied' || notificationState === 'insecure' || notificationState === 'file') {
      openSettings();
      updatePermissionStatus();
      toast(notificationFailureMessage());
      return;
    }
    requestNotifications().then(function (granted) {
      if (!granted) {
        updatePermissionStatus();
        toast(notificationFailureMessage());
        return;
      }
      state.settings.reminders = true;
      saveState();
      render();
      updatePermissionStatus();
      toast('Recordatorios activos a las ' + state.settings.reminderTime + '.');
    });
  }

  function testNotification() {
    requestNotifications().then(function (granted) {
      updatePermissionStatus();
      if (!granted) {
        toast(notificationFailureMessage());
        return;
      }
      const shown = showNotification('HabiPet 🐾', 'Así se verán tus recordatorios. ¡A cuidar la racha!');
      toast(shown ? 'Notificación enviada. Si no la ves, revisa los permisos.' : 'El navegador no pudo mostrar la notificación.');
    });
  }

  function reminderTick() {
    if (!state.settings.reminders) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const now = new Date();
    const key = isoDate(now);
    if (state.settings.lastNotified === key) return;
    const current = pad(now.getHours()) + ':' + pad(now.getMinutes());
    if (current < (state.settings.reminderTime || '20:00')) return;
    const pending = pendingHabitsToday();
    if (!pending.length) return;
    const petName = state.pet.name || 'Mochi';
    const sent = showNotification(
      'Tu mascota tiene hambre 🐾',
      petName + ' espera ' + pending.length + ' hábito' + (pending.length === 1 ? '' : 's') + ': ' + pending.map(function (h) { return h.name; }).join(', ') + '. ¡Complétalos para subir la racha!'
    );
    if (sent) {
      state.settings.lastNotified = key;
      saveState();
    }
  }

  function setViewMode(mode) {
    if (mode === viewMode) return;
    viewMode = mode;
    if (mode === 'month') {
      viewWeekStart = startOfWeek(todayStart());
      viewMonthStart = startOfMonth(todayStart());
    }
    render();
  }

  function clearData() {
    if (!window.confirm('¿Borrar TODOS los hábitos, registros y ajustes? Esta acción no se puede deshacer.')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* ignore */ }
    state = emptyState();
    viewWeekStart = startOfWeek(new Date());
    viewMonthStart = startOfMonth(new Date());
    viewMode = 'week';
    closeSettings();
    closeHabitModal();
    saveState();
    render();
    toast('Datos borrados. Empiezas de cero 🌱');
  }

  function handleAction(action, el) {
    if (action === 'prev-week') {
      viewMode = 'week';
      viewWeekStart = addDays(viewWeekStart, -7);
      render();
    } else if (action === 'next-week') {
      viewMode = 'week';
      const current = startOfWeek(new Date());
      if (viewWeekStart < current) {
        viewWeekStart = addDays(viewWeekStart, 7);
        render();
      }
    } else if (action === 'this-week') {
      viewMode = 'week';
      viewWeekStart = startOfWeek(new Date());
      render();
    } else if (action === 'goto-week') {
      viewMode = 'week';
      viewWeekStart = startOfWeek(parseISO(el.dataset.date));
      render();
    } else if (action === 'set-view-week') {
      setViewMode('week');
    } else if (action === 'set-view-month') {
      setViewMode('month');
    } else if (action === 'prev-month') {
      viewMonthStart = addMonths(viewMonthStart, -1);
      render();
    } else if (action === 'next-month') {
      const current = startOfMonth(new Date());
      if (viewMonthStart < current) {
        viewMonthStart = addMonths(viewMonthStart, 1);
        render();
      }
    } else if (action === 'this-month') {
      viewMonthStart = startOfMonth(new Date());
      render();
    } else if (action === 'goto-month') {
      viewMonthStart = startOfMonth(parseISO(el.dataset.date));
      render();
    } else if (action === 'toggle-day') {
      toggleDay(el.dataset.id, el.dataset.date, el);
    } else if (action === 'add-habit') {
      openHabitModal(null);
    } else if (action === 'edit-habit') {
      const habit = state.habits.find(function (h) { return h.id === el.dataset.id; });
      if (habit) openHabitModal(habit);
    } else if (action === 'close-habit-modal') {
      closeHabitModal();
    } else if (action === 'delete-habit') {
      deleteHabit();
    } else if (action === 'open-settings') {
      openSettings();
    } else if (action === 'close-settings') {
      closeSettings();
    } else if (action === 'pick-emoji') {
      modalEmoji = el.dataset.value;
      $$('.emoji-opt', dom.emojiGrid).forEach(function (btn) {
        const selected = btn.dataset.value === modalEmoji;
        btn.classList.toggle('is-selected', selected);
        btn.setAttribute('aria-pressed', String(selected));
      });
    } else if (action === 'pick-color') {
      modalColor = el.dataset.value;
      $$('.color-opt', dom.colorGrid).forEach(function (btn) {
        const selected = btn.dataset.value === modalColor;
        btn.classList.toggle('is-selected', selected);
        btn.setAttribute('aria-pressed', String(selected));
      });
    } else if (action === 'enable-notifications') {
      enableRemindersFromSuggestion();
    } else if (action === 'test-notification') {
      testNotification();
    } else if (action === 'clear-data') {
      clearData();
    }
  }

  /* ---------- events & init ---------- */
  document.addEventListener('click', function (event) {
    if (event.target.classList && event.target.classList.contains('modal-backdrop')) {
      if (event.target === dom.habitModal) closeHabitModal();
      if (event.target === dom.settingsModal) closeSettings();
      return;
    }
    const trigger = event.target.closest('[data-action]');
    if (!trigger) return;
    if (trigger.tagName === 'A') event.preventDefault();
    handleAction(trigger.dataset.action, trigger);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (!dom.habitModal.hidden) closeHabitModal();
    if (!dom.settingsModal.hidden) closeSettings();
  });

  dom.habitForm.querySelectorAll('input[name="type"]').forEach(function (radio) {
    radio.addEventListener('change', updateWeeklyField);
  });

  dom.habitForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const name = dom.habitName.value.trim();
    if (!name) {
      dom.habitName.focus();
      toast('Ponle un nombre al hábito.');
      return;
    }
    const checked = $('input[name="type"]:checked', dom.habitForm);
    const type = checked ? checked.value : 'daily';
    const target = type === 'daily' ? 7 : Math.min(7, Math.max(1, parseInt(dom.weeklyCount.value, 10) || 3));

    if (editingId) {
      const habit = state.habits.find(function (h) { return h.id === editingId; });
      if (!habit) return;
      habit.name = name;
      habit.emoji = modalEmoji;
      habit.color = modalColor;
      habit.type = type;
      habit.target = target;
      saveState();
      closeHabitModal();
      render();
      toast('Hábito actualizado.');
      return;
    }

    if (state.habits.length >= MAX_HABITS) {
      toast('Máximo 3 hábitos: menos es más para sostener la racha.');
      return;
    }

    const habit = {
      id: uid(),
      name: name,
      emoji: modalEmoji,
      color: modalColor,
      type: type,
      target: target,
      createdAt: isoDate(todayStart())
    };
    state.habits.push(habit);
    state.logs[habit.id] = {};
    saveState();
    closeHabitModal();
    render();
    burstConfetti(window.innerWidth / 2, window.innerHeight * 0.42);
    toast('¡Hábito creado! ' + (state.pet.name || 'Mochi') + ' ya tiene hambre 🍎');
  });

  dom.settingsForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const name = dom.petNameInput.value.trim() || 'Mochi';
    const wantsReminders = dom.remindersCheck.checked;
    const time = dom.reminderTime.value || '20:00';
    const save = function (reminders) {
      state.pet.name = name;
      state.settings.reminders = reminders;
      state.settings.reminderTime = time;
      saveState();
    };

    if (!wantsReminders) {
      save(false);
      closeSettings();
      render();
      toast('Ajustes guardados.');
      return;
    }

    requestNotifications().then(function (granted) {
      if (!granted) {
        save(false);
        dom.remindersCheck.checked = false;
        updatePermissionStatus();
        render();
        toast(notificationFailureMessage());
        return;
      }
      save(true);
      closeSettings();
      render();
      toast('Ajustes guardados. Recordatorio a las ' + time + '.');
    });
  });

  window.addEventListener('storage', function (event) {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      state = normalizeState(JSON.parse(event.newValue));
      render();
    } catch (err) { /* ignore */ }
  });

  window.addEventListener('visibilitychange', function () {
    if (!document.hidden) reminderTick();
  });

  window.setInterval(function () {
    const key = isoDate(new Date());
    if (key === lastDayKey) return;
    const previousCurrent = startOfWeek(parseISO(lastDayKey));
    const wasViewingCurrent = sameDay(viewWeekStart, previousCurrent);
    lastDayKey = key;
    if (wasViewingCurrent) viewWeekStart = startOfWeek(new Date());
    render();
  }, 30000);

  window.setInterval(reminderTick, 30000);

  render();
  window.setTimeout(reminderTick, 1500);
})();
