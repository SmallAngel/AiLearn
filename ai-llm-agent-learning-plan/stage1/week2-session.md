# W2 · 会话与工程骨架

**第 2 周 · 约 8 小时**

---

## 学习目标

1. 掌握多轮记忆三种做法：全量、滑动窗口、摘要压缩
2. 搭建 FastAPI 后端 + 最简前端
3. 实现流式接口、超时、重试、错误提示
4. 实现 system prompt 版本管理

---

## 1. 多轮记忆策略

### 全量记忆

```python
messages = [system_prompt]
# 每次对话都追加
messages.append({"role": "user", "content": user_input})
messages.append({"role": "assistant", "content": reply})
```

**优点**：完整上下文  
**缺点**：token 消耗大，容易超长

### 滑动窗口

```python
def sliding_window(messages, window_size=10):
    """只保留最近 N 轮对话"""
    system = messages[0]
    history = messages[1:]
    return [system] + history[-window_size:]
```

**优点**：token 可控  
**缺点**：丢失早期上下文

### 摘要压缩

```python
def summarize_history(messages):
    """将历史对话压缩为摘要"""
    if len(messages) < 5:
        return messages

    # 让模型生成摘要
    summary = llm.chat([
        {"role": "system", "content": "请将以下对话压缩为 100 字摘要"},
        {"role": "user", "content": str(messages[1:])}
    ])

    return [messages[0], {"role": "assistant", "content": f"[对话摘要：{summary}]"}]
```

---

## 2. FastAPI 后端搭建

### 项目结构

```
stage1/
├── main.py          # FastAPI 入口
├── chat.py          # 对话逻辑
├── prompts/         # system prompt 版本管理
│   ├── v1.txt
│   └── v2.txt
├── static/          # 前端文件
└── requirements.txt
```

### 基础代码

```python
# main.py
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
import asyncio

app = FastAPI()

@app.post("/api/chat")
async def chat(message: str):
    async def generate():
        async for chunk in chat_stream(message):
            yield f"data: {chunk}\n\n"
    return StreamingResponse(generate(), media_type="text/event-stream")
```

---

## 3. 错误处理

### 超时处理

```python
import asyncio

async def chat_with_timeout(message, timeout=30):
    try:
        return await asyncio.wait_for(chat(message), timeout=timeout)
    except asyncio.TimeoutError:
        return "请求超时，请重试"
```

### 重试机制

```python
async def chat_with_retry(message, max_retries=3):
    for i in range(max_retries):
        try:
            return await chat(message)
        except Exception as e:
            if i == max_retries - 1:
                raise
            await asyncio.sleep(2 ** i)  # 指数退避
```

### 错误提示

```python
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"error": "服务暂时不可用，请稍后重试"}
    )
```

---

## 4. System Prompt 版本管理

### 目录结构

```
prompts/
├── v1.txt      # 初版
├── v2.txt      # 优化版
└── current -> v2.txt  # 当前使用版本
```

### 加载方式

```python
def load_prompt(version="current"):
    with open(f"prompts/{version}.txt", "r") as f:
        return f.read()
```

### Git 管理

```bash
# 每次修改 prompt 都提交
git add prompts/
git commit -m "update: 优化客服场景 prompt"
git tag prompt-v2
```

---

## 练习任务

1. 实现三种记忆策略，对比 token 消耗
2. 搭建 FastAPI + 前端的最小可运行项目
3. 实现流式接口 + 超时 + 重试
4. 建立 prompts/ 目录，提交 2 个版本

---

## 验收检查

- [ ] 能根据场景选择合适的记忆策略
- [ ] 后端能处理并发请求
- [ ] 前端能显示加载状态和错误提示
- [ ] prompt 修改有版本记录
