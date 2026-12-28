# 12　Transformer：注意力机制与序列建模

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/12-Transformer.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/12-Transformer.md)

[Attention Is All You Need](../essays/%E6%96%87%E7%8C%AE12%20NIPS_Attention%20Is%20All%20You%20Need.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**Transformer 用注意力建立位置之间的联系，配合前馈网络和位置编码处理序列。** 查询 Q 与键 K 的匹配分数决定如何加权值 V。缩放点积控制分数尺度，多头学习不同表示，解码器掩码阻止看见未来。训练时可并行处理多个位置，自回归生成仍依赖此前输出。

## 第二层　原理讲解

<a id="12-k01"></a>

### 1. 去掉循环以后，词与词如何交换信息？

理解“苹果发布了手机”中的苹果，需要结合后面的词。循环网络沿时间步传播信息，自注意力可以让当前位置直接根据整句中其他位置的内容取信息。原论文采用编码器和解码器堆叠结构，每层还有前馈子层、残差连接与归一化。所谓以注意力为核心，并不意味着模型只有一种操作。〔第 1–3 页〕

<a id="12-k02"></a>

### 2. Q、K、V 各自做什么？

可以把 Q 理解成当前要找的信息，把 K 看作候选内容提供的匹配线索，V 才是最终取回的内容。先算 Q 与各个 K 的点积，再除以键维度的平方根，对结果做 softmax 得到归一化权重，最后对 V 加权求和。键维度很大时，直接点积可能使 softmax 进入梯度很小的区域。〔第 3–4 页〕

**同学补充 · 例解**　缩放和加权分两步算。若键维度为 64，点积 24 先除以 8 得 3。再把它和其他分数一起送入 softmax。假设最终权重为 0.25 和 0.75，对应标量 V 为 4 和 8，输出就是 0.25 × 4 + 0.75 × 8 = 7。〔第 4 页，式 (1)〕

<a id="12-k03"></a>

### 3. 多头是在重复同一次计算吗？

不同头各自学习将输入投影到查询、键和值的方式，可以并行关注不同位置和不同表示子空间。每个头得到自己的输出，再把输出拼接并经过线性投影。若只是将完全相同的计算复制几次，就失去了从不同角度匹配的价值。多头也不同于把多个网络层顺次堆叠。〔第 4–5 页〕

<a id="12-k04"></a>

### 4. 解码时哪些位置可以被看到？

训练翻译模型时，目标句已知，如果预测当前位置时能直接看到后面的正确词，训练就泄露了答案。解码器自注意力用因果掩码排除未来位置。编码器与解码器之间的注意力则由解码端提出查询，键和值来自编码器输出，因此可以利用已知的源句信息。〔第 3–5 页〕

<a id="12-k05"></a>

### 5. 怎样区分“甲追乙”和“乙追甲”？

单靠词的内容不能充分表示先后次序。论文在词嵌入上加入位置编码，使用不同频率的正弦和余弦函数，也比较了学习得到的位置表示。自注意力缩短了远距离信息之间的路径，但标准全连接注意力需要计算位置两两之间的关系，序列很长时这项成本会显著增长。〔第 6–7 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。自注意力建立序列内依赖，交叉注意力连接编码器与解码器。注意缩放、因果掩码、位置编码各自解决的问题。 [原文第 4 页](../markdown/12-Transformer.md#p4) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 从“它”到底指谁，理解注意力</summary>

词元变向量并加位置 → 计算匹配分数 → 归一化后汇总内容 → 逐层变换并预测下一个词

**为什么不能只查词典**　读“小猫追着毛线球，它跑得很快”时，需要结合前面的内容判断“它”可能指谁。只给“它”一个固定编号，无法表达这句话里它和其他词的关系。模型先把每个词元编号查表变成一排数字，叫嵌入向量；再通过多层计算让这些数字包含上下文信息。向量可以先理解为一张由许多数字组成的特征卡。

**三张卡是怎么来的**　同一个位置的向量分别乘上三套训练学到的参数，得到 Q、K、V。Q 像“我现在想找什么”，K 像“我能提供哪类信息”，V 是“选中我之后实际拿到的内容”。自注意力里每个词既发起查询，也能被其他词查询。三套投影的参数不同，同一个词的三张卡不必相同。

**点积怎样算相关性**　假设 Q＝[1,2]，第一个 K＝[2,1]，第二个 K＝[0,1]。对应位置相乘再相加，得到 1×2＋2×1＝4 和 1×0＋2×1＝2。前者得分较高。把所有查询排成矩阵 Q，所有键排成矩阵 K，写成 QKᵀ 就是一次算出每一对查询和键的点积。上标 T 表示把行和列互换。

**缩放和归一化各做什么**　分数维度越高，点积的波动可能越大。先除以键维度的平方根，避免分数差异过大。接着用 softmax，把每个分数取指数后除以同一行所有指数之和。这样每个权重非负且合计为 1。若某项权重已经接近 1，其他项几乎为 0，稍微改变分数也很难改变结果，训练中这条路径的梯度可能很小。

**多头究竟多在哪里**　想象同一句话同时由多组不同角度的匹配器读取。每个头有自己的投影参数，能对不同关系给出不同权重。各头分别算完加权结果，再横向拼起来并做一次线性变换。原论文基础模型用 8 个头，每头的值向量宽 64，合起来 512。某个头关注哪种语义由训练决定，并没有硬编码成“语法头”或“指代头”。

**拿翻译走一遍**　编码器先读完整源句，词之间可以双向参考。解码器写目标句时，先在已经写出的部分做带掩码的自注意力，再用当前表示向源句发起交叉注意力，最后预测下一个词。训练时正确译文已知，必须把未来词的注意力分数挡掉，避免提前偷看。位置编码告诉模型词序；残差把原输入加回来；逐位置前馈网络再对每个位置做非线性变换。

</details>

<details>
<summary>概念与易混点 · 没有循环结构，模型如何知道词序和上下文？</summary>

循环网络要沿序列逐步传递状态，长距离信息需要经过很多步。Transformer 让每个位置直接计算与其他位置的相关性。训练时可同时处理许多位置，但标准自回归生成仍要等待上一个输出。

**Q、K、V**　同一组隐藏表示通过不同矩阵投影。Query 表示当前位置需要什么信息，Key 用于匹配，Value 是按权重取回的内容。

**自注意力与交叉注意力**　自注意力的三者来自同一序列。原论文解码器的交叉注意力用解码状态做 Q，编码器输出提供 K 和 V。

**位置编码**　只看内容无法充分表达先后关系。原论文把不同频率的正弦、余弦组成的位置向量加到词嵌入上。

**计算权重**　先求 QKᵀ，再除以 √dₖ。维度大时原始点积的幅度容易变大，缩放能缓解 softmax 饱和导致的梯度过小。对每行做 softmax 得到权重。

**聚合与多头**　Attention(Q,K,V) = softmax(QKᵀ / √dₖ)V。不同头使用不同投影并行运算，拼接结果后再做线性投影。基础模型用了 8 个头。

**堆叠与掩码**　编码器每层有多头自注意力和逐位置前馈网络，子层外有残差和层归一化。解码器用因果掩码挡住未来位置，另加交叉注意力读取输入。

**算一次加权和**　假设某个头对两个位置归一化后的权重是 0.8 和 0.2，两个 Value 分别是 [1,0] 和 [0,2]，则输出为 [0.8,0.4]。Key 决定匹配得分，真正参与最后求和的是 Value。

**并行性有边界**　完整自注意力要计算各位置两两之间的关联，分数矩阵随序列长度平方增长。能并行训练不意味着长序列没有代价，也不意味着生成时可以提前看到未来词。

</details>

<details>
<summary>自测 · 为何训练时目标句已知，仍然需要掩码？</summary>

否则当前位置可能直接读取后面的正确答案，训练与逐步生成时能获得的信息不一致。

</details>

对照练习　[补157](#12-s157) · [补159](#12-s159) · [补160](#12-s160) · [补163](#12-s163) · [补455](#12-s455) · [补456](#12-s456) · [补457](#12-s457)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="12-q01"></a>

**1. 编码器中让不同词位置直接交换信息的主要部件是什么？**

- A. 输出词表的编号
- B. 自注意力
- C. 逐位置前馈网络
- D. 单独的位置编码

<details>
<summary>查看答案与依据 · 12-q01</summary>

### 12-q01　**答案 B**

前馈子层对各位置分别变换，位置编码提供顺序，跨位置汇集信息主要靠注意力。

[原文第 1–3 页](../markdown/12-Transformer.md#p1) · [回看原理](#12-k01) · [重答本题](#12-q01)

</details>

<a id="12-q02"></a>

**2. 缩放点积注意力中，softmax 之前为什么要除以键维度的平方根？**

- A. 减少输入词元数
- B. 把所有的 V 变成相同值
- C. 禁止访问未来词元
- D. 抑制点积幅度过大

<details>
<summary>查看答案与依据 · 12-q02</summary>

### 12-q02　**答案 D**

缩放处理数值尺度，遮挡未来由掩码完成。两种操作都在计算权重前出现，但目的不同。

[原文第 3–4 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k02) · [重答本题](#12-q02)

</details>

<a id="12-q03"></a>

**3. 原论文怎样组合多个注意力头的输出？**

- A. 将所有头的结果直接求平均
- B. 把各头串行传给下一头
- C. 拼接后进行线性投影
- D. 在各头之间对每个位置取最大值

<details>
<summary>查看答案与依据 · 12-q03</summary>

### 12-q03　**答案 C**

不同头并行得到表示，拼接与投影使这些信息能共同影响结果。

[原文第 4–5 页](../markdown/12-Transformer.md#p4) · [回看原理](#12-k03) · [重答本题](#12-q03)

</details>

<a id="12-q04"></a>

**4. 解码器中跨注意力的键和值来自哪里？**

- A. 解码器上一子层的输出
- B. 仅取目标序列的位置编码
- C. 尚未生成的目标词
- D. 编码器输出

<details>
<summary>查看答案与依据 · 12-q04</summary>

### 12-q04　**答案 D**

跨注意力让目标侧查询源句；因果掩码防止泄露的是目标侧未来内容。

[原文第 3–5 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k04) · [重答本题](#12-q04)

</details>

<a id="12-q05"></a>

**5. 位置编码补充了什么信息？**

- A. 显存中的物理块号
- B. 优化器的学习率
- C. 词元处在序列中的位置
- D. 每个头的最大输出值

<details>
<summary>查看答案与依据 · 12-q05</summary>

### 12-q05　**答案 C**

位置编码描述顺序。显存分页描述物理存储布局，改变块位置不会改变句子中的逻辑顺序。

[原文第 6–7 页](../markdown/12-Transformer.md#p6) · [回看原理](#12-k05) · [重答本题](#12-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 去掉循环以后，词与词如何交换信息？　[回看原理](#12-k01)

<a id="12-s155"></a>

**补155　Transformer 用什么作为序列建模的核心机制？**

- A. 循环状态
- B. 注意力
- C. 时序卷积
- D. 决策树

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We propose a new simple network architecture, the Transformer, based <strong>solely on attention</strong> mechanisms, dispensing with recurrence and convolutions entirely.</p>

[原文第 1 页](../markdown/12-Transformer.md#p1) · [回看原理](#12-k01) · [返回本题](#12-s155)

</details>

<a id="12-s156"></a>

**补156　基础编码器堆叠多少层？**

- A. 24
- B. 2
- C. 12
- D. 6

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">3.1 Encoder and Decoder Stacks Encoder: The encoder is composed of a stack of <strong>N = 6 identical</strong> layers. Each layer has two sub-layers.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k01) · [返回本题](#12-s156)

</details>

<a id="12-s157"></a>

**补157　编码器每层的两个主要子层是什么？**

- A. 循环和门控
- B. 检索和生成
- C. 卷积和池化
- D. 多头自注意力和逐位置前馈网络

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en"><strong>Each layer has two</strong> sub-layers. The first is a multi-head self-attention mechanism, and the second is a simple, positionwise fully connected feed-forward network.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k01) · [返回本题](#12-s157)

</details>

<a id="12-s167"></a>

**补167　每个子层外围使用哪种连接？**

- A. 全局池化
- B. 循环反馈
- C. 跨样本拼接
- D. 残差连接

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">We employ a <strong>residual connection</strong> [11] around each of the two sub-layers, followed by layer normalization [1]. That is, the output of each sub-layer is LayerNorm(x + Sublayer(x)), where Sublayer(x) is the function implemented by the sub-layer itself.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k01) · [返回本题](#12-s167)

</details>

<a id="12-s168"></a>

**补168　原论文训练用什么优化器？**

- A. Adagrad
- B. 纯 SGD
- C. Adam
- D. RMSProp

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">5.3 Optimizer We used the <strong>Adam optimizer</strong> [20] with β1 = 0.9, β2 = 0.98 and ε = 10-9.</p>

[原文第 7 页](../markdown/12-Transformer.md#p7) · [回看原理](#12-k01) · [返回本题](#12-s168)

</details>

<a id="12-s455"></a>

**补455　原论文基础模型的表示维度是多少？**

- A. 2048
- B. 64
- C. 128
- D. 512

<details>
<summary>核对答案与原文</summary>

**答案 D**　子层与嵌入输出维度保持一致，便于残差相加。

<p lang="en">To facilitate these residual connections, all sub-layers in the model, as well as the embedding layers, produce outputs of dimension <strong>dmodel = 512</strong>.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k01) · [返回本题](#12-s455)

</details>

<a id="12-s456"></a>

**补456　基础模型逐位置前馈网络内部维度是多少？**

- A. 2048
- B. 512
- C. 64
- D. 256

<details>
<summary>核对答案与原文</summary>

**答案 A**　中间层扩展到 2048，再投影回模型宽度。

<p lang="en">The dimensionality of input and output is dmodel = 512, and the inner-layer has dimensionality <strong>dff = 2048</strong>. 3.4 Embeddings and Softmax Similarly to other sequence transduction models, we use learned embeddings to convert the input tokens and output tokens to vectors of dimension dmodel.</p>

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](#12-k01) · [返回本题](#12-s456)

</details>

<a id="12-s457"></a>

**补457　逐位置前馈网络在两次线性变换之间使用什么？**

- A. softmax
- B. 最大池化
- C. ReLU
- D. 余弦距离

<details>
<summary>核对答案与原文</summary>

**答案 C**　ReLU 把负值置零，从而引入非线性。

<p lang="en">This consists of <strong>two linear transformations with</strong> a ReLU activation in between. FFN(x) = max(0, xW1 + b1)W2 + b2 (2) While the linear transformations are the same across different positions, they use different parameters from layer to layer.</p>

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](#12-k01) · [返回本题](#12-s457)

</details>

<a id="12-s458"></a>

**补458　原论文在残差相加之后紧接什么？**

- A. 位置打乱
- B. 跨样本排序
- C. 卷积池化
- D. 层归一化

<details>
<summary>核对答案与原文</summary>

**答案 D**　这里问原论文的子层顺序，后续模型可能采用别的顺序。

<p lang="en">We employ a residual connection [11] around each of the two sub-layers, <strong>followed by layer normalization</strong> [1]. That is, the output of each sub-layer is LayerNorm(x + Sublayer(x)), where Sublayer(x) is the function implemented by the sub-layer itself.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k01) · [返回本题](#12-s458)

</details>

<a id="12-s464"></a>

**补464　论文学习率线性预热持续多少步？**

- A. 40
- B. 4000
- C. 400
- D. 40000

<details>
<summary>核对答案与原文</summary>

**答案 B**　预热阶段先增大学习率，结束后按步数的负二分之一次方下降。

<p lang="en">We used <strong>warmup_steps = 4000</strong>.</p>

[原文第 7 页](../markdown/12-Transformer.md#p7) · [回看原理](#12-k01) · [返回本题](#12-s464)

</details>

<a id="12-s465"></a>

**补465　过了预热阶段，步数变为原来四倍，学习率约变成多少？**

- A. 两倍
- B. 四分之一
- C. 四倍
- D. 一半

<details>
<summary>核对答案与原文</summary>

**答案 D**　学习率与步数平方根成反比。

<p lang="en">We varied the learning rate over the course of training, according to the formula: lrate = d-0.5 model · min(step_num-0.5, step_num · warmup_steps-1.5) (3) This corresponds to increasing the learning rate linearly for the first warmup_steps training steps, and decreasing it thereafter proportionally to the <strong>inverse square root</strong> of the step number.</p>

[原文第 7 页](../markdown/12-Transformer.md#p7) · [回看原理](#12-k01) · [返回本题](#12-s465)

</details>

<a id="12-s466"></a>

**补466　文中标签平滑系数取多少？**

- A. 0.01
- B. 0.9
- C. 1
- D. 0.1

<details>
<summary>核对答案与原文</summary>

**答案 D**　标签平滑减弱训练标签对单一正确类别的过度集中。

<p lang="en">Label Smoothing During training, we employed <strong>label smoothing of value</strong> εls = 0.1 [36]. This hurts perplexity, as the model learns to be more unsure, but improves accuracy and BLEU score.</p>

[原文第 8 页](../markdown/12-Transformer.md#p8) · [回看原理](#12-k01) · [返回本题](#12-s466)

</details>

<a id="12-s467"></a>

**补467　原文对子层输出应用 dropout 的时机是什么？**

- A. 更新词表之后
- B. 与输入做残差相加之前
- C. 推理完成后
- D. 分词之前

<details>
<summary>核对答案与原文</summary>

**答案 B**　对子层输出做正则化，再进行残差相加和归一化。

<p lang="en">T + RL Ensemble [38] 26.30 41.16 1.8 · 1020 1.1 · 1021 ConvS2S Ensemble [9] 26.36 41.29 7.7 · 1019 1.2 · 1021 Transformer (base model) 27.3 38.1 3.3 · 1018 Transformer (big) 28.4 41.8 2.3 · 1019 <strong>Residual Dropout</strong> We apply dropout [33] to the output of each sub-layer, before it is added to the sub-layer input and normalized.</p>

[原文第 8 页](../markdown/12-Transformer.md#p8) · [回看原理](#12-k01) · [返回本题](#12-s467)

</details>

<a id="12-s468"></a>

**补468　摘要中 28.4 BLEU 对应哪项任务？**

- A. 英语译德语
- B. 英语译日语
- C. 图像分类
- D. 文档检索

<details>
<summary>核对答案与原文</summary>

**答案 A**　BLEU 在这里用于评价机器翻译输出，需配合语言方向理解。

<p lang="en">Our model achieves <strong>28.4 BLEU</strong> on the WMT 2014 Englishto-German translation task, improving over the existing best results, including ensembles, by over 2 BLEU.</p>

[原文第 1 页](../markdown/12-Transformer.md#p1) · [回看原理](#12-k01) · [返回本题](#12-s468)

</details>

### 2. Q、K、V 各自做什么？　[回看原理](#12-k02)

<a id="12-s160"></a>

**补160　缩放点积注意力把点积除以什么？**

- A. 词表大小
- B. 头数平方
- C. 键维度的平方根
- D. 序列长度

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We compute the dot products of the query with all keys, <strong>divide each</strong> by √dk, and apply a softmax function to obtain the weights on the values. In practice, we compute the attention function on a set of queries simultaneously, packed together into a matrix Q.</p>

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](#12-k02) · [返回本题](#12-s160)

</details>

<a id="12-s161"></a>

**补161　过大的点积会让 softmax 出现什么问题？**

- A. 无法归一化
- B. 输出恒为零
- C. 产生负概率
- D. 梯度极小

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">We suspect that for large values of dk, the dot products grow large in magnitude, pushing the softmax function into regions where it has extremely <strong>small gradients</strong> 4.</p>

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](#12-k02) · [返回本题](#12-s161)

</details>

<a id="12-s162"></a>

**补162　对各个 value 的权重如何从缩放分数得到？**

- A. 最大池化
- B. 直接取符号
- C. softmax 归一化
- D. 随机采样

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We compute the dot products of the query with all keys, divide each by √dk, and apply a <strong>softmax function</strong> to obtain the weights on the values. In practice, we compute the attention function on a set of queries simultaneously, packed together into a matrix Q.</p>

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](#12-k02) · [返回本题](#12-s162)

</details>

<a id="12-s459"></a>

**补459　若键维度为 64，原始点积为 24，送入 softmax 前缩放为多少？**

- A. 0.375
- B. 3
- C. 24
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 B**　64 的平方根为 8，24 除以 8 等于 3。

<p lang="en">We compute the dot products of the query with all keys, <strong>divide each</strong> by √dk, and apply a softmax function to obtain the weights on the values. In practice, we compute the attention function on a set of queries simultaneously, packed together into a matrix Q.</p>

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](#12-k02) · [返回本题](#12-s459)

</details>

<a id="12-s460"></a>

**补460　两个位置允许被看到且分数相同，只有这两项时各自权重多少？**

- A. 1
- B. 0
- C. 2
- D. 0.5

<details>
<summary>核对答案与原文</summary>

**答案 D**　相同分数的指数相等，归一化后各占一半。

<p lang="en">We compute the dot products of the query with all keys, divide each by √dk, and apply a <strong>softmax function</strong> to obtain the weights on the values. In practice, we compute the attention function on a set of queries simultaneously, packed together into a matrix Q.</p>

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](#12-k02) · [返回本题](#12-s460)

</details>

<a id="12-s461"></a>

**补461　注意力权重为 0.25 和 0.75，对应标量值 4 和 8，输出为多少？**

- A. 12
- B. 7
- C. 5
- D. 6

<details>
<summary>核对答案与原文</summary>

**答案 B**　对 Value 加权求和，0.25×4＋0.75×8＝7。

<p lang="en">We compute the dot products of the query with all keys, divide each by √dk, and apply a <strong>softmax function</strong> to obtain the weights on the values. In practice, we compute the attention function on a set of queries simultaneously, packed together into a matrix Q.</p>

[原文第 4 页](../markdown/12-Transformer.md#p4) · [回看原理](#12-k02) · [返回本题](#12-s461)

</details>

### 3. 多头是在重复同一次计算吗？　[回看原理](#12-k03)

<a id="12-s163"></a>

**补163　多头注意力如何整合多个头的输出？**

- A. 逐头相乘
- B. 仅保留第一头
- C. 拼接后线性投影
- D. 取元素最大值

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">These are <strong>concatenated</strong> and once again projected, resulting in the final values, as depicted in Figure 2. Multi-head attention allows the model to jointly attend to information from different representation subspaces at different positions.</p>

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](#12-k03) · [返回本题](#12-s163)

</details>

<a id="12-s164"></a>

**补164　基础模型有多少个并行注意力头？**

- A. 16
- B. 2
- C. 8
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">In this work we employ <strong>h = 8</strong> parallel attention layers, or heads. For each of these we use dk = dv = dmodel/h = 64.</p>

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](#12-k03) · [返回本题](#12-s164)

</details>

<a id="12-s463"></a>

**补463　若 8 个头各输出 64 维，同一位置拼接后有多少维？**

- A. 512
- B. 8
- C. 4096
- D. 64

<details>
<summary>核对答案与原文</summary>

**答案 A**　拼接使各头的维度相加，8×64＝512。

<p lang="en">These are <strong>concatenated</strong> and once again projected, resulting in the final values, as depicted in Figure 2. Multi-head attention allows the model to jointly attend to information from different representation subspaces at different positions.</p>

[原文第 5 页](../markdown/12-Transformer.md#p5) · [回看原理](#12-k03) · [返回本题](#12-s463)

</details>

### 4. 解码时哪些位置可以被看到？　[回看原理](#12-k04)

<a id="12-s158"></a>

**补158　解码器增加的注意力子层读取哪里的信息？**

- A. 未来目标标签
- B. 外部检索索引
- C. 编码器输出
- D. 优化器动量

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">In addition to the two sub-layers in each encoder layer, the decoder inserts a third sub-layer, which performs multi-head attention over the <strong>output of the encoder</strong> stack.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k04) · [返回本题](#12-s158)

</details>

<a id="12-s159"></a>

**补159　掩码自注意力为何屏蔽后续位置？**

- A. 固定注意力权重
- B. 删除全部位置编码
- C. 避免看到未来输出
- D. 缩短源句

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We also modify the self-attention sub-layer in the decoder stack to prevent positions from attending to <strong>subsequent positions</strong>. This masking, combined with fact that the output embeddings are offset by one position, ensures that the predictions for position i can depend only on the known outputs at positions less than i.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k04) · [返回本题](#12-s159)

</details>

<a id="12-s462"></a>

**补462　解码器自注意力处理第 3 个位置时，哪个位置必须被因果掩码屏蔽？**

- A. 当前位置
- B. 第 1 个
- C. 第 2 个
- D. 第 4 个

<details>
<summary>核对答案与原文</summary>

**答案 D**　后续目标包含预测时还不知道的信息。

<p lang="en">We also modify the self-attention sub-layer in the decoder stack to prevent positions from attending to <strong>subsequent positions</strong>. This masking, combined with fact that the output embeddings are offset by one position, ensures that the predictions for position i can depend only on the known outputs at positions less than i.</p>

[原文第 3 页](../markdown/12-Transformer.md#p3) · [回看原理](#12-k04) · [返回本题](#12-s462)

</details>

### 5. 怎样区分“甲追乙”和“乙追甲”？　[回看原理](#12-k05)

<a id="12-s165"></a>

**补165　没有循环和卷积时如何提供顺序信息？**

- A. 增加批大小
- B. 共享所有注意力分数
- C. 加入位置编码
- D. 打乱词序

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">To this end, we add &quot;<strong>positional encodings</strong>&quot; to the input embeddings at the bottoms of the encoder and decoder stacks. The positional encodings have the same dimension dmodel as the embeddings, so that the two can be summed.</p>

[原文第 6 页](../markdown/12-Transformer.md#p6) · [回看原理](#12-k05) · [返回本题](#12-s165)

</details>

<a id="12-s166"></a>

**补166　原论文选用哪组位置函数？**

- A. 不同频率的正弦和余弦
- B. 阶跃函数
- C. 指数和对数
- D. 哈希函数

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">In this work, we use <strong>sine and cosine</strong> functions of different frequencies: PE(pos,2i) = sin(pos/100002i/dmodel) PE(pos,2i+1) = cos(pos/100002i/dmodel) where pos is the position and i is the dimension.</p>

[原文第 6 页](../markdown/12-Transformer.md#p6) · [回看原理](#12-k05) · [返回本题](#12-s166)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
