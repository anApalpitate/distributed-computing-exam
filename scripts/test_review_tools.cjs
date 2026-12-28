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
    if(phone&&s.startsWith('[data-study=')&&await find('#studyBar').isHidden()) await p.tap('#toggle');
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
      'body,header,#studyBar,#options,dialog[open],.examChoices,.studyRow,.studyTabs,.sheetNav,.answerGrid,.contrastHead,.hit'
    )].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className));
    assert.deepEqual(bad,[],'Overflow: '+bad);
  }
  try{
    await go('01');
    const {chapters}=JSON.parse(await find('#library').textContent());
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
    assert.ok(await p.isVisible('[id="more-k01-supplement"] .copy'));
    assert.doesNotMatch(await p.innerText('[id="more-k01-supplement"] .copy'),/选 [A-D]，/);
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
    await go('recap');
    assert.equal(await count('.flash'),22);
    assert.equal(await count('.flash[open]'),0);
    await p.selectOption('#recapGroup',{label:'数据处理与存储'});
    await click('[data-flip-all]');
    assert.equal(await count('.flash[open]'),3);
    await click('[data-flip-all]');
    assert.equal(await count('.flash[open]'),0);
    await click('.flash summary');
    await click('[data-oral="01"]');
    assert.equal(await count('.checkpoint[open]'),0);
    await click('#close');
    await go('compare');
    const data=JSON.parse(await find('#contrasts').textContent());
    assert.equal(await count('#contrastSelect option'),data.length);
    for(const [i,g] of data.entries()){
      await p.selectOption('#contrastSelect',String(i));
      assert.equal(await count('.distinction'),g.items.length);
      assert.equal(await find('.compareAsk p').textContent(),g.ask);
      assert.ok(await find('.compareCheck p').isHidden());
      await layout();
    }
    await p.selectOption('#contrastSelect','3');
    await click('[data-cover]');
    assert.ok(await p.isHidden('#compareRows'));
    await click('.compareCheck summary');
    assert.ok(await p.isVisible('.compareCheck p'));
    await click('[data-cover]');
    await click('.distinction summary');
    await click('.distinction [data-locate="04-k04"]');
    assert.equal(await p.getAttribute('#toc [aria-current]','data-jump'),'04-k04');
    await click('#studyReturn');
    assert.equal(await p.inputValue('#contrastSelect'),'3');
    assert.equal(await count('.distinction details[open]'),1);
    await click('#close');
    await click('[data-cross="04"]');
    await click('[data-pair-quiz]');
    assert.equal((await get('.sheet.v1')).ids.length,3);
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
        await click('[data-study=exam]');
        await modal('resume');
        assert.equal(await find('#sheetPrompt').innerText(),q.name);
        assert.equal(await count('[name=sheetPick]:checked'),1);
        assert.equal(await find('#flagCurrent').getAttribute('aria-pressed'),'true');
        assert.equal(await get('.attempt.'+q.id),null);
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
    await click('[data-study=exam]');
    await modal('resume');
    assert.equal(await p.inputValue('#rpcText'),'第一步 <本地练习> & 画图');
    assert.equal(await count('#rpcPad polyline'),1);
    assert.equal(await p.innerText('#sheetProgress'),'已答 22 / 23');
    await modal('confirm');
    await layout();
    await click('[data-index="2"]');
    assert.equal(await p.innerText('#sheetPrompt'),blank.name);
    await modal('confirm');
    await modal('submit');
    assert.deepEqual(await find('.gradeLine b').allTextContents(),['20 / 22','1','1']);
    assert.equal(await get('.attempt.'+blank.id),null);
    assert.equal((await get('.attempt.'+missed.id)).errors,1);
    assert.equal(await get('.sheet.v1'),null);
    assert.equal(await get('.picks'),null);
    assert.equal(await count('#options .solution'),22);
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
    await click('[data-study=exam]');
    await modal('report');
    assert.equal(await p.innerText('#rpcProgress'),'1 / 10');
    await click('#close');
    await go('practice');
    await click('#filter');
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
    await modal('mistakes');
    assert.equal(await count('.missRow'),0);
    await click('[data-errors=fixed]');
    assert.equal(await count('.missRow'),1);
    await click('.missRow [data-go]');
    assert.ok(await p.isVisible('[data-check="'+missed.id+'"]'));
    const wrongPick=Object.keys(missed.choices).find(k=>k!==missed.correct);
    await click('[data-pick="'+missed.id+'"][value='+wrongPick+']');
    await click('[data-check="'+missed.id+'"]');
    if(phone&&await find('#studyBar').isHidden()) await p.tap('#toggle');
    assert.equal(await p.innerText('#mistakeCount'),'1');
    assert.equal(await count('.mark input:checked'),0);
    assert.equal(await p.innerText('#favoriteCount'),'1');
    await go('mistakes');
    assert.equal(await count('.missRow'),1);
    await click('[data-one]');
    assert.equal(await count('[name=sheetPick]:checked'),0);
    await click('[name=sheetPick][value="'+missed.correct+'"]');
    await modal('confirm');
    await modal('submit');
    assert.equal((await get('.picks'))[missed.id],wrongPick);
    assert.equal((await get('.attempt.'+missed.id)).pick,missed.correct);
    assert.equal(await p.textContent('#mistakeCount'),'');
    assert.equal(await p.innerText('#noteCount'),'1');
    await layout();
    if(!phone) await transfer(browser,p,url,choices[1].id,wrongPick);
    assert.deepEqual(errors,[]);
    console.log(phone?'Touch':'Desktop','search, 22 recall cards, 12 contrasts, 22+RPC, resume, ink, self-check, grades, mistakes and filters passed');
  }finally{
    await ctx.close();
  }
}
async function transfer(browser,p,url,id,pick){
  await p.click('#close');
  await p.click('[data-mark="'+id+'"]');
  await p.click('#notebook');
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
    assert.equal(await other.textContent('#favoriteCount'),'');
    assert.equal(await other.textContent('#noteCount'),'1');
    assert.ok(await other.locator('#options').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await other.tap('[data-import-records]');
    await other.waitForSelector('#recordMessage [data-finish]');
    await other.reload();
    assert.equal(await other.innerText('#favoriteCount'),'1');
    assert.equal(await other.textContent('#mistakeCount'),'');
    await other.tap('#notebook');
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
