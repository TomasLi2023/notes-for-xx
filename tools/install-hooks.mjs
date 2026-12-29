// Run automatically by `npm install` (prepare): point Git at the tracked hooks.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = spawnSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: root, stdio: 'inherit' });
if (r.status !== 0) {
  console.error('Could not register .githooks; run `git config core.hooksPath .githooks` once if this is a Git worktree.');
  process.exit(r.status ?? 1);
}
