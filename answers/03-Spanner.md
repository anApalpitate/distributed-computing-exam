# 03-Spanner　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/03-Spanner.md) · [原文阅读](../markdown/03-Spanner.md)

<a id="03-a01"></a>

### 03-q01　**答案 D**

约束针对现实中已经先后完成和开始的事务，不限定物理机器，也不能只凭重叠事务的启动次序排序。

[原文第 1、6–7 页](../markdown/03-Spanner.md#p1) · [回看原理](../notes/03-Spanner.md#03-k01) · [重答本题](../questions/03-Spanner.md#03-q01)

<a id="03-a02"></a>

### 03-q02　**答案 D**

要证明时间已过某值，需要看下界。中点只是估计，上界也不足以证明已经经过该时刻。

[原文第 5–6 页](../markdown/03-Spanner.md#p5) · [回看原理](../notes/03-Spanner.md#03-k02) · [重答本题](../questions/03-Spanner.md#03-q02)

<a id="03-a03"></a>

### 03-q03　**答案 D**

提交等待消除的是时间先后关系的不确定性；副本完成一次写入并不等于时钟条件已满足。

[原文第 6–8 页](../markdown/03-Spanner.md#p6) · [回看原理](../notes/03-Spanner.md#03-k03) · [重答本题](../questions/03-Spanner.md#03-q03)

<a id="03-a04"></a>

### 03-q04　**答案 A**

组内日志复制不能独自决定另一组是否也能提交，时间戳也无法代替准备与决定过程。

[原文第 2–3、8 页](../markdown/03-Spanner.md#p2) · [回看原理](../notes/03-Spanner.md#03-k04) · [重答本题](../questions/03-Spanner.md#03-q04)

<a id="03-a05"></a>

### 03-q05　**答案 C**

一致快照要求同一时间点和足够的副本进度。各自最新可能拼出从未同时存在的状态。

[原文第 7–8 页](../markdown/03-Spanner.md#p7) · [回看原理](../notes/03-Spanner.md#03-k05) · [重答本题](../questions/03-Spanner.md#03-q05)
