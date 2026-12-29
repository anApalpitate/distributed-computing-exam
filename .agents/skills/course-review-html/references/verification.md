# 交互与验收

先判断页面类型，再选择脚本。只在可信本地构建上跑浏览器测试。下载的 HTML 先用静态盘点，不执行其中脚本。隔离浏览器不连接用户日常浏览器，不用真实学习记录。

## 选工具

| 任务 | 直接可用的检查 | 结果边界 |
| --- | --- | --- |
| 混合来源、课程归属、题号变更 | [audit_bank.py](../scripts/audit_bank.py) | 发现数据块与字段差异，不能判定语义相同或答案正确 |
| Exam 论文改稿 | [audit_narratives.py](../scripts/audit_narratives.py)、[check_reading.cjs](../scripts/check_reading.cjs) | 按篇展开正文和关联项，检查页码与可见性。按[正文复核流程](paper-reading.md#逐篇复核正文)回查原文论证 |
| Exam 文内图表与跨篇辨析 | [check_reading.cjs](../scripts/check_reading.cjs) 与项目 `scripts/test_visuals.cjs` | [检查默认覆盖和实际操作](#文内图表验收)。可见数量不能证明读者理解了图 |
| Exam 组件图与流程图 | [audit_diagrams.py](../scripts/audit_diagrams.py) | 检查结构、步骤归属和原文页码，列出逐步核对材料。按[图解指南](diagrams.md)对照原件判断完整性与因果关系 |
| Exam 单题版导航 | [check_navigation.cjs](../scripts/check_navigation.cjs) | 全量题目入口映射，按题源和作答方式抽样实点 |
| 通用模板 | [build.py](../scripts/build.py)、[smoke.cjs](../scripts/smoke.cjs) | 参考[构建说明](build.md)，不能拿它检查 Exam |
| 手机布局和改版前后对照 | [audit_layout.cjs](../scripts/audit_layout.cjs) | 输出分尺寸截图与 metrics.json，仍要看图和实点 |
| Exam 组卷 | [check_exam.cjs](../scripts/check_exam.cjs) | 多卷抽样。课程里的 test_exam_sources.cjs 覆盖更多组合 |
| 网站发布、技能打包 | [verify_release.py](../scripts/verify_release.py)、[package_skill.py](../scripts/package_skill.py) | 前者只读，后者仅显式指定 --write-zip 才生成文件 |

命令在课程工作区执行。以下为 PowerShell 示例。使用项目已有 Python 3.11+、Node.js、playwright-core 和 Chrome。若无浏览器依赖，可在课程临时目录安装 `npm install --prefix ./tmp/reader-qa --no-save playwright-core`。Edge 可将 `$env:REVIEW_BROWSER` 设为 `msedge`。

```powershell
$skill = (Resolve-Path "./.agents/skills/course-review-html").Path
$py = "python"   # 或已有虚拟环境的解释器
$env:NODE_PATH = (Resolve-Path ./tmp/reader-qa/node_modules).Path
```

## 内容和题库

只在确有上版时使用 `--before`。每个命令单独看退出码，失败先定位，不用最后一项成功覆盖前面的错误。

```powershell
& $py "$skill/scripts/audit_bank.py" ./incoming.html --inventory
& $py "$skill/scripts/audit_bank.py" ./index.html --before ./tmp/previous.html
& $py "$skill/scripts/audit_bank.py" ./index.html --before ./tmp/previous.html --strict
& $py "$skill/scripts/audit_narratives.py" ./index.html --lessons --phrases --before ./tmp/previous.html
& $py "$skill/scripts/audit_diagrams.py" ./index.html --before ./tmp/previous.html --outline
```

- 题库脚本读取通用源 JSON、course 和 Exam library 数据。`--inventory` 只列候选结构，不运行网页。`--expect N` 核对总量。`--strict` 遇重复题干候选、旧题消失或已比较的字段变化返回 1。检查范围包括归属、题型、来源、题干、选项和顺序、答案、等价组、引用。新增 ID 单列，不自动判错。输入异常返回 2。精简题库先普通比较，人工核对删除和改写清单。评语、解题过程和图表另查。
- 讲稿脚本适用于带 chapters 的 Exam 数据。`--outline` 列出节号、页码与标题。`--lessons` 加验概览、分节层级与实验或架构依据。可拿旧版无讲稿的页面检查知识点换篇、题目换节和遗漏。发现不符返回 1，输入异常返回 2。
- `--phrases` 标记学习标题中的疑问词、句末标点和笔记与讲稿标题不一致的情况。仅用于筛查，保留题干、复述提示和正文中的自然提问。另查标题能否区分相邻小节，删去套话后是否漏掉必要的条件或定义。
- 查来源或答案时按 ID 和原件核实。不要把每个年份、倍率、相同句式都判为重复。课堂作答标准与论文论断分别列出处。

## 答题分析验收

```powershell
& $py "$skill/scripts/audit_bank.py" ./index.html --reasons --before ./tmp/previous.html
& $py "$skill/scripts/audit_bank.py" ./index.html --reasons --review 03
```

- **结构**　仅对使用逐项对象的新页面加 `--reasons`。核对可判分题量、选项总数、缺项、额外字母、空白和同题重复理由。旧版可作比较基线。用 `--review` 加单元 ID 并排看题干、选项、答案、解析与出处，按实际单元逐一通读。非选择题另核参考解，待核实题不强行判分。结构通过不能证明推理正确。
- **版本**　比对稳定 ID、题源、归属、选项顺序、答案、引用和等价组。只改解析时核实没有意外题义变化。旧题面按旧记录回放，练习和交卷复盘对同一版题目给出相同理由。
- **页面**　隔离会话中检查核对前、闭卷交卷前不泄题。逐一试选单选题的实际选项，核对正确依据、每个错因与本人误选标记。多选另测漏选、错选和全对。复盘未答题不得标为本人选错。检查重答、展开原文、跳讲解后返回、窄屏换行和大字号。用文字区分结果，不只靠颜色。Exam 可运行项目的 `test_study.py`、`test_reader.cjs`、`test_supplement.cjs`、`test_question_versions.cjs`，未覆盖的组合另测。

## 正文与原文

```powershell
& $py "$skill/scripts/audit_narratives.py" ./index.html --lessons --phrases --outline --pdf-root .
& $py "$skill/scripts/audit_narratives.py" ./index.html --review 03
# 有本轮改动前的页面时，按实际篇号对照
& $py "$skill/scripts/audit_narratives.py" ./index.html --review 03 --before ./tmp/previous.html
```

- 依照[初学者的机制讲解](paper-reading.md#初学者的机制讲解)分别检查首次阅读和从题目回看的路径。新版 Exam 的 `check_reading.cjs` 逐段比对内嵌讲稿与默认可见的正文、列表、表格、小标题和篇末证据，`blocks` 统计匹配的正文块。报错的 `知识点-body-序号` 对应源稿从零起算的段落。脚本检查的是具有这些锚点的阅读器，缺少锚点的旧版需按原结构核对。内容即使完整显示，也需人工判断读者能否从前文解释每一项机制。
- 用课程目录核对 `--outline` 的篇目与小节。按实际篇号逐篇执行 `--review`，按讲稿顺序查看概览、各节原文位置与正文、关联图解动作和题干、篇末证据。新版输出的 `review.visuals` 按稳定 ID 收录文内图表配置，核对图题、数据、推演说明与页码。专用图形中由渲染器计算的细节仍需看实际页面。按题号回查选项与解析。指定篇号只限制展示内容，全课结构仍照常检查。
- `--pdf-root` 指向包含 `essays/` 的课程根目录。用 PyMuPDF 比较登记页数和本地 PDF 实际页数，检查正文、篇末证据、论文内嵌图表和「另见第 … 页」引用的范围。只有 HTML 时可省略该选项并注明缺少原件。脚本不能发现目录和讲稿共同遗漏的论文，也不能判定引用页是否支持结论。
- [改稿后的逐篇通读](paper-reading.md#改稿后的逐篇通读)先读当前页面，再结合 `--review` 和 `--before` 查看 `comparison`。`previous` 只列变化或移除项的旧内容，`added` 和 `removed` 列出新增、移除的键。对照范围包括标题、导语、阅读顺序、各节讲稿、篇末证据及文内图表配置。`visual:` 开头的键对应图表。`available: false` 表示旧版没有可对照的这篇讲稿。未变的小节也可能因前文改变而变难，不能只读差异。组件图、渲染后的图表、题解和实际跳转另验。
- 修订后加 `--before` 核对知识点和题目归属。只改正文时再用题库脚本严格比较，按[导航和版式](#导航和版式)检查默认正文、从题目进入讲解与返回。改到图解时另做下节检查。

## 文内图表验收

```powershell
node "$skill/scripts/check_reading.cjs" ./index.html 320,390,568,1366 --visuals
node ./scripts/test_visuals.cjs
```

- **覆盖范围**　对可信的 Exam 构建，改前改后用同一宽度检查。按默认可见的知识点 ID 去重，区分正文插图、表格、局部图表、篇末实验图与课堂延伸。折叠辨析和完整流程图另计。加 `--visuals` 看逐篇清单和未配图表的知识点。核对图表归属、图题、图注、页码和内部溢出，回查没有图表的节是否真的缺图。旧版没有局部图表时也可盘点。
- **读图与推演**　按[图表选型](diagrams.md#学习页展示形式)回到原文，抽取一行或一步独立计算，再核对整组数字、方向和单位。检查默认画面、首尾、回退、重复选择和异常分支，确认行高亮、算式与说明一致。对没有颜色的画面也能说出当前状态。图题、出处和图注不被截断。
- **真实入口**　项目具备 `test_visuals.cjs` 时运行第二条命令，测试离线、窄屏和大字号、跨篇表格、步进、选行联动与图题搜索。检查桌面与触控下「读这一段」及返回、图前图后查词、练习回看与旧锚点。滚动后试悬停、键盘聚焦及点击释义。用项目 `test_supplement.cjs` 和 `test_reader.cjs` 复测，另核对题库与篇末图解未受损。
- **交付**　说明哪些阅读难点用了哪些形式、实际覆盖和仍需验证的部分。不要把本课图数、篇数或具体交互类型设为其他课程的门槛。获准发布后对线上网址再检查代表性图表和交互。

## 图解与原文

```powershell
& $py "$skill/scripts/audit_diagrams.py" ./index.html --pages --views --outline
& $py "$skill/scripts/audit_diagrams.py" ./index.html --pdf-root . --before ./tmp/previous.html
& $py "$skill/scripts/audit_diagrams.py" ./index.html --review 04
```

- **结构和旧进度**　脚本适配 Exam 的四列流程图和 a 至 l 组件 ID。检查职责说明、路径、未使用组件和未关联动作的知识点。`--before` 按篇比对步骤 ID 与知识点，旧版无 ID 时按从 0 开始的原下标比对。
- **分图检查**　新版验收用 `--views` 强制检查。只检查没有分图的旧版时省略该参数。只要当前或对照版本包含分图，脚本就自动检查分类和同类配色、分图起点和节点覆盖、本步重点是否参与动作、相邻格连线及交叉。用 `--outline` 逐篇清点，`--review 03` 可查看每步的分图名和重点组件名称。按[分图与步骤重点](diagrams.md#分图与步骤重点)判断重点选得是否合适，图间是否遗漏因果条件。
- **原文页码**　当前或对照版本已有步骤页码时，自动检查当前每步的起止页及登记总页数。两版都没有步骤页码时兼容旧格式。新版验收用 `--pages` 防止整批漏填。`--pdf-root` 指向包含 `essays/` 的课程根目录，启用页码检查并用 PyMuPDF 比对实际页数，只读取目录内的本地 PDF。检查单文件时可省略该参数，另行说明未核验原件。
- **逐篇比对**　`--review 04` 按显示顺序展开指定篇号的组件职责、动作、时序双方、路径和出处。把 04 换成实际篇号，逐项对照原图和正文。篇目清单须来自课程目录，脚本无法发现两版都漏掉的篇目、画反但连通的路径或同一知识点内调换了含义的步骤。
- **页面回归**　本课运行 `node ./scripts/test_reader.cjs ./tmp/previous.html`，无旧版时省去末尾文件参数。逐步检查实际箭头方向、穿框与交叉、分类标签、重点和步骤出处。另试侧栏展开、手机横竖屏、跨分图翻步、只看本步、放大与组件说明跳转。分图或调整步骤后，用同源隔离页面保存旧版中间动作，换新版刷新后核对分图、动作和视图。单测旧 ID 仍存在不足以确认阅读位置正确。

## 导航和版式

```powershell
node "$skill/scripts/check_reading.cjs" ./index.html 320,390,568,1366
node "$skill/scripts/check_navigation.cjs" ./index.html 1366x768,390x844,320x568,568x320
node "$skill/scripts/audit_layout.cjs" ./index.html ./tmp/layout-new 1366x768,390x844,320x568,568x320 home,practice,peer,01-q02,rpc,mistakes,search,exam
node "$skill/scripts/check_exam.cjs" ./index.html full 12 mock,basic,applied,class
```

- **阅读**　检查全课可见段落、表格、正文与证据、唯一锚点。带篇首插图的版本检查图形是否有内容、长标题和标签是否压到图形。RPC 检查请求与应答的分步展开和自核。
- **导航**　仅适用于有 #practice、单题卡和 data-theory 的 Exam 版。按课程数据核对每题在目录中的唯一入口、讲解目标、正文节号和核对前遮答。按来源和是否客观题各取一例，实际点击或触摸。单选在选错后和核对后各走一次，核对落点未被返回栏遮住、返回原题时的选择、出处、解析与滚动位置。测量点击发生时的题卡坐标，固定按钮自身位置不足以证明正文没有跳动。另跑项目的 test_ux.cjs 测来源筛选、只剩一道题、笔记和搜索、答卷返回。
- **作答标记**　目录应区分已选、答错和答对。改选后收起解析，保留上次核对结果，重新核对后再更新。刷新并打开题号面板，确认与目录一致。仅测试未实现作答标记的旧版时，在导航命令末尾加 `--legacy` 跳过这组断言。
- **布局**　每个尺寸和入口用新会话。入口名按实际页面调整，通用模板用 home、单元 ID、知识点或题目 ID。脚本对这两类阅读器检查片段是否被消费，部分 Exam 入口还查目标控件。溢出、脚本错误、未处理的片段或意外网络请求会返回非零。自定义阅读器的路由语义需另验。改版前后用不同输出目录，比较首段、首题、首选项、查看讲解与返回控件的位置。数值是页面纵坐标，可能在屏外，缺失或隐藏为 null。控件数只能辅助判断。
- **组卷**　现有 Exam 支持 full 和 quick。核对来源组合、卷长、同组去重、课堂轮换、简答位置和相邻卷重合。课堂单选不足完整卷长时不要单独指定 class。先确认本课来源与卷长约定适用。测试只用合成草稿，不向真实系统交卷。

手动复核多行按钮、长题、浮动栏、笔记输入与横屏短视口。试一次输入未完成的笔记、取消收藏后查看讲解、从答卷返回已展开题解。首次读题、从原理回来、刷新重进是三条不同路径。模拟触控不等于验证了系统软键盘、Safari 或真机。

## 交付检查

**只更新技能**　仓库版、已安装版和分发包分开核对。先查三方是否有独立改动，解决差异后再同步。只改技能不会自动更新已生成的课程页。不要为同步技能额外发布网站。

```powershell
& $py "$skill/scripts/package_skill.py"
& $py "$skill/scripts/package_skill.py" --write-zip ./tmp/course-review-html.zip
& $py "$skill/scripts/package_skill.py" --check-zip ./tmp/course-review-html.zip --installed $installedSkill
```

将 `$installedSkill` 设为本机已安装的技能根目录。脚本检查文件清单、空文件和 Markdown 相对链接。新增资源时检查用途并更新清单。写包前保证输出目录存在，路径在技能目录外。ZIP 只含清单内的文件，顶层目录为 course-review-html。检查 ZIP 和安装副本时逐文件比对字节，不替换安装目录。另跑技能格式校验和真实构建，避免只验证文件存在。

**发布复习网站**　先确认请求涵盖发布。按实际仓库核对远端、分支、工作树与清单，只暂存本次文件。保留发布历史，远端前进时先查差异。独立站点可从已校验的 HTML 对象构造发布树，防止混入原件、测试截图和个人记录。

```powershell
& $py "$skill/scripts/verify_release.py" ./index.html --ref origin/gh-pages --only index.html .nojekyll
& $py "$skill/scripts/verify_release.py" ./index.html --url $publicUrl
```

`--ref` 使用本地 Git 引用，先更新所需远端引用。`--path` 可指定分支内路径，`--only` 只用于已约定独立清单的站点。`--url` 比对公开 HTTP(S) 地址的实际响应和本地字节，适用于未做服务器转换的静态站。另查部署状态、无参数网址及实际交互，遇缓存未刷新时有限重试，不反复提交。
