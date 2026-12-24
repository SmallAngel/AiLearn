# node:querystring

## 引入

::: code-group

```js [ESM]
import querystring from 'node:querystring';

console.log(querystring.stringify({ page: 1, keyword: 'Node.js' }));
```

```js [CommonJS]
const querystring = require('node:querystring');

console.log(querystring.stringify({ page: 1, keyword: 'Node.js' }));
```

:::

## 功能描述

`node:querystring` 用于解析和序列化 URL 查询字符串，支持自定义键值对分隔符、键值分隔符以及编码、解码函数。

该模块不是浏览器标准 API。需要与浏览器行为一致时优先使用 `URLSearchParams`；在性能敏感且确认行为差异可接受的 Node.js 场景中，才考虑使用 `querystring`。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `querystring.escape` | `Function` | 默认百分号编码函数，可被替换以支持自定义编码 |
| `querystring.unescape` | `Function` | 默认百分号解码函数，可被替换以支持自定义解码 |

`parse()` 返回的对象不继承 `Object.prototype`，不能直接调用 `hasOwnProperty()`、`toString()` 等对象原型方法。

## 方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `querystring.parse(str[, sep[, eq[, options]]])` | 把查询字符串解析为对象 | 默认 `sep` 为 `&`、`eq` 为 `=`；`options.maxKeys` 默认 `1000`，设为 `0` 可取消数量限制 |
| `querystring.decode()` | `parse()` 的别名 | 参数与返回值同 `parse()` |
| `querystring.stringify(obj[, sep[, eq[, options]]])` | 把对象序列化为查询字符串 | 支持字符串、有限数值、BigInt、布尔值及对应数组；其他值通常转为空字符串 |
| `querystring.encode()` | `stringify()` 的别名 | 参数与返回值同 `stringify()` |
| `querystring.escape(str)` | 对查询参数文本执行百分号编码 | 返回编码后的字符串，通常由 `stringify()` 自动调用 |
| `querystring.unescape(str)` | 解码百分号编码文本 | 返回解码字符串；格式不完整时会采用容错解码 |

### 与 `URLSearchParams` 的主要差异

| 对比项 | `querystring.parse()` | `URLSearchParams` |
|--------|-----------------------|-------------------|
| 返回结构 | 无原型普通数据对象 | 可迭代的键值对集合 |
| 同名参数 | 合并为数组 | 保留多个键值对，用 `getAll()` 读取 |
| 空值与类型转换 | 按 Node.js 自有规则处理 | 按键和值的字符串形式处理 |
| 浏览器兼容性 | 无 | 与 Web API 对齐 |
| 默认解析数量 | `maxKeys` 默认限制为 1000 | 不使用该选项 |

### 使用示例

```js
import querystring from 'node:querystring';

const parsed = querystring.parse('tag=node&tag=url&page=1');
console.log(parsed.tag); // 输出：['node', 'url']
console.log(parsed.page); // 输出：'1'

const serialized = querystring.stringify({
  keyword: 'Node.js 内置模块',
  tag: ['node', 'url'],
});

console.log(serialized); // 输出经过编码、包含重复 tag 参数的查询字符串
```

## 参考

- [Node.js 官方文档：Query string](https://nodejs.org/api/querystring.html)
- [Node.js 官方文档：URLSearchParams](https://nodejs.org/api/url.html#class-urlsearchparams)
