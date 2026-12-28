import { chromium } from 'playwright-core';
const edge = process.env['ProgramFiles(x86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({viewport:{width:1440,height:900}});
const logs=[]; page.on('console',m=>{if(m.type()==='error') logs.push(m.text())}); page.on('pageerror',e=>logs.push('PAGEERROR '+e.message));
await page.goto('http://127.0.0.1:4173/?qa&scene=brush&touch=off&quality=high',{waitUntil:'load'});
const t=Date.now();
for(let i=0;i<22;i++){await page.waitForTimeout(600); const s=await page.evaluate(()=>window.__letter?{...window.__letter.state(),metrics:window.__letter.metrics()}:null); if(i>=8) console.log(((Date.now()-t)/1000).toFixed(1), s?.scene, s?.index, 'elapsed',s?.elapsed,'trans',s?.transitioning,'paused',s?.paused,'dur',s?.duration,'write',s?.metrics?.brushWriteMs);}
console.log('logs',logs);
await browser.close();
