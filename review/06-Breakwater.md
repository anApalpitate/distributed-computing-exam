# 06　Breakwater：微秒级 RPC 的过载控制

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/06-Breakwater.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/06-Breakwater.md)

[Overload Control for µs-scale RPCs with Breakwater](../essays/%E6%96%87%E7%8C%AE6%20OSDI_Overload%20Control%20for%20%C2%B5s-scale%20RPCs%20with%20Breakwater.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**在客户端发出请求前，由服务端按排队时延发放信用（credit）。** 请求捎带需求，响应捎带信用，减少专用控制消息。发多一点可避免空闲，过量时以主动队列管理（AQM）兜底。要和 eRPC 区分：这里控制服务入口的请求负载，重点保护长尾延迟。

## 第二层　原理讲解

<a id="06-k01"></a>

### 1. 为什么服务器收到了再拒绝可能已经太迟？

一项请求只需几微秒时，接收、解析、拒绝和回复也可能花掉相近时间。若涌进来大量最终要被拒绝的请求，CPU 可能忙着拒绝，成功完成的工作反而下降。上游一次调用还可能同时等待许多下游，只要其中一个太慢，就会拖累整体。理想做法是让多余的工作尽早停在客户端。〔第 2–5 页〕

<a id="06-k02"></a>

### 2. 负载反馈为什么观察等待时间？

一台机器可能利用率已经接近百分之百，却仍能及时处理每个请求。反过来，服务时间差异很大时，同样长的队列也可能有完全不同的等待时间。Breakwater 观察服务器端的排队延迟，并用服务目标推导出一个希望保持的等待水平。这样反馈量和用户关心的时延有更直接的关系。〔第 6–7 页〕

<a id="06-k03"></a>

### 3. 信用怎样形成反馈循环？

客户端告诉服务端还有多少工作，希望得到发送许可。服务端利用响应顺便发回信用，客户端消耗信用发出新请求。总预算按周期调整：排队低于目标时逐步增加，过高时按比例减小，给积压工作留出消化时间。专门控制消息仍可使用，但捎带信息能降低常见路径的额外通信。〔第 6–8 页〕

**同学补充 · 例解**　乘性减少有下限。假设信用总量为 100，按排队延迟算出的保留比例只有 0.2。公式取它和 0.5 中较大者，所以本轮剩 50 份信用。这个下限限制单轮降幅，下一轮仍可继续减。〔第 7 页，式 (2)〕

<a id="06-k04"></a>

### 4. 客户还没用完信用，为什么允许超额发放？

若每个客户端恰好需要多少就只能拿多少，需求突然升高时必须等待下一次许可，而某些已发许可可能闲置不用。系统适度预判需求，让部分客户端有余量。这样能更快利用空出的服务能力，代价是多个客户端可能同时用完额外名额，造成瞬间拥堵。〔第 7–8 页〕

<a id="06-k05"></a>

### 5. 超发以后如何控制最坏情况？

把正常调节和紧急保护分开考虑。正常情况下由信用限制入口；若等待时间超过从服务目标推导出的阈值，服务端的延迟型 AQM 可以丢弃部分请求，阻止队列继续积压。放宽阈值可能减少丢弃，但会容忍更长等待。观察效果时需要同时看成功吞吐量和尾延迟。〔第 7–9 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。服务端依据排队延迟分发信用。需求推测提高利用率，捎带控制信息降低成本，主动队列管理应对瞬时过载。 [原文第 7 页](../markdown/06-Breakwater.md#p7) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 服务端为什么会越忙反而做得越少</summary>

客户端报告需求 → 服务器测量排队 → 调整并回送信用 → 突发时保护队列

**画一条等待队伍**　服务器每秒最多认真做完 100 个请求，突然每秒来了 140 个。若来者不拒，每秒就多积压 40 个，后来的人即使只需很短的服务，也会先排很长的队。把响应时间拆开，可以看到网络来回、排队、真正执行这三部分。Breakwater 关注的是其中能够反映服务器拥堵的那部分等待。

**平均数为什么会骗人**　设 100 个请求里 98 个用 1 毫秒，另外两个要 100 毫秒。均值不到 3 毫秒，但最慢的一批体验很差。第 99 百分位常写作 P99，把时间从小到大排，第 99 个已经是 100 毫秒。若打开一个首页需要几十个子服务全都返回，任何一项拖延都会阻挡整页显示，这就是扇出放大尾延迟。

**拒绝请求也有成本**　工作人员即使拒绝办理，仍要拆信、看清内容、回复拒绝。普通长任务中这点时间可以忽略；任务本身只要几微秒时，光拒绝就可能耗掉大部分精力。于是要在发出前控制数量。有效吞吐只关心真正完成的有用请求，收到的包越多不代表有效吞吐越高。

**把信用理解成入场券**　客户端有工作想做称为需求，服务端同意它发出多少称为信用。十个客户端都能看到自己的队伍，只有服务端能看到大家汇到一起后的压力。它掌管总额度，再分给客户端。携带新需求的请求和携带新额度的响应都利用原本就要发送的消息，这叫捎带。

**控制回路怎样运转**　先给队伍等待时间设一个目标。每隔一个网络往返周期测量实际等待，低于目标就试着多放固定数量的人；过高就按比例收紧，而且一轮不会直接砍到零。加得谨慎可以探索余量，减得迅速有助于停止堆积。新命令传到客户端以前，旧请求仍在路上，所以效果不会立刻出现。

**为什么还需要最后一道保护**　如果服务端只按已经报告的需求发票，一个刚变忙的客户端要先报告、再等一轮才能拿到额度。服务器空闲时可以预先多给一点，但大家同时使用备用额度就会导致短期突发。主动队列管理检查等待是否超过丢弃阈值，必要时丢弃部分请求，让服务端先恢复。这与平时根据排队目标调整额度的控制环节相互配合。

</details>

<details>
<summary>概念与易混点 · 当拒绝请求也很贵，如何阻止服务端过载？</summary>

微秒级服务可能刚花完解析和丢弃请求的成本，就已接近真正完成一次请求所需的时间。Breakwater 把准入控制提前到客户端发送之前，尽量减少到达服务器的无效工作。

**信用**　客户端拿到服务端授予的发送额度后再发请求。信用池总量 Ctotal 控制整体并发，Cissued 表示已经发出去的额度。

**排队延迟**　从请求到达服务器到开始处理的等待时间。它更直接地反映服务端积压，端到端延迟还会混入网络往返时间。

**需求推测**　负载较轻时，先假设部分客户端仍可能有新工作，额外授予一些额度，让下一次突发少等一次控制消息。

**测量并调节**　每个网络 RTT 比较实测延迟与目标。低于目标时给信用总量加一个固定增量；超过目标时按过载程度乘以缩减系数。

**捎带反馈**　客户端把未满足的需求放入 RPC 请求，服务器尽量把新信用放入响应。没有合适响应可捎带时，也可单独发送信用消息。

**处理突发**　额外信用可能同时被多个客户端用掉。若队列等待时间过长，主动队列管理会丢弃部分请求，避免积压继续扩大。

**信用池算例**　假设当前有 100 份信用，每轮加 5 份。连续两轮低于目标就增至 110。若随后按 0.8 的系数缩减，就剩 88。数字用于演示加性增加和乘性减少的区别。

**和 eRPC 区分**　eRPC 的会话信用约束未确认包数。Breakwater 依据服务端排队情况管理请求准入。前者关心传输，后者关心服务器能否及时处理。

</details>

<details>
<summary>自测 · 只靠服务端在队尾丢包，为什么吞吐可能越来越差？</summary>

接收、解析和拒绝本身占用 CPU。过载时无效工作会挤占真正处理请求的时间。

</details>

对照练习　[补072](#06-s072) · [补077](#06-s077) · [补078](#06-s078) · [补082](#06-s082) · [补371](#06-s371) · [补372](#06-s372) · [补373](#06-s373)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="06-q01"></a>

**1. 微秒级服务为何强调发送前控制？**

- A. 客户端一定知道未来负载
- B. 短请求不会排队
- C. 接收并丢弃的代价接近服务本身
- D. 网络完全不会丢包

<details>
<summary>查看答案与依据 · 06-q01</summary>

### 06-q01　**答案 C**

拒绝也消耗稀缺的 CPU 时间。若全部留给服务器拒绝，过载时仍可能没有足够资源处理有效请求。

[原文第 2–5 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k01) · [重答本题](#06-q01)

</details>

<a id="06-q02"></a>

**2. 论文主要依据哪项反馈调整总信用？**

- A. 排队请求的数量
- B. 客户端测得的端到端延迟
- C. 服务端测得的排队时延
- D. 服务端实际执行一次请求的时间

<details>
<summary>查看答案与依据 · 06-q02</summary>

### 06-q02　**答案 C**

队长忽略不同任务的处理成本。排队时延能反映新请求实际上要等多久。

[原文第 6–7 页](../markdown/06-Breakwater.md#p6) · [回看原理](#06-k02) · [重答本题](#06-q02)

</details>

<a id="06-q03"></a>

**3. 排队持续超过目标时，系统通常怎样改动总信用？**

- A. 乘性增加
- B. 每轮固定减去一个
- C. 乘性减少
- D. 保持不变，只改变客户端超时

<details>
<summary>查看答案与依据 · 06-q03</summary>

### 06-q03　**答案 C**

反馈方向应抑制新负载；低于目标时才适合加性提高总预算。

[原文第 6–8 页](../markdown/06-Breakwater.md#p6) · [回看原理](#06-k03) · [重答本题](#06-q03)

</details>

<a id="06-q04"></a>

**4. 信用超额发放主要缓解什么？**

- A. 重传产生重复请求
- B. 多个客户端的时钟偏差
- C. 需求变化与许可返回之间的空档
- D. 交换机按流分配带宽不均

<details>
<summary>查看答案与依据 · 06-q04</summary>

### 06-q04　**答案 C**

超额发放提高利用率，但无法保证绝不排队。它以短时超载风险换取更快响应。

[原文第 7–8 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k04) · [重答本题](#06-q04)

</details>

<a id="06-q05"></a>

**5. 突发流量使等待越过保护阈值，谁直接处理积压风险？**

- A. 服务端延迟型 AQM
- B. 客户端请求重试
- C. 服务端只等下轮信用调整
- D. 客户端增加在途请求上限

<details>
<summary>查看答案与依据 · 06-q05</summary>

### 06-q05　**答案 A**

AQM 是超额发放后的保护措施，常规入口控制仍由信用负责。

[原文第 7–9 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k05) · [重答本题](#06-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么服务器收到了再拒绝可能已经太迟？　[回看原理](#06-k01)

<a id="06-s071"></a>

**补071　Breakwater 主要处理什么问题？**

- A. 模型量化
- B. 数据分区倾斜
- C. 事务死锁
- D. 微秒级 RPC 过载

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">We present Breakwater, an <strong>overload control scheme</strong> that can prevent overload in microsecond-scale services through a new, server-driven admission control scheme that issues credits based on server-side queueing delay.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k01) · [返回本题](#06-s071)

</details>

<a id="06-s073"></a>

**补073　短 RPC 下频繁拒绝请求为何代价高？**

- A. 必须同步全部副本
- B. 需要写磁盘日志
- C. 必须重新编译服务
- D. 丢弃成本接近处理成本

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">In this paper, we consider the challenging case of microsecond-scale RPCs, where the <strong>cost of communicating</strong> information and dropping a request is similar to the cost of processing a request.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k01) · [返回本题](#06-s073)

</details>

<a id="06-s371"></a>

**补371　一次前端请求等十个微服务全返回，哪项最可能决定完成时刻？**

- A. 第一个发出的请求
- B. 最慢响应
- C. 平均包长
- D. 最快响应

<details>
<summary>核对答案与原文</summary>

**答案 B**　高扇出把慢请求的影响放大，最后完成的分支决定汇合时间。

<p lang="en"> RPCs with Breakwater Inho Cho Ahmed Saeed Joshua Fried Seo Jin Park Mohammad Alizadeh Adam Belay MIT CSAIL Abstract Modern datacenter applications are composed of hundreds of microservices with <strong>high degrees of fanout</strong>.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k01) · [返回本题](#06-s371)

</details>

<a id="06-s384"></a>

**补384　为什么只在服务器收到请求后大量拒绝仍可能拖垮微秒级服务？**

- A. 拒绝会复制模型
- B. 拒绝必定触发选主
- C. 拒绝一定写磁盘
- D. 拒绝占用宝贵处理周期

<details>
<summary>核对答案与原文</summary>

**答案 D**　短请求的正常服务成本很低，丢弃开销也可能与之相当。

<p lang="en">In this paper, we consider the challenging case of microsecond-scale RPCs, where the <strong>cost of communicating</strong> information and dropping a request is similar to the cost of processing a request.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k01) · [返回本题](#06-s384)

</details>

### 2. 负载反馈为什么观察等待时间？　[回看原理](#06-k02)

<a id="06-s075"></a>

**补075　决定信用发放的主要信号是什么？**

- A. 历史文件大小
- B. 客户端缓存命中率
- C. 服务端排队延迟
- D. 链路跳数

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We present Breakwater, an overload control scheme that can prevent overload in microsecond-scale services through a new, server-driven admission control scheme that issues credits based on <strong>server-side queueing delay</strong>.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k02) · [返回本题](#06-s075)

</details>

<a id="06-s383"></a>

**补383　网络路径变长但服务器队列仍短，哪项信号最能区分网络慢与服务端积压？**

- A. 完整往返时间
- B. 总连接数
- C. 客户端地域
- D. 服务器本地等待时间

<details>
<summary>核对答案与原文</summary>

**答案 D**　本地排队延迟聚焦服务端等待，不直接把传输耗时算进去。

<p lang="en">We present Breakwater, an overload control scheme that can prevent overload in microsecond-scale services through a new, server-driven admission control scheme that issues credits based on <strong>server-side queueing delay</strong>.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k02) · [返回本题](#06-s383)

</details>

### 3. 信用怎样形成反馈循环？　[回看原理](#06-k03)

<a id="06-s072"></a>

**补072　服务端多久根据信号更新一次信用总量？**

- A. 每个网络 RTT
- B. 每天
- C. 每秒
- D. 每次连接结束

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en"><strong>Every network RTT</strong>, Breakwater updates Ctotal based on the measured queuing delay (dm). If dm is less than dt, Breakwater increases Ctotal additively.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s072)

</details>

<a id="06-s074"></a>

**补074　谁主导准入控制？**

- A. 服务端
- B. DNS 节点
- C. 交换机
- D. 客户端

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We present Breakwater, an overload control scheme that can prevent overload in microsecond-scale services through a new, <strong>server-driven admission</strong> control scheme that issues credits based on server-side queueing delay.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k03) · [返回本题](#06-s074)

</details>

<a id="06-s077"></a>

**补077　实测排队延迟低于目标时，信用总量如何调整？**

- A. 保持不变
- B. 清零
- C. 加性增加
- D. 乘性减少

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">If dm is less than dt, Breakwater <strong>increases Ctotal additively</strong>. Ctotal ←Ctotal +A (1) Otherwise, it decreases Ctotal multiplicatively, proportional to the level of overload.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s077)

</details>

<a id="06-s078"></a>

**补078　客户端需求信息通过什么传递？**

- A. 定期广播
- B. 独立控制连接
- C. 写入共享文件
- D. 捎带在请求中

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Moreover, it <strong>piggybacks</strong> client-side demand information in RPC requests and credits in RPC responses. To cope with the occasional bursts in load caused by demand speculation, Breakwater drops requests when overloaded using active queue management.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k03) · [返回本题](#06-s078)

</details>

<a id="06-s079"></a>

**补079　服务端信用如何低成本返回？**

- A. 写入分布式锁
- B. 捎带在响应中
- C. 独立 UDP 广播
- D. 发送心跳包

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Moreover, it piggybacks client-side demand information in RPC requests and <strong>credits in RPC responses</strong>. To cope with the occasional bursts in load caused by demand speculation, Breakwater drops requests when overloaded using active queue management.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k03) · [返回本题](#06-s079)

</details>

<a id="06-s082"></a>

**补082　排队延迟超过目标时，信用总量如何调整？**

- A. 固定翻倍
- B. 直接清零
- C. 乘性减少
- D. 加性增加

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Ctotal ←Ctotal +A (1) Otherwise, it <strong>decreases Ctotal multiplicatively</strong>, proportional to the level of overload. Ctotal ←Ctotal ·max(1.0-β· dm -dt dt ,0.5) (2) Note that A controls the overcommitment and aggressiveness of the generation of credits.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s082)

</details>

<a id="06-s084"></a>

**补084　信用池中的 Cissued 表示什么？**

- A. 累计丢包数
- B. 当前已发给客户端的信用数
- C. 等待处理的字节数
- D. 客户端总数

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">The number of overcommitted credits per client (Coc) is based on the number of clients (nc), the total number of credits in the credit pool (Ctotal), and the total number of credits presently issued to clients (<strong>Cissued</strong>).</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s084)

</details>

<a id="06-s372"></a>

**补372　信用总量 80，每轮固定增量 4，连续三轮低于目标后为多少？**

- A. 92
- B. 96
- C. 84
- D. 320

<details>
<summary>核对答案与原文</summary>

**答案 A**　加性增长每轮加 4，共加 12。

<p lang="en">If dm is less than dt, Breakwater <strong>increases Ctotal additively</strong>. Ctotal ←Ctotal +A (1) Otherwise, it decreases Ctotal multiplicatively, proportional to the level of overload.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s372)

</details>

<a id="06-s373"></a>

**补373　总信用为 100，按论文公式算出的保留比例为 0.2，应用下限保护后还剩多少信用？**

- A. 50
- B. 80
- C. 0
- D. 20

<details>
<summary>核对答案与原文</summary>

**答案 A**　保留比例取 max(0.2, 0.5)＝0.5，故 100 × 0.5＝50。

<p lang="en">Ctotal ←Ctotal +A (1) Otherwise, it <strong>decreases Ctotal multiplicatively</strong>, proportional to the level of overload. Ctotal ←Ctotal ·max(1.0-β· dm -dt dt ,0.5) (2) Note that A controls the overcommitment and aggressiveness of the generation of credits.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s373)

</details>

<a id="06-s374"></a>

**补374　控制系统对队列积压敏感程度的参数是哪一个？**

- A. 包序号
- B. Cissued
- C. 客户端数
- D. β

<details>
<summary>核对答案与原文</summary>

**答案 D**　β 影响过载时乘性减少的幅度。

<p lang="en">On the other hand, <strong>β controls</strong> the sensitivity of Breakwater to queue build-up. We explain how we select A and β in the next section.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s374)

</details>

<a id="06-s375"></a>

**补375　希望低延迟时更积极地增加信用，直接调大哪个参数？**

- A. 当前队列长度
- B. 平均包长
- C. 重传次数
- D. A

<details>
<summary>核对答案与原文</summary>

**答案 D**　A 是低于目标时每轮增加的额度。

<p lang="en">Ctotal ←Ctotal ·max(1.0-β· dm -dt dt ,0.5) (2) Note that <strong>A controls the overcommitment</strong> and aggressiveness of the generation of credits. On the other hand, β controls the sensitivity of Breakwater to queue build-up.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s375)

</details>

<a id="06-s376"></a>

**补376　Ctotal 最准确代表什么？**

- A. 已丢弃请求数
- B. 响应包大小
- C. 当前客户端数
- D. 全局信用池规模

<details>
<summary>核对答案与原文</summary>

**答案 D**　它描述服务器愿意承担的总负载，与已发额度不同。

<p lang="en">A Breakwater server manages a <strong>global pool of credits</strong> (Ctotal) that is then distributed to individual clients. Ctotal represents the load the server can handle while maintaining its SLO.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s376)

</details>

<a id="06-s377"></a>

**补377　总量 120，已发 95，二者差额是多少？**

- A. 120
- B. 215
- C. 95
- D. 25

<details>
<summary>核对答案与原文</summary>

**答案 D**　差额是总量减去已发量，不等于单个客户端必得额度。

<p lang="en">The number of overcommitted credits per client (Coc) is based on the number of clients (nc), the total number of credits in the credit pool (Ctotal), and the total number of credits presently issued to clients (<strong>Cissued</strong>).</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s377)

</details>

<a id="06-s379"></a>

**补379　没有适合捎带信用的响应时，论文仍允许什么？**

- A. 永久停止通信
- B. 单独发送信用消息
- C. 客户端无限自授信用
- D. 删除所有会话

<details>
<summary>核对答案与原文</summary>

**答案 B**　捎带是减少开销的优先方式，不是唯一途径。

<p lang="en"><strong>Explicit credit messages are</strong> only generated when piggybacking is not possible (i.e., server has no messages bound for the client). When Ctotal decreases, the server does not issue additional credits to the clients, or if the clients have unused credits, the server sends negative credits to revoke the credits issued earlier.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k03) · [返回本题](#06-s379)

</details>

<a id="06-s381"></a>

**补381　服务器想知道客户端还有多少待发工作，应重点读取什么？**

- A. 响应里的信用字段
- B. 网卡型号
- C. 请求携带的需求字段
- D. 副本版本号

<details>
<summary>核对答案与原文</summary>

**答案 C**　需求从客户端流向服务器，信用方向相反。

<p lang="en">Moreover, it <strong>piggybacks</strong> client-side demand information in RPC requests and credits in RPC responses. To cope with the occasional bursts in load caused by demand speculation, Breakwater drops requests when overloaded using active queue management.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k03) · [返回本题](#06-s381)

</details>

### 4. 客户还没用完信用，为什么允许超额发放？　[回看原理](#06-k04)

<a id="06-s076"></a>

**补076　服务端未过载时如何利用空闲容量？**

- A. 推测需求并多发信用
- B. 关闭空闲连接
- C. 主动丢弃新请求
- D. 停止发放信用

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">It engages in <strong>demand speculation</strong>, where it assumes clients have unmet demand and issues additional credits when the server is not overloaded. Moreover, it piggybacks client-side demand information in RPC requests and credits in RPC responses.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k04) · [返回本题](#06-s076)

</details>

<a id="06-s080"></a>

**补080　需求推测可能引发什么副作用？**

- A. 持久化丢失
- B. 数据副本冲突
- C. 短时负载突发
- D. 时钟不同步

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">To cope with the occasional <strong>bursts in load</strong> caused by demand speculation, Breakwater drops requests when overloaded using active queue management.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k04) · [返回本题](#06-s080)

</details>

<a id="06-s378"></a>

**补378　某客户端需求骤降且积攒过多未用信用，服务端可怎样做？**

- A. 永久保留原额度
- B. 关闭全局队列
- C. 撤回多余信用
- D. 复制旧响应

<details>
<summary>核对答案与原文</summary>

**答案 C**　已发额度也能调整，防止空闲客户端长期占用。

<p lang="en">Coc = max(Ctotal -Cissued nc ,1) (4) The server makes sure that each client does not have unused credits more than its (latest) demand plus Coc by <strong>revoking already issued</strong> credits if necessary.</p>

[原文第 7 页](../markdown/06-Breakwater.md#p7) · [回看原理](#06-k04) · [返回本题](#06-s378)

</details>

### 5. 超发以后如何控制最坏情况？　[回看原理](#06-k05)

<a id="06-s081"></a>

**补081　发生过载时用什么机制丢请求？**

- A. 一致性哈希
- B. 批量压缩
- C. 两阶段提交
- D. 主动队列管理

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">To cope with the occasional bursts in load caused by demand speculation, Breakwater drops requests when overloaded using <strong>active queue management</strong>.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k05) · [返回本题](#06-s081)

</details>

<a id="06-s083"></a>

**补083　需求骤增到容量 1.4 倍时，论文报告的收敛时间如何？**

- A. 不到 20 毫秒
- B. 超过 20 秒
- C. 约 200 毫秒
- D. 约 2 秒

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">When clients’ demand spikes unexpectedly to 1.4× capacity, Breakwater converges to stable performance in <strong>less than 20 ms</strong> with no congestion collapse while DAGOR and SEDA take 500 ms and 1.58 s to recover from congestion collapse, respectively.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k05) · [返回本题](#06-s083)

</details>

<a id="06-s380"></a>

**补380　接收线程发现排队延迟已超过 AQM 丢弃阈值，可能采取什么动作？**

- A. 增加报文副本
- B. 重做已完成请求
- C. 追加无限额度
- D. 在处理前丢弃请求

<details>
<summary>核对答案与原文</summary>

**答案 D**　主动丢弃给推测引起的突发提供保护。

<p lang="en">After parsing a request, AQM is performed, dropping requests if the current queueing delay is greater than the <strong>AQM drop threshold</strong>. If a request is not dropped, the receiver thread spawns a new thread for the request.</p>

[原文第 8 页](../markdown/06-Breakwater.md#p8) · [回看原理](#06-k05) · [返回本题](#06-s380)

</details>

<a id="06-s382"></a>

**补382　服务容量每秒 50 万次，若突发需求达到容量的 1.4 倍，峰值每秒有多少次请求？**

- A. 20 万次
- B. 50 万次
- C. 140 万次
- D. 70 万次

<details>
<summary>核对答案与原文</summary>

**答案 D**　1.4×50 万＝70 万，表示到达需求而非已完成吞吐。

<p lang="en">When clients’ demand spikes unexpectedly to <strong>1.4× capacity</strong>, Breakwater converges to stable performance in less than 20 ms with no congestion collapse while DAGOR and SEDA take 500 ms and 1.58 s to recover from congestion collapse, respectively.</p>

[原文第 2 页](../markdown/06-Breakwater.md#p2) · [回看原理](#06-k05) · [返回本题](#06-s382)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
