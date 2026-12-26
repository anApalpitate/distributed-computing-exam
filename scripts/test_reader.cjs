// Optional browser checks. Run from the repository root with playwright-core and Chrome.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const file = path.resolve(__dirname, '..', 'index.html');
const base = '/distributed-computing-exam/';
const output = path.resolve(__dirname, '../tmp/reader-qa/output/playwright');
const errors = [];

function inspect(p){
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  p.on('response',r=>{ if(r.status()>=400) errors.push(r.url()); });
}
async function snap(p,name){
  await p.screenshot({path:path.join(output,name+'.png')});
}
async function noOverflow(p){
  const widths=await p.evaluate(()=>['body','header','.tools','main','#paper','dialog[open] #options']
    .flatMap(s=>Array.from(document.querySelectorAll(s),e=>[s,e.scrollWidth-e.clientWidth])));
  assert.deepEqual(widths.filter(([,delta])=>delta>1),[]);
}
async function inventory(p,offline){
  const data=await p.evaluate(()=>{
    const all=s=>[...document.querySelectorAll(s)];
    const ids=()=>all('[id]').map(e=>e.id);
    const lib=JSON.parse(document.querySelector('#library').textContent);
    const questions=lib.chapters.flatMap(c=>c.topics.flatMap(t=>t.questions));
    const errors=[];
    let count=0;
    for(const q of questions){
      const el=document.getElementById(q.id);
      if(!el || el.querySelector('.prompt strong').textContent!==q.name) errors.push(q.id+' stem');
      if(el.querySelector('.result:not([hidden])')) errors.push(q.id+' spoiler');
      if(!q.choices) continue;
      const inputs=[...el.querySelectorAll('.choices input')];
      if(inputs.map(i=>i.value).join('')!==(q.id==='class-q15'?'ABC':'ABCD')) errors.push(q.id+' options');
      for(const input of inputs){
        if(input.nextElementSibling.nextElementSibling.textContent!==q.choices[input.value]) errors.push(q.id+' order');
      }
      inputs.find(i=>i.value===q.correct).click();
      if(el.querySelector('.result')) errors.push(q.id+' before check');
      el.querySelector('[data-check]').click();
      if(!el.querySelector('.right') || !el.querySelector('.result.answer').textContent.endsWith(q.choices[q.correct])
        || !el.querySelector('.result.analysis').textContent.trim()) errors.push(q.id+' grading');
      count++;
    }
    for(const el of all('[data-jump],a[href^="#"]')){
      const id=el.dataset.jump||el.hash.slice(1);
      if(!document.getElementById(id)) errors.push(id+' link');
    }
    for(const el of all('a[href^="essays/"]')){
      if(!el.href.startsWith(new URL('essays/',location.href).href)) errors.push(el.href);
    }
    return {errors,count,duplicates:ids().length-new Set(ids()).size,
      toc:all('.qLink').length,topics:all('.topic').length,marks:all('.mark :checked').length,
      pdf:all('a[href^="essays/"]').map(a=>a.href),foreign:all('a[href^="https:"]').map(a=>a.href)};
  });
  assert.deepEqual(data.errors,[]);
  assert.equal(data.count,117);
  assert.equal(data.duplicates,0);
  assert.equal(data.toc,120);
  assert.equal(data.topics,108);
  assert.equal(data.marks,offline?1:0);
  assert.equal(data.foreign.length,2);
  if(offline){
    assert.equal(data.pdf.filter(url=>url.includes('#page=')).length>=113,true);
    for(const url of data.pdf) assert.ok(fs.existsSync(new URL(url)),url);
  }else assert.equal(data.pdf.length,0);
  console.log('All 117 choices graded, 120 TOC entries, unique IDs, PDF links:',data.pdf.length);
}
async function desktop(browser,url){
  const ctx=await browser.newContext({viewport:{width:1360,height:900},offline:true});
  const p=await ctx.newPage();
  inspect(p);
  await p.goto(url);
  await snap(p,'desktop');
  const click=s=>p.locator(s).first().click();
  const count=s=>p.locator(s).count();
  const top=()=>p.locator('#reader').evaluate(el=>el.scrollTop);
  await click('#toggle');
  assert.ok(await p.locator('#sidebar').isHidden());
  await click('#toggle');
  await click('.explain summary');
  assert.equal(await count('.explain[open]'),1);
  await click('[data-jump="01-q01"]');
  await click('[data-pick="01-q01"][value="B"]');
  assert.equal(await count('.result'),0);
  await click('[data-check]');
  assert.equal(await count('.wrong'),1);
  await click('[data-show=analysis]');
  assert.ok(await p.locator('.result.analysis').isHidden());
  await click('[data-retry]');
  assert.equal(await count('.choices :checked'),0);
  await click('[data-pick="01-q01"][value="D"]');
  await click('[data-check]');
  assert.equal(await count('.right'),1);
  await click('[data-show=ref]');
  await click('.result.ref a[href^="#"]');
  assert.equal(await count('[aria-current][data-jump="01-k01"]'),1);
  await click('#filter');
  await click('[name=status][value=todo]');
  await click('#filterForm .primary');
  await click('[data-jump="01-q01"]');
  const before=await top();
  await click('[data-mark="01-q01"]');
  assert.equal(await top(),before);
  assert.equal(await count('.question'),5);
  assert.equal(await p.innerText('#progress'),'已掌握 1 / 5');
  await click('[data-refresh]');
  assert.equal(await count('.question'),4);
  await click('[data-reset]');
  await click('[data-note="01-k01"]');
  await p.fill('textarea','重算条件\n本地文件');
  await p.keyboard.press('Control+Enter');
  await click('[data-note="01-q01"]');
  await p.fill('[id="note-01-q01"] textarea','<A> & B');
  await click('#notebook');
  const download=p.waitForEvent('download');
  await click('#exportNotes');
  const md=fs.readFileSync(await (await download).path(),'utf8');
  assert.ok(md.includes('重算条件\n    本地文件') && md.includes('<A> & B'));
  await click('#close');
  await click('[data-jump="01-q05"]');
  await p.waitForTimeout(300);
  const lastOffset=()=>p.locator('[id="01-q05"]').evaluate(el=>el.getBoundingClientRect().top);
  const saved=await lastOffset();
  await p.reload();
  assert.ok(Math.abs(saved-await lastOffset())<=1,'restore scroll position');
  assert.equal(await count('[aria-current][data-jump="01-q05"]'),1);
  assert.equal(await count('.explain[open]'),0);
  assert.equal(await count('.choices :checked'),1);
  assert.equal(await count('.result'),0);
  await click('#settings');
  await click('[name=map][value=hide]');
  await click('#displayForm .primary');
  assert.equal(await count('details.map'),0);
  await click('#scope');
  await click('#multi');
  await click('[name=chapter][value="10"]');
  await click('#applyScope');
  assert.equal(await count('article'),2);
  assert.ok(await count('details.map')>0);
  await click('#settings');
  await click('[name=explain][value=open]');
  await click('#displayForm .primary');
  await click('#scope');
  await click('[data-all]');
  assert.equal(await count('details.explain:not([open])'),0);
  await click('#filter');
  await p.selectOption('select','0');
  await click('[name=source][value=mock]');
  await click('[name=status][value=done]');
  await click('#filterForm .primary');
  assert.equal(await count('.qLink'),1);
  await p.goto(url+'#10');
  assert.equal(await count('.question'),7);
  await click('#notebook');
  await click('[data-find="01-q01"]');
  assert.equal(await p.inputValue('textarea'),'<A> & B');
  assert.equal(await count('.mark :checked'),1);
  assert.equal(await count('details.map'),0);
  await click('footer [data-route=class]');
  assert.equal(await count('.question'),4);
  await click('#overview');
  await inventory(p,true);
  await ctx.close();
  console.log('Offline interaction, progress, resume, note export, preferences and routes passed');
}
async function mobile(browser,url){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await ctx.newPage();
  inspect(p);
  const tap=s=>p.locator(s).first().tap();
  await p.goto(url+'#10');
  assert.ok(await p.locator('#sidebar').isHidden());
  await noOverflow(p);
  await snap(p,'mobile');
  await tap('#toggle');
  await tap('[data-jump="10-k02"]');
  assert.ok(await p.locator('#sidebar').isHidden());
  await tap('[id="10-k02"] .map summary');
  assert.ok(await p.locator('[id="10-k02"] .tableScroll').evaluate(el=>el.scrollWidth>el.clientWidth));
  await noOverflow(p);
  await snap(p,'mobile-table');
  await tap('[id="10-k02-fig"] summary');
  await tap('[data-zoom="10-k02"]');
  await tap('.zoom');
  assert.ok(await p.locator('.zoom.full img').evaluate(el=>el.naturalWidth>0));
  await tap('#close');
  await p.goto(url+'#rpc');
  assert.ok(await p.locator('.result.answer').isHidden());
  await tap('[data-show="answer"]');
  assert.equal(await p.locator('tbody tr').count(),10);
  await tap('[data-show="map"]');
  assert.ok(await p.locator('.preview img').evaluate(el=>el.naturalWidth>0));
  await snap(p,'rpc');
  await tap('.preview');
  await tap('.zoom');
  await tap('#close');
  await p.goto(url+'#class');
  await tap('#toggle');
  await tap('[data-jump="class-q15"]');
  await tap('[data-pick="class-q15"][value=B]');
  await tap('[data-check="class-q15"]');
  await noOverflow(p);
  await snap(p,'mobile-choice');
  await p.goto(url+'#all');
  await inventory(p,false);
  await tap('#settings');
  await tap('[data-set=open]');
  await tap('#displayForm .primary');
  for(const width of [320,390,768,820,1024]){
    await p.setViewportSize({width,height:800});
    await noOverflow(p);
  }
  await p.setViewportSize({width:320,height:640});
  for(const s of ['#scope','#filter','#settings']){
    await tap(s);
    await noOverflow(p);
    await snap(p,'small-'+s.slice(1));
    await tap('#close');
  }
  await ctx.close();
  console.log('HTTP subpath, touch drawer, RPC, tables, zoom, 320–1024 px passed');
}
async function web(browser,url){
  const ctx=await browser.newContext({viewport:{width:1280,height:800}});
  const p=await ctx.newPage();
  inspect(p);
  await p.goto(url+'#group-1');
  assert.equal(await p.locator('article').count(),3);
  await p.locator('#reader').evaluate(el=>el.scrollTop=document.getElementById('02-k01').offsetTop);
  await p.waitForSelector('[aria-current][data-jump="02-k01"]');
  await p.click('#settings');
  await p.click('[data-set=open]');
  await p.click('#displayForm .primary');
  assert.equal(await p.locator('.result').count(),0);
  await p.click('#settings');
  await p.click('[data-set=default]');
  await p.click('#displayForm .primary');
  await p.goto(url+'#mock');
  assert.equal(await p.locator('.question').count(),113);
  await p.goto(url+'#extra');
  assert.equal(await p.locator('.question').count(),2);
  await p.goto(url+'#12-k02');
  await p.click('[id="12-k02-fig"] summary');
  await p.waitForFunction(()=>document.querySelector('.formula img')?.naturalWidth>0);
  await snap(p,'web-formula');
  await noOverflow(p);
  await ctx.close();
  console.log('Desktop HTTP, deep links, scroll tracking, formula and protected answers passed');
}
async function run(){
  const server=http.createServer((req,res)=>{
    if(req.url!==base && req.url!==base+'index.html'){res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type','text/html;charset=utf-8');
    fs.createReadStream(file).pipe(res);
  });
  const browser=await chromium.launch({channel:'chrome'});
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+base;
    await desktop(browser,pathToFileURL(file).href);
    await web(browser,url+'index.html');
    await mobile(browser,url);
    assert.deepEqual(errors,[]);
  }finally{server.close();await browser.close();}
}
run().catch(e=>{console.error(e,errors);process.exitCode=1;});
