# 19-Pascal-NVLink　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/19-Pascal-NVLink.md) · [原文阅读](../markdown/19-Pascal-NVLink.md)

<a id="19-a01"></a>

### 19-q01　**答案 B**

题目中的瓶颈在本卡显存与计算单元之间。要按数据经过的路径区分三种接口。
- **HBM2** 通过宽接口为本卡 GPU 供数，直接影响本地显存带宽。
- **NVLink** 用于设备间传输，增加链路数不会加宽本卡显存接口。
- **PCIe** 在这里连接主机和 GPU，主要影响主机与设备之间的传输。

[原文第 1–3 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](../notes/19-Pascal-NVLink.md#19-k01) · [重答本题](../questions/19-Pascal-NVLink.md#19-q01)

<a id="19-a02"></a>

### 19-q02　**答案 B**

连续存放 100 个元素时，FP32 的数据占 400 字节，FP16 占 200 字节。数据量减半可以减少搬运，但程序还要执行计算和其他操作，不能据此断定吞吐翻倍。FP16 的有效精度也会降低。

[原文第 3–5 页](../markdown/19-Pascal-NVLink.md#p3) · [回看原理](../notes/19-Pascal-NVLink.md#19-k02) · [重答本题](../questions/19-Pascal-NVLink.md#19-q02)

<a id="19-a03"></a>

### 19-q03　**答案 A**

指令级抢占允许在指令边界暂停正在运行的程序，保存执行状态，把设备让给其他任务，之后再恢复。这样能缩短新任务等候的时间，但保存和恢复状态本身也有开销。

[原文第 5–6 页](../markdown/19-Pascal-NVLink.md#p5) · [回看原理](../notes/19-Pascal-NVLink.md#19-k03) · [重答本题](../questions/19-Pascal-NVLink.md#19-q03)

<a id="19-a04"></a>

### 19-q04　**答案 D**

统一的编程接口不会消除物理位置和数据移动的代价。

[原文第 6–7 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](../notes/19-Pascal-NVLink.md#19-k04) · [重答本题](../questions/19-Pascal-NVLink.md#19-q04)

<a id="19-a05"></a>

### 19-q05　**答案 D**

卡间交换走设备互联，块内同步无法代替它。具体连接规模要查对应代际。

[原文第 7–9 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](../notes/19-Pascal-NVLink.md#19-k05) · [重答本题](../questions/19-Pascal-NVLink.md#19-q05)
