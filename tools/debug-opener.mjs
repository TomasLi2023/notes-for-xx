import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe', headless:true });
const page = await browser.newPage({viewport:{width:1440,height:900}});
await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'}); await page.waitForTimeout(2800);
console.log(JSON.stringify(await page.evaluate(()=>{ const q=s=>{const e=document.querySelector(s); const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {x:r.x,y:r.y,w:r.width,h:r.height,opacity:cs.opacity,transform:cs.transform,display:cs.display,color:cs.color,z:cs.zIndex,overflow:cs.overflow,fontSize:cs.fontSize,animation: e.getAnimations?.().map(a=>({state:a.playState,time:a.currentTime}))}}; return {title:q('.opener__title'),lineA:q('.opener__line--a'),lineB:q('.opener__line--b'),foot:q('.opener__foot'),stamp:q('.opener__stamp'),sun:q('.opener__sun'),stop:q('.is-stop'),comma:q('.is-comma'),pre:q('.opener__pre')};}),null,2));
await browser.close();
