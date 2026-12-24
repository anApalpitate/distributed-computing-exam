# 19-Pascal-NVLink　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/19-Pascal-NVLink.md) · [原文阅读](../markdown/19-Pascal-NVLink.md)

<a id="19-a01"></a>

### 19-q01　**答案 B**

HBM 服务于本地显存访问，NVLink 服务于设备之间，两个带宽不能互换。

[原文第 1–3 页](../markdown/19-Pascal-NVLink.md#p1) · [回看原理](../notes/19-Pascal-NVLink.md#19-k01) · [重答本题](../questions/19-Pascal-NVLink.md#19-q01)

<a id="19-a02"></a>

### 19-q02　**答案 B**

元素表示变窄只直接改变存储量，实际加速与精度要结合任务判断。

[原文第 3–5 页](../markdown/19-Pascal-NVLink.md#p3) · [回看原理](../notes/19-Pascal-NVLink.md#19-k02) · [重答本题](../questions/19-Pascal-NVLink.md#19-q02)

<a id="19-a03"></a>

### 19-q03　**答案 A**

抢占允许暂停与恢复执行。它和 A100 中用于空间划分的 MIG 不能混淆。

[原文第 5–6 页](../markdown/19-Pascal-NVLink.md#p5) · [回看原理](../notes/19-Pascal-NVLink.md#19-k03) · [重答本题](../questions/19-Pascal-NVLink.md#19-q03)

<a id="19-a04"></a>

### 19-q04　**答案 D**

统一的编程接口不会消除物理位置和数据移动的代价。

[原文第 6–7 页](../markdown/19-Pascal-NVLink.md#p6) · [回看原理](../notes/19-Pascal-NVLink.md#19-k04) · [重答本题](../questions/19-Pascal-NVLink.md#19-q04)

<a id="19-a05"></a>

### 19-q05　**答案 D**

卡间交换走设备互联，块内同步无法代替它。具体连接规模要查对应代际。

[原文第 7–9 页](../markdown/19-Pascal-NVLink.md#p7) · [回看原理](../notes/19-Pascal-NVLink.md#19-k05) · [重答本题](../questions/19-Pascal-NVLink.md#19-q05)
