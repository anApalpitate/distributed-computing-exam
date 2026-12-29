# 10-PagedAttention　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/10-PagedAttention.md) · [原文阅读](../markdown/10-PagedAttention.md)

<a id="10-a01"></a>

### 10-q01　**答案 C**

**C** 块表像页表一样把逻辑编号映射到物理位置，所以相邻块可分散在第 7 和第 2 块。
- **A** 两块都在显存中，没有淘汰。
- **B** 未把数据移到磁盘。
- **D** 连续分区无法解释两个物理块不相邻。

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k02) · [重答本题](../questions/10-PagedAttention.md#10-q01)

<a id="10-a02"></a>

### 10-q02　**答案 A**

**A** 19 个词元已占 3 块，剩余 3 × 8 − 19 = 5 个位置，恰好够用。
- **B** 到第 25 个词元才需新块。
- **C** 2 是已填满的块数。
- **D** 3 是追加后的总块数。

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k02) · [重答本题](../questions/10-PagedAttention.md#10-q02)

<a id="10-a03"></a>

### 10-q03　**答案 D**

**D** 80 − 50 = 30 个空位在已分配区内部，直到结束也没用上，属于内部碎片。
- **A** 外部碎片在已分配区域之间。
- **B** 请求已结束，空位以后也用不到。
- **C** 共享前缀存放了有效数据，题中还是独占。

[原文第 4 页](../markdown/10-PagedAttention.md#p4) · [回看原理](../notes/10-PagedAttention.md#10-k01) · [重答本题](../questions/10-PagedAttention.md#10-q03)

<a id="10-a04"></a>

### 10-q04　**答案 B**

**B** 写时复制只分离要修改的尾块，更新第一分支的映射，其余块仍共享。
- **A** 复制全部能隔离写入，但浪费了仍可共享的前缀。
- **C** 直接写会改变另一分支看到的共享数据。
- **D** 只改逻辑编号，底层仍写到同一块。

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](../notes/10-PagedAttention.md#10-k03) · [重答本题](../questions/10-PagedAttention.md#10-q04)

<a id="10-a05"></a>

### 10-q05　**答案 C**

**C** 按需分配减少闲置显存。每批请求数的增幅超过每批耗时的增幅，吞吐量就会上升。
- **A** 历史词元都还需要，变的是存放方式。
- **B** 分页管理 KV 缓存，模型权重大小不变。
- **D** 每个词元的键值维度由模型决定。

[原文第 6、12 页](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k04) · [重答本题](../questions/10-PagedAttention.md#10-q05)

<a id="10-a06"></a>

### 10-q06　**答案 A**

**A** 每块只剩一个词元，块内可并行读算的数据太少，效率损失可能超过节省空间的收益。
- **B** 向量长度由模型决定。
- **C** 块表仍允许物理地址不连续。
- **D** 相同前缀仍可映射到同一物理块。

[原文第 12–13 页](../markdown/10-PagedAttention.md#p12) · [回看原理](../notes/10-PagedAttention.md#10-k04) · [重答本题](../questions/10-PagedAttention.md#10-q06)
