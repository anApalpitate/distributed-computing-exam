# 01-MapReduce　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/01-MapReduce.md) · [原文阅读](../markdown/01-MapReduce.md)

<a id="01-a01"></a>

### 01-q01　**答案 D**

Reduce 的输入按中间键分组。原始切片是 Map 的输入。同一切片中的不同词可能进入不同组。

[原文第 1–2 页](../markdown/01-MapReduce.md#p1) · [回看原理](../notes/01-MapReduce.md#01-k01) · [重答本题](../questions/01-MapReduce.md#01-q01)

<a id="01-a02"></a>

### 01-q02　**答案 C**

键决定分区，输入位置只影响从哪台机器读取。排序负责在分区内把同键记录聚在一起。

[原文第 3–4、6 页](../markdown/01-MapReduce.md#p3) · [回看原理](../notes/01-MapReduce.md#01-k02) · [重答本题](../questions/01-MapReduce.md#01-q02)

<a id="01-a03"></a>

### 01-q03　**答案 D**

依赖丢失的是本地中间文件。已持久化的最终输出并不因此失效。

[原文第 4–5 页](../markdown/01-MapReduce.md#p4) · [回看原理](../notes/01-MapReduce.md#01-k03) · [重答本题](../questions/01-MapReduce.md#01-q03)

<a id="01-a04"></a>

### 01-q04　**答案 A**

局部和能把多个重复项缩成一项。输入副本改善读入位置，无法直接缩小中间记录。

[原文第 5–6 页](../markdown/01-MapReduce.md#p5) · [回看原理](../notes/01-MapReduce.md#01-k04) · [重答本题](../questions/01-MapReduce.md#01-q04)

<a id="01-a05"></a>

### 01-q05　**答案 D**

备份执行针对慢任务，不必等到机器被判死。其他分区处理的是不同键，不能替代这个分区的计算。

[原文第 6、10 页](../markdown/01-MapReduce.md#p6) · [回看原理](../notes/01-MapReduce.md#01-k05) · [重答本题](../questions/01-MapReduce.md#01-q05)
