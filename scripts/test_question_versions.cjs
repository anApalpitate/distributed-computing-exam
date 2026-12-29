// Synthetic v1/v2/v3 data only. Each run uses an isolated, offline Chrome profile.
const assert = require('node:assert/strict');
const {chromium}=require('playwright-core');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const address=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const prefix='distributed-computing.exam.reader.v1';
const old='14-q01',same='06-s373';
const sample={format:'distributed-computing.exam.records.v1',picks:{[old]:'A',[same]:'A'},
  results:{[old]:{pick:'D',errors:2},[same]:{pick:'A',errors:0}},
  notes:{[old]:'旧例题'},favorites:{[old]:true},marks:{[old]:true}};
async function check(browser){
  const ctx=await browser.newContext({offline:true,viewport:{width:320,height:720}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  const go=id=>p.goto(address+'#'+id);
  const get=s=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+s);
  const act=s=>p.click('[data-test="'+s+'"]');
  const upload=data=>p.setInputFiles('#recordInput',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await go('backup');
  await upload(sample);
  await p.click('[data-import-records]');
  await p.click('[data-finish]');
  await go(old);
  await p.waitForSelector('.priorResponse');
  assert.equal(await p.locator('[data-pick]:checked').count(),0);
  await p.click('.priorResponse summary');
  assert.match(await p.innerText('.priorResponse'),/分类树/);
  assert.match(await p.innerText('.priorResponse'),/重新训练/);
  assert.ok(await p.isChecked('[data-mark="'+old+'"]'));
  await go(same);
  assert.ok(await p.isChecked('[data-pick="'+same+'"][value=A]'));
  const draft={ids:[old],title:'旧练习',index:0,picks:{[old]:'D'},flags:[old]};
  await p.evaluate(({prefix,draft})=>localStorage.setItem(prefix+'.sheet.v1',JSON.stringify(draft)),{prefix,draft});
  await p.reload(); await go('exam');await act('resume');
  assert.match(await p.innerText('#sheetPrompt'),/辨识度/);
  assert.ok(await p.isChecked('[name=sheetPick][value=D]'));
  await act('confirm');await act('submit');
  await p.click('.solution summary');
  assert.match(await p.innerText('.solution .picked'),/重新训练/);
  assert.equal((await get('.attempt.'+old)).errors,3);
  assert.equal(await get('.attempt.v2.'+old),null);
  await p.click('#close');await go(old);
  await p.click('[data-pick="'+old+'"][value=C]');
  await p.click('[data-check="'+old+'"]');
  await p.reload();await go(old);
  assert.equal((await get('.attempt.v2.'+old)).pick,'C');
  assert.ok(await p.isChecked('[data-pick="'+old+'"][value=C]'));
  await go('exam');await act('report');
  await p.click('.solution summary');
  assert.match(await p.innerText('.solution .picked'),/重新训练/);
  await p.click('#close');await go('backup');
  const downloaded=p.waitForEvent('download');
  await p.click('[data-download-records]');
  const copy=JSON.parse(fs.readFileSync(await (await downloaded).path(),'utf8'));
  assert.equal(copy.oldPicks[old],'A');
  assert.equal(copy.oldResults[old].errors,3);
  assert.equal(copy.picks[old],'C');
  assert.equal(copy.results[old].pick,'C');
  await p.evaluate(()=>localStorage.clear()); // isolated test context
  await p.reload();await go('backup');
  await upload(copy);await p.click('[data-import-records]');await p.click('[data-finish]');
  await p.reload();await go(old);
  assert.ok(await p.isChecked('[data-pick="'+old+'"][value=C]'));
  assert.match(await p.textContent('.priorResponse'),/分类树/);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),prefix+'.note.'+old),'旧例题');
  // An answer letter can occur in three editions with different text.
  const id='16-q06';
  const {previous,priorV2}=JSON.parse(await p.textContent('#library'));
  const revised=Object.keys(priorV2);
  assert.ok(revised.includes(id));
  const backup2={format:'distributed-computing.exam.records.v2',
    picks:Object.fromEntries(revised.map(k=>[k,'A'])),
    results:Object.fromEntries(revised.map(k=>[k,{pick:'D',errors:1}])),
    oldPicks:{[id]:'C'},oldResults:{[id]:{pick:'C',errors:1}},
    notes:{},marks:{},favorites:{}};
  await go('backup');await upload(backup2);
  await p.click('[data-import-records]');await p.click('[data-finish]');
  await go(id);
  assert.equal(await p.locator('[data-pick]:checked').count(),0);
  const history=await p.textContent('.priorResponse');
  assert.ok(history.includes(previous[id].choices.C));
  assert.ok(history.includes(priorV2[id].choices.A));
  assert.ok(history.includes(priorV2[id].choices.D));
  const sheet2={...draft,ids:[id],revision:2,picks:{[id]:'D'},flags:[]};
  await p.evaluate(({prefix,sheet2})=>localStorage.setItem(prefix+'.sheet.v1',JSON.stringify(sheet2)),{prefix,sheet2});
  await p.reload();await go('exam');await act('resume');
  assert.equal(await p.innerText('#sheetPrompt'),priorV2[id].name);
  await act('confirm');await act('submit');
  await p.click('.solution summary');
  assert.ok((await p.innerText('.solution .picked')).includes(priorV2[id].choices.D));
  assert.equal((await get('.attempt.v2.'+id)).errors,2);
  assert.equal(await get('.attempt.v3.'+id),null);
  await p.click('#close');await go(id);
  await p.click('[data-pick="'+id+'"][value=B]');
  await p.click('[data-check="'+id+'"]');
  assert.equal((await get('.attempt.v3.'+id)).pick,'B');
  await go('backup');
  const download3=p.waitForEvent('download');
  await p.click('[data-download-records]');
  const copy3=JSON.parse(fs.readFileSync(await (await download3).path(),'utf8'));
  assert.equal(copy3.format,'distributed-computing.exam.records.v3');
  assert.deepEqual(copy3.v2Picks,backup2.picks);
  assert.equal(copy3.v2Results[id].errors,2);
  assert.equal(copy3.oldResults[id].errors,1);
  assert.equal(copy3.results[id].errors,0);
  for(const k of revised.filter(k=>k!==id)){
    assert.equal(copy3.picks[k],undefined);
    assert.equal(copy3.results[k],undefined);
    assert.deepEqual(copy3.v2Results[k],backup2.results[k]);
  }
  await p.evaluate(()=>localStorage.clear());
  await p.reload();await go('backup');await upload(copy3);
  await p.click('[data-import-records]');await p.click('[data-finish]');
  await p.reload();await go(id);
  assert.ok(await p.isChecked('[data-pick="'+id+'"][value=B]'));
  assert.equal(await p.textContent('.priorResponse').then(t=>t.includes(priorV2[id].choices.D)),true);
  assert.equal((await get('.attempt.'+id)).pick,'C');
  assert.equal((await get('.attempt.v2.'+id)).pick,'D');
  assert.equal((await get('.attempt.v3.'+id)).pick,'B');
  assert.deepEqual(errors,[]);
  await ctx.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{await check(browser);console.log('Old backup, draft, report, revised pick, v1/v2 import and v3 round trip passed');}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
