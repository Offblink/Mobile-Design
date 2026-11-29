# mobile-design

**自家签名交互 + 三套移动端设计语言的纯静态组件库** —— Blinvo Design、Material 3 Expressive（Android）、iOS 原生 UI、iOS 26 Liquid Glass。

纯 HTML/CSS/JS，**零构建、零依赖、无需服务器**：双击任意 `index.html` 就能在浏览器里看效果（`file://` 直接可用）。

| Blinvo Design | Android · Material 3 Expressive | iOS · 原生（无玻璃） | iOS 26 · Liquid Glass |
| :---: | :---: | :---: | :---: |
| ![Blinvo Design](docs/screenshots/blinvo-design.png) | ![Android](docs/screenshots/android-m3.png) | ![iOS](docs/screenshots/ios-native.png) | ![Glass](docs/screenshots/liquid-glass.png) |

## 为什么是这四个

- **Blinvo Design**：自家签名交互，不从任何现成设计语言借来——整页缩放转场，以及二维相册 / 一维列表两版涂抹多选。
- **Material 3 Expressive**：弹簧物理（12 条 damping/stiffness token，采样成 CSS `linear()`）、35 个形状 + 形变、30 个 type style（含 emphasized）、10 级角半径、48 色角色、新组件（ButtonGroup、FAB menu、Split button、Toolbar、Wavy progress、Loading indicator、Expressive slider、形状形变装载器）。
- **iOS 原生**：HIG 骨架——大标题、inset grouped 列表、内嵌分隔线、实心栏 + 发丝线、单一强调色。刻意**全程 0 个 `backdrop-filter`**。
- **Liquid Glass**：两层纪律（玻璃只属于浮在内容上的控件层，内容层永远不透明）、Regular/Clear 变体、35% 压暗层、scroll-edge 渐隐带、滚动最小化 Tab 条、Reduce Transparency 不透明回退，以及**真正的光学层**——SDF 折射、色散、边缘亮线。

## 快速开始

```bash
git clone <this-repo>
```

双击 `index.html` 打开组件总览，点任意卡片进入单组件 demo。或部署到任意静态托管（GitHub Pages 直接可用）。

## 组件清单

### `components/blinvo-design/` — 3 个

自家签名交互，源自本机自有项目，不属于任何设计语言家族。

| 组件 | 说明 |
|---|---|
| `zoom-transition` | 缩放展示：点缩略图/相册入口整页放大进入，返回缩回原格 |
| `paint-select-grid` | 涂抹多选 · 相册网格：锚点到笔尖整段翻转，斜拖跨行全选 |
| `paint-select-list` | 涂抹多选 · 列表：长按卡片进多选，折返换段 + 贴边自动滚动连选 |

### `components/android-m3/` — 12 个

| 组件 | 说明 |
|---|---|
| `spring-switch` | M3 开关：knob 弹簧位移、轨道色临界阻尼不回弹 |
| `button-group` | 连接式分段按钮（替代 SegmentedButton） |
| `fab-menu` | 圆角方块 FAB 展开为弹簧菜单（替代堆叠小 FAB） |
| `morph-loader` | 形状形变装载器（替代圆形 spinner） |
| `nav-pill-bar` | 底部导航 + 弹射平移的胶囊指示器 + 页面平移切页 |
| `expressive-card` | Hero moment 卡片：形变 + 色移 + 强调字重同帧联动 |
| `shape-gallery` | **35 形状库 + 角半径 10 级**：官方只在 Figma/Compose 提供，这里落成等点数 `clip-path`，换 class 即形变 |
| `split-button` | **Split button**：主操作 + 菜单，2dp 缝、内侧角按尺寸分档，旋转走 standard 动效方案 |
| `toolbar` | **Toolbar**：浮动 / 停靠 / 垂直三变体，替代过时的 bottom app bar |
| `loading-indicator` | **Loading indicator**：官方 7 形状序列 + `Spring(200,.6)` 形变 + 双旋转 |
| `wavy-progress` | **Wavy progress**：线性/环形 × 确定/不确定 × 4/8/12dp 粗细 + 4dp 停止点 |
| `expressive-slider` | **Expressive slider**：XS–XL 五档尺寸、内侧图标、停止点吸附、按下变窄的手柄 |

### `components/ios-native/` — 6 个

| 组件 | 说明 |
|---|---|
| `large-title-header` | 状态栏 + 导航行 + 34pt 大标题 |
| `segmented-control` | 白色 thumb 弹性滑动的分段控件 |
| `ios-switch` | 51×31 系统绿开关 |
| `inset-grouped-list` | 圆角分组卡 + 图标方块 + 57px 内嵌分隔线 |
| `tab-bar-solid` | 实心 Tab 栏（非玻璃的正确画法） |
| `bottom-sheet` | 从触发处弹起的实心面板 + 纯色遮罩 |

### `components/liquid-glass/` — 6 个

| 组件 | 说明 |
|---|---|
| `glass-toolbar` | 浮动玻璃工具条，唯一着色按钮；含 Reduce Transparency / 反例演示开关 |
| `glass-tab-bar` | 玻璃底栏，向下滚动最小化、回滚展开 |
| `glass-fab` | 玻璃圆形操作钮 |
| `clear-variant-bar` | 压在照片上的 Clear 玻璃 + 35% 压暗层 |
| `scroll-edge` | 内容撞向玻璃条时的渐隐带 |
| `lens-refraction` | **液态玻璃的光学层**：SDF 圆角矩形 + 逆幂斜剖面 → 边缘压缩环；RGB 三通道不同折射量 → 光谱边纹；双瓣角度亮线 → 镜面高光。canvas 逐像素复刻 AGSL 透镜管线 |

## Agent Skills（实现配方）

`skills/` 放可直接交给编码 Agent 的落地配方：不是静态组件，不进 `index.html` 画廊，但和组件共用同一套 token 与动效纪律。

| Skill | 内容 |
|---|---|
| [`android-letter-directory`](skills/android-letter-directory/SKILL.md) | 通讯录式 A–Z/# 分组列表 + 27 槽字母索引 + 吸顶字母条 + 可编辑详情表格；含 M3 尺寸/颜色/动效规格、REST 契约、实现骨架、7 个实测坑与验收清单 |

## 项目结构

```
mobile-design/
├── index.html                 # 组件总览
├── shared/
│   ├── tokens.css             # 设计 token：12 弹簧 / 角半径 10 级 / 30 type style / M3 角色色 / iOS 调色 / Glass 配方
│   ├── shapes.css             # 35 形状的 clip-path polygon（由 tools/gen_shapes.py 生成）
│   ├── frame.css              # demo 页舞台（手机外壳 + 说明栏）
│   └── glass.css              # 玻璃基础类（Regular/Clear/35% 压暗/无障碍回退）
├── tools/
│   ├── gen_shapes.py          # 形状 SVG 路径 → 等点数 clip-path（--check 校验一致性）
│   ├── shape-paths.json       # 34 个形状的贝塞尔路径（400×400；ClamShell 由 Compose 定义复刻）
│   └── gen_springs.py         # damping+stiffness → CSS linear() 缓动串
├── components/
│   ├── blinvo-design/<name>/  # index.html + style.css (+ script.js)
│   ├── android-m3/<name>/
│   ├── ios-native/<name>/
│   └── liquid-glass/<name>/
├── skills/
│   └── android-letter-directory/
│       └── SKILL.md           # 通讯录式列表 + 可编辑表格的 Agent 实现配方
└── docs/screenshots/
```

**每个组件一个目录、一个 demo 页**：组件的样式与行为只依赖自己的 `style.css`/`script.js` 和 `shared/` 的 token / 形状文件，拷走即用。

## 约定

- **动效双轨**：位移/尺寸/形变走 spatial spring（可过冲）；颜色/透明度走 effects spring（damping 恒为 1.0，绝不回弹）。早期组件用别名 `--spring` / `--damped`；新组件用完整 token `--spring-{expressive|standard}-{fast|default|slow}-{spatial|effects}`（配套 `-dur`）。**唯一例外**：页面级转场 `zoom-transition` 走 `fast_out_slow_in`——整页缩放回弹越过 100% 再回落读起来像故障。
- **弹簧是真弹簧**：token 值来自 Compose 的 damping/stiffness，由 `tools/gen_springs.py` 把阶跃响应采样成 CSS `linear()`（最多 32 个 stop），过冲是算出来的，不是手调 bezier。
- **形状可形变**：`shared/shapes.css` 里 35 个形状都是**同一套 96 个点**的 `clip-path:polygon()`。因此两个形状之间换 class 就是一次合法的 clip-path 插值——形变不需要 JS 逐帧。
- **无障碍**：`shared/tokens.css` 内置 `prefers-reduced-motion` 降级；Liquid Glass 组件支持 `body.reduce-transparency` 不透明回退。
- **file:// 安全**：不用 ES modules、不用 `fetch`、不引 CDN——所以没有服务器也能跑。

## 形状库为什么自己做

M3 Expressive 的 35 形状官方只随 **Figma Design Kit** 与 Compose `MaterialShapes` 发布，**Web 端没有实现**（规格原话）。`tools/gen_shapes.py` 把每条贝塞尔按弧长重采样成 96 点、归一化到 0–100%，于是：

- 点数一致 → `clip-path` 可直接插值（形变免费）
- 百分比坐标 → 形状随盒子缩放，不锁死尺寸
- 纯 CSS、`file://` 可用，无图片、无运行时依赖

官方 35 个里 **ClamShell** 在 m3e 的路径集里缺失（它压根不是 SVG 资源），改从 androidx 的 `MaterialShapes.clamShell()`（Apache-2.0）复刻：3 个顶点 + 镜像重复成 10 个顶点，再按 `CornerRounding(0.159 / 0.140)` 把每个圆角换成圆弧的三次贝塞尔。`hexagon` 保留为额外形状，它不在官方 35 清单里。

## 液态玻璃的光学层从哪来

`lens-refraction` 不是「加个 blur 再叠白色渐变」，而是把 iOS 26 液态玻璃真正弯曲背景的那一层按物理模型算出来的。公式与默认值取自 [QWEA0/Liquid-Glass-Android](https://github.com/QWEA0/Liquid-Glass-Android)（MIT）v2 的 AGSL 透镜管线：

| 环节 | 做法 |
|---|---|
| 形状 | 圆角矩形 SDF；覆盖率 `clamp(0.5 − d/1.5)` 做 1.5px 抗锯齿 |
| 法线 | SDF 数值梯度归一化 |
| 厚度剖面 | `t = clamp(−d/bevel, 0, 1)`；`falloff > 0` 时 `slope = ((1+4t)^−p − 5^−p)/(1 − 5^−p)`（`k = bevel/4`、`p = 2`），否则平方斜面 `(1−t)²` |
| 折射 | `offset = n · (−1) · slope · refract`——沿法线**向内**采样，边缘是下方内容的压缩镜像（与 iOS 一致） |
| 色散 | `R = c + off·(1 − 0.12·slope)`、`B = c + off·(1 + 0.12·slope)` |
| 亮线 | `dot(N, −L)` 两道对称瓣、`pow 4.5`，2px 贴边线 + ≤6px 的 `pow 1.5` 辉光 |
| 小控件 | `adaptiveLensScale`：`bevel ≤ 0.3×短边`、`refract ≤ 0.7×短边`（<110 再乘 `短边/110`）、亮线带 `≤ 0.05×短边` |

**没搬的**：AGSL runtime shader 与 C++/NEON 模糊栈（Web 没有对应运行时）、双形状 smin 融合、按压液态凸起、陀螺仪光源（这里换成指针方向）。另外官方点名的坑也一并保留了：**折射只在高频背景上可见**，所以 demo 特意做了「同一套参数压在平滑渐变上」的对照。

## 设计依据

设计规则、形状路径与光学参数来自七个开源仓库，组件代码为原创实现：

- [hamen/material-3-skill](https://github.com/hamen/material-3-skill)（MIT）— Material 3 token/组件/合规
- [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) — Apple HIG 与 Liquid Glass 规则
- [ivan-magda/mobile-design-skills](https://github.com/ivan-magda/mobile-design-skills)（MIT）— iOS 26 / M3 Expressive 生成工艺与反模式清单
- [lnkiai/m3e-canvas](https://github.com/lnkiai/m3e-canvas)（MIT，10.9k★）— loading indicator 的 7 形状形变模型与 Spring 积分器
- [matraic/m3e](https://github.com/matraic/m3e)（MIT）— 35 形状的 SVG 路径与 spring→`linear()` 缓存策略
- [abhixv/google-m3-expressive-design-skill](https://github.com/abhixv/google-m3-expressive-design-skill)（MIT）— 精确 token 表（damping/stiffness、type scale、split button 内侧角、slider 五档尺寸）
- [QWEA0/Liquid-Glass-Android](https://github.com/QWEA0/Liquid-Glass-Android)（MIT）— 液态玻璃的 SDF 折射/色散/亮线模型与默认参数（AGSL 管线公式）

**Blinvo Design 不在上述来源里**——它不提取设计规则，而是把本机自有项目的交互原样移植成 Web：

| 组件 | 源头 | 对应实现 |
|---|---|---|
| `zoom-transition` | [Offblink/Prism](https://github.com/Offblink/Prism) | `Ui.rectOnScreen` / `Ui.zoomIn` / `Ui.shrinkFinish` |
| `paint-select-grid` | [Offblink/Prism](https://github.com/Offblink/Prism) | `PhotoAdapter.bindPaint` / `paintAt` |
| `paint-select-list` | [Offblink/Spore-Mobile](https://github.com/Offblink/Spore-Mobile) | `assets/web/record.js` 长按进多选 / `paintTo` / 边界自动滚动 |

## License

[MIT](LICENSE)
