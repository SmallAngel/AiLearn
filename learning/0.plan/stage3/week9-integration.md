# W9 · 融合与落地

**第 9 周 · 约 10 小时**

---

## 学习目标

1. 掌握混合架构：Workflow 主干 + Agent 节点
2. 掌握 MCP server 接入
3. 掌握记忆：短期 + 长期
4. 掌握成本控制：步数上限、token 预算、缓存
5. 完成交付物 4

---

## 1. 混合架构

::: code-group

```python [Python]
class HybridWorkflow:
    def __init__(self):
        self.workflow = Workflow()
        self.agent = ReActAgent()

    def run(self, task):
        # 步骤 1：固定流程（Workflow）
        preprocessed = self.workflow.preprocess(task)

        # 步骤 2：需要临场判断的部分（Agent）
        if self.needs_agent(preprocessed):
            result = self.agent.run(preprocessed)
        else:
            result = self.workflow.process(preprocessed)

        # 步骤 3：固定流程（Workflow）
        final = self.workflow.postprocess(result)

        return final

    def needs_agent(self, data):
        """判断是否需要 Agent"""
        # 例如：任务复杂度、是否需要多步推理
        return data.get("complexity", 0) > 0.7
```

```typescript [TypeScript]
// W7 的 Workflow 与 W8 的 ReActAgent 实现
interface Workflow {
  preprocess(task: string): Promise<Record<string, unknown>>;
  process(data: Record<string, unknown>): Promise<string>;
  postprocess(result: string): Promise<string>;
}

interface Agent {
  run(task: Record<string, unknown>): Promise<string>;
}

class HybridWorkflow {
  // 实际使用时传入 W7 的 Workflow 与 W8 的 ReActAgent 实例
  constructor(
    private readonly workflow: Workflow,
    private readonly agent: Agent,
  ) {}

  async run(task: string): Promise<string> {
    // 步骤 1：固定流程（Workflow）
    const preprocessed = await this.workflow.preprocess(task);

    // 步骤 2：需要临场判断的部分（Agent）
    const result = this.needsAgent(preprocessed)
      ? await this.agent.run(preprocessed)
      : await this.workflow.process(preprocessed);

    // 步骤 3：固定流程（Workflow）
    const final = await this.workflow.postprocess(result);

    return final;
  }

  /** 判断是否需要 Agent：例如任务复杂度、是否需要多步推理 */
  private needsAgent(data: Record<string, unknown>): boolean {
    const complexity = typeof data.complexity === 'number' ? data.complexity : 0;
    return complexity > 0.7;
  }
}
```

:::

---

## 2. MCP Server 接入

### 什么是 MCP

Model Context Protocol（MCP）是一个标准化协议，用于将工具、数据源暴露给 LLM。

### 接入示例

::: code-group

```python [Python]
from mcp import Client

# 连接 MCP server
client = Client("http://localhost:3000")

# 获取可用工具
tools = client.list_tools()

# 调用工具
result = client.call_tool("search", {"query": "AI 最新进展"})
```

```typescript [TypeScript]
// 依赖：npm i @modelcontextprotocol/client（MCP TypeScript SDK v2；旧版为 @modelcontextprotocol/sdk）
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

// 连接 MCP server（Streamable HTTP 端点通常是 /mcp，以服务端配置为准）
const client = new Client({ name: 'week9-demo', version: '1.0.0' });
await client.connect(new StreamableHTTPClientTransport(new URL('http://localhost:3000/mcp')));

try {
  // 获取可用工具
  const { tools } = await client.listTools();
  console.log(tools.map((tool) => tool.name));

  // 调用工具
  const result = await client.callTool({
    name: 'search',
    arguments: { query: 'AI 最新进展' },
  });
  console.log(result.content); // 工具返回内容块列表，失败时检查 result.isError
} finally {
  await client.close(); // 释放连接
}
```

:::

### 常用 MCP Server

- **文件系统**：读写本地文件
- **数据库**：查询 SQL 数据库
- **API 集成**：调用第三方 API
- **浏览器**：自动化网页操作

---

## 3. 记忆系统

### 短期记忆（本轮对话）

::: code-group

```python [Python]
class ShortTermMemory:
    def __init__(self, max_turns=10):
        self.messages = []
        self.max_turns = max_turns

    def add(self, message):
        self.messages.append(message)
        # 保持窗口大小
        if len(self.messages) > self.max_turns * 2:
            self.messages = self.messages[-self.max_turns * 2:]

    def get_context(self):
        return self.messages
```

```typescript [TypeScript]
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

class ShortTermMemory {
  private messages: ChatMessage[] = [];
  private readonly maxTurns: number;

  constructor(maxTurns = 10) {
    this.maxTurns = maxTurns;
  }

  add(message: ChatMessage): void {
    this.messages.push(message);

    // 保持窗口大小：每轮含 user + assistant 两条消息
    if (this.messages.length > this.maxTurns * 2) {
      this.messages = this.messages.slice(-this.maxTurns * 2);
    }
  }

  getContext(): ChatMessage[] {
    return this.messages;
  }
}
```

:::

### 长期记忆（用户偏好、历史结论）

::: code-group

```python [Python]
class LongTermMemory:
    def __init__(self, storage_file="memory.json"):
        self.storage_file = storage_file
        self.memory = self.load()

    def load(self):
        if os.path.exists(self.storage_file):
            with open(self.storage_file, 'r') as f:
                return json.load(f)
        return {"user_preferences": {}, "facts": [], "conclusions": []}

    def save(self):
        with open(self.storage_file, 'w') as f:
            json.dump(self.memory, f)

    def add_preference(self, key, value):
        self.memory["user_preferences"][key] = value
        self.save()

    def add_fact(self, fact):
        self.memory["facts"].append({
            "content": fact,
            "timestamp": datetime.now().isoformat()
        })
        self.save()

    def get_relevant(self, query):
        """检索相关记忆"""
        # 简单实现：关键词匹配
        relevant = []
        for fact in self.memory["facts"]:
            if any(kw in fact["content"] for kw in query.split()):
                relevant.append(fact)
        return relevant
```

```typescript [TypeScript]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

interface MemoryFact {
  content: string;
  timestamp: string;
}

interface MemoryData {
  user_preferences: Record<string, unknown>;
  facts: MemoryFact[];
  conclusions: string[];
}

class LongTermMemory {
  private readonly storageFile: string;
  private memory: MemoryData;

  constructor(storageFile = 'memory.json') {
    this.storageFile = storageFile;
    this.memory = this.load();
  }

  private load(): MemoryData {
    if (existsSync(this.storageFile)) {
      const content = readFileSync(this.storageFile, 'utf-8');
      return JSON.parse(content) as MemoryData;
    }
    return { user_preferences: {}, facts: [], conclusions: [] };
  }

  private save(): void {
    writeFileSync(this.storageFile, JSON.stringify(this.memory, null, 2), 'utf-8');
  }

  addPreference(key: string, value: unknown): void {
    this.memory.user_preferences[key] = value;
    this.save();
  }

  addFact(fact: string): void {
    this.memory.facts.push({
      content: fact,
      timestamp: new Date().toISOString(),
    });
    this.save();
  }

  /** 检索相关记忆（简单实现：关键词匹配） */
  getRelevant(query: string): MemoryFact[] {
    const keywords = query.split(/\s+/).filter(Boolean);
    return this.memory.facts.filter((fact) =>
      keywords.some((keyword) => fact.content.includes(keyword)),
    );
  }
}
```

:::

---

## 4. 成本控制

### 步数上限

::: code-group

```python [Python]
class CostControlledAgent:
    def __init__(self, max_steps=10, max_tokens=10000):
        self.max_steps = max_steps
        self.max_tokens = max_tokens
        self.current_tokens = 0

    def run(self, task):
        for step in range(self.max_steps):
            if self.current_tokens >= self.max_tokens:
                return "达到 token 预算上限"

            reply = self.llm_call(task)
            self.current_tokens += reply.usage.total_tokens

            # ... 继续执行
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

interface LLMReply {
  content: string | null;
  usage: {
    total_tokens: number;
  };
}

class CostControlledAgent {
  private readonly maxSteps: number;
  private readonly maxTokens: number;
  private currentTokens = 0;

  constructor(maxSteps = 10, maxTokens = 10_000) {
    this.maxSteps = maxSteps;
    this.maxTokens = maxTokens;
  }

  // 单次模型调用，返回内容与 token 用量
  private async llmCall(task: string): Promise<LLMReply> {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: task }],
    });
    return {
      content: response.choices[0].message.content,
      usage: {
        total_tokens: response.usage?.total_tokens ?? 0, // 未返回 usage 时按 0 计
      },
    };
  }

  async run(task: string): Promise<string> {
    for (let step = 0; step < this.maxSteps; step++) {
      // 每步开始前检查 token 预算
      if (this.currentTokens >= this.maxTokens) {
        return '达到 token 预算上限';
      }

      const reply = await this.llmCall(task);
      this.currentTokens += reply.usage.total_tokens;

      // 拿到回复即返回；复杂 Agent 可在这里继续下一步推理
      if (reply.content) {
        return reply.content;
      }
    }

    return '达到步数上限';
  }
}
```

:::

### Token 预算

::: code-group

```python [Python]
def check_token_budget(messages, max_tokens=4000):
    total = sum(count_tokens(m["content"]) for m in messages)

    if total > max_tokens:
        # 截断或摘要
        return truncate_messages(messages, max_tokens)

    return messages
```

```typescript [TypeScript]
import { encoding_for_model, type TiktokenModel } from 'tiktoken'; // 需安装: npm i tiktoken

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// 计算单段文本的 token 数
function countTokens(text: string, model: TiktokenModel = 'gpt-4o-mini'): number {
  const encoding = encoding_for_model(model);
  try {
    return encoding.encode(text).length; // 返回 token 数量
  } finally {
    encoding.free(); // 释放 WASM 内存
  }
}

// 超出预算时截断：保留 system + 最近的对话
function truncateMessages(messages: ChatMessage[], maxTokens: number): ChatMessage[] {
  const system = messages[0];
  const history = messages.slice(1);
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

function checkTokenBudget(messages: ChatMessage[], maxTokens = 4000): ChatMessage[] {
  const total = messages.reduce((sum, msg) => sum + countTokens(msg.content), 0);

  if (total > maxTokens) {
    // 截断或摘要
    return truncateMessages(messages, maxTokens);
  }

  return messages;
}
```

:::

### 缓存

::: code-group

```python [Python]
from functools import lru_cache

@lru_cache(maxsize=1000)
def cached_llm_call(prompt_hash):
    """缓存相同 prompt 的结果"""
    return llm_call(prompt_hash)

def llm_with_cache(prompt):
    prompt_hash = hash(prompt)
    return cached_llm_call(prompt_hash)
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

const MAX_CACHE_SIZE = 1000;

// 简单 LRU 缓存：Map 保持插入顺序，超出容量时淘汰最旧的键
const cache = new Map<string, string>();

// 调用模型（实际项目中替换为你的 LLM 请求）
async function llmCall(prompt: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
  });
  return response.choices[0].message.content ?? '';
}

/** 缓存相同 prompt 的结果 */
async function cachedLlmCall(prompt: string): Promise<string> {
  const cached = cache.get(prompt);
  if (cached !== undefined) {
    // 命中后移到最新位置，维持 LRU 顺序
    cache.delete(prompt);
    cache.set(prompt, cached);
    return cached;
  }

  const result = await llmCall(prompt);
  // 超出容量时淘汰最旧的键
  if (cache.size >= MAX_CACHE_SIZE) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(prompt, result);
  return result;
}

async function llmWithCache(prompt: string): Promise<string> {
  // Map 直接以 prompt 作为键，等价于 Python 的 hash(prompt)
  return cachedLlmCall(prompt);
}
```

:::

---

## 交付物 4：ReAct Agent

### 功能要求

- [ ] 至少 3 个工具
- [ ] 有可回放的执行轨迹
- [ ] 步数与成本上限
- [ ] 失败兜底（降级到人工）
- [ ] 支持混合架构（Workflow + Agent）
- [ ] 支持记忆（短期 + 长期）

### 技术栈

- 核心：自研 ReAct 循环
- 工具：MCP server
- 记忆：JSON 存储 / SQLite
- 成本：token 计数 + 缓存

---

## 验收检查

- [ ] 混合架构能根据任务复杂度自动选择 Workflow 或 Agent
- [ ] MCP server 能正常接入和调用
- [ ] 短期记忆能保持对话连贯
- [ ] 长期记忆能记住用户偏好
- [ ] 成本控制能有效限制 token 消耗
- [ ] 交付物 4 功能完整
