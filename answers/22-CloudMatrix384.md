# 22-CloudMatrix384　答案与辨析

[复习目录](../README.md) · [完整笔记](../review/22-CloudMatrix384.md) · [原文阅读](../markdown/22-CloudMatrix384.md)

<a id="22-a01"></a>

### 22-q01　**答案 C**

**C** 统一总线连接计算与存储设备，提供跨设备高速交换数据的通路。
- **A** 互联可传参数，版本一致还需要同步协议。
- **B** 时间片由调度器分配。
- **D** 能交换数据不代表本地缓存合成了一个缓存。

[原文第 9–10 页](../markdown/22-CloudMatrix384.md#p9) · [回看原理](../notes/22-CloudMatrix384.md#22-k01) · [重答本题](../questions/22-CloudMatrix384.md#22-q01)

<a id="22-a02"></a>

### 22-q02　**答案 D**

**D** C 是 Caching，独立保存并提供可复用的键值缓存，因此能与预填充和解码分别扩容。
- **A** 编译用于准备可执行程序。
- **B** 通信负责搬运数据，不负责保存状态。
- **C** 压缩改变数据表示，不等于缓存复用。

[原文第 18 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](../notes/22-CloudMatrix384.md#22-k02) · [重答本题](../questions/22-CloudMatrix384.md#22-q02)

<a id="22-a03"></a>

### 22-q03　**答案 D**

**D** 各专家已算完，接下来要收回输出并按路由权重合并，这一步叫 Combine。
- **A** Dispatch 在计算前把输入分发给专家。
- **B** Gating 先选择专家并确定权重。
- **C** Expert FFN 是各专家刚刚完成的前馈计算。

[原文第 20–21 页](../markdown/22-CloudMatrix384.md#p20) · [回看原理](../notes/22-CloudMatrix384.md#22-k03) · [重答本题](../questions/22-CloudMatrix384.md#22-q03)

<a id="22-a04"></a>

### 22-q04　**答案 D**

**D** 模型和位置相同时，共同前缀的键和值可复用，下次可跳过这部分预填充。
- **A** 保留权重能省加载，仍需计算前缀状态。
- **B** 末步概率无法还原前缀各位置的注意力状态。
- **C** 词元数量只反映专家负载。

[原文第 18、32 页](../markdown/22-CloudMatrix384.md#p18) · [回看原理](../notes/22-CloudMatrix384.md#22-k04) · [重答本题](../questions/22-CloudMatrix384.md#22-q04)

<a id="22-a05"></a>

### 22-q05　**答案 C**

**C** TPOT 把首词元之后的生成耗时除以后续词元数，得到平均生成间隔。
- **A** TTFT 只计到首个词元出现。
- **B** 端到端延迟包含首词元等待，还受输出长度影响。
- **D** 总吞吐量汇总多条请求，不能表示单个请求的等待。

[原文第 40 页](../markdown/22-CloudMatrix384.md#p40) · [回看原理](../notes/22-CloudMatrix384.md#22-k05) · [重答本题](../questions/22-CloudMatrix384.md#22-q05)
