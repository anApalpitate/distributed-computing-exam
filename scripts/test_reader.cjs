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
async function inventory(p){
  await p.click('#overview');
  await p.click('[data-pool=all]');
  const result=await p.evaluate(()=>{
    const lib=JSON.parse(document.getElementById('library').textContent);
    const qs=lib.chapters.flatMap(c=>c.topics.flatMap(t=>t.questions.map(q=>({...q,topic:t.id}))));
    const errors=[];
    let count=0;
    for(const q of qs){
      const link=document.querySelector('#toc [data-jump="'+q.id+'"]');
      link.click();
      const el=document.getElementById(q.id);
      if(!el||el.querySelector('.prompt strong').textContent!==q.name) throw Error('missing '+q.id);
      if(!link.querySelector('[data-saved]')||!link.querySelector('[data-noted]')||!el.querySelector('[data-favorite]')) errors.push(q.id);
      const actions=document.querySelectorAll('.pageTurn [data-theory]');
      if(actions.length!==1||actions[0].dataset.theory!==q.topic) errors.push(q.id+' lesson link');
      if(el.querySelector('.result:not([hidden])')) errors.push(q.id+' spoiler');
      if(!q.choices) continue;
      const inputs=[...el.querySelectorAll('.choices input')];
      if(inputs.map(i=>i.value).join('')!==(q.id==='class-q15'?'ABC':'ABCD')) errors.push(q.id+' options');
      for(const input of inputs)if(input.nextElementSibling.nextElementSibling.textContent!==q.choices[input.value])errors.push(q.id+' order');
      inputs.find(i=>i.value===q.correct).click();
      if(el.querySelector('.result')) errors.push(q.id+' before check');
      el.querySelector('[data-check]').click();
      if(!el.querySelector('[data-mark]:checked')||!link.classList.contains('done'))errors.push(q.id+' mastery');
      if(!el.querySelector('.right')||!el.querySelector('.result.answer').textContent.endsWith(q.choices[q.correct])||
        !el.querySelector('.result.analysis').textContent.trim())errors.push(q.id+' grading');
      const rows=[...el.querySelectorAll('.result.analysis [data-reason]')];
      const order=[q.correct,...Object.keys(q.choices).filter(k=>k!==q.correct)];
      if(rows.length!==order.length||rows.some((r,i)=>r.dataset.reason!==order[i]||
        !r.textContent.includes(q.analysis[order[i]].replaceAll('`',''))||
        r.classList.contains('reasonKey')!==(i===0)||r.classList.contains('reasonMiss'))) errors.push(q.id+' reasons');
      if(q.id==='01-q03'&&(!rows[0].textContent.includes('未取数')||
        !rows.find(r=>r.dataset.reason==='C').textContent.includes('已取到'))) errors.push(q.id+' Reduce cases');
      count++;
    }
    return {errors,count,total:qs.length};
  });
  assert.deepEqual(result,{errors:[],count:205,total:208});
}
async function desktop(browser,url){
  const ctx=await browser.newContext({offline:true});
  const p=await ctx.newPage();inspect(p);
  await p.goto(url+'#01');
  await p.click('[data-note="01-k02"]');await p.fill('textarea','<A> & B');
  await p.click('#mine');await p.click('[data-personal=notes]');
  const pending=p.waitForEvent('download');await p.click('#exportNotes');
  assert.ok(fs.readFileSync(await (await pending).path(),'utf8').includes('<A> & B'));
  await p.click('#close');
  await p.click('#learn');await p.click('#multi');
  await p.check('input[name=chapter][value="02"]');await p.click('#applyScope');
  assert.equal(await p.locator('article').count(),2);
  await inventory(p);
  await ctx.close();
  console.log('All 208 questions, grading, multi-select and export passed');
}
async function expand(p){
  await p.evaluate(()=>document.querySelectorAll('#paper details').forEach(el=>el.open=true));
}
const workedTopics=['01-k02','03-k04','10-k02','13-k03'];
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
    check(labels.length===3*all('.drawing .unit').length&&labels.length>0&&Math.min(...labels)>=12,'architecture label too small');
    const body=document.querySelector('.prose');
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
  assert.equal(result.tables,32+workedTopics.length); // Include each in-body worked table.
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
  await p.waitForTimeout(200);
  const anchor=()=>p.locator('[id="10-k02"]').evaluate(el=>el.getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom);
  const gap=await anchor();
  for(const viewport of [{width:844,height:390},{width:390,height:844}]){
    await p.setViewportSize(viewport);
    await p.waitForFunction(g=>Math.abs(document.getElementById('10-k02').getBoundingClientRect().top-
      document.querySelector('header').getBoundingClientRect().bottom-g)<6,gap);
    assert.ok(Math.abs(await anchor()-gap)<6,'preserve the reading anchor after rotation');
  }
  await expand(p);
  assert.ok(await p.locator('[id="10-k02"] .map .tableScroll').isVisible());
  const grid=p.locator('[id="10-k02"] .map .tableScroll');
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
  await expand(p);
  for(const width of [320,390,768,820,1024]){
    await p.setViewportSize({width,height:800});
    await noOverflow(p);
    if(width<=390) await readingLayout(p);
  }
  await p.setViewportSize({width:320,height:640});
  for(const s of ['#scope','#settings']){
    await tap('#toggle');await tap(s);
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
  assert.equal(await p.locator('.result').count(),0);
  await p.goto(url+'#mock');
  assert.equal(await p.locator('.qLink').count(),113);
  await p.goto(url+'#extra');
  assert.equal(await p.locator('.qLink').count(),2);
  await p.goto(url+'#12-k02');await expand(p);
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
      const {graph,events,views}=c.diagrams,seen=new Set();
      const player=walkPlayers.get(root);
      check(!find('[data-pick-step],[data-map],[data-delta],[data-show-step]'),c.id+' no step picker');
      const replay=views.filter(v=>v.replay);
      check(replay.length<=2&&list('[data-revisit]').length===replay.length,c.id+' replay count');
      for(const v of replay){
        find('[data-revisit="'+v.start+'"]').click();
        check(+root.dataset.at===v.start&&find('.mapNote').textContent===v.note,c.id+' revisit '+v.title);
      }
      // Inspect every frame, including those without a user-facing shortcut.
      for(const [i,evt] of events.entries()){
        player.seek(i,'arch');
        const view=views.findLast(v=>v.start<=i);
        const keys=view.rows.join('').replaceAll('.','').split('').sort();
        const nodes=list('.unit'),id=c.id+' step '+i;
        check(find('.phase').textContent===view.title&&find('.mapNote').textContent===view.note,id+' active map');
        check(nodes.map(n=>n.dataset.node).sort().join()===keys.join(),id+' map members');
        check(list('.keyNode.on').map(n=>n.dataset.node).sort().join()===[...evt.primary].sort().join(),id+' primary');
        check([...evt.primary].every(k=>find('.walkTitle').textContent.includes(graph[k].name)),id+' focus label');
        const rects=nodes.map(node=>{
          const key=node.dataset.node,n=graph[key];
          seen.add(key);
          const r=node.querySelector('rect[stroke]').getBoundingClientRect();
          check(node.querySelector('text').textContent===n.category,id+' category '+key);
          for(const row of node.querySelectorAll('text')){
            const t=row.getBoundingClientRect();
            check(t.left>=r.left-1 && t.right<=r.right+1 && t.top>=r.top-1 && t.bottom<=r.bottom+1,id+' label '+row.textContent);
            check(parseFloat(row.getAttribute('font-size'))*row.getScreenCTM().a>=12,id+' small label '+row.textContent);
          }
          return r;
        });
        const edges=new Set();
        for(const path of evt.paths){
          const way=path.replace('!','');
          for(let j=1;j<way.length;j++) edges.add(way.slice(j-1,j+1));
        }
        const paths=list('.componentMap>path[stroke]');
        check(paths.length===edges.size,id+' arrow count');
        const segments=[];
        const side=(a,b,p)=>Math.sign((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x));
        for(const [j,route] of paths.entries()){
          const length=route.getTotalLength(),ctm=route.getScreenCTM();
          const at=d=>route.getPointAtLength(d).matrixTransform(ctm);
          const near=({x,y})=>rects.map((r,i)=>[Math.hypot(Math.max(0,r.left-x,x-r.right),Math.max(0,r.top-y,y-r.bottom)),nodes[i].dataset.node]).sort((a,b)=>a[0]-b[0])[0][1];
          const a=at(0),b=at(length);
          check(near(a)+near(b)===[...edges][j],id+' arrow direction '+j);
          for(const [u,v] of segments){
            check(!(side(a,b,u)*side(a,b,v)<0 && side(u,v,a)*side(u,v,b)<0),id+' crossing');
          }
          segments.push([a,b]);
          for(let k=0;k<=length;k+=4){
            const pt=at(k);
            check(!rects.some(r=>pt.x>r.left+2 && pt.x<r.right-2 && pt.y>r.top+2 && pt.y<r.bottom-2),id+' connector');
          }
        }
        check(Number(root.dataset.stepId)===evt.id&&find('.walkTitle').textContent.includes(evt.action),c.id+' action '+i);
        for(const node of list('.unit')){
          check(node.classList.contains('on')===evt.paths.some(v=>v.includes(node.dataset.node)),c.id+' highlight '+i);
        }
        check(find('.stepText p').textContent===evt.detail && find('[data-to-text]').dataset.toText===evt.key,c.id+' detail '+i);
        const pages=evt.page===evt.end?String(evt.page):evt.page+'–'+evt.end;
        check(find('.walkPages').textContent==='本步依据 · 第 '+pages+' 页',c.id+' reference '+i);
        check((find('.walkPages a')?.getAttribute('href')??null)===(location.protocol==='file:'?c.pdf+'#page='+evt.page:null),c.id+' PDF '+i);
        cases++;
      }
      check([...seen].sort().join()===Object.keys(graph).sort().join(),c.id+' all components');
      find('[data-focus-links]').click();
      check(!find('.unit:not(.on)')&&find('.unit.on'),c.id+' only active components');
      find('[data-focus-links]').click();
      find('[data-view-name="seq"]').click();
      check(list('.event').length===events.length && find('.event.on').dataset.event==events.length-1,c.id+' lanes');
      for(const [i,evt] of events.entries()){
        player.seek(i,'seq');
        check(find('.event.on').dataset.event==i && find('.stepText p').textContent===evt.detail,c.id+' step '+i);
        const row=find('.event.on > rect').getBoundingClientRect();
        check(row.top>=find('.laneNames').getBoundingClientRect().bottom-1 &&
              row.bottom<=find('.board').getBoundingClientRect().bottom+1,c.id+' hidden step '+i);
      }
      check(find('.walkCount').textContent===events.length+' / '+events.length,c.id+' last');
      find('[data-view-name="roles"]').click();
      for(const [key,n] of Object.entries(graph)){
        const row=find('[data-component="'+key+'"]');
        const ids=events.flatMap((evt,i)=>evt.paths.some(path=>path.includes(key))?[i]:[]);
        check(row?.textContent.includes(n.role)&&row.classList.contains('on')===ids.includes(events.length-1),
          c.id+' role '+key);
        check(!row.querySelector('button'),c.id+' no numbered links '+key);
      }
      find('[data-view-name="arch"]').click();
      check(root.dataset.view==='arch'&&find('.unit.on'),c.id+' component view');
      check(+root.dataset.at===events.length-1,c.id+' sync');
      player.seek(0);
      check(root.scrollWidth<=root.clientWidth+1,c.id+' overflow');
    }
    return {bad,cases};
  });
  assert.deepEqual(result.bad,[]);
  console.log(mobile?'Phone':'Desktop',result.cases,'diagram events, all nodes, text, connectors, topic links and sequence switching passed');
  const click=s=>mobile?p.locator(s).first().tap():p.locator(s).first().click();
  const walk='#reader .walk[data-id="01"] ';
  await click(walk+'[data-node="d"]');
  assert.equal(await p.getAttribute(walk.trim(),'data-at'),'0');
  await click(walk+'[data-revisit="7"]');
  await click(walk+'[data-view-name="seq"]');
  await click(walk+'[data-expand]');
  await click('dialog [data-magnify]');
  assert.ok(await p.locator('dialog .magnified').isVisible());
  assert.equal(await p.getAttribute('dialog .walk','data-at'),'7');
  await click('dialog [data-to-text]');
  assert.equal(await p.getAttribute('#toc [aria-current]','data-jump'),'01-k03');
  await click('[id="01-k03"] [data-trace]');
  assert.equal(await p.getAttribute(walk.trim(),'data-at'),'7');
  await click(walk+'[data-view-name="arch"]');
  await click(walk+'[data-restart]');
  assert.equal(await p.getAttribute(walk.trim(),'data-at'),'0');
  await click(walk+'[data-play]');
  assert.equal(await p.getAttribute(walk.trim(),'data-playback'),'paused');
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
  assert.equal(await p.locator('.walk').count(),22);
  assert.equal(await p.locator('.digest').count(),22);
  assert.equal(await p.locator('.readingKey').count(),1);
  const limits=p.locator('[id="03-k03"] .lessonList');
  assert.equal(await limits.locator('ul>li').count(),3);
  assert.equal(await limits.locator('[data-gloss="时间戳"]').count(),1);
  assert.equal(await limits.locator('li code').textContent(),'TT.now().latest');
  assert.equal(await limits.locator('li .math').count(),3);
  const lookup=p.locator('[id="02-k02"] .lessonList ol>li');
  assert.deepEqual(await lookup.locator('strong').allTextContents(),
    ['读 Chubby 文件','查根 tablet','查元数据分片','读新闻行']);
  assert.match(await p.locator('[id="02-k03"] .prose p').first().innerText(),/直接发给负责该分片的 tablet 服务器/);
  assert.equal(await p.locator('.lessonList:not([data-read-block][id])').count(),0);
  assert.equal(await p.locator('article:has(.paperOverview):has(.story .concept)').count(),22);
  assert.equal(await p.locator('[id="18-k04"] code').filter({hasText:'__syncthreads()'}).first().textContent(),'__syncthreads()');
  assert.ok((await p.locator('[id="03-k03"] .math').allTextContents()).includes('s = 108'));
  assert.equal(await p.locator('.rpcMove code').first().textContent(),'getPrice(42)');
  assert.doesNotMatch((await p.locator('.prose').allTextContents()).join(' '),/\*\*|\x60|\$/);
  assert.equal(await p.locator('.prose :is(code,.math) [data-gloss]').count(),0);
  await expand(p);
  await illustrations(p,mobile);
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('.workedFigure .preview img')).every(img=>img.naturalWidth>0));
  assert.equal(await p.locator('.workedFigure .preview img').count(),7);
  if(!mobile){
    for(const id of ['03-k03','10-k03','16-k02','18-k05']){
      await p.locator('[data-zoom="'+id+'"]').screenshot({path:path.join(output,id+'.png')});
    }
  }
  assert.equal(await p.locator('.story .example').count(),105);
  assert.equal(await p.locator('.finish').count(),22);
  assert.equal(await p.locator('.paperOverview').count(),22);
  assert.equal(await p.locator('.paperEvidence').count(),22);
  assert.deepEqual(await p.locator('.prose .worked table').evaluateAll(tables=>
    tables.map(table=>table.closest('.story').id)),workedTopics);
  const transfer=p.locator('[id="03-k04"]');
  assert.ok(await transfer.evaluate(t=>t.querySelector('.vPanel').compareDocumentPosition(
    t.querySelector('h4')) & Node.DOCUMENT_POSITION_FOLLOWING));
  assert.deepEqual(await transfer.locator('.worked tbody tr:last-child td').allTextContents(),['4','','写入 800']);
  assert.match(await p.locator('[id="03-k05"] .prose').innerText(),/安全时间达到 112/);
  assert.equal(await p.locator('.question').count(),0);
  await noOverflow(p);
  const problems=await p.evaluate(()=>{
    const bad=[];
    for(const c of JSON.parse(document.getElementById('library').textContent).chapters.filter(c=>c.file)){
      const actual=[...document.querySelectorAll('article[data-chapter="'+c.id+'"] .story')].map(el=>el.id);
      if(actual.join()!==c.order.join()) bad.push(c.id);
      for(const id of c.order){
        document.querySelector('#toc [data-jump="'+id+'"]').click();
        if(!document.getElementById(id).querySelector('.prose p')||
          document.querySelector('#toc [aria-current]')?.dataset.jump!==id) bad.push(id);
      }
    }
    return bad;
  });
  assert.deepEqual(problems,[]);
  const ids=mobile?['01','10','21']:Array.from({length:22},(_,i)=>String(i+1).padStart(2,'0'));
  for(const id of ids){
    await p.goto(url+'#'+id);
    await p.waitForSelector('article[data-chapter="'+id+'"] .lead');
    const n=await p.locator('.story').count();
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
  await click('[data-drill]');
  assert.equal(await p.locator('.story').count(),0);
  assert.equal(await p.locator('.qLink').count(),9);
  await click('[data-filter]');
  await click('[name=status][value=done]');
  await click('#filterForm .primary');
  assert.equal(await p.locator('.question').count(),0);
  await click('#learn');
  assert.equal(await p.locator('.topicLink').count(),5);
  await click('[id="01-k02"] [data-drill="01"]');
  assert.equal(await p.locator('.qLink').count(),9);
  await click('[data-theory]');
  await click('#theoryReturn');
  assert.equal(await p.locator('.qLink').count(),9);
  await click('#learn');
  await p.goto(url+'#04');
  await click('[data-related="rpc-k01"]');
  assert.equal(await p.locator('.prose tbody tr').count(),10);
  await click('#theoryReturn');
  assert.equal(await p.locator('.chapter').getAttribute('id'),'04');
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
  await click('#mine');
  assert.equal(await p.locator('.savedEntry').count(),0);
  await click('#close');
  await note('01-k01','术语的区别');
  await click('[id="01-k01-case"] summary');
  await marked('01-k01',true);
  await click('[id="01-k01"] [data-drill="01"]');
  await star(q);
  await click('[data-pick="01-q01"][value="D"]');
  await click('[data-check="01-q01"]');
  await note(q,'补记一个前提');
  assert.equal(await p.locator('[data-favorite="01-q01"][aria-pressed=true]').count(),1);
  assert.ok(await p.isChecked('[data-mark="01-q01"]'));
  await p.goto(url+'#class-q15');
  await star(klass);
  await note(klass,'原图只到 C');
  await click('[data-mark="class-q15"]');
  await p.reload();
  assert.equal(await p.getAttribute('#mine','data-saved'),'2');
  assert.equal(await p.getAttribute('#mine','data-notes'),'3');
  await marked(klass,true);
  const row='#toc [data-jump="class-q15"]';
  assert.equal(await p.locator(row+' use[href="#i-star"]').count(),1);
  assert.equal(await p.locator(row+' .savedIcon:not([hidden])').count(),1);
  assert.ok(await p.isChecked('[data-mark="class-q15"]'));
  const fill=await p.locator('[data-favorite="class-q15"] svg').evaluate(el=>getComputedStyle(el).fill);
  assert.notEqual(fill,'none');
  await click('#mine');
  assert.equal(await p.locator('.favoritesPanel h3').count(),2);
  await noOverflow(p);
  await snap(p,phone?'saved-list-phone':'saved-list');
  await click('[data-go="01-q01"]');
  assert.ok(await p.locator('[data-pick="01-q01"][value=D]').isChecked());
  assert.ok(await p.locator('[id="01-q01"] .prompt strong').isVisible());
  assert.equal(await p.locator('#toc [data-noted="01-k01"]:not([hidden])').count(),1);
  await marked(q,true);
  assert.ok(await p.isChecked('[data-mark="01-q01"]'));
  await click('[data-mark="01-q01"]'); // Return it to the unmastered filter.
  await p.goto(url+'#rpc');
  await star('rpc-q01');
  await p.goto(url+'#extra');
  await star('more-q01');
  await click('#mine');
  await click('#reviewSaved');
  assert.equal(await p.locator('.qLink').count(),4);
  await click('[data-filter]');
  await p.selectOption('[name=range]','0');
  await click('[name=status][value=todo]');
  await click('[name=source][value=mock]');
  assert.ok(await p.isChecked('[name=collection][value=saved]'));
  await click('#filterForm .primary');
  assert.equal(await p.locator('.question').count(),1);
  await click('[data-check="01-q01"]');
  assert.ok(!await p.isChecked('[data-mark="01-q01"]'));
  await click('[data-note="01-q01"]');
  const top=()=>p.locator('#reader').evaluate(el=>el.scrollTop);
  await p.locator('[data-favorite="01-q01"]').scrollIntoViewIfNeeded();
  const before=await top();
  await snap(p,phone?'saved-phone':'saved');
  await star(q);
  assert.equal(await top(),before);
  assert.equal(await p.getAttribute('#mine','data-saved'),'3');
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
  assert.equal(await p.locator('.qLink').count(),3);
  await p.reload();
  assert.equal(await p.locator('.qLink').count(),3);
  await p.goto(url+'#class-q15');
  await marked(klass,true);
  await p.goto(url+'#01');
  await note('01-k01','');
  await p.reload();
  await marked('01-k01',false);
  assert.equal(await p.getAttribute('#mine','data-notes'),'1');
  assert.equal(await p.getAttribute('#mine','data-saved'),'3');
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
  if(await p.locator('#learn').count()){
    await p.click('[data-note="01-k03"]');
    await p.fill('textarea','旧讲稿的段落笔记');
    await p.keyboard.press('Control+Enter');
    if(await p.locator('[data-section="01-k03"]').count()){
      await p.click('[data-section="01-k03"]');
    }else{
      await p.click('[id="01-k03"] [data-drill="01"]');
      await p.click('[data-cards]');
      await p.click('.cardGrid [data-go="01-q03"]');
    }
    await p.click('[data-pick="01-q03"][value=A]');
    await p.click('[data-check="01-q03"]');
    await p.click('[data-favorite="01-q03"]');
    await p.check('[data-mark="01-q03"]');
    await p.goto(url+'#01-k03');
    await p.locator('[id="01-k03-p1"],[id="01-k03-body-0"]').first().evaluate(el=>el.scrollIntoView());
    await p.waitForTimeout(350);
    await p.reload();
    await p.waitForSelector('[aria-current][data-jump="01-k03"]');
    await p.click('[data-note="01-k03"]');
    assert.equal(await p.inputValue('textarea'),'旧讲稿的段落笔记');
    await p.goto(url+'#01-q03');
    assert.ok(await p.isChecked('[data-mark="01-q03"]'));
    assert.ok(await p.isChecked('[data-pick="01-q03"][value=A]'));
    assert.equal(await p.getAttribute('[data-favorite="01-q03"]','aria-pressed'),'true');
    assert.equal(await p.textContent('#mistakeCount'),'1');
    await ctx.close();
    console.log('Prior single-question reader: changed paragraph → stable topic, note, mistake, mark and bookmark passed');
    return;
  }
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
  assert.equal(await p.locator('#toc [data-noted="01-k03"]:not([hidden])').count(),1);
  assert.ok(await p.isChecked('[data-mark="01-q03"]'));
  assert.ok(await p.isChecked('[data-pick="01-q03"][value="D"]'));
  assert.equal(await p.locator('[data-favorite="01-q03"]').getAttribute('aria-pressed'),String(hasBookmarks));
  assert.equal(await p.textContent('#mistakeCount'),'');
  await p.click('#mine');await p.click('[data-personal=notes]');
  await p.click('[data-find="01-k03"]');
  assert.equal(await p.locator('.story').count(),5);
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
