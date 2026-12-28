# 05　FaSST：基于双边数据报 RPC 的分布式事务

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/05-FaSST.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/05-FaSST.md)

[FaSST: Fast, Scalable and Simple Distributed Transactions with Two-Sided (RDMA) Datagram RPCs](../essays/%E6%96%87%E7%8C%AE5%20OSDI_FaSST_Fast%2C%20Scalable%20and%20Simple%20Distributed%20Transactions%20with%20Two-Sided%20%28RDMA%29%20Datagram%20RPCs.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**FaSST 采用双边 RDMA 数据报 RPC，让远端 CPU 就地执行操作。** 连接状态少，适合扩展到较多机器。用协程隐藏等待，乐观并发控制发现冲突，两阶段提交协调原子决定，主备复制提高可用性。不可靠传输并不意味着可以忽略丢包。

## 第二层　原理讲解

<a id="05-k01"></a>

### 1. 为什么愿意让远端 CPU 参与？

查询一张有冲突链的哈希表时，读完第一个桶才能知道下一次读哪个位置。单边远程读允许发起方绕过远端 CPU，但可能要连续发出多次相互依赖的网络请求。双边 RPC 将查找任务发送到数据所在机器，由远端线程在本地走完查找路径，再返回结果。它用远端计算换取更少的网络往返。〔第 2–4 页〕

<a id="05-k02"></a>

### 2. 机器增加时，连接状态为什么成为问题？

若每对通信端点都建立专用可靠连接，队列对等状态会随着通信伙伴数量增长。网卡片上存储有限，频繁访问放不下的状态会增加成本。FaSST 选择不可靠数据报，让一个端点服务多个目的地，减少按连接维护的状态。代价是可靠性处理需要在更高层重新考虑。〔第 5–7 页〕

<a id="05-k03"></a>

### 3. 一个线程怎样推进多笔事务？

事务甲发出读取请求后，需要等远端答复。协程可以主动让出执行权，同一线程转去处理事务乙，等甲的结果到达再恢复。多个协程还能共用线程的 RPC 端点，批量发送请求。这样增加的是等待期间可做的有用工作，单次网络传输的物理延迟仍然存在。〔第 8–10 页〕

**同学补充 · 例解**　批量提交会合并数据报吗？Doorbell batching 让 CPU 一次通知网卡处理多项发送工作，减少 CPU 发起的 PCIe 事务。若提交四个独立数据报，下层仍发送四个包。〔第 2、5 页〕

<a id="05-k04"></a>

### 4. 读到旧值后如何发现并发修改？

乐观并发控制先允许读取并记录版本，提交前锁定写集合并检查读集合。若此前读到的值已经被改写，继续提交可能让决策基于过时信息，此时应中止。再用两阶段提交协调多个参与者的决定，用主备复制保护状态。三个机制分别面对并发冲突、跨节点原子性与故障可用性。〔第 10–11 页〕

<a id="05-k05"></a>

### 5. 极少丢包能否视为可靠？

实验中丢包很少，这支持作者选择轻量的常见路径，却不能证明数据报永不丢失。论文设计会检测丢失的 RPC，并把罕见的通信失败转交给已有的机器故障恢复机制处理。这样的设计取舍依赖低丢包环境，若频繁触发重量级恢复，代价就可能抵消收益。〔第 8–9、11–12 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。通过双边不可靠数据报实现内存事务。将通信层的扩展性与事务层的并发控制、复制和持久化分开理解。 [原文第 11 页](../markdown/05-FaSST.md#p11) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 把数据库事务拆成几次网络来回</summary>

读取并锁定写集合 → 复查读取版本 → 复制恢复日志 → 更新并释放锁

**从一次远程内存访问开始**　普通网络编程中，远端 CPU 通常要运行接收代码。RDMA 允许网卡在适当授权和内存注册后直接搬运两台机器之间的数据。单边读写像拿到仓库指定位置的访问权，自己按地址取货。双边通信则是给仓库管理员发一张单子，由他按要求检查、拿货、回复。两种方式都可能用到 RDMA 硬件。

**真正麻烦的是下一步依赖上一步**　只读一个已知地址时，绕过对端 CPU 很诱人。但若库存记录必须先锁住，才能安全取值，客户端得先发一个原子操作并知道是否加锁成功，再发读取请求。两个动作之间隔着网络。把“尝试上锁，成功后取值”交给远端处理，一次来回就可能拿到结果。论文关心整笔事务用了几次来回。

**不可靠数据报意味着什么**　数据报是一条有边界的消息。传输方式不承诺每条都按时送到，发送方也不能仅凭发出动作确认业务成功。好处是少维护很多连接状态，在大量机器互相通信时更容易扩展。FaSST 依据论文环境里很少丢包的观察，用相对粗的超时发现异常，不能推导为所有网络都适用。

**一次购物涉及哪些集合**　读商品价格、会员等级和库存，最后只修改库存。读集合有三个键，写集合只有库存。库存先锁住，另外两个键在事务进行中可能改变。每个记录带着版本号，类似修订次数。验证时若发现价格从第 5 版变成第 6 版，本次扣款依据已经不可靠，应当中止并释放获得的锁。

**乐观为什么也用锁**　乐观的地方在于不预先把所有读过的数据锁到结束，而是事后检查它们有没有变化。对确定要写的记录仍可提前加锁，避免互相覆盖。检查通过后还要保存能恢复的日志，并把更新应用到副本。并发正确性和故障后能否找回结果是两种保证。

**协程和门铃各省了什么**　协程允许一条 CPU 线程暂停正在等网络的事务，换另一笔有活可做的事务。门铃是 CPU 通知网卡“有新工作了”的操作，把多个待发任务一起通知可以少跑几次设备总线。协程利用等待空档，批量按门铃减少提交成本，两者都不会自动把多笔数据库操作合为同一事务。

</details>

<details>
<summary>概念与易混点 · 为什么让远端 CPU 参与，分布式事务反而可能更快？</summary>

单边 RDMA 能直接访问远端内存，但一个事务需要查找记录、检查版本和加锁。若下一步操作依赖上一步返回的数据，客户端就要多次往返。FaSST 把相关逻辑送到数据所在的机器执行。

**双边数据报**　客户端发送请求，服务端 CPU 执行处理函数并回复。不可靠数据报减少连接状态，少量丢包仍需检测与处理。

**乐观并发控制**　先允许操作进行，再通过版本验证判断读取是否仍有效。论文的实现还会对准备写入的键加锁。

**主备复制**　主副本处理前台访问，备份保存恢复所需的信息。事务能否原子提交与机器故障后能否恢复是两项不同要求。

**读并加锁**　协调者向主副本请求记录。对写集合中的键，远端可在一次 RPC 内完成读取与加锁。发现冲突就中止并释放已获得的锁。

**验证**　对读过但没锁住的记录再次检查版本。若别的事务已修改它，本次计算依据的快照不再有效，不能直接提交。

**记录与写回**　验证通过后，协调者先复制提交所需的日志，再通知主副本更新数据并解锁。协程允许 CPU 在等待网络时推进其他事务。

**库存扣减**　两个人都想购买最后一件商品。一次 RPC 可以让服务器查库存并尝试锁住该记录。若锁已被另一个事务持有，后来的事务须中止或重试，不能依据旧库存继续扣减。

**低丢包率的含义**　论文依赖现代 RDMA 网络中丢包罕见这一观察，用粗粒度超时发现异常。数据报本身没有变成可靠传输，性能结论也依赖网络环境。

</details>

<details>
<summary>自测 · 为何分开执行远程原子加锁和读取可能吃亏？</summary>

客户端往往需要等加锁成功才读取值。双边 RPC 可让远端在一次请求内完成这两个相关动作。

</details>

对照练习　[补057](#05-s057) · [补061](#05-s061) · [补062](#05-s062) · [补067](#05-s067) · [补357](#05-s357) · [补358](#05-s358) · [补359](#05-s359)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="05-q01"></a>

**1. 哪种操作最能体现双边 RPC 的优势？**

- A. 已知地址的一次直接读取
- B. 单次覆盖一个地址固定的值
- C. 一次获取布局连续的完整记录
- D. 需要多次依赖前一步结果的指针访问

<details>
<summary>查看答案与依据 · 05-q01</summary>

### 05-q01　**答案 D**

指针追踪可以在远端一次处理完，已知地址的一次读取未必需要远端 CPU。

[原文第 2–4 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k01) · [重答本题](#05-q01)

</details>

<a id="05-q02"></a>

**2. 使用数据报主要缓解哪类扩展瓶颈？**

- A. 网卡维护大量连接状态的开销
- B. 键值对的序列化规则
- C. 持久化日志占用磁盘
- D. 事务中读写集合过大

<details>
<summary>查看答案与依据 · 05-q02</summary>

### 05-q02　**答案 A**

数据报可以让端点联系多个远端，改变的是通信状态的组织方式。

[原文第 5–7 页](../markdown/05-FaSST.md#p5) · [回看原理](#05-k02) · [重答本题](#05-q02)

</details>

<a id="05-q03"></a>

**3. FaSST 使用协程的直接收益是什么？**

- A. 保证不同事务绝不冲突
- B. 消除全部网络往返
- C. 在一笔事务等待时推进另一笔事务
- D. 省去所有日志写入

<details>
<summary>查看答案与依据 · 05-q03</summary>

### 05-q03　**答案 C**

协程隐藏等待，并不负责事务验证或持久化。

[原文第 8–10 页](../markdown/05-FaSST.md#p8) · [回看原理](#05-k03) · [重答本题](#05-q03)

</details>

<a id="05-q04"></a>

**4. 提交前检查读集合中的版本，主要是为了什么？**

- A. 发现读取后发生的并发修改
- B. 选出下一轮复制的主节点
- C. 将所有读锁转成写锁
- D. 判断消息是否在链路上损坏

<details>
<summary>查看答案与依据 · 05-q04</summary>

### 05-q04　**答案 A**

乐观验证检查事务所依赖的状态是否仍然有效。跨节点共同提交由提交协议处理。

[原文第 10–11 页](../markdown/05-FaSST.md#p10) · [回看原理](#05-k04) · [重答本题](#05-q04)

</details>

<a id="05-q05"></a>

**5. 如何理解论文中的低丢包率？**

- A. 正常路径可简化，异常仍要检测并恢复
- B. 可以省去事务的版本验证
- C. 超时就能安全地假定事务已提交
- D. 数据报因此提供可靠交付保证

<details>
<summary>查看答案与依据 · 05-q05</summary>

### 05-q05　**答案 A**

测试中罕见并不构成协议保证。FaSST 仍明确处理丢包场景。

[原文第 8–9、11–12 页](../markdown/05-FaSST.md#p8) · [回看原理](#05-k05) · [重答本题](#05-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么愿意让远端 CPU 参与？　[回看原理](#05-k01)

<a id="05-s057"></a>

**补057　FaSST 的核心通信方式是什么？**

- A. 单边 RDMA Read
- B. 共享文件轮询
- C. TCP 字节流
- D. 双边不可靠数据报 RPC

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">FaSST eschews onesided RDMA for fast RPCs using <strong>two-sided unreliable</strong> datagrams, which we show drop packets extremely rarely on modern RDMA networks.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k01) · [返回本题](#05-s057)

</details>

<a id="05-s058"></a>

**补058　单边 RDMA 的传统吸引力是什么？**

- A. 自动更新索引
- B. 绕过远端 CPU
- C. 提供事务回滚
- D. 保证跨机可串行化

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Existing RDMA-based transaction processing systems use one-sided RDMA primitives for their ability to <strong>bypass the remote CPU</strong>. This design choice brings several drawbacks.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k01) · [返回本题](#05-s058)

</details>

<a id="05-s069"></a>

**补069　TATP 测试中论文对比的主要系统是哪个？**

- A. Bigtable
- B. FaRM
- C. Spanner
- D. Dynamo

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">In comparison with published numbers, FaSST outperforms <strong>FaRM on the TATP</strong> benchmark by almost 2x while using close to half the hardware resources, and it outperforms DrTM+R on the SmallBank benchmark by around 1.7x without making data locality assumptions.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k01) · [返回本题](#05-s069)

</details>

<a id="05-s070"></a>

**补070　SmallBank 对比 DrTM+R 的加速约多少？**

- A. 1.7 倍
- B. 10 倍
- C. 4 倍
- D. 20 倍

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">In comparison with published numbers, FaSST outperforms FaRM on the TATP benchmark by almost 2x while using close to half the hardware resources, and it outperforms <strong>DrTM+R on the SmallBank</strong> benchmark by around 1.7x without making data locality assumptions.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k01) · [返回本题](#05-s070)

</details>

<a id="05-s357"></a>

**补357　读取并锁住同一记录时，双边 RPC 如何节约往返？**

- A. 取消互斥
- B. 远端一次处理读和锁
- C. 客户端先读后广播
- D. 不读取记录

<details>
<summary>核对答案与原文</summary>

**答案 B**　把依赖的操作放在服务端，避免客户端在两步间等待。

<p lang="en">The flexibility of RPCs allows us to <strong>read and lock keys in a single round trip</strong>. Achieving this with one-sided RDMA requires 2 round trips: one to lock the key using an ATOMIC operation, and one to read its value [7].</p>

[原文第 11 页](../markdown/05-FaSST.md#p11) · [回看原理](#05-k01) · [返回本题](#05-s357)

</details>

<a id="05-s363"></a>

**补363　FaSST 文中的无序键值存储基于什么？**

- A. Redis
- B. MICA
- C. HDFS
- D. SQLite

<details>
<summary>核对答案与原文</summary>

**答案 B**　论文在 MICA 基础上构建事务层。

<p lang="en">Our current implementation supports transactions on an unordered key-value store <strong>based on MICA</strong> [18], and maps 8-byte keys to opaque objects. We evaluate FaSST using three workloads: a transactional object store, a read-mostly OLTP benchmark called TATP, and a write-intensive OLTP benchmark called Small- Bank.</p>

[原文第 3 页](../markdown/05-FaSST.md#p3) · [回看原理](#05-k01) · [返回本题](#05-s363)

</details>

<a id="05-s364"></a>

**补364　实现使用的 8 字节键等于多少位？**

- A. 64
- B. 8
- C. 32
- D. 16

<details>
<summary>核对答案与原文</summary>

**答案 A**　一个字节为 8 位，因此键宽为 64 位。

<p lang="en">Our current implementation supports transactions on an unordered key-value store based on MICA [18], and maps <strong>8-byte keys</strong> to opaque objects. We evaluate FaSST using three workloads: a transactional object store, a read-mostly OLTP benchmark called TATP, and a write-intensive OLTP benchmark called Small- Bank.</p>

[原文第 3 页](../markdown/05-FaSST.md#p3) · [回看原理](#05-k01) · [返回本题](#05-s364)

</details>

<a id="05-s370"></a>

**补370　若以论文 TATP 对比中的 FaRM 吞吐为 100，FaSST 大致接近多少？**

- A. 1000
- B. 50
- C. 20
- D. 200

<details>
<summary>核对答案与原文</summary>

**答案 D**　这里接近两倍指该基准下相对已发表数据的比较。

<p lang="en">In comparison with published numbers, FaSST outperforms FaRM on the TATP benchmark by <strong>almost 2x</strong> while using close to half the hardware resources, and it outperforms DrTM+R on the SmallBank benchmark by around 1.7x without making data locality assumptions.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k01) · [返回本题](#05-s370)

</details>

### 2. 机器增加时，连接状态为什么成为问题？　[回看原理](#05-k02)

<a id="05-s068"></a>

**补068　多个核共享本地 NIC 队列对可能怎样？**

- A. 降低单核吞吐
- B. 自动增加带宽
- C. 消除所有排队
- D. 实现零延迟

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Second, the connection-oriented nature of current one-sided RDMA implementations typically requires CPU cores to <strong>share local NIC</strong> queue pairs for scalability [11], reducing local per-core RDMA throughput by several factors, and the net benefit of remote CPU bypass.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k02) · [返回本题](#05-s068)

</details>

<a id="05-s369"></a>

**补369　大集群里多个核争用本地队列对，哪项表现最可能先变差？**

- A. 事务记录精度
- B. 副本一致性定义
- C. 键的位宽
- D. 每核 RDMA 处理速率

<details>
<summary>核对答案与原文</summary>

**答案 D**　共享队列会引入争用，单核处理效率可能下降。

<p lang="en">Second, the connection-oriented nature of current one-sided RDMA implementations typically requires CPU cores to <strong>share local NIC</strong> queue pairs for scalability [11], reducing local per-core RDMA throughput by several factors, and the net benefit of remote CPU bypass.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k02) · [返回本题](#05-s369)

</details>

### 3. 一个线程怎样推进多笔事务？　[回看原理](#05-k03)

<a id="05-s065"></a>

**补065　协程主要用来隐藏哪种成本？**

- A. 网络等待
- B. 磁盘寻道
- C. 索引空间
- D. 时钟漂移

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Key features of FaSST’s RPCs include integration with coroutines for efficient network latency <strong>hiding</strong>, and optimizations such as Doorbell batching and message coalescing.</p>

[原文第 8 页](../markdown/05-FaSST.md#p8) · [回看原理](#05-k03) · [返回本题](#05-s065)

</details>

<a id="05-s066"></a>

**补066　Doorbell batching 在 RDMA 层对多个包做什么？**

- A. 复制到所有节点
- B. 转换成 TCP 流
- C. 保留独立的数据包
- D. 合并成一个包

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Note that Doorbell batching <strong>does not coalesce</strong> packets at the RDMA layer (i.e., it does not put multiple application-level requests in a single RDMA packet); Doorbell batching also does not add latency because we do it opportunistically, i.e., we do not wait for a batch of messages to accumulate.</p>

[原文第 5 页](../markdown/05-FaSST.md#p5) · [回看原理](#05-k03) · [返回本题](#05-s066)

</details>

<a id="05-s362"></a>

**补362　Doorbell 批处理直接减少哪种操作？**

- A. 数据库记录总数
- B. 副本数量
- C. 客户端请求数量
- D. CPU 发起的 PCIe 事务

<details>
<summary>核对答案与原文</summary>

**答案 D**　批量通知网卡减少提交开销，各数据报仍可保持独立。

<p lang="en">This is made possible by using RDMA’s datagram transport that provides scalability, and allows “Doorbell batching” which saves CPU cycles by reducing <strong>CPU-initiated PCIe</strong> bus transactions.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k03) · [返回本题](#05-s362)

</details>

<a id="05-s365"></a>

**补365　协程甲等待远程读时，同一线程可以怎样提升利用率？**

- A. 转去推进协程乙
- B. 关闭网卡
- C. 冻结全部事务
- D. 反复重启甲

<details>
<summary>核对答案与原文</summary>

**答案 A**　协程切换使等待与其他事务的工作重叠。

<p lang="en">Key features of FaSST’s RPCs include integration with coroutines for efficient network latency <strong>hiding</strong>, and optimizations such as Doorbell batching and message coalescing.</p>

[原文第 8 页](../markdown/05-FaSST.md#p8) · [回看原理](#05-k03) · [返回本题](#05-s365)

</details>

<a id="05-s366"></a>

**补366　批量按门铃提交四个独立数据报且未启用消息合并，RDMA 层仍有几包？**

- A. 4
- B. 2
- C. 8
- D. 1

<details>
<summary>核对答案与原文</summary>

**答案 A**　门铃优化减少提交次数，并不把四个数据报变为一包。

<p lang="en">Note that Doorbell batching <strong>does not coalesce</strong> packets at the RDMA layer (i.e., it does not put multiple application-level requests in a single RDMA packet); Doorbell batching also does not add latency because we do it opportunistically, i.e., we do not wait for a batch of messages to accumulate.</p>

[原文第 5 页](../markdown/05-FaSST.md#p5) · [回看原理](#05-k03) · [返回本题](#05-s366)

</details>

### 4. 读到旧值后如何发现并发修改？　[回看原理](#05-k04)

<a id="05-s059"></a>

**补059　FaSST 提供哪组事务保证？**

- A. 仅最终一致性
- B. 可串行化和持久性
- C. 只保证单行原子性
- D. 只有读己之写

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Andersen Carnegie Mellon University †Intel Labs Abstract FaSST is an RDMA-based system that provides distributed in-memory transactions with <strong>serializability and durability</strong>.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k04) · [返回本题](#05-s059)

</details>

<a id="05-s062"></a>

**补062　事务并发控制采用什么方案？**

- A. 严格串行队列
- B. 全局互斥
- C. 静态时间片
- D. 乐观并发控制

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">It uses <strong>optimistic concurrency</strong> control, two-phase commit, and primary-backup replication. Our current implementation supports transactions on an unordered key-value store based on MICA [18], and maps 8-byte keys to opaque objects.</p>

[原文第 3 页](../markdown/05-FaSST.md#p3) · [回看原理](#05-k04) · [返回本题](#05-s062)

</details>

<a id="05-s063"></a>

**补063　事务提交采用什么协议？**

- A. 三阶段提交
- B. 两阶段提交
- C. 无协调提交
- D. 链式共识

<details>
<summary>核对答案与原文</summary>

**答案 B**　乐观并发控制负责检查冲突，两阶段提交协调提交决定，主备复制负责保留副本。

<p lang="en">It uses optimistic concurrency control, <strong>two-phase commit</strong>, and primary-backup replication. Our current implementation supports transactions on an unordered key-value store based on MICA [18], and maps 8-byte keys to opaque objects.</p>

[原文第 3 页](../markdown/05-FaSST.md#p3) · [回看原理](#05-k04) · [返回本题](#05-s063)

</details>

<a id="05-s064"></a>

**补064　数据复制采用哪种模式？**

- A. 主备复制
- B. 无主反熵
- C. 纠删码条带
- D. 多主异步合并

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">It uses optimistic concurrency control, two-phase commit, and <strong>primary-backup replication</strong>. Our current implementation supports transactions on an unordered key-value store based on MICA [18], and maps 8-byte keys to opaque objects.</p>

[原文第 3 页](../markdown/05-FaSST.md#p3) · [回看原理](#05-k04) · [返回本题](#05-s064)

</details>

<a id="05-s067"></a>

**补067　验证成功后进入哪个阶段以支持持久性？**

- A. 重分片
- B. 记录日志
- C. 重新选主
- D. 撤销所有写入

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Log: <strong>If validation succeeds</strong>, the transaction can commit. To commit a transaction, the coordinator replicates C P1 B1 P2 B2 L1 Execute phase Commit phase 2.</p>

[原文第 11 页](../markdown/05-FaSST.md#p11) · [回看原理](#05-k04) · [返回本题](#05-s067)

</details>

<a id="05-s358"></a>

**补358　按论文事务模型，写集合与读集合有什么关系？**

- A. 读集合必须为空
- B. 两者必然相等
- C. 两者不相交
- D. 写集合包含于读集合

<details>
<summary>核对答案与原文</summary>

**答案 D**　将写入的键先读出，因此写集合是读集合的子集。

<p lang="en">We assume that the transaction first reads the keys it writes, i.e., <strong>W ⊆R</strong>. 1.</p>

[原文第 11 页](../markdown/05-FaSST.md#p11) · [回看原理](#05-k04) · [返回本题](#05-s358)

</details>

<a id="05-s359"></a>

**补359　验证阶段再次向主副本索取什么？**

- A. 网络拓扑
- B. 记录版本
- C. 整库备份
- D. 锁表总大小

<details>
<summary>核对答案与原文</summary>

**答案 B**　比较版本能发现此前读取后发生的更新。

<p lang="en">Validate: After locking the write set, the coordinator checks the versions of its <strong>read set by requesting</strong> the versions of R again. If any key is locked or its version has changed since the first phase, the coordinator aborts the transaction.</p>

[原文第 11 页](../markdown/05-FaSST.md#p11) · [回看原理](#05-k04) · [返回本题](#05-s359)

</details>

<a id="05-s360"></a>

**补360　事务第一次读到版本 7，验证时已为 8，应如何处理？**

- A. 忽略变化
- B. 强制覆盖
- C. 中止事务
- D. 把版本改回 7

<details>
<summary>核对答案与原文</summary>

**答案 C**　计算依赖的旧值可能失效，不能直接提交。

<p lang="en">If any key is locked or its <strong>version has changed</strong> since the first phase, the coordinator aborts the transaction. 3.</p>

[原文第 11 页](../markdown/05-FaSST.md#p11) · [回看原理](#05-k04) · [返回本题](#05-s360)

</details>

<a id="05-s361"></a>

**补361　部分键已锁住，后续加锁遇到冲突，如何处理先前的锁？**

- A. 转移给备份
- B. 直接提交这些键
- C. 发送解锁 RPC
- D. 永久保留

<details>
<summary>核对答案与原文</summary>

**答案 C**　中止时释放已获得的锁，避免其他请求持续受阻。

<p lang="en">If any key in R or W is already locked, the coordinator aborts the transaction by sending <strong>unlock RPCs</strong> for successfully locked keys. 2.</p>

[原文第 11 页](../markdown/05-FaSST.md#p11) · [回看原理](#05-k04) · [返回本题](#05-s361)

</details>

<a id="05-s367"></a>

**补367　一个事务修改多台机器的数据，要避免部分节点独自决定成功，关键在哪？**

- A. 增加协程数量
- B. 缩短键长度
- C. 合并网卡通知
- D. 协调提交决定

<details>
<summary>核对答案与原文</summary>

**答案 D**　事务协议处理共同决定，通信优化不提供原子性。

<p lang="en">It uses <strong>optimistic concurrency</strong> control, two-phase commit, and primary-backup replication. Our current implementation supports transactions on an unordered key-value store based on MICA [18], and maps 8-byte keys to opaque objects.</p>

[原文第 3 页](../markdown/05-FaSST.md#p3) · [回看原理](#05-k04) · [返回本题](#05-s367)

</details>

<a id="05-s368"></a>

**补368　验证通过后便立即丢弃所有恢复信息，主要削弱什么？**

- A. 线程数
- B. 持久性
- C. 键的排序
- D. 链路带宽

<details>
<summary>核对答案与原文</summary>

**答案 B**　日志为已提交修改提供故障恢复依据。

<p lang="en">Log: <strong>If validation succeeds</strong>, the transaction can commit. To commit a transaction, the coordinator replicates C P1 B1 P2 B2 L1 Execute phase Commit phase 2.</p>

[原文第 11 页](../markdown/05-FaSST.md#p11) · [回看原理](#05-k04) · [返回本题](#05-s368)

</details>

### 5. 极少丢包能否视为可靠？　[回看原理](#05-k05)

<a id="05-s060"></a>

**补060　采用不可靠数据报的重要实测依据是什么？**

- A. 交换机永久缓存请求
- B. 现代 RDMA 网络极少丢包
- C. 所有消息均为只读
- D. 网卡能恢复事务

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">FaSST eschews onesided RDMA for fast RPCs using two-sided unreliable datagrams, which we show drop packets <strong>extremely rarely</strong> on modern RDMA networks.</p>

[原文第 2 页](../markdown/05-FaSST.md#p2) · [回看原理](#05-k05) · [返回本题](#05-s060)

</details>

<a id="05-s061"></a>

**补061　请求方用什么发现少量丢包？**

- A. 周期全局同步
- B. 逐包多数投票
- C. 粗粒度超时
- D. 校验数据库日志

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We detect these losses using <strong>coarse-grained timeouts</strong> triggered at the RPC requester, and describe how they can be handled similarly to conventional machine failures.</p>

[原文第 3 页](../markdown/05-FaSST.md#p3) · [回看原理](#05-k05) · [返回本题](#05-s061)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
