# 02-Bigtable　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/02-Bigtable.md) · [原文阅读](../markdown/02-Bigtable.md)

<a id="02-a01"></a>

### 02-q01　**答案 B**

行、列、时间戳共同定位一个版本。A 缺少列限定符和版本，tablet 编号只反映存储划分。

[原文第 1–2 页，§2](../markdown/02-Bigtable.md#p1) · [回看原理](../notes/02-Bigtable.md#02-k01) · [重答本题](../questions/02-Bigtable.md#02-q01)

<a id="02-a02"></a>

### 02-q02　**答案 D**

例如把 www.example.com 和 mail.example.com 按域名段倒写，行键都以 `com.example.` 开头。按字典序排列后，相同前缀的行构成连续区间，一次范围扫描即可覆盖。区间仍可能跨越多个 tablet，不能据此推出这些行在同一台机器上。

[原文第 2、4 页，Rows、§5](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q02)

<a id="02-a03"></a>

### 02-q03　**答案 A**

按行范围分配 tablet。B 的列族决定列如何分组及授权，C 的文件是存储形式。

[原文第 2、4 页，§2、§5](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q03)

<a id="02-a04"></a>

### 02-q04　**答案 C**

客户端已缓存正确的地址，可以直接向负责该 tablet 的服务器发起读取。三个组件的职责各不相同。
- **Tablet 服务器**处理所负责行区间的读写请求。
- **Master** 分配和迁移 tablet，不逐条转发读取请求。
- **Chubby** 提供根 tablet 的位置等协调信息，不负责读取单元格。

[原文第 4–5 页，§5.1](../markdown/02-Bigtable.md#p4) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q04)

<a id="02-a05"></a>

### 02-q05　**答案 B**

原子性以单个行键为界，可以覆盖多列。A 中两行位于同一 tablet 也不具备通用跨行事务保证。

[原文第 2–3 页，Rows、§3](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q05)

<a id="02-a06"></a>

### 02-q06　**答案 D**

此时只查磁盘上的 SSTable 会漏掉新版本。服务器把 memtable 和相关 SSTable 作为一个有序视图来读，按时间戳选出最新版本，无需等到刷盘。提交日志供故障恢复使用，正常读取无需逐次重放。

[原文第 6 页，图 5、§5.3](../markdown/02-Bigtable.md#p6) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q06)
