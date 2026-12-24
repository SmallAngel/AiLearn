# cluster

## 引入

::: code-group

```js [ESM]
import cluster from 'node:cluster';
```

```js [CommonJS]
const cluster = require('node:cluster');
```

:::

## 功能描述

`node:cluster` 通过 `child_process.fork()` 创建一组相互隔离的 Node.js 工作进程，让它们共享服务器端口并利用多个 CPU 核心。主进程（primary）负责建立与管理工作进程（worker），进程之间通过 IPC 通信。

每个 Worker 都有独立的 JavaScript 堆、事件循环和内存状态。模块不会自动同步会话、缓存或业务数据，也不会在 Worker 退出后自动补齐数量；故障恢复、优雅退出和 Worker 池管理需要应用自行实现。只需要线程并行且希望共享内存时，应考虑 `node:worker_threads`。

## 属性

| 属性 / 常量 | 作用 | 注意事项 |
|-------------|------|----------|
| `cluster.isPrimary` | 当前进程是否为主进程 | 主进程分支负责 `fork()` 和生命周期管理 |
| `cluster.isWorker` | 当前进程是否为工作进程 | 与 `isPrimary` 互斥 |
| `cluster.isMaster` | `isPrimary` 的旧名称 | 已废弃，新代码使用 `isPrimary` |
| `cluster.worker` | 当前 Worker 对应的 `Worker` 对象 | 仅在 Worker 进程内可用，主进程中为 `undefined` |
| `cluster.workers` | 以 Worker ID 为键的对象，保存主进程管理的活跃 Worker | 仅在主进程中维护；Worker 退出后引用会被移除 |
| `cluster.settings` | 当前集群配置快照 | 调用 `setupPrimary()` 或首次 `fork()` 后生成，直接修改该对象通常不会重新配置集群 |
| `cluster.schedulingPolicy` | 连接分发策略 | 可设为 `cluster.SCHED_RR` 或 `cluster.SCHED_NONE`，应在 `fork()` 前配置 |
| `cluster.SCHED_RR` | 轮询分发常量 | 除 Windows 外通常是默认策略，主进程接收连接后分给 Worker |
| `cluster.SCHED_NONE` | 由操作系统分发常量 | Windows 默认策略；实际负载可能不均衡 |

## 方法

### 主进程管理

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `cluster.fork([env])` | 创建 Worker，返回对应的 `cluster.Worker` 对象 | 只能在主进程调用；`env` 中的键值会添加或覆盖 Worker 环境变量 |
| `cluster.setupPrimary([settings])` | 配置后续 `fork()` 的行为 | 常见设置有 `exec`、`args`、`cwd`、`silent`、`serialization`、`stdio`；应在创建 Worker 前调用 |
| `cluster.setupMaster([settings])` | `setupPrimary()` 的旧名称 | 已废弃，新代码使用 `setupPrimary()` |
| `cluster.disconnect([callback])` | 请求所有 Worker 优雅断开，全部断开后执行回调 | 主进程会等待现有连接关闭；应另设超时处理卡住的 Worker |
| `cluster.on(event, listener)` | 监听集群级事件 | 可监听 `fork`、`online`、`listening`、`disconnect`、`exit`、`message`、`setup` 等 |

### `cluster.Worker` 关键方法

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `worker.send(message[, sendHandle[, options]][, callback])` | 向指定 Worker 发送消息或服务器、Socket 句柄 | 主进程中发给 Worker；Worker 内通常用 `process.send()` 回发 |
| `worker.disconnect()` | 请求 Worker 关闭服务器并优雅断开 IPC | 不是立即强杀，已有连接可能让退出延后 |
| `worker.kill([signal])` | 向 Worker 进程发送信号，默认 `SIGTERM` | 会设置 `exitedAfterDisconnect`；强制退出需配合超时与状态管理 |
| `worker.isConnected()` | 返回 IPC 是否仍连接 | 连接状态不等于业务健康状态 |
| `worker.isDead()` | 返回 Worker 进程是否已经退出 | 只反映进程生命周期 |

Worker 实例常用只读属性包括 `id`（集群内 ID）、`process`（对应 `ChildProcess`）和 `exitedAfterDisconnect`（是否由主动 `disconnect()` / `kill()` 引发退出）。

### 集群与 Worker 事件

| 事件 | 监听对象与参数 | 触发时机 |
|------|----------------|----------|
| `fork` | `cluster`；`worker` | Worker 对象已创建，但尚未正式上线 |
| `online` | `cluster` 或单个 `worker`；无业务参数 | Worker 已启动并可开始工作 |
| `listening` | `cluster` 或单个 `worker`；`address` | Worker 中服务器开始监听 |
| `message` | `cluster` 或单个 `worker`；消息及可能的句柄 | 收到 Worker IPC 消息；具体签名以目标版本文档为准 |
| `disconnect` | `cluster` 或单个 `worker` | Worker 的 IPC 通道断开 |
| `exit` | `cluster` 或单个 `worker`；`code`、`signal` | Worker 进程退出，是重启策略的主要依据 |
| `error` | 单个 `worker`；`error` | 底层子进程发生错误 |
| `setup` | `cluster`；`settings` | `setupPrimary()` 或首次自动设置完成 |

### 示例：创建有限的 Worker 并观察退出

以下代码可保存为 `cluster-demo.mjs` 运行。两个 Worker 输出任务后主动断开，主进程等待它们退出，不会启动长期监听端口。

```js
import cluster from 'node:cluster';
import process from 'node:process';

if (cluster.isPrimary) {
  console.log(`主进程 PID：${process.pid}`);

  for (let taskId = 1; taskId <= 2; taskId += 1) {
    cluster.fork({ TASK_ID: String(taskId) });
  }

  cluster.on('online', (worker) => {
    console.log(`Worker ${worker.id} 已上线，PID：${worker.process.pid}`);
  });

  cluster.on('exit', (worker, code, signal) => {
    console.log(
      `Worker ${worker.id} 已退出，code=${code}，signal=${signal}`,
    );
  });
} else {
  console.log(
    `Worker ${cluster.worker.id} 执行任务 ${process.env.TASK_ID}`,
  );
  process.disconnect(); // 示例任务完成，关闭 IPC 并让 Worker 自然退出
}
```

真实 HTTP 服务中，各 Worker 可对同一端口调用 `server.listen()`。还应监听 `exit`，区分主动退出与异常退出，并限制重启频率，避免故障 Worker 被无限快速重启。

## 参考

- Node.js Cluster 官方文档：<https://nodejs.org/api/cluster.html>
- Cluster 工作原理与连接分发：<https://nodejs.org/api/cluster.html#how-it-works>
- `cluster.Worker`：<https://nodejs.org/api/cluster.html#class-worker>
- Node.js `availableParallelism()`：<https://nodejs.org/api/os.html#osavailableparallelism>
