# SSE 流式接口

SSE（Server-Sent Events）是基于 HTTP 的单向流式推送协议：服务端持续往响应里写 `data: ...\n\n`，浏览器或客户端边收边显示。常用于 AI 对话逐字输出、进度推送、日志订阅。

## 适用场景与限制

| 特性 | 说明 |
|------|------|
| 方向 | 服务端 → 客户端单向 |
| 协议 | 普通 HTTP，响应类型 `text/event-stream` |
| 浏览器 API | `EventSource`（只支持 GET，不能自定义请求头） |
| POST 场景 | 用 `fetch` 读取 `response.body` 流，或先 GET 建流再 POST 发送消息 |
| 代理注意 | Nginx 需要关闭缓冲：`proxy_buffering off;`，并设置较长 `proxy_read_timeout` |

## 安装依赖

```bash
npm install express openai
npm install -D typescript tsx @types/express @types/node
```

`.env` 示例：

```bash
OPENAI_API_KEY=sk-your-key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
PORT=3000
```

## 服务端实现

`src/routes/chat.ts`：

```typescript
import { Router } from 'express';
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

interface ChatBody {
  message?: string;
}

export const chatRouter = Router();

chatRouter.post('/stream', async (req, res) => {
  const { message } = req.body as ChatBody;
  if (!message?.trim()) {
    res.status(400).json({ error: 'message 不能为空' });
    return;
  }

  // 建立 SSE 响应
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // 告诉 Nginx 不要缓冲
  res.flushHeaders();

  try {
    const stream = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
      messages: [{ role: 'user', content: message }],
      stream: true,
    });

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content ?? '';
      if (text) {
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
  } catch (err) {
    console.error('流式生成失败：', err);
    res.write(`data: ${JSON.stringify({ error: '生成失败，请稍后重试' })}\n\n`);
  } finally {
    res.end(); // 结束响应
  }
});
```

`src/app.ts` 挂载路由：

```typescript
import express from 'express';
import { chatRouter } from './routes/chat.js';

export const app = express();
app.use(express.json());
app.use('/api/chat', chatRouter);
```

> 客户端中途断开时，`for await` 可能继续读取上游流。生产环境可监听 `req.on('close')` 设置取消标记，并在循环中检查后 `break`，同时关闭上游流。

## 客户端消费

### EventSource（GET 场景）

```typescript
const source = new EventSource('/api/events');

source.onmessage = (event) => {
  if (event.data === '[DONE]') {
    source.close();
    return;
  }
  const payload = JSON.parse(event.data) as { content?: string; error?: string };
  if (payload.content) {
    appendToChat(payload.content);
  }
};

source.onerror = () => {
  source.close(); // 浏览器会默认重连，不需要重连时手动关闭
};

function appendToChat(text: string): void {
  console.log(text);
}
```

### fetch 读取 POST 流

```typescript
async function streamChat(message: string): Promise<void> {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`请求失败：${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // SSE 事件以空行分隔，可能一次收到多个事件
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const event of events) {
      const line = event.split('\n').find((l) => l.startsWith('data: '));
      if (!line) continue;

      const data = line.slice(6);
      if (data === '[DONE]') return;

      const payload = JSON.parse(data) as { content?: string };
      if (payload.content) process.stdout.write(payload.content);
    }
  }
}
```

## 用 curl 验证

```bash
curl -N -X POST http://localhost:3000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"用一句话介绍 SSE\"}"
```

预期输出（逐块到达）：

```text
data: {"content":"SSE"}

data: {"content":" 是"}

data: [DONE]
```

`-N` 表示关闭 curl 缓冲，能实时看到分块。

## 常见问题

| 现象 | 原因 | 解决 |
|------|------|------|
| 浏览器等到最后才一次性显示 | Nginx / 网关开启了响应缓冲 | 设置 `X-Accel-Buffering: no`、Nginx `proxy_buffering off` |
| 每 30 秒左右断开 | 代理空闲超时 | 调整 `proxy_read_timeout`，或定时发送注释心跳 `: ping\n\n` |
| 浏览器自动重连导致重复内容 | `EventSource` 默认会重连 | 收到 `[DONE]` 或错误后调用 `source.close()` |
| `res.json()` 报 headers already sent | 已经设置 SSE 响应头并 `write` 过 | SSE 分支里不要再调用 `res.json()` |
| 客户端断开后服务端仍在跑 | 没有监听 `close` 取消上游任务 | 监听 `req.on('close')` 并中断循环 / 请求 |

## 参考

- MDN Server-sent events：<https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events>
- Express 响应 API：<https://expressjs.com/en/4x/api.html#res>
- OpenAI Node SDK 流式输出：<https://github.com/openai/openai-node>
