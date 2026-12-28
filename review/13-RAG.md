# 13　RAG：面向知识密集型任务的检索增强生成

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/13-RAG.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/13-RAG.md)

[Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](../essays/%E6%96%87%E7%8C%AE13%20NeurIPS_Retrieval-Augmented%20Generation%20for%20Knowledge-Intensive%20NLP%20Tasks.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**RAG 把生成模型参数中的知识和外部文档索引结合。** DPR 找相关段落，BART 根据问题和候选段落生成回答。RAG-Sequence 对整条输出按文档汇总概率，RAG-Token 则在每一步分别汇总。替换索引可以更新外部证据，但检索到相关段落并不保证回答准确。

## 第二层　原理讲解

<a id="13-k01"></a>

### 1. 为什么需要两种记忆？

假设问某一届赛事的冠军。模型可能凭训练时学到的内容直接回答，也可能需要查当届资料。生成器权重中保存的是参数化记忆；独立的文档集合及其向量索引提供非参数化记忆。后者给出可查看的候选证据，也提供了独立更新知识的入口。若根本没有收录有关文档，检索这一步仍可能失败。〔第 1–2 页〕

<a id="13-k02"></a>

### 2. 从问题到候选段落，谁做了什么？

DPR 分别编码问题与文档，向量的内积反映匹配程度。系统在大量文档向量中寻找得分靠前的候选，再把问题和候选文本交给 BART。检索器的结果是“可能有用的资料”，生成器的结果才是输出序列，因此回答可以用新的句子组织信息，不限于截取一段原文。〔第 2–3 页〕

<a id="13-k03"></a>

### 3. Sequence 与 Token 到底差在哪一层？

设有两篇候选文档，一篇给出人名，另一篇说明年份。Sequence 版本分别在每篇候选条件下计算整段回答的概率，再按检索得分加权求和。Token 版本则在每个输出位置先对各候选的贡献加权求和，再组合成整句的概率。关键差异是求和发生在整句还是单个词元，不能简单理解为每步都要重新搜索全库。〔第 3–4 页〕

**同学补充 · 例解**　用两个词元检验求和顺序。两篇文档各占一半权重，对两个目标词元给出的条件概率分别为 [0.9, 0.1] 和 [0.1, 0.9]。Sequence 先连乘再加权，得 0.09。Token 在两个位置各得到 0.5，连乘得 0.25。〔第 2–4 页〕

<a id="13-k04"></a>

### 4. 训练必须标出每道题的正确文档吗？

训练数据可以只有输入和目标输出。模型利用不同候选文档对目标输出的贡献，联合优化问题编码器与生成器。论文固定文档编码器和索引，避免每次更新都为海量文档重新计算向量。因此联合训练与所有组件都更新并不同义。〔第 3–4 页〕

<a id="13-k05"></a>

### 5. 找到证据后为什么还可能答错？

检索和生成可以分开检查。先看候选里有没有支持答案的段落，再看生成器是否采用了正确段落和限定条件。索引换成新版本，第一步能接触到的事实可能随之改变；若遗漏关键证据，或者模型错误组合了几篇文档的内容，系统仍可能输出不准确的答案。〔第 7–9 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。检索器从外部索引找到相关段落，生成器结合输入和段落生成输出。重点比较按序列和按 token 边缘化的区别。 [原文第 3 页](../markdown/13-RAG.md#p3) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 把生成模型放进一场开卷考试</summary>

预先给段落建索引 → 给问题编码并检索 → 分别参考候选生成 → 按证据权重综合答案

**为什么参数里有知识仍会答错**　生成模型通过训练学会“这段话后面容易接什么”。它并没有天然保存一张可逐条查找并自动更新的事实表。若人物职位发生变化，模型可能仍流畅地给出旧答案。RAG 给模型配一份随时可查的资料库，让它回答前先找材料。文章把写在模型权重中的记忆称为参数化记忆，把外部存储的材料称为非参数化记忆。

**先把图书馆建好**　将维基百科文章切成约一百个词一段，用文档编码器把每段变成固定长度的一排数字。编码器是一个读文本、输出数字特征的模型。把所有段落和对应向量存起来，再建一个方便快速查找的结构，叫索引。这是预先准备的工作，一般不用每次提问都把整座图书馆重读一遍。

**查询时会发生什么**　输入“写《神曲》的人是谁”，问题编码器生成另一个向量。用它和文档向量做内积，分数越高，系统认为材料越相关。top-K 是取分数靠前的 K 段。DPR 负责把问题和文档放到可以比较的表示空间里，FAISS 帮忙快速找近邻，BART 负责看问题与材料后组织回答。三个名字对应不同工作。

**候选为什么叫隐变量**　训练时也许只给了问题和标准答案，没有标明必须引用哪一段。哪份文档最有帮助就成了未知因素，论文用 z 表示它。模型可以先保留几种可能，再把每种可能的贡献按权重相加。这个计算叫边缘化。检索器给的是材料的相关程度，生成器给的是参考这段材料后输出某个答案的可能性，两者作用不同。

**两种算法差在先乘还是先加**　写一个两词答案。按序列的方法先固定文档甲，将两个位置的条件概率相乘得到整句概率；文档乙也这样算，最后再把两份结果按检索权重相加。按词元的方法则先在第一个位置综合甲乙的预测，再在第二个位置综合甲乙的预测，最后把两个位置的结果连乘。后者允许不同位置更多地依赖不同材料。

**遇到错误怎样定位**　第一步看候选里有没有正确证据；没有时要查资料库是否过旧、切段是否破坏上下文、问题与文档是否匹配。第二步看材料虽然存在，生成器有没有忽略它或张冠李戴。第三步检查材料本身是否可信。更新索引能换掉外部知识，不能自动消除所有生成错误。论文用不同年份的维基快照检验这一点。

</details>

<details>
<summary>概念与易混点 · 模型记不住或记错事实时，怎样引入外部知识？</summary>

只依靠生成模型参数，更新一条事实往往很麻烦。RAG 让模型先找相关段落，再结合问题生成答案。论文真正值得掌握的是怎样把多份候选证据的不确定性传给生成器。

**参数化记忆**　预训练生成模型 BART 的参数保存语言模式和一部分知识。它根据输入、候选文档以及之前生成的词，预测下一个 token。

**非参数化记忆**　维基百科被切成互不重叠的百词段落，经文档编码器转为稠密向量，构成可替换的外部索引。

**隐变量 z**　系统事先不一定知道哪个段落支持答案。检索器给候选段落分配权重，生成器分别预测，最后对不同证据下的结果加权求和。

**检索候选**　DPR 把问题编码成向量，通过最大内积搜索选出 top-K 文档。论文微调查询编码器和 BART，固定文档编码器与索引，避免每次更新都重建索引。

**RAG-Sequence**　对每个候选文档分别计算整串答案的概率，再按检索权重求和。每条概率路径假设一份文档负责整段输出。

**RAG-Token**　每生成一个位置就对候选文档下的预测做加权求和，再把各位置概率连乘。不同位置可依赖不同证据，原论文不要求每个 token 都重新搜索整个索引。

**看求和放在哪里**　假设两文档权重各一半，对连续两个目标词的条件概率分别是 [0.9,0.1] 和 [0.1,0.9]。按序列算得 0.5×0.09＋0.5×0.09＝0.09。按词算得 0.5×0.5＝0.25，因为两个位置能分别利用各自较强的证据。

**检索不保证正确**　可能没有召回关键段落，也可能生成器没有忠实使用它。排查错误时先检查候选证据，再看生成答案是否符合证据。

</details>

<details>
<summary>自测 · RAG-Sequence 是否只检索一篇文章？</summary>

它同样可以取回多篇候选。区别在于每个候选对整条输出序列计算一次联合概率，然后再合并。

</details>

对照练习　[补171](#13-s171) · [补174](#13-s174) · [补176](#13-s176) · [补177](#13-s177) · [补469](#13-s469) · [补470](#13-s470) · [补471](#13-s471)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="13-q01"></a>

**1. 论文中非参数化记忆的典型载体是什么？**

- A. 外部段落及其稠密向量索引
- B. 优化器的学习率
- C. 生成器注意力层权重
- D. 解码时的临时缓存

<details>
<summary>查看答案与依据 · 13-q01</summary>

### 13-q01　**答案 A**

非参数化指可单独访问的知识存储。生成器权重对应另一种记忆，临时缓存则服务于当前计算。

[原文第 1–2 页](../markdown/13-RAG.md#p1) · [回看原理](#13-k01) · [重答本题](#13-q01)

</details>

<a id="13-q02"></a>

**2. 哪组搭配对应论文的原始系统？**

- A. 只用词频统计检索且不生成
- B. BART 负责建立所有物理索引，DPR 逐词解码
- C. 只用生成器并移除全部文档
- D. DPR 检索，BART 生成

<details>
<summary>查看答案与依据 · 13-q02</summary>

### 13-q02　**答案 D**

DPR 提供候选，BART 结合输入生成文本。角色对调就无法解释两者在模型中的接口。

[原文第 2–3 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k02) · [重答本题](#13-q02)

</details>

<a id="13-q03"></a>

**3. 哪种变体允许不同输出位置依赖不同候选文档？**

- A. 只取首篇文档的生成器
- B. RAG-Token
- C. 不带检索的语言模型
- D. RAG-Sequence 的整句单文档假设

<details>
<summary>查看答案与依据 · 13-q03</summary>

### 13-q03　**答案 B**

逐位置对候选边缘化使不同词元可侧重不同证据。整句版本则先按同一文档计算全句概率。

[原文第 3–4 页](../markdown/13-RAG.md#p3) · [回看原理](#13-k03) · [重答本题](#13-q03)

</details>

<a id="13-q04"></a>

**4. 为避免频繁重建索引，论文训练中固定了什么？**

- A. 文档编码器及索引
- B. 所有模型参数
- C. 问题编码器及生成器
- D. 每条输入的最终答案概率

<details>
<summary>查看答案与依据 · 13-q04</summary>

### 13-q04　**答案 A**

固定文档侧仍允许问题侧学习更好的匹配。联合训练不代表整个索引随梯度一起重建。

[原文第 3–4 页](../markdown/13-RAG.md#p3) · [回看原理](#13-k04) · [重答本题](#13-q04)

</details>

<a id="13-q05"></a>

**5. 改变外部知识而保留生成器参数，最直接的做法是什么？**

- A. 只清空当前请求的 KV Cache
- B. 替换或更新文档索引
- C. 仅增加生成长度
- D. 只调整束搜索的宽度

<details>
<summary>查看答案与依据 · 13-q05</summary>

### 13-q05　**答案 B**

外部知识可以独立维护。KV Cache 只是计算状态，清空它不会改变检索语料。

[原文第 7–9 页](../markdown/13-RAG.md#p7) · [回看原理](#13-k05) · [重答本题](#13-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 为什么需要两种记忆？　[回看原理](#13-k01)

<a id="13-s169"></a>

**补169　RAG 结合了哪两种记忆？**

- A. 行存与列存
- B. 参数化与非参数化
- C. 短期寄存器与指令缓存
- D. 训练梯度与动量

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We explore a general-purpose fine-tuning recipe for retrieval-augmented generation (RAG) — models which combine pre-trained <strong>parametric and non-parametric</strong> memory for language generation.</p>

[原文第 1 页](../markdown/13-RAG.md#p1) · [回看原理](#13-k01) · [返回本题](#13-s169)

</details>

<a id="13-s170"></a>

**补170　论文的参数化记忆是什么？**

- A. 文档向量索引
- B. 倒排表
- C. 预训练序列到序列模型
- D. 知识图谱

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We introduce RAG models where the <strong>parametric memory is a pre-trained</strong> seq2seq model and the non-parametric memory is a dense vector index of Wikipedia, accessed with a pre-trained neural retriever.</p>

[原文第 1 页](../markdown/13-RAG.md#p1) · [回看原理](#13-k01) · [返回本题](#13-s170)

</details>

<a id="13-s171"></a>

**补171　非参数化记忆是什么？**

- A. 位置向量
- B. 维基百科稠密向量索引
- C. 生成器权重
- D. 查询编码器权重

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We introduce RAG models where the parametric memory is a pre-trained seq2seq model and the non-parametric memory is a <strong>dense vector index</strong> of Wikipedia, accessed with a pre-trained neural retriever.</p>

[原文第 1 页](../markdown/13-RAG.md#p1) · [回看原理](#13-k01) · [返回本题](#13-s171)

</details>

<a id="13-s173"></a>

**补173　论文的生成器基于哪个模型？**

- A. Word2Vec
- B. BERT 分类头
- C. BART
- D. ResNet

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">The retriever (Dense Passage Retriever [26], henceforth DPR) provides latent documents conditioned on the input, and the <strong>seq2seq model (BART</strong> [32]) then conditions on these latent documents together with the input to generate the output.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k01) · [返回本题](#13-s173)

</details>

<a id="13-s471"></a>

**补471　外部事实变化后，论文演示哪种无需重训全部参数的更新方法？**

- A. 替换文档索引
- B. 增大解码温度
- C. 删除查询向量
- D. 改变输出长度

<details>
<summary>核对答案与原文</summary>

**答案 A**　知识的一部分保存在外部文档中，因此能通过换索引更新。

<p lang="en"><strong>Index hot-swapping</strong> An advantage of non-parametric memory models like RAG is that knowledge can be easily updated at test time. Parametric-only models like T5 or BART need further training to update their behavior as the world changes.</p>

[原文第 7 页](../markdown/13-RAG.md#p7) · [回看原理](#13-k01) · [返回本题](#13-s471)

</details>

<a id="13-s472"></a>

**补472　热替换实验比较 2018 年索引与哪一年的旧索引？**

- A. 2015
- B. 2016
- C. 2019
- D. 2017

<details>
<summary>核对答案与原文</summary>

**答案 B**　论文借不同时期的知识库考察答案能否随事实变化。

<p lang="en">To demonstrate, we build an index using the DrQA [5] Wikipedia dump from <strong>December 2016 and compare</strong> outputs from RAG using this index to the newer index from our main results (December 2018).</p>

[原文第 7 页](../markdown/13-RAG.md#p7) · [回看原理](#13-k01) · [返回本题](#13-s472)

</details>

### 2. 从问题到候选段落，谁做了什么？　[回看原理](#13-k02)

<a id="13-s172"></a>

**补172　RAG 使用哪种检索器？**

- A. 朴素贝叶斯
- B. PageRank
- C. K-means
- D. DPR

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">The retriever (<strong>Dense Passage Retriever</strong> [26], henceforth DPR) provides latent documents conditioned on the input, and the seq2seq model (BART [32]) then conditions on these latent documents together with the input to generate the output.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k02) · [返回本题](#13-s172)

</details>

<a id="13-s174"></a>

**补174　选择 top-K 文档用什么搜索？**

- A. 精确字符串搜索
- B. 最大内积搜索
- C. 编辑距离排序
- D. 最短路径搜索

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">For query x, we use <strong>Maximum Inner Product</strong> Search (MIPS) to find the top-K documents zi. For final prediction y, we treat z as a latent variable and marginalize over seq2seq predictions given different documents.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k02) · [返回本题](#13-s174)

</details>

<a id="13-s178"></a>

**补178　维基百科语料如何切分？**

- A. 固定十句重叠块
- B. 每篇文章一个块
- C. 按单个字符
- D. 互不重叠的百词块

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Each Wikipedia article is split into <strong>disjoint 100-word</strong> chunks, to make a total of 21M documents. We use the document encoder to compute an embedding for each document, and build a single MIPS index using FAISS [23] with a Hierarchical Navigable Small World approximation for fast retrieval [37].</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k02) · [返回本题](#13-s178)

</details>

<a id="13-s179"></a>

**补179　切分后文档数约多少？**

- A. 2.1 亿
- B. 210 万
- C. 21 万
- D. 2100 万

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Each Wikipedia article is split into disjoint 100-word chunks, to make a total of <strong>21M documents</strong>. We use the document encoder to compute an embedding for each document, and build a single MIPS index using FAISS [23] with a Hierarchical Navigable Small World approximation for fast retrieval [37].</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k02) · [返回本题](#13-s179)

</details>

<a id="13-s180"></a>

**补180　论文使用哪个时间的维基百科快照？**

- A. 2022 年 12 月
- B. 2016 年 1 月
- C. 2018 年 12 月
- D. 2020 年 6 月

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">[26], we use the <strong>December 2018</strong> dump. Each Wikipedia article is split into disjoint 100-word chunks, to make a total of 21M documents.</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k02) · [返回本题](#13-s180)

</details>

<a id="13-s469"></a>

**补469　论文用什么工具构建向量检索索引？**

- A. FAISS
- B. Spark
- C. Chubby
- D. HDFS

<details>
<summary>核对答案与原文</summary>

**答案 A**　FAISS 用于向量相似性检索，不负责语言生成。

<p lang="en">We use the document encoder to compute an embedding for each document, and build a single MIPS index using <strong>FAISS</strong> [23] with a Hierarchical Navigable Small World approximation for fast retrieval [37].</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k02) · [返回本题](#13-s469)

</details>

<a id="13-s470"></a>

**补470　文中加快向量检索所采用的近似结构是什么？**

- A. 分层可导航小世界图
- B. 循环队列
- C. 事务日志
- D. 倒排词频表

<details>
<summary>核对答案与原文</summary>

**答案 A**　图结构帮助快速找到近似高相似度的向量。

<p lang="en">We use the document encoder to compute an embedding for each document, and build a single MIPS index using FAISS [23] with a <strong>Hierarchical Navigable Small World</strong> approximation for fast retrieval [37].</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k02) · [返回本题](#13-s470)

</details>

<a id="13-s475"></a>

**补475　查询向量为 [1,2]，下列文档向量哪个内积最高？**

- A. [1,2]
- B. [4,0]
- C. [0,3]
- D. [2,3]

<details>
<summary>核对答案与原文</summary>

**答案 D**　按 A 至 D 的顺序，内积为 5、4、6、8。最大值来自 [2,3]，因为 1×2＋2×3＝8。

<p lang="en">For query x, we use <strong>Maximum Inner Product</strong> Search (MIPS) to find the top-K documents zi. For final prediction y, we treat z as a latent variable and marginalize over seq2seq predictions given different documents.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k02) · [返回本题](#13-s475)

</details>

<a id="13-s479"></a>

**补479　一篇正好有 900 个词的文章按论文方式切分，可得多少块？**

- A. 100
- B. 90
- C. 900
- D. 9

<details>
<summary>核对答案与原文</summary>

**答案 D**　每 100 个词独立成段，不重叠。

<p lang="en">Each Wikipedia article is split into <strong>disjoint 100-word</strong> chunks, to make a total of 21M documents. We use the document encoder to compute an embedding for each document, and build a single MIPS index using FAISS [23] with a Hierarchical Navigable Small World approximation for fast retrieval [37].</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k02) · [返回本题](#13-s479)

</details>

### 3. Sequence 与 Token 到底差在哪一层？　[回看原理](#13-k03)

<a id="13-s176"></a>

**补176　RAG-Sequence 对一条候选序列采用什么文档假设？**

- A. 每层只能用不同文档
- B. 同一文档解释全部 token
- C. 只检索最后一个词
- D. 完全忽略文档

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">We marginalize the latent documents with a top-K approximation, either on a per-output basis (assuming the <strong>same document is responsible</strong> for all tokens) or a per-token basis (where different documents are responsible for different tokens).</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k03) · [返回本题](#13-s176)

</details>

<a id="13-s177"></a>

**补177　RAG-Token 的特点是什么？**

- A. 每条文档只生成一个词
- B. 禁止对文档边缘化
- C. 不同 token 可依据不同段落
- D. 全部输出强制共享一篇文档

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We compare two RAG formulations, one which conditions on the same retrieved passages across the whole generated sequence, and another which can use <strong>different passages per token</strong>.</p>

[原文第 1 页](../markdown/13-RAG.md#p1) · [回看原理](#13-k03) · [返回本题](#13-s177)

</details>

<a id="13-s476"></a>

**补476　两份文档权重 0.6、0.4，对同一答案的概率是 0.5、0.25，边缘化后是多少？**

- A. 0.3
- B. 0.125
- C. 0.75
- D. 0.4

<details>
<summary>核对答案与原文</summary>

**答案 D**　0.6×0.5＋0.4×0.25＝0.4。

<p lang="en">For final prediction y, we treat z as a <strong>latent variable</strong> and marginalize over seq2seq predictions given different documents. but have only explored open-domain extractive question answering.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k03) · [返回本题](#13-s476)

</details>

<a id="13-s477"></a>

**补477　同一句中两个位置需要依靠不同证据，哪种方式更直接？**

- A. 强制固定单文档
- B. 逐词元边缘化
- C. 移除检索器
- D. 只用第一段

<details>
<summary>核对答案与原文</summary>

**答案 B**　每个输出位置可以从不同文档获得更大贡献。

<p lang="en">Concretely, the top K documents are retrieved using the retriever, and the generator produces the output sequence probability for each document, which are then marginalized, pRAG-Sequence(y|x) ≈ X z∈top-k(p(·|x)) pη(z|x)pθ(y|x, z) = X z∈top-k(p(·|x)) pη(z|x) N Y i pθ(yi|x, z, y1:i-1) <strong>RAG-Token Model In</strong> the RAG-Token model we can draw a different latent document for each target token and marginalize accordingly.</p>

[原文第 3 页](../markdown/13-RAG.md#p3) · [回看原理](#13-k03) · [返回本题](#13-s477)

</details>

<a id="13-s478"></a>

**补478　按序列边缘化时，针对同一文档的多个条件词概率先做什么？**

- A. 对词数取余
- B. 按文档长度排序
- C. 连乘为序列概率
- D. 取最大词概率

<details>
<summary>核对答案与原文</summary>

**答案 C**　先得到整条序列在该文档下的概率，再按检索权重求和。

<p lang="en">We marginalize the latent documents with a top-K approximation, either on a per-output basis (assuming the <strong>same document is responsible</strong> for all tokens) or a per-token basis (where different documents are responsible for different tokens).</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k03) · [返回本题](#13-s478)

</details>

### 4. 训练必须标出每道题的正确文档吗？　[回看原理](#13-k04)

<a id="13-s175"></a>

**补175　预测时将检索文档 z 当作什么？**

- A. 需要边缘化的隐变量
- B. 训练步数
- C. 固定输出标签
- D. 损失函数系数

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">For final prediction y, we treat z as a <strong>latent variable</strong> and marginalize over seq2seq predictions given different documents. but have only explored open-domain extractive question answering.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k04) · [返回本题](#13-s175)

</details>

<a id="13-s181"></a>

**补181　微调中保持什么不变？**

- A. 查询编码器和生成器
- B. 只有查询编码器
- C. 文档编码器和索引
- D. 全部模型权重

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">We do not find this step necessary for strong performance, and keep the <strong>document encoder (and index) fixed</strong>, only fine-tuning the query encoder BERTq and the BART generator.</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k04) · [返回本题](#13-s181)

</details>

<a id="13-s182"></a>

**补182　微调实际更新哪些模块？**

- A. 查询编码器和 BART
- B. 仅文档编码器
- C. 仅文档索引
- D. 文档编码器和查询编码器

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">We do not find this step necessary for strong performance, and keep the document encoder (and index) fixed, <strong>only fine-tuning</strong> the query encoder BERTq and the BART generator.</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k04) · [返回本题](#13-s182)

</details>

<a id="13-s480"></a>

**补480　为什么保持文档编码器不变有助于降低训练成本？**

- A. 无需训练生成器
- B. 无需编码问题
- C. 不用随每次更新重建整库向量
- D. 无需查索引

<details>
<summary>核对答案与原文</summary>

**答案 C**　文档表示固定后，原先计算的索引仍可使用。

<p lang="en">We do not find this step necessary for strong performance, and keep the <strong>document encoder (and index) fixed</strong>, only fine-tuning the query encoder BERTq and the BART generator.</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k04) · [返回本题](#13-s480)

</details>

<a id="13-s481"></a>

**补481　只更新查询编码器时，直接改变的是哪种表示？**

- A. 原始维基文本
- B. 全部已存文档向量
- C. 输入问题的向量
- D. 词表的大小

<details>
<summary>核对答案与原文</summary>

**答案 C**　问题和文档由不同的编码器得到向量。

<p lang="en">We do not find this step necessary for strong performance, and keep the document encoder (and index) fixed, <strong>only fine-tuning</strong> the query encoder BERTq and the BART generator.</p>

[原文第 4 页](../markdown/13-RAG.md#p4) · [回看原理](#13-k04) · [返回本题](#13-s481)

</details>

### 5. 找到证据后为什么还可能答错？　[回看原理](#13-k05)

<a id="13-s473"></a>

**补473　论文中 FEVER 用于哪种任务？**

- A. 情感分类
- B. 词性标注
- C. 事实核验
- D. 机器翻译

<details>
<summary>核对答案与原文</summary>

**答案 C**　核验任务根据证据判断陈述是否成立。

<p lang="en">For <strong>FEVER</strong> [56] fact verification, we achieve results within 4.3% of state-of-the-art pipeline models which use strong retrieval supervision.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k05) · [返回本题](#13-s473)

</details>

<a id="13-s474"></a>

**补474　论文中 Jeopardy 示例的输出属于什么？**

- A. 生成问题
- B. 排序文档标题
- C. 语言识别
- D. 实体分词

<details>
<summary>核对答案与原文</summary>

**答案 A**　系统以给定答案为线索生成问题。

<p lang="en">(y) Question Answering: Answer Generation Retriever pη (Non-Parametric) z4 z3 z2 z1 d(z) <strong>Jeopardy Question Generation</strong>: Answer Query Figure 1: Overview of our approach.</p>

[原文第 2 页](../markdown/13-RAG.md#p2) · [回看原理](#13-k05) · [返回本题](#13-s474)

</details>

<a id="13-s482"></a>

**补482　若相关段落未进入候选集合，哪一步最值得优先排查？**

- A. 检索召回
- B. 生成标点格式
- C. 服务器时区
- D. 输出字体

<details>
<summary>核对答案与原文</summary>

**答案 A**　生成器只能直接参考检索到的证据，先查候选是否包含答案。

<p lang="en">We introduce RAG models where the parametric memory is a pre-trained seq2seq model and the non-parametric memory is a <strong>dense vector index</strong> of Wikipedia, accessed with a pre-trained neural retriever.</p>

[原文第 1 页](../markdown/13-RAG.md#p1) · [回看原理](#13-k05) · [返回本题](#13-s482)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
