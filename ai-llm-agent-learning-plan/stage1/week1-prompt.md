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

```python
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

### 前端处理（SSE）

```javascript
const eventSource = new EventSource('/api/chat');
eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    appendToChat(data.content);
};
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

```python
response = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{
        "role": "user",
        "content": "提取以下文本中的姓名和年龄，以 JSON 格式返回：张三今年25岁"
    }],
    response_format={"type": "json_object"}
)
```

### 解析失败重试

```python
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

---

## 5. Token 预算与截断策略

### 计算 Token

```python
import tiktoken

def count_tokens(text, model="gpt-4o-mini"):
    encoding = tiktoken.encoding_for_model(model)
    return len(encoding.encode(text))
```

### 截断策略

```python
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
