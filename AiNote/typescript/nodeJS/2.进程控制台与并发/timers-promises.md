# timers/promises

## 引入

::: code-group

```js [ESM]
import {
  setTimeout,
  setInterval,
  setImmediate,
  scheduler,
} from 'node:timers/promises';
```

```js [CommonJS]
const {
  setTimeout,
  setInterval,
  setImmediate,
  scheduler,
} = require('node:timers/promises');
```

:::

子路径必须写成 `node:timers/promises`，不是 `node:timers-promises`。导入的 `setTimeout` 等函数返回 Promise 或异步迭代器，与全局回调式定时器不同。

## 功能描述

`node:timers/promises` 提供适合 `async` / `await` 的延迟、即时调度和周期等待能力。它通过 `AbortSignal` 支持取消，不需要把回调式 API 手工包装成 Promise。

该模块的 Promise API 在 Node.js 15.0.0 引入，16.0.0 结束实验状态；`setInterval()` 在 15.9.0 / 14.18.0 引入。本篇只说明 Promise 与异步迭代 API，不重复回调式 `node:timers` 的方法。

## 属性

模块没有常用的独立配置属性或常量，重要导出是 `scheduler` 对象。

| 导出 | 类型 / 作用 | 注意事项 |
|------|-------------|----------|
| `scheduler` | 提供通用异步调度方法的对象 | 包含 `wait()` 与 `yield()`，较早运行时可能不存在，使用前核对版本 |

各定时方法通过 `options.ref` 控制是否保持事件循环存活，默认值为 `true`；通过 `options.signal` 接收 `AbortSignal`。取消 `setTimeout()` / `setImmediate()` 或正在等待的间隔任务时，Promise 会以名为 `AbortError` 的错误拒绝，调用方应使用 `try...catch` 或 `catch()` 处理。

## 方法

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `setTimeout([delay[, value[, options]]])` | 等待 `delay` 毫秒后以 `value` 兑现 Promise | `delay` 默认 1 ms；`options` 支持 `ref`、`signal` |
| `setImmediate([value[, options]])` | 在事件循环 check 阶段以 `value` 兑现 Promise | 不接收延迟参数；`options` 支持 `ref`、`signal` |
| `setInterval([delay[, value[, options]]])` | 返回异步迭代器，每约 `delay` 毫秒产出一个 `value` | 应与 `for await...of` 配合；`break` 或 `return()` 结束迭代，取消信号也要处理 |
| `scheduler.wait(delay[, options])` | 返回在指定延迟后兑现为 `undefined` 的 Promise | Node.js 16.14.0 / 17.3.0 起提供；`options` 支持 `ref`、`signal` |
| `scheduler.yield()` | 主动让出当前执行权，返回在后续调度中兑现的 Promise | Node.js 16.14.0 / 17.3.0 起提供；适合切分长任务，但不等于并行执行 |

`setInterval()` 的 `value` 是在创建迭代器时求值的固定值，不会每次自动重新计算；若需要每次的时间或状态，应在循环体内计算。异步迭代器通常只有在请求下一项时才等待，因此它与回调式固定频率任务的使用模型不同。

### 示例：等待结果并消费有限周期任务

以下代码可保存为 `timers-promises-demo.mjs` 运行。

```js
import {
  setInterval,
  setTimeout as delay,
} from 'node:timers/promises';

const result = await delay(20, '延迟完成');
console.log(result); // 输出：延迟完成

let count = 0;
for await (const startedAt of setInterval(10, Date.now())) {
  count += 1;
  console.log(`第 ${count} 次等待，距起点约 ${Date.now() - startedAt} ms`);

  if (count === 3) {
    break; // 离开 for await 循环并结束异步迭代器
  }
}
```

### 示例：取消等待

```js
import { setTimeout as delay } from 'node:timers/promises';

const controller = new AbortController();

const waiting = delay(1000, '不会得到这个结果', {
  signal: controller.signal,
}).catch((error) => {
  if (error.name === 'AbortError') {
    console.log('等待已取消');
    return;
  }
  throw error;
});

controller.abort(); // 主动取消等待
await waiting; // 等待拒绝处理完成，避免未处理的 Promise 拒绝
```

## 参考

- Node.js Timers Promises API：<https://nodejs.org/api/timers.html#timers-promises-api>
- `setTimeout()` Promise 版：<https://nodejs.org/api/timers.html#timerspromisessettimeoutdelay-value-options>
- `setInterval()` 异步迭代器：<https://nodejs.org/api/timers.html#timerspromisessetintervaldelay-value-options>
- `AbortController` 全局 API：<https://nodejs.org/api/globals.html#class-abortcontroller>
