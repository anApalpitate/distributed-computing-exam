// Offline UI check for pages produced by build.py. Uses disposable browser contexts.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core', {paths:[process.cwd(), __dirname]}));
const target = process.argv[2];
if (!target || !fs.existsSync(target)) throw Error('node smoke.cjs <index.html>');
const url = pathToFileURL(path.resolve(target)).href;

async function exercise(browser, phone) {
  const ctx = await browser.newContext({
    offline:true, isMobile:phone, hasTouch:phone, deviceScaleFactor:1,
    viewport:phone?{width:360,height:812}:{width:1360,height:900}
  });
  const page = await ctx.newPage();
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if(/^https?:/.test(r.url())) errors.push(r.url()); });
  const use = selector => phone?page.locator(selector).first().tap():page.locator(selector).first().click();
  const byId = (name,id) => `[data-${name}="${id}"]`;
  const count = s => page.locator(s).count();
  const marked = async (id, on) => {
    for (const root of ['#toc','#page']) {
      assert.equal(await count(`${root} ${byId('noted',id)}:not([hidden])`),on?1:0,`${root} note on ${id}`);
    }
  };
  const note = async (id,text) => {
    await use(byId('note',id));
    await page.fill('#panel-body textarea',text);
    await marked(id,!!text.trim());
    await use('[data-close]');
  };
  const layout = async () => {
    const bad = await page.evaluate(()=>[...document.querySelectorAll('header,main,#page,dialog[open],.question,.actions')]
      .filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.className||e.tagName));
    assert.deepEqual(bad,[],'Unexpected overflow: '+bad);
  };
  try {
    await page.goto(url);
    const c = JSON.parse(await page.locator('#course').textContent());
    const units = c.units, topics=units.flatMap(u=>u.topics), qs=topics.flatMap(t=>t.questions||[]);
    const q = qs.find(q=>q.options && q.type!=='待核实') || qs.find(q=>q.type!=='待核实') || qs[0];
    const t = topics.find(t=>t.questions?.includes(q)) || topics[0];
    const u = units.find(u=>u.topics.includes(t));
    const roundTrip=async checked=>{
      const link=page.locator(byId('read',t.id)+'[data-from="'+q.id+'"]');
      const hasLesson=!!(t.brief||t.blocks?.length);
      assert.equal(await link.count(),Number(hasLesson));
      if(!hasLesson) return;
      await link.scrollIntoViewIfNeeded();
      const y=(await link.boundingBox()).y;
      await use(byId('from',q.id));
      assert.ok(await page.isVisible('[id="item-'+t.id+'"] h2'));
      if(!checked){
        await page.reload();
        assert.equal(await count('[data-back]'),1,'Lost return route on refresh');
      }
      await use('[data-back]');
      assert.equal(await count('.question'),1);
      assert.equal(await count('.feedback'),Number(checked));
      assert.ok(Math.abs((await link.boundingBox()).y-y)<4,'Question position lost on return');
      assert.equal(await page.inputValue('[data-filter=collection]'),'saved');
      await marked(q.id,true);
    };
    await layout();
    await page.goto(url+'#'+u.id);
    if(c.start!=='recap'){
      assert.equal(await count('#modes [data-mode=recap]'),0);
      if(await count('.meta [data-mode=recap]')){
        await use('.meta [data-mode=recap]');
        assert.equal(await count('.topic'),u.topics.filter(item=>item.brief).length);
        await use('.meta [data-mode=read]');
        assert.equal(await count('.topic'),u.topics.length);
      }
    }
    await note(t.id,'示例笔记');
    await page.reload();
    await marked(t.id,true);
    await note(t.id,'  \n');
    if (u.trace?.length) {
      const i=u.trace.length-1;
      await use(`.step-tabs [data-step="${i}"]`);
      await use('[data-graph=seq]');
      assert.equal(await page.locator('.step-tabs [aria-pressed=true]').getAttribute('data-step'),String(i));
      assert.equal(await page.locator('.event p').textContent(),u.trace[i].detail);
      if(u.roles){
        await use('#board .roles summary');
        const roles=page.locator('#board .roles');
        const entries=await roles.locator(':scope > div').evaluateAll(rows=>rows.map(r=>({
          name:r.querySelector('b').textContent, text:r.textContent,
          steps:[...r.querySelectorAll('button')].map(b=>Number(b.dataset.step))
        })));
        assert.equal(entries.length,Object.keys(u.roles).length);
        for(const [name,description] of Object.entries(u.roles)){
          const entry=entries.find(row=>row.name===name);
          assert.ok(entry?.text.includes(description),name+' role missing');
          assert.deepEqual(entry.steps,u.trace.flatMap((e,j)=>e.from===name||e.to===name?[j]:[]));
        }
        await use('.role-steps [data-step="0"]');
        assert.equal(await page.locator('.event p').textContent(),u.trace[0].detail);
        await use(`.step-tabs [data-step="${i}"]`);
      }
      if(u.trace[i].id){
        await page.reload();
        assert.equal(await page.getAttribute('[data-graph=seq]','aria-pressed'),'true');
        assert.equal(await page.locator('.event p').textContent(),u.trace[i].detail);
      }
      await use('#board [data-read]');
      await layout();
    }
    if (!q) {
      assert.equal(await count('[data-mode=practice]'),0);
      assert.ok(await page.isHidden('#favorites'));
    } else {
      await use('[data-mode=read]');
      await page.goto(url+'#'+u.id);
      const fold='[id="item-'+t.id+'"] .practice';
      await use(fold+' > summary');
      const inline=byId('from',q.id);
      assert.equal(await count(inline),Number(!!(t.brief||t.blocks?.length)));
      if(await count(inline)){
        if(!q.options&&q.type!=='待核实') await use(byId('verify',q.id));
        await use(inline);
        await use('[data-back]');
        assert.ok(await page.isVisible(inline));
        if(!q.options&&q.type!=='待核实') assert.ok(await page.isVisible('[id="item-'+q.id+'"] .feedback'));
      }
      await use('[data-mode=practice]');
      assert.equal(await count('.question'),qs.length);
      assert.equal(await count('[data-favorite]'),qs.length);
      assert.equal(await count('#toc .qLink'),qs.length);
      assert.equal(await count('.feedback'),0);
      await use(byId('favorite',q.id));
      assert.equal(await count('#toc .savedIcon:not([hidden])'),1);
      for(const s of [byId('favorite',q.id),byId('saved',q.id)]){
        const fill=await page.locator(s+' svg').evaluate(el=>getComputedStyle(el).fill);
        const [r,g,b]=(fill.match(/\d+/g)||[]).map(Number);
        assert.ok(r>g*1.5 && r>b*1.5,'Expected solid red bookmark on '+s+', got '+fill);
      }
      await note(q.id,'条件 < A & B');
      const second=qs.find(x=>!u.topics.some(k=>k.questions?.includes(x)));
      if(second) await use(byId('favorite',second.id));
      await page.reload();
      await marked(q.id,true);
      assert.equal(await page.innerText('#favoriteCount'),second?'2':'1');
      await use('#favorites');
      assert.equal(await count('.savedEntry'),second?2:1);
      assert.equal(await count('#panel-body h3'),second?2:1);
      await use(byId('go',q.id));
      assert.ok(await page.isVisible(byId('favorite',q.id)));
      await use('#favorites');
      await use('#reviewSaved');
      assert.equal(await count('.question'),second?2:1);
      await page.selectOption('[data-filter=unit]',u.id);
      for (const k of ['origin','type']) {
        if(await count(byId('filter',k))) await page.selectOption(byId('filter',k),q[k]);
      }
      if(q.type!=='待核实') await page.selectOption('[data-filter=status]','todo');
      assert.equal(await count('.question'),1);
      await roundTrip(false);
      if(q.type!=='待核实'){
        if(q.options) {
          if(typeof q.why==='object'){
            const wrong=Object.keys(q.why).find(a=>!q.answer.includes(a));
            if(wrong){
              await use(`${byId('pick',q.id)}[value="${wrong}"]`);
              assert.equal(await count('[data-reason]'),0);
              await use(byId('verify',q.id));
              assert.equal(await count('.feedback [data-reason]'),q.options.length);
              assert.equal(await page.textContent(byId('reason',wrong)),wrong+' · 错选 '+q.why[wrong]);
              const keyLabel=q.type==='多选'?'漏选':'应选';
              for(const a of q.answer) assert.equal(await page.textContent(byId('reason',a)),a+' · '+keyLabel+' '+q.why[a]);
              await layout();
              await use(byId('retry',q.id));
              assert.equal(await count('[data-reason]'),0);
            }
          }
          for(const a of q.answer) await use(`${byId('pick',q.id)}[value="${a}"]`);
          assert.equal(await count('.feedback'),0);
        }
        await use(byId('verify',q.id));
        if(q.options) assert.equal(await count('.feedback.wrong'),0);
        if(q.options&&typeof q.why==='object'){
          for(const [a,text] of Object.entries(q.why)){
            const label=q.answer.includes(a)?'应选':'排除';
            assert.equal(await page.textContent(byId('reason',a)),a+' · '+label+' '+text);
          }
        }
        assert.equal(await count('.feedback'),1);
      }
      const button=page.locator(byId('favorite',q.id));
      await button.scrollIntoViewIfNeeded();
      const top = () => page.locator('#reader').evaluate(el=>el.scrollTop);
      const before=await top();
      await use(byId('favorite',q.id));
      assert.ok(Math.abs(await top()-before)<2,'Removing a bookmark moved the reader');
      assert.equal(await count('.question'),1);
      if(q.type!=='待核实') assert.equal(await count('.feedback'),1);
      await roundTrip(q.type!=='待核实');
      assert.equal(await button.getAttribute('aria-pressed'),'false');
      if(q.options&&q.type!=='待核实') assert.equal(await count(byId('pick',q.id)+':checked'),q.answer.length);
      await marked(q.id,true);
      await note(q.id,'');
      await layout();
      await use('[data-refresh]');
      assert.equal(await count('.question'),0);
      await page.reload();
      assert.equal(await count('.question'),0);
      await use('[data-clear]');
      await marked(q.id,false);
      assert.equal(await page.locator(byId('favorite',q.id)).getAttribute('aria-pressed'),'false');
    }
    await layout();
    assert.deepEqual(errors,[]);
    console.log(phone?'360px touch':'1360px desktop', 'OK',units.length,'units',topics.length,'topics',qs.length,'questions');
  } finally { await ctx.close(); }
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.REVIEW_BROWSER||'chrome'});
  try { await exercise(browser,false); await exercise(browser,true); }
  finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
