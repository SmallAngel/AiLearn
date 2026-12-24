# node:assert/strict

## 引入

::: code-group

```js [ESM]
import assert from 'node:assert/strict';

assert.equal('7', '7'); // 严格模式下 equal 等价于 strictEqual
assert.deepEqual({ id: 7 }, { id: 7 }); // 等价于 deepStrictEqual
```

```js [CommonJS]
const assert = require('node:assert/strict');

assert.equal('7', '7'); // 严格模式下 equal 等价于 strictEqual
assert.deepEqual({ id: 7 }, { id: 7 }); // 等价于 deepStrictEqual
```

:::

也可以从默认入口取得同一组严格断言：

::: code-group

```js [ESM]
import { strict as assert } from 'node:assert';
```

```js [CommonJS]
const { strict: assert } = require('node:assert');
```

:::

## 功能描述

`node:assert/strict` 是 `node:assert` 的严格断言模式入口。它保留相同的断言接口，但把容易发生隐式类型转换的传统比较替换为严格比较，适合测试代码和新项目。

这里的“严格”指**严格断言模式**，与 JavaScript 文件中的 `'use strict'` 不是同一概念。

| 严格模式中的方法 | 实际等价方法 |
|------------------|--------------|
| `equal()` | `strictEqual()` |
| `notEqual()` | `notStrictEqual()` |
| `deepEqual()` | `deepStrictEqual()` |
| `notDeepEqual()` | `notDeepStrictEqual()` |

其余同名方法保持原有用途，例如 `ok()` 仍检查真值，`throws()` 仍检查同步异常，`rejects()` 仍返回需要等待的 Promise。传统模式的完整背景见 [`node:assert`](assert.md)。

## 属性

| 属性 / 导出 | 类型 | 说明 |
|-------------|------|------|
| `assert.AssertionError` | `Class` | 严格断言失败时抛出的错误类 |
| `assert.CallTracker` | `Class` | 校验函数调用次数的工具类 |
| `assert.strict` | `Object` | 指向严格断言对象自身 |
| `error.actual` | `any` | 实际值 |
| `error.expected` | `any` | 期望值 |
| `error.operator` | `string` | 实际执行的比较操作，例如 `strictEqual` |
| `error.generatedMessage` | `boolean` | 是否使用自动生成的错误消息 |
| `error.code` | `string` | 断言失败时通常为 `ERR_ASSERTION` |

严格模式产生的 `AssertionError` 通常会包含更适合比较差异的消息。对象较深或较大时，仍应使用有针对性的断言，避免错误输出难以阅读。

## 方法

### 值与对象比较

| 方法 | 功能与比较语义 | 返回值 |
|------|----------------|--------|
| `assert(value[, message])` | 校验真值，等价于 `ok()` | 成功返回 `undefined`，失败抛错 |
| `ok(value[, message])` | 校验真值，不要求值严格等于 `true` | 同上 |
| `equal(actual, expected[, message])` | 使用 `Object.is()` 语义比较，等价于 `strictEqual()` | 同上 |
| `strictEqual(actual, expected[, message])` | 严格比较两个值，不进行类型转换 | 同上 |
| `notEqual(actual, expected[, message])` | 等价于 `notStrictEqual()` | 同上 |
| `notStrictEqual(actual, expected[, message])` | 校验两个值不满足严格相等 | 同上 |
| `deepEqual(actual, expected[, message])` | 严格深度比较，等价于 `deepStrictEqual()` | 同上 |
| `deepStrictEqual(actual, expected[, message])` | 比较对象结构、值、原型及内置对象相关语义 | 同上 |
| `notDeepEqual(actual, expected[, message])` | 等价于 `notDeepStrictEqual()` | 同上 |
| `notDeepStrictEqual(actual, expected[, message])` | 校验对象不是严格深度相等 | 同上 |

严格深度相等不是简单的 JSON 字符串比较。`Map`、`Set`、`Date`、正则、类型化数组和循环引用等有各自比较规则；对象原型不同也可能导致断言失败。

### 异常与异步校验

| 方法 | 功能 | 必要注意事项 |
|------|------|--------------|
| `throws(fn[, error][, message])` | 校验同步函数抛出预期异常 | 可用错误类型、正则或校验对象缩小预期范围 |
| `doesNotThrow(fn[, error][, message])` | 校验同步函数不抛出指定异常 | 不应把业务异常静默吞掉 |
| `rejects(asyncFn[, error][, message])` | 校验异步函数或 Promise 被拒绝 | 返回 Promise，必须 `await` 或返回 |
| `doesNotReject(asyncFn[, error][, message])` | 校验异步函数或 Promise 不被拒绝 | 同样需要等待 |
| `match(string, regexp[, message])` | 校验字符串匹配正则 | 失败抛出 `AssertionError` |
| `doesNotMatch(string, regexp[, message])` | 校验字符串不匹配正则 | 失败抛出 `AssertionError` |
| `ifError(value)` | 只允许 `null` 或 `undefined` | 其他值直接抛出 |
| `fail([message])` | 主动使断言失败 | 适合标记不可达分支 |

`CallTracker` 的 `calls()`、`verify()`、`report()` 等方法与传统入口相同，参见 [`node:assert` 方法说明](assert.md#calltracker-常用方法)。

### 示例：传统模式与严格模式的差异

```js
import legacyAssert from 'node:assert';
import assert from 'node:assert/strict';

legacyAssert.equal(1, '1'); // 传统模式发生类型转换，可以通过

assert.throws(
  () => assert.equal(1, '1'),
  { name: 'AssertionError', code: 'ERR_ASSERTION' },
); // 严格模式拒绝数字与字符串之间的隐式转换

assert.equal(NaN, NaN); // Object.is(NaN, NaN) 为 true
assert.throws(() => assert.equal(0, -0)); // Object.is(0, -0) 为 false

assert.deepEqual(
  new Map([['id', 7]]),
  new Map([['id', 7]]),
); // Map 按键值内容进行严格深度比较
```

## 参考

- Node.js 严格断言模式：<https://nodejs.org/api/assert.html#strict-assertion-mode>
- 严格相等比较：<https://nodejs.org/api/assert.html#assertstrictequalactual-expected-message>
- 严格深度比较：<https://nodejs.org/api/assert.html#assertdeepstrictequalactual-expected-message>
