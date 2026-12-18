# W0 · 全局路线与最小调用

**第 0 周 · 约 6 小时**

---

## 学习目标

1. 装好 Python 3.11+ 与包管理器（uv 或 venv + pip），选定一个模型 API
2. 建立 token / 上下文窗口 / 采样参数的直觉
3. 理解 system / user / assistant 消息结构
4. 写出 30 行以内的 chat.py，跑通多轮对话
5. 记录 10 次调用的 token、耗时、费用

---

## 1. 三个核心概念

### token

模型不按"字"处理文本，而是按 token 切分：它既是计费单位，也是长度的计量单位。

- 经验值：英文约 4 个字符 ≈ 1 token，中文约 1 个汉字 ≈ 0.6–1 token；不同厂商的分词器不同，只能估算
- 计费把输入 token 与输出 token 分开算，输出通常更贵
- 精确计数要用分词库，W1 会写工具函数，这一步先建立"长度感"

### 上下文窗口

一次请求里，输入 token + 输出 token 的总上限，常见 8K / 32K / 128K。

- 多轮对话是把历史整包再发，历史越长，输入 token 越多，越容易顶到上限
- 顶到上限不会自动变聪明，只会报错或悄悄截断，所以必须有明确策略：截断最老的消息、摘要压缩，或者直接报错提示

### 采样参数

| 参数 | 作用 | 起步建议 |
| --- | --- | --- |
| `temperature` | 控制随机性，0 几乎确定，1 明显发散 | 事实类任务 0–0.3，创意类 0.7–1.0 |
| `top_p` | 只在累积概率前 p 的候选里采样 | 默认 1；和 temperature 一般只调一个 |
| `max_tokens` | 单次回复的最大输出长度 | 先设 200–1000，它也是单次成本的硬上限 |

::: code-group

```python [Python]
import os

from openai import OpenAI

client = OpenAI(
    api_key=os.environ["DEEPSEEK_API_KEY"],
    base_url="https://api.deepseek.com",
)

# 同一个问题，把 temperature 改成 1 再跑几次，对比输出的发散程度
response = client.chat.completions.create(
    model="deepseek-chat",
    messages=[{"role": "user", "content": "给一家咖啡店起个名字"}],
    temperature=0,  # 0 最确定，1 最发散
    max_tokens=50,  # 限制输出长度，也就限住了成本
)
print(response.choices[0].message.content)
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // 对应厂商的 Key，DeepSeek 也填这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

// 同一个问题，把 temperature 改成 1 再跑几次，对比输出的发散程度
const response = await client.chat.completions.create({
  model: 'deepseek-chat',
  messages: [{ role: 'user', content: '给一家咖啡店起个名字' }],
  temperature: 0,   // 0 最确定，1 最发散
  max_tokens: 50,   // 限制输出长度，也就限住了成本
});

console.log(response.choices[0].message.content);   // 打印模型回复
```

:::

---

## 2. 消息结构

`messages` 是一个数组，每个元素是 `{"role": ..., "content": ...}` 三选一：

- `system`：设定身份与规则，一般放在第一条
- `user`：用户输入
- `assistant`：模型之前的回复

::: code-group

```python [Python]
# 多轮对话的真实形态：历史整包再发一次
messages = [
    {"role": "system", "content": "你是一个简洁的中文助手。"},
    {"role": "user", "content": "我叫小林，在做 AI 应用开发。"},
    {"role": "assistant", "content": "好的，我记住了。"},
    {"role": "user", "content": "我叫什么？"},
]
```

```typescript [TypeScript]
type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

// 多轮对话的真实形态：历史整包再发一次
const messages: ChatMessage[] = [
  { role: 'system', content: '你是一个简洁的中文助手。' },
  { role: 'user', content: '我叫小林，在做 AI 应用开发。' },
  { role: 'assistant', content: '好的，我记住了。' },
  { role: 'user', content: '我叫什么？' },
];
```

:::

模型本身没有记忆：它之所以"记得"上一轮，是因为你把之前的 user / assistant 消息又发了一遍。理解这一点，后面所有"会话记忆"方案都只是在这份数组上做增删。

---

## 3. 第一次 API 调用

### 裸 HTTP：先看清请求与响应

安装依赖并导出 Key（示例用 DeepSeek，换成你选的厂商即可）：

```powershell
uv add openai                      # 在 uv 项目内执行；没有项目就先 uv init，或改用 pip install openai
$env:DEEPSEEK_API_KEY = "sk-你的key"
```

> PowerShell 中 `curl` 是 `Invoke-WebRequest` 的别名，参数不兼容，下面的命令请用 `curl.exe`。

```powershell
curl.exe https://api.deepseek.com/chat/completions -H "Content-Type: application/json" -H "Authorization: Bearer $env:DEEPSEEK_API_KEY" -d '{"model": "deepseek-chat", "messages": [{"role": "user", "content": "用一句话解释 token"}]}'
```

响应里先看两块，其余字段（`id`、`model`、`created` 等）暂时忽略：

```json
{
  "choices": [
    {"message": {"role": "assistant", "content": "token 是模型处理文本的最小单位。"}}
  ],
  "usage": {"prompt_tokens": 18, "completion_tokens": 15, "total_tokens": 33}
}
```

`choices[0].message.content` 是回复正文，`usage` 是这次调用的 token 用量——成本记录就靠它。

### SDK：同一件事的短写法

::: code-group

```python [Python]
import os

from openai import OpenAI

# OpenAI 兼容端点：换 base_url、模型名和环境变量，就是换厂商
client = OpenAI(
    api_key=os.environ["DEEPSEEK_API_KEY"],
    base_url="https://api.deepseek.com",
)

response = client.chat.completions.create(
    model="deepseek-chat",
    messages=[{"role": "user", "content": "用一句话解释 token"}],
    temperature=0.7,  # 控制随机性：0 更确定，1 更随机
    max_tokens=200,   # 限制输出长度
)

print(response.choices[0].message.content)                 # 回复正文
print(response.usage.prompt_tokens)                        # 输入 token
print(response.usage.completion_tokens)                    # 输出 token
```

```typescript [TypeScript]
import OpenAI from 'openai';

// OpenAI 兼容端点：换 baseURL、模型名和环境变量，就是换厂商
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

const response = await client.chat.completions.create({
  model: 'deepseek-chat',
  messages: [{ role: 'user', content: '用一句话解释 token' }],
  temperature: 0.7,   // 控制随机性：0 更确定，1 更随机
  max_tokens: 200,    // 限制输出长度
});

console.log(response.choices[0].message.content);    // 回复正文
console.log(response.usage?.prompt_tokens);          // 输入 token
console.log(response.usage?.completion_tokens);      // 输出 token
```

:::

---

## 4. 最小多轮对话

::: code-group

```python [Python]
import os
import time

from openai import OpenAI

client = OpenAI(
    api_key=os.environ["DEEPSEEK_API_KEY"],
    base_url="https://api.deepseek.com",
)

# system 设定角色，之后 user / assistant 交替追加
messages = [{"role": "system", "content": "你是一个简洁的中文助手。"}]

while True:
    user_input = input("你：")
    if user_input.lower() == "quit":
        break

    messages.append({"role": "user", "content": user_input})  # 1. 追加本轮问题

    start = time.time()
    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=messages,  # 2. 每次把整段历史再发一次
    )
    elapsed = time.time() - start

    reply = response.choices[0].message.content
    messages.append({"role": "assistant", "content": reply})  # 3. 回复也要进历史

    print(f"AI：{reply}")
    print(f"[耗时 {elapsed:.2f}s | token {response.usage.total_tokens}]")
```

```typescript [TypeScript]
import OpenAI from 'openai';
import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

// system 设定角色，之后 user / assistant 交替追加
const messages: ChatMessage[] = [
  { role: 'system', content: '你是一个简洁的中文助手。' },
];

const rl = readline.createInterface({ input, output });

while (true) {
  const userInput = await rl.question('你：');
  if (userInput.toLowerCase() === 'quit') {
    break;
  }

  messages.push({ role: 'user', content: userInput });  // 1. 追加本轮问题

  const start = Date.now();
  const response = await client.chat.completions.create({
    model: 'deepseek-chat',
    messages,                                           // 2. 每次把整段历史再发一次
  });
  const elapsed = (Date.now() - start) / 1000;

  const reply = response.choices[0].message.content ?? '';
  messages.push({ role: 'assistant', content: reply }); // 3. 回复也要进历史

  console.log(`AI：${reply}`);
  console.log(`[耗时 ${elapsed.toFixed(2)}s | token ${response.usage?.total_tokens}]`);
}

rl.close();   // 退出时关闭输入流
```

:::

三步就是多轮对话的全部：追加问题 → 整包再发 → 把回复也写回历史。想清空上下文，把 `messages` 重建为只剩 system 即可。

---

## 5. 成本记录

跑满 10 次调用，把每次的用量填进表里：

| 序号 | 场景 | 输入 token | 输出 token | 耗时(s) | 费用(元) |
| --- | --- | --- | --- | --- | --- |
| 1 | 一句话提问 | | | | |
| 2 | 多轮追问 | | | | |

费用 = 输入 token × 输入单价 + 输出 token × 输出单价，单价查厂商价格页（单位通常是 元 / 百万 token）。这张表是交付物 0 的一部分。

---

## 练习任务

1. 用 `curl.exe` 裸调一次，再用 SDK 调一次，对比两边拿到的响应字段
2. 把 `temperature` 设成 0 和 1，各问同一个开放问题 3 次，记录差异
3. 写出 chat.py 多轮对话，支持输入 `quit` 退出
4. 记录 10 次调用的 token、耗时、费用，填进成本表

---

## 验收检查

- [ ] 不看教程能写出"发消息 → 收回复 → 保留历史"的最小循环
- [ ] 能用自己的话说清 `temperature=0` 和 `temperature=1` 的差别
- [ ] 能说清多轮对话为什么要把历史整包再发一次
- [ ] 有 10 次调用的成本记录表
