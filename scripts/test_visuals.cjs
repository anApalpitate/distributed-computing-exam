// Check the inline reading aids in isolated Chrome contexts, with no network or real records.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const url=process.argv[2]||pathToFileURL(path.resolve(__dirname,'../index.html')).href;

async function check(browser,width){
  const touch=width<900, offline=url.startsWith('file:');
  const ctx=await browser.newContext({offline,viewport:{width,height:844},isMobile:touch,hasTouch:touch});
  try{
    const p=await ctx.newPage(), errors=[];
    p.setDefaultTimeout(6000);
    p.on('pageerror',e=>errors.push(e.message));
    if(offline) p.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url());});
    await p.goto(url+'#all');
    await p.locator('.vPanel').first().waitFor();
    const stats=await p.evaluate(()=>{
      const {chapters,visuals}=JSON.parse(document.querySelector('#library').textContent);
      const contrasts=JSON.parse(document.querySelector('#contrasts').textContent);
      const byId=id=>document.getElementById(id);
      const bad=[];
      for(const c of chapters.filter(c=>c.file)){
        if(!document.querySelector(`article[data-chapter="${c.id}"] .vPanel`)) bad.push(c.id);
      }
      for(const [id,v] of Object.entries(visuals)){
        const el=byId(id+'-visual');
        if(!el?.offsetHeight||!byId(id)?.contains(el)||!el.innerText.includes(v.title)||!el.innerText.includes(v.note))
          bad.push(id+' missing figure');
        if(v.pages&&!el?.querySelector('figcaption')?.innerText.includes(v.pages)) bad.push(id+' citation');
      }
      for(const g of contrasts)for(const [id] of g.items){
        const el=byId(id+'-vs-'+g.id);
        el.open=true;
        if(el.querySelectorAll('tbody tr').length!==g.items.length||
           el.querySelectorAll('button[data-related]').length!==g.items.length-1) bad.push(el.id);
      }
      return {bad,figures:Object.keys(visuals).length,groups:contrasts.length};
    });
    assert.deepEqual(stats.bad,[]);
    assert.equal(await p.locator('.vPanel').count(),stats.figures);
    for(const font of ['17.5px','20px']){
      const layout=await p.evaluate(font=>{
        document.documentElement.style.setProperty('--prose',font);
        const els=document.querySelectorAll('.vPanel,.vPanel *,.dimensionTable,.dimensionTable *');
        return [...els].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2&&!e.closest('.dimensionTable thead'))
          .map(e=>[e.closest('[id]')?.id,e.nodeName,e.textContent.slice(0,25)]);
      },font);
      assert.deepEqual(layout,[]);
    }
    const act=async el=>touch?el.tap():el.press('Enter');
    for(const controls of await p.locator('.vControls').all()){
      const root=controls.locator('..'), rows=root.locator('tbody tr');
      const total=await rows.count(),prev=controls.locator('button').first(),next=controls.locator('button').last();
      assert.ok(await prev.isDisabled());
      for(let i=1;i<total;i++){
        const prior=await root.locator('[role=status]').textContent();
        await act(next);
        assert.equal(await rows.nth(i).getAttribute('aria-current'),'step');
        assert.notEqual(await root.locator('[role=status]').textContent(),prior);
      }
      assert.ok(await next.isDisabled());
      await act(prev);
      assert.equal(await rows.nth(total-2).getAttribute('aria-current'),'step');
    }
    for(const i of [1,0]){
      await act(p.locator(`.vCsr [data-row="${i}"]`));
      assert.equal(await p.locator('.vCsr [aria-pressed=true]').getAttribute('data-row'),String(i));
      assert.match(await p.locator('.vCsr + .vStatus').innerText(),i?/3 × 20 = 60/:/2 × 10 \+ 5 × 30 = 170/);
    }
    assert.equal(await p.locator('.vMask .vMatch').count(),6);
    assert.deepEqual(await p.locator('.vCross b').allTextContents(),['3','8']);
    await p.goto(url+'#search');
    await p.fill('#searchTerms','六个请求包与四份信用');
    await p.locator('[data-hit="0"]').click();
    const rect=await p.locator('[data-visual="04-k04"]').boundingBox();
    assert.ok(rect.y>=0&&rect.y<200,JSON.stringify(rect));
    assert.deepEqual(errors,[]);
    console.log(width,stats.figures,'figures,',stats.groups,'comparisons, replays, CSR, search OK');
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const width of [320,390,568,1366]) await check(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
