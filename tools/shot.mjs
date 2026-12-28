import { chromium } from 'playwright-core';
import fs from 'node:fs';
const exe = process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe';
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const target = process.argv[2] || 'http://127.0.0.1:4173/';
const name = process.argv[3] || 'opener';
const wait = Number(process.argv[4] || 2600);
for (const [device, viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: device === 'mobile', hasTouch: device === 'mobile', locale: 'zh-CN' });
  const page = await context.newPage();
  const errors=[]; page.on('console', m=>{ if(m.type()==='error') errors.push(m.text()); }); page.on('pageerror', e=>errors.push(e.message));
  await page.goto(target, { waitUntil:'networkidle' });
  await page.waitForTimeout(wait);
  const path = `docs/screenshots/${name}-${device}.png`;
  await page.screenshot({ path });
  console.log(device, await page.evaluate(() => ({phase:document.getElementById('app').dataset.phase, fonts:[...document.fonts].map(f=>f.family+':'+f.status), scroll:[document.documentElement.scrollWidth,innerWidth]})), errors);
  await context.close();
}
await browser.close();
