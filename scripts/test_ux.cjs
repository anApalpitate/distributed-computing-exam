// End-to-end regression for reading, recovery, batches and compact tools.
// Optional argument is the URL of the deployed copy. All records are disposable.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const file=path.resolve(__dirname,'../index.html');
const target=process.argv[2]||pathToFileURL(file).href;
const origins=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../guides/paper_origins.json'),'utf8'));
const folder=path.resolve(__dirname,'../tmp/reader-qa/output/playwright');
fs.mkdirSync(folder,{recursive:true});

async function paperMastery(browser,phone){
  const ctx=await browser.newContext({offline:target.startsWith('file:'),hasTouch:phone,isMobile:phone,
    viewport:phone?{width:320,height:568}:{width:1366,height:768}});
  try{
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(6500);
    const go=id=>p.goto(target+'#'+id);
    const tap=sel=>phone?p.tap(sel):p.click(sel);
    const button=id=>'[data-paper-mark="'+id+'"]';
    const count=async(id,n,total)=>{
      assert.match(await p.innerText(button(id)),n?/一键恢复/:/一键标记/);
      assert.equal(await p.innerText(button(id)+' small'),n+'/'+total);
    };
    await go('all');
    const bylines=await p.locator('.chapter .yearTag').evaluateAll(tags=>tags.map(tag=>{
      const chapter=tag.closest('.chapter');
      return [chapter.id,tag.dateTime,tag.textContent,chapter.querySelector('.paperTeam span').textContent];
    }));
    assert.deepEqual(bylines,Object.entries(origins).sort().map(([id,{year,venue,team}])=>
      [id,String(year),venue+' '+year,team]));
    assert.equal(await p.locator('.paperTeam + .paperOverview').count(),22);
    const papers=await p.evaluate(()=>JSON.parse(document.getElementById('library').textContent)
      .chapters.filter(c=>c.file).map(c=>[c.id,c.topics.flatMap(t=>t.questions.map(q=>q.id))]));
    assert.deepEqual(await p.locator('[data-paper-mark]').evaluateAll(nodes=>nodes.map(b=>b.dataset.paperMark)),
      papers.map(([id])=>id));
    const marked=()=>p.evaluate(()=>{
      const {marks}=JSON.parse(localStorage.getItem('distributed-computing.exam.reader.v1'));
      return Object.keys(marks).filter(id=>marks[id]).sort();
    });
    if(!phone) await p.setViewportSize({width:801,height:800});
    for(const [id,ids] of papers){
      await count(id,0,ids.length);
      await tap(button(id));
      await count(id,ids.length,ids.length);
      assert.ok(await p.locator(button(id)).evaluate(b=>{
        const header=b.closest('.breadcrumb');
        return b.offsetHeight>=44&&[header,...header.querySelectorAll('button')].every(el=>el.scrollWidth<=el.clientWidth+1);
      }),id+' controls overflowed');
      assert.deepEqual(await marked(),ids.slice().sort());
      assert.equal(await p.locator('#toc .qLink.done').count(),ids.length);
      await tap(button(id));
      assert.deepEqual(await marked(),[]);
    }
    // A partial, automatically acquired mark must clear without losing other papers or answers.
    await go('02');
    await tap(button('02'));
    await go('01-s007');
    await tap('[data-pick="01-s007"][value=A]');
    await tap('[data-check="01-s007"]');
    await tap('[data-favorite="01-s007"]');
    await tap('[data-theory="01-k02"]');
    await count('01',1,9);
    await tap(button('01'));
    await count('01',0,9);
    await tap('#theoryReturn');
    assert.ok(!await p.isChecked('[data-mark="01-s007"]'));
    assert.ok(await p.isVisible('.correctChoice'));
    assert.equal(await p.getAttribute('[data-favorite="01-s007"]','aria-pressed'),'true');
    await go('02');
    await p.reload();
    await count('02',papers[1][1].length,papers[1][1].length);
    assert.deepEqual(await marked(),papers[1][1].slice().sort());
    await tap(button('02'));
    await p.reload();
    assert.deepEqual(await marked(),[]);
    await count('02',0,papers[1][1].length);
    assert.deepEqual(errors,[]);
    console.log(phone?'Touch':'Desktop',papers.length,'papers: mark all, partial clear, isolation and reload passed');
  }finally{await ctx.close()}
}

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
    await tap('#learn');
    await tap('[data-single="chips"]');
    const readingIds=()=>p.locator('article[data-chapter]').evaluateAll(nodes=>nodes.map(n=>n.dataset.chapter));
    assert.deepEqual(await readingIds(),['chips']);
    assert.equal(await p.locator('#paper [data-drill],#paper [data-paper-mark]').count(),0);
    assert.equal(await p.locator('#toc .topicLink').count(),4);
    await tap('#learn');
    assert.deepEqual(await p.locator('#chapterList .chosen').evaluateAll(nodes=>nodes.map(n=>n.dataset.single)),['chips']);
    await tap('#multi');
    assert.deepEqual(await p.locator('[name=chapter]:checked').evaluateAll(nodes=>nodes.map(n=>n.value)),['chips']);
    await tap('#applyScope');
    await tap('[data-note="chips-work"]');
    await p.fill('#note-chips-work textarea','线程块与 warp');
    await tap('[data-note-close="chips-work"]');
    await tap('#chips-work-check summary');
    await tap('[data-related="18-k01"]');
    assert.deepEqual(await readingIds(),['18']);
    await tap('#theoryReturn');
    assert.ok(await p.locator('#chips-work-check[open]').count());
    await p.reload();
    assert.deepEqual(await readingIds(),['chips']);
    await tap('[data-note="chips-work"]');
    assert.equal(await p.inputValue('#note-chips-work textarea'),'线程块与 warp');
    await p.fill('#note-chips-work textarea','');
    await tap('[data-note-close="chips-work"]');
    await tap('#learn');
    await tap('[data-route="group-4"]');
    assert.deepEqual(await readingIds(),['15','16','17','18','19','20','21']);
    assert.equal(await p.locator('[data-related="chips"]').count(),7);
    await tap('[data-related="chips"]');
    assert.deepEqual(await readingIds(),['chips']);
    await tap('#overview');
    assert.equal(await p.locator('[data-scope-id="chips"]').count(),0);
    await tap('#learn');
    assert.deepEqual(await readingIds(),['chips']);
    await go('search');
    await p.fill('#searchTerms','处理器 专题总述');
    await tap('[data-hit="0"]');
    assert.deepEqual(await readingIds(),['chips']);
    assert.ok(await first('#paper').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await go('01');
    await inView('.story .prose p');
    await snap('reading');
    await tap('#quickType');
    assert.equal(await p.locator('.markExamples dt').count(),4);
    assert.equal(await p.isVisible('#fullscreen'),phone);
    assert.ok(await p.isHidden('#fullscreenHint'));
    await tap('[data-option=warm]');
    await tap('[data-option=relaxed]');
    await snap('settings');
    await tap('#close');
    await p.reload();
    await first('body.warm.relaxed').waitFor();
    await tap('#quickType');
    for(const key of ['warm','relaxed']){
      assert.ok(await p.isChecked('[data-option='+key+']'));
      await tap('[data-option='+key+']');
    }
    await tap('#close');
    await tap('.paperOverview [data-gloss="分布式"]');
    assert.match(await p.innerText('.termEntry[open]'),/独立机器/);
    await tap('#close');
    await go('search');
    await p.fill('#searchTerms','03-k03 最大准备时间戳');
    assert.match(await first('.hit').innerText(),/最大准备时间戳/);
    assert.doesNotMatch(await first('.hit').innerText(),/- s |\x60|\*\*|\$/);
    await p.fill('#searchTerms','18-k04 __syncthreads()');
    assert.match(await first('.hit').innerText(),/__syncthreads\(\)/);
    assert.doesNotMatch(await first('.hit').innerText(),/\x60|\*\*|\$/);
    await tap('#close');
    await first('#reader').evaluate(e=>e.scrollTop=e.scrollHeight/2);
    await p.waitForFunction(()=>document.querySelector('#readLine').getBoundingClientRect().width>innerWidth*.4);
    if(phone){
      const offset=()=>first('#reader').evaluate(e=>e.scrollTop);
      const before=await offset();
      for(const enter of [true,false]){
        await tap('#quickType');
        await inView('#fullscreen');
        assert.equal(await p.innerText('#fullscreen'),enter?'进入全屏':'退出全屏');
        await tap('#fullscreen');
        await first('#panel').waitFor({state:'hidden'});
        assert.equal(await p.evaluate(()=>document.fullscreenElement===document.documentElement),enter);
        assert.ok(Math.abs(await offset()-before)<2,'fullscreen changed reading position');
      }
      // Simulate denial and missing support without changing the browser's permissions.
      await p.evaluate(()=>document.documentElement.requestFullscreen=()=>Promise.reject(new Error('denied')));
      await tap('#quickType');
      await tap('#fullscreen');
      await inView('#fullscreenHint');
      assert.ok(await p.isEnabled('#fullscreen'));
      await tap('#close');
      await p.evaluate(()=>{
        delete document.documentElement.requestFullscreen;
        Object.defineProperty(document,'fullscreenEnabled',{value:false,configurable:true});
      });
      await tap('#quickType');
      assert.ok(await p.isHidden('#fullscreen'));
      assert.match(await p.innerText('#fullscreenHint'),/隐藏工具栏/);
      await tap('#close');
      await p.evaluate(()=>delete document.fullscreenEnabled);
    }
    await tap('[data-neighbor="02"]');
    assert.equal(await p.getAttribute('.chapter','id'),'02');
    await tap('[data-neighbor="01"]');
    assert.equal(await p.getAttribute('.chapter','id'),'01');
    // Every paper entry opens the full paper even after using a narrower source.
    await go('peer');
    await tap('#learn');
    assert.equal(await p.locator('.storyTools [data-drill="01"]').count(),5);
    assert.equal(await p.locator('[data-section]').count(),0);
    await tap('[id="01-k02"] [data-drill="01"]');
    assert.equal(await p.getAttribute('.question','id'),'01-q01');
    assert.equal(await p.locator('.qLink').count(),9);
    assert.equal(await p.locator('.pageTurn [data-step],[data-cards]').count(),3);
    await tap('[data-pick="01-q01"][value=B]');
    await tap('[data-note="01-q01"]');
    await p.fill('textarea','保存原题笔记');
    await tap('[data-theory="01-k01"]');
    await tap('#theoryReturn');
    assert.equal(await p.inputValue('textarea'),'保存原题笔记');
    assert.ok(await p.isChecked('[data-pick="01-q01"][value=B]'));
    assert.ok(await p.isHidden('.result.answer'));
    await p.fill('textarea','');
    await tap('[data-note-close]');
    await tap('[data-read]');
    assert.equal(await p.getAttribute('.chapter','id'),'01');
    await go('01-evidence');
    assert.match(await p.innerText('.paperEvidence'),/Grep.+Sort/s);
    await go('search');
    await p.fill('#searchTerms','1283 秒');
    await tap('.hit');
    assert.equal(await p.getAttribute('#toc [aria-current]','data-jump'),'01-evidence');
    await tap('#studyReturn');
    await tap('#close');
    await go('04');
    await tap('.rpcIntro');
    await tap('[data-rpc-fold=hide]');
    assert.equal(await p.locator('.rpcMove[open]').count(),0);
    await tap('#rpc-move-3 summary');
    assert.equal(await p.locator('.rpcMove[open]').count(),1);
    await tap('[data-rpc-fold=show]');
    assert.equal(await p.locator('.rpcMove[open]').count(),10);
    await first('#rpc-phase-1').evaluate(el=>el.scrollIntoView({block:'start'}));
    const backBox=await first('#theoryReturn').boundingBox();
    assert.ok((await first('#rpc-phase-1 h3').boundingBox()).y>=backBox.y+backBox.height-1);
    await snap('request');
    await tap('#theoryReturn');
    assert.equal(await p.getAttribute('.chapter','id'),'04');
    await go('rpc');
    await tap('[data-theory="rpc-k01"]');
    await tap('#theoryReturn');
    assert.ok(await p.isVisible('[id="rpc-q01"]'));
    await tap('[data-rpc-practice]');
    assert.equal(await p.locator('#options .rpcKey,#options .rpcMove,#options [data-locate]').count(),0);
    await p.fill('#rpcText','独立作答样例');
    await tap('[data-test=confirm]');await tap('[data-test=submit]');
    await tap('.rpcKey summary');await tap('[data-rpc-step="2"]');
    await tap('[data-locate="rpc-k01"]');
    await tap('#studyReturn');
    assert.ok(await p.isChecked('[data-rpc-step="2"]'));
    assert.equal(await p.innerText('#rpcProgress'),'1 / 10');
    await tap('#close');await go('01');
    const types=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../guides/paper_types.json'),'utf8'));
    if(phone) await p.setViewportSize({width:320,height:568});
    await tap('#learn');
    assert.equal(await p.locator('#chapterList button .paperTag').count(),22);
    assert.equal(await p.locator('[data-single=rpc] .paperTag,[data-single=more] .paperTag').count(),0);
    const levels=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../guides/paper_difficulty.json'),'utf8'));
    const expected=Object.fromEntries(Object.entries(levels).flatMap(([level,ids])=>ids.map(id=>[id,`[${level}]`])));
    const checkLevels=async selector=>{
      const years=await p.locator(selector+' .yearTag').evaluateAll(tags=>tags.map(tag=>[
        tag.closest('button')?.dataset.single||tag.closest('label').querySelector('input').value,tag.textContent
      ]));
      assert.deepEqual(years,Object.entries(origins).sort().map(([id,{year}])=>[id,String(year)]));
      const tags=await p.locator(selector+' .difficultyTag').evaluateAll(nodes=>nodes.map(el=>[
        el.closest('button')?.dataset.single||el.closest('label')?.querySelector('input').value,el.textContent
      ]));
      assert.deepEqual(Object.fromEntries(tags),expected);
    };
    await checkLevels('#chapterList [data-single]');
    await snap('types');
    await tap('#multi');
    await checkLevels('#chapterList label');
    assert.equal(await p.locator('#chapterList label .paperTag:visible').count(),22);
    assert.ok(await first('#options').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await tap('#close');
    for(const {ids,label,focus} of Object.values(types)){
      await go(ids[0]);
      assert.equal(await p.innerText('.paperTag'),label);
      assert.equal(await p.innerText('.paperHeading .difficultyTag'),expected[ids[0]]);
      await tap('[data-paper-type]');
      assert.equal(await p.inputValue('#searchTerms'),label);
      assert.equal(await p.innerText('#searchList .typeNote'),focus);
      assert.deepEqual(await p.locator('.hit .difficultyTag').allTextContents(),ids.map(id=>expected[id]));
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
    await snap('practice');
    await inView('.question .prompt strong');
    await tap('#learn');
    await tap('[data-drill="01"]');
    assert.equal(await p.locator('.qLink').count(),9);
    assert.equal(await p.locator('#toc .qLink[data-jump^="01-s"]').count(),4);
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
    await first('.walk[data-playback=playing]').waitFor();
    await tap('[data-play]');
    await tap('[data-revisit="7"]');
    await tap('[data-view-name="seq"]');
    await first('.walk').evaluate(e=>e.scrollIntoView({block:'start'}));
    await p.waitForTimeout(350);
    await p.reload();
    await first('.walk[data-view=seq][data-at="7"][data-playback=paused]').waitFor({state:'visible'});
    if(phone){
      await p.mouse.move(180,490);
      await p.mouse.wheel(0,600);await p.waitForTimeout(250);
      await p.mouse.wheel(0,-180);
      await first('.paths').waitFor({state:'visible'});
    }
    await go('01');
    await tap('[data-peer="01"]');
    const q='[id="01-s007"]';
    const entry='#toc .qLink[data-jump="01-s007"]';
    const checkEntry=async (result,icon)=>{
      assert.equal(await p.getAttribute(entry,'data-result'),result);
      assert.equal(await p.getAttribute(entry+' .dot use','href'),'#i-'+icon);
    };
    assert.equal(await p.getAttribute(entry,'data-result'),'unseen');
    await tap(q+' [data-pick][value=A]');
    assert.equal(await p.locator('.correctChoice').count(),0);
    await checkEntry('picked','note');
    assert.ok(!await p.isChecked(q+' [data-mark]'));
    assert.equal(await p.innerText('#verified'),'单选已核对 0 / 4');
    await tap('[data-cards]');
    assert.equal(await p.getAttribute('.cardGrid [aria-pressed=true]','data-result'),'picked');
    await tap('#close');
    await tap(q+' [data-check]');
    assert.equal(await p.locator('.correctChoice').count(),1);
    await checkEntry('right','check');
    assert.ok(await p.isChecked(q+' [data-mark]'));
    assert.equal(await p.textContent('#progress'),'已掌握 1 / 4');
    await tap(q+' [data-favorite]');
    await tap('[data-cards]');
    assert.ok(await p.isVisible('.cardGrid [aria-pressed=true] .savedIcon'));
    assert.equal(await p.getAttribute('.cardGrid [aria-pressed=true]','data-result'),'right');
    await snap('jump');
    await tap('.cardGrid button:nth-child(2)');
    assert.notEqual(await p.getAttribute('.question','id'),'01-s007');
    await checkEntry('right','check');
    await first('#reader').focus();
    await p.keyboard.press('ArrowLeft');
    assert.ok(await p.isVisible(q));
    await tap(q+' [data-favorite]');
    await tap(q+' [data-pick][value=B]');
    assert.equal(await p.locator('.correctChoice').count(),0);
    await tap(q+' [data-check]');
    assert.ok(await p.isVisible('.wrongChoice'));
    await checkEntry('wrong','close');
    assert.ok(await p.isChecked(q+' [data-mark]'));
    if(phone) await tap('#toggle');
    assert.ok(await p.isVisible(entry+' .dot svg'));
    assert.ok(await p.isVisible(entry+' .mastery'));
    if(phone) await tap('#toggle');
    await tap(q+' [data-mark]');
    await checkEntry('wrong','close');
    await snap('feedback');
    await tap(q+' [data-retry]');
    assert.equal(await p.locator('.correctChoice,.wrongChoice').count(),0);
    await checkEntry('wrong','close');
    await tap(q+' [data-pick][value=A]');
    await tap(q+' [data-check]');
    await checkEntry('right','check');
    assert.ok(!await p.isChecked(q+' [data-mark]'));
    assert.ok(await p.isHidden(q+' .evidence p'));
    await tap(q+' .evidence summary');
    await tap(q+' [data-show=ref]');
    assert.ok(await p.isVisible(q+' .result.ref'));
    assert.equal(await p.locator(q+' a[href="#01-k02"]').count(),0);
    assert.equal(await p.locator('.practicePage [data-theory]').count(),1);
    await inView('[data-theory="01-k02"]');
    await snap('practice-nav');
    const section=await first('.topicLink[data-jump="01-k02"] span').textContent();
    await tap('[data-theory="01-k02"]');
    assert.equal(await p.innerText('[id="01-k02"] .sectionIndex'),section);
    assert.match(await p.innerText('#theoryReturn'),/返回原题.*补007/);
    await inView('[id="01-k02"] h2');
    await snap('lesson-return');
    await tap('#theoryReturn');
    assert.ok(await p.isVisible(q+' .evidence p'));
    assert.ok(await p.isVisible(q+' .result.ref'));
    assert.equal(await p.locator('.qLink').count(),4);
    assert.equal(await p.innerText('#verified'),'单选已核对 1 / 4');
    await p.reload();
    await checkEntry('right','check');
    assert.ok(!await p.isChecked(q+' [data-mark]'));
    assert.equal(await p.locator('.result.answer').count(),0);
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
  try{for(const phone of [false,true]){
    await paperMastery(browser,phone);
    await exercise(browser,phone);
  }}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
