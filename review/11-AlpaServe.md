# 11　AlpaServe：用模型并行实现统计复用

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/11-AlpaServe.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/11-AlpaServe.md)

[AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning Serving](../essays/%E6%96%87%E7%8C%AE11%20OSDI_AlpaServe%20-%20Statistical%20Multiplexing%20with%20Model%20Parallelism%20for%20Deep%20Learning%20Serving.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**单个模型放得进一张卡，也可能值得做模型并行。** AlpaServe 让不同模型共享一组设备，利用流量高峰错开的统计复用机会，减少排队。收益要抵消通信、切分和流水线不均衡的代价。决策依据是服务时限内完成的请求比例，不能只看单次推理快慢。

## 第二层　原理讲解

<a id="11-k01"></a>

### 1. 两张卡分别独占会怎样？

模型甲和乙各放一张 GPU。甲在短时间收到很多请求时，自己的队列很长，乙的卡却可能闲着。若将两个模型都拆到同一设备组上，就有机会让空闲资源也参与甲的工作。不同请求高峰未必同时发生，因此把服务能力放在一起使用可能降低排队等待，这叫统计复用。〔第 2–4 页〕

<a id="11-k02"></a>

### 2. 流水线并行和算子内并行有什么不同？

把模型前几层交给设备一，后几层交给设备二，不同请求可以像流水线一样占用不同阶段。把同一层的矩阵计算拆开，让两张卡共同完成，则属于算子内并行。前者要传递阶段之间的激活，后者通常要在一次算子执行中交换或合并结果。〔第 4–6 页〕

<a id="11-k03"></a>

### 3. 怎样判断排队收益能否抵消成本？

响应时间包含等待和执行。假设共享后执行从 10 毫秒增加到 13 毫秒，同时平均等待从 20 毫秒降到 5 毫秒，总时间就从 30 降到 18 毫秒。若原先几乎无须排队，额外的 3 毫秒就很难抵消。这个自拟例子说明了为什么同一种切法不适合全部负载。〔第 5–7 页〕

<a id="11-k04"></a>

### 4. 为什么模型放置与切分要一起选？

先定每张卡服务谁，再孤立地追求某个模型最快，可能留下无法使用的零散资源。AlpaServe 考虑设备怎样分组、组内采用什么并行方式以及模型放在哪些组。它通过模拟器引导候选放置的搜索，用工作负载估计整体服务效果。模拟器用来比较方案，实际请求仍由运行时执行。〔第 8–10 页〕

<a id="11-k05"></a>

### 5. 怎样才算服务成功？

假设目标是 100 毫秒以内完成，两个方案都能完成一百个请求，但一个有九十个达标，另一个只有六十个。即使它们的平均延迟相近，用户体验也可能明显不同。论文关注 SLO 达标率，并测试突发性、请求率和流量变化的影响。比较方案前应先固定服务目标和资源预算。〔第 10–14 页〕

**同学补充 · 例解**　两次测试的请求数不同时，先算比例。甲在 90 个请求中按时完成 81 个，乙在 200 个中按时完成 174 个。乙达标的请求更多，但甲的达标率为 90%，高于乙的 87%。〔第 3 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。模型并行也能让多个模型共享设备，吸收突发流量。比较并行开销和排队收益，掌握如何用模拟器选择放置策略。 [原文第 9 页](../markdown/11-AlpaServe.md#p9) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 先算一笔用户真正等了多久的账</summary>

观察到达和时限 → 估计各切分成本 → 模拟排队筛选方案 → 分组放置模型并服务

**模型服务和模型训练有什么区别**　训练是用数据反复调整模型里的参数，服务则是用户来了一个请求，用已有参数算出结果。服务系统关心的是请求随时到来时能否按时交付。一台机器上可能既有翻译模型，也有摘要模型，两个模型受欢迎的时间不一定相同。

**三种使用两张卡的方式**　第一种，A 独占卡 1，B 独占卡 2。第二种，给同一模型做两份完整副本，把不同用户分给不同副本，前提是装得下。第三种，把模型的计算切成部分，由两张卡共同执行一次请求。复制增加完整服务窗口的数量，切分则改变完成一次计算所涉及的设备。论文尝试组合这些方法。

**先学会看排队**　一个模型执行一次要 10 毫秒，若始终一次只做一条，四个请求同一时刻到达，会分别在第 10、20、30、40 毫秒完成。每个请求真正计算都只用了 10 毫秒，但最后一个等了 30 毫秒才开始执行。若服务承诺是 25 毫秒内完成，只有前两个达标，达标率为 50%。

**什么叫统计复用**　假设食堂有两个窗口，早餐时 A 窗口忙，午餐时 B 窗口忙。两人都能承担两类任务时，错开的高峰就能利用彼此的空闲能力。模型并行让不同模型的阶段分布在共享设备上，有机会获得类似效果。若 A、B 总是同一时刻爆发，池子里没有多余能力，这种收益就会缩小。

**流水线为何会有空档**　把一个模型分成前后两段，每段分别用 4 和 7 毫秒。第一条请求至少经过 11 毫秒才离开。流水线填满后，前段可以提前做下一条，但后段每 7 毫秒才放出一个结果。慢阶段限制稳定吞吐，阶段间还要传中间数据。因此不能只看模型是不是平均切成两半。

**系统怎样挑方案**　选两张还是四张卡成组、哪些模型放进去、每个放几份，组合数会很快变大。先剔除装不下的方案，再让模拟器按一段代表性请求序列预测超时数量。每轮保留评分较高的候选再尝试添加模型。只留一个就是贪心选择，省搜索时间，却未必能找到全局最优。负载变了还需要重新评估。

</details>

<details>
<summary>概念与易混点 · 一个模型明明能放进单卡，为什么还要拆到多张卡上？</summary>

两个模型各占一张 GPU 时，模型 A 的请求突然增加，可能出现 A 排长队而 B 的卡闲着。AlpaServe 研究怎样让多个模型共享设备，利用请求高峰不完全重合的机会降低等待时间。

**统计复用**　让不同模型的请求共同使用资源池。若峰值错开，闲余能力能吸收另一模型的突发；若峰值高度同步，收益会减少。

**算子内与算子间并行**　前者把一次矩阵运算等拆到多台设备，常需同步中间结果。后者把计算图切成流水段，不同请求可同时处在不同阶段。

**SLO 达标率**　在规定延迟内完成的请求占总请求数的比例。平均延迟相同的两套方案，超时请求比例可能差很多。

**建立代价估计**　利用模型分层执行时间、显存占用和请求到达特征，估计不同切分方式的执行成本与排队情况。

**搜索放置方案**　将设备划分成组，尝试给组增加模型或副本，排除放不下的候选。模拟器用工作负载估计每种方案的达标率，保留表现较好的候选继续搜索。

**权衡收益**　模型并行会增加通信、同步或流水空闲。只有共享资源省下的排队时间足够抵消这些代价，端到端延迟才会改善。

**把等待也算进去**　假设独占时一次请求执行 12 毫秒、排队 25 毫秒，共 37 毫秒。共享后执行增至 16 毫秒，排队降至 5 毫秒，共 21 毫秒。若时限是 30 毫秒，后者才达标。

**与 PagedAttention 区分**　PagedAttention 解决单个请求如何增量管理 KV 空间。AlpaServe 决定多个模型放在哪些设备、怎样并行，二者可以同时使用。

</details>

<details>
<summary>自测 · 低负载下原本几乎不用排队，拆分模型一定更好吗？</summary>

不一定。此时可节省的等待很少，额外通信可能成为主要代价。

</details>

对照练习　[补141](#11-s141) · [补145](#11-s145) · [补147](#11-s147) · [补148](#11-s148) · [补441](#11-s441) · [补442](#11-s442) · [补443](#11-s443)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="11-q01"></a>

**1. 模型能放进单卡时，论文仍考虑模型并行的主要原因是什么？**

- A. 自动消除长尾请求
- B. 让不同模型共享设备以吸收流量突发
- C. 让每次推理都比单卡更快
- D. 减少每个请求的运算总量

<details>
<summary>查看答案与依据 · 11-q01</summary>

### 11-q01　**答案 B**

模型能否放下只回答容量问题。资源能否及时服务忙碌的模型是另一个问题。

[原文第 2–4 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k01) · [重答本题](#11-q01)

</details>

<a id="11-q02"></a>

**2. 把连续的两组网络层分别交给两台设备属于哪种做法？**

- A. 只复制完整模型
- B. 只扩大输入缓存
- C. 单个算子内切分
- D. 流水线并行

<details>
<summary>查看答案与依据 · 11-q02</summary>

### 11-q02　**答案 D**

按层划分形成阶段，算子内并行的切分点在同一个操作之内。

[原文第 4–6 页](../markdown/11-AlpaServe.md#p4) · [回看原理](#11-k02) · [重答本题](#11-q02)

</details>

<a id="11-q03"></a>

**3. 哪种情况更可能从统计复用中获益？**

- A. 所有设备总是满载且不能切分
- B. 流量峰值错开且额外通信开销较小
- C. 请求从来不排队
- D. 负载极轻且跨卡通信很慢

<details>
<summary>查看答案与依据 · 11-q03</summary>

### 11-q03　**答案 B**

等待减少量需要超过新增执行成本。低负载时可供节省的等待通常很少。

[原文第 5–7 页](../markdown/11-AlpaServe.md#p5) · [回看原理](#11-k03) · [重答本题](#11-q03)

</details>

<a id="11-q04"></a>

**4. 论文评估候选放置策略主要借助什么？**

- A. 固定每个模型独占一张卡
- B. 只按参数量排序
- C. 工作负载驱动的模拟和贪心搜索
- D. 只根据单请求执行时间选方案

<details>
<summary>查看答案与依据 · 11-q04</summary>

### 11-q04　**答案 C**

模型之间争用同一组资源，模拟能估计组合后的排队影响。单独按参数量排序不包含这种影响。

[原文第 8–10 页](../markdown/11-AlpaServe.md#p8) · [回看原理](#11-k04) · [重答本题](#11-q04)

</details>

<a id="11-q05"></a>

**5. 若 100 个请求中有 90 个在限定时间内结束，达标率是多少？**

- A. 90%
- B. 每秒 90 个请求
- C. 100 毫秒
- D. 10%

<details>
<summary>查看答案与依据 · 11-q05</summary>

### 11-q05　**答案 A**

达标率按满足时限的请求占比计算。每秒完成数描述吞吐量，毫秒是延迟单位。

[原文第 10–14 页](../markdown/11-AlpaServe.md#p10) · [回看原理](#11-k05) · [重答本题](#11-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 两张卡分别独占会怎样？　[回看原理](#11-k01)

<a id="11-s141"></a>

**补141　AlpaServe 如何利用模型并行改善多模型服务？**

- A. 实现设备统计复用
- B. 永久独占每张卡
- C. 合并所有词表
- D. 减少模型层数

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">In this paper, we demonstrate that model parallelism can be additionally used for the <strong>statistical multiplexing of multiple</strong> devices when serving multiple models, even when a single model can fit into a single device.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k01) · [返回本题](#11-s141)

</details>

<a id="11-s143"></a>

**补143　模型能装入单卡时，论文观点是什么？**

- A. 仍可能从模型并行获益
- B. 必须禁止并行
- C. 只能做量化
- D. 必须增加模型大小

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">In this paper, we demonstrate that model parallelism can be additionally used for the statistical multiplexing of multiple devices when serving multiple models, even when a single model can <strong>fit into a single device</strong>.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k01) · [返回本题](#11-s143)

</details>

<a id="11-s144"></a>

**补144　哪类负载更能体现共享资源的价值？**

- A. 突发请求
- B. 离线单次编译
- C. 固定串行训练
- D. 完全无请求

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Our work reveals a fundamental trade-off between the overhead introduced by model parallelism and the opportunity to exploit statistical multiplexing to reduce serving latency in the presence of <strong>bursty workloads</strong>.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k01) · [返回本题](#11-s144)

</details>

<a id="11-s151"></a>

**补151　图 2 示例用什么过程模拟独立到达？**

- A. 泊松过程
- B. 轮询队列
- C. 固定周期
- D. 同步突发

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We evaluate the two placements when the requests to each model follow an <strong>independent Poisson</strong> process with an arrival rate of 1.5 request/s. Fig.</p>

[原文第 4 页](../markdown/11-AlpaServe.md#p4) · [回看原理](#11-k01) · [返回本题](#11-s151)

</details>

<a id="11-s445"></a>

**补445　两个模型的忙碌时段经常错开，哪种部署更可能利用空闲算力？**

- A. 高峰主动关机
- B. 永久隔离各卡
- C. 禁止并行
- D. 共享设备组

<details>
<summary>核对答案与原文</summary>

**答案 D**　错峰让一个模型可利用另一个模型暂时空闲的资源。

<p lang="en">In this paper, we demonstrate that model parallelism can be additionally used for the <strong>statistical multiplexing of multiple</strong> devices when serving multiple models, even when a single model can fit into a single device.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k01) · [返回本题](#11-s445)

</details>

<a id="11-s452"></a>

**补452　图 2 示例中一个模型平均每秒到达 1.5 个请求，10 秒期望多少？**

- A. 15
- B. 150
- C. 10
- D. 1.5

<details>
<summary>核对答案与原文</summary>

**答案 A**　到达率乘时间得到期望数，并不保证每个窗口恰好如此。

<p lang="en">We evaluate the two placements when the requests to each model follow an independent Poisson process with an <strong>arrival rate of 1.5</strong> request/s. Fig.</p>

[原文第 4 页](../markdown/11-AlpaServe.md#p4) · [回看原理](#11-k01) · [返回本题](#11-s452)

</details>

### 2. 流水线并行和算子内并行有什么不同？　[回看原理](#11-k02)

<a id="11-s142"></a>

**补142　传统模型并行首先解决什么问题？**

- A. 请求乱序
- B. 样本重复
- C. 单设备内存装不下模型
- D. 数据集标注不足

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Gonzalez1 Ion Stoica1 1UC Berkeley 2Peking University 3University of Pennsylvania 4Stanford University 5Google 6UC San Diego Abstract Model parallelism is conventionally viewed as a method to scale a single large deep learning model beyond the <strong>memory limits</strong> of a single device.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k02) · [返回本题](#11-s142)

</details>

<a id="11-s149"></a>

**补149　模型并行的两大类别是什么？**

- A. 同步和持久化
- B. 算子内和算子间
- C. 读并行和写并行
- D. 客户端和服务端

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">At a high level, distributed execution of deep learning models can be classified into <strong>two categories: intra</strong>-operator parallelism and inter-operator parallelism [56].</p>

[原文第 4 页](../markdown/11-AlpaServe.md#p4) · [回看原理](#11-k02) · [返回本题](#11-s149)

</details>

<a id="11-s150"></a>

**补150　按计算图分段在设备间流水执行属于什么？**

- A. 纯数据复制
- B. 请求压缩
- C. 单算子分块
- D. 算子间并行

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The other type of parallelism available to DL models is inter-operator parallelism, which assigns different operators of the model’s execution graph to execute on distributed devices in a <strong>pipeline fashion</strong> (a.k.a.</p>

[原文第 4 页](../markdown/11-AlpaServe.md#p4) · [回看原理](#11-k02) · [返回本题](#11-s150)

</details>

<a id="11-s446"></a>

**补446　把同一个矩阵乘法按列拆到多张卡属于哪种并行？**

- A. 算子内
- B. 模型热替换
- C. 算子间
- D. 纯请求复制

<details>
<summary>核对答案与原文</summary>

**答案 A**　拆分发生在单次算子内部。

<p lang="en">At a high level, distributed execution of deep learning models can be classified into <strong>two categories: intra</strong>-operator parallelism and inter-operator parallelism [56].</p>

[原文第 4 页](../markdown/11-AlpaServe.md#p4) · [回看原理](#11-k02) · [返回本题](#11-s446)

</details>

<a id="11-s447"></a>

**补447　前四层在卡甲、后四层在卡乙，不同请求分阶段推进属于什么？**

- A. 流水线并行
- B. 纯缓存压缩
- C. 单算子内切分
- D. 全量模型复制

<details>
<summary>核对答案与原文</summary>

**答案 A**　按层边界切开计算图，前后阶段可处理不同请求。

<p lang="en">The other type of parallelism available to DL models is inter-operator parallelism, which assigns different operators of the model’s execution graph to execute on distributed devices in a <strong>pipeline fashion</strong> (a.k.a.</p>

[原文第 4 页](../markdown/11-AlpaServe.md#p4) · [回看原理](#11-k02) · [返回本题](#11-s447)

</details>

### 3. 怎样判断排队收益能否抵消成本？　[回看原理](#11-k03)

<a id="11-s145"></a>

**补145　核心权衡是哪两项？**

- A. 磁盘容量与日志长度
- B. 并行开销与复用降延迟收益
- C. 准确率与词表长度
- D. 一致性与事务隔离

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Our work reveals a <strong>fundamental trade-off</strong> between the overhead introduced by model parallelism and the opportunity to exploit statistical multiplexing to reduce serving latency in the presence of bursty workloads.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k03) · [返回本题](#11-s145)

</details>

<a id="11-s443"></a>

**补443　并行使执行多花 4 毫秒但少排队 12 毫秒，端到端时间怎样变化？**

- A. 减少 8 毫秒
- B. 减少 16 毫秒
- C. 不变
- D. 增加 8 毫秒

<details>
<summary>核对答案与原文</summary>

**答案 A**　时间变化为 4 减 12，等于负 8 毫秒。

<p lang="en">Our work reveals a <strong>fundamental trade-off</strong> between the overhead introduced by model parallelism and the opportunity to exploit statistical multiplexing to reduce serving latency in the presence of bursty workloads.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k03) · [返回本题](#11-s443)

</details>

<a id="11-s444"></a>

**补444　本来几乎不用排队，分片额外产生通信且执行没有加速，延迟会怎样？**

- A. 固定不变
- B. 降为零
- C. 增加
- D. 减半

<details>
<summary>核对答案与原文</summary>

**答案 C**　没有排队收益时，额外开销无法被抵消。

<p lang="en">Our work reveals a <strong>fundamental trade-off</strong> between the overhead introduced by model parallelism and the opportunity to exploit statistical multiplexing to reduce serving latency in the presence of bursty workloads.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k03) · [返回本题](#11-s444)

</details>

### 4. 为什么模型放置与切分要一起选？　[回看原理](#11-k04)

<a id="11-s146"></a>

**补146　系统联合决定什么？**

- A. 模型放置与并行方式
- B. 分词器与词表
- C. 标签与损失函数
- D. 梯度与学习率

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We explore the new trade-off space and present a novel serving system, AlpaServe, that determines an efficient strategy for <strong>placing and parallelizing</strong> collections of large deep learning models across a distributed cluster.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k04) · [返回本题](#11-s146)

</details>

<a id="11-s148"></a>

**补148　模型放置算法主要由什么引导？**

- A. 编译器语法树
- B. 模拟器
- C. 人工固定映射
- D. 随机哈希

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We design an iterative <strong>simulator-guided</strong> model placement algorithm 2https://github.com/alpa-projects/mms to optimize the colocation of models and a group partition algorithm to search for the best way to partition the cluster into disjoint model-parallel groups.</p>

[原文第 3 页](../markdown/11-AlpaServe.md#p3) · [回看原理](#11-k04) · [返回本题](#11-s148)

</details>

<a id="11-s448"></a>

**补448　搜索设备组划分时，论文目标把集群切成什么？**

- A. 按词表分组
- B. 单一请求队列
- C. 互不重叠的设备组
- D. 每组都含全部设备

<details>
<summary>核对答案与原文</summary>

**答案 C**　设备先划分为组，再决定模型如何在组内放置和并行。

<p lang="en">We design an iterative simulator-guided model placement algorithm 2https://github.com/alpa-projects/mms to optimize the colocation of models and a <strong>group partition algorithm</strong> to search for the best way to partition the cluster into disjoint model-parallel groups.</p>

[原文第 3 页](../markdown/11-AlpaServe.md#p3) · [回看原理](#11-k04) · [返回本题](#11-s448)

</details>

<a id="11-s449"></a>

**补449　算法 1 默认束宽 k 为多少？**

- A. 8
- B. 16
- C. 1
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 C**　默认每轮保留一个最高评分候选，体现贪心搜索。

<p lang="en">Input: Model list M, device group list G, group parallel configurations P, workload W, <strong>beam size k (default</strong> = 1). Output: The model selection best_sel.</p>

[原文第 9 页](../markdown/11-AlpaServe.md#p9) · [回看原理](#11-k04) · [返回本题](#11-s449)

</details>

<a id="11-s450"></a>

**补450　候选模型放置方案超出显存，按算法 1 应怎样？**

- A. 直接选为最优
- B. 强制所有请求达标
- C. 忽略容量
- D. 不纳入可行候选

<details>
<summary>核对答案与原文</summary>

**答案 D**　先检查容量，再模拟可行方案的 SLO。

<p lang="en">mparallelized ←parallelize(m,g, p) sel′ ←sel.add_model_to_group(mparallelized,g) if sel′ <strong>is in memory constraint</strong> then sel′.slo_attainment ←simulate(sel′,W) new_sels.append(sel′) if new_sels = /0 then break beam_sels ←top-k_SLO_attainment(new_sels) sel∗←pick_highest_SLO_attainment(beam_sels) if sel∗.slo_att &gt; best_sel.slo_att then best_sel ←sel∗ return best_sel an arbitrary arrival distribution.</p>

[原文第 9 页](../markdown/11-AlpaServe.md#p9) · [回看原理](#11-k04) · [返回本题](#11-s450)

</details>

<a id="11-s451"></a>

**补451　算法 1 每轮按什么保留前 k 个方案？**

- A. 层数总和
- B. 机器编号
- C. 模拟的时限达标率
- D. 模型名称长度

<details>
<summary>核对答案与原文</summary>

**答案 C**　算法以实际服务目标评分，而非简单最小化卡数。

<p lang="en">mparallelized ←parallelize(m,g, p) sel′ ←sel.add_model_to_group(mparallelized,g) if sel′ is in memory constraint then sel′.slo_attainment ←simulate(sel′,W) new_sels.append(sel′) if new_sels = /0 then break beam_sels ←<strong>top-k_SLO_attainment</strong>(new_sels) sel∗←pick_highest_SLO_attainment(beam_sels) if sel∗.slo_att &gt; best_sel.slo_att then best_sel ←sel∗ return best_sel an arbitrary arrival distribution.</p>

[原文第 9 页](../markdown/11-AlpaServe.md#p9) · [回看原理](#11-k04) · [返回本题](#11-s451)

</details>

<a id="11-s454"></a>

**补454　模型数量不变但流量分布大幅改变，哪项决策最值得重新评估？**

- A. 训练标签定义
- B. 模型副本放置和并行度
- C. 词表编码规则
- D. 模型激活函数

<details>
<summary>核对答案与原文</summary>

**答案 B**　服务规划使用负载特征，流量改变后原放置不一定合适。

<p lang="en">We explore the new trade-off space and present a novel serving system, AlpaServe, that determines an efficient strategy for <strong>placing and parallelizing</strong> collections of large deep learning models across a distributed cluster.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k04) · [返回本题](#11-s454)

</details>

### 5. 怎样才算服务成功？　[回看原理](#11-k05)

<a id="11-s147"></a>

**补147　SLO attainment 指什么？**

- A. 模型加载成功率
- B. 设备忙碌时间比例
- C. 平均缓存命中率
- D. 在时限内完成的请求比例

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">AlpaServe takes a cluster resource specification, a set of models, and a periodic workload profile; it then partitions and places the models and schedules the requests to optimize SLO attainment (i.e., the <strong>percentage of requests</strong> served within SLO).</p>

[原文第 3 页](../markdown/11-AlpaServe.md#p3) · [回看原理](#11-k05) · [返回本题](#11-s147)

</details>

<a id="11-s152"></a>

**补152　在超过 99% 请求满足延迟约束时，AlpaServe 生产负载实验支持的请求速率最高达到基线的多少倍？**

- A. 100 倍
- B. 30 倍
- C. 2 倍
- D. 10 倍

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Evaluation results on production workloads show that AlpaServe can process requests at up to <strong>10× higher</strong> rates or 6× more burstiness while staying within latency constraints for more than 99% of requests.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k05) · [返回本题](#11-s152)

</details>

<a id="11-s153"></a>

**补153　在超过 99% 请求满足延迟约束时，AlpaServe 生产负载实验可容忍的突发程度最高达到基线的多少倍？**

- A. 12 倍
- B. 20 倍
- C. 6 倍
- D. 60 倍

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Evaluation results on production workloads show that AlpaServe can process requests at up to 10× higher rates or <strong>6× more</strong> burstiness while staying within latency constraints for more than 99% of requests.</p>

[原文第 2 页](../markdown/11-AlpaServe.md#p2) · [回看原理](#11-k05) · [返回本题](#11-s153)

</details>

<a id="11-s154"></a>

**补154　为单独观察模型并行收益，除第 6.5 节外实验关闭了什么？**

- A. 请求调度
- B. 批处理
- C. 模型放置
- D. 并行执行

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">To isolate the benefits of model parallelism and make the results more explainable, we decide to <strong>disable any batching</strong> in this paper except for the experiments in §6.5.</p>

[原文第 10 页](../markdown/11-AlpaServe.md#p10) · [回看原理](#11-k05) · [返回本题](#11-s154)

</details>

<a id="11-s441"></a>

**补441　1000 个请求中有 35 个未在时限内完成，SLO 达标率是多少？**

- A. 3.5%
- B. 96.5%
- C. 65%
- D. 99.65%

<details>
<summary>核对答案与原文</summary>

**答案 B**　达标数为 965，除以 1000。

<p lang="en">AlpaServe takes a cluster resource specification, a set of models, and a periodic workload profile; it then partitions and places the models and schedules the requests to optimize SLO attainment (i.e., the <strong>percentage of requests</strong> served within SLO).</p>

[原文第 3 页](../markdown/11-AlpaServe.md#p3) · [回看原理](#11-k05) · [返回本题](#11-s441)

</details>

<a id="11-s442"></a>

**补442　甲方案 90 个请求中 81 个达标，乙方案 200 个中 174 个达标，哪个达标率高？**

- A. 乙
- B. 无法比较
- C. 相等
- D. 甲

<details>
<summary>核对答案与原文</summary>

**答案 D**　甲为 90%，乙为 87%，不能只比完成数量。

<p lang="en">AlpaServe takes a cluster resource specification, a set of models, and a periodic workload profile; it then partitions and places the models and schedules the requests to optimize SLO attainment (i.e., the <strong>percentage of requests</strong> served within SLO).</p>

[原文第 3 页](../markdown/11-AlpaServe.md#p3) · [回看原理](#11-k05) · [返回本题](#11-s442)

</details>

<a id="11-s453"></a>

**补453　为什么多数实验关闭批处理？**

- A. 批处理绝不可能兼容
- B. 只能在 CPU 批处理
- C. 无法同时接收请求
- D. 分离模型并行带来的收益

<details>
<summary>核对答案与原文</summary>

**答案 D**　控制其他运行时策略能使比较更容易解释。

<p lang="en">To isolate the benefits of model parallelism and make the results more explainable, we decide to <strong>disable any batching</strong> in this paper except for the experiments in §6.5.</p>

[原文第 10 页](../markdown/11-AlpaServe.md#p10) · [回看原理](#11-k05) · [返回本题](#11-s453)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
