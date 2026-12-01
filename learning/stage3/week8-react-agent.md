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

```python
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

---

## 2. 工具 Schema 写法

### 完整示例

```python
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

### 关键要素

- **什么时候用**：明确触发条件
- **输入输出示例**：帮助模型理解
- **失败返回什么**：定义错误格式

---

## 3. 全量轨迹日志

```python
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

---

## 4. 终止条件

```python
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

---

## 5. 参数错误重试

```python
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

---

## 6. 降级到人工

```python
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
