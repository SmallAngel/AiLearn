# node:fs/promises（Promise 文件系统）

## 引入

::: code-group

```js [ESM]
import * as fs from 'node:fs/promises';
```

```js [CommonJS]
const fs = require('node:fs/promises');
```

:::

## 功能描述

`node:fs/promises` 提供返回 Promise 的异步文件系统 API，适合与 `async` / `await` 配合。操作成功时 Promise 兑现，文件不存在、权限不足等失败会使 Promise 拒绝，应使用 `try...catch` 或调用链的错误处理。

它与 `node:fs` 的边界如下：

- Promise 方法不接收完成回调，也不以 `Sync` 结尾；需要回调或同步形式时使用 [node:fs](./fs.md)。
- `readFile()`、`writeFile()` 等一次性操作由模块自行打开和关闭文件；`open()` 则返回需要显式关闭的 `FileHandle`。
- 异步不等于同步或线程安全。对同一文件的多个并发修改可能交错并破坏数据，应按业务要求串行化或控制写入位置。
- 大文件仍宜使用 `FileHandle.createReadStream()`、`FileHandle.createWriteStream()` 或 `node:fs` 的流工厂，而不是一次性加载全部内容。

## 属性

| 属性或导出 | 说明 |
|------------|------|
| `constants` | 与 `fs.constants` 对应的访问、打开和复制常量，如 `R_OK`、`W_OK`、`COPYFILE_EXCL` |
| `filehandle.fd` | `open()` 返回的 `FileHandle` 所管理的数字文件描述符；关闭后不应再使用该句柄 |

`FileHandle` 是 `open()` 兑现的核心对象类型，直接通过返回值使用，不需要单独命名导入。除 `fd` 外，它没有需要日常维护的其他独立常用属性。它是 `EventEmitter`，关闭后会触发 `'close'` 事件；不要依赖垃圾回收自动关闭句柄。

## 方法

### 模块级 Promise API

| 方法 | 作用、必要参数与兑现值 |
|------|------------------------|
| `readFile(path[, options])` | 读取整个文件；默认兑现 `Buffer`，指定 `'utf8'` 等编码时兑现字符串 |
| `writeFile(file, data[, options])` | 创建或覆盖写入字符串、二进制数据，成功兑现 `undefined` |
| `appendFile(path, data[, options])` | 追加内容，文件不存在时创建 |
| `open(path, flags[, mode])` | 以 `r`、`w`、`a`、`r+`、`w+` 等标志打开文件，兑现 `FileHandle` |
| `access(path[, mode])` | 检查存在性或权限；失败时 Promise 拒绝，无数据兑现值 |
| `stat(path[, options])` / `lstat(path[, options])` | 兑现 `Stats`；前者跟随符号链接，后者描述链接自身 |
| `statfs(path[, options])` | 兑现文件系统统计信息 `StatFs`，如块大小、总块数和可用块数 |
| `readdir(path[, options])` | 兑现名称数组；`{ withFileTypes: true }` 时兑现 `Dirent[]` |
| `mkdir(path[, options])` | 创建目录；`recursive: true` 支持递归，兑现首个创建目录的路径或 `undefined` |
| `mkdtemp(prefix[, options])` | 创建唯一临时目录并兑现其路径 |
| `opendir(path[, options])` | 兑现 `Dir`；可用 `read()` 逐项读取、用 `close()` 关闭，也可异步迭代 |
| `realpath(path[, options])` | 解析符号链接和相对段，兑现实际路径 |
| `rename(oldPath, newPath)` | 移动或重命名文件、目录 |
| `copyFile(src, dest[, mode])` | 复制单个文件；`COPYFILE_EXCL` 可禁止覆盖目标 |
| `cp(src, dest[, options])` | 复制文件或目录；复制目录时设置 `recursive: true` |
| `unlink(path)` | 删除文件或符号链接 |
| `rm(path[, options])` | 删除文件或目录；目录使用 `recursive: true`，`force: true` 忽略不存在路径 |
| `rmdir(path[, options])` | 删除目录；一般递归删除可优先使用 `rm()` |
| `truncate(path[, len])` | 将文件调整至指定字节长度，默认截断为 `0` |
| `chmod(path, mode)` / `chown(path, uid, gid)` | 修改权限模式或所有者；平台支持范围不同 |
| `utimes(path, atime, mtime)` / `lutimes(...)` | 修改路径或符号链接自身的访问、修改时间 |
| `link(existingPath, newPath)` / `symlink(target, path[, type])` | 分别创建硬链接、符号链接 |
| `readlink(path[, options])` | 兑现符号链接的目标 |
| `watch(filename[, options])` | 返回文件变化的异步迭代器；可用 `for await...of` 处理事件 |

### `FileHandle` 关键方法

| 方法 | 作用、必要参数与兑现值 |
|------|------------------------|
| `filehandle.readFile([options])` | 从当前文件位置读取剩余内容；默认兑现 `Buffer`，指定编码时兑现字符串 |
| `filehandle.writeFile(data[, options])` | 从当前位置写入数据；同一写入位置上的并发调用可能交错，应串行等待 |
| `filehandle.appendFile(data[, options])` | `writeFile()` 的别名；是否追加由 `open()` 的 `flags` 决定，不能用此方法改变已打开句柄的模式 |
| `filehandle.read(buffer, offset, length, position)` | 读入缓冲区，兑现 `{ bytesRead, buffer }`；`position: null` 使用当前位置 |
| `filehandle.write(buffer, offset[, length[, position]])` | 写入缓冲区，兑现 `{ bytesWritten, buffer }`；也有字符串写入重载 |
| `filehandle.readv(buffers[, position])` / `writev(buffers[, position])` | 一次读写多个缓冲区；分别兑现 `{ bytesRead, buffers }`、`{ bytesWritten, buffers }` |
| `filehandle.stat([options])` | 兑现该已打开文件的 `Stats` |
| `filehandle.truncate(len)` | 将已打开文件截断或扩展到指定长度 |
| `filehandle.chmod(mode)` / `chown(uid, gid)` | 修改已打开文件的权限或所有者 |
| `filehandle.utimes(atime, mtime)` | 修改已打开文件的访问、修改时间 |
| `filehandle.sync()` | 请求把文件数据和元数据刷新到底层存储，成功兑现 `undefined` |
| `filehandle.datasync()` | 请求刷新文件数据；不包含全部元数据，语义类似 `fdatasync` |
| `filehandle.createReadStream([options])` | 返回 `fs.ReadStream`；可用 `start`、`end`、`encoding` 控制流式读取 |
| `filehandle.createWriteStream([options])` | 返回 `fs.WriteStream`；可用 `start`、`encoding` 等控制流式写入 |
| `filehandle.readableWebStream([options])` | 返回 Web `ReadableStream`，供 Web Streams 管线使用 |
| `filehandle.close()` | 关闭文件描述符并兑现 Promise；之后不要继续读写该句柄 |

`readFile()`、`writeFile()` 会操作文件当前位置。写入后立即读取时，应显式定位、重新打开文件，或使用 `read()` 的 `position` 参数，不能默认一定从头读到刚写入的内容。

## 示例：显式管理 FileHandle

以下代码可直接保存为 `.mjs` 文件运行。它创建临时文件，以固定位置读取刚写入的内容，并在 `finally` 中关闭句柄、清理目录：

```js
import { mkdtemp, open, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

const dirPath = await mkdtemp(path.join(tmpdir(), 'node-fs-promises-'));
const filePath = path.join(dirPath, 'notes.txt');
let handle;

try {
  handle = await open(filePath, 'w+'); // 创建文件，并允许读取和写入
  await handle.writeFile('第一行\n第二行\n', 'utf8');

  const buffer = Buffer.alloc(1024);
  const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
  const content = buffer.subarray(0, bytesRead).toString('utf8');
  console.log(content.trim()); // 输出：第一行，再换行输出第二行
} finally {
  if (handle) {
    await handle.close(); // 无论读写是否成功，都显式关闭文件
  }
  await rm(dirPath, { recursive: true, force: true });
}
```

若关闭或清理操作也需要分别处理错误，可在实际项目中拆分 `finally`，避免后一个异常掩盖最初的读写异常。

## 参考

- Node.js Promise 文件系统 API：<https://nodejs.org/api/fs.html#promises-api>
- `FileHandle`：<https://nodejs.org/api/fs.html#class-filehandle>
- `fsPromises.open()`：<https://nodejs.org/api/fs.html#fspromisesopenpath-flags-mode>
- `filehandle.read()`：<https://nodejs.org/api/fs.html#filehandlereadbuffer-offset-length-position>
- `filehandle.close()`：<https://nodejs.org/api/fs.html#filehandleclose>
