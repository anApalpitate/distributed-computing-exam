# 09-NetRPC　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/09-NetRPC.md) · [原文阅读](../markdown/09-NetRPC.md)

<a id="09-a01"></a>

### 09-q01　**答案 C**

开发者描述可在网络中处理的数据和操作，系统负责底层报文及设备细节。逐台配置和管理流水线正是想省去的工作，交换机也只执行受支持的操作，应用逻辑仍留在主机。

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

极值提示可能发生溢出。客户端代理标记并重发相关数据，服务器代理可用更宽的整数或浮点数重算。截断和忽略输入都损失信息，原位宽重算仍有溢出风险。

[原文第 8 页](../markdown/09-NetRPC.md#p8) · [回看原理](../notes/09-NetRPC.md#09-k04) · [重答本题](../questions/09-NetRPC.md#09-q04)

<a id="09-a05"></a>

### 09-q05　**答案 A**

CntFwd 同时执行计数、阈值判断和条件转发。Map.addTo 可以累加但不包含这套转发条件，Map.clear 清空状态，Map.get 读取已有值。

[原文第 6 页](../markdown/09-NetRPC.md#p6) · [回看原理](../notes/09-NetRPC.md#09-k05) · [重答本题](../questions/09-NetRPC.md#09-q05)
