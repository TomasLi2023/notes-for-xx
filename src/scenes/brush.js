import HanziWriter from 'hanzi-writer';
import './brush.css';
import dataXiang from 'hanzi-writer-data/想.json';
import dataWo from 'hanzi-writer-data/我.json';
import dataXi from 'hanzi-writer-data/喜.json';
import dataHuan from 'hanzi-writer-data/欢.json';
import dataNi from 'hanzi-writer-data/你.json';

const CHARS = [
  { ch: '想', data: dataXiang, line: 0, id: 'xiang-1' },
  { ch: '想', data: dataXiang, line: 0, id: 'xiang-2' },
  { ch: '我', data: dataWo, line: 1, id: 'wo' },
  { ch: '喜', data: dataXi, line: 1, id: 'xi' },
  { ch: '欢', data: dataHuan, line: 1, id: 'huan' },
  { ch: '你', data: dataNi, line: 1, id: 'ni' },
];

export default class Brush {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.paused = false;
    this.running = false;
    this.stopped = false;
    this.generation = 0;
    this.writers = [];
    this.el = document.createElement('section');
    this.el.className = 'scene brush';
    this.el.dataset.scene = 'brush';
    this.el.setAttribute('aria-label', '第八幕，一笔一画：想想，我喜欢你。');
    this.el.innerHTML = `
      <div class="brush__paper" aria-hidden="true"></div>
      <div class="brush__frame">
        <div class="brush__eyebrow" aria-hidden="true"><span>好 朋 友 字 帖</span><i></i><span>真 心 话 练 习</span></div>
        <h2 class="brush__text" aria-label="想想，我喜欢你。">
          <span class="brush__line brush__line--a" aria-hidden="true"></span>
          <span class="brush__line brush__line--b" aria-hidden="true"></span>
        </h2>
        <div class="brush__foot">
          <p class="brush__caption">有些话，写下来比说出来容易。</p>
          <p class="brush__sign">—— 你的好朋友</p>
          <div class="brush__seal" aria-hidden="true"><span>好朋友</span><small>真心实意</small></div>
        </div>
      </div>
      <p class="sr-only">有些话，写下来比说出来容易。一个字一个字认真写的是：想想，我喜欢你。——你的好朋友。</p>
    `;
    this.textEl = this.el.querySelector('.brush__text');
    this.lines = [this.el.querySelector('.brush__line--a'), this.el.querySelector('.brush__line--b')];
    this.foot = this.el.querySelector('.brush__foot');
    this.caption = this.el.querySelector('.brush__caption');
    this.sign = this.el.querySelector('.brush__sign');
    this.seal = this.el.querySelector('.brush__seal');
    this.cells = [];
  }

  addPunctuation(lineIndex, kind) {
    const wrap = document.createElement('span');
    wrap.className = `brush__punct brush__punct--${kind}`;
    if (kind === 'comma') {
      wrap.innerHTML = `<svg viewBox="0 0 30 42" aria-hidden="true"><path d="M14.5 3.5c5.8.6 10.8 4.5 10.4 11.3-.5 8.5-6.9 17.1-17.4 23.7 4.2-7.8 6-13.8 4.4-19.8-1.1-4.2-6.4-4.5-5.3-9.8.5-2.5 3.3-5.4 7.9-5.4Z" fill="currentColor"/></svg>`;
    } else {
      wrap.innerHTML = `<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="10.6" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" pathLength="100"/></svg>`;
    }
    this.lines[lineIndex].append(wrap);
    return wrap;
  }

  async start() {
    this.stopped = false;
    this.running = true;
    this.el.classList.add('is-live');
    const savedLine1 = this.lines[1].children.length;
    void savedLine1;
    // Build the seven practice squares. Punctuation is drawn as real brush-like SVG strokes.
    this.buildDom();
    if (this.ctx.reduced) {
      this.el.classList.add('is-calm');
      this.el.classList.add('is-calm-ready');
      this.setupWriters();
      this.writers.forEach(({ writer }) => { writer.showCharacter({ duration: 0 }).catch(() => {}); });
      this.el.querySelectorAll('.brush__punct').forEach((p) => { p.style.opacity = '1'; });
      return;
    }
    this.setupWriters();
    this.animate();
  }

  buildDom() {
    // Clear any previous attempt (start is called once per mount; this keeps HMR safe).
    this.lines.forEach((line) => { line.innerHTML = ''; });
    this.cells = [];
    CHARS.forEach((item) => {
      const cell = document.createElement('span');
      cell.className = 'brush__cell';
      cell.dataset.char = item.ch;
      cell.dataset.id = item.id;
      const target = document.createElement('span');
      target.className = 'brush__target';
      cell.append(target);
      this.lines[item.line].append(cell);
      this.cells.push({ ...item, cell, target });
    });
    this.comma = this.addPunctuation(0, 'comma');
    this.stop = this.addPunctuation(1, 'period');
  }

  setupWriters() {
    this.writers = this.cells.map((item) => {
      const rect = item.target.getBoundingClientRect();
      const size = Math.max(32, Math.round(rect.width));
      const writer = HanziWriter.create(item.target, item.ch, {
        width: size,
        height: size,
        padding: Math.round(size * 0.085),
        showOutline: false,
        showCharacter: false,
        showHintAfterMisses: false,
        strokeColor: '#1B2944',
        radicalColor: '#1B2944',
        strokeWidth: 3.6,
        outlineWidth: 0,
        strokeAnimationSpeed: 6.4,
        delayBetweenStrokes: 14,
        strokeFadeDuration: 0,
        delayBetweenLoops: 0,
        charDataLoader: () => item.data,
      });
      return { ...item, writer };
    });
    this.el.dataset.glyphSize = String(Math.round(this.cells[0].target.getBoundingClientRect().width));
  }

  async animate() {
    const gen = ++this.generation;
    const t0 = performance.now();
    for (let i = 0; i < this.writers.length; i++) {
      if (this.stopped || gen !== this.generation) return;
      const entry = this.writers[i];
      entry.cell.classList.add('is-writing');
      try {
        await entry.writer.animateCharacter();
      } catch { /* If a render was interrupted, simply stop this pass. */ }
      if (this.stopped || gen !== this.generation) return;
      entry.cell.classList.remove('is-writing');
      entry.cell.classList.add('is-done');
    }
    if (this.stopped || gen !== this.generation) return;
    if (this.paused) await this.waitUntilResumed();
    if (this.stopped || gen !== this.generation) return;
    this.comma.animate(
      [
        { opacity: 0, transform: 'translateY(-6px) scale(.2) rotate(-28deg)' },
        { opacity: 1, transform: 'translateY(0) scale(1.12) rotate(4deg)', offset: 0.7 },
        { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)' },
      ],
      { duration: 360, easing: 'cubic-bezier(.22,.9,.3,1)', fill: 'both' }
    );
    const ring = this.stop.querySelector('circle');
    this.stop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 150, fill: 'both', easing: 'ease-out' });
    ring.animate(
      [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }],
      { duration: 520, delay: 150, fill: 'both', easing: 'cubic-bezier(.2,.72,.22,1)' }
    );
    this.caption.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 800, delay: 140, fill: 'both', easing: 'cubic-bezier(.16,1,.3,1)' });
    this.sign.animate([{ opacity: 0, translate: '14px 0' }, { opacity: 1, translate: '0 0' }], { duration: 860, delay: 420, fill: 'both', easing: 'cubic-bezier(.16,1,.3,1)' });
    this.seal.animate(
      [
        { opacity: 0, transform: 'rotate(-14deg) scale(1.9)' },
        { opacity: 0.94, transform: 'rotate(-6deg) scale(.93)', offset: 0.68 },
        { opacity: 0.92, transform: 'rotate(-5deg) scale(1)' },
      ],
      { duration: 540, delay: 840, fill: 'both', easing: 'cubic-bezier(.2,.82,.2,1)' }
    );
    this.ctx.record('brushWriteMs', Math.round(performance.now() - t0));
    this.ctx.record('brushMockRevealMs', 0);
  }

  waitUntilResumed() {
    return new Promise((resolve) => {
      const check = () => {
        if (!this.paused || this.stopped) resolve();
        else setTimeout(check, 80);
      };
      check();
    });
  }

  pause() {
    this.paused = true;
    this.writers.forEach(({ writer }) => { try { writer.pauseAnimation().catch(() => {}); } catch { /* idle writer */ } });
  }

  resume() {
    this.paused = false;
    this.writers.forEach(({ writer }) => { try { writer.resumeAnimation().catch(() => {}); } catch { /* finished writer */ } });
  }

  stop() {
    this.stopped = true;
    this.generation++;
    this.running = false;
  }
}
