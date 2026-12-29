# 11-AlpaServe　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/11-AlpaServe.md) · [原文阅读](../markdown/11-AlpaServe.md)

<a id="11-a01"></a>

### 11-q01　**答案 B**

独占时，一张卡可能排长队，另一张却空闲。分片后两个模型都可以利用这组卡。完整复制超出容量，切分没有删掉模型计算，反而可能增加通信。

[原文第 2–4 页](../markdown/11-AlpaServe.md#p2) · [回看原理](../notes/11-AlpaServe.md#11-k01) · [重答本题](../questions/11-AlpaServe.md#11-q01)

<a id="11-a02"></a>

### 11-q02　**答案 D**

按层划分前后阶段，让不同批次在不同阶段重叠执行，构成流水线。数据并行复制模型，张量并行拆分同一个算子，合批只把多个输入一起处理。

[原文第 4–5 页](../markdown/11-AlpaServe.md#p4) · [回看原理](../notes/11-AlpaServe.md#11-k02) · [重答本题](../questions/11-AlpaServe.md#11-q02)

<a id="11-a03"></a>

### 11-q03　**答案 B**

高峰错开时，繁忙模型更有机会借用空闲算力。通信代价越小，节省的排队时间越容易超过切分成本。高峰重合削弱互补性，开销大又会抵消收益。

[原文第 5–7 页](../markdown/11-AlpaServe.md#p5) · [回看原理](../notes/11-AlpaServe.md#11-k03) · [重答本题](../questions/11-AlpaServe.md#11-q03)

<a id="11-a04"></a>

### 11-q04　**答案 C**

模拟器根据请求何时到达、何时占用设备来估计等待时间，再用达标率指导贪心搜索。单独运行的时间、峰值算力或模型数量都无法反映请求高峰是否重合。

[原文第 9–10 页](../markdown/11-AlpaServe.md#p9) · [回看原理](../notes/11-AlpaServe.md#11-k04) · [重答本题](../questions/11-AlpaServe.md#11-q04)

<a id="11-a05"></a>

### 11-q05　**答案 A**

达标率是按时完成数除以全部请求数，即 90 ÷ 100 = 90%。100% 把超时完成也算达标，11.1% 用超时数除以达标数，10% 是超时率。

[原文第 3 页](../markdown/11-AlpaServe.md#p3) · [回看原理](../notes/11-AlpaServe.md#11-k05) · [重答本题](../questions/11-AlpaServe.md#11-q05)
