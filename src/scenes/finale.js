import './finale.css';

const LINES = [
  { text: '想想，', cls: 'finale__line finale__line--soft' },
  { text: '我喜欢你。', cls: 'finale__line finale__line--strong' },
];

export default class Finale {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.running = false;
    this.onDown = this.onDown.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene finale';
    this.el.dataset.scene = 'finale';
    this.el.setAttribute('aria-label', '第九幕，最后认真说一次：想想，我喜欢你。');
    this.el.innerHTML = `
      <div class="finale__halo finale__halo--a" aria-hidden="true"></div>
      <div class="finale__halo finale__halo--b" aria-hidden="true"></div>
      <div class="finale__glow" aria-hidden="true"></div>
      <div class="finale__frame">
        <p class="finale__pre"><span>前面那些，都是铺垫。</span></p>
        <h2 class="finale__title" aria-label="想想，我喜欢你。">
          ${LINES.map((l) => `<span class="${l.cls}" data-text="${l.text}"></span>`).join('')}
        </h2>
        <svg class="finale__underline" viewBox="0 0 460 24" aria-hidden="true" preserveAspectRatio="none">
          <path d="M6 14 C 62 3, 118 19, 178 10 S 292 5, 347 12 S 420 15, 454 6" pathLength="100"/>
        </svg>
        <p class="finale__sign">不是玩笑，是好朋友的真心话。</p>
        <p class="finale__ps"><span>P.S.</span> 别装没看见，记得回我消息。</p>
      </div>
      <span class="finale__asterisk finale__asterisk--a" aria-hidden="true">✳</span>
      <span class="finale__asterisk finale__asterisk--b" aria-hidden="true">✳</span>
      <p class="sr-only">前面那些，都是铺垫。想想，我喜欢你。不是玩笑，是好朋友的真心话。P.S. 别装没看见，记得回我消息。</p>
    `;
    this.title = this.el.querySelector('.finale__title');
    this.lines = [...this.el.querySelectorAll('.finale__line')];
    this.chars = [];
    LINES.forEach((line, li) => {
      [...line.text].forEach((ch, i) => {
        const s = document.createElement('span');
        s.className = 'finale__ch';
        s.textContent = ch;
        s.setAttribute('aria-hidden', 'true');
        if (ch === '。') s.classList.add('finale__stop');
        this.lines[li].append(s);
        this.chars.push({ el: s, line: li, i });
      });
    });
    this.pre = this.el.querySelector('.finale__pre');
    this.sign = this.el.querySelector('.finale__sign');
    this.ps = this.el.querySelector('.finale__ps');
    this.underline = this.el.querySelector('.finale__underline path');
    this.halos = [...this.el.querySelectorAll('.finale__halo')];
    this.glow = this.el.querySelector('.finale__glow');
    void this.title;
  }

  async start() {
    this.el.addEventListener('pointerdown', this.onDown);
    if (this.ctx.reduced) {
      this.el.classList.add('is-calm');
      return;
    }
    this.charAnims = [];
    this.halos.forEach((h, idx) => {
      h.animate(
        [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(.72)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' },
        ],
        { duration: 1700, delay: idx * 120, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }
      );
    });
    this.glow.animate([{ opacity: 0.3, transform: 'translate(-50%, -50%) scale(.7)' }, { opacity: 0.82, transform: 'translate(-50%, -50%) scale(1)' }], { duration: 2300, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    this.glow.animate([{ transform: 'translate(-50%, -50%) scale(1)' }, { transform: 'translate(-50%, -50%) scale(1.055)' }, { transform: 'translate(-50%, -50%) scale(1)' }], { duration: 6500, delay: 2300, iterations: Infinity, easing: 'ease-in-out' });
    this.pre.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 900, delay: 160, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    this.chars.forEach(({ el }, i) => {
      const anim = el.animate(
        [
          { opacity: 0, transform: 'translateY(.29em)', filter: 'blur(7px)' },
          { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
        ],
        { duration: 1120, delay: 430 + i * 78, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }
      );
      this.charAnims.push(anim);
    });
    this.underline.animate(
      [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }],
      { duration: 1150, delay: 1280, easing: 'cubic-bezier(.3,.6,.25,1)', fill: 'both' }
    );
    this.sign.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 950, delay: 1620, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    this.ps.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 950, delay: 2440, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    this.running = true;
  }

  onDown(e) {
    if (!this.ctx.touch || this.ctx.reduced || this.ctx.paused) return;
    const r = this.title.getBoundingClientRect();
    const inside = e.clientX >= r.left - 22 && e.clientX <= r.right + 22 && e.clientY >= r.top - 16 && e.clientY <= r.bottom + 16;
    if (!inside) return;
    this.chars.forEach(({ el, line, i }, k) => {
      el.animate(
        [
          { transform: 'translateY(0) rotate(0deg)' },
          { transform: `translateY(${line === 1 ? -11 : -7}px) rotate(${k % 2 ? 1.2 : -1.2}deg)`, offset: 0.38 },
          { transform: 'translateY(1px) rotate(0)' },
          { transform: 'translateY(0) rotate(0)' },
        ],
        { duration: 760, delay: (line * 3 + i) * 44, easing: 'cubic-bezier(.22,.8,.3,1)' }
      );
    });
    this.underline.animate(
      [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }],
      { duration: 980, delay: 160, easing: 'cubic-bezier(.3,.6,.25,1)' }
    );
  }

  pause() { this.running = false; }
  resume() { this.running = true; }
  stop() {
    this.running = false;
    this.el.removeEventListener('pointerdown', this.onDown);
  }
}
