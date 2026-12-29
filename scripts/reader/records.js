// A local, additive transfer. No browser storage dump, no automatic file upload.
const progressFile=(()=>{
  const formatOf=v=>'distributed-computing.exam.records.v'+v;
  const format=formatOf(currentEdition);
  const prefixOf=v=>v===1?'old':'v'+v;
  const labels={notes:'笔记',favorites:'收藏',marks:'掌握',picks:'日常选项',results:'单选核对'};
  const archiveFields=new Map();
  for(const v of archiveVersions){
    for(const suffix of ['Picks','Results']){
      const key=prefixOf(v)+suffix;
      labels[key]='第 '+v+' 版'+(suffix==='Picks'?'选项':'核对');
      archiveFields.set(key,v);
    }
  }
  const fields=Object.keys(labels);
  const has=(obj,id)=>Object.hasOwn(obj,id);
  const size=obj=>Object.keys(obj).length;
  const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const validPick=(id,v)=>typeof v==='string'&&/^[A-D]$/.test(v)&&!!byId.get(id)?.choices?.[v];
  let incoming=null;
  function snapshot(){
    const data={
      format, notes:Object.fromEntries(notes),
      favorites:Object.fromEntries([...favorites].map(id=>[id,true])),
      marks:Object.fromEntries(bank.filter(q=>state.marks[q.id]).map(q=>[q.id,true])),
      picks:Object.fromEntries(bank.filter(q=>validPick(q.id,picks[q.id])).map(q=>[q.id,picks[q.id]])),
      results:examRoom.getAttempts()
    };
    for(const v of archiveVersions){
      const prefix=prefixOf(v);
      data[prefix+'Picks']=previousPicks(v);
      data[prefix+'Results']=Object.fromEntries(Object.keys(archives[v])
        .map(id=>[id,examRoom.previousAttempt(id,v)]).filter(([,a])=>a));
    }
    return data;
  }
  function tally(data){
    return `<div class="recordTotals">${fields.map(k=>`<span>${labels[k]} <b>${size(data[k])}</b></span>`).join('')}</div>`;
  }
  function open(){
    incoming=null;
    dialog('studyPanel recordsPanel','学习记录备份与导入',`<h3>导出本机记录</h3>${tally(snapshot())}
      <p class="studyHint">将以上记录保存为本地 JSON 文件，含笔记原文，请妥善保管。备份不含阅读位置、显示设置、未交卷草稿和上次答卷。</p>
      <button class="studyPrimary" data-download-records>下载备份文件</button>
      <hr><h3>从其他设备带回记录</h3>
      <p class="studyHint">选择本课程导出的文件，先查看将新增的条数。只补缺项，本机已有的笔记、选项和核对结果优先。文件只在本机读取。</p>
      <input type="file" id="recordInput" aria-label="选择学习记录备份" accept=".json,application/json">
      <div id="recordMessage" role="status" aria-live="polite"></div>`);
    $('recordInput').addEventListener('change',preview);
  }
  function download(){
    const data=new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(data);
    link.download='分布式计算系统-学习记录-'+new Date().toISOString().slice(0,10)+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function validate(data){
    if(!object(data)||data.format!==format||!fields.every(k=>object(data[k]))||
       Object.keys(data).some(k=>k!=='format'&&!fields.includes(k))) return false;
    return fields.every(k=>Object.entries(data[k]).every(([id,v])=>{
      if(k==='notes') return owner.has(id)&&typeof v==='string'&&!!v.trim();
      const version=archiveFields.get(k);
      if(version&&!revisedAt(version,id)) return false;
      if(k==='picks'||k.endsWith('Picks')) return validPick(id,v);
      if(k==='results'||k.endsWith('Results')){
        if(!object(v)||!validPick(id,v.pick)||!Number.isSafeInteger(v.errors)) return false;
        // Older backups only stored the most recent pick and the mistake count.
        const withSuccess=(!version||version>=3)&&v.everCorrect===true;
        return size(v)===(withSuccess?3:2)&&v.errors>=Number(v.pick!==byId.get(id).correct);
      }
      return byId.has(id)&&v===true;
    }));
  }
  function additions(data){
    const current=snapshot();
    const extra=Object.fromEntries(fields.map(k=>[k,{}]));
    let skipped=0,added=0;
    for(const k of fields){
      for(const [id,v] of Object.entries(data[k])){
        if(has(current[k],id)||(k==='marks'&&has(state.marks,id))){
          skipped++;
          continue;
        }
        extra[k][id]=v;
        added++;
      }
    }
    return {extra,skipped,added};
  }
  async function preview(event){
    const input=event.target, file=input.files[0], box=$('recordMessage');
    incoming=null; box.textContent='';
    if(!file) return;
    if(file.size>12*1024*1024){
      box.textContent='文件超过 12 MB，请检查是否选中了本课程的备份文件。';
      return;
    }
    try{
      const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      if(input!==$('recordInput')||input.files[0]!==file) return;
      // Skip only IDs from the retired bank. Other unknown IDs still fail validation.
      let removed=0;
      // Advance the file one version at a time. Never reinterpret an archived pick.
      for(let v=1;v<currentEdition;v++){
        const from=formatOf(v),to=formatOf(v+1),prefix=prefixOf(v);
        if(!object(data)||data.format!==from) continue;
        for(const [field,archive] of [['picks',prefix+'Picks'],['results',prefix+'Results']]){
          if(has(data,archive)||!object(data[field])) throw Error('format');
          data[archive]={};
          for(const id of Object.keys(data[field])) if(revisedAt(v,id)){
            data[archive][id]=data[field][id];
            delete data[field][id];
          }
        }
        data.format=to;
      }
      if(object(data)&&data.format===format&&fields.every(k=>object(data[k]))){
        for(const k of fields) for(const id of Object.keys(data[k])){
          if(retiredPeer(id)){ delete data[k][id]; removed++; }
        }
      }
      if(!validate(data)) throw Error('format');
      const {extra,added,skipped}=additions(data);
      incoming=data;
      box.innerHTML=`<h3>将新增 ${added} 条</h3>${tally(extra)}
        <p class="studyHint">跳过 ${skipped} 条本机已有记录。${removed?'另跳过 '+removed+' 条已下架题目记录，请保留原备份。':''}${added?'确认导入后生效。':'没有需要补充的记录。'}</p>
        ${added?'<button class="studyPrimary" data-import-records>确认导入</button>':''}`;
    }catch{
      if(input.files[0]===file) box.textContent='无法识别本课程的备份文件。请检查文件或课程版本，原有记录未变。';
    }
  }

  function apply(){
    if(!incoming) return;
    const {extra,added}=additions(incoming);
    const writes=[], box=$('recordMessage');
    const nextMarks={...state.marks,...extra.marks};
    const nextPicks={...picks,...extra.picks};
    for(const [id,v] of Object.entries(extra.notes)) writes.push([noteKey(id),v]);
    for(const id of Object.keys(extra.favorites)) writes.push([favoritePrefix+id,'1']);
    for(const [id,v] of Object.entries(extra.results)) writes.push([examRoom.historyFor(id),JSON.stringify(v)]);
    for(const version of archiveVersions){
      for(const [id,v] of Object.entries(extra[prefixOf(version)+'Results']))
        writes.push([examRoom.archiveKey(version)+id,JSON.stringify(v)]);
    }
    const before=[];
    try{
      // Do not overwrite updates another tab made since the preview.
      const stale=()=>{throw Error('stale');};
      for(const [key] of writes) if(localStorage.getItem(key)!==null) stale();
      if(size(extra.picks)||archiveVersions.some(v=>size(extra[prefixOf(v)+'Picks']))){
        const disk=readPicks();
        if(JSON.stringify(disk)!==JSON.stringify(picks)) stale();
        writes.push([picksKey,JSON.stringify(nextPicks)]);
      }
      for(const v of archiveVersions){
        const key=picksFor(v),archived=extra[prefixOf(v)+'Picks'];
        if(!size(archived)) continue;
        const disk=JSON.parse(localStorage.getItem(key)||'{}');
        for(const id of Object.keys(archived)) if(has(disk,id)) stale();
        writes.push([key,JSON.stringify({...disk,...archived})]);
      }
      if(size(extra.marks)){
        const disk=JSON.parse(localStorage.getItem(storeKey)||'{}');
        if(JSON.stringify(disk.marks||{})!==JSON.stringify(state.marks)) stale();
        writes.push([storeKey,JSON.stringify({...state,marks:nextMarks})]);
      }
      for(const [key,v] of writes){
        const previous=localStorage.getItem(key);
        localStorage.setItem(key,v);
        before.push([key,previous]);
      }
    }catch(error){
      let restored=true;
      for(const [key,old] of before.reverse()){
        try{
          if(old===null) localStorage.removeItem(key);
          else localStorage.setItem(key,old);
        }catch{restored=false;}
      }
      box.textContent=!restored?'恢复遇到问题，请先导出本机记录再刷新检查。':error.message==='stale'?
        '另一页面已更新学习记录，请刷新后重新选择文件。':'浏览器存储空间不足或不可用，未导入。';
      return;
    }
    for(const [id,v] of Object.entries(extra.notes)) notes.set(id,v);
    for(const id of Object.keys(extra.favorites)) favorites.add(id);
    state.marks=nextMarks;
    picks=nextPicks;
    examRoom.restoreAttempts(extra.results);
    incoming=null;
    draw(position());
    box.innerHTML=`<p>已新增 ${added} 条记录。本机现有</p>${tally(snapshot())}<button class="studySoft" data-finish>返回复习</button>`;
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b) return;
    if(b.hasAttribute('data-backup')) open();
    else if(b.hasAttribute('data-download-records')) download();
    else if(b.hasAttribute('data-import-records')) apply();
  });
  panel.addEventListener('close',()=>{
    if(!panel.open&&panel.classList.contains('recordsPanel')){
      incoming=null;
      $('options').replaceChildren();
    }
  });
  return {open};
})();
