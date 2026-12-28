// Optional browser checks. Run from the repository root with playwright-core and Chrome.
const {chromium} = require('playwright-core');
const studyTools = require('./test_review_tools.cjs');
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
      const link=document.querySelector('#toc [data-jump="'+q.id+'"]');
      if(el?.querySelector('[data-favorite]')?.dataset.favorite!==q.id ||
         link?.querySelector('[data-saved]')?.dataset.saved!==q.id) errors.push(q.id+' bookmark');
      if(el?.querySelector(':scope > [data-noted]')?.dataset.noted!==q.id ||
         link?.querySelector('[data-noted]')?.dataset.noted!==q.id) errors.push(q.id+' note markers');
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
  assert.equal(data.count,205);
  assert.equal(data.duplicates,0);
  assert.equal(data.toc,208);
  assert.equal(data.topics,108);
  assert.equal(data.marks,offline?1:0);
  // The two supplemental explanations cite the same sources as their classroom answers.
  assert.equal(new Set(data.foreign).size,2);
  assert.equal(data.foreign.length,offline?2:4);
  if(offline){
    assert.equal(data.pdf.filter(url=>url.includes('#page=')).length>=201,true);
    for(const url of data.pdf) assert.ok(fs.existsSync(new URL(url)),url);
  }else assert.equal(data.pdf.length,0);
  console.log('All 205 choices graded, 208 TOC entries, unique IDs, PDF links:',data.pdf.length);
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
  assert.equal(await count('.explain[open]'),5);
  assert.equal(await count('.work[open]'),0);
  await click('.explain summary');
  assert.equal(await count('.explain[open]'),4);
  if(await p.locator('[data-jump="01-q01"]').first().isHidden()) await click('[data-list="01-k01"]');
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
  if(await p.locator('[data-jump="01-q01"]').first().isHidden()) await click('[data-list="01-k01"]');
  await click('[data-jump="01-q01"]');
  const before=await top();
  await click('[data-mark="01-q01"]');
  assert.equal(await top(),before);
  assert.equal(await count('.question'),9);
  assert.equal(await p.innerText('#progress'),'手动掌握 1 / 9');
  await click('[data-refresh]');
  assert.equal(await count('.question'),8);
  await click('[data-reset]');
  await click('[data-note="01-k01"]');
  await p.fill('textarea','重算条件\n本地文件');
  await p.keyboard.press('Control+Enter');
  if(await p.locator('[data-jump="01-q01"]').first().isHidden()) await click('[data-list="01-k01"]');
  await click('[data-jump="01-q01"]');
  await click('[data-note="01-q01"]');
  await p.fill('[id="note-01-q01"] textarea','<A> & B');
  await click('#notebook');
  const download=p.waitForEvent('download');
  await click('#exportNotes');
  const md=fs.readFileSync(await (await download).path(),'utf8');
  assert.ok(md.includes('重算条件\n    本地文件') && md.includes('<A> & B'));
  await click('#close');
  await click('[data-list="01-k05"]');
  await click('[data-jump="01-q05"]');
  await p.waitForTimeout(300);
  const lastOffset=()=>p.locator('[id="01-q05"]').evaluate(el=>el.getBoundingClientRect().top);
  const saved=await lastOffset();
  await p.reload();
  assert.ok(Math.abs(saved-await lastOffset())<=1,'restore scroll position');
  assert.equal(await count('[aria-current][data-jump="01-q05"]'),1);
  assert.equal(await count('.explain[open]'),5);
  assert.equal(await count('.choices :checked'),1);
  assert.equal(await count('.result'),0);
  await click('#settings');
  await click('.fineSettings summary');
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
  await click('.fineSettings summary');
  await click('[name=explain][value=fold]');
  await click('#displayForm .primary');
  await click('#scope');
  await click('[data-all]');
  assert.equal(await count('details.explain[open]'),0);
  await click('#filter');
  await p.selectOption('select','0');
  await click('[name=source][value=mock]');
  await click('[name=status][value=done]');
  await click('#filterForm .primary');
  assert.equal(await count('.qLink'),1);
  await p.goto(url+'#10');
  assert.equal(await count('.question'),11);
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
async function readingLayout(p){
  // Check the rendered layout and data at phone sizes. A tablet can use the wide table.
  const result=await p.evaluate(()=>{
    const all=s=>[...document.querySelectorAll(s)];
    const bad=[];
    const check=(ok,name)=>{if(!ok) bad.push(name);};
    const norm=s=>s.replace(/[\s·]/g,'');
    for(const el of all('.tableScroll,.phoneArt,.tile,.walk,.question,.actions,.readingTools,.primer,.hero,.links,.tocGroup')){
      if(el.clientWidth) check(el.scrollWidth<=el.clientWidth+1,el.className+' overflow');
    }
    const labels=all('.drawing .unit text').map(n=>parseFloat(n.getAttribute('font-size'))*n.getScreenCTM().a);
    check(labels.length>350&&Math.min(...labels)>=12,'architecture label too small');
    const body=document.querySelector('.core>.copy');
    check(parseFloat(getComputedStyle(body).fontSize)>=17,'body type too small');
    const art=all('.preview .phoneArt');
    check(art.length===6,'missing phone figures');
    for(const fig of art){
      check(fig.offsetWidth>240,'figure hidden');
      const original=fig.parentElement.querySelector('img');
      if(original.src.startsWith('data:image/svg')){
        const bytes=Uint8Array.from(atob(original.src.split(',')[1]),c=>c.charCodeAt(0));
        const doc=new DOMParser().parseFromString(new TextDecoder().decode(bytes),'image/svg+xml');
        const labels=[...doc.querySelectorAll('text')].slice(1).map(t=>norm(t.textContent));
        const visible=norm(fig.innerText);
        check(labels.every(s=>visible.includes(s)),original.alt+' missing caption');
      }else{
        check([...fig.children].every(e=>e.offsetHeight>30&&getComputedStyle(e).backgroundImage.startsWith('url(')),original.alt+' empty');
      }
    }
    for(const tick of all('.artScale span')) check(tick.offsetHeight<32,'wrapped numeric tick');
    const grids=all('#paper .tableScroll');
    for(const grid of grids){
      check(['grid','rows','rpc'].includes(grid.dataset.layout),'table not adapted');
      check(grid.querySelectorAll('td').length>0,'missing cells');
    }
    return {bad,tables:grids.length};
  });
  assert.deepEqual(result.bad,[]);
  // The two classroom explanations repeat tables already used in the supplemental lessons.
  assert.equal(result.tables,34);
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
  await p.waitForSelector('#studyBar',{state:'hidden'});
  const anchor=()=>p.locator('[id="10-k02"]').evaluate(el=>el.getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom);
  const gap=await anchor();
  for(const viewport of [{width:844,height:390},{width:390,height:844}]){
    await p.setViewportSize(viewport);
    await p.waitForFunction(g=>Math.abs(document.getElementById('10-k02').getBoundingClientRect().top-
      document.querySelector('header').getBoundingClientRect().bottom-g)<6,gap);
    assert.ok(Math.abs(await anchor()-gap)<6,'preserve the reading anchor after rotation');
  }
  assert.ok(await p.locator('[id="10-k02"] .map .tableScroll').isVisible());
  const grid=p.locator('[id="10-k02"] .tableScroll');
  assert.equal(await grid.getAttribute('data-layout'),'grid');
  assert.ok(await grid.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.equal(await grid.locator('tbody tr:nth-child(2) td:nth-child(3)').innerText(),'2');
  const stacked=p.locator('[id="10-k01"] .tableScroll');
  assert.equal(await stacked.getAttribute('data-layout'),'rows');
  assert.ok(await stacked.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await noOverflow(p);
  await snap(p,'mobile-table');
  assert.ok(await p.locator('[id="10-k02-fig"] .splitPlates').isVisible());
  assert.equal(await p.locator('[id="10-k02-fig"] .splitPlates i').count(),2);
  await tap('[data-zoom="10-k02"]');
  assert.ok(await p.locator('.zoom.full img').evaluate(el=>el.naturalWidth>0));
  await tap('.zoom');
  assert.ok(await p.locator('.zoom:not(.full) img').isVisible());
  await tap('#close');
  await p.goto(url+'#rpc');
  assert.ok(await p.locator('.result.answer').isHidden());
  await tap('[data-show="answer"]');
  assert.equal(await p.locator('tbody tr').count(),10);
  assert.equal(await p.getAttribute('.tableScroll','data-layout'),'rpc');
  assert.ok(await p.locator('.tableScroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await tap('[data-show="map"]');
  assert.ok(await p.locator('.preview img').evaluate(el=>el.naturalWidth>0));
  await snap(p,'rpc');
  await tap('.preview');
  assert.ok(await p.locator('.zoom.full img').isVisible());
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
  await tap('.fineSettings summary');
  await tap('[data-set=open]');
  await tap('#displayForm .primary');
  for(const width of [320,390,768,820,1024]){
    await p.setViewportSize({width,height:800});
    await noOverflow(p);
    if(width<=390) await readingLayout(p);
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
  await p.click('.fineSettings summary');
  await p.click('[data-set=open]');
  await p.click('#displayForm .primary');
  assert.equal(await p.locator('.result').count(),0);
  await p.click('#settings');
  await p.click('.fineSettings summary');
  await p.click('[data-set=default]');
  await p.click('#displayForm .primary');
  await p.goto(url+'#mock');
  assert.equal(await p.locator('.question').count(),113);
  await p.goto(url+'#extra');
  assert.equal(await p.locator('.question').count(),2);
  await p.goto(url+'#12-k02');
  assert.ok(await p.locator('[id="12-k02-fig"] img').isVisible());
  await p.waitForFunction(()=>document.querySelector('.formula img')?.naturalWidth>0);
  await snap(p,'web-formula');
  await noOverflow(p);
  await ctx.close();
  console.log('Desktop HTTP, deep links, scroll tracking, formula and protected answers passed');
}
async function illustrations(p,mobile){
  const result=await p.evaluate(()=>{
    const lib=JSON.parse(document.getElementById('library').textContent).chapters.filter(c=>c.file);
    const bad=[];
    let cases=0;
    const check=(x,msg)=>{if(!x) bad.push(msg)};
    for(const c of lib){
      const root=document.querySelector('#reader .walk[data-id="'+c.id+'"]');
      const find=s=>root.querySelector(s);
      const list=s=>Array.from(root.querySelectorAll(s));
      const {graph,events}=c.diagrams;
      check(list('.unit').length===Object.keys(graph).length,c.id+' components');
      for(const n of list('.unit')){
        const r=n.querySelector('rect[stroke]').getBoundingClientRect();
        for(const row of n.querySelectorAll('text')){
          const t=row.getBoundingClientRect();
          check(t.left>=r.left-1 && t.right<=r.right+1 && t.bottom<=r.bottom+1,c.id+' label '+row.textContent);
        }
      }
      const rects=list('.unit rect[stroke]').map(n=>n.getBoundingClientRect());
      for(const route of list('svg.drawing>path[stroke]')){
        const length=route.getTotalLength(),ctm=route.getScreenCTM();
        for(let i=0;i<length;i+=4){
          const pt=route.getPointAtLength(i).matrixTransform(ctm);
          check(!rects.some(r=>pt.x>r.left+2 && pt.x<r.right-2 && pt.y>r.top+2 && pt.y<r.bottom-2),c.id+' connector');
        }
      }
      for(const [i,evt] of events.entries()){
        find('[data-pick-step="'+i+'"]').click();
        for(const node of list('.unit')){
          check(node.classList.contains('on')===evt.paths.some(v=>v.includes(node.dataset.node)),c.id+' highlight '+i);
        }
        check(find('.stepText p').textContent===evt.detail && find('[data-to-text]').dataset.toText===evt.key,c.id+' detail '+i);
        cases++;
      }
      find('[data-view-name="seq"]').click();
      check(list('.event').length===events.length && find('.event.on').dataset.event==events.length-1,c.id+' lanes');
      for(const [i,evt] of events.entries()){
        find('[data-event="'+i+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
        check(find('.event.on').dataset.event==i && find('.stepText p').textContent===evt.detail,c.id+' step '+i);
      }
      check(find('[data-delta="1"]').disabled,c.id+' last');
      find('[data-view-name="arch"]').click();
      check(find('[data-pick-step][aria-pressed=true]').dataset.pickStep==events.length-1,c.id+' sync');
      find('[data-pick-step="0"]').click();
      check(root.scrollWidth<=root.clientWidth+1,c.id+' overflow');
    }
    return {bad,cases};
  });
  assert.deepEqual(result.bad,[]);
  console.log(mobile?'Phone':'Desktop',result.cases,'diagram events, all nodes, text, connectors, topic links and sequence switching passed');
  const click=s=>mobile?p.locator(s).first().tap():p.locator(s).first().click();
  const walk='#reader .walk[data-id="01"] ';
  await click(walk+'[data-node="d"]');
  await click(walk+'[data-pick-step="5"]');
  await click(walk+'[data-view-name="seq"]');
  await click(walk+'[data-expand]');
  await click('dialog [data-magnify]');
  assert.ok(await p.locator('dialog .magnified').isVisible());
  await click('dialog [data-delta="1"]');
  await click('dialog [data-to-text]');
  assert.equal(await p.getAttribute('#toc [aria-current]','data-jump'),'01-k02');
  await click('[id="01-k02"] [data-trace]');
  assert.equal(await p.getAttribute(walk.trim(),'data-at'),'6');
  await click(walk+'[data-view-name="arch"]');
  await click(walk+'[data-delta="-1"]');
  assert.equal(await p.getAttribute(walk.trim(),'data-at'),'5');
  await noOverflow(p);
}
async function lessons(browser,url,mobile=false){
  const ctx=await browser.newContext(mobile?
    {viewport:{width:360,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:1}:
    {viewport:{width:1280,height:810},offline:url.startsWith('file:')});
  const p=await ctx.newPage();
  inspect(p);
  const click=async s=>mobile?p.locator(s).first().tap():p.locator(s).first().click();
  await p.goto(url+'#all');
  assert.equal(await p.locator('.flow').count(),22);
  await illustrations(p,mobile);
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('.topic>.map .preview img')).every(img=>img.naturalWidth>0));
  assert.equal(await p.locator('.topic>.map .preview img').count(),7);
  if(!mobile){
    for(const id of ['03-k03','10-k03','16-k02','18-k05']){
      await p.locator('[data-zoom="'+id+'"]').screenshot({path:path.join(output,id+'.png')});
    }
  }
  assert.equal(await p.locator('.flowRow').count(),105);
  assert.equal(await p.locator('.finish').count(),22);
  assert.equal(await p.locator('.core[open]').count(),105);
  assert.equal(await p.locator('.work:not([open])').count(),105);
  await noOverflow(p);
  const problems=await p.evaluate(()=>{
    const bad=[];
    const buttons=[...document.querySelectorAll('.flowRow')];
    for(const button of buttons){
      const id=button.dataset.jump;
      button.click();
      const target=document.getElementById(id);
      if(!target.querySelector('.core[open] .copy') ||
         document.querySelector('#toc [aria-current]')?.dataset.jump!==id) bad.push(id);
    }
    return bad;
  });
  assert.deepEqual(problems,[]);
  const ids=mobile?['01','10','21']:Array.from({length:22},(_,i)=>String(i+1).padStart(2,'0'));
  for(const id of ids){
    await p.goto(url+'#'+id);
    await p.waitForSelector('article[data-chapter="'+id+'"] .scenario');
    const n=await p.locator('.flowRow').count();
    if(['01','10','21'].includes(id)) await snap(p,'lecture-'+id+(mobile?'-phone':''));
    await click('[data-recite]');
    assert.equal(await p.locator('#reciteList>.checkpoint:not(.transfer)').count(),n);
    assert.equal(await p.locator('.checkpoint[open]').count(),0);
    assert.ok(await p.locator('.checkpoint h3').first().isHidden());
    assert.ok(await p.locator('.transfer p').first().isHidden());
    await noOverflow(p);
    await click('.checkpoint summary');
    const label=await p.locator('.checkpoint h3').first().innerText();
    await click('[data-reread]');
    assert.ok((await p.innerText('#reread h3')).includes(label));
    assert.ok(await p.locator('#reciteList').isHidden());
    await noOverflow(p);
    await click('[data-back]');
    assert.equal(await p.locator('.checkpoint[open]').count(),1);
    await click('.transfer>summary');
    await click('.transfer details summary');
    assert.ok(await p.locator('.transfer details p').isVisible());
    await click('[data-again]');
    assert.equal(await p.locator('.checkpoint[open]').count(),0);
    await click('[data-finish]');
    assert.equal(await p.locator('.mark :checked').count(),0);
  }
  await p.goto(url+'#01');
  await click('.readingTools [data-jump]');
  assert.equal(await p.locator('[aria-current][data-jump="01-k01"]').count(),1);
  await click('[data-drill]');
  assert.equal(await p.locator('.core').count(),0);
  assert.equal(await p.locator('.work[open]').count(),5);
  await click('[data-full="01"]');
  assert.equal(await p.locator('.core[open]').count(),5);
  await click('#filter');
  await click('[name=status][value=done]');
  await click('#filterForm .primary');
  assert.equal(await p.locator('.question').count(),0);
  assert.equal(await p.locator('.core[open]').count(),5);
  assert.equal(await p.locator('.topicLink').count(),5);
  await ctx.close();
  console.log(mobile?'Phone':'Desktop',ids.length,'recitations, 105 step links, review and empty filters passed');
}
async function collections(browser,url,phone=false){
  const ctx=await browser.newContext(phone?
    {viewport:{width:360,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:1}:
    {viewport:{width:1360,height:920},offline:url.startsWith('file:')});
  const p=await ctx.newPage();
  inspect(p);
  const click=s=>phone?p.locator(s).first().tap():p.locator(s).first().click();
  const star=id=>click('[data-favorite="'+id+'"]');
  const marked=(id,on)=>{
    const flag='[data-noted="'+id+'"]:not([hidden])';
    return Promise.all(['#toc ','#reader '].map(async root=>
      assert.equal(await p.locator(root+flag).count(),on?1:0,id+' note in '+root)));
  };
  async function note(id,text){
    await click('[data-note="'+id+'"]');
    await p.fill('[id="note-'+id+'"] textarea',text);
    await marked(id,!!text.trim());
    await click('[data-note-close="'+id+'"]');
  }
  const q='01-q01', klass='class-q15';
  await p.goto(url+'#01');
  await click('#favorites');
  assert.equal(await p.locator('.savedEntry').count(),0);
  await click('#close');
  await note('01-k01','术语的区别');
  await click('[id="01-k01-core"] summary');
  await marked('01-k01',true);
  await click('[id="01-k01-work"] summary');
  await star(q);
  await click('[data-pick="01-q01"][value="D"]');
  await click('[data-check="01-q01"]');
  await note(q,'补记一个前提');
  assert.equal(await p.locator('[data-favorite="01-q01"][aria-pressed=true]').count(),1);
  assert.ok(!await p.isChecked('[data-mark="01-q01"]'));
  await p.goto(url+'#class');
  await star(klass);
  await note(klass,'原图只到 C');
  await click('[data-mark="class-q15"]');
  await p.reload();
  assert.equal(await p.innerText('#favoriteCount'),'2');
  assert.equal(await p.innerText('#noteCount'),'3');
  await marked(klass,true);
  const row='#toc [data-jump="class-q15"]';
  assert.equal(await p.locator(row+' use[href="#i-star"]').count(),1);
  assert.equal(await p.locator(row+' .savedIcon:not([hidden])').count(),1);
  assert.ok(await p.isChecked('[data-mark="class-q15"]'));
  const fill=await p.locator('[data-favorite="class-q15"] svg').evaluate(el=>getComputedStyle(el).fill);
  assert.notEqual(fill,'none');
  await click('#favorites');
  assert.equal(await p.locator('.favoritesPanel h3').count(),2);
  await noOverflow(p);
  await snap(p,phone?'saved-list-phone':'saved-list');
  await click('[data-go="01-q01"]');
  assert.ok(await p.locator('[data-pick="01-q01"][value=D]').isChecked());
  assert.ok(await p.locator('[id="01-q01"] .prompt strong').isVisible());
  await marked('01-k01',true);
  await marked(q,true);
  await p.goto(url+'#rpc');
  await star('rpc-q01');
  await p.goto(url+'#extra');
  await star('more-q01');
  await click('#favorites');
  await click('#reviewSaved');
  assert.equal(await p.locator('.question').count(),4);
  assert.equal(await p.locator('.work[open]').count(),4);
  await click('#filter');
  await p.selectOption('[name=range]','0');
  await click('[name=status][value=todo]');
  await click('[name=source][value=mock]');
  assert.ok(await p.isChecked('[name=collection][value=saved]'));
  await click('#filterForm .primary');
  assert.equal(await p.locator('.question').count(),1);
  await click('[data-check="01-q01"]');
  await click('[data-note="01-q01"]');
  const top=()=>p.locator('#reader').evaluate(el=>el.scrollTop);
  await p.locator('[data-favorite="01-q01"]').scrollIntoViewIfNeeded();
  const before=await top();
  await snap(p,phone?'saved-phone':'saved');
  await star(q);
  assert.equal(await top(),before);
  assert.equal(await p.innerText('#favoriteCount'),'3');
  assert.equal(await p.locator('.question').count(),1);
  assert.ok(await p.isVisible('.result.analysis'));
  assert.ok(await p.isVisible('[id="note-01-q01"] textarea'));
  assert.equal(await p.inputValue('[id="note-01-q01"] textarea'),'补记一个前提');
  assert.equal(await p.locator('#toc .savedIcon:not([hidden])').count(),0);
  await p.fill('[id="note-01-q01"] textarea','  \n ');
  await marked(q,false);
  await click('[data-refresh]');
  assert.equal(await p.locator('.question').count(),0);
  await p.goto(url+'#favorites');
  assert.equal(await p.locator('.question').count(),3);
  await p.reload();
  assert.equal(await p.locator('.question').count(),3);
  await marked(klass,true);
  await p.goto(url+'#01');
  await marked(q,false);
  await note('01-k01','');
  await p.reload();
  await marked('01-k01',false);
  assert.equal(await p.innerText('#noteCount'),'1');
  assert.equal(await p.innerText('#favoriteCount'),'3');
  await noOverflow(p);
  await ctx.close();
  console.log(phone?'Phone':'Desktop','bookmarks, combined filters, note dots, jumps and deferred removal passed');
}
async function upgrade(browser,url){
  const ctx=await browser.newContext();
  const p=await ctx.newPage();
  inspect(p);
  // Install only the old application response in this isolated context.
  const old=fs.readFileSync(process.argv[2]);
  await p.route(url,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:old}),{times:1});
  await p.goto(url);
  const hasBookmarks=await p.locator('#favorites').count()>0;
  await p.click('#settings');
  if(await p.locator('.fineSettings').count()) await p.click('.fineSettings summary');
  for(const name of ['core','recap']) await p.click('[name='+name+'][value=hide]');
  await p.click('#displayForm .primary');
  await p.click('#filter');
  await p.click('[name=source][value=mock]');
  await p.click('#filterForm .primary');
  await p.click('[data-note="01-k03"]');
  await p.fill('textarea','旧版笔记\n磁盘失联');
  await p.keyboard.press('Control+Enter');
  await p.click('[data-jump="01-q03"]');
  await p.check('[data-pick="01-q03"][value="D"]');
  await p.check('[data-mark="01-q03"]');
  if(hasBookmarks) await p.click('[data-favorite="01-q03"]');
  await p.waitForTimeout(300);
  await p.reload();
  await p.waitForSelector('[aria-current][data-jump="01-q03"]');
  assert.equal(await p.locator('[data-noted="01-k03"]:not([hidden])').count(),2);
  await p.click('[data-full="01"]');
  assert.equal(await p.locator('.flowRow').count(),5);
  assert.equal(await p.locator('.core[open]').count(),5);
  assert.ok(await p.isChecked('[data-mark="01-q03"]'));
  assert.ok(await p.isChecked('[data-pick="01-q03"][value="D"]'));
  assert.equal(await p.locator('[data-favorite="01-q03"]').getAttribute('aria-pressed'),String(hasBookmarks));
  assert.equal(await p.textContent('#mistakeCount'),'');
  await p.click('#notebook');
  await p.click('[data-find="01-k03"]');
  assert.equal(await p.inputValue('textarea'),'旧版笔记\n磁盘失联');
  await ctx.close();
  console.log('Old page → current page, hidden settings, filtered position, marks, picks, notes passed');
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
    if(process.argv[2]) await upgrade(browser,url);
    await studyTools(browser,pathToFileURL(file).href);
    await studyTools(browser,url,true);
    await collections(browser,pathToFileURL(file).href);
    await collections(browser,url,true);
    await lessons(browser,pathToFileURL(file).href);
    await lessons(browser,url,true);
    await desktop(browser,pathToFileURL(file).href);
    await web(browser,url+'index.html');
    await mobile(browser,url);
    assert.deepEqual(errors,[]);
  }finally{server.close();await browser.close();}
}
run().catch(e=>{console.error(e,errors);process.exitCode=1;});
