# 01-MapReduce　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/01-MapReduce.md) · [原文阅读](../markdown/01-MapReduce.md)

<a id="01-a01"></a>

### 01-q01　**答案 D**

**D** 框架按词分组，跨分片的同词计数会一起传给 Reduce。
- **A** 偏移量标记输入位置，Map 输出的是计数。
- **B** 一个分区可含多个词，要逐词处理。
- **C** 分片只划分输入，同一个词可跨分片。

[原文第 1–2 页](../markdown/01-MapReduce.md#p1) · [回看原理](../notes/01-MapReduce.md#01-k01) · [重答本题](../questions/01-MapReduce.md#01-q01)

<a id="01-a02"></a>

### 01-q02　**答案 C**

**C** 相同的词算出相同分区号，每个分区由一个 Reduce 任务负责。
- **A** 排序只改变本地顺序。
- **B** 局部合并只减少记录数，不指定接收者。
- **D** 同一词可出现在多个文件，按文件名分会拆散它。

[原文第 4、6 页](../markdown/01-MapReduce.md#p4) · [回看原理](../notes/01-MapReduce.md#01-k02) · [重答本题](../questions/01-MapReduce.md#01-q02)

<a id="01-a03"></a>

### 01-q03　**答案 D**

**D** Map 输出只存本机，失联后其他机器无法读取。重算后，未取数的 Reduce 才能从新地址拉取。
- **A** 重算靠的就是仍可读的原始分片。
- **B** 重算沿用原规则，保证同键仍在同一分区。
- **C** 已取到数据的 Reduce 可继续执行，无须回滚。

[原文第 4–5 页](../markdown/01-MapReduce.md#p4) · [回看原理](../notes/01-MapReduce.md#01-k03) · [重答本题](../questions/01-MapReduce.md#01-q03)

<a id="01-a04"></a>

### 01-q04　**答案 A**

**A** 求和可分组。把 100 条同词记录合成一条计数为 100 的记录，词频不变。
- **B** 排完仍要传 100 条。
- **C** 只留首条会漏计 99 次。
- **D** 到 Reduce 才合并，数据已传过网络。

[原文第 6 页](../markdown/01-MapReduce.md#p6) · [回看原理](../notes/01-MapReduce.md#01-k04) · [重答本题](../questions/01-MapReduce.md#01-q04)

<a id="01-a05"></a>

### 01-q05　**答案 D**

**D** 备份与原任务同时跑，谁先完成就用谁的结果，缩短拖尾时间。
- **A** 终止会丢掉原任务的进度。
- **B** 暂停使原任务失去先完成的机会。
- **C** 等超时才重试，空闲机器还得干等。

[原文第 6、10 页](../markdown/01-MapReduce.md#p6) · [回看原理](../notes/01-MapReduce.md#01-k05) · [重答本题](../questions/01-MapReduce.md#01-q05)
