// End-to-end regression for reading, recovery, batches and compact tools.
// Optional argument is the URL of the deployed copy. All records are disposable.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const file=path.resolve(__dirname,'../index.html');
const target=process.argv[2]||pathToFileURL(file).href;
const folder=path.resolve(__dirname,'../tmp/reader-qa/output/playwright');
fs.mkdirSync(folder,{recursive:true});

async function exercise(browser,phone){
  const desktop={width:1366,height:768}, portrait={width:390,height:844}, landscape={width:568,height:320};
  const ctx=await browser.newContext({offline:target.startsWith('file:'),hasTouch:phone,isMobile:phone,
    viewport:phone?portrait:desktop});
  try{
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(6500);
    const first=s=>p.locator(s).first();
    const tap=s=>phone?first(s).tap():first(s).click();
    const go=fragment=>p.goto(target+'#'+fragment);
    const sheet=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('distributed-computing.exam.reader.v1.sheet.v1')));
    const inView=async s=>{
      const rect=await first(s).boundingBox();
      assert.ok(rect&&rect.y>=-1&&rect.y+rect.height<=p.viewportSize().height+1,s+' '+JSON.stringify(rect));
    };
    const snap=n=>p.screenshot({path:path.join(folder,'ux-'+n+(phone?'-mobile':'')+'.png')});
    const r=await go('01');
    assert.ok((await r.body()).equals(fs.readFileSync(file)));
    await inView('.story .prose p');
    const types=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../guides/paper_types.json'),'utf8'));
    if(phone) await p.setViewportSize({width:320,height:568});
    await tap('#learn');
    assert.equal(await p.locator('#chapterList button .paperTag').count(),22);
    assert.equal(await p.locator('[data-single=rpc] .paperTag,[data-single=more] .paperTag').count(),0);
    await snap('types');
    await tap('#multi');
    assert.equal(await p.locator('#chapterList label .paperTag:visible').count(),22);
    assert.ok(await first('#options').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await tap('#close');
    for(const {ids,label,focus} of Object.values(types)){
      await go(ids[0]);
      assert.equal(await p.innerText('.paperTag'),label);
      await tap('[data-paper-type]');
      assert.equal(await p.inputValue('#searchTerms'),label);
      assert.equal(await p.innerText('#searchList .typeNote'),focus);
      assert.deepEqual((await p.locator('.hit strong').allTextContents()).map(s=>s.slice(0,2)),ids);
      await tap('[data-hit="1"]');
      assert.equal(await p.getAttribute('.chapter','id'),ids[1]);
      await tap('#studyReturn');
      assert.equal(await p.locator('.hit').count(),ids.length);
      await tap('#close');
    }
    if(phone) await p.setViewportSize(portrait);
    await go('01');
    assert.equal(await p.locator('.qLink:visible').count(),0);
    assert.equal(await p.locator('.question').count(),0);
    await tap('#overview');
    await tap('[data-pool="mock"]');
    await inView('.question .prompt strong');
    await tap('#learn');
    await tap('[data-drill="01"]');
    assert.equal(await p.locator('.qLink').count(),5);
    assert.equal(await p.locator('.tag.peer').count(),0);
    await tap('[data-filter]');
    await tap('[name=source][value=class]');
    await tap('#filterForm .primary');
    await inView('[data-widen]');
    await tap('[data-widen]');
    assert.equal(await p.locator('.qLink').count(),4);
    await go('01');
    if(phone) await tap('#toggle');
    await tap('#settings');
    await tap('[data-font=large]');
    assert.equal(await first('.prose').evaluate(el=>getComputedStyle(el).fontSize),'20px');
    await tap('[id="01-intro"] summary');
    const para=first('[id="01-intro"] .copy p:last-child');
    await para.evaluate(e=>e.scrollIntoView({block:'center'}));
    await p.waitForTimeout(350);
    const top=(await para.boundingBox()).y;
    await p.reload();
    await para.waitFor({state:'visible'});
    assert.ok(Math.abs((await para.boundingBox()).y-top)<4,'expanded lesson did not resume');
    await go('01');
    await tap('[id="01-flow"] summary');
    await tap('[data-pick-step="5"]');
    await tap('[data-view-name="seq"]');
    await first('.walk').evaluate(e=>e.scrollIntoView({block:'start'}));
    await p.waitForTimeout(350);
    await p.reload();
    await first('.walk[data-view=seq][data-at="5"]').waitFor({state:'visible'});
    if(phone){
      await p.mouse.move(180,490);
      await p.mouse.wheel(0,600);await p.waitForTimeout(250);
      await p.mouse.wheel(0,-180);
      await first('.paths').waitFor({state:'visible'});
    }
    await go('01');
    await tap('[data-peer="01"]');
    const q='[id="01-s007"]';
    await tap(q+' [data-pick][value=A]');
    await tap(q+' [data-check]');
    assert.ok(await p.isHidden(q+' .evidence p'));
    await tap(q+' .evidence summary');
    await tap(q+' [data-show=ref]');
    await tap(q+' a[href^="#"]');
    await tap('#theoryReturn');
    assert.ok(await p.isVisible(q+' .evidence p'));
    assert.equal(await p.locator('.qLink').count(),4);
    assert.equal(await p.innerText('#verified'),'单选已核对 1 / 4');
    await go('practice');await tap('[data-pool=all]');
    await tap('[data-quiz-range]');
    assert.equal(await p.inputValue('#batchSize'),'10');
    await tap('[data-size="22"]');
    assert.equal(await p.inputValue('#batchSize'),'22');
    await p.fill('#batchSize','12');
    await tap('#batchForm .studyPrimary');
    const batch=await sheet();
    assert.equal(batch.ids.length,12);
    assert.equal(batch.tail.length,193);
    await tap('[data-test=confirm]');await tap('[data-test=submit]');
    await tap('[data-test=continueBatch]');
    assert.deepEqual((await sheet()).ids,batch.tail.slice(0,12));
    await tap('#close');await go('practice');await tap('[data-pool=all]');
    await tap('[data-quiz-range]');await tap('[data-size="205"]');
    await tap('#batchForm .studyPrimary');await tap('[data-test=replace]');
    await tap('[data-test=confirm]');
    await inView('[data-test=submit]');
    assert.equal(await p.locator('.answerGrid button').count(),24);
    await snap('long');
    await tap('[data-grid-page="1"]');
    await tap('[data-index="24"]');
    assert.equal((await sheet()).index,24);
    await tap('#close');
    await go('exam');await tap('[data-start=rpc]');await tap('[data-test=replace]');
    await tap('[data-test=canvas]');
    await inView('#rpcPad');
    const box=await first('#rpcPad').boundingBox();
    assert.ok(box.width*box.height>125000);
    await p.mouse.move(box.x+box.width*.2,box.y+box.height*.2);
    await p.mouse.down();await p.mouse.move(box.x+box.width*.8,box.y+box.height*.8,{steps:5});await p.mouse.up();
    const ink=(await sheet()).ink;
    assert.ok(ink.length===1&&ink[0][1].split(' ').length>3);
    if(phone) await p.setViewportSize(landscape);
    await inView('[data-test=canvas]');
    await inView('#rpcPad');
    await snap('pad');
    await tap('[data-test=canvas]');
    assert.deepEqual((await sheet()).ink,ink);
    await tap('#close');
    await go('search');await p.fill('#searchTerms','RPC');
    if(phone){
      await inView('#searchCategory');
      assert.ok((await first('.searchBox').boundingBox()).height<75);
      await p.selectOption('#searchCategory','quiz');
      await inView('.hit strong');
      await snap('search');
      await tap('#close');await p.setViewportSize({width:320,height:568});
      await go('practice');await tap('[data-filter]');await inView('#filterForm .primary');
    }
    assert.deepEqual(errors,[]);
    console.log(phone?'Phone':'Desktop','filters, font size, resume, theory return, 205-item pagination, batches, drawing and tools passed');
  }finally{await ctx.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const phone of [false,true])await exercise(browser,phone);}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
