# 16　NVIDIA A100 Tensor Core GPU：性能与创新

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/16-NVIDIA-A100.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/16-NVIDIA-A100.md)

[NVIDIA A100 Tensor Core GPU: Performance and Innovation](<../essays/文献16 IEEE_NVIDIA A100 Tensor Core GPU Performance and Innovation.pdf>) · Choquette 等，IEEE Micro，2021。下文页码按 PDF 从 1 起算，对应期刊第 29–35 页。

## 第一层　考前速记

**A100 采用 Ampere 架构。** 第三代 Tensor Core 加速矩阵计算，异步拷贝让数据搬运与计算重叠。L2 是片上缓存，HBM2 是显存。大任务要多张卡协作，选 NVLink 互联；多个小任务要共享同一张卡并隔离资源，选多实例 GPU（MIG），单卡最多可分成 7 个实例。〔第 1、3–6 页〕

## 第二层　原理讲解

<a id="16-k01"></a>

### 1. 计算单元变快，为什么还要改缓存和显存？

论文讨论的**强扩展（strong scaling）**希望在网络规模和可用并行度固定时，让同一个任务更快完成。神经网络各层有先后依赖，层内的矩阵计算可以切成小块，交给不同的流式多处理器（SM）并行处理。如果它们都在等数据，光提高矩阵运算速度就很难缩短总耗时。〔第 1–3 页，图 3〕

| 环节 | A100 的设计 | 能解决什么问题 |
| --- | --- | --- |
| 算得快 | 第三代 Tensor Core 支持 TF32、BF16、FP64 等格式和细粒度稀疏计算 | 加速矩阵运算，在满足稀疏条件时进一步提高计算吞吐量 |
| 反复用 | 各 SM 共享 L2，程序可影响数据在缓存中的保留优先级 | 让常用数据更可能留在片上，减少反复访问显存 |
| 供得上 | HBM2 提供高带宽显存 | 支持计算单元持续读写大量数据 |

图 4 中，A100 的 FP16 稠密计算和稀疏计算峰值分别为 312 和 624 TFLOPS（每秒万亿次浮点运算）。这个两倍关系只适用于相应格式和稀疏条件。实际程序还要搬数据、同步和通信，不能由此推出整个训练过程用时减半。〔第 3–4 页，图 4、图 6〕

<a id="16-k02"></a>

### 2. 异步拷贝省了哪一步？

假设一组线程要依次处理两块矩阵。传统路径先把数据从全局内存读到寄存器，再写入 SM 内的共享内存（SMEM）。A100 提供异步拷贝指令，可以绕过中转寄存器，直接把数据送入共享内存。〔第 3–4 页，图 5〕

| 阶段 | 数据搬运 | 计算 |
| --- | --- | --- |
| 准备 | 加载第一块 | 等第一块就绪 |
| 重叠 | 预取第二块到另一处缓冲区 | 处理第一块 |
| 切换 | 确认第二块已到达 | 处理第二块 |

异步的关键是**先发起、需要结果时再等待**。算第一块不依赖第二块，因此可以并行推进。开始使用第二块前，仍要确认数据就绪。〔第 6–7 页，图 8–9〕

**同学补充 · 例解**　重叠能省多少时间？每块搬运需 3 个时间单位，计算需 5 个。两块串行共 16 个单位。若第二次搬运被第一次计算完全覆盖，总耗时为 3 + 5 + 5 = 13，首块的搬运仍需等待。〔第 6–7 页〕

<a id="16-k03"></a>

### 3. 一项任务用多张卡，还是一张卡给多个任务用？

| 场景 | 对应机制 | 区别 |
| --- | --- | --- |
| 一个大模型需要多张 GPU 交换数据 | 第三代 NVLink 与 NVSwitch | NVLink 提供高速链路，NVSwitch 把多张卡连接起来 |
| 多个小推理任务各自用不满一张卡，还希望减少互相干扰 | MIG（Multi-Instance GPU） | 一张卡划分出多个实例，分别分配计算资源和通往显存的路径，包括 L2 缓存分区、内存控制器等 |

**容易混淆的数字。** 论文介绍的 A100 有 12 条 NVLink，每条每方向 25 GB/s，单向合计 300 GB/s，双向合计 600 GB/s。文中的 1555 GB/s 对应 HBM2 显存带宽。看到数字先找数据从哪里传到哪里，再判断方向。〔第 4–6 页，图 7、MIG 小节〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。Ampere 同时改进张量计算、数据移动和多租户隔离。区分 HBM2 显存带宽、L2 容量及 NVLink 互联带宽。 [原文第 3 页](../markdown/16-NVIDIA-A100.md#p3) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 怎样让一张 GPU 一边搬数据一边计算</summary>

显存读取矩阵块 → 异步搬进共享内存 → 张量核心计算 → 重叠下一块传输

**先知道 GPU 擅长什么**　CPU 擅长灵活控制、处理分支复杂的工作。GPU 把大量类似的小计算摆在一起做，例如同时更新矩阵里成千上万个元素。A100 是一款具体 GPU，Ampere 是它所属的架构。它内部有许多流式多处理器，简称 SM，每个 SM 里有不同用途的执行单元和可用来临时保存数据的空间。

**普通计算核心与张量核心**　举例计算矩阵的一格，把左矩阵的一行和右矩阵的一列对应相乘再相加。整个矩阵有许多格要做类似工作。Tensor Core 把小块矩阵乘加做成专门硬件，适合深度学习里的密集运算。它与通用的 CUDA 核心配合工作，不能只把两种核心的个数相加就预测应用速度。

**数据从哪里来**　HBM2 是容量较大的高带宽显存。L2 是多个 SM 共享的缓存，硬件可以留下近期可能再用的信息。共享内存在 SM 内，程序可安排同一线程块的线程共同使用。寄存器更贴近执行单元，通常保存单个线程手边的变量。把数据放在哪一层，决定了每次取用要走多远。

**为什么需要两块缓冲**　想象炒菜时有两块砧板。第一盘菜下锅后，另一块板上就能切下一盘。计算线程处理缓冲 A 时，异步复制把下一块数据送进缓冲 B。等 A 算完并确认 B 已经准备好，两者交换角色。这叫双缓冲。若没等复制完成就读取，或者计算还没结束就覆盖旧数据，重叠执行反而会产生错误。

**精度和稀疏各省什么**　浮点数用符号、指数和有效数字近似表示实数。指数关系到能表示多大多小，有效数字关系到分得多细。TF32、BF16、FP64 服务不同精度需求。稀疏表示很多值恰为零。若零值分布符合硬件规定的结构，可以省去部分无效乘法。任意删掉一些权重不保证会获得同样加速。

**一张卡怎样给多人用**　假设七个小任务都只需要整卡的一小部分，允许它们共享可以减少闲置。MIG 把特定计算和内存资源划为相互隔离的实例，减少租户之间干扰。这个问题与 NVLink 不同，后者解决不同处理器之间如何快速交换数据。看到吞吐数字先辨认它描述的是计算、显存访问还是卡间互联。

</details>

<details>
<summary>概念与易混点 · 张量计算变快后，A100 怎样让数据及时到达？</summary>

矩阵乘法常被分成许多小块。一个块在计算时，下一个块还要从显存搬到片上。若搬运和计算完全串行，张量核心越快，等待数据的时间越显眼。A100 同时改造计算、数据移动和资源隔离。

**Tensor Core**　针对矩阵乘加设计的计算单元。第三代增加 TF32、BF16 和 FP64 等支持，适应不同的精度与吞吐需求。

**存储层次**　HBM2 提供大容量和高带宽，L2 在多个 SM 之间缓冲数据，共享内存由线程块显式复用。NVLink 负责芯片之间的连接。

**MIG**　多实例 GPU 将一张物理卡划分成多个硬件实例，为不同任务提供计算和内存资源隔离，论文所述 A100 最多支持七个实例。

**切块并复用**　把一大次矩阵运算拆成可装进共享内存的块。多个线程重复使用这些元素，降低从 HBM2 反复读取的需求。

**异步搬运**　旧路径常经寄存器中转到共享内存。A100 可把全局内存数据直接异步送进共享内存，减少中转占用。消费数据之前仍要确认拷贝完成。

**重叠与稀疏**　计算当前块时预取下一块，隐藏部分等待。对于符合硬件规定模式的结构化稀疏权重，张量核心还可跳过部分零值运算。

**流水线算例**　假设每块搬运耗时 3 个单位，计算耗时 5 个单位。两块串行需要 16，理想重叠时先搬 3、算第一块同时搬第二块、再算第二块，共 13。开始和结束阶段仍有额外成本。

**别把带宽相加**　首页把 HBM2 的 1555 GB/s 约写为 1.6 TB/s，600 GB/s 是 NVLink 互联带宽，40 MB 则是 L2 容量。三者描述不同位置的资源。

</details>

<details>
<summary>自测 · 为什么异步拷贝发出后不能立刻随意读取目的地址？</summary>

发出指令只表示搬运已开始。使用数据前必须等待对应操作完成并做好线程间同步。

</details>

对照练习　[补214](#16-s214) · [补216](#16-s216) · [补219](#16-s219) · [补221](#16-s221) · [补510](#16-s510) · [补511](#16-s511) · [补512](#16-s512)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="16-q01"></a>

**1. 团队想评估论文所说的强扩展能力。下面哪个测试最合适？**

- A. 增大问题规模以维持每个处理单元的负载
- B. 增加一张卡上独立租户的数量
- C. 把多个推理任务合并到更大的批次
- D. 保持网络规模和可用并行度不变，比较完成同一任务的时间

<details>
<summary>查看答案与依据 · 16-q01</summary>

### 16-q01　**答案 D**

强扩展关注固定问题的完成时间。A 让问题规模随算力增长，属于弱扩展的思路。

[原文第 1、3 页，Strong Scaling](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [重答本题](#16-q01)

</details>

<a id="16-q02"></a>

**2. 哪个部件直接负责利用 TF32 等格式加速矩阵运算？**

- A. 第三代 Tensor Core
- B. 第三代 NVLink
- C. L2 缓存驻留控制
- D. MIG 实例划分机制

<details>
<summary>查看答案与依据 · 16-q02</summary>

### 16-q02　**答案 A**

Tensor Core 执行矩阵运算。B 同样有“第三代”这一限定，但负责互联。

[原文第 1、3 页，图 4](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [重答本题](#16-q02)

</details>

<a id="16-q03"></a>

**3. 对于 A100 的异步数据搬运，哪项描述正确？**

- A. 先等待下一块加载完成，才能开始计算当前独立的数据块
- B. 全局内存中的数据可以绕过中转寄存器进入共享内存，使用前仍需确认就绪
- C. 完成异步拷贝后，所有 SM 的共享内存自动合并
- D. 发起拷贝后就可以立即读取目标位置，无需考虑数据是否到达

<details>
<summary>查看答案与依据 · 16-q03</summary>

### 16-q03　**答案 B**

数据能直接进入共享内存，等待可以推迟到真正使用前。D 把发起拷贝误当成完成拷贝。

[原文第 3–4、6–7 页，图 5、8、9](../markdown/16-NVIDIA-A100.md#p3) · [回看原理](#16-k02) · [重答本题](#16-q03)

</details>

<a id="16-q04"></a>

**4. 七个轻量推理任务希望共用一张 A100，又要隔离计算和显存访问资源。应优先考虑哪项设计？**

- A. NVSwitch
- B. 细粒度稀疏计算
- C. MIG
- D. 提高某些地址的 L2 保留优先级

<details>
<summary>查看答案与依据 · 16-q04</summary>

### 16-q04　**答案 C**

MIG 最多划分 7 个实例，分配各自的计算及内存系统资源。D 只能影响缓存保留策略，无法建立独立 GPU 实例。

[原文第 4、6 页，MIG 小节](../markdown/16-NVIDIA-A100.md#p4) · [回看原理](#16-k03) · [重答本题](#16-q04)

</details>

<a id="16-q05"></a>

**5. 按论文给出的链路配置，12 条 NVLink 的 600 GB/s 指哪项指标？**

- A. 单条链路的单向带宽
- B. 一张卡的 HBM2 显存带宽
- C. 一张卡全部 NVLink 的单向总带宽
- D. 一张卡全部 NVLink 的双向总带宽

<details>
<summary>查看答案与依据 · 16-q05</summary>

### 16-q05　**答案 D**

12 × 25 × 2 = 600 GB/s。C 只有 300 GB/s，B 描述的是另一条数据路径。

[原文第 4–5 页，A100 Gen 3 NVLink](../markdown/16-NVIDIA-A100.md#p4) · [回看原理](#16-k03) · [重答本题](#16-q05)

</details>

<a id="16-q06"></a>

**6. 图 4 中 FP16 稀疏计算的峰值吞吐量是稠密计算的两倍。能据此得出什么结论？**

- A. 所有 FP16 训练任务的总时间都减半
- B. 在支持的稀疏条件下矩阵计算吞吐量可提高，整体加速还受数据供应等因素影响
- C. HBM2 的物理带宽随之增加一倍
- D. 使用 MIG 将 GPU 分成两份就能获得这项收益

<details>
<summary>查看答案与依据 · 16-q06</summary>

### 16-q06　**答案 B**

图中比较的是满足条件的计算吞吐量。A 忽略了搬运和通信，D 把计算加速与实例隔离混在一起。

[原文第 1、3 页，图 4、SM Core](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [重答本题](#16-q06)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 计算单元变快，为什么还要改缓存和显存？　[回看原理](#16-k01)

<a id="16-s210"></a>

**补210　A100 属于哪一代架构？**

- A. Ampere
- B. Volta
- C. Pascal
- D. Tesla

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The NVIDIA <strong>Ampere architecture</strong>-based A100 GPU brings recordsetting scale and novel capabilities to these workloads. The A100 GPU is 54 billion transistors built on TSMC’s 7-nm process.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s210)

</details>

<a id="16-s211"></a>

**补211　文中 A100 使用什么制造工艺？**

- A. 三星 28 nm
- B. 台积电 7 nm
- C. 台积电 16 nm
- D. 台积电 5 nm

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">The A100 GPU is 54 billion transistors built on TSMC’s <strong>7-nm process</strong>. It has 108 streaming microprocessors (SMs) with 6912 CUDA cores, 40 MB of L2 cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and 1.6 TB/s of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s211)

</details>

<a id="16-s212"></a>

**补212　论文介绍的 A100 有多少个 SM？**

- A. 64
- B. 80
- C. 108
- D. 128

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">It has <strong>108 streaming</strong> microprocessors (SMs) with 6912 CUDA cores, 40 MB of L2 cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and 1.6 TB/s of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s212)

</details>

<a id="16-s213"></a>

**补213　每颗文中所述 A100 含多少 CUDA 核心？**

- A. 2048
- B. 4096
- C. 16384
- D. 6912

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It has 108 streaming microprocessors (SMs) with <strong>6912 CUDA</strong> cores, 40 MB of L2 cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and 1.6 TB/s of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s213)

</details>

<a id="16-s214"></a>

**补214　A100 张量核心增加了哪组数据类型支持？**

- A. 仅 FP16
- B. 仅 FP8
- C. BF16、TF32、FP64
- D. 仅 INT8 和 INT4

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Inside the A100 SM are new third-generation tensor cores with support for fine-grain sparsity and new BFloat16 (BF16), <strong>TensorFloat-32</strong> (TF32), and FP64 datatypes.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s214)

</details>

<a id="16-s215"></a>

**补215　A100 张量核心支持哪种粒度的结构化稀疏？**

- A. 细粒度稀疏
- B. 仅整层跳过
- C. 仅整行删除
- D. 仅全矩阵为零

<details>
<summary>核对答案与原文</summary>

**答案 A**　原文强调细粒度稀疏。只有满足硬件支持的稀疏条件，才可按相应的稀疏吞吐量来估计性能。

<p lang="en">Inside the A100 SM are new third-generation tensor cores with support for <strong>fine-grain sparsity</strong> and new BFloat16 (BF16), TensorFloat-32 (TF32), and FP64 datatypes.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s215)

</details>

<a id="16-s217"></a>

**补217　文中 A100 的 L2 缓存容量是多少？**

- A. 4 MB
- B. 40 MB
- C. 80 MB
- D. 16 MB

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">It has 108 streaming microprocessors (SMs) with 6912 CUDA cores, <strong>40 MB of L2</strong> cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and 1.6 TB/s of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s217)

</details>

<a id="16-s218"></a>

**补218　L2 为提高带宽并降低延迟分成几个分区？**

- A. 2
- B. 4
- C. 8
- D. 16

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The L2 cache is <strong>divided into two partitions</strong> to enable higher bandwidth and lower latency memory access (Figure 6). Each L2 partition localizes and caches data for memory accesses from SMs directly connected to the partition.</p>

[原文第 3 页](../markdown/16-NVIDIA-A100.md#p3) · [回看原理](#16-k01) · [返回本题](#16-s218)

</details>

<a id="16-s219"></a>

**补219　按文中首页的近似值，A100 的 HBM2 带宽是多少？**

- A. 600 GB/s
- B. 100 GB/s
- C. 16 TB/s
- D. 1.6 TB/s

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It has 108 streaming microprocessors (SMs) with 6912 CUDA cores, 40 MB of L2 cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and <strong>1.6 TB/s</strong> of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s219)

</details>

<a id="16-s510"></a>

**补510　该 A100 芯片约有多少晶体管？**

- A. 54 亿
- B. 5400 亿
- C. 540 亿
- D. 5.4 亿

<details>
<summary>核对答案与原文</summary>

**答案 C**　54 billion 对应 540 亿。

<p lang="en">The A100 GPU is <strong>54 billion transistors</strong> built on TSMC’s 7-nm process. It has 108 streaming microprocessors (SMs) with 6912 CUDA cores, 40 MB of L2 cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and 1.6 TB/s of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s510)

</details>

<a id="16-s511"></a>

**补511　按论文给出的活跃 SM 与 CUDA 核总数，平均每 SM 有多少 CUDA 核？**

- A. 64
- B. 108
- C. 32
- D. 128

<details>
<summary>核对答案与原文</summary>

**答案 A**　6912 除以 108 等于 64。

<p lang="en">It has 108 streaming microprocessors (SMs) with <strong>6912 CUDA cores</strong>, 40 MB of L2 cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and 1.6 TB/s of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s511)

</details>

<a id="16-s514"></a>

**补514　A100 张量核心重新组织后的工作粒度是多少线程？**

- A. 8
- B. 32
- C. 64
- D. 128

<details>
<summary>核对答案与原文</summary>

**答案 B**　文中将其与 V100 的 8 线程粒度对比。

<p lang="en">In A100, the tensor cores were reorganized and enhanced to <strong>work at 32-thread granularity</strong>. This reduces the number of times data needs to be loaded and reduces SMEM bandwidth by half.</p>

[原文第 3 页](../markdown/16-NVIDIA-A100.md#p3) · [回看原理](#16-k01) · [返回本题](#16-s514)

</details>

<a id="16-s515"></a>

**补515　按论文的张量数据加载比较，共享内存带宽需求约降到多少？**

- A. 零
- B. 原先一半
- C. 四倍
- D. 两倍

<details>
<summary>核对答案与原文</summary>

**答案 B**　减少重复加载使所需带宽下降，此处说的是需求。

<p lang="en">This reduces the number of times data needs to be loaded and <strong>reduces SMEM bandwidth by half</strong>. Data transfer efficiency from the memory system was also improved.</p>

[原文第 3 页](../markdown/16-NVIDIA-A100.md#p3) · [回看原理](#16-k01) · [返回本题](#16-s515)

</details>

<a id="16-s516"></a>

**补516　数据压缩收益最依赖什么？**

- A. 线程启动顺序
- B. 数据是否具有可压缩模式
- C. 文件名长度
- D. CPU 型号

<details>
<summary>核对答案与原文</summary>

**答案 B**　压缩只在适合的数据模式下带来明显收益。

<p lang="en">A100 Compute Data Compression To boost DRAM bandwidth and L2 capacity, A100 implements a data-compression feature for sparsity and <strong>other compressible data patterns</strong>.</p>

[原文第 4 页](../markdown/16-NVIDIA-A100.md#p4) · [回看原理](#16-k01) · [返回本题](#16-s516)

</details>

<a id="16-s517"></a>

**补517　如何让硬件知道哪些缓冲区可尝试压缩？**

- A. 更改 GPU 时钟
- B. 通过 API 标记
- C. 删掉 L2
- D. 重启操作系统

<details>
<summary>核对答案与原文</summary>

**答案 B**　先标记候选区域，硬件再检查数据特征。

<p lang="en">Compression is initiated by marking buffers available for compressibility using <strong>new APIs in CUDA 11</strong>. Data written to these buffers is examined inside the L2 by the hardware.</p>

[原文第 4 页](../markdown/16-NVIDIA-A100.md#p4) · [回看原理](#16-k01) · [返回本题](#16-s517)

</details>

<a id="16-s518"></a>

**补518　压缩硬件在哪里检查写入的数据？**

- A. L2 内
- B. CPU 指令缓存
- C. 主机文件系统
- D. PCIe 驱动日志

<details>
<summary>核对答案与原文</summary>

**答案 A**　该特性位于缓存与内存数据路径中。

<p lang="en">Data written to these buffers is <strong>examined inside the L2</strong> by the hardware. For specific data patterns that match the hardware algorithms, the data are compressed and written back to the L2.</p>

[原文第 4 页](../markdown/16-NVIDIA-A100.md#p4) · [回看原理](#16-k01) · [返回本题](#16-s518)

</details>

<a id="16-s520"></a>

**补520　按 1.6 TB/s 持续传输 1 毫秒，理想传输量约多少十进制 GB？**

- A. 0.16
- B. 160
- C. 1.6
- D. 16

<details>
<summary>核对答案与原文</summary>

**答案 C**　1600 GB/s 乘 0.001 秒得 1.6 GB。

<p lang="en">It has 108 streaming microprocessors (SMs) with 6912 CUDA cores, 40 MB of L2 cache, 600 GB/s of NVIDIA NVLink interconnect bandwidth, and <strong>1.6 TB/s</strong> of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k01) · [返回本题](#16-s520)

</details>

### 2. 异步拷贝省了哪一步？　[回看原理](#16-k02)

<a id="16-s216"></a>

**补216　SM 为数据搬移引入了什么新机制？**

- A. 同步磁盘拷贝
- B. 强制 CPU 中转
- C. 逐字节远程调用
- D. 异步数据移动指令

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The SM also adds new <strong>asynchronous data movement instructions</strong> and barriers which work together to efficiently stream data in a programmer-friendly way.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k02) · [返回本题](#16-s216)

</details>

<a id="16-s512"></a>

**补512　A100 新异步指令能直接将全局内存数据送往哪里？**

- A. 指令缓存
- B. 主机文件
- C. 网络交换机
- D. 共享内存

<details>
<summary>核对答案与原文</summary>

**答案 D**　计算前把数据放进线程块可复用的位置。

<p lang="en">In A100, a new <strong>asynchronous combined</strong> load-globalstore-shared instruction was added which transfers data directly into SMEM, bypassing the register file and increasing efficiency.</p>

[原文第 3 页](../markdown/16-NVIDIA-A100.md#p3) · [回看原理](#16-k02) · [返回本题](#16-s512)

</details>

<a id="16-s513"></a>

**补513　相比 V100 的中转路径，异步复制绕过什么？**

- A. 目标共享内存
- B. 计算指令
- C. 寄存器文件
- D. 所有地址转换

<details>
<summary>核对答案与原文</summary>

**答案 C**　直接进入共享内存可减少寄存器中转。

<p lang="en">In A100, a new asynchronous combined load-globalstore-shared instruction was added which transfers data directly into SMEM, <strong>bypassing the register file</strong> and increasing efficiency.</p>

[原文第 3 页](../markdown/16-NVIDIA-A100.md#p3) · [回看原理](#16-k02) · [返回本题](#16-s513)

</details>

### 3. 一项任务用多张卡，还是一张卡给多个任务用？　[回看原理](#16-k03)

<a id="16-s220"></a>

**补220　论文所列 A100 的 NVLink 总互联带宽是多少？**

- A. 160 GB/s
- B. 1.6 TB/s
- C. 600 GB/s
- D. 40 GB/s

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">It has 108 streaming microprocessors (SMs) with 6912 CUDA cores, 40 MB of L2 cache, <strong>600 GB/s</strong> of NVIDIA NVLink interconnect bandwidth, and 1.6 TB/s of HBM2 memory bandwidth.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k03) · [返回本题](#16-s220)

</details>

<a id="16-s221"></a>

**补221　多实例机制最多把 A100 划成几个 GPU 实例？**

- A. 7
- B. 2
- C. 16
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The new MIG feature can partition each A100 into as many as <strong>seven GPU Instances</strong> for optimal utilization, effectively expanding access to every user and application.</p>

[原文第 6 页](../markdown/16-NVIDIA-A100.md#p6) · [回看原理](#16-k03) · [返回本题](#16-s221)

</details>

<a id="16-s222"></a>

**补222　多租户场景中实例化有何价值？**

- A. 合并租户地址空间
- B. 移除内存保护
- C. 提供服务质量和故障隔离
- D. 将所有任务强制串行

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Using this capability, MIG can partition available GPU compute resources to provide a defined quality of service (QoS) with <strong>fault isolation</strong> for different clients (such as VMs, containers, processes, and so on).</p>

[原文第 6 页](../markdown/16-NVIDIA-A100.md#p6) · [回看原理](#16-k03) · [返回本题](#16-s222)

</details>

<a id="16-s519"></a>

**补519　多块 A100 除直接互联外还可借助什么设备连接？**

- A. CPU 页表
- B. NVSwitch
- C. 普通磁盘阵列
- D. L1 控制器

<details>
<summary>核对答案与原文</summary>

**答案 B**　交换设备帮助构成多 GPU 互联。

<p lang="en">It also has new elastic GPU capabilities including scaleout support with multi-instance GPU (MIG) virtualization, and scale-up support with a third-generation 50-Gb/s NVLink I/O interface connecting multiple A100s directly or through NVIDIA’s <strong>NVSwitch</strong>.</p>

[原文第 1 页](../markdown/16-NVIDIA-A100.md#p1) · [回看原理](#16-k03) · [返回本题](#16-s519)

</details>

<a id="16-s521"></a>

**补521　若每名用户独占一个 MIG 实例，一张文中 A100 能同时容纳 8 名这样的用户吗？**

- A. 不能，最多 7 个实例
- B. 能，最多 8 个
- C. 能，最多 108 个
- D. 能，数量无限

<details>
<summary>核对答案与原文</summary>

**答案 A**　一张卡的实例上限不能用核心数替代。

<p lang="en">The new MIG feature can partition each A100 into as many as <strong>seven GPU Instances</strong> for optimal utilization, effectively expanding access to every user and application.</p>

[原文第 6 页](../markdown/16-NVIDIA-A100.md#p6) · [回看原理](#16-k03) · [返回本题](#16-s521)

</details>

<a id="16-s522"></a>

**补522　多租户希望一个实例故障对其他实例影响较小，应优先考虑什么？**

- A. 数据压缩
- B. TF32
- C. MIG
- D. 权重稀疏

<details>
<summary>核对答案与原文</summary>

**答案 C**　MIG 面向资源划分与隔离，其他选项主要改进计算或访存。

<p lang="en">Using this capability, MIG can partition available GPU compute resources to provide a defined quality of service (QoS) with <strong>fault isolation</strong> for different clients (such as VMs, containers, processes, and so on).</p>

[原文第 6 页](../markdown/16-NVIDIA-A100.md#p6) · [回看原理](#16-k03) · [返回本题](#16-s522)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
