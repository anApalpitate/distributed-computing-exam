# 01-MapReduce　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/01-MapReduce.md) · [原文阅读](../markdown/01-MapReduce.md)

<a id="01-a01"></a>

### 01-q01　**答案 D**

Reduce 的输入按中间键分组。原始切片是 Map 的输入。同一切片中的不同词可能进入不同组。

[原文第 1–2 页](../markdown/01-MapReduce.md#p1) · [回看原理](../notes/01-MapReduce.md#01-k01) · [重答本题](../questions/01-MapReduce.md#01-q01)

<a id="01-a02"></a>

### 01-q02　**答案 C**

所有 Map 对同一个键使用相同的分区规则，所以来自不同机器的同一个词会得到相同的分区号，由同一个 Reduce 任务接收。排序发生在分区之后，负责把同键记录聚到一起。

[原文第 3–4、6 页](../markdown/01-MapReduce.md#p3) · [回看原理](../notes/01-MapReduce.md#01-k02) · [重答本题](../questions/01-MapReduce.md#01-q02)

<a id="01-a03"></a>

### 01-q03　**答案 D**

这个 Map 任务的中间结果只保存在 A 的本地磁盘上。A 失联后，即使文件完好，其他机器也读不到它。Master 因此安排另一台工作机重读原输入分片，重新生成中间结果。
- **尚未取数的 Reduce** 按 Master 通知的新地址，读取自己需要的分区。
- **已经取数的 Reduce** 继续处理手里的数据，无需回滚。

[原文第 4–5 页](../markdown/01-MapReduce.md#p4) · [回看原理](../notes/01-MapReduce.md#01-k03) · [重答本题](../questions/01-MapReduce.md#01-q03)

<a id="01-a04"></a>

### 01-q04　**答案 A**

求和可以分组进行。比如把同一台工作机上“猫”的 100 条计数先合成一条（猫，100），Reduce 再把各处的计数相加，总数不变，跨机传输的记录却少了。增加输入副本只影响读取输入的位置。

[原文第 5–6 页](../markdown/01-MapReduce.md#p5) · [回看原理](../notes/01-MapReduce.md#01-k04) · [重答本题](../questions/01-MapReduce.md#01-q04)

<a id="01-a05"></a>

### 01-q05　**答案 D**

框架可以让空闲工作机并行执行同一个任务，原任务继续运行，采用先完成的那份结果。这样即使原机器持续变慢，也有机会提前结束作业。其他分区处理的数据不同，不能拿来替代。

[原文第 6、10 页](../markdown/01-MapReduce.md#p6) · [回看原理](../notes/01-MapReduce.md#01-k05) · [重答本题](../questions/01-MapReduce.md#01-q05)
