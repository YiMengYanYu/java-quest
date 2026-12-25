# 关卡内容制作规范（给内容作者）

目标：为 `java-quest` 制作可上线的一整关 JSON。**只写你负责的 `src/content/level-XX.json`**，不要修改其他文件。完成前必须让下面的校验命令通过，并确保所有示例在 Java 8 下成立。

## 必读参考

- `src/content/level-01.json`：完整标准样例（语气、信息密度、题型、提示层级）。
- `src/content/course.json`：你负责关卡的 `id` / `title` / `part` / `chapterRef` / `accent` / `topics`，必须一字不差地用进关卡 JSON。
- 上一级目录的 `Java闯关学习网站-笔记审阅与章节大纲.md`：找到你负责章节的“错误、过时内容、缺漏与修改建议”，优先采用其中纠正后的讲法。
- `src/components/Icon.tsx` 的 `iconMap`：所有 `icon` 只能使用这里已有的名字。

## 硬性结构（每关完全一致）

- 顶层字段：`schemaVersion`(1)、`id`、`part`、`chapterRef`、`title`、`headline`、`intro`、`minutes`、`xp`(150)、`difficulty`、`accent`、`objectives`(4 个 `{icon,title,text}`)、`story`、`concept`、`practice`、`aiReview`、`boss`、`placement`。
- **XP 固定**：`story.xp=5`、`concept.xp=10`、5 道 `practice` 各 15、`aiReview.exercise.xp=20`、`boss.steps` 的 XP 依次为 `15,15,10`，总 `xp=150`。
- **阶段命名**：kicker 依次使用 `01 · 情境导入`、`02 · 知识讲解`、`03 · 小练习`、`04 · 审查 AI 代码`、`05 · Boss 关`。
- `story`：`kicker,title,xp,blocks`；至少 7 个 block，含：AI 或新手代码场景（`code`，可故意有错）、`flow` 路线、`callout` 学习约定（答错不扣分、提示→思路→答案）、版本说明。建议保留 `quote`。
- `concept`：`kicker,title,subtitle,xp,blocks`；至少 12 个 block，且至少包含：4 个 `heading`、1 个 `flow` 或 `anatomy`、1 个 `table`、2 个 `callout`（信息/提示/警告）、1 个 `pitfalls` 或 `anatomy`、1 个 `takeaways`、可运行 `code`。知识必须讲对，按 Java 8 验证。
- `practice.exercises`：恰好 5 题，各 15 XP，五种题型各一：
  1. `predict-output`：完整可运行 public 类；`answer` 是**逐行字符串数组**，与 Java 8 实际输出一致（末尾换行忽略）；`filename` 与 public 类同名；可选 `acceptableAnswers`（字符串数组，每个是整段输出）。
  2. `find-bug`：`codeLines` ≥3，`correctLines` 为 1 起始行号数组；除目标错误外无其他编译错误。
  3. `fill-blank`：`template` ≥3 行、空位写成 `{{1}}` 形式；`blanks` ≥2、`bank` 为去重词库且大于空位数；填完的代码是完整 Java 8 程序，能编译运行。
  4. `order-lines`：代码排序，必须保留真实缩进（至少一行以 2 个以上空格开头）；`lines` ≥4，`correctOrder` 为 id 顺序；按正确顺序拼接应可编译。
  5. `short-answer`：**不要使用 keywords/forbiddenKeywords 自动判分**。必须提供 `rubric`（3 条清晰要点：`{id,label,hint}`）和 `referenceAnswer`（参考答案）。`answer` 也用一句完整参考答案，`explanation` 充分解释。页面会让学生先写解释，再对照要点自评；措辞不同但意思覆盖即算掌握。
- `aiReview.exercise`：必须是 `multi-choice`、20 XP；`aiClaim`（AI 的保证）、`filename`、完整 `code`、5 个选项 A–E、至少 2 个正确项（建议 2 个）、`hint/insight/answer/explanation`。错误要清楚、可验证、与本章知识直接相关；避免依赖字形/字体的坑（例如 printIn 与 println），也避免“错得过于明显”的纯拼写题作为唯一问题。
- `boss.steps`：恰好 3 步，顺序固定：`single-choice`(15 XP)、`order-lines`(15 XP)、`multi-choice`(10 XP)。第三步至少 4 个选项、2–4 个正确项。都要有完整提示/思路/答案/解析。
- `placement`：`title,intro,exercises`；`intro` 必须包含“3 题全部独立答对”；恰好 3 道 `single-choice`（各 0 XP），每题 4 个选项；覆盖本关最核心的概念与常见错误；题目难度可略高于练习。
- 所有 exercise 的 `id` 在**全站唯一**，必须由你负责的关卡号做前缀：`l02-predict`、`l02-bug`、`l02-fill`、`l02-order`、`l02-why`、`l02-ai`、`l02-boss-1..3`、`l02-place-1..3`（把 02 换成你的关卡号，两位数字）。
- 所有题目都要有 `title,prompt,hint,insight,answer,explanation`。`hint` 只给方向；`insight` 拆开推理；`answer` 给结论；`explanation` 讲清原因与排除项。

## Block 类型

`paragraph`（`text`, 可选 `lead`）、`heading`（`text`, `anchor`）、`list`（`items`, 可选 `ordered`）、`code`（`filename,language,code[]`）、`terminal`（`title,transcript[]`）、`callout`（`tone:info|tip|warn|success`, `title,text`, 可选 `badge`）、`flow`（`steps:[{icon,title,subtitle}]`, `caption`）、`anatomy`（`items:[{token,label,desc}]`）、`table`（`headers,rows`）、`pitfalls`（`items:[{icon,title,text,fix}]`）、`takeaways`（`items[]`）、`quote`（`text,source`）。
`code` 的 `code` 必须是字符串数组（不要用含 `\n` 的单个字符串）；`terminal` 的 `transcript` 是 `{kind:"command",text}` / `{kind:"output",lines:[...]}` / `{kind:"comment",text}` 的数组。
行内文字可用反引号 `code` 与 `**加粗**`；不要写 HTML。

## 内容要求

- 以对应原笔记为主线，保留“果香小铺”等轻松语境；使用“笔记里的错误已修正”的正确讲法。凡是原笔记没有、你新增的知识，要在 `callout.badge` 或括号里标 **补充**；版本相关内容标 **补充 · 版本**。
- 只教 **Java 8** 能验证的内容。出现 Java 9+ / 11+ / 14+ / 17+ / 21+ 的写法时必须明确版本，且只作补充，不作为必考答案。
- 绝不把原笔记的错误带进来；特别参考审阅稿逐章修订。不要使用 `printIn` / `println` 字形差异做考点；要讲标准方法名时用 `printLine` 之类的明确拼写错误。
- 代码片段：`concept` 里的 `.java` 代码块必须是完整可编译类（public 类名=文件名）；`story` 里可故意留错，`aiReview` 可故意留错；练习里的 `predict-output` 必须完整且输出可验证；`fill-blank` 填好后可以运行；`order-lines` 排好后可以运行。不要出现伪代码。
- 难度：成人零基础到进阶；每个知识点都要在练习、AI 审查或 Boss 中有一次应用；至少 2 道题击中本关最容易错的地方。
- 语气：短段落、具体、鼓励；不堆术语；避免空话。level-01 的长度与信息密度作为目标，不缩水。

## 校验与自测

在 `java-quest` 目录执行：

```powershell
node scripts/validate-level.mjs 02
```

会检查结构、字段、XP、题型、rubric、缩进要求、id 唯一性、完整 Java 类约束等。

**Java 8 自测**：本机 JDK 8 位于 `D:\deepseek工作区\笔记\_tools\jdk8\jdk8u514-b01\bin`（`javac.exe` / `java.exe`）。对你写的每个 `predict-output`、`concept` 的 `.java` 代码块、`fill-blank` 填好后的代码、`order-lines` 排好后的代码，分别用 `javac -encoding UTF-8` 编译、用 `java -Dfile.encoding=UTF-8` 运行，确认预期输出。若环境变量 `JAVA8_HOME` 已设，也可运行 `pnpm validate:java` 检查已有 Level 1 的示例。只用 Java 8 语法与 API。

完成后请报告：创建了哪些文件、`validate-level` 输出、Java 8 自测覆盖了哪些示例。
