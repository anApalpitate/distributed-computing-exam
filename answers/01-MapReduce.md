# 01-MapReduce　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/01-MapReduce.md) · [原文阅读](../markdown/01-MapReduce.md)

<a id="01-a01"></a>

### 01-q01　**答案 D**

框架按中间键分组，同一个词来自各个分片的计数会一起传入。偏移量可用作原始输入键，分片是 Map 读取的单位，一个 Reduce 分区则可能包含许多不同的词。

[原文第 1–2 页](../markdown/01-MapReduce.md#p1) · [回看原理](../notes/01-MapReduce.md#01-k01) · [重答本题](../questions/01-MapReduce.md#01-q01)

<a id="01-a02"></a>

### 01-q02　**答案 C**

同一个键经相同分区函数得到同一分区号，该分区由一个 Reduce 任务负责。局部排序和合并都不决定去向，按文件名分区还可能拆散同一个词。

[原文第 4、6 页](../markdown/01-MapReduce.md#p4) · [回看原理](../notes/01-MapReduce.md#01-k02) · [重答本题](../questions/01-MapReduce.md#01-q02)

<a id="01-a03"></a>

### 01-q03　**答案 D**

Map 输出先写本地磁盘。其他工作机读不到这份中间结果，只能从仍可访问的原始输入重新生成。重做时仍使用原来的分区规则。
- **尚未取数的 Reduce** 根据 Master 通知的新地址拉取相应分区。
- **已经取数的 Reduce** 继续处理已取得的数据，无需回滚。

[原文第 4–5 页](../markdown/01-MapReduce.md#p4) · [回看原理](../notes/01-MapReduce.md#01-k03) · [重答本题](../questions/01-MapReduce.md#01-q03)

<a id="01-a04"></a>

### 01-q04　**答案 A**

加法可以分组。100 条相同词的记录可合成一条计数为 100 的记录。排序后逐条发仍有 100 条，只保留首条会丢掉 99 次出现，在 Reduce 合并时数据已传过网络。

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](../notes/01-MapReduce.md#01-k04) · [重答本题](../questions/01-MapReduce.md#01-q04)

<a id="01-a05"></a>

### 01-q05　**答案 D**

备份任务与原任务同时运行，任一完成即可采用其结果。终止后重跑会丢掉已有进度，暂停原任务会失去它先完成的机会，等待超时又不能立即利用空闲资源。

[原文第 6、10 页](../markdown/01-MapReduce.md#p6) · [回看原理](../notes/01-MapReduce.md#01-k05) · [重答本题](../questions/01-MapReduce.md#01-q05)
