# 18　CUDA：可扩展并行编程

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/18-CUDA.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/18-CUDA.md)

[Scalable Parallel Programming with CUDA](../essays/%E6%96%87%E7%8C%AE18%20ACM%20Queue_Scalable%20Parallel%20Programming%20with%20CUDA.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**CUDA 用线程、线程块和网格表达可扩展的数据并行。** 主机启动 kernel，线程通过索引找到自己的数据。块内有共享内存和同步屏障，普通网格的块可独立调度。将任务划分成独立块，才能让同一程序适配不同核心数量。区别于 Tesla，CUDA 主要说明程序员如何表达并行工作。

## 第二层　原理讲解

<a id="18-k01"></a>

### 1. 主机发出一次调用，设备在做什么？

一般串行函数处理一个控制流程。CUDA 的主机代码可以启动 kernel，让许多线程运行同一段设备程序，用不同索引处理不同元素。网格描述这一次启动包含多少线程块，每个块又规定内部线程的组织。启动时选定逻辑规模，硬件决定实际分批和并行执行的方式。〔第 2–5 页〕

<a id="18-k02"></a>

### 2. 怎样从线程号找到数组元素？

以向量计算 y = ax + y 为例，每个元素只使用对应位置的输入。若每块有 128 个线程，从零编号，第 2 块中第 5 个线程处理的全局索引就是 2 × 128 + 5 = 261。最后一块可能没有填满有效元素，所以还应检查索引是否小于数组长度。〔第 5–6 页〕

**同学补充 · 例解**　从元素总数反推网格。处理 1000 个元素，每块 128 个线程且每线程处理一项，需要 8 块。最后一块起始下标为 896，只有 104 个有效元素，余下 24 个线程必须避免越界访问。〔第 3–6 页〕

<a id="18-k03"></a>

### 3. 哪些数据适合放在共享内存中？

多个线程反复使用同一小片数据时，可以合作把数据从全局内存搬进块内共享内存，再重复使用。某个线程要读取同伴刚写入的位置，就需要在合适的阶段同步。共享内存的可见范围与块的生命周期相联系，不同线程块不能把它直接当作跨块公共仓库。〔第 6–8 页〕

<a id="18-k04"></a>

### 4. 屏障能同步全部线程块吗？

块内屏障让同一块中参加同步的线程在阶段边界会合。原文的常规执行模型允许不同块串行或并行运行。若一个块占着硬件资源等待另一个尚未获调度的块，程序可能无法前进。需要全局阶段边界时，可以将依赖的两段工作分成先后执行的 kernel。〔第 7–8 页〕

<a id="18-k05"></a>

### 5. 归约怎样把许多值变成一个值？

先让每个线程处理部分输入，再让块内线程通过共享内存合作，把许多局部和逐步合并成一个块结果。多个块各自输出部分和，后续阶段再合并它们。与每个元素独立写出结果的向量加法相比，归约引入了数据依赖，性能还受到访存模式和同步开销的影响。〔第 10–13 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。用网格、线程块和线程表达并行。块内依靠共享存储和屏障协作，块间独立让同一程序适应不同硬件规模。 [原文第 6 页](../markdown/18-CUDA.md#p6) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 第一次写并行程序，怎样让每个人只做自己的那一项</summary>

确定独立元素 → 划分网格和线程块 → 计算下标并检查边界 → 局部协作后汇总

**把循环换一种写法**　有两个长度为 1000 的数组 A 和 B，希望得到 C，其中 C 的第 i 项是 A 和 B 第 i 项之和。普通循环让一个执行者依次处理下标 0 到 999。这里每一项都不依赖前一项的结果，因此也可以派很多执行者，每人只做一项。CUDA 让程序员写出一名执行者的规则，再启动许多线程运行它。

**主机和设备怎样配合**　在这篇早期论文的常见流程中，CPU 叫主机，GPU 叫设备。主机准备输入、安排设备可用的内存、发起在设备上运行的函数，最后在结果准备好后使用输出。运行在大量 GPU 线程上的函数叫 kernel。调用一次 kernel 会启动一个线程网格 grid，不是每个线程都要由 CPU 单独发一次调用。

**为什么还要分成块**　一千个线程之间若随时都要相互等待，就很难让机器分批执行。CUDA 把局部协作限制在线程块 block 里。同一个块中的人能用一块共同的白板，也能约好做到某一步后一起等一等。不同块必须能够独立安排。GPU 资源多，可以同时运行很多块；资源少，就多跑几轮。

**一步一步算下标**　设每块 128 名线程，则要启动 8 块，共 1024 个位置。第 0 块管 0 到 127，第 1 块管 128 到 255。第 7 块从 896 开始，块内第 103 号处理 999。块内第 104 号对应 1000，已经越界。程序必须先确认 i 小于数组长度再读写；多启动的 24 个位置不能直接访问数组。

**什么时候要同步**　若每个线程只算自己那一项，加法前后通常不需要块内互等。若要算每个块的总和，大家先把各自的数字放在共享内存里，接下来某些线程会读取别人放的数字。此时需要一个屏障，确保写入阶段已完成。最后一块越界线程可按算法填入零并参与同步，不可让一半线程永远等不到另一半。

**怎样避免更新丢失**　两人同时读到计数器等于 5，各自加一，再各写回 6，最终只增加了一次。原子加让读、改、写成为不可被同类操作切开的整体。原子操作解决共享位置更新冲突，屏障解决一组线程何时能进入下一阶段。若计算全局总和，还可以先让各块写独立结果，再启动下一轮归约。

</details>

<details>
<summary>概念与易混点 · 同一份 CUDA 程序怎样适应不同规模的 GPU？</summary>

若程序写死“第几个核心必须先做哪件事”，换一块 GPU 就很难扩展。CUDA 让程序员描述问题如何拆成独立的块，再让硬件按资源情况安排这些块的执行顺序。

**Kernel 与 Grid**　主机发起一次核函数调用，产生一个网格。网格包含多个线程块，所有线程执行同一份内核代码，但使用不同索引。

**Block 与 Thread**　线程块是协作单位。blockIdx 标识块，threadIdx 标识块内线程，blockDim 表示块的尺寸。硬件调度时再把线程组织成 warp。

**共享内存与屏障**　同一块的线程通过片上共享内存交换数据。__syncthreads() 使块内线程在此会合，保证前一阶段的共享写入对后续读取可见。

**计算下标**　一维数组常用 i = blockIdx.x × blockDim.x + threadIdx.x。最后一个块可能有多余线程，访问数组前要判断 i 是否越界。

**协作搬运**　让相邻线程尽量访问连续且对齐的地址，利于合并访问。若同一数据会被多次使用，可先搬入共享内存，等待块内搬运完成后再复用。

**分阶段汇总**　各块可并行做局部归约，将部分结果写到全局内存。需要跨块汇总时，可让下一次核函数处理这些部分结果。

**算出自己处理的元素**　每块 128 个线程，块号 3、块内编号 7，对应全局下标 391。若数组只有 390 项，合法下标是 0 到 389，该线程不能访问数组。若后面存在全块屏障，要让所有应参与的线程都能到达。

**和 Tesla 论文连起来**　CUDA 的 block 是编程层面的协作单位，warp 是硬件调度单位。块可以任何顺序执行，不能假定编号小的块已经完成。论文中的 512 线程上限属于当时硬件。

</details>

<details>
<summary>自测 · 一个块调用 __syncthreads() 能等到其他所有块完成吗？</summary>

不能。它只同步当前线程块，原文的跨块协作要依靠其他阶段边界或合适的全局操作。

</details>

对照练习　[补236](#18-s236) · [补239](#18-s239) · [补242](#18-s242) · [补244](#18-s244) · [补536](#18-s536) · [补537](#18-s537) · [补538](#18-s538)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="18-q01"></a>

**1. 一次普通 CUDA kernel 启动所组织的全部线程块叫什么？**

- A. 一个线程块
- B. 单个 warp
- C. grid
- D. 一组流多处理器

<details>
<summary>查看答案与依据 · 18-q01</summary>

### 18-q01　**答案 C**

网格包含多个块，warp 则是块内线程的硬件执行分组。

[原文第 2–5 页](../markdown/18-CUDA.md#p2) · [回看原理](#18-k01) · [重答本题](#18-q01)

</details>

<a id="18-q02"></a>

**2. 每块 64 个线程，块号 3、块内编号 2，从零开始时对应哪个元素？**

- A. 194
- B. 66
- C. 192
- D. 5

<details>
<summary>查看答案与依据 · 18-q02</summary>

### 18-q02　**答案 A**

先乘得到该块起点 192，再加块内偏移 2。只看局部编号会让不同块重复访问相同位置。

[原文第 5–6 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [重答本题](#18-q02)

</details>

<a id="18-q03"></a>

**3. 一个线程块要多次复用同一批输入，哪项最合适？**

- A. 依赖另一块的私有寄存器
- B. 合作加载到块内共享内存
- C. 每次使用都让全部线程重新读取全局内存
- D. 假设全部块共享同一块片上数组

<details>
<summary>查看答案与依据 · 18-q03</summary>

### 18-q03　**答案 B**

共享内存适合块内数据复用。跨块共享通常要使用更大作用域的存储。

[原文第 6–8 页](../markdown/18-CUDA.md#p6) · [回看原理](#18-k03) · [重答本题](#18-q03)

</details>

<a id="18-q04"></a>

**4. 为什么不能把普通块内屏障当成整个网格的屏障？**

- A. 全局内存永远不能共享
- B. 屏障的同步范围限于本块
- C. 线程没有独立索引
- D. 所有块都一定同时开始

<details>
<summary>查看答案与依据 · 18-q04</summary>

### 18-q04　**答案 B**

存储可见范围与执行同步范围不同。能访问全局数组不代表其他块已完成写入。

[原文第 7–8 页](../markdown/18-CUDA.md#p7) · [回看原理](#18-k04) · [重答本题](#18-q04)

</details>

<a id="18-q05"></a>

**5. 多个块分别算出局部和后，怎样得到总和？**

- A. 让所有线程无同步覆盖同一个地址
- B. 只读取编号最大的块的结果
- C. 在各块内执行一次屏障后直接读取所有块的结果
- D. 再安排一次归约处理这些局部和

<details>
<summary>查看答案与依据 · 18-q05</summary>

### 18-q05　**答案 D**

每个块只处理了部分输入，最后还需合并。块完成顺序不能用来推断结果覆盖范围。

[原文第 10–13 页](../markdown/18-CUDA.md#p10) · [回看原理](#18-k05) · [重答本题](#18-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 主机发出一次调用，设备在做什么？　[回看原理](#18-k01)

<a id="18-s236"></a>

**补236　CUDA 的三个关键抽象是什么？**

- A. 事务、锁和日志
- B. 副本、分片和选主
- C. 线程组层次、共享存储和屏障同步
- D. 进程、文件和管道

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">42 March/April 2008 ACM QUEUE rants: feedback@acmqueue.com model is also applicable to other shared-memory parallel processing architectures, including multicore CPUs.3 CUDA provides <strong>three key abstractions</strong>—a hierarchy of thread groups, shared memories, and barrier synchronization—that provide a clear parallel structure to conventional C code for one thread of the hierarchy.</p>

[原文第 3 页](../markdown/18-CUDA.md#p3) · [回看原理](#18-k01) · [返回本题](#18-s236)

</details>

<a id="18-s237"></a>

**补237　谁发起内核网格执行？**

- A. 主机 CPU
- B. 网络交换机
- C. 磁盘控制器
- D. 纹理缓存

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">When a CUDA program on the <strong>host CPU invokes</strong> a kernel grid, the CWD (compute work distribution) unit enumerates the blocks of the grid and begins distributing them to SMs with available execution capacity.</p>

[原文第 3 页](../markdown/18-CUDA.md#p3) · [回看原理](#18-k01) · [返回本题](#18-s237)

</details>

<a id="18-s238"></a>

**补238　网格直接由什么组成？**

- A. 存储页
- B. 主机进程
- C. 独立 GPU
- D. 线程块

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">When a CUDA program on the host CPU invokes a kernel grid, the CWD (compute work distribution) unit enumerates the <strong>blocks of the grid</strong> and begins distributing them to SMs with available execution capacity.</p>

[原文第 3 页](../markdown/18-CUDA.md#p3) · [回看原理](#18-k01) · [返回本题](#18-s238)

</details>

<a id="18-s242"></a>

**补242　为适应不同规模硬件，块间执行顺序应满足什么？**

- A. 所有块必须同时驻留
- B. 必须按编号递增
- C. 必须按编号递减
- D. 可任意顺序串行或并行

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It must be possible to execute blocks <strong>in any order</strong>, in parallel or in series. Different blocks have no means of direct communication, although they may coordinate their activities using atomic memory operations on the global memory visible to all threads—by atomically incrementing queue pointers, for example.</p>

[原文第 6 页](../markdown/18-CUDA.md#p6) · [回看原理](#18-k01) · [返回本题](#18-s242)

</details>

### 2. 怎样从线程号找到数组元素？　[回看原理](#18-k02)

<a id="18-s239"></a>

**补239　块内线程编号由什么表示？**

- A. threadIdx
- B. blockIdx
- C. blockDim
- D. gridDim

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Each thread is given a <strong>unique thread ID</strong> number threadIdx within its thread block, numbered 0, 1, 2, ..., blockDim-1, and each thread block is given a unique block ID number blockIdx within its grid.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [返回本题](#18-s239)

</details>

<a id="18-s240"></a>

**补240　网格内线程块编号由什么表示？**

- A. blockIdx
- B. warpSize
- C. gridDim
- D. threadIdx

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Each thread is given a unique thread ID number threadIdx within its thread block, numbered 0, 1, 2, ..., blockDim-1, and each thread block is given a <strong>unique block ID</strong> number blockIdx within its grid.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [返回本题](#18-s240)

</details>

<a id="18-s241"></a>

**补241　按这篇早期 CUDA 论文，每块最多多少线程？**

- A. 32
- B. 512
- C. 2048
- D. 128

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">CUDA supports thread blocks containing <strong>up to 512 threads</strong>. For convenience, thread blocks and grids may have one, two, or three dimensions, accessed via .x, .y, and .z index fields.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [返回本题](#18-s241)

</details>

<a id="18-s536"></a>

**补536　块中 128 个线程，局部线程编号最大为多少？**

- A. 128
- B. 64
- C. 127
- D. 129

<details>
<summary>核对答案与原文</summary>

**答案 C**　编号从零开始，最后一个是块大小减一。

<p lang="en">Each thread is given a unique thread ID number threadIdx within its thread block, numbered 0, 1, 2, ..., <strong>blockDim-1</strong>, and each thread block is given a unique block ID number blockIdx within its grid.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [返回本题](#18-s536)

</details>

<a id="18-s537"></a>

**补537　按一维连续分块，每块 64 线程，块号 2、块内号 3 对应哪个元素？**

- A. 128
- B. 67
- C. 192
- D. 131

<details>
<summary>核对答案与原文</summary>

**答案 D**　2×64＋3＝131。

<p lang="en">Each thread is given a <strong>unique thread ID</strong> number threadIdx within its thread block, numbered 0, 1, 2, ..., blockDim-1, and each thread block is given a unique block ID number blockIdx within its grid.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [返回本题](#18-s537)

</details>

<a id="18-s538"></a>

**补538　按一维连续分块，每块 32 个元素，全局下标 70 属于零起始的哪一块？**

- A. 3
- B. 2
- C. 6
- D. 1

<details>
<summary>核对答案与原文</summary>

**答案 B**　70 除以 32 商 2，余数 6 才是块内位置。

<p lang="en">Each thread is given a unique thread ID number threadIdx within its thread block, numbered 0, 1, 2, ..., blockDim-1, and each thread block is given a <strong>unique block ID</strong> number blockIdx within its grid.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [返回本题](#18-s538)

</details>

<a id="18-s539"></a>

**补539　每块负责 128 个元素，处理 1000 个元素最少几个块？**

- A. 7
- B. 8
- C. 9
- D. 128

<details>
<summary>核对答案与原文</summary>

**答案 B**　7 块只能覆盖 896 个，最后一块需要边界判断。

<p lang="en">When a CUDA program on the host CPU invokes a kernel grid, the CWD (compute work distribution) unit enumerates the <strong>blocks of the grid</strong> and begins distributing them to SMs with available execution capacity.</p>

[原文第 3 页](../markdown/18-CUDA.md#p3) · [回看原理](#18-k02) · [返回本题](#18-s539)

</details>

<a id="18-s540"></a>

**补540　按论文当时上限，1024 个线程至少分成几块？**

- A. 4
- B. 32
- C. 1
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 D**　这里按每块最多 512 计算，并非所有新设备都相同。

<p lang="en">CUDA supports thread blocks containing <strong>up to 512 threads</strong>. For convenience, thread blocks and grids may have one, two, or three dimensions, accessed via .x, .y, and .z index fields.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k02) · [返回本题](#18-s540)

</details>

### 3. 哪些数据适合放在共享内存中？　[回看原理](#18-k03)

<a id="18-s243"></a>

**补243　块内线程需要共享数据并同步，因此驻留在哪里？**

- A. 同一物理处理器或多处理器
- B. 不同集群
- C. 任意分散的 GPU
- D. 不同主机

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Since threads in a block may share local memory and synchronize via barriers, they will reside on the <strong>same physical processor</strong> or multiprocessor. The number of thread blocks can, however, greatly exceed the number of processors.</p>

[原文第 6 页](../markdown/18-CUDA.md#p6) · [回看原理](#18-k03) · [返回本题](#18-s243)

</details>

<a id="18-s245"></a>

**补245　为何常把数据从全局内存复制到共享内存？**

- A. 所有寄存器只读
- B. 共享内存比显存容量大
- C. 全局内存不可读
- D. 全局访问延迟可达数百周期

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Because global memory latency can be <strong>hundreds of processor clocks</strong>, CUDA programs copy data to shared memory when it must be accessed multiple times by a thread block.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k03) · [返回本题](#18-s245)

</details>

<a id="18-s247"></a>

**补247　同一块内的线程用什么片上资源共享数据？**

- A. 每线程私有寄存器
- B. 主机栈
- C. 远程磁盘
- D. 共享内存

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">On a Tesla-architecture GPU, these memory spaces correspond to physically separate memories: <strong>per-block shared memory is</strong> a low-latency on-chip RAM, while global memory resides in the fast DRAM on the graphics board.</p>

[原文第 7 页](../markdown/18-CUDA.md#p7) · [回看原理](#18-k03) · [返回本题](#18-s247)

</details>

<a id="18-s248"></a>

**补248　多个地址合并访问时需要满足哪类条件？**

- A. 每次只访问一个位
- B. 地址跨多个设备
- C. 地址完全随机
- D. 位于同一数据块且满足对齐

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It coalesces individual accesses of parallel threads in the same warp into fewer memory-block accesses when the addresses fall in the same block and meet <strong>alignment criteria</strong>.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k03) · [返回本题](#18-s248)

</details>

<a id="18-s542"></a>

**补542　共享内存变量通常存活到什么时候？**

- A. 机器关机
- B. 所有后续内核结束
- C. 应用安装结束
- D. 所属块结束

<details>
<summary>核对答案与原文</summary>

**答案 D**　共享空间的生命周期与当前块一致。

<p lang="en">Each thread block has a shared memory visible to all threads of the block that has the <strong>same lifetime as the block</strong>. Finally, all threads have access to the same global memory.</p>

[原文第 7 页](../markdown/18-CUDA.md#p7) · [回看原理](#18-k03) · [返回本题](#18-s542)

</details>

<a id="18-s543"></a>

**补543　在文中声明块内共享变量使用哪个限定符？**

- A. __shared__
- B. __device__
- C. __host__
- D. __global__

<details>
<summary>核对答案与原文</summary>

**答案 A**　该限定符将变量放在块共享区域。

<p lang="en">The 16KB SM shared memory has very low access latency and high bandwidth similar to an L1 cache; it holds CUDA per-block <strong>__shared__ variables</strong> for the active thread blocks.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k03) · [返回本题](#18-s543)

</details>

<a id="18-s544"></a>

**补544　论文所述硬件的全局内存主要位于哪里？**

- A. 每线程寄存器
- B. 显卡 DRAM
- C. 每块私有栈
- D. CPU 指令缓存

<details>
<summary>核对答案与原文</summary>

**答案 B**　全局内存容量较大，访问延迟也较高。

<p lang="en">On a Tesla-architecture GPU, these memory spaces correspond to physically separate memories: per-block shared memory is a low-latency on-chip RAM, while <strong>global memory resides</strong> in the fast DRAM on the graphics board.</p>

[原文第 7 页](../markdown/18-CUDA.md#p7) · [回看原理](#18-k03) · [返回本题](#18-s544)

</details>

<a id="18-s545"></a>

**补545　不同线程块都需要访问一份数组，哪种地址空间可共同访问？**

- A. 线程私有变量
- B. 某一线程的寄存器
- C. 全局内存
- D. 某一块的共享内存

<details>
<summary>核对答案与原文</summary>

**答案 C**　跨块可访问同一全局内存，但同步仍需另行设计。

<p lang="en">Finally, all threads have access to the <strong>same global memory</strong>. Programs declare variables in shared and global memory with the __shared__ and __device__ type qualifiers.</p>

[原文第 7 页](../markdown/18-CUDA.md#p7) · [回看原理](#18-k03) · [返回本题](#18-s545)

</details>

<a id="18-s548"></a>

**补548　相邻线程读取连续且对齐的一段数据有利于哪项优化？**

- A. 延长全局访存
- B. 复制线程块
- C. 合并访存
- D. 增加分支分歧

<details>
<summary>核对答案与原文</summary>

**答案 C**　满足访问模式时硬件可将多次请求合为更少的事务。

<p lang="en">It coalesces individual accesses of parallel threads in the same warp into fewer memory-block accesses when the addresses fall in the same block and meet <strong>alignment criteria</strong>.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k03) · [返回本题](#18-s548)

</details>

### 4. 屏障能同步全部线程块吗？　[回看原理](#18-k04)

<a id="18-s244"></a>

**补244　CUDA 的块内屏障使用什么函数？**

- A. __syncthreads()
- B. atomicAdd()
- C. malloc()
- D. printf()

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The SM implements the CUDA <strong>__syncthreads</strong>() barrier synchronization intrinsic with a single instruction.</p>

[原文第 3 页](../markdown/18-CUDA.md#p3) · [回看原理](#18-k04) · [返回本题](#18-s244)

</details>

<a id="18-s541"></a>

**补541　程序假定块 0 一定先于块 1 完成，违反什么要求？**

- A. 线程必须有编号
- B. 块应能任意顺序执行
- C. 必须使用原子加
- D. 内存地址必须对齐

<details>
<summary>核对答案与原文</summary>

**答案 B**　不同硬件可能并行或串行调度这些块。

<p lang="en">It must be possible to execute blocks <strong>in any order</strong>, in parallel or in series. Different blocks have no means of direct communication, although they may coordinate their activities using atomic memory operations on the global memory visible to all threads—by atomically incrementing queue pointers, for example.</p>

[原文第 6 页](../markdown/18-CUDA.md#p6) · [回看原理](#18-k04) · [返回本题](#18-s541)

</details>

<a id="18-s546"></a>

**补546　一个块的线程完成协作加载后即将交叉读取，先执行什么？**

- A. 销毁共享区
- B. 重新启动 GPU
- C. 结束主机进程
- D. 块内屏障

<details>
<summary>核对答案与原文</summary>

**答案 D**　屏障避免较快线程抢先读取尚未写入的数据。

<p lang="en">The SM implements the CUDA <strong>__syncthreads</strong>() barrier synchronization intrinsic with a single instruction.</p>

[原文第 3 页](../markdown/18-CUDA.md#p3) · [回看原理](#18-k04) · [返回本题](#18-s546)

</details>

### 5. 归约怎样把许多值变成一个值？　[回看原理](#18-k05)

<a id="18-s246"></a>

**补246　什么指令有助于并行归约和并发数据结构管理？**

- A. 纹理采样
- B. 普通跳转
- C. 原子读改写
- D. 浮点除法

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">The latest Tesla-architecture GPUs also provide <strong>atomic read-modify-write</strong> memory instructions, facilitating parallel reductions and parallel-data structure management.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k05) · [返回本题](#18-s246)

</details>

<a id="18-s547"></a>

**补547　许多线程对同一计数器执行增量，怎样避免读改写互相覆盖？**

- A. 普通读后普通写
- B. 去掉所有同步
- C. 仅改变线程编号
- D. 使用原子加

<details>
<summary>核对答案与原文</summary>

**答案 D**　原子操作让并发增量不可被拆开覆盖。

<p lang="en">The latest Tesla-architecture GPUs also provide <strong>atomic read-modify-write</strong> memory instructions, facilitating parallel reductions and parallel-data structure management.</p>

[原文第 5 页](../markdown/18-CUDA.md#p5) · [回看原理](#18-k05) · [返回本题](#18-s547)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
