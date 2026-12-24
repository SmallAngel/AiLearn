# Zlib：压缩与解压

## 引入

::: code-group

```js [ESM]
import zlib from 'node:zlib';

const result = zlib.gzipSync('你好，Node.js', {
  level: zlib.constants.Z_DEFAULT_COMPRESSION,
});
console.log(result.length > 0); // 输出：true
```

```js [CommonJS]
const zlib = require('node:zlib');

const result = zlib.gzipSync('你好，Node.js', {
  level: zlib.constants.Z_DEFAULT_COMPRESSION,
});
console.log(result.length > 0); // 输出：true
```

:::

## 功能描述

`node:zlib` 提供基于 Gzip、Deflate/Inflate、Brotli 以及较新版本 Zstd 的压缩与解压能力。API 分为两类：

- 一次性方法：`gzip()`、`deflate()`、`brotliCompress()` 等把完整输入处理成一个 Buffer；异步版使用回调，名称带 `Sync` 的版本同步返回 Buffer。
- 流式方法：`createGzip()`、`createGunzip()`、`createBrotliCompress()` 等返回 `Transform` 流，通过管道逐块处理，适合大文件、HTTP 和持续数据。

### 常用格式

| 格式 | 压缩 API | 解压 API | 说明 |
|------|------|------|------|
| Gzip | `gzip()`、`createGzip()` | `gunzip()`、`createGunzip()` | 带 Gzip 容器头，常见于 `.gz` 与 HTTP `gzip` 内容编码 |
| Deflate | `deflate()`、`createDeflate()` | `inflate()`、`createInflate()` | 带 zlib 包装的 Deflate 数据 |
| Raw Deflate | `deflateRaw()`、`createDeflateRaw()` | `inflateRaw()`、`createInflateRaw()` | 不含 zlib 包装头，不能与普通 `inflate()` 随意互换 |
| 自动解压 | 不适用 | `unzip()`、`createUnzip()` | 自动识别 Gzip 或带 zlib 包装的 Deflate，不用于 Raw Deflate |
| Brotli | `brotliCompress()`、`createBrotliCompress()` | `brotliDecompress()`、`createBrotliDecompress()` | 常用于 HTTP `br` 内容编码，参数体系与 zlib 不同 |
| Zstd | `zstdCompress()`、`createZstdCompress()` | `zstdDecompress()`、`createZstdDecompress()` | 较新 Node.js 版本提供；引入版本与稳定性需按目标运行时核对 |

每种格式都有对应的同步方法，例如 `gzipSync()`、`brotliDecompressSync()`。同步方法会阻塞事件循环，不适合在服务请求路径中处理大输入；一次性异步方法也会占用资源，大量并发时仍需限制输入大小与并发量。

## 属性

| 属性、常量或导出 | 说明 |
|------|------|
| `zlib.constants` | 压缩级别、刷新模式、策略、Brotli/Zstd 参数及错误码等常量集合 |
| `ZlibBase` | 压缩与解压流的基础类，继承 Stream 的 `Transform` 能力 |
| `Gzip`、`Gunzip`、`Deflate`、`Inflate` | 对应格式的流类，通常通过 `create*()` 工厂函数创建 |
| `DeflateRaw`、`InflateRaw`、`Unzip` | Raw Deflate 与自动解压流类 |
| `BrotliCompress`、`BrotliDecompress` | Brotli 转换流类 |
| `ZstdCompress`、`ZstdDecompress` | 较新版本提供的 Zstd 转换流类 |
| `zlib.bytesWritten` | 已写入底层压缩或解压引擎的输入字节数，不等于输出 Buffer 的长度 |

### 常用常量

| 常量 | 用途 |
|------|------|
| `Z_NO_COMPRESSION` | 不执行实际压缩 |
| `Z_BEST_SPEED` | 优先考虑速度 |
| `Z_BEST_COMPRESSION` | 优先考虑压缩率，通常消耗更多 CPU |
| `Z_DEFAULT_COMPRESSION` | 使用默认压缩级别 |
| `Z_NO_FLUSH`、`Z_SYNC_FLUSH`、`Z_FULL_FLUSH`、`Z_FINISH` | 控制压缩器刷新行为；不应为每个小数据块盲目刷新 |
| `Z_DEFAULT_STRATEGY`、`Z_FILTERED`、`Z_HUFFMAN_ONLY`、`Z_RLE`、`Z_FIXED` | 调整 Deflate 压缩策略 |
| `BROTLI_PARAM_QUALITY`、`BROTLI_PARAM_SIZE_HINT` | 在 Brotli `params` 中设置质量或输入大小提示 |
| `BROTLI_OPERATION_PROCESS`、`BROTLI_OPERATION_FLUSH`、`BROTLI_OPERATION_FINISH` | 控制 Brotli 流处理操作 |
| `Z_OK`、`Z_STREAM_END`、`Z_DATA_ERROR` 等 | 表示底层结果或错误类别，实际错误处理应保留并检查 Error 对象 |

## 方法

### 一次性压缩与解压

下表中的异步方法签名均为 `method(buffer[, options], callback)`；`buffer` 可接收字符串或二进制数据，回调形式为 `callback(error, result)`，`result` 是 Buffer。对应 `Sync` 方法省略回调并直接返回 Buffer，失败时抛错。

| 方法组 | 作用 |
|------|------|
| `gzip()` / `gunzip()`，`gzipSync()` / `gunzipSync()` | 一次性 Gzip 压缩与解压 |
| `deflate()` / `inflate()`，`deflateSync()` / `inflateSync()` | 一次性处理带 zlib 包装的 Deflate 数据 |
| `deflateRaw()` / `inflateRaw()`，对应 `Sync` 方法 | 一次性处理不带 zlib 包装的 Raw Deflate 数据 |
| `unzip()` / `unzipSync()` | 自动识别并解压 Gzip 或 zlib 包装的 Deflate 数据 |
| `brotliCompress()` / `brotliDecompress()`，对应 `Sync` 方法 | 一次性 Brotli 压缩与解压 |
| `zstdCompress()` / `zstdDecompress()`，对应 `Sync` 方法 | 较新版本的一次性 Zstd 压缩与解压 |
| `crc32(data[, value])` | 计算 CRC-32，可传入前次结果继续计算；返回无符号 32 位整数 |

### 流式 API

| 方法 | 作用与返回值 |
|------|------|
| `createGzip([options])`、`createGunzip([options])` | 返回 Gzip 压缩或解压 Transform 流 |
| `createDeflate([options])`、`createInflate([options])` | 返回带 zlib 包装的 Deflate 压缩或解压流 |
| `createDeflateRaw([options])`、`createInflateRaw([options])` | 返回 Raw Deflate 压缩或解压流 |
| `createUnzip([options])` | 返回可自动识别 Gzip/Deflate 的解压流 |
| `createBrotliCompress([options])`、`createBrotliDecompress([options])` | 返回 Brotli 转换流 |
| `createZstdCompress([options])`、`createZstdDecompress([options])` | 返回 Zstd 转换流，仅用于提供该 API 的运行时 |
| `zlib.flush([kind, ]callback)` | 把内部缓冲数据尽快刷到输出；`kind` 可指定刷新常量，频繁调用会降低压缩率 |
| `zlib.close([callback])` | 关闭底层句柄；关闭后不要继续操作该流 |
| `zlib.params(level, strategy, callback)` | 动态调整 Deflate 压缩级别和策略，仅适用于支持的压缩流 |
| `zlib.reset()` | 重置压缩或解压流的内部状态，不复用普通业务流时应优先创建新实例 |

流式处理优先用 `pipeline()` 或 `node:stream/promises` 的 Promise 版连接源、压缩流和目的地，而不是只调用 `pipe()`，以便统一处理错误、背压和提前关闭。

### 常用选项

| 选项 | 说明 |
|------|------|
| `level` | Deflate/Gzip 压缩级别，通常配合 `zlib.constants` 使用 |
| `chunkSize` | 内部数据块大小，默认一般为 16 KiB；不是整个输入的大小上限 |
| `windowBits` | 窗口大小相关位数，也会影响部分格式的头部行为，按协议要求设置 |
| `memLevel` | Deflate 内部内存分配级别，在内存与速度之间权衡 |
| `strategy` | Deflate 压缩策略常量 |
| `dictionary` | 预置词典；压缩与解压双方必须使用匹配词典 |
| `maxOutputLength` | 限制最大输出长度，有助于限制异常或不可信输入产生的解压输出 |
| `flush`、`finishFlush` | 设置处理过程中与结束时使用的刷新模式 |
| `params` | Brotli/Zstd 的算法专用参数对象，键使用对应常量 |

### 示例：在内存中流式压缩并解压

```js
import { Buffer } from 'node:buffer';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import {
  constants,
  createGunzip,
  createGzip,
} from 'node:zlib';

const source = Buffer.from('流式压缩与解压。'.repeat(20), 'utf8');
const compressedChunks = [];
const restoredChunks = [];

await pipeline(
  Readable.from([source]),
  createGzip({ level: constants.Z_DEFAULT_COMPRESSION }),
  async (chunks) => {
    for await (const chunk of chunks) {
      compressedChunks.push(chunk); // 逐块收集压缩结果
    }
  },
);

await pipeline(
  Readable.from([Buffer.concat(compressedChunks)]),
  createGunzip(),
  async (chunks) => {
    for await (const chunk of chunks) {
      restoredChunks.push(chunk); // 逐块收集解压结果
    }
  },
);

console.log(Buffer.concat(restoredChunks).equals(source)); // 输出：true
```

## 参考

- Node.js Zlib API：<https://nodejs.org/api/zlib.html>
- 一次性压缩与解压方法：<https://nodejs.org/api/zlib.html#convenience-methods>
- 流式类与基础方法：<https://nodejs.org/api/zlib.html#class-zlibzlibbase>
- 压缩常量：<https://nodejs.org/api/zlib.html#constants>
- Stream Promise 管道：<https://nodejs.org/api/stream.html#streams-promises-api>
