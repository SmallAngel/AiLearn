# worker_threads

## 引入

::: code-group

```js [ESM]
import {
  Worker,
  MessageChannel,
  isMainThread,
  parentPort,
  workerData,
} from 'node:worker_threads';
```

```js [CommonJS]
const {
  Worker,
  MessageChannel,
  isMainThread,
  parentPort,
  workerData,
} = require('node:worker_threads');
```

:::

## 功能描述

`node:worker_threads` 在同一个 Node.js 进程内创建可并行执行 JavaScript 的 Worker 线程，主要适合 CPU 密集型计算。普通 I/O 任务通常直接使用 Node.js 异步 API 更合适。

Worker 有独立的事件循环和 JavaScript 执行上下文。消息默认按结构化克隆复制；`transferList` 可以转移 `ArrayBuffer` 等可转移资源的所有权，`SharedArrayBuffer` 则可共享内存，但共享后必须配合 `Atomics` 等机制处理同步与竞争。

模块在 Node.js 10.5.0 引入，12.11.0 起不再处于实验状态。频繁为短任务新建 Worker 的成本可能超过收益，实际服务通常需要限制并发并复用 Worker 池。

## 属性

### 模块级属性与重要导出

| 属性 / 导出 | 作用 | 注意事项 |
|-------------|------|----------|
| `isMainThread` | 当前代码是否运行在主线程 | 主线程为 `true`，Worker 内为 `false` |
| `threadId` | 当前线程的整数 ID | 主线程为 0，Worker ID 在线程存活期间唯一 |
| `threadName` | 当前线程名称字符串，线程未运行时可为 `null` | Node.js 22.20.0 / 24.6.0 起提供；Worker 可通过构造选项 `name` 设置 |
| `parentPort` | Worker 与父线程通信的 `MessagePort`；主线程为 `null` | Worker 内通过它发送和接收父线程消息 |
| `workerData` | 创建 Worker 时传入 `workerData` 的克隆值 | 主线程为 `undefined`；默认是副本，不随原对象自动同步 |
| `resourceLimits` | 当前线程的资源限制对象 | Worker 可据此读取 `maxOldGenerationSizeMb` 等配置 |
| `SHARE_ENV` | 传给 Worker `env` 选项的特殊常量 | 表示父子线程共享环境变量，修改会相互影响，其他线程需注意同步 |
| `Worker` | Worker 线程类 | 主线程或父 Worker 通过它创建并管理子 Worker |
| `MessageChannel` | 创建一对互相连接的 `MessagePort` | 实例提供 `port1`、`port2` |
| `MessagePort` | 双向消息通信端点 | 同时具有 EventEmitter 与部分 EventTarget 风格用法 |
| `BroadcastChannel` | 让多个线程按频道名广播消息 | 同一频道内其他实例可收到消息，发送者自身通常不接收自己的消息 |

### `Worker` 实例属性

| 属性 | 作用 | 注意事项 |
|------|------|----------|
| `worker.threadId` | Worker 的线程 ID | 线程退出后该值不再对应活跃线程 |
| `worker.threadName` | Worker 名称，线程未运行时可为 `null` | Node.js 22.20.0 / 24.6.0 起提供，便于诊断 |
| `worker.resourceLimits` | 创建时生效的资源限制 | 运行中修改返回对象不会重新配置 Worker |
| `worker.stdout` / `worker.stderr` | 设置 `stdout: true` / `stderr: true` 后提供的可读流 | 默认 Worker 输出直接继承父线程标准流，这两个属性为 `null` |
| `worker.stdin` | 可写流，用于向 Worker 内部的标准输入传数据 | 需要相应标准流配置，常规消息通信优先 `postMessage()` |
| `worker.performance` | Worker 性能对象 | 常用 `eventLoopUtilization()` 观察事件循环利用率 |

## 方法

### 模块级方法

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `setEnvironmentData(key[, value])` | 在当前线程设置可克隆的环境数据 | 新建 Worker 会继承创建时的副本；省略 `value` 会删除对应键 |
| `getEnvironmentData(key)` | 读取当前线程环境数据的克隆值 | 不会读取另一个线程之后的修改 |
| `receiveMessageOnPort(port)` | 同步取出端口队列中的一条消息 | 返回 `{ message }` 或 `undefined`；与异步监听不要无计划地混用 |
| `markAsUntransferable(object)` | 标记对象不能进入 `transferList` | 操作不可撤销，对原始值无效果 |
| `isMarkedAsUntransferable(object)` | 返回对象是否已标记为不可转移 | Node.js 21.0.0 起提供，旧版本需核对支持情况 |
| `markAsUncloneable(object)` | 标记对象不能通过结构化克隆发送 | Node.js 22.10.0 / 23.0.0 起提供，操作不可撤销 |
| `moveMessagePortToContext(port, contextifiedSandbox)` | 把端口转移到 `vm` 上下文，返回新端口 | 原端口失效，返回端口的事件接口有差异 |
| `postMessageToThread(threadId, value[, transferList][, timeout])` | 按线程 ID 向其他线程发送消息 | Node.js 20.19.0 / 22.5.0 起提供，当前官方文档标为活跃开发；优先使用明确持有的端口或 Worker 引用 |

### `Worker` 构造与关键方法

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `new Worker(filename[, options])` | 启动运行指定文件的 Worker，返回实例 | 常用选项有 `argv`、`env`、`execArgv`、`workerData`、`stdin`、`stdout`、`stderr`、`resourceLimits`、`name` |
| `worker.postMessage(value[, transferList])` | 向 Worker 发送可克隆值或转移资源 | 转移后原线程中的 `ArrayBuffer` 会被分离，不能继续按原内容使用 |
| `worker.terminate()` | 请求尽快终止 Worker，返回 `Promise<number>` | Promise 兑现为退出码；终止可能跳过正常清理，优先设计协作式停止 |
| `worker.ref()` | 让 Worker 保持父线程事件循环存活 | 通常为默认状态 |
| `worker.unref()` | 让 Worker 不再单独保持父线程事件循环运行 | 若没有共享端口等其他引用，父线程可能提前退出 |
| `worker.getHeapStatistics()` | 返回 Worker 堆统计信息的 Promise | 较新版本提供；用于诊断内存，不等于完整堆快照 |
| `worker.getHeapSnapshot([options])` | 返回可读取 Worker 堆快照的 `Readable` 流 | 开销较大，不应频繁用于普通业务逻辑 |
| `worker.cpuUsage([prev])` | 返回 Worker CPU 用量的 Promise，或相对前次结果的差值 | 与 `process.cpuUsage()` 类似，单位是微秒 |
| `worker[Symbol.asyncDispose]()` | 异步释放 Worker，内部执行终止逻辑 | 较新版本提供；跨版本代码可显式 `await terminate()` |

`filename` 通常是绝对路径或 `file:` / `data:` URL。ESM 同文件示例可使用 `new URL(import.meta.url)`；CommonJS 同文件示例通常使用 `__filename`。不要依赖未核对的相对路径解析行为。

### `MessagePort` 与 `BroadcastChannel` 关键方法

| 方法 | 作用与返回值 | 必要注意事项 |
|------|--------------|--------------|
| `port.postMessage(value[, transferList])` | 向另一端发送消息 | 不可克隆且未合法转移的值会抛出 `DataCloneError` |
| `port.start()` | 开始或恢复消息派发 | 使用 `port.on('message')` 会隐式启动；使用 `onmessage` 时可显式调用 |
| `port.close()` | 关闭端口，不再派发新消息 | 通信结束后关闭不再使用的端口，避免句柄保持存活 |
| `port.ref()` / `port.unref()` | 调整端口对事件循环的引用 | `unref()` 后进程可能自然退出 |
| `port.hasRef()` | 返回端口当前是否保持事件循环存活 | 用于诊断生命周期 |
| `broadcastChannel.postMessage(message)` | 向同名频道的其他实例广播消息 | 消息仍需可结构化克隆 |
| `broadcastChannel.close()` | 离开频道并释放资源 | 关闭后不能再发送消息 |
| `broadcastChannel.ref()` / `unref()` | 调整频道对象对事件循环的引用 | 控制其对进程退出的影响 |

### Worker 与端口事件

| 事件 | 监听对象与参数 | 触发时机 |
|------|----------------|----------|
| `online` | `Worker`；无业务参数 | Worker JavaScript 开始执行 |
| `message` | `Worker` 或 `MessagePort`；`value` | 收到对方发送的消息 |
| `messageerror` | `Worker` 或 `MessagePort`；错误值 | 收到的消息无法反序列化 |
| `error` | `Worker`；`Error` | Worker 抛出未捕获异常或运行失败 |
| `exit` | `Worker`；`code` | Worker 停止；非零码通常表示异常终止 |
| `close` | `MessagePort` | 端口已关闭 |

父线程应同时处理 `error` 与非零 `exit`，否则 Worker 失败可能只表现为任务永远没有结果。一次性任务还应避免重复 resolve / reject，并在完成、失败或取消时清理监听器和端口。

### 示例：同一文件中的主线程与 Worker

以下代码可保存为 `worker-demo.mjs` 运行，Worker 计算累加值后把结果发回主线程。

```js
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from 'node:worker_threads';

if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url), {
    workerData: { limit: 500000 },
  });

  worker.once('message', (result) => {
    console.log(`计算结果：${result}`);
  });

  worker.once('error', (error) => {
    console.error('Worker 执行失败：', error);
    process.exitCode = 1;
  });

  worker.once('exit', (code) => {
    if (code !== 0) {
      console.error(`Worker 异常退出，退出码：${code}`);
      process.exitCode = 1;
    }
  });
} else {
  let total = 0;
  for (let value = 0; value <= workerData.limit; value += 1) {
    total += value;
  }

  parentPort.postMessage(total); // 把克隆后的结果发送给父线程
}
```

## 参考

- Node.js Worker threads 官方文档：<https://nodejs.org/api/worker_threads.html>
- `Worker` 类：<https://nodejs.org/api/worker_threads.html#class-worker>
- `MessagePort` 与消息转移：<https://nodejs.org/api/worker_threads.html#class-messageport>
- Worker 池与 `AsyncResource`：<https://nodejs.org/api/async_context.html#using-asyncresource-for-a-worker-thread-pool>
