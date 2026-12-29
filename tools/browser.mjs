// One browser launcher for every local check and deploy verifier.
// Prefers an explicit override, then an installed system browser, then Playwright's cache.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { chromium } from 'playwright-core';

export function browserCandidates() {
  const env = process.env;
  const home = os.homedir();
  const list = [
    env.LETTER_BROWSER_EXECUTABLE,
    env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    env.CHROME_PATH,
  ].filter(Boolean);
  if (process.platform === 'win32') {
    list.push(
      path.join(env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'Google', 'Chrome', 'Application', 'chrome.exe'),
      env.LOCALAPPDATA ? path.join(env.LOCALAPPDATA, 'ms-playwright') : '',
      path.join(home, 'AppData', 'Local', 'ms-playwright'),
    );
  } else if (process.platform === 'darwin') {
    list.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      path.join(home, 'Library', 'Caches', 'ms-playwright'),
    );
  } else {
    list.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge',
      '/usr/bin/microsoft-edge-stable',
      path.join(home, '.cache', 'ms-playwright'),
    );
  }
  return list.filter(Boolean);
}

export function findChromium() {
  for (const candidate of browserCandidates()) {
    if (!fs.existsSync(candidate)) continue;
    const stat = fs.statSync(candidate);
    if (stat.isFile()) return candidate;
    if (stat.isDirectory()) {
      // Playwright cache folder: chromium-<rev>/chrome-<platform>/chrome(.exe).
      for (const dir of fs.readdirSync(candidate).filter((n) => n.startsWith('chromium-') && !n.includes('headless')).sort().reverse()) {
        const base = path.join(candidate, dir);
        for (const sub of fs.readdirSync(base)) {
          for (const exe of ['chrome.exe', 'chrome', 'headless_shell.exe', 'headless_shell']) {
            const found = path.join(base, sub, exe);
            if (fs.existsSync(found) && fs.statSync(found).isFile()) return found;
          }
        }
      }
    }
  }
  return null;
}

export async function launchBrowser(extra = []) {
  const executablePath = findChromium();
  if (!executablePath) {
    throw new Error('No Chromium-family browser found. Install Edge/Chrome or set LETTER_BROWSER_EXECUTABLE.');
  }
  return chromium.launch({
    executablePath,
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', ...extra],
  });
}
