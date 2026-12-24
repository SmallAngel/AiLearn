# node:util

## 引入

::: code-group

```js [ESM]
import { format, inspect, promisify, types } from 'node:util';

console.log(format('用户 %s，编号 %d', '小林', 7));
console.log(types.isNativeError(new Error('出错了'))); // 输出：true
```

```js [CommonJS]
const { format, inspect, promisify, types } = require('node:util');

console.log(format('用户 %s，编号 %d', '小林', 7));
console.log(types.isNativeError(new Error('出错了'))); // 输出：true
```

:::

## 功能描述

`node:util` 汇集格式化、对象检查、回调与 Promise 互转、命令行参数解析、弃用警告和底层类型判断等工具。它面向 Node.js 内部实现与业务代码的共同需求，不是单一职责的工具类。

- `format()`、`inspect()` 主要服务于日志与调试，不应作为稳定的数据序列化协议。
- `promisify()` 把符合 Node.js 错误优先约定的回调 API 转为 Promise API；`callbackify()` 做反向转换。
- `types` 提供较可靠的底层类型检查，适合处理跨 realm 或普通 `typeof` 无法区分的值。
- `parseArgs()`、`parseEnv()`、`styleText()` 等能力的稳定状态和可用版本不同，使用前应核对目标运行时。
- `util.isArray()`、`util.isBoolean()` 等早期类型函数已不推荐，优先使用 `Array.isArray()`、`typeof` 或 `util.types`。

## 属性

| 属性 / 导出 | 类型 | 说明 |
|-------------|------|------|
| `util.inspect.custom` | `symbol` | 对象可实现该符号方法，自定义 `inspect()` 和 `console.log()` 的显示结果 |
| `util.inspect.defaultOptions` | `Object` | `inspect()` 的默认选项，可修改 `depth`、`colors`、`breakLength` 等全局默认值 |
| `util.promisify.custom` | `symbol` | 函数通过该符号提供自定义 Promise 化实现 |
| `util.types` | `Object` | 底层类型判断函数集合 |
| `util.TextEncoder` / `util.TextDecoder` | `Class` | 文本与 UTF 字节转换类；现代 Node.js 也提供相应全局类 |
| `util.MIMEType` / `util.MIMEParams` | `Class` | MIME 类型与参数解析工具 |
| `debuglog().enabled` | `boolean` | 对应调试 section 是否由 `NODE_DEBUG` 启用 |

`inspect.defaultOptions` 会影响之后的检查行为。库代码不应随意修改它，以免改变宿主应用的日志输出。

## 方法

### 格式化与对象检查

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `util.format(format[, ...args])` | 按占位符和附加参数生成字符串 | 支持 `%s`、`%d`、`%i`、`%f`、`%j`、`%o`、`%O`、`%%` 等 |
| `util.formatWithOptions(inspectOptions, format[, ...args])` | 使用指定检查选项格式化 | 返回字符串，可控制颜色、深度等 |
| `util.inspect(object[, options])` | 返回适合调试的对象字符串表示 | 常用选项有 `depth`、`showHidden`、`colors`、`sorted`、`compact` |
| `util.stripVTControlCharacters(str)` | 去除 ANSI 等终端控制字符 | 返回清理后的字符串 |
| `util.styleText(format, text[, options])` | 给终端文本添加颜色或样式 | 版本与 TTY 行为以目标运行时文档为准 |
| `util.toUSVString(string)` | 替换字符串中的孤立代理项 | 返回符合 USVString 语义的字符串 |

`inspect()` 默认不会无限展开深层对象。调试时可设置 `depth: null`，但大型或循环对象仍可能产生很长的输出，应控制日志体积。

### 回调、Promise 与函数工具

| 方法 | 功能 | 必要注意事项 |
|------|------|--------------|
| `util.promisify(original)` | 把 `(err, value) => void` 风格的末尾回调函数转为 Promise 函数 | 原始函数必须遵守错误优先约定；多结果或特殊 `this` 需额外处理 |
| `util.callbackify(original)` | 把返回 Promise 的函数转为错误优先回调函数 | 回调在异步任务中执行，不能用它把异步操作变成同步操作 |
| `util.deprecate(fn, msg[, code[, options]])` | 返回调用时发出弃用警告的包装函数 | `code` 便于调用方过滤和定位警告 |
| `util.debuglog(section[, callback])` | 创建受 `NODE_DEBUG` 控制的调试函数 | `section` 通常按大写环境变量项匹配 |
| `util.debug(section)` | `debuglog()` 的别名形式 | 新代码直接使用语义更明确的 `debuglog()` |
| `util.inherits(constructor, superConstructor)` | 建立传统构造函数原型继承 | 新代码优先 `class ... extends ...` |

调用被 `promisify()` 或 `callbackify()` 包装的方法时，如果需要特定接收者，应使用 `wrapped.call(receiver, ...)` 或先绑定 `this`，不要假设解构后仍保留原对象上下文。

### 参数、环境与系统信息

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `util.parseArgs([config])` | 解析命令行参数 | 返回 `{ values, positionals, tokens? }`；可配置 `options`、`args`、`strict`、`allowPositionals` |
| `util.parseEnv(content)` | 解析 `.env` 格式内容 | 返回键值对象，不负责自行读取文件；版本敏感 |
| `util.getSystemErrorName(err)` | 把数值系统错误码转为名称 | 返回如 `ENOENT` 的名称，具体映射与平台有关 |
| `util.getSystemErrorMap()` | 获取系统错误码映射 | 返回错误码到名称、消息信息的 `Map` |
| `util.transferableAbortSignal(signal)` | 创建可传递给工作线程的 AbortSignal | 可转移信号不能按普通对象方式克隆 |
| `util.transferableAbortController()` | 创建可转移的 AbortController | 主要用于 `worker_threads` 的传输列表 |

`parseArgs()` 只负责解析，不自动完成业务校验。文件路径、数值范围和互斥选项仍需应用层检查。

### `util.types` 常用判断

| 方法 | 判断目标 | 返回值 |
|------|----------|--------|
| `types.isNativeError(value)` | 原生错误对象 | 布尔值 |
| `types.isPromise(value)` | Promise 对象 | 布尔值 |
| `types.isDate(value)` | Date 对象 | 布尔值 |
| `types.isRegExp(value)` | RegExp 对象 | 布尔值 |
| `types.isMap(value)` / `types.isSet(value)` | Map / Set 对象 | 布尔值 |
| `types.isWeakMap(value)` / `types.isWeakSet(value)` | WeakMap / WeakSet 对象 | 布尔值 |
| `types.isArrayBuffer(value)` | ArrayBuffer 对象 | 布尔值 |
| `types.isSharedArrayBuffer(value)` | SharedArrayBuffer 对象 | 布尔值 |
| `types.isTypedArray(value)` | 任意 TypedArray 对象 | 布尔值 |
| `types.isDataView(value)` | DataView 对象 | 布尔值 |
| `types.isAsyncFunction(value)` | 异步函数 | 布尔值 |
| `types.isGeneratorFunction(value)` | 生成器函数 | 布尔值 |
| `types.isModuleNamespaceObject(value)` | ES 模块命名空间对象 | 布尔值 |
| `types.isProxy(value)` | Proxy 对象 | 布尔值 |

### 示例：Promise 化与参数解析

```js
import { parseArgs, promisify } from 'node:util';

function loadSettings(callback) {
  queueMicrotask(() => callback(null, { enabled: true }));
}
const loadSettingsAsync = promisify(loadSettings);

const settings = await loadSettingsAsync();
console.log(settings.enabled); // 输出：true

const { values, positionals } = parseArgs({
  args: ['--verbose', 'build'],
  options: {
    verbose: { type: 'boolean', short: 'v' },
  },
  allowPositionals: true,
});

console.log(values.verbose); // 输出：true
console.log(positionals[0]); // 输出：build
```

## 参考

- Node.js Util 官方文档：<https://nodejs.org/api/util.html>
- `util.promisify()`：<https://nodejs.org/api/util.html#utilpromisifyoriginal>
- `util.inspect()`：<https://nodejs.org/api/util.html#utilinspectobject-options>
- `util.parseArgs()`：<https://nodejs.org/api/util.html#utilparseargsconfig>
- `util.types`：<https://nodejs.org/api/util.html#utiltypes>
