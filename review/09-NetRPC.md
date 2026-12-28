# 09　NetRPC：把网内计算引入远程过程调用

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/09-NetRPC.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/09-NetRPC.md)

[NetRPC: Enabling In-Network Computation in Remote Procedure Calls](../essays/%E6%96%87%E7%8C%AE9%20NSDI_NetRPC%20Enabling%20In-Network%20Computation%20in%20Remote%20Procedure%20Calls.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**NetRPC 把可编程交换机上的网内计算（INC）包装成 RPC 接口。** 用户描述数据和操作，系统负责报文、设备限制和可靠性。重复到达的包不能导致重复累加，遇到交换机数值能力或资源限制时可以回退到主机。对比 HydraRPC，前者改变计算位置，后者改变数据传输方式。

## 第二层　原理讲解

<a id="09-k01"></a>

### 1. 为什么让网络参与一部分计算？

想象多个训练节点向同一处发送梯度。若每份中间数据都原样送达，汇聚链路和接收者可能成为瓶颈。在数据途经交换机时先执行允许的合并操作，有机会减少后续流量。但交换机可用的算术、存储和处理阶段有限，程序员直接适配代价很高。NetRPC 让应用用熟悉的调用方式描述这类工作。〔第 2–4 页〕

<a id="09-k02"></a>

### 2. 用户需要描述什么？

应用选出可在网内处理的数据集合，例如数组或键值映射，再用 NetFilter 指明对元素进行哪些操作。以按键求和为例，需要说明依据哪个键访问状态，以及怎样把本次值加进去。系统再负责把集合打包成网络能处理的单位。描述要做什么和安排芯片流水线是不同层次的工作。〔第 5–6 页〕

<a id="09-k03"></a>

### 3. 可靠送达为什么还不够？

若一次加 5 的请求已经过交换机并生效，但确认丢失，发送者会重发。接收方最终虽然只需要一份结果，交换机却可能将累计值多加一次。NetRPC 用报文标记与交换机保存的状态识别重复包，对已处理过的更新跳过再次执行，同时保留恢复传输的能力。〔第 7–8 页〕

<a id="09-k04"></a>

### 4. 硬件计算能力不足时怎么办？

交换机算术位宽有限，累加值可能超出能表示的范围。若发生可疑溢出，系统可标记相应数据，使其跳过交换机上的计算，交给服务器代理使用更宽的整数或浮点计算。没有合适的可编程交换机或资源不足时，也可走软件路径。代价是失去部分加速收益。〔第 8–9 页〕

**同学补充 · 例解**　浮点值怎么交给整数运算单元？设缩放因子为 100，1.23 可用整数 123 表示。对同样宽度的整数，提高缩放因子能分辨更小的差值，却更容易让累加结果超出范围。〔第 8 页〕

<a id="09-k05"></a>

### 5. 计算之后怎样控制转发？

同步聚合需要知道本轮来了多少贡献，才能决定何时把结果继续送走。CntFwd 将计数与转发条件联系起来。它和更新映射中数值的 Map.addTo 各有职责：一个关心何时继续转发，另一个关心状态如何累加。看到训练与投票两种不同应用，可以先问它们是否都要等到某个计数条件。〔第 5–6 页，表 1、2〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。用 RPC 接口描述网内计算，让开发者通过数据类型和配置表达操作。系统负责共享交换机资源、处理重传，并在硬件受限时回退。 [原文第 8 页](../markdown/09-NetRPC.md#p8) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 交换机为什么也能做一部分计算</summary>

描述数据和操作 → 代理转换并封包 → 交换机去重与聚合 → 端系统取回结果或接手回退

**先分清三种角色**　客户端产生数据，服务器负责最终服务，交换机平时根据包上的地址把数据送往下一个出口。网内计算把一小部分应用操作提前到交换机。可编程交换机能在数据包经过时做固定步骤的检查、查表和简单修改，适合速度要求高而操作比较规则的场合。

**从一组梯度看节省在哪里**　训练模型时，每台机器根据自己的数据算出一份调整方向，称为梯度。假设四台机器要交出同一参数的四个值 2、3、5、7。传统方式是四份都经过最后一段链路再由服务器加成 17。如果沿途先把能合的部分合成一份，最后一段链路传输的记录就可能变少。入口的四份数据仍然需要到达交换机。

**为什么很难直接写交换机程序**　交换机追求包连续通过，留给每个包的时间有限，能保存的表项也很少。浮点数、动态内存和复杂循环未必能像 CPU 上那样使用。应用开发者更愿意说“把这个数组对应位置相加”。NetRPC 用扩展数据类型说明数据是什么，用配置说明想做什么，再用可靠原语处理底层细节。

**给小数穿上整数的外衣**　假设约定保留两位小数，把 1.25 和 2.50 放大 100 倍变为 125 和 250。设备做整数加法得 375，再除以 100 得 3.75。小数位太少会丢精度，放大倍数太大又容易超出寄存器能表示的最大整数。越多输入相加，越需要留意溢出。

**确认丢失为什么也危险**　服务器已经接受了第一次加 2，但回复确认的包丢了。客户端不知道是请求没到还是回复丢了，可能再发一次。读取同一个值两次通常没问题，累加两次却改变结果。论文用窗口、序号和翻转位配合交换机位图，让系统能认出哪些位置在这一轮已经处理过。

**状态放不下怎么办**　逻辑地址像应用见到的编号，物理地址才是交换机实际分配的存储位置。逻辑上有很多可能的编号，并不意味着每个编号都能同时占据芯片空间。出现空间不足或计算溢出时要回退，由端系统接手相应工作。区分哪些操作能在网络中完成、哪些情况必须退回去，是理解这篇论文的关键。

</details>

<details>
<summary>概念与易混点 · 如何让普通 RPC 应用用上交换机里的计算能力？</summary>

分布式训练中，许多机器把同一位置的梯度发给服务器求和。若交换机能在途中先合并部分结果，后续链路就少传一些数据。NetRPC 让应用用接近普通 RPC 的接口描述这类计算。

**INC**　网内计算，把适合在网络设备上完成的操作提前执行。交换机能高速处理包，但每包能做的运算和可用存储都很有限。

**IEDT 与 NetFilter**　前者表达支持网内处理的数据类型，后者用 JSON 指定应用及操作配置。程序员描述要算什么，系统处理包组织等细节。

**RIP**　可靠网内计算原语，封装算术、表访问等常用行为。对有状态操作，系统尤其要保证重传不会改变已得到的正确结果。

**表示数据**　客户端代理把键映射到统一的逻辑地址，再映射到交换机物理位置。浮点数可按 precision 指定的缩放因子转换，代价是精度与可表示范围之间的取舍。

**执行与去重**　交换机处理到达的数据。序列号、翻转位和位图等状态帮助识别重复包，防止丢失响应后重发的加法被再执行一次。

**能力不足时回退**　出现算术溢出或交换机内存不足时，需要把相关处理交还端系统，不能直接截断结果或丢弃键。

**重传会算错什么**　两台机器分别贡献 3 和 5。若第一台的确认丢失又重发 3，直接累加会得到 11。正确处理要识别这是同一次贡献的重发，最终仍应为 8。

**适合下沉的工作**　简单聚合能减少下游数据量，复杂分支和庞大状态则很难装进交换机流水线。论文的通用性来自抽象和回退机制，并不意味着网内可执行任意程序。

</details>

<details>
<summary>自测 · 为什么普通可靠传输仍不足以说明网内求和正确？</summary>

包最终到达和中间设备恰好计入一次是两个问题。重传可能让有状态的中间操作重复执行。

</details>

对照练习　[补116](#09-s116) · [补119](#09-s119) · [补122](#09-s122) · [补123](#09-s123) · [补413](#09-s413) · [补414](#09-s414) · [补415](#09-s415)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="09-q01"></a>

**1. NetRPC 的关键目标是什么？**

- A. 让网络只转发不处理
- B. 让每台服务器共享同一个地址空间
- C. 降低应用使用网内计算的开发门槛
- D. 把整套应用搬到交换机

<details>
<summary>查看答案与依据 · 09-q01</summary>

### 09-q01　**答案 C**

交换机承担可表达的有限操作，主机保留应用逻辑。共享内存是另一类方案。

[原文第 2–4 页](../markdown/09-NetRPC.md#p2) · [回看原理](#09-k01) · [重答本题](#09-q01)

</details>

<a id="09-q02"></a>

**2. 哪项最接近 NetFilter 的职责？**

- A. 描述对指定数据元素执行的网内操作
- B. 直接管理服务器线程调度
- C. 为每台交换机手写底层报文布局
- D. 为主机分配共享内存

<details>
<summary>查看答案与依据 · 09-q02</summary>

### 09-q02　**答案 A**

应用用受限原语描述计算，底层报文组织和设备细节由系统处理。

[原文第 5–6 页](../markdown/09-NetRPC.md#p5) · [回看原理](#09-k02) · [重答本题](#09-q02)

</details>

<a id="09-q03"></a>

**3. 第一次加法已执行，确认丢失后重传的关键风险是什么？**

- A. 交换机自动撤销上次加法
- B. 交换机对同一贡献累加两次
- C. 接收端必定跳过第一次更新
- D. 确认丢失意味着请求没有到达

<details>
<summary>查看答案与依据 · 09-q03</summary>

### 09-q03　**答案 B**

加法本身不满足重复执行结果不变的要求，需要对状态更新去重。

[原文第 7–8 页](../markdown/09-NetRPC.md#p7) · [回看原理](#09-k03) · [重答本题](#09-q03)

</details>

<a id="09-q04"></a>

**4. 交换机怀疑加法溢出，哪项符合论文的处理方式？**

- A. 丢弃对应输入
- B. 回退给服务器代理计算
- C. 持续重试相同的有限位宽加法
- D. 截断数值并作为最终答案

<details>
<summary>查看答案与依据 · 09-q04</summary>

### 09-q04　**答案 B**

重复同一硬件操作无法扩大数字范围。回退让应用仍可获得正确结果。

[原文第 8–9 页](../markdown/09-NetRPC.md#p8) · [回看原理](#09-k04) · [重答本题](#09-q04)

</details>

<a id="09-q05"></a>

**5. 哪项原语与根据计数决定转发直接相关？**

- A. CntFwd
- B. 普通地址解析
- C. Map.clear
- D. Map.get

<details>
<summary>查看答案与依据 · 09-q05</summary>

### 09-q05　**答案 A**

读取、清空映射和按计数控制转发是不同操作。论文表 1 把原语和应用类型放在一起比较。

[原文第 5–6 页，表 1、2](../markdown/09-NetRPC.md#p5) · [回看原理](#09-k05) · [重答本题](#09-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么让网络参与一部分计算？　[回看原理](#09-k01)

<a id="09-s113"></a>

**补113　NetRPC 希望简化哪类开发？**

- A. 文件压缩
- B. 网内计算
- C. 数据库备份
- D. 模型量化

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We propose a general <strong>INC-enabled RPC</strong> system, NetRPC. NetRPC provides a set of familiar and lightweight interfaces for software developers to describe an INC application using a traditional RPC programming model.</p>

[原文第 2 页](../markdown/09-NetRPC.md#p2) · [回看原理](#09-k01) · [返回本题](#09-s113)

</details>

<a id="09-s114"></a>

**补114　为开发者保留了哪种编程模型？**

- A. 共享寄存器汇编
- B. 磁盘块接口
- C. 传统 RPC
- D. 手写交换机流水线

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">NetRPC provides a set of familiar and lightweight interfaces for software developers to describe an INC application using a <strong>traditional RPC programming</strong> model.</p>

[原文第 2 页](../markdown/09-NetRPC.md#p2) · [回看原理](#09-k01) · [返回本题](#09-s114)

</details>

<a id="09-s115"></a>

**补115　硬件基础中谁能在线速执行有状态包处理？**

- A. GPU 纹理单元
- B. 数据库主节点
- C. 磁盘控制器
- D. 可编程交换机

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">1 Introduction The recent programmable switches like Barefoot Tofino [16] and Cisco Silicon One [5] can execute user-specified <strong>stateful packet processing</strong> at line rate.</p>

[原文第 2 页](../markdown/09-NetRPC.md#p2) · [回看原理](#09-k01) · [返回本题](#09-s115)

</details>

<a id="09-s124"></a>

**补124　SyncAtgr 面向何种工作？**

- A. 选主投票
- B. 分布式训练同步聚合
- C. 日志清理
- D. 键值缓存

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">The first two types handle large data sets with optimizing bandwidth as the main goal: (1) synchronous aggregation (<strong>SyncAtgr</strong>) for distributed machine learning (ML) training; (2) asynchronous aggregation (AsyncAtgr) for general MapReduce-type applications.</p>

[原文第 4 页](../markdown/09-NetRPC.md#p4) · [回看原理](#09-k01) · [返回本题](#09-s124)

</details>

<a id="09-s126"></a>

**补126　相对专用方案，手写代码量可降到什么水平？**

- A. 约 5% 或更低
- B. 约 75%
- C. 基本相同
- D. 约 40%

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Results show that using only about 5% or even fewer <strong>human-written lines</strong> of code, NetRPC can achieve performance similar to the state-of-the-art INC solutions.</p>

[原文第 2 页](../markdown/09-NetRPC.md#p2) · [回看原理](#09-k01) · [返回本题](#09-s126)

</details>

<a id="09-s415"></a>

**补415　希望频繁查询的键在网络内得到响应，适合哪项应用？**

- A. Voting
- B. SyncAtgr
- C. KeyValue
- D. AsyncAtgr

<details>
<summary>核对答案与原文</summary>

**答案 C**　缓存命中时可减少到服务器的请求。

<p lang="en">The other two types only use small data, with the main goal to optimize latency by avoiding sending packets to the server: (3) <strong>key-value cache (KeyValue)</strong> that require frequent queries and responses; and (4) Voting (Agreement) that involve counting votes from different clients until reaching a threshold.</p>

[原文第 4 页](../markdown/09-NetRPC.md#p4) · [回看原理](#09-k01) · [返回本题](#09-s415)

</details>

<a id="09-s416"></a>

**补416　适合一般 MapReduce 类应用的异步聚合示例叫什么？**

- A. KeyValue
- B. Agreement
- C. AsyncAtgr
- D. SyncAtgr

<details>
<summary>核对答案与原文</summary>

**答案 C**　原文将一般 MapReduce 类应用与异步聚合对应。

<p lang="en">The first two types handle large data sets with optimizing bandwidth as the main goal: (1) synchronous aggregation (SyncAtgr) for distributed machine learning (ML) training; (2) <strong>asynchronous aggregation</strong> (AsyncAtgr) for general MapReduce-type applications.</p>

[原文第 4 页](../markdown/09-NetRPC.md#p4) · [回看原理](#09-k01) · [返回本题](#09-s416)

</details>

<a id="09-s424"></a>

**补424　若专用实现要手写 2000 行代码，按 5% 估算需多少行？**

- A. 400
- B. 1000
- C. 100
- D. 10

<details>
<summary>核对答案与原文</summary>

**答案 C**　2000×0.05＝100，只用于说明论文报告的代码量比例。

<p lang="en">Results show that using only about 5% or even fewer <strong>human-written lines</strong> of code, NetRPC can achieve performance similar to the state-of-the-art INC solutions.</p>

[原文第 2 页](../markdown/09-NetRPC.md#p2) · [回看原理](#09-k01) · [返回本题](#09-s424)

</details>

### 2. 用户需要描述什么？　[回看原理](#09-k02)

<a id="09-s116"></a>

**补116　RPC 的两个主要扩展是什么？**

- A. WAL 与快照
- B. 锁表与索引
- C. 线程与协程
- D. IEDT 与 NetFilter

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It is built on gRPC with <strong>two extensions</strong>: INC-enabled data types (IEDTs) and a NetFilter. IEDTs include basic types like integers and floating points, and collections like arrays and maps.</p>

[原文第 3 页](../markdown/09-NetRPC.md#p3) · [回看原理](#09-k02) · [返回本题](#09-s116)

</details>

<a id="09-s117"></a>

**补117　NetFilter 以什么格式描述？**

- A. XML
- B. JSON
- C. 二进制汇编
- D. SQL

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">The <strong>NetFilter is</strong> a JSON configuration file. It contains a AppName that uniquely identifies an application, a Precision field that specifies the floating-point precision (number of digits after the decimal point).</p>

[原文第 6 页](../markdown/09-NetRPC.md#p6) · [回看原理](#09-k02) · [返回本题](#09-s117)

</details>

<a id="09-s118"></a>

**补118　NetFilter 用哪个字段唯一标识应用？**

- A. precision
- B. offset
- C. seq
- D. AppName

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It contains a AppName that <strong>uniquely identifies</strong> an application, a Precision field that specifies the floating-point precision (number of digits after the decimal point).</p>

[原文第 6 页](../markdown/09-NetRPC.md#p6) · [回看原理](#09-k02) · [返回本题](#09-s118)

</details>

<a id="09-s119"></a>

**补119　可靠网内计算原语有几种？**

- A. 16
- B. 2
- C. 8
- D. 5

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">In addition, users provide a NetFilter to specify the computation with INC, in terms of <strong>five reliable</strong> INC primitives (RIPs). RIPs implement high-level operations on IEDTs such as arithmetics, reading/writing a map/array of arbitrary size, and synchronization primitives.</p>

[原文第 3 页](../markdown/09-NetRPC.md#p3) · [回看原理](#09-k02) · [返回本题](#09-s119)

</details>

<a id="09-s120"></a>

**补120　键先映射到哪种统一逻辑地址？**

- A. 128 位
- B. 64 位
- C. 8 位
- D. 32 位

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">1) Using a fallback mechanism, the end-host agents can take over all cases that the INC switches fail to handle; 2) Using an INC-compatible transport protocol, we can correctly handle packet retransmission and congestion control, maintaining both correctness and throughput; 3) Adapting a novel memory management scheme, we map from keys to unified <strong>32-bit logical</strong> addresses that further map to switch physical addresses, allowing us to optimize the switch memory management much like normal caches; 4) By providing only a limited interface NetFilter, we abstract all obscure hardware limitations into a single high-level limitation (i.e., the primitives NetFilter supports).</p>

[原文第 3 页](../markdown/09-NetRPC.md#p3) · [回看原理](#09-k02) · [返回本题](#09-s120)

</details>

<a id="09-s121"></a>

**补121　统一逻辑地址再映射到哪里？**

- A. GPU 虚拟页
- B. 交换机物理地址
- C. 磁盘扇区
- D. 客户端栈地址

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">ission and congestion control, maintaining both correctness and throughput; 3) Adapting a novel memory management scheme, we map from keys to unified 32-bit logical addresses that further map to <strong>switch physical addresses</strong>, allowing us to optimize the switch memory management much like normal caches; 4) By providing only a limited interface NetFilter, we abstract all obscure hardware limitations into a single high-level limitation (i.e., the primitives NetFilter supports).</p>

[原文第 3 页](../markdown/09-NetRPC.md#p3) · [回看原理](#09-k02) · [返回本题](#09-s121)

</details>

<a id="09-s422"></a>

**补422　统一逻辑地址宽度若为 32 位，有多少种比特组合？**

- A. 64
- B. 2 的 32 次方
- C. 2 的 16 次方
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 B**　每位两种可能；逻辑空间大小不等于实际交换机内存。

<p lang="en">1) Using a fallback mechanism, the end-host agents can take over all cases that the INC switches fail to handle; 2) Using an INC-compatible transport protocol, we can correctly handle packet retransmission and congestion control, maintaining both correctness and throughput; 3) Adapting a novel memory management scheme, we map from keys to unified <strong>32-bit logical</strong> addresses that further map to switch physical addresses, allowing us to optimize the switch memory management much like normal caches; 4) By providing only a limited interface NetFilter, we abstract all obscure hardware limitations into a single high-level limitation (i.e., the primitives NetFilter supports).</p>

[原文第 3 页](../markdown/09-NetRPC.md#p3) · [回看原理](#09-k02) · [返回本题](#09-s422)

</details>

<a id="09-s423"></a>

**补423　在网内操作映射表或数组时，哪一层封装常用操作？**

- A. 模型分词器
- B. 主机磁盘驱动
- C. 客户端域名系统
- D. 可靠网内原语

<details>
<summary>核对答案与原文</summary>

**答案 D**　原语为数据类型提供算术、读写等操作。

<p lang="en"><strong>RIPs implement</strong> high-level operations on IEDTs such as arithmetics, reading/writing a map/array of arbitrary size, and synchronization primitives.</p>

[原文第 3 页](../markdown/09-NetRPC.md#p3) · [回看原理](#09-k02) · [返回本题](#09-s423)

</details>

<a id="09-s425"></a>

**补425　多个应用共用数据平面，需要区分所属应用，应检查哪一项？**

- A. 浮点小数位数
- B. 端口带宽
- C. 包内容长度
- D. 应用名称字段

<details>
<summary>核对答案与原文</summary>

**答案 D**　AppName 标识应用，数值精度不承担身份区分。

<p lang="en">It contains a AppName that <strong>uniquely identifies</strong> an application, a Precision field that specifies the floating-point precision (number of digits after the decimal point).</p>

[原文第 6 页](../markdown/09-NetRPC.md#p6) · [回看原理](#09-k02) · [返回本题](#09-s425)

</details>

### 3. 可靠送达为什么还不够？　[回看原理](#09-k03)

<a id="09-s125"></a>

**补125　数据包中与序列号一起携带什么标记？**

- A. 翻转位
- B. 脏页位
- C. 权限位
- D. 事务锁位

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Every packet contains a sequence number (seq), and <strong>a flip bit</strong> that is set to 204 20th USENIX Symposium on Networked Systems Design and Implementation USENIX Association</p>

[原文第 7 页](../markdown/09-NetRPC.md#p7) · [回看原理](#09-k03) · [返回本题](#09-s125)

</details>

<a id="09-s419"></a>

**补419　窗口 0 的翻转位均为 0，交换机位图初始设为什么？**

- A. 全 0
- B. 随机值
- C. 全 1
- D. 序列号

<details>
<summary>核对答案与原文</summary>

**答案 C**　初始相反的位值可识别本轮第一次到达的包。

<p lang="en">For sending window 0, all <strong>flip bits in packets</strong> are 0s, and the switch bitmap is all 1s. Since each packet only sets the bitmap to 0 once, at the end of window 0, all bits become 0.</p>

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](#09-k03) · [返回本题](#09-s419)

</details>

<a id="09-s420"></a>

**补420　按论文证明，窗口 0 所有包各处理一次后，位图变成什么？**

- A. 全 1
- B. 维持随机状态
- C. 包长之和
- D. 全 0

<details>
<summary>核对答案与原文</summary>

**答案 D**　每个位置只按这一窗口的翻转位设置一次。

<p lang="en">Since each packet only sets the bitmap to 0 once, at the end of window 0, <strong>all bits become 0</strong>. Then assuming the two properties hold for window t -1, we show that they still hold for window t.</p>

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](#09-k03) · [返回本题](#09-s420)

</details>

<a id="09-s421"></a>

**补421　客户端何时可以发送下一窗口相同位置的包？**

- A. 应用终止后
- B. 不等任何反馈
- C. 前一窗口对应包被确认后
- D. 所有交换机重启后

<details>
<summary>核对答案与原文</summary>

**答案 C**　等待对应确认可避免同一位置过早复用。

<p lang="en">Recall that the client agent sends out the i-th packet in window t (denoted as P) <strong>only after the i-th packet</strong> in window t -1 (denoted as P′) is ACKed.</p>

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](#09-k03) · [返回本题](#09-s421)

</details>

<a id="09-s426"></a>

**补426　两台机器各贡献 3 和 5，贡献 3 的包被重传，正确的去重求和应为多少？**

- A. 11
- B. 13
- C. 8
- D. 6

<details>
<summary>核对答案与原文</summary>

**答案 C**　同一贡献只生效一次，否则额外累加会破坏结果。

<p lang="en">Since <strong>each packet only sets</strong> the bitmap to 0 once, at the end of window 0, all bits become 0. Then assuming the two properties hold for window t -1, we show that they still hold for window t.</p>

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](#09-k03) · [返回本题](#09-s426)

</details>

### 4. 硬件计算能力不足时怎么办？　[回看原理](#09-k04)

<a id="09-s122"></a>

**补122　浮点值转换中的缩放因子由哪个字段指定？**

- A. AppName
- B. precision
- C. seq
- D. window

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">NetRPC quantizes an FP value in the client agent by multiplying it with a <strong>scaling factor</strong> (the precision field in NetFilter) and maps the value back to FP before handing it to the RPCLayer.</p>

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](#09-k04) · [返回本题](#09-s122)

</details>

<a id="09-s123"></a>

**补123　哪种情况会触发计算回退？**

- A. 命中缓存
- B. 连接成功
- C. 客户端正常退出
- D. 算术溢出

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">NetRPC supports two kinds of fallbacks: 1) <strong>arithmetic overflows</strong> that may happen in floatingpoint computation and accumulations (Section 5.2.1); and 2) insufficient memory on the switch (Section 5.2.2).</p>

[原文第 4 页](../markdown/09-NetRPC.md#p4) · [回看原理](#09-k04) · [返回本题](#09-s123)

</details>

<a id="09-s413"></a>

**补413　除了计算溢出，还有哪种情况需要回退？**

- A. 命中本地缓存
- B. 收到合法确认
- C. 交换机内存不足
- D. 网络空闲

<details>
<summary>核对答案与原文</summary>

**答案 C**　交换机能保存的状态有限，资源不足时须交由端系统处理。

<p lang="en">NetRPC supports two kinds of fallbacks: 1) arithmetic overflows that may happen in floatingpoint computation and accumulations (Section 5.2.1); and 2) <strong>insufficient memory on the switch</strong> (Section 5.2.2).</p>

[原文第 4 页](../markdown/09-NetRPC.md#p4) · [回看原理](#09-k04) · [返回本题](#09-s413)

</details>

<a id="09-s417"></a>

**补417　希望控制浮点近似保留几位小数，应改哪个配置？**

- A. Precision
- B. seq
- C. AppName
- D. ACK

<details>
<summary>核对答案与原文</summary>

**答案 A**　精度字段决定表示小数时使用的缩放尺度。

<p lang="en">It contains a AppName that uniquely identifies an application, a <strong>Precision field that specifies</strong> the floating-point precision (number of digits after the decimal point).</p>

[原文第 6 页](../markdown/09-NetRPC.md#p6) · [回看原理](#09-k04) · [返回本题](#09-s417)

</details>

<a id="09-s418"></a>

**补418　按比例因子 100 对 1.23 放大后传入整数运算，结果是多少？**

- A. 123
- B. 0.0123
- C. 1
- D. 12.3

<details>
<summary>核对答案与原文</summary>

**答案 A**　先乘以缩放因子，在返回浮点表示时做相反的变换。

<p lang="en">NetRPC quantizes an FP value in the client agent by multiplying it with a <strong>scaling factor</strong> (the precision field in NetFilter) and maps the value back to FP before handing it to the RPCLayer.</p>

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](#09-k04) · [返回本题](#09-s418)

</details>

### 5. 计算之后怎样控制转发？　[回看原理](#09-k05)

<a id="09-s414"></a>

**补414　多个客户端的投票要累计到某个阈值，属于哪类示例？**

- A. AsyncAtgr
- B. Agreement
- C. KeyValue
- D. SyncAtgr

<details>
<summary>核对答案与原文</summary>

**答案 B**　投票示例关心来自不同客户端的票数是否足够。

<p lang="en">The other two types only use small data, with the main goal to optimize latency by avoiding sending packets to the server: (3) key-value cache (KeyValue) that require frequent queries and responses; and (4) <strong>Voting (Agreement)</strong> that involve counting votes from different clients until reaching a threshold.</p>

[原文第 4 页](../markdown/09-NetRPC.md#p4) · [回看原理](#09-k05) · [返回本题](#09-s414)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
