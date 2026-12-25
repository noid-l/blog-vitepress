# AGENTS.md

本文件为 AI 编码助手在此仓库工作时的通用指引，ZCode、Claude Code、Codex、Kimi 等工具均会读取；`CLAUDE.md` 是指向本文件的软链接。

## Project Overview

个人博客站点的 VitePress 实现，域名 www.myls.top。文章直接在 `docs/posts/` 维护。

技术栈：VitePress 2.0.0-alpha.21 + Tailwind CSS 4.3.5 + Vue 3 + TypeScript 7 + Oxlint + Oxfmt + @vue/content-mapper。

## Commands

```bash
bun run dev           # 开发服务器（localhost:5173）
bun run build         # 完整构建（VitePress 清空并重建产物 → RSS → Pagefind）
bun run preview       # 预览构建产物
bun run clean         # 手动清理构建产物
bun run typecheck     # tsc -b --runExternalCode，检查 .ts、.vue 模板与 Markdown 模板（含文章）
bun run lint          # Oxlint 代码检查
bun run lint:fix      # Oxlint 自动修复
bun run format        # Oxfmt 格式化全部代码
bun run format:check  # Oxfmt 检查格式（CI 用）
```

**注意**: Pagefind 搜索索引和 RSS feed 在 VitePress `buildEnd` 钩子中生成，搜索功能只在 `build` 后的 `preview` 中可用，`dev` 模式下不可用。

**注意**: 构建时由 Vite 内置的 `emptyOutDir` 清空 `dist`（VitePress 默认已开启）。不要再用 `buildStart` 钩子清理产物——该钩子在 `dev` 启动时同样会触发，会把现成的 `dist` 删掉。

**注意**: 包管理器只用 bun，本地与 ESA 构建都执行 `bun install --frozen-lockfile`，仓库里只保留 `bun.lock`。改了依赖后要一并提交更新后的 `bun.lock`；只要声明的变化会改变解析结果（新增包、换版本、删依赖），锁文件没更新时 ESA 构建就会直接失败。

**注意**: 站点元数据（URL、标题、描述、GA ID）只在 `site.ts` 维护。Vite 的根目录是 `docs/`，项目根目录的 `.env` 不会被加载，不要用环境变量配置站点。

## Architecture

```
docs/
├── .vitepress/
│   ├── config.mts          # VitePress 主配置（导航、SEO、vite 字段、RSS/Pagefind buildEnd hook）
│   ├── site.ts             # 站点元数据（URL、标题、描述），被 config 和 RSS 共用
│   ├── env.d.ts            # *.vue 模块声明 + 全局注册组件的 GlobalComponents 类型
│   ├── rss.ts              # buildEnd 钩子生成 feed.xml
│   ├── pagefind.ts         # buildEnd 钩子生成全文搜索索引
│   ├── data/
│   │   └── posts.data.ts   # VitePress content loader，扫描 posts/*.md 生成 PostItem[]
│   └── theme/
│       ├── index.ts        # 扩展默认主题，注册全局 Vue 组件
│       ├── style.css       # Tailwind 导入 + VitePress 变量覆盖 + 自定义布局类
│       └── components/     # Vue 组件
│           ├── HeroFeatured.vue   # 首页最新文章展示卡
│           ├── HomePosts.vue      # 首页文章列表（取前6篇）
│           ├── PostCard.vue       # 文章卡片（用于列表/标签页）
│           └── PagefindSearch.vue # Pagefind 搜索 UI 封装
├── posts/                  # 博客文章（直接在此维护）
├── index.md                # 首页
├── tags.md                 # 标签聚合页
├── search.md               # 搜索页
└── about.md                # 关于页
```

### 数据流

1. `posts.data.ts` 用 `createContentLoader('posts/*.md')` 扫描文章目录
2. 文章 frontmatter 格式: `title`, `date`, `tags[]`, `description`, `cover`(可选)
3. 数据按日期降序排列，通过 `import { data as posts }` 在 .md 和 .vue 中使用
4. 标签页 (`tags.md`) 和文章列表页 (`posts/index.md`) 都直接消费此数据

### 样式系统

- Tailwind CSS 4 通过 `@tailwindcss/vite` 插件集成，在 `style.css` 中用 `@import "tailwindcss"` 导入
- VitePress 主题变量在 `:root` 和 `.dark` 中覆盖
- 自定义布局类（`.home-shell`, `.post-card`, `.hero-box` 等）用 Tailwind `@apply` 定义
- Pagefind 搜索通过 CSS 变量定制主题

### Vite 配置

Vite 相关配置写在 `config.mts` 的 `vite` 字段里，只保留 VitePress 没有接管的部分：

- `plugins`: `@tailwindcss/vite`、`vitepress-plugin-llms`
- `server.warmup.clientFiles`: 开发服务器启动时预转换 `docs/.vitepress/theme/**/*.{ts,vue}`
- `build.chunkSizeWarningLimit: 700`: 默认 500 kB，mermaid 主 chunk 按需懒加载、约 640 kB，会稳定触发告警

`build.target`、`minify`、`cssMinify`、`emptyOutDir`、分块策略等均用默认值，其中后两项由 VitePress 接管，不要覆盖。

## TypeScript 配置

采用 Vite 官方 vue-ts 模板（`create-vite` 的 `template-vue-ts`）的三文件结构：

- `tsconfig.json` — 解决方案文件，只通过 `references` 引用下面两个子项目
- `tsconfig.app.json` — 浏览器端：`docs/.vitepress/theme/**`、`env.d.ts` 和全部 Markdown（`docs/**/*.md`），继承 `@vue/tsconfig/tsconfig.dom.json`
- `tsconfig.node.json` — 构建脚本端：`config.mts`、`rss.ts`、`pagefind.ts`、`site.ts`、`data/**`

类型检查由 TypeScript 7 的 `tsc` 配合 `@vue/content-mapper`（Vue Language Tools v4）完成：`tsconfig.app.json` 里的 `contentMappers` 把 `.vue` 和 VitePress Markdown 映射成 TypeScript 可检查的代码。不再使用 vue-tsc——它依赖 TS 6 及以下的 JS 编译器，在 TS 7 上无法启动。

约定：

- `tsc` 必须带 `--runExternalCode`，否则不会加载 content mapper
- 相对导入必须写全 `.ts` 扩展名（如 `import { SITE_URL } from "./site.ts"`）。Vite 8 构建时会对无扩展名导入告警，未来的 `configLoader: 'native'` 也依赖它
- 通过 `app.component()` 全局注册的组件，要在 `env.d.ts` 的 `GlobalComponents` 里登记，否则模板（包括 Markdown 里的）使用会报 TS2339
- Markdown 页面和文章里的 `{{ }}`、组件、props 都按 VitePress 的实际行为校验；纯文本中的花括号要加 `v-pre`
- `@vue/content-mapper` 是 alpha 版本，精确锁定。升级时执行 `bun add -d --exact @vue/content-mapper@alpha` 后重跑 `bun run typecheck`；新出现的报错先查 language-tools 仓库里以 `content-mapper:` 开头的 issue

## Adding a New Post

在 `docs/posts/` 下创建 `YYYY-MM-DD-slug.md`，frontmatter 模板：

```yaml
---
title: 文章标题
date: YYYY-MM-DD
tags:
  - tag1
  - tag2
description: 文章摘要
---
```

## Key Dependencies

- **vitepress**: 2.0.0-alpha.21 — 精确锁定 alpha 版本（内置 Vite 8 + Oxc）
- **tailwindcss** + **@tailwindcss/vite**: ^4.3.5 — Tailwind v4
- **pagefind**: ^1.6.0 — 静态全文搜索
- **rss**: ^1.2.2 — RSS feed 生成
- **zod**: ^4.6.7 — 运行时数据验证
- **gray-matter**: ^4.0.3 — frontmatter 解析
- **oxlint**: ^1.99.0 — Rust 代码检查（Vite 8 生态推荐）
- **oxfmt**: ^0.84.0 — Rust 代码格式化（Vite 8 生态推荐）
- **typescript**: ~7.1.2 — TS 7 原生编译器；`@vue/content-mapper` 要求 7.1 及以上
- **@vue/content-mapper**: 4.0.0-alpha.19（精确锁定）— Vue Language Tools v4，让 `tsc` 直接检查 `.vue` 与 Markdown 模板
- **@vue/tsconfig**: ^0.9.1 — Vite 官方 vue-ts 模板使用的 tsconfig 基座
- **mermaid** + **vitepress-plugin-mermaid**: ^11.17.2 / ^2.0.17 — Markdown Mermaid 图表渲染（插件 peer 仅支持 mermaid 10/11，暂不能升 12+）
- **vitepress-plugin-llms**: ^1.15.0 — 构建期自动生成 llms.txt 和 llms-full.txt

## Deployment

`esa.jsonc` 配置 ESA 部署：`bun install --frozen-lockfile` 安装依赖，`bun run build` 构建，产物目录为 `docs/.vitepress/dist`，使用 SPA 模式 (`notFoundStrategy: "singlePageApplication"`)。

推送到 `main` 后 ESA 自动构建并发布，约 3 分钟上线。bun 构建已于 2026-12-25 线上验证，产物哈希与本地构建一致。确认是否上线：请求本地 `dist/index.html` 里的新资源 URL（如 `/assets/app.<hash>.js`），返回 JavaScript 即已发布；首页 HTML 可能被边缘缓存，不能作为依据。若 ESA 构建失败，可临时把这两项改回 `npm install` 与 `npm run build`（已验证可行，但 npm 会自行解析依赖，不复现锁文件版本）。
