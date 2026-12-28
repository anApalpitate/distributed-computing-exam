// Exercise the real source controls on the packed HTML, with isolated local storage.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const html=path.join(root,'index.html');
const url=process.argv[2]||pathToFileURL(html).href;
const key='distributed-computing.exam.reader.v1.sheet.v1';
const names=['mock','basic','applied','class'];
const expected=[0,113,297,352,296,368,531,570,4,116,299,354,300,371,533,572];
const groups=JSON.parse(fs.readFileSync(path.join(root,'guides/exam_equivalents.json'),'utf8'));
const family=new Map(Object.values(groups).flatMap(ids=>ids.map(id=>[id,ids[0]])));

async function check(browser,phone){
  const ctx=await browser.newContext({offline:url.startsWith('file:'),hasTouch:phone,isMobile:phone,
    viewport:phone?{width:320,height:720}:{width:1360,height:880}});
  try{
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(8000);
    const click=s=>phone?p.tap(s):p.click(s);
    const draft=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const open=()=>p.goto(url+'#exam');
    const r=await open();
    assert.ok((await r.body()).equals(fs.readFileSync(html)));
    const data=JSON.parse(await p.textContent('#library'));
    const choices=data.chapters.flatMap(c=>c.topics.flatMap(t=>t.questions.filter(q=>q.choices)));
    const src=q=>q.source==='peer'?(Number(q.id.slice(-3))<=300?'basic':'applied'):q.source;
    const source=new Map(choices.map(q=>[q.id,src(q)]));
    for(const q of choices) assert.equal(q.examGroup,family.get(q.id));
    const controls='[name=examSource]';
    const checked=()=>p.locator(controls+':checked').evaluateAll(xs=>xs.map(x=>x.value));
    assert.deepEqual(await checked(),names.slice(0,3));
    const out=path.join(root,'tmp/reader-qa');
    fs.mkdirSync(out,{recursive:true});
    await p.screenshot({path:path.join(out,phone?'pools-phone.png':'pools.png')});
    async function select(mask){
      const active=names.filter((_,i)=>mask&(1<<i));
      for(const name of names){
        const s=controls+'[value='+name+']';
        if(await p.isChecked(s)!==active.includes(name)) await click(s);
      }
      assert.deepEqual(await checked(),active);
      const count=expected[mask];
      const info=await p.innerText('#poolSummary');
      if(mask) assert.ok(info.includes('去重后 '+count+' 题'),info);
      else assert.match(info,/至少选择/);
      assert.equal(await p.isDisabled('[data-start=full]'),count<22);
      assert.equal(await p.isDisabled('[data-start=quick]'),count<10);
      assert.equal(await p.isVisible('[data-start=short]'),mask===8);
      assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(
        '#options,.examPools,.poolOptions,.poolOptions label,.examMenu,.fullExam'
      )].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)),[]);
      return active;
    }
    async function start(type,active){
      await click('[data-start='+type+']');
      if(await p.isVisible('[data-test=replace]')) await click('[data-test=replace]');
      const sheet=await draft(), ids=sheet.ids.slice();
      if(type==='full') assert.equal(ids.pop(),'rpc-q01');
      assert.equal(ids.length,type==='full'?22:type==='quick'?10:4);
      assert.equal(new Set(ids.map(id=>family.get(id)||id)).size,ids.length);
      assert.deepEqual(new Set(ids.map(id=>source.get(id))),new Set(active));
      assert.equal(await p.locator('.examChoices input:checked').count(),0);
      await click('#close');
      await open();
      return sheet;
    }
    for(const mask of [7,0,8,1,2,4,3,5,6,9,10,11,12,13,14,15]){
      const active=await select(mask);
      if(!mask) continue;
      if(mask===8) await start('short',active);
      else{
        await start('full',active);
        await start('quick',active);
      }
    }
    const saved=await draft();
    await select(4);
    await p.reload();
    await open();
    assert.deepEqual(await checked(),['applied']);
    await click('[data-test=resume]');
    assert.deepEqual((await draft()).ids,saved.ids);
    await click('#close');
    await open();
    await start('full',['applied']);
    assert.deepEqual(errors,[]);
    console.log(phone?'Touch':'Desktop','16 pool selections, 30 sheets, equivalent IDs, counts, persistence and resume passed');
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const phone of [false,true]) await check(browser,phone);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
