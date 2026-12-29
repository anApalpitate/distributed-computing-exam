# 12-Transformer　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/12-Transformer.md) · [原文阅读](../markdown/12-Transformer.md)

<a id="12-a01"></a>

### 12-q01　**答案 B**

**B** 当前位置的查询与各位置的键匹配，再加权汇总各位置的值，因此能读到上下文。
- **A** 前馈网络在每个位置独立变换特征。
- **C** 层归一化只处理当前位置的特征。
- **D** 词嵌入按词元编号查表，看不到邻词。

[原文第 2–3 页](../markdown/12-Transformer.md#p2) · [回看原理](../notes/12-Transformer.md#12-k01) · [重答本题](../questions/12-Transformer.md#12-q01)

<a id="12-a02"></a>

### 12-q02　**答案 D**

**D** 维度增大时点积更容易过大，使 softmax 接近饱和、梯度变小。除以维度的平方根可稳定分数尺度。
- **A** 缩放的是查询与键的点积，值向量没变。
- **B** 各位置分数仍可不同。
- **C** 屏蔽未来位置要靠掩码。

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](../notes/12-Transformer.md#12-k02) · [重答本题](../questions/12-Transformer.md#12-q02)

<a id="12-a03"></a>

### 12-q03　**答案 C**

**C** 拼接保留各头特征，再由线性投影学习如何组合这些特征。
- **A** 直接平均会固定各头的贡献。
- **B** 各头并行计算，不依次传递结果。
- **D** 取最大值会丢掉其他头的对应分量。

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](../notes/12-Transformer.md#12-k03) · [重答本题](../questions/12-Transformer.md#12-q03)

<a id="12-a04"></a>

### 12-q04　**答案 D**

**D** 交叉注意力要从源句取信息，所以用编码器最终输出生成各源位置的键 K 和值 V。
- **A** 解码器上一子层提供查询 Q。
- **B** 目标词嵌入是解码端输入，未提供源句信息。
- **C** 词表分数在解码器末端才产生。

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](../notes/12-Transformer.md#12-k04) · [重答本题](../questions/12-Transformer.md#12-q04)

<a id="12-a05"></a>

### 12-q05　**答案 C**

**C** 两处查得同一词嵌入，但位置不同，加上各自的位置编码后向量就不同。
- **A** 相同词元的语料频率相同，无法区分这两处。
- **B** 同一词元重复出现仍共用词表编号。
- **D** 首层注意力之前还没有前馈网络来判断词性。

[原文第 6 页](../markdown/12-Transformer.md#p6) · [回看原理](../notes/12-Transformer.md#12-k05) · [重答本题](../questions/12-Transformer.md#12-q05)
