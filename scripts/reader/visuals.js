// Inline teaching figures. Only the current figure changes during a walkthrough.
const lessonVisuals=(()=>{
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function table({columns,rows,split,kind,title}){
    return `<table class="vTable" aria-label="${esc(title)}">
      <thead><tr>${columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([name,...rest],i)=>`<tr class="${split===i?'vSplit':''}"${kind==='replay'&&i===0?' aria-current="step"':''}>
        <th scope="row">${esc(name)}</th>${rest.map((s,j)=>`<td class="${kind==='matrix'&&i===j?'vMatch':''}">${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function replay(c){
    return table(c)+`<div class="vControls">
      <button type="button" data-shift="-1" disabled>上一步</button>
      <b>1 / ${c.steps.length}</b>
      <button type="button" data-shift="1">下一步</button>
      </div><div class="vStatus" role="status">${esc(c.steps[0])}</div>`;
  }
  function timeline({rows}){
    const length=Math.max(...rows.map(r=>r.at(-1)[1]));
    return `<div class="vTime">
      <div class="vRuler"><span>起点</span><i></i><span>时间</span></div>
      ${rows.map(([name,...spans])=>`<div class="vLane"><b>${esc(name)}</b>
        <div class="vTrack">${spans.map(([a,b,text,tone])=>
          `<span class="vTone${tone}" style="left:${100*a/length}%;width:${100*(b-a)/length}%">${esc(text)}</span>`).join('')}</div>
      </div>`).join('')}</div>`;
  }
  function bars({rows,unit,max}){
    const scale=max||Math.max(...rows.map(r=>r[1]));
    return `<div class="vBars">${rows.map(([label,value])=>
      `<div><span>${esc(label)}</span><i aria-hidden="true"><u style="width:${100*value/scale}%"></u></i>
        <b>${value}${esc(unit)}</b></div>`).join('')}</div>`;
  }
  function memory(){
    return `<div class="vMem"><div class="vSlots" aria-label="请求已分到的 16 格">${repeat(16,i=>
      `<b class="vTone${i<9?1:i<12?2:0}">${i+1}</b>`)}</div>
      <div class="vLegend"><span>1–9 已写入</span><span>10–12 预留</span><span>13–16 内部碎片</span></div>
      <div class="vOutside"><span>空 3 格</span><b>其他请求占用</b><span>空 3 格</span></div>
      <div class="vLegend">区域外 · 外部碎片</div></div>`;
  }
  function mask(){
    return `<table class="vTable vMask" aria-label="因果掩码"><thead><tr><th scope="col">预测</th>
      <th scope="col">起始符</th><th scope="col">A</th><th scope="col">B</th></tr></thead>
      <tbody>${repeat(3,i=>`<tr><th scope="row">${'ABC'[i]}</th>${repeat(3,j=>
        j<=i?'<td class="vMatch">可见</td>':'<td class="vTone0">遮挡</td>')}</tr>`)}</tbody></table>`;
  }
  function warp(){
    return `<div class="vWarp"><div><b>线程号</b><span>0 – 15</span><span>16 – 31</span></div>
      ${['路径 A','路径 B','汇合后'].map((label,i)=>`<div><b>${label}</b>${repeat(2,j=>
        i===j||i===2?`<span class="vTone${j+1}">执行</span>`:'<span class="vTone0">屏蔽</span>')}</div>`).join('')}</div>`;
  }
  function bits(){
    return `<div class="vBits">${[5,8].map((e,i)=>`<div><b>${i?'BF16':'FP16'}</b>
      <div class="vFields" style="grid-template-columns:1fr ${e}fr ${15-e}fr">
        <span class="vTone3" aria-label="符号 1 位">1</span><span class="vTone1">指数 ${e}</span>
        <span class="vTone2">尾数 ${15-e}</span></div></div>`).join('')}</div>`;
  }
  // Matrix, compressed arrays and row products share the same two source rows.
  const matrix=[[2,0,5],[0,3,0]], vector=[10,20,30], offsets=[0], items=[];
  const products=matrix.map((row,i)=>{
    const terms=[],indices=[];
    let sum=0;
    row.forEach((value,col)=>{
      if(!value) return;
      indices.push(items.length);
      items.push({value,col,i});
      terms.push(`${value} × ${vector[col]}`);
      sum+=value*vector[col];
    });
    offsets.push(items.length);
    return `下标 ${indices.join('、')}　${terms.join(' + ')} = ${sum}`;
  });
  function csr(){
    const cell=(n,rows)=>`<span data-used="${rows.join(' ')}">${n}</span>`;
    return `<div class="vCsr"><div class="vArrays">
        <div><b>列号</b>${vector.map((_,j)=>`<span>${j}</span>`).join('')}</div>
        ${matrix.map((r,i)=>`<div><button type="button" data-row="${i}" aria-pressed="${i===0}">第${i?'二':'一'}行</button>
          ${r.map(n=>cell(n,n?[i]:[])).join('')}</div>`).join('')}
        <div><b>向量</b>${vector.map((n,j)=>cell(n,items.filter(t=>t.col===j).map(t=>t.i))).join('')}</div></div>
      <div class="vArrays"><div><b>行偏移</b>${offsets.map((n,j)=>cell(n,[j-1,j])).join('')}</div>
        <div><b>非零值</b>${items.map(t=>cell(t.value,[t.i])).join('')}</div>
        <div><b>列号</b>${items.map(t=>cell(t.col,[t.i])).join('')}</div></div></div>
      <div class="vStatus" role="status">${products[0]}</div>`;
  }
  function torus(){
    // Unroll the four wraparound links so both crossings of each row remain visible.
    const x=[56,118,206,268],y=[44,91,138,185];
    return `<svg class="vTorus" viewBox="0 0 324 234" role="img" aria-label="四行四列的环面沿列分组，每行一条直连和一条首尾回环跨组，虚线为列回环">
      <rect x="32" y="21" width="112" height="186" rx="12" fill="var(--tint)"/>
      <rect x="180" y="21" width="112" height="186" rx="12" fill="#def5ef"/>
      <g fill="none" stroke="#8996ad" stroke-width="1.6">
        ${x.map(a=>`<path d="M${a} 44 V185"/><path stroke-dasharray="3 3" d="M${a} 44 C${a} 15 ${a+19} 15 ${a+19} 44 V185 C${a+19} 212 ${a} 212 ${a} 185"/>`).join('')}
        ${y.map(b=>`<path d="M56 ${b} H268"/><path stroke="#b54b16" stroke-width="3" d="M118 ${b} H206 M56 ${b} C12 ${b} 15 ${b+21} 53 ${b+21} H271 C309 ${b+21} 312 ${b} 268 ${b}"/>`).join('')}
        <path stroke="#8a431e" stroke-dasharray="4 4" d="M162 20 V219"/>
        ${y.map(b=>x.map((a,i)=>`<circle cx="${a}" cy="${b}" r="7" stroke="white" fill="${i<2?'var(--accent)':'#087467'}"/>`).join('')).join('')}
      </g><g text-anchor="middle" fill="var(--ink)" font-size="14"><text x="86" y="14">左组</text><text x="238" y="14">右组</text>
        <text x="162" y="231">跨组链路 · 每行两条粗线</text></g></svg>`;
  }
  function lineage(){
    return `<div class="vTree">${[2,3,4].map(i=>`<div class="${i===3?'vSelected':''}">
      <span>日志 ${i}</span><b>筛选 →</b><span>缓存 ${i}${i===3?' · 重建':''}</span></div>`).join('')}</div>`;
  }
  function fork(){
    return `<div class="vFork"><b>共同版本 [1, 0]</b><div><span>↙ A 写入</span><span>B 写入 ↘</span></div>
      <div><b class="vTone1">[2, 0]</b><b class="vTone2">[1, 1]</b></div></div>`;
  }
  function rpc(c,rows){
    const roles=['客户进程','客户存根','客户系统','服务系统','服务存根','服务过程'];
    return `<div class="vRpc"><div class="vRoles">${roles.map(r=>`<b>${r}</b>`).join('')}</div>
      ${rows.map(([n,from,to],i)=>`<div role="img" class="vCall ${i>=5?'vBack':''} ${i===2||i===7?'vCross':''}" aria-label="第 ${n} 步，${esc(from)} 到 ${esc(to)}">
        <span style="--stop:${Math.min(i,9-i)}"><b>${n}</b></span></div>`).join('')}</div>`;
  }
  const render={table,matrix:table,timeline,bars,replay,memory,mask,warp,bits,torus,csr,lineage,fork,rpc};
  function figure(id,rows){
    const c=visuals[id];
    if(!c) return '';
    const page=c.pages?`<span data-page="${c.pages.split('–')[0]}">第 ${esc(c.pages)} 页</span>`:'';
    return `<figure class="vPanel" id="${id}-visual" data-visual="${id}" data-read-block>
      <figcaption><strong>${esc(c.title)}</strong><small>${esc(c.source)} ${page}</small></figcaption>
      ${render[c.kind](c,rows)}
      <div class="vNote">${esc(c.note)}</div></figure>`;
  }
  paper.addEventListener('click',event=>{
    const btn=event.target.closest('button[data-shift],button[data-row]');
    const box=btn?.closest('[data-visual]');
    if(!box) return;
    const c=visuals[box.dataset.visual];
    if(c.kind==='replay'){
      const rows=all('tbody tr',box), current=rows.findIndex(r=>r.hasAttribute('aria-current'));
      const i=current+Number(btn.dataset.shift);
      if(!rows[i]) return;
      rows[current].removeAttribute('aria-current');
      rows[i].setAttribute('aria-current','step');
      box.querySelector('.vControls b').textContent=`${i+1} / ${rows.length}`;
      box.querySelector('.vStatus').textContent=c.steps[i];
      const [prev,next]=all('[data-shift]',box);
      prev.disabled=i===0;
      next.disabled=i===rows.length-1;
      if(btn.disabled) (i===0?next:prev).focus({preventScroll:true});
    }else if(c.kind==='csr'){
      const i=Number(btn.dataset.row);
      for(const b of all('[data-row]',box)) b.setAttribute('aria-pressed',String(b===btn));
      box.querySelector('.vStatus').textContent=products[i];
    }
  });
  return {figure};
})();
