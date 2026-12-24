# 分布式计算系统期末复习

**22 篇课程论文 · 413 页英文原文 · 113 道模拟单选**　[考试要求与课堂四题](./任务文档.md#examples) · [RPC 简答十步](./任务文档.md#rpc) · [原始 PDF 目录](./essays/文献索引.md)

## 从哪里开始

1. **第一遍读速记。** 点下表的论文名，读第一层后合上笔记，试着回答该行的问题。讲不清时再看第二层的例子。
2. **闭卷练习。** 点“练题”只看题目。做完再点“解析”，按题号查看易错项，沿“原文第几页”或“回看原理”查漏。
3. **按课堂题查漏。** 先做[四道示例](./任务文档.md#examples)，再核对 [PagedAttention 与 Bigtable](./notes/试处理复核记录.md)、[Spark RDD](./notes/关联知识.md#rdd) 和 [Dynamo](./notes/关联知识.md#dynamo)。第 15 题照片只显示三个选项。
4. **练简答。** 遮住[十步说明](./任务文档.md#rpc)，画出客户、两端存根、操作系统和服务器，沿请求与应答各讲五步。

下表的题量只统计自编模拟题。课堂示例与补充练习单列，实际考试的 22 道选择题未确认与论文一一对应。

## 数据处理与存储

| 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | ---: | --- | ---: |
| [01 MapReduce](./review/01-MapReduce.md) | 同一个词由谁汇总？中间结果丢失后谁重算？ | [5 题](./questions/01-MapReduce.md) | [解析](./answers/01-MapReduce.md) | [13 页](./markdown/01-MapReduce.md) |
| [02 Bigtable](./review/02-Bigtable.md) | 行键、列键与时间戳如何定位一个版本？ | [6 题](./questions/02-Bigtable.md) | [解析](./answers/02-Bigtable.md) | [14 页](./markdown/02-Bigtable.md) |
| [03 Spanner](./review/03-Spanner.md) | TrueTime、Paxos 和两阶段提交各保证什么？ | [5 题](./questions/03-Spanner.md) | [解析](./answers/03-Spanner.md) | [14 页](./markdown/03-Spanner.md) |

## RPC 与分布式事务

| 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | ---: | --- | ---: |
| [04 eRPC](./review/04-eRPC.md) | 短请求走哪条路径？长处理程序应放在哪里？ | [5 题](./questions/04-eRPC.md) | [解析](./answers/04-eRPC.md) | [17 页](./markdown/04-eRPC.md) |
| [05 FaSST](./review/05-FaSST.md) | 何时把多次远程访问合成一次双边调用？ | [5 题](./questions/05-FaSST.md) | [解析](./answers/05-FaSST.md) | [19 页](./markdown/05-FaSST.md) |
| [06 Breakwater](./review/06-Breakwater.md) | 谁发放信用？过载时如何抑制排队？ | [5 题](./questions/06-Breakwater.md) | [解析](./answers/06-Breakwater.md) | [17 页](./markdown/06-Breakwater.md) |
| [07 NEBULA](./review/07-NEBULA.md) | 网卡把请求送给哪个核？为什么提前取数据？ | [5 题](./questions/07-NEBULA.md) | [解析](./answers/07-NEBULA.md) | [14 页](./markdown/07-NEBULA.md) |
| [08 HydraRPC](./review/08-HydraRPC.md) | 共享设备内存后，怎样通知对方去哪里读？ | [5 题](./questions/08-HydraRPC.md) | [解析](./answers/08-HydraRPC.md) | [10 页](./markdown/08-HydraRPC.md) |
| [09 NetRPC](./review/09-NetRPC.md) | 交换机能做哪些计算？重传时如何避免重复累加？ | [5 题](./questions/09-NetRPC.md) | [解析](./answers/09-NetRPC.md) | [20 页](./markdown/09-NetRPC.md) |

## 模型服务与推理

| 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | ---: | --- | ---: |
| [10 PagedAttention](./review/10-PagedAttention.md) | 逻辑块怎样映射到显存？共享前缀何时复制？ | [6 题](./questions/10-PagedAttention.md) | [解析](./answers/10-PagedAttention.md) | [16 页](./markdown/10-PagedAttention.md) |
| [11 AlpaServe](./review/11-AlpaServe.md) | 模型能放进单卡，为何还要跨卡切分？ | [5 题](./questions/11-AlpaServe.md) | [解析](./answers/11-AlpaServe.md) | [18 页](./markdown/11-AlpaServe.md) |
| [12 Transformer](./review/12-Transformer.md) | Q、K、V 分别从哪里来？为什么要缩放点积？ | [5 题](./questions/12-Transformer.md) | [解析](./answers/12-Transformer.md) | [15 页](./markdown/12-Transformer.md) |
| [13 RAG](./review/13-RAG.md) | 按整句和按词元选择文档有什么区别？ | [5 题](./questions/13-RAG.md) | [解析](./answers/13-RAG.md) | [19 页](./markdown/13-RAG.md) |
| [14 CoT](./review/14-CoT.md) | 示例里的中间解释能带来什么？实验有哪些限制？ | [5 题](./questions/14-CoT.md) | [解析](./answers/14-CoT.md) | [43 页](./markdown/14-CoT.md) |

## 处理器、编程模型与互联

| 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | ---: | --- | ---: |
| [15 DianNao](./review/15-DianNao.md) | 权重、输入、部分和分别存在哪里？ | [5 题](./questions/15-DianNao.md) | [解析](./answers/15-DianNao.md) | [15 页](./markdown/15-DianNao.md) |
| [16 NVIDIA A100](./review/16-NVIDIA-A100.md) | 异步拷贝、Tensor Core、NVLink、MIG 各解决什么？ | [6 题](./questions/16-NVIDIA-A100.md) | [解析](./answers/16-NVIDIA-A100.md) | [7 页](./markdown/16-NVIDIA-A100.md) |
| [17 Tesla](./review/17-Tesla.md) | 统一着色如何改善利用率？什么叫 warp 分歧？ | [5 题](./questions/17-Tesla.md) | [解析](./answers/17-Tesla.md) | [17 页](./markdown/17-Tesla.md) |
| [18 CUDA](./review/18-CUDA.md) | 网格、线程块和线程按什么范围共享与同步？ | [5 题](./questions/18-CUDA.md) | [解析](./answers/18-CUDA.md) | [14 页](./markdown/18-CUDA.md) |
| [19 Pascal 与 NVLink](./review/19-Pascal-NVLink.md) | 本地 HBM2 和卡间 NVLink 分别为谁供数？ | [5 题](./questions/19-Pascal-NVLink.md) | [解析](./answers/19-Pascal-NVLink.md) | [11 页](./markdown/19-Pascal-NVLink.md) |
| [20 TPU](./review/20-TPU.md) | 脉动阵列怎样复用数据？bfloat16 保留了什么？ | [5 题](./questions/20-TPU.md) | [解析](./answers/20-TPU.md) | [12 页](./markdown/20-TPU.md) |
| [21 CDNA3](./review/21-CDNA3.md) | 如何分清容量、带宽、功率与能耗？ | [5 题](./questions/21-CDNA3.md) | [解析](./answers/21-CDNA3.md) | [30 页](./markdown/21-CDNA3.md) |

## 集群部署

| 三层笔记 | 合上笔记后试着回答 | 练题 | 解析 | 英文原文 |
| --- | --- | ---: | --- | ---: |
| [22 CloudMatrix384](./review/22-CloudMatrix384.md) | 预填充、解码、缓存分离后，首字慢和续写慢各看什么？ | [5 题](./questions/22-CloudMatrix384.md) | [解析](./answers/22-CloudMatrix384.md) | [58 页](./markdown/22-CloudMatrix384.md) |

## 核对与维护

- [逐页记录](./audit/pages.md)可直接跳到英文正文与整页图。[复核说明](./audit/README.md)列出图表、公式和文字差异的核对范围。
- [任务文档](./任务文档.md#method)说明如何取舍论文细节。[维护指南](./scripts/README.md)包含目录约定、模板、独立克隆配置和生成命令。
- 阅读现有资料无需安装 Python。可打开 [Exam.code-workspace](./Exam.code-workspace)，或使用支持 Markdown、折叠区和数学公式的阅读器。公式排版有差异时点“对照原图”。
- 课程 PDF 保留原文件名。分享前需确认课程资料的分发权限。
