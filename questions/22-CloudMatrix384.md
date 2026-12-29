# 22-CloudMatrix384　独立自测

[复习目录](../README.md) · [完整笔记](../review/22-CloudMatrix384.md) · [原文阅读](../markdown/22-CloudMatrix384.md)

每题单选。先答完本篇再核对，记录你最犹豫的两个选项。

<a id="22-q01"></a>

**1. UB 在该超节点中的主要作用是什么？**

- A. 负责为每个词元选择专家
- B. 充当缓存命中的调度算法
- C. 提供跨计算与存储资源的高速互联
- D. 提供跨设备请求的生成顺序保证

[核对 22-q01](../answers/22-CloudMatrix384.md#22-a01)

<a id="22-q02"></a>

**2. PDC 分离中的 C 指什么？**

- A. Compilation，编译
- B. Classification，分类
- C. Consensus，共识
- D. Caching，缓存服务

[核对 22-q02](../answers/22-CloudMatrix384.md#22-a02)

<a id="22-q03"></a>

**3. 一个词元经过远端专家后，需要把贡献收回来，对应哪个环节？**

- A. Dispatch
- B. 清空上下文缓存
- C. 仅加载模型权重
- D. Combine

[核对 22-q03](../answers/22-CloudMatrix384.md#22-a03)

<a id="22-q04"></a>

**4. 同一模型连续收到多个请求，开头的词元序列完全相同，且这段前缀的计算状态可复用。哪种机制能直接减少重复预填充？**

- A. 模型权重冷启动缓存
- B. 只增加专家数量
- C. 只提高解码批量
- D. 上下文 KV 缓存

[核对 22-q04](../answers/22-CloudMatrix384.md#22-a04)

<a id="22-q05"></a>

**5. 流式推理中，用户很快收到首个词元，但后续输出一直很慢。要量化这个请求在解码阶段的平均生成速度，应查看哪项指标？**

- A. 只看模型加载次数
- B. 只看 TTFT
- C. TPOT
- D. 只看全系统总吞吐

[核对 22-q05](../answers/22-CloudMatrix384.md#22-a05)
