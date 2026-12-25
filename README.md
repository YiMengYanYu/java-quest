# Java 闯关 · 20 关完整版

> 让 AI 写代码，让你看懂代码。  
> 非商业学习项目 · 无需注册 · 没有后端 · 进度只留在此浏览器

这是一个纯静态的 Java 闯关学习网站：**20 关全部制作完成**，每一关都是同样的完整规格，不用注册，不依赖服务器。

**在线访问：<https://yimengyanyu.github.io/java-quest/>**

---

## 界面预览

| 首页 · 桌面 | 关卡地图 · 桌面 |
|---|---|
| ![首页桌面版](docs/screenshots/home-desktop.png) | ![关卡地图](docs/screenshots/map-desktop.png) |

| 小练习 · 手机 | 通关结算 |
|---|---|
| ![手机端小练习](docs/screenshots/practice-mobile.png) | ![通关结算](docs/screenshots/celebration-desktop.png) |

更多截图在 `docs/screenshots/`。

---

## 1. 这一版能玩到什么

- **20 关完整内容**：初识 Java → 变量与运算符 → 选择结构 → 循环 → 数组 → 类与对象 → 方法 → 对象数组 → String → 封装 → 继承 → 多态 → 抽象类与接口 → 异常 → 集合 → 实用类 → IO → 多线程。每关都有情境导入、知识讲解（代码 + 图解）、小练习、审查 AI 代码、Boss 关。
- **240 道题**：每关 9 道闯关题（5 道练习 + 1 道 AI 审查 + 3 步 Boss）与 3 道跳关题，全部 20 关合计 240 题。题型覆盖预测输出、找 Bug、代码填空、代码排序、解释为什么、单选、多选。
- **完整反馈阶梯**：普通题答错后先自动给提示，再展开思路，最后才展示答案与解析。开放题“解释为什么”改用**要点自评**：先写自己的解释，再对照清晰 rubric 逐条确认，不再靠关键词猜对错。
- **顺序解锁 + 跳关测试**：默认按 1 → 20 顺序解锁；关卡地图可以对任意关卡发起 3 题跳关测试，3 题全部独立答对即点亮该关，并继续解锁下一关。
- **游戏化**：每关 150 XP，合计 3000 XP；1—3 星评价；6 枚徽章；关卡地图；错题本；复习关；通关结算。
- **学习档案**：进度持久化在 `localStorage`，支持导出 JSON、导入 JSON、重置。
- **体验**：Mantine 8 组件库；手机与桌面响应式布局；浅色 / 深色模式；Java 代码高亮与一键复制；移动端底部导航；键盘与读屏基础语义。
- **Java 8 基线**：所有可运行示例、预测输出的标准程序、code 排序 / 填空还原后的程序，都用真实 **OpenJDK 8u514** 编译运行验证过。

---

## 2. 本地预览

环境要求：**Node.js 20.19+**（建议 22 LTS）与 **pnpm 11**。

### 方式 A：开发服务器（边改边看）

```powershell
cd java-quest
pnpm install
pnpm dev
```

浏览器打开终端提示的地址，默认是 <http://localhost:5173/>。

### 方式 B：构建后预览（推荐验收用）

```powershell
cd java-quest
pnpm install
pnpm build
pnpm preview
```

浏览器打开 <http://localhost:4173/>。构建产物在 `dist/`，全部是静态文件。

> 本机当前已经装好依赖，预览服务正在 <http://127.0.0.1:4173/> 运行；直接打开即可。  
> 如果 `pnpm` 没有直接出现在 PATH 中，按你机器上安装 pnpm 的方式替换命令即可。

---

## 3. 验收路线

1. 首页 → “开始第 1 关” → 情境导入 → 知识讲解 → 小练习。
2. 在“代码排序”里随便点几行：行首缩进会保留，组装区按真实代码格式化显示，不再全部贴左。
3. 故意答错一题，观察“提示 → 思路 → 答案”的顺序、经验值没有被扣掉，错题进入错题本。
4. “解释为什么”题：写完解释、提交，即出现**参考答案 + 3 条要点清单**；逐条勾选你确实覆盖的要点，再点“完成自评，记入已掌握”。修改答案后需要重新勾选；这里不做关键词自动判分。
5. “审查 AI 代码”题 → Boss 关过三道门 → 通关结算；再点亮第 1 关，第 2 关自动解锁。
6. 关卡地图：点“跳关测试”，任选一关；3 题全对即点亮，失败页可“再测一次”。锁定的关卡也能从预览弹窗直接发起本关跳关测试。
7. 去错题本 → 复习关，把一道错题答对，看它变成“已掌握”。
8. 右上角切深色模式；点经验值徽章打开“学习档案”，导出 JSON、重置、再导入恢复。
9. 用手机宽度（或真机）检查首页、地图、关卡与小练习。

---

## 4. 内容在哪里改

章节内容与页面代码分开存放：

| 文件 | 用途 |
|---|---|
| `src/content/course.json` | 站点信息、6 枚徽章、20 关的标题 / 定位 / 主题 / 前置 / 章节编号 |
| `src/content/level-01.json` … `level-20.json` | 每关的全部学习内容、题目、提示、思路、答案与解析 |
| `CONTENT_GUIDE.md` | 给内容作者的写作与校验规范 |

### 4.1 关卡编号与缺章

按确认的方案，关卡按制作顺序从 1 排到 20；缺少且不影响后续学习的原笔记章节直接跳过。

| 网站关卡 | 主题 | 原笔记 |
|---:|---|---|
| 7 | 数组 | 基础篇 · 第八章 |
| 8 | 类与对象 | 基础篇 · 第十一章 |
| 9 | 方法 | 基础篇 · 第十二章 |
| 10 | 有参方法与对象数组 | 基础篇 · 第十四章 |
| 11 | String 字符串 | 基础篇 · 第十五章 |
| 16 | 异常 | 面向对象篇 · 第六章 |
| 17 | 集合框架 | 面向对象篇 · 第七章 |
| 18 | 实用类 | 面向对象篇 · 第八章 |
| 19 | IO 流 | 面向对象篇 · 第九章 |
| 20 | 多线程 | 面向对象篇 · 第十章 |

`course.json` 用 `chapterRef` 显示连续编号，用 `sourceChapter` 保留原笔记章节，便于对照。第 1 关与其余未列出的关卡，两者一致。

### 4.2 每关的结构

- `story` / `concept`：由 `blocks` 组成，支持 `paragraph`、`heading`、`list`、`code`、`terminal`、`callout`、`flow`、`anatomy`、`table`、`pitfalls`、`takeaways`、`quote`。
- `practice.exercises`：恰好 5 题，五种指定题型各一。
- `aiReview.exercise`：审查 AI 代码（5 选多）。
- `boss.steps`：3 道 Boss 门，依次为单选、排序、多选。
- `placement.exercises`：3 道跳关单选；全部独立答对才通过，查看答案不计入通过。
- 每题都有 `hint`、`insight`、`answer`、`explanation`；`short-answer` 另有 3 条 `rubric` 与 `referenceAnswer`。
- 每关 XP 固定为 **150**：情境 5 + 讲解 10 + 练习 5×15 + AI 20 + Boss 15+15+10。

行内文本里，反引号渲染为行内代码，`**加粗**` 渲染为粗体；其余按纯文本渲染，不执行 HTML。

新增关卡时，把 JSON 放在 `src/content/level-XX.json`，并在 `course.json` 登记；`src/lib/content.ts` 会用 `import.meta.glob` 自动加载所有 `level-*.json`。

### 4.3 自检命令

```powershell
# 单关结构检查
node scripts/validate-level.mjs 7

# 全部 20 关结构、XP、题目 ID 唯一性等
pnpm validate:content
```

---

## 5. 规则与数据

### 经验值

- 每关：情境导入 5 XP；知识讲解 10 XP；5 道小练习各 15 XP；AI 审查 20 XP；Boss 关 15 + 15 + 10 = 40 XP。合计 **150 XP / 关**，20 关 3000 XP。
- 答错一次、答错多次、用提示，都不扣经验；再次答对仍得本题满额。
- 点“查看答案与解析”完成普通题：按该题 XP 的 40% 记经验（15 → 6，20 → 8，10 → 4）。
- “解释为什么”题完成要点自评：得本题全额 XP，并记为已掌握；自评过程不按“看答案”降星。
- 通过某关跳关测试：直接获得该关 150 XP。
- 重做、回看已通关内容不多发经验；导入档案按文件里的记录恢复。

### 星级

- 只看普通题是否点过“查看答案与解析”：零题 → 3 星；1—2 题 → 2 星；3 题及以上 → 1 星。
- 答错与使用提示不扣星；开放题自评不扣星；跳关通过固定 3 星。
- 通关后星级冻结；回看或重做保持原样。

### 徽章（6 枚）

| 徽章 | 条件 |
|---|---|
| 启程者 | 完成任意一关的情境导入（跳关通过不计） |
| Hello, Java! | 完成第 1 关（正常通关或跳关测试通过） |
| AI 侦察兵 | 在任意一关的“审查 AI 代码”中第一次提交就答对 |
| 错题清道夫 | 在复习关成功收服至少 1 道错题 |
| 跳关测试员 | 通过任意一关的跳关测试 |
| 三星学徒 | 以三星评价完成任意一关（正常通关或跳关测试通过） |

### 本地进度

- 存储键：`java-quest-progress-v1`（`localStorage`）。
- 导出格式：`{ app: "java-quest", schemaVersion: 1, exportedAt, progress }`。
- 导入时会校验版本、关卡、题目 ID、题型结构与数值范围，未知内容会被丢弃；导入前会确认是否覆盖当前档案。
- 本站没有账号和后端；清除浏览器站点数据会清除本机进度，建议定期导出 JSON 备份。
- 除字体与脚本静态资源外，网站运行时不发起业务网络请求。

---

## 6. 验证与测试

### 6.1 内容结构校验

```powershell
pnpm validate:content
```

当前结果：**20 关全部通过；共 240 道题、1220 个故事 / 讲解 block；全部题目 ID 唯一；每关 150 XP。**

### 6.2 Java 8 实测

需要一个真实的 JDK 8，并设置 `JAVA8_HOME`：

```powershell
$env:JAVA8_HOME = "C:\path\to\jdk8"
pnpm validate:java
```

校验脚本会先确认 `javac` 版本是 `1.8.x`，然后验证：Level 1 的完整示例与重构程序；全 20 关每一道 `predict-output` 的程序实际输出；所有 `concept` 里的 `.java` 代码块编译；Level 1 的 `printLine`、文件名大小写错误按预期编译失败；Boss 第 3 题里“可变参数 main 仍是合法 Java 8 入口”等。

当前工作区真实结果：**161 项检查全部通过，OpenJDK 1.8.0_514**。

### 6.3 浏览器端到端检查（核心机制）

终端 A：

```powershell
pnpm preview
```

终端 B：

```powershell
pnpm test:e2e
```

默认使用本机 Chrome；其他环境可设 `CHROME_PATH`，或用 `E2E_BASE_URL` 指向其他预览地址。共 **26 项检查**：完整通关、五种练习、三级反馈、要点自评、AI 审查、Boss、结算、地图与徽章、深色模式、导出 / 重置 / 导入、错题本、复习关、跳关失败与重试通过、手机端无横向溢出及一道手机端答题。

### 6.4 全部 20 关自动通关测试

先让 `pnpm preview` 运行在 4173，再执行：

```powershell
pnpm test:e2e:all
```

脚本读取 20 关 JSON，在真实浏览器里按顺序完成情境、讲解、每关 9 道题与三步 Boss，验证每关结算、三星、XP 累加与最后的地图状态。当前结果：**20 关全部通关，180 道闯关题被自动答对，累计 3000 XP，每关 3 星，无控制台错误**。运行约 3—4 分钟。

---

## 7. 部署到 GitHub Pages（免费）

项目已包含 `.github/workflows/deploy.yml`：

1. 在 GitHub 创建一个公开仓库，把 `java-quest` 目录里的内容推送到 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment**，把 **Source** 设为 **GitHub Actions**。
3. 推送后，Actions 会执行内容校验、构建并部署；完成后在同一页面拿到公开网址。

说明：

- `vite.config.ts` 使用 `base: './'`，资源走相对路径；路由使用 `HashRouter`，所以仓库部署在 `https://用户名.github.io/仓库名/` 子路径下也能直接打开与刷新。
- 工作流在构建前运行 `validate:content`，不运行 Java 8 校验（GitHub 托管 runner 没有预装 JDK 8；如需要，可自行加 Temurin 8 步骤并设置 `JAVA8_HOME`）。
- 也可以把 `pnpm build` 得到的 `dist/` 上传到任何静态托管：GitHub Pages、Cloudflare Pages、Netlify、Vercel，或校内静态空间。全程没有后端依赖。

---

## 8. 本轮的三个体验修正

1. **代码排序保留缩进**：排序区与候选区都使用 `white-space: pre-wrap` 与等宽字体，真实的前导空格不再被 HTML 折叠；组装区用 `data-line-id` 绑定每一行，重复的 `}` 也不会混淆。
2. **`printLine` 替代 `printIn` 案例**：不再用 `printIn` / `println` 依赖字形分辨的字母差异做考点。新案例是 `printLine`（全拼）与标准缩写 `println`，区别明确；并引导学生用 IDE 补全与编译器验证。
3. **“解释为什么”改为要点自评**：没有大模型也能可靠评价开放解释——每题给出 3 条清晰要点、提示与参考答案；学生提交解释后逐条自评，勾全才能完成。系统不再用关键词列表猜测对错，因此同义改写、不同语序不会被误判；改答案后自动清空勾选，避免旧答案继续生效。它不承诺替代人工评分，但能把“我到底有没有说到点上”变成可检查的清单。

其他内容制作原则：

- 以原笔记为主线，保留“果香小铺”等轻松语境；原笔记错误按审阅稿逐章改正；新补充知识标 **「补充」/「补充 · 版本」**。
- 只教 Java 8 可验证的内容；Java 9+ / 11+ / 14+ / 17+ / 21+ 写法必须标版本，且只作补充，不进入必答。
- 本版没有加入“在网页里运行 Java”或“AI 助教”。如果以后要加：在线运行需要独立后端 + 容器沙箱与限流，AI 助教需要服务端代理与密钥托管；API Key 不入前端。方案、费用、滥用与风险应在制作前单独评审。

---

## 9. 技术栈与目录

- **React 19** + **TypeScript 5.9** + **Vite 7**
- **Mantine 8** 组件库 + Lucide 图标 + Prism / prism-react-renderer 代码高亮
- 本地字体：Space Grotesk（拉丁 / 数字）、JetBrains Mono（代码），中文使用系统字体
- HashRouter；纯静态构建；`import.meta.glob` 加载 20 关 JSON

```
java-quest/
├─ .github/workflows/deploy.yml   # GitHub Pages 自动部署
├─ public/favicon.svg
├─ scripts/
│  ├─ validate-level.mjs          # 单关结构自检
│  ├─ validate-content.mjs        # 20 关总校验
│  ├─ validate-java.mjs           # Java 8 编译 / 运行校验
│  ├─ e2e-check.mjs               # 核心机制端到端检查
│  └─ e2e-all-levels.mjs          # 20 关自动通关
├─ src/
│  ├─ components/                 # 页面外壳、代码、题目、弹层、庆祝等
│  ├─ content/                    # ★ 课程总览 + 20 关内容 JSON
│  ├─ lib/                        # 内容加载、顺序解锁、进度状态机、类型
│  ├─ pages/                      # 首页、地图、关卡、复习、错题、徽章
│  ├─ styles/app.css              # 主题与响应式样式
│  ├─ App.tsx / main.tsx / theme.ts
├─ docs/screenshots/              # 界面截图
├─ CONTENT_GUIDE.md               # 内容制作规范
├─ README.md
├─ index.html / package.json / pnpm-lock.yaml / pnpm-workspace.yaml
└─ vite.config.ts / tsconfig.json
```

依赖版本固定在 `package.json` 与 `pnpm-lock.yaml`；`pnpm-workspace.yaml` 中只允许 `esbuild` 的安装脚本，用于 Vite 构建。
