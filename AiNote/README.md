# AiNote · 学习笔记索引

本目录只放 LLM 应用 / Agent 开发这条学习路线的笔记。目录编号与学习计划阶段对应，方便对照。

## 用途约定（目录规则）

> **`AiNote/` 只用来整理 AI 相关技术文档**：概念笔记、原理、工具使用手册、踩坑记录。

- 不属于 AI 主线的内容（学习计划、进度跟踪、可运行代码、学习 / 编写过程记录、周复盘）不放在本目录，统一归仓库根的 `learning/`。
- `python/`（根级，Python 环境与依赖管理）与 `7.工具与安装/`（ollama、pgvector 等）下的非 AI 工具笔记，仅作为 AI 学习路线的配套环境 / 工具保留，不扩展与 AI 无关的通用主题。
- 学习过程与个人编写记录先写进 `learning/各阶段/notes/`，沉淀成可复用的技术文档后再迁入本目录。

## 目录说明

| 目录 | 放什么 | 对应计划 |
|------|--------|----------|
| `1.基础` | 核心概念、行业认知、产品分类 | 阶段 0 |
| `2.Prompt工程` | Prompt 结构、流式输出、结构化输出、工具调用 | 阶段 1 |
| `3.RAG` | 解析分块、Embedding、检索重排、评估 | 阶段 2 |
| `4.Skill编写` | Skill 四篇：目录骨架、开发手册、工程模板、npx skills | 全程 |
| `5.Agent与Workflow` | Workflow 编排、ReAct、MCP（见 `MCP/` 子目录）、记忆 | 阶段 3 |
| `6.工程化部署` | FastAPI、部署、监控、成本与安全 | 阶段 4 |
| `7.工具与安装` | 环境配置、软件安装；含 `ollama/`、`pgvector/`、`chromDB/` | 全程 |
| `python` | Python 环境与依赖管理（Conda、pip、uv、geopandas 等）；AI 学习的配套语言笔记 | 全程 |
| `OpenAI` | OpenAI Python SDK 与兼容端点接口文档 | 阶段 1 起 |

### 图片资源

笔记截图放在**笔记所在目录下的 `img/` 子目录**，引用写成 `./img/安装.png`（必须带 `./` 前缀，否则 Vite 会把文件名当成 npm 包名导致构建失败）。

## 笔记索引

> 按目录分组，点击直接跳转。`_待补充_` 表示该阶段目录已建好、笔记尚未迁入。

### 1.基础（阶段 0）

- [入门必懂 AI 核心概念大全](1.基础/1.AI%20核心概念大全.md)
- [大模型核心概念讲解](1.基础/2.大模型核心概念讲解.md)
- [AI 模型功能分类清单](1.基础/3.模型功能分类清单.md)
- [2026 全球 AI 技术栈汇总文档](1.基础/4.AI相关的产品分类.md)
- [AI 应用产品（AI 编程工具）](1.基础/5.AI应用产品.md)

### 2.Prompt工程（阶段 1）

- [Prompt 工程编写手册](2.Prompt工程/Prompt工程编写手册.md)

### 3.RAG（阶段 2）

- [RAG 是什么](3.RAG/1.RAG%20是什么.md)
- [文档解析与分块](3.RAG/2.文档解析与分块.md)
- [Embedding 与向量库](3.RAG/3.Embedding与向量库.md)
- [检索与重排](3.RAG/4.检索与重排.md)
- [RAG 评估](3.RAG/5.RAG评估.md)

### 5.Agent与Workflow（阶段 3）

**MCP/**

- [MCP 是什么](5.Agent与Workflow/MCP/1.MCP是什么.md)
- [MCP 快速上手](5.Agent与Workflow/MCP/2.快速上手.md)
- [MCP 服务端开发（Python）](5.Agent与Workflow/MCP/3.服务端开发.md)

### 6.工程化部署（阶段 4）

_待补充_

### 7.工具与安装（全程）

**ollama/**

- [Ollama 安装](7.工具与安装/ollama/安装.md)
- [Ollama 使用手册](7.工具与安装/ollama/使用手册.md)

**vLLM/**

- [vLLM 安装](7.工具与安装/vLLM/安装.md)
- [vLLM 使用手册](7.工具与安装/vLLM/使用手册.md)

**pgvector/**

- [pgvector 安装](7.工具与安装/pgvector/安装.md)
- [pgvector 使用手册](7.工具与安装/pgvector/使用手册.md)
- （另有 `pgvector安装.md` 为早期草稿，内容已并入 `安装.md`）

**chromDB/**（按官方文档章节组织，代码块支持 Python / TypeScript / Rust 切换）

- Overview：[Introduction](7.工具与安装/chromDB/1.Overview/1.Introduction.md) / [Getting Started](7.工具与安装/chromDB/1.Overview/2.Getting%20Started.md)
- Run Chroma：[Chroma Clients](7.工具与安装/chromDB/2.Run%20Chroma/1.Chroma%20Clients.md) / [Client-Server Mode](7.工具与安装/chromDB/2.Run%20Chroma/2.Client-Server%20Mode.md)
- Collections：[Manage Collections](7.工具与安装/chromDB/3.Collections/1.Manage%20Collections.md) / [Add Data](7.工具与安装/chromDB/3.Collections/2.Add%20Data.md) / [Update Data](7.工具与安装/chromDB/3.Collections/3.Update%20Data.md) / [Conditional Transactions](7.工具与安装/chromDB/3.Collections/4.Conditional%20Transactions.md) / [Delete Data](7.工具与安装/chromDB/3.Collections/5.Delete%20Data.md) / [Configure Collections](7.工具与安装/chromDB/3.Collections/6.Configure%20Collections.md)
- Querying Collections：[Query and Get](7.工具与安装/chromDB/4.Querying%20Collections/1.Query%20and%20Get.md) / [Metadata Filtering](7.工具与安装/chromDB/4.Querying%20Collections/2.Metadata%20Filtering.md) / [Full Text Search](7.工具与安装/chromDB/4.Querying%20Collections/3.Full%20Text%20Search.md)
- Embeddings：[Embedding Functions](7.工具与安装/chromDB/5.Embeddings/1.Embedding%20Functions.md) / [Multimodal Embeddings](7.工具与安装/chromDB/5.Embeddings/2.Multimodal%20Embeddings.md)
- CLI：[Installing the CLI](7.工具与安装/chromDB/6.CLI/1.Installing%20the%20CLI.md) / [Run a Chroma Server](7.工具与安装/chromDB/6.CLI/2.Run%20a%20Chroma%20Server.md) / [Browse Collections](7.工具与安装/chromDB/6.CLI/3.Data%20Management/1.Browse%20Collections.md) / [Copy Collections](7.工具与安装/chromDB/6.CLI/3.Data%20Management/2.Copy%20Collections.md) / [DB Management](7.工具与安装/chromDB/6.CLI/3.Data%20Management/3.DB%20Management.md) / [Vacuum](7.工具与安装/chromDB/6.CLI/3.Data%20Management/4.Vacuum.md) / [Repair HNSW Configuration](7.工具与安装/chromDB/6.CLI/3.Data%20Management/5.Repair%20HNSW%20Configuration.md) / [Login](7.工具与安装/chromDB/6.CLI/4.Cloud/1.Login.md) / [Profile Management](7.工具与安装/chromDB/6.CLI/4.Cloud/2.Profile%20Management.md) / [Sample Apps](7.工具与安装/chromDB/6.CLI/5.Other/1.Sample%20Apps.md) / [Update](7.工具与安装/chromDB/6.CLI/5.Other/2.Update.md)

### python（全程）

- 总索引：[Python 环境与依赖管理](python/Python-setup.md)
- 语言语法手册：[Python 使用手册](python/使用手册.md)
- 选型参考：[Conda / pip / uv 包管理工具比较](python/包管理工具/包管理工具比较.md)

- 包管理工具：[Conda 安装](python/包管理工具/Conda/安装.md) / [Conda 使用手册](python/包管理工具/Conda/使用手册.md) / [pip 安装](python/包管理工具/pip/安装.md) / [pip 使用手册](python/包管理工具/pip/使用手册.md) / [uv 安装](python/包管理工具/uv/安装.md) / [uv 使用手册](python/包管理工具/uv/使用手册.md)
- 常用包：[GeoPandas](python/常用包/geopandas.md)
- 功能模块：[批量读取 shp 文件](python/功能模块/批量读取shp文件.md)

### 4.Skill编写（全程）

- [1. Skill 开发手册](4.Skill编写/1.Skill%20开发手册.md)
- [2. Skill 工程模板](4.Skill编写/2.Skill%20工程模板.md)
- [3. Trae SKILL 编写手册](4.Skill编写/3.Trae%20SKILL%20编写手册.md)
- [4. npx skills 使用手册](4.Skill编写/4.npx%20skills%20使用手册.md)

### OpenAI（阶段 1 起）

- 总索引：[OpenAI 手册](OpenAI/1.OpenAI手册.md)
- 接口文档：[chat-completions](OpenAI/2.chat-completions.md) / [responses](OpenAI/3.responses.md) / [embeddings](OpenAI/4.embeddings.md) / [images](OpenAI/5.images.md) / [audio](OpenAI/6.audio.md) / [files-and-fine-tuning](OpenAI/7.files-and-fine-tuning.md) / [models](OpenAI/8.models.md)
- 编写约定：`.trae/skills/editor-ainote/references/OpenAI文档编写规范.md`（规范只服务写作，不在本目录、不上站点）

### 模板

笔记模板不再放在本目录，已随编辑器技能迁移到 `.trae/skills/editor-ainote/references/文档通用模板.md`。

## 命名约定

- 概念笔记：`概念名.md`，例如 `Token与上下文窗口.md`
- 实践记录：`场景-问题.md`，例如 `RAG-检索召回低.md`
- 周复盘：`2026-W49.md`，按 ISO 周编号
- 文件名用中文，**不加日期前缀**；日期写在笔记内部，靠 git 记录版本

## 笔记模板

新建笔记时从 `.trae/skills/editor-ainote/references/文档通用模板.md` 复制一份，按结构填写：

- **一句话**：这个概念解决什么问题
- **关键点**：3–5 条，能直接用的
- **代码/示例**：可运行的最小片段
- **我的理解**：用自己的话复述，写不出来说明还没懂
- **疑问**：待查清单

## 写作原则

1. 一篇笔记只讲一件事，超过 500 行就拆分
2. 只记「能马上用的三条」，不抄文档原文
3. 踩坑记录必须写清：现象 → 原因 → 解法 → 如何避免
4. 每周复盘回答三个问题：学会了什么、卡在哪、下周补什么
