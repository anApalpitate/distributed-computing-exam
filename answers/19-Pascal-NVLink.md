# 19-Pascal-NVLink　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/19-Pascal-NVLink.md) · [原文阅读](../markdown/19-Pascal-NVLink.md)

<a id="19-a01"></a>

### 19-q01　**答案 B**

**B** 数组在本卡显存中，HBM2 用宽接口提高从显存向计算单元供数的带宽。
- **A** NVLink 加速设备间通信。
- **C** PCIe 加速主机与设备间传输。
- **D** 更多寄存器可能减少访存，不能提高显存接口带宽。

[原文第 2–3 页](../markdown/19-Pascal-NVLink.md#p2) · [回看原理](../notes/19-Pascal-NVLink.md#19-k01) · [重答本题](../questions/19-Pascal-NVLink.md#19-q01)

<a id="19-a02"></a>

### 19-q02　**答案 B**

**B** 每个元素由 4 字节变为 2 字节，数量不变且无填充，总字节数减半。
- **A** FP16 指数位更少，可表示范围更小。
- **C** 计算等其他开销未必随字节数减半。
- **D** FP16 尾数位更少，有效精度下降。

[原文第 3–4 页](../markdown/19-Pascal-NVLink.md#p3) · [回看原理](../notes/19-Pascal-NVLink.md#19-k02) · [重答本题](../questions/19-Pascal-NVLink.md#19-q02)

<a id="19-a03"></a>

### 19-q03　**答案 A**

**A** GP100 支持指令级计算抢占，完成当前指令就能保存状态，稍后恢复。
- **B** 不必等整个线程块完成。
- **C** 等整个网格结束就失去了中途抢占的意义。
- **D** 块内屏障协调线程，抢占不要求线程到齐。

[原文第 5–6 页](../markdown/19-Pascal-NVLink.md#p5) · [回看原理](../notes/19-Pascal-NVLink.md#19-k03) · [重答本题](../questions/19-Pascal-NVLink.md#19-q03)

<a id="19-a04"></a>

### 19-q04　**答案 D**

**D** 统一内存提供同一受管指针，已完成必要同步后，系统可按访问需要迁移页面。
- **A** 按页迁移无须应用每次整块复制。
- **B** 受管指针共用，也无须每次写后同步两个副本。
- **C** 缺页和页表更新由系统处理。

[原文第 6–7 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](../notes/19-Pascal-NVLink.md#19-k04) · [重答本题](../questions/19-Pascal-NVLink.md#19-q04)

<a id="19-a05"></a>

### 19-q05　**答案 D**

**D** Pascal 的 GP100 引入 NVLink 高速互联，让两卡直接交换数据。
- **A** PCIe 也能传输，但在 Pascal 之前已有。
- **B** HBM2 是本卡显存技术。
- **C** GDDR5 也是显存类型。

[原文第 7–9 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](../notes/19-Pascal-NVLink.md#19-k05) · [重答本题](../questions/19-Pascal-NVLink.md#19-q05)
