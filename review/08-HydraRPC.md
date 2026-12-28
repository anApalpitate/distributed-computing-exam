# 08　HydraRPC：CXL 环境下的远程过程调用

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/08-HydraRPC.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/08-HydraRPC.md)

[HydraRPC: RPC in the CXL Era](../essays/%E6%96%87%E7%8C%AE8%20USENIX_ATC_HydraRPC.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**HydraRPC 借助 CXL 的主机管理设备内存（HDM）共享数据。** 请求队列传递位置和状态，另一端直接访问共享内容。需解决缓存可见性、通知和在途请求控制三个问题。非缓存式共享、监视与等待、滑动窗口分别处理它们。共享物理内存并不自动保证不同主机的缓存一致。

## 第二层　原理讲解

<a id="08-k01"></a>

### 1. 为什么能省掉部分消息搬运？

传统调用往往把对象编码成一串字节，发给远端后重新构造对象。若两端能访问同一片 CXL 设备内存，就可以约定数据在共享区域中的布局，让服务端直接取得请求。这样有机会减少复制和序列化开销。它依赖共享内存的硬件条件，不能直接推断任意互联网 RPC 都能获得同样收益。〔第 2–4 页〕

<a id="08-k02"></a>

### 2. 服务端怎样找到一条请求？

把共享区看成双方都知道起点的仓库。客户端把数据放入约定位置，将偏移等信息写入请求队列，并用状态标记表示消息就绪。服务端发现新条目后，根据偏移访问数据，处理完成再通过响应队列通知客户端。偏移表达相对共享区的位置，不必假设两个进程映射出的虚拟地址相同。〔第 4–5 页〕

<a id="08-k03"></a>

### 3. 看到同一块内存，为什么可能读到旧值？

主机甲更新数据时，新内容可能仍在自己的缓存里。若主机乙继续读自己的旧副本，就会出现可见性问题。论文讨论的平台没有提供所需的完整跨主机缓存一致性支持，因而采用绕过缓存或显式处理缓存的共享访问方式。这里需要看论文的平台前提，不宜把限制推广到所有 CXL 系统。〔第 5 页〕

**同学补充 · 例解**　注意写入顺序和缓存可见性的区别。发布请求前，正文写入要排在通知之前，论文在非临时写后使用 sfence。屏障负责约束访问顺序，跨主机读取最新内容还要靠共享区的缓存访问策略。〔第 4–5 页〕

<a id="08-k04"></a>

### 4. 没有新消息时 CPU 要一直忙等吗？

反复读取到达标志能很快发现更新，但空闲时也在消耗处理器。论文讨论用 monitor 配合 mwait 监视位置并等待修改。另一种思路是通过 PCIe 消息信号中断通知，论文说明当前平台邮箱不能触发相应中断，将其留作未来工作。题目若问已具备的能力，注意区分方案和设想。〔第 5–6 页〕

<a id="08-k05"></a>

### 5. 窗口大小为什么会影响吞吐量？

每发一条请求都停下来等确认，会让通信与服务难以重叠。滑动窗口允许一定数量的消息先行发出，收到确认再释放名额。这样既能连续推进多笔调用，又能限制积压。窗口控制的是未确认消息数量，缓存可见性仍需由访问方式和同步机制保证。〔第 6–7 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。利用 CXL 共享内存传递请求与响应。关注跨主机可见性、非临时访问和无需持续忙轮询的通知。 [原文第 5 页](../markdown/08-HydraRPC.md#p5) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 共享一块内存后，怎样把请求交给另一台机器</summary>

分配共享数据区 → 写入正文并保证顺序 → 发布队列通知 → 接收方读出并回复

**先理解什么叫序列化**　一张订单在程序里可能含有数字、文字和一个指向商品列表的地址。直接把地址发出去，对面进程通常找不到同一份列表。传统方案要约定格式，把字段打包成适合传输的字节，再由对端读回对象。打包叫序列化，读回叫反序列化。频繁处理小请求时，转换和复制会消耗可观时间。

**CXL 能提供什么**　可以把 CXL 看成处理器与设备之间支持内存访问语义的互联。论文利用 HDM 让参与者映射并读写一片设备内存。映射是把程序可使用的地址与实际存储区域关联起来。两端可以约定“从共享区域起点往后 128 字节是订单”，即使进程各自看到的起始地址不同，也能按约定找到内容。

**为什么还要分消息区和数据区**　订单正文可能长短不一，但有一条简短通知就能说清位置和长度。消息队列像一张按顺序登记的取件单，数据区负责放真正的包裹。队列的分配相对稳定，数据区却要频繁找不同大小的空间，因此论文把它们分开管理。环形队列用到末尾后绕回开头，前提是不能覆盖对方还没消费的条目。

**写了却可能看不见**　CPU 为了快，会把频繁访问的数据留在本地缓存。甲写完共享区时，最新内容可能仍留在甲的缓存，乙也可能保留着旧的副本。论文平台的协议支持有局限，因此要选择合适的不可缓存属性或非临时访问方式。这里的非临时指不希望按普通可复用数据长期占用缓存。

**看得见与先后顺序**　即使双方最终能看到所有字节，还要防止“已经完成”的标志先被对方看到。生产者把数据写好，再按规定使用屏障并发布通知；消费者确认就绪再按约定读取。屏障用来约束某些读写的先后关系，不能仅凭它就认定跨机器所有缓存会自动一致。

**怎么知道新订单到了**　反复读同一个位置叫轮询，紧循环不停地读就是忙轮询。论文讨论先监视一条缓存行再暂停等待，当对方修改监视位置时唤醒 CPU。接收者醒来仍应核实实际状态。论文还讨论了中断通知，但当时平台不能启用所需 MSI，不能把那个设想算成已经测过的实现。

</details>

<details>
<summary>概念与易混点 · 两台机器能访问同一块内存后，RPC 还需要解决什么？</summary>

传统 RPC 常要把对象编码成消息、复制到发送缓冲，再由对端还原。HydraRPC 让双方通过 CXL 共享内存访问数据。此时难点变成对方何时看见新内容，以及怎样知道有工作到达。

**CXL HDM**　由主机管理的设备内存。论文使用设备直接访问方式，把设备内存区域映射进进程，用加载和存储指令访问。

**可见性**　一端写进本地 CPU 缓存的值可能尚未到达共享介质。原型环境缺少完整的跨主机缓存一致性支持，程序要显式处理。

**通知**　把“内容在哪里”和“内容已可读”分开。若接收方持续反复读取共享设备上的标志，等待本身就会占用资源。

**分配共享空间**　用户态分配器管理映射后的内存区域。调用双方按约定的数据布局访问请求与响应，减少在多个缓冲区间搬运。

**发布完整内容**　通过不可缓存映射或非临时访问等办法控制缓存影响，配合相应内存屏障约束访问顺序。要让接收方先能看到数据，再看到就绪状态。

**等待变化**　论文讨论以 monitor 监视环形缓冲区相关缓存行，再用 mwait 暂停等待。监视位置变化时 CPU 可被唤醒，从而减少忙轮询。

**写完再通知**　假设请求包含长度和正文。若先让服务器看到“长度为 100”，正文却还没写完，服务器就可能读到旧字节。共享地址解决了数据放在哪里的问题，发布顺序决定了读到的内容是否完整。

**共享的边界**　论文的收益依赖 CXL 硬件、映射方式和双方的数据布局。普通进程里的任意指针并不会自动在另一台机器上有效。

</details>

<details>
<summary>自测 · 只加一个内存屏障，是否就能让两台机器的所有私有缓存保持一致？</summary>

不能。屏障约束访问顺序，跨主机缓存可见性还取决于硬件协议、内存属性和访问方式。

</details>

对照练习　[补099](#08-s099) · [补102](#08-s102) · [补108](#08-s108) · [补110](#08-s110) · [补399](#08-s399) · [补400](#08-s400) · [补401](#08-s401)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="08-q01"></a>

**1. HydraRPC 主要借助什么传递数据？**

- A. 交换机中的梯度累加器
- B. 两端各自独立的本地 DRAM 副本
- C. 两端可访问的 CXL HDM
- D. 由双方磁盘挂载的共享文件

<details>
<summary>查看答案与依据 · 08-q01</summary>

### 08-q01　**答案 C**

关键是共享区域和内存访问语义，网内聚合属于另一种思路。

[原文第 2–4 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k01) · [重答本题](#08-q01)

</details>

<a id="08-q02"></a>

**2. 队列里的偏移信息主要有什么用？**

- A. 给请求规定超时时间
- B. 让对方定位共享区中的请求数据
- C. 取代表示就绪的同步标志
- D. 指定一次最多能发送多少请求

<details>
<summary>查看答案与依据 · 08-q02</summary>

### 08-q02　**答案 B**

位置和就绪是两个问题。偏移说明数据在哪里，通知机制说明何时可以访问。

[原文第 4–5 页](../markdown/08-HydraRPC.md#p4) · [回看原理](#08-k02) · [重答本题](#08-q02)

</details>

<a id="08-q03"></a>

**3. 采用非缓存式共享首先为了解决什么？**

- A. 消除地址偏移计算
- B. 保证按请求顺序执行
- C. 避免所有轮询开销
- D. 跨主机更新的可见性

<details>
<summary>查看答案与依据 · 08-q03</summary>

### 08-q03　**答案 D**

两端都能访问同一物理区域和两端始终读到一致副本，是两项不同保证。

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k03) · [重答本题](#08-q03)

</details>

<a id="08-q04"></a>

**4. 哪项在文中明确受平台限制、留待后续实现？**

- A. 通过偏移查找请求
- B. 使用请求队列
- C. 基于所述邮箱的 MSI 中断通知
- D. 共享设备内存

<details>
<summary>查看答案与依据 · 08-q04</summary>

### 08-q04　**答案 C**

文中描述了中断构想，也交代了邮箱限制，不能把它当成论文已经验证的通知路径。

[原文第 5–6 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k04) · [重答本题](#08-q04)

</details>

<a id="08-q05"></a>

**5. 未收到确认时还能继续发多少条请求，由什么限制？**

- A. 共享区域的基地址
- B. 接收端函数标识
- C. 缓存行的字节数
- D. 滑动窗口

<details>
<summary>查看答案与依据 · 08-q05</summary>

### 08-q05　**答案 D**

窗口协调流量。它既不负责把地址翻译成偏移，也不解决跨主机的缓存一致性。

[原文第 6–7 页](../markdown/08-HydraRPC.md#p6) · [回看原理](#08-k05) · [重答本题](#08-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么能省掉部分消息搬运？　[回看原理](#08-k01)

<a id="08-s099"></a>

**补099　HydraRPC 通过什么介质传输数据？**

- A. 共享 SSD
- B. TCP 套接字
- C. 网卡接收队列
- D. CXL HDM

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en"> Ning Zhang1, Yijin Guan1, Dimin Niu1, Mingxing Zhang2∗, Tao Ma1 1Alibaba Group, 2Tsinghua University, 3Zhejiang University, 4Peking University Abstract In this paper, we present HydraRPC, which <strong>utilizes CXL HDM</strong> for data transmission.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k01) · [返回本题](#08-s099)

</details>

<a id="08-s100"></a>

**补100　CXL 让参与者使用什么访问语义？**

- A. 文件语义
- B. 事务日志语义
- C. 内存语义
- D. 消息队列语义

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">By leveraging CXL, HydraRPC can benefit from memory sharing, <strong>memory semantics</strong>, and high scalability. As a result, expensive network rounds, memory copying, and serialization/deserialization are eliminated.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k01) · [返回本题](#08-s100)

</details>

<a id="08-s101"></a>

**补101　共享内存路径能省去哪组转换？**

- A. 序列化和反序列化
- B. 分片和复制
- C. 编译和链接
- D. 加密和认证

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">As a result, expensive network rounds, memory copying, and <strong>serialization/deserialization</strong> are eliminated. Since CXL.cache protocols are not fully supported, we employ non-cachable sharing to bypass the CPU cache and design a busy-polling free notification mechanism.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k01) · [返回本题](#08-s101)

</details>

<a id="08-s104"></a>

**补104　哪类 CXL 设备用于内存扩展？**

- A. Type 3
- B. Type 1
- C. Type 2 专用计算模式
- D. Type 0

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Particularly, <strong>type 3 CXL</strong> devices can support the extension of memory capacity which gains interest from both industries and academia [5], and major mainstream vendors such as Intel, AMD, and Samsung support it.</p>

[原文第 3 页](../markdown/08-HydraRPC.md#p3) · [回看原理](#08-k01) · [返回本题](#08-s104)

</details>

<a id="08-s105"></a>

**补105　文中用什么工具初始化 HDM？**

- A. numactl
- B. ethtool
- C. tcpdump
- D. daxctl

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">We utilize the <strong>daxctl</strong> tool to initialize the CXL HDM in the devdax (device direct access) mode. This allows Load/Store instruction to access the CXL HDM by mapping the dax device through mmap.</p>

[原文第 4 页](../markdown/08-HydraRPC.md#p4) · [回看原理](#08-k01) · [返回本题](#08-s105)

</details>

<a id="08-s106"></a>

**补106　HDM 以何种模式提供设备直接访问？**

- A. 块设备交换区
- B. devdax
- C. 套接字映射
- D. 文件系统缓冲写

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We utilize the daxctl tool to initialize the CXL HDM in the <strong>devdax</strong> (device direct access) mode. This allows Load/Store instruction to access the CXL HDM by mapping the dax device through mmap.</p>

[原文第 4 页](../markdown/08-HydraRPC.md#p4) · [回看原理](#08-k01) · [返回本题](#08-s106)

</details>

<a id="08-s112"></a>

**补112　论文使用何种平台验证系统？**

- A. 真实 CXL 硬件
- B. 纯软件模拟器
- C. 纯 TCP 回环
- D. 仅理论模型

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We conducted evaluations of HydraRPC on <strong>real CXL hardware</strong>, which showcased the potential efficiency of utilizing CXL HDM to build RPC systems. 1 Introduction Remote Procedure Call (RPC) is a fundamental technology in distributed systems that facilitates network communication by allowing functions to execute on a remote server as the local calls.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k01) · [返回本题](#08-s112)

</details>

<a id="08-s408"></a>

**补408　设备直接访问映射后，程序可通过哪类指令访问 HDM？**

- A. Load/Store
- B. send/recv 系统调用独占
- C. 文件重命名
- D. SQL 查询独占

<details>
<summary>核对答案与原文</summary>

**答案 A**　映射使设备内存能通过地址读写。

<p lang="en">We utilize the daxctl tool to initialize the CXL HDM in the <strong>devdax</strong> (device direct access) mode. This allows Load/Store instruction to access the CXL HDM by mapping the dax device through mmap.</p>

[原文第 4 页](../markdown/08-HydraRPC.md#p4) · [回看原理](#08-k01) · [返回本题](#08-s408)

</details>

<a id="08-s412"></a>

**补412　双方直接按约定读取共享区，最可能省掉哪一步？**

- A. 业务计算
- B. 划分请求边界
- C. 将对象反复编码为网络字节流
- D. 判断数据是否就绪

<details>
<summary>核对答案与原文</summary>

**答案 C**　共享布局可减少转换，但仍然要约定数据格式和完成信号。

<p lang="en">As a result, expensive network rounds, memory copying, and <strong>serialization/deserialization</strong> are eliminated. Since CXL.cache protocols are not fully supported, we employ non-cachable sharing to bypass the CPU cache and design a busy-polling free notification mechanism.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k01) · [返回本题](#08-s412)

</details>

### 2. 服务端怎样找到一条请求？　[回看原理](#08-k02)

<a id="08-s107"></a>

**补107　谁管理请求和响应数据的 HDM 空间？**

- A. NIC 固件
- B. 内核网络协议栈
- C. 用户态分配器
- D. 数据库事务管理器

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">To allocate memory for the request/response data, we employ a <strong>user-space level memory</strong> allocator. This allocator manages the CXL HDM by mapping the device memory region (details in Section 5.4).</p>

[原文第 4 页](../markdown/08-HydraRPC.md#p4) · [回看原理](#08-k02) · [返回本题](#08-s107)

</details>

<a id="08-s400"></a>

**补400　论文基础连接结构中除数据区外有几个消息队列？**

- A. 2
- B. 1
- C. 8
- D. 4

<details>
<summary>核对答案与原文</summary>

**答案 A**　请求与响应方向各需传递消息信息。

<p lang="en">For each RPC connection, there are <strong>two message queues</strong> and the corresponding data area in CXL HDM. Message queues are responsible for passing the reference as the request/response buffer, and the data area stores the raw data of the request/response.</p>

[原文第 4 页](../markdown/08-HydraRPC.md#p4) · [回看原理](#08-k02) · [返回本题](#08-s400)

</details>

<a id="08-s401"></a>

**补401　较少分配的消息队列使用什么内存组织？**

- A. 固定大小内存池
- B. 按字节链表
- C. 压缩文件
- D. 全局垃圾回收堆

<details>
<summary>核对答案与原文</summary>

**答案 A**　分配频率低且结构稳定，适合固定大小池。

<p lang="en">For the message queue, we use a <strong>fixed-size memory pool</strong> since the allocation is infrequent, and the ownership of the message queue is &lt;node 1 (client), node 2 (server)&gt;.</p>

[原文第 6 页](../markdown/08-HydraRPC.md#p6) · [回看原理](#08-k02) · [返回本题](#08-s401)

</details>

<a id="08-s402"></a>

**补402　大小更灵活的数据区采用什么分配策略？**

- A. 仅固定消息队列
- B. 客户端轮流独占
- C. 磁盘分页
- D. 两级分配器

<details>
<summary>核对答案与原文</summary>

**答案 D**　不同用途的区域分开管理，降低灵活分配的成本。

<p lang="en">For the data area, we employ a <strong>two-tier allocator</strong>, as described in CXL-SHM [48], to alleviate the overhead of flexible allocation. When a physical machine has multiple connections with another physical machine, these connections can share a single message queue.</p>

[原文第 6 页](../markdown/08-HydraRPC.md#p6) · [回看原理](#08-k02) · [返回本题](#08-s402)

</details>

### 3. 看到同一块内存，为什么可能读到旧值？　[回看原理](#08-k03)

<a id="08-s102"></a>

**补102　采用不可缓存共享的直接背景是什么？**

- A. 磁盘寻道太慢
- B. CXL.cache 支持不完整
- C. 网络丢包率过高
- D. CPU 不支持加载指令

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Since CXL.cache protocols are <strong>not fully supported</strong>, we employ non-cachable sharing to bypass the CPU cache and design a busy-polling free notification mechanism.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k03) · [返回本题](#08-s102)

</details>

<a id="08-s103"></a>

**补103　不可缓存共享主要绕过什么？**

- A. 应用处理函数
- B. 内存地址空间
- C. CPU 缓存
- D. CXL 设备

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Since CXL.cache protocols are not fully supported, we employ non-cachable sharing to <strong>bypass the CPU cache</strong> and design a busy-polling free notification mechanism.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k03) · [返回本题](#08-s103)

</details>

<a id="08-s108"></a>

**补108　非临时访问后用什么保证访问顺序？**

- A. fork 或 exec
- B. send 或 recv
- C. monitor 或 mwait
- D. sfence 或 lfence

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Then it is followed by a memory store/load fence (<strong>sfence/lfence</strong>) to synchronize nontemporal access. We evaluate the latency of these two bypassing caching mechanisms, and they show the same performance.</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k03) · [返回本题](#08-s108)

</details>

<a id="08-s407"></a>

**补407　共享数据的写入顺序需要约束，哪条是存储屏障？**

- A. mwait
- B. lfence
- C. sfence
- D. monitor

<details>
<summary>核对答案与原文</summary>

**答案 C**　store 对应存储，sfence 用于约束相关写入顺序。

<p lang="en">Then it is followed by a memory store/load fence (<strong>sfence/lfence</strong>) to synchronize nontemporal access. We evaluate the latency of these two bypassing caching mechanisms, and they show the same performance.</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k03) · [返回本题](#08-s407)

</details>

<a id="08-s409"></a>

**补409　对端迟迟读不到本地缓存中的新值，应首先检查什么？**

- A. 客户端请求总数
- B. 跨主机缓存可见性
- C. 磁盘目录权限
- D. 线程块编号

<details>
<summary>核对答案与原文</summary>

**答案 B**　应用能访问共享介质不代表各端私有缓存天然一致。

<p lang="en">Since CXL.cache protocols are <strong>not fully supported</strong>, we employ non-cachable sharing to bypass the CPU cache and design a busy-polling free notification mechanism.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k03) · [返回本题](#08-s409)

</details>

<a id="08-s410"></a>

**补410　论文中的非临时访问在哪一端使用？**

- A. 客户端和服务端
- B. 仅发送请求的一端
- C. 只在交换机
- D. 仅服务端

<details>
<summary>核对答案与原文</summary>

**答案 A**　请求和响应都有生产者和消费者，两端都要处理共享数据。

<p lang="en">In HydraRPC, <strong>non-temporal memory operations</strong> are utilized on both the client and server sides. To ensure that data are loaded or stored from CXL HDM instead of local cache (i.e., visible), we use clflush/prefetch to bypass local cache.</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k03) · [返回本题](#08-s410)

</details>

### 4. 没有新消息时 CPU 要一直忙等吗？　[回看原理](#08-k04)

<a id="08-s109"></a>

**补109　通知机制采用哪对指令避免忙轮询？**

- A. lock 和 xchg
- B. push 和 pop
- C. load 和 add
- D. monitor 和 mwait

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">To mitigate the issue of spinning on a memory location during busy polling, we utilize two intrinsics (<strong>monitor and mwait</strong>), specifically designed for Intel processors with Streaming SIMD Extensions 3 (SSE3).</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k04) · [返回本题](#08-s109)

</details>

<a id="08-s110"></a>

**补110　monitor 对环形缓冲区的监视粒度是什么？**

- A. 整个进程
- B. 缓存行
- C. 文件页组
- D. 内存通道

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">The client/server can issue a monitor instruction at the <strong>cache line granularity</strong> for the circular buffer. Subsequently, an mwait instruction is executed to halt the CPU and conserve power.</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k04) · [返回本题](#08-s110)

</details>

<a id="08-s111"></a>

**补111　执行 mwait 等待通知有何效果？**

- A. 持续发起远程读
- B. 清空全部缓存
- C. 释放请求内存
- D. 暂停执行以节电

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Subsequently, an mwait instruction is executed to <strong>halt the CPU</strong> and conserve power. The CPU is then awakened when the monitored data is modified by the other party.</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k04) · [返回本题](#08-s111)

</details>

<a id="08-s403"></a>

**补403　同一对机器建立多条连接，如何降低轮询开销？**

- A. 禁止共享
- B. 多连接共享消息队列
- C. 每个字节建立队列
- D. 每个连接复制全部数据

<details>
<summary>核对答案与原文</summary>

**答案 B**　共享队列可合并轮询路径并减少内存占用。

<p lang="en">When a physical machine has multiple connections with another physical machine, these connections can <strong>share a single message queue</strong>. Then the polling process can follow the same path, which is similar to the sharing approach in ScaleRPC [18].</p>

[原文第 6 页](../markdown/08-HydraRPC.md#p6) · [回看原理](#08-k04) · [返回本题](#08-s403)

</details>

<a id="08-s404"></a>

**补404　当前平台不能触发所需 MSI 时，论文怎样处理该中断方案？**

- A. 已完全替换共享内存
- B. 删除全部通知
- C. 作为唯一实现
- D. 留作后续工作

<details>
<summary>核对答案与原文</summary>

**答案 D**　需要区分论文讨论的可行方案和实测原型。

<p lang="en">Because the current mailbox in our platform <strong>cannot enable register</strong> to signal an MSI, we will leave this for future work. 5.4 Memory Management In our implementation, the allocation of the message queue and the data area follows separate paths.</p>

[原文第 6 页](../markdown/08-HydraRPC.md#p6) · [回看原理](#08-k04) · [返回本题](#08-s404)

</details>

<a id="08-s405"></a>

**补405　执行 mwait 后文中期望什么事件唤醒等待方？**

- A. 新建 TCP 连接
- B. 对端修改监视位置
- C. 编译器重新链接
- D. 磁盘完成备份

<details>
<summary>核对答案与原文</summary>

**答案 B**　先监视相关内存位置，再等待变化。

<p lang="en">The CPU is then awakened when the <strong>monitored data is modified</strong> by the other party. This approach effectively reduces CPU footprint and improves the performance of memory polling.</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k04) · [返回本题](#08-s405)

</details>

<a id="08-s406"></a>

**补406　monitor 与 mwait 对应的用户态指令是哪组？**

- A. clwb 与 clflush
- B. sfence 与 lfence
- C. push 与 pop
- D. umonitor 与 umwait

<details>
<summary>核对答案与原文</summary>

**答案 D**　UMONITOR 设置监视地址，UMWAIT 让线程等待。读写屏障处理访问次序。

<p lang="en">Also, they have the <strong>user mode equivalents</strong> (umonitor and umwait). The client/server can issue a monitor instruction at the cache line granularity for the circular buffer.</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k04) · [返回本题](#08-s406)

</details>

<a id="08-s411"></a>

**补411　服务器暂时没有新请求，哪种等待方式可减少反复读标志？**

- A. 反复重建映射
- B. 监视后暂停等待
- C. 持续紧循环读取
- D. 重复发送空请求

<details>
<summary>核对答案与原文</summary>

**答案 B**　等待通知可减少空闲时的 CPU 消耗。

<p lang="en">To mitigate the issue of spinning on a memory location during busy polling, we utilize two intrinsics (<strong>monitor and mwait</strong>), specifically designed for Intel processors with Streaming SIMD Extensions 3 (SSE3).</p>

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](#08-k04) · [返回本题](#08-s411)

</details>

### 5. 窗口大小为什么会影响吞吐量？　[回看原理](#08-k05)

<a id="08-s399"></a>

**补399　发送太快导致共享介质访问拥塞，论文引入什么机制？**

- A. 随机选主
- B. 滑动窗口
- C. 两阶段提交
- D. 哈希连接

<details>
<summary>核对答案与原文</summary>

**答案 B**　窗口限制允许连续推进的传输范围。

<p lang="en">Furthermore, HydraRPC supports <strong>sliding window protocol</strong> to prevent access congestion. The results show that HydraRPC can achieve 620KOPS throughput for each RPC connection, which is 1.6/3.1× higher than mRPC [17] and RDMA-based RPC.</p>

[原文第 2 页](../markdown/08-HydraRPC.md#p2) · [回看原理](#08-k05) · [返回本题](#08-s399)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
