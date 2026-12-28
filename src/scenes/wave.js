import './wave.css';

const GLYPHS = [
  { ch: '想', bg: '#FF6B4D', fg: '#171421' },
  { ch: '想', bg: '#FFD447', fg: '#171421' },
  { ch: '，', bg: '#C7B3FF', fg: '#171421' },
  { ch: '我', bg: '#7BE3B5', fg: '#171421' },
  { ch: '喜', bg: '#77D2FA', fg: '#171421' },
  { ch: '欢', bg: '#3157F5', fg: '#FFF7E8' },
  { ch: '你', bg: '#FFA0BC', fg: '#171421' },
  { ch: '。', bg: '#FFF1C9', fg: '#FF5738' },
];

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutBack = (x) => {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export default class Wave {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.paused = false;
    this.time = 0;
    this.last = 0;
    this.running = false;
    this.impulses = [];
    this.pointer = { x: 0, y: 0, active: false, hold: 0 };
    this.frame = this.frame.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onDown = this.onDown.bind(this);
    this.onUp = this.onUp.bind(this);
    this.onLeave = this.onLeave.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene wave';
    this.el.dataset.scene = 'wave';
    this.el.setAttribute('aria-label', '第四幕，彩虹人浪：想想，我喜欢你。');
    const grid = document.createElement('div');
    grid.className = 'wave__grid';
    grid.setAttribute('aria-hidden', 'true');
    this.tiles = GLYPHS.map((g, i) => {
      const tile = document.createElement('div');
      tile.className = 'wave__tile';
      tile.style.setProperty('--tile-bg', g.bg);
      tile.style.setProperty('--tile-fg', g.fg);
      tile.style.setProperty('--i', i);
      const glyph = document.createElement('span');
      glyph.className = 'wave__glyph';
      glyph.textContent = g.ch;
      if (g.ch === '，' || g.ch === '。') glyph.classList.add('wave__glyph--punct');
      tile.append(glyph);
      const edge = document.createElement('span');
      edge.className = 'wave__edge';
      edge.textContent = String(i + 1).padStart(2, '0');
      tile.append(edge);
      grid.append(tile);
      return { tile, glyph };
    });
    this.el.append(grid);
    const sr = document.createElement('h2');
    sr.className = 'sr-only';
    sr.textContent = '想想，我喜欢你。';
    this.el.append(sr);
  }

  start() {
    this.measure();
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(this.el);
    if (this.ctx.touch) {
      this.el.addEventListener('pointermove', this.onMove, { passive: true });
      this.el.addEventListener('pointerdown', this.onDown, { passive: true });
      this.el.addEventListener('pointerup', this.onUp, { passive: true });
      this.el.addEventListener('pointercancel', this.onUp, { passive: true });
      this.el.addEventListener('pointerleave', this.onLeave, { passive: true });
    }
    if (this.ctx.reduced) {
      this.el.classList.add('is-calm');
      this.tiles.forEach(({ glyph }) => { glyph.style.transform = 'translate3d(0,0,0)'; });
      return;
    }
    this.running = true;
    this.last = performance.now();
    this.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'both' });
    requestAnimationFrame(() => this.el.getAnimations().forEach((a) => { if (a.effect?.getTiming().iterations !== Infinity) { /* entrance runs once */ } }));
    this.render(0);
    this.raf = requestAnimationFrame(this.frame);
  }

  measure() {
    const rect = this.el.getBoundingClientRect();
    this.w = rect.width;
    this.h = rect.height;
    this.centers = this.tiles.map(({ tile }) => {
      const r = tile.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    });
    this.amp = Math.max(12, Math.min(25, this.h * 0.024));
  }

  onMove(e) {
    if (!this.ctx.touch || this.paused) return;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    this.pointer.active = true;
    if (e.pointerType === 'touch' && e.buttons) this.pointer.hold = 0.6;
  }

  onDown(e) {
    if (!this.ctx.touch || this.ctx.reduced || this.ctx.paused) return;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    this.pointer.active = true;
    let nearest = 0;
    let best = Infinity;
    this.centers.forEach((c, i) => {
      const d = Math.abs(c.x - e.clientX) + Math.abs(c.y - e.clientY) * 0.28;
      if (d < best) { best = d; nearest = i; }
    });
    this.impulses.push({ start: this.time, tile: nearest });
    if (this.impulses.length > 4) this.impulses.shift();
  }

  onUp() {
    this.pointer.active = false;
    this.pointer.hold = 0;
  }

  onLeave() {
    this.pointer.active = false;
  }

  render(t) {
    const amp = this.amp;
    const pointer = this.pointer;
    const activePointer = pointer.active && this.ctx.touch && !this.paused;
    for (let i = 0; i < this.tiles.length; i++) {
      const { glyph } = this.tiles[i];
      const p = clamp((t - i * 66) / 680);
      const eased = easeOutBack(p);
      const c = this.centers[i];
      const startY = (1 - eased) * (c.h * 1.04);
      const env = smooth(580, 1550, t);
      const phase = t * 0.00275 - i * 0.72;
      let lift = Math.sin(phase) * amp * env;
      let rot = Math.cos(phase * 0.86) * 1.2 * env;
      // Pointer lifts nearby glyphs like a hand brushing a stadium crowd.
      let glow = 0;
      if (activePointer) {
        const dx = Math.abs(pointer.x - c.x) / Math.max(60, c.w * 1.08);
        const dy = Math.abs(pointer.y - c.y) / Math.max(120, c.h * 0.9);
        const near = Math.exp(-(dx * dx + dy * dy) * 1.4);
        lift -= near * amp * 1.9;
        rot += near * Math.sin((pointer.x - c.x) / Math.max(1, c.w)) * 4.2;
        glow = near;
      }
      for (const imp of this.impulses) {
        const age = (t - imp.start) / 1000;
        const dist = Math.abs(i - imp.tile);
        const arrive = age - dist * 0.075;
        if (arrive > 0 && arrive < 1.05) {
          const bump = Math.sin((arrive / 1.05) * Math.PI);
          lift -= bump * amp * 2.65 * Math.max(0.32, 1 - dist * 0.065);
          rot += bump * (i % 2 ? 1 : -1) * (3.2 - dist * 0.15) * Math.max(0.25, 1 - dist * 0.08);
        }
      }
      const opacity = p <= 0 ? 0 : clamp(p * 5);
      glyph.style.opacity = opacity.toFixed(3);
      glyph.style.transform = `translate3d(0, ${(startY + lift).toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${(1 + glow * 0.035).toFixed(3)})`;
    }
    this.impulses = this.impulses.filter((imp) => t - imp.start < 2300);
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(56, Math.max(0, now - this.last));
    this.last = now;
    if (!this.paused && !this.ctx.reduced) {
      this.time += dt;
      this.render(this.time);
    }
    this.raf = requestAnimationFrame(this.frame);
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; this.last = performance.now(); }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.el.removeEventListener('pointermove', this.onMove);
    this.el.removeEventListener('pointerdown', this.onDown);
    this.el.removeEventListener('pointerup', this.onUp);
    this.el.removeEventListener('pointercancel', this.onUp);
    this.el.removeEventListener('pointerleave', this.onLeave);
  }
}
