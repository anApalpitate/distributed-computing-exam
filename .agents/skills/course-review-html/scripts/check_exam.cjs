// Exercise the real Exam menu in a disposable context, without submitting or reading personal records.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),__dirname]}));
const [file,mode='full',runs='12',banks='mock,basic,applied,class']=process.argv.slice(2);
if(!file||!['full','quick'].includes(mode)||!Number.isInteger(+runs)||+runs<1||+runs>500)
  throw Error('node check_exam.cjs FILE [full|quick] [1..500] [mock,basic,applied,class]');
const expected=new Set(banks.split(','));
const url=pathToFileURL(path.resolve(file)).href;
(async()=>{
  const browser=await chromium.launch({channel:process.env.REVIEW_BROWSER||'chrome'});
  try{
    const page=await browser.newPage({offline:true});
    page.setDefaultTimeout(5000);
    await page.goto(url+'#exam');
    const data=JSON.parse(await page.textContent('#library'));
    const bank=new Map(data.chapters.flatMap(c=>c.topics.flatMap(t=>t.questions.map(q=>[q.id,q]))));
    const source=q=>q.source!=='peer'?q.source:Number(q.id.slice(-3))<=300?'basic':'applied';
    const controls=page.locator('[name=examSource]');
    assert.ok(await controls.count(),'Expected the Exam reader and source picker');
    for(const input of await controls.all()) await input.setChecked(expected.has(await input.inputValue()));
    const visited=new Set(), classes=[], overlap=[];
    let previous=new Set();
    for(let i=0;i<Number(runs);i++){
      await page.click('[data-start='+mode+']');
      if(i) await page.click('[data-test=replace]');
      const ids=await page.evaluate(()=>JSON.parse(localStorage.getItem('distributed-computing.exam.reader.v1.sheet.v1')).ids);
      if(mode==='full') assert.equal(ids.pop(),'rpc-q01');
      assert.equal(ids.length,mode==='full'?22:10);
      const qs=ids.map(id=>bank.get(id));
      assert.deepEqual(new Set(qs.map(source)),expected);
      const groups=new Set(qs.map(q=>q.examGroup||q.id));
      assert.equal(groups.size,qs.length,'same family in one sheet');
      const examples=qs.filter(q=>q.source==='class');
      if(expected.has('class')){
        assert.equal(examples.length,1,'classroom quota');
        classes.push(examples[0].id);
        if(classes.length%4===0) assert.equal(new Set(classes.slice(-4)).size,4,'classroom cycle');
      }
      if(i) overlap.push([...groups].filter(k=>previous.has(k)).length);
      previous=groups;
      ids.forEach(id=>visited.add(id));
      await page.click('#close');
      await page.goto(url+'#exam');
    }
    console.log(JSON.stringify({mode,runs:Number(runs),banks,unique:visited.size,classes,overlap}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
