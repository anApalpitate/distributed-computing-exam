// Exercise the packed site through its public controls in an isolated context.
const assert=require('node:assert/strict');
const fs=require('node:fs');

async function studyTools(browser,url,phone=false){
  const ctx=await browser.newContext({offline:url.startsWith('file:'),isMobile:phone,hasTouch:phone,
    viewport:phone?{width:360,height:800}:{width:1360,height:920},deviceScaleFactor:1});
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  p.setDefaultTimeout(5500);
  const find=s=>p.locator(s);
  const click=async s=>{
    return phone?find(s).first().tap():find(s).first().click();
  };
  const count=s=>find(s).count();
  const category=k=>find('#searchCategory').isVisible().then(visible=>
    visible?p.selectOption('#searchCategory',k):click('[data-kind-search='+k+']'));
  const go=k=>p.goto(url+'#'+k);
  const key='distributed-computing.exam.reader.v1';
  const get=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key+k);
  const modal=action=>click('[data-test="'+action+'"]');
  async function layout(){
    const bad=await p.evaluate(()=>[...document.querySelectorAll(
      'body,header,.paths,#options,dialog[open],.examChoices,.studyRow,.studyTabs,.sheetNav,.answerGrid,.contrastHead,.hit'
    )].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className));
    assert.deepEqual(bad,[],'Overflow: '+bad);
  }
  try{
    await go('01');
    const {chapters,previous,priorV2,priorV3}=JSON.parse(await find('#library').textContent());
    const attemptKey=id=>(priorV3[id]?'.attempt.v4.':priorV2[id]?'.attempt.v3.':previous[id]?'.attempt.v2.':'.attempt.')+id;
    const question=new Map(chapters.flatMap(c=>c.topics.flatMap(t=>
      t.questions.map(q=>[q.id,{...q,group:c.group}]))));
    if(phone) await click('[data-study=search]');
    else await p.keyboard.press('Control+k');
    await p.fill('#searchTerms','写时复制');
    assert.ok((await find('#searchList').innerText()).includes('PagedAttention'));
    await p.fill('#searchTerms','10-k02');
    await p.keyboard.press('Enter');
    assert.equal(await find('#toc [aria-current]').getAttribute('data-jump'),'10-k02');
    await click('#studyReturn');
    assert.equal(await p.inputValue('#searchTerms'),'10-k02');
    await click('#close');
    await click('[data-note="10-k02"]');
    await p.fill('textarea','个人示例 ABC <B>');
    await p.keyboard.press('Control+Enter');
    await click('[data-study=search]');
    await p.fill('#searchTerms','个人示例');
    assert.equal(await count('.hit'),0);
    await category('notes');
    assert.equal(await count('.hit'),1);
    await click('[data-hit="0"]');
    assert.equal(await p.inputValue('textarea'),'个人示例 ABC <B>');
    await p.keyboard.press('Control+Enter');
    await go('search');
    await category('topic');
    await p.fill('#searchTerms','lineage');
    await click('[data-hit="0"]');
    assert.ok(await p.isVisible('[id="more-k01"] .prose'));
    assert.doesNotMatch(await p.innerText('[id="more-k01"] .prose'),/选 [A-D]，/);
    await go('search');
    await p.fill('#searchTerms','信用');
    assert.match(await find('#searchList').innerText(),/Breakwater/);
    assert.match(await find('#searchList').innerText(),/eRPC/);
    if(phone) await p.setViewportSize({width:320,height:700});
    await layout();
    await category('quiz');
    await p.fill('#searchTerms','class-q15');
    await click('[data-hit="0"]');
    assert.equal(await count('[data-pick="class-q15"]'),3);
    assert.equal(await count('[id="class-q15"] .result'),0);
    await go('01');
    await go('recap');
    assert.equal(await count('.flash'),0);
    assert.ok(await p.isVisible('.digest'));
    await click('[data-recite="01"]');
    assert.equal(await count('.checkpoint[open]'),0);
    await click('#close');
    await go('compare');
    assert.equal(await count('.inlineCompare[open]'),1);
    const data=JSON.parse(await find('#contrasts').textContent());
    await go('all');
    for(const g of data){
      const el=find('[id="'+g.items[0][0]+'-vs-'+g.id+'"]');
      await el.locator('summary').click();
      assert.ok((await el.innerText()).includes(g.ask));
      await layout();
    }
    await go('04');
    await click('.inlineCompare summary');
    await click('.inlineCompare[open] [data-related]');
    await click('#theoryReturn');
    assert.ok(await count('.inlineCompare[open]'));
    await go('exam');
    await click('[data-start=quick]');
    await click('#close');
    await go('exam');
    await click('[data-start=full]');
    assert.equal(await count('[data-test=replace]'),1);
    await modal('replace');
    const draft=await get('.sheet.v1');
    assert.equal(new Set(draft.ids).size,23);
    assert.equal(draft.ids[22],'rpc-q01');
    const choices=draft.ids.slice(0,22).map(id=>question.get(id));
    assert.ok(choices.every(q=>['mock','peer'].includes(q.source)));
    assert.equal(new Set(choices.map(q=>q.source)).size,2);
    assert.equal(new Set(choices.map(q=>q.examGroup||q.id)).size,22);
    assert.equal(new Set(choices.map(q=>q.group)).size,5);
    const missed=choices[1], blank=choices[2];
    for(let i=0;i<choices.length;i++){
      const q=choices[i];
      assert.equal(await find('#sheetPrompt').innerText(),q.name);
      assert.deepEqual(await find('.examChoices label span').allTextContents(),Object.values(q.choices));
      assert.equal(await count('#options .result,#options .solution,#options [name=sheetPick]:checked'),0);
      if(i!==2){
        const a=i===1?Object.keys(q.choices).find(k=>k!==q.correct):q.correct;
        await click('[name=sheetPick][value="'+a+'"]');
      }
      if(i===1){
        await modal('flag');
        await p.reload();
        await click('#overview');await click('[data-exam]');
        await modal('resume');
        assert.equal(await find('#sheetPrompt').innerText(),q.name);
        assert.equal(await count('[name=sheetPick]:checked'),1);
        assert.equal(await find('#flagCurrent').getAttribute('aria-pressed'),'true');
        assert.equal(await get(attemptKey(q.id)),null);
      }
      await modal('next');
    }

    assert.ok(await p.isVisible('#rpcPad'));
    assert.equal(await count('#options [data-rpc-step]'),0);
    await click('[data-pen="1"]');
    await find('#rpcPad').scrollIntoViewIfNeeded();
    const box=await find('#rpcPad').boundingBox();
    if(phone){
      const cdp=await ctx.newCDPSession(p);
      for(const [type,dx] of [['touchStart',20],['touchMove',80],['touchMove',130],['touchEnd',0]]){
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dx?[{x:box.x+dx,y:box.y+30}]:[]});
      }
      await cdp.detach();
    }else{
      await p.mouse.move(box.x+20,box.y+20);
      await p.mouse.down();
      await p.mouse.move(box.x+180,box.y+40,{steps:10});
      await p.mouse.up();
    }
    assert.equal(await count('#rpcPad polyline'),1);
    await click('#rpcPad');
    await modal('undo');
    assert.equal(await count('#rpcPad polyline'),1);
    await p.fill('#rpcText','第一步 <本地练习> & 画图');
    await p.reload();
    await click('#overview');await click('[data-exam]');
    await modal('resume');
    assert.equal(await p.inputValue('#rpcText'),'第一步 <本地练习> & 画图');
    assert.equal(await count('#rpcPad polyline'),1);
    assert.equal(await p.innerText('#sheetProgress'),'已答 22 / 23');
    assert.deepEqual((await get('')).marks,{});
    await modal('confirm');
    await layout();
    await click('[data-index="2"]');
    assert.equal(await p.innerText('#sheetPrompt'),blank.name);
    await modal('confirm');
    await modal('submit');
    assert.deepEqual(await find('.gradeLine b').allTextContents(),['20 / 22','1','1']);
    const marked=Object.keys((await get('')).marks).sort();
    assert.deepEqual(marked,choices.filter(q=>q!==blank&&q!==missed).map(q=>q.id).sort());
    assert.equal(await get(attemptKey(blank.id)),null);
    assert.equal((await get(attemptKey(missed.id))).errors,1);
    assert.equal(await get('.sheet.v1'),null);
    assert.equal(await get('.picks.v4'),null);
    assert.equal(await count('#options .solution'),22);
    assert.equal(await count('.solution .reasonKey'),22);
    assert.equal(await count('.solution .reasonMiss'),1);
    assert.equal(await count('.solution.blank .reasonMiss'),0);
    assert.equal(await find('.solution.incorrect .reasonMiss').getAttribute('data-reason'),
      await find('.solution.incorrect .reviewChoice.picked b').textContent());
    await click('.myDrawing summary');
    assert.equal(await count('.myDrawing polyline'),1);
    assert.equal(await find('.myDrawing p').innerText(),'第一步 <本地练习> & 画图');
    await click('.rpcKey summary');
    assert.equal(await count('.rpcStep'),10);
    await click('[data-rpc-step="9"]');
    assert.equal(await p.innerText('#rpcProgress'),'1 / 10');
    await modal('zoom');
    assert.ok(await find('.diagramKey').evaluate(el=>el.scrollWidth>el.clientWidth));
    await modal('zoom');
    assert.ok(await find('.diagramKey').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await click('[data-report-kind=flag]');
    assert.equal(await find('.solution').getAttribute('data-result'),missed.id);
    await click('.solution summary');
    assert.equal(await find('.reviewChoice.key b').innerText(),missed.correct);
    await click('.solution [data-favorite]');
    await click('.solution [data-locate]');
    await click('#studyReturn');
    assert.equal(await count('.solution[open]'),1);
    assert.equal(await p.getAttribute('[data-report-kind=flag]','aria-pressed'),'true');
    await layout();
    await click('#close');
    await p.reload();
    await click('#overview');await click('[data-exam]');
    await modal('report');
    assert.equal(await p.innerText('#rpcProgress'),'1 / 10');
    await click('#close');
    await go('practice');
    await click('[data-filter]');
    for(const selector of ['[name=source][value='+missed.source+']','[name=status][value=todo]',
      '[name=collection][value=saved]','[name=outcome][value=wrong]']) await click(selector);
    await click('#filterForm .primary');
    assert.equal(await count('.question'),1);
    assert.equal(await p.getAttribute('.question','id'),missed.id);
    assert.equal(await count('.choices :checked'),0);
    await click('[data-quiz-range]');
    await click('[name=sheetPick][value="'+missed.correct+'"]');
    await modal('confirm');
    await modal('submit');
    assert.ok(await p.isChecked('[data-mark="'+missed.id+'"]'));
    await modal('mistakes');
    assert.equal(await count('.missRow'),0);
    await click('[data-errors=fixed]');
    assert.equal(await count('.missRow'),1);
    await click('.missRow [data-go]');
    assert.ok(await p.isVisible('[data-check="'+missed.id+'"]'));
    const wrongPick=Object.keys(missed.choices).find(k=>k!==missed.correct);
    await click('[data-pick="'+missed.id+'"][value='+wrongPick+']');
    await click('[data-check="'+missed.id+'"]');
    assert.equal(await find('.result.analysis .reasonMiss').getAttribute('data-reason'),wrongPick);

    assert.equal(await p.innerText('#mistakeCount'),'1');
    assert.equal(await count('.mark input:checked'),1);
    await click('[data-mark="'+missed.id+'"]');
    assert.equal(await p.getAttribute('#mine','data-saved'),'1');
    await go('mistakes');
    assert.equal(await count('.missRow'),1);
    await click('[data-one]');
    assert.equal(await count('[name=sheetPick]:checked'),0);
    await click('[name=sheetPick][value="'+missed.correct+'"]');
    await modal('confirm');
    await modal('submit');
    assert.equal((await get('.picks.v4'))[missed.id],wrongPick);
    assert.equal((await get(attemptKey(missed.id))).pick,missed.correct);
    assert.equal((await get('')).marks[missed.id],false);
    assert.equal(await p.textContent('#mistakeCount'),'');
    assert.equal(await p.getAttribute('#mine','data-notes'),'1');
    await layout();
    if(!phone) await transfer(browser,p,url,choices[1].id,wrongPick);
    assert.deepEqual(errors,[]);
    console.log(phone?'Touch':'Desktop','search, inline summaries, 12 contrasts, 22+RPC, resume, ink, self-check, grades, mistakes and filters passed');
  }finally{
    await ctx.close();
  }
}
async function transfer(browser,p,url,id,pick){
  await p.click('#close');
  await p.click('[data-mark="'+id+'"]');
  await p.click('#mine');await p.click('[data-personal=notes]');
  await p.click('#panel [data-backup]');
  const download=p.waitForEvent('download');
  await p.click('[data-download-records]');
  const body=fs.readFileSync(await (await download).path());
  const backup=JSON.parse(body.toString());
  assert.equal(backup.notes['10-k02'],'个人示例 ABC <B>');
  assert.equal(backup.favorites[id],true);
  assert.equal(backup.marks[id],true);
  assert.equal(backup.picks[id],pick);
  assert.equal(backup.results[id].errors,2);
  assert.equal(backup.results[id].everCorrect,true);
  assert.ok(!body.toString().includes('本地练习'));
  await p.click('#close');
  const ctx=await browser.newContext({offline:true,viewport:{width:320,height:720},isMobile:true,hasTouch:true});
  try{
    const other=await ctx.newPage();
    other.setDefaultTimeout(4500);
    await other.goto(url+'#10-k02');
    await other.click('[data-note="10-k02"]');
    await other.fill('textarea','本机笔记优先');
    await other.keyboard.press('Control+Enter');
    await other.goto(url+'#backup');
    const choose=data=>other.setInputFiles('#recordInput',{name:'test.json',mimeType:'application/json',buffer:data});
    await choose(Buffer.from(JSON.stringify({...backup,format:'another-course'})));
    await other.getByText('无法识别',{exact:false}).waitFor();
    assert.equal(await other.locator('[data-import-records]').count(),0);
    await choose(body);
    await other.waitForSelector('[data-import-records]');
    assert.equal(await other.getAttribute('#mine','data-saved'),'0');
    assert.equal(await other.getAttribute('#mine','data-notes'),'1');
    assert.ok(await other.locator('#options').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await other.tap('[data-import-records]');
    await other.waitForSelector('#recordMessage [data-finish]');
    await other.reload();
    assert.equal(await other.getAttribute('#mine','data-saved'),'1');
    assert.equal(await other.textContent('#mistakeCount'),'');
    await other.tap('#mine');await other.tap('[data-personal=notes]');
    await other.tap('[data-find="10-k02"]');
    assert.equal(await other.inputValue('textarea'),'本机笔记优先');
    await other.goto(url+'#'+id);
    assert.ok(await other.isChecked('[data-mark="'+id+'"]'));
    assert.ok(await other.isChecked('[data-pick="'+id+'"][value="'+pick+'"]'));
    assert.equal(await other.getAttribute('[data-favorite="'+id+'"]','aria-pressed'),'true');
    await other.goto(url+'#mistakes');
    await other.tap('[data-errors=fixed]');
    assert.equal(await other.locator('[data-one="'+id+'"]').count(),1);
    await other.goto(url+'#backup');
    await choose(body);
    await other.getByText('没有需要补充的记录',{exact:false}).waitFor();
    assert.equal(await other.locator('[data-import-records]').count(),0);
    console.log('Desktop → mobile offline record transfer, rejected foreign backup, preview, conflict preservation and repeat import passed');
  }finally{await ctx.close();}
}
module.exports=studyTools;
