# node:async_hooks

## 引入

::: code-group

```js [ESM]
import { AsyncLocalStorage, executionAsyncId } from 'node:async_hooks';

const storage = new AsyncLocalStorage();
console.log(executionAsyncId(), storage.getStore()); // 输出当前异步 ID 与上下文值
```

```js [CommonJS]
const { AsyncLocalStorage, executionAsyncId } = require('node:async_hooks');

const storage = new AsyncLocalStorage();
console.log(executionAsyncId(), storage.getStore()); // 输出当前异步 ID 与上下文值
```

:::

## 功能描述

`node:async_hooks` 用于跟踪 Promise、定时器、I/O 等异步资源的生命周期，并提供异步 ID、资源关联、作用域绑定和异步上下文存储能力。

该模块整体仍标记为实验能力。业务代码需要传递请求 ID、用户信息等异步上下文时，通常优先使用 `AsyncLocalStorage`，而不是直接监听底层异步资源钩子。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `AsyncHook` | `Class` | `createHook()` 返回的钩子对象类型，用于启用和停用生命周期监听 |
| `AsyncResource` | `Class` | 自定义异步资源基类，可手动绑定异步执行上下文 |
| `AsyncLocalStorage` | `Class` | 在异步调用链中保存和读取上下文存储 |
| `asyncResource.asyncId` | `number` | 当前自定义异步资源的异步 ID |
| `asyncResource.triggerAsyncId` | `number` | 触发当前资源的异步 ID |

## 方法

### 异步 ID 与生命周期钩子

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `createHook(callbacks)` | 创建异步生命周期钩子 | `callbacks` 可包含 `init`、`before`、`after`、`destroy`、`promiseResolve` |
| `asyncHook.enable()` | 启用钩子 | 返回当前 `AsyncHook`；创建后默认未启用 |
| `asyncHook.disable()` | 停用钩子 | 返回当前 `AsyncHook`，停用后不再接收回调 |
| `executionAsyncId()` | 获取当前执行上下文的异步 ID | 返回数值 |
| `triggerAsyncId()` | 获取触发当前上下文的异步 ID | 返回数值 |
| `executionAsyncResource()` | 获取当前执行上下文的资源对象 | 返回当前异步资源 |

### `AsyncResource` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `new AsyncResource(type[, options])` | 创建自定义异步资源 | `type` 标识资源类型；`options` 可指定 `triggerAsyncId` 等 |
| `resource.runInAsyncScope(fn[, thisArg[, ...args]])` | 在资源上下文中执行函数 | 返回函数结果，并触发生命周期回调 |
| `resource.emitDestroy()` | 发出资源销毁通知 | 返回当前资源，需要由资源所有者明确调用 |
| `AsyncResource.bind(fn[, type[, thisArg]])` | 把函数绑定到当前异步上下文 | 返回绑定后的函数 |

### `AsyncLocalStorage` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `storage.run(store, callback[, ...args])` | 在指定上下文中执行函数 | 异步调用链内可用 `getStore()` 读取，返回回调结果 |
| `storage.getStore()` | 获取当前上下文值 | 不在对应作用域时返回 `undefined` |
| `storage.enterWith(store)` | 为当前同步执行及后续异步操作设置上下文 | 需谨慎控制作用域，通常优先 `run()` |
| `storage.exit(callback[, ...args])` | 在退出当前上下文后执行函数 | 返回回调结果 |
| `storage.disable()` | 禁用并释放该存储实例 | 后续 `getStore()` 返回 `undefined`，通常不可重新启用 |
| `AsyncLocalStorage.bind(fn)` | 把函数绑定到当前异步上下文 | 返回绑定函数 |
| `AsyncLocalStorage.snapshot()` | 捕获当前上下文并返回运行函数 | 版本敏感，使用前核对当前 Node.js 文档 |

### 使用示例

```js
import { AsyncLocalStorage } from 'node:async_hooks';

const requestContext = new AsyncLocalStorage();

async function handleRequest(requestId) {
  await requestContext.run({ requestId }, async () => {
    await Promise.resolve();
    console.log(requestContext.getStore()); // 输出：{ requestId: 'req-001' }
  });
}

await handleRequest('req-001');
console.log(requestContext.getStore()); // 输出：undefined，已离开上下文
```

## 参考

- [Node.js 官方文档：Async hooks](https://nodejs.org/api/async_hooks.html)
- [Node.js 官方文档：Asynchronous context tracking](https://nodejs.org/api/async_context.html)
