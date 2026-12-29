// Geometry guardrail for the layout decisions that were manually reported twice:
// optical centering on the viewport axis, no clipping/overflow, and reachable controls.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { PNG } from 'pngjs';
import { build, preview } from 'vite';
import { launchBrowser } from './browser.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs', 'review');
const ORDER = ['opener', 'chat', 'receipt', 'wave', 'stickers', 'firefly', 'foil', 'brush', 'finale'];
const DEVICES = [
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'mobile', width: 390, height: 844, touch: true },
];
const started = Date.now();
const report = { generatedAt: new Date().toISOString(), invariants: {}, devices: {} };
const failures = [];

function fail(scope, message) {
  failures.push(`${scope}: ${message}`);
  console.log(`  ✗ ${scope} — ${message}`);
}

function pass(scope, message) {
  console.log(`  ✓ ${scope} — ${message}`);
}

fs.mkdirSync(OUT, { recursive: true });
for (const d of DEVICES) fs.mkdirSync(path.join(OUT, d.name), { recursive: true });

// ---------- PNG pixel measurements (DPR 1 screenshots, CSS pixels) ----------
function darkNeutral(r, g, b) {
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  return hi < 92 && hi - lo < 30;
}

function inkCenter(png, region, predicate, minCount = 1) {
  const x0 = Math.max(0, Math.floor(region.left));
  const y0 = Math.max(0, Math.floor(region.top));
  const x1 = Math.min(png.width - 1, Math.ceil(region.right));
  const y1 = Math.min(png.height - 1, Math.ceil(region.bottom));
  const cols = new Uint32Array(png.width);
  const rows = new Uint32Array(png.height);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * png.width + x) * 4;
      if (predicate(png.data[i], png.data[i + 1], png.data[i + 2])) {
        cols[x]++;
        rows[y]++;
      }
    }
  }
  let left = -1, right = -1, top = -1, bottom = -1;
  for (let x = x0; x <= x1; x++) if (cols[x] >= minCount) { if (left < 0) left = x; right = x; }
  for (let y = y0; y <= y1; y++) if (rows[y] >= minCount) { if (top < 0) top = y; bottom = y; }
  if (left < 0 || top < 0) return null;
  return { left, right, top, bottom, centerX: (left + right + 1) / 2, centerY: (top + bottom + 1) / 2, width: right - left + 1, height: bottom - top + 1 };
}

const isCream = (r, g, b) => r > 246 && g > 241 && b > 228;
const isWarmLight = (r, g, b) => r > 175 && g > 110 && r > g * 0.95 && b < 238;
const isChromeLight = (r, g, b) => Math.max(r, g, b) > 132 && Math.max(r, g, b) - Math.min(r, g, b) > 32;
const isNavyInk = (r, g, b) => r < 90 && g < 105 && b < 135 && b >= r;

function centerInvariant(scope, W, device, measured, tolerance, label = 'ink') {
  if (!measured) {
    fail(scope, `${label} mask found no pixels`);
    return null;
  }
  const offset = measured.centerX - W / 2;
  const record = { label, centerX: Number(measured.centerX.toFixed(2)), axis: W / 2, offsetPx: Number(offset.toFixed(2)), tolerancePx: tolerance, bbox: [measured.left, measured.top, measured.right, measured.bottom] };
  if (Math.abs(offset) > tolerance) fail(scope, `${label} center off-axis by ${offset.toFixed(1)}px (tolerance ${tolerance}px; bbox ${record.bbox.join(',')})`);
  else pass(scope, `${label} center ${measured.centerX.toFixed(1)}px vs axis ${W / 2}px (Δ ${offset >= 0 ? '+' : ''}${offset.toFixed(1)}px, tol ±${tolerance})`);
  return record;
}

// ---------- DOM geometry ----------
async function measureDom(page, id) {
  return page.evaluate((sceneId) => {
    const round = (n) => Math.round(n * 100) / 100;
    const rectOf = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: round(r.left), top: round(r.top), right: round(r.right), bottom: round(r.bottom), width: round(r.width), height: round(r.height), cx: round(r.left + r.width / 2), cy: round(r.top + r.height / 2) };
    };
    const q = (sel) => rectOf(document.querySelector(sel));
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
    };
    const out = {
      viewport: { w: innerWidth, h: innerHeight },
      scroll: { doc: document.documentElement.scrollWidth, body: document.body.scrollWidth },
      scene: q('.scene'),
      buttons: [...document.querySelectorAll('.ctl, .rail__btn')].filter(visible).map((b) => ({ id: b.id || b.dataset.scene, cls: b.className, ...rectOf(b) })),
      key: {},
    };
    const add = (name, sel) => { out.key[name] = q(sel); };
    if (sceneId === 'opener') { add('title', '.opener__title'); add('pre', '.opener__pre'); add('foot', '.opener__foot'); }
    if (sceneId === 'chat') { add('panel', '.chat__shell'); add('finalBubble', '.chat__bubble--final'); add('note', '.chat__bubble--note'); add('composer', '.chat__composer'); }
    if (sceneId === 'receipt') { add('paper', '.receipt__paper'); add('headline', '.receipt__hero strong'); add('stamp', '.receipt__stamp'); }
    if (sceneId === 'wave') {
      add('grid', '.wave__grid');
      out.tiles = [...document.querySelectorAll('.wave__tile')].map(rectOf);
      out.glyphs = [...document.querySelectorAll('.wave__glyph')].map(rectOf);
    }
    if (sceneId === 'stickers') { add('title', '.stickers__title'); add('tag', '.stickers__tag'); add('note', '.stickers__note'); }
    if (sceneId === 'firefly') { add('caption', '.firefly__caption'); }
    if (sceneId === 'foil') { add('foot', '.foil__foot'); out.mode = document.querySelector('.foil')?.className || ''; }
    if (sceneId === 'brush') { add('text', '.brush__text'); add('sigrow', '.brush__sigrow'); add('seal', '.brush__seal'); add('caption', '.brush__caption'); }
    if (sceneId === 'finale') { add('title', '.finale__title'); add('pre', '.finale__pre'); add('sign', '.finale__sign'); add('ps', '.finale__ps'); }
    return out;
  }, id);
}

function domChecks(id, device, dom) {
  const scope = `${device.name}/${id}/DOM`;
  const W = dom.viewport.w, H = dom.viewport.h;
  if (dom.scroll.doc !== W || dom.scroll.body !== W) fail(scope, `horizontal overflow doc=${dom.scroll.doc} body=${dom.scroll.body} viewport=${W}`);
  else if (!dom.scene || Math.abs(dom.scene.width - W) > 0.6 || Math.abs(dom.scene.height - H) > 0.6) fail(scope, `scene box does not fill viewport: ${JSON.stringify(dom.scene)}`);
  else pass(scope, `fits ${W}×${H}, no horizontal overflow`);

  for (const [name, r] of Object.entries(dom.key)) {
    if (!r) { fail(scope, `${name} is missing or hidden`); continue; }
    const slack = 0.75;
    if (r.left < -slack || r.top < -slack || r.right > W + slack || r.bottom > H + slack) fail(scope, `${name} clipped by viewport: ${JSON.stringify(r)}`);
  }

  const ctls = dom.buttons.filter((b) => b.cls.includes('ctl'));
  const rails = dom.buttons.filter((b) => b.cls.includes('rail__btn'));
  for (const b of ctls) {
    if (b.width < 43.5 || b.height < 43.5) fail(`${device.name}/controls`, `#${b.id} target is ${b.width}×${b.height}, expected ≥44×44`);
  }
  if (ctls.length !== 3) fail(`${device.name}/controls`, `expected 3 transport buttons, saw ${ctls.length}`);
  for (const b of rails) {
    if (b.width < 23.5 || b.height < 23.5) fail(`${device.name}/controls`, `rail ${b.id} target is ${b.width}×${b.height}, expected ≥24×24`);
  }
  if (rails.length !== 9) fail(`${device.name}/controls`, `expected 9 rail buttons, saw ${rails.length}`);
  if (ctls.length === 3 && rails.length === 9 && !failures.some((f) => f.startsWith(`${device.name}/controls`))) {
    pass(`${device.name}/controls`, `transport ${ctls.map((b) => `${b.width}×${b.height}`).join(', ')}; 9 rail targets min ${Math.min(...rails.map((b) => Math.min(b.width, b.height)))}px`);
  }

  const centered = (name, tol = 1.25) => {
    const r = dom.key[name];
    if (!r) return;
    const dx = r.cx - W / 2;
    if (Math.abs(dx) > tol) fail(scope, `${name} center off-axis by ${dx.toFixed(2)}px`);
    else pass(scope, `${name} DOM center ${r.cx}px (Δ ${dx >= 0 ? '+' : ''}${dx.toFixed(2)}px)`);
  };
  if (id === 'chat') centered('panel');
  if (id === 'receipt') centered('paper');
  if (id === 'brush') { centered('text', 1.5); centered('sigrow', 1.5); }
  if (id === 'wave') {
    const g = dom.key.grid;
    const dx = g.cx - W / 2;
    if (Math.abs(dx) > 0.75) fail(scope, `wave grid center off-axis ${dx}px`);
    else pass(scope, `wave grid center ${g.cx}px (Δ ${dx.toFixed(2)}px)`);
    const widths = dom.tiles.map((t) => t.width);
    const spread = Math.max(...widths) - Math.min(...widths);
    if (dom.tiles.length !== 7 || spread > 0.8 || Math.abs(dom.tiles[0].left - g.left) > 0.8 || Math.abs(dom.tiles.at(-1).right - g.right) > 0.8) fail(scope, `tiles not seven equal tracks: ${JSON.stringify(widths)}`);
    else pass(scope, `7 equal color tracks (${widths[0].toFixed(1)}px each, spread ${spread.toFixed(2)}px)`);
  }
}

// ---------- Contact sheets ----------
function thumbnail(src, tw, th) {
  const dst = new PNG({ width: tw, height: th });
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const sx = Math.min(src.width - 1, Math.floor((x / tw) * src.width));
    const sy = Math.min(src.height - 1, Math.floor((y / th) * src.height));
    const s = (sy * src.width + sx) * 4, d = (y * tw + x) * 4;
    dst.data[d] = src.data[s]; dst.data[d + 1] = src.data[s + 1]; dst.data[d + 2] = src.data[s + 2]; dst.data[d + 3] = 255;
  }
  return dst;
}

function contactSheet(device, cols, tw, th) {
  const gap = 12;
  const rows = Math.ceil(ORDER.length / cols);
  const sheet = new PNG({ width: cols * tw + (cols + 1) * gap, height: rows * th + (rows + 1) * gap });
  sheet.data.fill(18);
  ORDER.forEach((id, i) => {
    const src = PNG.sync.read(fs.readFileSync(path.join(OUT, device.name, `${id}.png`)));
    const small = thumbnail(src, tw, th);
    const ox = gap + (i % cols) * (tw + gap), oy = gap + Math.floor(i / cols) * (th + gap);
    PNG.bitblt(small, sheet, 0, 0, tw, th, ox, oy);
  });
  const target = path.join(OUT, `contact-${device.name}.png`);
  fs.writeFileSync(target, PNG.sync.write(sheet));
  return path.relative(ROOT, target);
}

// ---------- Main ----------
let server, browser;
try {
  await build({ logLevel: 'error' });
  server = await preview({ preview: { host: '127.0.0.1', port: 4175, strictPort: false }, logLevel: 'error' });
  const base = server.resolvedUrls.local[0];
  browser = await launchBrowser();

  for (const device of DEVICES) {
    console.log(`\n${device.name.toUpperCase()} ${device.width}×${device.height}`);
    const context = await browser.newContext({ viewport: { width: device.width, height: device.height }, deviceScaleFactor: 1, isMobile: false, hasTouch: device.touch, locale: 'zh-CN' });
    const page = await context.newPage();
    const runtimeErrors = [];
    page.on('pageerror', (e) => runtimeErrors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') runtimeErrors.push(m.text()); });
    const deviceReport = { scenes: {} };
    report.devices[device.name] = deviceReport;
    const tolerance = Math.max(4, device.width * (device.name === 'desktop' ? 0.007 : 0.01));
    report.invariants[device.name] = { axisTolerancePx: tolerance, note: 'Optical ink bbox measured on DPR1 screenshot; DOM containers measured independently.' };

    for (const id of ORDER) {
      const liveFoil = id === 'foil';
      const query = liveFoil ? `?qa&quality=high&touch=off&scene=${id}` : `?qa&motion=calm&touch=off&scene=${id}`;
      runtimeErrors.length = 0;
      await page.goto(`${base}${query}`, { waitUntil: 'load' });
      await page.waitForFunction(() => document.getElementById('app')?.dataset.phase === 'ready', null, { timeout: 20000 });
      await page.evaluate(() => document.fonts.ready.catch(() => {}));
      if (liveFoil) await page.waitForTimeout(3600); else await page.waitForTimeout(850);
      const dom = await measureDom(page, id);
      domChecks(id, device, dom);
      const shotPath = path.join(OUT, device.name, `${id}.png`);
      await page.screenshot({ path: shotPath });
      const png = PNG.sync.read(fs.readFileSync(shotPath));
      if (png.width !== device.width || png.height !== device.height) fail(`${device.name}/${id}`, `screenshot ${png.width}×${png.height} is not DPR1 CSS viewport`);
      const W = device.width, H = device.height;
      const metrics = {};
      if (id === 'opener') {
        metrics.titleInk = centerInvariant(`${device.name}/${id}`, W, device, inkCenter(png, dom.key.title, darkNeutral), tolerance, 'title ink');
      } else if (id === 'stickers') {
        metrics.titleOutline = centerInvariant(`${device.name}/${id}`, W, device, inkCenter(png, dom.key.title, isCream), tolerance, 'sticker outline');
      } else if (id === 'finale') {
        metrics.titleInk = centerInvariant(`${device.name}/${id}`, W, device, inkCenter(png, dom.key.title, darkNeutral), tolerance, 'title ink');
      } else if (id === 'brush') {
        metrics.glyphInk = centerInvariant(`${device.name}/${id}`, W, device, inkCenter(png, dom.key.text, isNavyInk), tolerance, 'handwritten ink');
      } else if (id === 'firefly') {
        const region = { left: W * 0.035, right: W * 0.965, top: H * 0.22, bottom: H * 0.68 };
        metrics.fireflyInk = centerInvariant(`${device.name}/${id}`, W, device, inkCenter(png, region, isWarmLight, 3), tolerance, 'firefly glyphs');
      } else if (id === 'foil') {
        const region = { left: W * 0.035, right: W * 0.965, top: H * 0.2, bottom: H * 0.68 };
        metrics.chromeInk = centerInvariant(`${device.name}/${id}`, W, device, inkCenter(png, region, isChromeLight, 2), tolerance, 'metal glyphs');
        metrics.mode = dom.mode;
      }
      if (runtimeErrors.length) fail(`${device.name}/${id}`, `runtime errors: ${runtimeErrors.join(' | ')}`);
      deviceReport.scenes[id] = { metrics, key: dom.key };
      if (runtimeErrors.length === 0) console.log(`  ✓ ${device.name}/${id} runtime clean`);
    }
    await context.close();
    deviceReport.contactSheet = contactSheet(device, device.name === 'desktop' ? 3 : 5, device.name === 'desktop' ? 360 : 180, device.name === 'desktop' ? 225 : 390);
    console.log(`  contact sheet → ${deviceReport.contactSheet}`);
  }
} catch (error) {
  failures.push(`runner: ${error?.stack || error}`);
  console.error(error);
} finally {
  await browser?.close().catch(() => {});
  await server?.close().catch(() => {});
}

report.failures = failures;
report.durationSeconds = Number(((Date.now() - started) / 1000).toFixed(1));
fs.writeFileSync(path.join(OUT, 'layout-report.json'), JSON.stringify(report, null, 2));
console.log(`\n${failures.length ? 'LAYOUT FAIL' : 'LAYOUT PASS'} — ${failures.length} failure(s) in ${report.durationSeconds}s`);
for (const f of failures) console.log(`  - ${f}`);
process.exit(failures.length ? 1 : 0);
