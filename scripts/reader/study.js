// Course-wide navigation only uses the content bundled with this page.
const studyDesk=(()=>{
  const contrasts=JSON.parse($('contrasts').textContent);
  const papers=chapters.filter(c=>c.file);
  const chaptersById=new Map(chapters.map(c=>[c.id,c]));
  const topicById=new Map(chapters.flatMap(c=>c.topics.map(t=>[t.id,t])));
  const related=id=>contrasts.filter(g=>g.items.some(([key])=>owner.get(key)===id));
  const compareButton=id=>related(id).length?
    `<button data-cross="${id}">${icon('compare')}跨篇辨析</button>`:'';
  const number=n=>String(n).padStart(2,'0');
  const launcher=$('studyBar');
  const optionsBox=$('options');
  const searchKinds={all:'全部',paper:'论文',topic:'知识点',quiz:'习题',compare:'辨析',primer:'讲解',gloss:'术语',notes:'笔记'};
  let searchData, matches=[], term='', kind='all', maxResults=40;
  let group='all', compareAt=0;
  const foldText=s=>s.normalize('NFKC').toLowerCase();
  function plain(html){
    const node=document.createElement('template');
    node.innerHTML=html||'';
    return node.content.textContent.replace(/\s+/g,' ').trim();
  }
  // The two supplemental lessons share their source with classroom answer notes.
  function supplement(t){
    if(owner.get(t.id)!=='more') return '';
    const text=topicById.get(t.id).questions.find(q=>q.source==='class')?.analysis||'';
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
  function primer(c){
    const p=c.primer;
    function paragraphs(rows){
      const seen=new Set();
      function annotated(text){
        return esc(text).replace(vocab,word=>{
          if(seen.has(word)) return word;
          seen.add(word);
          return `<button data-gloss="${esc(word)}">${esc(word)}</button>`;
        });
      }
      return rows.map(([title,body])=>`<p><strong>${esc(title)}</strong>　${annotated(body)}</p>`).join('');
    }
    const refs=p.related.filter(id=>c.topics.some(t=>t.questions.some(q=>q.id===id)));
    return `<section class="primer">
      <div class="primerBar"><small>补充讲解</small>
        <button data-peer="${c.id}">练本篇补充题 ${icon('arrow')}</button></div>
      <details id="${c.id}-intro"><summary>${icon('book')}从例子开始 · ${esc(p.title)}${icon('down')}</summary>
        <div class="copy"><p class="primerPath">${esc(p.path)}</p>${paragraphs(p.tutorial)}</div>
      </details>
      <details id="${c.id}-points"><summary>${icon('bulb')}概念与易混点 · ${esc(p.ask)}${icon('down')}</summary>
        <div class="copy"><p>${esc(p.lead)}</p>${paragraphs(p.points)}
        <details class="selfCheck"><summary>自测 · ${esc(p.check[0])}${icon('down')}</summary><p>${esc(p.check[1])}</p></details>
        <p>${esc(p.overview)} <span data-page="${p.page}">〔原文第 ${p.page} 页〕</span></p>
        ${refs.length?`<div class="studyRow">对照练习 ${refs.map(id=>`<button data-jump="${id}" title="${esc(byId.get(id).name)}">${byId.get(id).num}</button>`).join('')}</div>`:''}
        </div>
      </details>
    </section>`;
  }
  function buildIndex(){
    const entries=Object.entries(glossary).map(([title,body],i)=>({
      id:'term-'+i,type:'gloss',label:'基础术语',title,body
    }));
    for(const c of chapters){
      const label=chapterName(c);
      if(c.file) entries.push({id:c.id,type:'paper',label:c.group,title:label,
        body:[c.title,c.recall,c.caseTitle,c.case,plain(c.intro),plain(c.citation)].join(' ')});
      if(c.primer){
        const p=c.primer;
        entries.push({id:c.id+'-intro',chapter:c.id,type:'primer',label,title:p.title,
          body:[p.path,...p.tutorial.flat()].join(' ')},
          {id:c.id+'-points',chapter:c.id,type:'primer',label,title:p.ask,
          body:[p.lead,p.overview,...p.points.flat(),p.check[0]].join(' ')});
      }
      for(const t of c.topics){
        const details=t.blocks.map(([,html])=>plain(html));
        const events=c.diagrams?.events.filter(e=>e.key===t.id).map(e=>e.action+' '+e.detail)||[];
        entries.push({id:t.id,type:'topic',label,title:t.label||t.name,
          body:[t.name,plain(t.lesson||supplement(t)),t.keypoint,t.figure,...details,...events].filter(Boolean).join(' ')});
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
  function results(){
    const words=[...new Set(foldText(term).trim().split(/\s+/).filter(Boolean))];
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
    const docs=kind==='notes'?noteIndex():searchData;
    matches=[];
    for(const x of docs){
      if(kind!=='all'&&kind!==x.type) continue;
      const title=foldText(x.title), label=foldText(x.label), body=foldText(x.body), id=foldText(x.id);
      if(!words.every(w=>[title,body,id,label].some(v=>v.includes(w)))) continue;
      let rank=0;
      for(const w of words){
        rank+=w===id?100:w===title?80:title.includes(w)?40:body.includes(w)?12:label.includes(w)?5:1;
      }
      matches.push({...x,rank});
    }
    matches.sort((a,b)=>b.rank-a.rank);
    const rows=matches.slice(0,maxResults).map((x,i)=>{
      if(x.type==='gloss') return `<details class="termEntry"><summary data-hit="${i}">${highlighted(x.title,words,80)}${icon('down')}</summary><p>${highlighted(x.body,words,500)}</p></details>`;
      const preview=words.some(w=>foldText(x.body).includes(w))||x.type==='notes';
      return `<button class="hit" data-hit="${i}">
        <small>${esc(searchKinds[x.type])}　${esc(x.label)}${x.type==='topic'?' · '+x.id:''}</small>
        <strong>${highlighted(x.title,words,115)}${noteDot(x.id)}${x.type==='quiz'?savedIcon(x.id):''}</strong>
        ${preview?`<span>${highlighted(x.body,words,82)}</span>`:''}</button>`;
    }).join('');
    box.innerHTML=`<div role="status" class="resultTotal">${matches.length?'找到 '+matches.length+' 条':'没有匹配的内容，试试更短的词或切换分类。'}</div>
      ${rows}${matches.length>maxResults?'<button class="studySoft" data-show-more>显示更多</button>':''}`;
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
    if(!compact.matches||kind!=='gloss'){input.focus(); input.select();}
  }
  function openHit(x){
    if(x.type==='gloss'){
      const el=panel.querySelector('[data-hit="'+matches.indexOf(x)+'"]');
      if(el){ el.parentElement.open=true; el.focus(); }
      return;
    }
    if(x.type==='primer'){
      locate(x.chapter);
      const link=$('studyReturn');
      if(link) $(x.id).before(link);
      jump(x.id);
      if(link) link.scrollIntoView({block:'start'});
      return;
    }
    if(x.type==='compare') return compare(contrasts.findIndex(g=>g.id===x.id));
    if(x.type==='notes'){ goToItem(x.id); toggleNote(x.id,true); return; }
    if(x.type==='quiz'){ locate(x.id,true); return; }
    locate(x.id);
    const words=foldText(term).trim().split(/\s+/).filter(Boolean);
    if(x.type==='paper'&&words.some(w=>foldText(plain(chaptersById.get(x.id).intro)).includes(w))
      &&!words.every(w=>foldText(x.title).includes(w))) jump(x.id+'-recap');
    if(x.type==='topic'){
      const t=topicById.get(x.id), c=chaptersById.get(owner.get(x.id));
      if(!t.lesson||!words.length) return;
      const hasMatch=s=>words.some(w=>foldText(s).includes(w));
      if(hasMatch(t.label+' '+plain(t.lesson))) return;
      const block=t.blocks.findIndex(([,html])=>hasMatch(plain(html)));
      if(block>=0) jump(x.id+'-'+block);
      else if(c.diagrams.events.some(e=>e.key===t.id&&hasMatch(e.action+' '+e.detail))){
        const box=paper.querySelector(`.walk[data-id="${c.id}"]`);
        box.dataset.at=c.diagrams.events.findIndex(e=>e.key===t.id&&hasMatch(e.action+' '+e.detail));
        traceTopic(t.id);
      }
    }
  }
  // Return to the exact comparison or review row after following a source link.
  function locate(id,question=false){
    const top=optionsBox.scrollTop;
    const openDetails=all('details',optionsBox).map(e=>e.open);
    const tab=panel.querySelector('[data-report-kind][aria-pressed=true]')?.dataset.reportKind;
    const index=compareAt, savedGroup=group, query=term, category=kind, shown=maxResults;
    let title, restore;
    if(panel.classList.contains('reportPanel')){
      title='返回答卷复盘'; restore=()=>examRoom.review(tab);
    }else if(panel.classList.contains('comparePanel')){
      title='返回跨篇辨析'; restore=()=>compare(index);
    }else if(panel.classList.contains('recapPanel')){
      title='返回考前速记'; restore=()=>{ group=savedGroup; recap(); };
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
    $(id).prepend(link);
    jump(id);
  }

  function recap(){
    const groups=Array.from(new Set(papers.map(c=>c.group)));
    const list=papers.filter(c=>group==='all'||c.group===group);
    dialog('studyPanel recapPanel','考前速记',`<div class="studyRow recapTools">
      <select id="recapGroup" aria-label="速记专题"><option value="all">全部 ${papers.length} 篇</option>
      ${groups.map(g=>`<option ${g===group?'selected':''}>${esc(g)}</option>`).join('')}</select>
      <button class="studySoft" data-flip-all>展开全部</button></div>
      <p class="studyHint">看题先回忆，再展开速记。可跳到原文讲解或进入逐步复述。</p>
      ${list.map(c=>`<details class="flash" data-chapter="${c.id}">
        <summary><span><b>${esc(chapterName(c))}</b>${esc(c.recall)}</span>${icon('down')}</summary>
        <div class="copy">${c.intro}</div>
        <div class="studyRow"><button data-locate="${c.id}">阅读讲解 ${icon('arrow')}</button>
        <button data-oral="${c.id}">${icon('bulb')}闭卷复述</button>
        ${related(c.id).length?`<button data-contrast="${c.id}">${icon('compare')}易混辨析</button>`:''}</div>
        </details>`).join('')}`);
    $('recapGroup').onchange=e=>{ group=e.target.value; recap(); $('recapGroup').focus(); };
    linkPages(panel);
    for(const el of all('.flash',panel)){
      el.ontoggle=()=>{
        if(panel.querySelector('[data-flip-all]')) panel.querySelector('[data-flip-all]').textContent=
          panel.querySelector('.flash:not([open])')?'展开全部':'收起全部';
      };
    }
  }
  function compare(index=0){
    compareAt=index;
    const g=contrasts[index];
    const rows=g.items.map(([id,name,signal,boundary])=>{
      const c=chaptersById.get(owner.get(id)), t=topicById.get(id);
      return `<section class="distinction" data-chapter="${c.id}">
        <div><b>${esc(name)}</b><span>${esc(signal)}</span></div>
        <p>${esc(boundary)}</p>
        <details><summary>${esc(chapterName(c))} · 查看依据 ${icon('down')}</summary>
          <div class="copy">${t.lesson||supplement(t)}</div>
          <button data-locate="${id}">回到${c.file?'原理与练习':'课堂题'} ${icon('arrow')}</button>
        </details></section>`;
    }).join('');
    dialog('studyPanel comparePanel','跨篇辨析',`<div class="studyRow contrastHead">
      <select id="contrastSelect" aria-label="切换辨析组">${contrasts.map((x,i)=>
        `<option value="${i}" ${i===index?'selected':''}>${number(i+1)}　${esc(x.title)}</option>`).join('')}</select>
      <button class="studySoft" data-cover aria-pressed="false">遮住对照</button></div>
      <div class="compareAsk"><small>情境辨析　${number(index+1)} / ${number(contrasts.length)}</small><h3>${esc(g.title)}</h3><p>${esc(g.ask)}</p></div>
      <div id="compareRows">${rows}</div>
      <details class="compareCheck"><summary>核对这道情境题 ${icon('down')}</summary><p>${esc(g.answer)}</p></details>
      <div class="studyRow contrastFoot">
        <button data-pair="${index-1}" ${index?'':'disabled'}>${icon('left')} 上一组</button>
        <button class="studySoft" data-pair-quiz>本组自测</button>
        <button data-pair="${index+1}" ${index+1===contrasts.length?'disabled':''}>下一组 ${icon('arrow')}</button>
      </div>`);
    $('contrastSelect').onchange=e=>{ compare(Number(e.target.value)); $('contrastSelect').focus(); };
    linkPages(panel);
  }
  const handles=k=>['recap','compare','exam','mistakes','search','glossary','backup'].includes(k);
  function open(key,chapter=''){
    if(key==='backup') progressFile.open();
    else if(key==='glossary'){
      kind='gloss'; term=chapter; search();
      if(term&&matches.length) openHit(matches[0]);
    }
    else if(key==='search'){
      if(kind==='gloss'){ kind='all'; term=''; }
      search();
    }
    else if(key==='recap') recap();
    else if(key==='compare'){
      const g=chapter&&related(chapter)[0];
      if(contrasts.length) compare(g?contrasts.indexOf(g):compareAt);
    }else if(key==='exam') examRoom.home();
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
    else if(d.oral) recite(d.oral);
    else if(d.contrast) open('compare',d.contrast);
    else if('flipAll' in d){
      const shouldOpen=!!panel.querySelector('.flash:not([open])');
      for(const f of all('.flash',panel)) f.open=shouldOpen;
    }else if('cover' in d){
      const hidden=$('compareRows').hidden=!$('compareRows').hidden;
      b.textContent=hidden?'显示对照':'遮住对照';
      b.setAttribute('aria-pressed',String(hidden));
      if(hidden) panel.querySelector('.compareCheck').open=false;
    }else if(d.pair!==undefined) compare(Number(d.pair));
    else if('pairQuiz' in d){
      const ids=contrasts[compareAt].items.map(([id])=>id);
      const qs=ids.flatMap(id=>topicById.get(id).questions).filter(q=>q.choices&&q.source!=='peer');
      examRoom.fromGroup(qs,'辨析练习');
    }
  });
  if(!contrasts.length) launcher.querySelector('[data-study=compare]').hidden=true;
  const mac=/Mac|iPhone|iPad/.test(navigator.platform);
  if(mac) launcher.querySelector('kbd').textContent='⌘ K';
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.key.toLowerCase()!=='k'||e.isComposing) return;
    if(panel.open&&!panel.classList.contains('searchPanel')) return;
    e.preventDefault(); search();
  });
  return {open,handles,compareButton,supplement,primer};
})();
