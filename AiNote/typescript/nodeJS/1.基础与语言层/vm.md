# node:vm

## 引入

::: code-group

```js [ESM]
import { createContext, runInContext } from 'node:vm';

const context = createContext({ value: 2 });
const result = runInContext('value * 3', context);
console.log(result); // 输出：6
```

```js [CommonJS]
const { createContext, runInContext } = require('node:vm');

const context = createContext({ value: 2 });
const result = runInContext('value * 3', context);
console.log(result); // 输出：6
```

:::

## 功能描述

`node:vm` 用于编译 JavaScript，并在当前 V8 全局环境或独立的 V8 上下文中执行。上下文对象中的属性会作为脚本全局变量，脚本对全局变量的修改也会反映到该对象。

- 脚本不能读取调用方函数的局部变量；不同上下文的默认全局对象也不同。
- `Script` 适合把代码编译一次，再在多个上下文中重复执行。
- 新上下文默认没有宿主模块作用域中的 `require`、`module` 等变量；向上下文注入宿主对象会同时扩大脚本能力。
- `timeout` 可中断长时间运行的同步脚本，但不能自动限制之后启动的异步任务、内存或外部资源。
- `vm.SourceTextModule`、`vm.SyntheticModule` 等 VM 模块能力仍具有实验与启动选项要求，不能与普通 `Script` 混为一谈。

> **安全警告：`node:vm` 不是安全机制，不要用它执行不可信代码。** 独立上下文、`timeout` 和禁用代码生成都不能构成完整安全沙箱。

## 属性

| 属性 / 导出 | 类型 | 说明 |
|-------------|------|------|
| `vm.Script` | `Class` | 已编译 JavaScript 脚本，可在指定上下文中重复运行 |
| `vm.Module` | `Class` | VM 环境中的 ES 模块抽象，需要相应的实验模块支持 |
| `vm.SourceTextModule` | `Class` | 从源码创建 VM ES 模块，通常需要 `--experimental-vm-modules` |
| `vm.SyntheticModule` | `Class` | 用宿主提供的导出构造 VM 模块，属于实验能力 |
| `vm.constants` | `Object` | 动态导入、上下文化等进阶选项常量，具体成员随版本变化 |
| `script.cachedDataRejected` | `boolean` | 构造时提供的 V8 缓存数据是否被拒绝 |
| `script.sourceMapURL` | `string \| undefined` | 脚本源码中 Magic comment 指定的 Source Map URL |
| `module.status` | `string` | VM 模块当前状态，如未链接、已链接、已求值或出错 |
| `module.identifier` | `string` | VM 模块标识符 |
| `module.namespace` | `Object` | 已求值 VM 模块的命名空间对象，状态不满足时访问会抛错 |
| `module.error` | `any` | VM 模块进入出错状态时保存的错误 |

`vm.Module` 相关属性属于实验模块 API；普通脚本执行只需关注 `Script` 及其实例状态。

## 方法

### 编译与执行普通脚本

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `new vm.Script(code[, options])` | 编译脚本但不立即执行 | 常用选项有 `filename`、`lineOffset`、`columnOffset`、`cachedData`、`produceCachedData` |
| `vm.createScript(code[, options])` | 创建 `Script` | 等价于 `new vm.Script()` |
| `script.runInContext(contextifiedObject[, options])` | 在指定上下文中执行已编译脚本 | 返回最后一条语句的值，支持 `timeout`、`displayErrors`、`breakOnSigint` |
| `script.runInNewContext([contextObject[, options]])` | 创建或复用新上下文并执行 | 返回脚本结果，而不是上下文对象 |
| `script.runInThisContext([options])` | 在当前 V8 全局上下文中执行 | 不能访问调用方局部变量 |
| `script.createCachedData()` | 创建可用于之后编译的 V8 缓存数据 | 返回 Buffer，缓存兼容性受 V8 版本和运行条件影响 |
| `vm.runInContext(code, contextifiedObject[, options])` | 编译并立即在指定上下文执行 | 一次性调用的便捷方法 |
| `vm.runInNewContext(code[, contextObject[, options]])` | 编译并在新上下文执行 | 返回最后一条语句的值 |
| `vm.runInThisContext(code[, options])` | 编译并在当前全局上下文执行 | 不等于在当前函数作用域中调用 `eval()` |

重复执行相同代码时，显式复用 `Script` 比每次调用便捷方法重复编译更清晰。`timeout` 必须是正整数毫秒值，超时后抛出错误；启用它也会产生额外执行开销。

### 上下文与函数

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `vm.createContext([contextObject[, options]])` | 把普通对象转换为 V8 上下文对象 | 返回上下文对象；可配置 `name`、`origin`、`codeGeneration`、`microtaskMode` |
| `vm.isContext(object)` | 判断对象是否已经上下文化 | 返回布尔值 |
| `vm.compileFunction(code[, params][, options])` | 把代码编译为带指定参数的函数 | 返回函数，可配置 `filename`、`parsingContext`、`contextExtensions` 等 |
| `vm.measureMemory([options])` | 测量当前 V8 各上下文的内存使用 | 返回 Promise；实验能力，测量模式与结果取决于运行时 |

`codeGeneration.strings: false` 可限制上下文中的字符串代码生成，`codeGeneration.wasm: false` 可限制 WebAssembly 代码生成。这些是能力控制选项，仍不能把 VM 变成安全边界。

### VM ES 模块方法

| 方法 | 功能 | 必要注意事项 |
|------|------|--------------|
| `new vm.SourceTextModule(code[, options])` | 编译 VM ES 模块源码 | 实验能力，通常需要启动选项 |
| `new vm.SyntheticModule(exportNames, evaluateCallback[, options])` | 创建由宿主控制导出的模块 | 实验能力，导出名称和求值回调需匹配 |
| `module.link(linker)` | 解析并链接模块依赖 | `linker` 根据说明符返回其他 VM 模块 |
| `module.evaluate([options])` | 对已经链接的模块求值 | 返回 Promise；异步依赖与超时行为应查目标版本文档 |
| `sourceTextModule.createCachedData()` | 创建模块编译缓存 | 缓存是否兼容仍需运行时判断 |

### 示例：编译一次，在同一上下文执行两次

```js
import { Script, createContext, isContext } from 'node:vm';

const context = createContext({ count: 0, step: 2 });
const script = new Script('count += step; count;', {
  filename: 'counter.vm.js', // 让错误堆栈包含可识别的文件名
});

console.log(isContext(context)); // 输出：true
console.log(script.runInContext(context, { timeout: 100 })); // 输出：2
console.log(script.runInContext(context, { timeout: 100 })); // 输出：4
console.log(context.count); // 输出：4，上下文状态被保留
```

这里只执行受控的固定脚本。即使添加了 `timeout`，也不能据此执行用户提交的任意 JavaScript。

## 参考

- Node.js VM 官方文档：<https://nodejs.org/api/vm.html>
- `vm.Script`：<https://nodejs.org/api/vm.html#class-vmscript>
- `vm.createContext()`：<https://nodejs.org/api/vm.html#vmcreatecontextcontextobject-options>
- VM 与异步任务、Promise 的交互：<https://nodejs.org/api/vm.html#timeout-interactions-with-asynchronous-tasks-and-promises>
