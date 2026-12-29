# 10-PagedAttention　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/10-PagedAttention.md) · [原文阅读](../markdown/10-PagedAttention.md)

<a id="10-a01"></a>

### 10-q01　**答案 C**

页表把逻辑顺序与物理位置分开。B 的换出涉及存储层次间的迁移，同一块显存内的不连续布局也能用分页实现。

[原文第 1–2、6 页，图 6](../markdown/10-PagedAttention.md#p1) · [回看原理](../notes/10-PagedAttention.md#10-k02) · [重答本题](../questions/10-PagedAttention.md#10-q01)

<a id="10-a02"></a>

### 10-q02　**答案 A**

现有 3 块共 24 个位置，新增 5 个正好填满。B 提前申请了第 25 个词元才需要的块。

[原文第 6 页，§4.3](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k02) · [重答本题](../questions/10-PagedAttention.md#10-q02)

<a id="10-a03"></a>

### 10-q03　**答案 D**

这 30 个位置在已分配区内，直到结束也没用上。A 指分配区外的空隙，B 所说的预留之后会用到。

[原文第 4 页，图 3](../markdown/10-PagedAttention.md#p4) · [回看原理](../notes/10-PagedAttention.md#10-k01) · [重答本题](../questions/10-PagedAttention.md#10-q03)

<a id="10-a04"></a>

### 10-q04　**答案 B**

写时复制只需为准备写入的分支复制共享尾块，并更新它的块表。其余已满的前缀块仍可共享。
- **A** 复制全部历史块，连无需修改的前缀也占了两份空间。
- **C、D** 仍然写到同一个物理位置。即使逻辑块号不同，一个分支的写入也会影响另一个分支。

[原文第 7 页，图 8](../markdown/10-PagedAttention.md#p7) · [回看原理](../notes/10-PagedAttention.md#10-k03) · [重答本题](../questions/10-PagedAttention.md#10-q04)

<a id="10-a05"></a>

### 10-q05　**答案 C**

按需分块能减少预留但用不上的显存，让同一批容纳更多请求。只要每批处理的请求数增幅超过整批耗时的增幅，单位时间完成的请求就会增加。内核耗时只反映其中一步，分块也没有删掉历史词元。

[原文第 5–6、12 页，§7.1](../markdown/10-PagedAttention.md#p5) · [回看原理](../notes/10-PagedAttention.md#10-k04) · [重答本题](../questions/10-PagedAttention.md#10-q05)

<a id="10-a06"></a>

### 10-q06　**答案 A**

小块能减少最后一块中的空位，但每块可同时读取和处理的 KV 数据也变少，GPU 可能无法充分利用并行计算资源。因此显存浪费减少并不能保证执行更快。

[原文第 6、12–13 页，§7.2、图 18](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k04) · [重答本题](../questions/10-PagedAttention.md#10-q06)
