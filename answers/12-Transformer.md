# 12-Transformer　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/12-Transformer.md) · [原文阅读](../markdown/12-Transformer.md)

<a id="12-a01"></a>

### 12-q01　**答案 B**

自注意力让当前位置的查询与各位置的键匹配，再加权汇总各位置的值。前馈网络和层归一化分别在每个位置处理特征，词嵌入只按词元编号查表。

[原文第 2–3 页](../markdown/12-Transformer.md#p2) · [回看原理](../notes/12-Transformer.md#12-k01) · [重答本题](../questions/12-Transformer.md#12-q01)

<a id="12-a02"></a>

### 12-q02　**答案 D**

若各分量独立、均值为 0、方差为 1，点积的方差随键维度增长。除以维度的平方根可稳定分数的尺度，缓解 softmax 饱和。该操作不改变值向量，也不要求权重相等。屏蔽未来位置要用掩码。

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](../notes/12-Transformer.md#12-k02) · [重答本题](../questions/12-Transformer.md#12-q02)

<a id="12-a03"></a>

### 12-q03　**答案 C**

各头并行计算，拼接保留每个头的特征，再由输出投影学习怎样组合。平均与取最大值会提前合并对应分量，串行传递则改变了各头并行的结构。

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](../notes/12-Transformer.md#12-k03) · [重答本题](../questions/12-Transformer.md#12-q03)

<a id="12-a04"></a>

### 12-q04　**答案 D**

编码器输出为源句的每个位置提供键和值。解码器前一子层提供查询 Q，目标词嵌入是解码端输入，词表分数要到解码器输出后才计算。

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](../notes/12-Transformer.md#12-k04) · [重答本题](../questions/12-Transformer.md#12-q04)

<a id="12-a05"></a>

### 12-q05　**答案 C**

这两个词元查到相同的词嵌入，但在句中的位置不同，所以加入的位置编码不同。重复出现不会改变词表编号或语料频率。在第一层自注意力之前，模型也没有先用前馈网络判断词性。

[原文第 6 页](../markdown/12-Transformer.md#p6) · [回看原理](../notes/12-Transformer.md#12-k05) · [重答本题](../questions/12-Transformer.md#12-q05)
