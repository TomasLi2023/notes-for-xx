import './styles/base.css';
import './styles/chrome.css';
import { SCENES, CUTS } from './scenes/manifest.js';

const modules = import.meta.glob('./scenes/*.js');
const params = new URLSearchParams(location.search);

const $ = (id) => document.getElementById(id);
const app = $('app');
const stage = $('stage');
const wipe = $('wipe');
const rail = $('rail');
const pauseBtn = $('pause');
const prevBtn = $('prev');
const nextBtn = $('next');
const hintEl = $('hint');
const countEl = $('chapter-count');
const nameEl = $('chapter-name');
const announcer = $('announcer');
const themeMeta = document.querySelector('meta[name="theme-color"]');

const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const nav = navigator;
const saveData = nav.connection?.saveData === true;
const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
const fewCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
const autoQuality = saveData || lowMemory || fewCores ? 'low' : 'high';
const qualityParam = params.get('quality');
const quality = qualityParam === 'low' || qualityParam === 'high' ? qualityParam : autoQuality;
const cutName = params.get('cut') === 'slow' ? 'slow' : 'rich';
const touchEnabled = params.get('touch') !== 'off';
const forcedCalm = params.get('motion') === 'calm';
const debugEnabled = params.has('qa');

const missing = new Set();
const activeMeta = SCENES.filter((s) => modules[`./scenes/${s.id}.js`]);
const byId = new Map(activeMeta.map((s) => [s.id, s]));
const cut = CUTS[cutName].map((id) => byId.get(id)).filter(Boolean);
if (!cut.length) throw new Error('No scene modules found.');

const state = {
  index: 0,
  elapsed: 0,
  paused: false,
  hidden: document.hidden,
  transitioning: false,
  reduced: forcedCalm || reducedQuery.matches,
  quality,
  touch: touchEnabled,
  cutName,
  startedAt: performance.now(),
  hintShown: false,
  scenesSeen: [],
};

const ctx = {
  get reduced() { return state.reduced; },
  get quality() { return state.quality; },
  get lowPower() { return state.quality === 'low'; },
  get touch() { return state.touch; },
  get paused() { return state.paused || state.hidden || state.transitioning; },
  get cut() { return state.cutName; },
  record(name, value) { if (debugEnabled || true) (ctx.metrics ||= {})[name] = value; },
  metrics: {},
};

let active = null;
let activeMetaNow = null;
let pausedAnimations = [];
let lastTs = performance.now();
let hintTimer = 0;

for (const meta of activeMeta) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'rail__btn';
  btn.dataset.scene = meta.id;
  btn.setAttribute('aria-label', `第 ${SCENES.indexOf(meta) + 1} 幕：${meta.label}`);
  const fill = document.createElement('span');
  fill.className = 'rail__fill';
  btn.append(fill);
  btn.addEventListener('click', () => goTo(meta.id, { reason: 'rail' }));
  rail.append(btn);
}

function effectiveDuration() {
  const pace = state.cutName === 'slow' ? 1.12 : 1;
  const calm = state.reduced ? 1.1 : 1;
  return (activeMetaNow?.duration ?? 6000) * pace * calm;
}

function labelFor(meta) {
  return `第 ${cut.indexOf(meta) + 1} 幕，共 ${cut.length} 幕：${meta.label}`;
}

function updateChrome(meta) {
  app.dataset.scene = meta.id;
  app.style.setProperty('--ui-fg', meta.fg || '#171512');
  app.style.setProperty('--scene-bg', meta.bg || '#FFE94A');
  document.documentElement.style.background = meta.bg || '#FFE94A';
  document.body.style.background = meta.bg || '#FFE94A';
  if (themeMeta) themeMeta.content = meta.bg || '#FFE94A';
  countEl.textContent = `${String(state.index + 1).padStart(2, '0')} / ${String(cut.length).padStart(2, '0')}`;
  nameEl.textContent = meta.label;
  for (const btn of rail.children) {
    const idx = cut.findIndex((m) => m.id === btn.dataset.scene);
    btn.classList.toggle('is-active', idx === state.index);
    btn.classList.toggle('is-done', idx < state.index);
    if (idx === state.index) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
    if (idx === state.index) btn.querySelector('.rail__fill').style.transform = 'scaleX(0)';
  }
  hintEl.classList.remove('is-visible');
  hintEl.textContent = meta.hint || '';
  state.hintShown = false;
}

function updatePauseUI() {
  app.classList.toggle('is-paused', state.paused);
  pauseBtn.setAttribute('aria-pressed', String(state.paused));
  pauseBtn.setAttribute('aria-label', state.paused ? '继续自动播放' : '暂停自动播放');
  pauseBtn.title = state.paused ? '继续（空格）' : '暂停（空格）';
}

function freeze() {
  if (state.paused) return;
  state.paused = true;
  pausedAnimations = stage.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
  for (const anim of pausedAnimations) anim.pause();
  active?.pause?.();
  updatePauseUI();
}

function unfreeze(resetClock = true) {
  if (!state.paused && !state.hidden) return;
  state.paused = false;
  if (resetClock) lastTs = performance.now();
  for (const anim of pausedAnimations) {
    if (anim.playState === 'paused') anim.play();
  }
  pausedAnimations = [];
  if (!state.hidden) active?.resume?.();
  updatePauseUI();
}

function togglePause(force) {
  const wantPaused = typeof force === 'boolean' ? force : !state.paused;
  if (wantPaused) freeze();
  else unfreeze();
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function circleCover(x, y) {
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  return `circle(${Math.ceil(r)}px at ${x}px ${y}px)`;
}

async function mountScene(meta) {
  const loader = modules[`./scenes/${meta.id}.js`];
  if (!loader) throw new Error(`Missing scene module: ${meta.id}`);
  const mod = await loader();
  const SceneClass = mod.default;
  const instance = new SceneClass(stage, ctx);
  stage.append(instance.el);
  active = instance;
  activeMetaNow = meta;
  updateChrome(meta);
  if (!state.scenesSeen.includes(meta.id)) state.scenesSeen.push(meta.id);
  await instance.start?.();
  if (state.paused) instance.pause?.();
}

async function goTo(target, opts = {}) {
  if (state.transitioning) return false;
  let nextIndex;
  if (typeof target === 'number') nextIndex = target;
  else if (target === 'next') nextIndex = (state.index + 1) % cut.length;
  else if (target === 'prev') nextIndex = (state.index - 1 + cut.length) % cut.length;
  else nextIndex = cut.findIndex((m) => m.id === target);
  if (nextIndex < 0) nextIndex = 0;
  if (opts.initial) {
    state.index = nextIndex;
    state.elapsed = 0;
    await mountScene(cut[nextIndex]);
    return true;
  }
  if (nextIndex === state.index && !opts.restart) return false;
  if (state.paused) unfreeze(false);
  state.transitioning = true;
  state.elapsed = 0;
  const nextMeta = cut[nextIndex];
  const oldMeta = activeMetaNow || nextMeta;
  for (const oldAnim of wipe.getAnimations()) oldAnim.cancel();
  wipe.style.clipPath = 'none';
  wipe.style.opacity = '1';
  wipe.style.background = nextMeta.bg || '#FFE94A';
  const reducedNow = state.reduced;
  const [ox, oy] = oldMeta.origin || [0.78, 0.62];
  const x = Math.round(ox * innerWidth);
  const y = Math.round(oy * innerHeight);
  let expansion;
  try {
    if (reducedNow) {
      wipe.style.clipPath = 'none';
      expansion = wipe.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
    } else {
      expansion = wipe.animate(
        [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: circleCover(x, y) }],
        { duration: 560, easing: 'cubic-bezier(.77, 0, .18, 1)', fill: 'forwards' }
      );
    }
    await expansion.finished.catch(() => {});
  } catch {
    /* Animation cancelled: continue to switch at once. */
  }
  hintTimer && clearTimeout(hintTimer);
  hintEl.classList.remove('is-visible');
  try {
    active?.stop?.();
    active?.el?.remove();
    active = null;
    state.index = nextIndex;
    await mountScene(nextMeta);
    if (opts.reason === 'manual' || opts.reason === 'rail') {
      announcer.textContent = `${cut.indexOf(nextMeta) + 1} / ${cut.length}，${nextMeta.label}。`;
    }
  } finally {
    wipe.style.clipPath = 'none';
    let out;
    if (reducedNow) {
      out = wipe.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
    } else {
      out = wipe.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 460, delay: 60, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    }
    await out.finished.catch(() => {});
    for (const oldAnim of wipe.getAnimations()) oldAnim.cancel();
    wipe.style.opacity = '0';
    state.transitioning = false;
    state.elapsed = 0;
    lastTs = performance.now();
  }
  return true;
}

function tick(ts) {
  const dt = Math.max(0, Math.min(ts - lastTs, 1000));
  lastTs = ts;
  if (!state.paused && !state.hidden && !state.transitioning && activeMetaNow) {
    state.elapsed += dt;
    const duration = effectiveDuration();
    const p = Math.min(1, state.elapsed / duration);
    const fill = rail.querySelector('.rail__btn.is-active .rail__fill');
    if (fill) fill.style.transform = `scaleX(${p.toFixed(4)})`;
    const showHint = Boolean(activeMetaNow.hint) && !state.reduced && state.touch && state.elapsed > 1150 && state.elapsed < duration - 800;
    if (showHint !== state.hintShown) {
      state.hintShown = showHint;
      hintEl.classList.toggle('is-visible', showHint);
    }
    if (state.elapsed >= duration) {
      goTo('next', { reason: 'auto' }).catch((err) => console.error('[letter] advance failed', err));
    }
  }
  requestAnimationFrame(tick);
}

pauseBtn.addEventListener('click', () => togglePause());
prevBtn.addEventListener('click', () => goTo('prev', { reason: 'manual' }));
nextBtn.addEventListener('click', () => goTo('next', { reason: 'manual' }));

document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const onButton = e.target instanceof HTMLButtonElement;
  if (e.code === 'Space' && !onButton) {
    e.preventDefault();
    togglePause();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    goTo('next', { reason: 'manual' });
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    goTo('prev', { reason: 'manual' });
  } else if (e.key === 'Home') {
    e.preventDefault();
    goTo(0, { reason: 'manual' });
  } else if (e.key === 'End') {
    e.preventDefault();
    goTo(cut.length - 1, { reason: 'manual' });
  }
});

document.addEventListener('visibilitychange', () => {
  state.hidden = document.hidden;
  if (state.hidden) {
    if (!state.paused) {
      state.hidden = false;
      freeze();
      state.hidden = true;
      state.hiddenPause = true;
    } else {
      active?.pause?.();
    }
  } else {
    state.hidden = false;
    lastTs = performance.now();
    if (state.hiddenPause) {
      state.hiddenPause = false;
      if (!state.paused) unfreeze();
      else active?.pause?.();
    } else if (!state.paused) {
      active?.resume?.();
    }
  }
});

reducedQuery.addEventListener?.('change', (e) => {
  if (forcedCalm) return;
  state.reduced = e.matches;
  if (!state.transitioning) goTo(state.index, { restart: true, reason: 'motion' });
});

const sceneParam = params.get('scene');
let initialIndex = 0;
if (sceneParam) {
  const found = cut.findIndex((m) => m.id === sceneParam);
  const num = Number(sceneParam);
  if (found >= 0) initialIndex = found;
  else if (Number.isInteger(num) && num >= 1 && num <= cut.length) initialIndex = num - 1;
}
if (state.reduced) app.classList.add('is-calm');
reducedQuery.addEventListener?.('change', (e) => app.classList.toggle('is-calm', state.reduced));
state.paused = state.hidden;
updatePauseUI();

async function bootstrap() {
  await document.fonts.ready.catch(() => {});
  try {
    await goTo(initialIndex, { initial: true });
    app.dataset.phase = 'ready';
    ctx.record('readyAt', Math.round(performance.now()));
    if (debugEnabled) {
      window.__letter = {
        state: () => ({ index: state.index, scene: activeMetaNow?.id, paused: state.paused, hidden: state.hidden, transitioning: state.transitioning, elapsed: Math.round(state.elapsed), duration: effectiveDuration(), quality: state.quality, reduced: state.reduced, cut: state.cutName, scenesSeen: [...state.scenesSeen], metrics: { ...ctx.metrics } }),
        goTo: (t, opts = {}) => goTo(t, opts),
        pause: () => togglePause(true),
        resume: () => togglePause(false),
        scene: () => active,
        metrics: (next) => { if (next) Object.assign(ctx.metrics, next); return { ...ctx.metrics }; },
      };
    }
  } catch (err) {
    console.error('[letter] failed to start', err);
    app.dataset.phase = 'error';
  }
  requestAnimationFrame(tick);
}
bootstrap();
