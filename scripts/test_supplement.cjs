// Run in a clean, offline context. Never use a persistent browser profile.
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
async function check(browser,phone){
  const ctx=await browser.newContext({offline:true,hasTouch:phone,isMobile:phone,
    viewport:phone?{width:320,height:720}:{width:1360,height:860}});
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  p.setDefaultTimeout(6500);
  const go=key=>p.goto(url+'#'+key);
  const click=s=>phone?p.locator(s).first().tap():p.locator(s).first().click();
  const count=s=>p.locator(s).count();
  const snap=name=>p.screenshot({path:path.resolve(__dirname,'../tmp/reader-qa/',name+(phone?'-mobile':'')+'.png')});
  const fit=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(
    '#paper,.primer,.primerBar,.primer .copy,.termEntry,.studyTabs,.searchBox,#options,.question,.actions,.examMenu'
  )].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(x=>x.className||x.id)),[]);
  await go('01');
  await snap('first');
  await click('[id="01-intro"] summary');
  await fit();
  await click('.primer [data-gloss="内存"]');
  assert.match(await p.innerText('.termEntry[open]'),/工作存储区/);
  await fit();
  await snap('definition');
  await click('#close');
  await go('02-k02');
  const tip=p.getByRole('tooltip');
  for(const [word,meaning] of [['tablet',/连续行键/],['Chubby',/分布式锁/],['根 tablet',/元数据表/]]){
    const selector='[id="02-k02"] .prose [data-gloss="'+word+'"]';
    if(!phone){
      const button=p.locator(selector).first();
      await button.hover();
      assert.match(await tip.innerText(),meaning);
      assert.equal(await button.getAttribute('aria-describedby'),'glossTip');
      assert.equal(await button.getAttribute('title'),null);
      assert.equal(await p.isVisible('#panel'),false);
      const rect=await tip.boundingBox();
      assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=1360&&rect.y+rect.height<=860);
      await p.keyboard.press('Escape');
      assert.equal(await tip.isVisible(),false);
    }
    await click(selector);
    assert.equal(await tip.isVisible(),false);
    assert.equal((await p.innerText('.termEntry[open] summary')).trim(),word);
    assert.match(await p.innerText('.termEntry[open] p'),meaning);
    await fit();
    await click('#close');
  }
  await go('glossary');
  for(let i=0;i<4;i++) await click('[data-show-more]');
  assert.equal(await count('.termEntry'),175);
  if(phone) await p.selectOption('#searchCategory','primer');
  else await click('[data-kind-search=primer]');
  await p.fill('#searchTerms','平均各组均值');
  await click('[data-hit="0"]');
  assert.ok(await count('.primer details[open]'));
  await go('01');
  await click('[id="01-points"] summary');
  await click('.selfCheck summary');
  await fit();
  await click('.primer [data-jump="01-s007"]');
  assert.ok(await p.isVisible('[id="01-s007"] .choices'));
  await click('#learn');
  await click('[data-peer="01"]');
  assert.equal(await count('.qLink'),4);
  await click('[data-pick="01-s007"][value=A]');
  await click('[data-check="01-s007"]');
  assert.equal(await count('.right'),1);
  await click('[data-favorite="01-s007"]');
  await click('[data-note="01-s007"]');
  await p.fill('textarea','补充题测试');
  await p.keyboard.press('Control+Enter');
  await go('favorites');
  assert.equal(await count('.question'),1);
  assert.ok(await p.isChecked('[data-pick="01-s007"][value=A]'));
  await p.reload();
  assert.equal(await count('[id="01-s007"] .noteDot:not([hidden])'),1);
  for(const [key,n] of [['basic',44],['applied',44],['peer',88]]){
    await go(key);
    assert.equal(await count('.qLink'),n);
    await fit();
  }
  await go('exam');
  await fit();
  await click('[data-start=peer]');
  const ids=await p.evaluate(()=>JSON.parse(localStorage.getItem('distributed-computing.exam.reader.v1.sheet.v1')).ids);
  assert.equal(new Set(ids).size,44);
  const lib=JSON.parse(await p.textContent('#library'));
  const keys=new Map(lib.chapters.flatMap(c=>c.topics.flatMap(t=>t.questions.map(q=>[q.id,q.examGroup||q.id]))));
  assert.equal(new Set(ids.map(id=>keys.get(id))).size,44);
  for(let i=1;i<=22;i++) assert.equal(ids.filter(x=>x.startsWith(String(i).padStart(2,'0')+'-s')).length,2);
  assert.ok(await p.isVisible('.sourceContext'));
  await fit();
  await snap('peer-sheet');
  // Simulate a pre-selection sheet and a backup from the 600-question edition.
  await p.evaluate(()=>{
    const key='distributed-computing.exam.reader.v1';
    const old={title:'旧卷',ids:['01-s001','01-s007','22-s600'],index:1,
      picks:{'01-s001':'C','01-s007':'A'},flags:['01-s001','01-s007']};
    localStorage.setItem(key+'.sheet.v1',JSON.stringify(old));
    localStorage.setItem(key+'.report.v1',JSON.stringify(old));
  });
  await p.reload();
  await go('exam');
  assert.match(await p.innerText('.resumeBox'),/已跳过 2 道/);
  await click('[data-test=resume]');
  assert.match(await p.innerText('#sheetProgress'),/1 \/ 1/);
  assert.ok(await p.isChecked('[name=sheetPick][value=A]'));
  await click('#close');
  await go('exam');
  await click('[data-test=report]');
  assert.equal(await count('.solution'),1);
  assert.match(await p.innerText('#options'),/2 道题已下架/);
  await click('#close');
  await go('backup');
  const backup={format:'distributed-computing.exam.records.v1',marks:{},results:{},picks:{},
    favorites:{'22-s600':true,'01-s011':true},notes:{'01-s001':'旧记录'}};
  await p.setInputFiles('#recordInput',{name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await p.waitForSelector('[data-import-records]');
  assert.match(await p.innerText('#recordMessage'),/另跳过 2 条/);
  await click('[data-import-records]');
  await click('[data-finish]');
  await go('favorites');
  assert.equal(await count('.qLink'),2);
  await click('[data-step="1"]');
  assert.ok(await p.isVisible('[id="01-s011"]'));
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(phone?'Touch':'Desktop','glossary, lessons, topic links, filters, progress and peer set passed');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{ for(const phone of [false,true]) await check(browser,phone); }
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
