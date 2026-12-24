# node:readline/promises（Promise 逐行交互）

## 引入

::: code-group

```js [ESM]
import * as readline from 'node:readline/promises';
```

```js [CommonJS]
const readline = require('node:readline/promises');
```

:::

## 功能描述

`node:readline/promises` 提供 Promise 风格的逐行交互接口，核心是把 `rl.question()` 的回答包装为 Promise，便于顺序提问、超时取消和统一异常处理。它于 Node.js 17.0.0 起提供，并在 22.17.0、24.0.0 标记为稳定；面向旧运行时前应核对该版本文档。

`readlinePromises.Interface` 继承 [node:readline](./readline.md) 的 `InterfaceConstructor`，所以逐行事件、异步迭代、暂停恢复和关闭方式仍然可用。主要差异是：

- `question()` 不接收完成回调，而是兑现用户输入的字符串。
- `Readline` 低层终端类把清屏、移动光标等操作放入待执行队列，`commit()` 返回 Promise。
- 普通大文件逐行处理不需要 Promise 子模块；直接使用 `node:readline` 的 `'line'` 事件或异步迭代即可。

## 属性

模块没有独立的常用常量，重要导出和继承状态如下：

| 属性或导出 | 说明 |
|------------|------|
| `Interface` | 由 `createInterface()` 创建的 Promise 交互接口，新增 Promise 版 `question()` |
| `Readline` | 面向 TTY 可写流的低层终端控制类，用于排队并提交光标操作 |
| `rl.line` | 继承自基础接口的当前输入字符串，主要用于 TTY 编辑 |
| `rl.cursor` | 继承自基础接口的光标索引，类型为 `number \| undefined` |

## 方法

### Promise Interface

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `readline.createInterface(options)` | 创建 Promise `Interface`；`input` 是必需可读流，`output` 是可选可写流，其余常用选项与 `node:readline` 一致 |
| `rl.question(query[, options])` | 输出 `query` 并等待回答，返回 `Promise<string>`；`options.signal` 可用 `AbortSignal` 取消，取消或关闭后提问会拒绝 |
| `rl.close()` | 关闭接口并触发 `'close'`；应在 `finally` 中调用，避免进程继续等待输入 |
| `rl.pause()` / `rl.resume()` | 暂停、恢复输入流 |
| `rl.setPrompt(prompt)` / `rl.getPrompt()` | 设置、读取提示字符串 |
| `rl.prompt([preserveCursor])` | 输出提示并恢复输入，可选择保留光标位置 |
| `rl.write(data[, key])` | 模拟输入数据或 TTY 按键 |
| `rl.getCursorPos()` | 返回 `{ rows, cols }` |
| `rl[Symbol.asyncIterator]()` | 返回逐行字符串的异步迭代器，可直接用于 `for await...of` |

即使使用 Promise，也不要在同一个 `Interface` 上同时等待多个 `question()`。顺序提问应逐个 `await`，并只保留一个等待中的问题。

### `readlinePromises.Readline` 低层终端控制

通过 `new readline.Readline(stream[, options])` 创建，`stream` 必须是 TTY 可写流。`options.autoCommit: true` 会让操作自动提交；否则操作只进入队列，必须等待 `commit()`。

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `rl.clearLine(dir)` | 排队清除当前行；`dir` 为 `-1`、`1` 或 `0`，返回 `this` |
| `rl.clearScreenDown()` | 排队清除光标到屏幕下方的内容，返回 `this` |
| `rl.cursorTo(x[, y])` | 排队移动光标到绝对位置，返回 `this` |
| `rl.moveCursor(dx, dy)` | 排队按相对偏移移动光标，返回 `this` |
| `rl.commit()` | 执行并清空待执行操作，返回 `Promise<void>`；`autoCommit: true` 时通常无需手动调用 |
| `rl.rollback()` | 丢弃尚未提交的操作并清空队列，返回 `this`，不向终端输出 |

这些低层方法不负责逐行提问。只需要命令行问答时使用 `createInterface()` 和 `question()`，不需要手动创建 `Readline`。

## 示例：顺序提问并确保关闭

以下代码可直接保存为 `.mjs` 文件运行，会在终端依次询问姓名和语言：

```js
import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const rl = readline.createInterface({ input, output });

try {
  const name = await rl.question('请输入姓名：');
  const language = await rl.question('常用编程语言：');
  console.log(`${name}，你常用的语言是 ${language}。`);
} catch (error) {
  console.error('读取回答失败：', error);
} finally {
  rl.close(); // 成功、取消或发生异常时都释放接口
}
```

需要限制等待时间时，可给 `question()` 传入 `AbortController` 的 `signal`，并在定时器中调用 `abort()`；取消表现为 Promise 拒绝，应由 `catch` 处理。

## 参考

- Node.js Readline Promise API：<https://nodejs.org/api/readline.html#promises-api>
- `readlinePromises.Interface`：<https://nodejs.org/api/readline.html#class-readlinepromisesinterface>
- Promise 版 `rl.question()`：<https://nodejs.org/api/readline.html#rlquestionquery-options>
- `readlinePromises.Readline`：<https://nodejs.org/api/readline.html#class-readlinepromisesreadline>
