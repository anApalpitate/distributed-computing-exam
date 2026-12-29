# 10-PagedAttention　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/10-PagedAttention.md) · [原文阅读](../markdown/10-PagedAttention.md)

<a id="10-a01"></a>

### 10-q01　**答案 C**

页表允许相邻虚拟页对应不连续的物理页，KV 块表也分离了逻辑顺序和存放位置。题中没有发生淘汰或换出，连续分区反而要求连续空间。

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k02) · [重答本题](../questions/10-PagedAttention.md#10-q01)

<a id="10-a02"></a>

### 10-q02　**答案 A**

19 个词元占 3 块，共有 24 个位置，剩下的 5 个位置恰好够用。3 是总块数，2 是已经填满的块数，直到第 25 个词元才需再申请 1 块。

[原文第 6 页](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k02) · [重答本题](../questions/10-PagedAttention.md#10-q02)

<a id="10-a03"></a>

### 10-q03　**答案 D**

这 30 个位置在已分配区内部，直到结束也未写入，属于内部碎片。外部碎片位于分配区之间。实际用到的预留位置和已存放前缀的共享位置都保存过有效数据。

[原文第 4 页](../markdown/10-PagedAttention.md#p4) · [回看原理](../notes/10-PagedAttention.md#10-k01) · [重答本题](../questions/10-PagedAttention.md#10-q03)

<a id="10-a04"></a>

### 10-q04　**答案 B**

写时复制只分离将被修改的物理块，其余前缀仍可共享。复制全部历史会浪费空间，直接写和仅改逻辑编号都不能隔离同一物理块上的写入。

[原文第 7 页](../markdown/10-PagedAttention.md#p7) · [回看原理](../notes/10-PagedAttention.md#10-k03) · [重答本题](../questions/10-PagedAttention.md#10-q04)

<a id="10-a05"></a>

### 10-q05　**答案 C**

批量增幅超过每批耗时的增幅时，总吞吐量仍会上升。按需分块减少的是未使用的显存，不会裁掉历史词元、压缩权重或改变键值维度。

[原文第 6、12 页](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k04) · [重答本题](../questions/10-PagedAttention.md#10-q05)

<a id="10-a06"></a>

### 10-q06　**答案 A**

块越小，尾部空位越少，但供 GPU 并行处理的块内数据也越少。论文在 ShareGPT 负载上报告的最佳区间是每块 16 至 128 个词元。分块大小不会改变每个词元的向量维度，也不要求物理连续或禁止前缀共享。

[原文第 12–13 页](../markdown/10-PagedAttention.md#p12) · [回看原理](../notes/10-PagedAttention.md#10-k04) · [重答本题](../questions/10-PagedAttention.md#10-q06)
