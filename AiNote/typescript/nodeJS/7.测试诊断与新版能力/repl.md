# node:repl

## 引入

::: code-group

```js [ESM]
import repl from 'node:repl';

const server = repl.start({ prompt: '> ' });
server.close(); // 创建后立即关闭，仅演示编程式 API
```

```js [CommonJS]
const repl = require('node:repl');

const server = repl.start({ prompt: '> ' });
server.close(); // 创建后立即关闭，仅演示编程式 API
```

:::

## 功能描述

`node:repl` 提供读取、求值、打印循环（Read-Eval-Print Loop），既可启动交互式 JavaScript 控制台，也可嵌入应用实现自定义命令和求值逻辑。

直接执行 `node` 且不传入口文件时会进入默认 REPL；通过 `repl.start()` 可以控制提示符、输入输出流、求值函数、历史记录和输出格式。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `repl.REPLServer` | `Class` | 交互式 REPL 服务类型，继承自 `readline.Interface` |
| `repl.REPL_MODE_SLOPPY` | `symbol` | 使用非严格模式求值 |
| `repl.REPL_MODE_STRICT` | `symbol` | 使用严格模式求值 |
| `repl.Recoverable` | `Class` | 自定义求值函数可用它表示输入尚不完整，需要继续读取 |
| `repl.writer` | `Function` | 默认输出格式化函数，可自定义或替换 |
| `replServer.context` | `Object` | REPL 全局求值上下文，可添加应用对象和函数 |

## 方法

### 模块方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `repl.start([options])` | 创建并启动 REPL 服务 | 返回 `REPLServer`；也可直接传提示符字符串 |
| `repl.start({ prompt, input, output, eval, writer, replMode, ... })` | 按配置启动 REPL | 可配置终端模式、颜色、历史文件、预览、补全和退出行为 |

### `REPLServer` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `server.defineCommand(keyword, cmd)` | 注册点命令 | `cmd` 可包含 `help` 和 `action()`；命令名以 `.` 开头使用 |
| `server.displayPrompt([preserveCursor])` | 显示提示符 | `preserveCursor` 控制是否保留光标位置 |
| `server.clearBufferedCommand()` | 清除当前缓存的多行命令 | 用于自定义求值或命令处理 |
| `server.setupHistory(historyPath, callback)` | 启用历史记录持久化 | 回调接收可能的错误 |
| `server.close()` | 关闭 REPL | 释放输入输出并触发 `exit` 事件 |
| `server.write(data)` | 向 REPL 写入输入数据 | 可模拟用户输入 |

### 使用示例

```js
import repl from 'node:repl';

const server = repl.start({ prompt: 'demo> ' });
server.context.appName = 'Node.js 内置模块示例'; // 在 REPL 中可直接访问 appName

server.defineCommand('hello', {
  help: '输出欢迎信息',
  action() {
    console.log('你好，REPL'); // 用户输入 .hello 时执行
    this.displayPrompt();
  },
});

server.on('exit', () => {
  console.log('REPL 已退出');
});
```

## 参考

- [Node.js 官方文档：REPL](https://nodejs.org/api/repl.html)
