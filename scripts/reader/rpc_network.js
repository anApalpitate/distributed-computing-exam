// Shared lesson links and data stay in the overview. Only the diagram changes modes.
const rpcNetwork=(()=>{
  const papers=['04','05','06','07','08','09'].map(id=>chapters.find(c=>c.id===id));
  const modes={
    all:['全图','蓝色实线经过网卡和交换机，紫色虚线经过 CXL 共享区。两条路径都能实现 RPC。图中编号对应六篇论文。'],
    send:['双边 RPC','A 发送商品编号 42，B 的 CPU 在本机查索引、取库存，再返回 3 件。FaSST 用一次往返完成这次查找，提交整笔事务还需要其他操作。'],
    read:['单边 RDMA','假设 A 只知道索引桶的位置，先读桶拿到记录地址（指针），再按地址读库存，需要两次往返。若已知记录地址，一次即可。B 的 CPU 无需逐次处理读取。'],
    cxl:['CXL 共享','A 在共享区写入请求，再发布就绪标志。B 读出请求并查库存，向共享区写回结果。这里仍有远程调用，传递请求和响应不需要网卡收发包。']
  };
  let mode='all';
  function chip(kind){
    const faces={
      cpu:'<path d="M8 10 31 2l25 9v17l-23 9-25-9Z" fill="currentColor"/><path d="M8 10 33 19l23-8v13l-23 9-25-9Z" fill="#fff" opacity=".34"/><path d="M8 10 31 2l25 9-23 9Z" fill="#e1ecff"/><path d="m16 10 15-5 17 6-15 5Z" fill="currentColor"/><path d="m23 8 16 6m-14 0 15-6M12 17l17 6m-17-2 17 6m8-4 15-6m-15 10 15-6" stroke="#fff" fill="none"/>',
      ram:'<path d="m3 16 48-12 10 17L13 34Z" fill="currentColor"/><path d="m13 31 46-12" stroke="#e5b461" stroke-width="3"/><path d="m3 16 48-12 9 14-48 12Z" fill="#fff" opacity=".38"/>'+[0,1,2,3,4].map(i=>`<path transform="translate(${9*i} ${-2.25*i})" d="m8 17 7-2 5 9-7 2Z" fill="currentColor"/>`).join(''),
      nic:'<path d="M5 12 41 2l18 11v13L23 37 5 25Z" fill="currentColor"/><path d="M5 12 41 2l18 11-36 11Z" fill="#fff" opacity=".55"/><path d="m18 12 17-5 11 6-17 5Z" fill="currentColor"/><path d="m25 30 31-10" stroke="#ffd281" stroke-width="4"/><path d="m7 17 13 8v8L7 24Z" fill="#233956"/><path d="m10 21 7 4" stroke="#92f9d8" stroke-width="2"/>',
      hub:'<path d="M2 12 21 3l41 10v13l-20 10L2 25Z" fill="currentColor"/><path d="M2 12 21 3l41 10-20 10Z" fill="#fff" opacity=".53"/><path d="M42 23v13l20-10V13Z" fill="#152a48" opacity=".45"/><path d="m18 11 18 4-4-4m14 4-19-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6"/>'+[0,1,2,3,4].map(i=>`<path transform="translate(${7*i} ${1.9*i})" d="m5 17 5 1v5l-5-1Z" fill="#eef5ff"/>`).join('')
    };
    return `<svg class="rpcChip" viewBox="0 0 64 40" aria-hidden="true">${faces[kind]}</svg>`;
  }
  const tag=i=>{
    const c=papers[i];
    return `<span class="rpcTag" data-chapter="${c.id}">${c.id} ${esc(c.name)}</span>`;
  };
  function host(remote){
    const skip=remote&&mode==='read',shared=mode==='cxl',overview=mode==='all';
    return `<div class="rpcHost ${remote?'rpcB':'rpcA'}">
      <b>${remote?'B　数据节点':'A　发起端'}</b>
      <div class="rpcDevice ${skip?'inactive':''}">${chip('cpu')}<strong>CPU</strong>
        ${overview?tag(remote?1:0):`<small>${remote?(skip?'无需逐次处理':'本地查表'):mode==='read'?'按地址读取':'查商品 42'}</small>`}</div>
      <div class="rpcBus ${skip?'inactive':''}">${remote&&overview?tag(3):'L1 ↔ LLC'}</div>
      <div class="rpcDevice">${chip('ram')}<strong>主存 DRAM</strong><small>${remote?'索引与库存':'本地缓冲区'}</small></div>
      <div class="rpcBus ${shared?'inactive':''}">PCIe · DMA</div>
      <div class="rpcDevice ${shared?'inactive':''}">${chip('nic')}<strong>${mode==='read'||mode==='send'?'网卡 RNIC':'网卡 NIC'}</strong><small>${shared?'未用于传输':remote?'收请求 · 回包':'发请求 · 收包'}</small></div>
    </div>`;
  }
  function diagram(){
    const middle={
      all:`${tag(2)}<div class="rpcQueue" aria-hidden="true"></div>服务端排队<small>← 返回许可</small>`,
      send:'<strong>一次往返</strong><span>查库存 →</span><span>← 返回 3 件</span>',
      read:'<strong>两次往返</strong><span>读索引桶 →</span><span>← 返回指针</span><span>读记录 →</span><span>← 返回 3 件</span>',
      cxl:'<strong>共享区读写</strong><span>A 写入请求</span><span>B 读取并执行</span><span>B 写回结果</span><span>A 读取结果</span>'
    };
    return `<div class="rpcScene" data-mode="${mode}">${host(false)}
      <div class="rpcMiddle">
        <div class="rpcCxl">${chip('ram')}<strong>CXL 共享区</strong>${tag(4)}</div>
        <div class="rpcFeedback">${middle[mode]}</div>
        <div class="rpcNet">${chip('hub')}<strong>交换机</strong>${mode==='all'?tag(5):'<small>转发数据包</small>'}</div>
      </div>${host(true)}</div><figcaption>${modes[mode][1]}</figcaption>`;
  }
  function switchMode(next){
    if(!Object.hasOwn(modes,next)) return;
    mode=next;
    for(const btn of all('[data-rpc-mode]',paper)) btn.setAttribute('aria-pressed',String(btn.dataset.rpcMode===mode));
    $('rpc-diagram').innerHTML=diagram();
  }
  function render(){
    return `<div class="rpcSummary"><div class="rpcModes" role="group" aria-label="通信路径">${Object.entries(modes).map(([key,[label]])=>
          `<button data-rpc-mode="${key}" aria-pressed="${key===mode}">${label}</button>`).join('')}</div>
        <figure id="rpc-diagram" aria-live="polite" data-read-block>${diagram()}</figure></div>`;
  }
  return {render,switchMode};
})();
