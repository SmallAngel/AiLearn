# child_process

## 引入

::: code-group

```js [ESM]
import {
  spawn,
  exec,
  execFile,
  fork,
} from 'node:child_process';
```

```js [CommonJS]
const {
  spawn,
  exec,
  execFile,
  fork,
} = require('node:child_process');
```

:::

## 功能描述

`node:child_process` 用于创建并控制独立的操作系统子进程，适合调用外部程序、隔离不受控任务，或通过 `fork()` 运行另一个 Node.js 模块。默认异步创建不会阻塞父进程事件循环，名称带 `Sync` 的版本会一直阻塞到子进程结束。

四种异步创建方式的核心区别：

| 方法 | 是否默认经过 Shell | 输出方式 | 典型用途 |
|------|--------------------|----------|----------|
| `spawn()` | 否 | 通过流持续读取 | 长时间运行、输出较大、需要流式处理 |
| `execFile()` | 否 | 结束时缓冲到回调 | 直接执行程序并收集完整输出 |
| `exec()` | **是** | 结束时缓冲到回调 | 确需 Shell 特性的固定命令 |
| `fork()` | 否 | 标准流加 Node.js IPC | 创建可双向通信的 Node.js 子进程 |

> **安全警告：`exec()` 的 Shell 输入风险**
>
> `exec(command)` 会把整段命令交给 Shell 解释。只要 `command` 中拼接了用户输入、文件名、URL 参数或其他不可信内容，Shell 元字符就可能改变命令含义，造成任意命令执行。不要试图仅靠手工加引号解决所有平台的转义问题。
>
> 优先使用 `spawn(executable, args)` 或 `execFile(executable, args)`，把可执行文件与每个参数分开传递，并保持默认的 `shell: false`。同时用允许列表限制可执行文件和参数取值。给 `spawn()` / `execFile()` 开启 `shell: true` 后，也要重新评估同类注入风险。

## 属性

模块的重要公开类是 `ChildProcess`，异步创建方法都返回它的实例。模块没有常用的独立配置常量。

| 属性 | 类型 / 作用 | 注意事项 |
|------|-------------|----------|
| `ChildProcess` | 子进程类，继承 `EventEmitter` | 通常由创建方法返回，不直接实例化 |
| `subprocess.pid` | 子进程 PID；创建失败时可能为 `undefined` | PID 存在不代表进程仍在运行 |
| `subprocess.stdin` | 子进程标准输入对应的可写流或 `null` | 取决于 `stdio[0]` 配置；写完可调用 `end()` |
| `subprocess.stdout` / `subprocess.stderr` | 标准输出 / 错误对应的可读流或 `null` | 默认管道容量有限，必须消费输出或显式忽略 |
| `subprocess.stdio` | 按 `stdio` 配置排列的流或 `null` 数组 | 索引 0、1、2 分别对应标准输入、输出、错误 |
| `subprocess.connected` | IPC 是否仍连接 | 主要适用于 `fork()` 或配置 IPC 的进程 |
| `subprocess.channel` | IPC 通道引用或 `undefined` | 可通过 `ref()` / `unref()` 调整事件循环引用 |
| `subprocess.exitCode` | 正常退出码或 `null` | 只有子进程正常退出后才得到数值 |
| `subprocess.signalCode` | 导致退出的信号名或 `null` | 被信号终止时使用 |
| `subprocess.killed` | 是否已通过 `kill()` 成功发送终止信号 | 不保证子进程已经退出，也不表示退出原因一定是该信号 |
| `subprocess.spawnfile` | 实际启动的可执行文件路径 | 用于诊断命令解析结果 |
| `subprocess.spawnargs` | 实际启动参数数组 | 通常包含可执行文件及参数 |
| `subprocess.timedOut` | 是否因 `timeout` 超时而终止 | 只有配置了相关超时选项才有意义 |

## 方法

### 创建子进程

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `spawn(command[, args][, options])` | 异步直接启动命令，返回 `ChildProcess` | 默认不经过 Shell；`args` 应为数组，标准流默认建立管道 |
| `execFile(file[, args][, options][, callback])` | 异步直接执行文件，返回 `ChildProcess` | 回调为 `(error, stdout, stderr)`；默认缓冲输出并受 `maxBuffer` 限制 |
| `exec(command[, options][, callback])` | 通过 Shell 执行整段命令，返回 `ChildProcess` | **不可信内容绝不能拼入 `command`**；同样受 `maxBuffer` 限制 |
| `fork(modulePath[, args][, options])` | 启动运行指定模块的 Node.js 子进程，返回带 IPC 的 `ChildProcess` | 默认通过 `process.execPath` 和 `process.execArgv` 确定运行方式，需按场景配置 `execPath`、`execArgv`、`silent` |
| `spawnSync(command[, args][, options])` | 同步启动命令，返回包含 `status`、`signal`、`stdout`、`stderr`、`error` 的结果对象 | 阻塞事件循环，不宜放在高并发请求路径 |
| `execFileSync(file[, args][, options])` | 同步直接执行文件，返回标准输出 | 非零退出码等失败会抛错；仍会阻塞事件循环 |
| `execSync(command[, options])` | 同步通过 Shell 执行命令，返回标准输出 | 同时具有 Shell 注入与阻塞事件循环风险 |

常用 `options` 包括 `cwd`、`env`、`stdio`、`detached`、`timeout`、`killSignal`、`maxBuffer`、`windowsHide`。传入 `env` 时会替换子进程环境，而不是自动合并；需要继承时应显式使用 `{ ...process.env, KEY: 'value' }`，并避免把不必要的密钥传给子进程。

### `ChildProcess` 关键方法

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `subprocess.kill([signal])` | 向子进程发送信号，默认 `SIGTERM`；返回是否成功发送 | 返回 `true` 不代表已退出，应继续等待 `exit` / `close` |
| `subprocess.send(message[, sendHandle[, options]][, callback])` | 通过 IPC 发送消息或可传递句柄 | 仅 IPC 通道存在时可用；消息默认经过 JSON 序列化 |
| `subprocess.disconnect()` | 主动关闭父子进程之间的 IPC 通道 | 等未完成消息处理后再关闭，避免通信被截断 |
| `subprocess.ref()` | 恢复子进程句柄对父进程事件循环的引用 | 与 `unref()` 配对使用 |
| `subprocess.unref()` | 让子进程句柄不再单独保持父进程事件循环运行 | 若仍需父子进程独立运行，通常还要正确配置 `detached` 与 `stdio` |
| `subprocess[Symbol.dispose]()` | 调用 `subprocess.kill('SIGTERM')` 请求终止子进程 | Node.js 18.18.0 / 20.5.0 起提供，24.2.0 起不再实验；旧版本显式调用 `kill()` |

### 子进程事件

| 事件 | 触发时机与参数 | 必要注意事项 |
|------|----------------|--------------|
| `spawn` | 子进程成功启动后触发 | 启动失败不会触发，而会触发 `error` |
| `error` | 无法启动、无法终止或 IPC 发送失败等情况 | 必须监听，否则未处理的 `error` 事件可能使父进程抛出异常 |
| `exit` | 子进程结束后触发，参数为 `code`、`signal` | 此时标准流可能仍有未读完的数据 |
| `close` | 子进程结束且其标准流关闭后触发，参数为 `code`、`signal` | 收集完整输出时通常等待它，而不是只等待 `exit` |
| `message` | 收到子进程 IPC 消息时触发 | 仅建立 IPC 通道时可用 |
| `disconnect` | IPC 通道断开后触发 | 后续不能再依赖该通道通信 |

### 示例：不经过 Shell 启动 Node.js 子进程

以下代码可保存为 `child-process-demo.mjs` 运行。代码字符串与参数均为固定值，不经过 Shell。

```js
import { spawn } from 'node:child_process';
import process from 'node:process';

const child = spawn(process.execPath, [
  '-e',
  'console.log("来自子进程的消息")',
], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

child.stdout.setEncoding('utf8');
child.stderr.setEncoding('utf8');

child.stdout.on('data', (chunk) => {
  console.log(`stdout：${chunk.trimEnd()}`);
});

child.stderr.on('data', (chunk) => {
  console.error(`stderr：${chunk.trimEnd()}`);
});

child.on('error', (error) => {
  console.error('子进程启动或运行失败：', error);
});

child.on('close', (code, signal) => {
  console.log(`子进程已关闭，code=${code}，signal=${signal}`);
});
```

## 参考

- Node.js Child process 官方文档：<https://nodejs.org/api/child_process.html>
- `exec()` 与 Shell 要求：<https://nodejs.org/api/child_process.html#shell-requirements>
- `spawn()` 与 `stdio`：<https://nodejs.org/api/child_process.html#child_processspawncommand-args-options>
- 子进程事件与 `close` / `exit` 区别：<https://nodejs.org/api/child_process.html#class-childprocess>
