# Stream：流式数据处理

## 引入

::: code-group

```js [ESM]
import {
  Readable,
  Writable,
  Duplex,
  Transform,
  pipeline,
  finished,
} from 'node:stream';

console.log(typeof Readable.from); // 输出：function
```

```js [CommonJS]
const {
  Readable,
  Writable,
  Duplex,
  Transform,
  pipeline,
  finished,
} = require('node:stream');

console.log(typeof Readable.from); // 输出：function
```

:::

文件流、HTTP 请求与响应、进程标准输入输出等已经是流实例。消费这些实例时通常直接使用其方法，不必先创建新的 Stream；需要自定义流或组合管道时再使用对应类与工具函数。

## 功能描述

Stream 是逐步处理数据的抽象接口，所有流都继承自 `EventEmitter`。它不必等全部数据进入内存后再处理，适合大文件、网络传输和持续数据。

| 类型 | 数据方向与职责 | 典型例子 |
|------|------|------|
| `Readable` | 数据可从其中读出，是数据源 | `fs.createReadStream()`、HTTP 请求体 |
| `Writable` | 数据可向其中写入，是数据目的地 | `fs.createWriteStream()`、HTTP 响应 |
| `Duplex` | 同时具有独立的可读端和可写端，两侧数据不要求存在因果关系 | `net.Socket` |
| `Transform` | 一种特殊 `Duplex`，根据写入内容计算或修改读出内容 | `zlib.createGzip()`、自定义转码流 |

`PassThrough` 是不修改数据的 `Transform`，常用于观察、透传或把数据转成流。不要把 `Duplex` 与 `Transform` 混为一谈：前者的读写端可以彼此独立，后者的输出由输入转换而来。

### 背压、模式与事件

- `writable.write()` 返回 `false` 时表示内部缓冲区已达到水位线，应暂停写入，等待 `'drain'` 后再继续；`pipeline()` 会协调这一过程。
- `highWaterMark` 控制内部缓冲阈值，不限制流的总数据量。普通模式按字节计，`objectMode` 按对象个数计。
- `objectMode: true` 允许流传递普通 JavaScript 值，而不是只传递字符串、Buffer 或 TypedArray。
- 可读流常用事件为 `'data'`、`'end'`、`'readable'`、`'error'`；可写流常用事件为 `'drain'`、`'finish'`、`'error'`。`'close'` 表示资源已关闭，不一定等同于正常结束。
- 同一可读流不要混用 `read()`、`'data'` 监听和异步迭代等多种消费风格。组合多个流时优先用 `pipeline()`，单独用 `pipe()` 不会自动完成整条链的错误清理。

## 属性

`node:stream` 没有独立的数值常量。下表列出重要导出和常用公开状态属性。

| 属性或导出 | 说明 |
|------|------|
| `Stream` | 流的基础类，通常不直接实例化 |
| `Readable`、`Writable` | 创建可读流、可写流的核心类 |
| `Duplex`、`Transform`、`PassThrough` | 双工、转换与透传流类 |
| `pipeline`、`finished` | 回调风格的管道与结束等待工具；Promise 版位于 `node:stream/promises` |
| `stream.promises` | 暴露同名 Promise 工具函数的命名空间 |
| `readable.readable`、`writable.writable` | 是否仍可安全读取或写入 |
| `readable.readableEnded`、`writable.writableEnded` | 是否已收到结束信号；可写端调用 `end()` 后即为真，不代表数据已全部刷新 |
| `writable.writableFinished` | 所有数据是否已刷新到底层系统，即 `'finish'` 是否即将或已经触发 |
| `readable.readableFlowing` | 当前是否处于流动模式；未流动时为 `false` 或 `null` |
| `readable.isPaused()` | 是否显式处于暂停状态；这是方法，不是布尔属性 |
| `readable.readableLength`、`writable.writableLength` | 内部队列中待读取或待写入的数据量 |
| `readable.readableHighWaterMark`、`writable.writableHighWaterMark` | 对应内部缓冲水位线 |
| `readable.readableObjectMode`、`writable.writableObjectMode` | 对应一侧是否为对象模式 |
| `readable.readableEncoding` | `setEncoding()` 设置的编码，未设置时为 `null` |
| `writable.writableNeedDrain` | 是否需要等待 `'drain'` 才能继续写入 |
| `writable.writableCorked` | 当前处于 `cork()` 状态的次数 |
| `stream.closed`、`stream.destroyed`、`stream.errored` | 是否已关闭、已销毁，以及导致失败的错误对象 |
| `readable.readableAborted`、`writable.writableAborted` | 对应一侧是否在正常结束前被中止 |
| `duplex.allowHalfOpen` | 可读端结束后是否仍允许可写端保持打开，默认通常为 `true` |

## 方法

### 模块工具与静态方法

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `pipeline(source[, ...transforms], destination, callback)` | 连接完整数据链，处理背压、错误传播与失败清理 | 最后一个参数为完成回调；出错时回调接收错误 |
| `pipeline(streams, callback)` | 用流或函数组成的数组创建管道 | 数组顺序即数据处理顺序 |
| `finished(stream[, options], callback)` | 等待流结束、出错或提前关闭 | 返回可用于移除监听器的清理函数 |
| `compose(...streams)` | 把多个流组合成一个可复用流 | 返回组合后的流 |
| `addAbortSignal(signal, stream)` | 让中止信号销毁目标流 | 返回目标流 |
| `isReadable(stream)`、`isWritable(stream)` | 检查流对应一侧是否仍可使用 | 返回布尔值，不只是类型判断 |
| `isDestroyed(stream)`、`isErrored(stream)` | 检查是否已销毁或已进入错误状态 | 均返回布尔值；错误对象本身通过 `stream.errored` 读取 |
| `getDefaultHighWaterMark(objectMode)` | 读取后续流使用的默认水位线 | 返回数字 |
| `setDefaultHighWaterMark(objectMode, value)` | 修改后续流的默认水位线 | `value` 为非负整数；不影响已经创建的流 |
| `duplexPair([options])` | 创建一对相互连接的 Duplex 流 | 返回包含两个 Duplex 的数组 |

### Readable 核心方法

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `readable.read([size])` | 从内部缓冲区主动读取数据 | 返回数据或 `null`；`null` 不一定表示结束 |
| `readable.pipe(destination[, options])` | 把数据接入可写流并管理背压 | 返回目标流，便于链式连接 |
| `readable.unpipe([destination])` | 解除一个或全部管道连接 | 返回当前可读流 |
| `readable.pause()`、`readable.resume()` | 暂停或恢复流动模式 | 返回当前可读流 |
| `readable.setEncoding(encoding)` | 按字符编码返回字符串并处理跨块字符边界 | 返回当前可读流 |
| `readable.unshift(chunk[, encoding])` | 把数据放回内部队列前端 | 通常用于协议预读，不宜用于常规生产数据 |
| `readable.destroy([error])` | 销毁流并释放资源，可附带错误 | 返回当前流 |
| `readable[Symbol.asyncIterator]()` | 用 `for await...of` 逐块消费数据 | 返回异步迭代器 |
| `Readable.from(iterable[, options])` | 从同步或异步可迭代对象创建可读流 | 返回 Readable，默认使用对象模式 |
| `Readable.fromWeb()`、`Readable.toWeb()` | 在 Node.js 与 Web ReadableStream 间转换 | 返回对应的流对象 |
| `Readable.isDisturbed(stream)` | 判断流是否已被消费或取消 | 返回布尔值 |

### Writable 核心方法

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `writable.write(chunk[, encoding][, callback])` | 写入一个数据块 | 返回布尔值；为 `false` 时等待 `'drain'`，回调表示该块已处理 |
| `writable.end([chunk[, encoding]][, callback])` | 可选地写入最后一块并结束可写端 | 返回当前流；结束后不能继续 `write()` |
| `writable.cork()`、`writable.uncork()` | 暂缓或恢复把缓冲数据写到底层 | 成批小写入时使用，需确保最终调用 `uncork()` 或 `end()` |
| `writable.setDefaultEncoding(encoding)` | 设置字符串数据块的默认编码 | 返回当前可写流 |
| `writable.destroy([error])` | 销毁流并释放底层资源 | 返回当前流 |
| `Writable.fromWeb()`、`Writable.toWeb()` | 在 Node.js 与 Web WritableStream 间转换 | 返回对应的流对象 |

### Duplex、Transform 与自定义流

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `Duplex.from(src)` | 从流、可迭代对象或异步生成器等创建 Duplex | 返回 Duplex |
| `Duplex.fromWeb()`、`Duplex.toWeb()` | 在 Node.js 与 Web 双工流之间转换 | 返回对应的流对象 |
| `readable._read(size)` | 自定义 Readable 时由运行时调用，准备后续数据 | 实现中通过 `push()` 供数，不直接返回数据 |
| `readable.push(chunk[, encoding])` | 把数据放入可读队列 | 返回是否还能继续推入；`push(null)` 表示数据结束 |
| `writable._write(chunk, encoding, callback)` | 自定义 Writable 时处理一个数据块 | 完成或失败后必须调用 `callback()` 或 `callback(error)` |
| `writable._final(callback)` | 在 `end()` 后完成剩余写入 | 完成清理后调用回调 |
| `transform._transform(chunk, encoding, callback)` | 自定义 Transform 时转换数据块 | 用 `callback(null, output)` 输出，或传入错误 |
| `transform._flush(callback)` | 在输入结束时输出剩余数据 | 可刷新缓存，完成后调用回调 |
| `stream._construct(callback)` | 延迟初始化底层资源 | Readable、Writable 等实现均可使用 |
| `stream._destroy(error, callback)` | 自定义资源销毁逻辑 | 清理结束后调用回调 |

下划线方法是实现自定义流时提供给 Node.js 调用的接口，业务代码不应直接调用 `_read()`、`_write()` 或 `_transform()`。

### 示例：用 Transform 转换数据

```js
import { Readable, Transform, Writable, pipeline } from 'node:stream';

const upperCase = new Transform({
  transform(chunk, encoding, callback) {
    const output = chunk.toString('utf8').toUpperCase();
    callback(null, output); // 把转换结果交给下游
  },
});

const chunks = [];
const collector = new Writable({
  write(chunk, encoding, callback) {
    chunks.push(chunk.toString('utf8'));
    callback(); // 标记当前数据块已处理
  },
});

pipeline(Readable.from(['node', ' stream']), upperCase, collector, (error) => {
  if (error) {
    console.error('管道处理失败：', error);
    return;
  }
  console.log(chunks.join('')); // 输出：NODE STREAM
});
```

## 参考

- Node.js Stream API：<https://nodejs.org/api/stream.html>
- 四种流与对象模式：<https://nodejs.org/api/stream.html#types-of-streams>
- 面向流使用者的 API：<https://nodejs.org/api/stream.html#api-for-stream-consumers>
- 自定义流实现 API：<https://nodejs.org/api/stream.html#api-for-stream-implementers>
