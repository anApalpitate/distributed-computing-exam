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

GP100 支持指令级计算抢占，能够在指令边界保存状态并在之后恢复。它不必等线程块或网格结束。线程块内的屏障用来协调线程，并非抢占的必要条件。

[原文第 5–6 页](../markdown/19-Pascal-NVLink.md#p5) · [回看原理](../notes/19-Pascal-NVLink.md#19-k03) · [重答本题](../questions/19-Pascal-NVLink.md#19-q03)

<a id="19-a04"></a>

### 19-q04　**答案 D**

统一内存让两端使用相同的受管指针，系统负责处理缺页和页面迁移。程序不必在每次交接前整块复制、维护两套地址或直接修改页表，系统也不保证每次写入都同步两份副本。

[原文第 6–7 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](../notes/19-Pascal-NVLink.md#19-k04) · [重答本题](../questions/19-Pascal-NVLink.md#19-q04)

<a id="19-a05"></a>

### 19-q05　**答案 D**

NVLink 是 GP100 引入的高速设备互联。PCI Express 也能传输设备数据，但在这之前就已使用。HBM2 和 GDDR5 属于显存技术。

[原文第 7–9 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](../notes/19-Pascal-NVLink.md#19-k05) · [重答本题](../questions/19-Pascal-NVLink.md#19-q05)
