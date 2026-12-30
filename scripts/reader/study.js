// Course-wide navigation only uses the content bundled with this page.
const studyDesk=(()=>{
  const contrasts=JSON.parse($('contrasts').textContent);
  const papers=chapters.filter(c=>c.file);
  const chaptersById=new Map(chapters.map(c=>[c.id,c]));
  const topicById=new Map(chapters.flatMap(c=>c.topics.map(t=>[t.id,t])));
  const launcher=$('findTool');
  const optionsBox=$('options');
  const searchKinds={all:'全部',paper:'论文',topic:'知识点',quiz:'习题',compare:'辨析',primer:'讲解',gloss:'术语',notes:'笔记'};
  let searchData, matches=[], term='', kind='all', maxResults=40;

  const foldText=s=>s.normalize('NFKC').toLowerCase();
  function plain(html){
    const node=document.createElement('template');
    node.innerHTML=html||'';
    return node.content.textContent.replace(/\s+/g,' ').trim();
  }
  // Keep the full classroom lessons separate from short, option-specific feedback.
  function supplement(t){
    if(owner.get(t.id)!=='more') return '';
    const text=topicById.get(t.id).classLesson||'';
    return text.replace(/^(<p><strong>)选 [A-D]，/,'$1');
  }
  function linkPages(root){
    if(!local) return;
    for(const item of all('[data-chapter]',root)){
      const c=chaptersById.get(item.dataset.chapter);
      if(!c.pdf) continue;
      for(const span of all('[data-page]',item)){
        const a=document.createElement('a');
        a.href=c.pdf+'#page='+span.dataset.page;
        a.target='_blank'; a.rel='noopener'; a.textContent=span.textContent;
        span.replaceWith(a);
      }
    }
  }
  const vocab=new RegExp(Object.keys(glossary).sort((a,b)=>b.length-a.length)
    .map(key=>/^[A-Za-z]/.test(key)?'(?<![a-zA-Z])'+key+'(?![a-zA-Z])':key).join('|'),'g');
  // Only these non-nested marks are used in lesson prose. Code and math stay literal.
  const inlineMark=/(`{1,2}|\*\*|\$)([^\n]+?)\1/g;
  const listMarker=/^(?:-|\d+\.) /gm;
  function unmarked(text){
    if(text.startsWith('|')) text=text.split('\n').filter((_,i)=>i!==1)
      .map(row=>row.slice(1,-1).split('|').map(cell=>cell.trim()).join(' ')).join(' ');
    return text.replace(/^#### /gm,'').replace(listMarker,'').replace(/\n/g,' ').replace(inlineMark,'$2');
  }
  function lessonList(text){
    const [lead,...items]=text.split(listMarker);
    if(!items.length) return '';
    const tag=text.startsWith('- ',lead.length)?'ul':'ol';
    const seen=new Set();
    const intro=lead?`<p>${annotate(lead.trimEnd(),seen)}</p>`:'';
    const rows=items.map(item=>`<li>${annotate(item.trimEnd(),seen)}</li>`).join('');
    return `${intro}<${tag}>${rows}</${tag}>`;
  }
  function annotate(text,seen=new Set()){
    const terms=value=>esc(value).replace(vocab,word=>{
      if(seen.has(word)) return word;
      seen.add(word);
      return `<button data-gloss="${esc(word)}" aria-haspopup="dialog">${esc(word)}</button>`;
    });
    let html='',start=0;
    for(const match of text.matchAll(inlineMark)){
      const [raw,mark,value]=match;
      html+=terms(text.slice(start,match.index));
      if(mark==='**'){
        // A definition for 线程 would be misleading on the compound 线程块.
        const label=Object.hasOwn(glossary,value)?terms(value):esc(value);
        html+=`<strong class="concept">${label}</strong>`;
      }else if(mark==='$') html+=`<span class="math">${esc(value)}</span>`;
      else html+=`<code>${esc(value)}</code>`;
      start=match.index+raw.length;
    }
    return html+terms(text.slice(start));
  }
  // One preview outside the scrolling article, shared by all glossary buttons.
  const tip=$('glossTip');
  let anchor,leaveTimer;
  function hideGloss(){
    clearTimeout(leaveTimer);
    anchor?.removeAttribute('aria-describedby');
    anchor=null;
    tip.hidden=true;
  }
  function showGloss(button){
    if(!button||panel.open) return;
    hideGloss();
    anchor=button;
    const word=button.dataset.gloss;
    tip.querySelector('strong').textContent=word||'术语表';
    tip.querySelector('p').textContent=word?glossary[word]:'鼠标悬停在虚线词上即可查看释义。点击这里打开全部术语。';
    tip.hidden=false;
    button.setAttribute('aria-describedby',tip.id);
    placeGloss();
  }
  function placeGloss(){
    const rect=anchor.getBoundingClientRect(),gap=8,margin=12;
    const above=rect.top-gap-margin,below=innerHeight-rect.bottom-gap-margin;
    tip.style.maxHeight=Math.max(above,below)+'px';
    const left=rect.left+(rect.width-tip.offsetWidth)/2;
    const top=above>=tip.offsetHeight?rect.top-gap-tip.offsetHeight:rect.bottom+gap;
    tip.style.left=Math.max(margin,Math.min(left,innerWidth-tip.offsetWidth-margin))+'px';
    tip.style.top=Math.max(margin,Math.min(top,innerHeight-tip.offsetHeight-margin))+'px';
  }
  // Allow the pointer to cross the gap and stay on the definition.
  function leaveGloss(){
    clearTimeout(leaveTimer);
    leaveTimer=setTimeout(hideGloss,140);
  }
  paper.addEventListener('pointerover',e=>{
    if(e.pointerType!=='touch') showGloss(e.target.closest('[data-gloss]'));
  });
  paper.addEventListener('pointerout',e=>{
    if(anchor?.contains(e.target)&&!anchor.contains(e.relatedTarget)) leaveGloss();
  });
  tip.addEventListener('pointerenter',()=>clearTimeout(leaveTimer));
  tip.addEventListener('pointerleave',leaveGloss);
  paper.addEventListener('focusin',e=>{
    if(e.target.matches('[data-gloss]:focus-visible')) showGloss(e.target);
  });
  paper.addEventListener('focusout',e=>{if(e.target===anchor) hideGloss();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape') hideGloss();});
  reader.addEventListener('scroll',()=>{
    if(!anchor) return;
    // A pending scroll event can arrive after focusin or pointerover on the newly visible term.
    const rect=anchor.getBoundingClientRect();
    if(anchor.matches(':focus-visible, :hover')&&rect.bottom>reader.getBoundingClientRect().top&&rect.top<innerHeight) placeGloss();
    else hideGloss();
  },{passive:true});
  window.addEventListener('resize',hideGloss);
  window.addEventListener('blur',hideGloss);

  function primer(c){
    const p=c.primer;
    function paragraphs(rows){
      return rows.map(([title,body])=>`<p><strong>${esc(title)}</strong>　${annotate(body)}</p>`).join('');
    }
    const refs=p.related.filter(id=>c.topics.some(t=>t.questions.some(q=>q.id===id)));
    return `<section class="primer">
      <div class="primerBar"><small>补充讲解</small>
        <button data-peer="${c.id}">练本篇补充题 ${icon('arrow')}</button></div>
      <details id="${c.id}-intro"><summary>${icon('book')}${esc(p.title)}${icon('down')}</summary>
        <div class="copy"><p class="primerPath">${esc(p.path)}</p>${paragraphs(p.tutorial)}</div>
      </details>
      <details id="${c.id}-points"><summary>${icon('bulb')}概念与易混点${icon('down')}</summary>
        <div class="copy"><p>${esc(p.lead)}</p>${paragraphs(p.points)}
        <details class="selfCheck"><summary>自测 · ${esc(p.check[0])}${icon('down')}</summary><p>${esc(p.check[1])}</p></details>
        <p><span data-page="${p.page}">〔原文第 ${p.page} 页〕</span></p>
        ${refs.length?`<div class="studyRow">对照练习 ${refs.map(id=>`<button data-jump="${id}" title="${esc(byId.get(id).name)}">${byId.get(id).num}</button>`).join('')}</div>`:''}
        </div>
      </details>
    </section>`;
  }
  function visualText(id){
    const v=visuals[id];
    return v ? [v.title,v.note,...(v.columns||[]),...(v.rows||[]).flat(2).filter(x=>typeof x==='string')].join(' ') : '';
  }
  function buildIndex(){
    const entries=Object.entries(glossary).map(([title,body],i)=>({
      id:'term-'+i,type:'gloss',label:'术语',title,body
    }));
    for(const c of chapters){
      const label=chapterName(c);
      if(c.id==='rpc-summary'){
        entries.push(rpcNetwork.searchEntry(c.group));
        continue;
      }
      if(c.isOverview) entries.push({id:c.id,type:'topic',label:c.group,title:'专题总述 · '+label,body:unmarked(c.overview)});
      if(c.file) entries.push({id:c.id,type:'paper',label:c.group+' · '+c.paperType.label,title:label,
        body:[c.origin.venue,c.origin.year,c.origin.team,c.headline,unmarked(c.overview),c.title,c.recall,c.caseTitle,c.case,plain(c.intro),plain(c.citation)].join(' ')});
      if(c.panel) for(const section of overviewPanels.sections(c)) entries.push({...section,type:'topic',label});
      if(c.evidence) entries.push({id:c.id+'-evidence',type:'topic',label,
        title:c.evidence.title,body:c.evidence.paragraphs.map(unmarked).join(' ')+' '+visualText(c.id+'-evidence')});
      if(c.primer){
        const p=c.primer;
        entries.push({id:c.id+'-intro',chapter:c.id,type:'primer',label,title:p.title,
          body:[p.path,...p.tutorial.flat().map(unmarked)].join(' ')},
          {id:c.id+'-points',chapter:c.id,type:'primer',label,title:c.name+' · 概念与易混点',
          body:[p.lead,p.overview,...p.points.flat().map(unmarked),p.check[0],p.ask].join(' ')});
      }
      for(const t of c.topics){
        const details=t.blocks.map(([,html])=>plain(html));
        const events=c.diagrams?.events.filter(e=>e.key===t.id).map(e=>e.action+' '+e.detail)||[];
        const rpc=t.rpcGuide;
        const lesson=rpc?[rpc.summary,...rpc.sections.flat(),...rpc.rows.flat()]:t.story?.paragraphs;
        entries.push({id:t.id,type:'topic',label,title:t.story?.title||t.label||t.name,
          body:[lesson?.map(unmarked).join(' '),t.story?.check?.map(unmarked).join(' '),t.label,plain(supplement(t)),t.keypoint,t.figure,visualText(t.id),...details,...events].filter(Boolean).join(' ')});
        for(const q of t.questions){
          // Search prompts and choices only. Never return an answer or grading explanation.
          entries.push({id:q.id,type:'quiz',label:label+' · '+q.num,title:q.name,
            body:[sources[q.source],q.source==='peer'?sources[questionPool(q)].replace(' · ',''):'',...Object.values(q.choices||{})].join(' ')});
        }
      }
    }
    for(const g of contrasts){
      entries.push({id:g.id,type:'compare',label:'跨篇辨析',title:g.title,
        body:[g.ask,...g.items.map(row=>row.slice(1).join(' '))].join(' ')});
    }
    return entries;
  }
  function noteIndex(){
    return chapters.flatMap(c=>noteItems(c).filter(x=>notes.has(x.id)).map(x=>({
      id:x.id,type:'notes',label:chapterName(c),title:noteTitle(x),body:notes.get(x.id)
    })));
  }
  function highlighted(value,words,limit){
    const text=value.normalize('NFKC'), lower=text.toLowerCase();
    const positions=words.map(w=>lower.indexOf(w)).filter(i=>i>=0);
    const start=positions.length&&text.length>limit?Math.max(0,Math.min(...positions)-16):0;
    const end=Math.min(start+limit,text.length);
    let out=start?'…':'';
    for(let i=start;i<end;){
      const w=words.find(x=>lower.startsWith(x,i));
      if(w){
        out+='<mark>'+esc(text.slice(i,i+w.length))+'</mark>';
        i+=w.length;
      }else out+=esc(text[i++]);
    }
    return out+(end<text.length?'…':'');
  }
  function selectedType(){
    return kind==='paper'&&papers.find(c=>c.paperType.label===term.trim())?.paperType;
  }
  function results(){
    const query=foldText(term).trim();
    const words=[...new Set(query.split(/\s+/).filter(Boolean))];
    const box=$('searchList');
    if(!words.length&&kind==='all'){
      matches=[];
      box.innerHTML=`<div class="suggest"><b>试试这些关键词</b>
        <div>${['写时复制','TrueTime','信用','RPC','KV Cache','带宽','10-k02'].map(w=>
          `<button data-term="${w}">${w}</button>`).join('')}</div>
        <p>用空格组合关键词，或输入知识点、题目编号。要搜索个人笔记，请选「笔记」。</p></div>`;
      return;
    }
    searchData??=buildIndex();
    const category=selectedType();
    const docs=kind==='notes'?noteIndex():searchData;
    matches=[];
    for(const x of docs){
      if(kind!=='all'&&kind!==x.type) continue;
      if(category&&chaptersById.get(x.id).paperType.code!==category.code) continue;
      const title=foldText(x.title), label=foldText(x.label), body=foldText(x.body), id=foldText(x.id);
      if(!words.every(w=>[title,body,id,label].some(v=>v.includes(w)))) continue;
      let rank=x.type==='gloss'&&title===query?100:0;
      for(const w of words){
        rank+=w===id?100:w===title?80:title.includes(w)?40:body.includes(w)?12:label.includes(w)?5:1;
      }
      matches.push({...x,rank});
    }
    matches.sort((a,b)=>b.rank-a.rank);
    const hint=category?`<p class="typeNote">${esc(category.focus)}</p>`:'';
    const rows=matches.slice(0,maxResults).map((x,i)=>{
      if(x.type==='gloss') return `<details class="termEntry"><summary data-hit="${i}"><span>${highlighted(x.title,words,80)}</span>${icon('down')}</summary><p>${highlighted(x.body,words,500)}</p></details>`;
      const preview=words.some(w=>foldText(x.body).includes(w))||x.type==='notes';
      return `<button class="hit" data-hit="${i}">
        <small>${esc(searchKinds[x.type])}　${esc(x.label)}${x.type==='topic'?' · '+x.id:''}</small>
        <strong>${highlighted(x.title,words,115)}${x.type==='paper'?difficultyTag(chaptersById.get(x.id)):''}${noteDot(x.id)}${x.type==='quiz'?savedIcon(x.id):''}</strong>
        ${preview?`<span>${highlighted(x.body,words,82)}</span>`:''}</button>`;
    }).join('');
    box.innerHTML=`<div role="status" class="resultTotal">${matches.length?'找到 '+matches.length+' 条':'没有匹配的内容，试试更短的词或切换分类。'}</div>
      ${hint}${rows}${matches.length>maxResults?'<button class="studySoft" data-show-more>显示更多</button>':''}`;
  }
  function refresh(){
    maxResults=40;
    for(const el of all('[data-kind-search]',panel)) el.setAttribute('aria-pressed',String(el.dataset.kindSearch===kind));
    $('searchCategory').value=kind;
    optionsBox.scrollTop=0;
    results();
  }
  function search(){
    dialog('studyPanel searchPanel','搜索全课',`<div class="searchBox">
      <label>${icon('search')}<input type="search" autocomplete="off" spellcheck="false" id="searchTerms" maxlength="90" aria-label="搜索全课" placeholder="术语、论文名或题号"></label>
      <select id="searchCategory" aria-label="搜索分类">${Object.entries(searchKinds).map(([k,label])=>`<option value="${k}">${label}</option>`).join('')}</select>
      <div class="studyTabs">${Object.entries(searchKinds).map(([k,label])=>
        `<button data-kind-search="${k}">${label}</button>`).join('')}</div></div><div id="searchList"></div>`);
    const input=$('searchTerms');
    $('searchCategory').onchange=e=>{kind=e.target.value; refresh();};
    input.value=term;
    input.oninput=()=>{ term=input.value; refresh(); };
    input.onkeydown=e=>{
      if(e.isComposing) return;
      if(e.key==='Enter'&&matches.length){ e.preventDefault(); openHit(matches[0]); }
      if(e.key==='ArrowDown'&&matches.length){ e.preventDefault(); panel.querySelector('[data-hit]').focus(); }
    };
    $('searchList').onkeydown=e=>{
      if(!['ArrowDown','ArrowUp'].includes(e.key)||!e.target.hasAttribute('data-hit')) return;
      e.preventDefault();
      const i=Number(e.target.dataset.hit)+(e.key==='ArrowDown'?1:-1);
      if(i<0) input.focus();
      else panel.querySelector(`[data-hit="${i}"]`)?.focus();
    };
    refresh();
    if(!compact.matches||(kind!=='gloss'&&!selectedType())){input.focus(); input.select();}
  }
  function openHit(x){
    if(x.type==='gloss'){
      const el=panel.querySelector('[data-hit="'+matches.indexOf(x)+'"]');
      if(el){ el.parentElement.open=true; el.focus(); }
      return;
    }
    if(x.type==='primer'){
      locate(x.chapter);
      jump(x.id);
      return;
    }
    if(x.type==='compare'){
      const g=contrasts.find(g=>g.id===x.id), id=g.items[0][0];
      locate(id);
      $(id+'-vs-'+g.id).open=true;
      return;
    }
    if(x.type==='notes'){ goToItem(x.id); toggleNote(x.id,true); return; }
    if(x.type==='quiz'){ locate(x.id,true); return; }
    locate(x.id);
    const words=foldText(term).trim().split(/\s+/).filter(Boolean);
    if(x.type==='paper'&&words.some(w=>foldText(plain(chaptersById.get(x.id).intro)).includes(w))
      &&!words.every(w=>foldText(x.title).includes(w))) jump(x.id+'-recap');
    if(x.type==='topic'){
      const t=topicById.get(x.id), c=chaptersById.get(owner.get(x.id));
      const v=visuals[x.id];
      if(v&&words.length&&words.every(w=>foldText(visualText(x.id)).includes(w))&&
        !words.every(w=>foldText(x.title+' '+(t?.story?.paragraphs||c?.evidence?.paragraphs||[]).join(' ')).includes(w))){
        jump(x.id+'-visual');
        return;
      }
      if(!t?.lesson||!words.length) return;
      const hasMatch=s=>words.some(w=>foldText(s).includes(w));
      if(hasMatch(t.story.title+' '+t.story.paragraphs.map(unmarked).join(' '))) return;
      if(hasMatch(t.label)) {jump(x.id+'-case');return;}
      const block=t.blocks.findIndex(([,html])=>hasMatch(plain(html)));
      if(block>=0) jump(x.id+'-'+block);
      else if(c.diagrams.events.some(e=>e.key===t.id&&hasMatch(e.action+' '+e.detail))){
        traceTopic(t.id,c.diagrams.events.findIndex(e=>e.key===t.id&&hasMatch(e.action+' '+e.detail)));
      }
    }
  }
  // Return to the exact comparison or review row after following a source link.
  function locate(id,question=false){
    const top=optionsBox.scrollTop;
    const openDetails=all('details',optionsBox).map(e=>e.open);
    const tab=panel.querySelector('[data-report-kind][aria-pressed=true]')?.dataset.reportKind;
    const query=term, category=kind, shown=maxResults;
    let title, restore;
    if(panel.classList.contains('reportPanel')){
      title='返回答卷复盘'; restore=()=>examRoom.review(tab);
    }else if(panel.classList.contains('searchPanel')){
      title='返回搜索结果';
      restore=()=>{ term=query; kind=category; search(); maxResults=shown; results(); };
    }
    if(question) goToItem(id);
    else visit(id);
    $('studyReturn')?.remove();
    if(!restore||!$(id)) return;
    const link=document.createElement('button');
    link.id='studyReturn';
    link.innerHTML=icon('left')+title;
    link.onclick=()=>{
      restore();
      all('details',optionsBox).forEach((el,i)=>el.open=!!openDetails[i]);
      optionsBox.scrollTop=top;
    };
    paper.prepend(link);
    jump(id);
  }

  function oldLink(key){
    if(state.drill) returnReading();
    let c=scope().find(c=>c.file)||papers[0];
    if(!state.ids.includes(c.id)) visit(c.id);
    if(key==='recap') return jump(c.id+'-finish');
    const item=$(c.id).closest('article').querySelector('.inlineCompare');
    if(item) jump(item.id);
  }
  const handles=k=>['recap','compare','exam','mistakes','search','glossary','backup'].includes(k);
  function open(key,chapter=''){
    if(key==='backup') progressFile.open();
    else if(key==='glossary'){
      kind='gloss'; term=chapter; search();
      if(term&&matches.length) openHit(matches[0]);
    }
    else if(key==='paperType'){
      kind='paper';term=chapter;search();
    }
    else if(key==='search'){
      if(kind==='gloss'||selectedType()){ kind='all'; term=''; }
      search();
    }
    else if(key==='recap'||key==='compare'){oldLink(key);}else if(key==='exam') examRoom.home();
    else if(key==='mistakes') examRoom.mistakes();
  }
  launcher.addEventListener('click',e=>{
    const button=e.target.closest('[data-study]');
    if(button) open(button.dataset.study);
  });
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled) return;
    const d=b.dataset;
    if(d.term){ $('searchTerms').value=term=d.term; refresh(); $('searchTerms').focus(); }
    else if(d.kindSearch){ kind=d.kindSearch; refresh(); }
    else if(d.hit!==undefined) openHit(matches[+d.hit]);
    else if('showMore' in d){ maxResults+=40; results(); }
    else if(d.locate) locate(d.locate,byId.has(d.locate));
  });
  const mac=/Mac|iPhone|iPad/.test(navigator.platform);
  if(mac) launcher.querySelector('kbd').textContent='⌘ K';
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.key.toLowerCase()!=='k'||e.isComposing) return;
    if(panel.open&&!panel.classList.contains('searchPanel')) return;
    e.preventDefault(); search();
  });
  return {open,handles,supplement,primer,annotate,unmarked,lessonList,hideGloss};
})();
