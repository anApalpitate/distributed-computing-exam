// Exam single-card reader. Only run on trusted local builds in an isolated profile.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(require.resolve('playwright-core', {paths:[process.cwd(),__dirname]}));
const args = process.argv.slice(2);
const legacy = args.at(-1)==='--legacy';
if(legacy) args.pop();
const [file, sizes='1366x768,390x844,320x568,568x320'] = args;
if(!file || args.length>2 || !/^\d{3,4}x\d{3,4}(,\d{3,4}x\d{3,4})*$/.test(sizes))
  throw Error('node check_navigation.cjs FILE [1366x768,390x844,320x568,568x320] [--legacy]');
const url = pathToFileURL(path.resolve(file)).href;

async function run(browser,size){
  const [width,height]=size.split('x').map(Number), touch=width<=960;
  const ctx=await browser.newContext({offline:true,viewport:{width,height},hasTouch:touch,isMobile:touch});
  try{
    const p=await ctx.newPage(), errors=[];
    p.setDefaultTimeout(7000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url())) errors.push('unexpected network request')});
    const tap=sel=>touch?p.locator(sel).tap():p.locator(sel).click();
    await p.goto(url+'#practice');
    await tap('[data-pool=all]');
    // Model → directory → rendered card. No answer is submitted during this pass.
    const inventory=await p.evaluate(()=>{
      const {chapters}=JSON.parse(document.getElementById('library').textContent);
      const rows=chapters.flatMap(c=>c.topics.flatMap(t=>t.questions.map(q=>({
        id:q.id,topic:t.id,source:q.source,number:c.order?c.order.indexOf(t.id)+1:null,
        choice:!!q.choices,correct:q.correct,wrong:q.choices&&Object.keys(q.choices).find(k=>k!==q.correct)
      }))));
      const all=sel=>Array.from(document.querySelectorAll(sel));
      const links=new Map(all('#toc .qLink').map(b=>[b.dataset.jump,b]));
      const headings=new Map(all('#toc .topicLink').map(b=>[b.dataset.jump,b.querySelector('span')?.textContent]));
      const bad=[];
      if(!rows.length||rows.length!==links.size||rows.length!==all('#toc .qLink').length)
        bad.push('question count or duplicate IDs');
      const samples=new Map();
      for(const row of rows){
        const item=links.get(row.id);
        if(!item){bad.push(row.id+' missing from directory');continue;}
        item.click();
        const card=document.querySelector('.practicePage .question');
        const buttons=all('.practicePage [data-theory]');
        if(card?.id!==row.id || buttons.length!==1 || buttons[0].dataset.theory!==row.topic)
          bad.push(row.id+' wrong or duplicate lesson target');
        if(row.number!==null && (row.number<1||+headings.get(row.topic)!==row.number))
          bad.push(row.id+' wrong section number');
        if(card?.querySelector('.result:not([hidden]),.correctChoice,.wrongChoice'))
          bad.push(row.id+' early answer');
        const key=row.source+'-'+row.choice;
        if(!samples.has(key)) samples.set(key,row);
      }
      return {total:rows.length,bad,samples:[...samples.values()]};
    });
    assert.equal(inventory.bad.length,0,size+' '+JSON.stringify(inventory.bad.slice(0,10)));
    const marker=async(id,result)=>{
      if(legacy) return;
      const item=p.locator('#toc .qLink[data-jump="'+id+'"]');
      assert.equal(await item.getAttribute('data-result'),result,id+' directory status');
      assert.equal(await item.locator('.dot svg').count(),1,id+' missing status icon');
    };
    // Actual pointer/touch round trips on one item per source and grading method.
    let trips=0;
    for(const row of inventory.samples){
      await p.goto(url+'#'+row.id);
      assert.equal(await p.getAttribute('.question','id'),row.id);
      const link=p.locator('.pageTurn [data-theory]');
      if(row.choice){
        await tap('[data-pick][value="'+row.wrong+'"]');
        await marker(row.id,'picked');
      }
      for(const graded of row.choice?[false,true]:[false]){
        if(graded){
          await tap('[data-check]');
          await marker(row.id,'wrong');
          assert.ok(await p.isVisible('.wrongChoice'));
          if(await p.locator('[data-show=ref]').count()) await tap('[data-show=ref]');
          assert.equal(await p.locator('.question a[href="#'+row.topic+'"]').filter({hasText:'回看原理'}).count(),0);
        }
        await link.scrollIntoViewIfNeeded();
        // Touch automation may scroll again just before dispatch. Capture the actual departure
        // and compare the question, not the sticky bar that can stay put on the wrong scroll.
        await link.evaluate(el=>el.addEventListener('click',()=>{
          document.documentElement.dataset.departure=document.querySelector('.question').getBoundingClientRect().top;
        },{once:true,capture:true}));
        const visible=await link.evaluate(e=>{
          const r=e.getBoundingClientRect();
          return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth+1 &&
            e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        });
        assert.ok(visible,size+' '+row.id+' lesson target obscured or small');
        await tap('.pageTurn [data-theory]');
        const section=p.locator('[id="'+row.topic+'"]');
        const bar=await p.locator('#theoryReturn').boundingBox();
        const box=await section.boundingBox();
        assert.ok(bar&&box&&box.y>=bar.y+bar.height-2&&box.y<height-30,row.id+' wrong landing');
        if(row.number!==null)
          assert.equal(Number(await section.locator('.sectionIndex').innerText()),row.number);
        await tap('#theoryReturn');
        assert.equal(await p.getAttribute('.question','id'),row.id);
        if(row.choice){
          await marker(row.id,graded?'wrong':'picked');
          assert.equal(await p.inputValue('.question [data-pick]:checked'),row.wrong);
          assert.equal(await p.isVisible('.question .result.analysis'),graded);
          if(graded&&await p.locator('[data-show=ref]').count()) assert.ok(await p.isVisible('.result.ref'));
        }
        const dy=await p.evaluate(()=>document.querySelector('.question').getBoundingClientRect().top-
          Number(document.documentElement.dataset.departure));
        assert.ok(Math.abs(dy)<=4,size+' '+row.id+' position lost: '+dy);
        trips++;
      }
    }
    const sample=inventory.samples.find(row=>row.choice);
    if(sample && !legacy){
      await p.goto(url+'#'+sample.id);
      await tap('[data-pick][value="'+sample.correct+'"]');
      // Changing a pick hides the solution but keeps the last verified result.
      await marker(sample.id,'wrong');
      assert.equal(await p.isVisible('.question .result.analysis'),false);
      await tap('[data-check]');
      await marker(sample.id,'right');
      await p.reload();
      await marker(sample.id,'right');
      if(inventory.total>1){
        await tap('[data-cards]');
        assert.equal(await p.getAttribute('.cardGrid [data-go="'+sample.id+'"]','data-result'),'right');
        await tap('#close');
      }
    }
    // Removing earlier sections from the directory must not renumber the remaining ones.
    if(inventory.samples.some(row=>row.source==='peer')){
      await p.goto(url+'#peer');
      const drift=await p.evaluate(()=>{
        const {chapters}=JSON.parse(document.getElementById('library').textContent);
        const expected=new Map(chapters.flatMap(c=>(c.order||[]).map((id,i)=>[id,i+1])));
        const links=Array.from(document.querySelectorAll('#toc .topicLink'));
        if(!links.length) return ['empty peer directory'];
        return links.filter(b=>+b.querySelector('span').textContent!==expected.get(b.dataset.jump))
          .map(b=>b.dataset.jump);
      });
      assert.deepEqual(drift,[],'Filtered section numbers changed');
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({size,targets:inventory.total,trips,sources:inventory.samples.map(s=>s.source)}));
  }finally{await ctx.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.REVIEW_BROWSER||'chrome'});
  try{for(const size of sizes.split(',')) await run(browser,size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
