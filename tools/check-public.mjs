// Verify the actually deployed bytes on both public URLs, not just localhost or API status.
import { SITE, TARGETS } from './site-config.mjs';
import { probeUrl } from './probe.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './site-config.mjs';

const expectedTitle = '想想，我喜欢你';
const distIndex = path.join(ROOT, 'dist', 'index.html');
if (!fs.existsSync(distIndex)) {
  console.error('dist/index.html is missing. Run `npm run build` before verifying the public deployment.');
  process.exit(1);
}
const localHtml = fs.readFileSync(distIndex, 'utf8');
const expectedAssets = [...localHtml.matchAll(/(?:src|href)=["']\.?\/?assets\/([^"']+)["']/g)].map((m) => m[1]);
let failures = 0;
const results = [];
const ok = (name, cond, detail = '') => {
  if (!cond) failures++;
  results.push({ name, ok: Boolean(cond), detail });
  console.log(`${cond ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
};

for (const target of TARGETS) {
  const p = await probeUrl(target.url);
  const role = target === SITE.primary ? '主站' : '备用镜像';
  console.log(`\n${target.provider} · ${role} · ${target.url}`);
  ok('HTTPS reachable', p.ok, p.status ? `HTTP ${p.status} ${p.locallyReachable ? 'direct' : `via public-DNS IP ${p.viaPublicDns.remoteIp}`}` : 'unreachable');
  if (!p.meta) {
    ok('HTML metadata readable', false, 'could not fetch document body');
    continue;
  }
  const m = p.meta;
  ok('document title', m.title === expectedTitle, JSON.stringify(m.title));
  ok('social title has no terminal full stop', m.ogTitle === expectedTitle, JSON.stringify(m.ogTitle));
  ok('link-preview metadata present', m.ogImage === `${SITE.primary.url}og.png` && m.twitterCard === 'summary_large_image' && Boolean(m.description), `og:image=${m.ogImage}`);
  ok('canonical points at primary', m.canonical === SITE.primary.url, m.canonical);
  ok('search indexing policy is noindex', /noindex/i.test(m.robots) && /noarchive/i.test(m.robots), m.robots);
  ok('hashed production assets are referenced', m.indexAssets.some((a) => /^index-.*\.js$/.test(a)) && m.indexAssets.some((a) => /^index-.*\.css$/.test(a)), m.indexAssets.filter((a) => a.startsWith('index-')).join(', '));
  ok('public bytes match this build', expectedAssets.every((a) => m.indexAssets.includes(a)), `expected ${expectedAssets.join(', ')}; got ${m.indexAssets.join(', ')}`);
  if (target === SITE.primary) {
    const img = await fetch(`${SITE.primary.url}og.png`, { signal: AbortSignal.timeout(15000) });
    ok('share image is publicly reachable', img.ok && Number(img.headers.get('content-length') || 1) > 1000 && /image\/png/.test(img.headers.get('content-type') || ''), `HTTP ${img.status} ${img.headers.get('content-type')} ${img.headers.get('content-length')}B`);
  }
}

console.log(`\n${failures ? 'PUBLIC CHECK FAIL' : 'PUBLIC CHECK PASS'} — ${failures} failure(s)`);
process.exit(failures ? 1 : 0);
