# node:module

## 引入

::: code-group

```js [ESM]
import { builtinModules, createRequire, isBuiltin } from 'node:module';

const require = createRequire(import.meta.url);
const path = require('node:path');

console.log(isBuiltin('node:fs')); // 输出：true
console.log(path.basename('/data/app.json')); // 输出：app.json
console.log(builtinModules.length); // 数量取决于当前 Node.js 版本
```

```js [CommonJS]
const { builtinModules, createRequire, isBuiltin } = require('node:module');

const localRequire = createRequire(__filename);
const path = localRequire('node:path');

console.log(isBuiltin('node:fs')); // 输出：true
console.log(path.basename('/data/app.json')); // 输出：app.json
console.log(builtinModules.length); // 数量取决于当前 Node.js 版本
```

:::

## 功能描述

`node:module` 暴露与 Node.js 模块系统有关的运行时能力，包括查询内置模块、在 ES 模块中创建 `require`、同步内置模块的 ESM 绑定，以及 Source Map、加载钩子和编译缓存等进阶功能。

- `createRequire()` 解决 ESM 作用域没有 CommonJS `require` 的问题，不代表所有文件都应改回 CommonJS。
- `builtinModules` 和 `isBuiltin()` 都反映**当前运行的 Node.js**，不能代替目标部署环境的版本检查。
- `Module` 类及带下划线的加载属性多属于底层或内部实现；业务代码不应依赖 `_load()`、`_resolveFilename()` 等内部接口。
- 加载钩子、编译缓存、TypeScript 类型剥离等 API 版本变化较快，应按目标版本文档选型。

CommonJS 文件中的 `module.exports` 属于该文件的模块包装对象，不是 `node:module` 模块上的同名属性。

## 属性

| 属性 / 导出 | 类型 | 说明 |
|-------------|------|------|
| `module.builtinModules` | `string[]` | 当前运行时内置模块名称列表 |
| `module.Module` | `Class` | CommonJS 模块系统的底层类，通常不需要直接实例化 |
| `module.SourceMap` | `Class` | 表示 Source Map 映射，可查询生成位置对应的原始位置 |
| `sourceMap.payload` | `Object` | Source Map 的原始映射数据 |
| `module.constants` | `Object` | 新版本提供编译缓存状态等常量，具体成员取决于运行时版本 |

Node.js 23.5.0 之前，`builtinModules` 不包含 `node:test` 等只能带 `node:` 前缀加载的模块。需要判断一个具体名称时，优先使用 `isBuiltin()`。

## 方法

### 内置模块与 `require`

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `module.isBuiltin(moduleName)` | 判断名称是否为内置模块 | 同时识别 `fs` 和 `node:fs` 等形式，返回布尔值 |
| `module.createRequire(filename)` | 基于指定文件位置创建 `require` | `filename` 必须是绝对路径、文件 URL 字符串或文件 URL 对象 |
| `module.syncBuiltinESMExports()` | 把内置 CommonJS 导出变化同步到已有 ESM 活绑定 | 不会增加或删除 ESM 导出名称，主要用于特殊兼容场景 |
| `module.findPackageJSON(specifier[, base])` | 查找模块说明符对应的 `package.json` | Node.js 23.2.0 / 22.14.0 起提供，返回路径或 `undefined` |

在 ESM 中，`createRequire(import.meta.url)` 创建的函数会以当前文件为解析起点。相对路径是否正确取决于当前模块位置，而不是进程工作目录。

### Source Map

| 方法 | 功能 | 必要注意事项 |
|------|------|--------------|
| `module.findSourceMap(path)` | 查找指定文件已注册的 Source Map | 找不到时返回 `undefined`，与 Source Map 支持是否启用有关 |
| `new module.SourceMap(payload[, { lineLengths }])` | 创建 Source Map 对象 | `payload` 是 Source Map 数据，不是普通源码字符串 |
| `sourceMap.findEntry(lineOffset, columnOffset)` | 查询生成代码位置对应的映射项 | 行、列偏移与 Source Map 格式约定一致 |
| `sourceMap.findOrigin(lineNumber, columnNumber)` | 查询原始位置信息 | 版本敏感，使用前核对目标 Node.js 文档 |

Source Map API 面向编译器、调试器和诊断工具。仅查看业务堆栈时，通常不需要手动创建 `SourceMap` 对象。

### 版本相关的进阶能力

| 方法 | 功能 | 版本与使用提示 |
|------|------|----------------|
| `module.register(specifier[, parentURL][, options])` | 注册 ESM 自定义加载钩子 | Node.js 20.6.0 / 18.19.0 起提供；最新文档已标记弃用，迁移时查看 `registerHooks()` |
| `module.registerHooks(options)` | 注册同步模块解析与加载钩子 | 较新的 API，不可直接假定旧版 Node.js 可用 |
| `module.enableCompileCache([options])` | 启用磁盘编译缓存 | Node.js 22.1.0 起提供，可减少重复编译开销 |
| `module.getCompileCacheDir()` | 获取当前编译缓存目录 | 未启用或不可用时返回 `undefined` |
| `module.flushCompileCache()` | 刷新当前进程使用的编译缓存 | 不等同于清理业务模块的所有运行时状态 |
| `module.stripTypeScriptTypes(code[, options])` | 去除 TypeScript 类型语法 | 版本敏感，不执行完整类型检查，也不替代 `tsc` |

编译缓存和加载钩子会影响模块加载行为，不应为了普通脚本引入不必要的全局配置。

### 示例：判断内置模块并创建 ESM 中的 `require`

```js
import { createRequire, isBuiltin } from 'node:module';

for (const name of ['fs', 'node:fs', 'node:test', 'express']) {
  console.log(name, isBuiltin(name));
}
// node:test 是否识别由当前 Node.js 是否提供该模块决定

const require = createRequire(import.meta.url);
const os = require('node:os');
console.log(os.platform()); // 输出当前操作系统平台标识
```

## 参考

- Node.js `node:module` 官方文档：<https://nodejs.org/api/module.html>
- `module.builtinModules`：<https://nodejs.org/api/module.html#modulebuiltinmodules>
- `module.createRequire()`：<https://nodejs.org/api/module.html#modulecreaterequirefilename>
- `module.isBuiltin()`：<https://nodejs.org/api/module.html#moduleisbuiltinmodulename>
- 模块自定义加载钩子：<https://nodejs.org/api/module.html#customization-hooks>
