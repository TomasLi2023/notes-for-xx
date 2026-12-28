import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe', headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({viewport:{width:1440,height:900}});
const errors=[]; page.on('console',m=>{if(m.type()==='error'||m.type()==='warning') errors.push(m.type()+': '+m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
await page.goto('http://127.0.0.1:4173/?qa&scene=brush&quality=high',{waitUntil:'networkidle'});
await page.waitForTimeout(10800);
console.log('metrics',await page.evaluate(()=>window.__letter?.metrics()));
console.log('state',await page.evaluate(()=>window.__letter?.state()));
console.log('seal',await page.evaluate(()=>{const e=document.querySelector('.brush__seal');return {opacity:getComputedStyle(e).opacity,rect:e.getBoundingClientRect().toJSON()}}));
console.log('errors',errors);
await browser.close();

