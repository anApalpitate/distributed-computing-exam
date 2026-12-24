# 11-AlpaServe　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/11-AlpaServe.md) · [原文阅读](../markdown/11-AlpaServe.md)

<a id="11-a01"></a>

### 11-q01　**答案 B**

模型能否放下只回答容量问题。资源能否及时服务忙碌的模型是另一个问题。

[原文第 2–4 页](../markdown/11-AlpaServe.md#p2) · [回看原理](../notes/11-AlpaServe.md#11-k01) · [重答本题](../questions/11-AlpaServe.md#11-q01)

<a id="11-a02"></a>

### 11-q02　**答案 D**

按层划分形成阶段，算子内并行的切分点在同一个操作之内。

[原文第 4–6 页](../markdown/11-AlpaServe.md#p4) · [回看原理](../notes/11-AlpaServe.md#11-k02) · [重答本题](../questions/11-AlpaServe.md#11-q02)

<a id="11-a03"></a>

### 11-q03　**答案 B**

等待减少量需要超过新增执行成本。低负载时可供节省的等待通常很少。

[原文第 5–7 页](../markdown/11-AlpaServe.md#p5) · [回看原理](../notes/11-AlpaServe.md#11-k03) · [重答本题](../questions/11-AlpaServe.md#11-q03)

<a id="11-a04"></a>

### 11-q04　**答案 C**

模型之间争用同一组资源，模拟能估计组合后的排队影响。单独按参数量排序不包含这种影响。

[原文第 8–10 页](../markdown/11-AlpaServe.md#p8) · [回看原理](../notes/11-AlpaServe.md#11-k04) · [重答本题](../questions/11-AlpaServe.md#11-q04)

<a id="11-a05"></a>

### 11-q05　**答案 A**

达标率按满足时限的请求占比计算。每秒完成数描述吞吐量，毫秒是延迟单位。

[原文第 10–14 页](../markdown/11-AlpaServe.md#p10) · [回看原理](../notes/11-AlpaServe.md#11-k05) · [重答本题](../questions/11-AlpaServe.md#11-q05)
