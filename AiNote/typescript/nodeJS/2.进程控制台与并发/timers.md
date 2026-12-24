# timers

## 引入

::: code-group

```js [ESM]
import {
  setTimeout,
  setInterval,
  setImmediate,
  clearTimeout,
  clearInterval,
  clearImmediate,
} from 'node:timers';
```

```js [CommonJS]
const {
  setTimeout,
  setInterval,
  setImmediate,
  clearTimeout,
  clearInterval,
  clearImmediate,
} = require('node:timers');
```

:::

这些定时器函数也可作为全局 API 使用。显式引入有助于区分 Node.js 返回值与浏览器中的数字定时器 ID。

## 功能描述

`node:timers` 用于在未来某个时刻或事件循环的后续阶段执行回调。`setTimeout()` 与 `setInterval()` 返回 `Timeout` 对象，`setImmediate()` 返回 `Immediate` 对象；对应对象可用于取消任务，以及控制任务是否保持事件循环存活。

延迟时间表示“最早何时可以执行”，不是精确执行保证。事件循环繁忙、系统负载和回调执行耗时都会影响实际触发时间。

## 属性

模块没有常用的独立配置属性或常量，核心公开对象是以下两类定时器句柄。

| 类 / 对象 | 来源 | 作用 |
|-----------|------|------|
| `Timeout` | `setTimeout()`、`setInterval()` 的返回值 | 表示一次性或重复定时任务，可传给 `clearTimeout()` / `clearInterval()` |
| `Immediate` | `setImmediate()` 的返回值 | 表示 check 阶段的即时任务，可传给 `clearImmediate()` |

两类句柄默认都是 ref'ed：任务尚未结束时，会保持 Node.js 事件循环运行。调用 `unref()` 后，如果没有其他活跃句柄，进程可在回调执行前退出。

## 方法

### 调度与取消

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `setTimeout(callback[, delay[, ...args]])` | 至少等待 `delay` 毫秒后执行一次回调，返回 `Timeout` | `delay` 默认 1 ms；`...args` 会依次传给回调 |
| `setInterval(callback[, delay[, ...args]])` | 每隔约 `delay` 毫秒安排一次回调，返回 `Timeout` | 回调耗时会影响节奏；不再需要时必须取消，避免任务持续存活 |
| `setImmediate(callback[, ...args])` | 在当前事件循环迭代的 I/O 回调之后安排回调，返回 `Immediate` | 与 `setTimeout(fn, 0)`、`nextTick()` 的所属阶段不同，主模块中的相对顺序不应依赖猜测 |
| `clearTimeout(timeout)` | 取消 `setTimeout()` 创建的任务；无返回值 | 也可取消 `setInterval()` 返回的句柄，但语义上建议配对使用 |
| `clearInterval(timeout)` | 取消重复定时任务；无返回值 | 在回调内部也可取消，通常传入外部保存的句柄 |
| `clearImmediate(immediate)` | 取消尚未执行的 `setImmediate()`；无返回值 | 已经执行的回调无法撤回 |

Node.js 的 `clearTimeout()` 和 `clearInterval()` 都能接受 `Timeout` 句柄或其数值原始值。跨 Worker 使用数值 ID 有线程限制，常规代码应直接保存并传递同一线程内的句柄。

### `Timeout` 关键方法

| 方法 | 作用与返回值 | 必要注意事项 |
|------|--------------|--------------|
| `timeout.ref()` | 恢复该定时器对事件循环的引用，返回自身 | 重复调用不会累积引用计数 |
| `timeout.unref()` | 让该定时器不再单独保持事件循环运行，返回自身 | 回调可能因进程自然退出而不执行 |
| `timeout.hasRef()` | 返回当前是否会保持事件循环运行的布尔值 | 可用于检查状态 |
| `timeout.refresh()` | 以当前时间为起点，按原延迟重新调度，返回自身 | 一次性定时器回调执行后也可借此重新激活 |
| `timeout.close()` | 取消定时器并返回自身 | 遗留 API，优先使用 `clearTimeout()` |
| `timeout[Symbol.toPrimitive]()` | 把句柄转换成可用于取消的数值 ID | 主要为浏览器兼容，不应据此假定返回值本来就是数字 |
| `timeout[Symbol.dispose]()` | 释放资源并取消定时器 | Node.js 18.18.0 / 20.5.0 起提供，24.2.0 起不再实验；旧版本用 `clearTimeout()` |

### `Immediate` 关键方法

| 方法 | 作用与返回值 | 必要注意事项 |
|------|--------------|--------------|
| `immediate.ref()` | 恢复该任务对事件循环的引用，返回自身 | 默认已处于 ref 状态 |
| `immediate.unref()` | 让该任务不再单独保持事件循环运行，返回自身 | 没有其他活跃任务时回调可能不执行 |
| `immediate.hasRef()` | 返回当前是否会保持事件循环运行的布尔值 | 用于诊断任务状态 |
| `immediate[Symbol.dispose]()` | 释放资源并取消任务 | Node.js 18.18.0 / 20.5.0 起提供，24.2.0 起不再实验；旧版本用 `clearImmediate()` |

### 示例：传参、取消与清理重复任务

以下代码可保存为 `timers-demo.mjs` 运行，重复任务执行三次后会自动清理。

```js
import {
  clearInterval,
  setImmediate,
  setInterval,
  setTimeout,
} from 'node:timers';

setTimeout((name, delay) => {
  console.log(`${name} 的延迟约为 ${delay} ms`);
}, 20, '一次性任务', 20);

let count = 0;
const interval = setInterval((label) => {
  count += 1;
  console.log(`${label}：${count}`);

  if (count === 3) {
    clearInterval(interval); // 必须清理，否则重复任务会继续运行
  }
}, 10, '重复任务');

setImmediate((label) => {
  console.log(label);
}, 'check 阶段的即时任务');
```

## 参考

- Node.js Timers 官方文档：<https://nodejs.org/api/timers.html>
- Node.js 事件循环各阶段说明：<https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick>
- Promise 与异步迭代版定时器：<https://nodejs.org/api/timers.html#timers-promises-api>
