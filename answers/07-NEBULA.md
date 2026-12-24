# 07-NEBULA　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/07-NEBULA.md) · [原文阅读](../markdown/07-NEBULA.md)

<a id="07-a01"></a>

### 07-q01　**答案 A**

流量进入服务器后仍需搬运和访问。单看网速无法判断处理是否及时。

[原文第 1–3 页](../markdown/07-NEBULA.md#p1) · [回看原理](../notes/07-NEBULA.md#07-k01) · [重答本题](../questions/07-NEBULA.md#07-q01)

<a id="07-a02"></a>

### 07-q02　**答案 B**

多个独立队列的工作量可以不同，机器平均利用率会掩盖这种失衡。

[原文第 3–5 页](../markdown/07-NEBULA.md#p3) · [回看原理](../notes/07-NEBULA.md#07-k02) · [重答本题](../questions/07-NEBULA.md#07-q02)

<a id="07-a03"></a>

### 07-q03　**答案 B**

共享管理缩小活跃缓冲范围。L1 预取主要缩短目标核心随后读取的等待。

[原文第 5–7 页](../markdown/07-NEBULA.md#p5) · [回看原理](../notes/07-NEBULA.md#07-k03) · [重答本题](../questions/07-NEBULA.md#07-q03)

<a id="07-a04"></a>

### 07-q04　**答案 A**

提示包含地址和大小，作用是提前取得载荷，不能替代应用计算。

[原文第 7–8 页](../markdown/07-NEBULA.md#p7) · [回看原理](../notes/07-NEBULA.md#07-k04) · [重答本题](../questions/07-NEBULA.md#07-q04)

<a id="07-a05"></a>

### 07-q05　**答案 D**

第二个请求可在第一个运行期间预取。无限排队会损害及时调度。

[原文第 7–10 页](../markdown/07-NEBULA.md#p7) · [回看原理](../notes/07-NEBULA.md#07-k05) · [重答本题](../questions/07-NEBULA.md#07-q05)
