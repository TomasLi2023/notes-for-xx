// One command from checked source to both verified public URLs.
// For the very first runnable slice, `npm run publish:cloudflare` is the fast path.
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { ROOT, SITE } from './site-config.mjs';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const steps = [
  { title: '1/6 交付预检', cmd: 'node', args: ['tools/delivery-preflight.mjs'] },
  { title: '2/6 运行冒烟 + 版式回归', cmd: npm, args: ['run', 'check'] },
  { title: '3/6 生产构建', cmd: npm, args: ['run', 'build'] },
  { title: '4/6 Cloudflare 主站发布', cmd: process.execPath, args: ['node_modules/wrangler/bin/wrangler.js', 'pages', 'deploy', 'dist', `--project-name=${SITE.primary.project}`, `--branch=${SITE.primary.branch}`, '--commit-dirty=true'], opts: { env: { ...process.env, NO_COLOR: '1' } }, retries: 3 },
  { title: '5/6 GitHub Pages 备用发布', cmd: process.execPath, args: ['tools/deploy-gh.mjs'], retries: 2 },
  { title: '6/6 两个公网地址复核', cmd: 'node', args: ['tools/check-public.mjs'], retries: 2 },
];

const started = Date.now();
for (const { title, cmd, args, opts = {}, retries = 1 } of steps) {
  console.log(`\n━━ ${title} ━━`);
  let res;
  for (let attempt = 1; attempt <= retries; attempt++) {
    res = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' && cmd === npm, ...opts });
    if (res.status === 0) break;
    if (attempt < retries) {
      console.warn(`\n↻ ${title} 第 ${attempt} 次失败（网络类步骤可重试），2 秒后重试…`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
    }
  }
  if (res.status !== 0) {
    console.error(`\nDeliver stopped at ${title} after ${retries} attempt(s) (exit ${res.status ?? 'launch-error'}). Nothing later was claimed as published.`);
    process.exit(res.status || 1);
  }
}
console.log(`\nDELIVERED in ${((Date.now() - started) / 1000).toFixed(1)}s`);
console.log(`Primary: ${SITE.primary.url}\nBackup:  ${SITE.backup.url}`);
console.log('Still human-only: real phones / WeChat / carrier network / cold readers / final taste.');
