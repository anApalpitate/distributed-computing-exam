// Run against the offline reader or a deployed copy, without touching real study records.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const url=process.argv[2]||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const summaries={
  storage:['01','02','03'],
  'rpc-summary':['04','05','06','07','08','09'],
  models:['10','11','12','13','14'],
  chips:['15','16','17','18','19','20','21'],
  cluster:['22'],
  classroom:['more','rpc']
};

async function check(browser,width){
  const touch=width<800;
  const p=await browser.newPage({viewport:{width,height:800},isMobile:touch,hasTouch:touch,offline:url.startsWith('file:')});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  const click=s=>touch?p.tap(s):p.click(s);
  const ids=()=>p.locator('article[data-chapter]').evaluateAll(nodes=>nodes.map(n=>n.dataset.chapter));
  const layout=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll(
    '#paper, #options, #rpc-diagram, .rpcDevice, .rpcFeedback, .storyTools, .lessonLinks, .ovGuide, .ovGuide table, .ovChart, .ovNode, .ovGuide th button'
  )].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className||n.id)),[]);
  await p.goto(url,{timeout:90000});
  assert.deepEqual(await ids(),['01']);
  let total=0;
  for(const [i,[key,members]] of Object.entries(summaries).entries()){
    await click('#learn');
    await click('[data-single="'+key+'"]');
    assert.deepEqual(await ids(),[key]);
    await layout();
    assert.equal(await p.locator('#paper [data-drill],#paper [data-paper-mark],#meter:visible').count(),0);
    await click('#learn');
    assert.deepEqual(await p.locator('#chapterList .chosen').evaluateAll(ns=>ns.map(n=>n.dataset.single)),[key]);
    await click('#multi');
    assert.deepEqual(await p.locator('[name=chapter]:checked').evaluateAll(ns=>ns.map(n=>n.value)),[key]);
    await layout();
    await click('#applyScope');
    if(key==='rpc-summary'){
      for(const mode of ['send','read','cxl','all']){
        await click('[data-rpc-mode="'+mode+'"]');
        assert.equal(await p.getAttribute('.rpcScene','data-mode'),mode);
        assert.equal(await p.getAttribute('.rpcModes [aria-pressed=true]','data-rpc-mode'),mode);
        await layout();
      }
    }
    if(['storage','models','chips'].includes(key)){
      assert.equal(await p.locator('.ovGuide tbody tr').count(),members.length);
      assert.ok(await p.locator('.ovGuide dt').count()>=6);
      for(const n of [1,2,0]){
        await click('[data-ov-mode="'+n+'"]');
        assert.equal(await p.getAttribute('.ovModes [aria-pressed=true]','data-ov-mode'),String(n));
        await layout();
      }
      for(const member of members){
        await click('#'+key+'-work-'+member+' [data-related]');
        assert.deepEqual(await ids(),[member]);
        await click('#theoryReturn');
      }
    }
    const container=key==='rpc-summary'?'.rpcWork':'.storyTools';
    const refs=await p.locator(container+' [data-related]').evaluateAll(ns=>ns.map(n=>n.dataset.related));
    assert.deepEqual([...new Set(refs.map(r=>r.split('-')[0]))].sort(),members);
    for(const target of refs){
      await click(container+' [data-related="'+target+'"]');
      assert.equal(await p.getAttribute('#toc [aria-current]','data-jump'),target);
      await layout();
      await click('#theoryReturn');
      assert.deepEqual(await ids(),[key]);
      total++;
    }
    await click('#learn');
    await click('[data-route="group-'+(i+1)+'"]');
    assert.deepEqual(await ids(),members);
    assert.equal(await p.locator('.lessonLinks [data-related="'+key+'"]').count(),members.length);
    await click('article[data-chapter="'+members[0]+'"] [data-related="'+key+'"]');
    assert.deepEqual(await ids(),[key]);
    await click('#theoryReturn');
    assert.deepEqual(await ids(),members);
    await p.goto(url+'#'+key);
    assert.deepEqual(await ids(),[key]);
    if(key==='rpc-summary'){
      assert.equal(await p.locator('#rpc-terms dt').count(),7);
      assert.equal(await p.locator('.rpcWork').count(),6);
      await click('.rpcSummary .links [data-related="04"]');
      assert.deepEqual(await ids(),['04']);
      await click('#theoryReturn');
      continue;
    }
    await p.locator('.example summary').first().click();
    await p.reload({timeout:30000});
    assert.deepEqual(await ids(),[key]);
    assert.equal(await p.locator('.example[open]').count(),1);
  }
  await click('#overview');
  if(touch) await click('#toggle');
  await click('#scope');
  for(const id of Object.keys(summaries)) assert.equal(await p.locator('[data-single="'+id+'"]').count(),0);
  await click('#close');
  await p.addInitScript(group=>{
    const key='distributed-computing.exam.reader.v1', record=JSON.parse(localStorage.getItem(key));
    Object.assign(record,{ids:group,readIds:group,drill:false,shelf:false,places:{[group.join()]:{id:'rpc-terms',offset:4}}});
    localStorage.setItem(key,JSON.stringify(record));
  },summaries['rpc-summary']);
  await p.reload({timeout:30000});
  assert.deepEqual(await ids(),['rpc-summary']);
  assert.equal(await p.getAttribute('#toc [aria-current]','data-jump'),'rpc-terms');
  assert.deepEqual(errors,[]);
  console.log(width+'px: 6 independent summaries, '+total+' links, RPC diagram, reading ranges and resume passed');
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{for(const width of [320,1366]) await check(browser,width)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
