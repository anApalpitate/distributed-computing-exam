# 02　Bigtable：面向结构化数据的分布式存储系统

<!-- 自动整合稿。修改 guides/narratives、notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/02-Bigtable.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/02-Bigtable.md)

## 按行组织的多版本存储

Bigtable 是存储海量结构化数据的分布式系统。它把数据组织成稀疏、持久、按行键排序的多维映射。应用可以利用行键安排相邻记录，也可以在同一单元格保留多个版本。

<a id="02-k01"></a>

### 行键、列键与时间戳

> [§1–3 · 第 1–3 页](../markdown/02-Bigtable.md#p1)

以网页库为例，**行键**是网址，**列键**指定正文或链接，**时间戳**区分历次抓取。只有这三个坐标一起确定，才能准确取出某次抓取的正文。列键由预先定义的列族和动态增加的限定符组成，没有内容的位置不占用对应单元格的存储空间。

行按字典序排列。把 `www.example.com` 和 `mail.example.com` 的域名倒写，两者就有了共同前缀 `com.example`，扫描这个域的网页时只需读一段连续的行。

<a id="02-k02"></a>

### Tablet 与访问路径

> [§4–5.2 · 第 3–5 页](../markdown/02-Bigtable.md#p3)

表按连续行区间划分成 **tablet**。一个 tablet 过大时可以拆分，Master 负责分配和迁移。tablet 是分配单位，而原子更新的边界是**单行**。一次操作可以同时修改同一行的正文和语言标记，跨两行就没有这种保证。

客户端从 **Chubby** 得到根 tablet 的位置，沿元数据表找到目标 tablet 的服务器并缓存地址。下一次访问同一范围时，客户端直接向该服务器发送请求。地址失效后再重新定位。

<a id="02-k03"></a>

### 写入、读取与压实

> [§5.3–6 · 第 6–8 页](../markdown/02-Bigtable.md#p6)

#### 新版本的写入

服务器先把更新写入提交日志，再插入有序的内存表 **memtable**。内存表积累到一定大小后，整批写成磁盘上的 **SSTable**。SSTable 是持久、有序、不可变的映射，下一次修改会生成新记录。

#### 一次读取的范围

假设新版正文还在内存表中，旧版已在 SSTable 里。服务器合并两处的视图，按时间戳取出需要的版本。**Bloom 过滤器**可以排除肯定没有目标的文件，若返回“可能存在”，仍要查实际记录。

#### 文件合并

文件越多，读一次需要查的地方越多。**大压实**（major compaction）把这个 tablet 的全部相关 SSTable 合成一个新文件，因此能清除不再需要的旧值与删除标记。

### 实验与结论

> [§7–8 · 第 8–11 页](../markdown/02-Bigtable.md#p8)

论文比较随机读写、顺序读写和扫描，并增加 tablet 服务器数量观察扩展性。顺序读能反复利用同一缓存块，通常快于随机读。服务器数量增加时总吞吐提高，但共享网络等资源限制了增长幅度。

<details>
<summary>原理笔记与补充例题</summary>

[Bigtable: A Distributed Storage System for Structured Data](<../essays/文献2 OSDI_Bigtable - A Distributed Storage System for Structured Data.pdf>) · Chang 等，OSDI 2006。下文页码按 PDF 从 1 起算。

## 第一层　考前速记

**Bigtable 是稀疏、分布式、持久的多维有序映射。** 用（行键，列键，时间戳）定位一个字节串。行键决定排列顺序，列族（column family）组织列，时间戳区分同一单元格的版本。连续行区间组成 tablet，用于分布和负载均衡。记住两个边界：单行读写具有原子性；客户端直接找 tablet 服务器读写。〔第 1–4 页〕

## 第二层　原理讲解

### 1. 行键、列键与时间戳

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

### 2. Tablet 与访问路径

Bigtable 按行键的字典序存放数据。把 `news.example.com` 和 `shop.example.com` 的主机名反写，两者就有了共同前缀 `com.example.`。查整个域名下的页面时，可以从集合中的一段连续行读起。〔第 2 页，Rows〕

表会按连续行区间划分成 **tablet**。区间过大时可以再拆分。**列族管哪些列归在一起，tablet 管哪些行一起分配。** 即使两行恰好在同一个 tablet，论文中的单行事务保证也不会扩大到两行。〔第 2–4 页，§2、§3、§5〕

### 3. 写入、读取与压实

客户端找到目标 tablet 后，直接向负责它的服务器发请求。Master 负责分配 tablet 和均衡负载，客户端会缓存位置信息。Chubby 提供锁和初始定位信息，GFS 存放日志和数据文件。〔第 3–5 页，§4–5、图 4〕

| 操作 | 数据经过哪里 | 为什么这样做 |
| --- | --- | --- |
| 写入 | 提交日志（commit log）提交成功后，更新内存中的有序表 memtable | 故障后可重放已提交的更新 |
| 落盘 | memtable 达到阈值后冻结，写成新的有序、不可变文件 SSTable | 新写入可继续进入新的 memtable |
| 读取 | 合并查看 memtable 和已有 SSTable | 既能读到最新更新，也能找到较早的数据 |

回到网页例子，若新版还在 memtable 中，只查旧 SSTable 就会漏读。日志主要用于恢复，正常读取靠合并视图。〔第 3–4 页，§4；第 6 页，图 5、§5.3–5.4〕

**同学补充 · 例解**　Bloom 过滤器能帮你跳过哪些文件？查某个行列组合时，若过滤器判定它不在某个 SSTable 中，就能跳过该文件。若只说“可能存在”，还要继续查记录。它减少了无效读盘，无法替代版本查找。〔第 7 页〕

</details>

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。行键决定相邻存放哪些记录，也决定一次范围查询会跨过几个 tablet。写入先记日志、再更新内存表，读取时要合并内存表与磁盘文件中的版本。 [原文第 6 页](../markdown/02-Bigtable.md#p6) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>网页的存储与查询</summary>

确定行、列与版本 → 定位负责的 tablet → 合并内存与文件记录 → 返回可见版本

**单元格与版本**　网页库用一行存一个网址。有的网页只有正文，有的还包含几十个指向它的链接。Bigtable 只存实际存在的单元格，没有链接的网页无需为每个潜在的链接来源预留空间。这就是稀疏存储。

**单元格的三个坐标**　例如〈com.example.www，contents:html，时间 20〉定位一份网页正文。第一个字段选行；第二个字段中冒号前是列族，相当于预先约定的大类，冒号后是限定符，说明这一类中的具体列；最后一个字段选版本。时间 10 的旧正文可同时存在。这里的版本只回答“同一格在某时是什么”，不会自动让两行更新一起成功。

**行键与读取范围**　若直接用网址作行键，mail.example.com 和 www.example.com 会分别排在 m 和 w 开头的区域。倒写成 com.example.mail 和 com.example.www 后，两行有了共同前缀。要扫描这个域下的网页，只需读取一个连续的行键范围，即使它横跨多个 tablet。

**提交日志与恢复**　内存修改很快，断电后却会丢。每次都改写一个大型有序文件又太慢。折中做法是先把变化追加到提交日志，再放入内存里的有序表。日志像按时间排列的流水账，内存表像按名字整理的工作目录。前者用来恢复，后者方便查询。积累到一定程度，再把内存表顺序写成一份不可改的有序文件。

**删除标记与压实**　假设文件 A 里有旧值，今天删除时先在较新的记录里写下删除标记。读取时遇到标记，就知道旧值不能再返回。只合并一部分文件时，过早丢掉标记可能使更老的记录又被看见。合并所有相关文件后，才能安全淘汰被标记覆盖的旧数据。由此也能理解“逻辑上查不到”和“磁盘空间已经回收”的时间差。

**读取时的数据来源**　先找到负责该行的服务器，再查内存表和可能包含目标的文件。Bloom 过滤器可理解为一张有碰撞的简易登记表，多个名字可能盖到同一格。缺少必要印记可以确定没登记过，印记齐全却可能来自别的名字，所以只能说有可能，仍须核实原记录。

</details>

<details>
<summary>概念与易混点</summary>

网页库中有的页面有很多链接，有的只有正文，内容还会不断更新。Bigtable 用稀疏的有序映射支持这种结构，让应用自行选择哪些数据应该挨着存放。

**单元格**　用〈行键，列键，时间戳〉定位一个值。系统将值视为字节串，由应用解释其中的结构。

**列族**　列名采用“族名:限定符”。列族预先定义并参与权限管理，限定符可以动态增加。缺失的列无需逐一填空值。

**Tablet**　按行键字典序划分的连续区间，是分配和负载均衡的单位。Tablet 可以分裂，单行读写仍具有原子性。

**Tablet 定位**　客户端借助 Chubby 中的入口和元数据表定位 tablet，缓存位置信息。后续请求直接发给 tablet server，主节点负责分配等管理工作。

**写入与恢复**　服务器检查请求，先写提交日志，再更新内存中的有序 memtable。发生故障时，可以从持久文件和后续日志恢复。

**读取与压实**　读取要合并 memtable 和若干不可变 SSTable 中的版本。小压实把冻结的内存表写成文件，后续合并减少读取时要查的文件数。Bloom 过滤器能跳过确定不含目标的文件。

**网页存储示例**　把 www.example.com 写成 com.example.www，同一域名的网页就容易落在连续区间。正文放在 contents 列族，不同采集时间对应多个版本。读取最新正文时先看较新的时间戳。

**顺序写入与热点**　范围扫描受益于相邻存储。如果所有写入都集中在递增行键的末端，最后一个 tablet 可能很忙。列族决定列的组织方式，tablet 则负责切分行范围。

</details>

<details>
<summary>自测 · Bloom 过滤器说“可能存在”，可以直接返回命中吗？</summary>

还要查实际数据。过滤器可能误报，可靠的是“确定不存在”这个结论。

</details>

对照练习　[补023](#02-s023) · [补026](#02-s026) · [补319](#02-s319) · [补323](#02-s323)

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

例如把 www.example.com 和 mail.example.com 按域名段倒写，行键都以 `com.example.` 开头。按字典序排列后，相同前缀的行构成连续区间，一次范围扫描即可覆盖。区间仍可能跨越多个 tablet，不能据此推出这些行在同一台机器上。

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

**6. 某单元格的最新版本已提交并写入 memtable，尚未刷入 SSTable。此时客户端读取最新版本，tablet 服务器怎样才能返回新值？**

- A. 等待所有文件完成一次大合并
- B. 每次读取都从头重放提交日志
- C. 只读取最新生成的 SSTable
- D. 查询 memtable 与 SSTable 的合并视图

<details>
<summary>查看答案与依据 · 02-q06</summary>

### 02-q06　**答案 D**

此时只查磁盘上的 SSTable 会漏掉新版本。服务器把 memtable 和相关 SSTable 作为一个有序视图来读，按时间戳选出最新版本，无需等到刷盘。提交日志供故障恢复使用，正常读取无需逐次重放。

[原文第 6 页，图 5、§5.3](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [重答本题](#02-q06)

</details>

<a id="peer"></a>

## 同学补充题

精选 2 道基础题、2 道应用题，按知识点分组。沿用原编号，跳号处为略去的题。先看中文解析，再用英文摘录核对依据。

### 3. 写入新版后，为什么还没生成新文件就能读到？　[回看原理](#02-k03)

<a id="02-s023"></a>

**补023 · 基础　Bigtable 把内存中的更新写成 SSTable 后，文件提供哪种映射？**

- A. 持久化的有序不可变映射
- B. 可原地更新的有序映射
- C. 按写入时间追加的日志
- D. 仅驻留内存的有序映射

<details>
<summary>核对答案与原文</summary>

**答案 A**　SSTable 持久保存有序键值对。更新先进入内存结构，旧文件不会被原地覆盖。

<p lang="en">An SSTable provides a persistent, ordered <strong>immutable</strong> map from keys to values, where both keys and values are arbitrary byte strings.</p>

[原文第 3 页](../markdown/02-Bigtable.md#p3) · [回看原理](#02-k03) · [返回本题](#02-s023)

</details>

<a id="02-s026"></a>

**补026 · 基础　Bigtable 提交日志写入成功后，哪一结构接收本次更新，供后续读取？**

- A. 原有 SSTable
- B. Bloom 过滤器
- C. memtable
- D. METADATA 表

<details>
<summary>核对答案与原文</summary>

**答案 C**　提交日志用于恢复，memtable 使新值在压实前可读。SSTable 是后续落盘的不可变文件。

<p lang="en">After the write has been committed, its contents are <strong>inserted into the memtable</strong>. When a read operation arrives at a tablet server, it is similarly checked for well-formedness and proper authorization.</p>

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [返回本题](#02-s026)

</details>

<a id="02-s319"></a>

**补319 · 应用　Bigtable 合并一个 tablet 的全部相关 SSTable，并清理不再需要的删除标记，这叫什么？**

- A. 大压实（major compaction）
- B. 小压实（minor compaction）
- C. tablet 分裂
- D. 提交日志回放

<details>
<summary>核对答案与原文</summary>

**答案 A**　大压实覆盖了相关旧文件，能确认旧值不会再次出现。只合并部分文件时还需要保留删除标记。

<p lang="en">A merging compaction that rewrites all SSTables into exactly one SSTable is called a <strong>major compaction</strong>. SSTables produced by non-major compactions can contain special deletion entries that suppress deleted data in older SSTables that are still live.</p>

[原文第 6 页](../markdown/02-Bigtable.md#p6) · [回看原理](#02-k03) · [返回本题](#02-s319)

</details>

<a id="02-s323"></a>

**补323 · 应用　Bigtable 中某个 SSTable 的 Bloom 过滤器返回“可能存在”，下一步该怎样做？**

- A. 直接报告不存在
- B. 按过滤器返回版本值
- C. 直接报告存在
- D. 继续查实际记录

<details>
<summary>核对答案与原文</summary>

**答案 D**　过滤器可能误报。只有明确判定不存在时才可跳过这个文件，肯定结果需要查表确认。

<p lang="en">For certain applications, a small amount of tablet server memory used for storing Bloom filters drastically reduces the <strong>number of disk seeks</strong> required for read operations.</p>

[原文第 7 页](../markdown/02-Bigtable.md#p7) · [回看原理](#02-k03) · [返回本题](#02-s323)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
