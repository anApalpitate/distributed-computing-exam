# 08-HydraRPC　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/08-HydraRPC.md) · [原文阅读](../markdown/08-HydraRPC.md)

<a id="08-a01"></a>

### 08-q01　**答案 C**

关键是共享区域和内存访问语义，网内聚合属于另一种思路。

[原文第 2–4 页](../markdown/08-HydraRPC.md#p2) · [回看原理](../notes/08-HydraRPC.md#08-k01) · [重答本题](../questions/08-HydraRPC.md#08-q01)

<a id="08-a02"></a>

### 08-q02　**答案 B**

发送端的虚拟地址在接收端可能无效。若对象距共享区起点 64 字节，接收端用自己的映射基址加 64 就能定位同一对象。偏移只说明位置，对象是否写完仍要靠同步机制判断。

[原文第 4–5 页](../markdown/08-HydraRPC.md#p4) · [回看原理](../notes/08-HydraRPC.md#08-k02) · [重答本题](../questions/08-HydraRPC.md#08-q02)

<a id="08-a03"></a>

### 08-q03　**答案 D**

客户端写入新值后，服务端可能仍从自己的缓存读到旧副本。绕过缓存或刷新相关缓存行能让两端通过共享设备内存交换更新。还要约束数据和就绪标志的写入顺序，才能避免接收端过早读取。

[原文第 5 页](../markdown/08-HydraRPC.md#p5) · [回看原理](../notes/08-HydraRPC.md#08-k03) · [重答本题](../questions/08-HydraRPC.md#08-q03)

<a id="08-a04"></a>

### 08-q04　**答案 C**

文中描述了中断构想，也交代了邮箱限制，不能把它当成论文已经验证的通知路径。

[原文第 5–6 页](../markdown/08-HydraRPC.md#p5) · [回看原理](../notes/08-HydraRPC.md#08-k04) · [重答本题](../questions/08-HydraRPC.md#08-q04)

<a id="08-a05"></a>

### 08-q05　**答案 D**

每个尚未确认的请求都占一个窗口名额。窗口允许 8 条在途请求、已有 6 条尚未确认时，在新的确认到达前最多再发 2 条。确认到达后，窗口才能向前移动。

[原文第 6–7 页](../markdown/08-HydraRPC.md#p6) · [回看原理](../notes/08-HydraRPC.md#08-k05) · [重答本题](../questions/08-HydraRPC.md#08-q05)
