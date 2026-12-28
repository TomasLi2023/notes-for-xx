import './receipt.css';

export default class Receipt {
  constructor(stage, ctx) {
    this.ctx = ctx;
    this.stampAnim = null;
    this.onTap = this.onTap.bind(this);
    this.el = document.createElement('section');
    this.el.className = 'scene receipt';
    this.el.dataset.scene = 'receipt';
    this.el.setAttribute('aria-label', '第三幕，嘴硬小票：想想，我喜欢你。');
    const bars = [3, 1, 2, 4, 1, 1, 3, 2, 1, 1, 4, 2, 1, 3, 1, 2, 2, 4, 1, 1, 3, 1, 2, 1, 3, 2, 1, 4, 1, 2, 1, 1, 3, 2, 4, 1, 2, 1, 3, 1, 2];
    this.el.innerHTML = `
      <div class="receipt__spot" aria-hidden="true"></div>
      <div class="receipt__grid" aria-hidden="true"></div>
      <div class="receipt__wrap">
        <div class="receipt__roll">
          <div class="receipt__slot" aria-hidden="true"><i></i><span>HONEST RECEIPT</span><i></i></div>
          <div class="receipt__cut">
            <article class="receipt__paper">
              <header class="receipt__head">
                <div class="receipt__brandmark" aria-hidden="true"><span>好</span><i></i><span>友</span></div>
                <h2>好 朋 友 事 务 所</h2>
                <p>BEST FRIENDS' HONEST RECEIPT</p>
              </header>
              <div class="receipt__rule receipt__rule--double" aria-hidden="true"></div>
              <div class="receipt__meta"><span>NO. 2026-1228</span><span>14:07</span><span>收银员：一个好朋友</span></div>
              <div class="receipt__rule receipt__rule--dot" aria-hidden="true"></div>
              <div class="receipt__hero">
                <span class="receipt__kicker">今 日 主 推</span>
                <strong>想想，我喜欢你。</strong>
                <span class="receipt__tiny">* 本店招牌，概不掺假 *</span>
              </div>
              <div class="receipt__rule receipt__rule--dot" aria-hidden="true"></div>
              <dl class="receipt__items">
                <div><dt>数量</dt><dd>很多很多，不嫌多</dd></div>
                <div><dt>保质期</dt><dd>很久很久，你说了算</dd></div>
                <div><dt>备注</dt><dd>不是大冒险。</dd></div>
              </dl>
              <div class="receipt__rule receipt__rule--dot" aria-hidden="true"></div>
              <dl class="receipt__totals">
                <div><dt>优惠　嘴硬抵扣</dt><dd>-100%</dd></div>
                <div class="receipt__grand"><dt>合计</dt><dd><span>无价</span><small>（好朋友价）</small></dd></div>
              </dl>
              <div class="receipt__rule receipt__rule--double" aria-hidden="true"></div>
              <div class="receipt__barcode" aria-hidden="true">
                <svg viewBox="0 0 276 28" preserveAspectRatio="none">${bars.map((w, i) => `<rect x="${bars.slice(0, i).reduce((a, b) => a + b + 1.6, 0).toFixed(1)}" y="0" width="${w * 0.9}" height="28" fill="currentColor"/>`).join('')}</svg>
                <span>0 0 1 3 1 4 · 好朋友限定</span>
              </div>
              <footer class="receipt__foot">售出概不退货 · 建议保管一辈子</footer>
              <div class="receipt__stamp" aria-hidden="true"><span>好朋友</span><i></i><span>认 证</span><small>真心实意</small></div>
            </article>
          </div>
        </div>
      </div>
      <p class="sr-only">一张好朋友事务所的小票：今日主推，想想，我喜欢你。数量很多很多，保质期很久很久，备注：不是大冒险。合计：无价。好朋友认证。</p>
    `;
    this.cut = this.el.querySelector('.receipt__cut');
    this.paper = this.el.querySelector('.receipt__paper');
    this.stamp = this.el.querySelector('.receipt__stamp');
    this.slot = this.el.querySelector('.receipt__slot');
  }

  async start() {
    this.el.addEventListener('pointerdown', this.onTap);
    if (this.ctx.reduced) {
      this.el.classList.add('is-calm');
      this.cut.style.clipPath = 'inset(0 0 0% 0)';
      this.stamp.style.opacity = '1';
      this.stamp.style.transform = 'rotate(-11deg)';
      return;
    }
    this.slot.animate([{ transform: 'translateY(-12px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    this.cut.animate(
      [
        { clipPath: 'inset(0 0 100% 0)' },
        { clipPath: 'inset(0 0 0% 0)' },
      ],
      { duration: 1780, delay: 280, easing: 'cubic-bezier(.3,.02,.18,1)', fill: 'both' }
    );
    this.cut.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-1px)' }, { transform: 'translateX(1px)' }, { transform: 'translateX(0)' }],
      { duration: 120, delay: 300, iterations: 11, easing: 'linear' }
    );
    this.stampAnim = this.stamp.animate(
      [
        { transform: 'rotate(-17deg) scale(2.15)', opacity: 0 },
        { transform: 'rotate(-11deg) scale(.92)', opacity: 0.94, offset: 0.68 },
        { transform: 'rotate(-11deg) scale(1)', opacity: 0.93 },
      ],
      { duration: 620, delay: 1880, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
    );
    this.stampAnim.finished.catch(() => {}).then(() => {
      if (!this.running) return;
      this.paper.animate(
        [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(2px) rotate(.12deg)' }, { transform: 'translateY(0) rotate(0)' }],
        { duration: 180, easing: 'ease-out' }
      );
    });
    this.running = true;
  }

  onTap(e) {
    if (!this.ctx.touch || this.ctx.reduced || this.ctx.paused) return;
    if (!this.paper.contains(e.target) && e.target !== this.paper) return;
    this.stampAnim?.cancel();
    this.stampAnim = this.stamp.animate(
      [
        { transform: 'rotate(-24deg) scale(1.58)', opacity: 0.15 },
        { transform: 'rotate(-9deg) scale(.93)', opacity: 0.98, offset: 0.58 },
        { transform: 'rotate(-11deg) scale(1)', opacity: 0.93 },
      ],
      { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }
    );
    this.paper.animate(
      [{ transform: 'rotate(0deg) translateY(0)' }, { transform: 'rotate(-.35deg) translateY(3px)' }, { transform: 'rotate(0deg) translateY(0)' }],
      { duration: 360, easing: 'ease-out' }
    );
  }

  pause() { this.running = false; }
  resume() { this.running = true; }
  stop() {
    this.running = false;
    this.el.removeEventListener('pointerdown', this.onTap);
  }
}
