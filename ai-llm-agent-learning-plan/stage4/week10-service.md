# W10 · 服务化

**第 10 周 · 约 8 小时**

---

## 学习目标

1. 掌握 FastAPI 分层（路由 / 业务 / 模型调用）
2. 实现鉴权与限流
3. 实现会话与文件存储（Postgres / Redis）
4. 实现异步与并发
5. 实现按用户统计 token 与费用

---

## 1. FastAPI 分层架构

### 项目结构

```
app/
├── main.py              # 应用入口
├── routers/             # 路由层
│   ├── chat.py
│   ├── auth.py
│   └── admin.py
├── services/            # 业务层
│   ├── chat_service.py
│   ├── user_service.py
│   └── billing_service.py
├── models/              # 数据模型
│   ├── user.py
│   ├── conversation.py
│   └── usage.py
├── core/                # 核心配置
│   ├── config.py
│   ├── security.py
│   └── database.py
└── utils/               # 工具函数
    ├── llm.py
    └── helpers.py
```

### 分层示例

```python
# routers/chat.py - 路由层
from fastapi import APIRouter, Depends
from services.chat_service import ChatService

router = APIRouter(prefix="/api/chat", tags=["chat"])

@router.post("/")
async def chat(
    message: str,
    user = Depends(get_current_user),
    chat_service: ChatService = Depends()
):
    return await chat_service.process(user.id, message)

# services/chat_service.py - 业务层
class ChatService:
    def __init__(self, llm_client, db):
        self.llm = llm_client
        self.db = db

    async def process(self, user_id, message):
        # 业务逻辑
        conversation = await self.get_or_create_conversation(user_id)
        response = await self.llm.chat(message, conversation.history)
        await self.save_message(conversation.id, message, response)
        await self.record_usage(user_id, response.usage)
        return response

# utils/llm.py - 模型调用层
class LLMClient:
    def __init__(self, api_key):
        self.client = OpenAI(api_key=api_key)

    async def chat(self, message, history):
        return await self.client.chat.completions.create(
            model="gpt-4o-mini",
            messages=history + [{"role": "user", "content": message}]
        )
```

---

## 2. 鉴权与限流

### JWT 鉴权

```python
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer
import jwt

security = HTTPBearer()

def get_current_user(token = Depends(security)):
    try:
        payload = jwt.decode(token.credentials, SECRET_KEY, algorithms=["HS256"])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return get_user(user_id)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
```

### 限流

```python
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

@app.post("/api/chat")
@limiter.limit("10/minute")  # 每分钟最多 10 次
async def chat(request: Request, message: str):
    # ...
```

### 用户级限流

```python
def user_rate_limit(user_id: str):
    key = f"rate_limit:{user_id}"
    count = redis.incr(key)
    if count == 1:
        redis.expire(key, 60)  # 60 秒窗口

    if count > 10:
        raise HTTPException(status_code=429, detail="请求过于频繁")
```

---

## 3. 会话与文件存储

### PostgreSQL 存储

```python
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

Base = declarative_base()

class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer)
    title = Column(String(200))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)

class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True)
    conversation_id = Column(Integer)
    role = Column(String(20))
    content = Column(Text)
    tokens = Column(Integer)
    created_at = Column(DateTime)

# 初始化
engine = create_engine(DATABASE_URL)
Base.metadata.create_all(engine)
Session = sessionmaker(bind=engine)
```

### Redis 缓存

```python
import redis
import json

redis_client = redis.Redis(host='localhost', port=6379, db=0)

def cache_conversation(conversation_id, messages, ttl=3600):
    key = f"conversation:{conversation_id}"
    redis_client.setex(key, ttl, json.dumps(messages))

def get_cached_conversation(conversation_id):
    key = f"conversation:{conversation_id}"
    data = redis_client.get(key)
    return json.loads(data) if data else None
```

---

## 4. 异步与并发

### 异步 LLM 调用

```python
import asyncio
from openai import AsyncOpenAI

client = AsyncOpenAI(api_key=API_KEY)

async def chat_async(message):
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": message}]
    )
    return response

# 并发处理多个请求
async def handle_batch(messages):
    tasks = [chat_async(msg) for msg in messages]
    return await asyncio.gather(*tasks)
```

### 后台任务

```python
from fastapi import BackgroundTasks

@app.post("/api/chat")
async def chat(message: str, background_tasks: BackgroundTasks):
    response = await process_chat(message)

    # 后台任务：记录日志、发送通知等
    background_tasks.add_task(log_usage, message, response)
    background_tasks.add_task(send_notification, response)

    return response
```

---

## 5. Token 与费用统计

### 用量记录

```python
class Usage(Base):
    __tablename__ = "usage"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer)
    model = Column(String(50))
    prompt_tokens = Column(Integer)
    completion_tokens = Column(Integer)
    total_tokens = Column(Integer)
    cost = Column(Float)
    created_at = Column(DateTime)

def record_usage(user_id, response):
    usage = Usage(
        user_id=user_id,
        model=response.model,
        prompt_tokens=response.usage.prompt_tokens,
        completion_tokens=response.usage.completion_tokens,
        total_tokens=response.usage.total_tokens,
        cost=calculate_cost(response.usage),
        created_at=datetime.now()
    )
    db.add(usage)
    db.commit()
```

### 费用计算

```python
PRICING = {
    "gpt-4o-mini": {"input": 0.00015, "output": 0.0006},  # per 1K tokens
    "gpt-4o": {"input": 0.005, "output": 0.015}
}

def calculate_cost(usage):
    pricing = PRICING.get(usage.model, PRICING["gpt-4o-mini"])

    input_cost = (usage.prompt_tokens / 1000) * pricing["input"]
    output_cost = (usage.completion_tokens / 1000) * pricing["output"]

    return input_cost + output_cost
```

### 用户用量查询

```python
@app.get("/api/usage")
async def get_usage(user = Depends(get_current_user)):
    # 今日用量
    today = db.query(func.sum(Usage.total_tokens)).filter(
        Usage.user_id == user.id,
        Usage.created_at >= datetime.today()
    ).scalar() or 0

    # 本月用量
    month = db.query(func.sum(Usage.total_tokens)).filter(
        Usage.user_id == user.id,
        Usage.created_at >= datetime.today().replace(day=1)
    ).scalar() or 0

    return {
        "today_tokens": today,
        "month_tokens": month,
        "today_cost": calculate_cost_from_tokens(today),
        "month_cost": calculate_cost_from_tokens(month)
    }
```

---

## 练习任务

1. 搭建 FastAPI 分层架构
2. 实现 JWT 鉴权
3. 实现用户级限流
4. 实现 PostgreSQL + Redis 存储
5. 实现异步 LLM 调用
6. 实现 token 与费用统计

---

## 验收检查

- [ ] 路由、业务、模型调用分层清晰
- [ ] 鉴权能正确验证用户身份
- [ ] 限流能防止滥用
- [ ] 会话能持久化存储
- [ ] 异步调用能处理并发
- [ ] 能查询用户用量和费用
