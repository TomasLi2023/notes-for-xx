import { chromium } from 'playwright-core';
const edge = process.env['ProgramFiles(x86)'] + '\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const jobs = [
 ['opener','calm',900],['chat','calm',900],['receipt','calm',900],['wave','calm',900],['stickers','calm',900],
 ['firefly','calm',1300],['foil','high',3600],['brush','calm',1300],['finale','calm',900]
];
for (const [id,mode,wait] of jobs) {
  for (const [device, viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: device==='mobile'?2:1, isMobile:device==='mobile', hasTouch:device==='mobile', locale:'zh-CN' });
    const page = await context.newPage(); const errors=[]; page.on('console',m=>{if(m.type()==='error') errors.push(m.text())}); page.on('pageerror',e=>errors.push(e.message));
    const q = mode==='calm' ? '?motion=calm&touch=off' : '?quality=high&touch=off';
    await page.goto(`http://127.0.0.1:4173/${q}&scene=${id}`,{waitUntil:'networkidle'});
    await page.waitForTimeout(wait);
    await page.screenshot({ path:`docs/screenshots/${id}-${device}.png` });
    const overflow=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,sh:document.documentElement.scrollHeight,ih:innerHeight,phase:document.getElementById('app').dataset.phase}));
    console.log(id,device,JSON.stringify(overflow),errors.length?errors:'');
    await context.close();
  }
}
await browser.close();
