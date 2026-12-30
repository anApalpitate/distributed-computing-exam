// Diagrams use the same small examples as the walkthroughs below the tables.
const overviewPanels=(()=>{
  const modes=new Map();
  const art={
    server:'<path d="M3 8 23 1l17 7-20 8Z" fill="#98bbff"/><path d="M3 8l17 8v17L3 25Z" fill="#385cbd"/><path d="M20 16 40 8v17l-20 8Z" fill="#678fe3"/><path d="M6 14l11 5m-11 1 11 5m7-5 12-5m-12 11 12-5" stroke="white" stroke-width="2"/>',
    page:'<path d="M8 2h19l9 9v21H8Z" fill="#d7e4ff" stroke="#315eba" stroke-width="1.6"/><path d="M27 2v9h9" fill="#7196e4"/><path d="M13 13h9m-9 6h17m-17 6h14" stroke="#4268bc" stroke-width="2"/>',
    chip:'<path d="M8 6h28v22H8Z" fill="#305bb8"/><path d="M13 10h18v14H13Z" fill="#a6d5fb"/><path d="M13 1v5m6-5v5m6-5v5m6-5v5M13 28v5m6-5v5m6-5v5m6-5v5M3 11h5m-5 6h5m-5 6h5m28-12h5m-5 6h5m-5 6h5" stroke="#658abf" stroke-width="3"/>'
  };
  const node=(kind,title,value)=>`<div class="ovNode"><svg viewBox="0 0 44 34" aria-hidden="true">${art[kind]}</svg>
    <b>${title}</b><span>${value}</span></div>`;
  const pair=(left,right)=>`<div class="ovPair">${left}${right}</div>`;
  const step=(text,arrow='↓')=>`<div class="ovStep"><span aria-hidden="true">${arrow}</span>${text}</div>`;
  const result=text=>`<div class="ovResult">${text}</div>`;
  const labels={wait:'等待',run:'执行',transfer:'搬运'};
  const timeline=(title,rows,max)=>`<div class="ovTimeline"><b>${title}</b>
    <div class="ovLegend">${[...new Set(rows.flatMap(([, ...bars])=>bars.map(([,kind])=>kind)))].map(kind=>
      `<span><i class="${kind}"></i>${labels[kind]}</span>`).join('')}</div>
    ${rows.map(([label,...bars])=>
    `<div><span>${label}</span><div class="ovTrack">${bars.map(([n,kind])=>`<b class="${kind}" aria-label="${labels[kind]} ${n} 毫秒" style="width:${n/max*100}%">${n}</b>`).join('')}</div></div>`).join('')}</div>`;
  const scenes={
    storage:[
      ()=>pair(node('page','甲店 · Map','(42, 2) (42, 1)'),node('page','乙店 · Map','(42, 4)'))+
        step('Shuffle · 相同编号汇到一处')+result('Reduce 收到 42 → [2, 1, 4]')+step('按键求和')+result('商品 42　共 7 件'),
      ()=>result('行键 42　·　列键 sales:daily')+step('同一个单元格保留两个版本')+
        pair(node('server','昨天','5 件'),node('server','今天','7 件'))+step('按昨天的时间戳读取')+result('返回 5 件'),
      ()=>result('下单请求 · 购买最后 1 件')+step('协调者征询两组意见')+
        pair(node('server','库存组','准备成功'),node('server','订单组','拒绝提交'))+step('有一组拒绝，整笔中止')+result('库存仍为 1　·　没有新订单')
    ],
    models:[
      ()=>pair(node('page','RAG · 校刊','2016 年成立'),node('page','CoT · 例题','到达年份 − 成立年份'))+
        step('结合问题和已知资料')+result('到 2024 年，社团成立了几年？')+step('Transformer 逐词生成')+result('2024 − 2016 = 8 年'),
      ()=>result('当前位置的查询 Q')+step('匹配前文的键 K，汇总值 V')+
        `<div class="ovBlocks">${[7,2,11].map((n,i)=>`<div>逻辑块 ${i}<b>↓</b><strong>物理块 ${n}</strong>
        <span>${[1,2,3,4].map(k=>`<i>${4*i+k<=9?4*i+k:''}</i>`).join('')}</span></div>`).join('')}</div>`+
        step('每块容纳 4 个词元的 KV')+result('第 9 个词元 → 块 11 的第 1 格'),
      ()=>pair(node('chip','GPU 1','甲、乙的前半段'),node('chip','GPU 2','甲、乙的后半段'))+
        step('先在卡 1 执行，再交给卡 2')+
        timeline('等待与执行（毫秒）',[['独占',[20,'wait'],[10,'run']],['切分',[5,'wait'],[13,'run']]],30)+
        result('排队 + 执行　30 → 18 毫秒')
    ],
    chips:[
      ()=>result('两卡都读到输入 [2, 3]')+step('每张卡负责一列')+
        pair(node('chip','甲卡 · 第 1 列','2 × 4 + 3 × 5<br>= 23'),node('chip','乙卡 · 第 2 列','2 × 6 + 3 × 7<br>= 33'))+
        step('按列拼接')+result('[23, 33]'),
      ()=>result('输入 [2, 3] 拆成两份')+step('每张卡都为两列计算部分和')+
        pair(node('chip','甲卡 · 输入 2','2 × [4, 6]<br>= [8, 12]'),node('chip','乙卡 · 输入 3','3 × [5, 7]<br>= [15, 21]'))+
        step('同一位置相加')+result('[8 + 15, 12 + 21] = [23, 33]'),
      ()=>pair(node('chip','缓冲区 A','当前块供计算'),node('chip','缓冲区 B','下一块正搬入'))+
        step('同时开始')+timeline('两项工作共用一条时间轴（毫秒）',[['计算 A',[4,'run'],[3,'wait']],['搬入 B',[7,'transfer']]],7)+
        result('第 4 毫秒算完，第 7 毫秒可换块')
    ]
  };
  function content(c,i){
    return `<div class="ovScene">${scenes[c.id][i]()}</div><figcaption>${esc(c.panel.modes[i][1])}</figcaption>`;
  }
  function figure(c){
    const i=modes.get(c.id)||0;
    return `<section class="ovChart" id="${c.id}-diagram" data-point><h2>${esc(c.panel.title)}</h2>
      <div class="ovModes" role="group" aria-label="${esc(c.panel.title)}">${c.panel.modes.map(([label],j)=>
      `<button data-ov-mode="${j}" aria-pressed="${j===i}">${esc(label)}</button>`).join('')}</div>
      <figure id="${c.id}-scene" data-read-block aria-live="polite">${content(c,i)}</figure></section>`;
  }
  function change(button){
    const id=button.closest('article').dataset.chapter, i=Number(button.dataset.ovMode);
    modes.set(id,i);
    for(const btn of all('[data-ov-mode]',button.parentElement)) btn.setAttribute('aria-pressed',String(btn===button));
    $(id+'-scene').innerHTML=content(chapters.find(c=>c.id===id),i);
  }
  function render(c){
    const {terms,columns,rows}=c.panel;
    return `<div class="ovGuide">${figure(c)}
      <section id="${c.id}-terms" data-point><h2>高频术语</h2>
      <dl>${terms.map(([name,meaning],i)=>`<div data-read-block id="${c.id}-term-${i}"><dt>${esc(name)}</dt><dd>${esc(meaning)}</dd></div>`).join('')}</dl></section>
      <section id="${c.id}-papers" data-point><h2>论文对照</h2>
      <table aria-label="${esc(c.group)}论文对照"><thead><tr>${columns.map(s=>`<th scope="col">${esc(s)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([key,focus,limit])=>{
        const ref=chapters.find(p=>p.id===owner.get(key));
        return `<tr id="${c.id}-work-${ref.id}" data-read-block>
          <th scope="row"><button data-related="${key}" data-chapter="${ref.id}">${esc(chapterName(ref))}${icon('arrow')}</button></th>
          <td data-label="${esc(columns[1])}">${esc(focus)}</td><td data-label="${esc(columns[2])}">${esc(limit)}</td></tr>`;
      }).join('')}</tbody></table></section>
      <h2 class="ovExamples">算例与自测</h2></div>`;
  }
  function sections(c){
    const {title,terms,columns,rows,modes}=c.panel;
    return [['diagram',title,modes],['terms','高频术语',terms],['papers','论文对照',[columns,...rows]]]
      .map(([key,title,body])=>({id:c.id+'-'+key,title,body:body.flat().join(' ')}));
  }
  return {render,change,sections};
})();
