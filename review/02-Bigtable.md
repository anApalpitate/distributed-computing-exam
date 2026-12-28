# 02　Bigtable：面向结构化数据的分布式存储系统

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/02-Bigtable.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/02-Bigtable.md)

[Bigtable: A Distributed Storage System for Structured Data](<../essays/文献2 OSDI_Bigtable - A Distributed Storage System for Structured Data.pdf>) · Chang 等，OSDI 2006。下文页码按 PDF 从 1 起算。

## 第一层　考前速记

**Bigtable 是稀疏、分布式、持久的多维有序映射。** 用（行键，列键，时间戳）定位一个字节串。行键决定排列顺序，列族（column family）组织列，时间戳区分同一单元格的版本。连续行区间组成 tablet，用于分布和负载均衡。记住两个边界：单行读写具有原子性；客户端直接找 tablet 服务器读写。〔第 1–4 页〕

## 第二层　原理讲解

<a id="02-k01"></a>

### 1. 同一网页昨天和今天的内容放在哪里？

网页存储有两个麻烦。不同网页拥有的链接数量相差很大，同一网页还会反复更新。Bigtable 允许各行只存实际存在的列，并为同一个单元格保留多个版本。论文把值看作字节串，怎样解释这些字节由应用决定。〔第 1–2 页，§2、图 1〕

下面是仿照论文网页表构造的例子。假设系统保留两个正文版本，表中用时刻简写实际的整数时间戳。

| 行键（row key） | 列键（column key） | 时间戳 | 值 |
| --- | --- | --- | --- |
| com.example.news | content:html | 10:00 | 新版正文 |
| com.example.news | content:html | 09:00 | 旧版正文 |
| com.example.news | meta:lang | 09:00 | 中文 |

- **同一行、同一列**确定一个单元格。前两行记录属于同一个单元格，按时间戳降序排列，方便先读新版。
- **列键**写作 `列族:限定符`。例如 `meta:lang` 中，`meta` 是列族。先建立列族，再按需要添加限定符。访问权限按列族管理。
- **版本保留**也可按列族设置，例如只保留最新的若干版，或只保留最近一段时间的版本。〔第 2–3 页，§2〕

<a id="02-k02"></a>

### 2. 行键为什么会影响扫描速度？

Bigtable 按行键的字典序存放数据。把 `news.example.com` 和 `shop.example.com` 的主机名反写，两者就有了共同前缀 `com.example.`。查整个域名下的页面时，可以从集合中的一段连续行读起。〔第 2 页，Rows〕

表会按连续行区间划分成 **tablet**。区间过大时可以再拆分。**列族管哪些列归在一起，tablet 管哪些行一起分配。** 即使两行恰好在同一个 tablet，论文中的单行事务保证也不会扩大到两行。〔第 2–4 页，§2、§3、§5〕

<a id="02-k03"></a>

### 3. 写入新版后，为什么还没生成新文件就能读到？

客户端找到目标 tablet 后，直接向负责它的服务器发请求。Master 负责分配 tablet 和均衡负载，客户端会缓存位置信息。Chubby 提供锁和初始定位信息，GFS 存放日志和数据文件。〔第 3–5 页，§4–5、图 4〕

| 操作 | 数据经过哪里 | 为什么这样做 |
| --- | --- | --- |
| 写入 | 提交日志（commit log）提交成功后，更新内存中的有序表 memtable | 故障后可重放已提交的更新 |
| 落盘 | memtable 达到阈值后冻结，写成新的有序、不可变文件 SSTable | 新写入可继续进入新的 memtable |
| 读取 | 合并查看 memtable 和已有 SSTable | 既能读到最新更新，也能找到较早的数据 |

回到网页例子，若新版还在 memtable 中，只查旧 SSTable 就会漏读。日志主要用于恢复，正常读取靠合并视图。〔第 3–4 页，§4；第 6 页，图 5、§5.3–5.4〕

**同学补充 · 例解**　Bloom 过滤器能帮你跳过哪些文件？查某个行列组合时，若过滤器判定它不在某个 SSTable 中，就能跳过该文件。若只说“可能存在”，还要继续查记录。它减少了无效读盘，无法替代版本查找。〔第 7 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。用行键、列键和时间戳定位字节串。重点区分 tablet 的范围切分、内存写入路径与 SSTable 的持久化。 [原文第 6 页](../markdown/02-Bigtable.md#p6) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 像查一本按名字排好的厚字典那样查数据</summary>

确定行、列与版本 → 定位负责的 tablet → 合并内存与文件记录 → 返回可见版本

**先从一格表格说起**　想象收藏不同网页。每一行代表一个网址，有的网页只有正文，有的还有几十种来源链接。若预先给每种可能的链接都开一列，绝大多数位置都是空的。Bigtable 允许只记录实际存在的项目，“稀疏”说的就是这件事。它叫表，但使用时要先想清楚用什么键去查，不能简单照搬关系数据库里随意联表的习惯。

**把一个地址读完整**　例如〈com.example.www，contents:html，时间 20〉定位一份网页正文。第一个字段选行；第二个字段中冒号前是列族，相当于预先约定的大类，冒号后是限定符，说明这一类中的具体列；最后一个字段选版本。时间 10 的旧正文可同时存在。这里的版本只回答“同一格在某时是什么”，不会自动让两行更新一起成功。

**为什么行键能改变速度**　如果按名字查字典，所有以相同前缀开头的条目很容易连续翻到。网页域名倒写后，同一组织的网页更容易靠在一起。系统按连续的行键范围分成 tablet，每份由服务器负责。一个 tablet 像一册可以拆分的分卷，服务器像管理若干分卷的管理员。分卷太厚可以分成两册，管理员也可以换。

**写得快还要能找回**　内存修改很快，断电后却会丢。每次都改写一个大型有序文件又太慢。折中做法是先把变化追加到提交日志，再放入内存里的有序表。日志像按时间排列的流水账，内存表像按名字整理的工作目录。前者用来恢复，后者方便查询。积累到一定程度，再把内存表顺序写成一份不可改的有序文件。

**旧文件不改，删除怎么实现**　假设文件 A 里有旧值，今天删除时先在较新的记录里写下删除标记。读取时遇到标记，就知道旧值不能再返回。只合并一部分文件时，过早丢掉标记可能使更老的记录又被看见。合并所有相关文件后，才能安全淘汰被标记覆盖的旧数据。由此也能理解“逻辑上查不到”和“磁盘空间已经回收”的时间差。

**一次读操作可能查几处**　先找到负责该行的服务器，再查内存表和可能包含目标的文件。Bloom 过滤器可理解为一张有碰撞的简易登记表，多个名字可能盖到同一格。缺少必要印记可以确定没登记过，印记齐全却可能来自别的名字，所以只能说有可能，仍须核实原记录。

</details>

<details>
<summary>概念与易混点 · 为什么行键的设计会决定 Bigtable 的读取效率？</summary>

网页库中有的页面有很多链接，有的只有正文，内容还会不断更新。Bigtable 用稀疏的有序映射支持这种结构，让应用自行选择哪些数据应该挨着存放。

**单元格**　用〈行键，列键，时间戳〉定位一个值。系统将值视为字节串，由应用解释其中的结构。

**列族**　列名采用“族名:限定符”。列族预先定义并参与权限管理，限定符可以动态增加。缺失的列无需逐一填空值。

**Tablet**　按行键字典序划分的连续区间，是分配和负载均衡的单位。Tablet 可以分裂，单行读写仍具有原子性。

**查到负责人**　客户端借助 Chubby 中的入口和元数据表定位 tablet，缓存位置信息。后续请求直接发给 tablet server，主节点负责分配等管理工作。

**写入与恢复**　服务器检查请求，先写提交日志，再更新内存中的有序 memtable。发生故障时，可以从持久文件和后续日志恢复。

**读取与压实**　读取要合并 memtable 和若干不可变 SSTable 中的版本。小压实把冻结的内存表写成文件，后续合并减少读取时要查的文件数。Bloom 过滤器能跳过确定不含目标的文件。

**网页怎么存**　把 www.example.com 写成 com.example.www，同一域名的网页就容易落在连续区间。正文放在 contents 列族，不同采集时间对应多个版本。读取最新正文时先看较新的时间戳。

**有序也有代价**　范围扫描受益于相邻存储。如果所有写入都集中在递增行键的末端，最后一个 tablet 可能很忙。列族决定列的组织方式，tablet 则负责切分行范围。

</details>

<details>
<summary>自测 · Bloom 过滤器说“可能存在”，可以直接返回命中吗？</summary>

还要查实际数据。过滤器可能误报，可靠的是“确定不存在”这个结论。

</details>

对照练习　[补018](#02-s018) · [补020](#02-s020) · [补026](#02-s026) · [补028](#02-s028) · [补315](#02-s315) · [补316](#02-s316) · [补317](#02-s317)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="02-q01"></a>

**1. 要精确取出某个网页正文的某一次抓取结果，需要哪组信息？**

- A. 行键、列族、tablet 编号
- B. 行键、列键、时间戳
- C. 行键、服务器地址、时间戳
- D. 列键、时间戳、文件名

<details>
<summary>查看答案与依据 · 02-q01</summary>

### 02-q01　**答案 B**

行、列、时间戳共同定位一个版本。A 缺少列限定符和版本，tablet 编号只反映存储划分。

[原文第 1–2 页，§2](../markdown/02-Bigtable.md#p1) · [回看原理](#02-k01) · [重答本题](#02-q01)

</details>

<a id="02-q02"></a>

**2. 把网页主机名反写为行键，主要利用了什么性质？**

- A. 系统会为每个域名单独建立列族
- B. 同一前缀的行永远不会被拆到不同服务器
- C. 时间戳决定网页在整张表中的排列顺序
- D. 行键按字典序排列，共同前缀便于范围扫描

<details>
<summary>查看答案与依据 · 02-q02</summary>

### 02-q02　**答案 D**

反写使同域页面在排序后相邻。B 把相邻误解成永远在同一台机器，tablet 仍可拆分。

[原文第 2、4 页，Rows、§5](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [重答本题](#02-q02)

</details>

<a id="02-q03"></a>

**3. 表增长后，Master 需要把一部分数据分配给另一台服务器。分配的基本单位是什么？**

- A. 一段连续行构成的 tablet
- B. 权限相同的一组列构成的列族
- C. 一次落盘生成的 SSTable
- D. 一条写请求对应的日志记录

<details>
<summary>查看答案与依据 · 02-q03</summary>

### 02-q03　**答案 A**

按行范围分配 tablet。B 的列族决定列如何分组及授权，C 的文件是存储形式。

[原文第 2、4 页，§2、§5](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [重答本题](#02-q03)

</details>

<a id="02-q04"></a>

**4. 客户端已缓存正确的 tablet 位置。一次普通读取应发往哪里？**

- A. Master，由它转发每条读请求
- B. Chubby，由它读取单元格
- C. 管理该 tablet 的服务器
- D. GFS，由客户端自行合并磁盘文件

<details>
<summary>查看答案与依据 · 02-q04</summary>

### 02-q04　**答案 C**

位置已知时直接联系 tablet 服务器。Master 管分配，Chubby 管协调，两者都不逐条转发业务读取。

[原文第 4–5 页，§5.1](../markdown/02-Bigtable.md#p4) · [回看原理](#02-k03) · [重答本题](#02-q04)

</details>

<a id="02-q05"></a>

**5. 两行属于同一个 tablet。按论文中的事务接口，哪项操作可以直接获得原子性保证？**

- A. 给两行分别增加一列，再同时提交
- B. 在同一行中同时更新正文和语言标记
- C. 只要使用相同时间戳，就能同时更新两行
- D. 同一列族下任意多行的联合写入

<details>
<summary>查看答案与依据 · 02-q05</summary>

### 02-q05　**答案 B**

原子性以单个行键为界，可以覆盖多列。A 中两行位于同一 tablet 也不具备通用跨行事务保证。

[原文第 2–3 页，Rows、§3](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [重答本题](#02-q05)

</details>

<a id="02-q06"></a>

**6. 更新已提交并写入 memtable，但尚未生成新的 SSTable。正常读请求怎样看到新值？**

- A. 等待所有文件完成一次大合并
- B. 每次读取都从头重放提交日志
- C. 只读取最新生成的 SSTable
- D. 查询 memtable 与 SSTable 的合并视图

<details>
<summary>查看答案与依据 · 02-q06</summary>

### 02-q06　**答案 D**

合并视图包含内存中的新值。B 混淆了故障恢复和正常读取，C 会漏掉尚未落盘的数据。

[原文第 6 页，图 5、§5.3](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [重答本题](#02-q06)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 同一网页昨天和今天的内容放在哪里？　[回看原理](#02-k01)

<a id="02-s015"></a>

**补015　网页的不同列可按需存储，旧版本按时间戳保留。Bigtable 用哪种模型描述这些数据？**

- A. 属性图
- B. 固定列关系表
- C. 无序对象集合
- D. 稀疏分布式持久化多维有序映射

<details>
<summary>核对答案与原文</summary>

**答案 D**　行键、列键、时间戳共同定位一个值。稀疏意味着无需给每个可能的列预留空间。

<p lang="en">2 Data Model A Bigtable is a <strong>sparse, distributed</strong>, persistent multidimensional sorted map. The map is indexed by a row key, column key, and a timestamp; each value in the map is an uninterpreted array of bytes.</p>

[原文第 1 页](../markdown/02-Bigtable.md#p1) · [回看原理](#02-k01) · [返回本题](#02-s015)

</details>

<a id="02-s016"></a>

**补016　Bigtable 如何看待单元格中的原始数据？**

- A. 由应用解释的字节串
- B. JSON 对象
- C. 浮点向量
- D. 定长整数

<details>
<summary>核对答案与原文</summary>

**答案 A**　值是没有预设语义的字节串，解析内容由应用负责。

<p lang="en">Bigtable also treats data as <strong>uninterpreted strings</strong>, although clients often serialize various forms of structured and semi-structured data into these strings.</p>

[原文第 1 页](../markdown/02-Bigtable.md#p1) · [回看原理](#02-k01) · [返回本题](#02-s016)

</details>

<a id="02-s019"></a>

**补019　读写原子性的基本行范围是什么？**

- A. 同一列族的所有行
- B. 整张表
- C. 单行
- D. 跨表同名列

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Every read or write of data under a <strong>single row</strong> key is atomic (regardless of the number of different columns being read or written in the row), a design decision that makes it easier for clients to reason about the system’s behavior in the presence of concurrent updates to the same row.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k01) · [返回本题](#02-s019)

</details>

<a id="02-s020"></a>

**补020　访问控制的基本列分组是什么？**

- A. 时间戳
- B. 行前缀
- C. 列族
- D. 限定符

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Column Families Column keys are grouped into sets called column families, which form the <strong>basic unit of access control</strong>. All data stored in a column family is usually of the same type (we compress data in the same column family together).</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k01) · [返回本题](#02-s020)

</details>

<a id="02-s021"></a>

**补021　同一单元格的不同版本靠什么区分？**

- A. tablet 编号
- B. 服务器地址
- C. 时间戳
- D. 列族权限

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Each anchor cell has one version; the contents column has three <strong>versions</strong>, at timestamps t3, t5, and t6. We settled on this data model after examining a variety of potential uses of a Bigtable-like system.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k01) · [返回本题](#02-s021)

</details>

<a id="02-s022"></a>

**补022　读取版本时哪一个排在前面？**

- A. 最新版本
- B. 体积最小的版本
- C. 最旧版本
- D. 访问最多的版本

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Different versions of a cell are stored in <strong>decreasing timestamp</strong> order, so that the most recent versions can be read first. To make the management of versioned data less onerous, we support two per-column-family settings that tell Bigtable to garbage-collect cell versions automatically.</p>

[原文第 3 页](../markdown/02-Bigtable.md#p3) · [回看原理](#02-k01) · [返回本题](#02-s022)

</details>

<a id="02-s316"></a>

**补316　一次操作修改同一行的两个不同列族，单行原子性是否覆盖它？**

- A. 仅覆盖同列族
- B. 只覆盖单个版本
- C. 覆盖，即使跨列族
- D. 只覆盖同一列

<details>
<summary>核对答案与原文</summary>

**答案 C**　原子边界看行键，跨列族不等于跨行。

<p lang="en">Every read or write of data under a <strong>single row</strong> key is atomic (regardless of the number of different columns being read or written in the row), a design decision that makes it easier for clients to reason about the system’s behavior in the presence of concurrent updates to the same row.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k01) · [返回本题](#02-s316)

</details>

<a id="02-s317"></a>

**补317　只想保留最近三个版本，适合设置哪项机制？**

- A. 列族版本回收策略
- B. 行键分裂点
- C. 客户端重试次数
- D. 主节点租约

<details>
<summary>核对答案与原文</summary>

**答案 A**　列族可规定保留版本个数或时间范围。

<p lang="en">To make the management of versioned data less onerous, we support two per-column-family settings that tell Bigtable to <strong>garbage-collect cell versions</strong> automatically.</p>

[原文第 3 页](../markdown/02-Bigtable.md#p3) · [回看原理](#02-k01) · [返回本题](#02-s317)

</details>

<a id="02-s318"></a>

**补318　同一单元格有时间戳 8、20、13，按论文顺序先看到哪个？**

- A. 13
- B. 插入最早的一个
- C. 20
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 C**　时间戳按递减顺序存放，最新版本在前。

<p lang="en">Different versions of a cell are stored in <strong>decreasing timestamp</strong> order, so that the most recent versions can be read first. To make the management of versioned data less onerous, we support two per-column-family settings that tell Bigtable to garbage-collect cell versions automatically.</p>

[原文第 3 页](../markdown/02-Bigtable.md#p3) · [回看原理](#02-k01) · [返回本题](#02-s318)

</details>

### 2. 行键为什么会影响扫描速度？　[回看原理](#02-k02)

<a id="02-s017"></a>

**补017　行键按什么顺序维护？**

- A. 访问频率
- B. 哈希桶编号
- C. 字典序
- D. 插入时间

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Bigtable maintains data in <strong>lexicographic</strong> order by row key. The row range for a table is dynamically partitioned.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [返回本题](#02-s017)

</details>

<a id="02-s018"></a>

**补018　一个 tablet 对应什么？**

- A. 连续行范围
- B. 单个列族
- C. 整列的所有版本
- D. 一个磁盘块

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The <strong>row range</strong> for a table is dynamically partitioned. Each row range is called a tablet, which is the unit of distribution and load balancing.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [返回本题](#02-s018)

</details>

<a id="02-s025"></a>

**补025　客户端读写数据直接联系谁？**

- A. master
- B. 根目录代理
- C. Chubby
- D. tablet server

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">As with many single-master distributed storage systems [17, 21], client data does not move through the master: clients communicate <strong>directly</strong> with tablet servers for reads and writes.</p>

[原文第 4 页](../markdown/02-Bigtable.md#p4) · [回看原理](#02-k02) · [返回本题](#02-s025)

</details>

<a id="02-s315"></a>

**补315　网页库把域名倒序放入行键，主要方便什么？**

- A. 内容自动去重
- B. 同域网页相邻扫描
- C. 按访问量分桶
- D. 按正文长度排序

<details>
<summary>核对答案与原文</summary>

**答案 B**　域名后缀变为共同前缀，配合字典序可将同域数据放近。

<p lang="en">The row name is a <strong>reversed URL</strong>. The contents column family contains the page contents, and the anchor column family contains the text of any anchors that reference the page.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [返回本题](#02-s315)

</details>

<a id="02-s322"></a>

**补322　图 4 中定位用户 tablet 的层次首先需要找到哪个特殊 tablet？**

- A. 根 tablet
- B. 最近分裂的 tablet
- C. 用户表末尾 tablet
- D. 最热 tablet

<details>
<summary>核对答案与原文</summary>

**答案 A**　根 tablet 是元数据层次的入口，客户端可缓存后续定位结果。

<p lang="en"><strong>Root tablet</strong> (1st METADATA tablet) Figure 4: Tablet location hierarchy. The first level is a file stored in Chubby that contains the location of the root tablet.</p>

[原文第 4 页](../markdown/02-Bigtable.md#p4) · [回看原理](#02-k02) · [返回本题](#02-s322)

</details>

<a id="02-s326"></a>

**补326　客户端已缓存有效位置，读操作必须让数据经过主节点吗？**

- A. 必须经主节点转发
- B. 可直连负责该行的服务器
- C. 必须广播给全体
- D. 必须经锁服务转发

<details>
<summary>核对答案与原文</summary>

**答案 B**　主节点负责管理，数据路径避开它可减轻集中压力。

<p lang="en">As with many single-master distributed storage systems [17, 21], client data does not move through the master: clients communicate <strong>directly</strong> with tablet servers for reads and writes.</p>

[原文第 4 页](../markdown/02-Bigtable.md#p4) · [回看原理](#02-k02) · [返回本题](#02-s326)

</details>

<a id="02-s327"></a>

**补327　某段相邻行太大，要把负载分给更多服务器，应切分什么？**

- A. 所有列名
- B. 每个值的比特位
- C. tablet 的行范围
- D. 时间戳精度

<details>
<summary>核对答案与原文</summary>

**答案 C**　行范围是分配单位，分成更小的连续范围后可分别管理。

<p lang="en">The <strong>row range</strong> for a table is dynamically partitioned. Each row range is called a tablet, which is the unit of distribution and load balancing.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [返回本题](#02-s327)

</details>

<a id="02-s328"></a>

**补328　十进制字符串 2、11、20 依字典序排列，最前面是什么？**

- A. 11
- B. 三者等价
- C. 20
- D. 2

<details>
<summary>核对答案与原文</summary>

**答案 A**　逐字符比较时 1 在 2 之前，若希望按数值排序可统一补足位数。

<p lang="en">Bigtable maintains data in <strong>lexicographic</strong> order by row key. The row range for a table is dynamically partitioned.</p>

[原文第 2 页](../markdown/02-Bigtable.md#p2) · [回看原理](#02-k02) · [返回本题](#02-s328)

</details>

### 3. 写入新版后，为什么还没生成新文件就能读到？　[回看原理](#02-k03)

<a id="02-s023"></a>

**补023　SSTable 提供什么结构？**

- A. 持久化有序不可变映射
- B. 分布式锁队列
- C. 循环日志
- D. 可变哈希表

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">An SSTable provides a persistent, ordered <strong>immutable</strong> map from keys to values, where both keys and values are arbitrary byte strings.</p>

[原文第 3 页](../markdown/02-Bigtable.md#p3) · [回看原理](#02-k03) · [返回本题](#02-s023)

</details>

<a id="02-s024"></a>

**补024　Chubby 在系统中是什么服务？**

- A. 远程排序服务
- B. 分布式锁服务
- C. 日志合并服务
- D. 列压缩服务

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Bigtable relies on a highly-available and persistent distributed <strong>lock service</strong> called Chubby [8]. A Chubby service consists of five active replicas, one of which is elected to be the master and actively serve requests.</p>

[原文第 4 页](../markdown/02-Bigtable.md#p4) · [回看原理](#02-k03) · [返回本题](#02-s024)

</details>

<a id="02-s026"></a>

**补026　提交日志写入后，新更新进入哪里？**

- A. 根 tablet
- B. Bloom 过滤器
- C. memtable
- D. 块索引

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">After the write has been committed, its contents are <strong>inserted into the memtable</strong>. When a read operation arrives at a tablet server, it is similarly checked for well-formedness and proper authorization.</p>

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [返回本题](#02-s026)

</details>

<a id="02-s027"></a>

**补027　minor compaction 将冻结的内存表转成什么？**

- A. 列族定义
- B. Chubby 文件
- C. SSTable
- D. WAL 索引

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Every minor compaction <strong>creates a new SSTable</strong>. If this behavior continued unchecked, read operations might need to merge updates from an arbitrary number of SSTables.</p>

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [返回本题](#02-s027)

</details>

<a id="02-s028"></a>

**补028　Bloom 过滤器主要减少什么？**

- A. 不必要的磁盘读取
- B. 列族数量
- C. 写日志次数
- D. 主节点选举

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">For certain applications, a small amount of tablet server memory used for storing Bloom filters drastically reduces the <strong>number of disk seeks</strong> required for read operations.</p>

[原文第 7 页](../markdown/02-Bigtable.md#p7) · [回看原理](#02-k03) · [返回本题](#02-s028)

</details>

<a id="02-s319"></a>

**补319　把所有相关 SSTable 合成一个并清理删除标记，称为什么？**

- A. 大压实
- B. 日志追加
- C. 列族分裂
- D. 读缓存预热

<details>
<summary>核对答案与原文</summary>

**答案 A**　完整合并能确认旧值不会从更早的文件重新出现。

<p lang="en">A merging compaction that rewrites all SSTables into exactly one SSTable is called a <strong>major compaction</strong>. SSTables produced by non-major compactions can contain special deletion entries that suppress deleted data in older SSTables that are still live.</p>

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [返回本题](#02-s319)

</details>

<a id="02-s320"></a>

**补320　常一起访问的多个列族希望共同组织存储，使用什么？**

- A. 时间戳区间
- B. 版本链
- C. 局部性组
- D. 行锁队列

<details>
<summary>核对答案与原文</summary>

**答案 C**　按访问模式把列族编组，可减少读取无关列数据。

<p lang="en"><strong>Locality groups</strong> Clients can group multiple column families together into a locality group. A separate SSTable is generated for each locality group in each tablet.</p>

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [返回本题](#02-s320)

</details>

<a id="02-s321"></a>

**补321　要为不同访问模式分别决定是否压缩，文中按什么单位配置？**

- A. 局部性组
- B. 每个时间戳
- C. 单次请求
- D. 主节点

<details>
<summary>核对答案与原文</summary>

**答案 A**　局部性组对应的 SSTable 可独立选择压缩。

<p lang="en"><strong>Compression Clients</strong> can control whether or not the SSTables for a locality group are compressed, and if so, which compression format is used. The user-specified compression format is applied to each SSTable block (whose size is controllable via a locality group specific tuning parameter).</p>

[原文第 7 页](../markdown/02-Bigtable.md#p7) · [回看原理](#02-k03) · [返回本题](#02-s321)

</details>

<a id="02-s323"></a>

**补323　某 SSTable 的 Bloom 过滤器返回可能存在，接下来应怎样？**

- A. 立即返回不存在
- B. 删除该键
- C. 立即返回存在
- D. 继续查实际记录

<details>
<summary>核对答案与原文</summary>

**答案 D**　可能存在包括误报，只有否定判断能帮助安全跳过文件。

<p lang="en">For certain applications, a small amount of tablet server memory used for storing Bloom filters drastically reduces the <strong>number of disk seeks</strong> required for read operations.</p>

[原文第 7 页](../markdown/02-Bigtable.md#p7) · [回看原理](#02-k03) · [返回本题](#02-s323)

</details>

<a id="02-s324"></a>

**补324　新写入要修改旧 SSTable 中的值，为什么不直接覆盖原位置？**

- A. 列族不能更新
- B. 所有写入均禁止
- C. 文件是不可变映射
- D. 行键必须为数字

<details>
<summary>核对答案与原文</summary>

**答案 C**　更新先进入内存结构，后续通过新文件和压实体现新状态。

<p lang="en">An SSTable provides a persistent, ordered <strong>immutable</strong> map from keys to values, where both keys and values are arbitrary byte strings.</p>

[原文第 3 页](../markdown/02-Bigtable.md#p3) · [回看原理](#02-k03) · [返回本题](#02-s324)

</details>

<a id="02-s325"></a>

**补325　服务器故障后希望少回放一些提交日志，哪种操作有帮助？**

- A. 关闭全部持久写入
- B. 删除根表
- C. 小压实
- D. 增大单元格值

<details>
<summary>核对答案与原文</summary>

**答案 C**　将内存中的更新落为 SSTable 后，恢复时要重放的内容减少。

<p lang="en">This <strong>minor compaction process has two goals</strong>: it shrinks the memory usage of the tablet server, and it reduces the amount of data that has to be read from the commit log during recovery if this server dies.</p>

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [返回本题](#02-s325)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
