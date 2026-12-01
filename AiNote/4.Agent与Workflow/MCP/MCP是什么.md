# MCP 是什么

MCP（Model Context Protocol，模型上下文协议）是一个**开源标准**，用来把 AI 应用（Claude、ChatGPT、各种 Agent 客户端）连接到外部系统——数据源、工具、工作流。官方给的类比是：**MCP 就是 AI 应用的 USB-C 接口**，统一了连接方式，不用每家厂商各自写一套集成。

- 官网：<https://modelcontextprotocol.io>
- 规范：<https://modelcontextprotocol.io/specification/latest>
- GitHub：<https://github.com/modelcontextprotocol>
- 当前最新规范版本：`2026-07-28`（2026 年 7 月发布）

## 一、解决什么问题

大模型本身是「闭卷」的：不知道你的文件、数据库、内部系统，也不能直接操作它们。在 MCP 之前，每个 AI 应用想接外部能力都要单独写适配器（接 GitHub 写一套、接数据库写一套），换个客户端又得重写。

MCP 把这件事标准化了：**外部系统只要实现一个 MCP Server，所有支持 MCP 的客户端就能直接用**。一次接入，到处可用。

## 二、核心架构：三个角色

```
┌─────────────────────────────────────────────┐
│  MCP Host（AI 应用，如 Claude Desktop / VSCode） │
│   为每个 Server 创建一个 MCP Client           │
└───────┬───────────────┬─────────────────────┘
        │ 专属连接        │ 专属连接
   ┌────▼────┐      ┌────▼────┐
   │ Client 1│      │ Client 2│   ...
   └────┬────┘      └────┬────┘
        │ stdio/HTTP      │ stdio/HTTP
   ┌────▼────┐      ┌────▼────┐
   │Server A │      │Server B │   本地或远程
   └─────────┘      └─────────┘
```

| 角色 | 是什么 | 举例 |
|------|--------|------|
| **MCP Host** | 协调管理的 AI 应用 | Claude Desktop、Cursor、VS Code、ChatGPT |
| **MCP Client** | Host 内部维护一条连接的组件 | Host 连几个 Server 就有几个 Client |
| **MCP Server** | 对外提供上下文的程序 | 文件系统服务器、GitHub 服务器、你自己写的服务器 |

Server 可以跑在本机（本地 Server，通常用 stdio 传输），也可以跑在远端（远程 Server，用 HTTP 传输）。

## 三、两层结构

MCP 分成两层，职责分离：

- **数据层（Data layer）**：基于 JSON-RPC 2.0 的消息协议，定义生命周期握手、能力协商、原语（tools/resources/prompts）。和传输方式无关。
- **传输层（Transport layer）**：负责真正把消息送过去，支持两种：
  - **Stdio**：用标准输入/输出通信，本机进程间直连，无网络开销，性能最好，适合本地 Server。
  - **Streamable HTTP**：HTTP POST 发请求，可选 SSE 流式返回，支持远程通信和标准鉴权（Bearer Token / API Key / 自定义 Header），推荐用 OAuth 获取令牌。

## 四、原语（Primitives）：MCP 最核心的概念

原语定义了客户端和服务端能互相提供什么。

### 服务端暴露的原语（Server → Client）

| 原语 | 作用 | 举例 |
|------|------|------|
| **Tools** | 可被 AI 调用的可执行函数 | 查数据库、调 API、文件操作 |
| **Resources** | 提供上下文信息的数据源 | 文件内容、数据库 schema、API 响应 |
| **Prompts** | 可复用的交互模板 | 系统提示词、few-shot 示例 |

每种原语都有发现（`*/list`）、获取（`*/get`），Tool 还有执行（`tools/call`）。列表是动态的，服务端可以随时发通知告诉客户端「工具变了」。

### 客户端暴露的原语（Client → Server，让服务端反向调用）

| 原语 | 作用 |
|------|------|
| **Sampling** | 服务端可以请求客户端的 LLM 生成文本（`sampling/createMessage`），让服务端保持模型无关 |
| **Elicitation** | 服务端可以向用户索要更多信息或确认操作（`elicitation/create`） |
| **Logging** | 服务端往客户端发日志，用于调试监控 |

此外还有实验性的 **Tasks**：长耗时请求的异步包装，支持延迟取结果和状态跟踪。

## 五、一次交互的生命周期

1. **初始化握手**：Client 发 `initialize`，带上 `protocolVersion` 和自己支持的能力；Server 返回自己的能力和信息。版本不兼容就断开。
2. **就绪通知**：Client 发 `notifications/initialized`。
3. **发现**：Client 调 `tools/list` / `resources/list` / `prompts/list`，拿到可用项。
4. **使用**：需要时 Client 调 `tools/call` 执行工具，或 `resources/read` 读资源。
5. **动态更新**：服务端能力变化时发 `notifications/tools/list_changed` 等通知。

## 六、MCP 和 Function Calling 有什么区别

| 维度 | MCP | Function Calling / OpenAI Tools |
|------|-----|----------------------------------|
| 本质 | 跨厂商的**开放协议标准** | 某家厂商 API 的**内建机制** |
| 通用性 | 一次实现，所有支持 MCP 的客户端都能用 | 绑死在该厂商的模型/API 上 |
| 能力范围 | Tools + Resources + Prompts + 客户端原语 + 远程部署 | 主要是函数调用 |
| 连接 | 可本地 stdio，可远程 HTTP | 只能通过该厂商的 API |
| 适用场景 | 标准化、可移植的工具/数据接入 | 快速在单一 API 里加几个函数 |

简单说：Function Calling 是「在这个模型里调函数」，MCP 是「让任何模型都能标准化地接外部系统」。两者可以共存——很多 Agent 框架底层用 MCP 接工具，对模型则表现为 function calling。

## 七、为什么重要 / 当前生态

- **广泛支持**：Claude、ChatGPT、VS Code（Copilot）、Cursor、Trae、各种 Agent 框架都已支持 MCP。
- **现成服务器丰富**：官方维护参考实现（filesystem、github、fetch、memory 等），第三方服务器覆盖数据库、搜索、浏览器、设计工具等。
- **2026-07-28 新规范**带来：无状态协议核心、多往返请求（Multi Round-Trip Requests）、基于 Header 的路由、可缓存的列表结果、鉴权加固、正式的扩展框架；Tier 1 SDK（Python / TypeScript / Go / C#）全部跟进，Rust SDK beta。
- **MCP Apps**：更新的扩展方向，可在 AI 客户端内运行交互式应用。

## 八、接下来看哪篇

- 想直接用起来 → [快速上手](快速上手.md)（配置客户端、装现成服务器、调试）
- 想自己写一个服务器 → [服务端开发](服务端开发.md)（Python FastMCP 完整示例）
