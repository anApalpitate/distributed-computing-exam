# 12-Transformer　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/12-Transformer.md) · [原文阅读](../markdown/12-Transformer.md)

<a id="12-a01"></a>

### 12-q01　**答案 B**

前馈子层对各位置分别变换，位置编码提供顺序，跨位置汇集信息主要靠注意力。

[原文第 1–3 页](../markdown/12-Transformer.md#p1) · [回看原理](../notes/12-Transformer.md#12-k01) · [重答本题](../questions/12-Transformer.md#12-q01)

<a id="12-a02"></a>

### 12-q02　**答案 D**

缩放处理数值尺度，遮挡未来由掩码完成。两种操作都在计算权重前出现，但目的不同。

[原文第 3–4 页](../markdown/12-Transformer.md#p3) · [回看原理](../notes/12-Transformer.md#12-k02) · [重答本题](../questions/12-Transformer.md#12-q02)

<a id="12-a03"></a>

### 12-q03　**答案 C**

不同头并行得到表示，拼接与投影使这些信息能共同影响结果。

[原文第 4–5 页](../markdown/12-Transformer.md#p4) · [回看原理](../notes/12-Transformer.md#12-k03) · [重答本题](../questions/12-Transformer.md#12-q03)

<a id="12-a04"></a>

### 12-q04　**答案 D**

跨注意力让目标侧查询源句；因果掩码防止泄露的是目标侧未来内容。

[原文第 3–5 页](../markdown/12-Transformer.md#p3) · [回看原理](../notes/12-Transformer.md#12-k04) · [重答本题](../questions/12-Transformer.md#12-q04)

<a id="12-a05"></a>

### 12-q05　**答案 C**

位置编码描述顺序。显存分页描述物理存储布局，改变块位置不会改变句子中的逻辑顺序。

[原文第 6–7 页](../markdown/12-Transformer.md#p6) · [回看原理](../notes/12-Transformer.md#12-k05) · [重答本题](../questions/12-Transformer.md#12-q05)
