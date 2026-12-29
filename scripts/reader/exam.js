// Drafts are isolated. Only grading a current question can mark it as mastered.
const examRoom=(()=>{
  const graded=bank.filter(q=>q.choices);
  const rpcQ=byId.get('rpc-q01');
  const chapterOf=q=>chapters.find(c=>c.id===owner.get(q.id));
  const topicOf=q=>chapterOf(q).topics.find(t=>t.questions.some(x=>x.id===q.id));
  const oldHistoryKey=storeKey+'.attempt.';
  const archiveKey=version=>oldHistoryKey+(version===1?'':'v'+version+'.');
  // Each question keeps its own attempt key until its choices change.
  const historyFor=id=>archiveKey((archiveVersions.find(v=>revisedAt(v,id))||0)+1)+id;
  function previousAttempt(id,version){
    const a=revisedAt(version,id)&&readLocal(archiveKey(version)+id);
    if(a&&isChoice(id,a.pick)&&Number.isSafeInteger(a.errors)&&a.errors>=0) return a;
  }
  function oldVersion(sheet,id){
    const version=sheet.revision??1;
    return archiveVersions.includes(version)&&revisedAt(version,id)?version:0;
  }
  function sheetQuestion(sheet,id){
    const q=byId.get(id);
    const version=oldVersion(sheet,id);
    if(!version) return q;
    const old=archives[version][id];
    return {...q,...old,analysis:'<p>'+esc(old.explanation)+'</p>'};
  }
  const sheetKey=storeKey+'.sheet.v1', reportKey=storeKey+'.report.v1';
  const attempts=new Map();
  const isChoice=(id,value)=>typeof value==='string'&&!!byId.get(id)?.choices?.[value]&&/^[A-D]$/.test(value);
  function readLocal(key){
    try { return JSON.parse(localStorage.getItem(key)||'null'); }
    catch { return null; }
  }
  function writeLocal(key,value){
    try {
      if(value===null) localStorage.removeItem(key);
      else localStorage.setItem(key,JSON.stringify(value));
      return true;
    }catch{
      storageWarning();
      return false;
    }
  }
  function readAttempt(id){
    const a=readLocal(historyFor(id));
    if(a&&isChoice(id,a.pick)&&Number.isSafeInteger(a.errors)&&a.errors>=0) attempts.set(id,a);
    else attempts.delete(id);
  }
  for(const q of graded) readAttempt(q.id);
  function outcome(q){
    if(!q.choices) return 'manual';
    const a=attempts.get(q.id);
    return !a?'unseen':a.pick===q.correct?'right':'wrong';
  }
  const wrong=()=>graded.filter(q=>outcome(q)==='wrong');
  const untried=()=>graded.filter(q=>outcome(q)==='unseen');
  function updateTotal(){
    const n=wrong().length;
    $('mistakeCount').textContent=n||'';
    $('mistakeCount').parentElement.setAttribute('aria-label',`我的复习，${n} 题待订正`);
  }
  updateTotal();
  function record(entries){
    let marksChanged=false;
    for(const [id,pick] of entries){
      if(!isChoice(id,pick)) continue;
      const prior=attempts.get(id);
      const correct=byId.get(id).correct===pick;
      const entry={pick,errors:(prior?.errors||0)+Number(!correct)};
      // Keep the first success even after a later mistake or manual uncheck.
      if(correct||prior?.everCorrect) entry.everCorrect=true;
      if(correct&&!prior?.everCorrect&&!state.marks[id]){
        state.marks[id]=true;
        marksChanged=true;
      }
      attempts.set(id,entry);
      writeLocal(historyFor(id),entry);
    }
    if(marksChanged) save();
    updateTotal();
  }
  window.addEventListener('storage',e=>{
    if(e.key?.startsWith(oldHistoryKey)){
      const id=e.key.slice(oldHistoryKey.length).split('.').pop();
      if(!byId.has(id)) return;
      readAttempt(id);
      updateTotal();
      updateProgress();
    }
  });
  const fmt=i=>String(i).padStart(2,'0');
  const visibleChoices=()=>visible.flatMap(questions).filter(q=>q.choices);
  const bookmarked=()=>graded.filter(q=>favorites.has(q.id));
  function shuffled(items){
    const result=items.slice();
    for(let i=result.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  // Filter first, so a single-source test can still use every variant in that bank.
  const poolNames=Object.fromEntries(['mock','basic','applied','class'].map(k=>[k,sources[k]]));
  const poolKey=storeKey+'.examSources.v1';
  const poolKeys=Object.keys(poolNames).filter(k=>graded.some(q=>questionPool(q)===k));
  const savedPools=readLocal(poolKey);
  let selectedPools=Array.isArray(savedPools)?poolKeys.filter(k=>savedPools.includes(k)):[];
  if(!selectedPools.length) selectedPools=poolKeys.filter(k=>k!=='class');
  function families(rows){
    const byGroup=new Map();
    for(const q of rows){
      const key=q.examGroup||q.id;
      if(!byGroup.has(key)) byGroup.set(key,[]);
      byGroup.get(key).push(q);
    }
    return [...byGroup.values()];
  }
  const eligible=()=>graded.filter(q=>selectedPools.includes(questionPool(q)));
  function poolControls(){
    return `<fieldset class="examPools">
      <legend>题库来源 <small>仅筛选模拟卷和随机卷的单选题</small></legend>
      <div class="poolOptions">${poolKeys.map(key=>`<label>
        <input type="checkbox" name="examSource" value="${key}" ${selectedPools.includes(key)?'checked':''}>
        ${poolNames[key]} <small>${graded.filter(q=>questionPool(q)===key).length}</small></label>`).join('')}</div>
      <div id="poolSummary" role="status"></div>
      <button class="studyLink" data-start="short" hidden></button>
    </fieldset>`;
  }
  function updatePools(){
    const rows=eligible(), n=families(rows).length;
    const full=panel.querySelector('[data-start=full]');
    if(full) full.disabled=n<22;
    panel.querySelector('[data-start=quick]').disabled=n<10;
    const short=panel.querySelector('[data-start=short]');
    short.hidden=!n||n>=10;
    short.textContent='练所选 '+n+' 题 →';
    $('poolSummary').textContent=!n?'请至少选择一个题库。':
      `已选 ${rows.length} 题 · 去重后 ${n} 题`+
      (n<10?'，不足 10 题，请加选题库或直接练习。':n<22?'，不足 22 题，可练随机 10 题。':(selectedPools.includes('class')?' · 每卷轮换 1 道课堂题':' · 同卷同考法只出一次'));
  }
  // Classroom examples share one rotating slot, regardless of their topic group.
  const rotationKey=storeKey+'.rotation.v1';
  const family=q=>q.examGroup||q.id;
  function sample(count){
    const rows=eligible(), previous=readLocal(rotationKey);
    const recent=new Set(Array.isArray(previous?.groups)?previous.groups:[]);
    const examples=rows.filter(q=>q.source==='class');
    const regular=rows.filter(q=>q.source!=='class');
    if(!regular.length) return shuffled(examples).slice(0,count);
    const list=[];
    if(examples.length){
      const rotation=Array.isArray(previous?.classes)?previous.classes:[];
      const pool=examples.filter(q=>!rotation.includes(q.id));
      const cycle=pool.length?pool:examples.filter(q=>q.id!==rotation.at(-1));
      const candidates=cycle.filter(q=>!recent.has(family(q)));
      list.push(shuffled(candidates.length?candidates:cycle)[0]);
    }
    const banned=new Set(list.map(family));
    const slots=families(regular.filter(q=>!banned.has(family(q))));
    const buckets=shuffled(groups).map(group=>shuffled(slots.filter(
      variants=>chapterOf(variants[0]).group===group)));
    const remaining=new Set(selectedPools.filter(key=>key!=='class'));
    const fresh=q=>outcome(q)==='unseen';
    const missing=q=>remaining.has(questionPool(q));
    const novel=q=>!recent.has(family(q));
    while(list.length<count&&buckets.some(b=>b.length)){
      for(const bucket of buckets){
        if(!bucket.length||list.length===count) continue;
        const tests=[q=>missing(q)&&novel(q)&&fresh(q),q=>missing(q)&&novel(q),missing,
          q=>novel(q)&&fresh(q),novel,fresh,()=>true];
        for(const accepts of tests){
          const i=bucket.findIndex(variants=>variants.some(accepts));
          if(i<0) continue;
          const [variants]=bucket.splice(i,1);
          const q=shuffled(variants.filter(accepts))[0];
          remaining.delete(questionPool(q));
          list.push(q);
          break;
        }
      }
    }
    return shuffled(list);
  }
  function rememberDraw(items){
    const previous=readLocal(rotationKey);
    const ids=items.filter(q=>q.source==='class').map(q=>q.id);
    const used=Array.isArray(previous?.classes)?previous.classes:[];
    const classes=ids.length?[...(used.length>=4?[]:used),...ids]:used;
    writeLocal(rotationKey,{classes,groups:items.filter(q=>q.choices).map(family)});
  }
  function readSheet(key){
    const sheet=readLocal(key);
    if(!sheet || !Array.isArray(sheet.ids) || !sheet.ids.length || typeof sheet.title!=='string' ||
      new Set(sheet.ids).size!==sheet.ids.length || !sheet.ids.every(id=>byId.get(id)?.choices||id===rpcQ?.id||retiredPeer(id))) return null;
    if(!Number.isInteger(sheet.index)||sheet.index<0||sheet.index>=sheet.ids.length) sheet.index=0;
    if(Array.isArray(sheet.tail)&&Number.isInteger(sheet.batchSize)&&sheet.batchSize>0) sheet.tail=[...new Set(sheet.tail)].filter(id=>byId.get(id)?.choices&&!sheet.ids.includes(id));
    else sheet.tail=[];
    const before=sheet.ids;
    sheet.ids=before.filter(id=>!retiredPeer(id));
    if(!sheet.ids.length) return null;
    if(sheet.ids.length!==before.length){
      sheet.omitted=before.length-sheet.ids.length;
      sheet.index=Math.min(sheet.ids.length-1,before.slice(0,sheet.index).filter(id=>byId.has(id)).length);
    }
    sheet.picks=Object.fromEntries(sheet.ids.filter(id=>isChoice(id,sheet.picks?.[id])).map(id=>[id,sheet.picks[id]]));
    sheet.flags=Array.isArray(sheet.flags)?sheet.flags.filter(id=>sheet.ids.includes(id)):[];
    sheet.text=typeof sheet.text==='string'?sheet.text:'';
    sheet.ink=Array.isArray(sheet.ink)?sheet.ink.filter(s=>Array.isArray(s)&&[0,1,2].includes(s[0])&&
      typeof s[1]==='string'&&/^[0-9, ]+$/.test(s[1])):[];
    sheet.steps=Array.isArray(sheet.steps)?[...new Set(sheet.steps.filter(i=>Number.isInteger(i)&&i>=0&&i<10))]:[];
    return sheet;
  }
  let draft=readSheet(sheetKey), report=readSheet(reportKey), pending=null, pen=0, failedSave=false;
  const done=(s,id)=>id===rpcQ?.id?!!(s.onPaper||s.text.trim()||s.ink.length):!!s.picks[id];
  const answered=s=>s.ids.filter(id=>done(s,id)).length;
  const response=(s,id)=>!s.picks[id]?'blank':s.picks[id]===byId.get(id).correct?'correct':'incorrect';
  function persist(){
    failedSave=!writeLocal(sheetKey,draft);
    if($('draftStatus')) $('draftStatus').textContent=failedSave?'未能保存，请勿刷新':'本机续答';
  }
  function show(title,html,extra=''){
    dialog('studyPanel examPanel '+extra,title,html);
  }
  function entry(type,title,hint,n,ico){
    return `<button class="examEntry" data-start="${type}" ${n?'':'disabled'}>
      ${icon(ico)}<span><strong>${esc(title)}</strong><small>${esc(hint)}</small></span>${icon('arrow')}</button>`;
  }
  function home(){
    pending=null;
    const list=visibleChoices(), fav=bookmarked(), mistakes=wrong();
    show('组卷与自测',`${draft?`<div class="resumeBox"><div><strong>${esc(draft.title)}</strong>
      <small>已作答 ${answered(draft)} / ${draft.ids.length} · ${draft.omitted?'已跳过 '+Number(draft.omitted)+' 道下架题':'保留了原题序和标记'}</small></div>
      <button class="studyPrimary" data-test="resume">继续作答 ${icon('arrow')}</button></div>`:''}
      ${report?`<button class="lastReport" data-test="report">${icon('file')} 查看上次结果 · ${esc(report.title)} ${icon('arrow')}</button>`:''}
      ${poolControls()}
      ${rpcQ?`<button class="fullExam" data-start="full"><span class="examLabel">${icon('exam')} 期末模拟卷</span>
        <strong>22 道单选 <em>＋</em> RPC 画图简答</strong><span>跨专题抽题，优先练未核对题。固定简答按十步自核。</span>
        <b>开始模拟 ${icon('arrow')}</b></button>`:''}
      <div class="examMenu">
      ${entry('quick','随机 10 题','从上方勾选的题库抽取',1,'flash')}
      ${rpcQ?entry('peer','同学精选卷 · 44 题','从 88 道精选补充题中每篇随机抽 2 题',1,'book'):''}
      ${entry('range','当前范围',`沿用当前篇目和筛选 · ${list.length} 道单选`,list.length,'layers')}
      ${entry('wrong','错题重练',`上次答错 · ${mistakes.length} 道单选`,mistakes.length,'repeat')}
      ${entry('saved','收藏重练',`全课收藏 · ${fav.length} 道单选`,fav.length,'bookmark')}
      ${rpcQ?entry('rpc','RPC 十步默画','手绘流程或在纸上作答，按步骤自核',1,'map'):''}
      </div>
      <p class="studyHint">只随机题序，保留原选项。交卷前不显示答案，不带入日常练习的选项。模拟卷用于练习，不预测真题分布。</p>`,'examMenuPanel');
    updatePools();
  }
  function askStart(items,title,extra={}){
    const ids=[...new Set(items.map(q=>q.id))];
    if(!ids.length) return home();
    pending={...extra,revision:currentEdition,ids,title,index:0,picks:{},flags:[],text:'',ink:[],onPaper:false,steps:[]};
    if(!draft) return start();
    show('已有未交卷的练习',`<div class="examConfirm"><h3>${esc(draft.title)} · 已答 ${answered(draft)} / ${draft.ids.length}</h3>
      <p>开始「${esc(title)}」会替换当前草稿。收藏、笔记和已核对的结果都会保留。</p>
      <div class="studyRow"><button class="studySoft" data-test="replace">替换草稿并开始</button>
      <button class="studyPrimary" data-test="resume">继续原卷</button></div></div>`);
  }
  function start(){
    draft=pending; pending=null; pen=0;
    if(draft.random) rememberDraw(draft.ids.map(id=>byId.get(id)));
    persist(); renderItem();
  }
  let batch=null;
  function startBatch(ids,size,title){
    askStart(ids.slice(0,size).map(id=>byId.get(id)),title,{tail:ids.slice(size),batchSize:size});
  }
  function fromGroup(list,title){
    const rows=shuffled(list.filter(q=>q.choices));
    if(rows.length<=22) return askStart(rows,title);
    batch={ids:rows.map(q=>q.id),title};
    show('分批练习',`<form id="batchForm" class="batchSetup">
      <h3>${esc(title)} · 共 ${rows.length} 题</h3>
      <p>每批单独交卷，复盘后可接着练剩余题目。</p>
      <div class="studyRow">${[10,22,rows.length].map(n=>`<button type="button" class="studySoft" data-size="${n}">${n===rows.length?'全部':n+' 题'}</button>`).join('')}</div>
      <label>每批题数 <input id="batchSize" required type="number" inputmode="numeric" min="1" max="${rows.length}" value="10"></label>
      <button class="studyPrimary">开始练习</button></form>`);
    const input=$('batchSize');
    $('batchForm').onsubmit=e=>{
      e.preventDefault();
      if(!input.checkValidity()) return;
      startBatch(batch.ids,input.valueAsNumber,batch.title);
    };
    input.oninput=()=>all('[data-size]',panel).forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.size)===input.valueAsNumber));
    input.oninput();
  }
  const practiceVisible=()=>fromGroup(visibleChoices(),'当前范围自测');
  const rpc=()=>rpcQ&&askStart([rpcQ],'RPC 十步默画');
  function choose(type){
    if(type==='full'||type==='quick'||type==='short'){
      const count=type==='full'?22:type==='quick'?10:families(eligible()).length;
      const items=sample(count);
      if(items.length!==count) return;
      if(type==='full') items.push(rpcQ);
      askStart(items,type==='full'?'期末模拟卷':type==='quick'?'随机练习':'所选题库练习',{random:type!=='short'});
    }
    else if(type==='peer'){
      const pairs=chapters.filter(c=>c.file).flatMap(c=>
        shuffled(families(questions(c).filter(q=>q.source==='peer')))
          .slice(0,2).map(variants=>shuffled(variants)[0]));
      askStart(shuffled(pairs),'同学补充卷');
    }
    else if(type==='range') practiceVisible();
    else if(type==='wrong') fromGroup(wrong(),'错题重练');
    else if(type==='saved') fromGroup(bookmarked(),'收藏重练');
    else if(type==='rpc') rpc();
  }

  const colors=['#254dbe','#ba5217','#202f45'];
  function sheetInk(s){
    return s.ink.map(([color,points])=>`<polyline stroke="${colors[color]}" points="${points}"/>`).join('');
  }
  function board(s,editable){
    return `<svg class="rpcBoard" viewBox="0 0 760 410" role="img"
      aria-label="${editable?'在画板上用手指、笔或鼠标绘制 RPC 调用与返回过程，也可在下方文字作答':'你的 RPC 流程图'}"
      ${editable?'id="rpcPad"':''}>${sheetInk(s)}</svg>`;
  }
  function rpcPrompt(){
    return `<div class="rpcTools">
      <div class="penGroup" aria-label="画笔">${['蓝笔','橙笔','黑笔'].map((name,i)=>`<button class="pen"
        style="--pen:${colors[i]}" data-pen="${i}" aria-pressed="${i===pen}">${name}</button>`).join('')}</div>
      <button data-test="canvas" aria-pressed="false">全屏画板</button>
      <button data-test="undo" ${draft.ink.length?'':'disabled'}>${icon('repeat')}撤销</button>
      </div><div class="padViewport">${board(draft,true)}</div>
      <label class="rpcPrompt">写下每一步的执行方和操作
        <textarea id="rpcText" rows="5" maxlength="6000" placeholder="每行写一步，也可以在纸上完成。">${esc(draft.text)}</textarea>
      </label>
      <label class="paperDone"><input type="checkbox" id="onPaper" ${draft.onPaper?'checked':''}>我已在纸上作答</label>`;
  }
  function enableDrawing(){
    const svg=$('rpcPad');
    let line, pointer=null, last;
    function point(e){
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      return [Math.max(0,Math.min(760,Math.round(p.x))),Math.max(0,Math.min(410,Math.round(p.y)))];
    }
    function finish(e){
      if(pointer!==e.pointerId) return;
      pointer=null;
      draft.ink.push([pen,line.getAttribute('points')]);
      panel.querySelector('[data-test=undo]').disabled=false;
      updateSheet();
    }
    svg.onpointerdown=e=>{
      if(pointer!==null||e.button!==0) return;
      e.preventDefault();
      pointer=e.pointerId; svg.setPointerCapture(pointer);
      last=point(e);
      line=document.createElementNS('http://www.w3.org/2000/svg','polyline');
      line.setAttribute('stroke',colors[pen]);
      line.setAttribute('points',last+' '+last);
      svg.append(line);
    };
    svg.onpointermove=e=>{
      if(pointer!==e.pointerId) return;
      const pos=point(e);
      if(Math.hypot(pos[0]-last[0],pos[1]-last[1])<2) return;
      line.setAttribute('points',line.getAttribute('points')+' '+pos); last=pos;
    };
    svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=finish;
    $('rpcText').oninput=e=>{ draft.text=e.target.value; updateSheet(); };
    $('onPaper').onchange=e=>{ draft.onPaper=e.target.checked; updateSheet(); };
  }
  const pageSize=24;
  function answerGrid(s,page=Math.floor(s.index/pageSize)){
    const pages=Math.ceil(s.ids.length/pageSize), start=page*pageSize;
    const pager=pages>1?`<div class="gridPages">
      <button data-grid-page="${page-1}" ${page?'':'disabled'}>上一页</button>
      <span>${page+1} / ${pages}</span>
      <button data-grid-page="${page+1}" ${page+1<pages?'':'disabled'}>下一页</button></div>`:'';
    return `<div class="gridBlock">${pager}<div class="answerGrid">${s.ids.slice(start,start+pageSize).map((id,j)=>{
      const i=start+j,flag=s.flags.includes(id), text=byId.get(id).choices?fmt(i+1):'简答';
      return `<button data-index="${i}" aria-label="第 ${i+1} 题，${done(s,id)?'已答':'未答'}${flag?'，待回看':''}"
        class="${done(s,id)?'filled':''} ${flag?'flagged':''}" ${s.index===i?'aria-current="step"':''}>${text}</button>`;
    }).join('')}</div></div>`;
  }
  function updateSheet(){
    persist();
    const id=draft.ids[draft.index], flagged=draft.flags.includes(id);
    $('flagCurrent').setAttribute('aria-pressed',String(flagged));
    $('flagCurrent').lastElementChild.textContent=flagged?'已标记':'待回看';
    $('answerTray').innerHTML=answerGrid(draft);
    $('sheetProgress').textContent=`已答 ${answered(draft)} / ${draft.ids.length}`;
    $('sheetMeter').value=answered(draft);
  }
  function renderItem(){
    if(!draft) return home();
    pending=null;
    const {ids,index}=draft, id=ids[index], q=sheetQuestion(draft,id);
    const needContext=q.source==='peer'||q.source==='mock'&&/论文|原文|文中|图 \d|两款设备|该超节点|提交等待|排队持续|总信用|同一任务的|TF32/.test(q.name);
    const subject=`<span class="sourceContext">${oldVersion(draft,id)?'旧版 · ':''}${sourceName(q)} · ${esc(q.num)}${needContext?' · '+esc(chapterOf(q).name):''}</span>`;
    const choiceHtml=q.choices?`<div class="choices examChoices" role="radiogroup" aria-label="第 ${index+1} 题">
      ${Object.entries(q.choices).map(([key,text])=>`<label><input type="radio" name="sheetPick" value="${key}" ${draft.picks[id]===key?'checked':''}>
      <b>${key}</b><span>${esc(text)}</span></label>`).join('')}</div>`:rpcPrompt();
    const single=ids.length===1, last=index===ids.length-1;
    const grid=`<details class="sheetTray" ${compact.matches?'':'open'}><summary>答题卡
      <span>蓝底已答 · 橙点待回看</span>${icon('down')}</summary><div id="answerTray"></div></details>`;
    show(draft.title,`<div class="sheetLine"><strong id="sheetProgress"></strong>
        <progress id="sheetMeter" aria-label="作答进度" value="0" max="${ids.length}"></progress>
        <small id="draftStatus">本机续答</small></div>
      <section class="testItem"><div class="studyRow"><b>${fmt(index+1)} / ${fmt(ids.length)}　${q.choices?'单选':'画图简答'}</b>
        ${subject}<button id="flagCurrent" data-test="flag">${icon('flag')}<span></span></button></div>
        <h3 tabindex="-1" id="sheetPrompt">${esc(q.name)}</h3>
        ${q.hint?`<p class="hint">${esc(q.hint)}</p>`:''}
        ${choiceHtml}
      </section>
      <div class="studyRow sheetNav">
        ${single?'':`<button data-test="prev" class="studySoft" ${index?'':'disabled'}>${icon('left')}上一题</button>`}
        <button data-test="confirm" class="${last?'studyPrimary':'studyLink'}">${last&&!q.choices?'交卷并自核':'交卷'}</button>
        ${last?'':`<button class="studySoft" data-test="next">下一题 ${icon('arrow')}</button>`}
      </div>${grid}
      <p class="studyHint">关闭后可在「自测」中继续。交卷后才记录单选结果，首次答对会自动勾选「已掌握」。日常选项保持不变。</p>`,'takingTest');
    if(!q.choices) enableDrawing();
    updateSheet();
    $('sheetPrompt').focus({preventScroll:true});
  }
  function move(index){
    if(!draft||!draft.ids[index]) return;
    draft.index=index;
    renderItem();
  }
  function confirm(){
    const missing=draft.ids.filter(id=>!done(draft,id));
    const flag=draft.ids.findIndex(id=>draft.flags.includes(id));
    const hasRpc=draft.ids.some(id=>byId.get(id).source==='rpc');
    show('交卷前检查',`<div class="examConfirm">
      <h3>已答 ${answered(draft)} / ${draft.ids.length} 题</h3>
      <p>${missing.length?`还有 ${missing.length} 题没作答。未答题会单列，不计入错题集。`:'已全部作答。'}
      ${draft.flags.length?`有 ${draft.flags.length} 题标为待回看。`:''}${hasRpc?'RPC 简答按十步自核，不参与单选计分。':''}</p>
      ${answerGrid(draft)}
      <p class="studyHint">交卷后保留本次答卷供复盘，替换上一次答卷。错题记录按最近一次实际核对更新。</p>
      <div class="studyRow confirmActions">${missing.length?`<button class="studySoft" data-index="${draft.ids.indexOf(missing[0])}">去补答</button>`:''}
      ${flag>=0?`<button class="studySoft" data-index="${flag}">看标记题</button>`:''}
      <button class="studyLink" data-test="resume">返回作答</button>
      <button class="studyPrimary" data-test="submit">确认交卷</button></div></div>`);
  }

  function rpcReview(){
    // Derive all ten checkpoints from the checked classroom answer.
    const table=document.createElement('template');
    table.innerHTML=rpcQ.answer;
    const steps=all('tbody tr',table.content).map(tr=>all('td',tr).map(td=>td.textContent));
    return `<section class="rpcReview">
      <h3>RPC 简答 · 对照自核</h3>
      <p class="studyHint">${done(report,rpcQ.id)?'先检查自己画的角色、箭头方向和次序。':'本次未作答，可先在纸上完成。'}每一步都能独立说明后再打勾。</p>
      ${report.ink.length||report.text?`<details class="myDrawing"><summary>查看我的作答 ${icon('down')}</summary>
        ${report.ink.length?board(report,false):''}<p>${esc(report.text)}</p></details>`:''}
      <details class="rpcKey"><summary>展开流程图与十步说明 <b id="rpcProgress">${report.steps.length} / ${steps.length}</b>${icon('down')}</summary>
      <div class="diagramKey" tabindex="0"><button data-test="zoom" aria-pressed="false" aria-label="放大 RPC 流程图"><img src="${images.rpc}" alt="${esc(rpcQ.figure)}"></button></div>
      <small class="rpcZoomHint">点击流程图可放大，再次点击缩回。放大后可横向滑动。</small>
      <p class="studyHint">${esc(table.content.querySelector('p').textContent)}　${esc(table.content.querySelector('p:last-child').textContent)}</p>
      ${steps.map(([n,who,what],i)=>`<label class="rpcStep"><input type="checkbox" data-rpc-step="${i}" ${report.steps.includes(i)?'checked':''}>
        <b>${n}</b><span><strong>${esc(who)}</strong>${esc(what)}</span></label>`).join('')}
      </details><div class="studyRow">${favoriteButton(rpcQ)}<button class="studyLink" data-start="rpc">再默画一次</button>
        <button class="studyLink lessonLink" data-locate="rpc-k01">${icon('book')}查看讲解</button>
        <button class="studyLink" data-locate="${rpcQ.id}">原题与笔记</button></div></section>`;
  }
  const resultLabels={correct:'答对',incorrect:'答错',blank:'未答'};
  function solution(id,i){
    const q=sheetQuestion(report,id), status=response(report,id), pick=report.picks[id];
    return `<details class="solution ${status}" data-result="${id}">
      <summary><span class="graded">${fmt(i+1)}　${resultLabels[status]}</span>
      <span>${oldVersion(report,id)?'旧版 · ':''}${esc(q.name)}${report.flags.includes(id)?icon('flag'):''}${noteDot(id)}</span>${icon('down')}</summary>
      <div class="solutionBody"><b>${esc(chapterName(chapterOf(q)))} · ${poolNames[questionPool(q)]} · ${esc(q.num)}</b>
      ${q.hint?`<p class="hint">${esc(q.hint)}</p>`:''}
      ${Object.entries(q.choices).map(([k,text])=>`<div class="reviewChoice ${k===q.correct?'key':k===pick?'picked':''}">
        <b>${k}</b><span>${esc(text)}</span><small>${k===q.correct?(pick===k?'已选 · 正确':'正确答案'):k===pick?'你的选择':''}</small></div>`).join('')}
      <div class="copy">${analysisWithEvidence(q,pick)}</div>
      <div class="studyRow">${favoriteButton(q)}
      <button class="studyLink lessonLink" data-locate="${topicOf(q).id}">${icon('book')}查看讲解</button>
      <button class="studyLink" data-locate="${q.id}">原题与笔记</button></div></div></details>`;
  }
  function retryList(){
    return report.ids.filter(id=>byId.get(id).choices&&response(report,id)!=='correct').map(id=>byId.get(id));
  }
  function review(tab='all'){
    if(!report) return home();
    const ids=report.ids.filter(id=>byId.get(id).choices);
    const pending=retryList();
    const nwrong=ids.filter(id=>response(report,id)==='incorrect').length;
    const ncorrect=ids.length-pending.length;
    const selected=ids.filter(id=>tab==='all'||(tab==='flag'?report.flags.includes(id):response(report,id)===tab));
    const tabs={all:`全部 ${ids.length}`,incorrect:`答错 ${nwrong}`,blank:`未答 ${pending.length-nwrong}`,
      flag:'标记 '+ids.filter(id=>report.flags.includes(id)).length};
    const rpc=rpcQ&&report.ids.includes(rpcQ.id);
    show(report.title+' · 复盘',`${ids.some(id=>oldVersion(report,id))?'<p class="studyHint">旧版试题按当时的选项复盘。已修订的题目单独计分，重练时使用新版。</p>':''}${report.omitted?`<p class="studyHint">旧卷中有 ${Number(report.omitted)} 道题已下架，下方仅统计保留题。</p>`:''}${ids.length?`<div class="gradeLine">
      <div><b>${ncorrect}<small> / ${ids.length}</small></b><span>单选答对</span></div>
      <div><b>${nwrong}</b><span>答错</span></div><div><b>${pending.length-nwrong}</b><span>未答</span></div>
      </div>`:''}
      ${report.tail?.length?`<div class="batchNext"><span>本组还剩 ${report.tail.length} 题</span>
        <button class="studyPrimary" data-test="continueBatch">继续下批 · ${Math.min(report.batchSize,report.tail.length)} 题</button></div>`:''}
      <div class="studyRow reportActions">
      ${pending.length?`<button class="studyPrimary" data-test="redo">重练错题和未答 · ${pending.length}</button>`:''}
      <button class="studySoft" data-test="home">自测首页</button>
      <button class="studyLink" data-test="mistakes">错题集 ${icon('arrow')}</button></div>
      ${rpc?rpcReview():''}
      ${ids.length?`<div class="studyTabs reviewTabs">${Object.entries(tabs).map(([k,name])=>
        `<button data-report-kind="${k}" aria-pressed="${tab===k}">${name}</button>`).join('')}</div>
        ${selected.map(id=>solution(id,ids.indexOf(id))).join('')||'<p class="studyEmpty">这类题目为 0，可切换到「全部」。</p>'}`:''}`,'reportPanel');
  }
  function submit(){
    if(!draft) return;
    report=draft;
    record(report.ids.filter(id=>!oldVersion(report,id)).map(id=>[id,report.picks[id]]));
    for(const id of report.ids){
      const pick=report.picks[id];
      const version=oldVersion(report,id);
      if(!version||!isChoice(id,pick)) continue;
      const prior=previousAttempt(id,version);
      const correct=pick===byId.get(id).correct;
      const entry={pick,errors:(prior?.errors||0)+Number(!correct)};
      if(version>=3&&(correct||prior?.everCorrect)) entry.everCorrect=true;
      if(!writeLocal(archiveKey(version)+id,entry)) storageWarning();
    }
    updateProgress();
    writeLocal(sheetKey,null);
    draft=null;
    const saved=writeLocal(reportKey,report);
    review();
    if(!saved) $('options').insertAdjacentHTML('afterbegin','<p role="alert">本次答卷未能保存，刷新前请先完成复盘。</p>');
  }
  function mistakes(tab='wrong'){
    const oldPicks=Object.assign({},...archiveVersions.map(previousPicks));
    const archived=graded.filter(q=>oldPicks[q.id]||archiveVersions.some(v=>previousAttempt(q.id,v)));
    const todo=wrong(), corrected=graded.filter(q=>outcome(q)==='right'&&attempts.get(q.id).errors);
    const list=tab==='wrong'?todo:corrected;
    const sections=chapters.map(c=>{
      const rows=list.filter(q=>owner.get(q.id)===c.id);
      if(!rows.length) return '';
      return `<h3>${esc(chapterName(c))}</h3>`+rows.map(q=>
        `<div class="missRow"><button data-go="${q.id}"><small>${sources[questionPool(q)]} · ${esc(q.num)} · 错过 ${attempts.get(q.id).errors} 次</small>
          <span>${esc(q.name)} ${noteDot(q.id)}${savedIcon(q.id)}</span></button>
          <button data-one="${q.id}" class="studySoft">重练</button></div>`).join('');
    }).join('');
    show('我的复习',`<div class="gradeLine">
      <div><b>${todo.length}</b><span>待订正</span></div><div><b>${corrected.length}</b><span>已改对</span></div>
      <div><b>${graded.length-untried().length}<small> / ${graded.length}</small></b><span>已核对单选</span></div>
      </div>
      <p class="studyHint">按最近一次核对或交卷记录。答对后移到「已改对」，再次答错会回到「待订正」。首次答对会自动勾选「已掌握」，之后可手动调整。</p>
      <div class="studyTabs"><button data-errors="wrong" aria-pressed="${tab==='wrong'}">待订正</button>
      <button data-errors="fixed" aria-pressed="${tab==='fixed'}">已改对</button></div>
      ${list.length?`<div class="studyRow errorTools"><button class="studyPrimary" data-retest="${tab}">闭卷重练 ${list.length} 题</button>
        <button data-test="home" class="studyLink">另选练习</button></div>`:''}
      ${archived.length?`<details><summary>旧版作答 · ${archived.length} 题</summary>
        <p class="studyHint">点击题号前往新版，可在题目下方查看旧版选择。</p>
        ${archived.map(q=>`<div class="missRow"><button data-go="${q.id}">${esc(q.num)} · ${esc(q.name)}</button></div>`).join('')}</details>`:''}
      ${sections||`<div class="studyEmpty"><p>${tab==='wrong'?'目前没有待订正的单选题。':'把曾答错的单选题答对后，就能在这里复习。'}</p>
        <button data-test="home" class="studyPrimary">开始自测 ${icon('arrow')}</button></div>`}
      <button class="studyLink" data-backup>学习记录备份与导入 ${icon('arrow')}</button>`,'errorsPanel');
  }

  panel.addEventListener('change',e=>{
    const input=e.target;
    if(input.name==='examSource'){
      selectedPools=all('[name=examSource]:checked',panel).map(el=>el.value);
      if(selectedPools.length) writeLocal(poolKey,selectedPools);
      updatePools();
    }else if(input.name==='sheetPick'&&draft){
      draft.picks[draft.ids[draft.index]]=input.value;
      updateSheet();
    }else if(input.dataset.rpcStep!==undefined&&report){
      const n=Number(input.dataset.rpcStep);
      report.steps=report.steps.filter(i=>i!==n);
      if(input.checked) report.steps.push(n);
      $('rpcProgress').textContent=report.steps.length+' / 10';
      writeLocal(reportKey,report);
    }
  });
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled||!panel.classList.contains('examPanel')) return;
    const d=b.dataset;
    if(d.size){
      $('batchSize').value=d.size;
      $('batchSize').oninput();
    }else if(d.test==='continueBatch'&&report?.tail?.length){
      startBatch(report.tail,report.batchSize,report.title);
    }else if(d.gridPage!==undefined&&draft){
      b.closest('.gridBlock').outerHTML=answerGrid(draft,Number(d.gridPage));
    }else if(d.test==='canvas'){
      const large=panel.classList.toggle('padMode');
      b.textContent=large?'退出全屏':'全屏画板';
      b.setAttribute('aria-pressed',large);
      if(large) $('options').scrollTop=0;
      else b.scrollIntoView({block:'nearest'});
    }else if(d.start) choose(d.start);
    else if(d.index!==undefined) move(Number(d.index));
    else if(d.errors) mistakes(d.errors);
    else if(d.one) fromGroup([byId.get(d.one)],'单题重练');
    else if(d.retest) fromGroup(d.retest==='wrong'?wrong():graded.filter(q=>outcome(q)==='right'&&attempts.get(q.id).errors),'错题重练');
    else if(d.reportKind) review(d.reportKind);
    else if(d.pen!==undefined){
      pen=Number(d.pen);
      for(const el of all('[data-pen]',panel)) el.setAttribute('aria-pressed',String(el===b));
    }else if(d.test==='undo'&&draft){
      draft.ink.pop();
      $('rpcPad').innerHTML=sheetInk(draft);
      b.disabled=!draft.ink.length;
      updateSheet();
    }else if(d.test==='zoom'){
      b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
    }else if(d.test==='flag'&&draft){
      const id=draft.ids[draft.index];
      if(draft.flags.includes(id)) draft.flags=draft.flags.filter(x=>x!==id);
      else draft.flags.push(id);
      updateSheet();
    }else if(d.test==='home') home();
    else if(d.test==='resume') renderItem();
    else if(d.test==='replace'&&pending) start();
    else if(d.test==='next'&&draft) move(draft.index+1);
    else if(d.test==='prev'&&draft) move(draft.index-1);
    else if(d.test==='confirm'&&draft) confirm();
    else if(d.test==='submit') submit();
    else if(d.test==='report') review();
    else if(d.test==='redo'&&report) fromGroup(retryList(),'错题和未答重练');
    else if(d.test==='mistakes') mistakes();
  });
  panel.addEventListener('cancel',e=>{
    if(panel.classList.contains('padMode')){
      e.preventDefault();
      panel.querySelector('[data-test=canvas]').click();
    }
  });
  function restoreAttempts(rows){
    for(const id of Object.keys(rows)) readAttempt(id);
    updateTotal();
  }
  return {record,outcome,home,mistakes,review,fromGroup,practiceVisible,rpc,historyFor,archiveKey,previousAttempt,restoreAttempts,
    getAttempts:()=>Object.fromEntries(attempts)};
})();
