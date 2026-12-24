# node:events

## 引入

::: code-group

```js [ESM]
import { EventEmitter } from 'node:events';

const emitter = new EventEmitter();
emitter.on('message', (text) => console.log(text));
emitter.emit('message', '你好'); // 同步调用监听器，输出：你好
```

```js [CommonJS]
const { EventEmitter } = require('node:events');

const emitter = new EventEmitter();
emitter.on('message', (text) => console.log(text));
emitter.emit('message', '你好'); // 同步调用监听器，输出：你好
```

:::

## 功能描述

`node:events` 的核心是 `EventEmitter`，用于实现发布—订阅式的事件通信。文件流、HTTP 服务、子进程等许多 Node.js 对象都继承或复用这一机制。

- 事件名通常是字符串或 `Symbol`，监听器是函数。
- `emit()` 按注册顺序**同步调用**监听器，不会自动等待监听器返回的 Promise。
- 同一个事件可以注册多个监听器，同一个函数也可以被重复注册。
- 没有监听器的 `'error'` 事件会被抛出，可能终止进程；应为可能发出错误事件的对象注册处理逻辑。
- 单个事件默认超过 10 个监听器时可能出现 `MaxListenersExceededWarning`。这是内存泄漏提示，不是自动执行上限。

## 属性

| 属性 / 导出 | 类型 | 说明 |
|-------------|------|------|
| `EventEmitter` | `Class` | 事件发射器核心类，可直接实例化或继承 |
| `EventEmitterAsyncResource` | `Class` | 把事件发射器与异步资源跟踪结合，适用于手动管理异步资源的场景 |
| `events.defaultMaxListeners` | `number` | 默认每事件监听器数量阈值，初始为 `10`；修改会影响未单独设置上限的实例 |
| `events.captureRejections` | `boolean` | 是否为之后创建的实例默认开启 Promise 拒绝捕获，默认 `false` |
| `events.errorMonitor` | `symbol` | 监听错误事件但不把该监听器视为 `'error'` 处理器 |
| `events.captureRejectionSymbol` | `symbol` | 自定义异步监听器拒绝处理的钩子符号，即 `Symbol.for('nodejs.rejection')` |
| `resource.asyncId` | `number` | `EventEmitterAsyncResource` 对应的异步 ID |
| `resource.triggerAsyncId` | `number` | 触发该异步资源的异步 ID |
| `resource.asyncResource` | `AsyncResource` | 取得底层异步资源，用于更底层的异步上下文操作 |

`errorMonitor` 只能用于观察错误。如果只注册 `errorMonitor` 而没有注册真正的 `'error'` 监听器，`emit('error', error)` 仍会抛出错误。

## 方法

### `EventEmitter` 实例方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `emitter.on(eventName, listener)` | 在监听器数组末尾注册持久监听器 | 返回当前实例，支持链式调用 |
| `emitter.addListener(eventName, listener)` | 注册持久监听器 | `on()` 的别名 |
| `emitter.once(eventName, listener)` | 注册最多执行一次的监听器 | 首次触发前自动移除，返回当前实例 |
| `emitter.prependListener(eventName, listener)` | 把持久监听器添加到队列开头 | 返回当前实例 |
| `emitter.prependOnceListener(eventName, listener)` | 把一次性监听器添加到队列开头 | 返回当前实例 |
| `emitter.off(eventName, listener)` | 移除指定监听器的一个实例 | 返回当前实例；重复注册时需匹配对应次数 |
| `emitter.removeListener(eventName, listener)` | 移除指定监听器 | `off()` 的别名 |
| `emitter.removeAllListeners([eventName])` | 移除指定事件或全部事件的监听器 | 省略事件名时影响范围很大，应谨慎使用 |
| `emitter.emit(eventName[, ...args])` | 同步派发事件并传递参数 | 有监听器被调用时返回 `true`，否则返回 `false` |
| `emitter.listeners(eventName)` | 返回监听器数组副本 | `once()` 监听器通常返回原始监听器 |
| `emitter.rawListeners(eventName)` | 返回包含原始包装关系的监听器数组 | 可用于检查 `once()` 包装器，不适合日常业务处理 |
| `emitter.listenerCount(eventName[, listener])` | 返回事件监听器数量 | 可选 `listener` 参数的版本差异以目标运行时文档为准 |
| `emitter.eventNames()` | 返回已注册事件名数组 | 数组元素可以是字符串或 `Symbol` |
| `emitter.setMaxListeners(n)` | 设置当前实例的监听器警告阈值 | `n` 为非负整数；`0` 表示不限制，返回当前实例 |
| `emitter.getMaxListeners()` | 获取当前实例的警告阈值 | 返回数值 |

移除监听器时传入的函数引用必须与注册时一致。`off('event', fn)` 不会移除另一个源码相同但引用不同的函数。

### 模块级辅助方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `events.once(emitter, name[, options])` | 等待某个事件发生一次 | 返回 Promise，兑现值为事件参数数组；`options.signal` 可取消等待 |
| `events.on(emitter, eventName[, options])` | 把事件转换为异步迭代器 | 可用 `for await...of` 消费；支持 `signal`、`close`、`highWaterMark` 等选项 |
| `events.getEventListeners(emitterOrTarget, eventName)` | 获取 EventEmitter 或 EventTarget 的监听器数组 | 对 DOM 风格 EventTarget 仅统计对应类型的监听器 |
| `events.getMaxListeners(emitterOrTarget)` | 获取 EventEmitter 或 EventTarget 的监听器上限 | 返回数值 |
| `events.setMaxListeners(n[, ...eventTargets])` | 批量设置事件对象的上限 | 不传事件对象时修改全局默认值 |
| `events.addAbortListener(signal, listener)` | 在 `AbortSignal` 中止时调用一次性监听器 | 新版本的返回对象可用于释放监听，旧版本行为应查对应文档 |

等待普通事件期间，如果对象发出 `'error'`，`events.once()` 和 `events.on()` 通常会把该错误传给等待方。长时间等待时应同时考虑 `AbortSignal`、超时和资源清理。

### `EventEmitterAsyncResource` 常用方法

| 方法 | 功能 |
|------|------|
| `new EventEmitterAsyncResource(options)` | 创建同时具备事件与异步资源能力的实例 | `options.name` 指定资源名称，例如 `{ name: 'task' }`；还可配置 `triggerAsyncId`、`requireManualDestroy` |
| `resource.emit(eventName[, ...args])` | 在该资源的异步作用域中同步派发事件 |
| `resource.emitDestroy()` | 通知异步资源销毁，避免关联资源长期保留 |

### 示例：移除监听器与等待事件

```js
import { EventEmitter, once } from 'node:events';

const emitter = new EventEmitter();
function onMessage(text) {
  console.log(`收到：${text}`);
}

emitter.on('message', onMessage);
emitter.emit('message', '第一次'); // 输出：收到：第一次
emitter.off('message', onMessage);
console.log(emitter.listenerCount('message')); // 输出：0

const readyPromise = once(emitter, 'ready');
emitter.emit('ready', { id: 7 });
const [payload] = await readyPromise;
console.log(payload.id); // 输出：7
```

## 参考

- Node.js Events 官方文档：<https://nodejs.org/api/events.html>
- `EventEmitter` 类：<https://nodejs.org/api/events.html#class-eventemitter>
- `events.once()`：<https://nodejs.org/api/events.html#eventsonceemitter-name-options>
- `events.on()`：<https://nodejs.org/api/events.html#eventsonemitter-eventname-options>
