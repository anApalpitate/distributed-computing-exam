// Trusted Exam builds only. Check the default reading path without touching a user's profile.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),__dirname]}));
const [file,widths='320,390,1366']=process.argv.slice(2);
if(!file||!/^\d{3,4}(,\d{3,4})*$/.test(widths)) throw Error('node check_reading.cjs FILE [320,390,1366]');
(async()=>{
  const browser=await chromium.launch({channel:process.env.REVIEW_BROWSER||'chrome'});
  try{
    for(const width of widths.split(',').map(Number)){
      const ctx=await browser.newContext({offline:true,viewport:{width,height:844},hasTouch:width<900,isMobile:width<900});
      const page=await ctx.newPage(),errors=[];
      page.setDefaultTimeout(6000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network request')});
      await page.goto(pathToFileURL(path.resolve(file)).href+'#all');
      const result=await page.evaluate(()=>{
        const lib=JSON.parse(document.querySelector('#library').textContent);
        const all=(sel,r=document)=>Array.from(r.querySelectorAll(sel));
        const papers=lib.chapters.filter(c=>c.file), bad=[];
        const ids=all('[id]').map(x=>x.id);
        if(new Set(ids).size!==ids.length) bad.push('duplicate DOM id');
        let visible=0;
        for(const c of papers){
          const root=document.getElementById(c.id).closest('article');
          for(const [sel,source] of [['.paperOverview',c.overview],['.paperEvidence',c.evidence?.paragraphs[0]]]){
            const area=root.querySelector(sel);
            if(!source||!area?.offsetHeight||!area.textContent.includes(source)) bad.push(c.id+sel);
          }
          if(document.querySelector('#quickType')){
            const art=root.querySelector('.folio .coverArt');
            if(!art?.getBBox().width||!art.getBoundingClientRect().width) bad.push(c.id+' missing illustration');
            else for(const el of all('.folio h1,.folio .paperTag,.folio .lead',root)){
              if(el.getBoundingClientRect().right>art.getBoundingClientRect().left+1)
                bad.push(c.id+' overlaps illustration: '+el.className);
            }
          }
          for(const key of c.order){
            const t=document.getElementById(key);
            if(!t?.querySelector('.prose p')?.offsetHeight) bad.push(key+' hidden');
            else visible++;
          }
        }
        for(const e of all('header,.tools,.breadcrumb,.folio,.paperHeading,.paperOverview,.prose,.paperEvidence,.worked,.workedFigure,.rpcMove,.rpcMove summary')){
          if(e.clientWidth&&e.scrollWidth>e.clientWidth+2) bad.push((e.id||e.className)+' overflow');
        }
        return {papers:papers.length,visible,bad,rpc:lib.chapters.some(c=>c.id==='rpc')};
      });
      assert.ok(result.papers&&result.visible);
      assert.deepEqual(result.bad,[]);
      if(result.rpc){
        const phase=page.locator('.rpcPhase');
        assert.equal(await phase.count(),2);
        for(let i=0;i<2;i++)assert.equal(await phase.nth(i).locator('.rpcMove[open]').count(),5);
        assert.deepEqual(await page.locator('.rpcMove.crossing b').allTextContents(),['3','8']);
        await page.click('[data-rpc-fold=hide]');
        assert.equal(await page.locator('.rpcMove[open]').count(),0);
        await page.click('#rpc-move-8 summary');
        assert.ok(await page.isVisible('#rpc-move-8 p'));
        await page.click('[data-rpc-fold=show]');
        assert.equal(await page.locator('.rpcMove[open]').count(),10);
      }
      assert.deepEqual(errors,[]);
      console.log(width,result);
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
