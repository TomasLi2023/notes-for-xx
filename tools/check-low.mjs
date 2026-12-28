import { chromium } from 'playwright-core';
const edge = process.env['ProgramFiles(x86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless:true });
const page = await browser.newPage({viewport:{width:390,height:844}});
const errors=[]; page.on('console',m=>{if(m.type()==='error') errors.push(m.text())}); page.on('pageerror',e=>errors.push(e.message));
await page.goto('https://notes-for-xx.pages.dev/?qa&quality=low&scene=foil&touch=off',{waitUntil:'networkidle',timeout:45000});
await page.waitForTimeout(1200);
console.log(JSON.stringify(await page.evaluate(()=>{const s=window.__letter.state(); const f=document.querySelector('.foil'); return {scene:s.scene,quality:s.quality,foilMode:window.__letter.metrics().foilMode,classes:f.className,visibleText:document.querySelector('.foil__fallback').innerText.replace(/\s+/g,'')};})),errors);
await browser.close();
