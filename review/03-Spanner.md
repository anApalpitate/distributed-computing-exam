# 03　Spanner：全球分布式数据库

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/03-Spanner.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/03-Spanner.md)

[Spanner: Google’s Globally-Distributed Database](../essays/%E6%96%87%E7%8C%AE3%20OSDI_Spanner-Googles-Globally-Distributed-Database.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**Spanner 用同步复制和多版本存储支持跨地域事务。** Paxos 负责组内复制，两阶段提交协调跨组原子提交；TrueTime 用区间表达时钟不确定性，配合提交等待保证外部一致性。快照读先选一个时间点，再找能够安全提供该版本的副本。看到“先完成、后开始”，要判断现实时间顺序。

## 第二层　原理讲解

<a id="03-k01"></a>

### 1. 外部一致性比排出一个顺序多要求什么？

假设甲的转账已经返回成功，乙此后才发起余额查询。外部一致性要求序列化次序也把甲放在乙前面，不能用“逻辑上可以反过来排”解释旧结果。两个在时间上重叠的事务则不能单靠开始顺序推断谁先提交。

系统为读写事务指定提交时间戳，多版本存储让不同时间点的读可以看到相应的历史状态。〔第 1、6–7 页〕

<a id="03-k02"></a>

### 2. TrueTime 怎样表达“现在”？

跨数据中心的时钟会有误差。TrueTime 的 now 调用返回由 earliest 和 latest 构成的区间，保证调用对应的绝对时间落在边界以内。系统借助 GPS 和原子钟等时间源估计误差。

假设区间为 100 到 108，就不能断言当前已超过 105。只有最早可能时间也超过 105，才能安全地下这个结论。〔第 5–6 页〕

<a id="03-k03"></a>

### 3. 提交等待在等什么？

协调者为写事务选取时间戳 s，考虑当前时间上界和参与者的准备时间戳。返回提交结果前，要确保 TT.after(s) 为真，也就是已确定现实时间越过 s。

这样，下一笔在收到成功结果后才发起的事务就能排在它之后。时钟误差越大，可能需要的等待越长。部分等待可与复制通信重叠。〔第 6–8 页〕

<a id="03-k04"></a>

### 4. 组内出现故障和跨组转账分别由谁协调？

一笔转账可能同时更新两个分片。每个复制组内部使用 Paxos 维护复制状态，在组之间由两阶段提交协议协调统一提交或中止。参与者先准备，协调者收集结果后形成决定。

两阶段锁负责并发访问的冲突控制。名字里都有“两阶段”，但锁解决谁能同时操作，提交协议解决多方是否一起生效。〔第 2–3、8 页〕

<a id="03-k05"></a>

### 5. 只读事务为什么可以不加读锁？

假设报表同时读取两地账户，需先选定共同的快照时间。读取每个分片时，副本必须确认自己已能安全提供该时刻的数据，不能让一处看到转账前、另一处看到转账后。

多版本使旧值仍可读取。若副本进度落后，读取仍可能等待，所以无读锁不等于任一副本都能立刻返回最新值。〔第 7–8 页〕

**同学补充 · 例解**　安全时间也有边界。假设副本的安全时间是 80，读时间戳 80 已满足条件，读 85 则须等待或换副本。对比提交等待，TT.after(80) 要求当前时间区间的下界严格大于 80，等于 80 仍不够。〔第 7–8 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。跨地域复制由 Paxos 组支撑，跨组事务需要协调提交。TrueTime 用区间表示时间不确定性，提交等待把时间戳顺序与现实顺序联系起来。 [原文第 8 页](../markdown/03-Spanner.md#p8) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 先把转账、复制和时间分开</summary>

各组读写并锁定 → 各组准备并记录 → 协调者决定提交时间 → 等待现实时间越过提交点

**什么叫事务**　从甲账户扣 100 元，同时给乙账户加 100 元。要么两步都发生，要么两步都不发生，这叫原子性。若两个人同时花同一笔余额，还需要控制他们读写的先后，使结果像按某个顺序逐笔处理，这叫可串行化。若第一笔已向用户确认成功，第二笔才开始，第二笔还要尊重这个现实顺序，这正是外部一致性增加的要求。

**为什么有两层协调**　甲账户在北京的一组机器，乙账户在上海的另一组机器。为防止单台机器故障，每组内部保存多份数据。第一层问题是同一组的副本如何认同一条更新；第二层问题是甲组扣钱与乙组收钱能否一起成功。前者用 Paxos 复制日志，后者用两阶段提交协调。两个组各自记录得很可靠，也可能一个愿意转、另一个拒绝，所以不能省掉第二层。

**怎样理解 Paxos 和多数派**　先把日志理解为有顺序的记事本，每一页记录一项决定。领导者提出要记录的内容，协议让足够多的副本参与确认。三副本中的任意两个多数派必有重叠，配合协议对提案编号和已接受值的规则，使已经确定的记录不会被另一个决定随意顶替。仅有多数投票这个直觉，还不足以完整描述 Paxos。

**两个“两阶段”怎么记**　两阶段锁讲的是持锁方式，先获得所需的锁，进入释放阶段后不再申请新锁。锁让其他事务不能随意覆盖正在使用的数据。两阶段提交讲的是集体决定，协调者先问各组能否准备好，再把共同的提交或中止决定通知各组。它们分别回答“能否并发修改”和“能否一起成功”。

**为什么钟表误差会影响读写**　假设甲机器的时钟快了 3 毫秒，乙慢了 3 毫秒。用户先在甲完成写入，再到乙查询，乙显示的时间却可能更早。TrueTime 给出保守区间，让系统知道自己最多可能错多少。选定提交时间后，需要等到区间中最早的可能时刻也超过它，才能让外部观察到这次完成。这样后来的事务才有可靠的时间顺序可用。

**已提交为什么还要等副本**　数据有多个历史版本。读时间 90 的快照，要找到不晚于 90 的最新可见版本。副本即使本地时钟显示 100，也可能只收到时间 80 之前的更新。安全时间描述副本已经能完整回答到哪里。一个是现实时间的置信范围，一个是数据复制和事务决议的进度，不能互相替代。

</details>

<details>
<summary>概念与易混点 · 跨越多个数据中心，如何让事务顺序符合现实时间？</summary>

若甲转账完成后乙才发起查询，乙不应读到转账之前的旧状态。Spanner 要在跨地域复制、网络延迟和时钟误差同时存在的情况下维护这种可观察的先后关系。

**外部一致性**　事务可按某个串行顺序解释。如果一笔事务在另一笔开始前已完成，串行顺序必须尊重这个先后关系。

**TrueTime**　TT.now() 给出包含真实时间的区间 [earliest, latest]。TT.after(s) 为真，表示此刻最早可能的时间也已超过 s。

**Paxos 组**　副本组通过共识决定本组日志。跨多个组的事务还需要协调各组是否一起提交。

**准备**　读写事务通过两阶段锁控制冲突。跨组提交时，各参与组锁住相关数据并记录准备状态，向协调者报告准备时间戳。

**选择提交时间**　协调者根据各参与者的准备时间戳、TrueTime 上界等约束选择提交时间戳 s，并记录提交决定。跨组原子性由两阶段提交协调。

**等待与读取**　协调者等待 TT.after(s) 成立，再让提交结果对外可见。只读事务选择一致的快照时间，副本的安全时间达到该时间后才能提供相应版本。

**时钟区间推演**　假设提交时间戳为 105 毫秒。当前区间为 [103,109]，真实时间可能还在 103，因此要等。区间变为 [106,112] 时，真实时间已确定超过 105。时钟不确定性越大，等待成本通常越高。

**三种机制各管一件事**　Paxos 解决组内副本一致，两阶段提交协调跨组决定，两阶段锁负责并发冲突。TrueTime 帮助建立现实时间顺序，无法单独替代前三者。

</details>

<details>
<summary>自测 · 只读事务无需加锁，是否意味着任意副本都能立即返回？</summary>

不一定。落后的副本可能还无法证明自己拥有该快照所需的全部版本，需要等待安全时间推进。

</details>

对照练习　[补030](#03-s030) · [补033](#03-s033) · [补037](#03-s037) · [补038](#03-s038) · [补329](#03-s329) · [补330](#03-s330) · [补331](#03-s331)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="03-q01"></a>

**1. 事务甲返回成功后乙才开始，外部一致性施加了什么约束？**

- A. 两个事务必须取得相同时间戳
- B. 乙一定从甲所在机器读取
- C. 所有并发事务都按启动次序提交
- D. 序列化时甲必须在乙之前

<details>
<summary>查看答案与依据 · 03-q01</summary>

### 03-q01　**答案 D**

约束针对现实中已经先后完成和开始的事务，不限定物理机器，也不能只凭重叠事务的启动次序排序。

[原文第 1、6–7 页](../markdown/03-Spanner.md#p1) · [回看原理](#03-k01) · [重答本题](#03-q01)

</details>

<a id="03-q02"></a>

**2. 当前可能时间为 100 到 108，哪个结论稳妥？**

- A. 实际时间已经超过 105
- B. 实际时间一定等于 104
- C. 实际时间可能早于 98
- D. 实际时间已经超过 99

<details>
<summary>查看答案与依据 · 03-q02</summary>

### 03-q02　**答案 D**

要证明时间已过某值，需要看下界。中点只是估计，上界也不足以证明已经经过该时刻。

[原文第 5–6 页](../markdown/03-Spanner.md#p5) · [回看原理](#03-k02) · [重答本题](#03-q02)

</details>

<a id="03-q03"></a>

**3. 提交等待的关键结束条件是什么？**

- A. 至少一个副本缓存了数据
- B. 所有节点的时钟读数完全相同
- C. 客户端已经开始下一次请求
- D. 最早可能的当前时间已超过提交时间戳

<details>
<summary>查看答案与依据 · 03-q03</summary>

### 03-q03　**答案 D**

提交等待消除的是时间先后关系的不确定性；副本完成一次写入并不等于时钟条件已满足。

[原文第 6–8 页](../markdown/03-Spanner.md#p6) · [回看原理](#03-k03) · [重答本题](#03-q03)

</details>

<a id="03-q04"></a>

**4. 同一事务跨两个 Paxos 组，谁协调全局提交决定？**

- A. 两阶段提交
- B. 单组内部的多数派复制
- C. 各参与者独立提交
- D. TrueTime 的时间区间

<details>
<summary>查看答案与依据 · 03-q04</summary>

### 03-q04　**答案 A**

组内日志复制不能独自决定另一组是否也能提交，时间戳也无法代替准备与决定过程。

[原文第 2–3、8 页](../markdown/03-Spanner.md#p2) · [回看原理](#03-k04) · [重答本题](#03-q04)

</details>

<a id="03-q05"></a>

**5. 只读事务要形成一致报表，应如何读取？**

- A. 忽略副本进度并立刻返回
- B. 删除旧版本再进行读取
- C. 在共同快照时间读取满足安全时间条件的副本
- D. 各分片任取当前最新的本地版本

<details>
<summary>查看答案与依据 · 03-q05</summary>

### 03-q05　**答案 C**

一致快照要求同一时间点和足够的副本进度。各自最新可能拼出从未同时存在的状态。

[原文第 7–8 页](../markdown/03-Spanner.md#p7) · [回看原理](#03-k05) · [重答本题](#03-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 外部一致性比排出一个顺序多要求什么？　[回看原理](#03-k01)

<a id="03-s029"></a>

**补029　Spanner 对分布式事务提供什么关键保证？**

- A. 外部一致性
- B. 仅会话一致性
- C. 只有最终一致性
- D. 只保证因果顺序

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">provides <strong>externally consistent</strong> [16] reads and writes, and globally-consistent reads across the database at a timestamp. These features enable Spanner to support consistent backups, consistent MapReduce executions [12], and atomic schema updates, all at global scale, and even in the presence of ongoing transactions.</p>

[原文第 2 页](../markdown/03-Spanner.md#p2) · [回看原理](#03-k01) · [返回本题](#03-s029)

</details>

<a id="03-s036"></a>

**补036　Spanner 为事务分配什么来体现串行化顺序？**

- A. 全局有意义的提交时间戳
- B. 事务字节数
- C. 副本序号
- D. 客户端 IP

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">These features are enabled by the fact that Spanner assigns <strong>globally-meaningful commit</strong> timestamps to transactions, even though transactions may be distributed.</p>

[原文第 2 页](../markdown/03-Spanner.md#p2) · [回看原理](#03-k01) · [返回本题](#03-s036)

</details>

<a id="03-s329"></a>

**补329　事务甲已返回成功，事务乙随后才开始，两者的串行次序应如何？**

- A. 乙先甲后
- B. 甲先乙后
- C. 仅按客户端编号
- D. 必须同时

<details>
<summary>核对答案与原文</summary>

**答案 B**　外部一致性尊重已经观察到的现实先后关系。

<p lang="en">provides <strong>externally consistent</strong> [16] reads and writes, and globally-consistent reads across the database at a timestamp. These features enable Spanner to support consistent backups, consistent MapReduce executions [12], and atomic schema updates, all at global scale, and even in the presence of ongoing transactions.</p>

[原文第 2 页](../markdown/03-Spanner.md#p2) · [回看原理](#03-k01) · [返回本题](#03-s329)

</details>

### 2. TrueTime 怎样表达“现在”？　[回看原理](#03-k02)

<a id="03-s030"></a>

**补030　TrueTime 的 now 调用返回什么？**

- A. 全局递增整数
- B. 包含绝对时间的区间
- C. 向量时钟
- D. 单个精确时间点

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">3 TrueTime Method Returns TT.now() <strong>TTinterval</strong>: [earliest, latest] TT.after(t) true if t has definitely passed TT.before(t) true if t has definitely not arrived Table 1: TrueTime API.</p>

[原文第 5 页](../markdown/03-Spanner.md#p5) · [回看原理](#03-k02) · [返回本题](#03-s030)

</details>

<a id="03-s031"></a>

**补031　TrueTime 依赖哪两类时源？**

- A. CPU 周期和日志序号
- B. Lamport 钟和向量钟
- C. GPS 和原子钟
- D. 网络跳数和 RTT

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">This implementation keeps uncertainty small (generally less than 10ms) by using multiple modern clock references (GPS and <strong>atomic clocks</strong>). Section 2 describes the structure of Spanner’s implementation, its feature set, and the engineering decisions that went into their design.</p>

[原文第 2 页](../markdown/03-Spanner.md#p2) · [回看原理](#03-k02) · [返回本题](#03-s031)

</details>

<a id="03-s042"></a>

**补042　时间同步之间的不确定性如何变化？**

- A. 随时间逐渐增长
- B. 指数衰减
- C. 每次读后减半
- D. 固定为零

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">In our production environment, ε is typically a <strong>sawtooth</strong> function of time, varying from about 1 to 7 ms over each poll interval. ε is therefore 4 ms most of the time.</p>

[原文第 5 页](../markdown/03-Spanner.md#p5) · [回看原理](#03-k02) · [返回本题](#03-s042)

</details>

<a id="03-s330"></a>

**补330　TT.now 返回 [100,106]，哪种解读正确？**

- A. 一定为 103
- B. 两个端点都是事务号
- C. 真实时间在区间内
- D. 一定为 106

<details>
<summary>核对答案与原文</summary>

**答案 C**　中点只是估计，算法要考虑整个误差范围。

<p lang="en">3 TrueTime Method Returns TT.now() <strong>TTinterval</strong>: [earliest, latest] TT.after(t) true if t has definitely passed TT.before(t) true if t has definitely not arrived Table 1: TrueTime API.</p>

[原文第 5 页](../markdown/03-Spanner.md#p5) · [回看原理](#03-k02) · [返回本题](#03-s330)

</details>

<a id="03-s338"></a>

**补338　需要判断时刻 t 确定还没到，调用什么？**

- A. movedir(t)
- B. commit(t)
- C. TT.after(t)
- D. TT.before(t)

<details>
<summary>核对答案与原文</summary>

**答案 D**　before 判断确定尚未来到，after 判断确定已过去。

<p lang="en">3 TrueTime Method Returns TT.now() TTinterval: [earliest, latest] TT.after(t) true if t has definitely passed <strong>TT.before(t)</strong> true if t has definitely not arrived Table 1: TrueTime API.</p>

[原文第 5 页](../markdown/03-Spanner.md#p5) · [回看原理](#03-k02) · [返回本题](#03-s338)

</details>

### 3. 提交等待在等什么？　[回看原理](#03-k03)

<a id="03-s037"></a>

**补037　提交等待结束需要满足什么条件？**

- A. 所有副本已读数据
- B. 全部时钟误差为零
- C. 提交时间戳已确定过去
- D. 下一次选举完成

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Before allowing any coordinator replica to apply the commit record, the coordinator leader <strong>waits until TT.after</strong>(s), so as to obey the commit-wait rule described in Section 4.1.2.</p>

[原文第 8 页](../markdown/03-Spanner.md#p8) · [回看原理](#03-k03) · [返回本题](#03-s037)

</details>

<a id="03-s331"></a>

**补331　提交时间戳为 50，哪个当前区间可证明它已经过去？**

- A. [51,55]
- B. [45,49]
- C. [49,50]
- D. [48,52]

<details>
<summary>核对答案与原文</summary>

**答案 A**　只有区间下界严格大于 50 才能保证当前时间已超过它。

<p lang="en">Before allowing any coordinator replica to apply the commit record, the coordinator leader <strong>waits until TT.after</strong>(s), so as to obey the commit-wait rule described in Section 4.1.2.</p>

[原文第 8 页](../markdown/03-Spanner.md#p8) · [回看原理](#03-k03) · [返回本题](#03-s331)

</details>

<a id="03-s337"></a>

**补337　若参与者准备时间戳为 17、23，仅考虑准备时间戳下界，提交时间戳最早可取多少？**

- A. 17
- B. 20
- C. 23
- D. 6

<details>
<summary>核对答案与原文</summary>

**答案 C**　必须不小于所有准备时间戳，实际选择还需满足其他时钟约束。

<p lang="en">The commit timestamp s <strong>must be greater or equal to all prepare</strong> timestamps (to satisfy the constraints discussed in Section 4.1.3), greater than TT.now().latest at the time the coordinator received its commit message, and greater than any timestamps the leader has assigned to previous transactions (again, to preserve monotonicity).</p>

[原文第 8 页](../markdown/03-Spanner.md#p8) · [回看原理](#03-k03) · [返回本题](#03-s337)

</details>

<a id="03-s341"></a>

**补341　固定提交时间戳时，误差区间下界迟迟无法越过它，直接影响什么？**

- A. 键的排序
- B. 列族数量
- C. 提交等待时间
- D. 副本总数

<details>
<summary>核对答案与原文</summary>

**答案 C**　即使区间上界很大，也不能排除真实时间仍然过早。

<p lang="en">Before allowing any coordinator replica to apply the commit record, the coordinator leader <strong>waits until TT.after</strong>(s), so as to obey the commit-wait rule described in Section 4.1.2.</p>

[原文第 8 页](../markdown/03-Spanner.md#p8) · [回看原理](#03-k03) · [返回本题](#03-s341)

</details>

### 4. 组内出现故障和跨组转账分别由谁协调？　[回看原理](#03-k04)

<a id="03-s032"></a>

**补032　每个 tablet 的副本如何保持一致？**

- A. Paxos
- B. Gossip
- C. 一致性哈希
- D. 异步双写

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">To support replication, each spanserver implements a single <strong>Paxos state machine</strong> on top of each tablet. (An early Spanner incarnation supported multiple Paxos state machines per tablet, which allowed for more flexible replication configurations.</p>

[原文第 3 页](../markdown/03-Spanner.md#p3) · [回看原理](#03-k04) · [返回本题](#03-s032)

</details>

<a id="03-s033"></a>

**补033　跨多个 Paxos 组的读写事务用什么协调提交？**

- A. 两阶段提交
- B. 单机日志回放
- C. 链式转发
- D. 读修复

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Some authors have claimed that general <strong>two-phase commit</strong> is too expensive to support, because of the performance or availability problems that it brings [9, 10, 19].</p>

[原文第 4 页](../markdown/03-Spanner.md#p4) · [回看原理](#03-k04) · [返回本题](#03-s033)

</details>

<a id="03-s034"></a>

**补034　读写事务采用哪种加锁策略？**

- A. 仅锁全局目录
- B. 完全无锁
- C. 两阶段锁
- D. 只在读取后立即释放

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">The lock table contains the state for <strong>two-phase locking</strong>: it maps ranges of keys to lock states.</p>

[原文第 3 页](../markdown/03-Spanner.md#p3) · [回看原理](#03-k04) · [返回本题](#03-s034)

</details>

<a id="03-s039"></a>

**补039　directory 所包含的键有什么共同点？**

- A. 版本数量相同
- B. 哈希相同
- C. 值长度相同
- D. 共享前缀

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">2.2 Directories and Placement On top of the bag of key-value mappings, the Spanner implementation supports a bucketing abstraction called a directory, which is a set of contiguous keys that share a <strong>common prefix</strong>.</p>

[原文第 3 页](../markdown/03-Spanner.md#p3) · [回看原理](#03-k04) · [返回本题](#03-s039)

</details>

<a id="03-s040"></a>

**补040　哪个后台任务负责跨组移动数据？**

- A. sequencer
- B. lockstep
- C. movedir
- D. compactor

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en"><strong>Movedir</strong> is the background task used to move directories between Paxos groups [14]. Movedir is also used to add or remove replicas to Paxos groups [25], because Spanner does not yet support in-Paxos configuration changes.</p>

[原文第 4 页](../markdown/03-Spanner.md#p4) · [回看原理](#03-k04) · [返回本题](#03-s040)

</details>

<a id="03-s041"></a>

**补041　zonemaster 主要做什么？**

- A. 生成 GPS 信号
- B. 执行客户端缓存淘汰
- C. 解析 SQL
- D. 给 spanserver 分配数据

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">A zone has one <strong>zonemaster</strong> and between one hundred and several thousand spanservers. The former assigns data to spanservers; the latter serve data to clients.</p>

[原文第 2 页](../markdown/03-Spanner.md#p2) · [回看原理](#03-k04) · [返回本题](#03-s041)

</details>

<a id="03-s333"></a>

**补333　键 user7/a 和 user7/b 适合按什么规则组织为一个 directory？**

- A. 读取频率相同
- B. 写入时间相同
- C. 值大小相同
- D. 共享 user7/ 前缀

<details>
<summary>核对答案与原文</summary>

**答案 D**　directory 把有共同前缀的连续键放在一起，利于局部访问。

<p lang="en">2.2 Directories and Placement On top of the bag of key-value mappings, the Spanner implementation supports a bucketing abstraction called a directory, which is a set of contiguous keys that share a <strong>common prefix</strong>.</p>

[原文第 3 页](../markdown/03-Spanner.md#p3) · [回看原理](#03-k04) · [返回本题](#03-s333)

</details>

<a id="03-s334"></a>

**补334　想把常一起访问的目录移到同一个组，应使用什么操作？**

- A. movedir
- B. 时钟轮询
- C. TT.before
- D. 锁升级

<details>
<summary>核对答案与原文</summary>

**答案 A**　movedir 改变目录的数据放置，时间服务不搬数据。

<p lang="en"><strong>Movedir</strong> is the background task used to move directories between Paxos groups [14]. Movedir is also used to add or remove replicas to Paxos groups [25], because Spanner does not yet support in-Paxos configuration changes.</p>

[原文第 4 页](../markdown/03-Spanner.md#p4) · [回看原理](#03-k04) · [返回本题](#03-s334)

</details>

<a id="03-s335"></a>

**补335　跟踪哪些键范围已经被事务加锁，依靠什么结构？**

- A. 客户端位置缓存
- B. 锁表
- C. 网络路由表
- D. 时间区间表

<details>
<summary>核对答案与原文</summary>

**答案 B**　锁表把键范围映射到锁状态，用来检查并发冲突。

<p lang="en">At every replica that is a leader, each spanserver implements a <strong>lock table</strong> to implement concurrency control. The lock table contains the state for two-phase locking: it maps ranges of keys to lock states.</p>

[原文第 3 页](../markdown/03-Spanner.md#p3) · [回看原理](#03-k04) · [返回本题](#03-s335)

</details>

<a id="03-s336"></a>

**补336　论文当时长期领导者的默认租约长度为多久？**

- A. 1 毫秒
- B. 1 小时
- C. 10 秒
- D. 1 分钟

<details>
<summary>核对答案与原文</summary>

**答案 C**　租约是有时间范围的领导权，数值属于论文实现参数。

<p lang="en">Our Paxos implementation supports long-lived leaders with time-based <strong>leader leases</strong>, whose length defaults to 10 seconds. The current Spanner implementation logs every Paxos write twice: once in the tablet’s log, and once in the Paxos log.</p>

[原文第 3 页](../markdown/03-Spanner.md#p3) · [回看原理](#03-k04) · [返回本题](#03-s336)

</details>

<a id="03-s339"></a>

**补339　两个组内部都已复制成功，谁来协调跨组提交或回滚？**

- A. 两阶段提交协议
- B. 单机行锁
- C. 定期压实
- D. 向量时钟

<details>
<summary>核对答案与原文</summary>

**答案 A**　组内副本达成共识并不自动保证两个组作出相同事务决定。

<p lang="en">Some authors have claimed that general <strong>two-phase commit</strong> is too expensive to support, because of the performance or availability problems that it brings [9, 10, 19].</p>

[原文第 4 页](../markdown/03-Spanner.md#p4) · [回看原理](#03-k04) · [返回本题](#03-s339)

</details>

<a id="03-s342"></a>

**补342　某个 zone 需要重新安排本区 spanserver 的数据职责，由谁负责？**

- A. 原子钟
- B. 查询客户端
- C. zonemaster
- D. 单个锁表

<details>
<summary>核对答案与原文</summary>

**答案 C**　zone 内管理职责由 zonemaster 承担，spanserver 实际提供数据服务。

<p lang="en">A zone has one <strong>zonemaster</strong> and between one hundred and several thousand spanservers. The former assigns data to spanservers; the latter serve data to clients.</p>

[原文第 2 页](../markdown/03-Spanner.md#p2) · [回看原理](#03-k04) · [返回本题](#03-s342)

</details>

### 5. 只读事务为什么可以不加读锁？　[回看原理](#03-k05)

<a id="03-s035"></a>

**补035　只读事务的读操作有什么特点？**

- A. 在选定时间戳无锁读取
- B. 每次读都写日志
- C. 锁住所有副本
- D. 必须修改版本

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">This API and its implementation are critical to supporting external consistency and a variety of powerful features: nonblocking reads in the past, <strong>lock-free</strong> read-only transactions, and atomic schema changes, across all of Spanner.</p>

[原文第 1 页](../markdown/03-Spanner.md#p1) · [回看原理](#03-k05) · [返回本题](#03-s035)

</details>

<a id="03-s038"></a>

**补038　副本判断能否服务某时间戳的读依靠什么？**

- A. 安全时间
- B. 目录大小
- C. 缓存命中率
- D. 客户端序号

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Every replica tracks a value called <strong>safe time</strong> tsafe which is the maximum timestamp at which a replica is up-to-date. A replica can satisfy a read at a timestamp t if t &lt;= tsafe.</p>

[原文第 7 页](../markdown/03-Spanner.md#p7) · [回看原理](#03-k05) · [返回本题](#03-s038)

</details>

<a id="03-s332"></a>

**补332　副本安全时间为 80，想读时间戳 85 的快照，应怎么办？**

- A. 等安全时间推进或换合适副本
- B. 只看本地墙钟
- C. 把 85 改为 0
- D. 直接返回 80 的值

<details>
<summary>核对答案与原文</summary>

**答案 A**　安全时间未覆盖目标时，不能保证所需提交都已可见。

<p lang="en">Every replica tracks a value called <strong>safe time</strong> tsafe which is the maximum timestamp at which a replica is up-to-date. A replica can satisfy a read at a timestamp t if t &lt;= tsafe.</p>

[原文第 7 页](../markdown/03-Spanner.md#p7) · [回看原理](#03-k05) · [返回本题](#03-s332)

</details>

<a id="03-s340"></a>

**补340　读取同一历史时刻的多个分片，最关键的是统一什么？**

- A. 磁盘文件名
- B. 快照时间戳
- C. 各机器 CPU 频率
- D. 客户端端口

<details>
<summary>核对答案与原文</summary>

**答案 B**　统一时间戳才能让不同分片返回同一逻辑时刻的版本。

<p lang="en">This API and its implementation are critical to supporting external consistency and a variety of powerful features: nonblocking reads in the past, <strong>lock-free</strong> read-only transactions, and atomic schema changes, across all of Spanner.</p>

[原文第 1 页](../markdown/03-Spanner.md#p1) · [回看原理](#03-k05) · [返回本题](#03-s340)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
