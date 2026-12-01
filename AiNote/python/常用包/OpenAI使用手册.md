# OpenAI 使用手册

OpenAI 官方 Python SDK，也是大模型 API 的事实标准接口——大多数开源推理服务（Ollama、vLLM）和国产模型（DeepSeek、通义千问、月之暗面等）都暴露 OpenAI 兼容接口，换 `base_url` 和 `model` 就能复用同一套代码。

> 本文是 **SDK 参考**：安装、认证、客户端、API 概览、流式 / 异步 / 重试、兼容端点切换。提示词技术（结构化输出 schema 设计、工具调用模式、流式体验）见 [Prompt 工程使用手册](../../2.Prompt工程/使用手册.md)；最小可运行实践见 [阶段 0 的 chat.py](../../../learning/stage0/code/chat.py)。

## 一、安装

要求 **Python ≥ 3.9**。本学习项目钉 `openai>=1.0.0`，本机已验证 **2.34.0**（1.x 的写法在 2.x 下兼容）。

```bash
# uv 项目流
uv add openai

# pip（国内加镜像，见 pip 使用手册）
pip install openai
```

验证：

```bash
python -c "import openai; print(openai.__version__)"
```

> **版本大坑**：0.x 版写法是 `import openai; openai.ChatCompletion.create(...)`，1.x+ 版是 `from openai import OpenAI; client.chat.completions.create(...)`，两者 API 不兼容。网上旧教程很多是 0.x，看到 `openai.ChatCompletion` 就别照抄，先升级。

## 二、认证与客户端

API Key 从环境变量读，**不要硬编码**：

```bash
# Windows PowerShell
$env:OPENAI_API_KEY="sk-..."
# macOS / Linux
export OPENAI_API_KEY="sk-..."
```

```python
import os
from openai import OpenAI

client = OpenAI()                                  # 自动读 OPENAI_API_KEY
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))  # 或显式传
```

防止 key 泄露到 git：用环境变量或 `.env`（配 `python-dotenv`），仓库 `.gitignore` 已忽略 `.env`。

## 三、核心 API 概览

| 接口 | 用途 | 对应学习阶段 |
|------|------|--------------|
| `client.chat.completions.create` | 对话（最常用） | 阶段 0 起 |
| `client.responses.create` | 新一代对话接口（工具 / 视觉 / 搜索内置） | 可选 |
| `client.embeddings.create` | 文本转向量 | 阶段 2 RAG |
| `client.images.generate` | 文生图 | — |
| `client.audio.*` | 语音转写 / 文生语音 | — |
| `client.files` / `client.fine_tuning` | 文件管理 / 微调 | — |
| `client.models.list` | 列出可用模型 | — |

## 四、对话 Chat Completions（最常用）

基础调用，与 [阶段 0 的 chat.py](../../../learning/stage0/code/chat.py) 一致：

```python
from openai import OpenAI
client = OpenAI()

resp = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "你好"}],
)
print(resp.choices[0].message.content)
```

**消息角色**：`system`（设定人设 / 规则）、`user`（用户输入）、`assistant`（模型回复）、`tool`（工具返回结果）。多轮对话的本质就是把历史 `messages` 全量传回去。

**常用参数**：

| 参数 | 作用 | 建议 |
|------|------|------|
| `model` | 模型名 | 学习用 `gpt-4o-mini`，省钱 |
| `temperature` | 随机性 0~2 | 0 更确定、0.7 均衡、>1 发散 |
| `max_tokens` | 回复上限 | 防超长、控成本 |
| `top_p` | 核采样 | 一般不动，与 temperature 二选一调 |
| `stream` | 流式输出 | 见第五节 |
| `response_format` | 结构化输出 | 见 [Prompt 手册](../../2.Prompt工程/使用手册.md) |
| `tools` | 工具调用 | 见 [Prompt 手册](../../2.Prompt工程/使用手册.md) |

取回复：`resp.choices[0].message.content`；用量：`resp.usage`（`prompt_tokens` / `completion_tokens` / `total_tokens`）。

## 五、流式输出

```python
stream = client.chat.completions.create(
    model="gpt-4o-mini", messages=[{"role": "user", "content": "讲个冷笑话"}], stream=True,
)
for chunk in stream:
    delta = chunk.choices[0].delta.content
    if delta:
        print(delta, end="", flush=True)
```

流式的体验设计（首字延迟、逐字展示）见 [Prompt 工程使用手册 的流式输出一节](../../2.Prompt工程/使用手册.md)。

## 六、兼容端点切换（学习路线最实用）

同一套代码，改 `base_url` + `model` 就能切模型。下表为示例，**以各厂商最新「OpenAI 兼容」文档为准**：

| 服务 | base_url | api_key 环境变量 | model 示例 |
|------|----------|------------------|------------|
| OpenAI | 不填（默认） | `OPENAI_API_KEY` | `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com` | `DEEPSEEK_API_KEY` | `deepseek-chat` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `DASHSCOPE_API_KEY` | `qwen-turbo` |
| 月之暗面 | `https://api.moonshot.cn/v1` | `MOONSHOT_API_KEY` | `moonshot-v1-8k` |
| Ollama 本地 | `http://localhost:11434/v1` | 任意非空字符串（如 `ollama`） | 已 pull 的模型名 |

```python
from openai import OpenAI
client = OpenAI(base_url="https://api.deepseek.com", api_key=os.getenv("DEEPSEEK_API_KEY"))
resp = client.chat.completions.create(model="deepseek-chat", messages=[...])
```

Ollama 本地模型的完整用法见 [Ollama 使用手册](../../6.工具与安装/ollama/使用手册.md)；MCP 服务端也是 OpenAI 兼容思路，见 [MCP 是什么](../../4.Agent与Workflow/MCP/MCP是什么.md)。

## 七、异步

```python
from openai import AsyncOpenAI
client = AsyncOpenAI()

resp = await client.chat.completions.create(model="gpt-4o-mini", messages=[...])
```

高并发 / 批量调用时用异步，SDK 自带连接池。

## 八、错误处理与重试

| 状态码 | 含义 | 处理 |
|--------|------|------|
| 401 | API Key 无效 | 检查环境变量 / key 是否过期 |
| 403 | 无权限 / 地区限制 | 确认账号与网络 |
| 429 | 限流 / 余额不足 | 退避重试；检查额度 |
| 400 | 参数错误 / 模型不支持该参数 | 看返回的 `message` |
| 5xx | 服务端故障 | 重试 |

SDK 内置重试：`OpenAI(max_retries=2)` 默认对 429 / 5xx 重试 2 次（带指数退避）。自定义重试可用 `tenacity`：

```python
from tenacity import retry, stop_after_attempt, wait_exponential

@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=10))
def call_llm(messages):
    return client.chat.completions.create(model="gpt-4o-mini", messages=messages)
```

超时：客户端级 `OpenAI(timeout=30.0)`，或单次 `create(..., timeout=60.0)`。

## 九、常见坑

| 问题 | 原因 / 解法 |
|------|-------------|
| `module 'openai' has no attribute 'ChatCompletion'` | 装了 0.x 旧版，`pip install -U openai` 升到 1.x+ |
| `AuthenticationError` / 401 | key 没读到；先 `print(os.getenv("OPENAI_API_KEY"))` 确认，重开 shell 刷新环境变量 |
| `import openai` 报 ModuleNotFound | 装到了别的解释器，见 [pip 使用手册](../包管理工具/pip/使用手册.md) 第一节 |
| 回复被截断 | `max_tokens` 太小，调大 |
| 国内直连超时 / 连不上 | 改用兼容端点（DeepSeek / 通义）或配代理 |
| key 泄露到 git | 用环境变量 / `.env`，绝不硬编码 |

## 十、参考

- OpenAI 官方文档：<https://platform.openai.com/docs>
- openai-python GitHub：<https://github.com/openai/openai-python>
- 各厂商的「OpenAI 兼容」接入文档（DeepSeek / 通义 / 月之暗面 / Ollama）
