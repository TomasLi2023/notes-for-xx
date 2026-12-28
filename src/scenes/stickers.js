import './stickers.css';

const STICKS = [
  { ch: '想', line: 0, color: '#F24A2E', rot: -6, y: 0.055, fx: -0.68, fy: -0.5, r0: -105 },
  { ch: '想', line: 0, color: '#2451F3', rot: 4.5, y: -0.018, fx: 0.46, fy: -0.8, r0: 82 },
  { ch: '，', line: 0, color: '#171512', rot: -2, y: 0.045, fx: 0.16, fy: -0.72, r0: 25 },
  { ch: '我', line: 1, color: '#6636E8', rot: -4.5, y: -0.026, fx: -0.85, fy: 0.25, r0: -64 },
  { ch: '喜', line: 1, color: '#E63878', rot: 4, y: 0.018, fx: -0.12, fy: 0.9, r0: 70 },
  { ch: '欢', line: 1, color: '#008D74', rot: -3.5, y: 0.04, fx: 0.34, fy: 0.82, r0: 110 },
  { ch: '你', line: 1, color: '#F06A18', rot: 5.5, y: -0.02, fx: 0.74, fy: 0.46, r0: 62 },
  { ch: '。', line: 1, color: '#F24A2E', rot: 8, y: 0.06, fx: 0.92, fy: -0.2, r0: 130 },
];

export default class Stickers {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.running = false;
    this.onDown = this.onDown.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene stickers';
    this.el.dataset.scene = 'stickers';
    this.el.setAttribute('aria-label', '第五幕，真心话贴纸：想想，我喜欢你。');
    this.el.innerHTML = `
      <div class="stickers__bloom stickers__bloom--a" aria-hidden="true"></div>
      <div class="stickers__bloom stickers__bloom--b" aria-hidden="true"></div>
      <div class="stickers__dots" aria-hidden="true"></div>
      <div class="stickers__spark stickers__spark--a" aria-hidden="true">
        <svg viewBox="0 0 100 100"><path d="M50 4c4 24 18 40 46 46-28 6-42 22-46 46C46 72 32 56 4 50 32 44 46 28 50 4Z" fill="#FFD447" stroke="#FFF9EF" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/></svg>
      </div>
      <div class="stickers__spark stickers__spark--b" aria-hidden="true">
        <svg viewBox="0 0 100 100"><path d="M50 4c4 24 18 40 46 46-28 6-42 22-46 46C46 72 32 56 4 50 32 44 46 28 50 4Z" fill="#2451F3" stroke="#FFF9EF" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/></svg>
      </div>
      <div class="stickers__spark stickers__spark--c" aria-hidden="true">
        <svg viewBox="0 0 100 100"><path d="M50 4c4 24 18 40 46 46-28 6-42 22-46 46C46 72 32 56 4 50 32 44 46 28 50 4Z" fill="#FF7AA8" stroke="#FFF9EF" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/></svg>
      </div>
      <div class="stickers__tag" aria-hidden="true"><span class="stickers__tag-dot"></span>好朋友限定 · 真心话不掺水</div>
      <div class="stickers__wrap">
        <h2 class="stickers__title" aria-label="想想，我喜欢你。">
          <span class="stickers__line" data-line="0"></span>
          <span class="stickers__line" data-line="1"></span>
        </h2>
      </div>
      <div class="stickers__note" aria-hidden="true"><svg viewBox="0 0 56 44"><path d="M4 40C17 38 28 29 32 16M22 20 32 15l3 12"/></svg><span>每一张，都是真心的</span></div>
    `;
    this.title = this.el.querySelector('.stickers__title');
    this.lines = [...this.el.querySelectorAll('.stickers__line')];
    this.stickers = [];
    STICKS.forEach((s, i) => {
      const node = document.createElement('span');
      node.className = 'stick';
      node.dataset.i = String(i);
      node.style.setProperty('--c', s.color);
      node.style.setProperty('--rot', `${s.rot}deg`);
      node.style.setProperty('--ny', `${s.y}em`);
      node.innerHTML = `<span class="stick__back" aria-hidden="true">${s.ch}</span><span class="stick__front" aria-hidden="true">${s.ch}</span>`;
      if (s.ch === '，' || s.ch === '。') node.classList.add('stick--punct');
      this.lines[s.line].append(node);
      this.stickers.push({ node, ...s });
    });
    this.sparks = [...this.el.querySelectorAll('.stickers__spark')];
  }

  async start() {
    this.el.addEventListener('pointerdown', this.onDown);
    if (this.ctx.reduced) {
      this.el.classList.add('is-calm');
      return;
    }
    const intro = [
      { opacity: 0, transform: 'scale(.82) rotate(-3deg)' },
      { opacity: 1, transform: 'scale(1) rotate(0)', offset: 0.68 },
      { opacity: 1, transform: 'scale(1) rotate(0)' },
    ];
    this.el.querySelector('.stickers__tag').animate(intro, { duration: 620, delay: 240, easing: 'cubic-bezier(.2,.9,.25,1.15)', fill: 'both' });
    this.sparks.forEach((sp, k) => {
      sp.animate(
        [
          { opacity: 0, transform: `rotate(${k * 10 - 20}deg) scale(0)` },
          { opacity: 1, transform: `rotate(0deg) scale(1.2)`, offset: 0.7 },
          { opacity: 1, transform: `rotate(0deg) scale(1)` },
        ],
        { duration: 680, delay: 720 + k * 170, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' }
      );
      sp.animate(
        [{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(13deg) scale(1.08)' }, { transform: 'rotate(0deg) scale(1)' }],
        { duration: 3800 + k * 600, delay: 1800, iterations: Infinity, easing: 'ease-in-out' }
      );
    });
    this.el.querySelector('.stickers__note').animate(
      [{ opacity: 0, transform: 'translateY(12px) rotate(-8deg)' }, { opacity: 1, transform: 'translateY(0) rotate(-8deg)' }],
      { duration: 700, delay: 1700, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }
    );
    const W = innerWidth;
    const H = innerHeight;
    this.stickers.forEach((s, i) => {
      const dx = s.fx * W;
      const dy = s.fy * H;
      s.node.animate(
        [
          { opacity: 0, transform: `translate(${dx}px, ${dy}px) rotate(${s.r0}deg) scale(.46)`, offset: 0 },
          { opacity: 1, offset: 0.12 },
          { opacity: 1, transform: `translate(0px, ${-s.y * 35}px) rotate(${s.rot + (s.rot > 0 ? 5 : -5)}deg) scale(1.12)`, offset: 0.68 },
          { opacity: 1, transform: `translate(0px, 0px) rotate(${s.rot}deg) scale(.975)`, offset: 0.86 },
          { opacity: 1, transform: `translate(0px, ${s.y * 30}px) rotate(${s.rot}deg) scale(1)`, offset: 1 },
        ],
        { duration: 880, delay: 160 + i * 96, easing: 'cubic-bezier(.22,.82,.24,1)', fill: 'backwards' }
      );
    });
    this.running = true;
  }

  onDown(e) {
    if (!this.ctx.touch || this.ctx.reduced || this.ctx.paused) return;
    const node = e.target.closest?.('.stick');
    if (!node) return;
    const s = this.stickers.find((q) => q.node === node);
    if (!s) return;
    const dir = s.rot >= 0 ? 1 : -1;
    s.node.animate(
      [
        { transform: `translateY(${s.y}em) rotate(${s.rot}deg) scale(1)` },
        { transform: `translateY(${s.y - 0.1}em) rotate(${s.rot + dir * 10}deg) scale(1.13)`, offset: 0.32 },
        { transform: `translateY(${s.y}em) rotate(${s.rot - dir * 4}deg) scale(.975)`, offset: 0.65 },
        { transform: `translateY(${s.y}em) rotate(${s.rot}deg) scale(1)` },
      ],
      { duration: 640, easing: 'cubic-bezier(.22,.9,.32,1)' }
    );
    this.el.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 2.5}px)` }, { transform: 'translateX(0)' }],
      { duration: 300, easing: 'ease-out' }
    );
  }

  pause() { this.running = false; }
  resume() { this.running = true; }
  stop() {
    this.running = false;
    this.el.removeEventListener('pointerdown', this.onDown);
  }
}
