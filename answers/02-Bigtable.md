# 02-Bigtable　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/02-Bigtable.md) · [原文阅读](../markdown/02-Bigtable.md)

<a id="02-a01"></a>

### 02-q01　**答案 B**

行键确定网页，完整列键选中正文，时间戳指定版本。列族不能代替具体列，tablet 编号、服务器地址和文件名描述存放位置，不能补齐缺少的三个索引维度。

[原文第 1–2 页](../markdown/02-Bigtable.md#p1) · [回看原理](../notes/02-Bigtable.md#02-k01) · [重答本题](../questions/02-Bigtable.md#02-q01)

<a id="02-a02"></a>

### 02-q02　**答案 D**

倒序后 www.example.com 和 mail.example.com 都以 com.example. 开头，可用一次范围扫描覆盖。范围仍可跨 tablet。列族组织列，时间戳区分版本，都不决定行的顺序。

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q02)

<a id="02-a03"></a>

### 02-q03　**答案 A**

表按行键范围切分，Master 分配的单位是 tablet。列族按列组织权限，SSTable 是持久化文件，日志段用于恢复，都不能代替一段行的服务分配。

[原文第 2、4 页](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q03)

<a id="02-a04"></a>

### 02-q04　**答案 C**

地址已知，客户端可以直接访问对应的 tablet 服务器。Master 管分配，Chubby 协助定位根，GFS 保存文件。组合内存与文件中的记录是 tablet 服务器的职责。

[原文第 4–5 页](../markdown/02-Bigtable.md#p4) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q04)

<a id="02-a05"></a>

### 02-q05　**答案 B**

Bigtable 在单行范围内保证原子性。甲跨列族但没有跨行，可以一次提交。乙虽然只涉及一个列族和一个 tablet，却修改了两行，超出这个事务接口的范围。

[原文第 2–3 页](../markdown/02-Bigtable.md#p2) · [回看原理](../notes/02-Bigtable.md#02-k02) · [重答本题](../questions/02-Bigtable.md#02-q05)

<a id="02-a06"></a>

### 02-q06　**答案 D**

正常读取把内存中的更新和已有文件视为有序数据一起查找。单查磁盘会漏掉尚未刷盘的新值。提交日志用于恢复，读取无须重放日志或等待大压实。

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](../notes/02-Bigtable.md#02-k03) · [重答本题](../questions/02-Bigtable.md#02-q06)
