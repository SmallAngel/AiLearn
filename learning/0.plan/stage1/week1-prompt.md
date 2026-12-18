# W1 · API 深入与 Prompt 结构

**第 1 周 · 约 8 小时**

---

## 学习目标

1. 掌握流式输出（SSE / stream）
2. 掌握 Prompt 四件套：角色、任务、约束、输出格式
3. 掌握 Few-shot 与"先列要点再作答"
4. 掌握结构化输出（JSON mode / schema）+ 解析失败重试
5. 掌握 token 预算与截断策略

---

## 1. 流式输出

### 为什么需要流式输出

- 用户体验：立即看到响应，而不是等待完整回复
- 长文本生成：避免超时
- 实时反馈：用户可以随时中断

### 实现方式

::: code-group

```python [Python]
# OpenAI 流式输出
response = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=messages,
    stream=True  # 关键参数
)

for chunk in response:
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="", flush=True)
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
  { role: 'user', content: '用三句话解释什么是流式输出' },
];

// OpenAI 流式输出
const stream = await client.chat.completions.create({
  model: 'gpt-4o-mini',
  messages,
  stream: true,   // 关键参数
});

for await (const chunk of stream) {
  const content = chunk.choices[0]?.delta?.content;
  if (content) {
    process.stdout.write(content);   // 逐段输出，不换行
  }
}
```

:::

### 前端处理（SSE）

```typescript [TypeScript]
// 浏览器原生 EventSource 接收服务端推送的 SSE
const eventSource = new EventSource('/api/chat');

eventSource.onmessage = (event: MessageEvent<string>) => {
    const data: { content: string } = JSON.parse(event.data);  // 每条 data 是一段 JSON 文本
    appendToChat(data.content);
};

// 把增量内容追加到页面聊天区
function appendToChat(content: string): void {
    const chatBox = document.getElementById('chat');
    if (chatBox) {
        chatBox.textContent += content;
    }
}
```

---

## 2. Prompt 四件套

### 结构

```
角色（Role）：你是谁
任务（Task）：要做什么
约束（Constraints）：不能做什么
输出格式（Format）：以什么形式返回
```

### 示例

```
你是一位专业的技术文档撰写助手。

任务：根据用户提供的代码片段，生成清晰的使用说明。

约束：
- 不要添加代码中没有的功能描述
- 不要假设用户有高级技术背景
- 如果不确定某个参数的作用，明确说明

输出格式：
## 功能概述
## 参数说明
## 使用示例
## 注意事项
```

---

## 3. Few-shot 与思维链

### Few-shot 示例

```
请将以下文本分类为：技术、生活、娱乐

示例：
输入：今天学会了 Python 装饰器
输出：技术

输入：周末去爬山了
输出：生活

输入：{用户输入}
输出：
```

### 先列要点再作答

```
请按以下步骤回答：
1. 先列出回答这个问题的 3 个关键要点
2. 然后基于这些要点组织完整回答
```

---

## 4. 结构化输出

### JSON Mode

::: code-group

```python [Python]
response = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{
        "role": "user",
        "content": "提取以下文本中的姓名和年龄，以 JSON 格式返回：张三今年25岁"
    }],
    response_format={"type": "json_object"}
)
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

const response = await client.chat.completions.create({
  model: 'gpt-4o-mini',
  messages: [{
    role: 'user',
    content: '提取以下文本中的姓名和年龄，以 JSON 格式返回：张三今年25岁',
  }],
  response_format: { type: 'json_object' },   // 强制模型输出合法 JSON
});

console.log(response.choices[0].message.content);   // 预期类似：{"name":"张三","age":25}
```

:::

### 解析失败重试

::: code-group

```python [Python]
import json

def parse_with_retry(response_text, max_retries=3):
    for i in range(max_retries):
        try:
            return json.loads(response_text)
        except json.JSONDecodeError:
            if i < max_retries - 1:
                # 让模型修复 JSON
                response_text = fix_json(response_text)
            else:
                raise
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

// 让模型把不合法的 JSON 修成合法 JSON
async function fixJson(brokenJson: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: '你只输出修复后的合法 JSON，不要任何解释。' },
      { role: 'user', content: brokenJson },
    ],
    response_format: { type: 'json_object' },
  });
  return response.choices[0].message.content ?? brokenJson;
}

async function parseWithRetry<T>(responseText: string, maxRetries = 3): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return JSON.parse(responseText) as T;   // 解析成功直接返回
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;   // 非 JSON 语法错误，直接抛出
      }
      if (i < maxRetries - 1) {
        // 让模型修复 JSON
        responseText = await fixJson(responseText);
      } else {
        throw error;   // 最后一次仍失败，向上抛
      }
    }
  }
  throw new Error('重试次数耗尽');   // 理论不可达，满足返回值类型检查
}
```

:::

---

## 5. Token 预算与截断策略

### 计算 Token

::: code-group

```python [Python]
import tiktoken

def count_tokens(text, model="gpt-4o-mini"):
    encoding = tiktoken.encoding_for_model(model)
    return len(encoding.encode(text))
```

```typescript [TypeScript]
import { encoding_for_model, type TiktokenModel } from 'tiktoken';

function countTokens(text: string, model: TiktokenModel = 'gpt-4o-mini'): number {
  const encoding = encoding_for_model(model);
  try {
    return encoding.encode(text).length;   // 返回文本的 token 数量
  } finally {
    encoding.free();   // 释放 WASM 内存
  }
}
```

:::

### 截断策略

::: code-group

```python [Python]
def truncate_messages(messages, max_tokens=4000):
    """保留 system + 最近的对话"""
    system = messages[0]  # 保留 system prompt
    history = messages[1:]

    # 从最近的消息开始保留
    truncated = []
    total = count_tokens(system["content"])

    for msg in reversed(history):
        msg_tokens = count_tokens(msg["content"])
        if total + msg_tokens > max_tokens:
            break
        truncated.insert(0, msg)
        total += msg_tokens

    return [system] + truncated
```

```typescript [TypeScript]
type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

// 保留 system + 最近的对话（countTokens 见上一段）
function truncateMessages(messages: ChatMessage[], maxTokens = 4000): ChatMessage[] {
  const system = messages[0];   // 保留 system prompt
  const history = messages.slice(1);

  // 从最近的消息开始保留
  const truncated: ChatMessage[] = [];
  let total = countTokens(system.content);

  for (const msg of history.reverse()) {
    const msgTokens = countTokens(msg.content);
    if (total + msgTokens > maxTokens) {
      break;
    }
    truncated.unshift(msg);
    total += msgTokens;
  }

  return [system, ...truncated];
}
```

:::

---

## 练习任务

1. 实现一个流式输出的对话接口
2. 写一个符合四件套的 system prompt
3. 实现 JSON 结构化输出 + 失败重试
4. 实现 token 截断策略

---

## 验收检查

- [ ] 流式输出能在前端实时显示
- [ ] system prompt 包含角色、任务、约束、输出格式
- [ ] 能正确处理 JSON 解析失败
- [ ] 超长对话能自动截断
