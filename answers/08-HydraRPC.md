# 08-HydraRPC　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/08-HydraRPC.md) · [原文阅读](../markdown/08-HydraRPC.md)

<a id="08-a01"></a>

### 08-q01　**答案 C**

关键是共享区域和内存访问语义，网内聚合属于另一种思路。

[原文第 2–4 页](../markdown/08-HydraRPC.md#p2) · [回看原理](../notes/08-HydraRPC.md#08-k01) · [重答本题](../questions/08-HydraRPC.md#08-q01)

<a id="08-a02"></a>

### 08-q02　**答案 B**

位置和就绪是两个问题。偏移说明数据在哪里，通知机制说明何时可以访问。

[原文第 4–5 页](../markdown/08-HydraRPC.md#p4) · [回看原理](../notes/08-HydraRPC.md#08-k02) · [重答本题](../questions/08-HydraRPC.md#08-q02)

<a id="08-a03"></a>

### 08-q03　**答案 D**

两端都能访问同一物理区域和两端始终读到一致副本，是两项不同保证。

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](../notes/08-HydraRPC.md#08-k03) · [重答本题](../questions/08-HydraRPC.md#08-q03)

<a id="08-a04"></a>

### 08-q04　**答案 C**

文中描述了中断构想，也交代了邮箱限制，不能把它当成论文已经验证的通知路径。

[原文第 5–6 页](../markdown/08-HydraRPC.md#p5) · [回看原理](../notes/08-HydraRPC.md#08-k04) · [重答本题](../questions/08-HydraRPC.md#08-q04)

<a id="08-a05"></a>

### 08-q05　**答案 D**

窗口协调流量。它既不负责把地址翻译成偏移，也不解决跨主机的缓存一致性。

[原文第 6–7 页](../markdown/08-HydraRPC.md#p6) · [回看原理](../notes/08-HydraRPC.md#08-k05) · [重答本题](../questions/08-HydraRPC.md#08-q05)
