const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const dir=__dirname,root=path.resolve(dir,'..'),output=path.join(dir,'output','v2');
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
  // Framing only: retain original controls, text, colours, fonts and card styles.
  await page.addStyleTag({content:`header,.sidebar,footer,.menu-toggle,#pac-pdf-root{display:none!important} .content-wrapper{margin:0!important;padding:0!important} .main-content{margin:0!important;padding:24px!important;width:100%!important;box-sizing:border-box!important} .dashboard-container{margin:0!important;display:block!important} .form-card,.chart-card{width:100%!important;min-width:0!important;max-width:none!important;box-sizing:border-box!important} .main-content>h2{font-size:24px!important} html{scroll-behavior:auto!important} *{caret-color:transparent!important} `});
  for(const [field,value] of Object.entries(config))await page.locator(`label[for="${field}-r${value}"]`).click();
  async function frame(fields,name){
   await page.evaluate(fields=>{
    const form=document.querySelector('#wellness-form');
    for(const el of form.children)el.style.setProperty('display','none','important');
    for(const f of fields){const group=form.querySelector(`input[name="${f}"]`).closest('.rating-group');group.style.removeProperty('display');group.previousElementSibling.style.removeProperty('display');}
    document.querySelector('.chart-card').style.display='none';
    window.scrollTo(0,0);
   },fields);
   await page.locator('.form-card').screenshot({path:path.join(output,name+'.png')});
  }
  await frame(['sleep','soreness'],'inputs-1');
  await frame(['stress','ready'],'inputs-2');
  // Restore actual form, then invoke its normal submit -> sync -> analysis path.
  await page.evaluate(()=>{for(const el of document.querySelector('#wellness-form').children)el.style.removeProperty('display');document.querySelector('.chart-card').style.removeProperty('display');document.querySelector('#wellness-form').requestSubmit();});
  await page.waitForFunction(()=>window.__wellnessHistoryArray?.length===7 && document.querySelector('#cns-percentage')?.textContent==='20%');
  await page.waitForTimeout(1200);
  const analysis=await page.locator('#analysis-ready').innerText();
  assert.match(analysis,/Readiness is low/);
  assert.equal(await page.evaluate(()=>window.__demoWrites),1);
  assert.deepEqual(await page.evaluate(()=>window.__wellnessHistoryArray.at(-1).scores),config);
  await page.evaluate(()=>{document.querySelector('.form-card').style.display='none';document.querySelector('.chart-card').scrollIntoView({block:'start'});});
  await page.addStyleTag({content:'#cns-reset-card,#pac-week-recommendation{display:none!important}'});
  await page.locator('.pac-analysis-card').screenshot({path:path.join(output,'analysis.png')});
  const result={scores:config,readiness:await page.locator('#cns-percentage').innerText(),advice:await page.locator('#advice-text').innerText(),readinessAnalysis:analysis,inMemoryWrites:1,blockedRequests:blocked,pageErrors:errors};
  // Click actual chart points: original tooltip and Match day marker, no fake UI.
  await page.evaluate(()=>{document.querySelector('.form-card').style.removeProperty('display');document.querySelector('.chart-card').style.display='none';const form=document.querySelector('#wellness-form');for(const el of form.children)el.style.setProperty('display','none','important');for(const id of ['chart-ready','analysis-ready']){const el=document.getElementById(id);(id==='chart-ready'?el.parentElement:el).style.removeProperty('display');}});
  for(const index of [4,5,6]){
   const point=await page.evaluate(i=>{const p=window.chart_ready.getDatasetMeta(0).data[i];return {x:p.x,y:p.y};},index);
   await page.locator('#chart-ready').click({position:point});await page.waitForTimeout(700);
   await page.locator('.form-card').screenshot({path:path.join(output,`trend-${index}.png`)});
  }
  result.matchDates=await page.evaluate(()=>window.__pacMatchDayDates);
  await page.goto(base+'/pages/weekly-individual.html?weekId=2026-11-16');
  await page.waitForFunction(()=>window.__athleteCore&&document.querySelector('#day-status-4 .md-status'));
  await page.addStyleTag({content:'header,.sidebar,footer{display:none!important} .main-content{margin:0!important}'});
  result.weekly=[];
  for(const index of [4,5,6]){
   await page.locator(`#day-status-${index} .md-status`).click();
   await page.locator('#coreSuggestModal').waitFor({state:'visible'});
   if(!await page.locator('#coreSuggestDetails').isVisible())await page.locator('#coreSuggestDetailsToggle').click();
   // Crop through layout only: show the real selected-day chip and Wellness panel.
   await page.addStyleTag({content:'#coreSuggestModal [data-media-hide]{display:none!important} #coreSuggestPanel{background:rgb(18,18,18)!important} #coreSuggestPanel [style*="grid-template-columns"]{grid-template-columns:1fr!important}'});
   await page.evaluate(()=>{const keep=['coreSuggestDayChip','coreSuggestWellness'];const modal=document.getElementById('coreSuggestModal');for(const el of modal.querySelectorAll('*')){if(keep.some(id=>el.id===id||el.contains(document.getElementById(id))||document.getElementById(id)?.contains(el)))continue;if(el.parentElement&&keep.some(id=>el.parentElement.contains(document.getElementById(id))))el.setAttribute('data-media-hide','');}});
   await page.locator('#coreSuggestWellness').waitFor({state:'visible'});
   await page.locator('#coreSuggestPanel').screenshot({path:path.join(output,`weekly-${index}.png`)});
   result.weekly.push({index,day:await page.locator('#coreSuggestDayChip').innerText(),condition:await page.locator('#coreSuggestWellness').innerText()});
   await page.evaluate(()=>{for(const el of document.querySelectorAll('[data-media-hide]'))el.removeAttribute('data-media-hide');});
   await page.locator('#coreSuggestCloseX').click();
  }
  assert.deepEqual(result.weekly.map(x=>x.day.split('Status: ')[1]),['MD-2','MD-1','MD']);
  assert(result.weekly.every(x=>x.condition.includes('20/100')&&x.condition.includes('Readiness: 2')));
  result.weeklyRole='Synthetic coach: actual day condition panel is coach-only';
  result.futureReadinessForecast=false;
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(output,'capture-check.json'),JSON.stringify(result,null,2));
  await context.close();console.log('Captured real Wellness UI; demo submit verified in memory.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
};
if(require.main===module)module.exports().catch(e=>{console.error(e);process.exitCode=1;});
