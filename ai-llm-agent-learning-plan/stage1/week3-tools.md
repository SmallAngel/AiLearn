# W3 · 工具调用（Function / Tool Calling）

**第 3 周 · 约 10 小时**

---

## 学习目标

1. 掌握工具调用的完整流程
2. 实现多工具选择
3. 实现参数校验失败重试
4. 实现最大轮次保护
5. 完成交付物 1

---

## 1. 工具调用流程

```
用户输入 → 模型分析 → 返回工具调用意图 → 执行工具 → 结果回传 → 模型继续生成
```

### 完整消息序列

```
1. user: "北京今天天气怎么样？"
2. assistant: {tool_call: get_weather(city="北京")}
3. tool: {"temperature": 25, "condition": "晴"}
4. assistant: "北京今天晴天，气温 25 度"
```

---

## 2. 定义工具 Schema

```python
tools = [
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "获取指定城市的天气信息",
            "parameters": {
                "type": "object",
                "properties": {
                    "city": {
                        "type": "string",
                        "description": "城市名称，如：北京、上海"
                    }
                },
                "required": ["city"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "calculate",
            "description": "执行数学计算",
            "parameters": {
                "type": "object",
                "properties": {
                    "expression": {
                        "type": "string",
                        "description": "数学表达式，如：1+2*3"
                    }
                },
                "required": ["expression"]
            }
        }
    }
]
```

---

## 3. 实现工具调用

```python
def chat_with_tools(user_input):
    messages = [{"role": "user", "content": user_input}]

    # 第一次调用：模型决定是否使用工具
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        tools=tools,
        tool_choice="auto"
    )

    message = response.choices[0].message

    # 检查是否有工具调用
    if message.tool_calls:
        # 执行工具
        for tool_call in message.tool_calls:
            result = execute_tool(tool_call)

            # 将工具结果添加到消息历史
            messages.append(message)
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": json.dumps(result)
            })

        # 第二次调用：模型基于工具结果生成回复
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages
        )

    return response.choices[0].message.content
```

---

## 4. 工具执行

```python
def execute_tool(tool_call):
    function_name = tool_call.function.name
    arguments = json.loads(tool_call.function.arguments)

    if function_name == "get_weather":
        return get_weather(**arguments)
    elif function_name == "calculate":
        return calculate(**arguments)
    else:
        return {"error": f"未知工具：{function_name}"}

def get_weather(city):
    # 实际调用天气 API
    return {"city": city, "temperature": 25, "condition": "晴"}

def calculate(expression):
    try:
        result = eval(expression)  # 注意：生产环境需要安全检查
        return {"expression": expression, "result": result}
    except Exception as e:
        return {"error": str(e)}
```

---

## 5. 参数校验失败重试

```python
def validate_and_retry(tool_call, max_retries=3):
    for i in range(max_retries):
        try:
            args = json.loads(tool_call.function.arguments)
            validate_args(tool_call.function.name, args)
            return args
        except (json.JSONDecodeError, ValueError) as e:
            if i < max_retries - 1:
                # 让模型修正参数
                tool_call = fix_tool_call(tool_call, str(e))
            else:
                raise
```

---

## 6. 最大轮次保护

```python
def chat_with_tools_loop(user_input, max_turns=5):
    messages = [{"role": "user", "content": user_input}]

    for turn in range(max_turns):
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            tools=tools
        )

        message = response.choices[0].message

        # 没有工具调用，直接返回
        if not message.tool_calls:
            return message.content

        # 执行工具并继续循环
        for tool_call in message.tool_calls:
            result = execute_tool(tool_call)
            messages.append(message)
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": json.dumps(result)
            })

    # 达到最大轮次，强制生成回复
    messages.append({
        "role": "system",
        "content": "请基于已有信息生成最终回复，不要再调用工具"
    })
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages
    )
    return response.choices[0].message.content
```

---

## 交付物 1：带工具的对话 Web 应用

### 功能要求

- [ ] 流式打字机效果
- [ ] 多轮记忆（可选策略）
- [ ] 模型切换（至少 2 个模型）
- [ ] 2 个可调用工具
- [ ] 异常不白屏（有错误提示）

### 技术栈

- 后端：FastAPI
- 前端：HTML + JavaScript（或 Next.js / Streamlit）
- 模型：OpenAI / DeepSeek / 通义

---

## 验收检查

- [ ] 能画出工具调用的完整消息序列
- [ ] 工具参数错误时能自动重试
- [ ] 达到最大轮次后能强制收尾
- [ ] 交付物 1 功能完整
