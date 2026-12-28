# 10　PagedAttention：大语言模型推理服务的高效显存管理

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/10-PagedAttention.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/10-PagedAttention.md)

[Efficient Memory Management for Large Language Model Serving with PagedAttention](<../essays/文献10 SOSP_Efficient Memory Management for Large Language Model Serving with PagedAttentionpdf.pdf>) · Kwon 等，SOSP 2023。下文页码按 PDF 从 1 起算。

## 第一层　考前速记

**PagedAttention 借鉴操作系统的虚拟内存分页，按需分块管理 KV Cache。** 逻辑上连续的块可以放在不连续的物理显存中，块表（block table）负责映射。相同前缀可以共享缓存，修改共享块时用写时复制。PagedAttention 是注意力算法，vLLM 是用它构建的推理服务系统。省下显存可以让更多请求一起运行，提高吞吐量。〔第 1–2、5–7 页〕

## 第二层　原理讲解

<a id="10-k01"></a>

### 1. 为什么显存还有空位，却接不了新请求？

模型逐个生成 token（词元）。每生成一个新词元，注意力计算都要用到前面词元的键向量和值向量。把这些 Key 和 Value 保存下来，下次就能复用，这部分数据叫 **KV Cache**。模型参数相对固定，每个请求的 KV Cache 却会随着序列增长。〔第 1、3 页，图 1、§2.1〕

假设某请求最多生成 100 个词元，旧方案一开始就为输出预留连续的 100 个位置。请求最终在第 30 个词元结束。回看它刚生成第 10 个词元的时刻，可以区分三种空间。〔第 4 页，图 3；数字为示例〕

| 看第 10 个词元刚生成的时刻 | 分类 | 怎么判断 |
| --- | --- | --- |
| 第 11–30 个位置 | 暂时预留 | 后面会用到，当前却不能分给别的请求 |
| 第 31–100 个位置 | 内部碎片 | 分给了这个请求，到结束也没用上 |
| 已分配区域之间的空隙 | 外部碎片 | 空闲空间分散，合计够用却拼不出所需的连续区域 |

<a id="10-k02"></a>

### 2. 块表怎样让分散的显存派上用场？

把请求想成一个进程，把固定大小的 KV 块想成内存页。假设一块能放 4 个词元的 KV，现有 9 个词元。下面是一张示意块表，物理块号可任意分散。〔第 2、5–6 页，图 5–7〕

| 逻辑块 | 按序列位置存放的词元 | 物理块号 | 已用位置 |
| --- | --- | --- | --- |
| 0 | 1–4 | 7 | 4/4 |
| 1 | 5–8 | 2 | 4/4 |
| 2 | 9 | 11 | 1/4 |

查第 6 个词元时，先找到逻辑块 1，再读物理块 2 的第 2 个位置。第 10–12 个词元可以继续写入物理块 11，到第 13 个才需要新块。等长块可以互换，单条序列按顺序填充时只有尾块可能没填满。**分块改变了存放和读取方式，注意力仍然能访问全部历史位置。**

<a id="10-k03"></a>

### 3. 同一段提示词生成两个答案，缓存能共用吗？

可以。两条分支的块表先指向相同的提示词物理块。若两个分支都引用了同一未满尾块，第一条分支追加内容前先复制这个块，再修改自己的副本。原块只剩第二条分支引用时，后者可以直接写入。已经填满且不再修改的前缀块仍可共享。这就是**写时复制（copy-on-write）**。〔第 7 页，图 8〕

**同学补充 · 例解**　共享前缀能省多少块？四个候选各自保留两块相同的完整提示词，需要 8 块。共用时只需 2 块，节省 6 块。前缀恰好填满，追加不同内容时直接另开块，旧块仍能共享。〔第 7 页〕

<a id="10-k04"></a>

### 4. 吞吐量提高，等于每次计算都加速吗？

论文在相近延迟下测得 vLLM 的服务吞吐量可达对比系统的 **2–4 倍**。省下的空间能容纳更多并发请求，但查块表有额外开销，单独测试注意力内核时反而可能更慢。块太小会限制并行读写，块太大又增加尾块浪费、减少共享机会。选项若声称“块越小越好”或“每个请求都快四倍”，就忽略了这些条件。〔第 1、6、12–13 页，§7.1–7.2、图 18〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。把动态增长的 KV 缓存拆成块，用块表解耦逻辑顺序和物理位置。理解共享前缀、写时复制与显存不足时的调度。 [原文第 7 页](../markdown/10-PagedAttention.md#p7) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 模型生成一个词元时，显存里发生了什么</summary>

读入提示生成历史 KV → 按块保存并登记映射 → 追加 token 或分叉 → 释放无引用块

**词元是什么**　模型先把文字切成自己词表里认识的单位，每个单位叫 token，可以是一个汉字、一段英文单词或标点。输入“明天天气”被切成几个 token 由分词器决定。模型读入它们，预测下一个 token，把预测结果接到末尾，再继续预测。重复这个过程形成一整段回答，这种生成方式叫自回归。

**为什么要保存 K 和 V**　可以把历史位置想成一排资料卡。每一张有供匹配的标签 K 和真正取用的内容 V。生成新词时，当前位置发出查询 Q，与过去的标签比较，再按相关程度取回内容。真实的 Q、K、V 都是一串数字，每一层都有自己的表示。旧位置不需要每次重新制作资料卡，所以可以把它们的 K 和 V 存起来。

**先分清权重和缓存**　模型权重是训练得到的数字，同一模型可以供多个用户共享。KV 缓存则跟用户问了什么、已经答了多少有关。两个用户即使用同一个模型，历史内容不同，缓存通常也不同。一次同时处理多个请求叫批处理，能放下多少段不同的历史直接影响可以并行服务多少人。

**估算一条请求占多少空间**　做一个简化计算。假设每层每个 token 的 K 和 V 各有 128 个数，每个数占 2 字节，模型有 10 层。单个 token 占 2×128×2×10＝5120 字节。1000 个 token 就约 5.12 MB。此处把各头的宽度合并计算，不计管理开销。实际模型层数、缓存精度和键值头数不同，数字也会不同。

**连续分配的两种浪费**　书架有十个位置，用户也许只写三页，却先留了整排十个位置，剩下七个被占着不用，叫内部碎片。另一种情况是还有六个空位，但分散成三段两格，没有一段能连续放四页，叫外部碎片。分页的办法是把纸装进固定大小的册子，另外保留目录，记录第几册实际放在书架哪里。

**缓存何时共享，何时复制**　两个候选答案在相同提示之后分叉，前面完全一样且计算条件相同的部分可以共用。想象两个人都用同一份已写好的前两页。若下一页还是共用且未写满，其中一人准备写不同内容时，先给他复制这一页，更新他的目录。其他人的目录不动。只有引用数降到零，旧页才能交给新请求。

</details>

<details>
<summary>概念与易混点 · 不知道回答会生成多长，应该给每个请求留多少显存？</summary>

自回归模型每次生成一个 token。若把前面所有 token 的键和值都重新计算一遍，开销很大，因此推理系统保留 KV 缓存。缓存随序列增长，按最大长度预留连续空间常会浪费显存。

**KV 缓存**　每层注意力保存历史 token 的 Key 和 Value，新 token 用自己的 Query 读取这些历史信息。它属于请求的中间状态，与模型权重分开管理。

**逻辑块与物理块**　逻辑块描述序列里的先后顺序，物理块描述显存中的实际位置。块表建立映射，逻辑相邻的块可以放在相距很远的显存位置。

**引用计数**　记录有多少逻辑引用指向同一物理块。多个候选序列可以共用相同前缀，最后一个引用释放后，块才能安全回收。

**按需增长**　把固定数量 token 的 KV 放进一块。新 token 先填当前块，满了再从空闲池取一块，更新块表，无需搬走整个序列。

**按表读取**　注意力计算根据逻辑块编号查物理位置，读取分散的 K 和 V。分页改变的是内存布局，模型仍要对相应历史位置计算注意力。

**分叉与抢占**　多个序列要修改同一个未填满的共享块时，使用写时复制。若批次占满显存，调度器还可换出缓存，或释放后在恢复时重算。

**手算块表**　假设一块装 4 个 token，长度 10 的序列占 3 块，可映射到 [7,1,9]。下标 9（从 0 开始，即第 10 个词元）属于逻辑块 2、块内偏移 1，实际访问物理块 9。此刻末块空 2 个位置，再生成两个 token 也不用分新块。

**块大小的权衡**　小块减少末块空闲和复制量，但块表更长，访问管理更复杂。分页主要节约缓存空间、容纳更多并发请求，不能据此推出单个 token 的计算量按相同比例下降。

</details>

<details>
<summary>自测 · 两个候选共享的前缀正好填满最后一块，追加不同 token 要复制旧块吗？</summary>

不需要改动已经填满的前缀块。两个候选各自申请新块即可，旧块继续共享。

</details>

对照练习　[补127](#10-s127) · [补132](#10-s132) · [补135](#10-s135) · [补136](#10-s136) · [补427](#10-s427) · [补428](#10-s428) · [补429](#10-s429)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="10-q01"></a>

**1. 两个相邻的逻辑 KV 块分别放在显存的第 7 块和第 2 块。哪项操作系统机制最能解释这种设计？**

- A. 进程按时间片轮转执行
- B. 将暂时不用的数据换出到磁盘
- C. 通过页表将虚拟页映射到物理页
- D. 通过互斥锁保护临界区

<details>
<summary>查看答案与依据 · 10-q01</summary>

### 10-q01　**答案 C**

页表把逻辑顺序与物理位置分开。B 的换出涉及存储层次间的迁移，同一块显存内的不连续布局也能用分页实现。

[原文第 1–2、6 页，图 6](../markdown/10-PagedAttention.md#p1) · [回看原理](#10-k02) · [重答本题](#10-q01)

</details>

<a id="10-q02"></a>

**2. 单条序列按需申请块，每块放 8 个词元的 KV。已缓存 19 个词元，无共享或预留。再追加 5 个词元需要新申请几块？**

- A. 0 块
- B. 1 块
- C. 2 块
- D. 3 块

<details>
<summary>查看答案与依据 · 10-q02</summary>

### 10-q02　**答案 A**

现有 3 块共 24 个位置，新增 5 个正好填满。B 提前申请了第 25 个词元才需要的块。

[原文第 6 页，§4.3](../markdown/10-PagedAttention.md#p6) · [回看原理](#10-k02) · [重答本题](#10-q02)

</details>

<a id="10-q03"></a>

**3. 某请求从开始就占有 80 个位置，结束时只用过其中 50 个。剩下 30 个位置属于什么？**

- A. 分配区之间的外部碎片
- B. 后续一定会使用的预留空间
- C. 其他请求共享的前缀
- D. 分配区内部未使用的空间

<details>
<summary>查看答案与依据 · 10-q03</summary>

### 10-q03　**答案 D**

这 30 个位置在已分配区内，直到结束也没用上。A 指分配区外的空隙，B 所说的预留之后会用到。

[原文第 4 页，图 3](../markdown/10-PagedAttention.md#p4) · [回看原理](#10-k01) · [重答本题](#10-q03)

</details>

<a id="10-q04"></a>

**4. 两个采样分支共享一个尚未写满的尾块。第一条分支要追加不同内容，哪种做法既能保护另一条分支，又能继续共享未修改的前缀块？**

- A. 为两条分支分别复制全部历史块
- B. 为第一条分支复制尾块并更新映射，其余未修改的块继续共享
- C. 两条分支先后覆盖同一个物理位置
- D. 给两个分支分配不同逻辑块号，仍写入同一个物理位置

<details>
<summary>查看答案与依据 · 10-q04</summary>

### 10-q04　**答案 B**

写时复制只复制需要修改的共享块。A 浪费未修改的前缀，D 仍会覆盖相同的物理数据。

[原文第 7 页，图 8](../markdown/10-PagedAttention.md#p7) · [回看原理](#10-k03) · [重答本题](#10-q04)

</details>

<a id="10-q05"></a>

**5. 单次注意力内核耗时略有增加，但服务在相近延迟下能完成更多请求。最合理的解释是什么？**

- A. 分块让模型自动跳过早期词元
- B. 分页缩小了模型参数量
- C. 缓存浪费减少，能放入同一批次的请求增多
- D. 每个请求生成的词元数被固定减半

<details>
<summary>查看答案与依据 · 10-q05</summary>

### 10-q05　**答案 C**

更多请求可以批量执行，单个内核的成本与整套系统的吞吐量可以同时上升。A 错在把分块理解为截断历史。

[原文第 5–6、12 页，§7.1](../markdown/10-PagedAttention.md#p5) · [回看原理](#10-k04) · [重答本题](#10-q05)

</details>

<a id="10-q06"></a>

**6. 团队打算把块大小一直减到 1，认为这样一定最快。哪项观察最直接反驳这一判断？**

- A. 块过小可能降低 GPU 并行处理 KV 的效率
- B. 块越小，每个尾块浪费的位置越多
- C. 块越小，相邻物理块越必须连续
- D. 每块只放一个词元时便无法共享前缀

<details>
<summary>查看答案与依据 · 10-q06</summary>

### 10-q06　**答案 A**

小块减少尾部浪费，却可能降低硬件利用率。B 把内部碎片的变化方向说反了。

[原文第 6、12–13 页，§7.2、图 18](../markdown/10-PagedAttention.md#p6) · [回看原理](#10-k04) · [重答本题](#10-q06)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么显存还有空位，却接不了新请求？　[回看原理](#10-k01)

<a id="10-s128"></a>

**补128　主要优化哪部分显存？**

- A. 优化器状态
- B. 模型梯度
- C. 训练标签
- D. 注意力键值缓存

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">However, existing systems struggle because the key-value cache (<strong>KV cache</strong>) memory for each request is huge and grows and shrinks dynamically. When managed inefficiently, this memory can be significantly wasted by fragmentation and redundant duplication, limiting the batch size.</p>

[原文第 1 页](../markdown/10-PagedAttention.md#p1) · [回看原理](#10-k01) · [返回本题](#10-s128)

</details>

<a id="10-s129"></a>

**补129　传统 KV 缓存管理的两种浪费是什么？**

- A. 分词和解码
- B. 路由和重传
- C. 碎片和重复存储
- D. 梯度和参数同步

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">When managed inefficiently, this memory can be significantly wasted by <strong>fragmentation and redundant</strong> duplication, limiting the batch size. To address this problem, we propose PagedAttention, an attention algorithm inspired by the classical virtual memory and paging techniques in operating systems.</p>

[原文第 1 页](../markdown/10-PagedAttention.md#p1) · [回看原理](#10-k01) · [返回本题](#10-s129)

</details>

<a id="10-s130"></a>

**补130　缓存浪费直接限制哪项推理参数？**

- A. 注意力头数
- B. 模型层数
- C. 批大小
- D. 词表长度

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">When managed inefficiently, this memory can be significantly wasted by fragmentation and redundant duplication, <strong>limiting the batch size</strong>. To address this problem, we propose PagedAttention, an attention algorithm inspired by the classical virtual memory and paging techniques in operating systems.</p>

[原文第 1 页](../markdown/10-PagedAttention.md#p1) · [回看原理](#10-k01) · [返回本题](#10-s130)

</details>

<a id="10-s434"></a>

**补434　预留 2048 个位置而只使用 500 个，已分配区域内部的浪费叫什么？**

- A. 缓存一致性冲突
- B. 网络拥塞
- C. 内部碎片
- D. 线程饥饿

<details>
<summary>核对答案与原文</summary>

**答案 C**　未使用空间被困在已经分配的区域内部。

<p lang="en">This can result in severe <strong>internal fragmentation</strong>, since the request’s actual length can be much shorter than its maximum length (e.g., Fig. 11).</p>

[原文第 2 页](../markdown/10-PagedAttention.md#p2) · [回看原理](#10-k01) · [返回本题](#10-s434)

</details>

<a id="10-s438"></a>

**补438　在 prompt 阶段，模型一次接收什么？**

- A. 只接收随机一个词
- B. 整段用户提示
- C. 只接收最后一个输出
- D. 只接收第一个字符

<details>
<summary>核对答案与原文</summary>

**答案 B**　提示阶段已有完整输入，后续生成才逐步增加新词元。

<p lang="en">Given a request prompt, the generation computation in the LLM service can be decomposed into two phases: The <strong>prompt phase takes</strong> the whole user prompt (x1, .</p>

[原文第 3 页](../markdown/10-PagedAttention.md#p3) · [回看原理](#10-k01) · [返回本题](#10-s438)

</details>

### 2. 块表怎样让分散的显存派上用场？　[回看原理](#10-k02)

<a id="10-s127"></a>

**补127　若将不连续的显存块映射成连续的逻辑 KV 空间，PagedAttention 借鉴了哪种机制？**

- A. 一致性哈希
- B. TCP 拥塞控制
- C. 数据库 B 树
- D. 操作系统虚拟内存分页

<details>
<summary>核对答案与原文</summary>

**答案 D**　逻辑块通过块表找到物理块，物理块可以分散在显存中。这里映射的是 KV 缓存。

<p lang="en">To address this problem, we propose PagedAttention, an attention algorithm inspired by the classical <strong>virtual memory and paging</strong> techniques in operating systems.</p>

[原文第 1 页](../markdown/10-PagedAttention.md#p1) · [回看原理](#10-k02) · [返回本题](#10-s127)

</details>

<a id="10-s131"></a>

**补131　同一序列的物理块需要如何排列？**

- A. 允许不连续
- B. 按地址逆序
- C. 必须位于同一缓存行
- D. 必须连续

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">• We propose PagedAttention, an attention algorithm that operates on KV cache stored in <strong>non-contiguous</strong> paged memory, which is inspired by the virtual memory and paging in OS.</p>

[原文第 2 页](../markdown/10-PagedAttention.md#p2) · [回看原理](#10-k02) · [返回本题](#10-s131)

</details>

<a id="10-s132"></a>

**补132　逻辑块和物理块如何建立对应关系？**

- A. 路由表
- B. 梯度矩阵
- C. 词频表
- D. 块表

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The KV block manager also maintains block tables—the <strong>mapping between logical and physical KV</strong> blocks of each request. Each block table entry records the corresponding physical blocks of a logical block and the number of filled positions.</p>

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](#10-k02) · [返回本题](#10-s132)

</details>

<a id="10-s140"></a>

**补140　块内保存多少 token 的 KV 由什么决定？**

- A. 词表大小
- B. 采样温度
- C. 请求编号
- D. 块大小

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">PagedAttention divides the request’s KV cache into blocks, each of which can contain the attention keys and values of a <strong>fixed number of tokens</strong>. In PagedAttention, the blocks for the KV cache are not necessarily stored in contiguous space.</p>

[原文第 2 页](../markdown/10-PagedAttention.md#p2) · [回看原理](#10-k02) · [返回本题](#10-s140)

</details>

<a id="10-s427"></a>

**补427　每块装 4 个 token，长度 17 的单序列最少用几块？**

- A. 17
- B. 6
- C. 5
- D. 4

<details>
<summary>核对答案与原文</summary>

**答案 C**　前四块装 16 个，最后一个还需单独一块。

<p lang="en">PagedAttention divides the request’s KV cache into blocks, each of which can contain the attention keys and values of a <strong>fixed number of tokens</strong>. In PagedAttention, the blocks for the KV cache are not necessarily stored in contiguous space.</p>

[原文第 2 页](../markdown/10-PagedAttention.md#p2) · [回看原理](#10-k02) · [返回本题](#10-s427)

</details>

<a id="10-s428"></a>

**补428　不考虑共享，块大小为 8，长度 19 时最后一块还可放几个 token？**

- A. 5
- B. 1
- C. 8
- D. 3

<details>
<summary>核对答案与原文</summary>

**答案 A**　三块共能装 24 个，24 减 19 余 5。

<p lang="en">PagedAttention divides the request’s KV cache into blocks, each of which can contain the attention keys and values of a <strong>fixed number of tokens</strong>. In PagedAttention, the blocks for the KV cache are not necessarily stored in contiguous space.</p>

[原文第 2 页](../markdown/10-PagedAttention.md#p2) · [回看原理](#10-k02) · [返回本题](#10-s428)

</details>

<a id="10-s429"></a>

**补429　每块 4 个位置，块表为 [6,2,9]，从零编号的位置 5 落在哪个物理块？**

- A. 5
- B. 2
- C. 9
- D. 6

<details>
<summary>核对答案与原文</summary>

**答案 B**　5 除以 4 商 1、余 1。按零起始下标读取块表[1]，即第二项，得到物理块 2。

<p lang="en">The KV block manager also maintains block tables—the <strong>mapping between logical and physical KV</strong> blocks of each request. Each block table entry records the corresponding physical blocks of a logical block and the number of filled positions.</p>

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](#10-k02) · [返回本题](#10-s429)

</details>

<a id="10-s430"></a>

**补430　块大小为 8，从零编号的位置 18 的块内偏移是多少？**

- A. 8
- B. 10
- C. 2
- D. 3

<details>
<summary>核对答案与原文</summary>

**答案 C**　偏移取余数，18 除以 8 余 2，商用于查块表。

<p lang="en">The KV block manager also maintains block tables—the <strong>mapping between logical and physical KV</strong> blocks of each request. Each block table entry records the corresponding physical blocks of a logical block and the number of filled positions.</p>

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](#10-k02) · [返回本题](#10-s430)

</details>

<a id="10-s435"></a>

**补435　逻辑块变动后需要维护映射，论文由谁负责？**

- A. 采样温度控制器
- B. 优化器
- C. 分词器
- D. KV 块管理器

<details>
<summary>核对答案与原文</summary>

**答案 D**　块管理器掌握每个请求的逻辑块与物理块关系。

<p lang="en">The <strong>KV block manager</strong> also maintains block tables—the mapping between logical and physical KV blocks of each request. Each block table entry records the corresponding physical blocks of a logical block and the number of filled positions.</p>

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](#10-k02) · [返回本题](#10-s435)

</details>

<a id="10-s440"></a>

**补440　只剩离散空闲块时，为什么仍能接受一个需要多块的请求？**

- A. 先缩小词表
- B. 强制一次装入一个大块
- C. 只允许长度为一
- D. 通过映射组合离散块

<details>
<summary>核对答案与原文</summary>

**答案 D**　逻辑顺序不依赖物理相邻，因此无需凑出等长连续区间。

<p lang="en">• We propose PagedAttention, an attention algorithm that operates on KV cache stored in <strong>non-contiguous paged</strong> memory, which is inspired by the virtual memory and paging in OS.</p>

[原文第 2 页](../markdown/10-PagedAttention.md#p2) · [回看原理](#10-k02) · [返回本题](#10-s440)

</details>

### 3. 同一段提示词生成两个答案，缓存能共用吗？　[回看原理](#10-k03)

<a id="10-s134"></a>

**补134　并行采样时相同的提示词缓存如何节省空间？**

- A. 多个序列共用物理块
- B. 删除全部提示词
- C. 为每个序列预留最大长度
- D. 关闭批处理

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Since both outputs share the same prompt, we only reserve space for one copy of the prompt’s state at the prompt phase; the logical blocks for the prompts of both sequences are <strong>mapped to the same physical blocks</strong>: the logical block 0 and 1 of both sequences are mapped to physical blocks 7 and 1, respectively.</p>

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](#10-k03) · [返回本题](#10-s134)

</details>

<a id="10-s135"></a>

**补135　如何追踪物理块被几个逻辑块共享？**

- A. 序列长度
- B. 访问时间戳
- C. 哈希取模
- D. 引用计数

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Since a single physical block can be mapped to multiple logical blocks, we introduce a <strong>reference count for each</strong> physical block. In this case, the reference counts for physical blocks 7 and 1 are both 2.</p>

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](#10-k03) · [返回本题](#10-s135)

</details>

<a id="10-s136"></a>

**补136　多个样本要独立修改共享块时用什么机制？**

- A. 强制合并序列
- B. 全局广播覆盖
- C. 写时复制
- D. 读时删除

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">The copy-on-write mechanism is applied only when the newly generated tokens are within an <strong>old shared block</strong>, as in parallel decoding. This involves only copying one block of data.</p>

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](#10-k03) · [返回本题](#10-s136)

</details>

<a id="10-s431"></a>

**补431　一个物理块被三个序列各引用一次，一个序列结束且无其他变化，引用数变成多少？**

- A. 0
- B. 3
- C. 2
- D. 1

<details>
<summary>核对答案与原文</summary>

**答案 C**　释放一个引用不等于释放整个共享块。

<p lang="en">Since a single physical block can be mapped to multiple logical blocks, we introduce a <strong>reference count for each</strong> physical block. In this case, the reference counts for physical blocks 7 and 1 are both 2.</p>

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](#10-k03) · [返回本题](#10-s431)

</details>

<a id="10-s432"></a>

**补432　四个候选共用两个已满的前缀块，相对各自复制节省几块？**

- A. 4
- B. 8
- C. 6
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 C**　独占时共 8 块，共享时仅要 2 块。

<p lang="en">Since both outputs share the same prompt, we only reserve space for one copy of the prompt’s state at the prompt phase; the logical blocks for the prompts of both sequences are <strong>mapped to the same physical blocks</strong>: the logical block 0 and 1 of both sequences are mapped to physical blocks 7 and 1, respectively.</p>

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](#10-k03) · [返回本题](#10-s432)

</details>

<a id="10-s433"></a>

**补433　两个序列共享半满的末块，只有其中一个需要独立写入，哪种做法避免破坏另一个序列？**

- A. 立即释放所有块
- B. 复制待写块再修改
- C. 只改引用数不改映射
- D. 直接覆盖共享块

<details>
<summary>核对答案与原文</summary>

**答案 B**　写时复制将变化限制在有写冲突的块上。

<p lang="en">The copy-on-write mechanism is applied only when the newly generated tokens are within an <strong>old shared block</strong>, as in parallel decoding. This involves only copying one block of data.</p>

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](#10-k03) · [返回本题](#10-s433)

</details>

<a id="10-s439"></a>

**补439　请求完成后，对它独占且不再使用的物理块应如何处理？**

- A. 永久保留
- B. 写入模型参数
- C. 回收再利用
- D. 删除整个块表系统

<details>
<summary>核对答案与原文</summary>

**答案 C**　回收空闲块使其他请求能按需增长。

<p lang="en">Once a request completes, <strong>its blocks are freed</strong> from memory, and the blocks of a preempted sequence are brought back in to continue the processing of that sequence.</p>

[原文第 8 页](../markdown/10-PagedAttention.md#p8) · [回看原理](#10-k03) · [返回本题](#10-s439)

</details>

### 4. 吞吐量提高，等于每次计算都加速吗？　[回看原理](#10-k04)

<a id="10-s133"></a>

**补133　论文基于该算法构建了什么系统？**

- A. vLLM
- B. FaSST
- C. AlpaServe
- D. Spark

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">On top of it, <strong>we build vLLM</strong>, an LLM serving system that achieves (1) near-zero waste in KV cache memory and (2) flexible sharing of KV cache within and across requests to further reduce memory usage.</p>

[原文第 1 页](../markdown/10-PagedAttention.md#p1) · [回看原理](#10-k04) · [返回本题](#10-s133)

</details>

<a id="10-s137"></a>

**补137　文中 vLLM 采用什么请求优先策略？**

- A. 最新请求优先
- B. 最长作业优先
- C. 先来先服务
- D. 随机抽取

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">In vLLM, we adopt the <strong>first-come-first-serve</strong> (FCFS) scheduling policy for all requests, ensuring fairness and preventing starvation. When vLLM needs to preempt requests, it ensures that the earliest arrived requests are served first and the latest requests are preempted first.</p>

[原文第 8 页](../markdown/10-PagedAttention.md#p8) · [回看原理](#10-k04) · [返回本题](#10-s137)

</details>

<a id="10-s138"></a>

**补138　恢复被抢占序列时，重计算策略重建什么？**

- A. 模型权重
- B. KV 缓存
- C. 词表
- D. 位置编码公式

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">In this case, <strong>we simply recompute</strong> the KV cache when the preempted sequences are rescheduled.</p>

[原文第 8 页](../markdown/10-PagedAttention.md#p8) · [回看原理](#10-k04) · [返回本题](#10-s138)

</details>

<a id="10-s139"></a>

**补139　换出策略从哪里释放缓存空间？**

- A. 磁盘目录
- B. 网卡内存
- C. CPU 寄存器
- D. GPU 显存

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The system needs to make scheduling decisions, such as deleting or <strong>swapping out the KV</strong> cache of some requests from GPU memory.</p>

[原文第 4 页](../markdown/10-PagedAttention.md#p4) · [回看原理](#10-k04) · [返回本题](#10-s139)

</details>

<a id="10-s436"></a>

**补436　甲先到、乙后到但乙更短，按原论文 FCFS 谁优先？**

- A. 看词表大小
- B. 甲
- C. 随机
- D. 乙

<details>
<summary>核对答案与原文</summary>

**答案 B**　FCFS 按到达顺序确定优先级，不能直接等同最短作业优先。

<p lang="en">In vLLM, we adopt the <strong>first-come-first-serve</strong> (FCFS) scheduling policy for all requests, ensuring fairness and preventing starvation. When vLLM needs to preempt requests, it ensures that the earliest arrived requests are served first and the latest requests are preempted first.</p>

[原文第 8 页](../markdown/10-PagedAttention.md#p8) · [回看原理](#10-k04) · [返回本题](#10-s436)

</details>

<a id="10-s437"></a>

**补437　被抢占后不想保留一份换出的缓存，恢复时要额外付出什么？**

- A. 重训全部权重
- B. 重建词表
- C. 增加注意力头
- D. 重新计算历史 KV

<details>
<summary>核对答案与原文</summary>

**答案 D**　重计算用计算时间换取缓存存储和换入换出开销。

<p lang="en">In this case, <strong>we simply recompute</strong> the KV cache when the preempted sequences are rescheduled.</p>

[原文第 8 页](../markdown/10-PagedAttention.md#p8) · [回看原理](#10-k04) · [返回本题](#10-s437)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
