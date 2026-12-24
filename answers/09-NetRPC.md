# 09-NetRPC　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/09-NetRPC.md) · [原文阅读](../markdown/09-NetRPC.md)

<a id="09-a01"></a>

### 09-q01　**答案 C**

交换机承担可表达的有限操作，主机保留应用逻辑。共享内存是另一类方案。

[原文第 2–4 页](../markdown/09-NetRPC.md#p2) · [回看原理](../notes/09-NetRPC.md#09-k01) · [重答本题](../questions/09-NetRPC.md#09-q01)

<a id="09-a02"></a>

### 09-q02　**答案 A**

应用用受限原语描述计算，底层报文组织和设备细节由系统处理。

[原文第 5–6 页](../markdown/09-NetRPC.md#p5) · [回看原理](../notes/09-NetRPC.md#09-k02) · [重答本题](../questions/09-NetRPC.md#09-q02)

<a id="09-a03"></a>

### 09-q03　**答案 B**

加法本身不满足重复执行结果不变的要求，需要对状态更新去重。

[原文第 7–8 页](../markdown/09-NetRPC.md#p7) · [回看原理](../notes/09-NetRPC.md#09-k03) · [重答本题](../questions/09-NetRPC.md#09-q03)

<a id="09-a04"></a>

### 09-q04　**答案 B**

重复同一硬件操作无法扩大数字范围。回退让应用仍可获得正确结果。

[原文第 8–9 页](../markdown/09-NetRPC.md#p8) · [回看原理](../notes/09-NetRPC.md#09-k04) · [重答本题](../questions/09-NetRPC.md#09-q04)

<a id="09-a05"></a>

### 09-q05　**答案 A**

读取、清空映射和按计数控制转发是不同操作。论文表 1 把原语和应用类型放在一起比较。

[原文第 5–6 页，表 1、2](../markdown/09-NetRPC.md#p5) · [回看原理](../notes/09-NetRPC.md#09-k05) · [重答本题](../questions/09-NetRPC.md#09-q05)
