# 分布式计算系统期末复习

**22 篇课程论文 · 413 页英文原文 · 113 道模拟单选 · 88 道精选补充题**　[考试要求与课堂四题](./任务文档.md#examples) · [RPC 简答十步](./任务文档.md#rpc) · [原始 PDF 目录](./essays/文献索引.md)

**[在线阅读 22 篇论文讲解](https://anapalpitate.github.io/distributed-computing-exam/#01)**　[在线续读](https://anapalpitate.github.io/distributed-computing-exam/) · [离线入口](./index.html)

**考前复习**　[搜索全课](https://anapalpitate.github.io/distributed-computing-exam/#search) · [22 篇速记](https://anapalpitate.github.io/distributed-computing-exam/#recap) · [12 组跨篇辨析](https://anapalpitate.github.io/distributed-computing-exam/#compare) · [模拟自测](https://anapalpitate.github.io/distributed-computing-exam/#exam) · [错题本](https://anapalpitate.github.io/distributed-computing-exam/#mistakes) · [备份与导入](https://anapalpitate.github.io/distributed-computing-exam/#backup)

**离线直达**　[全部内容](./index.html#all) · [我的收藏](./index.html#favorites) · [模拟单选](./index.html#mock) · [课堂四题](./index.html#class) · [RPC 十步复述](./index.html#rpc) · [补充辨析](./index.html#extra)

**同学资料**　[88 道精选补充题](./index.html#peer) · [基础 44 题](./index.html#basic) · [应用 44 题](./index.html#applied) · [查术语](./index.html#glossary) · [术语表 Markdown](./notes/术语表.md) · [合并与核验记录](./audit/同学资料.md)

每篇的「回顾与补充例题」可展开「从例子开始」和「概念与易混点」。点虚线词语查定义，或用全课搜索查讲解、术语和题号。每篇精选 2 道基础题、2 道应用题，均附中文解析和英文依据。题号沿用原编号，跳号表示未收录。按「筛选 → 题目来源 → 同学补充」集中练习，也可在篇末只练本篇补充题。「自测 → 同学补充卷」每篇抽 2 题，共 44 题。这套 44 题卷固定使用补充题，和期末模拟卷的来源设置分开。Markdown 版从下表的「三层笔记」进入。

### 考前怎么练

1. **快速查漏**　打开[速记](./index.html#recap)，先回答每篇的回忆问题，再展开核对。按 Ctrl + K 或 ⌘ + K [搜索全课](./index.html#search)，支持多个关键词、论文名和题号。个人笔记只在「笔记」分类里搜索。
2. **区分相近机制**　打开[跨篇辨析](./index.html#compare)，如“信用限制的是包还是请求”。可以遮住对照，先自己判断，再展开依据，最后用「本组自测」换一道题验证。
3. **整卷自测**　打开[自测](./index.html#exam)，勾选「题库来源」，从所选题库跨专题抽取 22 道单选，再做 RPC 画图简答。默认包含自编模拟 113 题、补充基础 44 题和补充应用 44 题，共 201 题，精选时已避开与自编题相同的考法。勾选课堂示例后，混合模拟卷和随机 10 题每卷只抽一道，四道轮换。每组在同一张卷中最多出现一次。随机 10 题沿用同一设置，浏览器记住上次选择。单选按原选项顺序作答，交卷后统一核对。简答可用画板、文字或纸笔，交卷后对照原图和十步说明自行检查。简答不计入单选分数，抽题比例不代表真实命题分布。
4. **有针对性地重练**　[错题本](./index.html#mistakes)收录最近一次核对或交卷时答错的单选题。重练正确后转到「已改对」。未答、未核对的题单独处理，旧选项不会被追溯判错。练习页也可按核对结果、来源、掌握和收藏组合筛题。

**分批练习**　按范围、错题或收藏组卷时，超过 22 道先选每批题数。可练 10 题、22 题、自定数量或全部。交卷后点「继续下批」，顺序沿用本组，答题卡每页最多 24 个题号。已提交的批次只保留最近一份复盘，请在交下一卷前回看。

一次保留一份未交卷草稿和最近一次答卷。中途关闭可从「自测」继续，开始另一份练习前会提示是否替换草稿。自测不改日常选项和手动掌握状态。

从搜索结果、速记、辨析或答卷跳到正文时，可点对应条目上方的「返回」继续刚才的复习。复盘时还能直接收藏题目，或把本次答错和未答的单选题重新组成一组。

### 按篇理解原理

篇首先看一句速记，展开查看完整内容。目录点题数可展开题名。用「显示设置」切换速记、精读或刷题，还能逐项调整。目录分别显示手动掌握和单选已核对数量。练习核对后点「回看原理」，可回到刚才的题目及解析。补充题默认先显示中文解释，英文依据可单独展开。

每篇都配有 **系统架构图** 和 **执行流程图**。先看架构图里的组件，再点「下一步」跟踪同一个例子。蓝色实线表示数据或处理，橙色虚线表示控制或反馈。切换两张图会保留当前步骤。点组件或流程箭头也能选步骤，手机可放大。

点「回看原理」读对应讲解，再点「看这一步」返回图中。点「闭卷复述」遮住正文，先讲一遍，再逐步核对。卡住时可以只回看那一步，再点「返回核对」。最后展开变式，看看条件改变后会发生什么。按知识点折叠的练习可以随时展开，选择「练本篇」也可集中答题，保留当前的筛选条件。

在线试读 [MapReduce 的数据流](https://anapalpitate.github.io/distributed-computing-exam/#01) · [PagedAttention 的块表](https://anapalpitate.github.io/distributed-computing-exam/#10) · [CDNA3 的实验比较](https://anapalpitate.github.io/distributed-computing-exam/#21)。旧设置隐藏正文时，点篇首「读完整篇」。手机向上回滚时会重新显示工具栏。横屏搜索用下拉菜单切换分类，RPC 画板点「全屏画板」可放大绘制，旋转设备会保留笔迹。手机可在左上角展开侧栏，底部「论文目录」切换论文。

下载后双击 `index.html` 即可离线阅读。用顶部篇名切换论文、专题或自选多篇，点「筛选」组合题目来源和掌握情况。单选先选后核对，重答不改变掌握进度。勾选后原题保留到重新筛选。知识点和题目旁可写笔记，顶部「我的笔记」可跳回原处或导出 Markdown。

**标记重点题**　点题目下方的书签收藏，再点取消。红色实心书签表示已收藏，星标表示课堂题。顶部「我的收藏」按篇列出题目，点题名回到原题，或选「复习全部收藏」集中练习。在「筛选」里选择「只看收藏」，还可以叠加专题、题目来源和未掌握等条件。取消收藏后题目和已展开的解析留在原位，点「重新筛选」再移除。

**金色圆点**　知识点标题旁、题卡右上角和对应目录中的金点表示这条内容有笔记。清空笔记时金点同步消失。收藏、作答和掌握状态彼此独立。

**带走学习记录**　打开「我的笔记」里的[学习记录备份与导入](./index.html#backup)，下载 JSON 文件。换设备或切换在线与离线版时可先预览再导入。只补缺项，本机已有记录优先。文件包含笔记原文、收藏、掌握、日常选项和单选核对记录，请自行保管。未交卷草稿、上次答卷、显示设置和阅读位置只留在原浏览器。导出 Markdown 仅包含笔记。

普通入口续读。指定篇目、题号或题库入口会重设阅读范围和筛选，保留个人记录。GitHub 仓库中的 HTML 文件页显示源码，在线阅读请用上方站点。[生成与检查](./scripts/README.md#reader)

## 从哪里开始

1. **第一遍读速记。** 点下表的论文名，读第一层后合上笔记，试着回答该行的问题。讲不清时再看第二层的例子。
2. **闭卷练习。** 点“练题”只看题目。做完再点“解析”，按题号查看易错项，沿“原文第几页”或“回看原理”查漏。
3. **按课堂题查漏。** 先做[四道示例](./任务文档.md#examples)，再核对 [PagedAttention 与 Bigtable](./notes/试处理复核记录.md)、[Spark RDD](./notes/关联知识.md#rdd) 和 [Dynamo](./notes/关联知识.md#dynamo)。第 15 题照片只显示三个选项。
4. **练简答。** 遮住[十步说明](./任务文档.md#rpc)，画出客户、两端存根、操作系统和服务器，沿请求与应答各讲五步。

下表的题量只统计自编模拟题。课堂示例与补充练习单列，实际考试的 22 道选择题未确认与论文一一对应。

## 数据处理与存储

[连续复习本专题](./index.html#group-1)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#01) · [本地](./index.html#01) | [01 MapReduce](./review/01-MapReduce.md) | 同一个词由谁汇总？中间结果丢失后谁重算？ | [5 题](./questions/01-MapReduce.md) | [解析](./answers/01-MapReduce.md) | [13 页](./markdown/01-MapReduce.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#02) · [本地](./index.html#02) | [02 Bigtable](./review/02-Bigtable.md) | 行键、列键与时间戳如何定位一个版本？ | [6 题](./questions/02-Bigtable.md) | [解析](./answers/02-Bigtable.md) | [14 页](./markdown/02-Bigtable.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#03) · [本地](./index.html#03) | [03 Spanner](./review/03-Spanner.md) | TrueTime、Paxos 和两阶段提交各保证什么？ | [5 题](./questions/03-Spanner.md) | [解析](./answers/03-Spanner.md) | [14 页](./markdown/03-Spanner.md) |

## RPC 与分布式事务

[连续复习本专题](./index.html#group-2)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#04) · [本地](./index.html#04) | [04 eRPC](./review/04-eRPC.md) | 短请求走哪条路径？长处理程序应放在哪里？ | [5 题](./questions/04-eRPC.md) | [解析](./answers/04-eRPC.md) | [17 页](./markdown/04-eRPC.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#05) · [本地](./index.html#05) | [05 FaSST](./review/05-FaSST.md) | 何时把多次远程访问合成一次双边调用？ | [5 题](./questions/05-FaSST.md) | [解析](./answers/05-FaSST.md) | [19 页](./markdown/05-FaSST.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#06) · [本地](./index.html#06) | [06 Breakwater](./review/06-Breakwater.md) | 谁发放信用？过载时如何抑制排队？ | [5 题](./questions/06-Breakwater.md) | [解析](./answers/06-Breakwater.md) | [17 页](./markdown/06-Breakwater.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#07) · [本地](./index.html#07) | [07 NEBULA](./review/07-NEBULA.md) | 网卡把请求送给哪个核？为什么提前取数据？ | [5 题](./questions/07-NEBULA.md) | [解析](./answers/07-NEBULA.md) | [14 页](./markdown/07-NEBULA.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#08) · [本地](./index.html#08) | [08 HydraRPC](./review/08-HydraRPC.md) | 共享设备内存后，怎样通知对方去哪里读？ | [5 题](./questions/08-HydraRPC.md) | [解析](./answers/08-HydraRPC.md) | [10 页](./markdown/08-HydraRPC.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#09) · [本地](./index.html#09) | [09 NetRPC](./review/09-NetRPC.md) | 交换机能做哪些计算？重传时如何避免重复累加？ | [5 题](./questions/09-NetRPC.md) | [解析](./answers/09-NetRPC.md) | [20 页](./markdown/09-NetRPC.md) |

## 模型服务与推理

[连续复习本专题](./index.html#group-3)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#10) · [本地](./index.html#10) | [10 PagedAttention](./review/10-PagedAttention.md) | 逻辑块怎样映射到显存？共享前缀何时复制？ | [6 题](./questions/10-PagedAttention.md) | [解析](./answers/10-PagedAttention.md) | [16 页](./markdown/10-PagedAttention.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#11) · [本地](./index.html#11) | [11 AlpaServe](./review/11-AlpaServe.md) | 模型能放进单卡，为何还要跨卡切分？ | [5 题](./questions/11-AlpaServe.md) | [解析](./answers/11-AlpaServe.md) | [18 页](./markdown/11-AlpaServe.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#12) · [本地](./index.html#12) | [12 Transformer](./review/12-Transformer.md) | Q、K、V 分别从哪里来？为什么要缩放点积？ | [5 题](./questions/12-Transformer.md) | [解析](./answers/12-Transformer.md) | [15 页](./markdown/12-Transformer.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#13) · [本地](./index.html#13) | [13 RAG](./review/13-RAG.md) | 按整句和按词元选择文档有什么区别？ | [5 题](./questions/13-RAG.md) | [解析](./answers/13-RAG.md) | [19 页](./markdown/13-RAG.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#14) · [本地](./index.html#14) | [14 CoT](./review/14-CoT.md) | 示例里的中间解释能带来什么？实验有哪些限制？ | [5 题](./questions/14-CoT.md) | [解析](./answers/14-CoT.md) | [43 页](./markdown/14-CoT.md) |

## 处理器、编程模型与互联

[连续复习本专题](./index.html#group-4)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#15) · [本地](./index.html#15) | [15 DianNao](./review/15-DianNao.md) | 权重、输入、部分和分别存在哪里？ | [5 题](./questions/15-DianNao.md) | [解析](./answers/15-DianNao.md) | [15 页](./markdown/15-DianNao.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#16) · [本地](./index.html#16) | [16 NVIDIA A100](./review/16-NVIDIA-A100.md) | 异步拷贝、Tensor Core、NVLink、MIG 各解决什么？ | [6 题](./questions/16-NVIDIA-A100.md) | [解析](./answers/16-NVIDIA-A100.md) | [7 页](./markdown/16-NVIDIA-A100.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#17) · [本地](./index.html#17) | [17 Tesla](./review/17-Tesla.md) | 统一着色如何改善利用率？什么叫 warp 分歧？ | [5 题](./questions/17-Tesla.md) | [解析](./answers/17-Tesla.md) | [17 页](./markdown/17-Tesla.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#18) · [本地](./index.html#18) | [18 CUDA](./review/18-CUDA.md) | 网格、线程块和线程按什么范围共享与同步？ | [5 题](./questions/18-CUDA.md) | [解析](./answers/18-CUDA.md) | [14 页](./markdown/18-CUDA.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#19) · [本地](./index.html#19) | [19 Pascal 与 NVLink](./review/19-Pascal-NVLink.md) | 本地 HBM2 和卡间 NVLink 分别为谁供数？ | [5 题](./questions/19-Pascal-NVLink.md) | [解析](./answers/19-Pascal-NVLink.md) | [11 页](./markdown/19-Pascal-NVLink.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#20) · [本地](./index.html#20) | [20 TPU](./review/20-TPU.md) | 脉动阵列怎样复用数据？bfloat16 保留了什么？ | [5 题](./questions/20-TPU.md) | [解析](./answers/20-TPU.md) | [12 页](./markdown/20-TPU.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#21) · [本地](./index.html#21) | [21 CDNA3](./review/21-CDNA3.md) | 如何分清容量、带宽、功率与能耗？ | [5 题](./questions/21-CDNA3.md) | [解析](./answers/21-CDNA3.md) | [30 页](./markdown/21-CDNA3.md) |

## 集群部署

[连续复习本专题](./index.html#group-5)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#22) · [本地](./index.html#22) | [22 CloudMatrix384](./review/22-CloudMatrix384.md) | 预填充、解码、缓存分离后，首字慢和续写慢各看什么？ | [5 题](./questions/22-CloudMatrix384.md) | [解析](./answers/22-CloudMatrix384.md) | [58 页](./markdown/22-CloudMatrix384.md) |

## 核对与维护

- [逐页记录](./audit/pages.md)可直接跳到英文正文与整页图。[复核说明](./audit/README.md)列出图表、公式和文字差异的核对范围。
- [任务文档](./任务文档.md#method)说明如何取舍论文细节。[维护指南](./scripts/README.md)包含目录约定、模板、独立克隆配置和生成命令。
- 阅读现有资料无需安装 Python。可打开 [Exam.code-workspace](./Exam.code-workspace)，或使用支持 Markdown、折叠区和数学公式的阅读器。公式排版有差异时点“对照原图”。
- 课程 PDF 保留原文件名。分享前需确认课程资料的分发权限。
