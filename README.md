# 分布式计算系统期末复习

从[任务文档](./任务文档.md)查看考试范围、课堂例题和论文阅读方法。资料包括 [22 篇课程论文](./essays/文献索引.md)和 [RPC 调用流程图](./assets/RPC调用流程图.svg)。简答题可对照任务文档中的十步说明，尝试独立画出请求与返回路径。

## 首轮复习笔记

每篇按考前速记、原理讲解、考点自测三层编排。先独立完成 6 道单选题，再查文末的答案、解析和 PDF 页码。

| 笔记 | 复习重点 |
| --- | --- |
| [02 Bigtable](./notes/02-Bigtable.md) | 用网页版本理解数据模型，区分行、列族和 tablet |
| [10 PagedAttention](./notes/10-PagedAttention.md) | 用块表解释显存分页、缓存共享和写时复制 |
| [16 NVIDIA A100](./notes/16-NVIDIA-A100.md) | 区分计算、数据搬运、卡间互联和单卡资源隔离 |

[试处理复核记录](./notes/试处理复核记录.md)包含课堂例题答案、出处和笔记模板的改进建议，建议自测后阅读。

## 打开和维护

直接打开 Markdown 和 PDF 即可复习，无需安装 Python。使用 Cursor 或 VS Code 时，可以打开 [Exam.code-workspace](./Exam.code-workspace)。工作区中的 Python 路径指向上一级目录的共用虚拟环境。单独克隆后，如需运行 Python 工具，在编辑器中选择本机解释器即可。

| 目录 | 用途 |
| --- | --- |
| [essays/](./essays/) | 原始 PDF 与文献索引。保留课程编号和原文件名，避免已有链接失效。 |
| [markdown/](./markdown/) | 存放从论文提取、经人工核对的 Markdown 正文。临时提取结果可放在被忽略的 `tmp/`。 |
| [notes/](./notes/) | 分层笔记和复核记录。新笔记沿用两位文献编号，例如 `02-Bigtable.md`。 |
| [assets/](./assets/) | 文档引用的流程图和其他配图。 |

新增笔记时，从[文献索引](./essays/文献索引.md)核对编号，使用相对路径链接原文，按 PDF 首页为第 1 页标注出处，再更新笔记入口。提交前可在仓库根目录运行以下命令查看改动。

```powershell
git status --short
git diff --check
git diff --cached --stat
```

本仓库只管理 `Exam/` 内的资料。课程 PDF 以原始二进制文件随仓库保存。向他人分享仓库前，请确认课程资料的分发权限。
