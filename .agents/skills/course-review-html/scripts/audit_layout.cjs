// Use trusted local builds only. Load no remote resources and never attach to an existing profile.
const fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),__dirname]}));
const [file,folder,dimensions='1366x768,390x844,320x568,568x320',routes='home']=process.argv.slice(2);
if(!file||!folder||!fs.statSync(file).isFile()) throw Error('node audit_layout.cjs FILE OUT [1366x768,390x844] [home,search,exam]');
const url=pathToFileURL(path.resolve(file)).href;
const report=[];
async function inspect(browser,size,route){
  if(!/^\d{3,4}x\d{3,4}$/.test(size)||!/^[-\w]+$/.test(route)) throw Error('Invalid viewport or route');
  const [width,height]=size.split('x').map(Number), phone=width<=960;
  const context=await browser.newContext({offline:true,viewport:{width,height},isMobile:phone,hasTouch:phone});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network request')});
  try{
    await p.goto(url+(route==='home'?'':'#'+route),{timeout:15000});
    await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const metrics=await p.evaluate(route=>{
      const $=s=>document.querySelector(s);
      const box=e=>e.getBoundingClientRect();
      const root=$('dialog[open]')||document;
      const pane=$('dialog[open] #options,dialog[open] #panel-body')||$('dialog[open]')||$('#reader')||document.scrollingElement;
      const active=$('dialog[open] #options')||pane;
      const targets=[...root.querySelectorAll('button,summary,a,input,select')].filter(el=>{
        const r=box(el);
        if(!r.width||r.top<0||r.bottom>innerHeight) return false;
        return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      });
      const overflow=[...document.querySelectorAll('body,header,main,#paper,#page,.question,.actions,.pageTurn,.return,.counter,.practiceFoot,.sheetNav,.links,.stepText,dialog[open],#options,.studyTabs,.examMenu,.readingTools,.filters,.searchBox,.primer,.confirmActions,.paths,.practiceHead,.myTabs,.storyTools,.prose,.sources,.cardGrid')]
        .filter(e=>e.clientWidth&&e.scrollWidth-e.clientWidth>2)
        .map(e=>e.id||e.className||e.tagName);
      const top=e=>e?Math.round(box(e).top):null;
      const search=$('.searchBox');
      const visibleTop=selector=>{
        const node=root.querySelector(selector);
        return node&&box(node).height?top(node):null;
      };
      // Both supported readers consume valid hash routes. An invalid fragment can render a plausible home page.
      const exam=!!$('#library'), generic=!!$('#course');
      const destination=exam?({
        practice:'.sources [data-pool]',search:'#searchTerms',exam:'dialog[open] [name=examSource]',
        mistakes:'dialog[open] [data-errors]',rpc:'[id="rpc-q01"]',peer:'.practicePage .tag.peer'
      })[route]:null;
      const routeError=route==='home'||(!exam&&!generic)?null:
        location.hash?'unconsumed route '+route:
        typeof destination==='string'&&visibleTop(destination)===null?'missing target '+route:null;
      return {routeError,lessonButton:visibleTop('.pageTurn [data-theory],.question [data-from]'),
        returnButton:visibleTop('#theoryReturn,#studyReturn,.return [data-back]'),viewport:[innerWidth,innerHeight],visibleControls:targets.length,
        readerHeight:active.clientHeight,scrollHeight:active.scrollHeight,
        overview:visibleTop('.paperOverview'),firstTopic:visibleTop('.topic'),firstParagraph:visibleTop('.story .prose p'),
        firstPrompt:visibleTop('.question .prompt strong,#sheetPrompt'),firstChoice:visibleTop('.choices label'),
        confirmTop:top($('[data-test=submit],#filterForm .primary')),
        searchHeight:search?Math.round(box(search).height):null,overflow:[...new Set(overflow)]};
    },route);
    if(metrics.routeError) errors.push(metrics.routeError);
    const name=size+'-'+route;
    await p.screenshot({path:path.join(folder,name+'.png')});
    report.push({size,route,...metrics,errors});
    console.log(name,metrics.visibleControls+' visible controls',metrics.scrollHeight+'px scroll',metrics.overflow,errors);
  }finally{await context.close()}
}
(async()=>{
  fs.mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({channel:process.env.REVIEW_BROWSER||'chrome'});
  try{
    for(const size of dimensions.split(',')) for(const route of routes.split(',')) await inspect(browser,size,route);
    fs.writeFileSync(path.join(folder,'metrics.json'),JSON.stringify(report,null,2)+'\n');
    if(report.some(r=>r.overflow.length||r.errors.length)) process.exitCode=1;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
