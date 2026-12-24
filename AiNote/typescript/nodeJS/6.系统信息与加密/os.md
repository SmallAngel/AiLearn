# node:os

## 引入

::: code-group

```js [ESM]
import os from 'node:os';

console.log(os.platform()); // 输出当前操作系统平台
```

```js [CommonJS]
const os = require('node:os');

console.log(os.platform()); // 输出当前操作系统平台
```

:::

## 功能描述

`node:os` 提供操作系统相关的基础信息与工具方法，可查询 CPU、内存、网络接口、主机名、用户目录、系统平台和运行时间，也可调整进程优先级。

它适合用于运行环境诊断、日志埋点和资源评估，不适合代替完整的系统监控方案。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `os.EOL` | `string` | 当前操作系统的行尾标记：POSIX 为 `\n`，Windows 为 `\r\n` |
| `os.constants` | `Object` | 操作系统相关常量，包含信号、错误码、优先级和 `dlopen` 等分组；具体可用项依平台而异 |
| `os.devNull` | `string` | 当前平台空设备路径：POSIX 为 `/dev/null`，Windows 为 `\\.\nul` |

## 方法

| 方法 | 功能 | 返回值与注意事项 |
|------|------|------------------|
| `os.arch()` | 获取编译 Node.js 时面向的 CPU 架构 | 返回 `x64`、`arm64` 等字符串 |
| `os.availableParallelism()` | 估算可用于并行任务的逻辑核心数 | 返回正整数；比单纯读取 `cpus().length` 更能反映部分资源限制 |
| `os.cpus()` | 获取每个逻辑 CPU 核心的信息 | 返回对象数组，包含型号、频率和累计使用时间；空闲系统也可能返回空数组 |
| `os.endianness()` | 获取 Node.js 编译目标的字节序 | 返回 `BE` 或 `LE` |
| `os.freemem()` | 获取系统可用内存 | 返回字节数，不是 Node.js 进程剩余堆内存 |
| `os.getPriority([pid])` | 获取进程调度优先级 | 省略 `pid` 时查询当前进程；返回数值 |
| `os.homedir()` | 获取当前用户主目录 | 返回绝对路径 |
| `os.hostname()` | 获取主机名 | 返回字符串 |
| `os.loadavg()` | 获取系统平均负载 | 返回 1、5、15 分钟负载数组；Windows 上为 `[0, 0, 0]` |
| `os.machine()` | 获取机器架构 | 返回 `x86_64`、`arm64` 等字符串，与 `arch()` 的语义略有区别 |
| `os.networkInterfaces()` | 获取网络接口及地址信息 | 返回以接口名为键的对象，包含 IP、MAC、地址族等信息 |
| `os.platform()` | 获取 Node.js 编译目标平台 | 返回 `win32`、`linux`、`darwin` 等字符串 |
| `os.release()` | 获取操作系统发行版本 | 返回内核或系统发行版本字符串 |
| `os.setPriority(priority)` / `os.setPriority(pid, priority)` | 设置进程调度优先级 | 无返回值；可能因权限不足抛出错误 |
| `os.tmpdir()` | 获取默认临时目录 | 返回路径字符串 |
| `os.totalmem()` | 获取系统总内存 | 返回字节数 |
| `os.type()` | 获取操作系统名称 | 返回 `Windows_NT`、`Linux`、`Darwin` 等字符串 |
| `os.uptime()` | 获取系统已运行时间 | 返回秒数，不是 Node.js 进程运行时间 |
| `os.userInfo([options])` | 获取当前用户信息 | 返回用户名、主目录、Shell 等；`options.encoding` 可控制字符串编码 |
| `os.version()` | 获取更详细的操作系统版本 | 返回版本字符串 |

### 使用示例

```js
import os from 'node:os';

const summary = {
  platform: os.platform(),
  hostname: os.hostname(),
  parallelism: os.availableParallelism(),
  totalMemoryMiB: Math.round(os.totalmem() / 1024 / 1024), // 字节转换为 MiB
  freeMemoryMiB: Math.round(os.freemem() / 1024 / 1024),
};

console.log(summary); // 输出当前主机的资源摘要
```

## 参考

- [Node.js 官方文档：OS](https://nodejs.org/api/os.html)
