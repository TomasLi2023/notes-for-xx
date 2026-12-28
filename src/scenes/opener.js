import './opener.css';

const CHARS_1 = ['想', '想', '，'];
const CHARS_2 = ['我', '喜', '欢', '你', '。'];

function span(ch, cls = '') {
  const s = document.createElement('span');
  s.className = `opener__ch ${cls}`.trim();
  s.textContent = ch;
  s.setAttribute('aria-hidden', 'true');
  return s;
}

export default class Opener {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.paused = false;
    this.raf = 0;
    this.particles = [];
    this.last = 0;
    this.running = false;
    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.frame = this.frame.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene opener';
    this.el.dataset.scene = 'opener';
    this.el.setAttribute('aria-label', '第一幕，先打个直球：想想，我喜欢你。');
    this.el.innerHTML = `
      <div class="opener__sun" aria-hidden="true"></div>
      <div class="opener__noise" aria-hidden="true"></div>
      <canvas class="opener__fx" aria-hidden="true"></canvas>
      <div class="opener__layout">
        <p class="opener__pre"><span class="opener__asterisk" aria-hidden="true">✳</span> 有件事，想跟你说很久了</p>
        <h1 class="opener__title" aria-label="想想，我喜欢你。">
          <span class="opener__line opener__line--a"></span>
          <span class="opener__line opener__line--b"></span>
        </h1>
        <div class="opener__foot">
          <span class="opener__tag">好朋友限定</span>
          <p class="opener__sign">—— 一个好朋友的真心话<br><span>（不是群发）</span></p>
        </div>
      </div>
      <div class="opener__stamp" aria-hidden="true"><span>认真</span><span>发言</span></div>
    `;
    this.lines = [this.el.querySelector('.opener__line--a'), this.el.querySelector('.opener__line--b')];
    this.chars = [];
    CHARS_1.forEach((ch, i) => {
      const s = span(ch, ch === '，' ? 'is-punct is-comma' : '');
      this.lines[0].append(s);
      this.chars.push({ el: s, line: 0, i });
    });
    CHARS_2.forEach((ch, i) => {
      const s = span(ch, ch === '。' ? 'is-punct is-stop' : '');
      this.lines[1].append(s);
      this.chars.push({ el: s, line: 1, i });
    });
    this.canvas = this.el.querySelector('.opener__fx');
    this.c = this.canvas.getContext('2d');
    this.pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  }

  async start() {
    this.el.classList.add('is-live');
    this.resize();
    this.el.addEventListener('pointerdown', this.onDown);
    this.el.addEventListener('pointermove', this.onMove, { passive: true });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.el);
    if (this.ctx.reduced) {
      this.chars.forEach(({ el }) => {
        el.style.transform = 'none';
        el.style.opacity = '1';
      });
      this.el.classList.add('is-calm');
      return;
    }
    const easeOut = 'cubic-bezier(.16,1,.3,1)';
    const spring = 'cubic-bezier(.34,1.56,.64,1)';
    this.chars.forEach(({ el, line, i }) => {
      if (el.classList.contains('is-punct')) {
        const delay = line === 0 ? 640 : 1130;
        el.animate(
          [
            { transform: 'translateY(26px) scale(.2) rotate(-18deg)', opacity: 0 },
            { transform: 'translateY(-8px) scale(1.1) rotate(3deg)', opacity: 1, offset: 0.68 },
            { transform: 'translateY(0) scale(1) rotate(0deg)', opacity: 1 },
          ],
          { duration: 780, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }
        );
      } else {
        const delay = 70 + line * 240 + i * 82;
        el.animate(
          [
            { transform: 'translateY(112%) skewY(6deg)', opacity: 0 },
            { opacity: 1, offset: 0.25 },
            { transform: 'translateY(-3%) skewY(-1.2deg)', offset: 0.72 },
            { transform: 'translateY(0) skewY(0deg)', opacity: 1 },
          ],
          { duration: 1040, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }
        );
      }
    });
    this.el.querySelector('.opener__pre').animate(
      [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 700, delay: 180, easing: easeOut, fill: 'both' }
    );
    this.el.querySelector('.opener__foot').animate(
      [{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 820, delay: 1420, easing: easeOut, fill: 'both' }
    );
    this.el.querySelector('.opener__stamp').animate(
      [
        { transform: 'rotate(8deg) scale(1.5)', opacity: 0 },
        { transform: 'rotate(8deg) scale(.94)', opacity: 0.92, offset: 0.72 },
        { transform: 'rotate(8deg) scale(1)', opacity: 1 },
      ],
      { duration: 540, delay: 1640, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
    );
    this.running = true;
    this.last = performance.now();
    this.idleAnimations();
    this.raf = requestAnimationFrame(this.frame);
    void spring;
  }

  idleAnimations() {
    const sun = this.el.querySelector('.opener__sun');
    sun.animate(
      [{ transform: 'translate(50%, -50%) scale(1)' }, { transform: 'translate(50%, -50%) scale(1.045)' }, { transform: 'translate(50%, -50%) scale(1)' }],
      { duration: 5200, iterations: Infinity, easing: 'ease-in-out' }
    );
    for (const mark of this.el.querySelectorAll('.opener__line .is-stop, .opener__line .is-comma')) {
      mark.animate(
        [{ transform: 'scale(1) rotate(0)' }, { transform: 'scale(1.09) rotate(4deg)' }, { transform: 'scale(1) rotate(0)' }],
        { duration: 2800, iterations: Infinity, easing: 'ease-in-out', delay: 2000 }
      );
    }
  }

  resize() {
    const r = this.el.getBoundingClientRect();
    this.w = r.width;
    this.h = r.height;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
    this.c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  onMove(e) {
    if (!this.ctx.touch) return;
    const r = this.el.getBoundingClientRect();
    this.pointer.tx = (e.clientX - r.left) / r.width;
    this.pointer.ty = (e.clientY - r.top) / r.height;
  }

  onDown(e) {
    if (!this.ctx.touch || this.ctx.reduced || this.ctx.paused) return;
    const r = this.el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const colors = ['#FF5738', '#2451FF', '#171512', '#FFF9ED', '#FF8FB3'];
    const count = this.ctx.lowPower ? 16 : 30;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const power = 2.4 + Math.random() * 8.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * power,
        vy: Math.sin(a) * power - 3.2,
        g: 0.23 + Math.random() * 0.15,
        life: 1,
        decay: 0.014 + Math.random() * 0.016,
        r: 2 + Math.random() * 5.5,
        color: colors[i % colors.length],
        spin: (Math.random() - 0.5) * 0.25,
        rot: Math.random() * Math.PI,
        shape: i % 4,
      });
    }
    this.pointer.tx = x / r.width;
    this.pointer.ty = y / r.height;
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
    this.last = performance.now();
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(40, now - this.last);
    this.last = now;
    if (!this.paused && !this.ctx.reduced) this.draw(dt);
    this.raf = requestAnimationFrame(this.frame);
  }

  draw(dt) {
    const c = this.c;
    c.clearRect(0, 0, this.w, this.h);
    const speed = dt / 16.667;
    const p = this.pointer;
    p.x += (p.tx - p.x) * 0.055 * speed;
    p.y += (p.ty - p.y) * 0.055 * speed;
    const dx = (p.x - 0.5) * 2;
    const dy = (p.y - 0.5) * 2;
    this.lines[0].style.translate = `${-dx * 5}px ${-dy * 3}px`;
    this.lines[1].style.translate = `${dx * 6}px ${dy * 3}px`;
    const sun = this.el.querySelector('.opener__sun');
    if (sun) sun.style.setProperty('--par-x', `${p.x * 100}%`);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.x += q.vx * speed;
      q.y += q.vy * speed;
      q.vy += q.g * speed;
      q.vx *= Math.pow(0.982, speed);
      q.life -= q.decay * speed;
      q.rot += q.spin * speed;
      if (q.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      c.save();
      c.globalAlpha = Math.min(1, q.life * 1.5);
      c.translate(q.x, q.y);
      c.rotate(q.rot);
      c.fillStyle = q.color;
      if (q.shape === 0) {
        c.beginPath();
        c.arc(0, 0, q.r, 0, Math.PI * 2);
        c.fill();
      } else if (q.shape === 1) {
        c.fillRect(-q.r * 1.2, -q.r * 0.34, q.r * 2.4, q.r * 0.68);
      } else if (q.shape === 2) {
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          const rr = k % 2 ? q.r * 0.45 : q.r * 1.4;
          const aa = (k / 8) * Math.PI * 2;
          c.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        }
        c.closePath();
        c.fill();
      } else {
        c.lineWidth = Math.max(1.5, q.r * 0.5);
        c.strokeStyle = q.color;
        c.beginPath();
        c.arc(0, 0, q.r * 0.9, 0.25, Math.PI * 1.35);
        c.stroke();
      }
      c.restore();
    }
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.el.removeEventListener('pointerdown', this.onDown);
    this.el.removeEventListener('pointermove', this.onMove);
    this.ro?.disconnect();
  }
}
