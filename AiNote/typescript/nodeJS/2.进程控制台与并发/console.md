# console

## 引入

::: code-group

```js [ESM]
import console, { Console } from 'node:console';
```

```js [CommonJS]
const console = require('node:console');
const { Console } = require('node:console');
```

:::

全局 `console` 可直接使用。只有需要把日志写入自定义流，或明确使用模块导出时，才需要引入 `Console` 类。

## 功能描述

`node:console` 提供类似浏览器控制台的输出、格式化、分组、计数和简单计时能力。全局实例把普通输出写入 `process.stdout`，把警告和错误写入 `process.stderr`；`Console` 类可以绑定其他可写流。

控制台适合调试和简单日志，不等同于完整的生产日志系统。全局方法的同步或异步行为取决于平台及其底层流，不能一概假定。

## 属性

模块没有常用的独立配置常量，核心公开导出如下。

| 导出 / 属性 | 作用 | 注意事项 |
|-------------|------|----------|
| `Console` | 控制台类，可创建绑定自定义 `stdout`、`stderr` 的实例 | 构造选项包括 `ignoreErrors`、`colorMode`、`inspectOptions`、`groupIndentation` |
| 模块默认对象 | 提供 `log()`、`error()` 等与全局控制台一致的方法 | 可解构 `log` 等方法，但计时器标签等状态属于对应实例 |
| 全局 `console` | 已连接到进程标准流的控制台实例 | 无需导入；不是专门的应用日志管理器 |

`new Console({ stdout, stderr, ...options })` 要求 `stdout` 是可写流；省略 `stderr` 时，警告和错误也写入 `stdout`。`ignoreErrors` 默认是 `true`，若需要感知底层写入失败，应显式设为 `false` 并处理错误。

## 方法

### 输出与格式化

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `console.log([data][, ...args])` | 向标准输出写入一行；返回 `undefined` | 支持 `util.format()` 风格占位符，如 `%s`、`%d`、`%j`、`%o`、`%O`、`%c` |
| `console.info([data][, ...args])` | 输出信息 | 在 Node.js 中通常是 `log()` 的别名 |
| `console.debug(data[, ...args])` | 输出调试信息 | 在 Node.js 中通常是 `log()` 的别名，不会自动根据环境隐藏 |
| `console.warn([data][, ...args])` | 向标准错误输出警告 | 不会抛异常或改变退出码 |
| `console.error([data][, ...args])` | 向标准错误输出错误信息 | 传入 `Error` 常用于查看堆栈，但不会自动结束程序 |
| `console.assert(value[, ...message])` | `value` 为假时输出 `Assertion failed` | 只输出，不抛异常；不能替代 `node:assert` 做测试断言 |
| `console.dir(obj[, options])` | 使用 `util.inspect()` 格式化对象 | `options` 可设 `depth`、`colors`、`showHidden` 等 |
| `console.dirxml(...data)` | 输出数据的 XML 风格表示（浏览器语义） | Node.js 中主要作为 `log()` 的兼容形式，不生成真正的 DOM |
| `console.table(tabularData[, properties])` | 把数组或对象以表格显示 | `properties` 可限定列；大数据或深层对象仍需控制输出量 |
| `console.trace([message][, ...args])` | 输出消息及当前调用堆栈 | 只记录位置，不中断执行 |

### 分组、计数与计时

| 方法 | 作用、参数与返回值 | 必要注意事项 |
|------|--------------------|--------------|
| `console.group([...label])` | 新建输出分组并增加缩进 | 后续输出进入该组 |
| `console.groupCollapsed([...label])` | 新建默认折叠的分组 | Node.js 终端中通常与 `group()` 表现接近 |
| `console.groupEnd()` | 结束当前分组并减少缩进 | 调用次数应与分组层级匹配 |
| `console.count([label])` | 增加并输出指定标签的计数 | 默认标签为 `default`，标签计数按控制台实例维护 |
| `console.countReset([label])` | 重置指定标签的内部计数 | 重置后下一次 `count()` 从 1 开始；不会输出当前计数 |
| `console.time([label])` | 启动指定标签的计时器 | 同一实例中重复使用仍存在的标签会产生警告 |
| `console.timeLog([label][, ...data])` | 输出计时器当前经过时间及附加数据 | 不会结束计时器 |
| `console.timeEnd([label])` | 输出总耗时并结束计时器 | 标签不存在时会输出警告；不适合作为高精度基准测试工具 |
| `console.clear()` | 清空终端显示 | 仅在目标流为 TTY 时有实际效果 |

### 仅 Inspector 环境使用的方法

| 方法 | 作用 | 必要注意事项 |
|------|------|--------------|
| `console.profile([label])` | 启动 CPU 性能采样 | 在未打开 Inspector 的普通进程中通常不执行采样 |
| `console.profileEnd([label])` | 结束对应 CPU 性能采样 | 应与 `profile()` 配对 |
| `console.timeStamp([label])` | 向性能时间线添加标记 | 不会作为普通终端计时器使用 |

上述方法也适用于自定义 `Console` 实例，输出目标由该实例的流决定。

### 示例：格式化、分组、表格与计时

以下代码可保存为 `console-demo.mjs` 运行。

```js
import console from 'node:console';

const user = { id: 7, name: '小林', active: true };

console.log('用户：%s，ID：%d', user.name, user.id);
console.group('用户详情');
console.table([user]);
console.dir(user, { depth: null, colors: false });
console.groupEnd();

console.time('准备数据');
const rows = Array.from({ length: 1000 }, (_, index) => index + 1);
console.timeLog('准备数据', `已生成 ${rows.length} 行`);
console.timeEnd('准备数据'); // 输出该标签的总耗时

console.count('任务');
console.count('任务'); // 输出：任务: 2
console.countReset('任务');
```

## 参考

- Node.js Console 官方文档：<https://nodejs.org/api/console.html>
- Node.js `util.format()`：<https://nodejs.org/api/util.html#utilformatformat-args>
- Node.js `util.inspect()`：<https://nodejs.org/api/util.html#utilinspectobject-options>
