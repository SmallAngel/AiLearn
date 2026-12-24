# node:ffi

## 引入

`node:ffi` 从 Node.js 26.1.0 起提供，属于实验能力，只能使用 `node:` 前缀，并且要求当前 Node.js 构建启用了 FFI 支持。

::: code-group

```js [ESM]
import { suffix } from 'node:ffi';

console.log(suffix); // Windows 为 dll，macOS 为 dylib，多数 Unix 平台为 so
```

```js [CommonJS]
const { suffix } = require('node:ffi');

console.log(suffix); // Windows 为 dll，macOS 为 dylib，多数 Unix 平台为 so
```

:::

## 功能描述

`node:ffi` 提供外部函数接口（Foreign Function Interface），可从 JavaScript 加载动态库、解析原生符号、创建可调用函数包装器，并在 JavaScript 与原生内存之间转换数据。

这是不安全的底层 API：错误指针、错误函数签名或访问已释放内存都可能导致进程崩溃或内存损坏。启用 Node.js Permission Model 时，FFI 操作还需要 `--allow-ffi` 权限。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `ffi.suffix` | `string` | 当前平台动态库后缀：`dll`、`dylib` 或 `so` |
| `ffi.DynamicLibrary` | `Class` | 已加载动态库的句柄类型 |
| `library.path` | `string` | 加载动态库时使用的路径 |
| `library.functions` | `Object` | 已解析的 JavaScript 函数包装器集合 |
| `library.symbols` | `Object` | 已解析符号地址集合，地址以 `bigint` 表示 |

## 方法

### 动态库与符号

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `ffi.dlopen(path[, definitions])` | 加载动态库并按定义解析函数 | 返回包含 `lib` 与 `functions` 的句柄对象；`path` 为 `null` 时可解析当前进程符号，但 Windows 不支持 `null` |
| `ffi.dlclose(handle)` | 关闭动态库 | 等价于 `handle.close()`；关闭后函数包装器失效 |
| `ffi.dlsym(handle, symbol)` | 解析原生符号地址 | 返回 `bigint`，等价于 `handle.getSymbol(symbol)` |
| `new DynamicLibrary(path)` | 加载动态库但不立即解析函数 | 返回 `DynamicLibrary` 实例 |
| `library.getFunction(name, signature)` | 获取可调用函数包装器 | `signature` 定义 `arguments` 和 `return` 类型；同一符号不能使用冲突签名重复解析 |
| `library.getFunctions([definitions])` | 批量解析或读取函数包装器 | 省略定义时返回已解析函数集合 |
| `library.getSymbol(name)` | 获取指定符号地址 | 返回 `bigint` |
| `library.getSymbols()` | 获取已解析符号集合 | 返回符号地址对象 |
| `library.registerCallback([signature,] callback)` | 把 JavaScript 回调注册为原生回调 | 返回原生回调指针；必须正确管理生命周期 |
| `library.unregisterCallback(pointer)` | 注销回调 | 原生代码不得继续持有或调用失效指针 |
| `library.refCallback(pointer)` / `library.unrefCallback(pointer)` | 调整回调引用状态 | 用于控制回调是否保持有效，不能替代原生侧生命周期管理 |
| `library.close()` | 关闭库句柄 | 重复关闭为空操作；关闭前必须确保原生代码不再使用相关回调 |

### 原生数据转换

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `ffi.toString(pointer)` | 从原生指针读取字符串 | 返回 JavaScript 字符串；指针和终止符必须有效 |
| `ffi.toBuffer(pointer, length[, copy])` | 把原生内存转为 Buffer | `copy` 控制是否复制；引用原生内存时必须保证其生命周期 |
| `ffi.toArrayBuffer(pointer, length[, copy])` | 把原生内存转为 ArrayBuffer | 同样需要明确复制与生命周期策略 |
| `ffi.exportString(string, pointer, length[, encoding])` | 把 JavaScript 字符串写入原生内存 | 目标缓冲区必须可写且容量足够 |
| `ffi.exportBuffer(buffer, pointer, length)` | 把 Buffer 内容写入原生内存 | 长度不能超过源数据与目标容量 |
| `ffi.exportArrayBuffer(arrayBuffer, pointer, length)` | 导出 ArrayBuffer 内容 | 用于向原生调用传递内存数据 |
| `ffi.exportArrayBufferView(view, pointer, length)` | 导出 TypedArray 或 DataView 内容 | 注意字节长度与元素数量的区别 |
| `ffi.getRawPointer(source)` | 获取底层原生地址 | 返回指针值；不得用于绕过 JavaScript 内存安全 |
| `ffi.getCurrentEventLoop()` | 获取当前 Node.js 事件循环原生句柄 | 供高级原生集成使用 |

### 函数签名

函数签名通常使用 `arguments` 和 `return` 字段，类型名包括 `void`、整数、浮点数、`pointer` 等。声明必须与原生库的真实 ABI 完全一致。

```js
import { dlopen, suffix } from 'node:ffi';

// 需要同目录存在包含 add_i32 的 mylib 动态库，且只能在支持 FFI 的 Node.js 26.1+ 运行。
const { lib, functions } = dlopen(`./mylib.${suffix}`, {
  add_i32: {
    arguments: ['int32', 'int32'],
    return: 'int32',
  },
});

console.log(functions.add_i32(20, 22)); // 输出：42
lib.close(); // 不再调用任何原生函数后关闭动态库
```

## 参考

- [Node.js 官方文档：FFI](https://nodejs.org/api/ffi.html)
- [Node.js 官方文档：Permission Model](https://nodejs.org/api/permissions.html)
