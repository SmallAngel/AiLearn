---
alwaysApply: true
---

# AiLearn 项目约定（始终生效）

## 目录职责

- **`AiNote/` 只用来整理 AI 相关技术文档**（概念 / 原理 / 使用手册 / 踩坑）。不属于 AI 主线的内容（学习计划、进度跟踪、可运行代码、学习 / 编写过程记录、周复盘）一律放到仓库根的 `learning/`，不要写进 AiNote。
- **`learning/`** 是学习路线根目录：阶段计划统一放 `learning/0.plan/`（一个阶段一篇，含目标、学什么、验收、避坑、每周笔记记录），周学习资料放 `learning/0.plan/stageN/week*.md`；每个 `stageN/` 只放代码，固定两个子目录：`practice/`（学习过程代码，按周建 `w1-xxx/`）与 `deliverable/`（本阶段提交物）。`learning/README.md` 只放总览与导航。
- **`stageN/` 下按项目分包**：`practice/` 里一周一个子目录（如 `stage1/practice/w1-prompt/`），`deliverable/` 里放该项目提交物（如 `stage0/deliverable/`、`stage3/deliverable/react-agent/`），不在阶段根目录平铺脚本。
- `AiNote/python/`（根级，Python 环境与依赖管理）与 `AiNote/7.工具与安装/`（ollama、pgvector 等）下的非 AI 工具笔记，仅作为 AI 学习路线的配套保留，不扩展与 AI 无关的通用主题。

## 文档与命名

- 目录统一用 `AiNote` 大小写命名，避免 Linux 环境下路径不匹配。
- 同一主题只保留一处完整说明，不重复内容；交叉引用一律指向唯一出处。
- 文本文档中的**代码块要有较强可读性**：示例尽量完整可运行（补全必要的导入 / 变量），关键行用行尾注释说明作用或预期输出，不用 `pass` 等无意义占位，避免过长的单行代码。
- 新增图片放在笔记所在目录下的 `img/` 子目录，引用写成 `./img/xxx.png`（必须带 `./` 前缀），移动笔记时 `img/` 要一起移动。

## 工作流

- 修改文件后**不自动 git 提交**，等待用户审核后由用户手动提交。
- 文档里出现的命令 / 环境变量必须先核对（如 `uv` 对照本机 `uv --help` 或官方文档），不写未经验证的指令。
