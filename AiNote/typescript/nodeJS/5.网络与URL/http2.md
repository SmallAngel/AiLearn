# node:http2

## 引入

::: code-group

```js [ESM]
import * as http2 from 'node:http2';

console.log(http2.constants.HTTP2_HEADER_PATH); // 输出：:path
```

```js [CommonJS]
const http2 = require('node:http2');

console.log(http2.constants.HTTP2_HEADER_PATH); // 输出：:path
```

:::

## 功能描述

`node:http2` 从 Node.js 8.4.0 起提供，Node.js 10.10.0 起稳定。它实现 HTTP/2 的帧、流、会话、流量控制和多路复用，不是 `node:http` 的传输层替换开关。

| 维度 | Core API（核心 API） | Compatibility API（兼容 API） |
| --- | --- | --- |
| 主要对象 | `Http2Session`、`Http2Stream`、`ClientHttp2Stream`、`ServerHttp2Stream` | `Http2ServerRequest`、`Http2ServerResponse` |
| 入口 | 服务端 `'stream'`；客户端 `session.request()` | `createServer(options, handler)` 或服务端 `'request'` |
| 头部 | 直接使用 `:method`、`:path`、`:status` 等伪头部 | 尽量模仿 `node:http` 的 `method`、`url`、`statusCode`、`setHeader()` 等接口 |
| 适用场景 | 需要精确管理会话、流、GOAWAY、PING、SETTINGS 或推送 | 将已有 HTTP/1 风格处理函数迁移到 HTTP/2 |
| 兼容性边界 | 不追求与 HTTP/1 API 兼容 | 只是相似，不是完全可互换；仍须理解 HTTP/2 的连接与流模型 |

- 一个 `Http2Session` 对应一条 HTTP/2 连接，并关联一个 `net.Socket` 或 `tls.TLSSocket`；Socket 或 Session 任一方销毁都会使另一方销毁。
- 一个会话中可并行存在多个 `Http2Stream`。关闭单条流不等于关闭会话，关闭会话则会影响其中全部流。
- HTTP/2 头部名称必须小写，伪头部以 `:` 开头；不要发送 `Connection`、`Keep-Alive`、`Transfer-Encoding` 等 HTTP/1 连接级头部。
- `createServer()` 创建明文 h2c 服务，适用于支持 HTTP/2 prior knowledge 的客户端。浏览器通常要求基于 TLS 的 HTTP/2，应使用 `createSecureServer()` 和 ALPN。
- `createSecureServer()` 默认 `allowHTTP1: false`。设为 `true` 可在 TLS 端口上兼容 HTTP/1.1 回退，但不会让明文 h2c 自动支持普通 HTTP/1.1。
- Core API 与 Compatibility API 可以观察同一底层对象；不要同时用 `'stream'` 和 `'request'` 对同一消息重复响应。

## 属性

### 模块属性与重要导出

| 属性或导出 | 类型 | 说明 |
| --- | --- | --- |
| `http2.constants` | 对象 | 包含伪头部、常规头部、方法、SETTINGS、错误码等常量。常用 `HTTP2_HEADER_*`、`HTTP2_METHOD_*`、`NGHTTP2_*`。 |
| `http2.sensitiveHeaders` | `symbol` | 在头部对象上标记不应进入 HPACK 索引的敏感字段，例如授权信息。 |
| `http2.Http2ServerRequest` | 类 | 兼容 API 的请求对象，继承 `stream.Readable`。 |
| `http2.Http2ServerResponse` | 类 | 兼容 API 的响应对象，继承 `Stream`，提供类似 `ServerResponse` 的可写响应接口。 |
| `Http2Session` / `ClientHttp2Session` / `ServerHttp2Session` | 核心对象类型 | 由 `connect()` 或服务端创建，不应由业务代码直接构造。 |
| `Http2Stream` / `ClientHttp2Stream` / `ServerHttp2Stream` | 核心流类型 | 表示单个 HTTP/2 请求响应流，是 `Duplex`。 |
| `Http2Server` / `Http2SecureServer` | 服务端类型 | 分别由 `createServer()` / `createSecureServer()` 返回，监听方法来自底层 Net / TLS 服务。 |

### 会话与流的常用属性

| 属性 | 说明 |
| --- | --- |
| `session.type` | 区分客户端或服务端会话。 |
| `session.socket` | 关联的 `net.Socket` 或 `tls.TLSSocket`。 |
| `session.encrypted` / `session.alpnProtocol` | 是否加密 / 协商出的 ALPN 协议。 |
| `session.localSettings` / `session.remoteSettings` | 本地当前设置 / 对端最近确认的设置。 |
| `session.pendingSettingsAck` | 是否仍在等待对端确认 SETTINGS。 |
| `session.connecting` / `session.closed` / `session.destroyed` | 是否正在连接 / 是否已关闭 / 是否已销毁；三种状态不能混用。 |
| `stream.id` | 流在所属会话中的数值 ID。 |
| `stream.session` | 流所属会话；会话关闭后不应再尝试创建业务流。 |
| `stream.state` | 权重、流量控制窗口、本地和对端窗口等流状态快照。 |
| `stream.pending` / `stream.closed` / `stream.destroyed` | 是否尚未分配流 ID / 是否已关闭 / 是否已销毁。 |
| `stream.rstCode` | 关闭时的 HTTP/2 RST_STREAM 错误码；尚未关闭时通常仍为默认值。 |
| `stream.endAfterHeaders` | 是否只发送头部而不发送正文。 |
| `stream.sentHeaders` / `stream.sentTrailers` | 已发送主头部 / Trailer；客户端收到的头部通过事件交付。 |
| `request.stream` / `response.stream` | 兼容 API 对象对应的底层 `ServerHttp2Stream`，可进入 Core API 做精细控制。 |

## 方法

### 模块方法

| 方法 | 作用 | 必要参数、返回值与事件边界 |
| --- | --- | --- |
| `http2.createServer([options][, onRequestHandler])` | 创建明文 `Http2Server`。 | 返回 `Http2Server`；处理器使用兼容 API，注册为 `'request'`。Core API 可监听 `'stream'`。 |
| `http2.createSecureServer(options[, onRequestHandler])` | 创建 TLS HTTP/2 服务端。 | `options` 需要 `key`、`cert` 等 TLS 身份材料；可设置 `allowHTTP1`；返回 `Http2SecureServer`。 |
| `http2.connect(authority[, options][, listener])` | 创建客户端会话。 | `authority` 为 `http://...` 或 `https://...`；返回 `ClientHttp2Session`；监听器注册一次 `'connect'`。仍需调用 `session.request()` 创建请求。 |
| `http2.getDefaultSettings()` | 返回当前 Node.js 的默认 HTTP/2 SETTINGS 对象。 | 返回新对象，不代表某个现有会话已经协商出的远端设置。 |
| `http2.getPackedSettings([settings])` | 把 SETTINGS 对象编码为 `Buffer`。 | 用于协议层传输或测试，普通服务开发很少需要。 |
| `http2.getUnpackedSettings(buf)` | 将打包的 SETTINGS 解码为对象。 | 输入长度或内容非法时抛错。 |
| `http2.performServerHandshake(socket[, options])` | 在已接受的 Net / TLS Socket 上执行 HTTP/2 服务端握手。 | 返回 `ServerHttp2Session`；适合接管连接等高级场景。 |

### `Http2Session`

| 方法 | 作用与返回值 | 事件及生命周期边界 |
| --- | --- | --- |
| `session.request(headers[, options])` | 在客户端会话创建请求流，返回 `ClientHttp2Stream`。 | 常用 `:path`、`:method`；请求写完要 `end()`。只能在客户端会话调用，且会话必须仍可使用。 |
| `session.settings(settings[, callback])` | 提交 SETTINGS 更新。 | 回调在对端确认后执行；不要把调用返回当成设置已经生效。 |
| `session.ping([payload, ]callback)` | 发送 PING，返回是否成功排队发送。 | `payload` 必须为 8 字节；回调 `(error, duration, payload)` 报告往返结果。 |
| `session.goaway([code[, lastStreamID[, opaqueData]]])` | 发送 GOAWAY，通知对端停止创建新流。 | 不会立即销毁已经存在的流。 |
| `session.close([callback])` | 优雅关闭会话。 | 停止新流并发送 GOAWAY，已有流可继续结束；完全关闭后触发 `'close'`。 |
| `session.destroy([error][, code])` | 立即销毁会话及全部流。 | 关联 Socket 也会销毁；传错误会触发 `'error'`，随后 `'close'`。 |
| `session.setTimeout(msecs, callback)` | 设置会话不活跃超时。 | 触发 `'timeout'` 但不自动关闭；回调是必需的。 |
| `session.ref()` / `session.unref()` | 控制底层 Socket 对事件循环的保活。 | 不改变协议状态。 |
| `server.updateSettings([settings])` | 更新服务端的 HTTP/2 设置。 | 与单个会话的 `session.settings()` 不同，应区分服务级配置和连接级状态。 |

### `Http2Stream`

| 方法 | 作用与返回值 | 事件及生命周期边界 |
| --- | --- | --- |
| `stream.respond([headers[, options]])` | 服务端发送响应头，通常在 `:status` 中给出状态码。 | `waitTrailers: true` 时，结束阶段触发 `'wantTrailers'`，再调用 `sendTrailers()`。 |
| `stream.additionalHeaders(headers)` | 服务端发送额外的信息响应头。 | 不是最终响应头；最终响应仍由 `respond()` 给出。 |
| `stream.sendTrailers(headers)` | 发送响应 Trailer。 | 必须在 `respond({ waitTrailers: true })` 后按事件流程调用，不能在正文结束后随意追加。 |
| `stream.pushStream(headers[, options], callback)` | 服务端创建推送流，回调接收 `(error, pushStream, headers)`。 | 对端可禁用推送；现代浏览器支持情况不能按旧版 Server Push 方案假设。 |
| `stream.write(chunk[, encoding][, callback])` / `stream.end(...)` | 写入 / 结束流的可写侧。 | `write()` 返回背压布尔值；`'finish'` 只对应可写侧，完整请求还要观察对端事件。 |
| `stream.close([code][, callback])` | 用 RST_STREAM 关闭当前流。 | 默认错误码为 `NGHTTP2_NO_ERROR`；只关闭当前流，不销毁整个会话。 |
| `stream.destroy([error][, code])` | 销毁当前流。 | 最终触发 `'close'`；必须监听 `'error'`。 |
| `stream.setTimeout(msecs, callback)` | 设置流的不活跃超时。 | 只触发 `'timeout'`，不会自动调用 `close()` 或 `destroy()`。 |

`Http2Server` / `Http2SecureServer` 的 `listen()`、`address()`、`close()` 和 `setTimeout()` 来自其 Net / TLS 基础。HTTP/2 服务端的 `close()` 会停止新连接并关闭活动会话；若需要保证业务流完成，应结合 `session.close()`、GOAWAY 和应用退出等待策略，而不是把强制 `destroy()` 当作优雅停机。

### Compatibility API 方法

| 对象与方法 | 作用与关键边界 |
| --- | --- |
| `request.destroy([error])` | 销毁对应请求流；传错误会触发 `'error'`。 |
| `request.setTimeout(msecs, callback)` | 对流设置超时，只触发事件，不自动关闭。 |
| `response.setHeader(name, value)` / `getHeader(name)` / `removeHeader(name)` | 操作待发送头部；`headersSent` 后不能再修改。 |
| `response.writeHead(statusCode[, statusMessage][, headers])` | 设置 `:status` 并发送头部；HTTP/2 没有 HTTP/1 状态行中的原因短语。 |
| `response.write(chunk[, encoding][, callback])` / `response.end(...)` | 流式写入和结束响应；`write()` 的返回值仍用于背压。 |
| `response.addTrailers(headers)` | 按兼容 API 添加 Trailer；不要绕过底层流状态随意发送。 |
| `response.createPushResponse(headers, callback)` | 创建兼容风格的推送响应；同样受对端推送设置限制。 |
| `response.setTimeout(msecs[, callback])` | 对底层流设置不活跃超时。 |

### 核心事件边界

| 对象与事件 | 触发时机与注意事项 |
| --- | --- |
| `clientSession: 'connect'` | 客户端会话与 Socket 已建立，可开始创建请求流。 |
| `session: 'stream'` | 对端创建新流；服务端 Core API 的主要入口，参数为 `(stream, headers, flags)`。 |
| `session: 'remoteSettings'` / `'localSettings'` | 收到对端设置 / 本地设置获得确认；不要混为同一方向。 |
| `session: 'goaway'` | 对端要求停止新流；应停止提交新请求，并按 `lastStreamID` 判断受影响范围。 |
| `session: 'ping'` | 收到对端 PING；协议栈会处理协议响应，该事件用于观测。 |
| `session: 'frameError'` / `'error'` / `'close'` | 帧级错误 / 会话错误 / 会话最终关闭；未监听 `'error'` 会造成未捕获异常。 |
| `clientStream: 'response'` | 收到最终响应头，参数为 `(headers, flags)`；随后正文仍通过 `'data'` 和 `'end'` 读取。 |
| `clientStream: 'headers'` / `'push'` | 收到额外头部 / 服务端推送；不要当作普通最终 `'response'`。 |
| `stream: 'trailers'` / `'wantTrailers'` | 收到对端 Trailer / 本地可以发送 Trailer。 |
| `stream: 'aborted'` / `'close'` | 流异常中止 / 流生命周期收尾；`'close'` 不代表会话也已关闭。 |
| `server: 'request'` | 兼容 API 入口，参数为 `(Http2ServerRequest, Http2ServerResponse)`。 |
| `server: 'session'` / `'sessionError'` | 新会话建立 / 会话层错误；底层监听失败还要监听服务端的 `'error'`。 |
| `'timeout'` | 会话或流不活跃；不会自动销毁对象。 |

## 示例：本机 h2c 核心 API

保存为 `http2-demo.mjs` 后可直接运行。示例使用明文 HTTP/2 prior knowledge，仅监听本机回环地址。

```js
import * as http2 from 'node:http2';

const { HTTP2_HEADER_PATH, HTTP2_HEADER_METHOD, HTTP2_METHOD_GET } =
  http2.constants;

const server = http2.createServer();
server.on('stream', (stream, headers) => {
  stream.respond({
    ':status': 200,
    'content-type': 'text/plain; charset=utf-8',
  });
  stream.end(`请求路径：${headers[':path']}\n`);
});
server.on('error', (error) => console.error('服务端错误：', error.message));

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const client = http2.connect(`http://127.0.0.1:${port}`);
  client.on('error', (error) => console.error('会话错误：', error.message));

  const request = client.request({
    [HTTP2_HEADER_METHOD]: HTTP2_METHOD_GET,
    [HTTP2_HEADER_PATH]: '/hello',
  });
  request.setEncoding('utf8');
  request.on('response', (headers) => {
    console.log('状态码：', headers[':status']); // 输出：状态码：200
  });
  request.on('data', (chunk) => process.stdout.write(chunk));
  request.on('end', () => {
    client.close(); // 流结束后优雅关闭会话
    server.close();
  });
  request.on('error', (error) => {
    console.error('流错误：', error.message);
    client.destroy();
    server.close();
  });
  request.end();
});
```

## 参考

- Node.js HTTP/2 API：<https://nodejs.org/api/http2.html>
- Core API：<https://nodejs.org/api/http2.html#core-api>
- Compatibility API：<https://nodejs.org/api/http2.html#compatibility-api>
- `Http2Session`：<https://nodejs.org/api/http2.html#class-http2session>
- `Http2Stream`：<https://nodejs.org/api/http2.html#class-http2stream>
- HTTP/2 常量：<https://nodejs.org/api/http2.html#http2constants>
