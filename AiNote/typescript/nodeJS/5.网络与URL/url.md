# node:url

## 引入

::: code-group

```js [ESM]
import { URL, URLSearchParams } from 'node:url';

const url = new URL('/docs?page=1', 'https://example.com');
console.log(url.href); // 输出：https://example.com/docs?page=1
console.log(new URLSearchParams('a=1').get('a')); // 输出：1
```

```js [CommonJS]
const { URL, URLSearchParams } = require('node:url');

const url = new URL('/docs?page=1', 'https://example.com');
console.log(url.href); // 输出：https://example.com/docs?page=1
console.log(new URLSearchParams('a=1').get('a')); // 输出：1
```

:::

## 功能描述

`node:url` 提供 WHATWG URL、查询参数、域名编码以及 URL 与文件路径互转能力。新代码优先使用 `URL` 和 `URLSearchParams`，不要继续依赖旧版 `url.parse()` 的宽松解析行为。

`URL` 和 `URLSearchParams` 在 Node.js 中也可作为全局对象使用；从 `node:url` 显式引入可以清楚表达模块依赖。

## 属性

### 模块导出

| 属性 | 类型 | 说明 |
|------|------|------|
| `URL` | `Class` | WHATWG URL 实现，用于解析、构造和序列化绝对 URL |
| `URLSearchParams` | `Class` | 查询参数集合，允许同名参数出现多次 |
| `Url` | `Class` | 旧版 URL 对象类型，主要服务遗留 API |

### `URL` 实例属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `href` | `string` | 完整 URL，读写该属性会重新解析整个 URL |
| `origin` | `string` | 只读来源，通常由协议、主机和端口组成 |
| `protocol` | `string` | 协议部分，包含末尾冒号，如 `https:` |
| `username` / `password` | `string` | URL 中的用户名和密码；不要在日志中暴露凭据 |
| `host` | `string` | 主机名加非默认端口 |
| `hostname` | `string` | 不含端口的主机名 |
| `port` | `string` | 端口；默认端口通常序列化为空字符串 |
| `pathname` | `string` | 路径部分，以 `/` 开头 |
| `search` | `string` | 查询字符串，包含前导 `?` |
| `searchParams` | `URLSearchParams` | 当前 URL 的可变查询参数集合 |
| `hash` | `string` | 片段标识，包含前导 `#` |

### `URLSearchParams` 实例属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `size` | `number` | 当前参数键值对总数，包含同名参数 |

## 方法

### URL 构造与转换

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `new URL(input[, base])` | 解析并构造 URL | 相对 `input` 必须提供 `base`；无效 URL 会抛错 |
| `URL.canParse(input[, base])` | 判断输入能否解析为 URL | 返回布尔值，不因无效输入抛错 |
| `url.toString()` | 序列化完整 URL | 返回与 `href` 一致的字符串 |
| `url.toJSON()` | JSON 序列化 URL | 返回完整 URL 字符串 |
| `URL.createObjectURL(blob)` | 为 Blob 创建对象 URL | 返回 `blob:` URL；不再使用时需要释放 |
| `URL.revokeObjectURL(id)` | 释放对象 URL | 无返回值 |
| `fileURLToPath(url[, options])` | 把文件 URL 转为平台路径 | 接受文件 URL 字符串或 `URL` 对象，返回路径 |
| `pathToFileURL(path[, options])` | 把平台路径转为文件 URL | 返回 `URL` 对象，并正确处理转义和路径分隔符 |
| `urlToHttpOptions(url)` | 把 URL 转为 HTTP 请求选项 | 返回可供 `http.request()` 等使用的选项对象 |
| `domainToASCII(domain)` | 把 Unicode 域名转为 ASCII/Punycode | 返回转换后的域名，无法转换时可能返回空字符串 |
| `domainToUnicode(domain)` | 把 ASCII/Punycode 域名转为 Unicode | 返回转换后的域名 |

### `URLSearchParams` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `append(name, value)` | 追加一个参数 | 保留已有同名参数 |
| `delete(name[, value])` | 删除参数 | 可只删除指定值的同名参数；`value` 形式需对应支持版本 |
| `get(name)` | 获取首个匹配值 | 不存在时返回 `null` |
| `getAll(name)` | 获取全部同名值 | 返回字符串数组 |
| `has(name[, value])` | 判断参数是否存在 | 返回布尔值 |
| `set(name, value)` | 设置参数 | 替换已有同名参数，只保留一个新值 |
| `sort()` | 按参数名稳定排序 | 同名参数相对顺序不变 |
| `forEach(callback[, thisArg])` | 遍历键值对 | 回调参数为 `(value, key, searchParams)` |
| `keys()` / `values()` / `entries()` | 获取键、值或键值对迭代器 | 也可直接使用 `for...of` 遍历 |
| `toString()` | 序列化查询字符串 | 返回不带前导 `?` 的字符串 |

### 遗留方法

| 方法 | 功能 | 注意事项 |
|------|------|----------|
| `url.parse(urlString[, parseQueryString][, slashesDenoteHost])` | 旧版 URL 解析 | 解析较宽松，可能产生安全问题；新代码使用 `new URL()` |
| `url.format(urlObject[, options])` | 把旧版 URL 对象格式化为字符串 | WHATWG `URL` 通常直接使用 `href` |
| `url.resolve(from, to)` | 按旧版规则拼接 URL | 新代码使用 `new URL(to, from)` |

### 使用示例

```js
import { URL, fileURLToPath } from 'node:url';

const url = new URL('/search', 'https://example.com');
url.searchParams.set('keyword', 'Node.js');
url.searchParams.append('tag', '内置模块');
url.searchParams.append('tag', '网络');

console.log(url.href); // 输出带编码查询参数的完整 URL
console.log(url.searchParams.getAll('tag')); // 输出：['内置模块', '网络']
console.log(fileURLToPath('file:///C:/data/config.json')); // Windows 下输出：C:\data\config.json
```

## 参考

- [Node.js 官方文档：URL](https://nodejs.org/api/url.html)
- [MDN：WHATWG URL API](https://developer.mozilla.org/zh-CN/docs/Web/API/URL)
