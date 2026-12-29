// Trusted Exam builds only. Check the default reading path without touching a user's profile.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),__dirname]}));
const args=process.argv.slice(2), listVisuals=args.includes('--visuals');
const [file,widths='320,390,1366',extra]=args.filter(arg=>arg!=='--visuals');
if(!file||extra||!/^\d{3,4}(,\d{3,4})*$/.test(widths)) throw Error('node check_reading.cjs FILE [320,390,1366] [--visuals]');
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
      const result=await page.evaluate(listVisuals=>{
        const lib=JSON.parse(document.querySelector('#library').textContent);
        const all=(sel,r=document)=>Array.from(r.querySelectorAll(sel));
        const papers=lib.chapters.filter(c=>c.file), bad=[];
        const shown=el=>el?.offsetHeight>0&&el.checkVisibility({visibilityProperty:true,opacityProperty:true});
        const has=(root,selector)=>all(selector,root).some(shown);
        const byPaper=[];
        const ids=all('[id]').map(x=>x.id);
        if(new Set(ids).size!==ids.length) bad.push('duplicate DOM id');
        let visible=0,blocks=0;
        // Compare the unexpanded article to its bundled manuscript, including list items and tables.
        const compact=s=>s.replace(/\s+/g,'');
        function manuscriptText(raw){
          const text=raw.startsWith('|')?raw.split('\n').filter((_,n)=>n!==1).join('').replaceAll('|',''):raw;
          return compact(text.replace(/^(?:####|-|\d+\.) /gm,'').replace(/(`{1,2}|\*\*|\$)([^\n]+?)\1/g,'$2'));
        }
        function checkBlocks(id,section){
          const parent=document.getElementById(id);
          for(const [i,raw] of (section?.paragraphs||[]).entries()){
            const key=id+'-body-'+i, el=document.getElementById(key);
            if(!shown(el)||!parent?.querySelector('.prose')?.contains(el)){
              bad.push(key+' missing, hidden or misplaced');
              continue;
            }
            if(compact(el.innerText)!==manuscriptText(raw)) bad.push(key+' visible text differs from source');
            else blocks++;
          }
        }
        for(const c of papers){
          const root=document.getElementById(c.id).closest('article');
          const row={id:c.id,figures:[],tables:[],panels:[],withoutVisual:[]};
          byPaper.push(row);
          const lead=root.querySelector('.paperOverview');
          if(!c.overview||!shown(lead)||compact(lead.innerText)!==manuscriptText(c.overview))
            bad.push(c.id+'.paperOverview');
          // checkBlocks compares the text of every evidence paragraph, including the first.
          if(!c.evidence?.paragraphs?.[0]||!shown(root.querySelector('.paperEvidence')))
            bad.push(c.id+'.paperEvidence');
          if(document.querySelector('#quickType')){
            const art=root.querySelector('.folio .coverArt');
            if(!art?.getBBox().width||!art.getBoundingClientRect().width) bad.push(c.id+' missing illustration');
            else for(const el of all('.folio h1,.folio .paperTag,.folio .lead',root)){
              if(el.getBoundingClientRect().right>art.getBoundingClientRect().left+1)
                bad.push(c.id+' overlaps illustration: '+el.className);
            }
          }
          checkBlocks(c.id+'-evidence',c.evidence);
          const stories=new Map(c.topics.map(t=>[t.id,t.story]));
          for(const key of c.order){
            checkBlocks(key,stories.get(key));
            const t=document.getElementById(key);
            if(!t?.querySelector('.prose p')?.offsetHeight) bad.push(key+' hidden');
            else visible++;
            if(!t) continue;
            // A table in a local panel and a separate source image can serve the same topic.
            const figure=has(t,'.workedFigure'), table=has(t,'.prose .worked table');
            const panel=has(t,'.vPanel[data-visual]');
            if(figure) row.figures.push(key);
            if(table) row.tables.push(key);
            if(panel) row.panels.push(key);
            if(!figure&&!table&&!panel) row.withoutVisual.push(key);
          }
        }
        const panels=all('.vPanel[data-visual]'), visuals=lib.visuals||{};
        for(const [key,v] of Object.entries(visuals)){
          const box=document.getElementById(key+'-visual');
          if(!shown(box)||!document.getElementById(key)?.contains(box)||box.dataset.visual!==key){
            bad.push(key+' inline visual hidden, missing or misplaced');
            continue;
          }
          for(const [sel,value] of [['figcaption',v.title],['.vNote',v.note]]){
            const el=box.querySelector(sel);
            if(!value?.trim()||!shown(el)||!el.innerText.includes(value)) bad.push(key+' missing '+sel);
          }
          if(v.pages&&!box.querySelector('figcaption')?.innerText.includes(v.pages)) bad.push(key+' missing citation');
        }
        if(panels.length!==Object.keys(visuals).length) bad.push('unexpected inline visual count');
        for(const e of all('header,.tools,.breadcrumb,.folio,.paperHeading,.paperOverview,.prose,.paperEvidence,.worked,.workedFigure,.vPanel,.vPanel *, .rpcMove,.rpcMove summary')){
          if(e.clientWidth&&e.scrollWidth>e.clientWidth+2) bad.push((e.id||e.className)+' overflow');
        }
        const covered=new Set(byPaper.flatMap(r=>[...r.figures,...r.tables,...r.panels]));
        const idsWithPanels=new Set(byPaper.flatMap(r=>r.panels));
        const evidence=[],extras=[];
        for(const el of panels.filter(shown)){
          if(idsWithPanels.has(el.dataset.visual)) continue;
          (el.closest('.paperEvidence')?evidence:extras).push(el.dataset.visual);
        }
        const coverage={topics:covered.size,topicPanels:idsWithPanels.size,
          evidencePanels:evidence.length,extraPanels:extras.length};
        if(listVisuals) Object.assign(coverage,{byPaper,evidence,extras});
        return {papers:papers.length,visible,blocks,coverage,bad,rpc:lib.chapters.some(c=>c.id==='rpc')};
      },listVisuals);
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
      console.log(width,listVisuals?JSON.stringify(result):result);
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
