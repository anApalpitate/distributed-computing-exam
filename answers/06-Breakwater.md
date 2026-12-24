# 06-Breakwater　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/06-Breakwater.md) · [原文阅读](../markdown/06-Breakwater.md)

<a id="06-a01"></a>

### 06-q01　**答案 C**

拒绝也消耗稀缺的 CPU 时间。若全部留给服务器拒绝，过载时仍可能没有足够资源处理有效请求。

[原文第 2–5 页](../markdown/06-Breakwater.md#p2) · [回看原理](../notes/06-Breakwater.md#06-k01) · [重答本题](../questions/06-Breakwater.md#06-q01)

<a id="06-a02"></a>

### 06-q02　**答案 C**

队长忽略不同任务的处理成本。排队时延能反映新请求实际上要等多久。

[原文第 6–7 页](../markdown/06-Breakwater.md#p6) · [回看原理](../notes/06-Breakwater.md#06-k02) · [重答本题](../questions/06-Breakwater.md#06-q02)

<a id="06-a03"></a>

### 06-q03　**答案 C**

反馈方向应抑制新负载；低于目标时才适合加性提高总预算。

[原文第 6–8 页](../markdown/06-Breakwater.md#p6) · [回看原理](../notes/06-Breakwater.md#06-k03) · [重答本题](../questions/06-Breakwater.md#06-q03)

<a id="06-a04"></a>

### 06-q04　**答案 C**

超额发放提高利用率，但无法保证绝不排队。它以短时超载风险换取更快响应。

[原文第 7–8 页](../markdown/06-Breakwater.md#p7) · [回看原理](../notes/06-Breakwater.md#06-k04) · [重答本题](../questions/06-Breakwater.md#06-q04)

<a id="06-a05"></a>

### 06-q05　**答案 A**

AQM 是超额发放后的保护措施，常规入口控制仍由信用负责。

[原文第 7–9 页](../markdown/06-Breakwater.md#p7) · [回看原理](../notes/06-Breakwater.md#06-k05) · [重答本题](../questions/06-Breakwater.md#06-q05)
