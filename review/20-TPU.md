# 20　训练深度神经网络的领域专用超级计算机

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/20-TPU.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/20-TPU.md)

[A Domain-Specific Supercomputer for Training Deep Neural Networks](../essays/%E6%96%87%E7%8C%AE20%20CACM_A%20Domain-Specific%20Supercomputer%20for%20Training%20Deep%20Neural%20Networks.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**TPU 超级计算机把矩阵计算、数值格式、编译器和互联一起设计。** 脉动阵列复用流动的数据，bfloat16 兼顾较窄的表示和指数范围，累加保留较高精度。XLA 编排运算与数据布局，多芯片借助二维环面互联。比较训练系统要看达到相同质量所需的时间。

## 第二层　原理讲解

<a id="20-k01"></a>

### 1. 从推理芯片到训练系统，多了哪些要求？

推理主要根据给定权重计算输出，训练还需要进行反向传播并更新权重。每一步产生的中间结果、梯度和参数更新都对带宽、容量和数值范围提出要求。只把一个前向运算单元做得很快，还不能说明多芯片训练系统能高效达到目标精度。这也是论文同时介绍处理器、互联和软件的原因。〔第 1–3 页〕

<a id="20-k02"></a>

### 2. 脉动阵列怎样减少重复搬运？

把矩阵乘法想象成规则排列的计算单元。数据从不同方向有节奏地经过相邻单元，在交点完成乘加。一个输入元素可以沿途参与多个结果的计算，减少反复从远处读取。矩阵乘法单元 MXU 处理规整运算，向量处理单元 VPU 则承担其他向量操作。规则的数据流需要布局和调度配合。〔第 2、5、7 页〕

<a id="20-k03"></a>

### 3. 同样是 16 位，为什么重视指数范围？

训练需要同时处理很小和很大的数。bfloat16 使用与 FP32 相同数量的指数位，保留较宽的数量级范围，代价是有效数字位数减少。论文在矩阵输入与内部累加之间作了区分，输入可用较窄格式，内部求和与结果保留 FP32。这种混合精度设计平衡了硬件效率与误差累积。〔第 6–7 页〕

<a id="20-k04"></a>

### 4. 单芯片加速后为什么还要设计互联？

分布在不同设备上的计算在同步时可能需要交换大量中间结果。以 TPUv2 系统为例，论文描述 16 × 16 的二维环面，共 256 颗芯片。行和列都可首尾相连。把整个网络分成两半时，有多少链路能同时跨越切面，会影响全局数据交换可能达到的带宽。〔第 3–4 页，图 1〕

**同学补充 · 例解**　跨切面的带宽怎样算？TPUv2 的 16 × 16 二维环面有 256 颗芯片。按论文的二分切法，跨切面有 32 条链路，各为 496 Gbit/s，合计 15.872 Tbit/s，约 15.9 Tbit/s。〔第 4 页〕

<a id="20-k05"></a>

### 5. 为什么相同硬件只改软件也能变快？

假设算子甲产生一个中间张量，算子乙紧接着消费它。分开执行可能要把中间值写出后再读回。XLA 可在条件允许时融合计算，选择切片、分块和内存布局，减少中间数据流量。不同网络的算子组合不同，因此融合收益也因负载而异。〔第 7–8 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。从推理 TPU 走向训练系统，需同时优化矩阵计算、数值格式和梯度通信。比较 v2 与 v3 的拓扑、算力和散热。 [原文第 7 页](../markdown/20-TPU.md#p7) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 用一次训练迭代理解专用超级计算机</summary>

前向预测 → 反向计算局部梯度 → 跨芯片聚合 → 各节点一致更新参数

**训练为什么比只做预测更麻烦**　模型把图片判为猫，训练数据却告诉它正确类别是狗。先向前计算预测结果，再用损失函数衡量错了多少。反向传播计算各个参数对误差的影响，得到梯度。优化器用梯度更新参数。许多样本会重复这个过程。推理通常只需第一段，而训练还要保存中间值、传回梯度并不断更新模型。

**为什么总在做矩阵乘法**　把一行看成一个样本的多个输入，把一列看成一个输出需要的权重。算出行与列的点积就是某个样本的一项结果。若一批样本共同处理，每一行都要与许多列组合。把这些数排成矩阵后，同一输入和同一权重都能用很多次。专用硬件的机会就在这种规律性中。

**用两行两列理解脉动阵列**　设要算 A 乘 B，某个结果位置需要 A 的一行与 B 的一列。可以让一个小计算单元持续接收对应的数字，乘起来加进自己的累加值，再把可复用的输入传给相邻单元。许多单元按节奏重复这个动作，像按固定拍子传递数据。数据从阵列一端进入、逐步传播，减少每次乘法都去远端取数的需求。

**为什么同样 16 位也不同**　科学计数法 1.234×10⁵ 中，指数控制数量级，有效数字影响细节。浮点数也是类似思想，只是以二进制表示。普通 FP16 把更多位给有效数字，BF16 把更多位给指数。训练时很小的梯度可能因为范围太窄变成零，很大的中间值也可能溢出。论文选择 BF16 输入，并保留更高精度做内部累加。

**多台机器怎样学同一个模型**　数据并行时，各节点从相同权重出发，分别处理不同小批次。若每台只用自己的梯度更新，模型会逐步分开。All-reduce 把同一位置的梯度合起来，再让所有参与者拿到相同结果。等量批次常用汇总后除以节点数求平均。它合并的是对应位置的数，和把所有文件简单拼接起来不同。

**为什么要考虑布线和散热**　二维环面可以从方格纸想起，同行最左与最右相连，同列最上与最下也相连。节点能沿两个方向传输，但远处通信仍可能经过多个邻居。增加芯片会增加计算能力，也会带来同步流量、耗电和热量。若同步要等很久，或散热限制了频率，单看矩阵乘法的峰值就会高估整机收益。

</details>

<details>
<summary>概念与易混点 · 从单芯片推理升级到大规模训练，需要改变什么？</summary>

训练会在每一步反复执行前向计算、反向传播和参数更新。它既要处理大量矩阵运算，也要保留数值很小的更新，还要把各芯片的梯度合并起来。因此芯片、数值格式和网络需要一起设计。

**MXU 与脉动阵列**　矩阵乘法单元将很多乘加单元排成阵列。数据按节拍在相邻单元间传递，使取进来的元素在多次乘法中复用，降低外部供数需求。

**BF16**　共 16 位，含 1 位符号、8 位指数和 7 位显式尾数。指数位与 FP32 相同，动态范围接近 FP32，但表示相邻数值的精细程度有所下降。

**ICI 与二维环面**　芯片间互联连接相邻芯片。二维网格的首尾也连起来形成环面，TPUv2 使用 16×16 的二维环面拓扑。

**安排计算**　TensorFlow 表达计算，XLA 编译器组织执行。矩阵乘法交给 MXU，其他逐元素操作等由对应功能单元完成。

**保护数值**　乘法输入可用 BF16 节省面积与带宽，内部求和使用更高的 FP32 精度，减轻多项相加时的舍入误差。

**同步更新**　不同节点处理不同批次数据，随后执行 All-reduce，让每个参与者都获得汇总结果，以便执行一致的权重更新。

**四个节点同步**　若四个节点某项梯度依次为 1、2、3、4，求和型 All-reduce 结束时各节点都有 10。若训练算法取平均，还需除以 4。单独的 Reduce 通常只有指定根节点拿到汇总值。

**从 v2 到 v3**　v3 增加 MXU 数量并提高时钟和带宽，用液冷支撑更高功率。峰值算力提升约 2.7 倍，但端到端加速还取决于网络、数据供给和计算单元利用率。

</details>

<details>
<summary>自测 · BF16 和 FP16 都占两个字节，为什么训练表现可能不同？</summary>

两者分给指数和尾数的位数不同。BF16 保留更宽的指数范围，FP16 在其可表示范围内有更多尾数位。

</details>

对照练习　[补266](#20-s266) · [补267](#20-s267) · [补268](#20-s268) · [补270](#20-s270) · [补562](#20-s562) · [补563](#20-s563) · [补564](#20-s564)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="20-q01"></a>

**1. 评估两个完整训练系统达到同一学习目标的效率，首先应比较什么？**

- A. 单个乘法器的面积
- B. 达到约定质量所需的训练时间
- C. 单卡峰值 FLOPS
- D. 空载频率

<details>
<summary>查看答案与依据 · 20-q01</summary>

### 20-q01　**答案 B**

同一质量条件下的完成时间能反映计算、通信和训练过程的共同影响。峰值不能直接替代它。

[原文第 1–3 页](../markdown/20-TPU.md#p1) · [回看原理](#20-k01) · [重答本题](#20-q01)

</details>

<a id="20-q02"></a>

**2. 脉动阵列的核心优势来自哪里？**

- A. 每个计算单元都独立读取片外副本
- B. 数据在相邻计算单元间规律流动并复用
- C. 每次乘加前都全局同步
- D. 所有部分和都先写回主存

<details>
<summary>查看答案与依据 · 20-q02</summary>

### 20-q02　**答案 B**

规则复用减少寄存器等位置的反复访问，数据仍要按正确时刻到达。

[原文第 2、5、7 页](../markdown/20-TPU.md#p2) · [回看原理](#20-k02) · [重答本题](#20-q02)

</details>

<a id="20-q03"></a>

**3. 相较普通 FP16，bfloat16 的关键取舍是什么？**

- A. 用较少尾数位换取更宽的指数范围
- B. 取消浮点指数
- C. 使用更多总位数
- D. 永远不出现舍入误差

<details>
<summary>查看答案与依据 · 20-q03</summary>

### 20-q03　**答案 A**

两者都是 16 位，位的分配不同。保留数值范围不等于保留全部精度。

[原文第 6–7 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k03) · [重答本题](#20-q03)

</details>

<a id="20-q04"></a>

**4. 文中的 TPUv2 超级计算机使用哪种芯片互联拓扑？**

- A. 二维环面
- B. 一维环形
- C. 无回绕的二维网格
- D. 三维环面

<details>
<summary>查看答案与依据 · 20-q04</summary>

### 20-q04　**答案 A**

环面允许沿两个维度移动并回绕。16 × 16 描述芯片网络，不能当成单个矩阵单元的尺寸。

[原文第 3–4 页，图 1](../markdown/20-TPU.md#p3) · [回看原理](#20-k04) · [重答本题](#20-q04)

</details>

<a id="20-q05"></a>

**5. XLA 算子融合最可能省掉什么？**

- A. 相邻算子之间不必要的中间结果读写
- B. 全部跨芯片同步
- C. 模型的训练数据
- D. 所有梯度计算

<details>
<summary>查看答案与依据 · 20-q05</summary>

### 20-q05　**答案 A**

融合让生产和消费靠近，不能让应用所需的数学运算和全局依赖自动消失。

[原文第 7–8 页](../markdown/20-TPU.md#p7) · [回看原理](#20-k05) · [重答本题](#20-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 从推理芯片到训练系统，多了哪些要求？　[回看原理](#20-k01)

<a id="20-s262"></a>

**补262　论文区分训练和推理的依据是什么？**

- A. 两者都只更新梯度
- B. 训练只读取权重，推理更新权重
- C. 训练构建模型，推理提供模型服务
- D. 训练只做索引，推理只做排序

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">n domain specific architectures (DSAs) to run them, partially as a result of the deceleration of microprocessor performance improvement due to the slowing of Moore’s Law.17 DNNs have two phases: <strong>training, which constructs</strong> accurate models, and inference, which serves those models.</p>

[原文第 1 页](../markdown/20-TPU.md#p1) · [回看原理](#20-k01) · [返回本题](#20-s262)

</details>

<a id="20-s263"></a>

**补263　TPUv1 的主要目标是什么？**

- A. 图形渲染
- B. 数据归档
- C. 推理
- D. 分布式训练

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">For example, here are features of the <strong>inference TPU</strong> (TPUv1) and the training TPU (TPUv2) share but are uncommon in CPUs: ˲ 1-2 large cores versus 32-64 small cores in server CPUs.</p>

[原文第 1 页](../markdown/20-TPU.md#p1) · [回看原理](#20-k01) · [返回本题](#20-s263)

</details>

<a id="20-s264"></a>

**补264　哪一代是文中介绍的首代训练 TPU？**

- A. TPUv1
- B. TPUv4
- C. TPUv2
- D. TPUv3

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">For example, here are features of the inference TPU (TPUv1) and the <strong>training TPU (TPUv2)</strong> share but are uncommon in CPUs: ˲ 1-2 large cores versus 32-64 small cores in server CPUs.</p>

[原文第 1 页](../markdown/20-TPU.md#p1) · [回看原理](#20-k01) · [返回本题](#20-s264)

</details>

### 2. 脉动阵列怎样减少重复搬运？　[回看原理](#20-k02)

<a id="20-s265"></a>

**补265　TPU 的大规模乘法器以什么结构组织？**

- A. 二叉搜索树
- B. 哈希桶
- C. 脉动阵列
- D. 环形日志

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">128x128- or 256x256-element <strong>systolic arrays</strong> of multipliers per core, versus either a few scalar multipliers or SIMD (one-dimensional, 16-32-element) multipliers per core in CPUs.</p>

[原文第 2 页](../markdown/20-TPU.md#p2) · [回看原理](#20-k02) · [返回本题](#20-s265)

</details>

<a id="20-s266"></a>

**补266　MXU 执行什么计算？**

- A. 网络转发
- B. 矩阵乘法
- C. 字符串匹配
- D. 文件压缩

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Host Queues (over PCIe) HBM Memory (8/16 GiB) Vector Unit (VPU) <strong>Matrix Multiply (MXU)</strong> Matrix Multiply (MXU) TPUv3 only Transpose Permute Unit TensorCore Core Sequencer Interconnect Router (ICI) peer- to-peer among workers, using the all-reduce to ensure workers begin and end each parallel step with consistent copies of weights.</p>

[原文第 4 页](../markdown/20-TPU.md#p4) · [回看原理](#20-k02) · [返回本题](#20-s266)

</details>

<a id="20-s271"></a>

**补271　相对 TPUv2，TPUv3 的 MXU 数量如何变化？**

- A. 保持不变
- B. 增加到两倍
- C. 减半
- D. 增加到八倍

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">TPUv3 has ≈1.35x the clock rate, ICI bandwidth, and memory bandwidth plus <strong>twice the number of MXUs</strong>, so peak performance rises 2.7x. Liquid cools the chip to allow 1.6x more power.</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k02) · [返回本题](#20-s271)

</details>

<a id="20-s272"></a>

**补272　TPUv3 相对 v2 峰值性能提高到多少倍？**

- A. 16 倍
- B. 2.7 倍
- C. 8 倍
- D. 1.35 倍

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">TPUv3 has ≈1.35x the clock rate, ICI bandwidth, and memory bandwidth plus twice the number of MXUs, so <strong>peak performance rises</strong> 2.7x. Liquid cools the chip to allow 1.6x more power.</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k02) · [返回本题](#20-s272)

</details>

<a id="20-s570"></a>

**补570　TPUv3 的时钟速率相对 TPUv2 约是多少倍？**

- A. 2.7
- B. 1.35
- C. 0.5
- D. 4

<details>
<summary>核对答案与原文</summary>

**答案 B**　时钟倍率有别于同时增加矩阵单元后的总算力倍率。

<p lang="en">TPUv3 has ≈<strong>1.35x the clock</strong> rate, ICI bandwidth, and memory bandwidth plus twice the number of MXUs, so peak performance rises 2.7x. Liquid cools the chip to allow 1.6x more power.</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k02) · [返回本题](#20-s570)

</details>

<a id="20-s571"></a>

**补571　忽略其他限制，频率增为 1.35 倍且矩阵单元翻倍，峰值倍率怎样算？**

- A. 2÷1.35
- B. 1.35×2
- C. 1.35÷2
- D. 1.35＋2

<details>
<summary>核对答案与原文</summary>

**答案 B**　并行单元数与单位时间周期数对峰值的影响相乘。

<p lang="en">TPUv3 has ≈1.35x the clock rate, ICI bandwidth, and memory bandwidth plus <strong>twice the number of MXUs</strong>, so peak performance rises 2.7x. Liquid cools the chip to allow 1.6x more power.</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k02) · [返回本题](#20-s571)

</details>

<a id="20-s574"></a>

**补574　若一个脉动阵列有 128 行和 128 列，共有多少个位置？**

- A. 32768
- B. 256
- C. 16384
- D. 128

<details>
<summary>核对答案与原文</summary>

**答案 C**　行数乘列数得到阵列位置总数。

<p lang="en"><strong>128x128- or 256x256</strong>-element systolic arrays of multipliers per core, versus either a few scalar multipliers or SIMD (one-dimensional, 16-32-element) multipliers per core in CPUs.</p>

[原文第 2 页](../markdown/20-TPU.md#p2) · [回看原理](#20-k02) · [返回本题](#20-s574)

</details>

### 3. 同样是 16 位，为什么重视指数范围？　[回看原理](#20-k03)

<a id="20-s270"></a>

**补270　BF16 的指数与显式尾数字段各有多少位？**

- A. 5 和 10
- B. 8 和 7
- C. 7 和 8
- D. 10 和 5

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">sign(1) IEEE fp32 exponent (8) mantissa (23) sign(1) IEEE fp16 exponent (5) mantissa (10) sign(1) <strong>bf16 exponent</strong> (8) mantissa (7) of computations that go outside its narrow range, which the 8-bit exponent of fp32 avoids.</p>

[原文第 7 页](../markdown/20-TPU.md#p7) · [回看原理](#20-k03) · [返回本题](#20-s270)

</details>

<a id="20-s565"></a>

**补565　论文保留哪种格式做内部累加？**

- A. INT8
- B. FP16
- C. BF16
- D. FP32

<details>
<summary>核对答案与原文</summary>

**答案 D**　较高精度的累加可降低多项相加的舍入损失。

<p lang="en">We found that: ˲ Matrix multiplication outputs and <strong>internal sums must remain</strong> in fp32. ˲ The 5-bit exponent of fp16 matrix multiplication inputs leads to failure wires on its perimeter for the inputs, outputs, and control.</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k03) · [返回本题](#20-s565)

</details>

<a id="20-s566"></a>

**补566　BF16 与 FP32 哪个字段宽度相同并影响动态范围？**

- A. 总长度
- B. 指数
- C. 显式尾数
- D. 存储字节数

<details>
<summary>核对答案与原文</summary>

**答案 B**　二者都用 8 位指数，BF16 减少了尾数位。

<p lang="en">The resulting brain floating format (bf16) in Figure 5 keeps <strong>the same 8-bit exponent</strong> as fp32. Given the same exponent size, there is no danger in losing the small update values due to FP underflow of a smaller exponent, so all programs in this article used bf16 on TPUs without much difficulty.</p>

[原文第 7 页](../markdown/20-TPU.md#p7) · [回看原理](#20-k03) · [返回本题](#20-s566)

</details>

<a id="20-s567"></a>

**补567　IEEE FP16 比 BF16 多几位显式尾数？**

- A. 8
- B. 3
- C. 7
- D. 5

<details>
<summary>核对答案与原文</summary>

**答案 B**　FP16 有 10 位，BF16 有 7 位，差 3 位。

<p lang="en">sign(1) IEEE fp32 exponent (8) mantissa (23) sign(1) IEEE <strong>fp16 exponent (5)</strong> mantissa (10) sign(1) bf16 exponent (8) mantissa (7) of computations that go outside its narrow range, which the 8-bit exponent of fp32 avoids.</p>

[原文第 7 页](../markdown/20-TPU.md#p7) · [回看原理](#20-k03) · [返回本题](#20-s567)

</details>

<a id="20-s568"></a>

**补568　包含 1 位符号、8 位指数和 7 位尾数的数占多少字节？**

- A. 2
- B. 8
- C. 4
- D. 1

<details>
<summary>核对答案与原文</summary>

**答案 A**　共 16 位，等于两字节。

<p lang="en">sign(1) IEEE fp32 exponent (8) mantissa (23) sign(1) IEEE fp16 exponent (5) mantissa (10) sign(1) <strong>bf16 exponent</strong> (8) mantissa (7) of computations that go outside its narrow range, which the 8-bit exponent of fp32 avoids.</p>

[原文第 7 页](../markdown/20-TPU.md#p7) · [回看原理](#20-k03) · [返回本题](#20-s568)

</details>

### 4. 单芯片加速后为什么还要设计互联？　[回看原理](#20-k04)

<a id="20-s267"></a>

**补267　TPUv2 超级计算机采用什么拓扑？**

- A. 星形网络
- B. 16×16 二维环面
- C. 三级树
- D. 单向链

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">TPUv2 uses a <strong>16x16 2D torus</strong>. TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 TPUv2 Table 1.</p>

[原文第 3 页](../markdown/20-TPU.md#p3) · [回看原理](#20-k04) · [返回本题](#20-s267)

</details>

<a id="20-s268"></a>

**补268　训练中来自各节点的权重更新主要使用什么通信？**

- A. 点对点随机读
- B. 单向广播
- C. 仅主机轮询
- D. All-reduce

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">For training, most traffic is an <strong>all-reduce over weight</strong> updates from all nodes of the machine.</p>

[原文第 3 页](../markdown/20-TPU.md#p3) · [回看原理](#20-k04) · [返回本题](#20-s268)

</details>

<a id="20-s273"></a>

**补273　TPUv3 如何应对更高的功率？**

- A. 取消互联
- B. 禁用矩阵单元
- C. 液冷
- D. 仅自然风冷

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en"><strong>Liquid cools</strong> the chip to allow 1.6x more power. We also expanded the TPUv3 supercomputer to 1024 chips (see Figure 4).</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k04) · [返回本题](#20-s273)

</details>

<a id="20-s274"></a>

**补274　论文中的 TPUv3 超级计算机扩展到多少芯片？**

- A. 1024
- B. 256
- C. 128
- D. 4096

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We also expanded the TPUv3 supercomputer to <strong>1024 chips</strong> (see Figure 4). Table 3 lists key features of the three TPU generations along with a contemporary GPU (NVIDIA Volta) that we’ll compare to below.</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k04) · [返回本题](#20-s274)

</details>

<a id="20-s562"></a>

**补562　TPUv2 的 16×16 拓扑一共包含多少芯片？**

- A. 32
- B. 512
- C. 16
- D. 256

<details>
<summary>核对答案与原文</summary>

**答案 D**　两个方向各 16，乘积为 256。

<p lang="en">The TPUv2 supercomputer uses a 16x16 2D torus (<strong>256 chips</strong>), which is 32 links x 496Gbits/s = 15.9Terabits/s of bisection bandwidth. As a comparison, a separate Infiniband switch (used in CPU clusters) that connected 64 hosts (each with, say, four DSA chips) has 64 ports using “only” 100Gbit/s links and a bisection bandwidth of at most 6.4Terabits/s.</p>

[原文第 4 页](../markdown/20-TPU.md#p4) · [回看原理](#20-k04) · [返回本题](#20-s562)

</details>

<a id="20-s563"></a>

**补563　二分切面穿过 32 条 496 Gbit/s 链路，总计约多少？**

- A. 15.9 Tbit/s
- B. 1.59 Tbit/s
- C. 496 Tbit/s
- D. 32 Tbit/s

<details>
<summary>核对答案与原文</summary>

**答案 A**　32×496＝15872 Gbit/s，换算后约 15.9 Tbit/s。

<p lang="en">The TPUv2 supercomputer uses a 16x16 2D torus (256 chips), which is <strong>32 links x 496</strong>Gbits/s = 15.9Terabits/s of bisection bandwidth. As a comparison, a separate Infiniband switch (used in CPU clusters) that connected 64 hosts (each with, say, four DSA chips) has 64 ports using “only” 100Gbit/s links and a bisection bandwidth of at most 6.4Terabits/s.</p>

[原文第 4 页](../markdown/20-TPU.md#p4) · [回看原理](#20-k04) · [返回本题](#20-s563)

</details>

<a id="20-s564"></a>

**补564　四个节点各贡献 1、2、3、4，求和型 All-reduce 后每个节点得到多少？**

- A. 2.5
- B. 只有根节点得到 10
- C. 10
- D. 只保留本地值

<details>
<summary>核对答案与原文</summary>

**答案 C**　All 表示参与者都得到汇总值，求平均还要除以节点数。

<p lang="en">For training, most traffic is an <strong>all-reduce over weight</strong> updates from all nodes of the machine.</p>

[原文第 3 页](../markdown/20-TPU.md#p3) · [回看原理](#20-k04) · [返回本题](#20-s564)

</details>

<a id="20-s572"></a>

**补572　论文将液冷与哪种能力提升联系在一起？**

- A. 允许更高芯片功率
- B. 消除全部通信
- C. 自动增加浮点精度
- D. 缩小模型词表

<details>
<summary>核对答案与原文</summary>

**答案 A**　液冷改善散热条件，让芯片能在更高功率下运行。

<p lang="en">Liquid cools the chip to allow <strong>1.6x more power</strong>. We also expanded the TPUv3 supercomputer to 1024 chips (see Figure 4).</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k04) · [返回本题](#20-s572)

</details>

<a id="20-s573"></a>

**补573　以 256 颗芯片为参照，论文 v3 超级计算机的芯片数是其几倍？**

- A. 2
- B. 4
- C. 8
- D. 16

<details>
<summary>核对答案与原文</summary>

**答案 B**　1024 除以 256 得 4，芯片数倍率不同于单芯片算力倍率。

<p lang="en">We also expanded the TPUv3 supercomputer to <strong>1024 chips</strong> (see Figure 4). Table 3 lists key features of the three TPU generations along with a contemporary GPU (NVIDIA Volta) that we’ll compare to below.</p>

[原文第 6 页](../markdown/20-TPU.md#p6) · [回看原理](#20-k04) · [返回本题](#20-s573)

</details>

### 5. 为什么相同硬件只改软件也能变快？　[回看原理](#20-k05)

<a id="20-s269"></a>

**补269　与 TensorFlow 配套的编译器是什么？**

- A. JVM
- B. NVRTC
- C. GCC
- D. XLA

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">After explaining the TPUv2 architecture, we describe the domain specific language (TensorFlow) and <strong>compiler (XLA)</strong> for TPUv2 and compare the architecture and technology choices for the TPUv2 versus a GPU, the most popular computer for DNN training.</p>

[原文第 3 页](../markdown/20-TPU.md#p3) · [回看原理](#20-k05) · [返回本题](#20-s269)

</details>

<a id="20-s569"></a>

**补569　论文中与 XLA 配合表达机器学习计算的框架是什么？**

- A. Spark
- B. MPI
- C. TensorFlow
- D. OpenGL

<details>
<summary>核对答案与原文</summary>

**答案 C**　TensorFlow 表达计算，XLA 负责编译。

<p lang="en">After explaining the TPUv2 architecture, we describe the <strong>domain specific language (TensorFlow)</strong> and compiler (XLA) for TPUv2 and compare the architecture and technology choices for the TPUv2 versus a GPU, the most popular computer for DNN training.</p>

[原文第 3 页](../markdown/20-TPU.md#p3) · [回看原理](#20-k05) · [返回本题](#20-s569)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
