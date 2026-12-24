# node:test

## 引入

::: code-group

```js [ESM]
import assert from 'node:assert/strict';
import test from 'node:test';

test('加法', () => {
  assert.equal(1 + 1, 2);
});
```

```js [CommonJS]
const assert = require('node:assert/strict');
const test = require('node:test');

test('加法', () => {
  assert.equal(1 + 1, 2);
});
```

:::

## 功能描述

`node:test` 是 Node.js 18.0.0、16.17.0 起提供的内置测试运行器，支持测试声明、套件、生命周期钩子、子测试、诊断输出、Mock 和测试报告，不需要额外安装测试框架。

将测试保存为 `.test.js`、`.test.mjs` 等测试运行器可识别的文件后，可执行 `node --test` 自动发现；也可通过 `node --test path/to/file.test.js` 运行指定文件。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `test` | `Function` | 默认测试入口，也可作为顶层函数直接引入 |
| `describe` / `suite` | `Function` | 声明测试套件，二者为对应别名 |
| `it` | `Function` | 声明单个测试，常用于 `describe` 内 |
| `before` / `after` | `Function` | 套件开始前、结束后的钩子 |
| `beforeEach` / `afterEach` | `Function` | 每个测试前后的钩子 |
| `mock` | `MockTracker` | 顶层 Mock 跟踪器，用于函数、方法和计时器模拟 |
| `run([options])` | `Function` | 以编程方式启动测试并返回测试事件流 |

## 方法

### 测试与套件

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `test([name][, options][, fn])` | 声明测试 | `options` 可设置 `skip`、`todo`、`timeout`、`concurrency` 等；`fn` 可为同步或异步函数 |
| `describe([name][, options][, fn])` / `suite(...)` | 创建测试套件 | 用于组织相关测试与钩子 |
| `it([name][, options][, fn])` | 声明测试用例 | 参数形式与 `test()` 基本一致 |
| `before([fn][, options])` | 注册套件前置钩子 | 在当前套件测试执行前运行一次 |
| `after([fn][, options])` | 注册套件后置钩子 | 在当前套件测试结束后运行一次 |
| `beforeEach([fn][, options])` | 注册逐项前置钩子 | 每个测试前运行 |
| `afterEach([fn][, options])` | 注册逐项后置钩子 | 每个测试后运行，适合清理资源 |
| `run([options])` | 编程式运行测试 | 可配置文件、并发、超时、监听器等，返回 `TestsStream` |

### `TestContext` 常用方法

| 方法 | 功能 | 说明 |
|------|------|------|
| `t.test(name[, options][, fn])` | 创建子测试 | 父测试应等待子测试完成 |
| `t.before([fn][, options])` / `t.after([fn][, options])` | 注册当前测试级钩子 | 用于子测试前后处理 |
| `t.beforeEach()` / `t.afterEach()` | 注册逐项钩子 | 作用于当前测试的子测试 |
| `t.diagnostic(message)` | 输出诊断信息 | 信息会体现在测试报告中 |
| `t.plan(count)` | 声明预期断言或子测试数量 | 用于检查实际执行数量 |
| `t.skip([message])` | 标记当前测试跳过 | 可在声明选项或测试体内使用 |
| `t.todo([message])` | 标记待实现测试 | 用于记录尚未完成的测试 |

### Mock 常用方法

| 方法 | 功能 | 说明 |
|------|------|------|
| `mock.fn([original][, implementation][, options])` | 创建模拟函数 | 可记录调用并可选替换实现 |
| `mock.method(object, methodName[, implementation][, options])` | 模拟对象方法 | 恢复前应保留 Mock 跟踪器 |
| `mock.getter(object, propertyName[, implementation])` | 模拟属性 getter | 用于替换属性读取行为 |
| `mock.setter(object, propertyName[, implementation])` | 模拟属性 setter | 用于替换属性写入行为 |
| `mock.reset()` | 重置 Mock 调用记录 | 不一定恢复原始实现，恢复使用 `restoreAll()` |
| `mock.restoreAll()` | 恢复全部被模拟的方法 | 测试清理阶段使用 |
| `mock.timers` | 模拟定时器 | 版本和可用 API 随 Node.js 版本变化，使用前核对文档 |

### 使用示例

```js
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

describe('购物车', () => {
  let items;

  before(() => {
    items = [];
  });

  after(() => {
    items = null; // 示例资源清理
  });

  it('添加商品后数量增加', () => {
    items.push('book');
    assert.deepEqual(items, ['book']);
  });
});
```

## 参考

- [Node.js 官方文档：Test runner](https://nodejs.org/api/test.html)
- [Node.js 官方文档：命令行 `--test`](https://nodejs.org/api/cli.html#--test)
