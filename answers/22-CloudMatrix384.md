# 22-CloudMatrix384　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/22-CloudMatrix384.md) · [原文阅读](../markdown/22-CloudMatrix384.md)

<a id="22-a01"></a>

### 22-q01　**答案 C**

互联降低通信代价，不能直接消除路由引起的负载倾斜。

[原文第 6–11 页](../markdown/22-CloudMatrix384.md#p6) · [回看原理](../notes/22-CloudMatrix384.md#22-k01) · [重答本题](../questions/22-CloudMatrix384.md#22-q01)

<a id="22-a02"></a>

### 22-q02　**答案 D**

三个职责依次是预填充、解码和缓存。缓存负责状态复用，并不等价于执行下一次解码。

[原文第 17–19 页](../markdown/22-CloudMatrix384.md#p17) · [回看原理](../notes/22-CloudMatrix384.md#22-k02) · [重答本题](../questions/22-CloudMatrix384.md#22-q02)

<a id="22-a03"></a>

### 22-q03　**答案 D**

Dispatch 负责送出，Combine 负责汇集。把两者反过来就弄错了数据方向。

[原文第 20–26 页](../markdown/22-CloudMatrix384.md#p20) · [回看原理](../notes/22-CloudMatrix384.md#22-k03) · [重答本题](../questions/22-CloudMatrix384.md#22-q03)

<a id="22-a04"></a>

### 22-q04　**答案 D**

预填充会为前缀各位置计算键和值。命中上下文 KV 缓存后，可以直接取回这些结果，只计算新增部分。模型权重缓存能省去重新加载权重的时间，却没有保存这段具体输入的计算结果。

[原文第 31–36 页](../markdown/22-CloudMatrix384.md#p31) · [回看原理](../notes/22-CloudMatrix384.md#22-k04) · [重答本题](../questions/22-CloudMatrix384.md#22-q04)

<a id="22-a05"></a>

### 22-q05　**答案 C**

用户已经很快收到首个词元，要衡量之后的生成节奏，应看 TPOT。
- **TTFT** 衡量从发出请求到收到首个词元要等多久。
- **TPOT** 衡量首个词元之后，平均生成一个词元要多久。
- **系统总吞吐量**统计所有请求的产出。即使系统每秒生成很多词元，单个用户仍可能等很久。

[原文第 39–45 页](../markdown/22-CloudMatrix384.md#p39) · [回看原理](../notes/22-CloudMatrix384.md#22-k05) · [重答本题](../questions/22-CloudMatrix384.md#22-q05)
