import './chat.css';

const DRAFTS = [
  { text: '在吗？', typeStart: 300, typeStep: 125, deleteStart: 1180, deleteStep: 72, hideAt: 1680 },
  { text: '有件大事想跟你说', typeStart: 1730, typeStep: 112, deleteStart: 3230, deleteStep: 58, hideAt: 3880 },
];
const FINAL_AT = 4680;
const NOTE_AT = 5660;
const SENT_AT = 6020;

export default class Chat {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.paused = false;
    this.time = 0;
    this.last = 0;
    this.running = false;
    this.finalShown = false;
    this.noteShown = false;
    this.sentShown = false;
    this.currentDraft = -1;
    this.lastText = null;
    this.lastTyping = null;
    this.frame = this.frame.bind(this);
    this.onTap = this.onTap.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene chat';
    this.el.dataset.scene = 'chat';
    this.el.setAttribute('aria-label', '第二幕，打了又删：想想，我喜欢你。');
    this.el.innerHTML = `
      <div class="chat__orb chat__orb--one" aria-hidden="true"></div>
      <div class="chat__orb chat__orb--two" aria-hidden="true"></div>
      <span class="chat__bg-mark chat__bg-mark--a" aria-hidden="true">“</span>
      <span class="chat__bg-mark chat__bg-mark--b" aria-hidden="true">”</span>
      <div class="chat__wrap">
        <div class="chat__shell">
          <header class="chat__head">
            <div class="chat__avatar" aria-hidden="true">想</div>
            <div class="chat__who">
              <strong>想想</strong>
              <span><i class="chat__online" aria-hidden="true"></i>你的好朋友</span>
            </div>
            <div class="chat__head-tools" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M6.2 9.2c2-2.3 4-3.2 5.8-3.2s3.8.9 5.8 3.2M8.3 11.8c1.3-1.4 2.5-2 3.7-2s2.4.6 3.7 2M12 16.2h.01"/></svg>
              <span></span><span></span><span></span>
            </div>
          </header>
          <div class="chat__messages">
            <span class="chat__daymark">今天 · 想起来就说了</span>
            <div class="chat__bubble chat__bubble--ghost" aria-hidden="true"><span class="chat__draft"></span><i class="chat__caret"></i></div>
            <div class="chat__bubble chat__bubble--final" role="group" aria-label="想想，我喜欢你。"><span>想想，我喜欢你。</span><time>14:07</time></div>
            <div class="chat__bubble chat__bubble--note" aria-label="这次不撤回了。">……这次不撤回了。<span class="chat__note-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>
          </div>
          <div class="chat__composer" aria-hidden="true">
            <div class="chat__field">
              <span class="chat__placeholder"></span>
              <span class="chat__typing"><i></i><i></i><i></i></span>
            </div>
            <span class="chat__send">
              <svg viewBox="0 0 24 24"><path d="M4.5 11.6 19.4 4.8l-4.3 14.3-3.5-5.6-7.1-1.9Zm7.1 1.9 3.9-4.2"/></svg>
            </span>
          </div>
          <span class="chat__sent" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 6.8"/></svg>已送达</span>
        </div>
      </div>
      <p class="sr-only">打了又删，删了又打。最后发出去的是：想想，我喜欢你。这次不撤回了。</p>
    `;
    this.shell = this.el.querySelector('.chat__shell');
    this.ghost = this.el.querySelector('.chat__bubble--ghost');
    this.draftEl = this.el.querySelector('.chat__draft');
    this.finalEl = this.el.querySelector('.chat__bubble--final');
    this.noteEl = this.el.querySelector('.chat__bubble--note');
    this.placeholder = this.el.querySelector('.chat__placeholder');
    this.typing = this.el.querySelector('.chat__typing');
    this.daymark = this.el.querySelector('.chat__daymark');
    this.sentEl = this.el.querySelector('.chat__sent');
  }

  async start() {
    this.el.addEventListener('pointerdown', this.onTap);
    if (this.ctx.reduced) {
      this.el.classList.add('is-calm');
      this.ghost.style.display = 'none';
      this.finalEl.classList.add('is-visible');
      this.noteEl.classList.add('is-visible');
      this.sentEl.classList.add('is-visible');
      this.placeholder.textContent = '……终于发出去了。';
      this.daymark.style.opacity = '1';
      return;
    }
    this.shell.animate(
      [
        { transform: 'translateY(32px) scale(.965) rotate(-1.2deg)', opacity: 0 },
        { transform: 'translateY(0) scale(1) rotate(0deg)', opacity: 1 },
      ],
      { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }
    );
    this.daymark.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 0.58, transform: 'translateY(0)' }], { duration: 500, delay: 260, fill: 'both', easing: 'ease-out' });
    this.running = true;
    this.last = performance.now();
    this.render(0);
    this.raf = requestAnimationFrame(this.frame);
  }

  showFinal() {
    if (this.finalShown) return;
    this.finalShown = true;
    this.ghost.classList.add('is-gone');
    this.finalEl.classList.add('is-visible');
    this.finalEl.animate(
      [
        { transform: 'translateY(20px) scale(.62)', opacity: 0, transformOrigin: '100% 100%' },
        { transform: 'translateY(-4px) scale(1.045)', opacity: 1, offset: 0.62 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ],
      { duration: 720, easing: 'cubic-bezier(.2,.9,.25,1.08)', fill: 'both' }
    );
    this.el.classList.add('is-sent');
    this.shell.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(.992)' }, { transform: 'scale(1)' }],
      { duration: 260, easing: 'ease-out' }
    );
  }

  showNote() {
    if (this.noteShown) return;
    this.noteShown = true;
    this.noteEl.classList.add('is-visible');
    this.noteEl.animate(
      [
        { transform: 'translateY(18px) scale(.7) rotate(-2deg)', opacity: 0 },
        { transform: 'translateY(-2px) scale(1.025) rotate(.5deg)', opacity: 1, offset: 0.65 },
        { transform: 'translateY(0) scale(1) rotate(0deg)', opacity: 1 },
      ],
      { duration: 620, easing: 'cubic-bezier(.2,.85,.25,1.1)', fill: 'both' }
    );
  }

  render(t) {
    let draftIndex = -1;
    let draftText = '';
    let typingDots = false;
    let placeholder = '';
    for (let d = 0; d < DRAFTS.length; d++) {
      const q = DRAFTS[d];
      if (t >= q.typeStart && t < q.hideAt) {
        draftIndex = d;
        if (t < q.deleteStart) {
          const n = Math.max(0, Math.min(q.text.length, Math.floor((t - q.typeStart) / q.typeStep) + 1));
          draftText = q.text.slice(0, n);
          typingDots = n >= q.text.length && t > q.typeStart + q.text.length * q.typeStep + 120;
        } else {
          const removed = Math.min(q.text.length, Math.floor((t - q.deleteStart) / q.deleteStep) + 1);
          draftText = q.text.slice(0, Math.max(0, q.text.length - removed));
          typingDots = true;
        }
      }
    }
    if (t >= DRAFTS[1].hideAt && t < FINAL_AT) {
      typingDots = true;
      placeholder = '对方正在输入……不对，是我在输入。';
    } else if (t < FINAL_AT) {
      placeholder = '打了又删，删了又打……';
      if (t < DRAFTS[0].typeStart) typingDots = t > 100;
    } else {
      placeholder = '……终于发出去了。';
    }
    if (draftIndex !== this.currentDraft) {
      this.currentDraft = draftIndex;
      if (draftIndex >= 0) {
        this.ghost.style.display = 'flex';
        this.ghost.classList.remove('is-gone');
      }
    }
    if (draftIndex >= 0) {
      if (this.lastText !== draftText) {
        this.lastText = draftText;
        this.draftEl.textContent = draftText;
      }
      this.ghost.classList.toggle('is-typing', typingDots);
    } else if (this.ghost.style.display !== 'none' && t < FINAL_AT) {
      this.ghost.style.display = 'none';
    } else if (t >= FINAL_AT && this.finalShown) {
      // The exit animation hides the ghost after the final message has landed.
      if (t > FINAL_AT + 60) this.ghost.style.display = 'none';
    }
    const ph = placeholder.replace(/…/g, '');
    const dots = placeholder.includes('……');
    if (this.lastTyping !== typingDots) {
      this.lastTyping = typingDots;
      this.typing.classList.toggle('is-on', typingDots);
      this.placeholder.style.opacity = typingDots ? '0.45' : '1';
    }
    if (this.placeholder.textContent !== placeholder && !typingDots) this.placeholder.textContent = placeholder;
    void ph;
    void dots;
    if (t >= FINAL_AT) this.showFinal();
    if (t >= NOTE_AT) this.showNote();
    if (t >= SENT_AT && !this.sentShown) {
      this.sentShown = true;
      this.sentEl.classList.add('is-visible');
      this.sentEl.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, fill: 'both', easing: 'ease-out' });
    }
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(50, now - this.last);
    this.last = now;
    if (!this.paused && !this.ctx.reduced) {
      this.time += dt;
      this.render(this.time);
    }
    this.raf = requestAnimationFrame(this.frame);
  }

  onTap(e) {
    if (!this.ctx.touch || this.ctx.reduced || this.ctx.paused) return;
    if (e.target.closest('.chat__composer') && this.time < FINAL_AT) {
      this.time = FINAL_AT;
      this.render(this.time);
      return;
    }
    if (this.finalShown) {
      this.finalEl.animate(
        [
          { transform: 'rotate(0) scale(1)' },
          { transform: 'rotate(-1.6deg) scale(1.035)' },
          { transform: 'rotate(1deg) scale(1.02)' },
          { transform: 'rotate(0) scale(1)' },
        ],
        { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
      this.noteEl.animate(
        [
          { transform: 'translateY(0) rotate(0)' },
          { transform: 'translateY(-7px) rotate(-1.2deg)' },
          { transform: 'translateY(0) rotate(0)' },
        ],
        { duration: 640, delay: 80, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
    }
  }

  pause() { this.paused = true; }
  resume() { this.paused = false; this.last = performance.now(); }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.el.removeEventListener('pointerdown', this.onTap);
  }
}
