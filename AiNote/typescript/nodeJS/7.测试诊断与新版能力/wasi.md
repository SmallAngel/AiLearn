# node:wasi

## 引入

::: code-group

```js [ESM]
import { WASI } from 'node:wasi';

const wasi = new WASI({ version: 'preview1' });
console.log(Object.keys(wasi.getImportObject())); // 输出：['wasi_snapshot_preview1']
```

```js [CommonJS]
const { WASI } = require('node:wasi');

const wasi = new WASI({ version: 'preview1' });
console.log(Object.keys(wasi.getImportObject())); // 输出：['wasi_snapshot_preview1']
```

:::

## 功能描述

`node:wasi` 提供 WebAssembly System Interface（WASI）系统调用接口，让 WebAssembly 实例在受控配置下使用参数、环境变量、标准输入输出和预开放目录等宿主能力。

该模块仍为实验能力。Node.js 20.0.0 起，构造 `WASI` 时必须显式传入 `version`，当前支持 `preview1` 和 `unstable`。

> Node.js 当前的威胁模型不把 WASI 当作安全沙箱。`preopens` 等能力配置不能视为不可绕过的文件系统安全边界，不要用它执行不可信 WebAssembly 代码。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `WASI` | `Class` | WASI 环境类，每个实例表示一套独立的参数、环境变量和标准流配置 |
| `wasi.wasiImport` | `Object` | 底层 WASI 导入函数集合，通常通过 `getImportObject()` 按指定版本包装后使用 |

## 方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `new WASI(options)` | 创建 WASI 环境 | `version` 必填；`args`、`env`、`preopens` 控制传给实例的能力，`stdin`、`stdout`、`stderr` 配置文件描述符 |
| `wasi.getImportObject()` | 获取 WebAssembly 实例化导入对象 | 返回可传给 `WebAssembly.instantiate()` 的对象；Node.js 19.8.0 起提供 |
| `wasi.start(instance)` | 启动 WASI Command | 调用实例导出的 `_start()`；实例必须导出名为 `memory` 的 WebAssembly Memory |
| `wasi.initialize(instance)` | 初始化 WASI Reactor | 调用可选的 `_initialize()`；实例不能同时包含 `_start()`，且必须导出 `memory` |
| `wasi.finalizeBindings(instance[, options])` | 完成部分 WASI 绑定初始化 | Node.js 24.4.0 起提供；旧版本不要使用 |

### 构造选项

| 选项 | 类型 | 说明 |
|------|------|------|
| `version` | `string` | 必填，使用 `preview1` 或 `unstable` |
| `args` | `string[]` | WebAssembly 应用看到的命令行参数，首项通常是虚拟程序路径 |
| `env` | `Object` | WebAssembly 应用看到的环境变量，默认 `{}` |
| `preopens` | `Object` | 虚拟目录到宿主真实目录的映射 |
| `returnOnExit` | `boolean` | WASI 调用退出时是否返回退出码而不终止 Node.js；Node.js 20.1.0 起默认 `true` |
| `stdin` / `stdout` / `stderr` | `number` | 标准流对应的文件描述符，默认分别为 `0`、`1`、`2` |

### 使用示例

以下代码要求同目录已有符合 WASI `preview1` 的 `demo.wasm`，并且该模块导出 `_start` 与 `memory`。

```js
import { readFile } from 'node:fs/promises';
import { WASI } from 'node:wasi';

const wasi = new WASI({
  version: 'preview1',
  args: [],
  env: {},
  returnOnExit: true,
});

const wasm = await WebAssembly.compile(
  await readFile(new URL('./demo.wasm', import.meta.url)),
);
const instance = await WebAssembly.instantiate(wasm, wasi.getImportObject());
const exitCode = wasi.start(instance); // 执行 WASM 的 _start 导出
console.log(`WASI 退出码：${exitCode}`);
```

## 参考

- [Node.js 官方文档：WebAssembly System Interface](https://nodejs.org/api/wasi.html)
- [WASI 官方文档](https://wasi.dev/)
