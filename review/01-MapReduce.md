# 01　MapReduce：大规模集群上的数据处理

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/01-MapReduce.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/01-MapReduce.md)

[MapReduce: Simplified Data Processing on Large Clusters](../essays/%E6%96%87%E7%8C%AE1%20OSDI_MapReduce_Simplified_Data_Processing_on_Large_Clusters.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**程序员写 Map 和 Reduce，运行时负责分区、调度、传输与故障恢复。** Map 产生中间键值对，Shuffle 把同键的值送到同一个 Reduce 任务。Combiner 可以在本地先合并一部分结果。区分三种优化：就近计算减少输入传输，备份任务缓解拖尾，失效重算恢复丢失的中间结果。

## 第二层　原理讲解

<a id="01-k01"></a>

### 1. 怎样把词频统计拆给很多机器？

假设两份文件分别写着“猫 猫”和“猫 狗”。Map 每看到一个词就发出一对（词，1）。按词分组以后，猫对应三个 1，狗对应一个 1，Reduce 对各组求和得到 3 和 1。

程序员描述单条输入怎样变换、同键的值怎样归并，机器数和文件放在哪里由运行时处理。一个 Map 可以发出零个或多个中间结果，一个 Reduce 任务也能处理多个键。〔第 1–2 页〕

<a id="01-k02"></a>

### 2. 中间结果如何找到彼此？

输入切成 M 份，输出划成 R 个分区。每个 Map 将中间数据按分区写到本地，Master 告知 Reduce 工作进程去哪里取。每个 Reduce 任务从多个 Map 拉取自己的那一份，按键排序，再逐组归并。

默认可用键的哈希值对 R 取模。不同键可以落在同一分区，同一键却必须始终归到同一分区。分区内有序也不保证拼接所有输出后全局有序。〔第 3–4、6 页〕

**同学补充 · 例解**　热门键能靠增加分区解决吗？如果九成记录都用同一个词作键，扩大 R 仍会把这九成记录送到同一个分区。计数时可用 Combiner 先把每台机器的重复记录合成局部计数，减少传输量。〔第 4、6 页〕

<a id="01-k03"></a>

### 3. 为什么已完成的 Map 还可能重做？

设一台工作机失联，它已经完成的 Map 文件保存在本地，尚未取数的下游无法读取。Master 会重新调度相应的 Map，通知需要数据的 Reduce 到新位置读取。

已经成功写进全局文件系统的 Reduce 输出在工作机失联后仍可访问。判断是否重算时，先找结果保存在哪里，再看任务是否完成。这个推理针对普通工作机失效。〔第 4–5 页〕

<a id="01-k04"></a>

### 4. 哪两种做法能少传数据？

输入已有多个副本时，调度器优先让 Map 在持有输入副本的机器上运行，退一步选择附近的机器，这叫数据局部性。它节省的是读入数据的网络开销。

Combiner 则在 Map 端提前汇总重复键，缩小发往 Reduce 的中间数据量。求和可以分批做；直接对各批平均数再取平均可能错误，因为各批大小不同，应保留总和与数量。〔第 5–6 页〕

<a id="01-k05"></a>

### 5. 只剩一台慢机器，为什么还要再开一个任务？

作业接近尾声时，大部分机器空闲，少数进展很慢的任务决定整个作业何时结束。这类拖尾任务称为 straggler。系统会为仍在执行的任务启动备份副本，任一副本先完成即可采用它的结果。

这里付出少量额外计算，换取缩短尾部等待的机会。即使原机器健康，只是受到资源争用，也可能受益。〔第 6、10 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。程序员定义 Map 和 Reduce，运行时负责切分、调度和恢复。沿中间键追踪数据，区分本地写入、跨机拉取和最终落盘。 [原文第 4 页](../markdown/01-MapReduce.md#p4) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 把一次统计任务拆开来看</summary>

读入两份文件 → 按店名生成键值对 → 同店记录跨机汇合 → 每家店输出一个总额

**先看最小的一条数据**　想象手里有一亿条购物记录，每行只记店名、商品和金额。你想知道每家店卖了多少钱。单机做法是拿一张表，读到“甲店，铅笔，6 元”就给甲店加 6。这里的“键”是用来找一格的位置，也就是甲店；“值”是放进这一格的信息，也就是金额。换个问题，统计每种商品的销售额，键就换成商品名。键由你要汇总的对象决定。

**为什么多台机器需要交换数据**　把文件平均分给两台电脑，第一台看到甲店 6 元和乙店 5 元，第二台看到甲店 4 元和乙店 7 元。每台各自算完，只知道局部总额。要得到全局答案，必须有人同时拿到甲店的 6 和 4。机器的内存彼此独立，这两笔钱不会自己出现在一起。把同一店的记录送到同一个负责人，就是 Shuffle 要解决的问题。

**谁写程序，谁跑程序**　你写两个函数。Map 读一条原始记录，决定保留什么、按谁分组；Reduce 收到一个键及一组值，决定如何合并。运行时负责把这两个函数复制到多台机器上反复执行。一个 worker 是领任务的进程，一项 task 是分给它的一份工作。同一进程可以先后完成很多任务，任务数不等于机器数。

**分区和排序分别解决什么**　假设有两个收款员。先按店名算一个稳定编号，偶数交给 0 号，奇数交给 1 号，这一步决定谁负责。甲店和丙店可能都归 0 号，所以 0 号还要把收到的记录按店名排序。排序后，所有甲店记录连在一起，读完甲店就能输出并释放空间。分区负责把同键送到一起，排序负责从一堆记录中逐组取出。

**追踪一次意外**　第一台电脑完成了 Map，结果还留在自己的磁盘里，正要被拉取时突然断电。主节点知道结果曾在哪里，却没有保存一份完整副本。好在原始文件还有其他副本，换人重复做这一小段就能重建结果。因此任务函数最好只根据输入产生结果。若函数每次执行都给客户发短信，重试可能真的发出两条短信。

**怎样判断是否能提前合并**　两组数据分别是 [10] 和 [0,0,0]。平均各组均值会得到 5，实际四个数的均值是 2.5。改成传递〈10,1〉和〈0,3〉，再把两个字段分别求和就正确了。检查 Combiner 的办法是问自己，局部合并一次、多次、甚至完全不合并，最终结果能否保持相同。

</details>

<details>
<summary>概念与易混点 · 怎样把海量文件交给一群随时可能宕机的机器处理？</summary>

统计几千台机器上的词频时，最麻烦的是拆分文件、把相同单词送到一起，以及在机器故障后找回丢失的部分。MapReduce 把这些职责交给运行时，让程序员只定义怎样提取记录、怎样合并记录。

**Map**　把输入键值对变成零个或多个中间键值对。输入键可以是文件偏移，中间键则可以是单词。

**Shuffle**　按中间键重分布数据，使同一键的全部值到达同一个 Reduce 分区。数据可能穿过网络。

**Reduce**　一次处理一个中间键及其对应的一组值。即使一组数据很大，也能通过迭代器逐项读取。

**拆分与调度**　主节点记录任务状态，尽量把 Map 交给持有输入副本的机器，减少远程读取。

**落盘与拉取**　Map 在内存里暂存结果，按 hash(key) mod R 划为 R 个区域，写到本机磁盘。主节点转告位置，Reduce 从多个 Map 节点拉取自己的区域。

**排序与归并**　Reduce 按中间键排序，让同键记录相邻，再调用用户函数。每个 Reduce 任务写出一个结果文件。分区内有序不代表文件拼起来全局有序。

**词频统计**　两份输入分别为“猫 猫 狗”和“猫 鸟”。第一台机器可先用 Combiner 把两个〈猫，1〉合为〈猫，2〉。负责“猫”的 Reduce 得到 [2,1]，求和得到 3。若要求平均值，局部结果应传递总和与数量，直接平均各组均值会让大小不同的组权重相同。

**故障与拖尾**　机器故障时，已完成的 Map 也可能重跑，因为中间结果在本地。已写入全局文件系统的 Reduce 结果通常仍在。任务只是特别慢时，可启动备份执行，采用先完成的一份。

</details>

<details>
<summary>自测 · 把 Reduce 数量翻倍，一个极热门的键就能均摊到两台机器吗？</summary>

不能。普通分区函数仍把相同键交给同一个分区。可以先做局部合并，减少传输量。

</details>

对照练习　[补007](#01-s007) · [补008](#01-s008) · [补009](#01-s009) · [补012](#01-s012) · [补301](#01-s301) · [补302](#01-s302) · [补303](#01-s303)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="01-q01"></a>

**1. 词频统计中，调用一次用户的 Reduce 函数通常收到什么？**

- A. 同一个词对应的单个原始偏移量
- B. 全局按频率排好的所有词
- C. 同一输入切片中所有词的列表
- D. 一个词和该词的一组计数

<details>
<summary>查看答案与依据 · 01-q01</summary>

### 01-q01　**答案 D**

Reduce 的输入按中间键分组。原始切片是 Map 的输入。同一切片中的不同词可能进入不同组。

[原文第 1–2 页](../markdown/01-MapReduce.md#p1) · [回看原理](#01-k01) · [重答本题](#01-q01)

</details>

<a id="01-q02"></a>

**2. 同一个词出现在不同输入切片中，哪一步保证它们被同一任务汇总？**

- A. 选择相同的输入机器
- B. 让所有 Map 同时完成
- C. 一致地按中间键分区
- D. 按输入文件名排序

<details>
<summary>查看答案与依据 · 01-q02</summary>

### 01-q02　**答案 C**

键决定分区，输入位置只影响从哪台机器读取。排序负责在分区内把同键记录聚在一起。

[原文第 3–4、6 页](../markdown/01-MapReduce.md#p3) · [回看原理](#01-k02) · [重答本题](#01-q02)

</details>

<a id="01-q03"></a>

**3. 机器失联后重做已完成 Map 的直接原因是什么？**

- A. 原始输入在计算后被自动删除
- B. 接管的节点必须重新选择分区函数
- C. 所有 Reduce 都必须回滚
- D. 中间结果随本地磁盘变得不可访问

<details>
<summary>查看答案与依据 · 01-q03</summary>

### 01-q03　**答案 D**

依赖丢失的是本地中间文件。已持久化的最终输出并不因此失效。

[原文第 4–5 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k03) · [重答本题](#01-q03)

</details>

<a id="01-q04"></a>

**4. 本地有大量重复词，怎样直接减少 Shuffle 的数据量？**

- A. 先按词在 Map 端求局部和
- B. 让任务最后一起启动
- C. 增大最终输出的副本数
- D. 给输入多放一个副本

<details>
<summary>查看答案与依据 · 01-q04</summary>

### 01-q04　**答案 A**

局部和能把多个重复项缩成一项。输入副本改善读入位置，无法直接缩小中间记录。

[原文第 5–6 页](../markdown/01-MapReduce.md#p5) · [回看原理](#01-k04) · [重答本题](#01-q04)

</details>

<a id="01-q05"></a>

**5. 工作机仍有响应，作业最后一个分区迟迟未完成，应考虑什么？**

- A. 直接采用其他分区的结果
- B. 等待所有任务结束再合并输入
- C. 将副本只用于已完成的任务
- D. 为该任务启动备份执行

<details>
<summary>查看答案与依据 · 01-q05</summary>

### 01-q05　**答案 D**

备份执行针对慢任务，不必等到机器被判死。其他分区处理的是不同键，不能替代这个分区的计算。

[原文第 6、10 页](../markdown/01-MapReduce.md#p6) · [回看原理](#01-k05) · [重答本题](#01-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 怎样把词频统计拆给很多机器？　[回看原理](#01-k01)

<a id="01-s001"></a>

**补001　Map 函数对一个输入键值对产生什么？**

- A. 一棵索引树
- B. 单个全局计数
- C. 一组中间键值对
- D. 分区路由表

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Users specify a map function that processes a key/value pair to generate a set of <strong>intermediate key/value pairs</strong>, and a reduce function that merges all intermediate values associated with the same intermediate key.</p>

[原文第 1 页](../markdown/01-MapReduce.md#p1) · [回看原理](#01-k01) · [返回本题](#01-s001)

</details>

<a id="01-s002"></a>

**补002　Reduce 接收的值如何分组？**

- A. 输入偏移相同
- B. 记录长度相同
- C. 中间键相同
- D. 来自同一机器

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Users specify a map function that processes a key/value pair to generate a set of intermediate key/value pairs, and a reduce function that merges all intermediate values associated with the <strong>same intermediate key</strong>.</p>

[原文第 1 页](../markdown/01-MapReduce.md#p1) · [回看原理](#01-k01) · [返回本题](#01-s002)

</details>

<a id="01-s003"></a>

**补003　谁为闲置 worker 分配任务？**

- A. 用户的 Reduce 函数
- B. 上游 worker
- C. 文件副本节点
- D. master

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The master picks <strong>idle workers</strong> and assigns each one a map task or a reduce task. 3.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k01) · [返回本题](#01-s003)

</details>

<a id="01-s307"></a>

**补307　同一个词出现在三台机器的输入中，如何让它们参与同一次归约？**

- A. 每行生成随机键
- B. 按机器编号分组
- C. 按文件名分组
- D. 都以该词为中间键

<details>
<summary>核对答案与原文</summary>

**答案 D**　分组依据是中间键，机器位置不会把同一个键拆开。

<p lang="en">Users specify a map function that processes a key/value pair to generate a set of intermediate key/value pairs, and a reduce function that merges all intermediate values associated with the <strong>same intermediate key</strong>.</p>

[原文第 1 页](../markdown/01-MapReduce.md#p1) · [回看原理](#01-k01) · [返回本题](#01-s307)

</details>

### 2. 中间结果如何找到彼此？　[回看原理](#01-k02)

<a id="01-s004"></a>

**补004　Map 输出在被拉取前写到哪里？**

- A. 最终输出文件
- B. 执行节点本地磁盘
- C. 主节点内存
- D. 共享数据库

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Periodically, the <strong>buffered pairs are written</strong> to local disk, partitioned into R regions by the partitioning function. The locations of these buffered pairs on the local disk are passed back to the master, who is responsible for forwarding these locations to the reduce workers.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s004)

</details>

<a id="01-s005"></a>

**补005　Reduce worker 如何读取其他机器的中间数据？**

- A. 共享地址空间
- B. 远程过程调用
- C. 只读本机文件
- D. 向主节点索取全部数据

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">When a reduce worker is notified by the master about these locations, it uses <strong>remote procedure calls</strong> to read the buffered data from the local disks of the map workers.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s005)

</details>

<a id="01-s006"></a>

**补006　Reduce 端按什么排序以聚集相关记录？**

- A. 输入文件名
- B. 任务耗时
- C. 中间键
- D. worker 地址

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">When a reduce worker has read all intermediate data, it <strong>sorts it by the intermediate keys</strong> so that all occurrences of the same key are grouped together.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s006)

</details>

<a id="01-s007"></a>

**补007　默认分区函数如何选择 R 个分区之一？**

- A. hash(key) mod R
- B. 按输入行号取余
- C. 按机器负载随机
- D. 按值轮询

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Reduce invocations are distributed by partitioning the intermediate key space into R pieces using a partitioning function (e.g., <strong>hash(key)</strong> mod R).</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s007)

</details>

<a id="01-s013"></a>

**补013　使用默认排序规则时，同一个 Reduce 分区处理的中间键按什么顺序排列？**

- A. 输入顺序
- B. 按键频次降序
- C. 递增顺序
- D. 随机顺序

<details>
<summary>核对答案与原文</summary>

**答案 C**　同一分区内按中间键递增处理。默认哈希分区只保证同键归到一起，按分区号拼接文件未必全局有序。

<p lang="en">4.2 Ordering Guarantees We guarantee that within a given partition, the intermediate key/value pairs are processed in <strong>increasing key</strong> order.</p>

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](#01-k02) · [返回本题](#01-s013)

</details>

<a id="01-s014"></a>

**补014　正常完成时最终输出文件数由什么决定？**

- A. Map 任务数 M
- B. 键的种类数
- C. worker 数
- D. Reduce 任务数 R

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">After successful completion, the output of the mapreduce execution is available in the <strong>R output files</strong> (one per reduce task, with file names as specified by the user).</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s014)

</details>

<a id="01-s305"></a>

**补305　若中间键哈希值为 23，R 为 5，默认落在哪个分区？**

- A. 4
- B. 5
- C. 3
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 C**　23 除以 5 余 3，分区从 0 编号。

<p lang="en">Reduce invocations are distributed by partitioning the intermediate key space into R pieces using a partitioning function (e.g., <strong>hash(key)</strong> mod R).</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s305)

</details>

<a id="01-s306"></a>

**补306　20 个 Map、4 个 Reduce，正常完成后有多少个最终结果文件？**

- A. 4
- B. 24
- C. 20
- D. 80

<details>
<summary>核对答案与原文</summary>

**答案 A**　每个 Reduce 产生一份结果，Map 的中间文件不计入。

<p lang="en">After successful completion, the output of the mapreduce execution is available in the <strong>R output files</strong> (one per reduce task, with file names as specified by the user).</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s306)

</details>

<a id="01-s311"></a>

**补311　默认哈希分区下，各分区内键递增，直接按分区号拼接会怎样？**

- A. 未必全局有序
- B. 必然全局递减
- C. 所有键变成相同值
- D. 必然全局递增

<details>
<summary>核对答案与原文</summary>

**答案 A**　哈希桶编号不代表键的大小，分区内顺序只约束单个分区。

<p lang="en">4.2 Ordering Guarantees We guarantee that within a given partition, the intermediate key/value pairs are processed in <strong>increasing key</strong> order.</p>

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](#01-k02) · [返回本题](#01-s311)

</details>

<a id="01-s314"></a>

**补314　一个热门键占全部记录九成，只增加 R 能否自动均分该键？**

- A. 不能，同键仍同分区
- B. 能，自动按值切开
- C. 能，按机器轮转
- D. 能，默认随机分发

<details>
<summary>核对答案与原文</summary>

**答案 A**　键的哈希固定，同一键仍由一个分区负责，局部聚合可能更有效。

<p lang="en">Reduce invocations are distributed by partitioning the intermediate key space into R pieces using a partitioning function (e.g., <strong>hash(key)</strong> mod R).</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k02) · [返回本题](#01-s314)

</details>

### 3. 为什么已完成的 Map 还可能重做？　[回看原理](#01-k03)

<a id="01-s009"></a>

**补009　已完成的 Map 任务为何会因 worker 宕机重做？**

- A. 全局时钟失效
- B. 输入文件被覆盖
- C. 主节点丢失代码
- D. 本地输出不可访问

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Completed map tasks are re-executed on a failure because their output is stored on the local disk(s) of the failed machine and is therefore <strong>inaccessible</strong>.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k03) · [返回本题](#01-s009)

</details>

<a id="01-s010"></a>

**补010　已完成的 Reduce 任务通常为何无需重做？**

- A. 结果在全局文件系统
- B. 所有节点持有结果
- C. 状态保存在网卡
- D. 主节点记录每条结果

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Completed reduce tasks do not need to be re-executed since their output is stored in a <strong>global file system</strong>.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k03) · [返回本题](#01-s010)

</details>

<a id="01-s301"></a>

**补301　一个执行节点长期不回应，主节点靠什么发现异常？**

- A. 比对输出大小
- B. 统计键频率
- C. 周期探测
- D. 等待用户报告

<details>
<summary>核对答案与原文</summary>

**答案 C**　探测超时表示该节点可能不可用，随后需要重新分配受影响的任务。

<p lang="en">Worker Failure The master <strong>pings every worker</strong> periodically. If no response is received from a worker in a certain amount of time, the master marks the worker as failed.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k03) · [返回本题](#01-s301)

</details>

<a id="01-s302"></a>

**补302　按论文当时的实现，主节点故障后发生什么？**

- A. 所有从节点继续提交
- B. 仅重跑一个分区
- C. 自动选举新主
- D. 本次计算中止

<details>
<summary>核对答案与原文</summary>

**答案 D**　文中区分了可行的检查点方案与当时的实际实现，客户端可重试作业。

<p lang="en">However, given that there is only a single master, its failure is unlikely; therefore our current implementation aborts the MapReduce computation if the <strong>master fails</strong>.</p>

[原文第 5 页](../markdown/01-MapReduce.md#p5) · [回看原理](#01-k03) · [返回本题](#01-s302)

</details>

<a id="01-s303"></a>

**补303　想让重跑与无故障顺序执行结果等价，用户函数宜满足什么条件？**

- A. 读取本机时钟作结果
- B. 相同输入产生相同输出
- C. 依赖到达先后
- D. 每次随机选择输出

<details>
<summary>核对答案与原文</summary>

**答案 B**　确定性使同一任务的多次执行在结果上可以互换。

<p lang="en">Semantics in the Presence of Failures When the user-supplied map and reduce operators are <strong>deterministic functions</strong> of their input values, our distributed implementation produces the same output as would have been produced by a non-faulting sequential execution of the entire program.</p>

[原文第 5 页](../markdown/01-MapReduce.md#p5) · [回看原理](#01-k03) · [返回本题](#01-s303)

</details>

<a id="01-s304"></a>

**补304　同一 Reduce 任务的两份执行都完成，如何避免最终文件混杂？**

- A. 原子重命名
- B. 逐行投票
- C. 拼接两个文件
- D. 同时追加到同一文件

<details>
<summary>核对答案与原文</summary>

**答案 A**　完整临时文件一次性发布，最终可见的是某一次执行的完整输出。

<p lang="en">We rely on the <strong>atomic rename</strong> operation provided by the underlying file system to guarantee that the final file system state contains just the data produced by one execution of the reduce task.</p>

[原文第 5 页](../markdown/01-MapReduce.md#p5) · [回看原理](#01-k03) · [返回本题](#01-s304)

</details>

<a id="01-s312"></a>

**补312　某条损坏记录每次都使任务崩溃，可容忍少量缺失时可用哪项扩展？**

- A. 增大分区编号
- B. 关闭所有重试
- C. 跳过坏记录
- D. 无限重启主节点

<details>
<summary>核对答案与原文</summary>

**答案 C**　跳过可疑记录可以推进任务，但不能用于要求一条不漏的统计。

<p lang="en">4.6 <strong>Skipping Bad Records</strong> Sometimes there are bugs in user code that cause the Map or Reduce functions to crash deterministically on certain records.</p>

[原文第 7 页](../markdown/01-MapReduce.md#p7) · [回看原理](#01-k03) · [返回本题](#01-s312)

</details>

<a id="01-s313"></a>

**补313　节点宕机时输入仍在全局存储，为什么 Reduce 仍可能等不到某些数据？**

- A. 输入必然已被删除
- B. 对应中间分区随节点不可达
- C. 主节点必须重新编译
- D. Reduce 不能跨机读

<details>
<summary>核对答案与原文</summary>

**答案 B**　输入和中间产物的位置不同，需重跑相应 Map 重建中间结果。

<p lang="en">Completed map tasks are re-executed on a failure because their output is stored on the local disk(s) of the failed machine and is therefore <strong>inaccessible</strong>.</p>

[原文第 4 页](../markdown/01-MapReduce.md#p4) · [回看原理](#01-k03) · [返回本题](#01-s313)

</details>

### 4. 哪两种做法能少传数据？　[回看原理](#01-k04)

<a id="01-s008"></a>

**补008　Combiner 在传输前做什么？**

- A. 局部合并
- B. 备份整个输入
- C. 重新切分输入
- D. 全局排序

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We allow the user to specify an optional Combiner function that does <strong>partial merging</strong> of this data before it is sent over the network. The Combiner function is executed on each machine that performs a map task.</p>

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](#01-k04) · [返回本题](#01-s008)

</details>

<a id="01-s011"></a>

**补011　如何降低读取输入的网络开销？**

- A. 禁用数据副本
- B. 跨机随机调度
- C. 集中执行 Reduce
- D. 靠近数据副本调度 Map

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Failing that, it attempts to schedule a map task <strong>near a replica</strong> of that task’s input data (e.g., on a worker machine that is on the same network switch as the machine containing the data).</p>

[原文第 5 页](../markdown/01-MapReduce.md#p5) · [回看原理](#01-k04) · [返回本题](#01-s011)

</details>

<a id="01-s308"></a>

**补308　统计平均分时若各组人数不同，局部合并应传什么？**

- A. 仅组均值
- B. 总分和人数
- C. 仅最大值
- D. 仅人数

<details>
<summary>核对答案与原文</summary>

**答案 B**　总分和人数都可分别相加，最后相除。平均各组均值会让小组权重过大。

<p lang="en">We allow the user to specify an optional Combiner function that does <strong>partial merging</strong> of this data before it is sent over the network. The Combiner function is executed on each machine that performs a map task.</p>

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](#01-k04) · [返回本题](#01-s308)

</details>

<a id="01-s309"></a>

**补309　两台空闲机器性能相同，一台有输入副本，优先选它能省什么？**

- A. 全部输出写入
- B. 键值对生成
- C. 跨机输入传输
- D. 全部排序

<details>
<summary>核对答案与原文</summary>

**答案 C**　计算靠近数据可以减少读取输入占用的网络带宽。

<p lang="en">Failing that, it attempts to schedule a map task <strong>near a replica</strong> of that task’s input data (e.g., on a worker machine that is on the same network switch as the machine containing the data).</p>

[原文第 5 页](../markdown/01-MapReduce.md#p5) · [回看原理](#01-k04) · [返回本题](#01-s309)

</details>

### 5. 只剩一台慢机器，为什么还要再开一个任务？　[回看原理](#01-k05)

<a id="01-s012"></a>

**补012　临近结束时如何缓解拖尾任务？**

- A. 等待全部机器重启
- B. 启动备份执行
- C. 取消慢任务的输出
- D. 减少输入副本

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">When a MapReduce operation is close to completion, the master schedules <strong>backup executions</strong> of the remaining in-progress tasks. The task is marked as completed whenever either the primary or the backup execution completes.</p>

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](#01-k05) · [返回本题](#01-s012)

</details>

<a id="01-s310"></a>

**补310　一百个任务中只剩一项异常缓慢且机器仍有响应，如何缩短完工时间？**

- A. 删除剩余数据
- B. 等待全局超时
- C. 另起同任务副本竞速
- D. 重启全部任务

<details>
<summary>核对答案与原文</summary>

**答案 C**　作业完成取决于最晚完成的任务，备份执行用额外资源降低拖尾风险。

<p lang="en">When a MapReduce operation is close to completion, the master schedules <strong>backup executions</strong> of the remaining in-progress tasks. The task is marked as completed whenever either the primary or the backup execution completes.</p>

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](#01-k05) · [返回本题](#01-s310)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
