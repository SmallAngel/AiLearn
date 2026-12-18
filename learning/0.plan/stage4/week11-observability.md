# W11 · 可观测与评估

**第 11 周 · 约 8 小时**

---

## 学习目标

1. 接入 trace（Langfuse / LangSmith）
2. 实现 prompt 版本管理
3. 实现 golden set 回归测试
4. 实现 badcase 收集与回流

---

## 1. Trace 接入

### Langfuse

::: code-group

```python [Python]
from langfuse import Langfuse

langfuse = Langfuse(
    public_key="your-public-key",
    secret_key="your-secret-key",
    host="https://cloud.langfuse.com"
)

# 创建 trace
trace = langfuse.trace(
    name="chat_request",
    user_id="user_123",
    metadata={"model": "gpt-4o-mini"}
)

# 记录 LLM 调用
generation = trace.generation(
    name="llm_call",
    model="gpt-4o-mini",
    input=messages,
    output=response.content,
    usage={
        "prompt_tokens": response.usage.prompt_tokens,
        "completion_tokens": response.usage.completion_tokens
    }
)

# 结束 trace
trace.update(output=final_response)
```

```typescript [TypeScript]
// 依赖：langfuse（SDK v2 的 trace API；v3 起改用 startObservation）、openai
import Langfuse from 'langfuse';
import OpenAI from 'openai';

const langfuse = new Langfuse({
  publicKey: 'your-public-key',
  secretKey: 'your-secret-key',
  baseUrl: 'https://cloud.langfuse.com',
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function handleChat(messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[]) {
  // 创建 trace，记录用户与模型元信息
  const trace = langfuse.trace({
    name: 'chat_request',
    userId: 'user_123',
    metadata: { model: 'gpt-4o-mini' },
  });

  // 调用模型，拿到完整回复与 token 用量
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
  });
  const finalResponse = response.choices[0]?.message.content ?? '';

  // 记录 LLM 调用：输入、输出与 token 用量
  trace.generation({
    name: 'llm_call',
    model: 'gpt-4o-mini',
    input: messages,
    output: finalResponse,
    usage: {
      promptTokens: response.usage?.prompt_tokens ?? 0,
      completionTokens: response.usage?.completion_tokens ?? 0,
    },
  });

  // 结束 trace，写入最终输出
  trace.update({ output: finalResponse });
  await langfuse.flushAsync(); // 确保事件发送到 Langfuse 服务端
  return finalResponse;
}
```

:::

### LangSmith

::: code-group

```python [Python]
from langsmith import Client

client = Client(api_key="your-api-key")

# 使用装饰器自动追踪
from langsmith import traceable

@traceable(name="chat_request")
def chat(message):
    response = llm.chat(message)
    return response
```

```typescript [TypeScript]
// 依赖：langsmith、openai
import { Client, traceable } from 'langsmith';
import OpenAI from 'openai';

const client = new Client({ apiKey: 'your-api-key' });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// traceable 是 Python 中 @traceable 装饰器的等价写法（高阶函数包装）
const chat = traceable(
  async (message: string): Promise<string> => {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: message }],
    });
    return response.choices[0]?.message.content ?? ''; // 返回模型文本
  },
  { name: 'chat_request', client }
);

export { chat };
```

:::

---

## 2. Prompt 版本管理

### 版本化存储

```
prompts/
├── chat/
│   ├── v1.0.0.txt
│   ├── v1.1.0.txt
│   ├── v2.0.0.txt
│   └── current -> v2.0.0.txt
├── rag/
│   ├── v1.0.0.txt
│   └── current -> v1.0.0.txt
└── versions.json
```

### 版本管理代码

::: code-group

```python [Python]
import json
from pathlib import Path

class PromptManager:
    def __init__(self, prompts_dir="prompts"):
        self.prompts_dir = Path(prompts_dir)
        self.versions_file = self.prompts_dir / "versions.json"
        self.versions = self.load_versions()

    def load_versions(self):
        if self.versions_file.exists():
            with open(self.versions_file) as f:
                return json.load(f)
        return {}

    def get_prompt(self, name, version="current"):
        prompt_file = self.prompts_dir / name / f"{version}.txt"
        with open(prompt_file) as f:
            return f.read()

    def create_version(self, name, content, version):
        prompt_dir = self.prompts_dir / name
        prompt_dir.mkdir(exist_ok=True)

        # 保存新版本
        prompt_file = prompt_dir / f"{version}.txt"
        with open(prompt_file, 'w') as f:
            f.write(content)

        # 更新版本记录
        if name not in self.versions:
            self.versions[name] = []
        self.versions[name].append({
            "version": version,
            "created_at": datetime.now().isoformat()
        })

        with open(self.versions_file, 'w') as f:
            json.dump(self.versions, f, indent=2)

    def rollback(self, name, version):
        """回滚到指定版本"""
        current_link = self.prompts_dir / name / "current"
        target = self.prompts_dir / name / f"{version}.txt"

        if current_link.exists():
            current_link.unlink()
        current_link.symlink_to(target)
```

```typescript [TypeScript]
// 依赖：Node.js 内置 fs/promises、path
import { promises as fs } from 'node:fs';
import path from 'node:path';

interface PromptVersion {
  version: string;
  created_at: string;
}

type VersionMap = Record<string, PromptVersion[]>;

export class PromptManager {
  private readonly promptsDir: string;
  private readonly versionsFile: string;
  private versions: VersionMap = {};

  constructor(promptsDir = 'prompts') {
    this.promptsDir = path.resolve(promptsDir);
    this.versionsFile = path.join(this.promptsDir, 'versions.json');
  }

  // 创建实例时加载版本记录
  static async create(promptsDir = 'prompts'): Promise<PromptManager> {
    const manager = new PromptManager(promptsDir);
    await manager.loadVersions();
    return manager;
  }

  private async loadVersions(): Promise<void> {
    try {
      const raw = await fs.readFile(this.versionsFile, 'utf-8');
      this.versions = JSON.parse(raw) as VersionMap;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        this.versions = {}; // 文件不存在时从空记录开始
        return;
      }
      throw err;
    }
  }

  async getPrompt(name: string, version = 'current'): Promise<string> {
    // version 为 current 时读取软链接，否则读取 <version>.txt
    const fileName = version === 'current' ? 'current' : `${version}.txt`;
    const promptFile = path.join(this.promptsDir, name, fileName);
    return fs.readFile(promptFile, 'utf-8');
  }

  async createVersion(name: string, content: string, version: string): Promise<void> {
    const promptDir = path.join(this.promptsDir, name);
    await fs.mkdir(promptDir, { recursive: true });

    // 保存新版本文件
    const promptFile = path.join(promptDir, `${version}.txt`);
    await fs.writeFile(promptFile, content, 'utf-8');

    // 更新版本记录
    this.versions[name] ??= [];
    this.versions[name].push({
      version,
      created_at: new Date().toISOString(),
    });

    await fs.writeFile(this.versionsFile, JSON.stringify(this.versions, null, 2), 'utf-8');
  }

  async rollback(name: string, version: string): Promise<void> {
    // 回滚：把 current 软链接重新指向指定版本
    const currentLink = path.join(this.promptsDir, name, 'current');
    const target = path.join(this.promptsDir, name, `${version}.txt`);

    await fs.rm(currentLink, { force: true });
    await fs.symlink(target, currentLink, 'file');
  }
}
```

:::

---

## 3. Golden Set 回归测试

### 准备 Golden Set

::: code-group

```python [Python]
# golden_set.json
[
    {
        "id": "test_001",
        "input": "北京今天天气怎么样？",
        "expected_output": "北京今天晴天，气温 25 度",
        "expected_tools": ["get_weather"],
        "tags": ["weather", "basic"]
    },
    {
        "id": "test_002",
        "input": "帮我计算 123 * 456",
        "expected_output": "123 * 456 = 56088",
        "expected_tools": ["calculate"],
        "tags": ["math", "basic"]
    }
    # ... 共 50 条
]
```

```typescript [TypeScript]
// golden_set.ts - 类型化的 golden set 测试集
export interface GoldenCase {
  id: string;
  input: string;
  expected_output: string;
  expected_tools: string[];
  tags: string[];
}

export const goldenSet: GoldenCase[] = [
  {
    id: 'test_001',
    input: '北京今天天气怎么样？',
    expected_output: '北京今天晴天，气温 25 度',
    expected_tools: ['get_weather'],
    tags: ['weather', 'basic'],
  },
  {
    id: 'test_002',
    input: '帮我计算 123 * 456',
    expected_output: '123 * 456 = 56088',
    expected_tools: ['calculate'],
    tags: ['math', 'basic'],
  },
  // 共 50 条，其余用例按相同结构补充
];
```

:::

### 回归测试

::: code-group

```python [Python]
import pytest

class TestGoldenSet:
    @pytest.fixture
    def golden_set(self):
        with open("golden_set.json") as f:
            return json.load(f)

    def test_all_cases(self, golden_set):
        results = []

        for case in golden_set:
            result = self.run_case(case)
            results.append(result)

        # 计算通过率
        passed = sum(1 for r in results if r["passed"])
        pass_rate = passed / len(results)

        print(f"通过率：{pass_rate:.2%}")

        # 断言通过率不低于 90%
        assert pass_rate >= 0.9

    def run_case(self, case):
        output = chat(case["input"])

        # 检查输出
        output_match = self.compare_output(output, case["expected_output"])

        # 检查工具调用
        tools_match = self.check_tools(case["expected_tools"])

        return {
            "id": case["id"],
            "passed": output_match and tools_match,
            "output": output,
            "expected": case["expected_output"]
        }

    def compare_output(self, actual, expected):
        # 使用 LLM 评估相似度
        prompt = f"""请评估以下两个回答的相似度，返回 0-1 的分数：

回答 1：{actual}
回答 2：{expected}

分数："""

        score = llm.chat(prompt)
        return float(score) > 0.8
```

```typescript [TypeScript]
// 依赖：vitest（测试框架）、openai
import { describe, it, expect } from 'vitest';
import OpenAI from 'openai';
import { goldenSet } from './golden_set';
import { chat, getLastToolCalls } from '../services/chat';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface CaseResult {
  id: string;
  passed: boolean;
  output: string;
  expected: string;
}

// 使用 LLM 评估输出相似度，分数 > 0.8 视为通过
async function compareOutput(actual: string, expected: string): Promise<boolean> {
  const prompt = `请评估以下两个回答的相似度，返回 0-1 的分数：

回答 1：${actual}
回答 2：${expected}

分数：`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
  });
  const score = response.choices[0]?.message.content ?? '0';
  return Number(score) > 0.8;
}

// 检查本次调用是否包含期望的工具
function checkTools(expectedTools: string[]): boolean {
  const called = getLastToolCalls();
  return expectedTools.every((tool) => called.includes(tool));
}

async function runCase(testCase: (typeof goldenSet)[number]): Promise<CaseResult> {
  const output = await chat(testCase.input);
  const outputMatch = await compareOutput(output, testCase.expected_output);
  const toolsMatch = checkTools(testCase.expected_tools);

  return {
    id: testCase.id,
    passed: outputMatch && toolsMatch,
    output,
    expected: testCase.expected_output,
  };
}

describe('Golden Set 回归测试', () => {
  it('通过率不低于 90%', async () => {
    const results: CaseResult[] = [];

    for (const testCase of goldenSet) {
      results.push(await runCase(testCase));
    }

    // 计算通过率
    const passed = results.filter((r) => r.passed).length;
    const passRate = passed / results.length;

    console.log(`通过率：${(passRate * 100).toFixed(2)}%`); // 预期 >= 90.00%
    expect(passRate).toBeGreaterThanOrEqual(0.9);
  });
});
```

:::

---

## 4. Badcase 收集与回流

### 收集 Badcase

::: code-group

```python [Python]
class BadcaseCollector:
    def __init__(self, storage_file="badcases.jsonl"):
        self.storage_file = storage_file

    def collect(self, user_input, output, feedback, metadata=None):
        badcase = {
            "timestamp": datetime.now().isoformat(),
            "input": user_input,
            "output": output,
            "feedback": feedback,
            "metadata": metadata or {}
        }

        with open(self.storage_file, 'a') as f:
            f.write(json.dumps(badcase, ensure_ascii=False) + '\n')

# 用户反馈接口
@app.post("/api/feedback")
async def submit_feedback(
    conversation_id: str,
    rating: int,  # 1-5 分
    comment: str = None
):
    conversation = get_conversation(conversation_id)

    if rating <= 2:  # 低分反馈，收集为 badcase
        collector.collect(
            user_input=conversation.last_user_message,
            output=conversation.last_assistant_message,
            feedback={"rating": rating, "comment": comment},
            metadata={"conversation_id": conversation_id}
        )

    return {"status": "ok"}
```

```typescript [TypeScript]
// 依赖：express、@types/express、Node.js 内置 fs/promises
import { promises as fs } from 'node:fs';
import { Router, type Request, type Response } from 'express';
import { getConversation } from '../services/conversation_service';

interface Feedback {
  rating: number;
  comment?: string;
}

interface Badcase {
  timestamp: string;
  input: string;
  output: string;
  feedback: Feedback;
  metadata: Record<string, unknown>;
}

export class BadcaseCollector {
  constructor(private readonly storageFile = 'badcases.jsonl') {}

  async collect(
    userInput: string,
    output: string,
    feedback: Feedback,
    metadata: Record<string, unknown> = {}
  ): Promise<void> {
    const badcase: Badcase = {
      timestamp: new Date().toISOString(),
      input: userInput,
      output,
      feedback,
      metadata,
    };

    // 追加一行 JSON（JSONL 格式），便于后续逐行读取
    await fs.appendFile(this.storageFile, `${JSON.stringify(badcase)}\n`, 'utf-8');
  }
}

const collector = new BadcaseCollector();
const router = Router();

// 用户反馈接口
router.post('/api/feedback', async (req: Request, res: Response) => {
  const { conversationId, rating, comment } = req.body as {
    conversationId: string;
    rating: number; // 1-5 分
    comment?: string;
  };

  const conversation = await getConversation(conversationId);

  if (rating <= 2) {
    // 低分反馈，收集为 badcase
    await collector.collect(
      conversation.lastUserMessage,
      conversation.lastAssistantMessage,
      { rating, comment },
      { conversationId }
    );
  }

  res.json({ status: 'ok' });
});

export default router;
```

:::

### Badcase 分析

::: code-group

```python [Python]
def analyze_badcases():
    badcases = []
    with open("badcases.jsonl") as f:
        for line in f:
            badcases.append(json.loads(line))

    # 分类统计
    categories = {}
    for case in badcases:
        category = classify_badcase(case)
        categories[category] = categories.get(category, 0) + 1

    # 生成报告
    report = {
        "total": len(badcases),
        "categories": categories,
        "recent": badcases[-10:]  # 最近 10 条
    }

    return report
```

```typescript [TypeScript]
// 依赖：Node.js 内置 fs/promises
import { promises as fs } from 'node:fs';
import { classifyBadcase } from './classifier';

interface BadcaseRecord {
  timestamp: string;
  input: string;
  output: string;
  feedback: { rating: number; comment?: string };
  metadata: Record<string, unknown>;
}

export interface BadcaseReport {
  total: number;
  categories: Record<string, number>;
  recent: BadcaseRecord[];
}

export async function analyzeBadcases(): Promise<BadcaseReport> {
  const raw = await fs.readFile('badcases.jsonl', 'utf-8');
  const badcases: BadcaseRecord[] = raw
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as BadcaseRecord);

  // 分类统计
  const categories: Record<string, number> = {};
  for (const badcase of badcases) {
    const category = classifyBadcase(badcase);
    categories[category] = (categories[category] ?? 0) + 1;
  }

  // 生成报告，recent 为最近 10 条
  return {
    total: badcases.length,
    categories,
    recent: badcases.slice(-10),
  };
}
```

:::

### 回流为测试用例

::: code-group

```python [Python]
def convert_to_test_case(badcase):
    """将 badcase 转换为 golden set 测试用例"""
    # 人工标注正确答案
    expected_output = get_human_label(badcase)

    test_case = {
        "id": f"badcase_{badcase['timestamp']}",
        "input": badcase["input"],
        "expected_output": expected_output,
        "tags": ["badcase", "regression"],
        "source": "user_feedback"
    }

    # 添加到 golden set
    with open("golden_set.json", 'r+') as f:
        golden_set = json.load(f)
        golden_set.append(test_case)
        f.seek(0)
        json.dump(golden_set, f, indent=2)
```

```typescript [TypeScript]
// 依赖：Node.js 内置 fs/promises
import { promises as fs } from 'node:fs';
import type { GoldenCase } from './golden_set';

interface BadcaseRecord {
  timestamp: string;
  input: string;
  output: string;
}

type TestCase = GoldenCase & { source: string };

// 将 badcase 转换为 golden set 测试用例
export async function convertToTestCase(
  badcase: BadcaseRecord,
  getHumanLabel: (badcase: BadcaseRecord) => Promise<string>
): Promise<TestCase> {
  // 人工标注正确答案
  const expectedOutput = await getHumanLabel(badcase);

  const testCase: TestCase = {
    id: `badcase_${badcase.timestamp}`,
    input: badcase.input,
    expected_output: expectedOutput,
    expected_tools: [],
    tags: ['badcase', 'regression'],
    source: 'user_feedback',
  };

  // 读取 golden set 并追加新用例
  const raw = await fs.readFile('golden_set.json', 'utf-8');
  const goldenSet = JSON.parse(raw) as TestCase[];
  goldenSet.push(testCase);
  await fs.writeFile('golden_set.json', JSON.stringify(goldenSet, null, 2), 'utf-8');

  return testCase;
}
```

:::

---

## 练习任务

1. 接入 Langfuse 或 LangSmith
2. 建立 prompt 版本管理系统
3. 准备 50 条 golden set
4. 实现回归测试，通过率 > 90%
5. 实现 badcase 收集接口
6. 将 3 个 badcase 回流为测试用例

---

## 验收检查

- [ ] Trace 能看到每次调用的完整链路
- [ ] Prompt 修改有版本记录，可回滚
- [ ] Golden set 回归测试通过率 > 90%
- [ ] Badcase 能自动收集
- [ ] Badcase 能回流为测试用例
