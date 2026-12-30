// Original Pages overview (e494f4e). The catalog and reader own the standalone route.
const rpcNetwork=(()=>{
  const papers=[
    ['04-k02','eRPC','两端软件 ↔ 普通网卡','把短请求交给另一个线程，可能比查表还慢。eRPC 让收包线程直接处理短请求，发送时让网卡直接取数，省去额外复制。'],
    ['05-k01','FaSST','事务协调者 ↔ 数据节点','沿指针远程读取可能需要多次往返。FaSST 用双边 RDMA 数据报把键发给远端 CPU，让它在本机查完再回复。批量通知网卡还能减少 PCIe 写入。'],
    ['06-k03','Breakwater','服务端队列 → 客户端','请求来得太快，服务端排队时间就会变长。服务端据此调整请求许可，随响应发回客户端，限制新请求。'],
    ['07-k03','NEBULA','网卡 → 缓存 → CPU 核','请求到达后还可能等待读内存。让接收缓冲区尽量留在 LLC，再把请求预取到目标核的 L1，减少主存争用和启动等待。'],
    ['08-k01','HydraRPC','两端 CPU ↔ CXL 共享区','两端直接读写共享对象，减少复制和序列化。发送方要保证接收方看到就绪标志时，数据已经可见。'],
    ['09-k01','NetRPC','客户端 → 交换机 → 服务器','多台机器同时上报数据，容易挤满通往服务器的链路。应用通过 RPC 接口指定求和等操作，让可编程交换机先聚合。']
  ];
  const terms=[
    ['CPU 与缓存','CPU 执行查表等指令。L1 是靠近核心的一级缓存，LLC 是末级缓存。缓存未命中时，可能要去主存取数据。'],
    ['内存 / 主存','这组论文里，主机内存通常指由 DRAM 构成的主存，存放索引、记录和收发缓冲区。缓冲区是暂存消息的一段内存。'],
    ['网卡 NIC 与 PCIe','网卡负责收发包，PCIe 是它连接主机的常用通道。CPU 可经 PCIe 写网卡的门铃寄存器，通知它有新任务。'],
    ['DMA 与 RDMA','直接内存访问（DMA）让网卡读写本机缓冲区，无需 CPU 逐字节复制。支持远程直接内存访问（RDMA）的网卡叫 RNIC，既能单边读写已授权的远端内存，也能双边收发消息。'],
    ['RPC 与 RTT','远程过程调用（RPC）让对方执行函数。一次请求发出到应答返回算一次往返，往返时间常写作 RTT。'],
    ['CXL 与 HDM','CXL 是处理器和设备之间的互连标准。HydraRPC 让两台主机通过 CXL 访问同一块主机管理的设备内存（HDM）。'],
    ['分布式事务','跨节点的多次操作要一起提交或一起放弃。例如下单要检查价格、扣库存。FaSST 用多次 RPC 完成读写、验证和复制。']
  ];
  const sections=[['rpc-summary','专题总结 · 通信路径'],['rpc-terms','高频术语'],['rpc-papers','六篇论文的关注点']];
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
  const tag=i=>`<span class="rpcTag" data-chapter="${papers[i][0].slice(0,2)}">${papers[i][0].slice(0,2)} ${papers[i][1]}</span>`;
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
  function page(){
    return `<article class="rpcSummary" data-chapter="rpc-summary">
      <div class="chapter" id="rpc-summary" data-point>
        <div class="breadcrumb"><button data-catalog>${icon('book')}专题总结　/　论文 04–09 ${icon('down')}</button></div>
        <h1>RPC 与分布式事务</h1>
        <p>查一次商品库存，消息怎么传、谁来查表、请求会在哪里排队？</p>
        <div class="rpcModes" role="group" aria-label="通信路径">${Object.entries(modes).map(([key,[label]])=>
          `<button data-rpc-mode="${key}" aria-pressed="${key===mode}">${label}</button>`).join('')}</div>
        <figure id="rpc-diagram" aria-live="polite" data-read-block>${diagram()}</figure>
      </div>
      <section id="rpc-terms" data-point><h2>高频术语</h2>
        <dl>${terms.map(([name,text],i)=>`<div data-read-block id="rpc-term-${i}"><dt>${name}</dt><dd>${text}</dd></div>`).join('')}</dl>
      </section>
      <section id="rpc-papers" data-point><h2>六篇论文的关注点</h2>
        <p>eRPC 和 FaSST 关注一次调用要做多少工作。请求多了，Breakwater 管发送量，NEBULA 管到达后的分派和取数。HydraRPC 改变传递方式，NetRPC 改变计算位置。</p>
        ${papers.map(([id,name,where,how],i)=>`<div class="rpcWork" id="rpc-work-${id.slice(0,2)}" data-read-block>
          <button data-related="${id}" aria-label="阅读 ${name} 对应讲解">${tag(i)}${icon('arrow')}</button>
          <div><h3>${where}</h3><p>${how}</p></div></div>`).join('')}
      </section>
      <div class="links"><button data-jump="rpc-summary">回到参考图</button><button data-related="04">开始读 eRPC ${icon('arrow')}</button></div>
    </article>`;
  }
  const toc=()=>`<div class="tocGroup" data-chapter="rpc-summary">${sections.map(([id,title],i)=>
    `<button class="navRecap" data-jump="${id}">${icon(['map','book','compare'][i])}${title}</button>`).join('')}</div>`;
  const searchEntry=group=>({id:'rpc-summary',type:'topic',label:'专题总结',title:group+' · 通信路径与六篇论文对照',
    body:['专题总结','高频术语',...terms.flat(),...papers.flat()].join(' ')});
  return {page,toc,switchMode,searchEntry};
})();
