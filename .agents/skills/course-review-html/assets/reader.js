'use strict';
(() => {
const $ = id => document.getElementById(id);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const esc = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad = n => String(n).padStart(2,'0');
const letter = i => String.fromCharCode(65+i);
const distinct = a => [...new Set(a)];
const C = JSON.parse($('course').textContent);
const units = C.units, member = new Map(), bank = [], topics = [];
const page = $('page'), reader = $('reader'), panel = $('panel');
units.forEach((u,i) => {
  u.n = i+1;
  member.set(u.id, {u});
  u.topics.forEach((t,j) => {
    t.n = j+1;
    member.set(t.id, {u,t});
    topics.push(t);
    for (const q of t.questions || []) {
      q.n = bank.length + 1;
      member.set(q.id, {u,t,q});
      bank.push(q);
    }
  });
});
const possible = q => q.type !== '待核实';
const counted = bank.filter(possible);
const modes = {read:'讲解'};
if (topics.some(t=>t.brief)) modes.recap = '速记';
if (topics.some(t=>t.cue)) modes.recall = '闭卷复述';
if (bank.length) modes.practice = '练习';
const storage = 'course-review.v1.'+C.id;
const favoritePrefix=storage+'.favorite.';
const favorites=new Set();
const fresh = () => ({unit:units[0].id, mode:C.start, filter:{}, picks:{}, marks:{}, notes:{}, wrong:{}, large:false,collapsed:false});
let state = fresh(), last = 0, saveTimer, board = 0, graph = 'map', back = null, drawer = false;
let checked = new Set(), selectedQuestions = [];
const mobile = matchMedia('(max-width: 800px)');
try {
  const saved = JSON.parse(localStorage.getItem(storage) || '{}');
  for(const k of Object.keys(state)) {
    if(Object.hasOwn(saved,k) && typeof state[k]===typeof saved[k] && saved[k]!==null) state[k] = saved[k];
  }
  last = Number(saved.top)||0;
  if(saved.place?.unit===state.unit&&saved.place.mode===state.mode) state.place=saved.place;
  const trace=C.units.find(u=>u.id===state.unit)?.trace||[];
  if(saved.stepId) board=Math.max(0,trace.findIndex(e=>e.id===saved.stepId));
  else if(Number.isInteger(saved.step)&&trace[saved.step]) board=saved.step;
  if(saved.graph==='seq') graph='seq';
  for(const q of bank) if(localStorage.getItem(favoritePrefix+q.id)==='1') favorites.add(q.id);
} catch { $('warning').hidden=false; }
if(!units.some(u=>u.id===state.unit)) state.unit = units[0].id;
if(!Object.hasOwn(modes,state.mode)) state.mode = C.start;
for(const k of ['marks','picks','wrong','notes']) state[k]=Object.assign(Object.create(null),state[k]);
for(const [id,text] of Object.entries(state.notes)) if(typeof text!=='string'||!text.trim()) delete state.notes[id];
const current = () => member.get(state.unit).u;
const noteEntries = () => [...member.entries()].filter(([id,x])=>x.t && state.notes[id]);
function save(){
  clearTimeout(saveTimer);
  const top=reader.getBoundingClientRect().top;
  const anchor=all('.topic,.question,#board',page).findLast(e=>e.offsetHeight&&e.getBoundingClientRect().top<=top+30);
  const folds=all('.topic details[open]',page).map(el=>el.closest('.topic').id);
  const place={unit:state.unit,mode:state.mode,folds,id:anchor?.id,offset:anchor?anchor.getBoundingClientRect().top-top:0};
  // Keep a stable return target after reload. Grading visibility stays in this document.
  if(back?.question){
    place.returnTo={question:back.question,mode:back.mode,unit:back.unit,offset:back.offset,
      ids:back.mode==='practice'?selectedQuestions.map(q=>q.id):undefined};
  }
  const stepId=current().trace?.[board]?.id;
  try { localStorage.setItem(storage, JSON.stringify({...state,place,step:board,stepId,graph,top:reader.scrollTop})); }
  catch { $('warning').hidden=false; }
}
function refs(list){
  return `<div class="refs">${icon('book')}${list.map(([key,start,end])=>{
    const s=C.sources[key], loc=typeof start==='string'?start:`第 ${start}${end?'–'+end:''} ${s.unit}`;
    const text=esc(s.title+' · '+loc);
    return s.pdf && location.protocol==='file:' && typeof start==='number' ?
      `<a href="${esc(s.pdf)}#page=${start}" rel="noopener" target="_blank">${text}</a>`:`<span>${text}</span>`;
  }).join('')}</div>`;
}
function blocks(items=[]){
  return items.map(b=>{
    if(typeof b==='string') return `<p>${esc(b)}</p>`;
    let body='';
    if(b.table){
      const rows=b.table.map((r,i)=>{
        const tag=i?'td':'th';
        return '<tr>'+r.map(x=>`<${tag}>${esc(x)}</${tag}>`).join('')+'</tr>';
      });
      body=`<div class="overflow" tabindex="0"><table><thead>${rows[0]}</thead><tbody>${rows.slice(1).join('')}</tbody></table></div>`;
    }else if(b.steps){
      body=`<ol>${b.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
    }else if(b.image){
      body=`<button class="image" aria-label="放大图片"><img src="${b.image}" alt="${esc(b.caption)}"></button>`;
    }else if(b.code){
      body=`<pre tabindex="0"><code>${esc(b.code)}</code></pre>`;
    }else{
      body=`<div class="formula overflow" tabindex="0">${b.mathml||esc(b.formula)}</div>`;
    }
    return `<figure>${body}${b.caption?`<figcaption>${esc(b.caption)}</figcaption>`:''}</figure>`;
  }).join('');
}
function note(id){
  return `<button class="link note" data-note="${id}">${icon('note')}${state.notes[id]?'查看笔记':'写笔记'}</button>`;
}
function noteDot(id){
  return `<span class="noteDot" data-noted="${id}" role="img" aria-label="有笔记" title="有笔记" ${state.notes[id]?'':'hidden'}></span>`;
}
function savedIcon(id){
  return `<span class="savedIcon" data-saved="${id}" role="img" aria-label="已收藏" title="已收藏" ${favorites.has(id)?'':'hidden'}>${icon('bookmark')}</span>`;
}
function favoriteButton(q){
  const on=favorites.has(q.id);
  return `<button class="favorite" data-favorite="${q.id}" aria-pressed="${on}" aria-label="收藏习题 ${q.n}">
    ${icon('bookmark')}<span>${on?'已收藏':'收藏'}</span></button>`;
}
function favoriteCount(){
  $('favorites').hidden=!bank.length;
  $('favoriteCount').textContent=favorites.size||'';
  $('favorites').setAttribute('aria-label',`我的收藏，${favorites.size} 题`);
}
function setFavorite(id,on){
  if(on) favorites.add(id);
  else favorites.delete(id);
  // 配套练习和集中练习共用题号，只更新标记，保留本轮筛选结果与展开状态。
  const button=page.querySelector(`[data-favorite="${id}"]`);
  if(button){
    button.setAttribute('aria-pressed',String(on));
    button.querySelector('span').textContent=on?'已收藏':'收藏';
  }
  for(const mark of all(`[data-saved="${id}"]`)) mark.hidden=!on;
  favoriteCount();
}
function toggleFavorite(id){
  const on=!favorites.has(id);
  setFavorite(id,on);
  try {
    if(on) localStorage.setItem(favoritePrefix+id,'1');
    else localStorage.removeItem(favoritePrefix+id);
  }catch{ $('warning').hidden=false; }
}
window.addEventListener('storage',e=>{
  if(!e.key?.startsWith(favoritePrefix)) return;
  const id=e.key.slice(favoritePrefix.length);
  if(member.get(id)?.q) setFavorite(id,e.newValue==='1');
});
function showFavorites(){
  const groups=units.map(u=>{
    const rows=u.topics.flatMap(t=>t.questions||[]).filter(q=>favorites.has(q.id));
    if(!rows.length) return '';
    return `<h3>${pad(u.n)}　${esc(u.title)}</h3>`+rows.map(q=>`<button class="savedEntry" data-go="${q.id}">
      ${icon('bookmark')}<span>${pad(q.n)}　${esc(q.prompt)}</span>${noteDot(q.id)}${icon('right')}</button>`).join('');
  }).join('');
  modal('我的收藏',groups?`<div class="savedTools">共收藏 ${favorites.size} 题<button id="reviewSaved">复习全部收藏</button></div>${groups}`:
    '<p>点击题目旁的书签标记重点题，可在这里按单元查看或集中练习。</p>');
}
function reviewSaved(){
  if(panel.open) panel.close();
  state.filter={collection:'saved'};
  go('practice');
}
function readLink(id,question=''){
  return `<button class="link" data-read="${id}"${question?` data-from="${question}"`:''}>${icon('book')}查看讲解</button>`;
}
function choiceList(q){
  if(!q.options) return '';
  if(!possible(q)) return `<ol type="A">${q.options.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
  const input=q.type==='多选'?'checkbox':'radio';
  return `<div class="options" role="group" aria-label="选项">${q.options.map((x,i)=>{
    const a=letter(i);
    return `<label><input type="${input}" name="pick-${q.id}" data-pick="${q.id}" value="${a}" ${state.picks[q.id]?.includes(a)?'checked':''}><b>${a}</b><span>${esc(x)}</span></label>`;
  }).join('')}</div>`;
}
function reasons(q,picked){
  if(!q.why) return '';
  if(typeof q.why==='string') return `<p>${esc(q.why)}</p>`;
  const others=q.options.map((_,i)=>letter(i)).filter(a=>!q.answer.includes(a));
  return [...q.answer,...others].map(a=>{
    const key=q.answer.includes(a), chosen=picked?.includes(a);
    const label=key?(chosen||q.type!=='多选'?'应选':'漏选'):(chosen?'错选':'排除');
    return `<p data-reason="${a}"><b>${a} · ${label}</b> ${esc(q.why[a])}</p>`;
  }).join('');
}
function feedback(q){
  const {t}=member.get(q.id);
  const picked=state.picks[q.id], show=checked.has(q.id), objective=!!q.options;
  if(!possible(q)) return refs(q.refs||t.refs);
  const control=show?`<button data-retry="${q.id}">${objective?'重答':'收起答案'}</button>`:
    `<button class="solid" data-verify="${q.id}" ${objective&&!picked?'disabled':''}>${objective?'核对答案':'查看参考答案'}</button>`;
  let result='';
  if(show){
    const correct=picked===q.answer;
    const label=objective?(correct?'回答正确':'再看一遍'):'自行核对';
    const answer=objective?[...q.answer].map(a=>a+'. '+q.options[a.charCodeAt(0)-65]).join('\n'):q.answer;
    result=`<div class="feedback ${objective&&!correct?'wrong':''}" role="status"><b>${label}</b>
    <p>${esc(answer)}</p>${blocks(q.solution)}${reasons(q,picked)}
    ${refs(q.refs||t.refs)}</div>`;
  }
  return `<div class="actions">${control}${note(q.id)}<label class="mark"><input type="checkbox" data-mark="${q.id}" ${state.marks[q.id]?'checked':''}>已掌握</label></div>${result}`;
}
function question(q){
  const {t}=member.get(q.id);
  const link=t.brief||t.blocks?.length?readLink(t.id,q.id):'';
  return `<section class="question" id="item-${q.id}">${noteDot(q.id)}
    <div class="tagline"><b>${pad(q.n)}　${esc(q.type)}</b>
    <span>${esc(q.origin)}</span>${possible(q)?'':note(q.id)}${favoriteButton(q)}</div>
    <h3>${esc(q.prompt)}</h3>${q.note?`<p class="hint">${esc(q.note)}</p>`:''}
    ${blocks(q.given)}${choiceList(q)}<div class="result">${feedback(q)}</div>${link}</section>`;
}

// Both views share the same event index. A topic may own several events.
function diagram(u){
  const events=u.trace, step=events[board];
  const names=distinct(events.flatMap(e=>[e.from,e.to]));
  const target=Math.min(680,Math.max(290,reader.clientWidth-68));
  const cell=Math.max(102,Math.min(230,Math.max(...names.map(n=>n.length))*16+34),Math.floor(target/names.length));
  const width=cell*names.length;
  const x=n=>cell*(names.indexOf(n)+0.5);
  const seq=graph==='seq', center=seq?26:90, height=seq?64+events.length*49:180;
  const color=(e,on)=>on?(e.feedback?'#ad5818':'#087970'):'#a0b8c2';
  const head=(e,on)=>!on?'idle':e.feedback?'back':'active';
  const defs=['idle','active','back'].map((id,i)=>`<marker id="edge-${id}" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5 0 7z" fill="${['#a0b8c2','#087970','#ad5818'][i]}"/></marker>`).join('');
  const nodes=names.map(n=>{
    const on=[step.from,step.to].includes(n);
    const fit=n.length*15>cell-35?`textLength="${cell-35}" lengthAdjust="spacingAndGlyphs"`:'';
    return `<g>${seq?`<path d="M${x(n)} 46V${height-10}" stroke="#aec7cb" stroke-dasharray="4 4"/>`:''}
      <rect x="${x(n)-cell/2+10}" y="${center-20}" rx="9" width="${cell-20}" height="40" fill="${on?'#e1f4ef':'#f1f5f7'}" stroke="${on?'#42998f':'#cfdde4'}"/>
      <text x="${x(n)}" y="${center+5}" ${fit}>${esc(n)}</text></g>`;
  }).join('');
  function edge(e,i){
    const on=board===i, a=x(e.from), b=x(e.to), same=a===b;
    const y=seq?84+i*49:center, s=a<=b?-1:1;
    const curve=36+Math.min(37,Math.abs(b-a)/width*58);
    let d;
    if(seq) d=same?`M${a} ${y-9}h40v18h-40`:`M${a} ${y}H${b}`;
    else d=same?`M${a-18} 70v-27h36v27`:`M${a} ${y+s*21} C${a} ${y+s*(21+curve)},${b} ${y+s*(21+curve)},${b} ${y+s*21}`;
    const title=pad(i+1)+' '+e.action;
    const span=Math.max(55, Math.abs(a-b)-10);
    const fit=title.length*14>span?`textLength="${span}" lengthAdjust="spacingAndGlyphs"`:'';
    return `<g class="edge" data-step="${i}" aria-label="${esc(title)}"><title>${esc(title)}</title>
       ${seq?`<rect x="0" y="${y-29}" width="${width}" height="45" fill="${on?'#e9f6f1':'transparent'}" opacity=".8"/>`:''}
       <path d="${d}" fill="none" stroke="transparent" stroke-width="13"/>
       <path d="${d}" fill="none" stroke="${color(e,on)}" stroke-width="${on?2.7:1.6}" ${e.feedback?'stroke-dasharray="6 4"':''} marker-end="url(#edge-${head(e,on)})"/>
       ${seq?`<text x="${same?a-34:(a+b)/2}" y="${y-7}" ${fit} style="fill:${on?color(e,on):'#526777'};font-size:13px">${esc(title)}</text>`:''}
       </g>`;
  }
  const edges=events.map((e,i)=>board===i?'':edge(e,i)).join('')+edge(step,board);
  const roles=u.roles?names.map(name=>{
    const buttons=events.map((e,i)=>[e.from,e.to].includes(name)
      ?`<button data-step="${i}" aria-pressed="${i===board}" aria-label="${esc(name)}，第 ${i+1} 步 ${esc(e.action)}">${i+1}</button>`:'').join('');
    return `<div><b>${esc(name)}</b>　${esc(u.roles[name])}<div class="role-steps">相关步骤 ${buttons}</div></div>`;
  }).join(''):'';
  return `<div class="board-head"><b>${icon('trace')}分步图解</b><div class="switch">
    <button data-graph="map" aria-pressed="${!seq}">组件关系</button><button data-graph="seq" aria-pressed="${seq}">执行顺序</button></div></div>
    <div class="diagram overflow" tabindex="0"><svg viewBox="0 0 ${width} ${height}" style="min-width:${Math.floor(width*.91)}px" role="img" aria-label="${esc(step.from+' 到 '+step.to+'，'+step.action)}">
    <defs>${defs}</defs>${edges}${nodes}</svg></div>
    <div class="step-tabs">${events.map((e,i)=>`<button data-step="${i}" aria-label="第 ${i+1} 步，${esc(e.action)}" aria-pressed="${i===board}">${i+1}</button>`).join('')}</div>
    <div class="event"><b>${pad(board+1)}　${esc(step.action)}</b><span>${esc(step.from)} → ${esc(step.to)}${step.feedback?' · 反馈':''}</span>
    <p>${esc(step.detail)}</p></div>
    <div class="actions"><button data-step="${board-1}" ${board===0?'disabled':''}>上一步</button>
    <button class="solid" data-step="${board+1}" ${board===events.length-1?'disabled':''}>下一步</button>${readLink(step.topic)}</div>
    ${roles?`<details class="roles"><summary>组件说明</summary>${roles}</details>`:''}`;
}
function traceStep(i,center=false){
  const box=$('board');
  if(!box) return;
  const old=box.getBoundingClientRect().top;
  board=i;
  box.innerHTML=diagram(current());
  alignDiagram(box);
  if(center) box.scrollIntoView({block:'start'});
  else reader.scrollTop+=box.getBoundingClientRect().top-old;
  save();
}
function alignDiagram(box){
  const tab=box.querySelector('button[data-step][aria-pressed="true"]');
  const area=box.querySelector('.diagram');
  const edge=area.querySelector(`[data-step="${board}"] path`);
  if(edge){
    const r=edge.getBoundingClientRect(), a=area.getBoundingClientRect();
    area.scrollLeft+=(r.left+r.right-a.left-a.right)/2;
    area.scrollTop+=(r.top+r.bottom-a.top-a.bottom)/2;
  }
  tab.parentElement.scrollLeft=tab.offsetLeft-tab.parentElement.clientWidth/2;
}
function lesson(t){
  const u=current(), recap=state.mode==='recap';
  const qs=t.questions||[], trace=u.trace?.findIndex(e=>e.topic===t.id)??-1;
  return `<section class="topic" id="item-${t.id}"><div class="tagline"><b>${pad(t.n)}　${esc(t.kind)}</b>${note(t.id)}</div>
    <h2>${esc(t.title)}${noteDot(t.id)}</h2>${t.brief?`<p class="brief">${esc(t.brief)}</p>`:''}
    ${recap?'':blocks(t.blocks)}${refs(t.refs)}
    ${recap?readLink(t.id):trace>=0?`<button class="link" data-trace="${trace}">${icon('trace')}看这一步</button>`:''}
    ${!recap&&qs.length?`<details class="practice"><summary>配套练习 · ${qs.length} 题 ${icon('arrow')}</summary>${qs.map(question).join('')}</details>`:''}
    </section>`;
}
function recall(t){
  return `<section class="topic" id="item-${t.id}"><div class="tagline"><b>复述 ${pad(t.n)}</b></div>
    <h2>${esc(t.cue)}${noteDot(t.id)}</h2><details><summary>核对要点 ${icon('arrow')}</summary>
    <p>${esc(t.key)}</p>${refs(t.refs)}<div class="actions">${readLink(t.id)}${note(t.id)}</div></details></section>`;
}

const statuses={all:'全部状态',todo:'未掌握',done:'已掌握',wrong:'上次答错'};
function inFilter(q){
  const f=state.filter, x=member.get(q.id);
  return (f.collection!=='saved'||favorites.has(q.id))&&(!f.unit||x.u.id===f.unit)&&
    (!f.type||q.type===f.type)&&(!f.origin||q.origin===f.origin)&&
    (!f.status||f.status==='all'||(f.status==='wrong'?state.wrong[q.id]:
      possible(q)&&!!state.marks[q.id]===(f.status==='done')));
}
function select(key,label,pairs){
  return `<label>${label}<select aria-label="${label}" data-filter="${key}">${pairs.map(([k,v])=>
    `<option value="${esc(k)}" ${state.filter[key]===k?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
}
function practice(resume){
  const controls=[select('unit','范围',[['','全部单元'],...units.map(u=>[u.id,u.title])])];
  controls.push(select('collection','收藏',[['','不限'],['saved','只看收藏']]));
  for(const [k,label] of [['type','题型'],['origin','来源']]){
    const values=distinct(bank.map(q=>q[k]));
    if(values.length>1) controls.push(select(k,label,[['','全部'+label],...values.map(v=>[v,v])]));
  }
  if(counted.length) controls.push(select('status','状态',Object.entries(statuses)));
  // A changed mark or bookmark must not remove the question during a lesson visit.
  if(!resume) selectedQuestions=bank.filter(inFilter);
  return `<div class="heading"><div class="eyebrow">自主练习</div><h1>习题集</h1></div>
    <div class="filters">${controls.join('')}</div>
    <div class="actions"><b>当前 ${selectedQuestions.length} 题</b><button class="link" data-refresh>重新筛选</button>
    <button class="link" data-clear>清除筛选</button></div>
    ${selectedQuestions.map(question).join('')||'<p class="empty">这个范围没有匹配的练习。可清除筛选，或选择其他单元。</p>'}`;
}
function allowed(u,mode){
  return mode==='practice' ? u.topics.some(t=>t.questions?.length) :
    mode==='recall' ? u.topics.some(t=>t.cue) : mode==='recap' ? u.topics.some(t=>t.brief) : true;
}
function chapter(){
  const u=current(), m=state.mode, read=m==='read';
  const qs=u.topics.flatMap(t=>t.questions||[]);
  const list=u.topics.filter(t=>m==='recall'?t.cue:read||t.brief);
  const quick=m==='recall'?'先独立作答，再逐项核对。':m==='recap'?'本节提要':'';
  const summary=C.start!=='recap'&&(m==='recap'||(read&&u.topics.some(t=>t.brief)&&u.topics.some(t=>t.blocks?.length)));
  const toggle=summary?`<button class="link" data-mode="${read?'recap':'read'}">${read?'只看提要':'展开正文'}</button>`:'';
  const next=units.slice(u.n).find(v=>allowed(v,m));
  return `<article><div class="heading"><div class="eyebrow">${esc(u.group||'第 '+u.n+' 单元')}<span>${pad(u.n)} / ${pad(units.length)}</span></div>
    <h1>${esc(u.title)}</h1>
    ${read&&u.summary?`<p class="summary">${esc(u.summary)}</p>`:''}
    <div class="meta">${quick||`${u.topics.length} 个知识点${u.trace?.length?'　·　'+u.trace.length+' 步图解':''}${qs.length?'　·　'+qs.length+' 道练习':''}`}
    ${toggle}${read&&qs.length?`<button class="link" data-practice="${u.id}">只看本节练习 ${icon('right')}</button>`:''}</div></div>
    ${m!=='recap'&&u.case?`<div class="case"><b>${icon('case')}情境</b><p>${esc(u.case)}</p></div>`:''}
    ${read&&u.trace?.length?`<div id="board">${diagram(u)}</div>`:''}
    ${list.map(m==='recall'?recall:lesson).join('')}
    <div class="end"><button data-top>回到顶部</button>${next?`<button data-unit="${next.id}">下一节 ${icon('right')}</button>`:''}</div>
    </article>`;
}
function progress(){
  const n=counted.filter(q=>state.marks[q.id]).length;
  $('progress').innerHTML=counted.length?`<div><b>练习进度</b><span>手动掌握 ${n} / ${counted.length}</span></div><progress max="${counted.length}" value="${n}" aria-label="全课已掌握"></progress>`:`<b>课程目录</b>　${units.length} 单元`;
  $('note-count').textContent=noteEntries().length||'';
}
function toc(){
  const term=$('search').value.trim().toLocaleLowerCase();
  const hit=s=>s.toLocaleLowerCase().includes(term);
  const m=state.mode;
  const listed=new Set(selectedQuestions.map(q=>q.id));
  let group='',html='';
  for(const u of units){
    const found=[];
    const active=m==='practice'?state.filter.unit===u.id:state.unit===u.id;
    if(!term&&!allowed(u,m)) continue;
    for(const t of u.topics){
      if(term){
        if(hit([t.title,t.kind,t.brief||'',t.cue||'',...(t.blocks||[]).flatMap(b=>typeof b==='string'?[b]:
            [b.caption,b.formula,b.latex,b.code,b.table?.flat().join(' '),b.steps?.join(' ')])].join(' ')))
          found.push([t.id,t.title]);
        for(const q of t.questions||[]) if(hit(q.prompt)) found.push([q.id,q.prompt]);
      }else if(active&&m!=='practice'&&(m==='read'||m==='recap'&&t.brief||m==='recall'&&t.cue)){
        found.push([t.id,m==='recall'?'复述 '+pad(t.n):t.title]);
        if(m==='read') for(const q of t.questions||[]) found.push([q.id,q.prompt]);
      }else if(m==='practice'){
        for(const q of t.questions||[]) if(listed.has(q.id)) found.push([q.id,q.prompt]);
      }
    }
    if(term&&!found.length&&!hit((u.group||'')+u.title)) continue;
    if(!term&&m==='practice'&&!found.length) continue;
    if(u.group&&u.group!==group) html+=`<div class="group">${esc(u.group)}</div>`;
    group=u.group;
    html+=`<button class="unit" data-unit="${u.id}" aria-pressed="${active}"><span>${pad(u.n)}</span>${esc(u.title)}</button>`+
      found.map(([id,title],i)=>{
        const compact=m==='read'&&!term;
        const first=compact&&member.get(id).q&&!member.get(found[i-1]?.[0])?.q;
        const last=compact&&member.get(id).q&&!member.get(found[i+1]?.[0])?.q;
        const {q}=member.get(id);
        return (first?`<details class="navQuiz"><summary>练习 · ${member.get(id).t.questions.length} 题 ${icon('arrow')}</summary>`:'')+`<button class="sub ${q?'qLink':'topicLink'}" ${term?'data-find':'data-jump'}="${id}" title="${esc(title)}">
          ${q?`<small>${pad(q.n)}</small>`:''}<span class="navTitle">${esc(title)}</span>
          ${noteDot(id)}${q?savedIcon(id):''}</button>`+(last?'</details>':'');
      }).join('');
  }
  $('toc').innerHTML=html||'<p class="empty">未找到相关内容</p>';
}
function sidebar(){
  const open=mobile.matches?drawer:!state.collapsed;
  document.body.classList.toggle('closed',!open);
  $('menu').setAttribute('aria-expanded',open);
  $('veil').hidden=!mobile.matches||!open;
  $('sidebar').inert=!open;
  reader.inert=mobile.matches&&open;
}
function closeMenu(){
  drawer=false;
  sidebar();
}
function jump(id){
  const el=$('item-'+id);
  if(!el) return;
  const tocButton=all('#toc [data-jump]').find(b=>b.dataset.jump===id);
  if(tocButton?.closest('details')) tocButton.closest('details').open=true;
  const fold=el.closest('details');
  if(fold) fold.open=true;
  el.scrollIntoView({block:'start'});
  save();
}
function draw({id='',top=0,keep=false}={}){
  if(!keep) checked.clear();
  const m=state.mode;
  if(!allowed(current(),m)&&m!=='practice') state.unit=units.find(u=>allowed(u,m)).id;
  const inlineRecap=C.start!=='recap';
  const active=inlineRecap&&m==='recap'?'read':m;
  $('modes').innerHTML=Object.entries(modes).filter(([k])=>k!=='recap'||!inlineRecap)
    .map(([k,label])=>`<button data-mode="${k}" aria-pressed="${active===k}">${label}</button>`).join('');
  const target=back?.question?'原题 · '+pad(member.get(back.question).q.n):modes[back?.mode];
  page.innerHTML=(back?`<div class="return"><button data-back>← 返回${target}</button></div>`:'')+(m==='practice'?practice(keep):chapter());
  progress(); toc(); closeMenu();
  if($('board')) alignDiagram($('board'));
  if(id) jump(id);
  else reader.scrollTop=top;
  save();
}
function go(mode,unit,id=''){
  back=null;
  state.mode=mode;
  state.unit=unit||state.unit;
  if(mode==='practice'&&unit) state.filter={...state.filter,unit};
  board=0;
  draw({id});
}
function find(id,editing=false){
  const x=member.get(id);
  if(!x) return;
  if($('item-'+id)) {
    closeMenu();
    jump(id);
  }else if(x.q){
    state.filter={};
    go('practice',x.u.id,id);
  }else go('read',x.u.id,id);
  if(editing) editNote(id);
}

function modal(title,content){
  closeMenu();
  $('panel-title').textContent=title;
  $('panel-body').innerHTML=content;
  if(!panel.open) panel.showModal();
  panel.scrollTop=0;
}
const noteTitle=x=>x.u.title+' · '+(x.q?.prompt||x.t.title);
function editNote(id){
  modal('我的笔记',`<p>${esc(noteTitle(member.get(id)))}</p><textarea rows="7" aria-label="笔记内容" placeholder="写下理解、错因或还想复习的部分…"></textarea>
    <div class="actions"><small id="saved">自动保存到当前浏览器，清空即删除。</small><button class="solid" data-close>完成</button></div>`);
  const a=panel.querySelector('textarea');
  a.value=state.notes[id]||'';
  a.oninput=()=>{
    if(a.value.trim()) state.notes[id]=a.value;
    else delete state.notes[id];
    save(); progress();
    for(const dot of all(`[data-noted="${id}"]`)) dot.hidden=!state.notes[id];
    $('saved').textContent=$('warning').hidden?'已保存到本机，清空即删除。':'未能保存，请导出笔记。';
    const b=page.querySelector(`[data-note="${id}"]`);
    if(b) b.innerHTML=icon('note')+(state.notes[id]?'查看笔记':'写笔记');
  };
  a.onkeydown=e=>{ if(e.ctrlKey&&e.key==='Enter'&&!e.isComposing) panel.close(); };
  a.focus();
}
function notebook(){
  const entries=noteEntries();
  modal('我的笔记',entries.length?`<p class="hint">笔记保存在此浏览器。更换设备或文件位置前，请先导出。</p>
    ${entries.map(([id,x])=>`<button class="entry" data-entry="${id}"><b>${esc(noteTitle(x))}</b><span>${esc(state.notes[id])}</span></button>`).join('')}
    <button class="solid" data-export>导出 Markdown</button>`:'<p>在知识点或题目旁选择“写笔记”，记录自己的理解。</p>');
}
function exportNotes(){
  const lines=['# '+C.title+' · 我的笔记'];
  for(const [id,x] of noteEntries()) lines.push('## '+noteTitle(x),state.notes[id].replace(/^/gm,'    '));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\n\n')+'\n'],{type:'text/markdown;charset=utf-8'}));
  a.download=C.id+'-笔记.md';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),15000);
}
function result(q){
  $('item-'+q.id).querySelector('.result').innerHTML=feedback(q);
  save();
}
function route(){
  const id=location.hash.slice(1);
  if(member.has(id)) find(id);
  else if(id==='favorites'&&bank.length) reviewSaved();
  else return false;
  try { history.replaceState(null,'',location.href.split('#')[0]); } catch {}
  return true;
}
function setSize(){
  document.body.classList.toggle('large',state.large);
  $('font').setAttribute('aria-pressed',state.large);
}
$('menu').onclick=()=>{
  if(mobile.matches) drawer=!drawer;
  else state.collapsed=!state.collapsed;
  sidebar(); save();
};
$('search').oninput=toc;
$('veil').onclick=closeMenu;
$('font').onclick=()=>{ state.large=!state.large; setSize(); save(); };
$('notebook').onclick=notebook;
$('favorites').onclick=showFavorites;
$('close').onclick=()=>panel.close();
panel.addEventListener('close',()=>{
  if(!panel.open) $('panel-body').replaceChildren();
});
mobile.addEventListener('change',closeMenu);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&drawer&&!panel.open){ closeMenu(); $('menu').focus(); }
});
document.addEventListener('change',e=>{
  const el=e.target, d=el.dataset;
  if(d.filter){
    state.filter[d.filter]=el.value;
    draw();
  }else if(d.pick){
    state.picks[d.pick]=all(`[data-pick="${d.pick}"]:checked`,page).map(input=>input.value).join('');
    checked.delete(d.pick);
    result(member.get(d.pick).q);
  }else if(d.mark){
    state.marks[d.mark]=el.checked;
    progress(); save();
  }
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button,g[data-step]');
  if(!b || b.disabled) return;
  const d=b.dataset;
  if(d.mode){
    go(d.mode);
  }else if(d.unit){
    const mode=allowed(member.get(d.unit).u,state.mode)?state.mode:'read';
    go(mode,d.unit);
  }else if(d.favorite) toggleFavorite(d.favorite);
  else if(d.go){ panel.close(); find(d.go); }
  else if(b.id==='reviewSaved') reviewSaved();
  else if(d.find) find(d.find);
  else if(d.jump){ closeMenu(); jump(d.jump); }
  else if(d.practice){
    // “只看本节练习” explicitly asks for every question from this unit.
    state.filter={};
    go('practice',d.practice);
  }
  else if(d.read){
    if(state.mode==='read'&&!d.from) jump(d.read);
    else{
      // In-page exercises have their own return point, possibly above an earlier practice visit.
      back={previous:back?.mode==='read'?back.previous:back,
        mode:state.mode,unit:state.unit,top:reader.scrollTop,checked:new Set(checked),board,graph,
        question:d.from,offset:b.getBoundingClientRect().top-reader.getBoundingClientRect().top,
        folds:all('details[open]',page).map(el=>el.closest('.topic')?.id).filter(Boolean)};
      state.mode='read';
      state.unit=member.get(d.read).u.id;
      board=0;
      draw({id:d.read});
    }
  }else if('back' in d&&back){
    const p=back;
    back=p.previous; state.mode=p.mode; state.unit=p.unit; checked=p.checked;
    board=p.board; graph=p.graph;
    draw({keep:true});
    for(const id of p.folds){ const fold=$(id)?.querySelector('details'); if(fold) fold.open=true; }
    const origin=p.question&&page.querySelector(`[data-from="${p.question}"]`);
    if(origin){
      const view=reader.getBoundingClientRect();
      const offset=Math.max(0,Math.min(p.offset,view.height-origin.offsetHeight));
      reader.scrollTop+=origin.getBoundingClientRect().top-view.top-offset;
      origin.focus({preventScroll:true});
    }else reader.scrollTop=p.top;
    save();
  }else if(d.graph){ graph=d.graph; traceStep(board); }
  else if(d.step!==undefined){
    const fromRoles=!!b.closest('.roles');
    traceStep(Number(d.step),fromRoles);
    if(fromRoles) $('board').querySelector('.step-tabs [aria-pressed=true]').focus({preventScroll:true});
  }
  else if(d.trace!==undefined){
    const first=Number(d.trace), events=current().trace;
    traceStep(events[board].topic===events[first].topic?board:first,true);
  }
  else if('top' in d) reader.scrollTop=0;
  else if('clear' in d){ state.filter={}; draw(); }
  else if('refresh' in d) draw();
  else if(d.verify){
    const q=member.get(d.verify).q;
    checked.add(q.id);
    if(q.options) state.wrong[q.id]=state.picks[q.id]!==q.answer;
    result(q);
    $('item-'+q.id).querySelector('.result').scrollIntoView({block:'nearest'});
  }else if(d.retry){
    checked.delete(d.retry); delete state.picks[d.retry];
    all(`[data-pick="${d.retry}"]`,page).forEach(el=>el.checked=false);
    result(member.get(d.retry).q);
    jump(d.retry);
  }else if(d.note) editNote(d.note);
  else if(d.entry){ panel.close(); find(d.entry,true); }
  else if('close' in d) panel.close();
  else if('export' in d) exportNotes();
  else if(b.classList.contains('image')){
    const img=b.querySelector('img');
    modal(img.alt,`<div class="overflow"><img src="${img.src}" alt="${esc(img.alt)}"></div>`);
  }
});
reader.addEventListener('scroll',()=>{
  clearTimeout(saveTimer); saveTimer=setTimeout(save,250);
},{passive:true});
window.addEventListener('pagehide',save);
let lastWidth=reader.clientWidth;
window.addEventListener('resize',()=>{
  if(lastWidth===reader.clientWidth) return;
  lastWidth=reader.clientWidth;
  if($('board')) traceStep(board);
});
window.addEventListener('hashchange',route);
$('name').textContent=C.title;
$('scope').textContent=C.scope||'';
$('scope').hidden=!C.scope;
setSize();
favoriteCount();
if(!route()){
  const place=state.place, saved=place?.returnTo;
  const source=member.get(saved?.question);
  if(state.mode==='read'&&source?.q&&source.u.id===state.unit&&Number.isFinite(saved.offset)&&
      (saved.mode==='read'||(saved.mode==='practice'&&Array.isArray(saved.ids)))){
    const ids=new Set(saved.mode==='practice'?saved.ids:[]);
    selectedQuestions=bank.filter(q=>ids.has(q.id));
    if(saved.mode==='read'||ids.has(source.q.id)){
      back={question:source.q.id,mode:saved.mode,unit:member.get(saved.unit)?.u.id||state.unit,
        offset:saved.offset,top:0,board:0,graph:'map',checked:new Set(),folds:['item-'+source.t.id]};
    }
  }
  draw({top:last});
  if(Array.isArray(place?.folds)){
    for(const id of place.folds){
      const fold=$(id)?.querySelector('details');
      if(fold&&page.contains(fold)) fold.open=true;
    }
    const el=place.id&&$(place.id);
    if(el?.offsetHeight&&page.contains(el)&&Number.isFinite(place.offset))
      reader.scrollTop+=el.getBoundingClientRect().top-reader.getBoundingClientRect().top-place.offset;
    else reader.scrollTop=last;
    save();
  }
}
page.addEventListener('toggle',save,true);
})();
