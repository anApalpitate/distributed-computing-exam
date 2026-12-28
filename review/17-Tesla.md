# 17　NVIDIA Tesla：统一的图形与计算架构

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/17-Tesla.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/17-Tesla.md)

[NVIDIA Tesla: A Unified Graphics and Computing Architecture](../essays/%E6%96%87%E7%8C%AE17%20IEEE-NVIDIA%20TESLA%20A%20Unified%20Graphics%20and%20Computing%20Architecture.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**Tesla 将多类着色任务和通用并行计算映射到可编程处理器阵列。** SM 以 SIMT 方式调度线程，原文每个 warp 有 32 个线程。线程块是程序员组织协作的单位，warp 是硬件执行分组。块内可以共享数据和同步，独立的块则让程序扩展到不同规模的 GPU。

## 第二层　原理讲解

<a id="17-k01"></a>

### 1. 统一架构要避免哪种浪费？

一帧画面可能有复杂的几何变换，另一帧可能主要消耗在像素着色上。若不同类型的工作各占一批固定处理器，就可能一边排队而另一边闲置。统一架构把多种可编程阶段的工作交给共同的处理器阵列，根据实际负载使用资源。统一没有消除所有图形专用功能，重点是可编程计算资源的复用。〔第 1–3 页〕

<a id="17-k02"></a>

### 2. 从阵列到线程，谁负责执行？

可以从大到小看硬件层次。处理器阵列包含多个处理集群，集群里有流式多处理器 SM，SM 管理许多线程并使用内部运算资源执行指令。这样一来，同一种线程程序可以覆盖大量输入元素。碰到 SM、线程块、warp 同时出现的选项，要先判断它谈的是硬件资源、程序组织还是调度单位。〔第 4–6 页〕

<a id="17-k03"></a>

### 3. 同一 warp 遇到条件分支会怎样？

SIMT 允许按单个线程的思路写程序，硬件把 32 个线程组成一个 warp 发出指令。如果同组线程选择不同的分支路径，硬件需要使不同路径上的线程分别有效，导致部分执行资源闲置。所有线程都进入同一侧时，即使代码中存在条件判断，也不会因这次判断出现组内分歧。〔第 6–7 页〕

**同学补充 · 例解**　分支发生在哪一组？若两个 warp 各自内部走同一路径，即使组间选择不同，也没有组内分歧。若同一 warp 的奇偶线程各走一路，执行每条路径时只有 16 个线程参与。〔第 6 页〕

<a id="17-k04"></a>

### 4. 许多线程一起读，为什么地址排列很重要？

相邻线程读取连续且满足对齐条件的数据时，硬件有机会把多个线程的请求合并为较少的内存事务，这叫访问合并（coalescing）。若地址散布在许多不同的内存块，即使读出的有效字节数相同，也可能要发起更多事务。访问合并解决的是数据流量，分支分歧影响的是指令执行。〔第 7–8 页〕

<a id="17-k05"></a>

### 5. 为什么同一程序能运行在不同规模的设备？

应用将大任务拆成一个网格中的众多线程块，块内线程可使用共享内存和屏障合作。不同块的正确性不能依赖固定的先后顺序。小设备可以分批执行，资源更多的设备可以让更多块同时驻留。把分解方式与具体处理器数量解耦，是透明扩展的关键。〔第 12–15 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。统一着色架构让不同工作共享执行资源。重点理解 SM、warp 和 SIMT，以及同一 warp 中的分支分歧。 [原文第 6 页](../markdown/17-Tesla.md#p6) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 先理解“同时做很多事”是什么意思</summary>

图形或计算任务 → SM 组织线程束 → 调度就绪指令 → 屏蔽与汇合分支

**一帧画面为什么有不同工作**　把游戏画面中的物体想成许多三角形。顶点处理决定三角形的角落在屏幕哪里，光栅化把三角形覆盖到屏幕的小格子上，像素相关程序再计算颜色与光照。一帧里可能有很多细小三角形，也可能只有几块很大的表面。因此顶点工作量和像素工作量的比例经常变化。

**统一着色架构的意义**　若有十位只能画轮廓的人和十位只能上色的人，轮廓特别多时，上色的人就可能等着。统一架构让同一批可编程计算单元按需要执行不同着色程序，减少专用资源闲置。既然这些处理器已经能灵活运行不同代码，也可以用它们做矩阵、图像或科学计算。这里的 Tesla 是文中介绍的 NVIDIA GPU 架构。

**线程不等于一个物理核心**　线程是程序的一次执行，有自己的输入、局部变量和执行位置。物理核心是实际进行算术运算的硬件。假设要给 10000 个像素各加一个亮度值，可以描述成 10000 个线程，但不需要购买 10000 个核心。硬件把线程分批执行，同时保存多组尚未完成的工作。

**从大到小辨认名词**　整颗 GPU 包含多个 TPC 集群，集群内有 SM。SM 负责组织、发射线程的指令，内部的 SP 执行常见标量运算，特殊函数单元承担适合它的运算。warp 则是一组一起调度的线程，不是又一块芯片。论文中的 SM 有 8 个 SP，却能管理 24 个 warp，说明同时保留工作状态与同一拍实际完成运算是两件事。

**怎样用别的工作填补等待**　甲组线程发起主存读取后，下一条加法要用到返回值，只能先等。若乙组的输入已经在手，调度器就先让乙组执行。这样能隐藏一部分内存延迟，但没有让甲的物理访问突然变快。如果所有组一起等同一批数据，或者每个线程占用太多寄存器导致放不下别组，就很难隐藏等待。

**分支为什么会浪费并行度**　程序规定亮度高的像素减 10，暗的像素加 10。若一个 warp 里所有线程都选同一条路，执行一次对应路径即可。若一半选加、一半选减，在论文描述的硬件上要依次运行两条路径并暂时关闭无关线程。分歧结束后线程再汇合。看条件语句时要问的是同组线程是否做了不同选择。

</details>

<details>
<summary>概念与易混点 · 统一图形处理器为什么也适合通用并行计算？</summary>

早期硬件把顶点和像素处理分给不同单元。如果当前画面几何复杂但像素工作少，一部分硬件就会闲置。Tesla 让同一组可编程处理器动态承担多种着色和通用计算工作。

**TPC 与 SM**　TPC 是纹理与处理器集群，其中的流式多处理器 SM 负责管理和执行大量线程。论文那一代 SM 有 8 个 SP 核和 2 个特殊函数单元。

**Warp**　SM 以 32 个线程为一组调度指令。每个线程有自己的寄存器状态和数据，组内通常在同一个指令发射点执行共同操作。

**SIMT**　单指令多线程。程序员写出单个线程要做的事，硬件负责组织线程束并管理其中哪些线程参与当前指令。

**组织工作**　硬件把许多待执行线程组织成多个 warp，让它们驻留在 SM 上。能驻留多少还要看寄存器和共享内存用量。

**隐藏延迟**　某个 warp 等待数据时，调度器可以选择另一个就绪 warp 发射指令。单次内存访问仍然很慢，但执行单元不必一直闲着。

**处理分歧**　若同一 warp 中有线程走不同分支，文中架构串行执行所需路径，暂时屏蔽不参与的线程，再通过分支同步栈管理汇合。

**奇偶线程走不同路**　32 个线程按编号奇偶分成两组，分别执行长度相同的 A 和 B 路径。两条路径都要运行，每条只有一半线程有效。若整个 warp 都选 A，就无需执行 B。

**线程数量与物理单元**　一个 warp 有 32 个线程不能推出早期 SM 必须有 32 个标量核心。调度分组和硬件在每个周期能完成的操作数属于不同层次。

</details>

<details>
<summary>自测 · 相邻两个 warp 分别选择不同分支，一定发生组内分歧吗？</summary>

不会。只要各自内部路径一致，两个 warp 可以独立执行。

</details>

对照练习　[补224](#17-s224) · [补228](#17-s228) · [补231](#17-s231) · [补233](#17-s233) · [补523](#17-s523) · [补524](#17-s524) · [补525](#17-s525)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="17-q01"></a>

**1. 统一着色架构最直接改善了什么？**

- A. 主机与显存间的传输带宽
- B. 不同着色阶段间的资源利用
- C. 每个线程能访问的物理地址范围
- D. 跨线程块屏障的等待时间

<details>
<summary>查看答案与依据 · 17-q01</summary>

### 17-q01　**答案 B**

不同阶段负载会变化，共用处理器可以减少静态划分造成的空闲。

[原文第 1–3 页](../markdown/17-Tesla.md#p1) · [回看原理](#17-k01) · [重答本题](#17-q01)

</details>

<a id="17-q02"></a>

**2. 哪一个是负责管理执行线程组的硬件单元？**

- A. 线程块的索引
- B. 一个 warp
- C. kernel 的参数表
- D. SM

<details>
<summary>查看答案与依据 · 17-q02</summary>

### 17-q02　**答案 D**

SM 是硬件，索引和参数是程序用来描述工作的工具。

[原文第 4–6 页](../markdown/17-Tesla.md#p4) · [回看原理](#17-k02) · [重答本题](#17-q02)

</details>

<a id="17-q03"></a>

**3. 哪种情况直接构成 warp 内分歧？**

- A. 两个独立 warp 做不同工作
- B. 两个线程块结束时间不同
- C. 同一 warp 的线程读取不同地址但执行相同指令
- D. 同一 warp 的线程选择了不同路径

<details>
<summary>查看答案与依据 · 17-q03</summary>

### 17-q03　**答案 D**

分歧的判定边界是同一执行组。不同 warp 本来就能独立调度。

[原文第 6–7 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k03) · [重答本题](#17-q03)

</details>

<a id="17-q04"></a>

**4. 让同组线程读取对齐的相邻元素主要有利于什么？**

- A. 增加算法分支数
- B. 扩展单个寄存器位宽
- C. 合并内存请求
- D. 建立跨块屏障

<details>
<summary>查看答案与依据 · 17-q04</summary>

### 17-q04　**答案 C**

地址分布决定能否合并，分支是否一致取决于控制流。

[原文第 7–8 页](../markdown/17-Tesla.md#p7) · [回看原理](#17-k04) · [重答本题](#17-q04)

</details>

<a id="17-q05"></a>

**5. 若要求线程块 0 一定先于线程块 1 完成，会破坏什么前提？**

- A. 不同块可按任意顺序调度
- B. 每个线程都有索引
- C. 一个 warp 有固定大小
- D. 块内可以有共享内存

<details>
<summary>查看答案与依据 · 17-q05</summary>

### 17-q05　**答案 A**

对跨块顺序的隐式依赖限制了调度自由度，不能从块号推出实际完成顺序。

[原文第 12–15 页](../markdown/17-Tesla.md#p12) · [回看原理](#17-k05) · [重答本题](#17-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 统一架构要避免哪种浪费？　[回看原理](#17-k01)

<a id="17-s223"></a>

**补223　Tesla 统一处理器可执行哪些着色程序？**

- A. 仅像素
- B. 仅顶点
- C. 顶点、几何和像素
- D. 仅几何

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">The work distribution units forward the input assembler’s output stream to the array of processors, which execute <strong>vertex, geometry, and pixel</strong> shader programs, as well as computing programs.</p>

[原文第 3 页](../markdown/17-Tesla.md#p3) · [回看原理](#17-k01) · [返回本题](#17-s223)

</details>

<a id="17-s224"></a>

**补224　统一顶点与像素计算资源的主要好处是什么？**

- A. 动态负载均衡
- B. 取消光栅化
- C. 取消纹理访问
- D. 消除所有分支

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Unification would enable <strong>dynamic load balancing</strong> of varying vertex- and pixel-processing workloads and permit the introduction of new graphics shader stages, such as geometry shaders in DX10.</p>

[原文第 2 页](../markdown/17-Tesla.md#p2) · [回看原理](#17-k01) · [返回本题](#17-s224)

</details>

<a id="17-s534"></a>

**补534　一帧顶点任务多、另一帧像素任务多，统一硬件如何适应？**

- A. 禁用像素着色
- B. 把顶点任务转到磁盘
- C. 固定一半资源空闲
- D. 动态分配相同计算资源

<details>
<summary>核对答案与原文</summary>

**答案 D**　不同时刻的工作比例会变化，共用处理器能减少闲置。

<p lang="en">Unification would enable <strong>dynamic load balancing</strong> of varying vertex- and pixel-processing workloads and permit the introduction of new graphics shader stages, such as geometry shaders in DX10.</p>

[原文第 2 页](../markdown/17-Tesla.md#p2) · [回看原理](#17-k01) · [返回本题](#17-s534)

</details>

### 2. 从阵列到线程，谁负责执行？　[回看原理](#17-k02)

<a id="17-s225"></a>

**补225　TPC 在文中是什么？**

- A. 纹理与处理器集群
- B. 张量处理核心
- C. 线程程序计数器
- D. 传输协议控制器

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Figure 1 shows a block diagram of a GeForce 8800 GPU with 128 streaming-processor (SP) cores organized as 16 streaming multiprocessors (SMs) in eight independent processing units called <strong>texture/processor clusters</strong> (TPCs).</p>

[原文第 2 页](../markdown/17-Tesla.md#p2) · [回看原理](#17-k02) · [返回本题](#17-s225)

</details>

<a id="17-s226"></a>

**补226　文中 Tesla 的每个 SM 有多少个 SP 核？**

- A. 64
- B. 16
- C. 32
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Figure 3 expands each SM to show its <strong>eight SP cores</strong>. To balance the expected ratio of math operations to texture operations, one texture unit serves two SMs.</p>

[原文第 4 页](../markdown/17-Tesla.md#p4) · [回看原理](#17-k02) · [返回本题](#17-s226)

</details>

<a id="17-s227"></a>

**补227　每个 SM 配备多少个特殊函数单元？**

- A. 8
- B. 2
- C. 4
- D. 16

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">As Figure 3 shows, the SM consists of eight streaming processor (SP) cores, <strong>two specialfunction</strong> units (SFUs), a multithreaded instruction fetch and issue unit (MT Issue), an instruction cache, a read-only constant cache, and a 16-Kbyte read/write shared memory.</p>

[原文第 5 页](../markdown/17-Tesla.md#p5) · [回看原理](#17-k02) · [返回本题](#17-s227)

</details>

<a id="17-s228"></a>

**补228　SM 的执行模型 SIMT 表示什么？**

- A. 多指令多数据
- B. 单指令多线程
- C. 多指令单线程
- D. 单指令单线程

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en"><strong>Single-instruction, multiple-thread</strong>. To manage and execute hundreds of threads running Figure 3.</p>

[原文第 5 页](../markdown/17-Tesla.md#p5) · [回看原理](#17-k02) · [返回本题](#17-s228)

</details>

<a id="17-s229"></a>

**补229　一个 warp 包含多少线程？**

- A. 8
- B. 16
- C. 64
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The SM’s SIMT multithreaded instruction unit creates, manages, schedules, and executes threads in groups of <strong>32 parallel threads</strong> called warps. The term warp originates from weaving, the first parallelthread technology.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k02) · [返回本题](#17-s229)

</details>

<a id="17-s230"></a>

**补230　发射指令时调度器选择什么？**

- A. 整张网格
- B. 一个就绪 warp
- C. 一个磁盘块
- D. 所有等待中的线程

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">At each instruction issue time, the SIMT multithreaded instruction unit selects a warp that is <strong>ready to execute</strong> and issues the next instruction to that warp’s active threads.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k02) · [返回本题](#17-s230)

</details>

<a id="17-s523"></a>

**补523　文中一台 SM 管理 24 个完整 warp，对应多少线程？**

- A. 1024
- B. 192
- C. 512
- D. 768

<details>
<summary>核对答案与原文</summary>

**答案 D**　每束 32 个线程，24×32＝768。

<p lang="en">Each SM manages a <strong>pool of 24 warps</strong>, with a total of 768 threads. Individual threads composing a SIMT warp are of the same type and start together at the same program address, but they are otherwise free to branch and execute independently.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k02) · [返回本题](#17-s523)

</details>

<a id="17-s524"></a>

**补524　96 个线程恰好组成几个完整 warp？**

- A. 12
- B. 6
- C. 3
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 C**　按每组 32 个线程划分。

<p lang="en">The SM’s SIMT multithreaded instruction unit creates, manages, schedules, and executes threads in groups of <strong>32 parallel threads</strong> called warps. The term warp originates from weaving, the first parallelthread technology.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k02) · [返回本题](#17-s524)

</details>

<a id="17-s525"></a>

**补525　65 个同块线程至少需要几个 warp？**

- A. 1
- B. 3
- C. 4
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 B**　前两组容纳 64 个，余下一个仍需一组。

<p lang="en">The SM’s SIMT multithreaded instruction unit creates, manages, schedules, and executes threads in groups of <strong>32 parallel threads</strong> called warps. The term warp originates from weaving, the first parallelthread technology.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k02) · [返回本题](#17-s525)

</details>

<a id="17-s529"></a>

**补529　当前 warp 正等待内存，SM 怎样保持忙碌？**

- A. 强制丢弃所有读取
- B. 调度其他就绪 warp
- C. 重写着色程序
- D. 关闭整个 SM

<details>
<summary>核对答案与原文</summary>

**答案 B**　用其他可执行工作覆盖等待时间。

<p lang="en">At each instruction issue time, the SIMT multithreaded instruction unit selects a warp that is <strong>ready to execute</strong> and issues the next instruction to that warp’s active threads.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k02) · [返回本题](#17-s529)

</details>

<a id="17-s530"></a>

**补530　文中 4 个同配置 SM 共含多少 SP 核心？**

- A. 32
- B. 128
- C. 16
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 A**　每 SM 8 个 SP，四个合计 32。

<p lang="en">Figure 3 expands each SM to show its <strong>eight SP cores</strong>. To balance the expected ratio of math operations to texture operations, one texture unit serves two SMs.</p>

[原文第 4 页](../markdown/17-Tesla.md#p4) · [回看原理](#17-k02) · [返回本题](#17-s530)

</details>

<a id="17-s531"></a>

**补531　Tesla 论文中每个 SM 内 SP 与特殊函数单元的数量比是多少？**

- A. 4 比 1
- B. 8 比 1
- C. 1 比 1
- D. 2 比 1

<details>
<summary>核对答案与原文</summary>

**答案 A**　8 个 SP 对 2 个特殊函数单元，约分得 4 比 1。

<p lang="en">As Figure 3 shows, the SM consists of eight streaming processor (SP) cores, <strong>two specialfunction</strong> units (SFUs), a multithreaded instruction fetch and issue unit (MT Issue), an instruction cache, a read-only constant cache, and a 16-Kbyte read/write shared memory.</p>

[原文第 5 页](../markdown/17-Tesla.md#p5) · [回看原理](#17-k02) · [返回本题](#17-s531)

</details>

### 3. 同一 warp 遇到条件分支会怎样？　[回看原理](#17-k03)

<a id="17-s231"></a>

**补231　同一 warp 发生条件分支分歧时如何执行？**

- A. 在不同 GPU 同步执行
- B. 总取第一条路径
- C. 取消整个 warp
- D. 串行执行不同路径

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">If threads of a warp diverge via a datadependent conditional branch, the warp <strong>serially executes</strong> each branch path taken, disabling threads that are not on that path, and when all paths complete, the threads reconverge to the original execution path.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k03) · [返回本题](#17-s231)

</details>

<a id="17-s232"></a>

**补232　分支分歧直接影响的范围是什么？**

- A. 同一个 warp 内
- B. 不同 CPU 之间
- C. 不同网格之间
- D. 整个 GPU 的所有 warp

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en"><strong>Branch divergence only</strong> occurs within a warp; different warps execute independently regardless of whether they are executing common or disjoint code paths.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k03) · [返回本题](#17-s232)

</details>

<a id="17-s233"></a>

**补233　SM 用什么管理线程分歧与汇合？**

- A. 分支同步栈
- B. 消息总线
- C. 全局哈希表
- D. 文件映射

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The SM uses a <strong>branch synchronization stack</strong> to manage independent threads that diverge and converge. Branch divergence only occurs within a warp; different warps execute independently regardless of whether they are executing common or disjoint code paths.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k03) · [返回本题](#17-s233)

</details>

<a id="17-s526"></a>

**补526　同一 warp 内的线程刚启动时有什么共同点？**

- A. 永远不能分支
- B. 共享唯一寄存器值
- C. 从相同程序地址开始
- D. 输入数据必须相同

<details>
<summary>核对答案与原文</summary>

**答案 C**　入口一致，后续仍可按各自数据选择路径。

<p lang="en">Individual threads composing a SIMT warp are of the same type and start together at the <strong>same program address</strong>, but they are otherwise free to branch and execute independently.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k03) · [返回本题](#17-s526)

</details>

<a id="17-s527"></a>

**补527　第一组全部选 A，另一个 warp 全部选 B，组内分歧情况如何？**

- A. 两组均分歧
- B. 只有第一组分歧
- C. 两组内部均无分歧
- D. 只有第二组分歧

<details>
<summary>核对答案与原文</summary>

**答案 C**　分歧要看同一 warp 内部的线程。

<p lang="en"><strong>Branch divergence only</strong> occurs within a warp; different warps execute independently regardless of whether they are executing common or disjoint code paths.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k03) · [返回本题](#17-s527)

</details>

<a id="17-s528"></a>

**补528　一个 warp 中奇偶线程走不同且等长的路径，执行单条路径时约多少线程有效？**

- A. 1
- B. 8
- C. 16
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 C**　两组各占一半，执行一条路径时另一半暂不参与。

<p lang="en">If threads of a warp diverge via a datadependent conditional branch, the warp <strong>serially executes</strong> each branch path taken, disabling threads that are not on that path, and when all paths complete, the threads reconverge to the original execution path.</p>

[原文第 6 页](../markdown/17-Tesla.md#p6) · [回看原理](#17-k03) · [返回本题](#17-s528)

</details>

### 4. 许多线程一起读，为什么地址排列很重要？　[回看原理](#17-k04)

<a id="17-s234"></a>

**补234　Tesla 论文中每个 SM 的可读写共享内存容量是多少？**

- A. 128 KB
- B. 16 MB
- C. 1 MB
- D. 16 KB

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">As Figure 3 shows, the SM consists of eight streaming processor (SP) cores, two specialfunction units (SFUs), a multithreaded instruction fetch and issue unit (MT Issue), an instruction cache, a read-only constant cache, and a <strong>16-Kbyte</strong> read/write shared memory.</p>

[原文第 5 页](../markdown/17-Tesla.md#p5) · [回看原理](#17-k04) · [返回本题](#17-s234)

</details>

<a id="17-s235"></a>

**补235　常量缓存采用何种访问属性？**

- A. 只追加
- B. 任意读写
- C. 只写
- D. 只读

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">As Figure 3 shows, the SM consists of eight streaming processor (SP) cores, two specialfunction units (SFUs), a multithreaded instruction fetch and issue unit (MT Issue), an instruction cache, a <strong>read-only constant</strong> cache, and a 16-Kbyte read/write shared memory.</p>

[原文第 5 页](../markdown/17-Tesla.md#p5) · [回看原理](#17-k04) · [返回本题](#17-s235)

</details>

<a id="17-s532"></a>

**补532　文中 SM 共享内存按 16 KiB 计，忽略开销最多存多少个 4 字节数？**

- A. 16384
- B. 1024
- C. 4096
- D. 64

<details>
<summary>核对答案与原文</summary>

**答案 C**　16×1024 除以 4 得 4096。

<p lang="en">As Figure 3 shows, the SM consists of eight streaming processor (SP) cores, two specialfunction units (SFUs), a multithreaded instruction fetch and issue unit (MT Issue), an instruction cache, a read-only constant cache, and a <strong>16-Kbyte</strong> read/write shared memory.</p>

[原文第 5 页](../markdown/17-Tesla.md#p5) · [回看原理](#17-k04) · [返回本题](#17-s532)

</details>

<a id="17-s533"></a>

**补533　程序要让线程反复写入共同的临时结果，哪类存储最不合适？**

- A. 只读常量缓存
- B. 可写全局内存
- C. 可写输出缓冲
- D. 可写共享内存

<details>
<summary>核对答案与原文</summary>

**答案 A**　常量缓存只读，不适合更新中间结果。

<p lang="en">As Figure 3 shows, the SM consists of eight streaming processor (SP) cores, two specialfunction units (SFUs), a multithreaded instruction fetch and issue unit (MT Issue), an instruction cache, a <strong>read-only constant</strong> cache, and a 16-Kbyte read/write shared memory.</p>

[原文第 5 页](../markdown/17-Tesla.md#p5) · [回看原理](#17-k04) · [返回本题](#17-s533)

</details>

### 5. 为什么同一程序能运行在不同规模的设备？　[回看原理](#17-k05)

<a id="17-s535"></a>

**补535　文中 GPU 计算程序适应不同规模同架构设备时有什么便利？**

- A. 必须重写为汇编
- B. 只能使用一个 SM
- C. 必须固定线程到物理核
- D. 无需为规模变化重新编译

<details>
<summary>核对答案与原文</summary>

**答案 D**　可扩展执行允许硬件用不同数量的处理器完成同一工作。

<p lang="en">A GPU computing program executes on any size of GPU <strong>without recompiling</strong>, and is insensitive to the number of SM multiprocessors and SP cores. The program does not know or care how many processors it uses.</p>

[原文第 14 页](../markdown/17-Tesla.md#p14) · [回看原理](#17-k05) · [返回本题](#17-s535)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
