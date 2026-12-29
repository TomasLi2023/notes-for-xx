// Print an environment capability card BEFORE investing in a long build.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, SITE, TARGETS } from './site-config.mjs';
import { probeUrl } from './probe.mjs';
import { findChromium } from './browser.mjs';

const asJson = process.argv.includes('--json');
const GH = process.platform === 'win32' ? 'C:\\Program Files\\GitHub CLI\\gh.exe' : 'gh';
const WRANGLER = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', timeout: 20000, ...opts });

function workspaceWritable() {
  const probe = path.join(ROOT, `.preflight-${process.pid}.tmp`);
  try {
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return { ok: true };
  } catch (error) {
    try { fs.unlinkSync(probe); } catch { /* already absent */ }
    return { ok: false, error: error.message };
  }
}

function ghCapability() {
  const auth = run(GH, ['auth', 'status']);
  if (auth.status !== 0) return { available: fs.existsSync(GH) || auth.error?.code !== 'ENOENT', authenticated: false };
  const api = run(GH, ['api', 'user', '--jq', '.login']);
  return { available: true, authenticated: true, account: api.status === 0 ? api.stdout.trim() : 'unknown' };
}

function cfCapability() {
  if (!fs.existsSync(WRANGLER)) return { installed: false, authenticated: false };
  let last;
  for (let attempt = 1; attempt <= 2; attempt++) {
    last = run(process.execPath, [WRANGLER, 'whoami'], { env: { ...process.env, NO_COLOR: '1', WRANGLER_SEND_METRICS: 'false', CI: 'true' }, timeout: 45000 });
    const text = `${last.stdout || ''}\n${last.stderr || ''}`;
    if (/not authenticated|not logged in|please run [`'" ]*wrangler login|invalid.*token|token.*expired/i.test(text)) return { installed: true, authenticated: false, status: 'logged-out' };
    if (last.status === 0 && /you are logged in|associated with the email|credentials are stored/i.test(text)) return { installed: true, authenticated: true, status: 'available' };
  }
  // A network timeout is not proof of missing credentials; surface it as unknown, never as "please login".
  return { installed: true, authenticated: false, status: 'probe-failed', reason: last?.error?.code || `exit ${last?.status ?? 'unknown'}` };
}

const card = {
  generatedAt: new Date().toISOString(),
  workspace: { path: ROOT, writable: workspaceWritable() },
  git: (() => {
    const inside = run('git', ['rev-parse', '--is-inside-work-tree']);
    const remote = run('git', ['remote', 'get-url', 'origin']);
    return { available: inside.status === 0, remote: remote.status === 0 ? remote.stdout.trim() : null };
  })(),
  browser: (() => { const exe = findChromium(); return { available: Boolean(exe), executable: exe }; })(),
  hosts: { github: ghCapability(), cloudflare: cfCapability() },
  targets: [],
  humanOnly: SITE.humanAcceptance,
};

for (const target of TARGETS) {
  const probe = await probeUrl(target.url);
  card.targets.push({ provider: target.provider, role: target === SITE.primary ? 'primary' : 'backup', authenticated: target.provider.startsWith('Cloudflare') ? card.hosts.cloudflare.authenticated : card.hosts.github.authenticated, authStatus: target.provider.startsWith('Cloudflare') ? card.hosts.cloudflare.status : (card.hosts.github.authenticated ? 'available' : 'logged-out'), ...probe });
}
const reachableLocally = card.targets.filter((t) => t.locallyReachable);
card.recommended = reachableLocally.find((t) => t.role === 'primary') || reachableLocally[0] || null;
card.risks = [];
if (!card.workspace.writable.ok) card.risks.push(`工作区不可写：${card.workspace.writable.error}`);
if (!card.browser.available) card.risks.push('未找到 Chromium 系浏览器；设置 LETTER_BROWSER_EXECUTABLE 或安装 Edge/Chrome');
for (const t of card.targets) {
  if (!t.ok) card.risks.push(`${t.provider} 公网入口当前不可达`);
  if (t.ok && !t.locallyReachable) card.risks.push(`${t.provider} 在本机被 DNS 挡住，只能经公共 DNS 验证；本机验收不要优先用它`);
  if (t.authStatus === 'probe-failed') card.risks.push(`${t.provider} 授权探测暂时失败（网络/CLI 超时），不等于未登录；发布时会重新验证`);
  else if (!t.authenticated) card.risks.push(`${t.provider} 尚未授权，发布前需要登录`);
}
if (!card.recommended) card.risks.push('没有本机直接可达的公网目标，请先解决托管/DNS 再投入长构建');

if (asJson) {
  console.log(JSON.stringify(card, null, 2));
} else {
  console.log(`交付预检 · ${SITE.name}\n`);
  console.log(`${card.workspace.writable.ok ? '✓' : '✗'} 工作区可写  ${card.workspace.path}`);
  console.log(`${card.browser.available ? '✓' : '✗'} 本地浏览器  ${card.browser.executable || '未找到'}`);
  const cfAuth = card.hosts.cloudflare.authenticated ? '已授权' : card.hosts.cloudflare.status === 'probe-failed' ? '授权探测暂时失败（网络/CLI 超时，不等于未登录）' : '未授权';
  console.log(`${card.hosts.cloudflare.authenticated ? '✓' : '!'} Cloudflare CLI  ${card.hosts.cloudflare.installed ? 'wrangler 已安装' : 'wrangler 未安装'}，${cfAuth}`);
  console.log(`${card.hosts.github.authenticated ? '✓' : '✗'} GitHub CLI  ${card.hosts.github.authenticated ? `已授权 ${card.hosts.github.account}` : '未授权'}`);
  console.log('\n公网目标：');
  for (const t of card.targets) {
    console.log(`  ${t.provider} (${t.role})  ${t.url}`);
    console.log(`    本机 DNS: ${t.localDns.ok ? t.localDns.addresses.join(', ') : `失败 (${t.localDns.error})`}  |  公共 DNS: ${t.publicDns.ok ? t.publicDns.addresses.join(', ') : `失败 (${t.publicDns.error})`}`);
    console.log(`    本机 HTTPS: ${t.directHttps.ok ? `HTTP ${t.directHttps.status} · ${t.directHttps.seconds}s · ${t.directHttps.title || ''}` : '不可用'}  |  经公共 DNS 固定 IP 验证 HTTPS: ${t.viaPublicDns.ok ? `HTTP ${t.viaPublicDns.status} · ${t.viaPublicDns.seconds}s` : '失败'}`);
    console.log(`    发布凭据: ${t.authenticated ? '可用' : t.authStatus === 'probe-failed' ? '暂未确认（稍后发布步骤会验证）' : '需要授权'}`);
  }
  console.log(`\n建议首先发布/验收：${card.recommended ? `${card.recommended.provider} ${card.recommended.url}` : '无（见风险）'}`);
  console.log('\n只能由人完成的验收（不要用自动截图冒充）：');
  for (const h of card.humanOnly) console.log(`  · ${h}`);
  console.log('\n风险/待办：');
  if (!card.risks.length) console.log('  · 无阻断项');
  else for (const r of card.risks) console.log(`  · ${r}`);
}
process.exit(card.workspace.writable.ok && card.browser.available && card.recommended ? 0 : 1);
