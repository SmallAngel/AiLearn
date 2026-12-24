# StringDecoder：按字符边界解码字节

## 引入

::: code-group

```js [ESM]
import { StringDecoder } from 'node:string_decoder';
import { Buffer } from 'node:buffer';

const decoder = new StringDecoder('utf8');
console.log(decoder.write(Buffer.from('你好'))); // 输出：你好
console.log(decoder.end()); // 输出：空字符串
```

```js [CommonJS]
const { StringDecoder } = require('node:string_decoder');
const { Buffer } = require('node:buffer');

const decoder = new StringDecoder('utf8');
console.log(decoder.write(Buffer.from('你好'))); // 输出：你好
console.log(decoder.end()); // 输出：空字符串
```

:::

## 功能描述

`node:string_decoder` 用于把连续到达的字节块解码为字符串，同时保留 UTF-8、UTF-16 等多字节字符的边界。

如果一个完整字符的字节被拆到两个 Buffer 中，分别调用 `buf.toString()` 可能产生替换字符。`StringDecoder.write()` 会把末尾不完整的字节暂存在内部缓冲区，等后续字节补齐后再输出完整字符。

- 适合网络分包、文件流和自定义字节协议等“数据块边界不等于字符边界”的场景。
- 完整 Buffer 只需一次解码时，直接使用 `buf.toString(encoding)` 更简单。
- 它只负责按既定编码解码，不负责检测编码，也不把一种原始字节编码转换成另一种编码。
- 编码通过构造函数指定，默认为 `utf8`；常见选择有 `utf8`、`utf16le` 和 `latin1`，具体名称与 Buffer 编码支持保持一致。
- 自 Node.js 8.0.0 起，连续无效字节产生的替换规则有所调整，每个无效字符使用一个替换字符，而不是每个字节一个。

## 属性

模块没有独立的公开常量或配置属性，核心导出只有 `StringDecoder` 类。实例用于暂存跨块字节的内部缓冲区不是公开业务属性，不应直接读取或修改；需要末尾数据时通过 `end()` 取回解码结果。

## 方法

| 方法 | 作用 | 必要参数与返回值 |
|------|------|------|
| `new StringDecoder([encoding])` | 创建指定字符编码的解码器 | `encoding` 可省略，默认 `utf8`；返回解码器实例 |
| `stringDecoder.write(buffer)` | 解码一个数据块，并暂存末尾不完整的多字节字符 | 接收字符串、Buffer、TypedArray 或 DataView；返回已完整解码的字符串，可能为空字符串 |
| `stringDecoder.end([buffer])` | 可选地写入最后一块，再取出内部剩余数据 | 返回剩余解码字符串；末尾字节仍不完整时用对应编码的替换字符代替 |

调用 `end()` 不代表实例永久关闭。官方 API 允许之后把同一个解码器用于新的输入；但一个实例应始终按构造时确定的编码使用。

### 示例：欧元符号被拆成三个字节块

```js
import { StringDecoder } from 'node:string_decoder';
import { Buffer } from 'node:buffer';

const decoder = new StringDecoder('utf8');

console.log(decoder.write(Buffer.from([0xe2]))); // 输出：""，首字节暂存
console.log(decoder.write(Buffer.from([0x82]))); // 输出：""，继续等待第三字节
console.log(decoder.end(Buffer.from([0xac]))); // 输出：€，字符已补齐
```

如果前两次改为直接对单字节 Buffer 调用 `toString('utf8')`，每一块都无法独立表示完整字符；StringDecoder 避免了这种按数据块强行解码的问题。

## 参考

- Node.js StringDecoder API：<https://nodejs.org/api/string_decoder.html>
- `StringDecoder.write()`：<https://nodejs.org/api/string_decoder.html#stringdecoderwritebuffer>
- `StringDecoder.end()`：<https://nodejs.org/api/string_decoder.html#stringdecoderendbuffer>
- Buffer 字符编码：<https://nodejs.org/api/buffer.html#buffers-and-character-encodings>
