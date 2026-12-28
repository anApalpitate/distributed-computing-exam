# 14　思维链提示：大语言模型的推理任务

<!-- 自动整合稿。修改 notes、questions、answers、supplement 中的源文件。 -->

[全部资料](../README.md) · [英文阅读版](../markdown/14-CoT.md) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/14-CoT.md)

[Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](../essays/%E6%96%87%E7%8C%AE14%20NeurIPS%202022_Chain-of-Thought%20Prompting%20Elicits%20Reasoning%20in%20Large%20Language%20Models.pdf) · 页码从 PDF 首页起算。

## 第一层　考前速记

**原论文的 CoT prompting 在少样本提示中给出问题、中间解释与答案的示例。** 比较重点是提示形式、任务难度和模型规模。实验涵盖算术、常识及符号推理；收益因任务和模型而异。它改变输入示范的组织方式，不能和更新模型权重、检索外部知识或单纯延长输出混为一谈。

## 第二层　原理讲解

<a id="14-k01"></a>

### 1. 研究者改变了实验中的哪个变量？

普通少样本提示展示若干问题和答案，随后给出新的问题。论文给示范增加了解释解题过程的文字，使模型看到从条件通往结论的示范形式。比较两种提示时可以保持模型和任务相同，重点观察示例组织的影响。这里没有为每一种新问题重新训练模型参数，也不需要另建一个文档索引。〔第 1–3 页〕

<a id="14-k02"></a>

### 2. 规模与任务难度为什么要一起看？

作者比较了不同规模的模型和多种算术数据集。较大的模型在需要多个步骤的复杂任务上往往获益更明显，而只需一次简单运算的题目可改善空间较小。部分小模型还可能给出流畅但有问题的解释。因此不能从某一大模型的成绩推断所有模型都会获得同样幅度的提升。〔第 3–5 页〕

<a id="14-k03"></a>

### 3. 为什么设计只有方程或占位符的对照？

如果多写一些符号就能变好，提供相近长度但没有解释意义的占位内容也应该有类似收益。作者用这类对照分离长度和内容，又比较只给方程以及把解释放到答案之后的情况。不同对照分别改变了信息形式、可用内容与出现位置，目的是判断性能差异可能来自哪里。〔第 5–6 页〕

<a id="14-k04"></a>

### 4. 怎样判断效果是否超出数学题？

论文还考察常识判断、词尾字母组合与硬币翻转等符号任务。改变同类示例的撰写者和表达方式，可以观察结果对具体措辞的依赖。测试比示范更长的符号序列，则关注模型能否把示范中的规律用于更长输入。两种测试分别检验表述鲁棒性与长度泛化。〔第 6–8 页〕

**同学补充 · 例解**　自己做一次硬币实验。起始正面，甲翻、乙不翻、丙翻，状态依次是反、反、正。把两步的示范换成要求跟踪四步的测试，可以检验模型能否把规则推广到更长的序列。〔第 4、8 页〕

<a id="14-k05"></a>

### 5. 答案正确能说明中间解释也一定正确吗？

只比较最后结果，可能把偶然得到正确答案的情况一并算入。附录分别分析答对与答错的样本，说明评价时还能检查解释是否符合题意、计算是否合理。实验中的可读文字有助于定位可见的错误，但不能凭它断言已经完整观察到模型内部的计算机制。〔第 8–9、25–28 页〕

<a id="primer"></a>

## 同学补充 · 入门与例题

整理自《分布式期末复习.html》。在少样本示例中写出中间推理步骤。关注模型规模、任务类型和消融实验，区分推理过程与单纯增加输出长度。 [原文第 6 页](../markdown/14-CoT.md#p6) · [术语表](../notes/术语表.md) · [配套补充题](#peer)

<details>
<summary>从例子开始 · 一个提示怎样改变模型的解题表现</summary>

放入已解例题 → 新题沿用步骤格式 → 利用中间结果生成答案 → 用对照实验检查收益

**先知道示例放在哪里**　假设你想让模型按某种格式做题。你可以直接问，也可以在问题之前排几道已经做好的例题，再跟上待解的题。后者就是少样本提示。例题与新题在同一段输入上下文里，模型读完后继续生成。它不必把这些例题拿去做一轮参数训练；换一次提示也不等于永久改变了模型。

**把两种示例并排读**　题目是“小林原有 7 本书，借出 2 本，又买 3 本，现在有几本”。普通示例给出“8 本”。带过程的示例还写明“借出后剩 7−2＝5 本，再买入 3 本，5＋3＝8 本”。两者的最终标签完全相同，差别是后者演示了怎样拆分情节、保存中间数量、决定下一步运算。

**为什么输出的顺序重要**　自回归语言模型一次接着一个词元生成，已经写出的内容会成为后续可见的输入。若先生成“借出后剩 5 本”，下一步预测就可以直接利用这个数字。若先写最终答案再写解释，后面写出的内容无法影响前面那个已给出的答案。研究者用这个顺序变化来检验仅仅让提示里出现解释是否足够。

**如何读消融实验**　消融指有目的地删掉或替换方案的一部分，再观察结果。只留方程，检查自然语言描述是否有帮助；用一串没有推理意义的符号占据相近长度，检查提升是否仅仅因为多生成了一些 token；把推理移到答案之后，检查先后依赖。比较时还要看模型规模和数据集，不能把一个实验得出的幅度搬给所有情形。

**三类题各在测什么**　算术应用题要从叙事挑出数量和运算。常识题要结合现实知识判断事件是否合理。符号题可以逐步检查规则，例如拿 apple 和 cake 的最后一个字母，分别得到 e、e，拼成 ee。翻硬币则要维护一个不断变化的状态。示例只含两步而测试用四步，能检查规则是否能延伸到更长的情况。

**怎样评价一段解释**　模型可能一开始就读错条件，也可能列对方程却算错数，还可能中间全对，最后选错选项。复查时逐个标记条件、运算和最终结论。论文发现较大模型上收益更明显，但它报告的是特定模型和任务的实验趋势。写得长、格式像标准解答，都不能单独证明每一步正确。

</details>

<details>
<summary>概念与易混点 · 给出完整解题示范，为什么有时比只给答案有效？</summary>

普通少样本提示向模型展示“问题、答案”对。思维链提示增加中间步骤，让模型在输出最终结果之前，先把原问题拆成更容易处理的子问题。论文考察算术、常识和符号推理。

**少样本提示**　把少量完整示例放在输入上下文中，让模型沿用示例格式。论文的这一操作无需为每道新题更新参数。

**中间步骤**　可以是自然语言说明、算式或状态更新。后续 token 能读取先前生成的内容，因此可在前一步结果上继续计算。

**规模效应**　论文观察到明显提升主要出现在较大的模型上。小模型即使能模仿流畅解释，也可能在关键计算上出错。

**构造示范**　选择若干包含问题、可检查的过程和最终答案的例子，让模型看到如何从已知量得到结论。

**控制变量**　只保留算式可检验自然语言说明的作用；用无实际推理含义的符号占据输出长度，可检验单纯增加生成步数的作用。

**交换先后顺序**　先写答案再写理由的对照接近基线。对于自回归模型，答案之后才出现的内容无法参与之前的预测。这支持了中间过程顺序的重要性。

**硬币状态跟踪**　初始正面朝上。甲翻一次，乙不翻，丙再翻一次。按状态更新就是“正→反→反→正”。测试中增加人物数量，就能检查模型能否把同一规则用于比示例更长的序列。

**如何读实验结果**　PaLM 540B 用 8 个示例在 GSM8K 上取得了论文当时报告的突出成绩。示例数和模型规模是实验配置，不能推广成所有任务的最优条件。解释看起来通顺也不能证明结论正确。

</details>

<details>
<summary>自测 · 把推理文字放到答案之后，能够帮助生成已经写出的答案吗？</summary>

不能。这个对照保留了提示中的推理形式，却切断了新问题上先生成中间结果再利用它的路径。

</details>

对照练习　[补183](#14-s183) · [补186](#14-s186) · [补192](#14-s192) · [补195](#14-s195) · [补483](#14-s483) · [补484](#14-s484) · [补485](#14-s485)

<a id="quiz"></a>

## 第三层　考点自测

每题单选。先尝试解释另外三个选项，再展开解析。

<a id="14-q01"></a>

**1. 论文少样本 CoT 提示最有辨识度的变化是什么？**

- A. 把生成器换成分类树
- B. 增加外部向量数据库
- C. 在示范问题与答案间加入中间解释
- D. 每次提问都重新训练权重

<details>
<summary>查看答案与依据 · 14-q01</summary>

### 14-q01　**答案 C**

论文操纵的是上下文中的示例形式。微调和检索改变的是其他环节。

[原文第 1–3 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k01) · [重答本题](#14-q01)

</details>

<a id="14-q02"></a>

**2. 下面哪项最符合原文的实验趋势？**

- A. 所有小模型都获得相同提升
- B. 收益随模型规模和任务复杂度变化
- C. 效果只由示例字数决定
- D. 任务越简单增益必定越大

<details>
<summary>查看答案与依据 · 14-q02</summary>

### 14-q02　**答案 B**

单步和多步数据集上的增益不同，模型规模也是重要条件。绝对保证超出了实验范围。

[原文第 3–5 页](../markdown/14-CoT.md#p3) · [回看原理](#14-k02) · [重答本题](#14-q02)

</details>

<a id="14-q03"></a>

**3. 以无信息的点号串替代解释，主要排查哪种可能？**

- A. 能否只写算式而省去解释
- B. 仅仅增加输出长度就足够
- C. 把解释放在结论后是否有效
- D. 只增加示范题目数量是否有效

<details>
<summary>查看答案与依据 · 14-q03</summary>

### 14-q03　**答案 B**

占位符保留额外长度却移除了有意义的信息，对应的是长度因素。

[原文第 5–6 页](../markdown/14-CoT.md#p5) · [回看原理](#14-k03) · [重答本题](#14-q03)

</details>

<a id="14-q04"></a>

**4. 把符号任务的测试序列设得比示例更长，主要考察什么？**

- A. 模型能否记住示例的确切标签
- B. 示范中符号的词频分布
- C. 对更长输入的泛化
- D. 测试时生成词元的速度

<details>
<summary>查看答案与依据 · 14-q04</summary>

### 14-q04　**答案 C**

长度外推和改换撰写者检验的能力不同，后者偏向对措辞的敏感程度。

[原文第 6–8 页](../markdown/14-CoT.md#p6) · [回看原理](#14-k04) · [重答本题](#14-q04)

</details>

<a id="14-q05"></a>

**5. 评估时为什么还要抽查答对的样本？**

- A. 答对样本一定存在计算错误
- B. 可以由此确定所有内部状态
- C. 最终答案正确仍可能伴随有问题的解释
- D. 这样就无需统计任务准确率

<details>
<summary>查看答案与依据 · 14-q05</summary>

### 14-q05　**答案 C**

答案准确率和解释质量是两个评价维度。对正确样本复核能发现只看最终结果时遗漏的情况。

[原文第 8–9、25–28 页](../markdown/14-CoT.md#p8) · [回看原理](#14-k05) · [重答本题](#14-q05)

</details>

<a id="peer"></a>

## 同学补充题

按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。

### 1. 研究者改变了实验中的哪个变量？　[回看原理](#14-k01)

<a id="14-s183"></a>

**补183　思维链提示在示例中增加什么？**

- A. 模型参数列表
- B. 额外类别标签
- C. 检索文档编号
- D. 通向答案的中间推理步骤

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">Le Denny Zhou Google Research, Brain Team {jasonwei,dennyzhou}@google.com Abstract We explore how generating a chain of thought—a series of <strong>intermediate reasoning</strong> steps—significantly improves the ability of large language models to perform complex reasoning.</p>

[原文第 1 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k01) · [返回本题](#14-s183)

</details>

<a id="14-s184"></a>

**补184　论文核心实验通过什么引出思维链？**

- A. 增加编码器层数
- B. 修改注意力掩码
- C. 重新训练词向量
- D. 少量带推理过程的提示示例

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">In particular, we show how such reasoning abilities emerge naturally in sufficiently large language models via a simple method called chain-ofthought prompting, where a few chain of thought demonstrations are provided as <strong>exemplars</strong> in prompting.</p>

[原文第 1 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k01) · [返回本题](#14-s184)

</details>

<a id="14-s189"></a>

**补189　论文摘要中 PaLM 540B 在 GSM8K 上的思维链提示用了多少个示例？**

- A. 8
- B. 128
- C. 1
- D. 32

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">For instance, prompting a PaLM 540B with just <strong>eight chain-of-thought</strong> exemplars achieves state-of-the-art accuracy on the GSM8K benchmark of math word problems, surpassing even finetuned GPT-3 with a verifier.</p>

[原文第 1 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k01) · [返回本题](#14-s189)

</details>

<a id="14-s196"></a>

**补196　使用三位标注者编写的提示主要检验什么？**

- A. 对不同示例写法的稳健性
- B. 硬件吞吐
- C. 数据加载速度
- D. 参数压缩率

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Although there is notable variance in performance (which we will discuss later), chain of thought performed better than the baseline by a large margin for all <strong>three annotators</strong> on eight datasets in arithmetic, commonsense, and symbolic reasoning (Table 6 and Table 7).</p>

[原文第 17 页](../markdown/14-CoT.md#p17) · [回看原理](#14-k01) · [返回本题](#14-s196)

</details>

<a id="14-s483"></a>

**补483　论文选择什么作为普通提示基线？**

- A. 标准少样本提示
- B. 重新训练整个模型
- C. 只有随机噪声
- D. 加入全部正确测试答案

<details>
<summary>核对答案与原文</summary>

**答案 A**　使用问答示范作为参照，才能观察加上推理示范后的变化。

<p lang="en"><strong>Standard prompting. For</strong> the baseline, we consider standard few-shot prompting, popularized by Brown et al. (2020), in which a language model is given in-context exemplars of input-output pairs before outputting a prediction for a test-time example.</p>

[原文第 3 页](../markdown/14-CoT.md#p3) · [回看原理](#14-k01) · [返回本题](#14-s483)

</details>

<a id="14-s488"></a>

**补488　刻意改用简洁示范主要检查什么？**

- A. 提示写法的稳健性
- B. 索引查询速度
- C. 训练轮数
- D. GPU 频率

<details>
<summary>核对答案与原文</summary>

**答案 A**　变换表达方式可检查效果是否依赖某一种措辞。

<p lang="en">3.4 Robustness of Chain of Thought GSM8K 0 5 10 15 20 Solve rate (%) Standard prompting Chain-of-thought prompting · different annotator (B) · different annotator (C) · <strong>intentionally concise style</strong> · exemplars from GSM8K (α) · exemplars from GSM8K (β) · exemplars from GSM8K (γ) MAWPS 0 20 40 60 Figure 6: Chain-of-thought prompting has variance for different prompt examples (as expected) but outperforms standard prompting for various annotators as well as for different exemplars.</p>

[原文第 6 页](../markdown/14-CoT.md#p6) · [回看原理](#14-k01) · [返回本题](#14-s488)

</details>

<a id="14-s494"></a>

**补494　如果目标是让中间结果影响当前答案，顺序应怎样安排？**

- A. 问题、推理、答案
- B. 答案、推理、问题
- C. 问题、答案、推理
- D. 答案、问题、结束

<details>
<summary>核对答案与原文</summary>

**答案 A**　自回归生成只能读取已经出现的内容。

<p lang="en">Therefore, we test an alternative configuration where the chain of thought prompt is only given <strong>after the answer</strong>, isolating whether the model actually depends on the produced chain of thought to give the final answer.</p>

[原文第 6 页](../markdown/14-CoT.md#p6) · [回看原理](#14-k01) · [返回本题](#14-s494)

</details>

<a id="14-s495"></a>

**补495　比较三位标注者分别写的示例时，主要变化的因素是什么？**

- A. 示范的撰写者
- B. 模型参数总数
- C. 测试集标签数量
- D. 输出语言种类

<details>
<summary>核对答案与原文</summary>

**答案 A**　用不同作者示范可检查是否只对某位作者的风格有效。

<p lang="en">Although there is notable variance in performance (which we will discuss later), chain of thought performed better than the baseline by a large margin for all <strong>three annotators</strong> on eight datasets in arithmetic, commonsense, and symbolic reasoning (Table 6 and Table 7).</p>

[原文第 17 页](../markdown/14-CoT.md#p17) · [回看原理](#14-k01) · [返回本题](#14-s495)

</details>

### 2. 规模与任务难度为什么要一起看？　[回看原理](#14-k02)

<a id="14-s186"></a>

**补186　思维链收益与模型规模有什么关系？**

- A. 完全无关
- B. 大模型上更明显
- C. 随规模严格递减
- D. 小模型始终最大

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">First, Figure 4 shows that chain-of-thought prompting is an <strong>emergent ability</strong> of model scale (Wei et al., 2022b). That is, chain-of-thought prompting does not positively impact performance for small models, and only yields performance gains when used with models of ∼100B parameters.</p>

[原文第 4 页](../markdown/14-CoT.md#p4) · [回看原理](#14-k02) · [返回本题](#14-s186)

</details>

<a id="14-s187"></a>

**补187　论文观察到明显收益大致在什么规模？**

- A. 千万参数量级
- B. 千亿参数量级
- C. 十万参数量级
- D. 百万参数量级

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">That is, chain-of-thought prompting does not positively impact performance for small models, and only yields performance gains when used with models of ∼<strong>100B parameters</strong>.</p>

[原文第 4 页](../markdown/14-CoT.md#p4) · [回看原理](#14-k02) · [返回本题](#14-s187)

</details>

<a id="14-s188"></a>

**补188　摘要中取得 GSM8K 突出表现的是哪个模型？**

- A. T5 Small
- B. BERT Base
- C. GPT-2 Small
- D. PaLM 540B

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">For instance, prompting a <strong>PaLM 540B</strong> with just eight chain-of-thought exemplars achieves state-of-the-art accuracy on the GSM8K benchmark of math word problems, surpassing even finetuned GPT-3 with a verifier.</p>

[原文第 1 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k02) · [返回本题](#14-s188)

</details>

<a id="14-s496"></a>

**补496　“PaLM 540B”中的 540B 指什么规模？**

- A. 540 亿样本
- B. 540 万词
- C. 540 个示例
- D. 约 5400 亿参数

<details>
<summary>核对答案与原文</summary>

**答案 D**　B 表示十亿，540×十亿等于 5400 亿。

<p lang="en">For instance, prompting a <strong>PaLM 540B</strong> with just eight chain-of-thought exemplars achieves state-of-the-art accuracy on the GSM8K benchmark of math word problems, surpassing even finetuned GPT-3 with a verifier.</p>

[原文第 1 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k02) · [返回本题](#14-s496)

</details>

### 3. 为什么设计只有方程或占位符的对照？　[回看原理](#14-k03)

<a id="14-s191"></a>

**补191　Equation only 消融保留什么？**

- A. 数学算式
- B. 无意义随机符号
- C. 完整自然语言推理
- D. 仅题目编号

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en"><strong>Equation only</strong>.</p>

[原文第 5 页](../markdown/14-CoT.md#p5) · [回看原理](#14-k03) · [返回本题](#14-s191)

</details>

<a id="14-s192"></a>

**补192　Reasoning after answer 如何改变示例？**

- A. 只保留算式
- B. 将问题放在最后
- C. 先答案后推理
- D. 删除最终答案

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Therefore, we test an alternative configuration where the chain of thought prompt is only given <strong>after the answer</strong>, isolating whether the model actually depends on the produced chain of thought to give the final answer.</p>

[原文第 6 页](../markdown/14-CoT.md#p6) · [回看原理](#14-k03) · [返回本题](#14-s192)

</details>

<a id="14-s486"></a>

**补486　只增加无实际推理内容的中间 token，主要检验什么假说？**

- A. 参数是否变少
- B. 模型是否能检索网页
- C. 收益仅来自额外计算
- D. 题目是否有唯一解

<details>
<summary>核对答案与原文</summary>

**答案 C**　控制输出长度可帮助区分额外计算量与推理内容的贡献。

<p lang="en"><strong>Variable compute only. Another</strong> intuition is that chain of thought allows the model to spend more computation (i.e., intermediate tokens) on harder problems.</p>

[原文第 6 页](../markdown/14-CoT.md#p6) · [回看原理](#14-k03) · [返回本题](#14-s486)

</details>

<a id="14-s487"></a>

**补487　在先答案后理由的消融中，结果大致怎样？**

- A. 始终满分
- B. 所有题都失败
- C. 接近普通提示基线
- D. 比正常思维链高十倍

<details>
<summary>核对答案与原文</summary>

**答案 C**　答案已生成后，后面的解释不能再为它提供前置计算。

<p lang="en">This variant <strong>performs about the same as the baseline</strong>, which suggests that variable computation by itself is not the reason for the success of chainof-thought prompting, and that there appears to be utility from expressing intermediate steps via natural language.</p>

[原文第 6 页](../markdown/14-CoT.md#p6) · [回看原理](#14-k03) · [返回本题](#14-s487)

</details>

<a id="14-s493"></a>

**补493　想排除自然语言解释，仅保留必要数学表达式，应选哪种对照？**

- A. Equation only
- B. 标准问答
- C. Reasoning after answer
- D. 只输出问题

<details>
<summary>核对答案与原文</summary>

**答案 A**　该组以算式代替完整自然语言过程。

<p lang="en"><strong>Equation only</strong>.</p>

[原文第 5 页](../markdown/14-CoT.md#p5) · [回看原理](#14-k03) · [返回本题](#14-s493)

</details>

### 4. 怎样判断效果是否超出数学题？　[回看原理](#14-k04)

<a id="14-s185"></a>

**补185　论文考察哪三类推理？**

- A. 聚类、降维和检索
- B. 算术、常识和符号
- C. 视觉、听觉和触觉
- D. 编译、调度和路由

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">Experiments on three large language models show that chain-of-thought prompting improves performance on a range of <strong>arithmetic, commonsense</strong>, and symbolic reasoning tasks.</p>

[原文第 1 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k04) · [返回本题](#14-s185)

</details>

<a id="14-s190"></a>

**补190　GSM8K 主要考什么？**

- A. 代码补全
- B. 数学应用题
- C. 机器翻译
- D. 体育事实判断

<details>
<summary>核对答案与原文</summary>

**答案 B**

<p lang="en">For instance, prompting a PaLM 540B with just eight chain-of-thought exemplars achieves state-of-the-art accuracy on the GSM8K benchmark of <strong>math word problems</strong>, surpassing even finetuned GPT-3 with a verifier.</p>

[原文第 1 页](../markdown/14-CoT.md#p1) · [回看原理](#14-k04) · [返回本题](#14-s190)

</details>

<a id="14-s193"></a>

**补193　末字母拼接任务需要怎样处理多个单词？**

- A. 依次拼接各词末字母
- B. 统计元音数
- C. 输出最长单词
- D. 逆序排列首字母

<details>
<summary>核对答案与原文</summary>

**答案 A**

<p lang="en">Q: Take the <strong>last letters of the words</strong> in “Lady Gaga” and concatenate them. A: The last letter of “Lady” is “y”.</p>

[原文第 4 页](../markdown/14-CoT.md#p4) · [回看原理](#14-k04) · [返回本题](#14-s193)

</details>

<a id="14-s194"></a>

**补194　Coin Flip 主要考查什么能力？**

- A. 实体检索
- B. 词性标注
- C. 状态跟踪
- D. 文本摘要

<details>
<summary>核对答案与原文</summary>

**答案 C**

<p lang="en">Math Word Problems (free response) Math Word Problems (multiple choice) CSQA (commonsense) StrategyQA Date Understanding Sports Understanding Last Letter Concatenation <strong>Coin Flip (state tracking)</strong> Q: How many keystrokes are needed to type the numbers from 1 to 500? Answer Choices: (a) 1156 (b) 1392 (c) 1480 (d) 1562 (e) 1788 A: There are 9 one-digit numbers from 1 to 9.</p>

[原文第 4 页](../markdown/14-CoT.md#p4) · [回看原理](#14-k04) · [返回本题](#14-s194)

</details>

<a id="14-s195"></a>

**补195　符号推理域外测试如何增加难度？**

- A. 改为翻译任务
- B. 只换字体
- C. 减少所有操作
- D. 测试步骤多于示例

<details>
<summary>核对答案与原文</summary>

**答案 D**

<p lang="en">As the construction of these symbolic reasoning tasks is well-defined, for each task we consider an in-domain test set for which examples had the same number of steps as the training/few-shot exemplars, as well as an out-of-domain (OOD) test set, for which evaluation examples had <strong>more steps than</strong> those in the exemplars.</p>

[原文第 8 页](../markdown/14-CoT.md#p8) · [回看原理](#14-k04) · [返回本题](#14-s195)

</details>

<a id="14-s484"></a>

**补484　AQuA 主要是什么任务？**

- A. 机器翻译
- B. 体育事件分类
- C. 代数应用题
- D. 实体检索

<details>
<summary>核对答案与原文</summary>

**答案 C**　它属于算术推理评测的数据集。

<p lang="en">We consider the following five math word problem benchmarks: (1) the GSM8K benchmark of math word problems (Cobbe et al., 2021), (2) the SVAMP dataset of math word problems with varying structures (Patel et al., 2021), (3) the ASDiv dataset of diverse math word problems (Miao et al., 2020), (4) the <strong>AQuA dataset</strong> of algebraic word problems, and (5) the MAWPS benchmark (Koncel-Kedziorski et al., 2016).</p>

[原文第 3 页](../markdown/14-CoT.md#p3) · [回看原理](#14-k04) · [返回本题](#14-s484)

</details>

<a id="14-s485"></a>

**补485　SVAMP 强调数学应用题的哪种变化？**

- A. 词表语言变化
- B. 问题结构变化
- C. 网络拓扑变化
- D. 输出图片尺寸

<details>
<summary>核对答案与原文</summary>

**答案 B**　结构变化有助于检验模型能否处理不同题型。

<p lang="en">We consider the following five math word problem benchmarks: (1) the GSM8K benchmark of math word problems (Cobbe et al., 2021), (2) the <strong>SVAMP dataset</strong> of math word problems with varying structures (Patel et al., 2021), (3) the ASDiv dataset of diverse math word problems (Miao et al., 2020), (4) the AQuA dataset of algebraic word problems, and (5) the MAWPS benchmark (Koncel-Kedziorski et al., 2016).</p>

[原文第 3 页](../markdown/14-CoT.md#p3) · [回看原理](#14-k04) · [返回本题](#14-s485)

</details>

<a id="14-s489"></a>

**补489　按末字母拼接规则，red blue star 得到什么？**

- A. der
- B. red
- C. redbluestar
- D. rbs

<details>
<summary>核对答案与原文</summary>

**答案 A**　依次取 d、e、r，再按原顺序拼接。

<p lang="en">Q: Take the <strong>last letters of the words</strong> in “Lady Gaga” and concatenate them. A: The last letter of “Lady” is “y”.</p>

[原文第 4 页](../markdown/14-CoT.md#p4) · [回看原理](#14-k04) · [返回本题](#14-s489)

</details>

<a id="14-s490"></a>

**补490　硬币初始正面，甲翻、乙不翻、丙翻，最终怎样？**

- A. 反面
- B. 立起
- C. 无法判断
- D. 正面

<details>
<summary>核对答案与原文</summary>

**答案 D**　实际翻转两次，状态恢复。

<p lang="en">Math Word Problems (free response) Math Word Problems (multiple choice) CSQA (commonsense) StrategyQA Date Understanding Sports Understanding Last Letter Concatenation <strong>Coin Flip (state tracking)</strong> Q: How many keystrokes are needed to type the numbers from 1 to 500? Answer Choices: (a) 1156 (b) 1392 (c) 1480 (d) 1562 (e) 1788 A: There are 9 one-digit numbers from 1 to 9.</p>

[原文第 4 页](../markdown/14-CoT.md#p4) · [回看原理](#14-k04) · [返回本题](#14-s490)

</details>

<a id="14-s491"></a>

**补491　若示例只有两步，哪种测试最符合文中的域外长度评测？**

- A. 要求完成四步
- B. 改用另一种字体
- C. 仍做两步只改名字
- D. 删掉全部操作

<details>
<summary>核对答案与原文</summary>

**答案 A**　这里的域外特指推理步骤超出示范长度。

<p lang="en">As the construction of these symbolic reasoning tasks is well-defined, for each task we consider an in-domain test set for which examples had the same number of steps as the training/few-shot exemplars, as well as an out-of-domain (OOD) test set, for which evaluation examples had <strong>more steps than</strong> those in the exemplars.</p>

[原文第 8 页](../markdown/14-CoT.md#p8) · [回看原理](#14-k04) · [返回本题](#14-s491)

</details>

### 5. 答案正确能说明中间解释也一定正确吗？　[回看原理](#14-k05)

<a id="14-s492"></a>

**补492　小模型写出流畅解释却算错，哪种判断更合理？**

- A. 算式一定不可用
- B. 能模仿格式不代表推理正确
- C. 解释越长越准确
- D. 示例一定无效

<details>
<summary>核对答案与原文</summary>

**答案 B**　论文观察到较小模型可能产生流畅但不合逻辑的过程。

<p lang="en">First, Figure 4 shows that chain-of-thought prompting is an <strong>emergent ability</strong> of model scale (Wei et al., 2022b). That is, chain-of-thought prompting does not positively impact performance for small models, and only yields performance gains when used with models of ∼100B parameters.</p>

[原文第 4 页](../markdown/14-CoT.md#p4) · [回看原理](#14-k05) · [返回本题](#14-s492)

</details>

[返回自测](#quiz) · [全部资料](../README.md)
