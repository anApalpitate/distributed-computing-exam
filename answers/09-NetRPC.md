# 09-NetRPC　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/09-NetRPC.md) · [原文阅读](../markdown/09-NetRPC.md)

<a id="09-a01"></a>

### 09-q01　**答案 C**

NetRPC 让应用用接口描述网内数据及操作，减少了手写报文格式和交换机程序的工作。开发者不必逐次配置转发表或编排流水线，交换机也只执行支持的操作，应用的其余逻辑仍在主机上运行。

[原文第 2–3 页](../markdown/09-NetRPC.md#p2) · [回看原理](../notes/09-NetRPC.md#09-k01) · [重答本题](../questions/09-NetRPC.md#09-q01)

<a id="09-a02"></a>

### 09-q02　**答案 A**

NetFilter 通过受限原语描述对数据的处理，例如累加某个键的值。它不负责主机线程调度、缓冲区配额或物理端口配置。

[原文第 5–6 页](../markdown/09-NetRPC.md#p5) · [回看原理](../notes/09-NetRPC.md#09-k02) · [重答本题](../questions/09-NetRPC.md#09-q02)

<a id="09-a03"></a>

### 09-q03　**答案 B**

两次加法共增加 10，正确结果应只增加 5，偏差为多 5。确认丢失不会撤销第一次更新。多 10 混淆了累计增量与超出的部分，只有正确去重才没有偏差。

[原文第 7–8 页](../markdown/09-NetRPC.md#p7) · [回看原理](../notes/09-NetRPC.md#09-k03) · [重答本题](../questions/09-NetRPC.md#09-q03)

<a id="09-a04"></a>

### 09-q04　**答案 B**

客户端代理重发相关数据，交换机直接转发，服务器代理用更宽的整数或浮点数重算。只转换已经饱和的结果无法恢复丢失的信息，漏掉一项会改变总和，原样重算仍可能溢出。

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](../notes/09-NetRPC.md#09-k04) · [重答本题](../questions/09-NetRPC.md#09-q04)

<a id="09-a05"></a>

### 09-q05　**答案 A**

CntFwd 同时执行计数、阈值判断和条件转发。Map.addTo 可以累加但不包含这套转发条件，Map.clear 清空状态，Map.get 读取已有值。

[原文第 6 页](../markdown/09-NetRPC.md#p6) · [回看原理](../notes/09-NetRPC.md#09-k05) · [重答本题](../questions/09-NetRPC.md#09-q05)
