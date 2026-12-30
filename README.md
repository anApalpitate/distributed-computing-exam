# 分布式计算系统期末复习

**22 篇课程论文 · 413 页英文原文 · 113 道模拟单选 · 88 道精选补充题**　[考试要求与课堂四题](./任务文档.md#examples) · [RPC 简答十步](./任务文档.md#rpc) · [原始 PDF 目录](./essays/文献索引.md)

**[在线阅读 22 篇论文讲解](https://anapalpitate.github.io/distributed-computing-exam/#01)**　[在线续读](https://anapalpitate.github.io/distributed-computing-exam/) · [离线入口](./index.html)

**[论文学习](./index.html#01)　·　[习题集](./index.html#practice)　·　[我的复习](./index.html#mine)**

### 顺着原文读

开篇先说明论文提出了什么、解决什么问题。正文按原文顺序推演关键步骤，末尾用实验或架构数据说明结论成立的条件。可从[讲稿核对记录](./audit/讲稿核对.md)按篇查找核心问题、必要基础、原文页与代表题。点击篇名上方的专题切换论文，左侧目录可跳到具体小节。点顶部「Aa」调整字号、行距和纸张颜色。顶栏下的细线表示当前阅读位置，篇尾可切换上、下一篇。可[连续阅读全课](./index.html#all)或[搜索](./index.html#search)（Ctrl / ⌘ + K）。点击虚线下划词可查[术语](./index.html#glossary)。

手机上点「Aa」→「进入全屏」可收起浏览器工具栏，再点「Aa」→「退出全屏」恢复。浏览器不支持网页全屏时，可在浏览器菜单中查找「隐藏工具栏」。

篇首有一行正文标记，点「Aa」可随时看示例。金色底线的粗体标出重点概念，如**写时复制**。蓝底等宽字标出代码、指令或数据，如 `getPrice(42)` 和 `[7, 2, 11]`。紫色实线标出变量和计算式，如 $s = 108$。绿色虚线词可以点击查义，电脑上也可悬停查看。

论文目录和篇名旁标有发表年份，篇首还列出发表出处和研究团队。年份按课程所选论文的发表版本标注，预印本按公开年份标注。可按年份或单位搜索论文。

按学习用途，论文分为「奠基工作」「领域代表作」「专题研究」「架构与评测」。点篇首分类标签查看同类论文与阅读建议，也可以直接搜索标签名。分类供选读参考，不代表学术排名或考试权重。

正文和篇末数据旁有 41 个局部图表，覆盖 22 篇论文和课堂延伸。可逐步推演 [Spanner 转账](./index.html#03-k05)、[eRPC 包信用](./index.html#04-k04)、[Breakwater 信用调节](./index.html#06-k03) 和 [NetRPC 去重](./index.html#09-k03)。在 [CUDA 稀疏矩阵](./index.html#18-k03) 中选择一行，可同时查看矩阵、压缩数组和乘积。搜索图题可回到对应图表。

展开篇末「图解」或从[各篇图解索引](./audit/图解核对.md)进入，案例会自动播到结尾。默认以 **1×** 播放，等于旧版的 1.5×。点进度条旁的倍速菜单可选 0.5× 至 3×。换篇和刷新后沿用上次选择。点「暂停」可停在当前画面。点「上一步」或「下一步」会暂停自动播放，每次只切换一步。点「继续」从当前步骤接着播放，点「重播」从头开始。放大后也能逐步查看。暂停或播完后，每篇最多显示两个回看点。例如在 Spanner 里点「快照查账」，再点「继续」，就能看到两组如何返回同一时刻的余额。

- **组件图**　深蓝底标出本步重点，蓝框标出其他参与者。沿箭头看当前动作，点「只看本步」可隐藏无关组件。实验图按相同方式播放。
- **流程图**　电脑端将动作名称放在箭头左侧，按窗口高度调整行距，尽量一屏展示完整流程。小屏幕自动跟随当前动作。切换两张图或放大时，播放进度保持同步。
- **组件说明**　打开时暂停，按类别查看各组件的职责。切回图中可从原处继续。

从正文的「图解」或搜索结果跳转时，画面停在对应动作。收起图解、滚出视野或切到后台时自动暂停。点「查看讲解」回到正文，「本步依据」标出原文页码。

案例按执行顺序演示，文章按原文顺序展开。12 组跨篇对照放在相关段落及错项解析中。篇末有小结、复习要点、原文出处和闭卷复述。旧速记及辨析链接会定位到文内。

[RPC 调用与返回](./index.html#rpc-k01)从本地查价讲到跨机请求和应答。打开「遮住说明」后按编号复述，点击任一步可单独核对。完成[画图简答](./index.html#rpc)后，可在复盘中点「查看讲解」。另有 [Markdown 查价案例](./guides/RPC.md)。RPC 是课堂基础，未计入 22 篇论文。论文页码以 PDF 首页为第 1 页，本地完整项目可点击页码打开原件，单文件和线上版保留文字出处。

### 按来源练习

- 每篇论文右上角显示本篇已掌握题数。还没有标记时，点「一键标记」把本篇所有来源的题目设为已掌握。已有任意一题标记时，点「一键恢复」取消本篇全部掌握标记。作答、错题、收藏和笔记都保留。
- 习题目录和题号面板会自动标记作答状态。蓝色笔表示已选、尚未核对，绿色勾和红色叉表示上次答对或答错。重答后再次核对才更新对错。单选题首次答对时自动勾选「已掌握」，在目录右侧显示。练习时点「核对答案」、组卷时确认交卷后生效。手动取消后，再次答对不会重新勾选。
- [自编模拟 113 题](./index.html#mock) · [同学精选 88 题](./index.html#peer)（[基础 44](./index.html#basic) / [应用 44](./index.html#applied)） · [课堂示例 4 题](./index.html#class) · [课堂延伸 2 题](./index.html#extra)。加上 RPC 共 **208 题**。第 15 题保留照片可见的三个选项。精选题沿用原题号，详见[合并记录](./audit/同学资料.md)。
- 点「练本篇」直接打开当前论文的全部习题，也能在习题集按篇目、题型、收藏和核对结果筛选。点击题号进度，按上次核对结果和收藏标记跳题。电脑上也能用左右方向键翻题，光标在选项或笔记里时仍可切换选项或移动光标。点浅绿色的「查看讲解」直达本题知识点，再点顶部「返回原题」接着答题。想接着读之前的文章，点「论文学习」。
- [组卷与自测](./index.html#exam)提供期末模拟（22 道单选和固定 RPC）、随机 10 题、精选卷（每篇 2 题）和指定范围组卷。前两种默认从 201 道单选中抽取，加入课堂示例后共 205 道、204 组考法。混合卷每卷轮换 1 道课堂题，按来源去重，不预测考试分布。自选范围的大卷可分批。保留一份草稿与最近一份复盘。
- [错题集](./index.html#mistakes)按最近一次核对或交卷结果记录，改对后移入「已改对」。未答题、简答和两道课堂延伸题不自动判错。再次答错不会取消「已掌握」。

### 找回个人记录

「我的复习」集中查看[收藏练习](./index.html#favorites)、错题和[笔记](./index.html#notes)。红色书签表示收藏，金色圆点表示有笔记。取消收藏后仍可继续编辑，重新筛选才移除。笔记可导出 Markdown。

[201 道单选题已逐题复审](./audit/整题复审清单.md)，并在[隐藏答案复答](./audit/遮卷复答.md)后修订了其中 86 道。两份记录均含答案，建议练习后查看。旧卷可继续作答。遇到选项含义变化的题，可在练习页展开「查看旧版作答」，新版单独计分。收藏、笔记和手动标记的掌握状态仍保留。

记录保存在当前浏览器。[备份与导入](./index.html#backup)使用 JSON 转移笔记、收藏、掌握、日常选项及核对记录。只补缺项，保留本机已有内容。草稿、答卷、设置和阅读位置只留在原浏览器。更换设备、在线与离线版本时可先导出备份。

下表的题量只统计自编模拟题。课堂示例与补充练习单列，实际考试的 22 道选择题未确认与论文一一对应。

## 数据处理与存储

[专题总述 · 从统计销量到提交订单](./index.html#storage) · [连续复习第 01–03 篇](./index.html#group-1)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#01) · [本地](./index.html#01) | [01 MapReduce](./review/01-MapReduce.md) | 同一个词由谁汇总？中间结果丢失后谁重算？ | [5 题](./questions/01-MapReduce.md) | [解析](./answers/01-MapReduce.md) | [13 页](./markdown/01-MapReduce.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#02) · [本地](./index.html#02) | [02 Bigtable](./review/02-Bigtable.md) | 行键、列键与时间戳如何定位一个版本？ | [6 题](./questions/02-Bigtable.md) | [解析](./answers/02-Bigtable.md) | [14 页](./markdown/02-Bigtable.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#03) · [本地](./index.html#03) | [03 Spanner](./review/03-Spanner.md) | TrueTime、Paxos 和两阶段提交各保证什么？ | [5 题](./questions/03-Spanner.md) | [解析](./answers/03-Spanner.md) | [14 页](./markdown/03-Spanner.md) |

## RPC 与分布式事务

[专题总述 · 通信路径与六篇论文对照](./index.html#rpc-summary) · [连续复习第 04–09 篇](./index.html#group-2)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#04) · [本地](./index.html#04) | [04 eRPC](./review/04-eRPC.md) | 短请求走哪条路径？长处理程序应放在哪里？ | [5 题](./questions/04-eRPC.md) | [解析](./answers/04-eRPC.md) | [17 页](./markdown/04-eRPC.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#05) · [本地](./index.html#05) | [05 FaSST](./review/05-FaSST.md) | 何时把多次远程访问合成一次双边调用？ | [5 题](./questions/05-FaSST.md) | [解析](./answers/05-FaSST.md) | [19 页](./markdown/05-FaSST.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#06) · [本地](./index.html#06) | [06 Breakwater](./review/06-Breakwater.md) | 谁发放信用？过载时如何抑制排队？ | [5 题](./questions/06-Breakwater.md) | [解析](./answers/06-Breakwater.md) | [17 页](./markdown/06-Breakwater.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#07) · [本地](./index.html#07) | [07 NEBULA](./review/07-NEBULA.md) | 网卡把请求送给哪个核？为什么提前取数据？ | [5 题](./questions/07-NEBULA.md) | [解析](./answers/07-NEBULA.md) | [14 页](./markdown/07-NEBULA.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#08) · [本地](./index.html#08) | [08 HydraRPC](./review/08-HydraRPC.md) | 共享设备内存后，怎样通知对方去哪里读？ | [5 题](./questions/08-HydraRPC.md) | [解析](./answers/08-HydraRPC.md) | [10 页](./markdown/08-HydraRPC.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#09) · [本地](./index.html#09) | [09 NetRPC](./review/09-NetRPC.md) | 交换机能做哪些计算？重传时如何避免重复累加？ | [5 题](./questions/09-NetRPC.md) | [解析](./answers/09-NetRPC.md) | [20 页](./markdown/09-NetRPC.md) |

## 模型服务与推理

[专题总述 · 一道问答题从检索到生成](./index.html#models) · [连续复习第 10–14 篇](./index.html#group-3)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#10) · [本地](./index.html#10) | [10 PagedAttention](./review/10-PagedAttention.md) | 逻辑块怎样映射到显存？共享前缀何时复制？ | [6 题](./questions/10-PagedAttention.md) | [解析](./answers/10-PagedAttention.md) | [16 页](./markdown/10-PagedAttention.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#11) · [本地](./index.html#11) | [11 AlpaServe](./review/11-AlpaServe.md) | 模型能放进单卡，为何还要跨卡切分？ | [5 题](./questions/11-AlpaServe.md) | [解析](./answers/11-AlpaServe.md) | [18 页](./markdown/11-AlpaServe.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#12) · [本地](./index.html#12) | [12 Transformer](./review/12-Transformer.md) | Q、K、V 分别从哪里来？为什么要缩放点积？ | [5 题](./questions/12-Transformer.md) | [解析](./answers/12-Transformer.md) | [15 页](./markdown/12-Transformer.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#13) · [本地](./index.html#13) | [13 RAG](./review/13-RAG.md) | 按整句和按词元选择文档有什么区别？ | [5 题](./questions/13-RAG.md) | [解析](./answers/13-RAG.md) | [19 页](./markdown/13-RAG.md) |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#14) · [本地](./index.html#14) | [14 CoT](./review/14-CoT.md) | 示例里的中间解释能带来什么？实验有哪些限制？ | [5 题](./questions/14-CoT.md) | [解析](./answers/14-CoT.md) | [43 页](./markdown/14-CoT.md) |

## 处理器、编程模型与互联

[专题总述 · 从一次矩阵乘法看加速器](./index.html#chips) · [连续复习第 15–21 篇](./index.html#group-4)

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

[专题总述 · 一篇长文在集群里走过的路径](./index.html#cluster) · [阅读第 22 篇](./index.html#group-5)

| 沉浸复习 | 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | --- | ---: | --- | ---: |
| [在线](https://anapalpitate.github.io/distributed-computing-exam/#22) · [本地](./index.html#22) | [22 CloudMatrix384](./review/22-CloudMatrix384.md) | 预填充、解码、缓存分离后，首字慢和续写慢各看什么？ | [5 题](./questions/22-CloudMatrix384.md) | [解析](./answers/22-CloudMatrix384.md) | [58 页](./markdown/22-CloudMatrix384.md) |

## 课堂延伸

[专题总述 · 一次查价、一次重算与两份购物车](./index.html#classroom) · [连续复习 RDD、Dynamo 与 RPC](./index.html#group-6)

## 核对与维护

- [逐页记录](./audit/pages.md)可直接跳到英文正文与整页图。[复核说明](./audit/README.md)列出图表、公式和文字差异的核对范围。
- [任务文档](./任务文档.md#method)说明如何取舍论文细节。[维护指南](./scripts/README.md)包含目录约定、模板、独立克隆配置和生成命令。
- 阅读现有资料无需安装 Python。可打开 [Exam.code-workspace](./Exam.code-workspace)，或使用支持 Markdown、折叠区和数学公式的阅读器。公式排版有差异时点“对照原图”。
- 课程 PDF 保留原文件名。分享前需确认课程资料的分发权限。
