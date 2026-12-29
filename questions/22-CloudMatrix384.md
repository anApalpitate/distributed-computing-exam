# 22-CloudMatrix384　独立自测

[复习目录](../README.md) · [完整笔记](../review/22-CloudMatrix384.md) · [原文阅读](../markdown/22-CloudMatrix384.md)

每题单选。先答完本篇再核对，记录你最犹豫的两个选项。

<a id="22-q01"></a>

**1. CloudMatrix384 将计算和存储资源组织成一个超节点。统一总线（UB）为这些资源提供什么功能？**

- A. 将各设备上的模型参数同步到同一版本
- B. 为各设备分配执行推理请求的时间片
- C. 在计算设备与存储资源之间高速传输数据
- D. 将各设备的本地缓存合并为一个硬件缓存

[核对 22-q01](../answers/22-CloudMatrix384.md#22-a01)

<a id="22-q02"></a>

**2. CloudMatrix-Infer 把推理服务拆成 P、D、C 三个可独立扩容的部分。除预填充和解码外，C 代表哪项服务？**

- A. Compilation，模型编译
- B. Communication，设备通信
- C. Compression，数据压缩
- D. Caching，缓存服务

[核对 22-q02](../answers/22-CloudMatrix384.md#22-a02)

<a id="22-q03"></a>

**3. MoE 推理过程中，同一个词元被送到了两台设备。两台设备上的专家都已算完，原设备接下来要根据路由权重得到这个词元的最终输出。此时进入哪个阶段？**

- A. Dispatch
- B. Gating
- C. Expert FFN
- D. Combine

[核对 22-q03](../answers/22-CloudMatrix384.md#22-a03)

<a id="22-q04"></a>

**4. 同一模型连续收到多份长文档，每份都以同一段长文本开头。CloudMatrix-Infer 可以保留上一次请求的哪项数据，让下一份文档少做一部分预填充计算？**

- A. 上一次请求使用的模型权重副本
- B. 上一次请求最后一步的输出概率
- C. 上一次请求中各专家接收的词元数
- D. 相同开头各位置的键和值

[核对 22-q04](../answers/22-CloudMatrix384.md#22-a04)

<a id="22-q05"></a>

**5. 用户很快收到首个词元，后续输出却很慢。要衡量这个请求在首个词元之后平均每生成一个词元所需的时间，应查看哪项指标？**

- A. TTFT
- B. 端到端延迟
- C. TPOT
- D. 总吞吐量

[核对 22-q05](../answers/22-CloudMatrix384.md#22-a05)
