import './firefly.css';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default class Firefly {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.paused = false;
    this.running = false;
    this.stopped = false;
    this.time = 0;
    this.last = 0;
    this.particles = [];
    this.dust = [];
    this.sprites = [];
    this.frame = this.frame.bind(this);
    this.onTap = this.onTap.bind(this);
    this.onResize = this.onResize.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene firefly';
    this.el.dataset.scene = 'firefly';
    this.el.setAttribute('aria-label', '第六幕，萤火成字：想想，我喜欢你。');
    this.el.innerHTML = `
      <div class="firefly__veil" aria-hidden="true"></div>
      <canvas class="firefly__canvas" aria-hidden="true"></canvas>
      <div class="firefly__fallback" aria-hidden="true"><span>想想，</span><span>我喜欢你。</span></div>
      <p class="firefly__caption">攒了很久的勇气，<span>刚好够拼成这句话。</span></p>
      <h2 class="sr-only">想想，我喜欢你。</h2>
    `;
    this.canvas = this.el.querySelector('.firefly__canvas');
    this.c = this.canvas.getContext('2d');
    this.caption = this.el.querySelector('.firefly__caption');
    if (!this.c) this.el.classList.add('no-canvas');
  }

  async start() {
    this.stopped = false;
    try {
      await document.fonts.load('400 100px "Smiley Sans"', '想想，我喜欢你。');
    } catch { /* Fallback face still renders. */ }
    if (this.stopped) return;
    this.el.addEventListener('pointerdown', this.onTap);
    window.addEventListener('resize', this.onResize, { passive: true });
    this.running = true;
    this.resize(true);
    if (this.ctx.reduced) {
      this.el.classList.add('is-calm');
      this.captionOpacity = 1;
      this.draw(6.2);
      return;
    }
    this.running = true;
    this.time = 0;
    this.last = performance.now();
    this.caption.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 1200, delay: 2650, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    this.raf = requestAnimationFrame(this.frame);
  }

  onResize() {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => this.resize(false), 180);
  }

  makeSprites() {
    const defs = [
      [255, 248, 198, 255, 204, 93, 255, 155, 54],
      [255, 238, 165, 248, 178, 75, 238, 134, 43],
      [255, 252, 226, 255, 223, 132, 255, 185, 88],
      [190, 255, 231, 99, 244, 200, 42, 211, 169],
    ];
    this.sprites = defs.map((d) => {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const x = cv.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${d[0]},${d[1]},${d[2]},1)`);
      g.addColorStop(0.14, `rgba(${d[3]},${d[4]},${d[5]},.98)`);
      g.addColorStop(0.34, `rgba(${d[6]},${d[7]},${d[8]},.56)`);
      g.addColorStop(0.68, `rgba(${d[6]},${d[7]},${d[8]},.13)`);
      g.addColorStop(1, `rgba(${d[6]},${d[7]},${d[8]},0)`);
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return cv;
    });
  }

  measure() {
    const r = this.el.getBoundingClientRect();
    this.w = r.width;
    this.h = r.height;
    this.dpr = Math.min(devicePixelRatio || 1, this.ctx.lowPower ? 1 : 2);
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
    this.c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  buildTargets() {
    const W = this.w;
    const H = this.h;
    const compact = W < 760;
    const off = document.createElement('canvas');
    off.width = Math.ceil(W);
    off.height = Math.ceil(H);
    const x = off.getContext('2d', { willReadFrequently: true });
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const lines = compact ? ['想想，', '我喜欢你。'] : ['想想，我喜欢你。'];
    const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), '');
    const maxWidth = W * (compact ? 0.865 : 0.845);
    let fontSize = 100;
    x.font = '400 100px "Smiley Sans", sans-serif';
    const measured = x.measureText(longest).width || 340;
    fontSize = clamp((maxWidth / measured) * 100, 30, 238);
    x.font = `400 ${fontSize}px "Smiley Sans", sans-serif`;
    const centerY = H * (compact ? 0.445 : 0.452);
    const lineGap = fontSize * (compact ? 1.075 : 1);
    lines.forEach((line, i) => {
      const y = centerY + (i - (lines.length - 1) / 2) * lineGap;
      x.fillText(line, W / 2 + fontSize * (compact ? 0.012 : 0.004), y);
    });
    this.fontSize = fontSize;
    const image = x.getImageData(0, 0, off.width, off.height).data;
    const targetCount = this.ctx.lowPower
      ? (W >= 800 ? 1900 : 1200)
      : (W >= 800 ? 3900 : 2500);
    // A jittered lattice gives even stroke coverage without clumps of random dots.
    const candidates = [];
    for (let y = 1; y < H; y += 1.75) {
      for (let xx = 1; xx < W; xx += 1.75) {
        const idx = (Math.floor(y) * off.width + Math.floor(xx)) * 4 + 3;
        if (image[idx] > 138) candidates.push([xx, y]);
      }
    }
    this.candidateCount = candidates.length;
    const rand = seeded(20261228 + Math.round(W) + Math.round(H));
    const picked = [];
    if (candidates.length <= targetCount) {
      picked.push(...candidates);
      while (picked.length < targetCount) {
        const p = candidates[Math.floor(rand() * candidates.length)];
        picked.push([p[0] + (rand() - 0.5) * 1.6, p[1] + (rand() - 0.5) * 1.6]);
      }
    } else {
      // Select an evenly spaced subset: shuffle in blocks, then take the target count.
      const step = candidates.length / targetCount;
      for (let i = 0; i < targetCount; i++) {
        const center = (i + 0.5) * step;
        const at = Math.min(candidates.length - 1, Math.max(0, Math.floor(center + (rand() - 0.5) * step * 1.5)));
        const p = candidates[at];
        picked.push([p[0] + (rand() - 0.5) * 1.45, p[1] + (rand() - 0.5) * 1.45]);
      }
    }
    // Shuffle the chosen target order so arrival is a spatial wave, not a straight scan.
    for (let i = picked.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }
    this.particleRand = rand;
    this.particles = picked.map(([tx, ty], i) => this.stampParticle(tx, ty, rand, i, picked.length));
    this.targetCount = this.particles.length;
    this.dust = Array.from({ length: this.ctx.lowPower ? 18 : compact ? 32 : 46 }, () => ({
      x: rand() * W,
      y: rand() * H * 0.9,
      vx: (rand() - 0.5) * 11,
      vy: -2 - rand() * 7,
      phase: rand() * 6.28,
      speed: 0.5 + rand() * 1.2,
      size: 3 + rand() * 5,
      sprite: rand() < 0.18 ? 3 : Math.floor(rand() * 3),
    }));
  }

  stampParticle(tx, ty, rand, i, total) {
    const W = this.w;
    const H = this.h;
    const angle = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 0.72 + 0.06;
    const sx = W * 0.5 + Math.cos(angle) * W * rad;
    const sy = H * 0.52 + Math.sin(angle) * H * rad * 0.92;
    const spriteRoll = rand();
    return {
      tx,
      ty,
      sx: clamp(sx, -20, W + 20),
      sy: clamp(sy, -20, H + 20),
      delay: 0.16 + (tx / W) * 0.72 + rand() * 0.22,
      dur: 1.62 + rand() * 0.48,
      curl: (rand() - 0.5) * 230,
      driftSpeed: 0.35 + rand() * 0.55,
      driftPhase: rand() * Math.PI * 2,
      driftAmp: 10 + rand() * 26,
      phase: rand() * Math.PI * 2,
      twinkle: 0.8 + rand() * 1.8,
      settle: 0.65 + rand() * 1.05,
      shimmer: 0.3 + rand() * 0.9,
      size: (rand() < 0.1 ? 14 + rand() * 8 : 8 + rand() * 6.5) * (W < 760 ? 0.9 : 1),
      sprite: spriteRoll < 0.07 ? 3 : spriteRoll < 0.36 ? 0 : spriteRoll < 0.72 ? 1 : 2,
    };
  }

  resetParticles() {
    if (!this.particles.length) return;
    const rand = seeded(Math.floor(Math.random() * 1e9));
    this.particles.forEach((p) => {
      const angle = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * 0.72 + 0.06;
      p.sx = clamp(this.w * 0.5 + Math.cos(angle) * this.w * rad, -20, this.w + 20);
      p.sy = clamp(this.h * 0.52 + Math.sin(angle) * this.h * rad * 0.92, -20, this.h + 20);
      p.delay = 0.08 + rand() * 0.3 + (p.tx / this.w) * 0.22;
      p.dur = 1.45 + rand() * 0.48;
      p.curl = (rand() - 0.5) * 190;
    });
  }

  resize(initial = false) {
    if (!this.c) return;
    this.makeSprites();
    this.measure();
    this.buildTargets();
    if (this.ctx.reduced) {
      this.draw(6.2);
    } else if (!initial) {
      this.time = 0;
    }
  }

  position(p, t) {
    if (t <= p.delay) {
      return {
        x: p.sx + Math.cos(t * p.driftSpeed + p.driftPhase) * p.driftAmp,
        y: p.sy + Math.sin(t * p.driftSpeed * 1.17 + p.driftPhase) * p.driftAmp * 0.72,
        a: 0.28 + 0.25 * (0.5 + 0.5 * Math.sin(t * p.twinkle + p.phase)),
        e: 0,
      };
    }
    const u = clamp((t - p.delay) / p.dur);
    const e = u >= 1 ? 1 : easeInOutCubic(u);
    if (u >= 1) {
      const fadeT = t - (p.delay + p.dur);
      const shimmer = clamp(fadeT / 0.9);
      return {
        x: p.tx + Math.sin(t * p.settle + p.phase) * p.shimmer,
        y: p.ty + Math.cos(t * p.settle * 0.83 + p.phase * 1.4) * p.shimmer * 0.9,
        a: lerp(0.78, 0.68 + 0.32 * (0.5 + 0.5 * Math.sin(t * p.twinkle * 1.22 + p.phase)), shimmer),
        e: 1,
      };
    }
    const swing = Math.sin(e * Math.PI);
    const dx = p.tx - p.sx;
    const dy = p.ty - p.sy;
    const len = Math.hypot(dx, dy) || 1;
    const curl = p.curl * swing;
    const wobble = Math.sin(e * Math.PI * 2 + p.phase) * p.driftAmp * 0.32 * swing;
    const nx = -dy / len;
    const ny = dx / len;
    return {
      x: lerp(p.sx, p.tx, e) + nx * curl + wobble * -ny,
      y: lerp(p.sy, p.ty, e) + ny * curl + wobble * nx,
      a: lerp(0.38, 0.96, clamp(e * 1.5)) * (0.78 + 0.22 * Math.sin(t * p.twinkle + p.phase)),
      e,
    };
  }

  draw(t) {
    const c = this.c;
    if (!c || !this.particles.length) return;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    c.globalCompositeOperation = 'lighter';
    for (const d of this.dust) {
      const x = ((d.x + t * d.vx) % (this.w + 30) + (this.w + 30)) % (this.w + 30) - 15;
      const y = ((d.y + t * d.vy) % (this.h + 30) + (this.h + 30)) % (this.h + 30) - 15;
      const a = 0.16 + 0.16 * (0.5 + 0.5 * Math.sin(t * d.speed + d.phase));
      c.globalAlpha = a;
      const s = d.size * 2.2;
      c.drawImage(this.sprites[d.sprite], x - s / 2, y - s / 2, s, s);
    }
    for (const p of this.particles) {
      const pos = this.position(p, t);
      const grow = lerp(0.48, 1, clamp(pos.e * 1.15 + (pos.e === 0 ? 0.22 : 0)));
      const size = p.size * (pos.e >= 1 ? 1 : grow) * (1 + 0.08 * Math.sin(t * 1.3 + p.phase));
      c.globalAlpha = clamp(pos.a);
      c.drawImage(this.sprites[p.sprite], pos.x - size / 2, pos.y - size / 2, size, size);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  onTap() {
    if (!this.ctx.touch || this.ctx.reduced || this.ctx.paused || this.time < 1.4) return;
    this.resetParticles();
    this.time = 0;
    this.last = performance.now();
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(56, Math.max(0, now - this.last));
    this.last = now;
    if (!this.paused) {
      this.time += dt / 1000;
      this.draw(this.time);
    }
    this.raf = requestAnimationFrame(this.frame);
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; this.last = performance.now(); }
  stop() {
    this.stopped = true;
    this.running = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.resizeTimer);
    this.el.removeEventListener('pointerdown', this.onTap);
    window.removeEventListener('resize', this.onResize);
  }
}
