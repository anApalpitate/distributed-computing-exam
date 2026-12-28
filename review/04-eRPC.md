# 04　eRPC：通用数据中心远程调用

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/04-eRPC.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/04-eRPC.md)

[Datacenter RPCs can be General and Fast](../essays/%E6%96%87%E7%8C%AE4%20NSDI_Datacenter%20RPCs%20can%20be%20General%20and%20Fast.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**eRPC 在普通 CPU 上用用户态包处理实现通用高速 RPC。** 小请求看消息率与延迟，大消息看带宽。常见的短处理程序可直接在调度线程运行，长任务交给后台线程。会话信用限制未确认包数，发送端还需处理拥塞与丢包。它能在允许丢包的以太网上运行。

## 第二层　原理讲解

<a id="04-k01"></a>

### 1. 为什么要强调通用？

数据中心有两类差异很大的流量。键值查询可能只传几十字节，备份却要搬大量数据。如果为每项服务单独定制交换机或网卡，应用换环境时需要改动许多代码。eRPC 将通信机制放入通用库，让应用只负责发出调用和处理请求。它同时考虑普通有损以太网和无损网络。〔第 2–4 页〕

<a id="04-k02"></a>

### 2. 短请求为什么适合直接处理？

一个端点通过事件循环处理收发和回调。想象只有一次哈希查找的小请求，转给其他线程的排队和交接成本可能已经接近查找本身。直接在调度线程处理可以减少交接；若回调需要长时间计算，就会耽误其他请求的收发，应转给后台线程。〔第 4–5 页〕

<a id="04-k03"></a>

### 3. 零拷贝发送为什么涉及所有权？

如果协议库在返回发送调用前复制了消息，应用随后改写原缓冲区不会影响副本。取消这次复制后，网卡可能还要读原数据，出现丢包时也可能需要重发。因此双方必须明确缓冲区由谁控制、到什么时候才能复用。零拷贝减少额外的数据搬运，仍然需要消息头和生命周期管理。〔第 6–7 页〕

<a id="04-k04"></a>

### 4. 一条会话能够发多少包？

信用相当于发送端手中的有限名额。每发出一个需要确认的包，就会占用一个名额。控制未确认包数量，一方面保护接收队列里的描述符，另一方面限制单一会话在网络中堆积的数据。信用计算针对包的数量，一个大消息可能拆成多个包。〔第 7–8 页〕

<a id="04-k05"></a>

### 5. 为什么还要拥塞控制和恢复？

很多会话同时向一个端点发送时，即使各自遵守窗口，共享链路仍可能出现排队。发送速率控制处理这种竞争，丢包恢复处理不完整的传输。论文简化了乱序包的处理，将其按丢失对待。评价时需要分开看小消息延迟、单位时间完成的调用数和大消息带宽。〔第 8–11 页〕

**同学补充 · 例解**　多包响应由谁推动？服务端先返回第一包，客户端再用 RFR（Request-for-Response）请求后续包。这样客户端能控制发包节奏，代价是多包响应最多增加一个 RTT。〔第 8 页，图 3〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。以通用 CPU 和普通网络实现高性能 RPC。关注短处理函数、会话信用和客户端驱动的报文交换如何共同控制开销。 [原文第 8 页](../markdown/04-eRPC.md#p8) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 追踪一次远程函数调用</summary>

客户端打包 → 按信用发出 → 远端执行处理函数 → 客户端收齐响应

**本地调用和远程调用差在哪里**　写下“查价格(商品号)”时，普通函数能直接读本进程内存。远程过程调用 RPC 看起来也像一个函数，实际要把商品号装成请求，通过网卡送给另一台电脑，由对方执行，再把价格送回来。发起者叫客户端，处理者叫服务端。请求和响应合起来才是一次完整调用，发送成功不等于对方已经处理成功。

**消息和包不能混着数**　消息是应用想传的一段完整内容。链路一次能装的数据有限，大消息要切成多个包。一个查价格请求可能只有一个包，返回整本商品目录却可能需要几百个包。会话是两个端点之间持续存在的通信关系，里面可以先后跑多次 RPC。管理会话、管理调用和管理包属于不同层次。

**什么叫快**　延迟问一个人等多久，吞吐问单位时间总共完成多少，带宽问每秒能运多少比特。假设同时有 100 个请求，每个都耗时 10 微秒，理想情况下每 10 微秒能完成 100 个。平均完成间隔只有 0.1 微秒，单个用户依旧等了 10 微秒。因此不能拿每秒调用次数的倒数直接作为单次延迟。

**让谁负责收发**　调度线程就像负责接单和分派的店员，它不断查看新包、处理响应、检查超时。若查价只需要从内存读一个值，直接做完更快。若订单需要复杂计算，店员一直算账，后来的人都得等。把长任务交给工作线程要付一次交接成本，却能保持接单台畅通。

**信用到底是什么**　假设约定同时最多有四个包还没收到确认。客户端连续发四个后暂时没有额度；确认两个，便能继续发两个。它限制的是路上及尚未确认的工作，不是说整段会话只能发四包。若没有这个限制，发送方可能把接收端准备好的空间瞬间填满。

**客户端为何还要主动要响应**　单包请求收到响应便可结束。对于多包响应，服务端先回首包，客户端知道还有余下数据时再发出 RFR。这样客户端能掌握节奏，代价是可能多一轮来回。这里 RTT 指从一端发出信息直到对应反馈回来的一段往返时间。报文越小，额外一轮的相对开销越值得注意。

</details>

<details>
<summary>概念与易混点 · 普通数据中心网络能否同时做好小请求和大消息？</summary>

小 RPC 的瓶颈常在每次调用固定花掉的 CPU 周期，大消息则更容易受带宽和复制影响。eRPC 用通用 CPU 和普通网卡处理两类负载，还要兼顾拥塞、丢包与规模扩展。

**Rpc 端点**　用户线程拥有网络收发队列和事件循环，反复处理到达的包、发送任务和超时事件。

**Session**　两个端点之间的一对一通信关系。每个会话的信用限制未确认包数，避免发送方无限制地占用接收缓冲。

**处理函数**　程序员可指定在调度线程或工作线程执行。短任务就地处理能省去跨线程移交，长任务交给后台能保持收发循环及时运转。

**发送请求**　客户端根据可用信用发出请求包。多包请求不能一次无约束地灌入网络，需要根据反馈继续发送。

**执行服务**　服务器收到完整请求后运行处理函数。长函数若一直占着调度线程，其他包以及拥塞反馈都会被拖延。

**取回响应**　服务端对客户端的包做出响应。多包响应的首包回来后，客户端通过 RFR 请求后续响应包。这样发送节奏主要由客户端控制，也简化了重传状态管理。

**三个响应包**　请求只占一个包，结果需要三个包。服务器先返回第一包，客户端再发出获取剩余两包的请求。把响应也纳入客户端控制后，客户端可以根据自己的接收能力安排后续发送。

**指标别混用**　单核每秒约一千万次小 RPC 和大消息发送 75 Gbps 来自不同微基准。前者看消息率，后者看带宽。Raft 复制延迟又是应用层指标。

</details>

<details>
<summary>自测 · 让所有处理函数都在调度线程运行会更快吗？</summary>

长任务会阻塞包处理，增加其他请求的尾延迟。选择线程时要同时考虑交接开销与阻塞成本。

</details>

对照练习　[补043](#04-s043) · [补051](#04-s051) · [补052](#04-s052) · [补054](#04-s054) · [补343](#04-s343) · [补344](#04-s344) · [补345](#04-s345)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="04-q01"></a>

**1. 什么条件最能体现 eRPC 的通用性？**

- A. 必须改写交换机程序
- B. 只接受固定长度的读操作
- C. 可在普通 CPU 和有损以太网上工作
- D. 只允许无损网络

<details>
<summary>查看答案与依据 · 04-q01</summary>

### 04-q01　**答案 C**

其主张是通用软件也可以很快，绑定特定网络条件会缩小适用范围。

[原文第 2–4 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [重答本题](#04-q01)

</details>

<a id="04-q02"></a>

**2. 长计算占住事件循环时，首先应怎样调整？**

- A. 让长计算阻塞到下一次轮询
- B. 把长处理程序交给后台线程
- C. 把所有处理函数改成同步执行
- D. 只增加单个会话的发送信用

<details>
<summary>查看答案与依据 · 04-q02</summary>

### 04-q02　**答案 B**

调度线程还要推进其他会话，长回调会使通信停顿。后台线程能让事件循环继续运行。

[原文第 4–5 页](../markdown/04-eRPC.md#p4) · [回看原理](#04-k02) · [重答本题](#04-q02)

</details>

<a id="04-q03"></a>

**3. 异步发送后立即覆写原消息有什么风险？**

- A. 已排队的消息会自动获得独立副本
- B. 尚未完成的发送或重传可能读取新内容
- C. 仅会改变接收端的超时阈值
- D. 发送函数一返回，网卡就必定已读完

<details>
<summary>查看答案与依据 · 04-q03</summary>

### 04-q03　**答案 B**

直接引用原数据延长了缓冲区的有效期，提交发送和完成发送是两个时刻。

[原文第 6–7 页](../markdown/04-eRPC.md#p6) · [回看原理](#04-k03) · [重答本题](#04-q03)

</details>

<a id="04-q04"></a>

**4. 会话信用直接限制什么？**

- A. 应用可注册的函数数
- B. 整个数据中心的节点数
- C. 尚未确认的在途包数
- D. 服务器总线程数

<details>
<summary>查看答案与依据 · 04-q04</summary>

### 04-q04　**答案 C**

信用约束通信窗口。把它理解为服务线程数就混淆了网络资源和计算资源。

[原文第 7–8 页](../markdown/04-eRPC.md#p7) · [回看原理](#04-k04) · [重答本题](#04-q04)

</details>

<a id="04-q05"></a>

**5. 每条会话都遵守信用限制，为什么还要控制发送速率？**

- A. 一个会话就能获知整条路径的实时负载
- B. 多个会话可能争用同一条链路
- C. 窗口保证所有包按序到达
- D. 信用只对小消息生效

<details>
<summary>查看答案与依据 · 04-q05</summary>

### 04-q05　**答案 B**

单会话约束无法独自消除多路流量叠加造成的拥塞。

[原文第 8–11 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k05) · [重答本题](#04-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么要强调通用？　[回看原理](#04-k01)

<a id="04-s043"></a>

**补043　eRPC 对网络环境的要求是什么？**

- A. 有损以太网和无损网络均可
- B. 仅 FPGA 网络
- C. 仅无损网络
- D. 仅可编程交换机

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">eRPC is a new general-purpose remote procedure call (RPC) library that offers performance comparable to specialized systems, while running on commodity CPUs in traditional datacenter networks based on either <strong>lossy Ethernet or lossless</strong> fabrics.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s043)

</details>

<a id="04-s044"></a>

**补044　小消息性能重点看什么？**

- A. 链路长度
- B. 消息率
- C. 压缩率
- D. 最大文件大小

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">eRPC performs well in three key metrics: <strong>message rate for small</strong> messages; bandwidth for large messages; and scalability to a large number of nodes and CPU cores.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s044)

</details>

<a id="04-s045"></a>

**补045　大消息性能重点看什么？**

- A. 连接建立次数
- B. 键分布
- C. 线程总数
- D. 带宽

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">eRPC performs well in three key metrics: message rate for small messages; <strong>bandwidth for large</strong> messages; and scalability to a large number of nodes and CPU cores.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s045)

</details>

<a id="04-s047"></a>

**补047　eRPC 论文测得的单核大消息发送速率为多少？**

- A. 10 Gbps
- B. 400 Gbps
- C. 75 Gbps
- D. 25 Gbps

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">In microbenchmarks, one CPU core can handle up to 10 million small RPCs per second, or send large messages at <strong>75 Gbps</strong>. We port a production-grade implementation of Raft state machine replication to eRPC without modifying the core Raft source code.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s047)

</details>

<a id="04-s048"></a>

**补048　论文移植了哪种复制协议的生产实现？**

- A. Zab
- B. Raft
- C. Paxos
- D. Viewstamped Replication

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We port a production-grade <strong>implementation of Raft</strong> state machine replication to eRPC without modifying the core Raft source code. We achieve 5.5 μs of replication latency on lossy Ethernet, which is faster than or comparable to specialized replication systems that use programmable switches, FPGAs, or RDMA.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s048)

</details>

<a id="04-s049"></a>

**补049　有损以太网上测得的复制延迟约为多少？**

- A. 550 纳秒
- B. 5.5 微秒
- C. 55 微秒
- D. 5.5 毫秒

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We achieve <strong>5.5 μs</strong> of replication latency on lossy Ethernet, which is faster than or comparable to specialized replication systems that use programmable switches, FPGAs, or RDMA.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s049)

</details>

<a id="04-s056"></a>

**补056　eRPC 希望在哪两个维度扩展规模？**

- A. 节点和 CPU 核数
- B. 页表和缓存行
- C. 磁盘和文件数
- D. 租户和表数量

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">eRPC performs well in three key metrics: message rate for small messages; bandwidth for large messages; and scalability to a large number of <strong>nodes and CPU cores</strong>.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s056)

</details>

<a id="04-s349"></a>

**补349　按 75 Gbps 理想连续发送 2 秒，可传多少十进制 GB？**

- A. 18.75
- B. 600
- C. 150
- D. 9.375

<details>
<summary>核对答案与原文</summary>

**答案 A**　每字节 8 比特，75×2÷8＝18.75。忽略协议开销。

<p lang="en">In microbenchmarks, one CPU core can handle up to 10 million small RPCs per second, or send large messages at <strong>75 Gbps</strong>. We port a production-grade implementation of Raft state machine replication to eRPC without modifying the core Raft source code.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s349)

</details>

<a id="04-s350"></a>

**补350　按每秒一千万次计算，平均完成间隔为多少？**

- A. 1 毫秒
- B. 10 微秒
- C. 1 微秒
- D. 100 纳秒

<details>
<summary>核对答案与原文</summary>

**答案 D**　1 秒除以一千万为 100 纳秒，这是吞吐的倒数，不是单次端到端延迟。

<p lang="en">In microbenchmarks, one CPU core can handle up to <strong>10 million small</strong> RPCs per second, or send large messages at 75 Gbps. We port a production-grade implementation of Raft state machine replication to eRPC without modifying the core Raft source code.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s350)

</details>

<a id="04-s351"></a>

**补351　移植 Raft 时论文如何对待其核心代码？**

- A. 换成 Paxos
- B. 保留核心逻辑
- C. 全部移入网卡
- D. 删除复制逻辑

<details>
<summary>核对答案与原文</summary>

**答案 B**　替换通信部分也能让已有复制应用使用 eRPC。

<p lang="en">We port a production-grade implementation of Raft state machine replication to eRPC <strong>without modifying the core</strong> Raft source code. We achieve 5.5 μs of replication latency on lossy Ethernet, which is faster than or comparable to specialized replication systems that use programmable switches, FPGAs, or RDMA.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s351)

</details>

<a id="04-s352"></a>

**补352　比较两套系统处理每次仅几十字节的调用能力，优先选哪项指标？**

- A. 每包最大长度
- B. 进程代码行数
- C. 每盘容量
- D. 每秒完成调用数

<details>
<summary>核对答案与原文</summary>

**答案 D**　小消息主要受每次调用的固定成本影响。

<p lang="en">eRPC performs well in three key metrics: <strong>message rate for small</strong> messages; bandwidth for large messages; and scalability to a large number of nodes and CPU cores.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k01) · [返回本题](#04-s352)

</details>

### 2. 短请求为什么适合直接处理？　[回看原理](#04-k02)

<a id="04-s052"></a>

**补052　在调度线程上执行长处理函数有什么风险？**

- A. 关闭网卡队列
- B. 阻塞其他调度工作
- C. 使会话变为单向
- D. 降低 MTU

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">This latter approach suffers from two drawbacks when executing <strong>long request handlers</strong>: First, such handlers block other dispatch processing, increasing tail latency.</p>

[原文第 5 页](../markdown/04-eRPC.md#p5) · [回看原理](#04-k02) · [返回本题](#04-s052)

</details>

<a id="04-s053"></a>

**补053　长耗时请求可采用什么执行方式？**

- A. 阻塞所有端点
- B. 只在客户端执行
- C. 后台执行
- D. 在交换机执行

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">It handles packet loss, congestion, and <strong>background request execution</strong>. In microbenchmarks, one CPU core can handle up to 10 million small RPCs per second, or send large messages at 75 Gbps.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k02) · [返回本题](#04-s053)

</details>

<a id="04-s346"></a>

**补346　只需几百纳秒的处理函数通常放在哪？**

- A. 远端客户端
- B. 独立进程
- C. 调度线程
- D. 存储线程

<details>
<summary>核对答案与原文</summary>

**答案 C**　直接执行省去跨线程交接，短任务阻塞时间也较小。

<p lang="en">In typical use cases, handlers that require up to a <strong>few hundred nanoseconds</strong> use dispatch threads, and longer handlers use worker threads. 3.3 Evaluation clusters Table 1 shows the clusters used in this paper.</p>

[原文第 5 页](../markdown/04-eRPC.md#p5) · [回看原理](#04-k02) · [返回本题](#04-s346)

</details>

<a id="04-s347"></a>

**补347　调度线程被长函数占用，客户端还可能迟迟收不到什么？**

- A. 拥塞反馈
- B. 磁盘快照
- C. 时钟授时
- D. 地址租约

<details>
<summary>核对答案与原文</summary>

**答案 A**　收发循环得不到运行机会，反馈也随之延迟。

<p lang="en">Second, they <strong>prevent rapid server-to-client</strong> congestion feedback, since the server might not send packets while running user code. Striking a balance, eRPC allows running request handlers in both dispatch threads and worker threads: When registering a request handler, the programmer specifies whether the handler should run in a dispatch thread.</p>

[原文第 5 页](../markdown/04-eRPC.md#p5) · [回看原理](#04-k02) · [返回本题](#04-s347)

</details>

### 3. 零拷贝发送为什么涉及所有权？　[回看原理](#04-k03)

<a id="04-s055"></a>

**补055　减少发送路径数据复制的技术是什么？**

- A. 逐包序列化
- B. 零拷贝发送
- C. 双重缓冲复制
- D. 磁盘中转

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">This includes (1) common-case optimizations that improve eRPC’s performance for our target workloads by up to 66%; (2) techniques that enable <strong>zero-copy transmission</strong> in the presence of retransmissions, node failures, and rate limiting; and (3) a scalable implementation whose NIC memory footprint is independent of the number of nodes in the cluster.</p>

[原文第 3 页](../markdown/04-eRPC.md#p3) · [回看原理](#04-k03) · [返回本题](#04-s055)

</details>

<a id="04-s353"></a>

**补353　发送大块数据时想减少重复搬运，最直接优化哪一步？**

- A. 避免中间缓冲复制
- B. 拆成逐字节请求
- C. 增加应用层副本
- D. 增加线程切换

<details>
<summary>核对答案与原文</summary>

**答案 A**　零拷贝针对额外数据复制，网络本身仍需传输。

<p lang="en">This includes (1) common-case optimizations that improve eRPC’s performance for our target workloads by up to 66%; (2) techniques that enable <strong>zero-copy transmission</strong> in the presence of retransmissions, node failures, and rate limiting; and (3) a scalable implementation whose NIC memory footprint is independent of the number of nodes in the cluster.</p>

[原文第 3 页](../markdown/04-eRPC.md#p3) · [回看原理](#04-k03) · [返回本题](#04-s353)

</details>

<a id="04-s355"></a>

**补355　论文用什么减少页映射相关开销？**

- A. 禁用内存映射
- B. 重复序列化
- C. 压缩包头
- D. 大页

<details>
<summary>核对答案与原文</summary>

**答案 D**　原实现使用 2 MB 大页，同等容量所需页数更少。

<p lang="en">The footprint of on-NIC page table entries required for eRPC is negligible because we use <strong>2 MB hugepages</strong> [25]. As discussed in Section 4.3.1, eRPC’s RQs must have sufficient descriptors for all connected sessions.</p>

[原文第 14 页](../markdown/04-eRPC.md#p14) · [回看原理](#04-k03) · [返回本题](#04-s355)

</details>

### 4. 一条会话能够发多少包？　[回看原理](#04-k04)

<a id="04-s050"></a>

**补050　一个 session 连接哪些实体？**

- A. 两个存储分区
- B. 两个 Rpc 端点
- C. 全部客户端
- D. 一组交换机

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">A session is a <strong>one-to-one connection</strong> between two Rpc endpoints, i.e., two user threads. The client endpoint of a session is used to send requests to the user thread at the other end.</p>

[原文第 5 页](../markdown/04-eRPC.md#p5) · [回看原理](#04-k04) · [返回本题](#04-s050)

</details>

<a id="04-s051"></a>

**补051　一条 eRPC 消息拆成多个包发送，判断会话信用是否耗尽时，应统计哪个量？**

- A. 消息总字节数
- B. 每秒新建连接数
- C. 注册线程数
- D. 未确认的数据包数

<details>
<summary>核对答案与原文</summary>

**答案 D**　一份信用对应一个包。多包消息可能占用多份信用，收到确认后才可复用相应名额。

<p lang="en">4.3.1 Session credits eRPC limits the number of <strong>unacknowledged packets</strong> on a session for two reasons. First, to avoid dropping packets due to an empty RQ with no descriptors, the number of packets that may be sent to an Rpc must not exceed the size of its RQ (|RQ|).</p>

[原文第 8 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k04) · [返回本题](#04-s051)

</details>

<a id="04-s348"></a>

**补348　某会话信用上限为 8，仍有 6 包未确认，最多可再发几包？**

- A. 2
- B. 6
- C. 8
- D. 14

<details>
<summary>核对答案与原文</summary>

**答案 A**　信用按未确认包计算，剩余额度为 8 减 6。

<p lang="en">4.3.1 Session credits eRPC limits the number of <strong>unacknowledged packets</strong> on a session for two reasons. First, to avoid dropping packets due to an empty RQ with no descriptors, the number of packets that may be sent to an Rpc must not exceed the size of its RQ (|RQ|).</p>

[原文第 8 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k04) · [返回本题](#04-s348)

</details>

<a id="04-s354"></a>

**补354　一个客户端端点分别连接三个不同服务端端点，至少建立几个一对一会话？**

- A. 2
- B. 6
- C. 1
- D. 3

<details>
<summary>核对答案与原文</summary>

**答案 D**　每对端点对应一个会话，三个对端需三条关系。

<p lang="en">A session is a <strong>one-to-one connection</strong> between two Rpc endpoints, i.e., two user threads. The client endpoint of a session is used to send requests to the user thread at the other end.</p>

[原文第 5 页](../markdown/04-eRPC.md#p5) · [回看原理](#04-k04) · [返回本题](#04-s354)

</details>

### 5. 为什么还要拥塞控制和恢复？　[回看原理](#04-k05)

<a id="04-s046"></a>

**补046　客户端驱动协议将限速开销放在哪一端？**

- A. 服务端
- B. 交换机
- C. 客户端
- D. 两端均分

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">A client-driven protocol also <strong>shifts the overhead of rate limiting</strong> entirely to clients, freeing server CPU that is often more valuable. 5.1 Protocol messages Figure 3 shows the packets sent with C = 2 for a small single-packet RPC, and for an RPC whose request and response require three packets each.</p>

[原文第 8 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k05) · [返回本题](#04-s046)

</details>

<a id="04-s054"></a>

**补054　客户端驱动协议中服务端何时发包？**

- A. 定时广播
- B. 响应客户端的包
- C. 等待全局屏障
- D. 空闲时主动推送

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">For simplicity, we chose a simple <strong>client-driven protocol</strong>, meaning that each packet sent by the server is in response to a client packet. A client-driven protocol has fewer “moving parts” than a protocol in which both the server and client can independently send packets.</p>

[原文第 8 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k05) · [返回本题](#04-s054)

</details>

<a id="04-s343"></a>

**补343　客户端收到多包响应的第一包后，靠什么触发后续包？**

- A. 广播请求
- B. RFR
- C. 定时心跳
- D. 重新建连

<details>
<summary>核对答案与原文</summary>

**答案 B**　RFR 表示请求后续响应，保持客户端驱动。

<p lang="en">Only the client maintains Client Server Client Server Single-packet RPC Three-packet RPC Credit return Request data Response data <strong>Request-for-response</strong> Figure 3: Examples of eRPC’s wire protocol, with 2 credits/session.</p>

[原文第 8 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k05) · [返回本题](#04-s343)

</details>

<a id="04-s344"></a>

**补344　RFR 机制给多包响应最多引入多少额外往返延迟？**

- A. 一个 RTT
- B. 三个 RTT
- C. 每字节一个 RTT
- D. 没有额外延迟

<details>
<summary>核对答案与原文</summary>

**答案 A**　第一包返回后再请求余下部分，多了一轮交互。

<p lang="en">This increases the latency of multi-packet responses by <strong>up to one RTT</strong>. This is a fundamental drawback of clientdriven protocols; in practice, we found that the added latency is less than 20% for responses with four or more packets.</p>

[原文第 8 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k05) · [返回本题](#04-s344)

</details>

<a id="04-s345"></a>

**补345　论文中 CR 和 RFR 控制包各有多大？**

- A. 1 MB
- B. 16 字节
- C. 64 KB
- D. 16 KB

<details>
<summary>核对答案与原文</summary>

**答案 B**　小控制包只用于多包 RPC，减少额外传输量。

<p lang="en">CRs and RFRs are <strong>tiny 16 B packets</strong>, and are sent only for large multi-packet RPCs. The additional overhead of sending these tiny packets is small with userspace networking that our protocol is designed for, so we do not attempt complex optimizations such as cumulative CRs or RFRs.</p>

[原文第 8 页](../markdown/04-eRPC.md#p8) · [回看原理](#04-k05) · [返回本题](#04-s345)

</details>

<a id="04-s356"></a>

**补356　为何只有基础 DPDK 包接口还不足以直接提供通用 RPC？**

- A. 必须使用专用 FPGA
- B. 不允许用户态程序
- C. 只能读取磁盘
- D. 还需处理不可靠收发

<details>
<summary>核对答案与原文</summary>

**答案 D**　包收发接口并不自动提供请求匹配、丢包恢复等上层功能。

<p lang="en">Low-level interfaces such as DPDK [24] are fast, but lack features required by general applications (e.g., <strong>DPDK provides only</strong> unreliable packet I/O.) On the other hand, full-fledged networking stacks such as mTCP [35] leave significant performance on the table.</p>

[原文第 2 页](../markdown/04-eRPC.md#p2) · [回看原理](#04-k05) · [返回本题](#04-s356)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
