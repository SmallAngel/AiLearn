# node:fs（文件系统）

## 引入

::: code-group

```js [ESM]
import * as fs from 'node:fs';
```

```js [CommonJS]
const fs = require('node:fs');
```

:::

## 功能描述

`node:fs` 提供文件与目录读写、元数据查询、权限处理、文件监听和文件流等能力。同一个模块中包含多种调用形式，它们的完成方式和错误处理方式不同：

| 形式 | 识别方式 | 错误处理与适用场景 |
|------|----------|--------------------|
| 回调异步 API | 最后一个参数是 `callback` | 回调首参为 `err`，不阻塞事件循环，适合传统异步代码 |
| 同步 API | 方法名以 `Sync` 结尾 | 直接返回结果并抛出异常，会阻塞事件循环，适合启动初始化或独立脚本 |
| 文件流 | `createReadStream()`、`createWriteStream()` | 按数据块处理并支持背压，适合大文件；错误通过 `'error'` 事件传递 |
| Promise API | `node:fs/promises` 或 `fs.promises` | 返回 Promise，用 `await` 和 `try...catch` 处理，见 [fs/promises](./fs-promises.md) |

路径参数通常可以是字符串、`Buffer` 或文件 URL，但并非每个方法都接受所有类型。`readFile()` 等方法默认返回 `Buffer`，传入 `'utf8'` 等编码后才返回字符串。

## 属性

| 属性或导出 | 说明 |
|------------|------|
| `fs.constants` | 文件访问、打开、复制等常量；常用 `F_OK`、`R_OK`、`W_OK`、`O_APPEND`、`COPYFILE_EXCL` |
| `fs.promises` | Promise API 入口；新代码直接用 `node:fs/promises` 通常更清晰 |
| `fs.Stats` | 文件元数据对象类型，由 `stat()` 等方法返回 |
| `fs.Dirent` | 目录项类型；`readdir()` 设置 `withFileTypes: true` 后返回 |
| `fs.ReadStream` / `fs.WriteStream` | 文件可读流、可写流类型，通常通过工厂方法创建，而不是直接实例化 |

`Stats` 常用字段包括 `size`（字节数）、`mtime`（内容修改时间）、`ctime`（状态改变时间）和 `birthtime`（创建时间）。`Dirent` 的 `name` 表示目录项名称，`parentPath` 表示其所在路径；旧版本文档中的 `path` 字段与版本有关，应以目标运行时为准。

## 方法

### 文件内容与文件描述符

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `fs.readFile(path[, options], callback)` / `readFileSync(path[, options])` | 一次读取整个文件；异步回调为 `(err, data)`，同步版直接返回 `Buffer` 或字符串 |
| `fs.writeFile(file, data[, options], callback)` / `writeFileSync(file, data[, options])` | 写入字符串或二进制数据；默认创建或覆盖文件，异步回调只接收 `err`，同步版无结果值 |
| `fs.appendFile(path, data[, options], callback)` / `appendFileSync(...)` | 在文件末尾追加内容，不存在时创建；完成方式与 `writeFile` 系列相同 |
| `fs.open(path, flags[, mode], callback)` / `openSync(...)` | 按 `r`、`w`、`a`、`r+` 等标志打开文件；回调获得 `(err, fd)`，同步版返回数字文件描述符 `fd` |
| `fs.close(fd, callback)` / `closeSync(fd)` | 关闭不再使用的文件描述符，避免资源泄漏 |
| `fs.read(fd, buffer, offset, length, position, callback)` / `readSync(...)` | 从指定位置读入 `buffer`；`position: null` 表示当前位置，返回或回调给出实际读取字节数 |
| `fs.write(fd, buffer, offset[, length[, position]], callback)` / `writeSync(...)` | 把缓冲区的一部分写入指定位置；返回或回调给出实际写入字节数 |

`writeFile()` 不适合对同一文件进行多次无序并发写入；需要保证顺序时应串行等待，或自行管理文件描述符和写入位置。

### 目录与元数据

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `fs.access(path[, mode], callback)` / `accessSync(...)` | 检查路径是否存在及当前进程是否具备指定权限；`mode` 取 `fs.constants` 中的访问常量，无数据返回值 |
| `fs.stat(path[, options], callback)` / `statSync(...)` | 获取 `Stats`，会跟随符号链接；`lstat()` 系列则返回链接自身的元数据 |
| `fs.fstat(fd[, options], callback)` / `fstatSync(...)` | 通过已打开的文件描述符获取 `Stats` |
| `fs.readdir(path[, options], callback)` / `readdirSync(...)` | 读取目录内容；默认返回名称数组，`{ withFileTypes: true }` 返回 `Dirent[]` |
| `fs.mkdir(path[, options], callback)` / `mkdirSync(...)` | 创建目录；`{ recursive: true }` 可递归创建且目录已存在时不报错 |
| `fs.mkdtemp(prefix[, options], callback)` / `mkdtempSync(...)` | 在指定前缀后追加随机字符创建唯一临时目录，并返回或回调给出目录路径 |
| `fs.opendir(path[, options], callback)` / `opendirSync(...)` | 打开目录并返回 `Dir`；可调用 `read()`、`close()`，也可异步迭代，不再读取时应确保关闭 |
| `fs.realpath(path[, options], callback)` / `realpathSync(...)` | 解析 `.`、`..` 和符号链接，返回规范化后的实际路径 |

不要用 `access()` 先做“是否存在”的判断，再把结果当作后续读写一定成功的保证；两次操作之间文件状态可能变化，应直接执行目标操作并处理错误。

### 移动、复制、删除与属性修改

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `fs.rename(oldPath, newPath, callback)` / `renameSync(...)` | 移动或重命名文件、目录 |
| `fs.copyFile(src, dest[, mode], callback)` / `copyFileSync(...)` | 复制单个文件；`COPYFILE_EXCL` 可禁止覆盖已存在的目标 |
| `fs.cp(src, dest[, options], callback)` / `cpSync(...)` | 复制文件或目录；递归复制目录时使用 `{ recursive: true }` |
| `fs.unlink(path, callback)` / `unlinkSync(path)` | 删除文件或符号链接，不用于删除目录 |
| `fs.rm(path[, options], callback)` / `rmSync(...)` | 删除文件或目录；目录需 `{ recursive: true }`，`force: true` 可忽略不存在路径 |
| `fs.rmdir(path[, options], callback)` / `rmdirSync(...)` | 删除目录；常规递归删除优先考虑语义更统一的 `rm()` |
| `fs.truncate(path[, len], callback)` / `truncateSync(...)` | 把文件截断或扩展到指定字节长度，`len` 默认 `0` |
| `fs.chmod(path, mode, callback)` / `chmodSync(...)` | 修改文件模式权限；Windows 与 POSIX 的支持范围不同 |
| `fs.utimes(path, atime, mtime, callback)` / `utimesSync(...)` | 修改访问时间和内容修改时间，时间可传数字秒数或 `Date` |
| `fs.link(existingPath, newPath, callback)` / `linkSync(...)` | 创建硬链接 |
| `fs.symlink(target, path[, type], callback)` / `symlinkSync(...)` | 创建符号链接；Windows 可用 `type` 指定 `file`、`dir` 或 `junction` |
| `fs.readlink(path[, options], callback)` / `readlinkSync(...)` | 读取符号链接指向的目标字符串 |

### 文件流与监听

| 方法 | 作用、必要参数与返回值 |
|------|------------------------|
| `fs.createReadStream(path[, options])` | 返回 `fs.ReadStream`；常用 `encoding`、`start`、`end`、`highWaterMark` 控制读取 |
| `fs.createWriteStream(path[, options])` | 返回 `fs.WriteStream`；常用 `flags`、`encoding`、`mode`、`start` 控制写入 |
| `fs.watch(filename[, options][, listener])` | 返回 `FSWatcher`；监听变化，`listener` 接收 `(eventType, filename)`，结束后调用 `close()` |
| `fs.watchFile(filename[, options], listener)` | 轮询文件元数据，监听器接收 `(curr, prev)` 两个 `Stats`；`unwatchFile()` 取消监听 |

### Stats 与 Dirent 类型判断

| 方法 | 作用与返回值 |
|------|--------------|
| `stats.isFile()` / `dirent.isFile()` | 判断是否为普通文件，返回 `boolean` |
| `stats.isDirectory()` / `dirent.isDirectory()` | 判断是否为目录，返回 `boolean` |
| `stats.isSymbolicLink()` / `dirent.isSymbolicLink()` | 判断是否为符号链接；`Stats` 判断链接本身时应来自 `lstat()`，因为 `stat()` 会跟随链接 |

## 示例：回调式写入并读取

以下代码可直接保存为 `.mjs` 文件运行，会在当前工作目录创建 `message.txt` 并读取其内容：

```js
import * as fs from 'node:fs';
import * as path from 'node:path';

const filePath = path.resolve('message.txt');

fs.writeFile(filePath, '你好，文件系统！\n', 'utf8', (writeError) => {
  if (writeError) {
    console.error('写入失败：', writeError);
    return;
  }

  fs.readFile(filePath, 'utf8', (readError, content) => {
    if (readError) {
      console.error('读取失败：', readError);
      return;
    }

    console.log(content.trim()); // 输出：你好，文件系统！
  });
});
```

大文件不要简单套用 `readFile()`；应改用文件流，并同时监听流和底层输入的错误。

## 参考

- Node.js 文件系统 API：<https://nodejs.org/api/fs.html>
- 回调式 `readFile()`：<https://nodejs.org/api/fs.html#fsreadfilepath-options-callback>
- 文件可读流：<https://nodejs.org/api/fs.html#class-fsreadstream>
- 文件可写流：<https://nodejs.org/api/fs.html#class-fswritestream>
- `Stats`：<https://nodejs.org/api/fs.html#class-fsstats>
- `Dirent`：<https://nodejs.org/api/fs.html#class-fsdirent>
