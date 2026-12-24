# 17-Tesla　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/17-Tesla.md) · [原文阅读](../markdown/17-Tesla.md)

<a id="17-a01"></a>

### 17-q01　**答案 B**

不同阶段负载会变化，共用处理器可以减少静态划分造成的空闲。

[原文第 1–3 页](../markdown/17-Tesla.md#p1) · [回看原理](../notes/17-Tesla.md#17-k01) · [重答本题](../questions/17-Tesla.md#17-q01)

<a id="17-a02"></a>

### 17-q02　**答案 D**

SM 是硬件，索引和参数是程序用来描述工作的工具。

[原文第 4–6 页](../markdown/17-Tesla.md#p4) · [回看原理](../notes/17-Tesla.md#17-k02) · [重答本题](../questions/17-Tesla.md#17-q02)

<a id="17-a03"></a>

### 17-q03　**答案 D**

分歧的判定边界是同一执行组。不同 warp 本来就能独立调度。

[原文第 6–7 页](../markdown/17-Tesla.md#p6) · [回看原理](../notes/17-Tesla.md#17-k03) · [重答本题](../questions/17-Tesla.md#17-q03)

<a id="17-a04"></a>

### 17-q04　**答案 C**

地址分布决定能否合并，分支是否一致取决于控制流。

[原文第 7–8 页](../markdown/17-Tesla.md#p7) · [回看原理](../notes/17-Tesla.md#17-k04) · [重答本题](../questions/17-Tesla.md#17-q04)

<a id="17-a05"></a>

### 17-q05　**答案 A**

对跨块顺序的隐式依赖限制了调度自由度，不能从块号推出实际完成顺序。

[原文第 12–15 页](../markdown/17-Tesla.md#p12) · [回看原理](../notes/17-Tesla.md#17-k05) · [重答本题](../questions/17-Tesla.md#17-q05)
