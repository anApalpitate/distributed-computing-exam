'use strict';
const {chapters, images, glossary, previous = {}, priorV2 = {}, priorV3 = {}, visuals = {}} = JSON.parse(document.getElementById('library').textContent);
const $ = id => document.getElementById(id);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const esc = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const questions = c => c.topics.flatMap(t => t.questions);
// Standalone overviews have reading positions and notes, but no question pool.
const practiceChapters = chapters.filter(c=>!c.isOverview);
const bank = practiceChapters.flatMap(questions);
const keys = practiceChapters.map(c => c.id);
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
const types={answer:'参考答案',analysis:'答题分析',ref:'原文出处'};
const states = {all:'全部', todo:'未掌握', done:'已掌握'};
const outcomes = {all:'不限',wrong:'上次答错',right:'上次答对',unseen:'未核对'};
const sources = {all:'全部题目', mock:'自编模拟', peer:'同学精选', basic:'精选 · 基础', applied:'精选 · 应用', class:'课堂示例', rpc:'课堂要求 · RPC', extra:'课堂延伸'};
const groups = [...new Set(chapters.map(c=>c.group))];
const inGroup = group=>practiceChapters.filter(c=>c.group===group).map(c=>c.id);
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
  ...chapters.map(({id})=>[id,{ids:[id]}]),
  ...chapters.filter(c=>c.diagrams).map(c=>[c.id+'-flow',{ids:[c.id],point:c.id+'-flow'}]),
  ...chapters.filter(c=>c.evidence).map(c=>[c.id+'-evidence',{ids:[c.id],point:c.id+'-evidence'}]),
  ['practice',{ids:keys,drill:true,shelf:true}],['rpc',{ids:['rpc'],drill:true,source:'rpc'}],
  ['favorites',{ids:keys,drill:true,collection:'saved'}],
  ...groups.map((name,i)=>['group-'+(i+1),{ids:inGroup(name)}]),
  ...['all','mock','peer','basic','applied','class','extra'].map(source=>[source,{ids:keys,source,drill:source!=='all'}])
]);
// Persist only the selected letters. Verification and individual folds last for this view.
const checked=new Set();
// Old letters can only be reused if the four alternatives still mean the same thing.
const archives={1:previous,2:priorV2,3:priorV3};
const archiveVersions=[3,2,1];
const currentEdition=4;
const revisedAt=(version,id)=>Object.hasOwn(archives[version],id);
const picksFor=version=>storeKey+'.picks'+(version===1?'':'.v'+version);
const picksKey=picksFor(currentEdition);
function readPicks(){
  for(const version of [currentEdition,...archiveVersions]){
    const saved=localStorage.getItem(picksFor(version));
    if(saved===null) continue;
    if(version===currentEdition) return JSON.parse(saved);
    return Object.fromEntries(Object.entries(JSON.parse(saved))
      .filter(([id,v])=>!revisedAt(version,id)&&byId.get(id)?.choices?.[v]));
  }
  return {};
}
function previousPicks(version){
  try{
    return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(picksFor(version))||'{}'))
      .filter(([id,v])=>revisedAt(version,id)&&typeof v==='string'&&/^[A-D]$/.test(v)));
  }catch{ return {}; }
}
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
  picks=readPicks();
  Object.assign(state, JSON.parse(localStorage.getItem(storeKey) || '{}'));
  for(const q of bank) if(localStorage.getItem(favoritePrefix+q.id)==='1') favorites.add(q.id);
} catch { storageWarning(); }
// The old Pages build placed the RPC overview inside the six-paper reading range.
const oldRpcRange='04,05,06,07,08,09';
const oldRpcPoint=state.places[oldRpcRange];
if(routes.has('rpc-summary')&&['rpc-summary','rpc-terms','rpc-papers'].includes(oldRpcPoint?.id)){
  state.places['rpc-summary']??={layout:2,id:oldRpcPoint.id,offset:0};
  delete state.places[oldRpcRange];
  if(!state.drill&&state.ids.join()===oldRpcRange) state.ids=['rpc-summary'];
  if(state.readIds?.join()===oldRpcRange) state.readIds=['rpc-summary'];
}
// Old section drills keep their paper and current question, but no longer narrow the bank.
for(const view of [state,state.session,state.practice]){
  if(!view) continue;
  if(view.section) view.source=view.format=view.status=view.collection=view.outcome='all';
  delete view.section;
}
function save(){
  try { localStorage.setItem(storeKey, JSON.stringify(state)); }
  catch { storageWarning(); }
}
function scope(){ return chapters.filter(c => state.ids.includes(c.id)); }
function filtered(){ return state.format!=='all' || state.source !== 'all' || state.status !== 'all' || state.collection==='saved' || state.outcome!=='all'; }
function clearFilters(){ state.format=state.status=state.source=state.collection=state.outcome='all'; }
const questionPool=q=>q.source==='peer'?(Number(q.id.slice(-3))<=300?'basic':'applied'):q.source;
function inPool(q){
  return (state.format==='all'||(q.choices?'choice':'manual')===state.format)
    && (state.collection!=='saved' || favorites.has(q.id))
    && (state.source==='all' || state.source===q.source || state.source===questionPool(q))
    && (state.outcome==='all' || examRoom.outcome(q)===state.outcome);
}
function matches(q){
  return inPool(q) && (state.status==='all' || Boolean(state.marks[q.id])===(state.status==='done'));
}
const mastered = list => list.filter(q => state.marks[q.id]).length;
let visible, anchors=[], active='', frame=0, saveTimer;
const fragment = (id, title, kind, html, expand=false) => !html ? '' :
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
function choiceFeedback(q,letter){
  if(!checked.has(q.id)) return '';
  if(letter===q.correct) return 'correctChoice';
  return picks[q.id]===letter?'wrongChoice':'';
}
function choices(q){
  if(!q.choices) return '';
  return `<div class="choices" role="radiogroup" aria-label="${esc(q.name)}">`+
    Object.entries(q.choices).map(([letter,text])=>`<label class="${choiceFeedback(q,letter)}">
    <input type="radio" name="pick-${q.id}" data-pick="${q.id}" value="${letter}" ${picks[q.id]===letter?'checked':''}>
    <b>${letter}</b><span>${esc(text)}</span></label>`).join('')+'</div>';
}
function analysisWithEvidence(q,pick){
  // Archived exams retain the paragraph that matches their original options.
  if(typeof q.analysis==='string') return q.analysis;
  const row=k=>{
    const key=k===q.correct, missed=!key&&k===pick;
    const why=esc(q.analysis[k]).replace(/`([^`]+)`/g,'<code>$1</code>');
    const label=key?'正确':missed?'你的选择':'';
    return `<li data-reason="${k}" class="${key?'reasonKey':missed?'reasonMiss':''}">
      <b>${k}</b><span>${label?`<small>${label}</small>`:''}${why}</span></li>`;
  };
  const others=Object.keys(q.choices).filter(k=>k!==q.correct);
  const evidence=q.evidence?`<details class="evidence"><summary>英文依据 ${icon('down')}</summary>${q.evidence}</details>`:'';
  return `<ul class="choiceReasons">${row(q.correct)}${others.map(row).join('')}</ul>${evidence}`;
}
function results(q){
  const id=q.id, picked=picks[id], tested=checked.has(id);
  const data={...q};
  let feedback='', check='';
  if(q.choices){
    if(tested){
      data.analysis=analysisWithEvidence(q,picked);
      // Keep the original source citation. The single lesson action lives in the navigation row.
      if(data.ref) data.ref=data.ref.replace(` · <a href="#${topicOfQuestion.get(id)}">回看原理</a>`,'');
      data.answer=`<strong>${q.correct}.</strong> ${esc(q.choices[q.correct])}`;
      feedback=`<b role="status" class="${picked===q.correct?'right':'wrong'}">${picked===q.correct?'回答正确':'再想一想'}</b>`;
      check=`<button data-retry="${id}">重答</button>`;
    }else{
      check=`<button data-check="${id}" ${picked?'':'disabled'}>${icon('check')}核对答案</button>`;
    }
  }
  if(q.figure) data.map=preview('rpc',q.figure);
  const fields=['map','answer','analysis','ref'].filter(k=>
    (!q.choices || tested) && data[k]);
  const show=k=>tested&&(k==='analysis'||k==='answer');
  const label=k=>k==='map'?'流程图':types[k];
  const actions=fields.map(k=>`<button class="${k}" data-show="${k}" aria-controls="${id}-${k}" aria-expanded="${show(k)}">${label(k)}${icon('down')}</button>`).join('');
  const bodies=fields.map(k=>`<div class="copy result ${k}" id="${id}-${k}" ${show(k)?'':'hidden'}><b class="resultName">${label(k)}</b>${data[k]}</div>`).join('');
  return `<div class="actions">${check}${feedback}${actions}${favoriteButton(q)}${noteButton(id)}</div>${noteBox(id)}${bodies}${tested&&picked!==q.correct?inlineCompare(topicOfQuestion.get(id),false):''}`;
}
function priorResponse(id){
  if(!revisedAt(1,id)) return '';
  const rows=archiveVersions.map(version=>{
    const old=archives[version][id];
    if(!old) return '';
    const pick=previousPicks(version)[id], attempt=examRoom.previousAttempt(id,version);
    if(!pick&&!attempt) return '';
    const line=(label,key)=>`<div>${label} ${key} · ${esc(old.choices[key])}</div>`;
    return `<p>第 ${version} 版 · ${esc(old.name)}</p>${pick?line('旧版练习选择',pick):''}
      ${attempt?line('旧版上次核对',attempt.pick)+'累计答错 '+attempt.errors+' 次':''}`;
  }).join('');
  if(!rows) return '';
  return `<details class="evidence priorResponse"><summary>本题已修订 · 查看旧版作答</summary>
    ${rows}<p>旧版选择单独保存，新版请重新作答。收藏、笔记和掌握状态仍保留。</p></details>`;
}
function question(q){
  const title=`<span class="number">${q.num}</span>${tags(q)}`;
  const prompt=`<strong>${esc(q.name)}</strong>${q.hint?`<p class="hint">${esc(q.hint)}</p>`:''}${choices(q)}`;
  return `<section id="${q.id}" class="question" data-point>
    ${noteDot(q.id)}
    <label class="mark"><input type="checkbox" data-mark="${q.id}" ${state.marks[q.id]?'checked':''} aria-label="${q.num} 已掌握">已掌握</label>
    ${fragment(q.id+'-prompt',title,'prompt',prompt,true)}
    <div class="review">${results(q)}</div>${priorResponse(q.id)}</section>`;
}
// INSERT DIAGRAMS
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
// Both question indexes show the last verification. Picking alone never grades a question.
const practiceLabels={unseen:'未作答',picked:'已选，待核对',right:'上次答对',wrong:'上次答错',manual:'自核'};
const practiceIcons={picked:'note',right:'check',wrong:'close'};
function practiceResult(q){
  const result=examRoom.outcome(q);
  return result==='unseen'&&Object.hasOwn(q.choices,picks[q.id])?'picked':result;
}
function syncQuestionLink(link){
  const id=link.dataset.jump;
  link.classList.toggle('done',!!state.marks[id]);
  const result=practiceResult(byId.get(id));
  if(link.dataset.result===result) return;
  link.dataset.result=result;
  const dot=link.querySelector('.dot');
  dot.title=practiceLabels[result];
  dot.setAttribute('aria-label',dot.title);
  dot.innerHTML=practiceIcons[result]?icon(practiceIcons[result]):'';
}
function toc(c){
  if(c.id==='rpc-summary') return rpcNetwork.toc();
  // Number topics in the original reading order even when practice filters hide some.
  const order=c.order||chapters.find(ch=>ch.id===c.id).topics.map(t=>t.id);
  return `<div class="tocGroup" data-chapter="${c.id}">
    <button class="navChapter" data-jump="${c.id}">${state.ids.length>1?esc(chapterName(c)):c.file?'篇首 · '+esc(c.name):esc(c.name)}${difficultyTag(c)}</button>
    ${c.panel?overviewPanels.sections(c).map(({id,title},i)=>
      `<button class="navRecap" data-jump="${id}">${icon(['map','book','compare'][i])}${esc(title)}</button>`).join(''):''}
    ${readingOrder(c).map(t=>`<div class="navTopic${!state.drill&&t.story?.level===3?' subLink':''}">
      <div class="navHeading"><button class="topicLink" data-jump="${t.id}"><span>${String(order.indexOf(t.id)+1).padStart(2,'0')}</span>${esc(t.story?.title||t.name)}${noteDot(t.id)}</button>
      ${t.questions.length?`<button class="navCount" data-list="${t.id}" aria-controls="list-${t.id}"
        aria-label="${esc(t.label||t.name)}，${t.questions.length} 道题" aria-expanded="${state.drill||filtered()||!c.file}">${t.questions.length} 题 ${icon('down')}</button>`:''}</div>
      <div id="list-${t.id}" class="navQuestions" ${state.drill||filtered()||!c.file?'':'hidden'}>
      ${t.questions.map(q=>`<button class="qLink" data-jump="${q.id}" title="${esc(q.name)}">
        <span class="dot" role="img"></span><span class="qNo">${q.num}</span>
        <span class="qName">${esc(q.name)}</span>
        <span class="mastery">已掌握</span>
        ${noteDot(q.id)}${savedIcon(q.id)}
        ${q.source==='class'?icon('star'):q.source==='extra'?'<span class="plus">+</span>':''}</button>`).join('')}</div>
      </div>`).join('')}
      ${c.id==='rpc'&&!state.drill?'<button class="navRecap" data-jump="rpc-phase-1">请求 · 1–5 步</button><button class="navRecap" data-jump="rpc-phase-6">应答 · 6–10 步</button>':''}
      ${c.file&&!state.drill?`<button class="navRecap" data-jump="${c.id}-evidence">${icon('file')}${esc(c.evidence.title)}</button><button class="navRecap" data-jump="${c.id}-finish">${icon('bulb')}本篇小结与图解</button>`:''}</div>`;
}
function syncPaperMark(button){
  const c=chapters.find(c=>c.id===button.dataset.paperMark);
  const rows=questions(c), count=mastered(rows);
  const label=count?'一键恢复':'一键标记';
  button.dataset.action=count?'clear':'mark';
  button.title=count?`取消本篇 ${count} 道题的掌握标记`:`将本篇 ${rows.length} 道题全部标为已掌握`;
  button.setAttribute('aria-label',`${label}，${c.name}，${button.title}`);
  button.innerHTML=icon(count?'repeat':'check')+label+`<small>${count}/${rows.length}</small>`;
}
function togglePaperMark(id){
  const c=chapters.find(c=>c.id===id&&c.file);
  if(!c) return;
  const rows=questions(c), mark=mastered(rows)===0;
  // Untouched questions must remain eligible for importing older progress.
  for(const q of rows) if(mark||state.marks[q.id]) state.marks[q.id]=mark;
  updateProgress();
  save();
}
function updateProgress(){
  const list=available();
  const count=mastered(list);
  $('navTitle').textContent=state.ids.length===1?'本篇目录':'复习目录';
  const overview=visible.length===1&&visible[0].isOverview;
  $('progress').textContent=overview?'专题总述':`已掌握 ${count} / ${list.length}`;
  $('meter').hidden=!!overview;
  const choices=list.filter(q=>q.choices);
  $('verified').textContent=choices.length?`单选已核对 ${choices.filter(q=>examRoom.outcome(q)!=='unseen').length} / ${choices.length}`:'';
  $('meter').max=list.length||1;
  $('meter').value=count;
  if(state.drill) $('navTitle').textContent='习题目录';
  for(const button of all('[data-paper-mark]',paper)) syncPaperMark(button);
  for(const box of all('[data-mark]',paper)) box.checked=!!state.marks[box.dataset.mark];
  for(const link of all('.qLink',nav)) syncQuestionLink(link);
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
  syncQuestionLink(nav.querySelector(`.qLink[data-jump="${id}"]`));
  renderResult(id);
}
function renderResult(id){
  const area=$(id).querySelector('.review');
  const editing=!!area.querySelector('textarea') && !$('note-'+id).hidden;
  const q=byId.get(id);
  for(const input of all('[data-pick]',$(id))) input.closest('label').className=choiceFeedback(q,input.value);
  area.innerHTML=results(q);
  mobileLayout.tables(area);
  linkSources(area);
  if(editing) toggleNote(id,true);
}
function syncLine(){
  const distance=reader.scrollHeight-reader.clientHeight;
  const fraction=state.drill||distance<=0?0:Math.max(0,Math.min(1,reader.scrollTop/distance));
  $('readLine').style.transform=`scaleX(${fraction})`;
}
function highlight(){
  syncLine();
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
  const point={layout:2,id:active,offset:reader.scrollTop-el.offsetTop};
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
  if(walk) point.diagram=[walk.dataset.view,Number(walk.dataset.stepId)];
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
  for(let up=el.parentElement;up&&up!==paper;up=up.parentElement) if(up.tagName==='DETAILS') up.open=true;
}
function restore(point){
  const el=point && $(point.id);
  // Old paragraph numbers can now refer to a different argument. Resume at the same concept.
  if(el&&point.layout!==2&&el.matches('.story')){
    scrollToPoint(el.offsetTop-14);
    return;
  }
  if(el&&point.folds){
    for(const [id,on] of point.folds){
      const fold=$(id);
      if(fold?.tagName==='DETAILS'&&el.closest('article').contains(fold)) fold.open=on;
    }
    const walk=el.closest('article').querySelector('.walk');
    if(walk&&point.diagram){
      const [view,stepId]=point.diagram;
      const i=chapters.find(c=>c.id===walk.dataset.id).diagrams.events.findIndex(s=>s.id===stepId);
      if(['arch','seq','roles'].includes(view)&&i>=0){
        const player=walkPlayers.get(walk);
        if(walk.closest('details').open||i||view!=='arch') player.seek(i,view);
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
  // An overview remains the current page even when opened from a paper.
  if(!$('theoryReturn')||visible[0]?.isOverview){
    if(!state.drill) state.readIds=state.ids;
    if(p) state.places[(state.drill?'practice:':'')+state.ids.join(',')]=p;
  }
  save();
}
function jump(id){
  if(byId.has(id)&&!$(id)){
    if(state.drill&&!state.shelf&&available().some(q=>q.id===id)) selectCard(id);
    else goToItem(id);
    return;
  }
  const el=$(id);
  if(!el) return;
  reveal(el);
  if(el.matches('.question')) {
    const prompt=el.querySelector('.prompt');
    if(prompt) prompt.open=true;
  }
  if(el.tagName==='DETAILS') el.open=true;
  scrollToPoint(compact.matches && el===anchors[0] && el.matches('.chapter') ? 0 : el.offsetTop-14);
}
function draw(point=null, refresh=true){
  studyDesk.hideGloss();
  updatePath();
  if(refresh){
    visible=scope().map(c=>({...c,topics:(state.drill?readingOrder(c):c.topics).map(t=>({...t,
      questions:state.drill?t.questions.filter(matches):t.questions})).filter(t=>!state.drill || t.questions.length)})).filter(c=>c.topics.length);
  }
  const first=scope()[0];
  const group=groups.find(g=>inGroup(g).join()===state.ids.join());
  if(state.ids.length===1&&first.file){
    $('scopeName').innerHTML=`<span class="scopeIndex">${first.id}</span><span class="scopeSpace">　</span><span class="scopeLabel">${esc(first.name)}</span>`;
  }else{
    $('scopeName').textContent=state.ids.length===1?chapterName(first):
      state.ids.join()===keys.join()?'全部内容':group||`自选 ${state.ids.length} 篇`;
  }
  resetWalks();
  paper.innerHTML=state.shelf?sourceShelf():state.drill?practiceCard(state.current||point?.id):visible.map(articleView).join('');
  if(state.drill&&!state.shelf) storePractice();
  all('details[id][open]',paper).forEach(d=>d.dataset.initialOpen='');
  all('.primer details[id],.finish>.map,.example',paper).forEach(fold=>{
    all('p,.walk,summary',fold).forEach((node,i)=>{
      if(!node.id) node.id=fold.id+'-part-'+i;
      node.dataset.readBlock='';
    });
  });
  all('.walk',paper).forEach(box=>new WalkPlayer(box));
  all('article',paper).forEach(linkSources);
  mobileLayout.tables(paper);
  nav.innerHTML=state.shelf?scopeShortcuts():visible.map(toc).join('');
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
  if(state.drill) return startPractice(ids,{source:state.source,format:state.format,status:state.status,collection:state.collection,outcome:state.outcome});
  changeView(ids);
  draw(state.places[ids.join(',')]);
}

function dialog(name,title,html){
  if(name!=='walkPanel') playingWalk?.pause();
  studyDesk.hideGloss();
  closeDrawer();
  if(name!=='recitePanel') delete panel.dataset.chapter;
  panel.className=name;
  $('panelTitle').textContent=title;
  const tab=name.includes('errorsPanel')?'mistakes':name.includes('favoritesPanel')?'saved':name==='notesPanel'?'notes':'';
  if(tab) $('panelTitle').textContent='我的复习';
  $('options').innerHTML=(tab?personalTabs(tab):'')+html;
  mobileLayout.tables($('options'));
  if(!panel.open) panel.showModal();
  $('options').scrollTop=0;
}
function footer(actions){
  return `<div class="buttons">${actions}</div>`;
}
function updateNoteCount(){
  $('mine').dataset.notes=notes.size;
  $('mine').title=unsaved.size?'有笔记未保存，请先导出':'收藏、错题集与笔记';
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
  if(item.questions) return '知识点 · '+(item.story?.title||item.label||item.name);
  return sourceName(item)+' '+item.num+'　'+item.name;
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
  if(byId.has(id)){
    if(!state.shelf&&state.drill&&available().some(q=>q.id===id)) selectCard(id);
    else startPractice([owner.get(id)],{current:id},true);
  }else if(state.drill||!$(id)) visit(id);
  jump(id);
}
function updateFavoriteCount(){
  $('mine').dataset.saved=favorites.size;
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
  if(e.key===storeKey&&e.newValue){
    // Take only mastery updates from another tab, leaving this tab's page in place.
    let marks;
    try { marks=JSON.parse(e.newValue).marks; } catch { return; }
    if(marks&&JSON.stringify(marks)!==JSON.stringify(state.marks)){
      state.marks=marks;
      updateProgress();
    }
    return;
  }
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
        <span>${sourceName(q)} · ${esc(q.num)}　${esc(q.name)}</span>${noteDot(q.id)}${icon('arrow')}</button>`).join('');
  }).join('');
  dialog('notesPanel favoritesPanel','我的收藏',groups?
    `<div class="savedTools">共收藏 ${favorites.size} 题<button id="reviewSaved">复习全部收藏</button></div>${groups}`:
    '<p class="hint">点击题目下方的书签收藏重点题，之后可在这里按篇查看或集中练习。</p>');
}
function chooseScope(){
  const catalog=state.drill?practiceChapters:chapters;
  dialog('choose','复习范围',
    `<div class="scopeTools"><button data-all>全部内容</button><button id="multi">自选多篇</button></div>
    <p class="typeNote">[易] [中] [难] 表示原文阅读与理解难度。点篇首分类标签可查看同类论文。</p>
    <div id="chapterList">${groups.map((group,i)=>`
      <button class="group" data-route="group-${i+1}">${esc(group)}<small>整个专题 ${icon('arrow')}</small></button>
      ${catalog.filter(c=>c.group===group).map(c=>`<div>
      <button data-single="${c.id}" class="${state.ids.includes(c.id)?'chosen':''}" aria-pressed="${state.ids.includes(c.id)}">
        <span data-chapter="${c.id}">${c.file?'第 '+c.id+' 篇':c.isOverview?'总述':'延伸'}</span><b class="catalogName">${esc(c.name)}${difficultyTag(c)}${paperTag(c)}</b>${c.isOverview?'':`<small>${mastered(questions(c))} / ${questions(c).length}</small>`}</button>
      <label hidden><input type="checkbox" name="chapter" value="${c.id}" ${state.ids.includes(c.id)?'checked':''}><b class="catalogName">${esc(chapterName(c))}${difficultyTag(c)}${paperTag(c)}</b></label>
      </div>`).join('')}`).join('')}</div>
    <div class="buttons" id="multiTools" hidden><button data-clear>清空选择</button><button class="primary" id="applyScope">应用范围</button></div>`);
}
function radios(name,labels){
  return Object.entries(labels).map(([value,label])=>`<label><input type="radio" name="${name}" value="${value}" ${state[name]===value?'checked':''}>${label}</label>`).join('');
}
function chooseFilter(){
  closeDrawer();
  dialog('filterPanel','筛选习题',`<form id="filterForm">
    <fieldset><legend>范围</legend>
      <select name="range" aria-label="复习范围"><option value="">当前 · ${esc($('scopeName').textContent)}</option>
        <option value="all">全部内容</option>${groups.map((g,i)=>`<option value="${i}">${esc(g)}</option>`).join('')}
        ${practiceChapters.map(c=>`<option value="c${c.id}">${esc(chapterName(c))}</option>`).join('')}</select></fieldset>
    <fieldset><legend>题目来源</legend>${radios('source',sources)}</fieldset>
    <fieldset><legend>题型</legend>${radios('format',{all:'不限',choice:'单选',manual:'自核'})}</fieldset>
    <fieldset><legend>收藏</legend>${radios('collection',{all:'不限',saved:'只看收藏'})}</fieldset>
    <fieldset><legend>掌握情况</legend>${radios('status',states)}</fieldset>
    <fieldset><legend>单选核对结果</legend>${radios('outcome',outcomes)}</fieldset>
    ${footer('<button type="button" data-reset>清除筛选</button><button class="primary">应用筛选</button>')}</form>`);
}
function settings(){
  dialog('settingsPanel','阅读设置',`<div class="typeOptions">
    <button type="button" id="fullscreen" hidden></button>
    <p id="fullscreenHint" class="typeNote" role="status" hidden></p>
    <h3>正文字号</h3><div class="typeSet">${['small','normal','large'].map((f,i)=>`<button data-font="${f}" aria-pressed="${f===(state.font||'normal')}">${['小','标准','大'][i]}</button>`).join('')}</div>
    <label>宽松行距<input type="checkbox" data-option="relaxed" ${state.relaxed?'checked':''}></label>
    <label>暖色纸张<input type="checkbox" data-option="warm" ${state.warm?'checked':''}></label>
    <div class="typeSample">${esc(studyDesk.unmarked(scope().find(c=>c.overview)?.overview||'把一次远程调用分为请求和应答两个过程。'))}</div>
    <h3>正文标记</h3>
    <dl class="markExamples">
      <dt><strong class="concept">写时复制</strong></dt><dd>重点概念</dd>
      <dt><code>getPrice(42)</code></dt><dd>代码、指令或示例数据</dd>
      <dt><span class="math">s = 108</span></dt><dd>变量或计算式</dd>
      <dt><span class="termSample">缓存</span></dt><dd><span class="hoverHint">悬停看释义，</span>点击虚线词打开术语表</dd>
    </dl>
    </div>`);
  mobileLayout.fullscreenControl();
}
function setReading(key,value){
  const point=position();
  state[key]=value;
  updatePath();
  restore(point);
  save();
}
function zoom(key){
  const image=paper.querySelector(`[data-zoom="${key}"] img`);
  const size=image.naturalWidth||1000;
  dialog('imagePanel',image.alt,`<button class="zoom${compact.matches?' full':''}" style="--natural:${size}px" title="点击切换原始大小"><img alt="图解" src="${images[key]}"></button>`);
}
function resetFilter(){
  startPractice(state.ids,{},state.temporary);
}
function selected(){
  return all('input[name=chapter]:checked',panel).map(el=>el.value);
}
panel.addEventListener('submit',e=>{
  if(e.target.id!=='filterForm') return;
  e.preventDefault();
  const {range,...filters}=Object.fromEntries(new FormData(e.target));
  const ids=!range?state.ids:range==='all'?keys:range.startsWith('c')?[range.slice(1)]:inGroup(groups[+range]);
  startPractice(ids,filters,!range&&state.temporary);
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
  else if(btn.dataset.personal) personal(btn.dataset.personal);
  else if(btn.dataset.font){panel.close();setReading('font',btn.dataset.font);}
});
panel.addEventListener('change',e=>{
  if(['warm','relaxed'].includes(e.target.dataset.option)) setReading(e.target.dataset.option,e.target.checked);
  if(e.target.name==='chapter') $('applyScope').disabled=!selected().length;
});
$('scope').onclick=chooseScope;
$('papers').onclick=chooseScope;
$('mine').onclick=()=>personal();
$('learn').onclick=()=>state.drill?returnReading():chooseScope();
$('filter').onclick=chooseFilter;
$('settings').onclick=$('quickType').onclick=settings;
$('overview').onclick=shelf;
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
  const single=e.target.closest('[data-scope-id]');
  if(single) return startPractice([single.dataset.scopeId]);
  const count=e.target.closest('[data-list]');
  if(count){ showNavList(count.closest('.navTopic'),count.getAttribute('aria-expanded')!=='true'); return; }
  const btn=e.target.closest('[data-jump]');
  if(btn){
    closeDrawer();
    const id=btn.dataset.jump;
    if(state.drill&&!byId.has(id)) selectCard((visible.find(c=>c.id===id)?.topics[0]||visible.flatMap(c=>c.topics).find(t=>t.id===id))?.questions[0]?.id);
    else jump(id);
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
paper.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link){
    e.preventDefault();
    const id=link.hash.slice(1);
    const card=link.closest('.question');
    if(card&&owner.has(id)) showRelated(id);
    else if(state.drill || !$(id)) visit(id);
    else jump(id);
    return;
  }
  const btn=e.target.closest('button');
  if(!btn) return;
  if(btn.closest('.walk')) return;
  const d=btn.dataset;
  if('catalog' in d) chooseScope();
  else if(d.paperMark) togglePaperMark(d.paperMark);
  else if(d.paperType) studyDesk.open('paperType',d.paperType);
  else if('ovMode' in d) overviewPanels.change(btn);
  else if(d.rpcMode) rpcNetwork.switchMode(d.rpcMode);
  else if(d.rpcFold){
    for(const step of all('.rpcMove',paper)) step.open=d.rpcFold==='show';
  }
  else if('exam' in d) examRoom.home();
  else if('filter' in d) chooseFilter();
  else if('read' in d) returnReading();
  else if('continue' in d) startPractice(keys,state.session||state.practice,!!state.session);
  else if(d.pool) startPractice(keys,{source:d.pool});
  else if(d.step){
    const rows=available();
    selectCard(rows[rows.findIndex(q=>q.id===state.current)+Number(d.step)]?.id);
  }
  else if(d.theory||d.related) showRelated(d.theory||d.related);
  else if('cards' in d) showCards();
  else if(btn.hasAttribute('data-quiz-range')) examRoom.practiceVisible();
  else if(btn.hasAttribute('data-rpc-practice')) examRoom.rpc();
  else if(btn.hasAttribute('data-gloss')) studyDesk.open('glossary',btn.dataset.gloss);
  else if(btn.dataset.peer) startPractice([d.peer],{source:'peer'},true);
  else if(btn.dataset.trace) traceTopic(btn.dataset.trace);
  else if(btn.dataset.recite) recite(btn.dataset.recite);
  else if(btn.dataset.drill) startPractice([d.drill],{},true);
  else if(btn.dataset.check){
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
  else if(d.neighbor) setScope([d.neighbor]);
  else if(btn.hasAttribute('data-reset')) resetFilter();
  else if(btn.hasAttribute('data-widen')){ state.ids=keys;state.temporary=false;draw(); }
  else if(btn.hasAttribute('data-refresh')) draw(position());
});
// Only navigate ordinary practice. Leave arrow keys to text fields, radios and dialogs.
document.addEventListener('keydown',e=>{
  if(!state.drill||state.shelf||panel.open||drawerOpen||e.defaultPrevented||e.isComposing||e.repeat||
      e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||e.target.closest('input,textarea,select,[contenteditable]')) return;
  const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  const btn=step&&paper.querySelector(`[data-step="${step}"]:not(:disabled)`);
  if(btn){e.preventDefault();btn.click();reader.focus({preventScroll:true});}
});
new ResizeObserver(syncLine).observe(paper);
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
  changeView(route.ids,!!route.drill||byId.has(key));
  state.shelf=!!route.shelf;
  state.source=route.source||'all';
  state.collection=route.collection||'all';
  if(byId.has(key)){state.current=key;state.temporary=true;}
  draw();
  if(route.point&&!state.drill) jump(route.point);
  remember();
  return true;
}
// INSERT EXAM
// INSERT RECORDS
// INSERT STUDY
// INSERT MOBILE
// INSERT VISUALS
// INSERT RPC_NETWORK
// INSERT OVERVIEWS
for(const c of chapters.filter(c=>c.panel)){
  for(const {id} of overviewPanels.sections(c)) routes.set(id,{ids:[c.id],point:id});
}
// INSERT PATHS
function openRoute(){
  const key=location.hash.slice(1);
  if(key==='notes'||key==='mine'){
    if(!anchors.length) resumeReading();
    personal(key==='notes'?'notes':undefined);
  }else if(studyDesk.handles(key)){
    if(!anchors.length) resumeReading();
    studyDesk.open(key);
  }else if(!visit(key)) return false;
  history.replaceState(null,'',location.href.split('#')[0]);
  return true;
}
window.addEventListener('hashchange',openRoute);
function resumeReading(){
  if(!state.drill) state.readIds=state.ids;
  const point=state.places[(state.drill?'practice:':'')+state.ids.join(',')];
  // A previous release also rendered questions inside reading pages.
  if(!state.drill&&byId.has(point?.id)){
    const topic=topicOfQuestion.get(point.id);
    state.places[state.ids.join(',')]={id:topic,offset:0};
    return startPractice(state.ids,{current:point.id,source:state.source},true);
  }
  if(!state.drill){
    if(!state.practice&&filtered()) state.practice={ids:state.ids,source:state.source,collection:state.collection,status:state.status,outcome:state.outcome,format:state.format};
    clearFilters();
  }
  draw(point);
}
state.format||='all';
state.readIds||=state.drill?[keys[0]]:state.ids;
if(!openRoute()) resumeReading();
