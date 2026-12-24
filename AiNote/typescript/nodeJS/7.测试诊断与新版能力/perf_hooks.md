# node:perf_hooks

## 引入

::: code-group

```js [ESM]
import { performance } from 'node:perf_hooks';

const start = performance.now();
console.log(performance.now() - start); // 输出经过的毫秒数
```

```js [CommonJS]
const { performance } = require('node:perf_hooks');

const start = performance.now();
console.log(performance.now() - start); // 输出经过的毫秒数
```

:::

## 功能描述

`node:perf_hooks` 提供高精度性能测量能力，包括时间戳、标记与测量、性能条目观察、事件循环利用率和延迟直方图。

`performance.now()` 返回相对于 Node.js 进程时间起点的单调递增毫秒数，适合计算耗时，不是 Unix 时间戳。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `performance` | `Performance` | 性能测量主入口，也可作为全局对象使用 |
| `performance.timeOrigin` | `number` | 当前进程高性能时间起点对应的 Unix 毫秒时间戳 |
| `performance.nodeTiming` | `PerformanceNodeTiming` | Node.js 启动阶段耗时信息，如 `nodeStart`、`bootstrapComplete`、`environment` |
| `PerformanceEntry` | `Class` | 性能条目基类，提供 `name`、`entryType`、`startTime`、`duration` |
| `PerformanceMark` / `PerformanceMeasure` | `Class` | 标记和测量条目类型 |
| `PerformanceResourceTiming` | `Class` | 资源加载计时条目类型 |
| `PerformanceObserver` | `Class` | 异步观察性能条目 |

## 方法

### `performance` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `performance.now()` | 获取高精度相对时间 | 返回毫秒数，可包含小数 |
| `performance.mark(name[, options])` | 创建时间点标记 | 返回 `PerformanceMark`；可附带 `detail` 和自定义开始时间 |
| `performance.measure(name[, startMarkOrOptions[, endMark]])` | 测量两个时间点之间的耗时 | 返回 `PerformanceMeasure`，可使用标记名或起止时间选项 |
| `performance.clearMarks([name])` | 清除标记 | 省略名称时清除全部标记 |
| `performance.clearMeasures([name])` | 清除测量条目 | 省略名称时清除全部测量 |
| `performance.getEntries()` | 获取全部性能条目 | 返回条目数组 |
| `performance.getEntriesByName(name[, type])` | 按名称获取条目 | 可限定条目类型 |
| `performance.getEntriesByType(type)` | 按类型获取条目 | 如 `mark`、`measure`、`resource` |
| `performance.eventLoopUtilization([utilization1[, utilization2]])` | 计算事件循环利用率 | 返回 `idle`、`active`、`utilization`；传入两次采样可得到区间差值 |
| `performance.timerify(fn[, options])` | 包装函数以测量执行耗时 | 返回新函数，支持同步和异步函数 |
| `performance.setResourceTimingBufferSize(maxSize)` | 设置资源计时缓冲区大小 | 参数为最大条目数 |
| `performance.clearResourceTimings([name])` | 清除资源计时条目 | 可按名称清除 |
| `performance.markResourceTiming(...)` | 添加自定义资源计时 | 用于补充资源加载信息；参数较多，按官方签名传递 |

### 观察与直方图

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `new PerformanceObserver(callback)` | 创建性能观察者 | 回调接收条目列表和观察者 |
| `observer.observe(options)` | 开始观察 | 可设置 `entryTypes`，或 `type` 与 `buffered` |
| `observer.disconnect()` | 停止观察 | 不再接收性能条目 |
| `monitorEventLoopDelay([options])` | 监控事件循环延迟 | 返回 `IntervalHistogram`，可配置采样间隔和精度 |
| `histogram.enable()` / `histogram.disable()` | 启用或停用延迟采集 | 返回布尔状态 |
| `histogram.reset()` | 重置直方图数据 | 清除当前采样 |
| `histogram.percentile(percentile)` | 获取指定百分位延迟 | 返回纳秒值 |
| `createHistogram([options])` | 创建可记录自定义值的直方图 | 返回带 `record()`、`percentile()` 等方法的对象 |

### 使用示例

```js
import { performance } from 'node:perf_hooks';

performance.mark('task-start');
await new Promise((resolve) => setTimeout(resolve, 10));
performance.mark('task-end');
performance.measure('异步任务耗时', 'task-start', 'task-end');

const [entry] = performance.getEntriesByName('异步任务耗时', 'measure');
console.log(`${entry.name}：${entry.duration.toFixed(2)} ms`); // 输出约 10 ms 的测量结果
```

## 参考

- [Node.js 官方文档：Performance measurement APIs](https://nodejs.org/api/perf_hooks.html)
