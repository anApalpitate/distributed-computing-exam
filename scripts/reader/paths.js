// Reading order follows the paper. The case study retains its own sequence.
const topicOfQuestion=new Map(chapters.flatMap(c=>c.topics.flatMap(t=>t.questions.map(q=>[q.id,t.id]))));
const groupsToCompare=JSON.parse($('contrasts').textContent);
const readingOrder=c=>c.order?c.order.map(id=>c.topics.find(t=>t.id===id)).filter(Boolean):c.topics;
const sourceName=q=>sources[questionPool(q)];
const available=()=>visible.flatMap(questions);
const savedRead=()=>state.readIds?.length?state.readIds:[keys[0]];
const drillFields=['ids','source','collection','status','outcome','format','current'];
function storePractice(){
  if(state.drill&&!state.shelf){
    const snapshot=Object.fromEntries(drillFields.map(k=>[k,state[k]]));
    if(state.temporary) state.session=snapshot;
    else {state.practice=snapshot;state.session=null;}
  }
}
function changeView(ids,practice=false){
  if(anchors.length) remember();
  storePractice();
  closeDrawer();
  if(panel.open) panel.close();
  state.ids=ids;
  state.drill=practice;
  state.current=null;
  state.shelf=state.temporary=false;
  clearFilters();
  if(!practice) state.readIds=ids;
}
function startPractice(ids,filters={},temporary=false){
  changeView(ids,true);
  Object.assign(state,filters);
  state.temporary=temporary;
  draw();
}
function returnReading(){
  const ids=savedRead();
  changeView(ids);
  draw(state.places[ids.join(',')]);
}
function shelf(){
  changeView(keys,true);
  state.shelf=true;
  draw();
}
function personal(tab=state.myTab||'saved'){
  if(tab==='mistakes') examRoom.mistakes();
  else if(tab==='notes') showNotebook();
  else showFavorites();
}
function personalTabs(tab){
  state.myTab=tab;
  const sections={saved:['收藏',favorites.size],mistakes:['错题集',bank.filter(q=>examRoom.outcome(q)==='wrong').length],notes:['笔记',notes.size]};
  return `<div class="myTabs">${Object.entries(sections).map(([id,[title,n]])=>
    `<button data-personal="${id}" aria-pressed="${id===tab}">${title} <small>${n}</small></button>`).join('')}</div>`;
}
function updatePath(){
  document.body.classList.toggle('practicing',!!state.drill);
  document.body.classList.toggle('shelf',!!state.shelf);
  for(const id of ['learn','overview']) $(id).setAttribute('aria-pressed',String((id==='overview')===!!state.drill));
  $('settings').hidden=!!state.drill;
  $('quickType').hidden=!!state.drill;
  document.body.classList.toggle('warm',!!state.warm);
  document.body.classList.toggle('relaxed',!!state.relaxed);
  $('filter').hidden=!state.drill;
  document.documentElement.style.setProperty('--prose',({small:'16px',large:'20px'})[state.font]||'17.5px');
}
function inlineCompare(t,link=true){
  return groupsToCompare.filter(g=>g.items.some(([k])=>k===t)).map(g=>
    `<details class="inlineCompare" id="${t}-vs-${g.id}"><summary>${icon('compare')}${esc(g.title)} ${icon('down')}</summary>
      <p>${esc(g.ask)}</p><table class="dimensionTable" aria-label="${esc(g.title)}">
        <thead><tr><th scope="col">对象</th><th scope="col">判断线索</th><th scope="col">机制与边界</th></tr></thead>
        <tbody>${g.items.map(([id,label,signal,edge])=>
          `<tr><th scope="row">${esc(label)}${link&&id!==t?`<button data-related="${id}">读这一段 ${icon('arrow')}</button>`:''}</th>
          <td>${esc(signal)}</td><td>${esc(edge)}</td></tr>`).join('')}</tbody>
      </table>
      <p>${esc(g.answer)}</p></details>`).join('');
}
function textBlocks(id,s){
  const chart=visuals[id];
  return s.paragraphs.map((p,i)=>{
    const attr=`id="${id}-body-${i}" data-read-block`;
    if(s.tables?.[i]) return `<div ${attr} class="copy worked">${s.tables[i]}</div>`;
    if(p.startsWith('#### ')) return `<h4 ${attr}>${studyDesk.annotate(p.slice(5))}</h4>`;
    // Keep the lead and its list at the original paragraph's reading anchor.
    const list=studyDesk.lessonList(p);
    if(list) return `<div ${attr} class="lessonList">${list}</div>`;
    return `<p ${attr}>${studyDesk.annotate(p)}</p>`;
  }).map((block,i)=>chart && i===(chart.at??s.paragraphs.length-1)
    ? block+lessonVisuals.figure(id) : block).join('');
}
function sourceLine(s){
  return `<div class="origin"><span data-page="${s.page}">${esc(s.section)} · 第 ${s.page}${s.end===s.page?'':'–'+s.end} 页</span></div>`;
}
function findings(c){
  const s=c.evidence,id=c.id+'-evidence';
  return `<section id="${id}" class="paperEvidence" data-point>
    ${sourceLine(s)}<h2>${esc(s.title)}</h2><div class="prose">${textBlocks(id,s)}</div></section>`;
}
function overviewTools(id,{refs,check}){
  return `<details class="example" id="${id}-check">
    <summary>${icon('bulb')}${esc(check[0])} ${icon('down')}</summary>
    <div class="prose"><p>${studyDesk.annotate(check[1])}</p></div>
    </details>
    <div class="storyTools">
      ${refs.map(([target,label])=>`<button data-related="${target}">${esc(label)} ${icon('arrow')}</button>`).join('')}
      ${noteButton(id)}
    </div>${noteBox(id)}`;
}
function storyTools(t){
  const id=t.id, s=t.story;
  if(s?.refs) return overviewTools(id,s);
  const details=t.blocks.map(([kind,text],j)=>fragment(id+'-'+j,
    kind==='map'?'示例表格':j?'补充说明':'原理笔记',kind,text,false)).join('');
  return `
    ${s?`<details class="example" id="${id}-case"><summary>${icon('layers')}延伸 · ${esc(t.label)} ${icon('down')}</summary>
      <div class="routeNodes">${t.nodes.map(v=>`<span>${esc(v)}</span>`).join(icon('arrow'))}</div>${details}</details>`:''}
    ${inlineCompare(id)}
    <div class="storyTools">${s?`<button data-trace="${id}">${icon('map')}图解</button>`:''}
      ${noteButton(id)}
      <button data-drill="${owner.get(id)}">${t.rpcGuide?'去画图自核':'练本篇'} ${icon('arrow')}</button></div>${noteBox(id)}`;
}
function printStory(t,index){
  const id=t.id, s=t.story;
  const heading=s?.level===3?'h3':'h2';
  const title=s?.title||t.name;
  const figure=t.figure?`<figure id="${id}-fig" class="workedFigure" data-read-block>
      ${preview(id,t.figure,t.formula)}<figcaption>${esc(t.figure)}</figcaption></figure>`:'';
  const body=s?textBlocks(id,s):t.rpcGuide?rpcLesson(t.rpcGuide):studyDesk.supplement(t)+lessonVisuals.figure(id);
  return `<section id="${id}" class="topic story${heading==='h3'?' subtopic':''}" data-point>
    ${s?.refs?'':s?sourceLine(s):'<div class="origin">课堂延伸</div>'}
    <${heading}>${s?`<span class="sectionIndex" aria-hidden="true">${String(index+1).padStart(2,'0')}</span>`:''}${esc(title)}${noteDot(id)}</${heading}>
    <div class="prose">${body}</div>${figure}
    ${storyTools(t)}
    </section>`;
}
function rpcLesson({summary,sections,rows}){
  const part=i=>`<h3>${esc(sections[i][0])}</h3>`+sections[i].slice(1).map((p,j)=>
    `<p data-read-block id="rpc-explain-${i}-${j}">${studyDesk.annotate(p)}</p>`).join('');
  const phase=(start,label)=>`<section class="rpcPhase ${start?'response':'request'}" id="rpc-phase-${start+1}">
    <h3>${label}</h3>
    ${rows.slice(start,start+5).map(([n,from,to,what])=>`<details data-read-block id="rpc-move-${n}" open class="rpcMove ${['3','8'].includes(n)?'crossing':''}">
      <summary><b>${n}</b><span>${esc(from)} → ${esc(to)}</span>${icon('down')}</summary>
      <p>${studyDesk.annotate(what)}</p></details>`).join('')}</section>`;
  return `<p>${studyDesk.annotate(summary)}</p>${part(0)}
    <div class="rpcExample"><code>getPrice(42)</code>${icon('arrow')}<strong>18 元</strong></div>
    ${part(1)}${lessonVisuals.figure('rpc-k01',rows)}
    <p class="rpcTip">按编号从上往下读。底色标出两次跨网传输。遮住说明后，点任一步可单独核对。</p>
    <div class="rpcControls"><button data-rpc-fold="hide">遮住说明</button><button data-rpc-fold="show">全部展开</button></div>
    ${phase(0,'请求 · 传递商品编号 42')}${phase(5,'应答 · 返回价格 18 元')}
    <details class="rpcOriginal" id="rpc-original"><summary>${icon('map')}课堂原图与十步对照 ${icon('down')}</summary>
      ${preview('rpc',byId.get('rpc-q01').figure)}<div class="copy">${byId.get('rpc-q01').answer}</div>
    </details>${part(2)}
    <button class="solid" data-rpc-practice>闭卷默画与自核 ${icon('arrow')}</button>`;
}
function difficultyTag(c){
  if(!c.difficulty) return '';
  const level=esc(c.difficulty);
  return `<em class="difficultyTag" data-level="${level}" title="论文阅读与理解难度 · ${level}">[${level}]</em>`;
}
function paperTag(c,clickable=false){
  if(!c.paperType) return '';
  const {code,label}=c.paperType;
  const {year,venue}=c.origin;
  const tag=`<em class="paperTag" data-type="${code}">${esc(label)}</em>`;
  const type=clickable?`<button class="typeLink" data-paper-type="${esc(label)}" aria-label="查看同类论文，${esc(label)}">${tag}</button>`:tag;
  const date=`<time class="yearTag" datetime="${year}" title="${esc(venue)} ${year}">${clickable?esc(venue)+' ':''}${year}</time>`;
  return `<span class="paperTags">${type}${date}</span>`;
}
function articleView(c,index){
  if(c.id==='rpc-summary') return rpcNetwork.page();
  const motif=['data','rpc','model','chip','cluster'][groups.indexOf(c.group)]||'rpc';
  const siblings=state.ids.length===1&&c.file;
  const prev=practiceChapters[keys.indexOf(c.id)-1],next=practiceChapters[keys.indexOf(c.id)+1];
  const overview=!c.isOverview&&chapters.find(item=>item.isOverview&&item.group===c.group);
  const rpc=['04','05','06','07','08','09'].includes(c.id)&&byId.has('rpc-q01');
  return `<article data-chapter="${c.id}" data-pdf="${c.pdf||''}">
    <div class="chapter" id="${c.id}" data-point>
      <div class="breadcrumb"><button data-catalog>${icon('book')}${c.file?`<span>第 ${c.id} 篇</span><i>/</i>`:''}<span class="groupName">${esc(c.group)}</span> ${icon('down')}</button>
      ${c.isOverview?'<span>专题总述</span>':`<button data-drill="${c.id}">${icon('file')}练本篇 · ${questions(c).length}</button>`}
      ${c.file?`<button data-paper-mark="${c.id}"></button>`:''}</div>
      <div class="folio"><svg class="coverArt" viewBox="0 0 246 144" aria-hidden="true"><use href="#art-${motif}"/></svg>
      <div class="paperHeading"><h1>${esc(c.name)}</h1>${difficultyTag(c)}${paperTag(c,true)}</div>
      ${c.headline?`<p class="lead">${esc(c.headline)}</p>`:''}</div>
      ${c.origin?`<div class="paperTeam"><b>研究团队</b><span>${esc(c.origin.team)}</span></div>`:''}
      ${c.overview?`<p class="paperOverview" id="${c.id}-overview" data-read-block>${studyDesk.annotate(c.overview)}</p>`:''}
      ${!index&&(c.file||c.isOverview||c.id==='rpc')?`<div class="readingKey" role="group" aria-label="正文标记">
        <strong class="concept">重点概念</strong><code>代码与数据</code><span class="math">变量与公式</span>
        <button data-gloss="" aria-haspopup="dialog" aria-label="打开术语表"><span class="hoverHint">悬停或</span>点击虚线查词</button>
      </div>`:''}
      ${overview||rpc?`<div class="lessonLinks">
        ${overview?`<button data-related="${overview.id}">${icon('book')}专题总述 · ${esc(overview.name)} ${icon('arrow')}</button>`:''}
        ${rpc?`<button class="rpcIntro" data-related="rpc-k01">${icon('map')}RPC 调用流程 ${icon('arrow')}</button>`:''}
      </div>`:''}
    </div>
    ${c.panel?overviewPanels.render(c):''}
    ${readingOrder(c).map(printStory).join('')}${c.evidence?findings(c):''}
    ${c.file?`<section class="finish" id="${c.id}-finish" data-point>
      <h2>本篇小结</h2><p class="digest">${esc(c.primer.overview)}</p>
      ${fragment(c.id+'-recap','复习要点','recap',c.intro,false)}
      ${fragment(c.id+'-flow',icon('map')+'图解 · '+esc(c.caseTitle),'map',`<p>${esc(c.case)}</p>`+walkthrough(c),false)}
      ${fragment(c.id+'-compare','案例对照','map',c.comparison,false)}
      ${studyDesk.primer(c)}
      ${fragment(c.id+'-ref',icon('book')+'原文出处','ref',c.citation,false)}
      <p>${esc(c.recall)}</p><div class="readingTools">
      <button data-recite="${c.id}">闭卷复述</button><button data-drill="${c.id}">练本篇 ${icon('arrow')}</button></div>
    </section>`:''}
    <div class="end"><div class="links">
    ${siblings&&prev?.file?`<button data-neighbor="${prev.id}" aria-label="上一篇 ${esc(prev.name)}">${icon('left')}上一篇</button>`:''}
    <button data-jump="${c.id}">回到篇首</button>
    ${siblings&&next?.file?`<button data-neighbor="${next.id}" aria-label="下一篇 ${esc(next.name)}">下一篇 ${icon('arrow')}</button>`:''}</div></div></article>`;
}
function scopeShortcuts(){
  return `<h3>按篇练习</h3>`+practiceChapters.map(c=>`<button data-scope-id="${c.id}">${esc(chapterName(c))}<small>${questions(c).length} 题</small></button>`).join('');
}
function sourceShelf(){
  const symbols={mock:'file',peer:'layers',class:'star',rpc:'map',extra:'compare'};
  const group=(k,caption)=>`<button data-pool="${k}">${symbols[k]?`<i>${icon(symbols[k])}</i>`:''}<span><b>${sources[k]}</b>${caption?`<small>${caption}</small>`:''}</span><strong>${bank.filter(q=>q.source===k||questionPool(q)===k).length} 题 ${icon('arrow')}</strong></button>`;
  const last=state.session||state.practice, item=byId.get(last?.current);
  return `<div class="bankTitle"><div><h1>习题集</h1><p>${bank.filter(q=>q.choices).length} 道单选 · ${bank.filter(q=>!q.choices).length} 道自核</p></div><button class="solid" data-exam>${icon('exam')}组卷与自测</button></div>
    <div class="bankHead"><b>按来源练习</b><button data-filter>${icon('filter')}按篇目和题型筛选</button></div>
    ${item?`<button class="resumePractice" data-continue>继续练习 · ${esc(sourceName(item))}　${esc(item.num)} ${icon('arrow')}</button>`:''}
    <div class="sources">${group('mock','单选')}${group('peer','单选 · 每篇精选 4 题')}
    <div class="subSources">${group('basic')}${group('applied')}</div>
    ${byId.has('rpc-q01')?group('class','课堂照片中的单选题')+group('rpc','画图简答 · 十步自核')+group('extra','RDD 与 Dynamo · 自核'):''}</div>
    <button class="allBank" data-pool="all">全部 ${bank.length} 题 ${icon('arrow')}</button>`;
}
function practiceCard(id){
  const qs=available(), q=qs.find(q=>q.id===id)||qs[0], index=qs.indexOf(q);
  const c=chapters.find(c=>c.id===owner.get(q?.id));
  state.current=q?.id;
  const filters=[state.ids.length===1&&state.source!=='rpc'?scope()[0].name:state.ids.length===keys.length||state.source==='rpc'?'':state.ids.length+' 篇',sources[state.source],state.collection==='saved'?'收藏':'',state.outcome!=='all'?outcomes[state.outcome]:'',state.status!=='all'?states[state.status]:'',state.format==='choice'?'单选':state.format==='manual'?'自核':''].filter(Boolean);
  const back=state.temporary&&state.places[savedRead().join(',')]?`<button data-read>${icon('left')}返回阅读</button>`:'';
  const batch=qs.some(q=>q.choices)?`<button data-quiz-range title="闭卷练习当前范围内的单选题">${icon('exam')}闭卷练习</button>`:'';
  const topic=c?.topics.find(t=>t.id===topicOfQuestion.get(q?.id));
  const dynamic=state.collection==='saved'||state.outcome!=='all'||state.status!=='all';
  return `<div class="practiceHead">${back}<button data-filter aria-label="筛选习题，${esc(filters.join(' · '))}">${icon('filter')}${esc(filters.join(' · '))}</button>${batch}</div>
    ${q?`<article class="practicePage" data-chapter="${c.id}" data-pdf="${c.pdf||''}">
      <div class="counter"><span>${esc(chapterName(c))}</span>
        ${qs.length>1?`<button data-cards aria-haspopup="dialog" aria-label="选择题号，当前第 ${index+1} 题，共 ${qs.length} 题">${icon('grid')}${index+1} / ${qs.length} ${icon('down')}</button>`:''}</div>
      ${question(q)}
      ${q.source==='rpc'?'<button class="solid" data-rpc-practice>打开画板 · 闭卷默画与自核</button>':''}
      <div class="pageTurn" role="group" aria-label="习题导航">
        ${qs.length>1?`<button data-step="-1" ${index?'':'disabled'}>${icon('left')}上一题</button>`:''}
        <button data-theory="${topic.id}" title="${esc(topic.story?.title||topic.name)}">${icon('book')}查看讲解</button>
        ${qs.length>1?`<button data-step="1" ${qs[index+1]?'':'disabled'}>下一题 ${icon('arrow')}</button>`:''}
      </div>
    </article>`:`<div class="empty"><h2>没有符合条件的习题</h2><button data-reset>清除筛选</button><button data-widen>在全课中筛选</button></div>`}
    ${q&&dynamic?'<div class="practiceFoot"><button data-refresh>刷新题目</button></div>':''}`;
}
function showCards(){
  const cells=available().map((q,i)=>{
    const result=practiceResult(q), saved=favorites.has(q.id), current=state.current===q.id;
    return `<button data-go="${q.id}" data-result="${result}" aria-pressed="${current}" aria-label="第 ${i+1} 题 ${esc(q.num)}，${practiceLabels[result]}${saved?'，已收藏':''}">
      ${i+1}${saved?savedIcon(q.id):''}${practiceIcons[result]?icon(practiceIcons[result]):''}</button>`;
  }).join('');
  dialog('cardsPanel','选择题号',`<div class="cardKey"><span>${icon('check')}上次答对</span><span>${icon('close')}上次答错</span><span>${icon('bookmark')}收藏</span><span>${icon('note')}待核对</span></div><div class="cardGrid">${cells}</div>`);
  panel.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'center'});
}
function selectCard(id,point=null){
  if(!available().some(q=>q.id===id)) return;
  paper.innerHTML=practiceCard(id);
  mobileLayout.tables(paper);
  linkSources(paper.querySelector('article'));
  anchors=all('[data-point]',paper);
  active='';
  restore(point);
  storePractice();
  save();
}
function showRelated(key){
  const before=position(), previous={...state}, verified=[...checked], card=paper.querySelector('.question');
  const open=card?all('[data-show][aria-expanded=true]',card).map(el=>el.dataset.show):[];
  const quote=card?.querySelector('.evidence')?.open;
  const editing=card?.querySelector('.noteBox:not([hidden]) textarea');
  const oldBack=$('theoryReturn')||$('studyReturn'), places={...state.places};
  const list=visible;
  visit(key);
  if(!visible[0]?.isOverview) state.readIds=previous.readIds;
  state.places=places;
  const button=document.createElement('button');
  button.id='theoryReturn';
  button.innerHTML=icon('left')+(card?'返回原题 · '+esc(byId.get(card.id).num):'返回上文');
  paper.prepend(button);
  button.onclick=()=>{
    const {ids,drill,current,shelf,temporary,readIds,source,collection,status,outcome,format}=previous;
    Object.assign(state,{ids,drill,current,shelf,temporary,readIds,source,collection,status,outcome,format});
    visible=list;
    checked.clear();verified.forEach(id=>checked.add(id));
    draw(null,false);
    if(oldBack) paper.prepend(oldBack);
    if(card){
      for(const b of all('[data-show]',$(card.id))){
        const on=open.includes(b.dataset.show);
        b.setAttribute('aria-expanded',on);
        $(b.getAttribute('aria-controls')).hidden=!on;
      }
      const excerpt=$(card.id).querySelector('.evidence');
      if(excerpt) excerpt.open=!!quote;
      if(editing) toggleNote(card.id,true);
    }
    restore(before);
    remember();
  };
  jump(key);
}
