# 07　NEBULA：面向微秒级 RPC 的服务器架构

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/07-NEBULA.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/07-NEBULA.md)

[The NEBULA RPC-Optimized Architecture](../essays/%E6%96%87%E7%8C%AE7%20ISCA2020_The%20NEBULA%20RPC-Optimized%20Architecture.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**NEBULA 关注包到达服务器后，数据怎样尽快到达处理它的 CPU 核。** 在末级缓存（LLC）管理网络缓冲区，减少内存控制器排队；网卡向目标核提供预取提示，把 RPC 载荷提前带进 L1。前者缓解带宽争用，后者减少开始执行时的访存等待。

## 第二层　原理讲解

<a id="07-k01"></a>

### 1. 网络带宽更高，尾延迟为何反而可能上升？

假设请求本身只做一次很短的内存查询。网络能在短时间交付更多请求，网卡写入的数据与应用读取的数据便可能同时争用内存系统。即使链路没有满，内存控制器前排队也会拉长响应时间。这对微秒级 RPC 尤为明显，因为访存等待占整个请求的比例更大。〔第 1–3 页〕

<a id="07-k02"></a>

### 2. 请求为什么不宜简单地固定分给各核？

若两个核心分别有独立的等待队列，一边可能恰好遇到几个很慢的请求，另一边却提前空闲。即使总负载看似合理，排错队的请求也可能超过尾延迟目标。分配请求时需要兼顾各核排队情况，并在确定目标核后尽早把相应的数据送到它附近。〔第 3–5 页〕

<a id="07-k03"></a>

### 3. 所有客户都需要各自的一整套缓冲区吗？

论文利用 RPC 的请求边界和统一接收端点，共同管理活跃网络缓冲区。对有严格延迟目标的服务，允许等待的有效请求数量本就有限，因此可以估计真正需要的缓冲区大小。把这部分活跃数据尽量留在 LLC，能减少它们反复经过主存造成的流量。〔第 5–7 页〕

**同学补充 · 例解**　一条请求占几个槽？每槽 64 字节，130 字节要向上取整到 3 槽。每槽用一位记录占用状态，所以管理 1024 个槽只需 128 字节的位向量，另计指针等状态。〔第 7 页〕

<a id="07-k04"></a>

### 4. 只告诉核心请求在哪里，为什么还不够？

请求通知可以只含地址，但 CPU 真正开始处理时仍需把内容取来。NEBULA 将载荷基址和长度作为提示交给目标核的 L1 缓存控制器。当核心执行前一条请求时，下一条的内容已经可以预取。这里提前搬运的是请求数据，应用的处理逻辑仍由 CPU 执行。〔第 7–8 页〕

<a id="07-k05"></a>

### 5. 为什么允许核心前面短暂排两项工作？

如果分到请求就必须立刻运行，预取几乎没有提前量。论文让前端可以排两项工作，为第二项预取留出处理第一项的时间。队列也不能无限加深，否则又可能引入负载不均。研究以周期级仿真评估这些设计，推广其结果时需注意工作负载和平台假设。〔第 7–10 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。网络流量会在内存层次产生排队。NEBULA 在 LLC 管理网络缓冲区，并把 RPC 数据送入目标核 L1，分别缓解内存控制器排队和启动延迟。 [原文第 8 页](../markdown/07-NEBULA.md#p8) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 沿着数据走进一台服务器</summary>

网卡分配接收槽 → 缓冲区尽量留在 LLC → 目标核提前取得载荷 → 处理后释放槽位

**从网线到处理器之间还有什么**　网卡也叫 NIC，负责收发网络包。处理器核心负责真正执行查询。两者之间还隔着多层存储。主存 DRAM 像容量大的库房，离核心最近的一级缓存 L1 像手边的工作台，末级缓存 LLC 则像多个工作台共用的备料区。离核心越近通常越快，但能放下的数据也越少。

**缓存行为什么重要**　即使程序只读一个字节，硬件常按一小段连续地址搬运数据，这一段叫缓存行。论文中的接收缓冲以 64 字节为一槽，方便对应缓存块。150 字节请求需要三个槽，第三槽只用了 22 字节。管理缓冲区时要预留三个完整槽，不能让下一个请求覆盖最后的零头。

**速度快的网卡也会带来麻烦**　请求在缓存里通常只停留很短时间，核心用过就可以把相应空间重新分给别人。如果网络数据不断占据新位置，会把还要反复访问的应用数据挤出去。被修改过而没有同步到下一层的内容叫脏数据，逐出时还可能要写回主存。于是一次接收可能间接引出多次主存访问。

**谁在内存控制器前排队**　应用查键值表需要读取主存，被逐出的缓存块也需要写回。它们都要经过内存控制器。就像两个入口的车辆汇入一条窄路，即使墙外的网络更快，内部等待也可能更长。论文希望尽可能让接收区在 LLC 中循环利用，让应用少和网卡产生的流量争用。

**一张位图怎样管空间**　设连续五个槽的占用情况是 11000，1 表示占用。新请求需要两个连续空槽，可占用第三、第四槽，得到 11110。处理完第一条请求后若释放前两槽，就变为 00110。位图保留“哪些地方还在用”，指针帮助找下一段位置。实际缓冲管理还要考虑边界和空闲区是否足够连续。

**提前拿数据与猜测数据**　普通预取器常根据前几次读地址猜下一次读哪里。如果几个客户的包交错到达，历史规律可能不再可靠。网卡参与分派时已经知道下一个任务的位置和归属。趁核心还在处理前一个请求，把将要用的载荷送近一些，第一次读取就少等一段时间。减少缓存污染与缩短启动延迟针对的是两种不同损失。

</details>

<details>
<summary>概念与易混点 · 网卡越来越快，为什么 RPC 的尾延迟仍会上升？</summary>

请求到达网卡后还要经过服务器内部的缓存和内存系统。大量只用一次的网络数据会占用缓存，脏数据被逐出时又会产生写回，和应用访问争用内存控制器。NEBULA 从这条路径上找瓶颈。

**LLC**　多个核心共享的末级缓存。把到达的网络数据留在这里，可以减少访问较慢的主存，但仍要控制缓冲区占用。

**L1**　靠近处理器核心的一级缓存。请求即使已经在 LLC，核心第一次读取仍要承担从 LLC 取数据的延迟。

**尾延迟**　关注最慢一小部分请求的响应时间。例如第 99 百分位对应约 99% 请求不超过的时间，排队突发很容易推高它。

**跟踪空闲槽**　网卡用位向量记录接收缓冲区的使用情况，每一位对应一个缓存块大小的槽。请求到达时分配所需槽位，处理完成后更新空闲状态。

**控制缓存占用**　及时复用空闲位置，使活跃的网络缓冲数据更容易留在 LLC，减少内存控制器处理无用写回和排队的压力。

**提前送到核心**　网卡知道下一条 RPC 的位置和目标核心，可以提前把载荷取到目标 L1。相比按历史地址猜测，实际的分配信息更可靠。

**两个请求重叠**　核心正处理 A 时，网卡前端已有 B 等待。此时预取 B，等 A 结束，B 需要的数据可能已经在 L1。若必须等核心空闲后才知道 B 属于它，就失去了这段重叠时间。

**分清两个优化**　缓冲区管理针对内存系统排队，向 L1 引导针对单次启动延迟。论文比较的是满足严格尾延迟要求时能支撑多少吞吐。

</details>

<details>
<summary>自测 · 既然排队会增加延迟，为什么允许前端暂存第二个请求？</summary>

很浅的队列提供了预取窗口，可以用处理当前请求的时间隐藏取下一条数据的成本。

</details>

对照练习　[补087](#07-s087) · [补090](#07-s090) · [补092](#07-s092) · [补097](#07-s097) · [补385](#07-s385) · [补386](#07-s386) · [补387](#07-s387)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="07-q01"></a>

**1. NEBULA 指出的带宽干扰发生在哪里？**

- A. 服务器内部的存储层次和内存控制器
- B. 只在机架交换机的上行端口
- C. 只在客户端连接建立时
- D. 只在服务器网卡的物理链路上

<details>
<summary>查看答案与依据 · 07-q01</summary>

### 07-q01　**答案 A**

流量进入服务器后仍需搬运和访问。单看网速无法判断处理是否及时。

[原文第 1–3 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [重答本题](#07-q01)

</details>

<a id="07-q02"></a>

**2. 部分核闲置，另一些核前却积压很多慢请求，这是什么问题？**

- A. 单次请求的数据量太大
- B. 负载分配不均
- C. 所有核心已达到算力上限
- D. 链路的接收窗口太小

<details>
<summary>查看答案与依据 · 07-q02</summary>

### 07-q02　**答案 B**

多个独立队列的工作量可以不同，机器平均利用率会掩盖这种失衡。

[原文第 3–5 页](../markdown/07-NEBULA.md#p3) · [回看原理](#07-k02) · [重答本题](#07-q02)

</details>

<a id="07-q03"></a>

**3. 哪一项设计直接减少网络缓冲区对主存的压力？**

- A. 为每个客户端长期独占大缓冲区
- B. 在 LLC 中管理活跃 RPC 缓冲区
- C. 把每个请求直接写入 DRAM 再读取
- D. 只增加接收队列的最大长度

<details>
<summary>查看答案与依据 · 07-q03</summary>

### 07-q03　**答案 B**

共享管理缩小活跃缓冲范围。L1 预取主要缩短目标核心随后读取的等待。

[原文第 5–7 页](../markdown/07-NEBULA.md#p5) · [回看原理](#07-k03) · [重答本题](#07-q03)

</details>

<a id="07-q04"></a>

**4. NIC 向目标核发出预取提示的直接目的是什么？**

- A. 让载荷在开始执行前尽可能进入 L1
- B. 提前把响应写回客户端
- C. 把请求均分给所有空闲核
- D. 预先完成 RPC 处理函数的计算

<details>
<summary>查看答案与依据 · 07-q04</summary>

### 07-q04　**答案 A**

提示包含地址和大小，作用是提前取得载荷，不能替代应用计算。

[原文第 7–8 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k04) · [重答本题](#07-q04)

</details>

<a id="07-q05"></a>

**5. 前端采用有界短队列而非无限排队的考虑是什么？**

- A. 彻底避免所有缓存失效
- B. 让每个核同时执行整条队列
- C. 让最短的请求总是先执行
- D. 兼顾预取提前量与负载均衡

<details>
<summary>查看答案与依据 · 07-q05</summary>

### 07-q05　**答案 D**

第二个请求可在第一个运行期间预取。无限排队会损害及时调度。

[原文第 7–10 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k05) · [重答本题](#07-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 网络带宽更高，尾延迟为何反而可能上升？　[回看原理](#07-k01)

<a id="07-s085"></a>

**补085　NEBULA 针对哪类请求？**

- A. 分钟级视频转码
- B. 磁盘归档
- C. 微秒级细粒度 RPC
- D. 离线批任务

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">In this work we introduce NEBULA, an architecture optimized to accelerate the most challenging <strong>microsecond-scale RPCs</strong>, by leveraging two novel mechanisms to drastically improve server throughput under strict tail latency goals.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [返回本题](#07-s085)

</details>

<a id="07-s086"></a>

**补086　带宽增长暴露了服务器内部的什么瓶颈？**

- A. 时钟偏移
- B. 内存层次排队
- C. 目录锁冲突
- D. 磁盘碎片

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">In particular, we find that growing network bandwidth introduces <strong>queuing effects</strong> within a server’s memory hierarchy, considerably hurting the response latency of fine-grained RPCs.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [返回本题](#07-s086)

</details>

<a id="07-s093"></a>

**补093　评估吞吐提升时使用哪类应用？**

- A. 大模型训练
- B. 文件压缩
- C. 键值存储
- D. 图像分类

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Combined, NEBULA’s two memory hierarchy management optimizations boost a <strong>key-value store’s</strong> achieved throughput under tail latency constraints by 1.25 -2.19× compared to prior proposals.</p>

[原文第 2 页](../markdown/07-NEBULA.md#p2) · [回看原理](#07-k01) · [返回本题](#07-s093)

</details>

<a id="07-s094"></a>

**补094　在论文的键值存储实验中，NEBULA 的吞吐达到基线的多少倍？**

- A. 1.25 至 2.19 倍
- B. 10 至 12 倍
- C. 3 至 5 倍
- D. 20 至 30 倍

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Our evaluation shows that NEBULA boosts the throughput of a state-of-the-art keyvalue store by 1.25-<strong>2.19</strong>x compared to existing proposals, while maintaining strict tail latency goals.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [返回本题](#07-s094)

</details>

<a id="07-s098"></a>

**补098　微服务拆分后为何更需优化 RPC 处理？**

- A. 请求不再使用网络
- B. 每个服务计算时间更长
- C. 所有请求都可离线处理
- D. 处理开销占短任务时间比例更高

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">With such small software runtimes, even the smallest latency overheads in RPC handling have a significant <strong>relative performance impact</strong>. In particular, we find that growing network bandwidth introduces queuing effects within a server’s memory hierarchy, considerably hurting the response latency of fine-grained RPCs.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [返回本题](#07-s098)

</details>

<a id="07-s396"></a>

**补396　固定启动成本 1 微秒，在哪种计算时长下成本占比最高？**

- A. 10 微秒
- B. 100 微秒
- C. 1 微秒
- D. 1 毫秒

<details>
<summary>核对答案与原文</summary>

**答案 C**　总耗时为启动加计算，计算越短固定部分的占比越大。

<p lang="en">With such small software runtimes, even the smallest latency overheads in RPC handling have a significant <strong>relative performance impact</strong>. In particular, we find that growing network bandwidth introduces queuing effects within a server’s memory hierarchy, considerably hurting the response latency of fine-grained RPCs.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [返回本题](#07-s396)

</details>

<a id="07-s397"></a>

**补397　同一尾延迟约束下基线为每秒 100 万次，按 1.25 倍对应多少？**

- A. 80 万次
- B. 125 万次
- C. 25 万次
- D. 225 万次

<details>
<summary>核对答案与原文</summary>

**答案 B**　倍率乘以基线，1.25 倍意味着增加 25%。

<p lang="en">Our evaluation shows that NEBULA boosts the throughput of a state-of-the-art keyvalue store by 1.25-<strong>2.19</strong>x compared to existing proposals, while maintaining strict tail latency goals.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [返回本题](#07-s397)

</details>

<a id="07-s398"></a>

**补398　对比两种架构在严格响应时限下的吞吐，应保持什么一致？**

- A. 预取命中率
- B. 平均队列长度
- C. 吞吐结果
- D. 尾延迟目标

<details>
<summary>核对答案与原文</summary>

**答案 D**　放宽服务目标也能提高吞吐，必须统一限制才可比较。

<p lang="en">In this work we introduce NEBULA, an architecture optimized to accelerate the most challenging microsecond-scale RPCs, by leveraging two novel mechanisms to drastically improve server throughput under <strong>strict tail latency</strong> goals.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k01) · [返回本题](#07-s398)

</details>

### 2. 请求为什么不宜简单地固定分给各核？　[回看原理](#07-k02)

<a id="07-s394"></a>

**补394　网卡已经确定下个 RPC 的目标核心，预取依赖哪种信息？**

- A. 历史文件大小
- B. 上次包的键值
- C. 实际分配结果
- D. 随机地址

<details>
<summary>核对答案与原文</summary>

**答案 C**　已有去向与位置使预取不必猜测地址步长。

<p lang="en">The accuracy of such RPC payload prefetching is not probabilistic, as it is based on <strong>prescience</strong> rather than prediction: the hardware leverages the semantic information of an RPC arrival and assignment to a core to choreograph the cache hierarchy for faster RPC startup.</p>

[原文第 8 页](../markdown/07-NEBULA.md#p8) · [回看原理](#07-k02) · [返回本题](#07-s394)

</details>

### 3. 所有客户都需要各自的一整套缓冲区吗？　[回看原理](#07-k03)

<a id="07-s087"></a>

**补087　网络缓冲区管理主要在哪一层优化？**

- A. LLC
- B. SSD
- C. TLB
- D. 寄存器文件

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">First, NEBULA reduces detrimental queuing at the memory controllers via hardware support for efficient <strong>in-LLC</strong> network buffer management. Second, NEBULA’s network interface steers incoming RPCs into the CPU cores’ L1 caches, improving RPC startup latency.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k03) · [返回本题](#07-s087)

</details>

<a id="07-s088"></a>

**补088　管理 LLC 缓冲区旨在缓解哪里的排队？**

- A. 路由器出口
- B. 内存控制器
- C. 客户端连接池
- D. 磁盘控制器

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">First, NEBULA reduces detrimental <strong>queuing at the memory</strong> controllers via hardware support for efficient in-LLC network buffer management. Second, NEBULA’s network interface steers incoming RPCs into the CPU cores’ L1 caches, improving RPC startup latency.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k03) · [返回本题](#07-s088)

</details>

<a id="07-s090"></a>

**补090　网络缓冲区管理器使用什么结构跟踪槽位？**

- A. 应用哈希表
- B. 磁盘日志
- C. CPU 页表
- D. 网卡内的位向量

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The buffer manager uses a <strong>bitvector built into</strong> the NIC, containing a bit for every cache-block-sized (64B) slot in the receive buffer. Bits corresponding to allocated slots are set to 1 (shaded in Fig.</p>

[原文第 7 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k03) · [返回本题](#07-s090)

</details>

<a id="07-s095"></a>

**补095　传统接收缓冲区的设计希望同时实现什么？**

- A. 多副本和回滚
- B. 加密和重传
- C. 持久化和压缩
- D. 零拷贝和免同步接收

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">To provide the latency benefits of zero-copy and <strong>synchronization-free</strong> message reception, network receive buffers are provisioned on a perendpoint basis (i.e., with dedicated buffers per connection), so that the server can receive a message from any communicating endpoint, anytime.</p>

[原文第 3 页](../markdown/07-NEBULA.md#p3) · [回看原理](#07-k03) · [返回本题](#07-s095)

</details>

<a id="07-s385"></a>

**补385　缓存槽每个 64 字节，130 字节的 RPC 至少占几个槽？**

- A. 4
- B. 1
- C. 2
- D. 3

<details>
<summary>核对答案与原文</summary>

**答案 D**　两个槽只容纳 128 字节，余下 2 字节仍要占一个槽。

<p lang="en">The buffer manager uses a <strong>bitvector built</strong> into the NIC, containing a bit for every cache-block-sized (64B) slot in the receive buffer. Bits corresponding to allocated slots are set to 1 (shaded in Fig.</p>

[原文第 7 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k03) · [返回本题](#07-s385)

</details>

<a id="07-s386"></a>

**补386　位向量中某槽已被分配，该位设为什么？**

- A. 请求长度
- B. 0
- C. 1
- D. 核心编号

<details>
<summary>核对答案与原文</summary>

**答案 C**　每槽一位，置一表示已占用。

<p lang="en">Bits corresponding to <strong>allocated slots are set</strong> to 1 (shaded in Fig. 5).</p>

[原文第 7 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k03) · [返回本题](#07-s386)

</details>

<a id="07-s387"></a>

**补387　收到 192 字节请求，头指针前进多少槽？**

- A. 2
- B. 192
- C. 4
- D. 3

<details>
<summary>核对答案与原文</summary>

**答案 D**　按请求大小除以 64 向上取整，恰好整除时无需额外槽。

<p lang="en">Upon a new RPC arrival, the NIC advances the receive buffer’s <strong>head pointer by</strong> ⌈RPC_size/64B⌉slots and sets the corresponding bits in the bitvector.</p>

[原文第 7 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k03) · [返回本题](#07-s387)

</details>

<a id="07-s388"></a>

**补388　应用释放接收缓冲区后，网卡要更新什么？**

- A. 全局路由表
- B. 数据库副本
- C. 处理器频率
- D. 对应槽的占用位

<details>
<summary>核对答案与原文</summary>

**答案 D**　复位相应位可让空间再次分配。

<p lang="en">Applications free slots by sending a free_buffer message specifying a buffer address and length to the NIC (see §V-B), which <strong>resets the bitvector</strong>’s corresponding bits (step 2 ).</p>

[原文第 7 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k03) · [返回本题](#07-s388)

</details>

<a id="07-s389"></a>

**补389　若管理 1024 个槽，每槽一位，位向量最少多少字节？**

- A. 64
- B. 128
- C. 1024
- D. 8192

<details>
<summary>核对答案与原文</summary>

**答案 B**　1024 位除以 8 得到 128 字节，未计其他状态。

<p lang="en">The buffer manager uses a <strong>bitvector built into</strong> the NIC, containing a bit for every cache-block-sized (64B) slot in the receive buffer. Bits corresponding to allocated slots are set to 1 (shaded in Fig.</p>

[原文第 7 页](../markdown/07-NEBULA.md#p7) · [回看原理](#07-k03) · [返回本题](#07-s389)

</details>

<a id="07-s390"></a>

**补390　网络数据挤出被修改的缓存块，可能额外触发什么？**

- A. 重建应用索引
- B. 写回内存
- C. 网络重传
- D. 重新编译

<details>
<summary>核对答案与原文</summary>

**答案 B**　脏块有尚未保存到下一级的修改，逐出它会消耗内存带宽。

<p lang="en">For μs-scale RPCs, the overheads of software-based load balancing, or any synchronization at all, can be comparable to the RPC service NIC RPC arrival 1 Memory <strong>Dirty block writebacks</strong> C ...</p>

[原文第 3 页](../markdown/07-NEBULA.md#p3) · [回看原理](#07-k03) · [返回本题](#07-s390)

</details>

<a id="07-s391"></a>

**补391　应用访存与网络写回竞争时，哪种优化最直接？**

- A. 加长网络包头
- B. 减少无用的缓冲区写回
- C. 延迟所有 CPU 读取
- D. 增大应用数据集

<details>
<summary>核对答案与原文</summary>

**答案 B**　降低写回压力可减少内存控制器排队。

<p lang="en">First, NEBULA reduces detrimental <strong>queuing at the memory</strong> controllers via hardware support for efficient in-LLC network buffer management. Second, NEBULA’s network interface steers incoming RPCs into the CPU cores’ L1 caches, improving RPC startup latency.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k03) · [返回本题](#07-s391)

</details>

### 4. 只告诉核心请求在哪里，为什么还不够？　[回看原理](#07-k04)

<a id="07-s089"></a>

**补089　到达的 RPC 被引导到目标核的哪一级缓存？**

- A. L3
- B. L1
- C. L4
- D. L2

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Second, NEBULA’s network interface steers incoming RPCs into the CPU cores’ <strong>L1 caches</strong>, improving RPC startup latency. Our evaluation shows that NEBULA boosts the throughput of a state-of-the-art keyvalue store by 1.25-2.19x compared to existing proposals, while maintaining strict tail latency goals.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k04) · [返回本题](#07-s089)

</details>

<a id="07-s091"></a>

**补091　向 L1 引导 RPC 主要改善什么？**

- A. 存储容量
- B. RPC 启动延迟
- C. 故障恢复时间
- D. 批处理精度

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Second, NEBULA’s network interface steers incoming RPCs into the CPU cores’ L1 caches, improving RPC <strong>startup latency</strong>. Our evaluation shows that NEBULA boosts the throughput of a state-of-the-art keyvalue store by 1.25-2.19x compared to existing proposals, while maintaining strict tail latency goals.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k04) · [返回本题](#07-s091)

</details>

<a id="07-s096"></a>

**补096　多个请求交错到来为何不利于普通预取？**

- A. 每次访问连续
- B. 包长总是相同
- C. 访问模式难预测
- D. 缓存容量无限

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Furthermore, multiclient interleaving of incoming requests results in <strong>unpredictable access</strong> patterns to network buffers, effectively eliminating the probability of finding these buffers in the server’s LLC, thus causing increased DRAM bandwidth usage.</p>

[原文第 3 页](../markdown/07-NEBULA.md#p3) · [回看原理](#07-k04) · [返回本题](#07-s096)

</details>

<a id="07-s097"></a>

**补097　NEBULA 预取 RPC 载荷的准确性来自什么？**

- A. 随机扫描缓存
- B. 硬件预先知道相关信息
- C. 应用离线采样
- D. 根据历史步长猜测

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">The accuracy of such RPC payload prefetching is not probabilistic, as it is based on <strong>prescience</strong> rather than prediction: the hardware leverages the semantic information of an RPC arrival and assignment to a core to choreograph the cache hierarchy for faster RPC startup.</p>

[原文第 8 页](../markdown/07-NEBULA.md#p8) · [回看原理](#07-k04) · [返回本题](#07-s097)

</details>

<a id="07-s392"></a>

**补392　请求在末级缓存中，目标核首次访问还嫌慢，优先预取到哪里？**

- A. 更远的主存
- B. 本机磁盘
- C. 其私有 L1
- D. 另一台服务器

<details>
<summary>核对答案与原文</summary>

**答案 C**　越靠近执行核心，第一次使用时的等待通常越短。

<p lang="en">Second, NEBULA’s network interface steers incoming RPCs into the CPU cores’ <strong>L1 caches</strong>, improving RPC startup latency. Our evaluation shows that NEBULA boosts the throughput of a state-of-the-art keyvalue store by 1.25-2.19x compared to existing proposals, while maintaining strict tail latency goals.</p>

[原文第 1 页](../markdown/07-NEBULA.md#p1) · [回看原理](#07-k04) · [返回本题](#07-s392)

</details>

<a id="07-s395"></a>

**补395　不同连接的请求穿插到来，哪类优化最容易失准？**

- A. 按位标记空槽
- B. 按实际位置预取
- C. 已知目标核引导
- D. 固定步长预取

<details>
<summary>核对答案与原文</summary>

**答案 D**　交错到达会破坏连续的地址规律。

<p lang="en">Furthermore, multiclient interleaving of incoming requests results in <strong>unpredictable access</strong> patterns to network buffers, effectively eliminating the probability of finding these buffers in the server’s LLC, thus causing increased DRAM bandwidth usage.</p>

[原文第 3 页](../markdown/07-NEBULA.md#p3) · [回看原理](#07-k04) · [返回本题](#07-s395)

</details>

### 5. 为什么允许核心前面短暂排两项工作？　[回看原理](#07-k05)

<a id="07-s092"></a>

**补092　为何允许 NIC 前端排队两个 RPC？**

- A. 同时返回相同结果
- B. 将两个请求永久合并
- C. 处理首个时预取第二个的载荷
- D. 让 CPU 停止调度

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">To guarantee timely RPC payload prefetches, we configure RPCValet to allow two RPCs instead of one to be queued at the NIC FE, thus giving the cache controller ample time to <strong>prefetch the second</strong> RPC’s payload while the first one is being processed by the core.</p>

[原文第 8 页](../markdown/07-NEBULA.md#p8) · [回看原理](#07-k05) · [返回本题](#07-s092)

</details>

<a id="07-s393"></a>

**补393　论文给前端留两个请求的位置，对应哪种策略？**

- A. JBSQ(8)
- B. 完全不排队
- C. JBSQ(2)
- D. 无限队列

<details>
<summary>核对答案与原文</summary>

**答案 C**　有限排队给预取下一个请求留下时间。

<p lang="en">Such slight deviation from true single-queue RPC balancing corresponds to the <strong>JBSQ(2)</strong> policy proposed by Kogias et. al [14], and has been shown to preserve tail latency in an on-chip setting [13].</p>

[原文第 8 页](../markdown/07-NEBULA.md#p8) · [回看原理](#07-k05) · [返回本题](#07-s393)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
