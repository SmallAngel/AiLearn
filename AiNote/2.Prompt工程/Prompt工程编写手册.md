# Prompt 工程编写手册

## 介绍

Prompt（提示词）是你和大模型之间的「指令」。同样一个模型，给它模糊的一句话和给它结构清晰的指令，输出质量可能天差地别。**Prompt 工程就是把你的需求拆解成模型能稳定执行的指令**，它是调模型成本最低、见效最快的手段——不需要训练、不需要换模型，改几句话就能提升效果。

这份手册覆盖从「写好一条 Prompt」到「在代码里稳定调用」的全流程，对应学习计划阶段 1，包含四件事：

1. **Prompt 结构**：一条好提示词由哪些部分组成
2. **常用技巧**：few-shot、思维链、约束输出等
3. **结构化输出**：让模型返回可被程序解析的 JSON
4. **流式输出与工具调用**：边生成边展示、让模型调用外部工具

**适用范围**：所有大模型交互场景——ChatGPT / Claude 网页对话、API 调用、以及本地部署的模型（如通过 [Ollama](../7.工具与安装/ollama/使用手册.md) 跑的开源模型）。代码示例统一用 OpenAI 兼容的 Python SDK，因为 Ollama 和大多数开源推理服务都暴露 OpenAI 兼容接口，改个 `base_url` 就能复用。

> 约定：文中「OpenAI」示例同时适用于任何 OpenAI 兼容端点（含 Ollama 本地模型）。Claude 有差异的地方会单独标注。具体参数以各厂商最新官方文档为准。

---

## 一、一条好 Prompt 的基本结构

把 Prompt 拆成五个部分，缺哪块补哪块：

| 部分 | 作用 | 例子 |
|------|------|------|
| **角色（Role）** | 给模型设定身份和视角 | 「你是一名资深 Python 后端工程师」 |
| **任务（Task）** | 明确要它做什么 | 「审查下面这段代码的安全问题」 |
| **上下文（Context）** | 提供它需要的背景信息 | 待处理的代码、文档、数据 |
| **输出格式（Format）** | 规定返回的样子 | 「用 JSON 返回，包含 risk 等级和建议」 |
| **约束（Constraints）** | 边界条件和限制 | 「只看代码本身，不超过 5 条，不确定就说不确定」 |

通用模板：

```text
# 角色
你是<身份>，擅长<领域>。

# 任务
<要做的具体事>

# 上下文
<相关资料 / 数据>

# 输出格式
<规定的结构>

# 约束
<必须遵守的规则>
```

对比示例。先看反例——信息太少，模型只能猜：

```text
帮我看看这段代码有没有问题。
```

再补上五要素：

```text
你是一名资深 Python 工程师。
审查下面这段代码的安全风险。

代码：
    import os
    os.system(f"rm -rf {path}")

要求：
1. 只指出安全问题，不评价代码风格
2. 每条给出「风险等级（高/中/低）+ 问题 + 修复建议」
3. 最多 5 条，没有问题就回答「未发现明显安全风险」
```

### 放在哪：system 还是 user

同一段 Prompt，放在不同角色里效果不一样：

- `system`：角色、规则、输出格式、禁止事项——整个会话都成立、不常变的内容；
- `user`：本次任务和待处理数据，每次请求都可能换；
- `assistant`：模型自己的历史回复。多轮对话没有魔法，就是每次把整个消息数组重发一遍。

```python
messages = [
    {"role": "system", "content": "你是一名资深 Python 工程师，只回答代码安全问题。"},
    {"role": "user", "content": "审查这段代码：import os; os.system(f'rm -rf {path}')"},
]
```

历史越聊越长，迟早顶到上下文窗口，得截断或摘要。一个 token 大概多长、窗口满了会怎样，见 [大模型核心概念讲解](../1.基础/2.大模型核心概念讲解.md)。

---

## 二、常用技巧

**1. 具体胜过模糊**
模型不知道你的隐含假设。「写得好一点」不如「用三级标题、每点不超过两句话、给一个可运行的代码示例」。

**2. 给示例（Few-shot）**
与其描述你要什么，不如直接给 1–3 个输入输出样例，模型会照着格式来：

```text
把心情转成 emoji。
示例：
"今天升职了" → "🎉"
"代码跑不通" → "😩"
现在转换："周五下班了" →
```

**3. 思维链（Chain of Thought）**
复杂推理、数学、多步任务，让模型「先一步步思考再给答案」，正确率明显更高：

```text
请一步步推理，最后给出答案。
问题：...
```

> 注意：GPT、Claude 等新模型内置了「扩展思考 / extended thinking」，能自动做结构化推理，通常比手动写 CoT 效果更好。手动 CoT 仍适用于没有该功能的模型，或你需要审阅推理过程时。

**4. 用肯定句、避免否定句**
「不要用 markdown」不如「你的回复用纯文本段落」。告诉模型该做什么，比告诉它别做什么更稳。

**5. 用 XML 标签分隔内容**
尤其是把「指令」和「待处理数据」分开，防止数据里的内容被当成指令（提示注入）：

```text
请总结下面文档的内容，不超过 100 字。

<document>
这里放待总结的文档原文……
</document>
```

只靠标签挡不住所有注入。生产环境还要：收窄工具权限（能只读就别给写）、对模型输出做校验、危险操作（转账、删数据、发邮件）必须人工确认。

**6. 给模型「退路」**
要求它在不确定时明说，能显著减少幻觉：

```text
如果信息不足或你不确定，请直接回答「无法确定」，不要编造。
```

---

## 三、结构化输出

让模型返回可被程序直接解析的 JSON，是接入 RAG、Agent、工作流的基础。有三种强度递增的做法：

### 1. 提示约束（所有模型通用，最弱）

只靠 Prompt 要求返回 JSON，配合示例。适合对格式要求不严、或模型不支持严格结构化输出的场景：

```text
返回 JSON，不要有其他文字。格式：
{"summary": "...", "keywords": ["...", "..."]}
```

缺点：模型可能偶尔漏字段、多说话、返回非法 JSON，需要程序做容错解析。

### 2. 厂商结构化输出（强约束，推荐）

**OpenAI（含 Ollama 等兼容端点）**：用 `response_format` 传 JSON Schema，设 `strict: true`，在支持的模型上可以保证输出符合 schema（字段、类型、必填项都被强制校验）：

```python
from openai import OpenAI

client = OpenAI()  # 本地模型: OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")

schema = {
    "type": "object",
    "properties": {
        "summary": {"type": "string", "description": "不超过100字的摘要"},
        "keywords": {"type": "array", "items": {"type": "string"}},
        "sentiment": {"type": "string", "enum": ["positive", "negative", "neutral"]},
    },
    "required": ["summary", "keywords", "sentiment"],
    "additionalProperties": False,
}

resp = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "总结这句话：今天天气真好，心情也不错。"}],
    response_format={"type": "json_schema", "json_schema": {"name": "summary", "schema": schema}, "strict": True},
)
import json
result = json.loads(resp.choices[0].message.content)
print(result)
```

> 这比旧的「JSON mode」（`{"type": "json_object"}`）更强：JSON mode 只保证是合法 JSON，不保证字段和类型；`strict` 的 json_schema 从语法层面保证合规。
>
> 注意：strict 模式要求 schema 里所有字段都写进 `required`、`additionalProperties: false`，而且只有部分模型/版本支持；Ollama 等兼容端点的 `response_format` 支持程度不一，本地模型建议先实测再依赖。

**Claude**：用 `output_config` 指定 JSON 格式，或用 strict tool use（`strict: true`）把输出约束成工具参数的形状。详见 <https://console.anthropic.com/docs/en/build-with-claude/structured-outputs>。

### 3. 严格工具调用（最强约束）

把期望的输出结构定义成一个「工具」的参数 schema，强制模型用工具调用来返回结果。这是最稳的方式，也是 Agent 工具调用的基础——见下一节。

### 校验与降级

不管用哪种方式，程序侧仍建议：

- `try/except` 捕获解析失败，失败时让模型重试一次（带上报错信息）
- 对关键字段做空值兜底

---

## 四、流式输出

流式输出（streaming）让用户逐字看到回复，降低首字等待时间，长文本体验提升明显。

**OpenAI 兼容 SDK**：

```python
from openai import OpenAI

client = OpenAI()
stream = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "讲一个关于程序员的冷笑话"}],
    stream=True,
)
for chunk in stream:
    delta = chunk.choices[0].delta.content
    if delta:
        print(delta, end="", flush=True)
```

**结构化输出也能流式**：`response_format` 配合 `stream=True`，逐段拼接后再 `json.loads`。注意拼接过程中 JSON 不完整，要等流结束再解析。

**Ollama 本地模型**：同样支持流式，`base_url` 指向 `http://localhost:11434/v1` 即可；也可直接用 `ollama.chat(..., stream=True)`。

**自建 / 其他厂商**：流式一般走 SSE（Server-Sent Events），按行解析 `data:` 前缀的 JSON，遇到 `data: [DONE]` 结束。

---

## 五、工具调用（Function Calling / Tool Use）

工具调用让模型能「动手」：查数据库、调 API、读文件。模型不直接执行，而是**决定调用哪个工具、传什么参数**，由你的程序执行后把结果喂回去，模型再基于结果回答。

### 工作流程

1. 你定义 tools：每个工具的名字、描述、参数 JSON Schema；
2. 发请求，模型返回 `tool_calls`：要调哪些工具、参数是什么；
3. 你的程序执行这些工具，拿到结果；
4. 把结果以 `tool` 角色消息发回给模型；
5. 模型基于结果生成最终回答。

可能循环多轮，直到模型不再调用工具。

### OpenAI 示例

```python
from openai import OpenAI
import json

client = OpenAI()

tools = [
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "获取指定城市的当前天气",
            "parameters": {
                "type": "object",
                "properties": {"city": {"type": "string", "description": "城市名"}},
                "required": ["city"],
            },
        },
    }
]

messages = [{"role": "user", "content": "杭州今天天气怎么样？"}]
resp = client.chat.completions.create(model="gpt-4o-mini", messages=messages, tools=tools)
msg = resp.choices[0].message

if msg.tool_calls:
    messages.append(msg)  # assistant 的 tool_calls 消息只加一次
    for tc in msg.tool_calls:
        args = json.loads(tc.function.arguments)
        # 这里换成你的真实函数；参数来自模型，执行前要做类型和范围校验
        result = f"{args['city']}今天晴，25°C"  # 示例返回值
        messages.append({
            "role": "tool",
            "tool_call_id": tc.id,
            "content": result,
        })
    final = client.chat.completions.create(model="gpt-4o-mini", messages=messages)
    print(final.choices[0].message.content)
```

**关键参数**：
- `tool_choice="auto"`（默认）：模型自己决定是否调用
- `tool_choice="required"`：强制至少调用一个工具
- `tool_choice={"type":"function","function":{"name":"get_weather"}}`：强制调用指定工具——用来做强约束结构化输出

实际项目一定要设最大轮次（比如 5 轮）：模型可能反复调用工具停不下来。工具参数是模型生成的，执行前做类型和范围校验，别直接拼进 SQL 或 shell。

### Claude 示例

Claude 用 `tools` 数组（每个含 `name`、`description`、`input_schema`），模型返回 `content` 中的 `tool_use` 块，执行后以 `tool_result` 块回传。概念和 OpenAI 一致，字段名不同。

### 与 MCP 的关系

自己写函数调用是「手动接工具」。当工具多了、要跨客户端复用时，用 [MCP](../5.Agent与Workflow/MCP/1.MCP是什么.md) 更合适——它是标准化的工具接入协议，工具一次实现，所有支持 MCP 的客户端都能用。详见 [MCP 快速上手](../5.Agent与Workflow/MCP/2.快速上手.md) 和 [MCP 服务端开发](../5.Agent与Workflow/MCP/3.服务端开发.md)。

---

## 六、调试与评估

**常见问题 → 排查方向**：

| 现象 | 可能原因 | 解法 |
|------|----------|------|
| 答非所问 | 任务不清晰 / 上下文缺失 | 补全五要素，给示例 |
| 格式偶尔错 | 只用了提示约束 | 升级到严格结构化输出 / 工具调用 |
| 漏字段 / 多字段 | schema 没设 `required` / `additionalProperties:false` | 补全 schema，开 `strict` |
| 胡说八道（幻觉） | 上下文不足又没给退路 | 加「不确定就说不确定」，接 RAG 喂真实资料 |
| 工具不被调用 | 工具描述不清 / `tool_choice` 太松 | 写好描述，必要时设 `required` |

**调试原则**：一次只改一个变量，先确认模型的原始返回是什么（别只看最终渲染结果）。很多「模型不听话」其实是解析或展示环节的问题。

**评估**：攒一个固定测试集（10–30 条有代表性的输入 + 期望输出），每次改 Prompt 后跑一遍看通过率，避免「越改越歪」。Prompt 本身也进 Git：每次改动写一句为什么改，效果变差时才知道回滚到哪一版。

---

## 七、速查模板

**通用对话模板**：见第一节五要素模板。

**结构化输出模板**（OpenAI 严格模式）：见第三节代码，核心是定义 `schema` + `response_format` 传 `json_schema` + `strict: true`。

**工具调用模板**：见第五节，核心是 `tools` 定义 + 处理 `tool_calls` + 回传 `tool` 消息。

---

## 参考

- OpenAI Prompt 工程指南：<https://platform.openai.com/docs/guides/prompt-engineering>
- OpenAI Structured Outputs：<https://platform.openai.com/docs/guides/structured-outputs>
- Claude Prompting 最佳实践：<https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices>
- Claude Structured Outputs：<https://console.anthropic.com/docs/en/build-with-claude/structured-outputs>
- 本地模型调用：[Ollama 使用手册](../7.工具与安装/ollama/使用手册.md)
- 标准化工具接入：[MCP 是什么](../5.Agent与Workflow/MCP/1.MCP是什么.md)
