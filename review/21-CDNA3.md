# 21　AMD CDNA3 GPU 的性能、功率与能耗

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/21-CDNA3.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/21-CDNA3.md)

[Characterizing Performance, Power, and Energy of AMD CDNA3 GPU Family](../essays/%E6%96%87%E7%8C%AE21%20SC25_Characterizing%20Performance%2C%20Power%2C%20and%20Energy%20of%20AMD%20CDNA3%20GPU%20Family.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**这是一项针对 MI300X 与 MI325X 的第三方实测研究。** 先用微基准分离计算、存储和通信瓶颈，再用应用检查实际收益。单个计算单元的峰值不能直接外推到整卡，功率上限会影响频率和扩展。高吞吐与低单位工作能耗可能对应不同配置。

## 第二层　原理讲解

<a id="21-k01"></a>

### 1. 两款同架构 GPU 为什么仍值得比较？

两款设备都基于 CDNA3，计算部分相近，但 MI325X 采用 HBM3E，并且具有更高的存储容量、带宽和功率预算。若应用运行更快，可能因为数据更容易留在显存里，也可能因为可同时维持更多活跃计算资源。论文因此分别测计算单元、存储和应用，并安排功率限制条件来拆分影响。〔第 1–3 页〕

<a id="21-k02"></a>

### 2. 单个 CU 接近峰值，为什么整卡未必能做到？

微基准可以让一个计算单元持续执行目标指令，观察局部执行能力。更多计算单元同时工作时，整卡功耗上升，可能触及功率上限，导致可维持的工作频率下降。论文在相应整卡测试中报告 MI300X 和 MI325X 分别达到理论峰值的约 85% 与 95%。这是特定测试下的比例。〔第 4–6、11 页〕

**同学补充 · 例解**　计算单元要数实际启用的数量。每个 XCD 有 40 个 CU，为提高制造良率启用 38 个。全卡 8 个 XCD 共有 304 个活跃 CU，计算单元利用率时应先确认峰值采用的数量。〔第 2 页〕

<a id="21-k03"></a>

### 3. “带宽更大”要问清是哪一段？

从芯片内部缓存访问，到 GPU 读写片外 HBM，再到 CPU 与 GPU 或多张卡之间的数据交换，经过的硬件路径各不相同。测到 HBM 带宽增加，只能直接说明对应路径的供数能力变化。论文发现两款卡片上存储表现接近，片外带宽则有区别，因此依赖不同层次的程序收益可能不同。〔第 6–8 页〕

<a id="21-k04"></a>

### 4. 功率和能耗如何区分？

功率表示单位时间内消耗能量的速率，能耗取决于整个运行过程。举例说，某任务平均用 600 瓦跑 2 秒，消耗 1200 焦耳；另一配置用 800 瓦跑 1 秒，消耗 800 焦耳。比较完成等量工作所需能量时，要同时看功率与持续时间，还要检查任务量是否相同。〔第 4、8–11 页〕

<a id="21-k05"></a>

### 5. 为什么还要跑大模型推理？

微基准尽量把因素拆开，真实应用却会同时使用多种资源。长上下文和较多并发请求会扩大缓存需求。原文报告在长输入配置下，MI300X 的某个高并发测试出现显存不足。此时比较的首先是能否容纳该工作负载，不能仅依据浮点峰值解释结果。〔第 9–11 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。对照 MI300X 和 MI325X 的计算单元、存储和功率。区分绝对性能与能效，留意相同功率上限下显存带宽的贡献。 [原文第 9 页](../markdown/21-CDNA3.md#p9) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 如何读一篇比较两款 GPU 的实验论文</summary>

固定比较条件 → 用微基准辨别瓶颈 → 在实际应用复测 → 同时比较时间与能量

**先学会问在比什么**　同一项任务，甲卡 10 秒完成、乙卡 12 秒完成，只能说甲的完成时间较短。若要买设备，还可能关心每秒处理几个样本、每个样本花多少电、同样功率预算下能做多少工作。论文把性能、功率、能量放在一起，提醒读者判断“更好”之前先固定评价指标。

**从线程到芯粒**　AMD 把一起执行的线程组叫 wavefront，本文架构每组 64 个线程。CU 是处理这些工作的计算单元，里面有擅长逐元素算术的向量单元，也有擅长矩阵运算的专用单元。多个 CU 做在一小块芯片上，这个计算芯粒称 XCD。多个芯粒再封装成一颗完整设备。相同 CU 数并不能保证所有负载表现一样。

**为什么微基准要改变数组大小**　反复访问一个很小的数组，它可能一直留在高速缓存中。逐步扩大数组，数据会装不进原来那一级缓存，需要去更远的层次读取。把横轴设为正在使用的数据规模，纵轴设为读取延迟或带宽，就可能在不同规模看到台阶。这里的工作集指当前这段计算实际反复用到的数据量。

**矩阵乘向量和乘矩阵差在哪**　读入一大张权重表，乘一个向量时，每个权重通常只参与这一次向量计算。若一次乘许多列，同一个权重就能服务多个输出。衡量搬入一个字节能做多少次运算的量叫算术强度。它低时可能主要等显存，它高时可能主要等计算单元。实际还要考虑实现有没有把可复用的数据留住。

**读懂功率限制实验**　MI325X 的额定板卡功率上限更高，显存代际和带宽也不同。如果直接比较两张默认配置，速度差中可能同时含有供电和存储因素。再把 MI325X 限在与 MI300X 相同的功率水平，有助于判断在同一供电预算下还有多少优势。额定上限表示最多允许到哪里，不能直接当作测试全程实耗。

**从曲线算电费**　功率会随时间变化，精确总能量是功率随时间的积分，可以先理解成每小段的平均功率乘时间再相加。若一项任务前 2 秒用 600 W、后 3 秒用 800 W，总能量是 3600 J。若完成 180 个样本，每个样本约耗 20 J。比较不同配置时还应确认样本数、数据精度和任务内容相同。

</details>

<details>
<summary>概念与易混点 · 功率上限更高、跑得更快，就一定更省电吗？</summary>

论文对照 MI300X 与 MI325X，在微基准和真实应用上分别测量性能、功率与能量。理解结果的关键是先判断工作负载受什么资源限制，再看多消耗的电力换来了多少速度。

**CU、XCD 和 wavefront**　CU 是计算单元，XCD 是包含多个 CU 的计算芯粒。每颗 XCD 有 38 个活跃 CU，8 颗共 304 个。CDNA3 的 wavefront 含 64 个线程。

**存储层次**　数据可能来自向量 L1、芯粒内共享 L2、末级缓存或 HBM。工作集超过某级容量后，访问延迟和有效带宽可能明显变化。

**功率与能量**　瓦特表示单位时间耗能，焦耳表示累计能量。完成同样工作时，能量约等于平均功率乘执行时间。功率上限与实际平均功率要分开看。

**隔离资源**　微基准单独测试向量单元、矩阵核心和各级存储，观察从少量 CU 扩展到全卡后，吞吐是否还能随并行度增加。

**判断瓶颈**　矩阵乘矩阵 GEMM 往往能复用数据，矩阵乘向量 GEMV 则常需读取大量权重、每个元素参与运算较少，后者更容易受带宽限制。

**控制功率比较**　对照 MI300X 的 750 W、MI325X 的 1000 W，以及把 MI325X 限到 750 W 的结果。相近功率条件有助于判断更高的 HBM3E 带宽带来了多少收益。

**算一次总能量**　假设同一任务在两种设置下分别以平均 900 W 跑 10 秒、平均 700 W 跑 11 秒。第一种耗 9000 J，第二种耗 7700 J。较慢的设置反而节省约 14.4% 能量。

**怎样表述论文结论**　论文发现限功率的 MI325X 在不少测试中能效更好，但具体结果取决于应用、数据类型和规模。若有严格完成时限，还要排除无法按时完成的配置。

</details>

<details>
<summary>自测 · 把一项带宽受限任务的计算峰值翻倍，速度就会翻倍吗？</summary>

通常不会。计算单元仍可能等待数据，提升有效带宽或增加数据复用才更直接。

</details>

对照练习　[补277](#21-s277) · [补278](#21-s278) · [补285](#21-s285) · [补286](#21-s286) · [补575](#21-s575) · [补576](#21-s576) · [补577](#21-s577)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="21-q01"></a>

**1. 哪项能解释两款设备在较大工作集下可能呈现不同表现？**

- A. 显存容量在任何负载下都不起作用
- B. 显存规格与功率预算不同
- C. 只有一款设备能执行矩阵运算
- D. 两者根本没有共同架构

<details>
<summary>查看答案与依据 · 21-q01</summary>

### 21-q01　**答案 B**

架构相近并不代表存储配置和功率上限相同，应隔离变量再判断因果。

[原文第 1–3 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k01) · [重答本题](#21-q01)

</details>

<a id="21-q02"></a>

**2. 活跃计算单元增加后吞吐量增长低于线性，论文强调的原因是什么？**

- A. 设备只能逐个启用 CU
- B. 每个 CU 的物理算术单元数量随之减少
- C. 整卡功率限制影响持续运行
- D. 单 CU 测试已覆盖全卡功率约束

<details>
<summary>查看答案与依据 · 21-q02</summary>

### 21-q02　**答案 C**

局部测试与整卡测试的功率环境不同，不能把单 CU 成绩直接乘以 CU 数量。

[原文第 4–6、11 页](../markdown/21-CDNA3.md#p4) · [回看原理](#21-k02) · [重答本题](#21-q02)

</details>

<a id="21-q03"></a>

**3. 测得 HBM 读写带宽提升，哪项推论最谨慎？**

- A. 受片外供数限制的任务可能获益
- B. 跨卡通信延迟必然下降
- C. 所有算术指令速度同比提高
- D. 所有缓存访问时间同比减半

<details>
<summary>查看答案与依据 · 21-q03</summary>

### 21-q03　**答案 A**

一个层次的带宽变化不足以推断其他层次的延迟，尤其要区分片上和片外。

[原文第 6–8 页](../markdown/21-CDNA3.md#p6) · [回看原理](#21-k03) · [重答本题](#21-q03)

</details>

<a id="21-q04"></a>

**4. 同一任务平均功率 500 瓦、持续 3 秒，消耗多少能量？**

- A. 1500 瓦
- B. 500 焦耳
- C. 约 167 焦耳
- D. 1500 焦耳

<details>
<summary>查看答案与依据 · 21-q04</summary>

### 21-q04　**答案 D**

平均功率乘以时长得到能量。瓦表示功率，焦耳表示能量。

[原文第 4、8–11 页](../markdown/21-CDNA3.md#p4) · [回看原理](#21-k04) · [重答本题](#21-q04)

</details>

<a id="21-q05"></a>

**5. 并发增加后某配置直接出现显存不足，应优先检查什么？**

- A. 仅检查互联时延
- B. 仅检查算子编译耗时
- C. 模型、缓存和临时数据的总占用
- D. 仅检查峰值浮点运算数

<details>
<summary>查看答案与依据 · 21-q05</summary>

### 21-q05　**答案 C**

容量决定特定工作集能否装下，带宽和算力主要影响能够执行时的速度。

[原文第 9–11 页](../markdown/21-CDNA3.md#p9) · [回看原理](#21-k05) · [重答本题](#21-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 两款同架构 GPU 为什么仍值得比较？　[回看原理](#21-k01)

<a id="21-s275"></a>

**补275　这项第三方评测比较哪两款 GPU？**

- A. MI300X 和 MI325X
- B. MI100 和 MI200
- C. V100 和 P100
- D. A100 和 H100

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">This paper serves as a comprehensive third-party evaluation of the AMD CDNA3 GPU, <strong>specifically the MI300X</strong> and MI325X, by characterizing their performance, power, and energy efficiency using microbenchmark and real-world applications.</p>

[原文第 1 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k01) · [返回本题](#21-s275)

</details>

<a id="21-s276"></a>

**补276　作者如何兼顾底层能力和应用表现？**

- A. 微基准与真实应用结合
- B. 仅用空载功率
- C. 仅用规格表
- D. 只做理论推导

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">This paper serves as a comprehensive third-party evaluation of the AMD CDNA3 GPU, specifically the MI300X and MI325X, by characterizing their performance, power, and energy efficiency using <strong>microbenchmark and real-world</strong> applications.</p>

[原文第 1 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k01) · [返回本题](#21-s276)

</details>

<a id="21-s283"></a>

**补283　MI300X 的显存配置是什么？**

- A. 256 GB HBM3E
- B. 128 GB GDDR6
- C. 192 GB HBM3
- D. 80 GB HBM2

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Ds, # CUs Eight Chiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Type <strong>192 GB HBM3</strong> (8H) 256 GB HBM3E (12H) Memory Chip &amp; Bus Eight HBM chips, 8192-bit bus width (1024-bit×8) Memory BW1 &amp; Clock 4.84 TBps @ 1300 MHz 5.58 TBps @ 1500 MHz CPU (2 CPUs in FCLGA4677 Sockets) Model (# Cores) Intel Xeon Platin</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k01) · [返回本题](#21-s283)

</details>

<a id="21-s284"></a>

**补284　MI325X 的显存配置是什么？**

- A. 256 GB HBM3E
- B. 128 GB HBM2
- C. 192 GB HBM3
- D. 512 GB DDR5

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">hiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Type 192 GB HBM3 (8H) <strong>256 GB HBM3E</strong> (12H) Memory Chip &amp; Bus Eight HBM chips, 8192-bit bus width (1024-bit×8) Memory BW1 &amp; Clock 4.84 TBps @ 1300 MHz 5.58 TBps @ 1500 MHz CPU (2 CPUs in FCLGA4677 Sockets) Model (# Cores) Intel Xeon Platinum 8460Y+ (40 core</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k01) · [返回本题](#21-s284)

</details>

<a id="21-s579"></a>

**补579　两款被测 GPU 的峰值时钟有何关系？**

- A. 后者翻倍
- B. 后者只有一半
- C. 前者翻倍
- D. 均为 2100 MHz

<details>
<summary>核对答案与原文</summary>

**答案 D**　峰值时钟一致不代表实际功率和带宽都一致。

<p lang="en">The operands are loaded from off-chip Table 1: Hardware Configuration Platform Dell PowerEdge XE9680 GPU (8 GPUs on Universal Baseboard) Model AMD Instinct MI300X AMD Instinct MI325X Peak Clock &amp; Power <strong>2,100 MHz</strong>, 750 W TBP 2,100 MHz, 1000 W TBP # XCDs, # CUs Eight Chiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k01) · [返回本题](#21-s579)

</details>

<a id="21-s582"></a>

**补582　MI325X 比 192 GB 的 MI300X 多多少显存？**

- A. 32 GB
- B. 64 GB
- C. 128 GB
- D. 16 GB

<details>
<summary>核对答案与原文</summary>

**答案 B**　256 减 192 得 64，容量增大并不等于吞吐同比提升。

<p lang="en">hiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Type 192 GB HBM3 (8H) <strong>256 GB HBM3E</strong> (12H) Memory Chip &amp; Bus Eight HBM chips, 8192-bit bus width (1024-bit×8) Memory BW1 &amp; Clock 4.84 TBps @ 1300 MHz 5.58 TBps @ 1500 MHz CPU (2 CPUs in FCLGA4677 Sockets) Model (# Cores) Intel Xeon Platinum 8460Y+ (40 core</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k01) · [返回本题](#21-s582)

</details>

### 2. 单个 CU 接近峰值，为什么整卡未必能做到？　[回看原理](#21-k02)

<a id="21-s277"></a>

**补277　CU 微基准重点测试哪些部件？**

- A. 显示与光栅单元
- B. 磁盘控制器和 DMA
- C. 向量 ALU 和矩阵核心
- D. 网卡和 CPU

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We outline the objectives of our paper as follows: • We develop a microbenchmark to test <strong>vector ALUs and matrix</strong> cores inside the Compute Unit (CU).</p>

[原文第 1 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k02) · [返回本题](#21-s277)

</details>

<a id="21-s278"></a>

**补278　CDNA3 一个 wavefront 含多少线程？**

- A. 128
- B. 16
- C. 64
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">In the CDNA3, a <strong>wavefront contains</strong> 64 threads. 2.2.2 Compute Unit.</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k02) · [返回本题](#21-s278)

</details>

<a id="21-s279"></a>

**补279　XCD 中 40 个 CU 实际启用多少个？**

- A. 32
- B. 36
- C. 40
- D. 38

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The Accelerator Complex Die (XCD) is the chiplet containing 40 CUs, with only <strong>38 active</strong> to improve manufacturing yield. All CUs in one XCD have access to 4 MB L2 cache.</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k02) · [返回本题](#21-s279)

</details>

<a id="21-s280"></a>

**补280　为何只激活部分 CU？**

- A. 避免编译器重排
- B. 适配线程数
- C. 提高制造良率
- D. 减少地址位数

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">The Accelerator Complex Die (XCD) is the chiplet containing 40 CUs, with only 38 active to improve <strong>manufacturing yield</strong>. All CUs in one XCD have access to 4 MB L2 cache.</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k02) · [返回本题](#21-s280)

</details>

<a id="21-s282"></a>

**补282　每卡的 XCD 和活跃 CU 总数各为多少？**

- A. 8 和 320
- B. 8 和 304
- C. 4 和 152
- D. 16 和 608

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">The operands are loaded from off-chip Table 1: Hardware Configuration Platform Dell PowerEdge XE9680 GPU (8 GPUs on Universal Baseboard) Model AMD Instinct MI300X AMD Instinct MI325X Peak Clock &amp; Power 2,100 MHz, 750 W TBP 2,100 MHz, 1000 W TBP # XCDs, # CUs <strong>Eight Chiplets, 304</strong> Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Type 192 GB HBM3 (8H) 256 GB HBM3E (12H) Memory Chip &amp; Bus </p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k02) · [返回本题](#21-s282)

</details>

<a id="21-s575"></a>

**补575　CDNA3 的 CU 图中 LDS 容量是多少？**

- A. 256 MB
- B. 32 KiB
- C. 64 KiB
- D. 4 MB

<details>
<summary>核对答案与原文</summary>

**答案 C**　LDS 是计算单元内用于共享数据的本地空间。

<p lang="en"><strong>Local Data Share (64 KiB)</strong> L1 Vector Cache (32 KiB) Scheduler Scalar General Purpose Registers SGPR (12.5 KiB) Scalar/Branch/Message Units Load/Store Units Local Data Share (64 KiB) L1 Vector Cache (32 KiB) Scheduler Scalar General Purpose Regist</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k02) · [返回本题](#21-s575)

</details>

<a id="21-s584"></a>

**补584　一个 256 线程工作组按文中 wavefront 大小拆成几组？**

- A. 4
- B. 16
- C. 2
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 A**　256 除以 64 得 4。

<p lang="en">In the CDNA3, a <strong>wavefront contains</strong> 64 threads. 2.2.2 Compute Unit.</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k02) · [返回本题](#21-s584)

</details>

<a id="21-s585"></a>

**补585　每个芯粒 40 个 CU 中 38 个激活，八个芯粒共多少个未激活？**

- A. 32
- B. 8
- C. 16
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 C**　每个芯粒留两个未激活，八个合计 16。

<p lang="en">The Accelerator Complex Die (XCD) is the chiplet containing 40 CUs, with only <strong>38 active</strong> to improve manufacturing yield. All CUs in one XCD have access to 4 MB L2 cache.</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k02) · [返回本题](#21-s585)

</details>

### 3. “带宽更大”要问清是哪一段？　[回看原理](#21-k03)

<a id="21-s281"></a>

**补281　同一 XCD 的 CU 共享多少 L2？**

- A. 256 MB
- B. 16 MB
- C. 4 MB
- D. 32 KB

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">All CUs in one XCD have access to <strong>4 MB L2 cache</strong>. On the other hand, the Input/Output Die (IOD) is responsible for connecting the XCDs to the off-chip HBM DRAM.</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k03) · [返回本题](#21-s281)

</details>

<a id="21-s287"></a>

**补287　摘要把相同功率水平下的性能提升归因于什么？**

- A. 翻倍的峰值时钟
- B. 更大的线程束
- C. 更多计算单元
- D. 更高的 HBM3E 带宽

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Although MI325X gives the highest performance, the best energy efficiency is often obtained by capping the MI325X at the same power level as MI300X, with the <strong>higher HBM3E bandwidth</strong> solely contributing to performance improvements.</p>

[原文第 1 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k03) · [返回本题](#21-s287)

</details>

<a id="21-s576"></a>

**补576　文中向量一级缓存容量是多少？**

- A. 4 MB
- B. 256 MB
- C. 32 KiB
- D. 64 KiB

<details>
<summary>核对答案与原文</summary>

**答案 C**　区分向量缓存和容量更大的 LDS。

<p lang="en">Local Data Share (64 KiB) <strong>L1 Vector Cache (32 KiB)</strong> Scheduler Scalar General Purpose Registers SGPR (12.5 KiB) Scalar/Branch/Message Units Load/Store Units Local Data Share (64 KiB) L1 Vector Cache (32 KiB) Scheduler Scalar General Purpose Registers SGPR (12.5 KiB) Scala</p>

[原文第 2 页](../markdown/21-CDNA3.md#p2) · [回看原理](#21-k03) · [返回本题](#21-s576)

</details>

<a id="21-s577"></a>

**补577　规格表中末级缓存总容量是多少？**

- A. 256 MB
- B. 192 GB
- C. 4 MB
- D. 32 KB

<details>
<summary>核对答案与原文</summary>

**答案 A**　LL 表示末级缓存，不能与 HBM 显存混淆。

<p lang="en">750 W TBP 2,100 MHz, 1000 W TBP # XCDs, # CUs Eight Chiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, <strong>256 MB LL Caches</strong> Memory Size &amp; Type 192 GB HBM3 (8H) 256 GB HBM3E (12H) Memory Chip &amp; Bus Eight HBM chips, 8192-bit bus width (1024-bit×8) Memory BW1 &amp; Clock 4.84 TBps @ 1300 MHz 5.58 TBps @ 1500 MHz CPU (2 CPUs in FCLGA4677 Sockets) Mo</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k03) · [返回本题](#21-s577)

</details>

<a id="21-s578"></a>

**补578　按八个芯粒合计，全卡 L2 容量是多少？**

- A. 64 KB
- B. 4 MB
- C. 256 MB
- D. 32 MB

<details>
<summary>核对答案与原文</summary>

**答案 D**　八份各 4 MB，相加得到 32 MB。

<p lang="en">2,100 MHz, 750 W TBP 2,100 MHz, 1000 W TBP # XCDs, # CUs Eight Chiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, <strong>8×4 MB L2</strong>, 256 MB LL Caches Memory Size &amp; Type 192 GB HBM3 (8H) 256 GB HBM3E (12H) Memory Chip &amp; Bus Eight HBM chips, 8192-bit bus width (1024-bit×8) Memory BW1 &amp; Clock 4.84 TBps @ 1300 MHz 5.58 TBps @ 1500 MHz CPU (2 CPUs in FCL</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k03) · [返回本题](#21-s578)

</details>

<a id="21-s580"></a>

**补580　8 个 HBM 芯片各提供 1024 位，合计总线宽度多少？**

- A. 4096 位
- B. 8192 位
- C. 8192 字节
- D. 1024 位

<details>
<summary>核对答案与原文</summary>

**答案 B**　并行位宽求和，位和字节相差八倍。

<p lang="en">456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Type 192 GB HBM3 (8H) 256 GB HBM3E (12H) Memory Chip &amp; Bus Eight HBM chips, <strong>8192-bit bus width</strong> (1024-bit×8) Memory BW1 &amp; Clock 4.84 TBps @ 1300 MHz 5.58 TBps @ 1500 MHz CPU (2 CPUs in FCLGA4677 Sockets) Model (# Cores) Intel Xeon Platinum 8460Y+ (40 cores per socket) Base / Turbo Clock 2.00 GHz / 3.70 GHz, 300 W </p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k03) · [返回本题](#21-s580)

</details>

<a id="21-s581"></a>

**补581　规格表中 MI325X 与 MI300X 标称显存带宽相差约多少？**

- A. 4.84 TB/s
- B. 1.50 TB/s
- C. 10.42 TB/s
- D. 0.74 TB/s

<details>
<summary>核对答案与原文</summary>

**答案 D**　用 5.58 减去 4.84 得 0.74。

<p lang="en">, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Type 192 GB HBM3 (8H) 256 GB HBM3E (12H) Memory Chip &amp; Bus Eight HBM chips, 8192-bit bus width (1024-bit×8) Memory BW1 &amp; Clock <strong>4.84 TBps</strong> @ 1300 MHz 5.58 TBps @ 1500 MHz CPU (2 CPUs in FCLGA4677 Sockets) Model (# Cores) Intel Xeon Platinum 8460Y+ (40 cores per socket) Base / Turbo Clock 2.00 GHz / 3.70 GHz, 300 W TDP per socket Memory Size &amp; BW2 1024 GB (</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k03) · [返回本题](#21-s581)

</details>

### 4. 功率和能耗如何区分？　[回看原理](#21-k04)

<a id="21-s285"></a>

**补285　两款卡按 MI300X、MI325X 排列的 TBP 分别是多少？**

- A. 1000 W 和 750 W
- B. 均为 750 W
- C. 均为 1000 W
- D. 750 W 和 1000 W

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The operands are loaded from off-chip Table 1: Hardware Configuration Platform Dell PowerEdge XE9680 GPU (8 GPUs on Universal Baseboard) Model AMD Instinct MI300X AMD Instinct MI325X Peak Clock &amp; Power 2,100 MHz, <strong>750 W TBP</strong> 2,100 MHz, 1000 W TBP # XCDs, # CUs Eight Chiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Typ</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k04) · [返回本题](#21-s285)

</details>

<a id="21-s286"></a>

**补286　哪种做法常使 MI325X 获得最佳能效？**

- A. 关闭全部矩阵核心
- B. 禁用 HBM3E
- C. 将功率限制在 MI300X 水平
- D. 总是使用最大功率

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Although MI325X gives the highest performance, the <strong>best energy efficiency</strong> is often obtained by capping the MI325X at the same power level as MI300X, with the higher HBM3E bandwidth solely contributing to performance improvements.</p>

[原文第 1 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k04) · [返回本题](#21-s286)

</details>

<a id="21-s583"></a>

**补583　从 MI325X 的 1000 W 上限降到 750 W，降幅是多少？**

- A. 50%
- B. 25%
- C. 33.3%
- D. 75%

<details>
<summary>核对答案与原文</summary>

**答案 B**　减少 250 W，除以原上限 1000 W。实际耗电降幅需测量。

<p lang="en">The operands are loaded from off-chip Table 1: Hardware Configuration Platform Dell PowerEdge XE9680 GPU (8 GPUs on Universal Baseboard) Model AMD Instinct MI300X AMD Instinct MI325X Peak Clock &amp; Power 2,100 MHz, <strong>750 W TBP</strong> 2,100 MHz, 1000 W TBP # XCDs, # CUs Eight Chiplets, 304 Compute Units (38 CUs/XCD) Total ALUs 19,456 Stream Processors and 1,216 Matrix Cores L1, L2, LL Caches 304×32 KB L1, 8×4 MB L2, 256 MB LL Caches Memory Size &amp; Typ</p>

[原文第 3 页](../markdown/21-CDNA3.md#p3) · [回看原理](#21-k04) · [返回本题](#21-s583)

</details>

<a id="21-s587"></a>

**补587　同一任务两设置分别平均 900 W 跑 10 秒、700 W 跑 11 秒，哪个耗能更少？**

- A. 第一种，900 J
- B. 第二种，7700 J
- C. 第二种，700 J
- D. 两者相同

<details>
<summary>核对答案与原文</summary>

**答案 B**　总能量约为平均功率乘运行时间，9000 J 大于 7700 J。数值为教学假设。

<p lang="en">Although MI325X gives the highest performance, the <strong>best energy efficiency</strong> is often obtained by capping the MI325X at the same power level as MI300X, with the higher HBM3E bandwidth solely contributing to performance improvements.</p>

[原文第 1 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k04) · [返回本题](#21-s587)

</details>

### 5. 为什么还要跑大模型推理？　[回看原理](#21-k05)

<a id="21-s586"></a>

**补586　以下哪项属于论文真实应用与计算负载集合？**

- A. GROMACS
- B. Raft 选举
- C. MapReduce 词频
- D. Bigtable 压实

<details>
<summary>核对答案与原文</summary>

**答案 A**　除矩阵基准外，论文还考察了分子模拟和大模型推理等负载。

<p lang="en">This paper performs hardware characterization of the AMD CDNA3 GPU family using microbenchmarks and real-world applications, including <strong>GEMM/GEMV</strong>, HPL, HPCG, GROMACS, and LLM inference serving.</p>

[原文第 1 页](../markdown/21-CDNA3.md#p1) · [回看原理](#21-k05) · [返回本题](#21-s586)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
