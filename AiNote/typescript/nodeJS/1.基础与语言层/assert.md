# node:assert

## 引入

::: code-group

```js [ESM]
import assert from 'node:assert';

assert.ok(2 + 2 === 4); // 条件成立，不抛异常
console.log('断言通过');
```

```js [CommonJS]
const assert = require('node:assert');

assert.ok(2 + 2 === 4); // 条件成立，不抛异常
console.log('断言通过');
```

:::

测试代码建议直接使用严格模式入口 [`node:assert/strict`](assert-strict.md)，避免宽松相等比较带来歧义。

## 功能描述

`node:assert` 提供一组用于校验不变量的断言函数。断言失败时通常抛出 `AssertionError`；断言成功时继续执行，不以日志输出作为通过标准。

- `assert(value)` 是 `assert.ok(value)` 的简写，只检查值是否为真值。
- 默认入口保留传统断言模式：`equal()`、`deepEqual()` 等方法包含宽松比较语义。
- `assert.strict` 和 `node:assert/strict` 提供严格断言模式，推荐用于新代码。
- 断言负责判断单次条件；测试组织、生命周期和测试报告应交给 [`node:test`](../7.测试诊断与新版能力/test.md) 等测试运行器。
- 最后一个 `message` 参数通常是字符串；传入 `Error` 实例时会直接抛出该错误，而不是包装成 `AssertionError`。

## 属性

| 属性 / 导出 | 类型 | 说明 |
|-------------|------|------|
| `assert.AssertionError` | `Class` | 断言失败时抛出的错误类，继承自 `Error` |
| `assert.CallTracker` | `Class` | 跟踪函数调用次数，并通过 `verify()` 校验 |
| `assert.strict` | `Object` | 指向严格断言模式，等价于使用 `node:assert/strict` |
| `error.actual` | `any` | `AssertionError` 中实际收到的值 |
| `error.expected` | `any` | `AssertionError` 中期望的值 |
| `error.operator` | `string` | 触发失败的断言操作名称 |
| `error.generatedMessage` | `boolean` | 错误消息是否由运行时自动生成 |
| `error.code` | `string` | 断言错误通常为 `ERR_ASSERTION` |

`AssertionError` 也具有普通错误的 `name`、`message` 和 `stack`。原始值可能很大或包含敏感信息，记录完整错误对象前应考虑日志体积与脱敏。

## 方法

### 真值与相等比较

| 方法 | 功能 | 参数、返回值与注意事项 |
|------|------|------------------------|
| `assert(value[, message])` | 校验值为真值 | 等价于 `assert.ok()`；失败抛出 `AssertionError` |
| `assert.ok(value[, message])` | 校验值为真值 | 不是严格等于 `true`，例如非空字符串也能通过 |
| `assert.equal(actual, expected[, message])` | 传统模式的相等比较 | 使用宽松相等语义，不推荐新代码使用 |
| `assert.notEqual(actual, expected[, message])` | 校验传统模式不相等 | 同样包含类型转换语义 |
| `assert.strictEqual(actual, expected[, message])` | 严格相等比较 | 使用 `Object.is()` 语义，不进行类型转换 |
| `assert.notStrictEqual(actual, expected[, message])` | 校验不是严格相等 | 与 `strictEqual()` 的判断相反 |
| `assert.deepEqual(actual, expected[, message])` | 传统模式的深度比较 | 对象内容可比较，但部分原始值采用宽松相等 |
| `assert.deepStrictEqual(actual, expected[, message])` | 严格深度比较 | 比较自有可枚举属性、原型及相关内置对象语义 |
| `assert.notDeepEqual(actual, expected[, message])` | 校验传统模式深度不相等 | 新代码优先 `notDeepStrictEqual()` |
| `assert.notDeepStrictEqual(actual, expected[, message])` | 校验严格深度不相等 | 不相等时正常返回，否则抛错 |

`strictEqual()` 使用 `Object.is()` 语义，因此 `NaN` 与 `NaN` 相等，而 `0` 与 `-0` 不相等；这与简单的 `===` 判断存在边界差异。

### 异常、异步与字符串匹配

| 方法 | 功能 | 参数、返回值与注意事项 |
|------|------|------------------------|
| `assert.throws(fn[, error][, message])` | 校验同步函数抛出预期异常 | `error` 可为构造函数、正则、校验对象或自定义校验函数 |
| `assert.doesNotThrow(fn[, error][, message])` | 校验同步函数不抛出指定异常 | 不提供期望异常时，任何抛错都会使断言失败 |
| `assert.rejects(asyncFn[, error][, message])` | 校验 Promise 被拒绝 | 返回 Promise，必须 `await` 或返回给测试运行器 |
| `assert.doesNotReject(asyncFn[, error][, message])` | 校验 Promise 不被拒绝 | 返回 Promise，调用方仍需等待完成 |
| `assert.match(string, regexp[, message])` | 校验字符串匹配正则 | 正则不匹配时抛出断言错误 |
| `assert.doesNotMatch(string, regexp[, message])` | 校验字符串不匹配正则 | 匹配成功时抛出断言错误 |
| `assert.ifError(value)` | 校验值为 `null` 或 `undefined` | 其他值会被抛出，适合传统回调中的 `err` |
| `assert.fail([message])` | 主动产生断言失败 | 常用于不应到达的分支 |

`asyncFn` 也可以是 Promise。不要只调用 `assert.rejects()` 而不等待，否则测试可能在拒绝发生前就已经结束。

### `CallTracker` 常用方法

| 方法 | 功能 |
|------|------|
| `new assert.CallTracker()` | 创建调用次数跟踪器 |
| `tracker.calls([fn][, exact])` | 包装函数并设置期望调用次数；省略 `fn` 时返回可手动调用的跟踪函数 |
| `tracker.verify()` | 校验所有包装函数的调用次数，不符合时抛出错误 |
| `tracker.report()` | 返回各跟踪函数调用情况的数组 |
| `tracker.reset()` | 重置跟踪器保存的调用信息；使用前核对目标 Node.js 版本 |

### 示例：同步与异步断言

```js
import assert from 'node:assert';

assert.deepStrictEqual(
  { id: 7, roles: ['admin'] },
  { id: 7, roles: ['admin'] },
); // 属性内容一致，通过

assert.throws(
  () => JSON.parse('{'),
  SyntaxError,
); // JSON 解析失败属于预期异常

await assert.rejects(
  Promise.reject(new RangeError('超出范围')),
  RangeError,
); // 必须等待异步断言完成
```

## 参考

- Node.js Assert 官方文档：<https://nodejs.org/api/assert.html>
- 严格断言模式：<https://nodejs.org/api/assert.html#strict-assertion-mode>
- `AssertionError`：<https://nodejs.org/api/assert.html#class-assertassertionerror>
