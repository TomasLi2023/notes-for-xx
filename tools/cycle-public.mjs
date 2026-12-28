import { chromium } from 'playwright-core';
const edge = process.env['ProgramFiles(x86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({viewport:{width:1440,height:900}});
const errors=[]; page.on('console',m=>{if(m.type()==='error') errors.push(m.text())}); page.on('pageerror',e=>errors.push(e.message));
const started=Date.now();
await page.goto('https://notes-for-xx.pages.dev/?qa&quality=high',{waitUntil:'load',timeout:45000});
await page.waitForFunction(()=>document.getElementById('app').dataset.phase==='ready',{timeout:20000});
const seen=[]; let last='';
for(let i=0;i<190;i++){
  await page.waitForTimeout(500);
  const s=await page.evaluate(()=>window.__letter?.state());
  if(!s) continue;
  if(s.scene!==last&&!s.transitioning){ last=s.scene; seen.push({scene:s.scene,at:((Date.now()-started)/1000).toFixed(1)}); if(seen.length>=10) break; }
}
const finalState=await page.evaluate(()=>window.__letter?.state());
const rendered=await page.evaluate(()=>({title:document.title,fonts:[...document.fonts].map(f=>f.family+':'+f.status),bodyText:document.querySelector('.scene.is-active')?.innerText}));
console.log(JSON.stringify({seen,elapsed:(Date.now()-started)/1000,finalState,rendered,errors},null,2));
await browser.close();
