# 15　DianNao：小面积高吞吐机器学习加速器

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/15-DianNao.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/15-DianNao.md)

[DianNao: A Small-Footprint High-Throughput Accelerator for Ubiquitous Machine-Learning](../essays/%E6%96%87%E7%8C%AE15%20ASPLOS_DianNao%20A%20Small-Footprint%20High-Throughput%20Accelerator%20for%20Ubiquitous%20Machine-Learning.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**DianNao 利用神经网络层中的规则运算，将专用计算与数据复用结合。** NFU 执行并行运算，NBin、SB、NBout 分别管理输入神经元、权重和输出。网络大于片上空间时分块处理，重点减少重复搬运。论文还比较了 16 位定点与 32 位浮点表示的精度和硬件代价。

## 第二层　原理讲解

<a id="15-k01"></a>

### 1. 为什么不能只数乘法器？

神经网络中的多个输出会使用相同的输入，同一组卷积权重也能在多个位置重复使用。如果每次运算都去片外读取全部操作数，增加计算单元后可能只会让更多单元等待。论文从常见网络层和处理器执行方式入手，同时考虑存储流量与计算吞吐量，适合用“每搬一次数据能算多少次”理解设计。〔第 1–4 页〕

<a id="15-k02"></a>

### 2. 神经功能单元 NFU 做什么？

以一个输出神经元为例，多个输入分别与相应权重相乘，乘积归并到累加结果，再应用非线性函数。NFU 将这些经常重复出现的计算组织成不同硬件阶段。卷积与分类层的具体访问次序不同，却都能利用类似的运算结构，这使专用硬件可以服务多类网络层。〔第 5–7 页〕

<a id="15-k03"></a>

### 3. 三个片上缓冲区怎样记？

看一个加权求和操作，需要输入向量、权重矩阵和输出结果。输入进入 NBin，连接权重称为 synapse，放入 SB；已经算出的输出进入 NBout。输入和权重的复用方向不同，输出还涉及部分和累积，因此分开组织能针对各类数据安排容量和访问时序。〔第 7–8 页〕

<a id="15-k04"></a>

### 4. 模型放不进片上存储怎么办？

把一层拆成多个小块，一次处理能放入缓冲区的部分。例如先载入一组输入，配合多个输出所需的权重重复使用它；输入维度过大时，先累加一部分，再载入下一批输入接着算。若每个小块都把中间结果写回片外，节省的流量又可能被抵消，因此还需要保留可复用的部分和。〔第 8–9 页〕

**同学补充 · 例解**　分块时激活函数放在哪里？点积分成两块，部分和分别是 3 和 4。对同一个输出神经元，应等加法完成再算 f(7)。提前分别算 f(3)、f(4) 再相加，对一般非线性函数会改变结果。〔第 7 页〕

<a id="15-k05"></a>

### 5. 低精度计算一定更好吗？

较窄的数据通常占用更少的存储和传输资源，运算部件也可更小。但低精度会改变表示范围和舍入误差。论文把定点与浮点的任务误差、乘法器面积及功耗放在一起比较。判断设计是否值得时，应在给定任务和允许的精度损失内权衡，不能从一个数据集得出普遍无损的结论。〔第 7、10–12 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。围绕大规模 CNN 和 DNN 设计小型加速器。区分输入、输出和权重缓冲区，理解分级计算与访存成本。 [原文第 7 页](../markdown/15-DianNao.md#p7) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 从一颗人工神经元讲到专用芯片</summary>

片外分块取数 → 片上复用输入和权重 → 并行乘法与归约 → 完成激活并输出

**神经网络最小的一次运算**　设想通过房间面积和距学校的距离估算一个分数。把两个输入分别乘系数，再加起来，得到一个加权和。系数叫权重，决定每个输入的影响。神经元通常还会加上偏置并套用一个非线性函数。许多神经元并排组成层，前一层的输出成为后一层的输入。层数多了就形成深度神经网络。

**卷积和池化是什么**　可以把灰度图片看成由亮度数字组成的方格。一个小窗口盖住其中几格，窗口每个位置有一个权重，逐项相乘再求和，得到一个输出。窗口挪到旁边继续用同一批权重，这就是理解卷积的起点。池化则把相邻几格汇成一个数，例如取最大值或平均值，通常不需要另一套可学习的连接权重。

**为什么不能只买更多乘法器**　若八个工人同时做乘法，却只能由一个人每秒送来一对输入，多出来的工人只能等。芯片同样要取到输入、权重，还要写出结果。片上指芯片内部，空间有限但取用快；片外存储通常容量大，搬运距离和能耗更高。DianNao 关注怎样让一次取来的数据多干几次活。

**拿四个输入演示复用**　计算两个输出都需要输入 [1,2,3,4]，但两组权重不同。先把输入保存在 NBin，再依次取两组权重到 SB，就不必为第二个输出再从片外搬一份相同输入。若一层太大，分几批取数叫分块。前几批的结果还未算完，称作部分和，需要留到最后一起累加。

**加法树与流水线**　八个数从左到右依次加要经历七次连续依赖。若硬件足够，可以第一轮两两相加得四个数，第二轮得两个，第三轮得一个。总加法次数仍是七次，关键等待却缩短成三级。流水线则让不同批次同时处在乘法、加法或激活阶段。后一批不必等前一批所有阶段都结束才开始。

**定点与近似函数**　把金额统一按分存成整数，便是固定小数位置的直觉。16 位定点用较少位数表示数据，但必须考虑范围和精度。sigmoid 是把输入平滑压到 0 和 1 之间的非线性函数。若直接算指数太贵，可以分很多小段，每段用一条直线逼近。这种近似用少量误差换取硬件实现效率。

</details>

<details>
<summary>概念与易混点 · 神经网络加速器为什么不能只堆乘法器？</summary>

卷积和全连接层需要大量重复的乘加，但一次运算之前必须先取到输入和权重。若每个乘法都访问片外存储，计算单元会等待数据，能耗也会升高。DianNao 让存储组织和运算流水线配合。

**神经元与突触**　一个输出神经元先计算输入和权重的点积，再应用非线性函数。论文把连接权重称为突触，输入和输出称为神经元数据。

**三类缓冲**　NBin 放输入，SB 放突触权重，NBout 放输出。分离缓冲后可以按不同复用规律组织数据搬运。

**分块**　当整层装不进片上存储时，每次只取部分输入和权重，计算一部分输出。保留可复用数据和部分和，减少反复访问片外存储。

**NFU-1 并行乘法**　取一批输入和相应的权重并行相乘。同一输入可供多个输出通道复用，卷积权重也能在不同空间位置复用。

**NFU-2 归约**　用加法树把多个乘积合并，并把不同分块的部分和累积起来。池化可利用最大值单元或加法、移位等功能。

**NFU-3 非线性**　等属于同一输出的加法全部完成，再用分段线性插值近似 sigmoid。池化无需这一阶段，因此各级并非每拍都做相同工作。

**一个点积分两次算**　输入 [1,2,3,4]，权重 [2,1,0,1]。前两项得到 4，后两项也得到 4。先累加成 8，再计算 f(8)。若每块都先激活再相加，一般会得到错误的 2f(4)。

**取舍条件**　16 位定点和专用数据通路节省面积与能量，但要求关注数值范围和算法适配。文中 452 GOP/s 是特定工艺与操作口径下的设计结果。

</details>

<details>
<summary>自测 · 为什么扩大乘法阵列后吞吐可能没有同比增加？</summary>

如果缓冲带宽、片外供数或归约能力跟不上，新增乘法单元就会闲置。

</details>

对照练习　[补199](#15-s199) · [补203](#15-s203) · [补206](#15-s206) · [补207](#15-s207) · [补497](#15-s497) · [补498](#15-s498) · [补499](#15-s499)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="15-q01"></a>

**1. 对于片外访存已经饱和的层，哪项改进最直接针对瓶颈？**

- A. 提高乘法器的峰值频率
- B. 提高输入和权重的片上复用率
- C. 加大每次权重传输的位宽且保持总带宽不变
- D. 只增加乘法器并保持访存不变

<details>
<summary>查看答案与依据 · 15-q01</summary>

### 15-q01　**答案 B**

计算单元只有及时得到数据才能发挥作用。复用能降低相同工作所需的外部流量。

[原文第 1–4 页](../markdown/15-DianNao.md#p1) · [回看原理](#15-k01) · [重答本题](#15-q01)

</details>

<a id="15-q02"></a>

**2. 哪项描述对应 NFU 的主要计算路径？**

- A. 只保存权重并更新地址
- B. 只在输入和输出缓冲区间搬运数据
- C. 只做定点转换与片外访存
- D. 并行乘法、归并累加和非线性处理

<details>
<summary>查看答案与依据 · 15-q02</summary>

### 15-q02　**答案 D**

NFU 是面向神经网络计算的单元，缓冲区负责数据供应，不能把两个角色互换。

[原文第 5–7 页](../markdown/15-DianNao.md#p5) · [回看原理](#15-k02) · [重答本题](#15-q02)

</details>

<a id="15-q03"></a>

**3. 处理卷积层时，要找暂存连接权重的缓冲区，应选哪一个？**

- A. SB
- B. NBout
- C. NBin
- D. 程序计数器

<details>
<summary>查看答案与依据 · 15-q03</summary>

### 15-q03　**答案 A**

S 对应 synapse；另外两个缓冲区分别对应输入和输出神经元。

[原文第 7–8 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k03) · [重答本题](#15-q03)

</details>

<a id="15-q04"></a>

**4. 哪种安排有助于减少中间结果往返片外？**

- A. 将所有输入都处理一次后丢弃权重映射
- B. 禁止分块
- C. 每个乘积都立即写回片外
- D. 让部分和在片上继续累加

<details>
<summary>查看答案与依据 · 15-q04</summary>

### 15-q04　**答案 D**

分块使有限容量可以处理更大的层，保留部分和则避免分块导致额外中间写回。

[原文第 8–9 页](../markdown/15-DianNao.md#p8) · [回看原理](#15-k04) · [重答本题](#15-q04)

</details>

<a id="15-q05"></a>

**5. 如何评价采用 16 位定点的取舍？**

- A. 假定定点运算对任何网络都无损
- B. 只看时钟频率
- C. 同时检查任务误差与硬件开销
- D. 仅比较网络层数

<details>
<summary>查看答案与依据 · 15-q05</summary>

### 15-q05　**答案 C**

位宽变化会同时影响数值和实现成本，需要用任务指标核实可接受程度。

[原文第 7、10–12 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k05) · [重答本题](#15-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么不能只数乘法器？　[回看原理](#15-k01)

<a id="15-s197"></a>

**补197　DianNao 重点加速哪类模型？**

- A. CNN 和 DNN
- B. 决策树和随机森林
- C. 支持向量机
- D. 隐马尔可夫模型

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">In this study, we design an accelerator for <strong>large-scale CNNs</strong> and DNNs, with a special emphasis on the impact of memory on accelerator design, performance and energy.</p>

[原文第 1 页](../markdown/15-DianNao.md#p1) · [回看原理](#15-k01) · [返回本题](#15-s197)

</details>

<a id="15-s198"></a>

**补198　论文特别强调什么因素对性能和能耗的影响？**

- A. 存储与访存
- B. 时钟同步
- C. 网络路由
- D. 文件权限

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">In this study, we design an accelerator for large-scale CNNs and DNNs, with a special emphasis on the <strong>impact of memory</strong> on accelerator design, performance and energy.</p>

[原文第 1 页](../markdown/15-DianNao.md#p1) · [回看原理](#15-k01) · [返回本题](#15-s198)

</details>

<a id="15-s208"></a>

**补208　论文 65 nm 设计的吞吐约多少？**

- A. 9000 GOP/s
- B. 452 GOP/s
- C. 16 GOP/s
- D. 45 GOP/s

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We show that it is possible to design an accelerator with a high throughput, capable of performing <strong>452 GOP/s</strong> (key NN operations such as synaptic weight multiplications and Permission to make digital or hard copies of all or part of this work for personal or classroom use is granted without fee provided that copies are not made</p>

[原文第 1 页](../markdown/15-DianNao.md#p1) · [回看原理](#15-k01) · [返回本题](#15-s208)

</details>

<a id="15-s209"></a>

**补209　论文中 65 nm 的 DianNao 设计面积和功耗约为多少？**

- A. 3.02 平方毫米和 485 毫瓦
- B. 30 平方毫米和 5 瓦
- C. 1 平方毫米和 50 瓦
- D. 300 平方毫米和 200 瓦

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">http://dx.doi.org/10.1145/http://dx.doi.org/10.1145/2541940.2541967 neurons outputs additions) in a small footprint of 3.02 mm2 and <strong>485 mW</strong>; compared to a 128-bit 2GHz SIMD processor, the accelerator is 117.87x faster, and it can reduce the total energy by 21.08x.</p>

[原文第 1 页](../markdown/15-DianNao.md#p1) · [回看原理](#15-k01) · [返回本题](#15-s209)

</details>

<a id="15-s497"></a>

**补497　DianNao 原型主要实现神经网络计算的哪一段？**

- A. 梯度同步
- B. 前向处理
- C. 反向传播
- D. 优化器更新

<details>
<summary>核对答案与原文</summary>

**答案 B**　原文明确把实现范围限定在前向计算。

<p lang="en"><strong>Processing vs. training</strong>. For now, we have implemented the fast processing of inputs (feed-forward) rather than training (backward path) on our accelerator.</p>

[原文第 2 页](../markdown/15-DianNao.md#p2) · [回看原理](#15-k01) · [返回本题](#15-s497)

</details>

<a id="15-s509"></a>

**补509　摘要中 117.87 倍加速所用基准是什么？**

- A. 128 位 2 GHz SIMD 处理器
- B. GP100
- C. TPUv3
- D. A100

<details>
<summary>核对答案与原文</summary>

**答案 A**　比较倍数必须附带论文中的基线，不能推广到其他芯片。

<p lang="en">http://dx.doi.org/10.1145/http://dx.doi.org/10.1145/2541940.2541967 neurons outputs additions) in a small footprint of 3.02 mm2 and 485 mW; compared to a 128-bit 2GHz SIMD processor, the accelerator is <strong>117.87x</strong> faster, and it can reduce the total energy by 21.08x.</p>

[原文第 1 页](../markdown/15-DianNao.md#p1) · [回看原理](#15-k01) · [返回本题](#15-s509)

</details>

### 2. 神经功能单元 NFU 做什么？　[回看原理](#15-k02)

<a id="15-s203"></a>

**补203　多输入加法在硬件上组织成什么？**

- A. 移位队列
- B. 加法树
- C. 哈希链
- D. 串行除法器

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Note that the adders have multiple inputs, they are in fact <strong>adder trees</strong>, see Figure 11; the second stage also contains shifters and max operators for pooling layers.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s203)

</details>

<a id="15-s204"></a>

**补204　NFU 第二级为池化准备了哪些操作单元？**

- A. 译码器和计数器
- B. 排序器和哈希表
- C. 乘法器和除法器
- D. 移位器和最大值单元

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Note that the adders have multiple inputs, they are in fact adder trees, see Figure 11; the second stage also contains <strong>shifters and max</strong> operators for pooling layers.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s204)

</details>

<a id="15-s205"></a>

**补205　池化层的主要作用是什么？**

- A. 聚合相邻输入信息
- B. 增加权重精度
- C. 执行全局分类
- D. 更新训练标签

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">The <strong>role of pooling</strong> layers is to aggregate information among a set of neighbor input data. In the case of images again, it serves to retain only the salient features of an image within a given window and/or to do so at different scales, see Figure 1.</p>

[原文第 3 页](../markdown/15-DianNao.md#p3) · [回看原理](#15-k02) · [返回本题](#15-s205)

</details>

<a id="15-s206"></a>

**补206　分类和卷积计算中 NFU 第三级何时激活？**

- A. 所有加法完成后
- B. 第一项乘法前
- C. 每次取指时
- D. 仅在池化时

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We can pipeline all 2 or 3 operations, but the pipeline must be staggered: the first or first two stages (respectively for pooling, and for classifier and convolutional layers) operate as normal pipeline stages, but the <strong>third stage is only active</strong> after all additions have been performed (for classifier and convolutional layers; for pooling layers, there is no operation in the third stage).</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s206)

</details>

<a id="15-s207"></a>

**补207　NFU-3 如何高效实现 sigmoid？**

- A. 逐次精确求指数
- B. 分段线性插值
- C. 随机近似
- D. 快速傅里叶变换

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">As previously proposed in the literature [23, 38], the sigmoid of NFU-3 (for classifier and convolutional layers) can be efficiently implemented using <strong>piecewise linear interpolation</strong> (f(x) = ai × x + bi, x ∈[xi; xi+1]) with negligible loss of accuracy (16 segments are sufficient) [24], see Figure 9.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s207)

</details>

<a id="15-s498"></a>

**补498　论文设计并行执行的 16 位定点操作数量是多少？**

- A. 496
- B. 65
- C. 16
- D. 1024

<details>
<summary>核对答案与原文</summary>

**答案 A**　这里是并行操作数，不能与每秒吞吐直接混用。

<p lang="en">We present a design at 65nm which can perform <strong>496 16-bit</strong> fixed-point operations in parallel every 1.02ns, i.e., 452 GOP/s, in a 3.02mm2, 485mW footprint (excluding main memory accesses).</p>

[原文第 2 页](../markdown/15-DianNao.md#p2) · [回看原理](#15-k02) · [返回本题](#15-s498)

</details>

<a id="15-s503"></a>

**补503　8 个乘积用平衡二叉加法树求和，最少需要几级加法？**

- A. 7
- B. 4
- C. 3
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 C**　每级把数量减半，8 到 4 到 2 到 1，共三级。

<p lang="en">Note that the adders have multiple inputs, they are in fact <strong>adder trees</strong>, see Figure 11; the second stage also contains shifters and max operators for pooling layers.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s503)

</details>

<a id="15-s504"></a>

**补504　对 [2,8,4,6] 做最大池化，输出多少？**

- A. 20
- B. 5
- C. 2
- D. 8

<details>
<summary>核对答案与原文</summary>

**答案 D**　最大池化只保留局部最大值。

<p lang="en">For pooling layers, there is no multiplication (no synapse), and the pooling operations can be <strong>average or max</strong>. Note that the adders have multiple inputs, they are in fact adder trees, see Figure 11; the second stage also contains shifters and max operators for pooling layers.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s504)

</details>

<a id="15-s505"></a>

**补505　对 [2,8,4,6] 做平均池化，输出多少？**

- A. 5
- B. 8
- C. 4
- D. 20

<details>
<summary>核对答案与原文</summary>

**答案 A**　求和为 20，再除以 4。

<p lang="en">For pooling layers, there is no multiplication (no synapse), and the pooling operations can be <strong>average or max</strong>. Note that the adders have multiple inputs, they are in fact adder trees, see Figure 11; the second stage also contains shifters and max operators for pooling layers.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s505)

</details>

<a id="15-s507"></a>

**补507　执行池化时，NFU 第三级怎样工作？**

- A. 必须做梯度回传
- B. 先计算 sigmoid
- C. 单独读取全部权重
- D. 无需执行操作

<details>
<summary>核对答案与原文</summary>

**答案 D**　池化不需要该非线性激活步骤。

<p lang="en">We can pipeline all 2 or 3 operations, but the pipeline must be staggered: the first or first two stages (respectively for pooling, and for classifier and convolutional layers) operate as normal pipeline stages, but the third stage is only active after all additions have been performed (for classifier and convolutional layers; for pooling layers, there is <strong>no operation in the third stage</strong>).</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s507)

</details>

<a id="15-s508"></a>

**补508　用分段线性式 f(x) ≈ ax + b，当前区间 a＝2、b＝1，输入 0.2 时近似值是多少？**

- A. 1.4
- B. 2.2
- C. 0.4
- D. 1.2

<details>
<summary>核对答案与原文</summary>

**答案 A**　按给定直线 ax＋b 代入，此处只演示插值算法。

<p lang="en">As previously proposed in the literature [23, 38], the sigmoid of NFU-3 (for classifier and convolutional layers) can be efficiently implemented using <strong>piecewise linear interpolation</strong> (f(x) = ai × x + bi, x ∈[xi; xi+1]) with negligible loss of accuracy (16 segments are sufficient) [24], see Figure 9.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k02) · [返回本题](#15-s508)

</details>

### 3. 三个片上缓冲区怎样记？　[回看原理](#15-k03)

<a id="15-s199"></a>

**补199　NBin 的用途是什么？**

- A. 输入缓冲
- B. 中断队列
- C. 输出缓冲
- D. 突触权重缓冲

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">As explained before, we have split storage into three structures: an <strong>input buffer (NBin)</strong>, an output buffer (NBout) and a synapse buffer (SB).</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k03) · [返回本题](#15-s199)

</details>

<a id="15-s200"></a>

**补200　NBout 保存哪类数据？**

- A. 突触权重
- B. 输出数据
- C. 控制指令
- D. 输入地址

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">As explained before, we have split storage into three structures: an input buffer (NBin), an <strong>output buffer (NBout)</strong> and a synapse buffer (SB).</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k03) · [返回本题](#15-s200)

</details>

<a id="15-s201"></a>

**补201　SB 对应什么结构？**

- A. 栈缓冲区
- B. 突触缓冲区
- C. 指令缓存
- D. 输出队列

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">As explained before, we have split storage into three structures: an input buffer (NBin), an output buffer (NBout) and a <strong>synapse buffer (SB)</strong>.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k03) · [返回本题](#15-s201)

</details>

<a id="15-s500"></a>

**补500　同一组输入要提供给多个输出神经元，应该优先复用哪块缓冲？**

- A. 指令队列
- B. SB
- C. NBin
- D. NBout

<details>
<summary>核对答案与原文</summary>

**答案 C**　NBin 暂存输入，复用可减少重复读取。

<p lang="en">As explained before, we have split storage into three structures: an <strong>input buffer (NBin)</strong>, an output buffer (NBout) and a synapse buffer (SB).</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k03) · [返回本题](#15-s500)

</details>

<a id="15-s501"></a>

**补501　计算时不断读取连接系数，最直接使用哪个区域？**

- A. 控制寄存器
- B. NBin
- C. SB
- D. NBout

<details>
<summary>核对答案与原文</summary>

**答案 C**　连接系数就是突触权重。

<p lang="en">As explained before, we have split storage into three structures: an input buffer (NBin), an output buffer (NBout) and a <strong>synapse buffer (SB)</strong>.</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k03) · [返回本题](#15-s501)

</details>

<a id="15-s502"></a>

**补502　一批结果需要等待写回，应该暂存在哪里？**

- A. 译码器
- B. NBout
- C. SB
- D. NBin

<details>
<summary>核对答案与原文</summary>

**答案 B**　输出和输入分离，便于独立安排数据搬运。

<p lang="en">As explained before, we have split storage into three structures: an input buffer (NBin), an <strong>output buffer (NBout)</strong> and a synapse buffer (SB).</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k03) · [返回本题](#15-s502)

</details>

### 4. 模型放不进片上存储怎么办？　[回看原理](#15-k04)

<a id="15-s506"></a>

**补506　点积分两块得到部分和 3 和 4，非线性函数为 f，正确结果是哪项？**

- A. f(1)
- B. f(7)
- C. f(3)＋f(4)
- D. f(12)

<details>
<summary>核对答案与原文</summary>

**答案 B**　非线性函数通常不能拆到加法里面，应完成归约后再激活。

<p lang="en">We can pipeline all 2 or 3 operations, but the pipeline must be staggered: the first or first two stages (respectively for pooling, and for classifier and convolutional layers) operate as normal pipeline stages, but the <strong>third stage is only active</strong> after all additions have been performed (for classifier and convolutional layers; for pooling layers, there is no operation in the third stage).</p>

[原文第 7 页](../markdown/15-DianNao.md#p7) · [回看原理](#15-k04) · [返回本题](#15-s506)

</details>

### 5. 低精度计算一定更好吗？　[回看原理](#15-k05)

<a id="15-s202"></a>

**补202　论文实现的算术精度是什么？**

- A. 16 位定点
- B. 二值
- C. 64 位浮点
- D. 32 位浮点

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We present a design at 65nm which can perform 496 <strong>16-bit fixed-point</strong> operations in parallel every 1.02ns, i.e., 452 GOP/s, in a 3.02mm2, 485mW footprint (excluding main memory accesses).</p>

[原文第 2 页](../markdown/15-DianNao.md#p2) · [回看原理](#15-k05) · [返回本题](#15-s202)

</details>

<a id="15-s499"></a>

**补499　不计额外开销，1024 个 16 位定点权重占多少字节？**

- A. 1024
- B. 2048
- C. 4096
- D. 16384

<details>
<summary>核对答案与原文</summary>

**答案 B**　一个权重两字节，乘以 1024。

<p lang="en">We present a design at 65nm which can perform 496 <strong>16-bit fixed-point</strong> operations in parallel every 1.02ns, i.e., 452 GOP/s, in a 3.02mm2, 485mW footprint (excluding main memory accesses).</p>

[原文第 2 页](../markdown/15-DianNao.md#p2) · [回看原理](#15-k05) · [返回本题](#15-s499)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
