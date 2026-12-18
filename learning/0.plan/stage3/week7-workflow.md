# W7 · Workflow 五种基本形态

**第 7 周 · 约 10 小时**

---

## 学习目标

1. 掌握线性链（检索 → 生成 → 校验）
2. 掌握路由（先分类再走不同分支）
3. 掌握并行（分头处理再汇总）
4. 掌握编排者-执行者（先拆任务清单再分派）
5. 掌握评估-优化（生成 → 评审 → 修订）
6. 掌握状态传递、重试与幂等、超时
7. 实现人工确认节点
8. 实现断点续跑
9. 完成交付物 3

---

## 1. 线性链

::: code-group

```python [Python]
def linear_chain(input_text):
    # 步骤 1：检索
    docs = retrieve(input_text)

    # 步骤 2：生成
    answer = generate(input_text, docs)

    # 步骤 3：校验
    if not validate(answer, docs):
        answer = generate(input_text, docs, strict=True)

    return answer
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

interface Doc {
  id: string;
  content: string;
}

// 模拟检索：实际项目中替换为向量库或搜索引擎查询
async function retrieve(query: string): Promise<Doc[]> {
  return [{ id: 'doc-1', content: `与「${query}」相关的资料片段` }];
}

// 调用模型生成答案，strict 为 true 时附加更严格的约束
async function generate(input: string, docs: Doc[], strict = false): Promise<string> {
  const context = docs.map((doc) => doc.content).join('\n');
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: strict
          ? '只能依据给定资料回答，资料中没有的信息必须明确说明不知道。'
          : '依据给定资料简洁回答问题。',
      },
      { role: 'user', content: `资料：\n${context}\n\n问题：${input}` },
    ],
  });
  return response.choices[0].message.content ?? '';
}

// 校验答案是否引用了资料（示例规则：至少命中一个资料片段的前 10 个字符）
function validate(answer: string, docs: Doc[]): boolean {
  return docs.some((doc) => answer.includes(doc.content.slice(0, 10)));
}

async function linearChain(inputText: string): Promise<string> {
  // 步骤 1：检索
  const docs = await retrieve(inputText);

  // 步骤 2：生成
  let answer = await generate(inputText, docs);

  // 步骤 3：校验，不通过则用严格模式重新生成
  if (!validate(answer, docs)) {
    answer = await generate(inputText, docs, true);
  }

  return answer;
}
```

:::

**适用场景**：流程固定、步骤明确的任务

---

## 2. 路由

::: code-group

```python [Python]
def route_request(user_input):
    # 先分类
    category = classify(user_input)

    # 走不同分支
    if category == "技术支持":
        return tech_support_flow(user_input)
    elif category == "销售咨询":
        return sales_flow(user_input)
    elif category == "投诉":
        return complaint_flow(user_input)
    else:
        return default_flow(user_input)
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

type Category = '技术支持' | '销售咨询' | '投诉' | '其他';
const CATEGORIES: Category[] = ['技术支持', '销售咨询', '投诉'];

// 先分类：让模型把用户输入归到固定类别之一
async function classify(userInput: string): Promise<Category> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: '将用户问题分类为：技术支持、销售咨询、投诉、其他，只输出类别名称。',
      },
      { role: 'user', content: userInput },
    ],
  });
  const raw = response.choices[0].message.content?.trim() ?? '';
  return CATEGORIES.includes(raw as Category) ? (raw as Category) : '其他';
}

// 各分支处理函数（实际项目中替换为完整业务流程）
async function techSupportFlow(userInput: string): Promise<string> {
  return `[技术支持] 已受理：${userInput}`;
}

async function salesFlow(userInput: string): Promise<string> {
  return `[销售咨询] 已转接销售：${userInput}`;
}

async function complaintFlow(userInput: string): Promise<string> {
  return `[投诉] 已登记投诉：${userInput}`;
}

async function defaultFlow(userInput: string): Promise<string> {
  return `[其他] 已记录：${userInput}`;
}

async function routeRequest(userInput: string): Promise<string> {
  // 先分类
  const category = await classify(userInput);

  // 走不同分支
  switch (category) {
    case '技术支持':
      return techSupportFlow(userInput);
    case '销售咨询':
      return salesFlow(userInput);
    case '投诉':
      return complaintFlow(userInput);
    default:
      return defaultFlow(userInput);
  }
}
```

:::

**适用场景**：客服分流、多类型任务处理

---

## 3. 并行

::: code-group

```python [Python]
import asyncio

async def parallel_process(input_text):
    # 并行执行多个子任务
    results = await asyncio.gather(
        summarize(input_text),
        extract_keywords(input_text),
        translate(input_text)
    )

    # 汇总结果
    return {
        "summary": results[0],
        "keywords": results[1],
        "translation": results[2]
    }
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

// 通用文本生成调用
async function chat(systemPrompt: string, userPrompt: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });
  return response.choices[0].message.content ?? '';
}

async function summarize(input: string): Promise<string> {
  return chat('用一两句话总结输入内容。', input);
}

async function extractKeywords(input: string): Promise<string[]> {
  const text = await chat('提取输入中的关键词，用英文逗号分隔，不要输出其他内容。', input);
  return text
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean);
}

async function translate(input: string): Promise<string> {
  return chat('将输入翻译为英文。', input);
}

interface ParallelResult {
  summary: string;
  keywords: string[];
  translation: string;
}

async function parallelProcess(inputText: string): Promise<ParallelResult> {
  // 并行执行多个子任务：Promise.all 同时发起，全部完成后返回
  const [summary, keywords, translation] = await Promise.all([
    summarize(inputText),
    extractKeywords(inputText),
    translate(inputText),
  ]);

  // 汇总结果
  return { summary, keywords, translation };
}
```

:::

**适用场景**：需要同时处理多个独立子任务

---

## 4. 编排者-执行者

::: code-group

```python [Python]
def orchestrator_worker(task):
    # 编排者：拆解任务
    subtasks = orchestrator.plan(task)

    # 执行者：并行执行
    results = []
    for subtask in subtasks:
        result = worker.execute(subtask)
        results.append(result)

    # 编排者：汇总结果
    return orchestrator.aggregate(results)
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

interface SubTask {
  id: string;
  description: string;
}

// 编排者：负责拆解任务与汇总结果
const orchestrator = {
  // 让模型把任务拆成子任务列表，返回 JSON 对象
  async plan(task: string): Promise<SubTask[]> {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            '把任务拆解为若干子任务，只返回 JSON 对象，格式为 ' +
            '{"subtasks":[{"id":"1","description":"子任务描述"}]}。',
        },
        { role: 'user', content: task },
      ],
      response_format: { type: 'json_object' },
    });
    const raw = response.choices[0].message.content ?? '{"subtasks":[]}';
    const parsed = JSON.parse(raw) as { subtasks?: SubTask[] };
    return parsed.subtasks ?? [];
  },

  // 汇总所有子任务结果
  async aggregate(results: string[]): Promise<string> {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: '把多个子任务结果整合成一段完整答案。' },
        { role: 'user', content: results.join('\n---\n') },
      ],
    });
    return response.choices[0].message.content ?? '';
  },
};

// 执行者：负责执行单个子任务
const worker = {
  async execute(subtask: SubTask): Promise<string> {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: '你负责完成分配给你的子任务，直接给出结果。' },
        { role: 'user', content: subtask.description },
      ],
    });
    return response.choices[0].message.content ?? '';
  },
};

async function orchestratorWorker(task: string): Promise<string> {
  // 编排者：拆解任务
  const subtasks = await orchestrator.plan(task);

  // 执行者：逐个执行子任务（需要并行时可改为 Promise.all）
  const results: string[] = [];
  for (const subtask of subtasks) {
    const result = await worker.execute(subtask);
    results.push(result);
  }

  // 编排者：汇总结果
  return orchestrator.aggregate(results);
}
```

:::

**适用场景**：复杂任务拆解、多步骤执行

---

## 5. 评估-优化

::: code-group

```python [Python]
def evaluator_optimizer(input_text, max_rounds=3):
    # 生成初稿
    draft = generate(input_text)

    for i in range(max_rounds):
        # 评审
        feedback = evaluate(draft)

        if feedback.score > 0.9:
            return draft

        # 修订
        draft = revise(draft, feedback)

    return draft
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

interface Feedback {
  score: number; // 0 ~ 1，越高表示质量越好
  comments: string;
}

// 生成初稿
async function generate(input: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: input }],
  });
  return response.choices[0].message.content ?? '';
}

// 评审草稿，返回评分与修改建议
async function evaluate(draft: string): Promise<Feedback> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: '评审给定内容，只返回 JSON：{"score": 0~1 的小数, "comments": "修改建议"}。',
      },
      { role: 'user', content: draft },
    ],
    response_format: { type: 'json_object' },
  });
  const raw = response.choices[0].message.content ?? '{"score":0,"comments":""}';
  return JSON.parse(raw) as Feedback;
}

// 根据评审意见修订草稿
async function revise(draft: string, feedback: Feedback): Promise<string> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: '根据评审意见修订内容，直接输出修订后的完整内容。' },
      {
        role: 'user',
        content: `原文：\n${draft}\n\n评审意见（评分 ${feedback.score}）：\n${feedback.comments}`,
      },
    ],
  });
  return response.choices[0].message.content ?? '';
}

async function evaluatorOptimizer(inputText: string, maxRounds = 3): Promise<string> {
  // 生成初稿
  let draft = await generate(inputText);

  for (let i = 0; i < maxRounds; i++) {
    // 评审
    const feedback = await evaluate(draft);

    // 评分达标直接返回
    if (feedback.score > 0.9) {
      return draft;
    }

    // 修订
    draft = await revise(draft, feedback);
  }

  return draft;
}
```

:::

**适用场景**：内容生成、质量要求高的任务

---

## 6. 状态传递与工程细节

### 状态管理

::: code-group

```python [Python]
class WorkflowState:
    def __init__(self):
        self.data = {}
        self.current_node = None
        self.history = []

    def set(self, key, value):
        self.data[key] = value
        self.history.append((self.current_node, key, value))

    def get(self, key):
        return self.data.get(key)
```

```typescript [TypeScript]
interface HistoryEntry {
  node: string | null;
  key: string;
  value: unknown;
}

// Workflow 状态：保存节点间传递的数据，并记录每次写入的历史
class WorkflowState {
  private data: Record<string, unknown> = {};
  private currentNode: string | null = null;
  private history: HistoryEntry[] = [];

  set(key: string, value: unknown): void {
    this.data[key] = value;
    this.history.push({ node: this.currentNode, key, value });
  }

  get<T = unknown>(key: string): T | undefined {
    return this.data[key] as T | undefined;
  }
}
```

:::

### 重试与幂等

::: code-group

```python [Python]
def retry_with_idempotency(func, max_retries=3):
    for i in range(max_retries):
        try:
            # 幂等性检查：如果已执行过，直接返回缓存结果
            cache_key = get_cache_key(func)
            if cached := get_cache(cache_key):
                return cached

            result = func()
            set_cache(cache_key, result)
            return result
        except Exception as e:
            if i == max_retries - 1:
                raise
            time.sleep(2 ** i)
```

```typescript [TypeScript]
// 简易内存缓存：生产环境可替换为 Redis 等外部存储
const cache = new Map<string, unknown>();

function getCacheKey(func: () => Promise<unknown>): string {
  return func.name || func.toString();
}

function getCache<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

function setCache<T>(key: string, value: T): void {
  cache.set(key, value);
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function retryWithIdempotency<T>(
  func: () => Promise<T>,
  maxRetries = 3,
): Promise<T> {
  let attempt = 0;

  while (true) {
    try {
      // 幂等性检查：如果已执行过，直接返回缓存结果
      const cacheKey = getCacheKey(func);
      const cached = getCache<T>(cacheKey);
      if (cached !== undefined) {
        return cached;
      }

      const result = await func();
      setCache(cacheKey, result);
      return result;
    } catch (error) {
      attempt += 1;
      if (attempt >= maxRetries) {
        throw error; // 重试次数用尽，向上抛出
      }
      // 指数退避：1s、2s、4s
      await sleep(2 ** (attempt - 1) * 1000);
    }
  }
}
```

:::

### 超时控制

::: code-group

```python [Python]
async def node_with_timeout(func, timeout=30):
    try:
        return await asyncio.wait_for(func(), timeout=timeout)
    except asyncio.TimeoutError:
        return {"error": "节点执行超时"}
```

```typescript [TypeScript]
// 超时控制：节点超过 timeout 秒未完成，返回统一的错误对象
async function nodeWithTimeout<T>(
  func: () => Promise<T>,
  timeout = 30,
): Promise<T | { error: string }> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  // 超时 Promise：到时间后 reject
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('节点执行超时')), timeout * 1000);
  });

  try {
    // Promise.race 返回最先完成的结果
    return await Promise.race([func(), timeoutPromise]);
  } catch (error) {
    if (error instanceof Error && error.message === '节点执行超时') {
      return { error: '节点执行超时' };
    }
    throw error; // 业务异常继续向上抛出
  } finally {
    clearTimeout(timer); // 清理定时器，避免进程被挂住
  }
}
```

:::

---

## 7. 人工确认节点

::: code-group

```python [Python]
def human_in_the_loop(content, threshold=0.8):
    # 自动评估
    score = auto_evaluate(content)

    if score >= threshold:
        return content  # 自动通过

    # 需要人工确认
    print(f"内容评分：{score}，请人工审核")
    print(f"内容：{content}")

    decision = input("通过？(y/n): ")

    if decision == 'y':
        return content
    else:
        feedback = input("请提供修改意见：")
        return revise(content, feedback)
```

```typescript [TypeScript]
import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

// 自动评估与修订：实际项目中由 LLM 或规则引擎提供
declare function autoEvaluate(content: string): Promise<number>;
declare function revise(content: string, feedback: string): Promise<string>;

async function humanInTheLoop(content: string, threshold = 0.8): Promise<string> {
  const rl = readline.createInterface({ input, output });

  try {
    // 自动评估
    const score = await autoEvaluate(content);

    if (score >= threshold) {
      return content; // 自动通过
    }

    // 需要人工确认
    console.log(`内容评分：${score}，请人工审核`);
    console.log(`内容：${content}`);

    const decision = await rl.question('通过？(y/n): ');

    if (decision.trim().toLowerCase() === 'y') {
      return content;
    }

    const feedback = await rl.question('请提供修改意见：');
    return revise(content, feedback);
  } finally {
    rl.close(); // 关闭输入流
  }
}
```

:::

---

## 8. 断点续跑

::: code-group

```python [Python]
class CheckpointWorkflow:
    def __init__(self, checkpoint_file="checkpoint.json"):
        self.checkpoint_file = checkpoint_file
        self.state = self.load_checkpoint()

    def load_checkpoint(self):
        if os.path.exists(self.checkpoint_file):
            with open(self.checkpoint_file, 'r') as f:
                return json.load(f)
        return {"current_node": "start", "data": {}}

    def save_checkpoint(self):
        with open(self.checkpoint_file, 'w') as f:
            json.dump(self.state, f)

    def run(self):
        nodes = ["start", "node1", "node2", "node3", "end"]
        start_index = nodes.index(self.state["current_node"])

        for node in nodes[start_index:]:
            self.state["current_node"] = node
            self.execute_node(node)
            self.save_checkpoint()

    def execute_node(self, node):
        # 执行具体节点逻辑
        pass
```

```typescript [TypeScript]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

interface CheckpointState {
  current_node: string;
  data: Record<string, unknown>;
}

class CheckpointWorkflow {
  private readonly checkpointFile: string;
  private state: CheckpointState;

  constructor(checkpointFile = 'checkpoint.json') {
    this.checkpointFile = checkpointFile;
    this.state = this.loadCheckpoint();
  }

  private loadCheckpoint(): CheckpointState {
    if (existsSync(this.checkpointFile)) {
      const content = readFileSync(this.checkpointFile, 'utf-8');
      return JSON.parse(content) as CheckpointState;
    }
    return { current_node: 'start', data: {} };
  }

  private saveCheckpoint(): void {
    // 每个节点执行后落盘，进程中断后可从最近节点恢复
    writeFileSync(this.checkpointFile, JSON.stringify(this.state, null, 2), 'utf-8');
  }

  run(): void {
    const nodes = ['start', 'node1', 'node2', 'node3', 'end'];
    const startIndex = nodes.indexOf(this.state.current_node);

    for (const node of nodes.slice(startIndex)) {
      this.state.current_node = node;
      this.executeNode(node);
      this.saveCheckpoint();
    }
  }

  private executeNode(node: string): void {
    // 执行具体节点逻辑（示例：记录节点执行时间）
    this.state.data[`executed_${node}`] = new Date().toISOString();
  }
}
```

:::

---

## 交付物 3：Workflow 流水线

### 功能要求

- [ ] 至少用到两种形态（线性链 + 路由/并行）
- [ ] 含人工确认节点
- [ ] 能断点续跑
- [ ] 示例：每天 9:00 抓取资讯 → 摘要 → 人工审核 → 推送

### 技术栈

- LangGraph（推荐）或自研状态机
- FastAPI 提供 API
- 定时任务：APScheduler / Celery

---

## 验收检查

- [ ] 能实现至少两种 Workflow 形态
- [ ] 状态能在节点间正确传递
- [ ] 人工确认节点能正常工作
- [ ] 断点续跑能从中断处继续
- [ ] 交付物 3 功能完整
