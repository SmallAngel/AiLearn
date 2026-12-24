# Stream Promises：Promise 风格的流工具

## 引入

::: code-group

```js [ESM]
import { pipeline, finished } from 'node:stream/promises';

console.log(typeof pipeline, typeof finished); // 输出：function function
```

```js [CommonJS]
const { pipeline, finished } = require('node:stream/promises');

console.log(typeof pipeline, typeof finished); // 输出：function function
```

:::

这两个函数也可通过 `node:stream` 的 `promises` 属性访问。子路径写法 `node:stream/promises` 更直观。

## 功能描述

`node:stream/promises` 从 Node.js 15.0.0 起提供，把流管道和结束等待封装为 Promise，便于与 `async`/`await`、`try...catch` 和中止信号配合。

- `pipeline()` 负责建立整条数据处理链，协调背压，在任一环节失败时拒绝 Promise，并清理链上的流。成功时 Promise 在管道完成后兑现。
- `finished()` 只等待一个流结束、出错或提前关闭，不建立管道，也不会替你消费流中的数据。
- 两者都不能替代业务数据校验。解压、解析或转换过程中产生的业务错误仍应显式抛出或传递。
- 新版运行时还接受 Web Streams 等输入类型；跨版本部署时应核对目标 Node.js 文档，不要仅依据最新文档判断可用性。

与只监听 `'end'` 或 `'finish'` 相比，这些 API 还能统一处理错误和提前关闭，减少漏监听造成的悬挂或资源泄漏。

## 属性

该子模块没有独立的公开属性或数值常量，只导出 `pipeline()` 和 `finished()` 两个异步工具函数。流的 `readableEnded`、`writableFinished`、`destroyed` 等状态属性属于流实例，不属于 `node:stream/promises`。

## 方法

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `pipeline(source[, ...transforms], destination[, options])` | 依次连接数据源、零个或多个转换环节和数据目的地 | 返回 Promise；管道成功完成时兑现，出错、中止或提前关闭时拒绝 |
| `pipeline(streams[, options])` | 用数组形式传入源、转换和目的地 | 返回 Promise，行为与可变参数形式一致 |
| `finished(stream[, options])` | 等待一个流不再可读或可写 | 返回 Promise；正常结束时兑现，出错、中止或意外提前关闭时拒绝 |

`pipeline()` 的源和中间环节可以是 Node.js 流、可迭代对象、异步可迭代对象或符合约定的生成器函数；目的地可以是可写流或消费异步可迭代对象的函数。新版 Node.js 还支持相应 Web Streams。常见用法是保留最终数据目的地并 `await` 返回的 Promise；更复杂的生成器组合应按目标版本的函数签名使用。

### 常用选项

| 选项 | 适用方法 | 说明 |
|------|------|------|
| `signal` | `pipeline()`、`finished()` | 传入 `AbortSignal`；中止 `pipeline()` 会取消处理，中止 `finished()` 只停止等待，不会因此销毁被观察的流 |
| `end` | `pipeline()` | 默认在源结束后结束目标流；设为 `false` 可保留目标流继续写入，转换流仍会被结束 |
| `readable` | `finished()` | 是否等待可读侧结束；对 Duplex 流可按需与 `writable` 分开设置 |
| `writable` | `finished()` | 是否等待可写侧结束 |
| `error` | `finished()` | 是否把流的 `'error'` 事件视为失败，默认会将其作为拒绝原因 |
| `cleanup` | `finished()` | 设为 `true` 时在等待结束后移除注册的监听器；该选项有版本要求，旧运行时需查历史记录 |

`pipeline()` 已负责整条链的完成等待，通常不必再对同一管道中的每个流调用 `finished()`。需要独立观察某个流的生命周期时，再单独使用 `finished()`。

### 示例：await 一条异步转换管道

```js
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const result = [];

await pipeline(
  Readable.from(['alpha', 'beta']),
  async function* (source) {
    for await (const chunk of source) {
      yield chunk.toUpperCase(); // 逐块转换，不积累整个数据源
    }
  },
  async (source) => {
    for await (const chunk of source) {
      result.push(chunk); // 目的地消费最终数据
    }
  },
);

console.log(result.join(',')); // 输出：ALPHA,BETA
```

### 示例：独立等待流结束

```js
import { Readable } from 'node:stream';
import { finished } from 'node:stream/promises';

const readable = Readable.from(['一', '二']);
const completion = finished(readable); // 在消费前注册结束与错误监听

for await (const chunk of readable) {
  console.log(chunk); // 依次输出：一、二
}

await completion;
console.log('流已正常结束');
```

## 参考

- Node.js Streams Promises API：<https://nodejs.org/api/stream.html#streams-promises-api>
- Promise 版 `pipeline()`：<https://nodejs.org/api/stream.html#streampipelinestreams-options>
- Promise 版 `finished()`：<https://nodejs.org/api/stream.html#streamfinishedstream-options>
- Node.js Stream 总览：<https://nodejs.org/api/stream.html>
