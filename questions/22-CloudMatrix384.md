# 22-CloudMatrix384　独立自测

[复习目录](../README.md) · [完整笔记](../review/22-CloudMatrix384.md) · [原文阅读](../markdown/22-CloudMatrix384.md)

每题单选。先答完本篇再核对，记录你最犹豫的两个选项。

<a id="22-q01"></a>

**1. CloudMatrix384 将大量计算设备和存储资源组织成一个超节点。统一总线（UB）在其中承担什么任务？**

- A. 为每个输入词元计算专家路由分数
- B. 为每个请求选择预填充或解码实例
- C. 为计算设备与存储资源提供高速互联
- D. 为重复的提示前缀建立缓存索引

[核对 22-q01](../answers/22-CloudMatrix384.md#22-a01)

<a id="22-q02"></a>

**2. CloudMatrix-Infer 把推理服务拆成 P、D、C 三个可独立扩容的部分。除预填充和解码外，C 代表哪项服务？**

- A. Compilation，模型编译
- B. Communication，设备通信
- C. Compression，数据压缩
- D. Caching，缓存服务

[核对 22-q02](../answers/22-CloudMatrix384.md#22-a02)

<a id="22-q03"></a>

**3. MoE 推理时，多个远端专家已经分别算出了同一词元的输出。把这些结果送回原设备并合并，属于哪个阶段？**

- A. Dispatch，分发
- B. Gating，选择专家
- C. Expert FFN，专家计算
- D. Combine，汇合

[核对 22-q03](../answers/22-CloudMatrix384.md#22-a03)

<a id="22-q04"></a>

**4. 同一模型反复收到以同一段长文本开头的请求，已有这段前缀可复用的计算状态。CloudMatrix-Infer 可以用什么机制减少重复的预填充计算？**

- A. 缓存模型权重，减少加载时间
- B. 合并解码请求，提高批处理效率
- C. 复制热门专家，均衡计算负载
- D. 复用前缀对应的上下文 KV 缓存

[核对 22-q04](../answers/22-CloudMatrix384.md#22-a04)

<a id="22-q05"></a>

**5. 用户很快收到首个词元，后续输出却很慢。要衡量这个请求在首个词元之后平均每生成一个词元所需的时间，应查看哪项指标？**

- A. TTFT
- B. 端到端延迟
- C. TPOT
- D. 总吞吐量

[核对 22-q05](../answers/22-CloudMatrix384.md#22-a05)
