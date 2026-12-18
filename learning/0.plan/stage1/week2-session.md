# W2 · 会话与工程骨架

**第 2 周 · 约 8 小时**

---

## 学习目标

1. 掌握多轮记忆三种做法：全量、滑动窗口、摘要压缩
2. 搭建 FastAPI 后端 + 最简前端
3. 实现流式接口、超时、重试、错误提示
4. 实现 system prompt 版本管理

---

## 1. 多轮记忆策略

### 全量记忆

::: code-group

```python [Python]
messages = [system_prompt]
# 每次对话都追加
messages.append({"role": "user", "content": user_input})
messages.append({"role": "assistant", "content": reply})
```

```typescript [TypeScript]
type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

const systemPrompt: ChatMessage = { role: 'system', content: '你是一个简洁的中文助手。' };
const messages: ChatMessage[] = [systemPrompt];

// 每次对话都追加（userInput 来自用户，reply 来自模型回复）
const userInput = '我叫小林，在做 AI 应用开发。';
const reply = '好的，我记住了。';
messages.push({ role: 'user', content: userInput });
messages.push({ role: 'assistant', content: reply });
```

:::

**优点**：完整上下文  
**缺点**：token 消耗大，容易超长

### 滑动窗口

::: code-group

```python [Python]
def sliding_window(messages, window_size=10):
    """只保留最近 N 轮对话"""
    system = messages[0]
    history = messages[1:]
    return [system] + history[-window_size:]
```

```typescript [TypeScript]
type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

// 只保留最近 N 轮对话
function slidingWindow(messages: ChatMessage[], windowSize = 10): ChatMessage[] {
  const system = messages[0];
  const history = messages.slice(1);
  return [system, ...history.slice(-windowSize)];
}
```

:::

**优点**：token 可控  
**缺点**：丢失早期上下文

### 摘要压缩

::: code-group

```python [Python]
def summarize_history(messages):
    """将历史对话压缩为摘要"""
    if len(messages) < 5:
        return messages

    # 让模型生成摘要
    summary = llm.chat([
        {"role": "system", "content": "请将以下对话压缩为 100 字摘要"},
        {"role": "user", "content": str(messages[1:])}
    ])

    return [messages[0], {"role": "assistant", "content": f"[对话摘要：{summary}]"}]
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

// 将历史对话压缩为摘要
async function summarizeHistory(messages: ChatMessage[]): Promise<ChatMessage[]> {
  if (messages.length < 5) {
    return messages;
  }

  // 让模型生成摘要
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: '请将以下对话压缩为 100 字摘要' },
      { role: 'user', content: JSON.stringify(messages.slice(1)) },
    ],
  });
  const summary = response.choices[0].message.content ?? '';

  return [messages[0], { role: 'assistant', content: `[对话摘要：${summary}]` }];
}
```

:::

---

## 2. FastAPI 后端搭建

### 项目结构

```
stage1/
├── main.py          # FastAPI 入口
├── chat.py          # 对话逻辑
├── prompts/         # system prompt 版本管理
│   ├── v1.txt
│   └── v2.txt
├── static/          # 前端文件
└── requirements.txt
```

### 基础代码

::: code-group

```python [Python]
# main.py
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
import asyncio

app = FastAPI()

@app.post("/api/chat")
async def chat(message: str):
    async def generate():
        async for chunk in chat_stream(message):
            yield f"data: {chunk}\n\n"
    return StreamingResponse(generate(), media_type="text/event-stream")
```

```typescript [TypeScript]
// server.ts（Express 版，需要先安装 express）
import express, { type Request, type Response } from 'express';
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

// 调用模型并逐段产出回复文本
async function* chatStream(message: string): AsyncGenerator<string> {
  const stream = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: message }],
    stream: true,
  });
  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content;
    if (content) {
      yield content;
    }
  }
}

const app = express();
app.use(express.json());

app.post('/api/chat', async (req: Request, res: Response) => {
  const message: string = req.body.message;

  // SSE 响应头
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    for await (const chunk of chatStream(message)) {
      res.write(`data: ${chunk}\n\n`);   // 每条消息以空行结尾
    }
  } finally {
    res.end();   // 流结束或出错时关闭连接
  }
});

app.listen(8000, () => {
  console.log('服务已启动：http://localhost:8000');
});
```

:::

---

## 3. 错误处理

### 超时处理

::: code-group

```python [Python]
import asyncio

async def chat_with_timeout(message, timeout=30):
    try:
        return await asyncio.wait_for(chat(message), timeout=timeout)
    except asyncio.TimeoutError:
        return "请求超时，请重试"
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

// 单次对话：把用户消息发给模型，返回完整回复
async function chat(message: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: message }],
  });
  return response.choices[0].message.content ?? '';
}

async function chatWithTimeout(message: string, timeoutMs = 30_000): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('请求超时，请重试')), timeoutMs);
  });

  try {
    // Promise.race：chat 与超时定时器谁先完成谁生效
    return await Promise.race([chat(message), timeoutPromise]);
  } catch (error) {
    if (error instanceof Error && error.message === '请求超时，请重试') {
      return '请求超时，请重试';   // 超时降级为友好提示
    }
    throw error;   // 其他错误继续向上抛
  } finally {
    clearTimeout(timer);   // 无论成功还是超时都清理定时器
  }
}
```

:::

### 重试机制

::: code-group

```python [Python]
async def chat_with_retry(message, max_retries=3):
    for i in range(max_retries):
        try:
            return await chat(message)
        except Exception as e:
            if i == max_retries - 1:
                raise
            await asyncio.sleep(2 ** i)  # 指数退避
```

```typescript [TypeScript]
// chat 实现见上一段，返回模型完整回复
async function chatWithRetry(message: string, maxRetries = 3): Promise<string> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await chat(message);
    } catch (error) {
      if (i === maxRetries - 1) {
        throw error;   // 最后一次仍失败，向上抛
      }
      // 指数退避：1s、2s、4s
      await new Promise((resolve) => setTimeout(resolve, 2 ** i * 1000));
    }
  }
  throw new Error('重试次数耗尽');   // 理论不可达，满足返回值类型检查
}
```

:::

### 错误提示

::: code-group

```python [Python]
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"error": "服务暂时不可用，请稍后重试"}
    )
```

```typescript [TypeScript]
import express, { type NextFunction, type Request, type Response } from 'express';

const app = express();

// 全局异常兜底：未捕获的错误统一返回 JSON，避免前端白屏
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);   // 服务端保留完整错误日志
  res.status(500).json({ error: '服务暂时不可用，请稍后重试' });
});
```

:::

---

## 4. System Prompt 版本管理

### 目录结构

```
prompts/
├── v1.txt      # 初版
├── v2.txt      # 优化版
└── current -> v2.txt  # 当前使用版本
```

### 加载方式

::: code-group

```python [Python]
def load_prompt(version="current"):
    with open(f"prompts/{version}.txt", "r") as f:
        return f.read()
```

```typescript [TypeScript]
import { readFileSync } from 'node:fs';

function loadPrompt(version = 'current'): string {
  return readFileSync(`prompts/${version}.txt`, 'utf-8');   // 读出整个 prompt 文本
}
```

:::

### Git 管理

```bash
# 每次修改 prompt 都提交
git add prompts/
git commit -m "update: 优化客服场景 prompt"
git tag prompt-v2
```

---

## 练习任务

1. 实现三种记忆策略，对比 token 消耗
2. 搭建 FastAPI + 前端的最小可运行项目
3. 实现流式接口 + 超时 + 重试
4. 建立 prompts/ 目录，提交 2 个版本

---

## 验收检查

- [ ] 能根据场景选择合适的记忆策略
- [ ] 后端能处理并发请求
- [ ] 前端能显示加载状态和错误提示
- [ ] prompt 修改有版本记录
