# node:path（路径处理）

## 引入

::: code-group

```js [ESM]
import * as path from 'node:path';
```

```js [CommonJS]
const path = require('node:path');
```

:::

## 功能描述

`node:path` 用于拼接、解析和规范化路径字符串。默认实现跟随当前操作系统：Windows 使用 `path.win32` 的行为，Linux、macOS 等 POSIX 环境使用 `path.posix` 的行为。

路径处理只是字符串运算，不会访问磁盘，也不会验证文件是否存在。`normalize()`、`resolve()` 或 `isAbsolute()` 的结果不能单独用于阻止目录穿越；处理不可信路径时还需限定允许访问的根目录并检查最终路径。

需要在任意系统上处理固定格式路径时，应明确选择实现：

- `path.win32`：处理 Windows 盘符、反斜杠和 UNC 路径。
- `path.posix`：处理以 `/` 分隔的 POSIX 路径。
- 默认 `path`：处理当前机器上的本地文件路径。

## 属性

| 属性 | 说明 |
|------|------|
| `path.sep` | 当前平台的路径段分隔符：Windows 为 `\`，POSIX 为 `/` |
| `path.delimiter` | 当前平台的路径列表分隔符：Windows 为 `;`，POSIX 为 `:`，常用于拆分 `PATH` |
| `path.posix` | 提供 POSIX 版本的 `basename`、`join`、`resolve` 等同一套方法 |
| `path.win32` | 提供 Windows 版本的同一套方法，可在非 Windows 系统上处理 Windows 路径 |

## 方法

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `path.basename(path[, suffix])` | 返回路径最后一段；可选 `suffix` 指定要移除的结尾，后缀匹配区分大小写 |
| `path.dirname(path)` | 返回目录名，忽略末尾分隔符；没有目录部分时通常返回 `.` |
| `path.extname(path)` | 返回最后一段中最后一个 `.` 起的扩展名；无扩展名时返回空字符串 |
| `path.parse(path)` | 返回 `{ root, dir, base, ext, name }`，把路径拆成组成部分 |
| `path.format(pathObject)` | 由 `dir` / `root`、`base` 或 `name` + `ext` 组成路径字符串 |
| `path.join([...paths])` | 按平台分隔符连接各段并规范化；忽略空段，结果为空时返回 `.` |
| `path.normalize(path)` | 合并重复分隔符并处理 `.`、`..`，保留末尾分隔符；空字符串返回 `.` |
| `path.resolve([...paths])` | 从右向左处理，直到形成绝对路径；仍非绝对时使用当前工作目录，返回规范化绝对路径 |
| `path.relative(from, to)` | 返回从 `from` 到 `to` 的相对路径；两者解析到同一路径时返回空字符串 |
| `path.isAbsolute(path)` | 判断路径字符串是否为绝对路径，返回 `boolean`；空字符串返回 `false` |
| `path.toNamespacedPath(path)` | Windows 上返回命名空间前缀路径；POSIX 上原样返回 |
| `path.matchesGlob(path, pattern)` | 判断路径是否匹配 glob，返回 `boolean`；Node.js 20.17.0 / 22.5.0 起提供，22.20.0 / 24.8.0 起稳定 |

`path.format()` 的字段有优先级：存在 `dir` 时忽略 `root`；存在 `base` 时忽略 `name` 和 `ext`。`join()` 不等于简单字符串拼接，它还会处理 `.`、`..`；`resolve()` 则一定返回绝对路径，并依赖 `process.cwd()`。

## 示例：固定 POSIX 规则与 Windows 解析

以下代码可直接保存为 `.mjs` 文件运行，输出不依赖执行示例的操作系统：

```js
import * as path from 'node:path';

const filePath = path.posix.join('/srv/app', 'logs', '..', 'notes.txt');
console.log(filePath); // 输出：/srv/app/notes.txt
console.log(path.posix.basename(filePath, '.txt')); // 输出：notes
console.log(path.posix.dirname(filePath)); // 输出：/srv/app
console.log(path.posix.extname(filePath)); // 输出：.txt

const parts = path.posix.parse(filePath);
console.log(parts.name, parts.ext); // 输出：notes .txt
console.log(path.posix.format(parts)); // 输出：/srv/app/notes.txt

console.log(
  path.posix.relative('/srv/app', '/srv/shared/data.json'),
); // 输出：../shared/data.json

console.log(path.win32.basename(String.raw`C:\temp\notes.txt`));
// 输出：notes.txt，即使在 POSIX 系统上运行也一样
```

处理当前项目中的真实文件路径时通常使用默认 `path`；处理 URL 路径不能简单套用 `node:path`，应优先使用 `URL`。

## 参考

- Node.js Path API：<https://nodejs.org/api/path.html>
- Windows 与 POSIX 差异：<https://nodejs.org/api/path.html#windows-vs-posix>
- `path.resolve()`：<https://nodejs.org/api/path.html#pathresolvepaths>
- `path.parse()` 与 `path.format()`：<https://nodejs.org/api/path.html#pathparsepath>
- `path.matchesGlob()`：<https://nodejs.org/api/path.html#pathmatchesglobpath-pattern>
