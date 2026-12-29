// Fast runtime guardrail: build, serve the real production bundle, and drive every
// scene boundary through the same controller the autoplay timer uses.
import path from 'node:path';
import process from 'node:process';
import { build, preview } from 'vite';
import { launchBrowser } from './browser.mjs';

const EXPECTED = ['opener', 'chat', 'receipt', 'wave', 'stickers', 'firefly', 'foil', 'brush', 'finale'];
const results = [];
const started = Date.now();

function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}

let server;
let browser;
try {
  await build({ logLevel: 'error' });
  server = await preview({ preview: { host: '127.0.0.1', port: 4174, strictPort: false }, logLevel: 'error' });
  const base = server.resolvedUrls.local[0];
  browser = await launchBrowser();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
  const page = await context.newPage();
  const errors = [];
  const external = [];
  const failedRequests = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => failedRequests.push(`${r.method()} ${r.url()} ${r.failure()?.errorText || ''}`));
  page.on('response', (r) => { if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => {
    const u = r.url();
    if (/^https?:/i.test(u) && new URL(u).origin !== new URL(base).origin) external.push(u);
  });

  await page.goto(`${base}?qa&quality=high&touch=off`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('app')?.dataset.phase === 'ready', null, { timeout: 20000 });
  check('production bundle boots', true, base);
  check('document title is the sentence without a full stop', (await page.title()) === '想想，我喜欢你', await page.title());
  const boot = await page.evaluate(() => ({
    state: window.__letter.state(),
    rail: [...document.querySelectorAll('#rail .rail__btn')].map((b) => b.dataset.scene),
    fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
  }));
  check('nine chapters are registered in order', JSON.stringify(boot.rail) === JSON.stringify(EXPECTED), boot.rail.join(' → '));
  check('first chapter mounts automatically', boot.state.scene === 'opener' && boot.state.index === 0);
  check('all self-hosted faces load', ['Smiley Sans', 'Noto Sans SC', 'Noto Serif SC', 'DM Mono'].every((f) => boot.fonts.includes(f)), boot.fonts.join(', '));

  const seen = [boot.state.scene];
  for (let i = 1; i < EXPECTED.length; i++) {
    const expected = EXPECTED[i];
    const step = await page.evaluate(async () => {
      try {
        const moved = await window.__letter.goTo('next', { reason: 'auto' });
        const inst = window.__letter.scene();
        return {
          moved,
          state: window.__letter.state(),
          lifecycle: inst ? { start: typeof inst.start, pause: typeof inst.pause, resume: typeof inst.resume, stop: typeof inst.stop } : null,
          mounted: Boolean(document.querySelector('.scene')),
        };
      } catch (error) {
        return { error: error?.stack || String(error), state: window.__letter.state() };
      }
    });
    if (step.error) {
      check(`${seen.at(-1)} → ${expected}`, false, step.error.split('\n')[0]);
      break;
    }
    const valid = step.moved && step.state?.scene === expected && step.state.index === i && !step.state.transitioning
      && step.mounted && step.lifecycle && Object.values(step.lifecycle).every((t) => t === 'function');
    check(`${seen.at(-1)} → ${expected}`, valid, valid ? 'mounted, lifecycle complete' : JSON.stringify(step));
    if (step.state?.scene) seen.push(step.state.scene);
    if (!valid) break;
  }
  check('every chapter is reached in sequence', JSON.stringify(seen) === JSON.stringify(EXPECTED), seen.join(' → '));

  if (seen.at(-1) === 'finale') {
    const wrap = await page.evaluate(async () => {
      try {
        await window.__letter.goTo('next', { reason: 'auto' });
        return { state: window.__letter.state() };
      } catch (error) {
        return { error: error?.stack || String(error) };
      }
    });
    check('finale loops back to opener', !wrap.error && wrap.state?.scene === 'opener' && wrap.state.index === 0, wrap.error?.split('\n')[0] || '');
  }

  if (seen.at(-1) === 'finale') {
    // Real button and key controls, not only the debug hook.
    await page.click('#pause');
    const before = await page.evaluate(() => window.__letter.state());
    await page.waitForTimeout(420);
    const still = await page.evaluate(() => window.__letter.state());
    check('pause button freezes the clock', before.paused === true && still.paused === true && Math.abs(still.elapsed - before.elapsed) <= 2, `${before.elapsed}ms → ${still.elapsed}ms`);
    await page.click('#pause');
    await page.waitForTimeout(320);
    const moving = await page.evaluate(() => window.__letter.state());
    check('resume button restarts the clock', moving.paused === false && moving.elapsed > still.elapsed, `${still.elapsed}ms → ${moving.elapsed}ms`);
    await page.click('#next');
    await page.waitForFunction(() => {
      const s = window.__letter.state();
      return !s.transitioning && s.scene === 'chat';
    }, null, { timeout: 5000 }).catch(() => {});
    check('transport next button navigates', (await page.evaluate(() => window.__letter.state()?.scene)) === 'chat');
    await page.click('#prev');
    await page.waitForFunction(() => {
      const s = window.__letter.state();
      return !s.transitioning && s.scene === 'opener';
    }, null, { timeout: 5000 }).catch(() => {});
    check('transport previous button navigates', (await page.evaluate(() => window.__letter.state()?.scene)) === 'opener');
  }

  check('no console or runtime errors', errors.length === 0, errors.join(' | '));
  check('no failed or 404 requests', failedRequests.length === 0, failedRequests.join(' | '));
  check('all runtime requests are same-origin', external.length === 0, external.join(' | '));

  // Reduced motion is a different code path; check it boots in the static, low-power mode.
  const calm = await context.newPage();
  const calmErrors = [];
  calm.on('pageerror', (e) => calmErrors.push(e.message));
  await calm.goto(`${base}?qa&motion=calm&quality=low&touch=off&scene=foil`, { waitUntil: 'networkidle' });
  await calm.waitForFunction(() => document.getElementById('app')?.dataset.phase === 'ready', null, { timeout: 15000 });
  const calmState = await calm.evaluate(() => ({
    state: window.__letter.state(),
    mode: window.__letter.metrics().foilMode,
    fallback: document.querySelector('.foil__fallback')?.innerText.replace(/\s+/g, ''),
    text: document.querySelector('.foil')?.className,
  }));
  check('calm + low-power path renders without WebGL', calmState.state.reduced && calmState.state.quality === 'low' && ['low-power', 'calm'].includes(calmState.mode) && calmState.fallback === '想想，我喜欢你' && calmErrors.length === 0, `${calmState.mode}: ${calmState.fallback}`);
} catch (error) {
  check('smoke runner completed', false, error?.stack || String(error));
} finally {
  await browser?.close().catch(() => {});
  await server?.close().catch(() => {});
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${failed.length ? 'SMOKE FAIL' : 'SMOKE PASS'} — ${results.length - failed.length}/${results.length} checks in ${((Date.now() - started) / 1000).toFixed(1)}s`);
process.exit(failed.length ? 1 : 0);
