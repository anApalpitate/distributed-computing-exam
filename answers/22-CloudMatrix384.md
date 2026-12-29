# 22-CloudMatrix384　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/22-CloudMatrix384.md) · [原文阅读](../markdown/22-CloudMatrix384.md)

<a id="22-a01"></a>

### 22-q01　**答案 C**

UB 提供高速互联，使计算和存储资源能够跨设备交换数据。缓存管理、任务调度和模型版本同步都需要各自的策略，不能由总线连接本身完成。

[原文第 9–10 页](../markdown/22-CloudMatrix384.md#p9) · [回看原理](../notes/22-CloudMatrix384.md#22-k01) · [重答本题](../questions/22-CloudMatrix384.md#22-q01)

<a id="22-a02"></a>

### 22-q02　**答案 D**

P 和 D 分别承担预填充与逐步解码，C 保存并提供可复用的缓存状态。编译准备执行程序，通信搬运数据，压缩改变表示方式，都不是这里独立部署的第三个资源池。

[原文第 18 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](../notes/22-CloudMatrix384.md#22-k02) · [重答本题](../questions/22-CloudMatrix384.md#22-q02)

<a id="22-a03"></a>

### 22-q03　**答案 D**

门控先选出专家，Dispatch 把输入送往相应设备，各专家的前馈网络再进行计算。题中计算已经完成，收回各路输出并按路由权重合并属于 Combine。

[原文第 20–21 页](../markdown/22-CloudMatrix384.md#p20) · [回看原理](../notes/22-CloudMatrix384.md#22-k03) · [重答本题](../questions/22-CloudMatrix384.md#22-q03)

<a id="22-a04"></a>

### 22-q04　**答案 D**

在模型和位置等条件相同时，相同前缀的键和值可以直接复用。保留权重只能省去加载工作。末步的输出概率和各专家的词元数都无法还原前缀各位置的注意力状态。

[原文第 18、32 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](../notes/22-CloudMatrix384.md#22-k04) · [重答本题](../questions/22-CloudMatrix384.md#22-q04)

<a id="22-a05"></a>

### 22-q05　**答案 C**

TPOT 衡量后续词元的平均生成间隔。TTFT 只计到首个词元出现，端到端延迟还受输出总长度影响，总吞吐量则汇总多个请求，不能说明单个用户等了多久。

[原文第 40 页](../markdown/22-CloudMatrix384.md#p40) · [回看原理](../notes/22-CloudMatrix384.md#22-k05) · [重答本题](../questions/22-CloudMatrix384.md#22-q05)
