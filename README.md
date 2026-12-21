# 纸牌游戏合集 · for my love

一个可以直接在手机或电脑浏览器里玩的单机扑克牌游戏合集，包含王八阵与七层塔。深绿色牌桌、纯 CSS 绘制的扑克牌、无后端、无外部图片资源。

## 本地运行

需要 Node.js 20 以上，推荐 Node.js 22 LTS。

```bash
npm install
npm run dev
```

终端会输出本地地址，通常是 `http://localhost:5173/`。

## 常用命令

```bash
npm run dev        # 本地开发
npm run test       # 运行核心规则测试并退出
npm run build      # 类型检查 + 生产构建
npm run preview    # 预览生产构建
```

## 已实现功能

- 游戏大厅，可从列表进入不同的单人纸牌游戏
- 王八阵：54 张扑克牌，Fisher-Yates 洗牌，每张牌唯一 ID
- 中心 4×4 / 3×3 / 2×2 / 1 叠阵，外围 8 个三张牌堆
- 严格的叠压关系：所有直接压牌移除后才自动翻牌
- 同点数不限花色配对；大小王互配；王不能配普通牌
- 严格模式 / 窥牌模式，开局时选择，中途不可切换
- 窥牌查看候选牌直接压着的下一层，标注相对位置与是否仍不会解锁
- 提示、撤销、重玩本局、新游戏、规则说明
- 卡局判断只依据当前可操作明牌，开局卡局也不会偷偷重洗
- 胜利庆祝动效：Canvas 彩带、爱心粒子、成绩卡和「再来一局」
- 欢迎页、`for my love`、牌局继续、退出放弃确认
- 本地统计：已开局、已通关、胜率、最佳用时、最少步数、卡局、放弃
- localStorage 牌局缓存与统计缓存，命名空间包含应用和仓库路径
- 每次都把移出的两张牌按点击顺序压入 `removalStack`，为后续占卜玩法预留数据
- 七层塔：52 张牌组成七层金字塔，前六层背面朝上，底层明牌；移除承托牌后逐层翻开
- 七层塔：A=1、J=11、Q=12，K 可单独移除；翻牌列按顺序展示，相邻或两端配对，两端牌也可与牌塔配对，可回收一次
- 七层塔独立主页：支持继续牌局、玩法说明及本地牌局记录；通关复用彩带与爱心庆祝动画
- 两款游戏的洗牌、发牌、翻牌及胜负音效均由 Web Audio API 实时合成

## 项目结构

```text
src/
├── game/
│   ├── pyramid.ts       # 七层塔的发牌、覆盖关系、配对与胜负规则
│   ├── pyramid.test.ts  # 七层塔核心规则测试
│   ├── pyramidStats.ts  # 七层塔本地牌局记录
│   ├── types.ts          # 牌、牌局、移出记录等类型
│   ├── deck.ts           # 牌组创建与洗牌
│   ├── layout.ts         # 牌阵坐标与叠压关系
│   ├── rules.ts          # 可操作、配对、自动翻牌、胜负判断
│   ├── peek.ts           # 窥牌候选与下一层信息
│   ├── session.ts        # 新局、选牌、消除、撤销、移出栈
│   ├── stats.ts          # 统计与最佳记录
│   ├── storage.ts        # localStorage 序列化与校验
│   ├── format.ts         # 显示格式化
│   └── *.test.ts         # 核心规则测试
├── components/           # 牌阵、七层塔、弹层、庆祝动效、操作面板
├── screens/
│   ├── GameLibraryScreen.tsx
│   └── WelcomeScreen.tsx
├── App.tsx               # 页面流转与交互编排
└── styles.css
```

核心规则与 UI 分离，UI 不负责判断叠压或配对。

## 移出牌栈（为后续占卜预留）

`session.removalStack` 按消除顺序保存每组牌：

```ts
{
  seq: 1,
  cardIds: ['spade-A', 'heart-A'],
  cards: [/* 两张牌的原始牌面、发牌序号、区域、层级、位置 */],
  removedAt: 1234567890
}
```

- 数组尾部是最新移出的牌，符合压栈语义
- 一对牌按玩家点击顺序记录
- 撤销会同步弹出最后一条
- 重玩本局、新游戏会清空
- 刷新后随牌局一起恢复
- 全清后展开为完整的 54 张牌序，可直接供未来的占卜模块消费

## 本地存档说明

- 牌局和统计使用两个独立的 localStorage key
- key 中包含 `import.meta.env.BASE_URL`，同一 `github.io` 域名下的不同项目不会互相覆盖
- 牌局存档损坏时会清理牌局但保留统计
- 统计存档损坏时会重置统计但保留牌局
- 存档只保存在当前浏览器，不会跨设备同步

## 部署到 GitHub Pages（新手步骤）

这个项目是纯静态站点，不需要购买服务器，也不需要自定义域名。

### 1. 创建仓库

在 GitHub 创建一个仓库，免费账户建议使用 **Public** 仓库。

### 2. 推送代码到 main

在本地项目目录执行：

```bash
git init
git add .
git commit -m "feat: 王八阵"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

请确保推送内容包含 `.github/workflows/deploy.yml` 和 `package-lock.json`。

### 3. 开启 Pages

打开仓库的 **Settings → Pages → Build and deployment**，把 **Source** 选择为 **GitHub Actions**。

### 4. 等待自动部署

推送到 `main` 后，仓库的 **Actions** 页面会自动运行 `Deploy to GitHub Pages`：

1. 安装依赖
2. 运行核心规则测试
3. 生产构建
4. 上传 `dist`
5. 发布到 GitHub Pages

测试或构建失败时不会继续部署。

### 5. 访问网站

部署成功后，访问地址通常是：

```text
https://<你的用户名>.github.io/<仓库名>/
```

如果仓库名本身是 `<你的用户名>.github.io`，地址就是：

```text
https://<你的用户名>.github.io/
```

Actions 的部署步骤里也会显示最终 URL。

### 6. 后续更新

修改代码后推送到 `main`，工作流会自动重新测试、构建并更新网站。

### 7. 首次部署失败怎么办

先确认已经完成 **Settings → Pages → Source = GitHub Actions**。然后打开 **Actions**，选择 `Deploy to GitHub Pages`，点击 **Run workflow** 手动重跑，或进入失败记录点击 **Re-run all jobs**。

### 8. 出现 404 或资源加载失败

重点检查：

1. Pages 的 Source 是否为 **GitHub Actions**。
2. 仓库名与 Vite base 是否一致。工作流日志里的 `Resolve Vite base` 步骤会打印实际 base：
   - 普通项目仓库：`/<仓库名>/`
   - `<用户名>.github.io` 用户站点：`/`
3. 是否通过了测试和构建，`dist` 是否成功上传。
4. 浏览器开发者工具 Network 里 JS/CSS 请求路径是否正确。
5. 不要手动提交 `dist` 到 `gh-pages` 分支，本项目使用官方 Actions 部署方式。

## 说明

- 本项目没有后端 API，也不依赖远程图片、字体或第三方服务。
- 牌面、牌背、庆祝粒子均由 CSS / Canvas 绘制。
- 统计和牌局只保存在当前浏览器。
- 仓库里的部署配置已生成，但创建 GitHub 仓库、推送代码和开启 Pages 需要你本人操作。
- 如果没有实际执行线上部署，不能声称网站已经上线。

for my love.