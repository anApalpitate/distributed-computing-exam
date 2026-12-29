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

## 同学补充资料

[逐篇清单与修订记录](../audit/同学资料.md)列出补充题号和入口。每篇的 [JSON 源稿示例](../supplement/01.json)与 [基础与论文术语](../notes/术语表.md)可独立维护。原理中的例解直接写在各篇 notes 的对应知识点内，保留「同学补充 · 例解」标记。首轮三篇在检查旧稿时单独核对该标记的数量。

- 入门的六段在 tutorial，概念、步骤、例题和易混点在 points，口头自测在 check，延伸页在 page，四个精选练习由 related 指向补充题。不要更改题目 ID。每题用 topic 关联原理，answer 按 options 的 A–D 顺序判定，why 为讲解，evidence 依次为前文、高亮片段和后文。证据按 PDF 物理页定位。
- [转换脚本](./supplement.py)供 study.py 和 build_html.py 共用。改题或讲解后依次重建整合稿与网页，更新术语只需重建网页。原始下载页无需参与构建。check.py 会核对每条英文摘录所在页，check_reader.py 核对数据与 HTML。
- 离线入口有 [同学补充](../index.html#peer)、[基础](../index.html#basic)、[应用](../index.html#applied) 和 [术语](../index.html#glossary)。补充卷从每篇的补充题随机抽两道。补充卷每篇的两题按考法去重。跨篇对照放在关联段落。

<a id="reader"></a>

## 沉浸式复习网站

[打开阅读器](../index.html) · [生成脚本](./build_html.py) · [模板和交互](./reader/) · [内容校对](./check_reader.py)

从仓库根目录执行。只生成网站时用 Python 3.12 和 `markdown-it-py==4.4.0` 即可。生成器会先检查整合稿，若改过三份源文件，请先按上一节重新生成整合稿。

```powershell
& $py scripts/build_html.py
& $py scripts/build_html.py --check
& $py scripts/check_reader.py
```

- [复习目录](../README.md)决定专题、篇名、回忆问题和题量。保留目录表格的论文链接及顺序。[案例讲解](../guides/01.md)提供步骤与复述要点，[笔记原稿](../notes/01-MapReduce.md)提供原理和示例，表格另行开合。题目位置取自解析里的「回看原理」，不靠题号排序。修改布局请编辑 `scripts/reader/`，生成后替换根目录的 `index.html`。
- [任务文档](../任务文档.md)提供课堂四题、RPC 题干、流程图与十步讲解。[首轮记录](../notes/试处理复核记录.md)提供第 1、15 题依据，[关联知识](../notes/关联知识.md)提供第 2、14 题依据和两道补充辨析。课堂照片及排版附件缺失，按现存文字保留第 15 题三个可见选项。加上精选的 88 道补充题，共 205 道单选、1 道简答和 2 道辨析。新增题目后同步更新校验基线。
- `index.html` 内嵌正文、表格、RPC 图和三处英文阅读版局部图像。选图与页码在生成脚本的 `FIGURES` 维护。原文第 1 页指 PDF 首页，页码范围跳到首个所列页。本地 PDF 跳转依赖相邻的 `essays/`，单独复制网页仍可阅读和答题。静态 HTTP 版只显示出处及页码，不请求课程 PDF。RDD 和 Dynamo 两篇外部参考资料需联网。公开分享前需另行确认资料与插图的分发权限。
- 无片段地址续读，`#01` 至 `#22`、`#group-1` 至 `#group-5`、`#all`、`#mock`、`#class`、`#rpc`、`#extra` 和稳定条目 ID 均可直接定位。指定入口生效一次，清除原筛选并保留个人记录。范围与来源可在「筛选」中一起调整。掌握进度按当前范围和来源计算，勾选后点「重新筛选」更新题目列表。
- 阅读字号全课共用，文章与习题分开保存范围。选项、掌握、续读位置和笔记保存在当前浏览器的 `distributed-computing.exam.reader.v1` 命名空间。单选核对结果独立保存，当前答案显隐只留在本次练习。笔记输入即保存，Ctrl + Enter 收起，清空文字即删除。私密浏览、禁用存储、清除数据或移动文件可能影响记录。Markdown 导出只含笔记。

### 收藏与笔记标记

每题的收藏以稳定题号单独保存在 `distributed-computing.exam.reader.v1.favorite.<题号>`，沿用旧笔记、作答和进度的存储键。切勿把浏览器里的个人数据写入构建源或 HTML。红色实心书签与课堂星标、作答、掌握独立。读取旧笔记和输入新笔记时只认非空白内容，知识点标题旁、题卡右上角和目录同步显示金色圆点。

「我的收藏」按篇跳转。点「复习全部收藏」或访问 `#favorites` 会在全范围只列收藏题。「只看收藏」能与篇目、来源和掌握条件组合。取消收藏时只更新标记和总数，保留当前题卡、展开状态和滚动位置。重新筛选时再更新列表与范围内的掌握进度。

### 论文正文与三个入口

[文献类型](../guides/paper_types.json)独立于专题和题源，每篇课程论文只选一个主标签。按篇号维护类别、显示名称和同类阅读提示，课堂延伸不参与。更新后运行 build_html.py、check_reader.py 和 test_ux.cjs。

[文章讲稿](../guides/narratives/01.md)按原文顺序维护。首行写篇号、篇名和副标题。目录标题用读者查找时会用到的短语，保留关键术语。例子与实验结果在正文展开，提问留给自测。标题下写一段概览。二级标题为主要章节，三级标题为同一主题下的子节，两者都带原知识点 ID，接着写节号与 PDF 物理页范围、连续讲解。每个旧 ID 保留一次，独立定位笔记和练习。复杂步骤可以用四级标题和简单的管道表格。最后单列一个不带 ID 的二级标题，写实验或架构证据及引用页，正文没有统一最低字数。修改后依次运行 study.py 和 build_html.py。正文进入网站和 review/，旧知识点锚点落到可见正文，底稿收进折叠区。讲稿和原理笔记中同一 ID 的标题必须一致，补充题分组直接引用原理笔记标题。构建时检查讲稿各级标题和案例标题中的常见问句及分句标点，题干、自测和变式中的提问照常保留。案例步骤仍由 guides/NN.md 与 diagrams/NN.txt 独立决定，两种顺序按 ID 对应。

[阅读与练习](./reader/paths.js)控制文内对照、三项导航、单题切换和返回，[版式](./reader/paths.css)最后载入。#practice 打开题库，#mine 汇集收藏、错题、笔记。#rpc-k01 定位课堂基础，#rpc 打开画图题。[搜索](./reader/study.js)保留 #recap 和 #compare 的文内定位兼容。#exam、#mistakes、#backup 可直接打开相应面板。

- 搜索索引取自已打包的速记、讲解、案例动作、辨析、题干及选项，个人笔记只参与「笔记」分类搜索。题目索引不纳入判分和答案。RDD 与 Dynamo 的独立讲解沿用课堂解析，去掉开头的答案字母。
- 速记沿用目录的回忆问题和论文原稿的速记层。跨篇内容维护在 [contrasts.json](../guides/contrasts.json)，每组包含唯一 `id`、`title`、情境问题 `ask`、判断依据 `answer`，以及 `items`。每行按顺序写知识点 ID、对象名称、题干线索和判断条件。依据和练习依照 ID 回到原知识点，换序不改变关联。
- 当前为 12 组、36 条对照。新增时核对各行的讲解和适用前提，保持 22 篇均有覆盖，每组至少能抽到一道单选。同步修改 [内容检查](./check_reader.py) 与首页说明。情境问题只用于辨析，不重复计入模拟题库。

### 学习页的正文标记

在论文讲稿段落和 RPC 步骤说明中，用 `**写时复制**` 强调首次解释或对比的概念，用反引号包住代码、指令和示例数据，用 `$s = 108$` 标出变量或算式。算式直接写可读字符，例如 × 和 √，网页不解析 LaTeX。三种标记都在同一行内配对，不嵌套。表格继续交给 Markdown 渲染器处理。

并列条件、不同角色的职责或对照案例可以用无序列表，每项用 `- ` 开头，参考 [Spanner 的提交约束](../guides/narratives/03.md)。有先后顺序的步骤可以用 `1. `、`2. ` 等连续编号，参考 [Bigtable 首次读取](../guides/narratives/02.md)。引导句后直接换行，项间不空行，一组内只用一种列表。这样整组共用原段落的续读位置和查词记录。自编题解析里的列表由 Markdown 渲染器处理。

普通正文沿用术语表的每段首次匹配规则。加粗的概念只有整词匹配时才提供查词，代码和算式内不插入查词按钮。修改后重建并运行 test_reader.cjs 和 test_ux.cjs，检查正文、查词和搜索预览。

### 旧补充题的兼容

原补充题序号保留不复用。初版基础、应用各 300 题，各组前 14 篇每篇 14 题，后 8 篇每篇 13 题。精选后每篇保留两道基础、两道应用。旧答卷跳过已下架的题目，仅按保留题计分，整份题目都下架时不再显示该卷。旧备份预览会单列跳过的记录条数。原存储中的下架题笔记不会出现在新导出里，请保留旧备份。

### 闭卷自测与学习记录

[答卷逻辑](./reader/exam.js)按稳定题号引用现有题库。期末模拟与随机 10 题共用来源多选。默认启用自编模拟、补充基础、补充应用，可另选课堂示例。最后一次非空选择保存在本机学习记录命名空间的 .examSources.v1 下，独立于日常筛选和已生成的答卷。未选来源或数量不足时不从其他题库补题。仅选课堂示例可练四题。

[同考法分组](../guides/exam_equivalents.json)用稳定题号标记相同事实、相同判断或同一计算模板的变式。构建时检查编号、重复分组及相同题干，首个题号作为分组键。抽题时先限制来源，再按分组抽取，未列出的每题独立成组。每组每卷最多一道。优先覆盖所选来源和未核对题，轮换专题并打乱题序。默认 201 题，勾选全部 205 题去重为 204 组。保留题之间只在组卷时去重，每题仍有自己的选项、判分、收藏和笔记。抽题用于练习，不能据此推断考试按篇分配。选项顺序不变，题设需要特定论文上下文时附简称。按范围、收藏和错题抽题时只取相应范围的单选。

[RPC 学习稿](../guides/RPC.md)用十行案例表与课堂执行方逐项比对，方向须连续且请求与应答互为反向。单独调整案例后重建 HTML。RPC 简答从原题取得图和十行步骤，画板、文字与纸面作答均可使用。简答由读者逐步自核，不用字符串或图形相似度给分。答卷只有「确认交卷」才更新单选记录。跳过的题不覆盖过去的核对结果。原练习页在点击「核对答案」时记录，单纯选择、重答或勾选掌握不会改变错题本。

沿用 `distributed-computing.exam.reader.v1` 命名空间。`.attempt.<题号>` 保存最近核对选项与累计答错次数。`.sheet.v1` 和 `.report.v1` 只保存一份草稿和最近一次已提交的答卷。作答选项与日常的 `.picks` 分开保存。旧选项无核对证据时按未核对处理。按单选结果筛题后，答对的条目仍留在列表，重新筛选时更新。

[备份与导入](./reader/records.js)使用 `distributed-computing.exam.records.v1` 格式，只处理笔记、收藏、掌握、日常选项和核对记录。导入先验证课程、编号、选项与数据类型，预览后只新增缺项。答卷、画板、阅读位置与设置留在原浏览器。所有记录只在本地操作，不能将备份或测试数据加入仓库或发布分支。

混合抽题按来源优先覆盖，课堂例题每轮四份混合卷各出现一次。按题组避开上一卷，题量或专题不足时允许适当重复。仅在真正开始时更新 .rotation.v1，取消替换草稿不消耗轮换名额。大范围练习超过 22 题先分批，待练队列保存在答卷的 tail 中。固定的 44 题补充卷和 22 题模拟卷不拆批。每份答题卡每页 24 项。

按范围保存展开变化、补充段落锚点、图解视图和步骤。显式片段优先，普通刷新恢复阅读位置。文内图解按知识点定位到篇末。题目和答案仍按稳定编号关联，只有阅读器控制英文依据折叠。

### 修改论文讲解

[guides](../guides/) 每篇用两位编号命名。标题下第一段是复述时仍可见的题设，避免泄露步骤。每个二级标题含原知识点 ID 和步骤名，随后依次用三个独立段落写出讲解及页码、引用形式的三节点图解、列表形式的一句核对要点。图解的节点之间用 ` → ` 分隔。

步骤按讲解顺序排列，可以与原稿顺序不同。稳定 ID 继续绑定原理、笔记与题目。按同一 ID 命名的自绘 SVG（如 [尾块复制](../guides/10-k03.svg)）由生成器读取标题后嵌入。篇末保留「对照」表和「变式」问答。只改案例步骤可直接重建网站，原始笔记与 `review/` 不受影响。

阅读时通过小节按钮进入单题练习，筛题不移除论文段落。直接进入练习可用 `#practice`，分步入口可用 `#01-k02`。复述窗口保留核对位置，不记录口述内容。程序校验不能替代读者在没有提示时的实际复述。

### 维护系统架构与执行流程图

每篇使用一份[图解数据](../guides/diagrams/01.txt)，按空行分为篇号、时序图的四列名称、架构节点、案例事件四段。节点占位按三行四列排列，依次为 `abcd`、`efgh`、`ijkl`。每行用空格分隔位置、图标名、短标题与说明。短标题不含空格。节点呈现的是组件或状态，评测论文用它表示实验对象和测量关系。

事件各字段用 ` | ` 分隔。以 MapReduce 的拉取为例，`01-k02 | 34 | cd,kd,kl | 拉取三个 1 | …` 关联原知识点，时间线上从第 3 列指向第 4 列，架构图突出三条数据路径。单字母仅高亮组件，相同列号表示内部处理。连续字母逐段连线，路径前加 `!` 表示控制或反馈，首条路径决定时序箭头样式。对照、变式与正常步骤要明确区分。所有数据随 HTML 内嵌，无需向外部请求资源。

[解析器](./diagrams.py)检查节点、路径与知识点对应关系。[交互脚本](./reader/diagrams.js)绘制两种 SVG 视图，[样式](./reader/diagrams.css)处理缩放和窄屏。修改后重建网页，回归检查连线是否穿过其他节点、每个动作的双图高亮与原理跳转是否一致。教学图省略次要设备和协议细节，具体结论以同一步骤标注的论文页码为准。

### 移动端排版

[阅读与练习样式](./reader/reading.css)在 paths.css 之后载入。[五组专题插图](./reader/chapter.svg)作为内嵌 SVG 符号使用。改动篇首时用 check_reading.cjs 检查标题、标签、插图和窄屏导航。test_ux.cjs 检查字号、行距、纸张颜色、篇间跳转、答题反馈、收藏选题和方向键翻题。

[窄屏样式](./reader/mobile.css)和[重排脚本](./reader/mobile.js)与桌面版共用正文、题目、个人记录和图解事件。手机保留单行主导航和目录抽屉。横屏搜索、筛选和交卷按钮按可视高度布局，RPC 画板全屏使用同一个 SVG 坐标系，竖屏旋转画布，横屏可直接书写。窄屏架构图在 [diagrams.js](./reader/diagrams.js) 中转置原来的四列坐标，保留节点编号、方向与反馈路径。

短表保留并排对照，长表按行展示列名与内容，RPC 步骤按编号、执行方和操作排版。四张自绘示意图的手机布局沿用原 SVG 标签，改动原图标签顺序或时间刻度后应检查对应排版。PagedAttention 的两幅并排图按原空白处上下分列，注意力公式收紧编号前空白。若替换原截图，需要复核分界。点击图片仍打开原版。

浏览器回归包含手机宽度下的表格、插图文字、图解连线、横竖屏定位和原版图片缩放。屏幕模拟不能覆盖所有真机的浏览器工具栏、输入法与系统字号组合。

### 可复用的课程技能

项目附带 [course-review-html](../.agents/skills/course-review-html/SKILL.md)。[工具说明](../.agents/skills/course-review-html/references/verification.md)涵盖题库与选项顺序比对、导航往返、多尺寸布局、组卷抽样和发布字节核验。技能维护可用 [package_skill.py](../.agents/skills/course-review-html/scripts/package_skill.py) 核对清单、相对链接、安装副本与分发包。通用模板适用于新课，本项目继续使用 scripts 下的生成器与测试。

### 浏览器回归

如已安装 Chrome 和 Node.js，可选用 [Playwright 检查](./test_reader.cjs)。下面将依赖装到忽略目录。脚本新建隔离浏览器上下文，先离线打开成品，再在回环地址的项目子路径仅提供这份 HTML。测试结束自动关闭，截图保存在 `tmp/reader-qa/output/playwright/`。手机检查使用 Chrome 触控模拟。

```powershell
npm install --prefix ./tmp/reader-qa --no-save playwright-core
$env:NODE_PATH = (Resolve-Path ./tmp/reader-qa/node_modules).Path
node scripts/test_reader.cjs
node scripts/test_supplement.cjs
node scripts/test_exam_sources.cjs
node scripts/test_ux.cjs
& $py .agents/skills/course-review-html/scripts/audit_narratives.py index.html --lessons
node .agents/skills/course-review-html/scripts/check_reading.cjs index.html
node .agents/skills/course-review-html/scripts/check_navigation.cjs index.html
```

脚本在离线桌面与手机触控模拟下检查收藏、金点、跳转、筛选和取消后的原地保留。它也调用[考前工具测试](./test_review_tools.cjs)检查搜索、文内小结与对照、抽题、续答、画板、交卷、改错和跨设备备份。可将改版前的 HTML 副本路径作为 `node scripts/test_reader.cjs` 的额外参数，在隔离环境验证偏好、笔记、掌握、收藏和作答。旧版迁移测试支持提交 `b942532`、`98528cd` 和 `04f09c0` 的 HTML，分别覆盖旧版布局、讲稿改写后的知识点回退和现行段落定位。

[线上站点](https://anapalpitate.github.io/distributed-computing-exam/)从独立的 `gh-pages` 根目录发布。仅同步已校验的 `index.html` 和空文件 `.nojekyll`。发布后检查分支清单、部署状态和线上 HTML 是否与本地一致。需要回退时，将前一次的站点文件作为新发布提交恢复，保留分支历史。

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
