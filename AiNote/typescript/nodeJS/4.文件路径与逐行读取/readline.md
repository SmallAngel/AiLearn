# node:readline（逐行读取）

## 引入

::: code-group

```js [ESM]
import * as readline from 'node:readline';
```

```js [CommonJS]
const readline = require('node:readline');
```

:::

## 功能描述

`node:readline` 把文件流、网络流或 `process.stdin` 等可读流按行拆分为字符串，也能配合可写流实现终端提示、命令补全和光标控制。`\n`、`\r`、`\r\n` 都可触发行输入；读取混合来源的文本时常用 `crlfDelay: Infinity`，避免把 `\r\n` 拆开处理。

它主要有两类用法：

- **逐行处理流**：监听 `'line'` 事件，或用 `for await...of` 异步迭代 `Interface`。
- **交互式提问**：用 `rl.question(query, callback)` 获取一行回答。Promise 风格见 [node:readline/promises](./readline-promises.md)。

创建 `Interface` 后就会开始消费输入流。不要先执行一段耗时异步操作再开始监听或迭代，否则可能遗漏已经到达的行。接口关闭前，终端输入场景中的进程通常会一直等待数据，因此结束时应调用 `rl.close()`。

## 属性

模块没有独立的常用常量，主要状态位于 `createInterface()` 返回的 `Interface` 实例上：

| 实例属性 | 类型与说明 |
|----------|------------|
| `rl.line` | 当前正在处理的输入字符串；触发 `'line'` 后会重置为空字符串，非 TTY 逐行读取通常无需使用 |
| `rl.cursor` | 光标相对 `rl.line` 的索引，类型为 `number \| undefined`，主要用于 TTY 编辑 |

## 方法

### 创建与使用 Interface

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `readline.createInterface(options)` | 创建 `Interface`；`options.input` 是必需的可读流，`output` 是可选可写流，还可配置 `terminal`、`prompt`、`completer`、`crlfDelay`、`historySize` |
| `rl.question(query[, options], callback)` | 输出问题并等待一行输入，回调接收回答字符串；`options.signal` 可用 `AbortSignal` 取消等待 |
| `rl.close()` | 关闭接口并释放对输入、输出流的控制，触发 `'close'` 事件；不会直接销毁底层流 |
| `rl.pause()` / `rl.resume()` | 暂停、恢复输入流；已缓冲的部分事件仍可能继续触发 |
| `rl.setPrompt(prompt)` | 设置之后 `rl.prompt()` 要显示的提示字符串 |
| `rl.getPrompt()` | 返回当前提示字符串 |
| `rl.prompt([preserveCursor])` | 把当前提示写入 `output` 并恢复输入；`preserveCursor: true` 时不把光标位置重置到 `0` |
| `rl.write(data[, key])` | 模拟用户输入数据或按键；传入 `key` 时忽略 `data`，按键模拟只在 `output` 为 TTY 时支持 |
| `rl.getCursorPos()` | 返回 `{ rows, cols }`，表示考虑提示符和换行后的实际光标位置 |
| `rl[Symbol.asyncIterator]()` | 返回逐行字符串的异步迭代器，通常直接写 `for await (const line of rl)` |

不要在同一个 `Interface` 上并发发起多个 `question()`；需要连续提问时，应在上一个回调中或 Promise 回答完成后再次提问。异步迭代在 `break`、`throw` 或 `return` 结束循环时会调用 `rl.close()`。

### Interface 常用事件

| 事件 | 触发时机与监听器参数 |
|------|----------------------|
| `'line'` | 收到完整一行时触发，监听器接收不含行尾的字符串；输入结束时最后一行没有换行符也会触发 |
| `'close'` | 调用 `close()`、输入流结束或收到相应的结束输入时触发，接口随后不可继续使用 |
| `'error'` | 关联的输入流发生错误时触发，监听器接收 `Error` |
| `'pause'` / `'resume'` | 输入流暂停、恢复时触发 |
| `'history'` | 输入历史变化时触发，监听器接收历史数组，仅与启用了历史功能的交互场景相关 |
| `'SIGINT'` | TTY 收到 Ctrl+C 时触发；没有监听器时通常转为暂停并关闭流程 |
| `'SIGTSTP'` / `'SIGCONT'` | 分别对应终端挂起、恢复；Windows 不支持这两个事件 |

异步迭代不会把输入流错误转发给循环，且性能不及传统的 `'line'` 事件。需要明确处理读取错误或追求高吞吐时，应监听输入流及接口的相关事件，而不是只依赖 `for await...of`。

### 终端输出辅助方法

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `readline.clearLine(stream, dir[, callback])` | 清除 TTY 当前行；`dir` 为 `-1`（光标左侧）、`1`（右侧）或 `0`（整行） |
| `readline.clearScreenDown(stream[, callback])` | 清除光标位置到屏幕下方的内容 |
| `readline.cursorTo(stream, x[, y][, callback])` | 把光标移动到绝对列 `x`，可同时给出行 `y` |
| `readline.moveCursor(stream, dx, dy[, callback])` | 按相对偏移 `dx`、`dy` 移动光标 |
| `readline.emitKeypressEvents(stream[, interface])` | 让可读流发出 `'keypress'` 事件；传入 `interface` 时复用其按键处理状态 |

前四个终端方法都返回 `boolean`，表示写入后是否还能继续向流写数据；可选 `callback` 在本次输出完成后调用。这些方法主要面向 TTY，不应对普通文件流使用。

## 示例：把内存可读流按行读出

以下代码可直接保存为 `.mjs` 文件运行，不需要额外准备输入文件：

```js
import * as readline from 'node:readline';
import { Readable } from 'node:stream';

const input = Readable.from([
  Buffer.from('第一行\n第二行\n最后一行', 'utf8'),
]);
const rl = readline.createInterface({
  input,
  crlfDelay: Infinity, // 将 \r\n 作为一次换行处理
});

try {
  for await (const line of rl) {
    console.log(`读取：${line}`);
  }
} finally {
  rl.close(); // 提前跳出循环或发生异常时也关闭接口
}

// 依次输出：读取：第一行、读取：第二行、读取：最后一行
```

读取真实文件时，把 `input` 换成 `fs.createReadStream(filePath)` 即可；大文件应按行消费，不要先一次性拼接成完整字符串。

## 参考

- Node.js Readline API：<https://nodejs.org/api/readline.html>
- `InterfaceConstructor`：<https://nodejs.org/api/readline.html#class-interfaceconstructor>
- `readline.createInterface()`：<https://nodejs.org/api/readline.html#readlinecreateinterfaceoptions>
- `rl.question()`：<https://nodejs.org/api/readline.html#rlquestionquery-options-callback>
- 异步迭代：<https://nodejs.org/api/readline.html#rlsymbolasynciterator>
