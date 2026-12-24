# 复习资料维护指南

[返回复习目录](../README.md) · [复核说明](../audit/README.md) · [页码与图表](../audit/pages.md)

## 独立克隆后

阅读现成资料无须安装依赖。维护脚本已在 Windows 和 Python 3.12 环境下运行。以下命令从仓库根目录执行。在课程工作区已有共用环境时，也可把 `$py` 指向 `../.venv/Scripts/python.exe`。[编辑器工作区](../Exam.code-workspace)默认使用该共用环境，单独克隆时选择新建的解释器。

```powershell
py -3.12 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
& $py scripts/study.py --check
& $py scripts/check.py
& $py scripts/test_study.py
```

## 修改一篇笔记或一道题

按[文献编号](../essays/文献索引.md)定位同名文件。保留标题、文末导航标记和两位编号。以第 10 篇为例，可直接参考[笔记源文](../notes/10-PagedAttention.md)、[题目](../questions/10-PagedAttention.md)与[解析](../answers/10-PagedAttention.md)。下面的片段展示字段位置，整篇需有两层正文和 5–8 题。

```md
## 第一层　考前速记

用一句话解释核心机制，再补一组容易混淆的区别。

## 第二层　原理讲解

<a id="10-k02"></a>

### 2. 块表解决了什么问题？

写清对象、机制、具体例子和边界条件。〔第 6 页，图 6〕

<!-- navigation -->
```

```md
<a id="10-q01"></a>

**1. 题干**

- A. 选项一
- B. 选项二
- C. 选项三
- D. 选项四

[核对 10-q01](../answers/10-PagedAttention.md#10-a01)
```

```md
<a id="10-a01"></a>

### 10-q01　**答案 C**

说明判定条件及干扰项错因。

[原文第 6 页，图 6](../markdown/10-PagedAttention.md#p6) · [回看原理](../notes/10-PagedAttention.md#10-k02) · [重答本题](../questions/10-PagedAttention.md#10-q01)
```

知识点用 k，题目用 q，解析用 a。编号不随显示顺序变动。原文链接落到所列的第一个 PDF 物理页。调整题目顺序时，整段连同锚点一起移动，保留题号与答案的对应关系。

```powershell
& $py scripts/study.py 10
& $py scripts/study.py
& $py scripts/study.py --check
& $py scripts/check.py
```

单篇或全部生成时先检查输入，全部通过后按文件替换整合版。输入有误时上次整合稿不会被覆盖。只校验可加 `--check`。不要直接修改 [review/](../review/)。

## 重新提取论文

只改题库时无需执行。以下步骤会重写英文阅读版和对照图，先检查工作树。原始 PDF 不变时可直接使用现有成果。新 PDF、版式引擎或依赖版本变化后，需要重新定位校正块。

```powershell
& $py scripts/parse.py
& $py scripts/books.py
& $py scripts/verify_images.py
& $py scripts/check.py --report
& $py scripts/check.py
```

1. [parse.py](./parse.py) 从 PDF 文本层和版面提取中间块，写入被忽略的 `tmp/`。加 `--refresh` 强制重提，也可仅执行 `scripts/parse.py 10`。只读图像的扫描件需要另行识别。
2. [books.py](./books.py) 使用同一编号，可执行 `scripts/books.py 10`。修订正文时编辑 [corrections.json](./corrections.json)，不要直接改生成页。键 `10.5.12` 依次表示论文号、PDF 页码、从 0 开始的版面块索引。两段键 `10.5` 表示整页字符串替换。分栏与特殊页见 [columns.py](./columns.py)。
3. [verify_images.py](./verify_images.py) 需要全套中间结果。它从 PDF 重新渲染图像，核对尺寸及像素后更新 [图像清单](../audit/images.json)。校正裁切位置后也要更新。
4. [check.py](./check.py) 默认只读。加 `--report` 重新生成 [逐页记录](../audit/pages.md) 和临时差异清单 `tmp/flags.json`，再逐条查看原图。只有在本地保留首轮 Git 提交时才使用可选的 `--legacy` 检查迁移内容。
5. 重新预览图表、公式和相邻页。检查页码、选项、单位、脚注、图注与上下标。自动校验不能证明学术含义或试题唯一性。
