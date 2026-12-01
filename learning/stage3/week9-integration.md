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

```python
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

---

## 2. MCP Server 接入

### 什么是 MCP

Model Context Protocol（MCP）是一个标准化协议，用于将工具、数据源暴露给 LLM。

### 接入示例

```python
from mcp import Client

# 连接 MCP server
client = Client("http://localhost:3000")

# 获取可用工具
tools = client.list_tools()

# 调用工具
result = client.call_tool("search", {"query": "AI 最新进展"})
```

### 常用 MCP Server

- **文件系统**：读写本地文件
- **数据库**：查询 SQL 数据库
- **API 集成**：调用第三方 API
- **浏览器**：自动化网页操作

---

## 3. 记忆系统

### 短期记忆（本轮对话）

```python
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

### 长期记忆（用户偏好、历史结论）

```python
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

---

## 4. 成本控制

### 步数上限

```python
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

### Token 预算

```python
def check_token_budget(messages, max_tokens=4000):
    total = sum(count_tokens(m["content"]) for m in messages)

    if total > max_tokens:
        # 截断或摘要
        return truncate_messages(messages, max_tokens)

    return messages
```

### 缓存

```python
from functools import lru_cache

@lru_cache(maxsize=1000)
def cached_llm_call(prompt_hash):
    """缓存相同 prompt 的结果"""
    return llm_call(prompt_hash)

def llm_with_cache(prompt):
    prompt_hash = hash(prompt)
    return cached_llm_call(prompt_hash)
```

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
