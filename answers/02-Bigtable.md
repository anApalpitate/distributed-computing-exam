# 02-Bigtable　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/02-Bigtable.md) · [原文阅读](../markdown/02-Bigtable.md)

<a id="02-a01"></a>

### 02-q01　**答案 B**

行、列、时间戳共同定位一个版本。A 缺少列限定符和版本，tablet 编号只反映存储划分。

[原文第 1–2 页，§2](../markdown/02-Bigtable.md#p1) · [回看原理](../notes/02-Bigtable.md#02-k01) · [重答本题](../questions/02-Bigtable.md#02-q01)

<a id="02-a02"></a>

### 02-q02　**答案 D**

反写使同域页面在排序后相邻。B 把相邻误解成永远在同一台机器，tablet 仍可拆分。

[原文第 2、4 页，Rows、§5](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q02)

<a id="02-a03"></a>

### 02-q03　**答案 A**

按行范围分配 tablet。B 的列族决定列如何分组及授权，C 的文件是存储形式。

[原文第 2、4 页，§2、§5](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q03)

<a id="02-a04"></a>

### 02-q04　**答案 C**

位置已知时直接联系 tablet 服务器。Master 管分配，Chubby 管协调，两者都不逐条转发业务读取。

[原文第 4–5 页，§5.1](../markdown/02-Bigtable.md#p4) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q04)

<a id="02-a05"></a>

### 02-q05　**答案 B**

原子性以单个行键为界，可以覆盖多列。A 中两行位于同一 tablet 也不具备通用跨行事务保证。

[原文第 2–3 页，Rows、§3](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q05)

<a id="02-a06"></a>

### 02-q06　**答案 D**

合并视图包含内存中的新值。B 混淆了故障恢复和正常读取，C 会漏掉尚未落盘的数据。

[原文第 6 页，图 5、§5.3](../markdown/02-Bigtable.md#p6) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q06)
