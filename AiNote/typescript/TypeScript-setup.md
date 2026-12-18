# TypeScript 环境、常用库与开发索引

本目录收录 TypeScript / Node.js 的环境安装、常用库包、功能模块与开发手册。按「要做什么」查，具体命令和示例都在各自的笔记里，这里只做索引。

## 目录结构

```
typescript/
├── TypeScript-setup.md              # 本文件：总索引
├── 常用库包/
│   ├── Node服务常用库.md            # Web 框架、校验、日志、数据库、认证、测试等选型与示例
│   └── express/
│       ├── 安装.md                  # Node + TypeScript + Express 项目初始化
│       └── 使用手册.md              # 路由、中间件、错误处理、鉴权、上传、部署
├── 功能模块/
│   ├── SSE流式接口.md               # Express + OpenAI 流式对话（SSE）
│   └── 文件上传与下载.md            # multer 上传、校验、下载与静态文件
└── 开发手册/
    ├── 1.TypeScript基础与类型手册.md # 基础语法、类型、接口、泛型、异步、tsconfig
    ├── 2.Node.js服务开发手册.md      # ESM、环境变量、HTTP 服务、日志、关闭、部署
    └── 3.工程规范与质量保障.md       # 目录结构、命名、ESLint、测试、安全、上线检查
```

## 快速导航

| 我要做什么 | 看这里 |
|------------|--------|
| 装 Node.js、初始化 TypeScript 项目 | `开发手册/1.TypeScript基础与类型手册.md` |
| 学 TypeScript 基础类型、接口、泛型、异步 | `开发手册/1.TypeScript基础与类型手册.md` |
| 用 Node.js 写后端服务、处理环境变量与日志 | `开发手册/2.Node.js服务开发手册.md` |
| 配置 ESLint / Prettier、写 Vitest 测试 | `开发手册/3.工程规范与质量保障.md` |
| 选 Web 框架、校验库、日志库、数据库 ORM | `常用库包/Node服务常用库.md` |
| 从零创建 Express + TypeScript 项目 | `常用库包/express/安装.md` |
| 写 Express 路由、中间件、错误处理、鉴权、上传 | `常用库包/express/使用手册.md` |
| 做 AI 对话的 SSE 流式接口 | `功能模块/SSE流式接口.md` |
| 实现文件上传、下载与静态资源服务 | `功能模块/文件上传与下载.md` |

## 环境选择建议

| 场景 | 推荐 |
|------|------|
| 学习、写单个脚本 | Node.js 20 LTS+，直接 `tsx` 运行 `.ts` |
| 新项目、前后端同仓库 | pnpm + Node.js 20 LTS+，`"type": "module"` |
| 需要发布到生产环境 | `tsc` 编译到 `dist/`，用 `node dist/index.js` 启动 |
| 需要兼容老项目 | CommonJS（`"type": "commonjs"`）+ `ts-node` / `tsx` |

原则：**一个项目一个 `package.json` 和一套 TypeScript 配置**，不要把依赖装到全局。

## 最小项目初始化

```bash
mkdir ts-demo && cd ts-demo
npm init -y
npm pkg set type=module
npm install express
npm install -D typescript tsx @types/express @types/node
```

创建 `tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "rootDir": "src",
    "outDir": "dist",
    "sourceMap": true
  },
  "include": ["src/**/*.ts"]
}
```

`package.json` 的脚本建议：

```json
{
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "typecheck": "tsc --noEmit"
  }
}
```

> Node.js 20 LTS+ 自带 `fetch`、`node:test`、`node:fs/promises` 等能力，日常后端开发优先使用原生 API，减少不必要依赖。

## 目录约定

- 新增笔记归入 `常用库包/`、`功能模块/`、`开发手册/`，不新建英文目录
- `开发手册/` 按 `序号.主题.md` 组织，新增内容追加在末尾，不重排旧编号
- 库包文档优先写清：安装命令、最小示例、常用 API、常见坑、官方文档链接
- 代码块补齐必要的 import 和类型，关键行写中文注释说明作用或预期输出
- 同一主题只保留一处完整说明，其他位置用相对路径链接过去，避免重复
- 截图放在笔记所在目录下的 `img/` 子目录，引用写成 `./img/xxx.png`（必须带 `./` 前缀）
