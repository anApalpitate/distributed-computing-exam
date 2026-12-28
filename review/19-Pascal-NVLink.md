# 19　Pascal GPU 与 NVLink 高速互联

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/19-Pascal-NVLink.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/19-Pascal-NVLink.md)

[Ultra-Performance Pascal GPU and NVLink Interconnect](../essays/%E6%96%87%E7%8C%AE19%20Ultra-Performance%20Pascal%20GPU%20and%20NVLink%20Interconnect.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**Pascal GP100 将高带宽存储、统一内存和高速互联用于不同瓶颈。** HBM 靠近 GPU，提供本地数据带宽；统一内存简化 CPU 与 GPU 共享地址及页面管理；NVLink 加快设备间通信。指令级抢占改善长任务占用设备时的响应性。规格数字要和具体 GPU 代际绑定。

## 第二层　原理讲解

<a id="19-k01"></a>

### 1. 为什么把存储堆栈放到 GPU 附近？

大量并行运算同时请求数据，计算吞吐量上升后，本地存储带宽可能跟不上。GP100 采用封装内高带宽存储，通过较宽的连接让 GPU 与存储堆栈交换数据。可以把它理解为改善计算芯片旁边的供数路径。即使卡上访存已经很快，跨 GPU 交换结果仍然要经过互联。〔第 1–3 页〕

<a id="19-k02"></a>

### 2. 低精度为什么可能有用？

深度学习会处理大量张量。若应用允许用更窄的格式表示部分数据，相同容量可以存下更多元素，搬运同一数量元素所需字节也会减少。GP100 提供高效 FP16 运算，但能否采用较低精度还取决于数值范围和误差要求。论文同时讨论计算能力与数据访问，避免把某种精度的峰值当成所有程序的速度。〔第 3–5 页〕

<a id="19-k03"></a>

### 3. 长任务如何给其他工作让出机会？

运行很久的 kernel 可能让后来提交的短任务等待。更细粒度的抢占允许设备在较小的执行边界暂停当前工作，保存必要状态，为其他任务安排执行机会。恢复时仍要使用先前状态。抢占处理的是谁先占用执行资源，和将单卡资源永久划给多个实例是两种不同做法。〔第 5–6 页〕

<a id="19-k04"></a>

### 4. 统一地址是不是意味着永远无需搬数据？

CPU 和 GPU 共享易于使用的指针表示后，程序员不必为每一次访问手动安排完整的数据交换。硬件和软件仍需处理页面实际在哪里、访问权限是否满足以及何时迁移。GPU 访问尚未驻留的页面时可能发生缺页。若两个处理器反复交替使用相同数据，迁移成本仍值得关注。〔第 6–7 页〕

<a id="19-k05"></a>

### 5. NVLink 与普通内存容量有什么关系？

多张 GPU 协同计算时，一张卡要访问另一张卡的部分数据，设备间传输可能比本地计算更慢。NVLink 提供高带宽互联，并支持内存读写语义。系统怎样连接 GPU、是否有支持该接口的 CPU，会影响可用路径。复习时先区分通信端点，再判断带宽口径，不能直接套用 A100 的链路数量。〔第 7–9 页〕

**同学补充 · 例解**　先辨方向，再乘链路数。论文中 GP100 的单条 NVLink 峰值为双向合计 40 GB/s，四条合计 160 GB/s。如果只看一个方向，而且两端仅由两条链路直连，理论上限为 2 × 20 = 40 GB/s。〔第 7 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。GP100 将堆叠显存、统一内存和指令级抢占结合起来。注意单条 NVLink、四条链路总带宽和本地显存带宽的区别。 [原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 一份数据可能在 CPU、本卡或另一块 GPU</summary>

辨认数据位置 → 检查页面是否可访问 → 本地或跨设备取数 → 执行计算并按需抢占

**先看硬件之间的距离**　程序在 CPU 上准备图片，GPU 上的线程要对图片做大量处理。图片最初可能保存在 CPU 旁边的主存，GPU 则有自己的显存。如果每算几个数字都要跨设备来回拿数据，计算再快也会等。GP100 属于 Pascal 架构，本文分别改进了本地显存、跨设备连接和内存访问管理。

**容量和带宽别混用**　仓库可以装 16 吨货，这是容量；传送带一秒能搬多少吨，这是带宽。GP100 的 16 GB 表示能放多少数据，720 GB/s 表示理想条件下处理器和本地显存之间每秒能传多少数据。带宽数值可以大于容量，因为同一位置可以一遍遍被读写。访问很小的数据还要考虑启动一次访问得等多久。

**HBM 为什么要堆叠**　传统思路是让少量连接跑得更快。高带宽内存把多片 DRAM 垂直叠放，通过穿过硅片的导电通道连接，并在封装内用大量并行连线靠近 GPU。可以想成道路同时开出许多车道。一次能并排传很多位，就能提高总带宽；这并没有改变程序中某个元素应该由谁使用。

**统一内存中的“页”是什么**　系统把大段地址空间切成固定大小的区域，叫页。程序使用的是虚拟地址，需要映射到实际存储位置。若 GPU 访问某页时，当前映射还不能让它取得内容，就可能出现缺页。可恢复缺页允许系统暂停相关访问、准备所需页面并继续。统一内存让代码更容易表达共享数据，底层访问或迁移仍有代价。

**NVLink 的数字怎么读**　一条车道单向的速率、若干车道同向的总和、两个方向同时使用的总和是三个量。文中每条 NVLink 每方向 8 对差分线，每对最高 20 Gbit/s。单方向合计约 160 Gbit/s，除以 8 变成 20 GB/s。收发同时算为 40 GB/s。实际程序若只有发送，就不能把接收能力算作发送速度。

**抢占为什么与共享有关**　一个很长的计算程序若必须全部跑完才肯让出硬件，其他短任务就可能等很久。指令级抢占允许在更细的执行边界暂停工作，保存必要状态，以便之后继续。它改善调度灵活性和调试能力，保存和恢复状态也会花时间。看到题目时要区分算术精度、数据通道与调度机制。

</details>

<details>
<summary>概念与易混点 · Pascal GP100 如何同时缓解片内供数和跨卡通信压力？</summary>

计算规模变大后，数据可能放在本卡显存、另一块 GPU 或 CPU 内存中。GP100 用堆叠显存提高本地带宽，用 NVLink 扩展处理器之间的连接，并改善统一内存的使用方式。

**HBM2**　把多层 DRAM 堆叠并和 GPU 放在同一封装内，借助宽接口并行传输。它主要解决处理器访问本地显存时的供数问题。

**统一内存**　让 CPU 和 GPU 在统一的地址视图下使用数据。底层仍有不同物理存储位置，页面放在哪里会影响性能。

**NVLink**　双向高速互联，支持 GPU 之间以及具备相应支持的 CPU 与 GPU 之间的数据访问。多条链路可用于不同连接方式。

**本地执行**　将可复用数据保留在靠近计算的位置。适用时使用 FP16，减少数据体积，利用 GP100 对半精度运算的支持。

**处理缺页**　早期 GPU 遇到缺页难以恢复，因此执行前必须准备好可能访问的页。GP100 的可恢复缺页机制允许系统遇到缺失页面后处理访问需求，再继续执行。

**共享与调度**　跨设备数据可通过互联访问。长计算任务还能在指令边界被抢占，让其他任务有机会运行，有利于调试和服务质量管理。

**带宽怎么算**　文中单条链路单向约 20 GB/s，两个方向合计 40 GB/s。四条链路同时双向传输的理论合计为 160 GB/s。若只看同一个方向，不能把反方向的带宽也算进去。

**容量与速度**　统一地址简化代码，但跨处理器取数据仍有成本。若页面不断在两端来回移动，易用性并不能保证执行更快。720 GB/s 是本地显存带宽。

</details>

<details>
<summary>自测 · 四条链路总计 160 GB/s，是否意味着任意一对 GPU 单向都能达到这个数？</summary>

不能。还要看方向、两卡间实际连接的链路数量，以及协议和应用开销。

</details>

对照练习　[补253](#19-s253) · [补254](#19-s254) · [补257](#19-s257) · [补259](#19-s259) · [补549](#19-s549) · [补550](#19-s550) · [补551](#19-s551)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="19-q01"></a>

**1. 哪一项直接改善本地 GPU 与显存之间的数据供给？**

- A. 增加 NVLink 链路数
- B. 封装内高带宽存储
- C. 增强主机与 GPU 的 PCIe 连接
- D. 提高设备间的消息并发度

<details>
<summary>查看答案与依据 · 19-q01</summary>

### 19-q01　**答案 B**

HBM 服务于本地显存访问，NVLink 服务于设备之间，两个带宽不能互换。

[原文第 1–3 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k01) · [重答本题](#19-q01)

</details>

<a id="19-q02"></a>

**2. 在相同元素个数下把 FP32 存储换成 FP16，直接变化是什么？**

- A. 数据的动态范围必定扩大
- B. 表示数据所需的字节数减少
- C. 计算吞吐量一定翻倍
- D. 有效数字位数保持不变

<details>
<summary>查看答案与依据 · 19-q02</summary>

### 19-q02　**答案 B**

元素表示变窄只直接改变存储量，实际加速与精度要结合任务判断。

[原文第 3–5 页](../markdown/19-Pascal-NVLink.md#p3) · [回看原理](#19-k02) · [重答本题](#19-q02)

</details>

<a id="19-q03"></a>

**3. 希望长任务不必全部结束就能暂时让出设备，应关注什么？**

- A. 指令边界抢占
- B. 多实例 GPU 的空间隔离
- C. 通过 NVLink 复制数据
- D. 等待所有线程块正常结束

<details>
<summary>查看答案与依据 · 19-q03</summary>

### 19-q03　**答案 A**

抢占允许暂停与恢复执行。它和 A100 中用于空间划分的 MIG 不能混淆。

[原文第 5–6 页](../markdown/19-Pascal-NVLink.md#p5) · [回看原理](#19-k03) · [重答本题](#19-q03)

</details>

<a id="19-q04"></a>

**4. 下列哪项最贴近统一内存的意义？**

- A. 让所有数据物理上只在 CPU 缓存
- B. 保证任何访问延迟相同
- C. 阻止 GPU 处理缺页
- D. 简化共享指针和底层页面管理

<details>
<summary>查看答案与依据 · 19-q04</summary>

### 19-q04　**答案 D**

统一的编程接口不会消除物理位置和数据移动的代价。

[原文第 6–7 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](#19-k04) · [重答本题](#19-q04)

</details>

<a id="19-q05"></a>

**5. 两张 GPU 频繁交换中间结果，最直接相关的机制是什么？**

- A. 线程块屏障
- B. 单卡寄存器分配
- C. FP16 舍入模式
- D. NVLink

<details>
<summary>查看答案与依据 · 19-q05</summary>

### 19-q05　**答案 D**

卡间交换走设备互联，块内同步无法代替它。具体连接规模要查对应代际。

[原文第 7–9 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [重答本题](#19-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么把存储堆栈放到 GPU 附近？　[回看原理](#19-k01)

<a id="19-s249"></a>

**补249　论文把 GPU 归为哪类优化目标的处理器？**

- A. 事务隔离优先
- B. 吞吐量优先
- C. 磁盘容量优先
- D. 单线程延迟优先

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">GPUs can more generally be described as <strong>throughput-optimized</strong> processors.</p>

[原文第 1 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k01) · [返回本题](#19-s249)

</details>

<a id="19-s250"></a>

**补250　GP100 的制造工艺是什么？**

- A. 7 nm
- B. 28 nm
- C. 16 nm FinFET
- D. 65 nm

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">The chip is fabricated in TSMC’s <strong>16-nm fin</strong> fieldeffect transistor (FinFET) process. The design features six graphics processing cores, each with 10 streaming microprocessors (SMs), for a total of 60 SMs, four of which are spares for yield, leaving 56 active SMs.</p>

[原文第 1 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k01) · [返回本题](#19-s250)

</details>

<a id="19-s252"></a>

**补252　GP100 的封装内高带宽显存采用哪类技术？**

- A. SRAM 阵列
- B. GDDR3
- C. HBM2
- D. DDR4

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">ps/clock/SM 8 64 GPU base clock 948 MHz 1,328 MHz GPU boost clock 1,114 MHz 1,480 MHz Peak FP16 Tflops* — 21.2 Peak FP32 Tflops* 6.8 10.6 Peak FP64 Tflops* 0.2 5.3 Memory interface 384-bit GDDR5 <strong>4,096-bit HBM2</strong> Memory size Up to 24 Gbytes 16 Gbytes L2 cache size 3,072 Kbytes 4,096 Kbytes Register file size/SM 256 Kbytes 256 Kbytes Register file size/GPU 6,144 Kbytes 14,336 Kbytes TDP (board power) 250 W 300 W Transistors 8 bil</p>

[原文第 4 页](../markdown/19-Pascal-NVLink.md#p4) · [回看原理](#19-k01) · [返回本题](#19-s252)

</details>

<a id="19-s253"></a>

**补253　HBM 如何组织多片 DRAM？**

- A. 三维堆叠
- B. 跨机拼接
- C. 单层光互联
- D. 平面串联

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The HBM graphics memory uses a <strong>3D stacking</strong> technique. A stack of four DRAM dies and a single memory controller base are assembled using through-silicon via technology.</p>

[原文第 2 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](#19-k01) · [返回本题](#19-s253)

</details>

<a id="19-s254"></a>

**补254　文中 GP100 的峰值显存带宽是多少？**

- A. 32 GB/s
- B. 40 GB/s
- C. 160 GB/s
- D. 720 GB/s

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The 4,096-bitwide interface supports a peak memory bandwidth of <strong>720 Gbytes</strong> per second (GBps), or three times the bandwidth of prior implementations at the same power.</p>

[原文第 2 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](#19-k01) · [返回本题](#19-s254)

</details>

<a id="19-s255"></a>

**补255　扩大寄存器文件可带来什么好处？**

- A. 取消内存层次
- B. 允许更多线程同时活跃
- C. 取消所有分支
- D. 增加主机核心数

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">A <strong>larger register file</strong> allows either more simultaneously active threads or more registers per thread. More active threads allow for greater latency tolerance.</p>

[原文第 1 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k01) · [返回本题](#19-s255)

</details>

<a id="19-s549"></a>

**补549　文中 GP100 的 L2 容量是多少？**

- A. 16 GB
- B. 14 GB
- C. 40 MB
- D. 4 MB

<details>
<summary>核对答案与原文</summary>

**答案 D**　L2 片上缓存和封装中的 HBM 容量不同。

<p lang="en">GP100 has <strong>4 Mbytes of L2</strong> cache and more than 14 Mbytes of register file. GPUs allocate registers to threads flexibly.</p>

[原文第 1 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k01) · [返回本题](#19-s549)

</details>

<a id="19-s550"></a>

**补550　GP100 的寄存器文件总量超过多少？**

- A. 14 MB
- B. 14 KB
- C. 14 GB
- D. 14 TB

<details>
<summary>核对答案与原文</summary>

**答案 A**　寄存器服务大量并发线程，不能把容量单位看错。

<p lang="en">GP100 has 4 Mbytes of L2 cache and more than <strong>14 Mbytes of register</strong> file. GPUs allocate registers to threads flexibly.</p>

[原文第 1 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k01) · [返回本题](#19-s550)

</details>

<a id="19-s551"></a>

**补551　论文 GP100 的 HBM 容量是多少？**

- A. 80 GB
- B. 256 GB
- C. 4 MB
- D. 16 GB

<details>
<summary>核对答案与原文</summary>

**答案 D**　容量用字节计，带宽才用每秒多少字节。

<p lang="en"><strong>HBM memory capacity is</strong> 16 Gbytes. In addition to standard PCIe form factor GPU PCBs, GP100 introduces a new module form factor called SXM2.</p>

[原文第 2 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](#19-k01) · [返回本题](#19-s551)

</details>

<a id="19-s552"></a>

**补552　所述 HBM 单个堆栈由几个 DRAM 裸片加一个控制器底座组成？**

- A. 4
- B. 16
- C. 1
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 A**　存储裸片和控制器底座作用不同。

<p lang="en">A stack of <strong>four DRAM dies</strong> and a single memory controller base are assembled using through-silicon via technology. Four of these stacks and the GP100 die are placed on a silicon interposer.</p>

[原文第 2 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](#19-k01) · [返回本题](#19-s552)

</details>

<a id="19-s553"></a>

**补553　HBM 堆叠的裸片主要用什么技术纵向连接？**

- A. 长距离以太网
- B. 硅通孔
- C. 机械触点总线
- D. 无线链路

<details>
<summary>核对答案与原文</summary>

**答案 B**　硅通孔在堆叠芯片间提供垂直连接。

<p lang="en">A stack of four DRAM dies and a single memory controller base are assembled using <strong>through-silicon via</strong> technology. Four of these stacks and the GP100 die are placed on a silicon interposer.</p>

[原文第 2 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](#19-k01) · [返回本题](#19-s553)

</details>

<a id="19-s561"></a>

**补561　按 720 GB/s 理想连续搬运 7.2 GB，至少约需多少时间？**

- A. 1 秒
- B. 10 毫秒
- C. 100 毫秒
- D. 1 毫秒

<details>
<summary>核对答案与原文</summary>

**答案 B**　7.2÷720＝0.01 秒，不含启动开销。

<p lang="en">The 4,096-bitwide interface supports a peak memory bandwidth of <strong>720 Gbytes</strong> per second (GBps), or three times the bandwidth of prior implementations at the same power.</p>

[原文第 2 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](#19-k01) · [返回本题](#19-s561)

</details>

### 2. 低精度为什么可能有用？　[回看原理](#19-k02)

<a id="19-s251"></a>

**补251　GP100 支持高效执行哪种半精度运算？**

- A. FP16
- B. INT8
- C. TF32
- D. FP64

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">GP100 FEATURES IN-PACKAGE HIGH-BANDWIDTH MEMORY, SUPPORT FOR <strong>EFFICIENT FP16</strong> OPERATIONS, UNIFIED MEMORY, AND INSTRUCTION PREEMPTION, AND INCORPORATES NVIDIA’S NVLINK I/O FOR HIGH-BANDWIDTH CONNECTIONS BETWEEN GPUS AND BETWEEN GPUS AND CPUS.</p>

[原文第 1 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k02) · [返回本题](#19-s251)

</details>

### 3. 长任务如何给其他工作让出机会？　[回看原理](#19-k03)

<a id="19-s256"></a>

**补256　计算任务可以在哪个粒度被抢占？**

- A. 仅进程结束时
- B. 仅设备重启时
- C. 仅整轮训练后
- D. 指令边界

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">GP100 adds the capability to preempt and restore computing programs on <strong>instruction boundaries</strong>. Instruction-level preemption allows virtualization with quality-of-service expectations and allows debuggers to interrupt and restart code dynamically.</p>

[原文第 6 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](#19-k03) · [返回本题](#19-s256)

</details>

<a id="19-s257"></a>

**补257　指令级抢占有助于哪种使用场景？**

- A. 静态文件压缩
- B. 有服务质量要求的虚拟化
- C. 网络域名解析
- D. 内存永久锁定

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Instruction-level <strong>preemption allows</strong> virtualization with quality-of-service expectations and allows debuggers to interrupt and restart code dynamically.</p>

[原文第 6 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](#19-k03) · [返回本题](#19-s257)

</details>

<a id="19-s556"></a>

**补556　哪类开发工具直接受益于指令级抢占？**

- A. 域名解析器
- B. 调试器
- C. 文件归档器
- D. 静态排版器

<details>
<summary>核对答案与原文</summary>

**答案 B**　调试器可以中断并重新启动计算。

<p lang="en">Instruction-level preemption allows virtualization with quality-of-service expectations and allows <strong>debuggers to interrupt</strong> and restart code dynamically.</p>

[原文第 6 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](#19-k03) · [返回本题](#19-s556)

</details>

### 4. 统一地址是不是意味着永远无需搬数据？　[回看原理](#19-k04)

<a id="19-s554"></a>

**补554　早于 GP100 的 GPU 遇到文中所述缺页会怎样？**

- A. 自动扩大寄存器
- B. 属于不可恢复错误
- C. 自动透明恢复
- D. 只影响显示颜色

<details>
<summary>核对答案与原文</summary>

**答案 B**　这是论文介绍统一内存改进时指出的早期限制。

<p lang="en">In addition, for GPUs before GP100, <strong>page faults are nonrecoverable</strong> errors. In CUDA 6, which can run on GPUs earlier than GP100, memory accessed by the GPU is explicitly allocated through CUDA.</p>

[原文第 6 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](#19-k04) · [返回本题](#19-s554)

</details>

<a id="19-s555"></a>

**补555　早期驱动为什么要预先准备 GPU 可能访问的页？**

- A. 运行中缺页难以恢复
- B. 压缩内核代码
- C. 减少矩阵维度
- D. 禁用 CPU 内存

<details>
<summary>核对答案与原文</summary>

**答案 A**　预先驻留规避了运行时无法恢复的缺页。

<p lang="en">Programs running on the CPU and GPU can access this memory without explicit data movement when the CPU and GPU processes aren’t running together, but the GPU driver <strong>must guarantee that all pages</strong> that the GPU could access are present in GPU memory while the GPU is running.</p>

[原文第 6 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](#19-k04) · [返回本题](#19-s555)

</details>

### 5. NVLink 与普通内存容量有什么关系？　[回看原理](#19-k05)

<a id="19-s258"></a>

**补258　NVLink 支持哪些处理器间的高速连接？**

- A. 仅 GPU 与网卡之间
- B. 仅 CPU 之间
- C. 仅 GPU 与 SSD 之间
- D. GPU 之间及 GPU 与 CPU 之间

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">GP100 FEATURES IN-PACKAGE HIGH-BANDWIDTH MEMORY, SUPPORT FOR EFFICIENT FP16 OPERATIONS, UNIFIED MEMORY, AND INSTRUCTION PREEMPTION, AND INCORPORATES NVIDIA’S NVLINK I/O FOR HIGH-BANDWIDTH CONNECTIONS BETWEEN GPUS AND <strong>BETWEEN GPUS AND CPUS</strong>.</p>

[原文第 1 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](#19-k05) · [返回本题](#19-s258)

</details>

<a id="19-s259"></a>

**补259　一条 GP100 上的 NVLink 峰值双向带宽是多少？**

- A. 20 GB/s
- B. 160 GB/s
- C. 40 GB/s
- D. 80 GB/s

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Data is sent at up to 20 Gbits per second, yielding a peak bidirectional bandwidth of <strong>40 GBps for a single</strong> NVLink. GP100 supports four NVLinks for a total of 160 GBps of bidirectional bandwidth (see Figure 6).</p>

[原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [返回本题](#19-s259)

</details>

<a id="19-s260"></a>

**补260　GP100 支持多少条 NVLink？**

- A. 12
- B. 4
- C. 8
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en"><strong>GP100 supports four</strong> NVLinks for a total of 160 GBps of bidirectional bandwidth (see Figure 6). An embedded clock is used, requiring the use of a clock data recovery circuit at the receiver.</p>

[原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [返回本题](#19-s260)

</details>

<a id="19-s261"></a>

**补261　全部 NVLink 合计双向带宽为多少？**

- A. 160 GB/s
- B. 600 GB/s
- C. 720 GB/s
- D. 40 GB/s

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">GP100 supports four NVLinks for a total of <strong>160 GBps</strong> of bidirectional bandwidth (see Figure 6). An embedded clock is used, requiring the use of a clock data recovery circuit at the receiver.</p>

[原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [返回本题](#19-s261)

</details>

<a id="19-s557"></a>

**补557　第一代 NVLink 每个方向包含多少对差分线？**

- A. 16
- B. 8
- C. 4
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 B**　每个方向 8 对，两个方向共 16 对。

<p lang="en">Each NVLink comprises <strong>eight differential pairs</strong> in each direction for a total of 32 wires. Data is sent at up to 20 Gbits per second, yielding a peak bidirectional bandwidth of 40 GBps for a single NVLink.</p>

[原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [返回本题](#19-s557)

</details>

<a id="19-s558"></a>

**补558　每个方向各有 8 对差分线，一条双向 NVLink 合计有几根信号线？**

- A. 32
- B. 64
- C. 16
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 A**　两方向乘 8 对再乘每对 2 根。

<p lang="en">Each NVLink comprises eight differential pairs in each direction for a <strong>total of 32 wires</strong>. Data is sent at up to 20 Gbits per second, yielding a peak bidirectional bandwidth of 40 GBps for a single NVLink.</p>

[原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [返回本题](#19-s558)

</details>

<a id="19-s559"></a>

**补559　NVLink 采用嵌入时钟，接收端需要什么？**

- A. 显存压缩表
- B. 额外文件系统
- C. 事务协调器
- D. 时钟数据恢复电路

<details>
<summary>核对答案与原文</summary>

**答案 D**　接收方需要从信号中恢复时钟。

<p lang="en">An <strong>embedded clock</strong> is used, requiring the use of a clock data recovery circuit at the receiver. The interface has 85 ohm differential termination and is DC coupled.</p>

[原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [返回本题](#19-s559)

</details>

<a id="19-s560"></a>

**补560　假定两条同代 NVLink 都满载，双向总峰值为多少？**

- A. 80 GB/s
- B. 160 GB/s
- C. 40 GB/s
- D. 720 GB/s

<details>
<summary>核对答案与原文</summary>

**答案 A**　单条双向 40，两条合计 80。

<p lang="en">Data is sent at up to 20 Gbits per second, yielding a peak bidirectional bandwidth of <strong>40 GBps for a single</strong> NVLink. GP100 supports four NVLinks for a total of 160 GBps of bidirectional bandwidth (see Figure 6).</p>

[原文第 7 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](#19-k05) · [返回本题](#19-s560)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
