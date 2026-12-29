# 02-Bigtable　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/02-Bigtable.md) · [原文阅读](../markdown/02-Bigtable.md)

<a id="02-a01"></a>

### 02-q01　**答案 B**

**B** 行键选网页，列键选正文，时间戳选抓取版本。
- **A** 列族未指定具体列，tablet 编号也选不出版本。
- **C** 服务器地址不能指定正文列。
- **D** 文件名不能指定网页所在的行。

[原文第 1–2 页](../markdown/02-Bigtable.md#p1) · [回看原理](../notes/02-Bigtable.md#02-k01) · [重答本题](../questions/02-Bigtable.md#02-q01)

<a id="02-a02"></a>

### 02-q02　**答案 D**

**D** 倒序让同域行键都以 com.example. 开头，在字典序中相邻，可按范围扫描。
- **A** 行按字典序排列，同域范围仍可能跨 tablet。
- **B** 列族组织列，不决定行顺序。
- **C** 时间戳区分抓取版本，与域名顺序无关。

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q02)

<a id="02-a03"></a>

### 02-q03　**答案 A**

**A** 表按行键切成连续范围，每段叫一个 tablet，由 Master 指派给服务器。
- **B** 列族按列管理权限。
- **C** SSTable 是存储文件，一个 tablet 可含多个文件。
- **D** 日志段记录更新，供故障恢复。

[原文第 2、4 页](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q03)

<a id="02-a04"></a>

### 02-q04　**答案 C**

**C** 缓存地址指向负责该行的 tablet 服务器，它能合并读取内存和文件。
- **A** Master 管分配，不转发普通读。
- **B** 地址有效，无须找 Chubby 定位根。
- **D** GFS 文件里没有未刷盘的更新。

[原文第 4–5 页](../markdown/02-Bigtable.md#p4) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q04)

<a id="02-a05"></a>

### 02-q05　**答案 B**

**B** 原子操作以行为界。甲只改一行，可跨列族，乙改了两行。
- **A** 乙跨两行，同属一个 tablet 也不能一起提交。
- **C** 把同列族误当成原子性条件，乙仍跨行。
- **D** 甲的两列在同一行，可一起提交。

[原文第 2–3 页](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q05)

<a id="02-a06"></a>

### 02-q06　**答案 D**

**D** 把 memtable 和 SSTable 当作有序数据合并查询，才能比较版本并取到内存中的新值。
- **A** 最新文件也没有尚未刷盘的值。
- **B** 日志重放用于恢复，正常读可直接查内存。
- **C** 新值已经可读，不必等压实。

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q06)
