const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const dir=__dirname,root=path.resolve(dir,'..'),output=path.join(dir,'output','v3');
function playwright(){
 const candidates=[process.env.PAC_PLAYWRIGHT_ROOT && path.join(process.env.PAC_PLAYWRIGHT_ROOT,'playwright'),process.env.CODEX_MCP_NODE_PATH && path.join(path.dirname(process.env.CODEX_MCP_NODE_PATH),'node_modules/playwright'),'playwright'];
 for(const p of candidates.filter(Boolean)){try{return require(p);}catch{}}
 throw Error('Playwright missing. Run npm install --prefix media-mvp playwright (isolated install).');
}
module.exports=async function capture(){
 fs.mkdirSync(output,{recursive:true});
 const config=JSON.parse(fs.readFileSync(path.join(dir,'demo.json'),'utf8'));
 const assets=new Set(['/js/libs/chart.min.js','/js/wellness.js','/css/style.css','/css/wellness.css','/css/navigation-mobile.css','/assets/images/AK_logo.png']);
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(req.method!=='GET'){res.writeHead(405).end();return;}
  if(['/pages/wellness.html','/pages/weekly-individual.html'].includes(pathname)){
   // Transform the HTTP response only; never change the source HTML.
   let html=fs.readFileSync(path.join(root,pathname.slice(1)),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
   const scripts=pathname.includes('weekly')?['exercise_library','exercise-library-content','exercise-task','athlete-core','session-normalizer','session-journal','athlete-core-loader','weekly-individual']:['libs/chart.min','wellness'];
   html=html.replace('</body>','<script src="/demo-backend.js"></script>'+scripts.map(s=>`<script src="/js/${s}.js"></script>`).join('')+'</body>');
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;
  }
  if(pathname==='/demo-backend.js'){res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(path.join(dir,'demo-backend.js')));return;}
  if(!assets.has(pathname)&&!/^\/(js|css|assets\/images)\/[a-zA-Z0-9_./-]+\.(js|css|png|svg)$/.test(pathname)){res.writeHead(404).end();return;}
  if(pathname.includes('..')||!fs.existsSync(path.join(root,pathname.slice(1)))){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'})[path.extname(pathname)]);
  res.end(fs.readFileSync(path.join(root,pathname.slice(1))));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  const base=`http://127.0.0.1:${server.address().port}`;
  browser=await playwright().chromium.launch({channel:process.env.PAC_BROWSER_CHANNEL||'msedge',headless:true});
  const context=await browser.newContext({viewport:{width:540,height:960},deviceScaleFactor:2,timezoneId:'Europe/Berlin',serviceWorkers:'block'});
  const blocked=[],errors=[];
  await context.route('**/*',route=>{
   const r=route.request();if(new URL(r.url()).origin===base && r.method()==='GET')return route.continue();
   blocked.push({url:r.url(),method:r.method()});return route.abort();
  });
  await context.addInitScript(scores=>{localStorage.setItem('pac_lang','en');window.__demoScores=scores;},config);
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE:',e.message);});page.on('dialog',d=>{console.log('Dialog:',d.message());d.dismiss();});
  await page.clock.install({time:new Date('2026-11-22T10:00:00Z')});
  await page.goto(base+'/pages/wellness.html');
  await page.waitForFunction(()=>window.__wellnessHistoryArray?.length===6);

  await page.addStyleTag({content:'header,.sidebar,footer,.menu-toggle{display:none!important}.content-wrapper,.main-content{margin:0!important;padding:18px!important;width:auto!important}.dashboard-container{display:block!important}.form-card,.chart-card{width:100%!important;min-width:0!important;box-sizing:border-box!important}*{cursor:none!important;caret-color:transparent!important}html{scroll-behavior:smooth!important}'});
  // CDP records the browser compositor continuously, including scrolling and real interactions.
  const cdp=await context.newCDPSession(page), frames=[];let began=0;
  cdp.on('Page.screencastFrame',async e=>{const now=Date.now();if(!began)began=now;const name='frame-'+String(frames.length).padStart(5,'0')+'.jpg';fs.writeFileSync(path.join(output,name),Buffer.from(e.data,'base64'));frames.push({name,t:(now-began)/1000});await cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});});
  const wait=ms=>page.waitForTimeout(ms);
  const focus=async selector=>{await page.locator(selector).evaluate(el=>el.scrollIntoView({behavior:'smooth',block:'center'}));await wait(420);};
  const mark=()=> (Date.now()-began)/1000;
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:1080,maxHeight:1920,everyNthFrame:1});await wait(200);
  while(!began)await wait(50);
  const markers={start:mark()};
  for(const field of ['sleep','soreness','stress','ready']){
   await focus('label[for="'+field+'-r'+config[field]+'"]');
   await page.locator('label[for="'+field+'-r'+config[field]+'"]').click();await wait(350);
  }
  for(const field of ['mood','water'])await page.locator('label[for="'+field+'-r'+config[field]+'"]').evaluate(el=>el.click());
  await focus('#wellness-form button[type="submit"]');await page.locator('#wellness-form button[type="submit"]').click();
  await page.waitForFunction(()=>document.querySelector('#cns-percentage')?.textContent==='20%');
  await focus('.pac-analysis-card');await wait(1000);
  const writes=await page.evaluate(()=>window.__demoWrites);assert.equal(writes,1);
  markers.weekly=mark();
  await page.goto(base+'/pages/weekly-individual.html?weekId=2026-11-16');
  await page.waitForFunction(()=>window.__athleteCore&&document.querySelector('#day-status-4 .md-status'));
  await page.addStyleTag({content:'header,.sidebar,footer{display:none!important}.main-content{margin:0!important}*{cursor:none!important;caret-color:transparent!important}html{scroll-behavior:smooth!important}#coreSuggestPanel{background:rgb(18,18,18)!important}#coreSuggestPanel [style*="grid-template-columns"]{grid-template-columns:1fr!important}#coreSuggestModal [data-media-hide]{display:none!important}'});
  const days=[];
  for(const index of [4,5,6]){
   if(index===6)markers.match=mark();
   await focus('#day-status-'+index+' .md-status');await page.locator('#day-status-'+index+' .md-status').click();
   await page.locator('#coreSuggestModal').waitFor({state:'visible'});
   if(!await page.locator('#coreSuggestDetails').isVisible())await page.locator('#coreSuggestDetailsToggle').click();
   await page.evaluate(()=>{const keep=['coreSuggestDayChip','coreSuggestWellness','coreSuggestCloseX'];const modal=document.getElementById('coreSuggestModal');for(const el of modal.querySelectorAll('*')){if(keep.some(id=>el.id===id||el.contains(document.getElementById(id))||document.getElementById(id)?.contains(el)))continue;if(el.parentElement&&keep.some(id=>el.parentElement.contains(document.getElementById(id))))el.setAttribute('data-media-hide','');}});
   days.push(await page.locator('#coreSuggestDayChip').innerText());await wait(index===6?2200:1000);
   if(index!==6){await page.locator('#coreSuggestCloseX').click();await page.evaluate(()=>document.querySelectorAll('[data-media-hide]').forEach(el=>el.removeAttribute('data-media-hide')));await wait(250);}
  }
  markers.end=mark();await cdp.send('Page.stopScreencast');
  assert.deepEqual(days.map(x=>x.split('Status: ')[1]),['MD-2','MD-1','MD']);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,'frames.txt'),frames.map((f,i)=>"file '"+f.name+"'\nduration "+Math.max(.001,(frames[i+1]?.t??markers.end)-f.t)).join('\n')+"\nfile '"+frames.at(-1).name+"'\n");
  fs.writeFileSync(path.join(output,'capture.json'),JSON.stringify({markers,frames:frames.length,days,inMemoryWrites:writes,blocked,errors,recording:'Continuous Chrome compositor screencast; no screenshot montage'},null,2));
  await context.close();
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
};
if(require.main===module)module.exports().catch(e=>{console.error(e);process.exitCode=1;});
