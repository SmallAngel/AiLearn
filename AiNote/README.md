# AiNote · 学习笔记索引

本目录整理 AI 相关技术文档：概念、原理、工具手册、工程实践与踩坑。目录编号大致对应学习阶段，方便对照；文档面向通用开发者，不绑定个人学习进度。

## 用途约定（目录规则）

> **`AiNote/` 只用来整理 AI 相关技术文档**：概念笔记、原理、工具使用手册、踩坑记录。

- 不属于 AI 主线的内容（学习计划、进度跟踪、可运行代码、学习 / 编写过程记录、周复盘）不放在本目录，统一归仓库根的 `learning/`。
- `python/`（根级，Python 环境与依赖管理）、`typescript/`（根级，TypeScript / Node.js 环境、常用库包与开发手册）与 `7.工具与安装/`（ollama、pgvector 等）下的非 AI 工具笔记，仅作为 AI 学习路线的配套环境 / 工具保留，不扩展与 AI 无关的通用主题。
- 学习过程与个人编写记录先写进 `learning/各阶段/notes/`，沉淀成可复用的技术文档后再迁入本目录。

## 目录说明

| 目录 | 放什么 | 对应计划 |
|------|--------|----------|
| `1.基础` | 核心概念、行业认知、产品分类 | 阶段 0 |
| `2.Prompt工程` | Prompt 结构、流式输出、结构化输出、工具调用 | 阶段 1 |
| `3.RAG` | 解析分块、Embedding、检索重排、评估 | 阶段 2 |
| `4.Skill编写` | Skill 四篇：目录骨架、开发手册、工程模板、npx skills | 全程 |
| `5.Agent` | Agent 概念、工程开发、框架与协议选型、工具/MCP、记忆与上下文、安全护栏、评测与观测、多 Agent 编排、Workflow | 阶段 3 |
| `6.MCP` | MCP 协议、快速上手、服务端/客户端开发、工程实践与安全、应用场景与架构 | 阶段 3 |
| `6.工程化部署` | FastAPI、部署、监控、成本与安全 | 阶段 4 |
| `7.工具与安装` | 环境配置、软件安装；含 `ollama/`、`vLLM/`、`pgvector/`、`chromDB/` | 全程 |
| `python` | Python 环境与依赖管理（Conda、pip、uv、geopandas 等）、新手语法入门与开发规范 | 全程 |
| `typescript` | TypeScript / Node.js 环境、常用库包（Express 等）、功能模块与开发手册 | 全程 |
| `OpenAI` | OpenAI SDK 与兼容端点接口文档（参数以 Python 为主，示例支持 Python / TypeScript / Rust 切换） | 阶段 1 起 |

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

### 4.Skill编写（全程）

- [1. Skill 开发手册](4.Skill编写/1.Skill%20开发手册.md)
- [2. Skill 工程模板](4.Skill编写/2.Skill%20工程模板.md)
- [3. Trae SKILL 编写手册](4.Skill编写/3.Trae%20SKILL%20编写手册.md)
- [4. npx skills 使用手册](4.Skill编写/4.npx%20skills%20使用手册.md)

### 5.Agent（阶段 3）

- [1. Agent 是什么](5.Agent/1.Agent是什么.md)
- [2. Agent 工程开发手册](5.Agent/2.Agent工程开发手册.md)
- [3. Agent 框架与协议选型](5.Agent/3.Agent框架与协议选型.md)
- [4. Agent 工具与 MCP 集成](5.Agent/4.Agent工具与MCP集成.md)
- [5. Agent 记忆与上下文工程](5.Agent/5.Agent记忆与上下文工程.md)
- [6. Agent 安全与护栏](5.Agent/6.Agent安全与护栏.md)
- [7. Agent 评测与可观测性](5.Agent/7.Agent评测与可观测性.md)
- [8. 多 Agent 协作与编排](5.Agent/8.多Agent协作与编排.md)
- [Workflow 工程开发手册](5.Agent/Workflow/1.Workflow工程开发手册.md)

### 6.MCP

- [MCP 是什么](6.MCP/1.MCP是什么.md)
- [MCP 快速上手](6.MCP/2.快速上手.md)
- [MCP 服务端开发](6.MCP/3.服务端开发.md)
- [MCP 客户端开发](6.MCP/4.客户端开发.md)
- [MCP 工程实践与安全](6.MCP/5.工程实践与安全.md)
- [MCP 应用场景与架构](6.MCP/6.应用场景与架构.md)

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

- 概览：[简介](7.工具与安装/chromDB/1.概览/1.简介.md) / [快速开始](7.工具与安装/chromDB/1.概览/2.快速开始.md)
- 运行 Chroma：[Chroma 客户端](7.工具与安装/chromDB/2.运行Chroma/1.Chroma客户端.md) / [客户端-服务端模式](7.工具与安装/chromDB/2.运行Chroma/2.客户端-服务端模式.md)
- 集合：[集合管理（collection）](7.工具与安装/chromDB/3.集合/1.集合管理（collection）.md) / [添加数据](7.工具与安装/chromDB/3.集合/2.添加数据.md) / [更新数据](7.工具与安装/chromDB/3.集合/3.更新数据.md) / [条件事务](7.工具与安装/chromDB/3.集合/4.条件事务.md) / [删除数据](7.工具与安装/chromDB/3.集合/5.删除数据.md) / [配置集合](7.工具与安装/chromDB/3.集合/6.配置集合.md)
- 查询集合：[查询与获取](7.工具与安装/chromDB/4.查询集合/1.查询与获取.md) / [元数据过滤](7.工具与安装/chromDB/4.查询集合/2.元数据过滤.md) / [全文搜索](7.工具与安装/chromDB/4.查询集合/3.全文搜索.md)
- 向量化：[Embedding 函数](7.工具与安装/chromDB/5.向量化/1.Embedding函数.md) / [多模态 Embedding](7.工具与安装/chromDB/5.向量化/2.多模态Embedding.md)
- 命令行工具：[安装 CLI](7.工具与安装/chromDB/6.命令行工具/1.安装CLI.md) / [运行 Chroma 服务](7.工具与安装/chromDB/6.命令行工具/2.运行Chroma服务.md) / [浏览集合](7.工具与安装/chromDB/6.命令行工具/3.数据管理/1.浏览集合.md) / [复制集合](7.工具与安装/chromDB/6.命令行工具/3.数据管理/2.复制集合.md) / [数据库管理](7.工具与安装/chromDB/6.命令行工具/3.数据管理/3.数据库管理.md) / [清理压缩](7.工具与安装/chromDB/6.命令行工具/3.数据管理/4.清理压缩.md) / [修复 HNSW 配置](7.工具与安装/chromDB/6.命令行工具/3.数据管理/5.修复HNSW配置.md) / [登录](7.工具与安装/chromDB/6.命令行工具/4.云端/1.登录.md) / [配置管理](7.工具与安装/chromDB/6.命令行工具/4.云端/2.配置管理.md) / [示例应用](7.工具与安装/chromDB/6.命令行工具/5.其他/1.示例应用.md) / [更新](7.工具与安装/chromDB/6.命令行工具/5.其他/2.更新.md)
- Reference · 自托管：[服务端配置](7.工具与安装/chromDB/7.Reference/1.自托管Chroma/1.服务端配置.md)
- Reference · Python SDK：[客户端](7.工具与安装/chromDB/7.Reference/2.SDKs/1.Python/1.客户端.md) / [集合](7.工具与安装/chromDB/7.Reference/2.SDKs/1.Python/2.集合.md) / [Embedding 函数](7.工具与安装/chromDB/7.Reference/2.SDKs/1.Python/3.Embedding函数.md) / [搜索](7.工具与安装/chromDB/7.Reference/2.SDKs/1.Python/4.搜索.md) / [数据结构](7.工具与安装/chromDB/7.Reference/2.SDKs/1.Python/5.数据结构（Schema）.md) / [Where 过滤](7.工具与安装/chromDB/7.Reference/2.SDKs/1.Python/6.Where过滤.md)
- Reference · TypeScript SDK：[客户端](7.工具与安装/chromDB/7.Reference/2.SDKs/2.TypeScript/1.客户端.md) / [集合](7.工具与安装/chromDB/7.Reference/2.SDKs/2.TypeScript/2.集合.md) / [Embedding 函数](7.工具与安装/chromDB/7.Reference/2.SDKs/2.TypeScript/3.Embedding函数.md) / [搜索](7.工具与安装/chromDB/7.Reference/2.SDKs/2.TypeScript/4.搜索.md) / [数据结构](7.工具与安装/chromDB/7.Reference/2.SDKs/2.TypeScript/5.数据结构（Schema）.md) / [Where 过滤](7.工具与安装/chromDB/7.Reference/2.SDKs/2.TypeScript/6.Where过滤.md)

### python（全程）

- 总索引：[Python 环境、依赖与学习索引](python/Python-setup.md)
- 选型参考：[Conda / pip / uv 包管理工具比较](python/包管理工具/包管理工具比较.md)

- 包管理工具：[Conda 安装](python/包管理工具/Conda/安装.md) / [Conda 使用手册](python/包管理工具/Conda/使用手册.md) / [pip 安装](python/包管理工具/pip/安装.md) / [pip 使用手册](python/包管理工具/pip/使用手册.md) / [uv 安装](python/包管理工具/uv/安装.md) / [uv 使用手册](python/包管理工具/uv/使用手册.md)
- 常用包：[GeoPandas](python/常用包/geopandas.md)
- 功能模块：[批量读取 shp 文件](python/功能模块/批量读取shp文件.md)
- 新手语法与开发规范：
  - 入门语法：[1. 基础语法、变量与运算符](python/开发规范/1.基础语法、变量与运算符.md) / [2. 数据类型与内置方法](python/开发规范/2.数据类型与内置方法.md) / [3. 流程控制与推导式](python/开发规范/3.流程控制与推导式.md) / [4. 函数、模块与包](python/开发规范/4.函数、模块与包.md) / [5. 类与面向对象](python/开发规范/5.类与面向对象.md) / [6. 异常处理与日志](python/开发规范/6.异常处理与日志.md) / [7. 文件、JSON 与常用标准库](python/开发规范/7.文件、JSON%20与常用标准库.md)
  - 工程规范：[8. 编码风格（PEP 8）](python/开发规范/8.编码风格规范（PEP%208）.md) / [9. 命名与文档字符串](python/开发规范/9.命名与文档字符串规范.md) / [10. 类型注解](python/开发规范/10.类型注解规范.md) / [11. 项目结构与模块组织](python/开发规范/11.项目结构与模块组织规范.md) / [12. 测试与质量保障](python/开发规范/12.测试与质量保障规范.md) / [13. 依赖管理与打包](python/开发规范/13.依赖管理与打包规范.md) / [14. 安全编码](python/开发规范/14.安全编码规范.md)

### typescript（全程）

- 总索引：[TypeScript 简介与开发索引](typescript/简介.md)
- Node.js：[内置模块总览](typescript/nodeJS/内置模块.md)
  - 基础与语言层：[assert](typescript/nodeJS/1.基础与语言层/assert.md) / [assert/strict](typescript/nodeJS/1.基础与语言层/assert-strict.md) / [events](typescript/nodeJS/1.基础与语言层/events.md) / [util](typescript/nodeJS/1.基础与语言层/util.md) / [module](typescript/nodeJS/1.基础与语言层/module.md) / [vm](typescript/nodeJS/1.基础与语言层/vm.md) / [v8](typescript/nodeJS/1.基础与语言层/v8.md)
  - 进程、控制台与并发：[process](typescript/nodeJS/2.进程控制台与并发/process.md) / [console](typescript/nodeJS/2.进程控制台与并发/console.md) / [timers](typescript/nodeJS/2.进程控制台与并发/timers.md) / [timers/promises](typescript/nodeJS/2.进程控制台与并发/timers-promises.md) / [child_process](typescript/nodeJS/2.进程控制台与并发/child_process.md) / [cluster](typescript/nodeJS/2.进程控制台与并发/cluster.md) / [worker_threads](typescript/nodeJS/2.进程控制台与并发/worker_threads.md)
  - 二进制、编码、流与压缩：[buffer](typescript/nodeJS/3.二进制编码流与压缩/buffer.md) / [stream](typescript/nodeJS/3.二进制编码流与压缩/stream.md) / [stream/promises](typescript/nodeJS/3.二进制编码流与压缩/stream-promises.md) / [string_decoder](typescript/nodeJS/3.二进制编码流与压缩/string_decoder.md) / [zlib](typescript/nodeJS/3.二进制编码流与压缩/zlib.md)
  - 文件、路径与逐行读取：[fs](typescript/nodeJS/4.文件路径与逐行读取/fs.md) / [fs/promises](typescript/nodeJS/4.文件路径与逐行读取/fs-promises.md) / [path](typescript/nodeJS/4.文件路径与逐行读取/path.md) / [readline](typescript/nodeJS/4.文件路径与逐行读取/readline.md) / [readline/promises](typescript/nodeJS/4.文件路径与逐行读取/readline-promises.md)
  - 网络与 URL：[http](typescript/nodeJS/5.网络与URL/http.md) / [https](typescript/nodeJS/5.网络与URL/https.md) / [http2](typescript/nodeJS/5.网络与URL/http2.md) / [net](typescript/nodeJS/5.网络与URL/net.md) / [tls](typescript/nodeJS/5.网络与URL/tls.md) / [dgram](typescript/nodeJS/5.网络与URL/dgram.md) / [dns](typescript/nodeJS/5.网络与URL/dns.md) / [dns/promises](typescript/nodeJS/5.网络与URL/dns-promises.md) / [url](typescript/nodeJS/5.网络与URL/url.md) / [querystring](typescript/nodeJS/5.网络与URL/querystring.md)
  - 系统信息与加密：[os](typescript/nodeJS/6.系统信息与加密/os.md) / [tty](typescript/nodeJS/6.系统信息与加密/tty.md) / [crypto](typescript/nodeJS/6.系统信息与加密/crypto.md)
  - 测试、诊断与新版能力：[test](typescript/nodeJS/7.测试诊断与新版能力/test.md) / [perf_hooks](typescript/nodeJS/7.测试诊断与新版能力/perf_hooks.md) / [diagnostics_channel](typescript/nodeJS/7.测试诊断与新版能力/diagnostics_channel.md) / [async_hooks](typescript/nodeJS/7.测试诊断与新版能力/async_hooks.md) / [repl](typescript/nodeJS/7.测试诊断与新版能力/repl.md) / [wasi](typescript/nodeJS/7.测试诊断与新版能力/wasi.md) / [sqlite](typescript/nodeJS/7.测试诊断与新版能力/sqlite.md) / [sea](typescript/nodeJS/7.测试诊断与新版能力/sea.md) / [ffi](typescript/nodeJS/7.测试诊断与新版能力/ffi.md)
- 常用库包：[Node.js 服务常用库](typescript/常用库包/Node服务常用库.md)
- Express：[1. 安装](typescript/常用库包/express/1.安装.md) / [2. 应用与路由](typescript/常用库包/express/2.应用与路由.md) / [3. 请求与响应](typescript/常用库包/express/3.请求与响应.md) / [4. 中间件](typescript/常用库包/express/4.中间件.md) / [5. 错误处理](typescript/常用库包/express/5.错误处理.md) / [6. 鉴权与安全](typescript/常用库包/express/6.鉴权与安全.md) / [7. 测试与部署](typescript/常用库包/express/7.测试与部署.md) / [8. 全量API参考](typescript/常用库包/express/8.全量API参考.md)
- 功能模块：[SSE 流式接口](typescript/功能模块/SSE流式接口.md) / [文件上传与下载](typescript/功能模块/文件上传与下载.md)
- 开发手册：[1. TypeScript 基础与类型手册](typescript/开发手册/1.TypeScript基础与类型手册.md) / [2. Node.js 服务开发手册](typescript/开发手册/2.Node.js服务开发手册.md) / [3. 工程规范与质量保障](typescript/开发手册/3.工程规范与质量保障.md)

### OpenAI（阶段 1 起）

- 总索引：[OpenAI 手册](OpenAI/1.OpenAI手册.md)
- 接口文档：[chat-completions](OpenAI/2.chat-completions.md) / [responses](OpenAI/3.responses.md) / [embeddings](OpenAI/4.embeddings.md) / [images](OpenAI/5.images.md) / [audio](OpenAI/6.audio.md) / [files-and-fine-tuning](OpenAI/7.files-and-fine-tuning.md) / [models](OpenAI/8.models.md)
- 编写约定：`.trae/skills/editor-ainote/references/OpenAI文档编写规范.md`（规范只服务写作，不在本目录、不上站点）

### 模板

笔记模板不再放在本目录，已随编辑器技能迁移到 `.trae/skills/editor-ainote/references/文档通用模板.md`。

## 命名约定

- 概念笔记：`概念名.md`，例如 `Token与上下文窗口.md`
- 系列专题：`序号.标题.md`（如 `1.MCP是什么.md`），新增追加在末尾，不重排旧编号
- 工具手册：`安装.md`、`使用手册.md`；按官网章节组织的专题用中文目录名并保留关键英文术语
- 文件名用中文，**不加日期前缀**；日期写在笔记内部，靠 git 记录版本

## 笔记模板

新建笔记时从 `.trae/skills/editor-ainote/references/文档通用模板.md` 复制一份，按结构填写：

- **一句话**：这个概念解决什么问题
- **关键点**：3–5 条，能直接用的
- **代码/示例**：可运行的最小片段；多语言用 `::: code-group` 切换（Python / Java / TypeScript 等），示例嵌在原文档
- **我的理解**：用自己的话复述，写不出来说明还没懂
- **疑问**：待查清单

## 写作原则

1. 一篇笔记只讲一件事，超过 500 行就拆分
2. 同一主题只保留一处完整说明，其他位置用相对路径链接指向唯一出处，不复制内容
3. 代码块补齐必要的 import / 变量，关键行写注释；命令与 API 先核对官方文档或 `--help`
4. 踩坑记录必须写清：现象 → 原因 → 解法 → 如何避免
5. 新增或重命名文档后同步更新本 README 索引，并在 `docs-site` 执行 `pnpm build` 验证；如果 `docs-site` 开发服务正在运行，新增文件或修改文件名后需要重启服务；不自动 git 提交
6. `OpenAI/` 文档独立成册，不引用站内其他文档；`chromDB/` 按官网章节结构与内容组织
