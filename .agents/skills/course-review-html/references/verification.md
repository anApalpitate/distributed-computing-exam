# 工具与验收

工具路径相对于本技能目录。以下示例在课程工作区运行，先把 $skill 设为实际技能目录，$py 设为已配置的 Python 解释器。Python 3.11+，浏览器脚本要求 Node.js、playwright-core 和本机 Chrome。若项目已提供依赖就复用。按需在课程临时目录执行 npm install --prefix ./tmp/reader-qa --no-save playwright-core，然后在 PowerShell 设置 $env:NODE_PATH = (Resolve-Path ./tmp/reader-qa/node_modules).Path。REVIEW_BROWSER 可选已有 Chromium 通道。浏览器脚本仅对可信本地构建使用，隔离上下文不读取用户浏览器。

## 先静态，再实测

```powershell
& $py "$skill/scripts/audit_narratives.py" ./index.html --before ./tmp/previous.html
& $py "$skill/scripts/audit_bank.py" ./incoming.html --inventory
& $py "$skill/scripts/audit_bank.py" ./index.html --before ./tmp/previous.html
& $py "$skill/scripts/audit_bank.py" ./index.html --before ./tmp/previous.html --strict
node "$skill/scripts/audit_layout.cjs" ./index.html ./tmp/layout 1366x768,390x844,320x568,568x320 home
```

- [audit_bank.py](../scripts/audit_bank.py) 支持通用源 JSON、通用 course 和 Exam library 数据块。盘点只读，不调用浏览器，不将题干全文写入报告。普通比较给出题量、来源、相同题干候选和按 ID 的改动。--expect N 检查总题量，--strict 还在题干重复、旧题被删、选项与答案等字段变化时返回非零。精简时应先普通比较并确认清单。该工具无法判断语义重复、正确性或引用是否恰当。
- [audit_narratives.py](../scripts/audit_narratives.py) 只读 Exam 型 library HTML 或含 chapters 的 JSON。论文含 pages、headline、order 和 topics。每个 topic 的 story 含 title、section、page、end、paragraphs。--outline 输出带页码的原文提纲。--before 可用旧版无讲稿的 Exam 页面，检查知识点换篇、题目换节或缺失。通过返回 0，发现不符返回 1，输入格式错误返回 2。页序检查只能发现结构异常，论证和引文须回查原件。
- 新版 Exam 讲稿另加 --lessons，检查 overview、story.level、evidence 标题、来源、正文与页码。兼容旧版时省略此选项。运行 `node "$skill/scripts/check_reading.cjs" index.html 320,390,1366` 可在隔离 Chrome 中检查可信本地构建的默认可见段落、表格和图示溢出、唯一锚点、RPC 请求与应答各五步、遮答和单步复述。它不核定课程知识、课堂图或学习效果。通用模板仍用 smoke.cjs。
- [audit_layout.cjs](../scripts/audit_layout.cjs) 输出 PNG 和 metrics.json。可在最后一个参数指定实际入口，例如 Exam 的 home,practice,peer,01-q02,rpc,mistakes,search,exam。注意相同输出目录会覆盖同名报告。每个尺寸和入口均用新会话。检查真实页面是否打开指定功能；不存在的片段可能落到首页。横向溢出、网页脚本异常或意外网络请求返回非零。控件数、阅读高度与首知识点位置只用作前后比较。overview、firstParagraph、firstPrompt、firstChoice 分别记录新版页面概览、首节正文、首题和首个选项的纵坐标，未找到或隐藏时为 null。另查控件是否遮挡正文。手工检查折叠、遮挡、字号、题卡、滚动、虚拟键盘和旋转。不要把触控模拟说成真机测试。
- 新建通用阅读器使用 [build.py](../scripts/build.py) 的 --validate 和 --check，再运行 node "$skill/scripts/smoke.cjs" ./index.html。已有项目先跑自身测试套件。
- [check_exam.cjs](../scripts/check_exam.cjs) 只用于具有 Exam 题库多选和课堂轮换逻辑的页面。例如 node "$skill/scripts/check_exam.cjs" ./index.html full 12 mock,basic,applied,class 或同样使用 quick。检查来源组合、卷长、简答、去重与轮换，报告相邻卷重合。重复试卷仅存于临时上下文，不交卷。课堂单选不足固定卷长时不要单独传 class。抽样本身不能证明所有组合。

## 发布核验

按用户指定的仓库和项目规则提交。先确认远端、分支、工作树和改动清单，只暂存本次文件。发布分支按现有历史更新，独立站点可从主分支的已校验 HTML 对象构造发布树，避免混入资料、截图、个人记录、隐藏目录或路径换行符。推送前核对文件列表与字节，不强推。发生远端分叉时先检查差异。

```powershell
& $py "$skill/scripts/verify_release.py" ./index.html --ref origin/gh-pages --only index.html .nojekyll
& $py "$skill/scripts/verify_release.py" ./index.html --url $publicUrl
```

[verify_release.py](../scripts/verify_release.py) 只读。--ref 使用本地 Git 引用，先更新所需的远端引用。--path 可指定分支内路径。仅在项目明确约定独立发布树时使用 --only。--url 只访问提供的公开 HTTP(S) 地址；需要公开版与本地版字节相同的场景才适用。文件或清单不一致时返回非零。另查部署状态和最终无参数 URL；缓存未刷新时在合理范围内重试，避免反复提交。最后从公开入口在独立浏览器实际完成一个用户流程。
