# 06-Breakwater　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/06-Breakwater.md) · [原文阅读](../markdown/06-Breakwater.md)

<a id="06-a01"></a>

### 06-q01　**答案 C**

服务端即使拒绝请求也要收包、检查并作出响应。这些步骤的开销可能接近处理一个短请求的成本。过载时，大量拒绝操作会挤占正常服务的 CPU 时间，让无信用的请求先留在客户端可以减少这种开销。

[原文第 2–5 页](../markdown/06-Breakwater.md#p2) · [回看原理](../notes/06-Breakwater.md#06-k01) · [重答本题](../questions/06-Breakwater.md#06-q01)

<a id="06-a02"></a>

### 06-q02　**答案 C**

同样排着十个请求，等待十次查表和等待十次复杂计算的耗时可能相差很大。服务端测得的排队时延直接反映请求等待处理的时间。端到端延迟还包含网络传输和实际执行时间。

[原文第 6–7 页](../markdown/06-Breakwater.md#p6) · [回看原理](../notes/06-Breakwater.md#06-k02) · [重答本题](../questions/06-Breakwater.md#06-q02)

<a id="06-a03"></a>

### 06-q03　**答案 C**

排队时延过高说明请求来不及处理。控制器按比例削减总信用，减少客户端随后能发出的请求，让服务端有机会消化积压。低于目标时才加性增加信用。

[原文第 6–8 页](../markdown/06-Breakwater.md#p6) · [回看原理](../notes/06-Breakwater.md#06-k03) · [重答本题](../questions/06-Breakwater.md#06-q03)

<a id="06-a04"></a>

### 06-q04　**答案 C**

需求信息可能过时，部分信用会发给暂时没有请求的客户端。若只按处理能力等额发放，其他客户端即使有请求也可能缺少信用，导致服务器空闲。适度多发能降低这种风险，代价是多方同时用完信用时可能短暂过载。

[原文第 7–8 页](../markdown/06-Breakwater.md#p7) · [回看原理](../notes/06-Breakwater.md#06-k04) · [重答本题](../questions/06-Breakwater.md#06-q04)

<a id="06-a05"></a>

### 06-q05　**答案 A**

减少下一轮信用只能约束之后发出的请求，已经入队的请求仍在等待。服务端的延迟型主动队列管理（AQM）可以按排队时延丢弃部分请求，防止积压继续拖慢后续请求。

[原文第 7–9 页](../markdown/06-Breakwater.md#p7) · [回看原理](../notes/06-Breakwater.md#06-k05) · [重答本题](../questions/06-Breakwater.md#06-q05)
