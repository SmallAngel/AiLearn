# Node.js 服务常用库

本页按「解决什么问题」整理 Node.js 后端常用库，给出选型建议、安装命令和最小 TypeScript 示例。Express 的完整用法单独放在 [`express/`](express/使用手册.md)，这里只做横向对比。

## 选型速查

| 场景 | 推荐 | 说明 |
|------|------|------|
| 轻量 HTTP 服务、生态成熟 | **Express 5** | 中间件生态最大，教程多，适合快速开发 |
| 高性能、内置 Schema 校验 | **Fastify** | 插件体系完善，自带 JSON Schema 校验与日志 |
| 喜欢中间件洋葱模型 | **Koa** | 轻量、async 中间件，需要自己组合生态 |
| 边缘 / 多运行时 | **Hono** | 体积小，适配 Node、Bun、Deno、Cloudflare Workers |
| 企业级、模块化、依赖注入 | **NestJS** | 约定完整，适合中大型团队，学习成本较高 |
| 参数校验 | **Zod** | TypeScript 优先，类型自动推导 |
| 环境变量 | Node 内置 `--env-file` / **dotenv** | Node 20.6+ 可直接加载 `.env` |
| 日志 | **pino** | 高性能结构化 JSON 日志，适合生产 |
| HTTP 客户端 | 原生 `fetch` / **undici** / **axios** | Node 18+ 自带 `fetch`，优先原生 |
| 数据库 ORM | **Prisma** / **Drizzle** / **TypeORM** | 新项目优先 Prisma 或 Drizzle |
| 数据库驱动 | `pg` / `mysql2` / `mongoose` | 需要精细控制 SQL 时直接用驱动 |
| 认证 | **jose** / `jsonwebtoken` | JWT 签发与校验；新项目推荐 `jose` |
| 安全中间件 | **helmet** / **cors** / **express-rate-limit** | 安全响应头、跨域、限流 |
| 文件上传 | **multer** | Express 生态最常用 |
| 测试 | **Vitest** + **supertest** | 单元测试 + HTTP 接口测试 |
| API 文档 | **swagger-ui-express** / **zod-to-openapi** | 生成 Swagger / OpenAPI 页面 |
| 缓存与队列 | **ioredis** / **bullmq** | Redis 客户端与后台任务队列 |

## Web 框架

### Express 5

```bash
npm install express
npm install -D @types/express @types/node
```

```typescript
import express from 'express';

const app = express();
app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(3000, () => {
  console.log('http://localhost:3000');
});
```

完整安装与工程用法见 [Express 安装](express/安装.md) 和 [Express 使用手册](express/使用手册.md)。

### Fastify

```bash
npm install fastify
```

```typescript
import Fastify from 'fastify';

const app = Fastify({ logger: true });

app.get('/health', async () => {
  return { ok: true }; // Fastify 自动序列化为 JSON
});

await app.listen({ port: 3000, host: '0.0.0.0' });
```

### Hono

```bash
npm install hono @hono/node-server
```

```typescript
import { Hono } from 'hono';
import { serve } from '@hono/node-server';

const app = new Hono();

app.get('/health', (c) => c.json({ ok: true }));

serve({ fetch: app.fetch, port: 3000 });
```

### Koa

```bash
npm install koa
npm install -D @types/koa
```

```typescript
import Koa from 'koa';

const app = new Koa();

app.use(async (ctx) => {
  ctx.body = { ok: true };
});

app.listen(3000);
```

### NestJS

```bash
npm install -g @nestjs/cli
nest new my-api
```

NestJS 自带模块、控制器、服务、依赖注入和 CLI，适合中大型项目；小型服务用 Express / Fastify 通常更轻。

## 参数校验：Zod

```bash
npm install zod
```

```typescript
import { z } from 'zod';

const createUserSchema = z.object({
  name: z.string().min(1).max(50),
  age: z.number().int().positive().max(150),
  email: z.email(), // Zod 4 写法；旧版可用 z.string().email()
});

type CreateUserInput = z.infer<typeof createUserSchema>;

const result = createUserSchema.safeParse({
  name: '张三',
  age: 28,
  email: 'zhangsan@example.com',
});

if (result.success) {
  const input: CreateUserInput = result.data;
  console.log(input);
  // 输出：{ name: '张三', age: 28, email: 'zhangsan@example.com' }
} else {
  console.error(result.error.issues); // 校验失败原因列表
}
```

> 建议在 HTTP 边界用 Zod 校验 `body` / `query` / `params`，把 `result.data` 作为可信输入传给业务层。

## 环境变量与配置

Node.js 20.6+ 支持直接加载 `.env`：

```bash
node --env-file=.env dist/index.js
```

开发时用 `tsx`：

```bash
npx tsx --env-file=.env src/index.ts
```

需要兼容旧版 Node 时安装 `dotenv`：

```bash
npm install dotenv
```

```typescript
import 'dotenv/config';

const port = Number(process.env.PORT ?? 3000);
if (Number.isNaN(port)) {
  throw new Error('PORT 必须是数字');
}

console.log(`服务端口：${port}`);
```

> `.env` 不要提交到 Git；只把 `.env.example` 模板提交到仓库。

## 日志：pino

```bash
npm install pino
npm install -D pino-pretty
```

```typescript
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  // 开发环境可用 pino-pretty 美化输出
  transport: process.env.NODE_ENV !== 'production'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
});

logger.info({ port: 3000 }, '服务启动');
logger.error({ err: new Error('数据库连接失败') }, '启动失败');
```

生产环境输出 JSON 便于采集；不要用 `console.log` 记录敏感信息。

## HTTP 客户端

### 原生 fetch（Node 18+）

```typescript
const response = await fetch('https://api.example.com/users', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: '张三' }),
});

if (!response.ok) {
  throw new Error(`请求失败：${response.status}`);
}

const data = (await response.json()) as { id: string; name: string };
console.log(data.id);
```

### axios

```bash
npm install axios
```

```typescript
import axios from 'axios';

const client = axios.create({
  baseURL: process.env.API_BASE_URL ?? 'https://api.example.com',
  timeout: 10_000,
});

const { data } = await client.get<{ id: string; name: string }>('/users/1');
console.log(data.name);
```

## 数据库与 ORM

### Prisma

```bash
npm install prisma @prisma/client
npx prisma init
```

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const users = await prisma.user.findMany({
  where: { active: true },
  take: 10,
});

console.log(users);
await prisma.$disconnect();
```

### Drizzle ORM + PostgreSQL

```bash
npm install drizzle-orm pg
npm install -D drizzle-kit @types/pg
```

```typescript
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const rows = await pool.query('SELECT id, name FROM users LIMIT 10');
console.log(rows.rows);
```

### Mongoose（MongoDB）

```bash
npm install mongoose
```

```typescript
import mongoose from 'mongoose';

await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/demo');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
});

const User = mongoose.model('User', UserSchema);
const users = await User.find().lean();
console.log(users);
```

## 认证与安全

### JWT：jose

```bash
npm install jose
```

```typescript
import { SignJWT, jwtVerify } from 'jose';

const secret = new TextEncoder().encode(process.env.JWT_SECRET ?? 'dev-secret-change-me');

const token = await new SignJWT({ role: 'user' })
  .setProtectedHeader({ alg: 'HS256' })
  .setSubject('user-1')
  .setExpirationTime('1h')
  .sign(secret);

const { payload } = await jwtVerify(token, secret);
console.log(payload.sub, payload.role); // 输出：user-1 user
```

### 安全中间件（Express）

```bash
npm install helmet cors express-rate-limit
npm install -D @types/cors
```

```typescript
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

const app = express();

app.use(helmet()); // 设置常见安全响应头
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? [] }));
app.use(rateLimit({ windowMs: 60_000, limit: 100 })); // 每个 IP 每分钟最多 100 次
```

### 密码哈希

```bash
npm install bcryptjs
```

```typescript
import bcrypt from 'bcryptjs';

const hash = await bcrypt.hash('user-password', 10);
const ok = await bcrypt.compare('user-password', hash);
console.log(ok); // 输出：true
```

## 文件上传：multer

```bash
npm install multer
npm install -D @types/multer
```

```typescript
import express from 'express';
import multer from 'multer';

const app = express();
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 最大 5MB
});

app.post('/upload', upload.single('file'), (req, res) => {
  res.json({ filename: req.file?.filename, size: req.file?.size });
});
```

更多上传校验与下载示例见 [文件上传与下载](../功能模块/文件上传与下载.md)。

## 测试：Vitest + supertest

```bash
npm install -D vitest supertest @types/supertest
```

```typescript
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';

describe('GET /health', () => {
  it('返回 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
```

更多测试组织与质量门禁见 [工程规范与质量保障](../开发手册/3.工程规范与质量保障.md)。

## 缓存与队列：Redis / BullMQ

```bash
npm install ioredis
```

```typescript
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL ?? 'redis://127.0.0.1:6379');

await redis.set('user:1:name', '张三', 'EX', 3600);
const name = await redis.get('user:1:name');
console.log(name); // 输出：张三
```

```bash
npm install bullmq
```

```typescript
import { Queue, Worker } from 'bullmq';

const connection = { host: '127.0.0.1', port: 6379 };
const queue = new Queue('email', { connection });

await queue.add('send', { to: 'user@example.com' });

new Worker('email', async (job) => {
  console.log('发送邮件：', job.data.to);
}, { connection });
```

## 选型组合建议

| 项目类型 | 推荐组合 |
|----------|----------|
| 小型 API / 学习项目 | Express 5 + Zod + pino + Vitest |
| 高性能 JSON API | Fastify + Zod / JSON Schema + pino + Vitest |
| 中大型企业服务 | NestJS + class-validator / Zod + Prisma + Vitest |
| AI 流式接口 | Express 5（SSE）或 Fastify + OpenAI SDK + pino |
| 边缘 / 多运行时 | Hono + Zod |

## 官方文档

- Express：<https://expressjs.com/>
- Fastify：<https://fastify.dev/>
- Hono：<https://hono.dev/>
- Koa：<https://koajs.com/>
- NestJS：<https://docs.nestjs.com/>
- Zod：<https://zod.dev/>
- pino：<https://getpino.io/>
- Prisma：<https://www.prisma.io/docs>
- Drizzle：<https://orm.drizzle.team/docs/overview>
- Vitest：<https://vitest.dev/>
