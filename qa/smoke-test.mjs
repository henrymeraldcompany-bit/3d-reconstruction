import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 const rel=decodeURIComponent(url.pathname==='/ ' ? '/' : url.pathname);
 const filename=path.resolve(root,'.'+(rel==='/'?'/index.html':rel));
 if(!filename.startsWith(root+path.sep)&&filename!==path.join(root,'index.html')){res.writeHead(403);return res.end();}
 fs.readFile(filename,(err,data)=>{
  if(err){res.writeHead(404);return res.end('Not found');}
  res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 });
});
await new Promise(resolve=>server.listen(4173,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const failures=[];
async function check(condition,label){if(!condition)failures.push(label);console.log((condition?'PASS ':'FAIL ')+label);}
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block',acceptDownloads:true});
 const page=await context.newPage();
 page.on('pageerror',error=>failures.push('Page error: '+error.message));
 page.on('console',message=>{if(message.type()==='error')failures.push('Console error: '+message.text());});
 page.on('requestfailed',request=>failures.push('Request failed: '+request.url()+' '+(request.failure()?.errorText||'')));
 await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 const started=await page.waitForFunction(()=>document.querySelector('#loader')?.classList.contains('done'),{timeout:12000}).then(()=>true).catch(()=>false);
 if(!started){const loader=await page.locator('#loader').innerText().catch(()=>'(loader missing)');console.error('Scene startup blocked. Loader text: '+loader);console.error(failures.join('\\n'));throw new Error('3D scene did not finish startup');}
 await page.waitForTimeout(1000);
 const title=await page.title();
 const gl=await page.evaluate(()=>!!document.querySelector('canvas')?.getContext('webgl2'));
 const views=await page.locator('#views button').count();
 await check(title.includes('Plaza 3D'),'Page title loads');
 await check(gl,'WebGL 2 canvas is created');
 await check(views===8,'All eight camera presets are present');
 // Save every principal photographic angle for visual review, not just a functional smoke test.
 for(let i=0;i<views;i++){
  await page.locator('#views button').nth(i).click();
  await page.waitForTimeout(850);
  await page.screenshot({path:'/tmp/plaza-angle-'+String(i+1).padStart(2,'0')+'.png',fullPage:false});
 }
 console.log('Captured eight reconstruction viewpoints for visual comparison.');
 await page.locator('#views button').nth(1).click();
 await page.waitForTimeout(900);
 await check(await page.locator('#views button.active').count()===1,'Camera preset selection works');
 await page.locator('#night').click();
 await check(await page.locator('#night').getAttribute('aria-pressed')==='true','Night lighting control responds');
 await page.locator('#day').click();
 await check(await page.locator('#day').getAttribute('aria-pressed')==='true','Day lighting control responds');
 await page.locator('#pins').click();
 await check(await page.locator('#pins').getAttribute('aria-pressed')==='true','Landmark pins toggle');
 await page.locator('#gallery').click();
 await check(await page.locator('#modal .photo-card').count()===6,'All six supplied references appear in the gallery');
 await page.locator('#modal .photo-card').nth(0).click();
 await check((await page.locator('#modal-title').textContent()).includes('01'),'A reference photo opens in the viewer');
 await page.locator('#modal-close').click();
 await page.locator('#help').click();
 await check(await page.locator('#help-content .help-tile').count()===8,'Help describes the interactive features');
 await page.locator('#modal-close').click();
 const walkBox=await page.locator('#walk').boundingBox();
 await check(!!walkBox&&walkBox.x>=0&&walkBox.x+walkBox.width<=1440,'Walk control remains inside the desktop viewport');
 await page.locator('#walk').click();
 await check(await page.locator('#walkpad').evaluate(el=>getComputedStyle(el).display!=='none'),'Walking joystick appears');
 await page.locator('#walk').click();
 await page.locator('#panorama').click();
 await page.waitForTimeout(1300);
 await check(await page.locator('#panorama').getAttribute('aria-pressed')==='true','Live 360 panorama mode opens');
 await page.locator('#panorama').click();
 await page.waitForTimeout(500);
 await check(failures.length===0,'Desktop experience has no uncaught JavaScript errors');
 await page.screenshot({path:'/tmp/plaza-desktop.png',fullPage:false});
 await context.close();

 const mobileContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const mobilePage=await mobileContext.newPage();
 mobilePage.on('pageerror',error=>failures.push('Mobile page error: '+error.message));
 mobilePage.on('console',message=>{if(message.type()==='error')failures.push('Mobile console error: '+message.text());});
 mobilePage.on('requestfailed',request=>failures.push('Mobile request failed: '+request.url()+' '+(request.failure()?.errorText||'')));
 await mobilePage.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 const mobileStarted=await mobilePage.waitForFunction(()=>document.querySelector('#loader')?.classList.contains('done'),{timeout:12000}).then(()=>true).catch(()=>false);
 if(!mobileStarted){const loader=await mobilePage.locator('#loader').innerText().catch(()=>'(loader missing)');console.error('Mobile scene startup blocked. Loader text: '+loader);console.error(failures.join('\\n'));throw new Error('Mobile 3D scene did not finish startup');}
 await mobilePage.waitForTimeout(600);
 const selectVisible=await mobilePage.locator('#view-select').evaluate(el=>getComputedStyle(el).display!=='none');
 await check(selectVisible,'Mobile camera selector replaces the desktop preset bar');
 await mobilePage.screenshot({path:'/tmp/plaza-mobile.png',fullPage:false});
 await mobilePage.locator('#walk').click();
 const joystickVisible=await mobilePage.locator('#walkpad').evaluate(el=>getComputedStyle(el).display!=='none');
 await check(joystickVisible,'Mobile walking joystick is touch-accessible');
 await check(failures.length===0,'Mobile experience has no uncaught JavaScript errors');
 await mobileContext.close();
} finally {
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
if(failures.length){console.error(failures.join('\n'));process.exit(1);}
console.log('Plaza 3D smoke test completed.');
