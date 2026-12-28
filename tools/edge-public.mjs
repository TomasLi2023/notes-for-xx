import { chromium } from 'playwright-core';
const edge = process.env['ProgramFiles(x86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless:true });
const page = await browser.newPage({viewport:{width:390,height:844}});
try { const resp=await page.goto('https://tomasli2023.github.io/notes-for-xx/',{waitUntil:'domcontentloaded',timeout:15000}); console.log('normal DNS navigation:',resp?.status(), await page.title()); } catch(e){ console.log('normal DNS failed:',e.message.split('\n')[0]); }
await browser.close();
