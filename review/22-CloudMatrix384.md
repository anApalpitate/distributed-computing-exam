# 22　华为 CloudMatrix384 上的大语言模型推理服务

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/22-CloudMatrix384.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/22-CloudMatrix384.md)

[Serving Large Language Models on Huawei CloudMatrix384](../essays/%E6%96%87%E7%8C%AE22%20SOSP205%20pp58%20%E5%8D%8E%E4%B8%BA%E6%98%87%E8%85%BE%E4%BA%92%E8%81%94%20Serving%20Large%20Language%20Models%20on%20Huawei%20CloudMatrix384%202506.12708v3.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**CloudMatrix384 用 UB 互联构成超节点，CloudMatrix-Infer 将预填充、解码和缓存分离（PDC）。** 预填充重视首词元时间，解码重视每个后续词元的延迟。大规模专家并行需要高效分发与合并，分布式缓存复用前缀状态并减少模型冷启动时间。判断性能数字时要同时看批量、上下文和时延约束。

## 第二层　原理讲解

<a id="22-k01"></a>

### 1. 为什么面向 MoE 的系统特别在意互联？

混合专家模型为不同词元选择不同专家。如果专家分散在许多设备上，输入要送到相应专家，计算结束还要把结果送回。即使每个专家本地都算得很快，跨节点通信和路由不均衡仍可能拖慢整轮。论文的 UB 平面在超节点内连接 384 个 NPU 和 192 个 CPU，目标是使跨节点资源也能高效协同。〔第 6–11 页〕

<a id="22-k02"></a>

### 2. 为什么将一个请求拆给不同资源组？

预填充（prefill）处理整段输入，建立后续生成需要的状态。解码（decode）逐步产生新词元，强调稳定的响应节奏。缓存（caching）负责保存可复用的数据。若三类工作争用同一组资源，长输入可能打断正在生成的请求。分离后可分别调节资源规模，但也带来了传递状态的成本。〔第 17–19 页〕

<a id="22-k03"></a>

### 3. 解码中的专家并行为何需要优化通信？

路由决定每个词元要去哪些专家。分发操作将数据送到专家所在设备，合并操作把结果收回。大量小批次跨设备交换时，重复的调度和数据搬运也有成本。论文采用融合通信算子，并通过微批流水线让部分通信和计算重叠。重叠能隐藏部分等待，但依赖的数据仍须及时到达。〔第 20–26 页〕

<a id="22-k04"></a>

### 4. 上下文缓存与模型缓存能否互换？

多名用户携带相同长前缀时，若前缀对应的 KV 状态仍可复用，就能少做一部分预填充。另一种情况是服务实例刚上线，需要快速装入模型参数，模型缓存可以减少冷启动等待。两者都使用共享存储资源，却保存不同对象，命中后省掉的操作也不同。〔第 31–36 页〕

<a id="22-k05"></a>

### 5. 吞吐量高能否推出聊天一定更流畅？

首词元时间 TTFT 衡量从请求到首次输出的等待，TPOT 关注后续词元的生成节奏，吞吐量统计单位时间产生的总词元。提高批量可能增加系统总吞吐，也可能使某个用户等待更久。读论文中的对比表时，先确认输入长度、缓存长度、批量以及是否采用一致的延迟目标，再比较每个设备的成绩。〔第 39–45 页〕

**同学补充 · 例解**　把单请求节奏与设备吞吐分开。若每个后续词元耗时 40 毫秒，25 个后续词元约需 1 秒，另加首词等待。论文中每颗 NPU 每秒解码 1943 个词元是 TPOT 小于 50 毫秒时的聚合吞吐。〔第 1、39–45 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。统一总线连接超节点，推理系统将预填充、解码和缓存分池。理解大规模专家并行、跨节点缓存与低延迟解码的关系。 [原文第 18 页](../markdown/22-CloudMatrix384.md#p18) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 从用户发出一句话到许多人同时收到回答</summary>

预填充处理输入 → 缓存交给解码阶段 → 按专家路由交换并合并 → 逐词输出直到结束

**先弄清一台超节点是什么**　CPU 适合通用控制，NPU 是专门加速神经网络运算的处理器。单颗加速器有自己的计算和存储上限，特别大的模型往往需要很多设备配合。CloudMatrix384 把多颗处理器用统一总线高速连接成一个紧密协作的系统。可以共同调配资源，但这不代表所有设备访问任何位置都没有代价。

**长提示和长回答的压力不同**　用户粘贴一篇很长的文章，要求概括成一句话。输入词元已经全部知道，可以一批处理，预填充负担很重。另一位用户只输入一句话，却要求生成几千字。生成时下一个词依赖上一个结果，必须反复读取历史并运行解码。两类业务即使总词元数相同，也可能需要不同的设备配比。

**KV 缓存为什么要跨机器**　预填充处理完输入，会留下一份以后生成还要读取的历史键和值。若解码分配到另一组设备，它必须取得这份历史。把数据复制过去会占用网络，重新计算又浪费算力。论文把不同节点的内存汇成可利用的缓存资源，再用高速互联支持访问，减少调度器非得找到原来那台机器的压力。

**什么叫混合专家**　可以把 MoE 中的专家理解为模型里若干套不同的前馈子网络。每个词元经过路由器时，路由器计算分数并选择一部分专家参与。专家是模型里的参数和计算模块，并不是给每个用户分配一个独立聊天机器人。只激活部分专家能控制单次计算量，但所有可能被选中的专家仍要放在设备上。

**一次跨设备交换怎样发生**　假设卡 1 上的词元需要卡 2 和卡 3 的专家，卡 2 的某些词元又要送到卡 1。各卡同时向多个目的地发送不同内容，叫全互联交换。专家算完后还要把结果送回来，按路由权重合并。每轮分配可能不同，热门专家形成长队，即使总算力足够，其他设备也可能等待最慢的一项。

**为什么拆成微批**　若先把整批全部发送，等通信完全结束再计算，计算单元或网络会交替空闲。把请求分成更小的组，一组在传输时另一组做不依赖它的运算，便有机会重叠。切得太小又增加调度开销。评价最终效果要同时看用户等第一词多久、后续输出间隔多长、同时能服务多少人。单卡聚合吞吐不能当作一位用户的打字速度。

</details>

<details>
<summary>概念与易混点 · 384 颗 NPU 怎样共同服务请求长度随时变化的 MoE 模型？</summary>

长提示词需要一次处理大量输入，生成阶段则要逐个输出 token。不同 token 又可能被送到不同专家。CloudMatrix384 利用统一总线把计算和内存连成超节点，让不同阶段能分别扩缩容。

**UB 统一总线**　连接 384 颗昇腾 910 NPU 和 192 颗鲲鹏 CPU 等组件，支持直接全互联通信，适合跨设备交换 token 和访问缓存。

**Prefill 与 Decode**　预填充并行处理输入并建立 KV 缓存，影响首个 token 的等待时间 TTFT。解码反复读取历史 KV 并逐步输出，用户还关心后续每个 token 的耗时 TPOT。

**MoE 与 EP**　混合专家模型为每个 token 选择部分专家执行。专家并行把不同专家放到不同设备，因此路由决定了跨设备通信量和负载分布。

**拆分资源池**　预填充和解码部署在不同 NPU 组，缓存也作为独立资源管理。跨节点汇集 DRAM 后，请求调度不必过度依赖某份缓存原先放在哪台机器。

**分发与合并**　路由器选出专家，dispatch 把 token 发给对应设备，专家计算后通过 combine 返回并合并结果。论文 EP320 示例让每个 NPU die 承载一个专家。

**处理动态负载**　各轮路由数量不同，通信形状也变化。微批流水让一批通信与另一批计算重叠，配合算子优化和 INT8 量化减少执行成本。

**一次专家路由**　设三个 token 分别被送往专家 A、A、B。即使两台设备算力相同，A 也会收到两份工作。若必须等所有专家返回，最慢的设备决定这一轮何时结束。这个简化例子解释了为何互联和负载均衡都重要。

**解读吞吐数字**　论文报告单 NPU 预填充 6688 token/s，解码在 TPOT 小于 50 毫秒时达到 1943 token/s。它们对应不同阶段的聚合吞吐，不能相加，也不能当作单个用户的阅读速度。

</details>

<details>
<summary>自测 · 预填充吞吐提高后，生成每个后续 token 就一定更快吗？</summary>

不一定。解码还受 KV 读取、专家负载和通信影响。需要分别看首 token 时间与后续 token 间隔。

</details>

对照练习　[补291](#22-s291) · [补292](#22-s292) · [补294](#22-s294) · [补298](#22-s298) · [补588](#22-s588) · [补589](#22-s589) · [补590](#22-s590)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="22-q01"></a>

**1. UB 在该超节点中的主要作用是什么？**

- A. 负责为每个词元选择专家
- B. 充当缓存命中的调度算法
- C. 提供跨计算与存储资源的高速互联
- D. 提供跨设备请求的生成顺序保证

<details>
<summary>查看答案与依据 · 22-q01</summary>

### 22-q01　**答案 C**

互联降低通信代价，不能直接消除路由引起的负载倾斜。

[原文第 6–11 页](../markdown/22-CloudMatrix384.md#p6) · [回看原理](#22-k01) · [重答本题](#22-q01)

</details>

<a id="22-q02"></a>

**2. PDC 分离中的 C 指什么？**

- A. Compilation，编译
- B. Classification，分类
- C. Consensus，共识
- D. Caching，缓存服务

<details>
<summary>查看答案与依据 · 22-q02</summary>

### 22-q02　**答案 D**

三个职责依次是预填充、解码和缓存。缓存负责状态复用，并不等价于执行下一次解码。

[原文第 17–19 页](../markdown/22-CloudMatrix384.md#p17) · [回看原理](#22-k02) · [重答本题](#22-q02)

</details>

<a id="22-q03"></a>

**3. 一个词元经过远端专家后，需要把贡献收回来，对应哪个环节？**

- A. Dispatch
- B. 清空上下文缓存
- C. 仅加载模型权重
- D. Combine

<details>
<summary>查看答案与依据 · 22-q03</summary>

### 22-q03　**答案 D**

Dispatch 负责送出，Combine 负责汇集。把两者反过来就弄错了数据方向。

[原文第 20–26 页](../markdown/22-CloudMatrix384.md#p20) · [回看原理](#22-k03) · [重答本题](#22-q03)

</details>

<a id="22-q04"></a>

**4. 大量请求携带相同可复用前缀，哪种机制直接减少重复预填充？**

- A. 模型权重冷启动缓存
- B. 只增加专家数量
- C. 只提高解码批量
- D. 上下文 KV 缓存

<details>
<summary>查看答案与依据 · 22-q04</summary>

### 22-q04　**答案 D**

复用前缀状态可以跳过相应计算，已有权重并不意味着前缀已经处理过。

[原文第 31–36 页](../markdown/22-CloudMatrix384.md#p31) · [回看原理](#22-k04) · [重答本题](#22-q04)

</details>

<a id="22-q05"></a>

**5. 用户很快看到第一个字，但后续输出间隔过长，首先应查看什么？**

- A. 只看模型加载次数
- B. 只看 TTFT
- C. TPOT
- D. 只看全系统总吞吐

<details>
<summary>查看答案与依据 · 22-q05</summary>

### 22-q05　**答案 C**

首个词元已经很快，问题在后续生成节奏。总吞吐高也不能直接说明单个请求流畅。

[原文第 39–45 页](../markdown/22-CloudMatrix384.md#p39) · [回看原理](#22-k05) · [重答本题](#22-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么面向 MoE 的系统特别在意互联？　[回看原理](#22-k01)

<a id="22-s288"></a>

**补288　CloudMatrix384 集成了多少颗昇腾 910 NPU？**

- A. 768
- B. 384
- C. 192
- D. 256

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">It integrates <strong>384 Ascend 910</strong> NPUs, 192 Kunpeng CPUs, and other hardware components into a unified supernode, interconnected via an ultra-high-bandwidth, low-latency Unified Bus (UB) network.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k01) · [返回本题](#22-s288)

</details>

<a id="22-s289"></a>

**补289　超节点内配备多少颗鲲鹏 CPU？**

- A. 512
- B. 384
- C. 192
- D. 96

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">It integrates 384 Ascend 910 NPUs, <strong>192 Kunpeng</strong> CPUs, and other hardware components into a unified supernode, interconnected via an ultra-high-bandwidth, low-latency Unified Bus (UB) network.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k01) · [返回本题](#22-s289)

</details>

<a id="22-s290"></a>

**补290　超节点内采用哪种互联？**

- A. NVLink
- B. 仅 PCIe 树
- C. 传统 SATA
- D. 统一总线 UB

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It integrates 384 Ascend 910 NPUs, 192 Kunpeng CPUs, and other hardware components into a unified supernode, interconnected via an ultra-high-bandwidth, low-latency <strong>Unified Bus (UB)</strong> network.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k01) · [返回本题](#22-s290)

</details>

<a id="22-s291"></a>

**补291　UB 支持哪种直接通信模式？**

- A. 只允许 CPU 访问 NPU
- B. 仅根节点转发
- C. 仅相邻节点单向通信
- D. 全互联通信

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Unlike conventional hierarchical designs, this architecture enables <strong>direct all-to-all</strong> communication via UB, allowing compute, memory, and network resources to be dynamically pooled, uniformly accessed, and independently scaled.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k01) · [返回本题](#22-s291)

</details>

<a id="22-s588"></a>

**补588　原文给出的 NPU 数与 CPU 数之比是多少？**

- A. 4 比 1
- B. 1 比 1
- C. 1 比 2
- D. 2 比 1

<details>
<summary>核对答案与原文</summary>

**答案 D**　384 比 192 可约成 2 比 1。

<p lang="en">It integrates <strong>384 Ascend 910</strong> NPUs, 192 Kunpeng CPUs, and other hardware components into a unified supernode, interconnected via an ultra-high-bandwidth, low-latency Unified Bus (UB) network.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k01) · [返回本题](#22-s588)

</details>

### 2. 为什么将一个请求拆给不同资源组？　[回看原理](#22-k02)

<a id="22-s292"></a>

**补292　CloudMatrix-Infer 将哪三种资源分别扩展？**

- A. 梯度、权重和优化器
- B. 分词、训练和标注
- C. 预填充、解码和缓存
- D. 检索、排序和评估

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">First, we design a peer-to-peer serving architecture that <strong>disaggregates prefill</strong>, decode, and caching into independently scalable resource pools. Unlike existing KV cachecentric architectures, this design enables high-bandwidth, uniform access to cached data via the UB network, thus reducing data locality constraints, simplifying task scheduling, and improving cache efficiency.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k02) · [返回本题](#22-s292)

</details>

<a id="22-s596"></a>

**补596　长提示请求猛增而解码需求稳定，分离架构支持怎样调配？**

- A. 单独扩充预填充资源
- B. 强制两个阶段等量扩容
- C. 禁用所有解码
- D. 减少全部缓存

<details>
<summary>核对答案与原文</summary>

**答案 A**　预填充和解码部署于不同资源组，可分别调整。

<p lang="en">Aligned with prior work [41, 47, 48, 57], CloudMatrix-Infer adopts the strategy of disaggregating the <strong>prefill and decode phases across</strong> distinct NPU groups.</p>

[原文第 18 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](#22-k02) · [返回本题](#22-s596)

</details>

### 3. 解码中的专家并行为何需要优化通信？　[回看原理](#22-k03)

<a id="22-s293"></a>

**补293　MoE 解码中全互联通信的数据形状为何动态变化？**

- A. 权重精度不断变化
- B. 各专家每轮分到的 token 数不同
- C. 总线拓扑每轮重建
- D. NPU 数量每轮翻倍

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">(2) Dynamic Shapes: Data shapes for all-to-all communication are dynamic because the <strong>number of tokens assigned</strong> to each expert varies per decode iteration.</p>

[原文第 20 页](../markdown/22-CloudMatrix384.md#p20) · [回看原理](#22-k03) · [返回本题](#22-s293)

</details>

<a id="22-s294"></a>

**补294　专家并行用 UB 加速哪两个操作？**

- A. 梯度裁剪与反传
- B. 索引与检索
- C. 分词与文本清理
- D. token 分发与专家输出合并

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Second, we design a large-scale expert parallelism (EP) strategy that leverages the UB network to achieve efficient <strong>token dispatch</strong> and expert output combination.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k03) · [返回本题](#22-s294)

</details>

<a id="22-s295"></a>

**补295　EP320 示例中一个 NPU die 承载多少个专家？**

- A. 2
- B. 1
- C. 8
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">This strategy supports a very large EP degree, e.g., <strong>EP320</strong>, enabling each NPU die to host exactly one expert, thus achieving low decode latency. Finally, we propose a set of hardware-aware optimizations tailored to CloudMatrix384, including highly-optimized operators, microbatch-based pipelining, and INT8 quantization, to enhance execution efficiency and resource utilization.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k03) · [返回本题](#22-s295)

</details>

<a id="22-s296"></a>

**补296　硬件感知优化采用哪种量化？**

- A. INT2
- B. INT8
- C. FP64
- D. INT4

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Finally, we propose a set of hardware-aware optimizations tailored to CloudMatrix384, including highly-optimized operators, microbatch-based pipelining, and <strong>INT8 quantization</strong>, to enhance execution efficiency and resource utilization.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k03) · [返回本题](#22-s296)

</details>

<a id="22-s593"></a>

**补593　将大批次拆小以便不同工作重叠执行，对应什么？**

- A. 关闭所有并行
- B. 删除专家层
- C. 顺序单线程解码
- D. 微批流水

<details>
<summary>核对答案与原文</summary>

**答案 D**　把工作拆成可衔接的小批次，有机会减少等待。

<p lang="en">Finally, we propose a set of hardware-aware optimizations tailored to CloudMatrix384, including highly-optimized operators, <strong>microbatch-based pipelining</strong>, and INT8 quantization, to enhance execution efficiency and resource utilization.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k03) · [返回本题](#22-s593)

</details>

<a id="22-s594"></a>

**补594　每轮各专家 token 数不同会引入哪项额外成本？**

- A. 固定词表扩张
- B. 替换物理芯片
- C. 重新训练专家
- D. 动态内存分配

<details>
<summary>核对答案与原文</summary>

**答案 D**　通信形状随路由变化，相关缓冲区难以完全静态安排。

<p lang="en">This dynamism reduces execution efficiency due to the need for <strong>dynamic memory allocation</strong> and frequent CPU-NPU synchronization. (3) Sequential Dependencies: The sequential execution nature of the MoE computation creates dependencies between steps, reducing resource utilization and throughput.</p>

[原文第 20 页](../markdown/22-CloudMatrix384.md#p20) · [回看原理](#22-k03) · [返回本题](#22-s594)

</details>

<a id="22-s595"></a>

**补595　动态形状除了分配内存外还容易增加什么？**

- A. CPU 与 NPU 同步
- B. 固定精度位数
- C. 专家参数总量
- D. 物理链路数量

<details>
<summary>核对答案与原文</summary>

**答案 A**　控制端和执行端要频繁协调实际数据形状。

<p lang="en">This dynamism reduces execution efficiency due to the need for dynamic memory allocation and <strong>frequent CPU-NPU synchronization</strong>. (3) Sequential Dependencies: The sequential execution nature of the MoE computation creates dependencies between steps, reducing resource utilization and throughput.</p>

[原文第 20 页](../markdown/22-CloudMatrix384.md#p20) · [回看原理](#22-k03) · [返回本题](#22-s595)

</details>

<a id="22-s598"></a>

**补598　专家计算前要把 token 送到所选设备，对应哪个操作？**

- A. combine
- B. rollback
- C. checkpoint
- D. dispatch

<details>
<summary>核对答案与原文</summary>

**答案 D**　dispatch 负责分发，combine 负责合并返回结果。

<p lang="en">Second, we design a large-scale expert parallelism (EP) strategy that leverages the UB network to achieve efficient <strong>token dispatch</strong> and expert output combination.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k03) · [返回本题](#22-s598)

</details>

<a id="22-s599"></a>

**补599　示例中若每个 NPU die 恰放一个专家，放置 320 个不同专家需多少个这样的 die？**

- A. 640
- B. 320
- C. 80
- D. 160

<details>
<summary>核对答案与原文</summary>

**答案 B**　按一对一放置计算，die 的计数不能直接等同整机数量。

<p lang="en">This strategy supports a very large EP degree, e.g., <strong>EP320</strong>, enabling each NPU die to host exactly one expert, thus achieving low decode latency. Finally, we propose a set of hardware-aware optimizations tailored to CloudMatrix384, including highly-optimized operators, microbatch-based pipelining, and INT8 quantization, to enhance execution efficiency and resource utilization.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k03) · [返回本题](#22-s599)

</details>

### 4. 上下文缓存与模型缓存能否互换？　[回看原理](#22-k04)

<a id="22-s297"></a>

**补297　跨节点缓存池化简化了哪类调度？**

- A. 磁盘寻道调度
- B. 感知数据亲和性的调度
- C. 编译器指令排序
- D. 操作系统进程抢占

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Second, it eliminates the need for complex, <strong>affinity-aware scheduling</strong> mechanisms, thereby reducing architectural complexity and easing system maintenance.</p>

[原文第 18 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](#22-k04) · [返回本题](#22-s297)

</details>

<a id="22-s298"></a>

**补298　统一弹性缓存汇集了哪些节点的 DRAM？**

- A. 仅预填充节点
- B. 预填充和解码节点
- C. 仅外部存储节点
- D. 仅解码节点

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Third, by <strong>pooling DRAM</strong> resources across prefill and decode nodes, the system forms a unified, elastic caching substrate that enhances memory utilization, increases cache hit rates, and offers greater resilience under skewed or bursty workloads.</p>

[原文第 18 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](#22-k04) · [返回本题](#22-s298)

</details>

<a id="22-s597"></a>

**补597　汇集不同节点的 DRAM 有助于改善什么？**

- A. 改变模型层数
- B. 缓存利用率和命中率
- C. 扩大词元字典
- D. 减少物理 CPU 数

<details>
<summary>核对答案与原文</summary>

**答案 B**　共享池能把空闲容量提供给需求较高的节点。

<p lang="en">Third, by pooling DRAM resources across prefill and decode nodes, the system forms a unified, <strong>elastic caching substrate</strong> that enhances memory utilization, increases cache hit rates, and offers greater resilience under skewed or bursty workloads.</p>

[原文第 18 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](#22-k04) · [返回本题](#22-s597)

</details>

### 5. 吞吐量高能否推出聊天一定更流畅？　[回看原理](#22-k05)

<a id="22-s299"></a>

**补299　论文报告的单 NPU 预填充吞吐是多少？**

- A. 384 token/s
- B. 6688 token/s
- C. 320 token/s
- D. 1943 token/s

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">CloudMatrix-Infer delivers a prefill throughput of <strong>6,688 tokens/s</strong> per NPU, and a decode throughput of 1,943 tokens/s per NPU (at &lt;50 ms TPOT). These results correspond to compute efficiencies of 4.45 tokens/s/TFLOPS for prefill and 1.29 tokens/s/TFLOPS for decode, both exceeding published results for SGLang on NVIDIA H100 and DeepSeek on NVIDIA H800.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k05) · [返回本题](#22-s299)

</details>

<a id="22-s300"></a>

**补300　在 TPOT 小于 50 毫秒时报告的单 NPU 解码吞吐是多少？**

- A. 1943 token/s
- B. 910 token/s
- C. 6688 token/s
- D. 320 token/s

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">CloudMatrix-Infer delivers a prefill throughput of 6,688 tokens/s per NPU, and a decode throughput of <strong>1,943 tokens/s</strong> per NPU (at &lt;50 ms TPOT). These results correspond to compute efficiencies of 4.45 tokens/s/TFLOPS for prefill and 1.29 tokens/s/TFLOPS for decode, both exceeding published results for SGLang on NVIDIA H100 and DeepSeek on NVIDIA H800.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k05) · [返回本题](#22-s300)

</details>

<a id="22-s589"></a>

**补589　用户提交提示后等到首个输出所经历的时间用什么表示？**

- A. UB
- B. TTFT
- C. EP
- D. TPOT

<details>
<summary>核对答案与原文</summary>

**答案 B**　TTFT 衡量从提交到首个词元出现的等待。

<p lang="en">As a result, it minimizes redundant prefill computation, significantly lowers <strong>time-to-first-token</strong> (TTFT), and scales efficiently to long-context workloads without exhausting limited NPU memory.</p>

[原文第 16 页](../markdown/22-CloudMatrix384.md#p16) · [回看原理](#22-k05) · [返回本题](#22-s589)

</details>

<a id="22-s590"></a>

**补590　若稳定解码每个后续 token 恰用 40 毫秒，生成 25 个后续 token 约需多久？**

- A. 1 秒
- B. 40 秒
- C. 0.1 秒
- D. 25 秒

<details>
<summary>核对答案与原文</summary>

**答案 A**　25×40 毫秒＝1000 毫秒，不含首词等待。

<p lang="en">CloudMatrix-Infer delivers a prefill throughput of 6,688 tokens/s per NPU, and a decode throughput of <strong>1,943 tokens/s</strong> per NPU (at &lt;50 ms TPOT). These results correspond to compute efficiencies of 4.45 tokens/s/TFLOPS for prefill and 1.29 tokens/s/TFLOPS for decode, both exceeding published results for SGLang on NVIDIA H100 and DeepSeek on NVIDIA H800.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k05) · [返回本题](#22-s590)

</details>

<a id="22-s591"></a>

**补591　论文把预填充吞吐按算力归一化后报告多少 token/s/TFLOPS？**

- A. 4.45
- B. 1943
- C. 6688
- D. 1.29

<details>
<summary>核对答案与原文</summary>

**答案 A**　归一化数值与单 NPU 原始吞吐的单位不同。

<p lang="en">These results correspond to compute efficiencies of <strong>4.45 tokens/s/TFLOPS</strong> for prefill and 1.29 tokens/s/TFLOPS for decode, both exceeding published results for SGLang on NVIDIA H100 and DeepSeek on NVIDIA H800.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k05) · [返回本题](#22-s591)

</details>

<a id="22-s592"></a>

**补592　论文中 1.29 token/s/TFLOPS 对应哪个阶段？**

- A. 词表构建
- B. 解码
- C. 模型训练
- D. 预填充

<details>
<summary>核对答案与原文</summary>

**答案 B**　同一段把预填充和解码的归一化效率分别列出。

<p lang="en">These results correspond to compute efficiencies of 4.45 tokens/s/TFLOPS for prefill and <strong>1.29 tokens/s/TFLOPS</strong> for decode, both exceeding published results for SGLang on NVIDIA H100 and DeepSeek on NVIDIA H800.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k05) · [返回本题](#22-s592)

</details>

<a id="22-s600"></a>

**补600　按论文所报每颗 NPU 每秒处理 6688 个输入 token 计算，持续预填充 2 秒理论上能处理多少个？**

- A. 3886
- B. 1943
- C. 13376
- D. 6688

<details>
<summary>核对答案与原文</summary>

**答案 C**　6688×2＝13376，假设速率稳定，不代表任意在线请求的实测结果。

<p lang="en">CloudMatrix-Infer delivers a prefill throughput of <strong>6,688 tokens/s</strong> per NPU, and a decode throughput of 1,943 tokens/s per NPU (at &lt;50 ms TPOT). These results correspond to compute efficiencies of 4.45 tokens/s/TFLOPS for prefill and 1.29 tokens/s/TFLOPS for decode, both exceeding published results for SGLang on NVIDIA H100 and DeepSeek on NVIDIA H800.</p>

[原文第 1 页](../markdown/22-CloudMatrix384.md#p1) · [回看原理](#22-k05) · [返回本题](#22-s600)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
