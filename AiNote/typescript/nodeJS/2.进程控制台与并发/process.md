# process

## 引入

::: code-group

```js [ESM]
import process from 'node:process';
```

```js [CommonJS]
const process = require('node:process');
```

:::

`process` 同时也是全局对象，不引入模块也能使用；显式引入可以更清楚地表达依赖。

## 功能描述

`node:process` 提供当前 Node.js 进程的信息与控制能力，包括启动参数、环境变量、标准流、工作目录、资源用量、退出状态和进程事件。它是 `EventEmitter` 实例，但不负责创建子进程；创建子进程应使用 `node:child_process`。

## 属性

下表按“进程信息、运行环境、标准流与 IPC”区分常用公开属性。

| 属性 | 类型 / 作用 | 注意事项 |
|------|-------------|----------|
| `process.pid` | `number`，当前进程 ID | 由操作系统分配，进程退出后可能被复用 |
| `process.ppid` | `number`，父进程 ID | 父进程退出后的具体值依平台而定 |
| `process.argv` | `string[]`，启动参数 | 通常依次包含 Node.js 可执行文件路径、入口脚本路径及后续参数 |
| `process.argv0` | `string`，启动时传入的 `argv[0]` 原始值 | 与 `execPath` 不一定相同 |
| `process.execArgv` | `string[]`，Node.js 专用启动选项 | 不包含脚本路径和脚本参数，例如 `--inspect` |
| `process.execPath` | `string`，当前 Node.js 可执行文件绝对路径 | 可用于启动同版本 Node.js 子进程 |
| `process.env` | 对象，环境变量 | 读取不存在的键得到 `undefined`；赋值会转成字符串，删除键用 `delete` |
| `process.exitCode` | `number \| string \| undefined`，期望的退出码 | 优先设置它并等待自然退出，通常比直接调用 `exit()` 更能保证输出刷新 |
| `process.arch` | `string`，CPU 架构，如 `x64`、`arm64` | 表示 Node.js 二进制的目标架构 |
| `process.platform` | `string`，操作系统平台，如 `win32`、`linux`、`darwin` | 跨平台分支应以此值为准 |
| `process.version` | `string`，Node.js 版本，如 `v22.0.0` | 新 API 是否可用应结合实际版本核对 |
| `process.versions` | 对象，Node.js、V8、OpenSSL 等组件版本 | 各字段为版本字符串 |
| `process.release` | 对象，当前发行版信息 | 常见字段有 `name`、`sourceUrl`、`headersUrl` |
| `process.stdin` | 标准输入可读流 | 默认通常处于暂停状态，读取数据前应添加监听或调用读取 API |
| `process.stdout` / `process.stderr` | 标准输出 / 标准错误可写流 | 同步或异步行为取决于平台及目标终端、文件或管道 |
| `process.connected` | `boolean`，IPC 通道是否仍连接 | 仅带 IPC 通道启动的进程有意义 |
| `process.channel` | IPC 通道对象或 `undefined` | 可通过 `ref()` / `unref()` 调整其对事件循环存活的影响 |
| `process.allowedNodeEnvironmentFlags` | `Set<string>`，允许出现在 `NODE_OPTIONS` 中的选项 | 用于检查 Node.js 启动选项，不是应用自定义环境变量列表 |
| `process.report` | 诊断报告对象 | 可读取报告配置，并通过 `getReport()`、`writeReport()` 生成报告 |

## 方法

### 进程事件

| 事件 | 触发时机与参数 | 必要注意事项 |
|------|----------------|--------------|
| `beforeExit` | 事件循环已排空、进程即将自然退出时触发；参数为退出码 | 在回调中安排新的异步工作可让事件循环继续运行，不要用于无限拖延退出 |
| `exit` | 进程即将退出时触发；参数为退出码 | 监听器只能执行同步操作，异步任务不会再次进入事件循环 |
| `uncaughtException` | 异常未被捕获并冒泡到事件循环时触发 | 不应把它当作常规错误处理或可靠的恢复机制；记录后通常应安全退出 |
| `uncaughtExceptionMonitor` | 未捕获异常触发默认处理前通知监听器 | 用于监控；注册它不会阻止后续默认退出行为 |
| `unhandledRejection` | Promise 被拒绝且在当前轮次没有拒绝处理器时触发 | 参数通常为 `reason`、`promise`；应在业务异步调用处主动处理错误 |
| `rejectionHandled` | 先前未处理的 Promise 后来添加了拒绝处理器时触发 | 参数为对应 Promise |
| `warning` | Node.js 发出进程警告时触发 | 参数为 `Error` 对象，常见字段有 `name`、`message`、`code`、`stack` |
| `message` | 通过 IPC 收到父进程消息时触发 | 仅 `child_process.fork()` 等建立 IPC 的场景可用 |
| `disconnect` | IPC 通道断开时触发 | 断开后通常不能再调用 `process.send()` |
| `SIGINT` / `SIGTERM` 等信号事件 | 进程收到对应信号时触发 | 注册监听器会改变部分信号的默认行为；Windows 对信号的支持与 POSIX 平台不同 |

### 常用方法

| 方法 | 作用、参数与返回值 | 注意事项 |
|------|--------------------|----------|
| `process.cwd()` | 返回当前工作目录字符串 | 工作目录是进程级状态，不等于入口文件所在目录 |
| `process.chdir(directory)` | 切换到指定工作目录；无返回值 | 路径不存在或不可用会抛错；Worker 线程中不可用 |
| `process.nextTick(callback[, ...args])` | 把回调放入 next tick 队列，返回 `undefined` | 会在当前操作结束、事件循环继续之前执行；递归添加可能阻塞其他阶段 |
| `process.exit([code])` | 请求以指定退出码立即结束进程 | 可能截断尚未写完的标准流和异步任务，服务程序通常应避免直接调用 |
| `process.abort()` | 立即异常终止并生成核心转储（环境支持时） | 只用于严重故障，不执行正常清理流程 |
| `process.kill(pid[, signal])` | 向指定 PID 发送信号；成功时返回 `true` | 不等于只用于“杀死”进程，也可发送其他信号；受权限和平台限制 |
| `process.send(message[, sendHandle[, options]][, callback])` | 通过 IPC 向父进程发送消息 | 仅在 IPC 通道存在时可用，否则 `process.send` 为 `undefined` |
| `process.disconnect()` | 主动关闭 IPC 通道 | 仅在 IPC 通道存在时可用；普通独立进程中通常为 `undefined` |
| `process.on(event, listener)` / `once()` / `off()` | 注册一次性或持续监听器，以及移除监听器 | 返回值为相应 EventEmitter 方法的结果；`off()` 需传入同一监听器引用 |
| `process.memoryUsage()` | 返回 `rss`、`heapTotal`、`heapUsed`、`external`、`arrayBuffers` 等字节数 | 用于观测，不宜把单次值当作精确泄漏结论 |
| `process.memoryUsage.rss()` | 返回常驻内存集大小（字节） | 比读取完整内存对象更直接 |
| `process.cpuUsage([previousValue])` | 返回 `{ user, system }`，单位为微秒；传入上次结果可得到差值 | 统计的是 CPU 时间，不是墙钟时间 |
| `process.resourceUsage()` | 返回更完整的进程资源用量对象 | 字段及平台支持以目标 Node.js 文档为准 |
| `process.hrtime.bigint()` | 返回适合计算时间差的单调高精度 `bigint` 纳秒时间戳 | 不是当前日期时间，不应与 `Date.now()` 比较 |
| `process.uptime()` | 返回进程已运行秒数 | 包含小数部分 |
| `process.emitWarning(warning[, options])` | 发出自定义进程警告 | 可用 `type`、`code`、`detail` 描述警告，避免敏感信息进入日志 |
| `process.getActiveResourcesInfo()` | 返回仍活跃的资源类型名称数组 | 适合诊断句柄未释放问题；不代表每个资源的详细堆栈 |
| `process.getBuiltinModule(id)` | 按模块 ID 获取内置模块 | 较新版本提供，旧运行时需核对版本支持 |
| `process.loadEnvFile([path])` | 从 `.env` 文件加载环境变量，默认读取 `./.env` | Node.js 20.12.0 / 21.7.0 起提供；不要提交含密钥的环境文件 |

### 示例：读取进程信息并观察微任务顺序

以下代码可保存为 `process-demo.mjs` 运行。

```js
import process from 'node:process';

console.log(`Node.js：${process.version}`);
console.log(`平台：${process.platform}，PID：${process.pid}`);
console.log(`工作目录：${process.cwd()}`);

process.nextTick(() => console.log('1. nextTick'));
queueMicrotask(() => console.log('2. Promise 微任务'));
console.log('3. 同步代码'); // 同步代码先执行，随后是 nextTick 和 Promise 微任务

process.exitCode = 0; // 让事件循环排空后自然退出
```

## 参考

- Node.js Process 官方文档：<https://nodejs.org/api/process.html>
- Node.js 事件循环、定时器与 `nextTick`：<https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick>
