# 19-Pascal-NVLink　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/19-Pascal-NVLink.md) · [原文阅读](../markdown/19-Pascal-NVLink.md)

<a id="19-a01"></a>

### 19-q01　**答案 B**

HBM2 通过宽接口提高本卡的显存带宽。NVLink 和 PCIe 主要承担设备间传输，寄存器增多可能减少溢出访存，但不提高显存接口本身的带宽。

[原文第 2–3 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](../notes/19-Pascal-NVLink.md#19-k01) · [重答本题](../questions/19-Pascal-NVLink.md#19-q01)

<a id="19-a02"></a>

### 19-q02　**答案 B**

每个元素由 4 字节减到 2 字节。FP16 的指数位和尾数位更少，范围和精度都会受影响。字节数减半也不能保证计算和其他开销一起减半。

[原文第 3–4 页](../markdown/19-Pascal-NVLink.md#p3) · [回看原理](../notes/19-Pascal-NVLink.md#19-k02) · [重答本题](../questions/19-Pascal-NVLink.md#19-q02)

<a id="19-a03"></a>

### 19-q03　**答案 A**

指令级抢占可以保存运行状态，让出设备后再恢复。等块或整个网格结束都达不到提前切换的要求，块内屏障只协调到达同步点的线程。

[原文第 5–6 页](../markdown/19-Pascal-NVLink.md#p5) · [回看原理](../notes/19-Pascal-NVLink.md#19-k03) · [重答本题](../questions/19-Pascal-NVLink.md#19-q03)

<a id="19-a04"></a>

### 19-q04　**答案 D**

统一内存允许两端用同一指针访问受管数据，系统处理缺页和页面迁移。程序无须维护两份副本或直接操作物理地址和页表。迁移仍有成本，共享数据仍须正确同步。

[原文第 6–7 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](../notes/19-Pascal-NVLink.md#19-k04) · [重答本题](../questions/19-Pascal-NVLink.md#19-q04)

<a id="19-a05"></a>

### 19-q05　**答案 D**

NVLink 是 GP100 引入的高速设备互联。PCI Express 也能传输设备数据，但在这之前就已使用。HBM2 和 GDDR5 属于显存技术。

[原文第 7–9 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](../notes/19-Pascal-NVLink.md#19-k05) · [重答本题](../questions/19-Pascal-NVLink.md#19-q05)
