# Buffer：二进制缓冲区

## 引入

::: code-group

```js [ESM]
import { Buffer } from 'node:buffer';

const data = Buffer.from('你好', 'utf8');
console.log(data.toString('utf8')); // 输出：你好
```

```js [CommonJS]
const { Buffer } = require('node:buffer');

const data = Buffer.from('你好', 'utf8');
console.log(data.toString('utf8')); // 输出：你好
```

:::

`Buffer` 也是 Node.js 全局类，可以直接使用；显式从 `node:buffer` 引入能更清楚地表达模块依赖。

## 功能描述

`Buffer` 是 `Uint8Array` 的 Node.js 子类，用于保存固定长度的原始字节，常见于文件、网络数据、加密结果和压缩数据。它适合处理二进制内容，不等同于 JavaScript 字符串；字符串与 Buffer 转换时必须明确编码。

常用字符编码包括 `utf8`、`utf16le`、`latin1`、`ascii`、`hex`、`base64` 和 `base64url`。其中 `utf16le` 也可写成 `ucs2`，`latin1` 也可写成 `binary`，但新代码宜使用含义更准确的名称。

### 弃用构造函数风险

`new Buffer(...)` 和不带 `new` 的 `Buffer(...)` 均已弃用，不应出现在新代码中：

- `new Buffer(size)` 分配的空间未清零，可能带有进程此前使用过的内存内容；在完全覆盖前读取或发送，可能泄露敏感信息。
- 同一个构造函数可接收数字、字符串或数组，类型变化会让“分配空间”和“转换数据”的含义混淆。
- 分别使用 `Buffer.alloc()`、`Buffer.from()` 或经过审慎评估的 `Buffer.allocUnsafe()`，能让分配和转换意图更明确。

`Buffer.allocUnsafe()` 与 `Buffer.allocUnsafeSlow()` 也不会主动清零。只有在随后会完整覆盖全部字节时，才应为了性能使用它们；否则使用会清零的 `Buffer.alloc()`。

### 内存视图与复制

- `Buffer.from(string)`、`Buffer.from(buffer)` 会生成相应数据或副本。
- `Buffer.from(arrayBuffer)`、`buf.subarray()` 和 `buf.slice()` 创建共享内存的视图，修改视图可能影响原数据。
- `Buffer.concat()` 会创建新 Buffer。`buf.buffer` 指向的底层 `ArrayBuffer` 可能比当前视图大，切片时需同时使用 `buf.byteOffset` 和 `buf.length`。

## 属性

| 属性、常量或导出 | 说明 |
|------|------|
| `Buffer` | 核心类，同时作为全局类提供；用于分配、转换和读取字节 |
| `Blob`、`File` | `node:buffer` 提供的二进制大对象与文件对象导出；也可由运行时在全局提供 |
| `Buffer.poolSize` | 快速分配所用内存池的字节大小，一般无需修改 |
| `buf.length` | 当前 Buffer 的字节数，不是字符串的字符数 |
| `buf.buffer` | 底层 `ArrayBuffer`；可能包含当前 Buffer 视图之外的字节 |
| `buf.byteOffset` | 当前视图在底层 `ArrayBuffer` 中的起始字节偏移 |
| `buf[index]` | 读取或设置指定位置的字节，读取结果为 `0` 到 `255` 的整数 |
| `constants.MAX_LENGTH` | 单个 Buffer 实例允许的最大长度，也导出为 `kMaxLength` |
| `constants.MAX_STRING_LENGTH` | 单个字符串允许的最大长度，也导出为 `kStringMaxLength` |
| `INSPECT_MAX_BYTES` | `util.inspect()` 默认展示的 Buffer 最大字节数 |

## 方法

### 静态方法与模块函数

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `Buffer.alloc(size[, fill[, encoding]])` | 创建已清零的 Buffer，也可用指定值填充 | `size` 为字节数；返回新 Buffer |
| `Buffer.allocUnsafe(size)` | 快速分配未清零空间，小尺寸分配通常使用内存池 | `size` 为字节数；返回 Buffer，使用前必须完整覆盖 |
| `Buffer.allocUnsafeSlow(size)` | 分配未清零且不使用内存池的空间 | 返回 Buffer，同样不能直接读取旧内容 |
| `Buffer.from(string[, encoding])` | 按编码把字符串转换为字节 | 返回新 Buffer，默认编码为 `utf8` |
| `Buffer.from(array)`、`Buffer.from(buffer)` | 从字节数组或已有 Buffer 创建副本 | 返回新 Buffer，不与源 Buffer 共享数据 |
| `Buffer.from(arrayBuffer[, byteOffset[, length]])` | 在已有 `ArrayBuffer` 上创建视图 | 返回共享底层内存的 Buffer |
| `Buffer.byteLength(string[, encoding])` | 计算字符串编码后的字节数 | 返回数字，不必先分配 Buffer |
| `Buffer.concat(list[, totalLength])` | 按顺序拼接 Buffer 列表 | 返回新 Buffer；已知总长度时传入可减少计算 |
| `Buffer.compare(buf1, buf2)` | 按字节比较两个 Buffer | 返回负数、`0` 或正数，可用于排序 |
| `Buffer.isBuffer(value)` | 判断值是否为 Buffer | 返回布尔值 |
| `Buffer.isEncoding(encoding)` | 判断是否支持指定编码名称 | 返回布尔值 |
| `Buffer.copyBytesFrom(view[, offset[, length]])` | 从 `TypedArray` 或 `DataView` 复制字节 | 返回独立的新 Buffer |
| `transcode(source, fromEnc, toEnc)` | 在支持的字符编码之间转换字节 | 返回新 Buffer；依赖当前运行时的 ICU 能力 |

### Buffer 实例方法

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `buf.toString([encoding[, start[, end]]])` | 把指定字节范围解码为字符串 | 返回字符串，默认编码为 `utf8` |
| `buf.toJSON()` | 生成 JSON 可表示的字节数据 | 返回 `{ type: 'Buffer', data: [...] }` 结构 |
| `buf.equals(otherBuffer)` | 判断字节内容是否完全相同 | 返回布尔值 |
| `buf.compare(target[, ...ranges])` | 与目标 Buffer 比较字节顺序 | 返回负数、`0` 或正数 |
| `buf.copy(target[, targetStart[, sourceStart[, sourceEnd]]])` | 把字节复制到目标 Buffer | 返回实际复制的字节数 |
| `buf.fill(value[, offset[, end]][, encoding])` | 用字节、字符串或 Buffer 填充范围 | 返回当前 Buffer，原内容会被修改 |
| `buf.includes(value[, byteOffset][, encoding])` | 查找是否包含指定值 | 返回布尔值 |
| `buf.indexOf(value[, byteOffset][, encoding])`、`buf.lastIndexOf(value[, byteOffset][, encoding])` | 查找值首次或最后出现的位置 | `value` 是要查找的字节、字符串或 Buffer；返回字节索引，未找到时为 `-1` |
| `buf.subarray([start[, end]])` | 创建指定范围的共享内存视图 | 返回 Buffer；推荐用它表达切片意图 |
| `buf.slice([start[, end]])` | 创建共享内存切片 | 返回 Buffer，行为与 `subarray()` 相近 |
| `buf.write(string[, offset[, length]][, encoding])` | 从指定偏移写入编码后的字符串 | 返回实际写入的字节数 |
| `buf.readUInt8()`、`buf.readUInt16LE()` 等 | 读取无符号整数；整数方法提供 LE/BE 变体 | 偏移省略时为 `0`，返回数字 |
| `buf.readInt8()`、`buf.readInt32BE()` 等 | 读取有符号整数 | 按方法位宽和字节序返回数字 |
| `buf.readBigUInt64LE()`、`buf.readBigInt64BE()` 等 | 读取 64 位整数 | 返回 `bigint`，也有相反字节序变体 |
| `buf.readFloatLE()`、`buf.readDoubleBE()` 等 | 读取浮点数 | 返回数字，并提供 LE/BE 变体 |
| `buf.writeUInt*()`、`buf.writeInt*()` | 按指定位宽和字节序写入整数 | 传入数值与可选偏移，返回下一写入位置的偏移 |
| `buf.writeBigUInt64*()`、`buf.writeBigInt64*()` | 写入 64 位 `bigint` | 返回下一写入位置的偏移 |
| `buf.writeFloat*()`、`buf.writeDouble*()` | 写入浮点数 | 返回下一写入位置的偏移 |
| `buf.swap16()`、`buf.swap32()`、`buf.swap64()` | 按 16、32 或 64 位分组交换字节序 | 原地修改并返回当前 Buffer，长度必须整除分组大小 |
| `buf.entries()`、`buf.keys()`、`buf.values()` | 迭代索引与字节 | 返回相应迭代器 |

方法名中的 `LE`、`BE` 分别表示小端序和大端序。解析网络协议或文件格式时，应严格按照格式规定选择字节序与位宽。

### 示例：编码、拼接与共享视图

```js
import { Buffer } from 'node:buffer';

const text = '你好';
console.log(Buffer.byteLength(text, 'utf8')); // 输出：6，UTF-8 中每个汉字占 3 字节

const combined = Buffer.concat([
  Buffer.from('AI', 'utf8'),
  Buffer.from('学习', 'utf8'),
]);
console.log(combined.toString('utf8')); // 输出：AI学习

const prefix = combined.subarray(0, 2); // 与前两个字节共享内存
prefix.write('ML', 'utf8'); // 原地覆盖 AI
console.log(combined.toString('utf8')); // 输出：ML学习
```

## 参考

- Node.js Buffer API：<https://nodejs.org/api/buffer.html>
- Buffer 分配方式与未初始化内存风险：<https://nodejs.org/api/buffer.html#bufferfrom-bufferalloc-and-bufferallocunsafe>
- 已弃用的 Buffer 构造函数：<https://nodejs.org/api/buffer.html#new-buffersize>
- Buffer 支持的字符编码：<https://nodejs.org/api/buffer.html#buffers-and-character-encodings>
