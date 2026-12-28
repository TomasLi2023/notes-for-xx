// Zero-dependency GitHub Pages deployer. It uses the already-authenticated `gh` CLI
// and the Git Database API, because this Windows network resets plain git HTTPS pushes.
// Usage: node tools/deploy-gh.mjs [owner/repo] [branch] [dist-dir]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const GH = 'C:\\Program Files\\GitHub CLI\\gh.exe';
const repo = process.argv[2] || 'TomasLi2023/notes-for-xx';
const branch = process.argv[3] || 'gh-pages';
const dir = path.resolve(process.argv[4] || 'dist');
const message = process.env.DEPLOY_MESSAGE || 'Deploy static friendship letter';

function gh(method, endpoint, payload, { allowMissing = false, raw = false } = {}) {
  const args = ['api', '--method', method, endpoint, '-H', 'Accept: application/vnd.github+json'];
  if (payload !== undefined) args.push('--input', '-');
  const res = spawnSync(GH, args, {
    input: payload === undefined ? undefined : JSON.stringify(payload),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) {
    if (allowMissing && /HTTP 404|Not Found|Git Repository is empty|HTTP 409/.test(res.stderr)) return null;
    throw new Error(`gh ${method} ${endpoint} failed:\n${res.stderr}`);
  }
  return raw ? res.stdout : JSON.parse(res.stdout);
}

function walk(root, current = root, out = []) {
  for (const ent of fs.readdirSync(current, { withFileTypes: true })) {
    const full = path.join(current, ent.name);
    if (ent.isDirectory()) walk(root, full, out);
    else out.push({ full, rel: path.relative(root, full).split(path.sep).join('/') });
  }
  return out;
}

const files = walk(dir).filter(({ rel }) => !rel.startsWith('.git/') && !rel.endsWith('.map'));
console.log(`Deploying ${files.length} files from ${dir} to ${repo}@${branch}`);

let parent = null;
const refPath = `repos/${repo}/git/ref/heads/${branch}`;
const existingRef = gh('GET', refPath, undefined, { allowMissing: true });
let parentSha = null;
if (existingRef?.object?.sha) {
  parentSha = existingRef.object.sha;
  parent = gh('GET', `repos/${repo}/git/commits/${parentSha}`);
  console.log('Existing parent commit:', parentSha.slice(0, 8));
}

const tree = [];
for (const { full, rel } of files) {
  const bytes = fs.readFileSync(full);
  const blob = gh('POST', `repos/${repo}/git/blobs`, { content: bytes.toString('base64'), encoding: 'base64' });
  tree.push({ path: rel, mode: '100644', type: 'blob', sha: blob.sha });
  console.log(`  ${rel} (${bytes.length} B) -> ${blob.sha.slice(0, 8)}`);
}

const newTree = gh('POST', `repos/${repo}/git/trees`, { tree });
const commit = gh('POST', `repos/${repo}/git/commits`, { message, tree: newTree.sha, parents: parentSha ? [parentSha] : [] });
if (existingRef) {
  gh('PATCH', `repos/${repo}/git/refs/heads/${branch}`, { sha: commit.sha, force: false });
} else {
  gh('POST', `repos/${repo}/git/refs`, { ref: `refs/heads/${branch}`, sha: commit.sha });
}
console.log('Committed', commit.sha, 'tree', newTree.sha);

// Enable GitHub Pages (or make sure the source still points at our branch).
const pagesEndpoint = `repos/${repo}/pages`;
const pages = gh('GET', pagesEndpoint, undefined, { allowMissing: true });
if (!pages) {
  gh('POST', pagesEndpoint, { source: { branch, path: '/' } });
  console.log('Pages site created from', branch);
} else if (pages.source?.branch !== branch) {
  gh('PUT', pagesEndpoint, { source: { branch, path: '/' } });
  console.log('Pages source updated to', branch);
} else {
  console.log('Pages already configured:', pages.html_url);
}

const summary = { repo, branch, commit: commit.sha, tree: newTree.sha, files: files.length, bytes: files.reduce((a, f) => a + fs.statSync(f.full).size, 0), deployedAt: new Date().toISOString(), nonce: crypto.randomUUID() };
fs.writeFileSync(path.join('docs', 'deployment.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
