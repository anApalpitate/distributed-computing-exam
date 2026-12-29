# 12-Transformer　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/12-Transformer.md) · [原文阅读](../markdown/12-Transformer.md)

<a id="12-a01"></a>

### 12-q01　**答案 B**

每个位置用自己的查询向量与其他位置的键计算分数，再按权重汇集各位置的值。这样一个位置的输出就能受其他词影响。逐位置前馈网络分别处理各位置，无法独自完成这种信息交换。

[原文第 1–3 页](../markdown/12-Transformer.md#p1) · [回看原理](../notes/12-Transformer.md#12-k01) · [重答本题](../questions/12-Transformer.md#12-q01)

<a id="12-a02"></a>

### 12-q02　**答案 D**

在论文的简化假设下，查询和键的各分量相互独立、均值为 0、方差为 1。点积是 dₖ 个乘积之和，方差为 dₖ。除以 √dₖ 后方差回到 1，能降低分数差距过大、softmax 权重过于集中而梯度过小的风险。限制未来位置由掩码完成。

[原文第 3–4 页](../markdown/12-Transformer.md#p3) · [回看原理](../notes/12-Transformer.md#12-k02) · [重答本题](../questions/12-Transformer.md#12-q02)

<a id="12-a03"></a>

### 12-q03　**答案 C**

不同头并行得到表示，拼接与投影使这些信息能共同影响结果。

[原文第 4–5 页](../markdown/12-Transformer.md#p4) · [回看原理](../notes/12-Transformer.md#12-k03) · [重答本题](../questions/12-Transformer.md#12-q03)

<a id="12-a04"></a>

### 12-q04　**答案 D**

解码器通过交叉注意力读取源句，查询与键值来自两侧。
- **查询 Q** 来自解码器，表示当前目标位置要找什么。
- **键 K 和值 V** 来自编码器输出，用来匹配源句位置并提供相应信息。

因果掩码限制的是目标侧对未来词元的访问，源句本身已经完整可用。

[原文第 3–5 页](../markdown/12-Transformer.md#p3) · [回看原理](../notes/12-Transformer.md#12-k04) · [重答本题](../questions/12-Transformer.md#12-q04)

<a id="12-a05"></a>

### 12-q05　**答案 C**

同一个词换到句中另一个位置，单看它的词嵌入无法得知位置变了。加入随位置变化的向量后，即使两个词相同，它们在不同位置的输入表示也能有区别。

[原文第 6–7 页](../markdown/12-Transformer.md#p6) · [回看原理](../notes/12-Transformer.md#12-k05) · [重答本题](../questions/12-Transformer.md#12-q05)
