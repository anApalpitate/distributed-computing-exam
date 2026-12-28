'use strict';
const {chapters, images, glossary} = JSON.parse(document.getElementById('library').textContent);
const $ = id => document.getElementById(id);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const esc = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const questions = c => c.topics.flatMap(t => t.questions);
const bank = chapters.flatMap(questions);
const keys = chapters.map(c => c.id);
const storeKey = 'distributed-computing.exam.reader.v1';
// 笔记独立存储，滚动保存阅读进度时不会重写笔记。
const noteKey=id=>storeKey+'.note.'+id;
const favoritePrefix=storeKey+'.favorite.';
const favorites=new Set();
const noteItems=c=>c.topics.flatMap(t=>[t,...t.questions]);
const notes=new Map(), unsaved=new Set();
for(const {id} of chapters.flatMap(noteItems)){
  try {
    const text=localStorage.getItem(noteKey(id));
    if(text?.trim()) notes.set(id,text);
  } catch { break; }
}
const types = {recap:'考前速记', core:'核心知识', explain:'详解与实例', map:'图表与公式',
  prompt:'题干与选项', answer:'参考答案', analysis:'答题分析', ref:'原文出处'};
const defaults = Object.fromEntries(Object.keys(types).map(k => [k,
  ['recap','core','explain','map','prompt'].includes(k) ? 'open' : 'fold']));
const states = {all:'全部', todo:'未掌握', done:'已掌握'};
const outcomes = {all:'不限',wrong:'上次答错',right:'上次答对',unseen:'未核对'};
const sources = {all:'全部题目', mock:'模拟单选', peer:'同学补充', basic:'补充 · 基础', applied:'补充 · 应用', class:'课堂单选', rpc:'RPC 简答', extra:'补充辨析'};
const groups = [...new Set(chapters.map(c=>c.group))];
const inGroup = group=>chapters.filter(c=>c.group===group).map(c=>c.id);
const owner=new Map(chapters.flatMap(c=>noteItems(c).map(item=>[item.id,c.id])));
const byId=new Map(bank.map(q=>[q.id,q]));
// The original two banks each assigned 14 IDs per paper through 14, then 13.
function retiredPeer(id){
  const m=typeof id==='string'&&/^(\d{2})-s(\d{3})$/.exec(id);
  if(!m||byId.has(id)||+m[2]<1||+m[2]>600) return false;
  const offset=(+m[2]-1)%300;
  return +m[1]===(offset<196?1+Math.floor(offset/14):15+Math.floor((offset-196)/13));
}
const local=location.protocol==='file:';
const routes = new Map([
  ...keys.map(id=>[id,{ids:[id]}]),
  ['practice',{ids:keys,drill:true}],
  ['favorites',{ids:keys,drill:true,collection:'saved'}],
  ...groups.map((name,i)=>['group-'+(i+1),{ids:inGroup(name)}]),
  ...['all','mock','peer','basic','applied','class','extra'].map(source=>[source,{ids:keys,source,drill:source!=='all'}])
]);
// Persist only the selected letters. Verification and individual folds last for this view.
const checked=new Set();
const picksKey=storeKey+'.picks';
let picks={};
const reader = $('reader'), paper = $('paper'), nav = $('toc'), panel = $('panel');
// 手机目录是临时抽屉，独立于电脑端已保存的收起状态。
const compact = matchMedia('(max-width:800px), (max-width:960px) and (pointer:coarse)');
let drawerOpen = false;
let state = {ids:[keys[0]], status:'all', source:'all', collection:'all', outcome:'all', marks:{}, prefs:{}, places:{}, collapsed:false};
function storageWarning(){
  $('notice').hidden=false;
  $('notice').textContent='当前浏览器无法保存进度或收藏，关闭页面前请留意。';
}
try {
  picks=JSON.parse(localStorage.getItem(picksKey)||'{}');
  Object.assign(state, JSON.parse(localStorage.getItem(storeKey) || '{}'));
  for(const q of bank) if(localStorage.getItem(favoritePrefix+q.id)==='1') favorites.add(q.id);
} catch { storageWarning(); }
function save(){
  try { localStorage.setItem(storeKey, JSON.stringify(state)); }
  catch { storageWarning(); }
}
function scope(){ return chapters.filter(c => state.ids.includes(c.id)); }
function preferenceKey(){ return state.ids.length === 1 ? state.ids[0] : 'multi'; }
let fullReading=false;
function options(){ return {...defaults, ...state.prefs[preferenceKey()],
  ...(fullReading?{core:'open',explain:'open',map:'open',recap:'open'}:{})}; }
function filtered(){ return state.source !== 'all' || state.status !== 'all' || state.collection==='saved' || state.outcome!=='all'; }
function clearFilters(){ state.status=state.source=state.collection=state.outcome='all'; }
const questionPool=q=>q.source==='peer'?(Number(q.id.slice(-3))<=300?'basic':'applied'):q.source;
function inPool(q){
  return (state.collection!=='saved' || favorites.has(q.id))
    && (state.source==='all' || state.source===q.source || state.source===questionPool(q))
    && (state.outcome==='all' || examRoom.outcome(q)===state.outcome);
}
function matches(q){
  return inPool(q) && (state.status==='all' || Boolean(state.marks[q.id])===(state.status==='done'));
}
const mastered = list => list.filter(q => state.marks[q.id]).length;
let prefs, visible, pool, anchors=[], active='', frame=0, saveTimer;
const hidden = key => prefs[key] === 'hide';
const opened = key => prefs[key] === 'open';
const fragment = (id, title, kind, html, expand=opened(kind)) => hidden(kind) || !html ? '' :
  `<details class="fold ${kind}" id="${id}" data-kind="${kind}" ${expand?'open':''}>
    <summary>${title}${icon('down')}</summary><div class="copy">${html}</div></details>`;

function noteButton(id){
  return `<button class="writeNote${notes.has(id)?' hasNote':''}" data-note="${id}" aria-controls="note-${id}" aria-expanded="false">
    ${icon('note')}<span>${notes.has(id)?'查看笔记':'写笔记'}</span></button>`;
}
function noteBox(id){
  return `<div class="noteBox" id="note-${id}" hidden></div>`;
}
function noteDot(id){
  return `<span class="noteDot" data-noted="${id}" role="img" aria-label="有笔记" title="有笔记" ${notes.has(id)?'':'hidden'}></span>`;
}
function savedIcon(id){
  return `<span class="savedIcon" data-saved="${id}" role="img" aria-label="已收藏" title="已收藏" ${favorites.has(id)?'':'hidden'}>${icon('bookmark')}</span>`;
}
function favoriteButton(q){
  const on=favorites.has(q.id);
  return `<button class="favorite" data-favorite="${q.id}" aria-label="收藏习题 ${esc(q.num)}" aria-pressed="${on}">
    ${icon('bookmark')}<span>${on?'已收藏':'收藏'}</span></button>`;
}
function preview(key,title,formula=''){
  const image=`<img src="${images[key]}" alt="${esc(title)}">`;
  return `<button class="preview ${formula?'formula':''}" data-zoom="${key}" aria-label="放大${esc(title)}">${image}${mobileLayout.figure(key)}${icon('zoom')}</button>`+
    (formula?`<pre tabindex="0"><code>${esc(formula)}</code></pre>`:'');
}
function tags(q){
  return `<span class="tag ${q.source}">${q.source==='class'?icon('star'):''}${q.source==='peer'?sources[questionPool(q)]:sources[q.source]}</span>`;
}
function choices(q){
  if(!q.choices) return '';
  return `<div class="choices" role="radiogroup" aria-label="${esc(q.name)}">`+
    Object.entries(q.choices).map(([letter,text])=>`<label>
    <input type="radio" name="pick-${q.id}" data-pick="${q.id}" value="${letter}" ${picks[q.id]===letter?'checked':''}>
    <b>${letter}</b><span>${esc(text)}</span></label>`).join('')+'</div>';
}
function analysisWithEvidence(q){
  if(q.source!=='peer') return q.analysis;
  return q.analysis.replace(/<p lang="en">[\s\S]*?<\/p>/,excerpt=>
    `<details class="evidence"><summary>英文依据 ${icon('down')}</summary>${excerpt}</details>`);
}
function results(q){
  const id=q.id, picked=picks[id], tested=checked.has(id);
  const data={...q};
  let feedback='', check='';
  if(q.choices){
    if(tested){
      const topic=byId.has(id)&&q.ref?.match(/href="#(\d+-k\d+)"/)?.[1];
      data.analysis=analysisWithEvidence(q)+(topic?`<a class="theoryLink" href="#${topic}">回看原理 ${icon('arrow')}</a>`:'');
      data.answer=`<strong>${q.correct}.</strong> ${esc(q.choices[q.correct])}`;
      feedback=`<b role="status" class="${picked===q.correct?'right':'wrong'}">${picked===q.correct?'回答正确':'再想一想'}</b>`;
      check=`<button data-retry="${id}">重答</button>`;
    }else{
      check=`<button data-check="${id}" ${picked?'':'disabled'}>${icon('check')}核对答案</button>`;
    }
  }
  if(q.figure && !hidden('map')) data.map=preview('rpc',q.figure);
  const fields=['map','answer','analysis','ref'].filter(k=>
    (!q.choices || tested) && data[k] && !hidden(k));
  const show=k=>(k==='map' && q.source==='rpc'?state.prefs[preferenceKey()]?.map==='open':opened(k)) || (tested && k!=='ref' && !state.prefs[preferenceKey()]?.[k]);
  const label=k=>k==='map'?'流程图':types[k];
  const actions=fields.map(k=>`<button class="${k}" data-show="${k}" aria-controls="${id}-${k}" aria-expanded="${show(k)}">${label(k)}${icon('down')}</button>`).join('');
  const bodies=fields.map(k=>`<div class="copy result ${k}" id="${id}-${k}" ${show(k)?'':'hidden'}><b class="resultName">${label(k)}</b>${data[k]}</div>`).join('');
  return `<div class="actions">${check}${feedback}${actions}${favoriteButton(q)}${noteButton(id)}</div>${noteBox(id)}${bodies}`;
}
function question(q){
  const title=`<span class="number">${q.num}</span>${tags(q)}`;
  const prompt=`<strong>${esc(q.name)}</strong>${q.hint?`<p class="hint">${esc(q.hint)}</p>`:''}${choices(q)}`;
  return `<section id="${q.id}" class="question" data-point>
    ${noteDot(q.id)}
    <label class="mark"><input type="checkbox" data-mark="${q.id}" ${state.marks[q.id]?'checked':''} aria-label="${q.num} 已掌握">已掌握</label>
    ${hidden('prompt')?`<div class="short">${title}</div>`:fragment(q.id+'-prompt',title,'prompt',prompt)}
    <div class="review">${results(q)}</div></section>`;
}
// INSERT DIAGRAMS
function flowRow(t){
  return `<button class="flowRow" data-jump="${t.id}">
    <span class="stepLabel"><b>${t.step}</b>${esc(t.label)}</span>
    <span class="routeNodes">${t.nodes.map(v=>`<span>${esc(v)}</span>`).join(icon('arrow'))}</span>
  </button>`;
}
function lessonStart(c){
  if(!c.file) return '';
  if(state.drill) return `<button class="fullRead" data-full="${c.id}">${icon('book')}读完整篇</button>`;
  const quick=hidden('recap')?'':`<details class="leadRecall" ${state.prefs[preferenceKey()]?.recap==='open'&&prefs.recap==='open'?'open':''} id="${c.id}-recap" data-kind="recap">
    <summary>${icon('bulb')}<span><b>考前速记</b>${esc(c.primer.overview)}</span>${icon('down')}</summary>
    <div class="copy">${c.intro}</div></details>`;
  const expandFlow=opened('map')&&(state.prefs[preferenceKey()]?.map==='open'||state.ids.length>1);
  const dive=fragment(c.id+'-flow',icon('map')+'图解 · 跟踪数据流','map',
    walkthrough(c)+`<details class="quickFlow"><summary>按知识点速览 ${icon('down')}</summary><div class="flow">${c.topics.map(flowRow).join('')}</div></details>`,expandFlow);
  const n=questions(c).length;
  const limited=['core','explain','map','recap'].some(k=>!opened(k));
  return `${quick}<div class="readingTools">
    ${limited?`<button class="fullRead" data-full="${c.id}">${icon('book')}读完整篇</button>`:`<button data-jump="${c.topics[0].id}">${icon('book')}读原理</button>`}
    <button data-recite="${c.id}">${icon('bulb')}闭卷复述</button>
    <button data-drill="${c.id}" ${n?'':'disabled'}>${icon('file')}${filtered()?`只练 ${n} 题`:'练本篇'}</button>
    </div>
    <div class="scenario"><small>贯穿案例 · 示例数据用于演示</small><h2>${esc(c.caseTitle)}</h2><p>${esc(c.case)}</p></div>
    ${dive}`;
}
function lessonBody(t){
  const title=`<span class="knum">${t.step||t.num}</span>${esc(t.label||t.name)}${noteDot(t.id)}`;
  if(!state.drill && owner.get(t.id)==='more'){
    return `<h2>${title}</h2>`+fragment(t.id+'-supplement',icon('book')+'课堂延伸与依据','explain',studyDesk.supplement(t));
  }
  if(!t.lesson || state.drill) return `<h2>${title}</h2>`;
  const core=fragment(t.id+'-core',title,'core',t.lesson) || `<h2>${title}</h2>`;
  const notes=t.blocks.map(([kind,text],i)=>fragment(t.id+'-'+i,
    kind==='map'?icon('layers')+'示例表格':icon('book')+(i?'进一步辨析':esc(t.name)),kind,text));
  if(t.figure) notes.push(fragment(t.id+'-fig',icon('map')+esc(t.figure),'map',preview(t.id,t.figure,t.formula)));
  return core+notes.join('');
}
function topic(t){
  const practice=t.questions.length?`<details class="work" id="${t.id}-work" ${!t.lesson||state.drill||filtered()?'open':''}>
    <summary>${icon('file')}配套练习 · ${t.questions.length} 题${icon('down')}</summary>
    ${t.questions.map(question).join('')}</details>`:'';
  return `<section id="${t.id}" class="topic" data-point>
    ${lessonBody(t)}<div class="topicTools">${t.lesson&&!state.drill&&!hidden('map')?`<button class="toBoard" data-trace="${t.id}">${icon('map')}看这一步</button>`:''}${noteButton(t.id)}</div>${noteBox(t.id)}
    ${practice}</section>`;
}
function recapEnd(c){
  if(!c.file||state.drill) return '';
  return `<section class="finish" id="${c.id}-finish" data-point>
    <h2>回顾 · ${esc(c.caseTitle)}</h2>
    ${fragment(c.id+'-compare',icon('layers')+'关键对照 · 教学示意','map',c.comparison)}
    ${studyDesk.primer(c)}
    <p>${esc(c.recall)}</p>
    <div class="readingTools"><button data-recite="${c.id}">${icon('bulb')}闭卷复述</button>
    <button data-drill="${c.id}" ${questions(c).length?'':'disabled'}>练本篇 ${icon('arrow')}</button>
    ${studyDesk.compareButton(c.id)}</div></section>`;
}
function recite(id){
  const c=chapters.find(c=>c.id===id);
  const rows=c.topics.map(t=>`<details class="checkpoint">
    <summary>核对第 ${t.step} 步 ${icon('down')}</summary>
    <h3>${esc(t.label)}</h3><p>${esc(t.keypoint)}</p>
    <button data-reread="${t.id}">回看这一步 ${icon('arrow')}</button></details>`).join('');
  $('panel').dataset.chapter=id;
  dialog('recitePanel',c.name+' · 闭卷复述',`<div id="reciteList">
    <h3>${esc(c.caseTitle)}</h3><p>${esc(c.case)}</p>
    <p class="cue">先口述或画出完整过程。每一步是谁在处理，改变了什么，为什么需要它？讲完再核对。</p>
    ${rows}
    <details class="transfer checkpoint"><summary>换一个条件再试 ${icon('down')}</summary><p>${esc(c.variation)}</p>
    <details class="checkpoint"><summary>核对推理 ${icon('down')}</summary><p>${esc(c.solution)}</p></details></details>
    <p class="hint">对照每一步想一想，哪些能独立讲清，哪些需要提示，哪些仍讲不清？复述不改变习题掌握记录。</p>
    ${footer('<button data-again>重新复述</button><button class="primary" data-finish>返回阅读</button>')}
    </div><div id="reread" hidden></div>`);
}
let checkPosition=0;
function reread(id){
  const c=chapters.find(c=>c.id===owner.get(id));
  const t=c.topics.find(t=>t.id===id);
  checkPosition=$('options').scrollTop;
  $('reciteList').hidden=true;
  $('reread').innerHTML=`<button data-back>‹ 返回核对</button><h3>${t.step}　${esc(t.label)}</h3>
    <div class="routeNodes">${t.nodes.map(v=>`<span>${esc(v)}</span>`).join(icon('arrow'))}</div>
    <div class="copy">${t.lesson}${t.blocks.map(b=>b[1]).join('')}</div>
    <button data-back>‹ 返回核对</button>`;
  $('reread').hidden=false;
  mobileLayout.tables($('reread'));
  $('options').scrollTop=0;
  $('reread').querySelector('button').focus({preventScroll:true});
}
function chapterName(c){ return (c.file?c.id+'　':'')+c.name; }
function chapter(c){
  const qs=questions(c);
  const title=c.title?.startsWith(c.name+'：')?c.title.slice(c.name.length+1):c.title;
  const fullTitle=title && title!==c.name ? `<p class="subtitle">${esc(title)}</p>` : '';
  return `<article data-chapter="${c.id}" data-pdf="${c.pdf||''}">
    <div class="chapter" id="${c.id}" data-point>
      <div class="hero">
        <div class="eyebrow">${c.file?'第 '+c.id+' 篇　':''}${esc(c.group)}</div>
        <h1>${esc(c.name)}</h1>${fullTitle}
        <div class="meta"><span>${icon('layers')}${c.topics.length} 个知识点</span><span>${icon('file')}${qs.length} 道练习</span>
        ${c.pages?`<span>${icon('book')}原文 ${c.pages} 页</span>`:''}</div>
        ${$('art').innerHTML}
      </div>
      ${lessonStart(c)}
      ${c.id==='rpc'?`<div class="readingTools"><button data-rpc-practice>${icon('note')}闭卷默画与十步自核</button></div>`:''}
      ${fragment(c.id+'-ref',icon('book')+'原文出处','ref',c.citation)}
    </div>
    ${c.topics.map(topic).join('')}
    ${recapEnd(c)}
    <div class="end">
      <div class="links"><button data-jump="${c.id}">回到篇首</button>
      ${state.ids.length===1 && c.id!==keys.at(-1)?`<button data-next>下一篇 ${icon('arrow')}</button>`:''}</div>
    </div></article>`;
}
function toc(c){
  return `<div class="tocGroup" data-chapter="${c.id}">
    <button class="navChapter" data-jump="${c.id}">${state.ids.length>1?esc(chapterName(c)):c.file?'篇首 · '+esc(c.name):esc(c.name)}</button>
    ${c.topics.map(t=>`<div class="navTopic">
      <div class="navHeading"><button class="topicLink" data-jump="${t.id}"><span>${t.step||t.num}</span>${esc(t.label||t.name)}${noteDot(t.id)}</button>
      ${t.questions.length?`<button class="navCount" data-list="${t.id}" aria-controls="list-${t.id}"
        aria-label="${esc(t.label||t.name)}，${t.questions.length} 道题" aria-expanded="${state.drill||filtered()||!c.file}">${t.questions.length} 题 ${icon('down')}</button>`:''}</div>
      <div id="list-${t.id}" class="navQuestions" ${state.drill||filtered()||!c.file?'':'hidden'}>
      ${t.questions.map(q=>`<button class="qLink" data-jump="${q.id}" title="${esc(q.name)}">
        <span class="dot">${icon('check')}</span><span class="qNo">${q.num}</span>
        <span class="qName">${hidden('prompt')?'练习':esc(q.name)}</span>
        ${noteDot(q.id)}${savedIcon(q.id)}
        ${q.source==='class'?icon('star'):q.source==='extra'?'<span class="plus">+</span>':''}</button>`).join('')}</div>
      </div>`).join('')}
      ${c.file&&!state.drill?`<button class="navRecap" data-jump="${c.id}-finish">${icon('bulb')}回顾与补充例题</button>`:''}</div>`;
}
function updateProgress(){
  const list=pool;
  const count=mastered(list);
  $('navTitle').textContent=state.ids.length===1?'本篇目录':'复习目录';
  $('progress').textContent=`手动掌握 ${count} / ${list.length}`;
  const choices=list.filter(q=>q.choices);
  $('verified').textContent=choices.length?`单选已核对 ${choices.filter(q=>examRoom.outcome(q)!=='unseen').length} / ${choices.length}`:'';
  $('meter').max=list.length||1;
  $('meter').value=count;
  $('total').textContent=`${mastered(bank)} / ${bank.length}`;
  for(const e of all('.qLink',nav)) e.classList.toggle('done',!!state.marks[e.dataset.jump]);
}
function sidebar(){
  const open=compact.matches ? drawerOpen : !state.collapsed;
  document.body.classList.toggle('closed',!open);
  $('scrim').hidden=!(compact.matches && open);
  reader.inert=compact.matches && open;
  $('toggle').setAttribute('aria-expanded',String(open));
  $('toggle').setAttribute('aria-label',$('toggle').title=open?'收起目录':'展开目录');
}
function closeDrawer(){
  if(!drawerOpen) return;
  drawerOpen=false;
  sidebar();
}
function linkSources(root){
  const article=root.closest('article');
  const pdf=article.dataset.pdf;
  if(!pdf) return;
  for(const a of all('a[href^="essays/"]',root)){
    if(local){ a.target='_blank'; a.rel='noopener'; }
    else a.replaceWith(a.textContent+'（PDF 仅本地项目可用）');
  }
  for(const el of all('[data-page]',root)){
    if(local){
      const link=document.createElement('a');
      link.href=pdf+'#page='+el.dataset.page;
      link.target='_blank';
      link.rel='noopener';
      link.textContent=el.textContent;
      link.className='pageLink';
      el.replaceWith(link);
    }
  }
}
function resetAttempt(id,clear){
  checked.delete(id);
  if(clear){
    delete picks[id];
    all('input[data-pick]',$(id)).forEach(input=>input.checked=false);
  }
  try { localStorage.setItem(picksKey,JSON.stringify(picks)); }
  catch { storageWarning(); }
  renderResult(id);
}
function renderResult(id){
  const area=$(id).querySelector('.review');
  const editing=!!area.querySelector('textarea') && !$('note-'+id).hidden;
  area.innerHTML=results(byId.get(id));
  mobileLayout.tables(area);
  linkSources(area);
  if(editing) toggleNote(id,true);
}
function highlight(){
  frame=0;
  const edge=reader.getBoundingClientRect().top+65;
  const point=anchors.findLast(el=>el.offsetHeight && el.getBoundingClientRect().top<=edge) || anchors[0];
  const key=point?.id || '';
  if(active===key) return;
  active=key;
  all('[aria-current]',nav).forEach(el=>el.removeAttribute('aria-current'));
  all('.current',nav).forEach(el=>el.classList.remove('current'));
  const link=nav.querySelector(`[data-jump="${key}"]`) || nav.querySelector('.topicLink');
  if(!link) return;
  if(link.classList.contains('qLink')) showNavList(link.closest('.navTopic'),true);
  link.setAttribute('aria-current','location');
  link.closest('.navTopic')?.classList.add('current');
  const y=link.offsetTop-nav.scrollTop;
  if(y<0 || y+link.offsetHeight>nav.clientHeight) nav.scrollTop=link.offsetTop-nav.clientHeight/3;
}
function position(){
  highlight();
  const el=$(active);
  if(!el) return null;
  const point={id:active,offset:reader.scrollTop-el.offsetTop};
  const article=el.closest('article');
  if(!article) return point;
  const top=reader.getBoundingClientRect().top;
  const block=all('[data-read-block]',article).find(n=>{
    const rect=n.getBoundingClientRect();
    return rect.height&&rect.bottom>top&&rect.top<top+72;
  });
  if(block){
    point.block=block.id;
    point.gap=block.getBoundingClientRect().top-top;
  }
  point.folds=all('details[id]',article).filter(d=>d.open!==d.hasAttribute('data-initial-open')).map(d=>[d.id,d.open]);
  const walk=article.querySelector('.walk');
  if(walk) point.diagram=[walk.dataset.view,Number(walk.dataset.at)];
  return point;
}
function scrollToPoint(top){
  // 篇尾的题目也要能滚到阅读区上方。
  paper.style.paddingBottom='';
  const extra=top+reader.clientHeight-paper.offsetHeight;
  if(extra>0) paper.style.paddingBottom=(parseFloat(getComputedStyle(paper).paddingBottom)+extra)+'px';
  reader.scrollTop=top;
  highlight();
}
function reveal(el){
  if(!el) return;
  const work=el.closest('.work');
  if(work) work.open=true;
}
function restore(point){
  const el=point && $(point.id);
  if(el&&point.folds){
    for(const [id,on] of point.folds){
      const fold=$(id);
      if(fold?.tagName==='DETAILS'&&el.closest('article').contains(fold)) fold.open=on;
    }
    const walk=el.closest('article').querySelector('.walk');
    if(walk&&point.diagram){
      const [view,i]=point.diagram;
      if(['arch','seq'].includes(view)&&Number.isInteger(i)&&walk.querySelector('[data-pick-step="'+i+'"]')){
        walk.dataset.at=i;walk.dataset.view=view;paintWalk(walk);
      }
    }
    const block=point.block&&$(point.block);
    if(block?.offsetHeight&&el.closest('article').contains(block)){
      const gap=block.getBoundingClientRect().top-reader.getBoundingClientRect().top;
      scrollToPoint(reader.scrollTop+gap-point.gap);
      return;
    }
  }
  reveal(el);
  scrollToPoint(el ? el.offsetTop+Math.min(point.offset,Math.max(0,el.offsetHeight-48)) : 0);
}
function remember(){
  clearTimeout(saveTimer);
  const p=position();
  if(p) state.places[(state.drill?'practice:':'')+state.ids.join(',')]=p;
  save();
}
function jump(id){
  const el=$(id);
  if(!el) return;
  reveal(el);
  if(el.matches('.topic')) {
    const core=el.querySelector('details.core');
    if(core) core.open=true;
  }
  if(el.matches('.question')) {
    const prompt=el.querySelector('.prompt');
    if(prompt) prompt.open=true;
  }
  if(el.tagName==='DETAILS') el.open=true;
  scrollToPoint(compact.matches && el===anchors[0] && el.matches('.chapter') ? 0 : el.offsetTop-14);
}
function draw(point=null, refresh=true, revealPrompt=false){
  prefs=options();
  if(revealPrompt) prefs.prompt='open';
  if(refresh){
    checked.clear();
    pool=scope().flatMap(questions).filter(inPool);
    visible=scope().map(c=>({...c,topics:c.topics.map(t=>({...t,
      questions:t.questions.filter(matches)})).filter(t=>(!state.drill && c.file) || t.questions.length)})).filter(c=>c.topics.length);
  }
  const first=scope()[0], num=visible.flatMap(questions).length;
  const group=groups.find(g=>inGroup(g).join()===state.ids.join());
  if(state.ids.length===1&&first.file){
    $('scopeName').innerHTML=`<span class="scopeIndex">${first.id}</span><span class="scopeSpace">　</span><span class="scopeLabel">${esc(first.name)}</span>`;
  }else{
    $('scopeName').textContent=state.ids.length===1?chapterName(first):
      state.ids.length===keys.length?'全部内容':group||`自选 ${state.ids.length} 篇`;
  }
  $('badge').textContent=filtered()?String(num):'';
  $('filter').classList.toggle('selected',filtered());
  const hint=[state.collection==='saved'?'只看收藏':'',state.outcome!=='all'?outcomes[state.outcome]:'',
    state.status!=='all'?states[state.status]:'',state.source!=='all'?sources[state.source]:''].filter(Boolean);
  const bar=filtered()?`<div class="filterBar"><b>${hint.join(' · ')}　${num} 题</b>
    <button data-refresh>重新筛选</button><button data-reset>清除筛选</button></div>`:'';
  const mode=state.drill?`<div class="drillBar">练习中 <button data-full="">返回论文讲解</button>
    ${visible.flatMap(questions).some(q=>q.choices)?'<button data-quiz-range>闭卷练这组</button>':''}</div>`:'';
  paper.innerHTML=mode+bar+(num?'':`<div class="empty"><h2>没有符合条件的习题</h2><p>试试其他题目来源，或切换到全部内容。</p><p><button data-widen>在全部内容中筛选</button></p></div>`)+visible.map(chapter).join('');
  all('details[id][open]',paper).forEach(d=>d.dataset.initialOpen='');
  all('.primer details[id],.leadRecall,.chapter>.map',paper).forEach(fold=>{
    all('p,.walk,summary',fold).forEach((node,i)=>{
      if(!node.id) node.id=fold.id+'-part-'+i;
      node.dataset.readBlock='';
    });
  });
  all('.walk',paper).forEach(paintWalk);
  all('article',paper).forEach(linkSources);
  mobileLayout.tables(paper);
  nav.innerHTML=visible.map(toc).join('');
  active='';
  anchors=all('[data-point]', paper);
  updateFavoriteCount();
  updateNoteCount();
  updateProgress();
  sidebar();
  restore(point);
  save();
}
function setScope(ids){
  remember();
  state.ids=ids;
  if(state.drill&&state.collection!=='saved'){
    clearFilters();
    state.drill=false;
  }
  fullReading=false;
  panel.close();
  draw(state.places[(state.drill?'practice:':'')+ids.join(',')]);
}

function dialog(name,title,html){
  closeDrawer();
  if(name!=='recitePanel') delete panel.dataset.chapter;
  panel.className=name;
  $('panelTitle').textContent=title;
  $('options').innerHTML=html;
  mobileLayout.tables($('options'));
  if(!panel.open) panel.showModal();
  $('options').scrollTop=0;
}
function footer(actions){
  return `<div class="buttons">${actions}</div>`;
}
function updateNoteCount(){
  $('noteCount').textContent=notes.size || '';
  $('notebook').classList.toggle('hasError',unsaved.size>0);
  $('notebook').title=unsaved.size?'有笔记未保存，请先导出':'查看和导出笔记';
}
function noteStatus(id){
  if(unsaved.has(id)) return '保存失败，请在关闭前导出笔记';
  return notes.has(id)?'已保存到本机':'输入后自动保存到本机';
}
function toggleNote(id,open=$('note-'+id).hidden){
  const box=$('note-'+id), btn=paper.querySelector(`[data-note="${id}"]`);
  btn.setAttribute('aria-expanded',String(open));
  box.hidden=!open;
  if(!open){
    btn.focus({preventScroll:true});
    return;
  }
  if(!box.firstChild){
    box.innerHTML=`<textarea rows="4" placeholder="写下自己的理解、答题思路或容易漏掉的要点…" aria-label="我的笔记"></textarea>
      <div><span role="status"></span><button data-note-close="${id}" title="Ctrl + Enter">收起笔记</button></div>`;
    const input=box.querySelector('textarea');
    input.value=notes.get(id) || '';
    input.addEventListener('input',()=>{
      const text=input.value;
      if(text.trim()) notes.set(id,text);
      else notes.delete(id);
      try {
        if(notes.has(id)) localStorage.setItem(noteKey(id),text);
        else localStorage.removeItem(noteKey(id));
        unsaved.delete(id);
      } catch { unsaved.add(id); }
      btn.classList.toggle('hasNote',notes.has(id));
      for(const dot of all(`[data-noted="${id}"]`)) dot.hidden=!notes.has(id);
      btn.querySelector('span').textContent=notes.has(id)?'查看笔记':'写笔记';
      box.querySelector('[role=status]').textContent=noteStatus(id);
      updateNoteCount();
    });
    input.addEventListener('keydown',e=>{
      if(!e.isComposing && (e.key==='Escape' || (e.key==='Enter' && e.ctrlKey))){
        e.preventDefault();
        toggleNote(id,false);
      }
    });
  }
  box.querySelector('[role=status]').textContent=noteStatus(id);
  box.querySelector('textarea').focus({preventScroll:true});
  box.scrollIntoView({block:'nearest'});
}
function noteTitle(item){
  return (item.questions?'知识点 ':'习题 ')+(item.step||item.num)+'　'+(item.label||item.name);
}
function showNotebook(){
  const groups=chapters.map(c=>{
    const rows=noteItems(c).filter(o=>notes.has(o.id));
    if(!rows.length) return '';
    return `<h3>${esc(chapterName(c))}</h3>`+rows.map(o=>
      `<button class="noteEntry" data-find="${o.id}"><b>${esc(noteTitle(o))}</b>
       <span>${esc(notes.get(o.id))}</span></button>`).join('');
  }).join('');
  const tools=`<div class="recordTools"><button data-backup>学习记录备份与导入 ${icon('arrow')}</button>
    ${groups?'<button id="exportNotes">导出笔记 (.md)</button>':''}</div>`;
  dialog('notesPanel','我的笔记',tools+(groups?
    `<p class="hint">共 ${notes.size} 条 · 点击笔记回到原文。清空内容即可删除。</p>${groups}`:
    '<p class="hint">还没有笔记。在知识点或习题旁点击「写笔记」，记录你的想法。</p>'));
}
function exportNotes(){
  const lines=['# 分布式计算系统 · 我的笔记'];
  for(const c of chapters){
    const rows=noteItems(c).filter(o=>notes.has(o.id));
    if(!rows.length) continue;
    lines.push('## '+chapterName(c));
    for(const o of rows) lines.push('### '+noteTitle(o),notes.get(o.id).replace(/^/gm,'    '));
  }
  const url=URL.createObjectURL(new Blob([lines.join('\n\n')+'\n'],{type:'text/markdown;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='分布式计算系统-我的笔记.md';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function goToItem(id){
  panel.close();
  const revealPrompt=byId.has(id)&&hidden('prompt');
  if(!$(id) || (state.drill && !byId.has(id)) || revealPrompt){
    remember();
    if(!state.ids.includes(owner.get(id))) state.ids=[owner.get(id)];
    clearFilters();
    state.drill=false;
    fullReading=false;
    draw(null,true,byId.has(id));
  }
  jump(id);
}
function updateFavoriteCount(){
  $('favoriteCount').textContent=favorites.size || '';
  $('favorites').setAttribute('aria-label',`我的收藏，${favorites.size} 题`);
}
function setFavorite(id,on){
  if(on) favorites.add(id);
  else favorites.delete(id);
  // 与勾选掌握一样，保留筛选快照及题卡内已展开的解析、笔记和焦点。
  for(const button of all(`[data-favorite="${id}"]`)){
    button.setAttribute('aria-pressed',String(on));
    button.querySelector('span').textContent=on?'已收藏':'收藏';
  }
  for(const mark of all(`[data-saved="${id}"]`)) mark.hidden=!on;
  updateFavoriteCount();
}
function toggleFavorite(id){
  const on=!favorites.has(id);
  setFavorite(id,on);
  try {
    if(on) localStorage.setItem(favoritePrefix+id,'1');
    else localStorage.removeItem(favoritePrefix+id);
  } catch { storageWarning(); }
}
window.addEventListener('storage',e=>{
  if(!e.key?.startsWith(favoritePrefix)) return;
  const id=e.key.slice(favoritePrefix.length);
  if(byId.has(id)) setFavorite(id,e.newValue==='1');
});
function showFavorites(){
  const groups=chapters.map(c=>{
    const rows=questions(c).filter(q=>favorites.has(q.id));
    if(!rows.length) return '';
    return `<h3>${esc(chapterName(c))}</h3>`+rows.map(q=>
      `<button class="savedEntry" data-go="${q.id}">${icon('bookmark')}
        <span>${esc(q.num)}　${esc(q.name)}</span>${noteDot(q.id)}${icon('arrow')}</button>`).join('');
  }).join('');
  dialog('notesPanel favoritesPanel','我的收藏',groups?
    `<div class="savedTools">共收藏 ${favorites.size} 题<button id="reviewSaved">复习全部收藏</button></div>${groups}`:
    '<p class="hint">点击题目下方的书签收藏重点题，之后可在这里按篇查看或集中练习。</p>');
}
function chooseScope(){
  dialog('choose','复习范围',
    `<div class="scopeTools"><button data-all>全部内容</button><button id="multi">自选多篇</button></div>
    <div id="chapterList">${groups.map((group,i)=>`
      <button class="group" data-route="group-${i+1}">${esc(group)}<small>整个专题 ${icon('arrow')}</small></button>
      ${chapters.filter(c=>c.group===group).map(c=>`<div>
      <button data-single="${c.id}" class="${state.ids.includes(c.id)?'chosen':''}">
        <span data-chapter="${c.id}">${c.file?'第 '+c.id+' 篇':'延伸'}</span>${esc(c.name)}<small>${mastered(questions(c))} / ${questions(c).length}</small></button>
      <label hidden><input type="checkbox" name="chapter" value="${c.id}" ${state.ids.includes(c.id)?'checked':''}>${esc(chapterName(c))}</label>
      </div>`).join('')}`).join('')}</div>
    <div class="buttons" id="multiTools" hidden><button data-clear>清空选择</button><button class="primary" id="applyScope">应用范围</button></div>`);
}
function radios(name,labels){
  return Object.entries(labels).map(([value,label])=>`<label><input type="radio" name="${name}" value="${value}" ${state[name]===value?'checked':''}>${label}</label>`).join('');
}
function chooseFilter(){
  dialog('filterPanel','筛选习题',`<form id="filterForm">
    <fieldset><legend>复习范围</legend>
      <select name="range" aria-label="复习范围"><option value="">当前 · ${esc($('scopeName').textContent)}</option>
        <option value="all">全部内容</option>${groups.map((g,i)=>`<option value="${i}">${esc(g)}</option>`).join('')}</select></fieldset>
    <fieldset><legend>收藏</legend>${radios('collection',{all:'不限',saved:'只看收藏'})}</fieldset>
    <fieldset><legend>掌握情况</legend>${radios('status',states)}</fieldset>
    <fieldset><legend>单选核对结果</legend>${radios('outcome',outcomes)}</fieldset>
    <fieldset><legend>题目来源</legend>${radios('source',sources)}</fieldset>
    ${footer('<button type="button" data-reset>清除筛选</button><button class="primary">应用筛选</button>')}</form>`);
}
function settings(){
  resetKinds.clear();
  restoreDefaults=false;
  dialog('settingsPanel','显示设置',`<p class="hint">${state.ids.length===1?'只调整本篇':'跨篇设置单独保存'}。单选核对后才显示答案。</p>
    <form id="displayForm"><div class="presets">
    <button type="button" data-preset="quick">${icon('flash')}速记</button>
    <button type="button" data-preset="deep">${icon('book')}精读</button>
    <button type="button" data-preset="drill">${icon('file')}刷题</button></div>
    <p id="presetLabel" role="status">选择预设后点「应用」，或展开下方设置逐项调整。</p>
    <details class="fineSettings"><summary>逐项设置 ${icon('down')}</summary>
    ${Object.entries(types).map(([k,name])=>`<div class="row"><b>${name}</b>
      ${['open','fold','hide'].map((v,i)=>`<label><input type="radio" name="${k}" value="${v}" aria-label="${name}${['展开','折叠','隐藏'][i]}" ${prefs[k]===v?'checked':''}>${['展开','折叠','隐藏'][i]}</label>`).join('')}</div>`).join('')}
    <div class="studyRow"><button type="button" data-set="open">全部展开</button><button type="button" data-set="fold">全部折叠</button></div></details>
    ${footer('<button type="button" data-set="default">恢复默认</button><button class="primary">应用</button>')}
    </form>`);
}
function zoom(key){
  const image=paper.querySelector(`[data-zoom="${key}"] img`);
  const size=image.naturalWidth||1000;
  dialog('imagePanel',image.alt,`<button class="zoom${compact.matches?' full':''}" style="--natural:${size}px" title="点击切换原始大小"><img alt="图解" src="${images[key]}"></button>`);
}
function resetFilter(){
  clearFilters();
  panel.close();
  draw(position());
}
const resetKinds=new Set();
let restoreDefaults=false;
function applyPrefs(next){
  // 仅改变设置涉及的类别。保留其余模块在本次阅读中的开合状态。
  const point=position(), before=prefs;
  if(fullReading && resetKinds.size){
    for(const k of ['core','explain','map','recap']) resetKinds.add(k);
    fullReading=false;
  }
  const toggles=all('details',paper).map(e=>[e.id,e.dataset.kind,e.open]);
  const expanded=all('[data-show]',paper).map(e=>[e.getAttribute('aria-controls'),e.dataset.show,e.ariaExpanded==='true']);
  const key=preferenceKey();
  if(restoreDefaults) state.prefs[key]={};
  state.prefs[key]??={};
  for(const kind of resetKinds){
    if(!restoreDefaults || next[kind]!==defaults[kind]) state.prefs[key][kind]=next[kind];
  }
  panel.close();
  draw(null,false);
  for(const [id,k,on] of toggles) if(!resetKinds.has(k) && next[k]===before[k] && $(id)) $(id).open=on;
  for(const [id,k,on] of expanded) if(!resetKinds.has(k) && next[k]===before[k] && $(id)){
    $(id).hidden=!on;
    paper.querySelector(`[aria-controls="${id}"]`).ariaExpanded=String(on);
  }
  if(point){ delete point.folds; delete point.block; }
  restore(point);
}
function selected(){
  return all('input[name=chapter]:checked',panel).map(el=>el.value);
}
panel.addEventListener('submit',e=>{
  e.preventDefault();
  if(!['displayForm','filterForm'].includes(e.target.id)) return;
  const data=Object.fromEntries(new FormData(e.target));
  if(e.target.id==='displayForm'){
    const preset=e.target.dataset.preset;
    if(preset){
      state.drill=preset==='drill';
      fullReading=false;
      state.prefs[preferenceKey()]=preset==='default'?{}:data;
      panel.close();
      draw();
    }else applyPrefs(data);
  }
  else {
    remember();
    if(data.range) {if(data.collection!=='saved') state.drill=false;fullReading=false;}
    if(data.range) state.ids=data.range==='all'?keys:inGroup(groups[+data.range]);
    state.source=data.source;
    state.status=data.status;
    state.collection=data.collection;
    state.outcome=data.outcome;
    panel.close();
    draw();
  }
});
panel.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn){
    const r=panel.getBoundingClientRect();
    if(e.target===panel && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) panel.close();
    return;
  }
  if(btn.closest('.walk') && panel.contains(btn)) return;
  if(btn.dataset.favorite){ toggleFavorite(btn.dataset.favorite); return; }
  if(btn.id==='close') panel.close();
  else if(btn.dataset.reread) reread(btn.dataset.reread);
  else if(btn.hasAttribute('data-back')){
    $('reread').hidden=true;
    $('reciteList').hidden=false;
    $('options').scrollTop=checkPosition;
  }else if(btn.hasAttribute('data-again')) recite(panel.dataset.chapter);
  else if(btn.hasAttribute('data-finish')) panel.close();
  else if(btn.dataset.find){
    goToItem(btn.dataset.find);
    toggleNote(btn.dataset.find,true);
  }
  else if(btn.dataset.go) goToItem(btn.dataset.go);
  else if(btn.id==='reviewSaved') visit('favorites');
  else if(btn.id==='exportNotes') exportNotes();
  else if(btn.classList.contains('zoom')) btn.classList.toggle('full');
  else if(btn.dataset.route) setScope(routes.get(btn.dataset.route).ids);
  else if(btn.hasAttribute('data-all')) setScope([...keys]);
  else if(btn.dataset.single) setScope([btn.dataset.single]);
  else if(btn.id==='multi'){
    const multi=$('multiTools').hidden;
    $('multiTools').hidden=!multi;
    btn.textContent=multi?'单篇选择':'自选多篇';
    all('[data-single]',panel).forEach(item=>item.hidden=multi);
    all('#chapterList label',panel).forEach(item=>item.hidden=!multi);
  }else if(btn.hasAttribute('data-clear')){
    all('input[name=chapter]',panel).forEach(el=>el.checked=false);
    $('applyScope').disabled=true;
  }else if(btn.id==='applyScope' && selected().length) setScope(selected());
  else if(btn.hasAttribute('data-reset')) resetFilter();
  else if(btn.dataset.preset){
    const k=btn.dataset.preset;
    const values={...defaults,answer:'open',analysis:'open',...(k==='quick'?{core:'fold',map:'hide',explain:'hide',prompt:'fold'}:{})};
    for(const input of all('input[type=radio]',panel)) input.checked=values[input.name]===input.value;
    $('displayForm').dataset.preset=k;
    for(const b of all('[data-preset]',panel)) if(b.tagName==='BUTTON') b.setAttribute('aria-pressed',b===btn);
    $('presetLabel').textContent={quick:'篇首速记展开，知识点按需查看。',deep:'展开原理、案例、图表和详解。',drill:'只看练习，保留当前筛选。'}[k];
  }else if(btn.dataset.set){
    if(btn.dataset.set==='default'){
      $('displayForm').dataset.preset='default';
      $('presetLabel').textContent='恢复默认阅读和显示设置。';
      for(const b of all('button[data-preset]',panel)) b.setAttribute('aria-pressed','false');
    }
    restoreDefaults=btn.dataset.set==='default';
    for(const input of all('input[type=radio]',panel)){
      resetKinds.add(input.name);
      input.checked=input.value===(btn.dataset.set==='default'?defaults[input.name]:btn.dataset.set);
    }
  }
});
panel.addEventListener('change',e=>{
  if(e.target.name==='chapter') $('applyScope').disabled=!selected().length;
  if(e.target.form?.id==='displayForm'){
    resetKinds.add(e.target.name);
    $('presetLabel').textContent='已自定义，点击应用保存本次更改。';
    for(const b of all('button[data-preset]',panel)) b.setAttribute('aria-pressed','false');
  }
});
$('scope').onclick=chooseScope;
$('papers').onclick=chooseScope;
$('favorites').onclick=showFavorites;
$('notebook').onclick=showNotebook;
$('filter').onclick=chooseFilter;
$('settings').onclick=settings;
$('overview').onclick=()=>visit('practice');
for(const btn of all('footer [data-route]')) btn.onclick=()=>visit(btn.dataset.route);
$('scrim').onclick=closeDrawer;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && drawerOpen){
    closeDrawer();
    $('toggle').focus();
  }
});
compact.addEventListener('change',()=>{
  drawerOpen=false;
  sidebar();
  active='';
  highlight();
});
$('toggle').onclick=()=>{
  if(compact.matches){
    drawerOpen=!drawerOpen;
    sidebar();
    active='';
    highlight();
    return;
  }
  const point=position();
  state.collapsed=!state.collapsed;
  sidebar();
  active='';
  restore(point);
  save();
};
function showNavList(row,on){
  row.querySelector('.navQuestions').hidden=!on;
  row.querySelector('.navCount').setAttribute('aria-expanded',on);
}
nav.addEventListener('click',e=>{
  const count=e.target.closest('[data-list]');
  if(count){ showNavList(count.closest('.navTopic'),count.getAttribute('aria-expanded')!=='true'); return; }
  const btn=e.target.closest('[data-jump]');
  if(btn){
    closeDrawer();
    jump(btn.dataset.jump);
  }
});
paper.addEventListener('change',e=>{
  const id=e.target.dataset.pick;
  if(id){
    picks[id]=e.target.value;
    resetAttempt(id,false);
    return;
  }
  if(!e.target.dataset.mark) return;
  state.marks[e.target.dataset.mark]=e.target.checked;
  updateProgress();
  remember();
});
paper.addEventListener('toggle',e=>{
  if(!e.target.id||!paper.contains(e.target)) return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(remember,200);
},true);
function reviewTheory(card,key){
  const backTo=card.id, previous={drill:state.drill,full:fullReading};
  const expanded=all('[data-show][aria-expanded=true]',card).map(el=>el.dataset.show);
  const evidence=card.querySelector('.evidence')?.open;
  const target=byId.get(backTo);
  const needsDraw=state.drill||hidden('core')||hidden('explain');
  if(needsDraw){state.drill=false;fullReading=true;draw(null,false);}
  $('theoryReturn')?.remove();
  const button=document.createElement('button');
  button.id='theoryReturn';
  button.textContent='← 返回 '+target.num+' 解析';
  $(key).prepend(button);
  button.onclick=()=>{
    button.remove();
    if(needsDraw){
      state.drill=previous.drill;fullReading=previous.full;
      draw(null,false);
    }
    const current=$(backTo);
    if(!current) return;
    jump(backTo);
    for(const toggle of all('[data-show]',current)){
      const on=expanded.includes(toggle.dataset.show);
      toggle.setAttribute('aria-expanded',on);
      $(toggle.getAttribute('aria-controls')).hidden=!on;
    }
    const quote=current.querySelector('.evidence');
    if(quote) quote.open=!!evidence;
    current.querySelector('.review').scrollIntoView({block:'nearest'});
    remember();
  };
  jump(key);
}
paper.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link){
    e.preventDefault();
    const id=link.hash.slice(1);
    const card=link.closest('.question');
    if(card&&$(id)?.classList.contains('topic')) reviewTheory(card,id);
    else if(state.drill || !$(id) || hidden('core')) visit(id);
    else jump(id);
    return;
  }
  const btn=e.target.closest('button');
  if(!btn) return;
  if(btn.closest('.walk')) return;
  if(btn.hasAttribute('data-quiz-range')) examRoom.practiceVisible();
  else if(btn.hasAttribute('data-rpc-practice')) examRoom.rpc();
  else if(btn.hasAttribute('data-gloss')) studyDesk.open('glossary',btn.dataset.gloss);
  else if(btn.dataset.peer){
    remember();
    state.ids=[btn.dataset.peer];
    state.drill=true;
    clearFilters();
    state.source='peer';
    draw();
    remember();
  }
  else if(btn.dataset.cross) studyDesk.open('compare',btn.dataset.cross);
  else if(btn.dataset.trace) traceTopic(btn.dataset.trace);
  else if(btn.dataset.recite) recite(btn.dataset.recite);
  else if(btn.hasAttribute('data-full')){
    remember();
    fullReading=true;
    state.drill=false;
    draw();
    if(btn.dataset.full) jump(btn.dataset.full);
    remember();
  }else if(btn.dataset.drill){
    remember();
    state.ids=[btn.dataset.drill];
    state.drill=true;
    fullReading=false;
    draw();
    remember();
  }else if(btn.dataset.check){
    const id=btn.dataset.check;
    if(!picks[id]) return;
    if(!checked.has(id)) examRoom.record([[id,picks[id]]]);
    checked.add(id);
    renderResult(id);
    updateProgress();
    const review=$(id).querySelector('.review');
    review.scrollIntoView({block:review.offsetHeight>reader.clientHeight?'start':'nearest'});
  }else if(btn.dataset.retry){
    resetAttempt(btn.dataset.retry,true);
    $(btn.dataset.retry).querySelector('[data-pick]')?.focus();
  }else if(btn.dataset.favorite) toggleFavorite(btn.dataset.favorite);
  else if(btn.dataset.note) toggleNote(btn.dataset.note);
  else if(btn.dataset.noteClose) toggleNote(btn.dataset.noteClose,false);
  else if(btn.dataset.show){
    const body=$(btn.getAttribute('aria-controls'));
    body.hidden=!body.hidden;
    btn.ariaExpanded=String(!body.hidden);
  }else if(btn.dataset.zoom) zoom(btn.dataset.zoom);
  else if(btn.dataset.jump) jump(btn.dataset.jump);
  else if(btn.hasAttribute('data-next')) setScope([keys[keys.indexOf(state.ids[0])+1]]);
  else if(btn.hasAttribute('data-reset')) resetFilter();
  else if(btn.hasAttribute('data-widen')){ state.ids=keys;state.drill=true;draw(); }
  else if(btn.hasAttribute('data-refresh')) draw(position());
});
reader.addEventListener('scroll',()=>{
  if(!frame) frame=requestAnimationFrame(highlight);
  clearTimeout(saveTimer);
  saveTimer=setTimeout(remember,200);
},{passive:true});
window.addEventListener('pagehide',remember);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) remember();
});
window.addEventListener('resize',highlight);
// Explicit entries supersede filters once. Refresh then resumes the last anchor.
function visit(key){
  const route=routes.get(key) || (owner.has(key) && {ids:[owner.get(key)],point:key});
  if(!route) return false;
  if(anchors.length) remember();
  if(panel.open) panel.close();
  closeDrawer();
  state.ids=route.ids;
  state.drill=!!route.drill;
  fullReading=!state.drill && key!=='rpc' && key!=='more';
  state.source=route.source||'all';
  state.status='all';
  state.collection=route.collection||'all';
  state.outcome='all';
  draw(null,true,key==='favorites');
  if(route.point) jump(route.point);
  remember();
  return true;
}
// INSERT EXAM
// INSERT RECORDS
// INSERT STUDY
// INSERT MOBILE
function openRoute(){
  const key=location.hash.slice(1);
  if(studyDesk.handles(key)){
    if(!anchors.length) resumeReading();
    studyDesk.open(key);
  }else if(!visit(key)) return false;
  history.replaceState(null,'',location.href.split('#')[0]);
  return true;
}
window.addEventListener('hashchange',openRoute);
function resumeReading(){
  draw(state.places[(state.drill?'practice:':'')+state.ids.join(',')]);
}
if(!openRoute()) resumeReading();
