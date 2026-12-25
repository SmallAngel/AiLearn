---
name: update-docs
description: Keep the AiNote VitePress site in docs-site in sync with AiNote markdown, covering sidebar, index page, dead links, and build checks. Use when asked to update, rebuild, or verify the docs site, 更新文档站, or 同步 AiNote 到文档站. Do not use for writing new AI notes.
agent_created: true
---

# 更新 AiNote 文档站

站点是 `docs-site/`（VitePress 1.6），文档源是 `AiNote/`。两者通过 `docs-site/docs` 这个**目录联接（junction）**连在一起，文档不复制、不改路径。依赖统一用 **npm** 管理（锁文件是 `package-lock.json`）。**不要用 pnpm**：它的隔离布局和 `preserveSymlinks` + 目录联接冲突，换成 hoisted 后优势全无，还多出 esbuild 脚本拦截等问题。

## 职责边界

- 内容只在 `AiNote/**/*.md` 里改，**不要**在 `docs-site/docs/` 下写文件（那是联接，写进去等于写 AiNote）。
- `docs-site/` 只放站点配置、依赖、构建产物；不要往 `AiNote/` 里塞 `package.json` 或 `.vitepress`。
- 改完不自动 git 提交，等用户确认。

## 标准流程

改完 `AiNote` 里的 md 之后依次执行：

1. **同步首页索引**。`AiNote/README.md` 经 `rewrites` 变成站点首页，新增/重命名/删除笔记时必须同步更新其中的「笔记索引」小节，否则首页有死链或漏项。
2. **修死链**。`ignoreDeadLinks` 已固定为 `false`，`npm run build` 会直接列出所有死链并以非零码退出。按报错逐个改 `AiNote` 里的相对链接；确实需要放行时（例如指向仓库外的文件）才临时改成 `true`，但优先改成纯文本路径而不是关检查。
3. **构建验证**：`cd docs-site; npm run build`，必须出现 `build complete`，页面数应为「md 数量 + 1（首页）」左右。
4. **人工验收**：`npm run preview`，至少打开首页、一个中文带空格的路由、一个含图片的页面，确认 200 且内容不是原始 markdown。

只改文字、不动文件结构时，第 1 步可跳过，但第 3 步不能省。

## 不需要改的东西

- **侧边栏**：`config.mts` 构建时扫描 `AiNote` 目录自动生成，新增 md、新增子目录都会自动出现。空目录不显示（例如 `6.工程化部署`）。
  - 如果本地 `dev` 服务已在运行，**新增文件或修改文件名后需要重启 `npm run dev`**，侧边栏与路由才会刷新。
- **路由**：文件路径即 URL，中文和空格由 `encodeURI` 处理，例如 `/3.RAG/1.RAG%20是什么`。
- **排序**：按 `zh-CN` + `numeric` 自然排序，`2.xxx` 排在 `10.xxx` 前面，靠文件名前缀控制顺序。
- **图表操作栏**：mermaid 图的缩放 / 拖拽 / 全屏由 `theme/mermaid-zoom.ts` 自动挂到 `.mermaid` 容器上，样式在 `theme/custom.css`，新增页面无需手动加按钮。

## 常见故障

| 现象 | 原因 | 处理 |
|------|------|------|
| `Rollup failed to resolve import "vue/server-renderer"` | `docs` 联接缺失，或 md 落在站点根之外 | 跑 `npm run link`；确认 `config.mts` 中 `srcDir: './docs'` 且 `vite.resolve.preserveSymlinks: true` |
| 页面存在但侧边栏为空 | `docs` 联接指向了错误目标 | 删除 `docs-site/docs` 后重新 `npm run link`，用 `Get-Item docs` 确认 Target 是真实的 `AiNote` |
| `ERR_PNPM_*` / `WARN Moving ... to node_modules/.ignored` | 误用了 pnpm | 删掉 `node_modules`、`pnpm-lock.yaml`，用 `npm install` 重装 |
| `Cannot find package '@vue/shared'` 等模块找不到 | node_modules 不完整（安装中断或混用包管理器） | 删掉 `node_modules` 后 `npm install` |
| dev 报 `does not provide an export named 'default'`（如 fastdom） | mermaid 未被预构建，ESM 直接引用了 CJS 包 | 删 `node_modules/.vite` 重启；`config.mts` 的 `optimizeDeps.include` 已含 `mermaid`、`fastdom` |
| 构建通过但首页链接 404 | `AiNote/README.md` 索引里的文件名已过期 | 修 README 中的相对链接，别在站点里补别名 |
| 图片不显示 | md 里用了绝对路径或错误的上溯层数 | 统一相对 `python/assets/md_imge/`，层数见 `AiNote/README.md` 的图片约定 |

## 验收标准

- `npm run build` 输出 `build complete`，无死链（`ignoreDeadLinks` 保持 `false`）。
- `npm run preview` 下首页、任一中文路由、含图片页面均返回 200 且正文已渲染为 HTML。
- `AiNote/README.md` 索引与实际文件一一对应。
