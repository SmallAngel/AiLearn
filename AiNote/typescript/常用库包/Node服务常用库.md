# Node.js 服务常用库

本页按「解决什么问题」整理 Node.js 后端常用库，给出选型建议、安装命令和最小 TypeScript 示例。Express 的完整用法单独放在 [`express/`](express/1.安装.md)，这里只做横向对比。

## 选型速查

| 场景 | 推荐 | 说明 |
|------|------|------|
| 轻量 HTTP 服务、生态成熟 | **Express 5** | 中间件生态最大，教程多，适合快速开发 |
| 高性能、内置 Schema 校验 | **Fastify** | 插件体系完善，自带 JSON Schema 校验与日志 |
| 喜欢中间件洋葱模型 | **Koa** | 轻量、async 中间件，需要自己组合生态 |
| 边缘 / 多运行时 | **Hono** | 体积小，适配 Node、Bun、Deno、Cloudflare Workers |
| 企业级、模块化、依赖注入 | **NestJS** | 约定完整，适合中大型团队，学习成本较高 |
| 参数校验 | **Zod** / **Valibot** | TypeScript 优先，类型自动推导；Valibot 体积更小 |
| 环境变量 | Node 内置 `--env-file` / **dotenv** / **env-cmd** | Node 20.6+ 可直接加载 `.env`；多环境用 env-cmd |
| 分层配置 | **config** | 按环境读取 `config/*.json` / yaml |
| 日志 | **pino** / **winston** | pino 更快、适合高吞吐；winston 生态成熟、传输多 |
| HTTP 客户端 | 原生 `fetch` / **undici** / **axios** | Node 18+ 自带 `fetch`，优先原生 |
| 数据库 ORM | **Prisma** / **Drizzle** / **TypeORM** | 新项目优先 Prisma 或 Drizzle |
| 数据库驱动 | `pg` / `mysql2` / `better-sqlite3` / `mongoose` | 需要精细控制 SQL 时直接用驱动 |
| 认证 | **jose** / `jsonwebtoken` | JWT 签发与校验；新项目推荐 `jose` |
| 安全与压缩 | **helmet** / **cors** / **express-rate-limit** / **compression** | 安全响应头、跨域、限流、gzip 压缩 |
| 文件上传 | **multer** | Express 生态最常用 |
| 测试 | **Vitest** + **supertest** / **Jest** | 单元测试 + HTTP 接口测试 |
| API 文档 | **swagger-ui-express** / **zod-to-openapi** | 生成 Swagger / OpenAPI 页面 |
| 缓存与队列 | **ioredis** / **bullmq** | Redis 客户端与后台任务队列 |
| AI / Agent / RAG | **openai** / **ai** / **langchain** / **@modelcontextprotocol/sdk** | 大模型调用、流式、RAG、MCP |
| 文档解析与向量 | **pdf-parse** / **mammoth** / **cheerio** / **chromadb** / **qdrant** | 文档解析、网页抓取、向量检索 |
| GIS 与数据处理 | **@turf/turf** / **proj4** / **sharp** / **csv-parser** | 空间分析、坐标转换、图片处理、CSV 解析 |
| 工具类 | **uuid** / **date-fns** / **lodash-es** | ID、日期、通用工具函数 |
| 运维与进程 | **pm2** / **node-schedule** | 生产进程守护、定时任务 |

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

完整安装与工程用法见 [Express 安装](express/1.安装.md) 和 [Express 应用与路由](express/2.应用与路由.md)，其余 API 见 `express/` 下的编号文档。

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

### Valibot（更轻量的校验库）

```bash
npm install valibot
```

```typescript
import * as v from 'valibot';

const CreateUserSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1), v.maxLength(50)),
  age: v.pipe(v.number(), v.integer(), v.minValue(1)),
});

const result = v.safeParse(CreateUserSchema, { name: '张三', age: 28 });

if (result.success) {
  console.log(result.output);
  // 输出：{ name: '张三', age: 28 }
} else {
  console.error(result.issues);
}
```

> Zod 生态和文档更成熟；Valibot 支持按需引入、打包体积更小。两者选其一即可。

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

### 多环境：env-cmd

```bash
npm install -D env-cmd
```

```bash
# 开发加载 .env.development，生产加载 .env.production
npx env-cmd -f .env.development tsx watch src/index.ts
npx env-cmd -f .env.production node dist/index.js
```

也可以写进 `package.json`：

```json
{
  "scripts": {
    "dev": "env-cmd -f .env.development tsx watch src/index.ts",
    "start": "env-cmd -f .env.production node dist/index.js"
  }
}
```

### 分层配置：config

```bash
npm install config
```

目录结构：

```text
config/
├── default.json       # 默认配置
├── development.json   # 开发环境覆盖
└── production.json    # 生产环境覆盖
```

```typescript
import config from 'config';

const port = config.get<number>('port');
const databaseUrl = config.get<string>('database.url');

console.log(port, databaseUrl);
```

> 敏感信息（数据库密码、API Key）仍应通过环境变量注入，不要把密钥写进 `config/*.json` 提交到仓库。

## 日志：pino / winston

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

### winston

```bash
npm install winston
```

```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
  ],
});

logger.info('服务启动', { port: 3000 });
logger.error('数据库连接失败', { err: new Error('connect ECONNREFUSED') });
```

> pino 性能更好、输出 JSON 更直接，适合高吞吐服务；winston 支持多种 transport 和 format，适合需要多输出目标的场景。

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

### 原生数据库驱动

```bash
# PostgreSQL / PostGIS / pgvector
npm install pg
npm install -D @types/pg

# MySQL
npm install mysql2

# 本地 SQLite
npm install better-sqlite3
npm install -D @types/better-sqlite3
```

PostgreSQL：

```typescript
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const result = await pool.query<{ id: string; name: string }>(
  'SELECT id, name FROM users LIMIT $1',
  [10],
);
console.log(result.rows);
```

MySQL：

```typescript
import mysql from 'mysql2/promise';

const connection = await mysql.createConnection({
  host: '127.0.0.1',
  user: 'root',
  password: process.env.MYSQL_PASSWORD,
  database: 'app',
});

const [rows] = await connection.query('SELECT 1 AS ok');
console.log(rows);
await connection.end();
```

SQLite：

```typescript
import Database from 'better-sqlite3';

const db = new Database('app.db');
const row = db.prepare('SELECT 1 AS ok').get();
console.log(row); // 输出：{ ok: 1 }
```

> 需要 PostgreSQL 向量检索时，配合 `pgvector` 扩展：安装 npm 包 `pgvector`，在连接初始化时注册类型 `import pgvector from 'pgvector/pg'; await pgvector.registerType(client);`，建表字段用 `vector(1536)`。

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
npm install helmet cors express-rate-limit compression
npm install -D @types/cors @types/compression
```

```typescript
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import compression from 'compression';

const app = express();

app.use(helmet()); // 设置常见安全响应头
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? [] }));
app.use(compression()); // 对响应体做 gzip / br 压缩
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

## AI / Agent / RAG

| 包 | 作用 |
|----|------|
| `openai` | OpenAI 兼容接口（OpenAI、DeepSeek、硅基流动等都可换 `baseURL`） |
| `ai` + `@ai-sdk/openai` | Vercel AI SDK：统一模型调用、流式输出、工具调用 |
| `@langchain/core` + `langchain` + `@langchain/openai` | LangChain.js：RAG、Agent、工具链 |
| `@modelcontextprotocol/sdk` | MCP 官方 SDK（v1 经典 API；v2 拆分为 `@modelcontextprotocol/server` / `@modelcontextprotocol/client`） |
| `@xenova/transformers` | 浏览器 / Node 本地跑 embedding、小模型（ONNX）；新包名为 `@huggingface/transformers` |
| `pdf-parse` / `mammoth` | 解析 PDF / Word 文档 |
| `cheerio` | 服务端解析 HTML，抓取网页内容 |
| `chromadb` / `@qdrant/js-client-rest` | 向量库客户端；也可直接调用 REST API |
| `pg` + `pgvector` | PostgreSQL + 向量扩展 |

### OpenAI SDK

```bash
npm install openai
```

```typescript
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL, // 兼容端点可替换为其他厂商地址
});

const res = await client.chat.completions.create({
  model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
  messages: [{ role: 'user', content: '用一句话介绍 RAG' }],
});

console.log(res.choices[0]?.message.content);
```

流式输出与 SSE 接口见 [SSE 流式接口](../功能模块/SSE流式接口.md)。

### Vercel AI SDK

```bash
npm install ai @ai-sdk/openai
```

```typescript
import { streamText } from 'ai';
import { openai } from '@ai-sdk/openai';

const result = streamText({
  model: openai('gpt-4o-mini'),
  prompt: '用一句话介绍 RAG',
});

for await (const text of result.textStream) {
  process.stdout.write(text); // 逐块输出
}
```

### LangChain.js

```bash
npm install langchain @langchain/core @langchain/openai
```

```typescript
import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';

const model = new ChatOpenAI({ model: 'gpt-4o-mini' });

const prompt = ChatPromptTemplate.fromTemplate('用一句话解释 {topic}');
const chain = prompt.pipe(model);

const res = await chain.invoke({ topic: 'RAG' });
console.log(res.content);
```

### MCP SDK

```bash
# v2（当前推荐，按官方 SDK 文档选择包）
npm install @modelcontextprotocol/client @modelcontextprotocol/server

# v1 维护线（仅支持到 2025-11-25 规范）
npm install @modelcontextprotocol/sdk
```

```typescript
// v2 客户端示例；v1 从 @modelcontextprotocol/sdk/client/index.js 导入 Client
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const client = new Client({ name: 'demo-client', version: '1.0.0' });

await client.connect(
  new StdioClientTransport({
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-everything'],
  }),
);

const { tools } = await client.listTools();
console.log(tools.map((tool) => tool.name));
await client.close();
```

MCP 协议与三语言开发示例见 [MCP 文档](../../6.MCP/1.MCP是什么.md)。

### 本地 Embedding

```bash
npm install @xenova/transformers
```

```typescript
import { pipeline } from '@xenova/transformers';

const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

const output = await extractor('你好，世界', {
  pooling: 'mean',
  normalize: true,
});

console.log(output.data.length); // 输出向量维度
```

### 文档解析与网页抓取

```bash
npm install pdf-parse mammoth cheerio
```

```typescript
import fs from 'node:fs/promises';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import * as cheerio from 'cheerio';

const pdfBuffer = await fs.readFile('demo.pdf');
const pdfData = await pdf(pdfBuffer);
console.log(pdfData.text.slice(0, 200));

const docx = await mammoth.extractRawText({ path: 'demo.docx' });
console.log(docx.value.slice(0, 200));

const $ = cheerio.load('<h1>标题</h1><p>正文</p>');
console.log($('h1').text()); // 输出：标题
```

### 向量库客户端

```bash
npm install chromadb
```

```typescript
import { ChromaClient } from 'chromadb';

const client = new ChromaClient({ path: 'http://localhost:8000' });
const collection = await client.getOrCreateCollection({ name: 'docs' });

await collection.add({
  ids: ['1'],
  documents: ['你好，世界'],
  embeddings: [[0.1, 0.2]],
});

const result = await collection.query({
  queryEmbeddings: [[0.1, 0.2]],
  nResults: 3,
});

console.log(result.ids);
```

```bash
npm install @qdrant/js-client-rest
```

```typescript
import { QdrantClient } from '@qdrant/js-client-rest';

const client = new QdrantClient({ url: 'http://127.0.0.1:6333' });
const collections = await client.getCollections();
console.log(collections.collections.map((c) => c.name));
```

## 数据与 GIS

| 包 | 作用 |
|----|------|
| `@turf/turf` | 矢量空间分析：距离、面积、缓冲区、相交等 |
| `proj4` / `@proj4js/proj4` | 坐标系转换，如 WGS84 ↔ Web 墨卡托 |
| `geobuf` + `pbf` | GeoJSON 的 Protocol Buffers 压缩编码 |
| `geojson` / `@types/geojson` | GeoJSON 类型与基础工具 |
| `sharp` | 图片处理：缩放、裁剪、格式转换 |
| `csv-parser` | 流式解析 CSV，适合大文件 |

```bash
npm install @turf/turf proj4 geobuf pbf sharp csv-parser
npm install -D @types/geojson
```

```typescript
import * as turf from '@turf/turf';
import proj4 from 'proj4';
import geobuf from 'geobuf';
import Pbf from 'pbf';
import sharp from 'sharp';
import fs from 'node:fs';
import csv from 'csv-parser';

// 空间分析：计算两点连线的长度
const line = turf.lineString([
  [116.3, 39.9],
  [116.4, 39.9],
]);
console.log(turf.length(line, { units: 'kilometers' }));

// 坐标转换：WGS84 → Web 墨卡托
const [x, y] = proj4('EPSG:4326', 'EPSG:3857', [116.3, 39.9]);
console.log(x, y);

// GeoJSON → GeoBuf 压缩再解码
const feature = {
  type: 'Feature',
  properties: {},
  geometry: { type: 'Point', coordinates: [116.3, 39.9] },
} as const;
const buffer = geobuf.encode(feature, new Pbf());
const decoded = geobuf.decode(new Pbf(buffer));
console.log(decoded.type); // 输出：Feature

// 图片缩略图
await sharp('input.png').resize(200).jpeg({ quality: 80 }).toFile('thumb.jpg');

// 流式读取 CSV
const rows: Record<string, string>[] = [];
fs.createReadStream('data.csv')
  .pipe(csv())
  .on('data', (row: Record<string, string>) => rows.push(row))
  .on('end', () => console.log(`共 ${rows.length} 行`));
```

## 工具类

```bash
npm install uuid date-fns lodash-es
npm install -D @types/uuid
```

```typescript
import { v4 as uuidv4 } from 'uuid';
import { addDays, format } from 'date-fns';
import { chunk, uniq } from 'lodash-es';

console.log(uuidv4()); // 生成唯一 ID
console.log(format(addDays(new Date(), 7), 'yyyy-MM-dd')); // 7 天后的日期
console.log(chunk([1, 2, 3, 4], 2)); // 输出：[[1, 2], [3, 4]]
console.log(uniq([1, 2, 2, 3])); // 输出：[1, 2, 3]
```

| 包 | 说明 |
|----|------|
| `uuid` | 生成 UUID / 唯一 ID |
| `date-fns` | 日期格式化、加减、比较；按需引入，比 moment 更轻 |
| `lodash-es` | 工具函数 ESM 版本，适合现代打包器 / Node ESM |
| `bullmq` / `ioredis` | 后台任务队列与 Redis 缓存，见上文 |

## 开发与 TypeScript 配套

```bash
npm install -D typescript tsx @types/node @types/express \
  eslint prettier typescript-eslint \
  vitest supertest @types/supertest
```

| 包 | 作用 |
|----|------|
| `typescript` | 类型检查与编译 |
| `tsx` | 直接运行 `.ts`、支持 `tsx watch` 热重载，比 `ts-node` 更简单 |
| `@types/node` / `@types/express` 等 | 第三方库与 Node 内置模块类型声明 |
| `eslint` + `prettier` | 代码检查与格式化 |
| `vitest` / `jest` | 单元测试；新项目优先 Vitest |

老项目如果已用 Jest，可继续使用：

```bash
npm install -D jest ts-jest @types/jest
```

## 运维与进程

### pm2

```bash
npm install -g pm2
pm2 start dist/index.js --name my-api
pm2 logs my-api
pm2 restart my-api
pm2 save
```

生产环境推荐用容器编排；单机部署或临时服务可用 pm2 守护进程、自动重启和收集日志。

### node-schedule

```bash
npm install node-schedule
npm install -D @types/node-schedule
```

```typescript
import schedule from 'node-schedule';

// 每天凌晨 2 点执行
const job = schedule.scheduleJob('0 2 * * *', () => {
  console.log('开始执行每日清理任务');
});

// 需要取消时：job.cancel();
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
