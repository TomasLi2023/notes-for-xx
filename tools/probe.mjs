// Capability probe for a public HTTPS target. No secrets, no browser, no writes.
import dns from 'node:dns/promises';
import { spawnSync } from 'node:child_process';

const CURL = process.platform === 'win32' ? 'curl.exe' : 'curl';

async function localDns(host) {
  const started = Date.now();
  try {
    const rows = await dns.lookup(host, { all: true });
    return { ok: rows.length > 0, addresses: rows.map((r) => r.address), ms: Date.now() - started };
  } catch (error) {
    return { ok: false, addresses: [], ms: Date.now() - started, error: error.code || error.message };
  }
}

async function publicDoh(host) {
  const started = Date.now();
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`, {
      headers: { accept: 'application/dns-json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`DoH HTTP ${res.status}`);
    const data = await res.json();
    const addresses = (data.Answer || []).filter((a) => a.type === 1).map((a) => a.data);
    return { ok: addresses.length > 0, addresses, ms: Date.now() - started };
  } catch (error) {
    return { ok: false, addresses: [], ms: Date.now() - started, error: error.message };
  }
}

function parseCurl(stdout) {
  const marker = stdout.match(/__PROBE__\s+(\d{3})\s+([^\s]+)\s+([\d.]+)/);
  const head = stdout.split(/\r?\n/).find((l) => /^HTTP\//i.test(l)) || '';
  return { status: marker ? Number(marker[1]) : 0, remoteIp: marker?.[2] || '', seconds: marker ? Number(marker[3]) : null, statusLine: head.trim() };
}

function curl(url, extra = []) {
  const res = spawnSync(CURL, ['-sS', '--connect-timeout', '7', '--max-time', '18', ...extra, '-w', '\n__PROBE__ %{http_code} %{remote_ip} %{time_total}', url], { encoding: 'utf8', timeout: 23000 });
  return { ok: res.status === 0, ...parseCurl(res.stdout || ''), stderr: (res.stderr || '').trim(), stdout: res.stdout || '' };
}

function summarize(html) {
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
  const meta = (key) => html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]+content=["']([^"']+)["']`, 'i'))?.[1] || '';
  return {
    title,
    description: meta('description'),
    robots: meta('robots'),
    ogTitle: meta('og:title'),
    ogImage: meta('og:image'),
    twitterCard: meta('twitter:card'),
    canonical: html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1] || '',
    indexAssets: [...html.matchAll(/(?:src|href)=["']\.?\/?assets\/([^"']+)["']/g)].map((m) => m[1]),
  };
}

export async function probeUrl(url) {
  const parsed = new URL(url);
  const host = parsed.hostname;
  const [local, doh] = await Promise.all([localDns(host), publicDoh(host)]);
  let direct = { ok: false, status: 0, stderr: local.ok ? '' : `local DNS: ${local.error || 'no address'}` };
  let resolved = { ok: false, status: 0 };
  let html = '';
  if (local.ok) {
    const head = curl(url, ['-I']);
    direct = { ok: head.ok && head.status >= 200 && head.status < 400, status: head.status, remoteIp: head.remoteIp, seconds: head.seconds, statusLine: head.statusLine, error: head.ok ? '' : head.stderr };
    if (direct.ok) {
      const body = curl(url, []);
      if (body.ok) {
        const title = body.stdout.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
        html = body.stdout;
        direct.title = title;
        direct.bytes = Buffer.byteLength(body.stdout);
      }
    }
  }
  if (doh.ok && doh.addresses.length) {
    // Verify publicly-resolved IPs with normal TLS SNI/certificate checks even when local DNS is broken.
    for (const ip of doh.addresses.slice(0, 2)) {
      const r = curl(url, ['-I', '--resolve', `${host}:443:${ip}`]);
      if (r.ok && r.status >= 200 && r.status < 400) {
        resolved = { ok: true, status: r.status, remoteIp: r.remoteIp || ip, seconds: r.seconds, statusLine: r.statusLine, ip };
        break;
      }
      resolved = { ok: false, status: r.status, error: r.stderr };
    }
  }
  if (!direct.ok && resolved.ok && resolved.ip) {
    const body = curl(url, ['--resolve', `${host}:443:${resolved.ip}`]);
    if (body.ok) html = body.stdout;
  }
  const info = summarize(html);
  return {
    url, host,
    localDns: local,
    publicDns: doh,
    directHttps: direct,
    viaPublicDns: resolved,
    ok: direct.ok || resolved.ok,
    locallyReachable: direct.ok,
    status: direct.ok ? direct.status : resolved.ok ? resolved.status : 0,
    title: info.title,
    meta: html ? info : null,
  };
}
