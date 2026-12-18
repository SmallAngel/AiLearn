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

::: code-group

```python [Python]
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

```typescript [TypeScript]
// routers/chat.ts - 路由层（依赖：express、@types/express）
import { Router, type Request, type Response } from 'express';
import { ChatService } from '../services/chat_service';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  const user = (req as Request & { user?: { id: number } }).user; // 由鉴权中间件挂载
  if (!user) {
    res.status(401).json({ detail: '未认证' });
    return;
  }
  // 路由层只负责参数传递，业务逻辑交给 ChatService
  const result = await req.app.locals.chatService.process(user.id, req.body.message);
  res.json(result); // 返回模型响应
});

export default router;

// services/chat_service.ts - 业务层
import type { LLMClient, ChatResponse } from '../utils/llm';

export interface Conversation {
  id: number;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface ConversationStore {
  getOrCreate(userId: number): Promise<Conversation>;
  appendMessage(
    conversationId: number,
    role: string,
    content: string,
    tokens: number
  ): Promise<void>;
  recordUsage(userId: number, usage: ChatResponse['usage']): Promise<void>;
}

export class ChatService {
  constructor(
    private readonly llm: LLMClient,
    private readonly store: ConversationStore
  ) {}

  async process(userId: number, message: string): Promise<ChatResponse> {
    // 1. 取出或创建会话
    const conversation = await this.store.getOrCreate(userId);
    // 2. 携带历史消息调用模型
    const response = await this.llm.chat(message, conversation.history);
    // 3. 持久化本轮对话
    await this.store.appendMessage(conversation.id, 'user', message, response.usage.promptTokens);
    await this.store.appendMessage(
      conversation.id,
      'assistant',
      response.content,
      response.usage.completionTokens
    );
    // 4. 记录 token 用量与费用
    await this.store.recordUsage(userId, response.usage);
    return response;
  }
}

// utils/llm.ts - 模型调用层（依赖：openai）
import OpenAI from 'openai';

export interface ChatResponse {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export class LLMClient {
  private readonly client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async chat(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }>
  ): Promise<ChatResponse> {
    const completion = await this.client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [...history, { role: 'user', content: message }],
    });
    return {
      content: completion.choices[0]?.message.content ?? '',
      usage: {
        promptTokens: completion.usage?.prompt_tokens ?? 0,
        completionTokens: completion.usage?.completion_tokens ?? 0,
        totalTokens: completion.usage?.total_tokens ?? 0,
      },
    };
  }
}
```

:::

---

## 2. 鉴权与限流

### JWT 鉴权

::: code-group

```python [Python]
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

```typescript [TypeScript]
// 依赖：express、@types/express、jsonwebtoken、@types/jsonwebtoken
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getUser } from '../services/user_service';

const SECRET_KEY = process.env.JWT_SECRET ?? 'change-me';

interface JwtPayload {
  user_id: number;
}

// 扩展 Request 类型，供后续中间件读取当前用户
declare global {
  namespace Express {
    interface Request {
      user?: { id: number; name: string };
    }
  }
}

export function getCurrentUser(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  try {
    // 校验签名与过期时间，算法固定为 HS256
    const payload = jwt.verify(token, SECRET_KEY, { algorithms: ['HS256'] }) as JwtPayload;
    const userId = payload.user_id;
    if (!userId) {
      res.status(401).json({ detail: 'Invalid token' });
      return;
    }
    req.user = getUser(userId); // 挂载当前用户
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ detail: 'Token expired' }); // token 已过期
      return;
    }
    res.status(401).json({ detail: 'Invalid token' });
  }
}
```

:::

### 限流

::: code-group

```python [Python]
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

```typescript [TypeScript]
// 依赖：express、@types/express、express-rate-limit（v7+）
import express, { type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { processChat } from '../services/chat_service';

const app = express();
app.use(express.json());

// 按客户端 IP 限流：每分钟最多 10 次
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { detail: '请求过于频繁' }, // 超限时返回 HTTP 429
});

app.post('/api/chat', limiter, async (req: Request, res: Response) => {
  const result = await processChat(req.body.message); // 通过限流后才进入业务处理
  res.json(result);
});
```

:::

### 用户级限流

::: code-group

```python [Python]
def user_rate_limit(user_id: str):
    key = f"rate_limit:{user_id}"
    count = redis.incr(key)
    if count == 1:
        redis.expire(key, 60)  # 60 秒窗口

    if count > 10:
        raise HTTPException(status_code=429, detail="请求过于频繁")
```

```typescript [TypeScript]
// 依赖：ioredis
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');

export class TooManyRequestsError extends Error {
  readonly statusCode = 429;

  constructor() {
    super('请求过于频繁');
  }
}

// 用户级限流：60 秒窗口内最多 10 次
export async function checkUserRateLimit(userId: string): Promise<void> {
  const key = `rate_limit:${userId}`;
  const count = await redis.incr(key); // 原子自增，返回当前计数
  if (count === 1) {
    await redis.expire(key, 60); // 第一次计数时设置 60 秒窗口
  }

  if (count > 10) {
    throw new TooManyRequestsError(); // 由全局错误中间件转为 HTTP 429
  }
}
```

:::

---

## 3. 会话与文件存储

### PostgreSQL 存储

::: code-group

```python [Python]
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

```typescript [TypeScript]
// 依赖：typeorm、pg、reflect-metadata
// 需在 tsconfig.json 开启 experimentalDecorators 与 emitDecoratorMetadata
import 'reflect-metadata';
import {
  DataSource,
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id' })
  userId!: number;

  @Column({ length: 200 })
  title!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'conversation_id' })
  conversationId!: number;

  @Column({ length: 20 })
  role!: string;

  @Column('text')
  content!: string;

  @Column({ type: 'int', default: 0 })
  tokens!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

// 初始化数据源；synchronize 会自动建表，生产环境建议改用 migration
export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Conversation, Message],
  synchronize: true,
});

export async function initDatabase(): Promise<void> {
  await AppDataSource.initialize(); // 建立连接并创建表
}
```

:::

### Redis 缓存

::: code-group

```python [Python]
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

```typescript [TypeScript]
// 依赖：ioredis
import Redis from 'ioredis';

const redisClient = new Redis({ host: 'localhost', port: 6379, db: 0 });

// 缓存会话消息，默认 3600 秒过期
export async function cacheConversation(
  conversationId: string,
  messages: unknown,
  ttl = 3600
): Promise<void> {
  const key = `conversation:${conversationId}`;
  await redisClient.setex(key, ttl, JSON.stringify(messages));
}

// 读取缓存的会话消息，未命中返回 null
export async function getCachedConversation<T = unknown>(
  conversationId: string
): Promise<T | null> {
  const key = `conversation:${conversationId}`;
  const data = await redisClient.get(key);
  return data ? (JSON.parse(data) as T) : null;
}
```

:::

---

## 4. 异步与并发

### 异步 LLM 调用

::: code-group

```python [Python]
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

```typescript [TypeScript]
// 依赖：openai
import OpenAI from 'openai';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function chatAsync(message: string) {
  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: message }],
  });
  return response;
}

// 并发处理多个请求，Promise.all 等价于 asyncio.gather
export async function handleBatch(messages: string[]) {
  const tasks = messages.map((msg) => chatAsync(msg));
  return Promise.all(tasks);
}
```

:::

### 后台任务

::: code-group

```python [Python]
from fastapi import BackgroundTasks

@app.post("/api/chat")
async def chat(message: str, background_tasks: BackgroundTasks):
    response = await process_chat(message)

    # 后台任务：记录日志、发送通知等
    background_tasks.add_task(log_usage, message, response)
    background_tasks.add_task(send_notification, response)

    return response
```

```typescript [TypeScript]
// 依赖：express、@types/express
import express, { type Request, type Response } from 'express';
import { processChat } from '../services/chat_service';
import { logUsage, sendNotification } from '../services/background';

const app = express();
app.use(express.json());

app.post('/api/chat', async (req: Request, res: Response) => {
  const message: string = req.body.message;
  const response = await processChat(message);

  // 后台任务：等响应返回后再执行，不阻塞本次请求
  setImmediate(() => {
    Promise.allSettled([logUsage(message, response), sendNotification(response)]).then(
      (results) => {
        const failed = results.filter((item) => item.status === 'rejected');
        if (failed.length > 0) {
          console.error('后台任务执行失败', failed);
        }
      }
    );
  });

  res.json(response);
});
```

:::

---

## 5. Token 与费用统计

### 用量记录

::: code-group

```python [Python]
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

```typescript [TypeScript]
// 依赖：typeorm、pg
import { DataSource, Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import type { ChatCompletion } from 'openai/resources/chat/completions';
import { calculateCost } from './billing';

@Entity('usage')
export class Usage {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id' })
  userId!: number;

  @Column({ length: 50 })
  model!: string;

  @Column({ name: 'prompt_tokens' })
  promptTokens!: number;

  @Column({ name: 'completion_tokens' })
  completionTokens!: number;

  @Column({ name: 'total_tokens' })
  totalTokens!: number;

  @Column('double precision')
  cost!: number;

  @Column({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;
}

// 记录一次模型调用的 token 用量与费用
export async function recordUsage(
  dataSource: DataSource,
  userId: number,
  response: ChatCompletion
): Promise<void> {
  const repo = dataSource.getRepository(Usage);
  const promptTokens = response.usage?.prompt_tokens ?? 0;
  const completionTokens = response.usage?.completion_tokens ?? 0;

  const usage = repo.create({
    userId,
    model: response.model,
    promptTokens,
    completionTokens,
    totalTokens: response.usage?.total_tokens ?? 0,
    cost: calculateCost({
      model: response.model,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
    }),
    createdAt: new Date(),
  });
  await repo.save(usage); // 写入 usage 表
}
```

:::

### 费用计算

::: code-group

```python [Python]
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

```typescript [TypeScript]
interface Pricing {
  input: number; // 每 1K tokens 输入价格（美元）
  output: number; // 每 1K tokens 输出价格（美元）
}

const PRICING: Record<string, Pricing> = {
  'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
  'gpt-4o': { input: 0.005, output: 0.015 },
};

export interface UsageLike {
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
}

export function calculateCost(usage: UsageLike): number {
  const pricing = PRICING[usage.model] ?? PRICING['gpt-4o-mini'];

  const inputCost = (usage.prompt_tokens / 1000) * pricing.input;
  const outputCost = (usage.completion_tokens / 1000) * pricing.output;

  return inputCost + outputCost; // 单位：美元
}
```

:::

### 用户用量查询

::: code-group

```python [Python]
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

```typescript [TypeScript]
// 依赖：express、@types/express、typeorm
import { Router, type Request, type Response } from 'express';
import { AppDataSource } from '../core/database';
import { Usage } from '../models/usage';
import { getCurrentUser } from '../middlewares/auth';
import { calculateCostFromTokens } from '../services/billing';

const router = Router();

router.get('/api/usage', getCurrentUser, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // 今日 token 总量
  const todayTokens = await sumTokens(userId, startOfToday);
  // 本月 token 总量
  const monthTokens = await sumTokens(userId, startOfMonth);

  res.json({
    today_tokens: todayTokens,
    month_tokens: monthTokens,
    today_cost: calculateCostFromTokens(todayTokens),
    month_cost: calculateCostFromTokens(monthTokens),
  });
});

// 按用户与起始时间汇总 total_tokens
async function sumTokens(userId: number, start: Date): Promise<number> {
  const row = await AppDataSource.getRepository(Usage)
    .createQueryBuilder('u')
    .select('COALESCE(SUM(u.totalTokens), 0)', 'total')
    .where('u.userId = :userId', { userId })
    .andWhere('u.createdAt >= :start', { start })
    .getRawOne<{ total: string }>();

  return Number(row?.total ?? 0);
}

export default router;
```

:::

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
