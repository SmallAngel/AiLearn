# node:tty

## 引入

::: code-group

```js [ESM]
import tty from 'node:tty';

console.log(tty.isatty(process.stdout.fd)); // 标准输出连接终端时为 true
```

```js [CommonJS]
const tty = require('node:tty');

console.log(tty.isatty(process.stdout.fd)); // 标准输出连接终端时为 true
```

:::

## 功能描述

`node:tty` 提供终端设备相关能力，包括判断文件描述符是否连接 TTY、读取终端尺寸与颜色能力、移动光标、清屏以及切换输入流的原始模式。

`process.stdin`、`process.stdout` 和 `process.stderr` 只有在实际连接终端时才是对应的 TTY 流；输出重定向到文件或管道后，不能假设这些能力仍可用。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `tty.ReadStream` | `Class` | 表示 TTY 读取流，继承自 `net.Socket`，通常对应交互式终端中的 `process.stdin` |
| `tty.WriteStream` | `Class` | 表示 TTY 写入流，继承自 `net.Socket`，通常对应交互式终端中的 `process.stdout`、`process.stderr` |
| `readStream.isRaw` | `boolean` | 输入流是否处于原始模式；原始模式会逐字符上报输入，不默认进行行缓冲和终端处理 |
| `readStream.isTTY` | `boolean` | 标识读取流为 TTY，值为 `true` |
| `writeStream.isTTY` | `boolean` | 标识写入流为 TTY，值为 `true` |
| `writeStream.columns` | `number` | 终端当前列数；发生 `resize` 事件后可能变化 |
| `writeStream.rows` | `number` | 终端当前行数；发生 `resize` 事件后可能变化 |

## 方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `tty.isatty(fd)` | 判断文件描述符是否关联 TTY | `fd` 为文件描述符；返回布尔值 |
| `readStream.setRawMode(mode)` | 启用或关闭输入流原始模式 | `mode` 为布尔值；返回当前读取流，便于链式调用 |
| `writeStream.clearLine(dir[, callback])` | 清除当前行指定方向的内容 | `dir` 为 `-1`、`0`、`1`，分别表示左侧、整行、右侧；操作失败时回调收到错误 |
| `writeStream.clearScreenDown([callback])` | 清除光标下方到屏幕末尾的内容 | 可通过回调接收结果 |
| `writeStream.cursorTo(x[, y][, callback])` | 把光标移动到指定坐标 | `x`、`y` 从 `0` 开始；省略 `y` 时只移动列 |
| `writeStream.getColorDepth([env])` | 获取终端支持的颜色深度 | 返回 `1`、`4`、`8`、`24` 等值；`env` 可传入模拟环境变量 |
| `writeStream.getWindowSize()` | 获取终端窗口尺寸 | 返回 `[columns, rows]` |
| `writeStream.hasColors([count][, env])` | 判断终端是否支持指定数量的颜色 | `count` 默认为 `16`；返回布尔值 |
| `writeStream.moveCursor(dx, dy[, callback])` | 相对当前位置移动光标 | `dx`、`dy` 为列和行的偏移量，可为负数 |

### 使用示例

```js
import tty from 'node:tty';

if (process.stdout.isTTY) {
  const [columns, rows] = process.stdout.getWindowSize();
  console.log(`终端尺寸：${columns} 列 × ${rows} 行`);
  console.log(`支持 256 色：${process.stdout.hasColors(256)}`);
} else {
  console.log('标准输出不是交互式终端，已跳过终端控制'); // 重定向或管道场景
}

console.log(`标准输入是否为 TTY：${tty.isatty(process.stdin.fd)}`);
```

## 参考

- [Node.js 官方文档：TTY](https://nodejs.org/api/tty.html)
