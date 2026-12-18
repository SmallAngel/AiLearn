# W8 · ReAct Agent 从零手写

**第 8 周 · 约 10 小时**

---

## 学习目标

1. 从零手写 Thought → Action → Observation 循环
2. 掌握工具 schema 写法
3. 实现全量轨迹日志
4. 实现终止条件：任务完成、最大步数、循环检测
5. 实现参数错误重试
6. 实现不可恢复时降级到人工

---

## 1. ReAct 循环骨架

::: code-group

```python [Python]
messages = [system("目标：完成用户任务，必要时调用工具")]

for step in range(MAX_STEPS):
    # 思考 + 选工具
    reply = llm(messages, tools=TOOLS)

    # 不再调工具 = 收尾
    if not reply.tool_call:
        return reply.content

    # 执行工具
    result = run_tool(reply.tool_call)

    # 记录动作
    messages.append(reply)

    # 记录观察
    messages.append(tool_result(result))

# 达到最大步数，转人工
return escalate("达到最大步数，转人工")
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

const MAX_STEPS = 10;
const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = []; // 工具 schema 见第 2 节

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

interface ToolCall {
  id: string;
  function: {
    name: string;
    arguments: string;
  };
}

interface LLMReply {
  role: 'assistant';
  content: string | null;
  tool_call?: ToolCall;
}

// 调用模型：思考 + 选工具（取第一个 function 工具调用）
async function llm(
  messages: ChatMessage[],
  tools: OpenAI.Chat.Completions.ChatCompletionTool[],
): Promise<LLMReply> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    tools,
  });
  const message = response.choices[0].message;

  let toolCall: ToolCall | undefined;
  for (const call of message.tool_calls ?? []) {
    if (call.type === 'function') {
      toolCall = {
        id: call.id,
        function: {
          name: call.function.name,
          arguments: call.function.arguments,
        },
      };
      break;
    }
  }

  return { role: 'assistant', content: message.content, tool_call: toolCall };
}

// 执行工具：示例实现，实际项目中按工具名分发
async function runTool(toolCall: ToolCall): Promise<string> {
  return `工具 ${toolCall.function.name} 的执行结果`;
}

// 把工具结果包装成 tool 消息
function toolResult(toolCall: ToolCall, result: string): ChatMessage {
  return { role: 'tool', tool_call_id: toolCall.id, content: result };
}

function escalate(reason: string): string {
  return `已转人工：${reason}`;
}

// 把 assistant 回复转成 OpenAI 消息，便于追加回历史
function toAssistantMessage(reply: LLMReply): ChatMessage {
  if (reply.tool_call) {
    return {
      role: 'assistant',
      content: reply.content,
      tool_calls: [
        {
          id: reply.tool_call.id,
          type: 'function' as const,
          function: reply.tool_call.function,
        },
      ],
    };
  }
  return { role: 'assistant', content: reply.content ?? '' };
}

async function runReAct(userTask: string): Promise<string> {
  const messages: ChatMessage[] = [
    { role: 'system', content: '目标：完成用户任务，必要时调用工具' },
    { role: 'user', content: userTask },
  ];

  for (let step = 0; step < MAX_STEPS; step++) {
    // 思考 + 选工具
    const reply = await llm(messages, TOOLS);

    // 不再调工具 = 收尾
    if (!reply.tool_call) {
      return reply.content ?? '';
    }

    // 执行工具
    const result = await runTool(reply.tool_call);

    // 记录动作
    messages.push(toAssistantMessage(reply));

    // 记录观察
    messages.push(toolResult(reply.tool_call, result));
  }

  // 达到最大步数，转人工
  return escalate('达到最大步数，转人工');
}
```

:::

---

## 2. 工具 Schema 写法

### 完整示例

::: code-group

```python [Python]
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "search_web",
            "description": "在互联网上搜索信息。当需要查找最新资讯、事实核查、或回答需要外部知识的问题时使用。",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "搜索关键词，应该简洁明确"
                    },
                    "max_results": {
                        "type": "integer",
                        "description": "返回结果数量，默认 5",
                        "default": 5
                    }
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "calculate",
            "description": "执行数学计算。当需要进行数值计算、单位换算、统计分析时使用。",
            "parameters": {
                "type": "object",
                "properties": {
                    "expression": {
                        "type": "string",
                        "description": "数学表达式，支持 + - * / ** 等运算符"
                    }
                },
                "required": ["expression"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": "读取本地文件内容。当需要查看文档、代码、配置文件时使用。",
            "parameters": {
                "type": "object",
                "properties": {
                    "file_path": {
                        "type": "string",
                        "description": "文件路径，如：/path/to/file.txt"
                    }
                },
                "required": ["file_path"]
            }
        }
    }
]
```

```typescript [TypeScript]
import type OpenAI from 'openai';

const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search_web',
      description:
        '在互联网上搜索信息。当需要查找最新资讯、事实核查、或回答需要外部知识的问题时使用。',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: '搜索关键词，应该简洁明确',
          },
          max_results: {
            type: 'integer',
            description: '返回结果数量，默认 5',
            default: 5,
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculate',
      description: '执行数学计算。当需要进行数值计算、单位换算、统计分析时使用。',
      parameters: {
        type: 'object',
        properties: {
          expression: {
            type: 'string',
            description: '数学表达式，支持 + - * / ** 等运算符',
          },
        },
        required: ['expression'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: '读取本地文件内容。当需要查看文档、代码、配置文件时使用。',
      parameters: {
        type: 'object',
        properties: {
          file_path: {
            type: 'string',
            description: '文件路径，如：/path/to/file.txt',
          },
        },
        required: ['file_path'],
      },
    },
  },
];
```

:::

### 关键要素

- **什么时候用**：明确触发条件
- **输入输出示例**：帮助模型理解
- **失败返回什么**：定义错误格式

---

## 3. 全量轨迹日志

::: code-group

```python [Python]
import json
from datetime import datetime

class TrajectoryLogger:
    def __init__(self, log_file="trajectory.jsonl"):
        self.log_file = log_file

    def log(self, event_type, data):
        entry = {
            "timestamp": datetime.now().isoformat(),
            "event_type": event_type,
            "data": data
        }

        with open(self.log_file, 'a') as f:
            f.write(json.dumps(entry, ensure_ascii=False) + '\n')

    def log_thought(self, thought):
        self.log("thought", {"content": thought})

    def log_action(self, tool_name, args):
        self.log("action", {"tool": tool_name, "args": args})

    def log_observation(self, result):
        self.log("observation", {"result": result})
```

```typescript [TypeScript]
import { appendFileSync } from 'node:fs';

type EventType = 'thought' | 'action' | 'observation';

interface TrajectoryEntry {
  timestamp: string;
  event_type: EventType;
  data: Record<string, unknown>;
}

class TrajectoryLogger {
  private readonly logFile: string;

  constructor(logFile = 'trajectory.jsonl') {
    this.logFile = logFile;
  }

  log(eventType: EventType, data: Record<string, unknown>): void {
    const entry: TrajectoryEntry = {
      timestamp: new Date().toISOString(), // ISO 8601 时间戳
      event_type: eventType,
      data,
    };

    // 追加写入 JSONL：每条事件占一行，便于后续回放
    appendFileSync(this.logFile, JSON.stringify(entry) + '\n', 'utf-8');
  }

  logThought(thought: string): void {
    this.log('thought', { content: thought });
  }

  logAction(toolName: string, args: Record<string, unknown>): void {
    this.log('action', { tool: toolName, args });
  }

  logObservation(result: unknown): void {
    this.log('observation', { result });
  }
}
```

:::

---

## 4. 终止条件

::: code-group

```python [Python]
class ReActAgent:
    def __init__(self, max_steps=10):
        self.max_steps = max_steps
        self.action_history = []

    def should_terminate(self, reply, step):
        # 条件 1：任务完成（模型不再调用工具）
        if not reply.tool_call:
            return True, "任务完成"

        # 条件 2：达到最大步数
        if step >= self.max_steps:
            return True, "达到最大步数"

        # 条件 3：循环检测
        if self.detect_loop(reply.tool_call):
            return True, "检测到循环"

        return False, None

    def detect_loop(self, tool_call, threshold=3):
        """检测连续重复动作"""
        action_key = f"{tool_call.function.name}:{tool_call.function.arguments}"
        self.action_history.append(action_key)

        # 检查最近 threshold 次是否相同
        if len(self.action_history) >= threshold:
            recent = self.action_history[-threshold:]
            if len(set(recent)) == 1:
                return True

        return False
```

```typescript [TypeScript]
interface ToolCall {
  id: string;
  function: {
    name: string;
    arguments: string;
  };
}

interface AgentReply {
  content: string | null;
  tool_call?: ToolCall;
}

class ReActAgent {
  readonly maxSteps: number;
  private actionHistory: string[] = [];

  constructor(maxSteps = 10) {
    this.maxSteps = maxSteps;
  }

  shouldTerminate(reply: AgentReply, step: number): [boolean, string | null] {
    // 条件 1：任务完成（模型不再调用工具）
    if (!reply.tool_call) {
      return [true, '任务完成'];
    }

    // 条件 2：达到最大步数
    if (step >= this.maxSteps) {
      return [true, '达到最大步数'];
    }

    // 条件 3：循环检测
    if (this.detectLoop(reply.tool_call)) {
      return [true, '检测到循环'];
    }

    return [false, null];
  }

  /** 检测连续重复动作 */
  private detectLoop(toolCall: ToolCall, threshold = 3): boolean {
    const actionKey = `${toolCall.function.name}:${toolCall.function.arguments}`;
    this.actionHistory.push(actionKey);

    // 检查最近 threshold 次是否完全相同
    if (this.actionHistory.length >= threshold) {
      const recent = this.actionHistory.slice(-threshold);
      if (new Set(recent).size === 1) {
        return true;
      }
    }

    return false;
  }
}
```

:::

---

## 5. 参数错误重试

::: code-group

```python [Python]
def execute_tool_with_retry(tool_call, max_retries=3):
    for i in range(max_retries):
        try:
            # 解析参数
            args = json.loads(tool_call.function.arguments)

            # 验证参数
            validate_tool_args(tool_call.function.name, args)

            # 执行工具
            result = execute_tool(tool_call.function.name, args)

            return result

        except json.JSONDecodeError as e:
            if i < max_retries - 1:
                # 让模型修正参数
                tool_call = fix_tool_args(tool_call, str(e))
            else:
                return {"error": f"参数解析失败：{str(e)}"}

        except ValueError as e:
            if i < max_retries - 1:
                tool_call = fix_tool_args(tool_call, str(e))
            else:
                return {"error": f"参数验证失败：{str(e)}"}

        except Exception as e:
            return {"error": f"工具执行失败：{str(e)}"}
```

```typescript [TypeScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,   // DeepSeek 的 Key 也填在这里
  baseURL: process.env.OPENAI_BASE_URL,  // DeepSeek 填 https://api.deepseek.com
});

interface ToolCall {
  id: string;
  function: {
    name: string;
    arguments: string;
  };
}

// 参数不合法时抛出，对应 Python 的 ValueError
class ValidationError extends Error {}

// 参数校验：不合法时抛出 ValidationError
function validateToolArgs(toolName: string, args: Record<string, unknown>): void {
  if (toolName === 'search_web' && typeof args.query !== 'string') {
    throw new ValidationError('search_web 缺少字符串类型的 query 参数');
  }
  if (toolName === 'calculate' && typeof args.expression !== 'string') {
    throw new ValidationError('calculate 缺少字符串类型的 expression 参数');
  }
}

// 执行工具：示例实现，实际项目中按工具名分发
async function executeTool(toolName: string, args: Record<string, unknown>): Promise<unknown> {
  return { tool: toolName, args, ok: true };
}

// 让模型根据报错修正工具参数
async function fixToolArgs(toolCall: ToolCall, errorMessage: string): Promise<ToolCall> {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: '根据错误信息修正工具调用的 arguments，只返回合法的 JSON 对象，不要解释。',
      },
      {
        role: 'user',
        content:
          `工具：${toolCall.function.name}\n` +
          `原参数：${toolCall.function.arguments}\n` +
          `错误：${errorMessage}`,
      },
    ],
    response_format: { type: 'json_object' },
  });
  const fixed = response.choices[0].message.content ?? toolCall.function.arguments;
  return {
    ...toolCall,
    function: { ...toolCall.function, arguments: fixed },
  };
}

async function executeToolWithRetry(
  toolCall: ToolCall,
  maxRetries = 3,
): Promise<unknown> {
  let current = toolCall;
  let attempt = 0;

  while (true) {
    try {
      // 解析参数
      const args = JSON.parse(current.function.arguments) as Record<string, unknown>;

      // 验证参数
      validateToolArgs(current.function.name, args);

      // 执行工具
      return await executeTool(current.function.name, args);
    } catch (error) {
      if (error instanceof SyntaxError) {
        // JSON 解析失败
        if (attempt < maxRetries - 1) {
          current = await fixToolArgs(current, error.message); // 让模型修正参数
          attempt += 1;
          continue;
        }
        return { error: `参数解析失败：${error.message}` };
      }

      if (error instanceof ValidationError) {
        // 参数验证失败
        if (attempt < maxRetries - 1) {
          current = await fixToolArgs(current, error.message); // 让模型修正参数
          attempt += 1;
          continue;
        }
        return { error: `参数验证失败：${error.message}` };
      }

      // 其他异常视为工具执行失败，不重试
      const message = error instanceof Error ? error.message : String(error);
      return { error: `工具执行失败：${message}` };
    }
  }
}
```

:::

---

## 6. 降级到人工

::: code-group

```python [Python]
def escalate(reason, context):
    """无法自动完成时，降级到人工"""
    return {
        "status": "escalated",
        "reason": reason,
        "context": context,
        "message": f"任务需要人工介入：{reason}\n\n当前进度：\n{context}"
    }

# 使用示例
def run_agent(user_task):
    agent = ReActAgent(max_steps=10)
    messages = [{"role": "user", "content": user_task}]

    for step in range(agent.max_steps):
        reply = llm(messages, tools=TOOLS)

        should_stop, reason = agent.should_terminate(reply, step)

        if should_stop:
            if reason == "任务完成":
                return reply.content
            else:
                # 降级到人工
                return escalate(reason, format_messages(messages))

        # 执行工具
        result = execute_tool_with_retry(reply.tool_call)

        # 检查是否有不可恢复错误
        if result.get("error") and "不可恢复" in result["error"]:
            return escalate("工具执行失败", format_messages(messages))

        messages.append(reply)
        messages.append(tool_result(result))

    return escalate("达到最大步数", format_messages(messages))
```

```typescript [TypeScript]
import type OpenAI from 'openai';

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

interface ToolCall {
  id: string;
  function: {
    name: string;
    arguments: string;
  };
}

interface LLMReply {
  role: 'assistant';
  content: string | null;
  tool_call?: ToolCall;
}

// 以下依赖分别实现于第 1、2、4、5 节
declare function llm(
  messages: ChatMessage[],
  tools: OpenAI.Chat.Completions.ChatCompletionTool[],
): Promise<LLMReply>;
declare const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[];
declare class ReActAgent {
  readonly maxSteps: number;
  constructor(maxSteps?: number);
  shouldTerminate(reply: LLMReply, step: number): [boolean, string | null];
}
declare function executeToolWithRetry(toolCall: ToolCall, maxRetries?: number): Promise<unknown>;

interface Escalation {
  status: 'escalated';
  reason: string;
  context: string;
  message: string;
}

// 无法自动完成时，降级到人工
function escalate(reason: string, context: string): Escalation {
  return {
    status: 'escalated',
    reason,
    context,
    message: `任务需要人工介入：${reason}\n\n当前进度：\n${context}`,
  };
}

// 把内部回复转成 OpenAI 的 assistant 消息，便于追加回历史
function toAssistantMessage(reply: LLMReply): ChatMessage {
  if (reply.tool_call) {
    return {
      role: 'assistant',
      content: reply.content,
      tool_calls: [
        {
          id: reply.tool_call.id,
          type: 'function' as const,
          function: reply.tool_call.function,
        },
      ],
    };
  }
  return { role: 'assistant', content: reply.content ?? '' };
}

// 把工具结果包装成 tool 消息
function toolResult(toolCall: ToolCall, result: unknown): ChatMessage {
  return {
    role: 'tool',
    tool_call_id: toolCall.id,
    content: JSON.stringify(result),
  };
}

// 把消息历史格式化为可读文本，便于人工接手
function formatMessages(messages: ChatMessage[]): string {
  return messages.map((msg) => JSON.stringify(msg)).join('\n');
}

// 判断工具返回值是否为错误对象
function isErrorResult(result: unknown): result is { error: string } {
  return (
    typeof result === 'object' &&
    result !== null &&
    'error' in result &&
    typeof (result as { error?: unknown }).error === 'string'
  );
}

// 使用示例
async function runAgent(userTask: string): Promise<string | Escalation> {
  const agent = new ReActAgent(10);
  const messages: ChatMessage[] = [{ role: 'user', content: userTask }];

  for (let step = 0; step < agent.maxSteps; step++) {
    const reply = await llm(messages, TOOLS);

    const [shouldStop, reason] = agent.shouldTerminate(reply, step);

    if (shouldStop) {
      if (reason === '任务完成') {
        return reply.content ?? '';
      }
      // 降级到人工
      return escalate(reason ?? '未知原因', formatMessages(messages));
    }

    // 执行工具（此时 reply.tool_call 必然存在）
    const toolCall = reply.tool_call as ToolCall;
    const result = await executeToolWithRetry(toolCall);

    // 检查是否有不可恢复错误
    if (isErrorResult(result) && result.error.includes('不可恢复')) {
      return escalate('工具执行失败', formatMessages(messages));
    }

    messages.push(toAssistantMessage(reply));
    messages.push(toolResult(toolCall, result));
  }

  return escalate('达到最大步数', formatMessages(messages));
}
```

:::

---

## 练习任务

1. 从零实现 ReAct 循环，不使用框架
2. 实现 3 个工具：搜索、计算、文件读取
3. 实现完整的轨迹日志
4. 实现三种终止条件
5. 实现参数错误重试
6. 实现降级到人工

---

## 验收检查

- [ ] ReAct 循环能正常运行
- [ ] 工具 schema 包含触发条件、示例、错误格式
- [ ] 轨迹日志完整记录每一步
- [ ] 三种终止条件都能触发
- [ ] 参数错误能自动重试
- [ ] 不可恢复时能降级到人工
