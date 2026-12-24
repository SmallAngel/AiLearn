# node:diagnostics_channel

## 引入

::: code-group

```js [ESM]
import diagnostics_channel from 'node:diagnostics_channel';

const channel = diagnostics_channel.channel('app:request');
console.log(channel.hasSubscribers); // 输出当前频道是否有订阅者
```

```js [CommonJS]
const diagnostics_channel = require('node:diagnostics_channel');

const channel = diagnostics_channel.channel('app:request');
console.log(channel.hasSubscribers); // 输出当前频道是否有订阅者
```

:::

## 功能描述

`node:diagnostics_channel` 提供低开销的发布订阅通道，用于在应用、日志库、APM 和诊断工具之间传递结构化事件。

普通 `Channel` 用于发布消息；`TracingChannel` 把 `start`、`end`、`asyncStart`、`asyncEnd`、`error` 等频道组合起来，用于跟踪函数调用生命周期。发布方可在无订阅者时跳过昂贵的消息构造。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `diagnostics_channel.Channel` | `Class` | 命名诊断频道类型，通常通过 `channel(name)` 获取 |
| `diagnostics_channel.TracingChannel` | `Class` | 跟踪频道集合类型，通常通过 `tracingChannel()` 获取 |
| `channel.hasSubscribers` | `boolean` | 当前频道是否存在订阅者 |
| `tracingChannel.start` | `Channel` | 同步或异步操作开始频道 |
| `tracingChannel.end` | `Channel` | 同步操作结束频道 |
| `tracingChannel.asyncStart` | `Channel` | 异步操作完成开始阶段频道 |
| `tracingChannel.asyncEnd` | `Channel` | 异步操作完成结束阶段频道 |
| `tracingChannel.error` | `Channel` | 操作发生错误时发布的频道 |

## 方法

### 模块方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `diagnostics_channel.channel(name)` | 获取或创建命名频道 | 同名频道共享订阅关系，返回 `Channel` |
| `diagnostics_channel.hasSubscribers(name)` | 判断命名频道是否有订阅者 | 返回布尔值 |
| `diagnostics_channel.subscribe(name, onMessage)` | 订阅命名频道 | 回调接收 `(message, name)` |
| `diagnostics_channel.unsubscribe(name, onMessage)` | 取消指定订阅 | 成功移除返回 `true` |
| `diagnostics_channel.tracingChannel(nameOrChannels)` | 创建跟踪频道集合 | 可传名称前缀或频道映射，返回 `TracingChannel` |
| `diagnostics_channel.boundedChannel(nameOrChannels)` | 创建有界频道 | 用于限制部分存储行为；使用前核对当前版本文档 |

### `Channel` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `channel.publish(message)` | 向订阅者发布消息 | `message` 可为任意结构化数据；无订阅者时开销较低 |
| `channel.subscribe(onMessage)` | 订阅当前频道 | 回调接收 `(message, name)` |
| `channel.unsubscribe(onMessage)` | 取消当前频道订阅 | 返回是否成功移除 |
| `channel.bindStore(store[, transform])` | 绑定异步上下文存储 | 发布消息时获取或转换上下文数据 |
| `channel.unbindStore(store)` | 解除存储绑定 | 返回是否解除成功 |
| `channel.runStores(context, fn[, thisArg[, ...args]])` | 在指定上下文中运行函数并激活存储 | 返回函数执行结果 |

### `TracingChannel` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `traceSync(fn[, context[, thisArg[, ...args]]])` | 跟踪同步函数 | 自动发布开始、结束和错误事件 |
| `tracePromise(fn[, context[, thisArg[, ...args]]])` | 跟踪返回 Promise 的函数 | 覆盖异步开始、异步结束和错误事件 |
| `traceCallback(fn[, position[, context[, thisArg[, ...args]]]])` | 跟踪回调式函数 | `position` 指定回调参数位置 |

### 使用示例

```js
import diagnostics_channel from 'node:diagnostics_channel';

const channel = diagnostics_channel.channel('app:request');

function onMessage(message, name) {
  console.log(`${name}：${message.method} ${message.url}`);
}

channel.subscribe(onMessage);
channel.publish({ method: 'GET', url: '/health' }); // 输出：app:request：GET /health
channel.unsubscribe(onMessage);
```

## 参考

- [Node.js 官方文档：Diagnostics Channel](https://nodejs.org/api/diagnostics_channel.html)
