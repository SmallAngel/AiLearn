# node:http

## 引入

::: code-group

```js [ESM]
import * as http from 'node:http';

console.log(http.STATUS_CODES[200]); // 输出：OK
```

```js [CommonJS]
const http = require('node:http');

console.log(http.STATUS_CODES[200]); // 输出：OK
```

:::

## 功能描述

`node:http` 提供稳定的 HTTP/1.x 客户端与服务端实现，负责消息解析、头部处理、连接管理和流式正文传输，不自带路由、中间件、JSON 解析或 Cookie 会话等应用层能力。

- `IncomingMessage` 是可读流：服务端用它读取请求，客户端用它读取响应。
- `ClientRequest` 与 `ServerResponse` 是可写流：分别用于发送客户端请求正文和服务端响应正文。
- 解析后的头部名称会转为小写，头部值保持原样；`headers` 会合并重复值，需要保留原始顺序时使用 `rawHeaders`。
- 接口不会主动缓存完整请求或响应。业务代码若用字符串拼接收集正文，应自行限制大小并处理背压。
- Node.js 19 起，`http.globalAgent` 默认启用 Keep-Alive；自行 `new Agent()` 得到的实例仍按其构造选项工作。
- 普通客户端请求也可使用全局 `fetch`；需要精细控制 Agent、底层 Socket、Upgrade 或流式写入时，再直接使用 `node:http`。

## 属性

### 模块属性与重要导出

| 属性或导出 | 类型 | 说明 |
| --- | --- | --- |
| `http.METHODS` | `string[]` | 当前 HTTP 解析器支持的方法名列表，不代表服务端已自动实现这些方法。 |
| `http.STATUS_CODES` | 对象 | HTTP 状态码到标准原因短语的映射，例如 `STATUS_CODES[404] === 'Not Found'`。 |
| `http.globalAgent` | `http.Agent` | 未指定 `agent` 时客户端请求使用的全局 Agent；修改它会影响后续默认请求。 |
| `http.maxHeaderSize` | `number` | 当前运行时允许的最大 HTTP 头部总字节数，只读。 |
| `http.Agent` | 类 | 管理连接复用、空闲 Socket 和排队请求。 |
| `http.Server` | 类 | HTTP 服务端，继承 `net.Server`。 |
| `http.ClientRequest` | 类 | 客户端请求，继承 `OutgoingMessage`，同时是可写流。 |
| `http.IncomingMessage` | 类 | 服务端请求与客户端响应共用的可读消息对象。 |
| `http.ServerResponse` / `http.OutgoingMessage` | 类 | 服务端响应及其发送消息基类。 |

### 常用实例属性

| 对象与属性 | 说明 |
| --- | --- |
| `server.requestTimeout` | 接收完整请求的超时毫秒数，默认 `300000`；设为 `0` 表示禁用。 |
| `server.headersTimeout` | 接收完整头部的超时毫秒数，默认取 `requestTimeout` 与 `60000` 中的较小值；有效值不能超过非零的 `requestTimeout`。 |
| `server.keepAliveTimeout` | 响应完成后等待下一请求的毫秒数，默认 `5000`。 |
| `server.timeout` | Socket 不活跃超时，默认 `0`（不自动超时）；触发 `'timeout'` 后仍需代码决定如何处理连接。 |
| `server.maxHeadersCount` | 单个消息最多解析的头部数量，默认 `1000`，`0` 表示不限制。 |
| `server.listening` | 是否已处于监听状态。 |
| `request.method` / `request.url` | 服务端 `IncomingMessage` 的请求方法与原始目标；`url` 通常只含路径和查询串，不是完整绝对 URL。 |
| `request.headers` / `request.rawHeaders` | 解析后的头部对象 / 原始名称与值交替排列的数组。 |
| `request.httpVersion` / `request.complete` | HTTP 版本字符串 / 是否已接收并解析完整消息。 |
| `response.statusCode` | 客户端响应状态码；未收到响应前为 `undefined`。 |
| `response.trailers` / `response.rawTrailers` | 客户端响应末尾的 Trailer，通常在 `'end'` 后才能完整读取。 |
| `res.statusCode` / `res.statusMessage` | 待发送响应的状态码与原因短语，应在发送头部前设置。 |
| `res.headersSent` | 头部是否已经发送；为 `true` 后不能再可靠地修改状态行或头部。 |
| `res.socket` / `message.socket` | 关联的底层 Socket；连接提前断开时可能为 `null`。 |
| `agent.maxSockets` / `agent.maxTotalSockets` | 每个源站的最大连接数 / Agent 的总连接数上限；默认均为 `Infinity`。 |
| `agent.maxFreeSockets` | 开启 Keep-Alive 时每个源站保留的最大空闲 Socket 数，默认 `256`。 |
| `agent.sockets` / `agent.freeSockets` / `agent.requests` | 按源站分组的活动连接、空闲连接与等待连接的请求，主要用于诊断。 |

## 方法

### 模块方法

| 方法 | 作用 | 必要参数、返回值与边界 |
| --- | --- | --- |
| `http.createServer([options][, requestListener])` | 创建 HTTP 服务端。 | `requestListener(request, response)` 会注册为 `'request'` 监听器；返回 `http.Server`，仍需调用 `listen()`。 |
| `http.request(url[, options][, callback])` | 创建客户端请求。 | `url` 可为字符串或 `URL`；`callback(response)` 注册一次 `'response'` 监听器；返回 `ClientRequest`，必须调用 `req.end()` 才会完成发送。 |
| `http.get(url[, options][, callback])` | 发起 GET 请求。 | 默认方法为 GET，返回 `ClientRequest`；内部自动调用 `end()`，调用方不要再次结束请求。 |
| `http.validateHeaderName(name)` | 校验头部名称。 | 非法时抛出 `TypeError`，合法时返回 `undefined`。 |
| `http.validateHeaderValue(name, value)` | 校验指定头部的值。 | 值为 `undefined` 或含非法字符时抛错；不会校验业务语义。 |
| `http.setMaxIdleHTTPParsers(max)` | 调整全进程共享的空闲 HTTP 解析器上限。 | `max` 为非负整数；属于连接池与内存调优手段，通常无需修改。 |

### `http.Server`

| 方法 | 作用与返回值 | 事件及关闭边界 |
| --- | --- | --- |
| `server.listen(port[, host][, callback])` | 监听 TCP 端口；也支持 `listen(options)`、`listen(path)` 和已有句柄。返回 `server`。 | 成功监听后触发 `'listening'`；端口占用等错误触发 `'error'`，不要只靠回调捕获。 |
| `server.address()` | 返回绑定地址对象 `{ address, family, port }`，IPC 时返回路径字符串。 | 尚未监听时返回 `null`；端口传 `0` 后可在这里读取系统分配的实际端口。 |
| `server.close([callback])` | 停止接收新连接，并等待需要结束的现有连接。返回 `server`。 | 关闭完成后触发 `'close'` 并执行回调；它不等于强制销毁所有活动 Socket。 |
| `server.closeAllConnections()` | 立即销毁此 HTTP 服务跟踪的全部活动及空闲连接。 | 应在 `close()` 之后调用，避免关闭与新建连接竞争；不是正常优雅退出的默认动作。 |
| `server.closeIdleConnections()` | 仅关闭当前空闲连接。 | 不终止正在处理的请求。 |
| `server.setTimeout([msecs][, callback])` | 设置 Socket 不活跃超时，返回 `server`。 | 只触发 `'timeout'`；若不显式销毁连接，连接不会仅因此自动断开。 |
| `server.getConnections(callback)` | 通过 `callback(error, count)` 获取当前连接数。 | 统计的是服务端跟踪的连接，不是请求数。 |
| `server.ref()` / `server.unref()` | 恢复 / 取消服务端句柄对事件循环的保活，返回 `server`。 | `unref()` 后，若没有其他活动句柄，进程可以退出。 |

### `http.ClientRequest`

| 方法 | 作用与返回值 | 事件及生命周期边界 |
| --- | --- | --- |
| `req.write(chunk[, encoding][, callback])` | 写入请求正文。返回布尔值，表示内部缓冲区是否仍可继续接收数据。 | 返回 `false` 时等待 `'drain'` 再继续，不能把它理解成写入失败。 |
| `req.end([data[, encoding]][, callback])` | 写入最后一段数据并结束可写侧，返回 `req`。 | 数据全部交给系统后触发 `'finish'`；这不代表已经收到响应。 |
| `req.flushHeaders()` | 立即刷新已设置的头部，不结束请求正文。 | 适合先发头部再逐步写正文。 |
| `req.destroy([error])` | 销毁请求及其 Socket，返回 `req`。 | 后续触发 `'close'`；传入错误时还会有 `'error'`，必须提供错误监听器。 |
| `req.setTimeout(timeout[, callback])` | 给底层 Socket 设置不活跃超时，返回 `req`。 | 触发 `'timeout'` 但不自动中止；通常在监听器中调用 `req.destroy()`。 |
| `req.setNoDelay([noDelay])` / `req.setSocketKeepAlive([enable][, initialDelay])` | 调整底层 TCP 的 Nagle 算法与 Keep-Alive。 | 属于传输层设置，不是 HTTP 请求超时。 |
| `req.abort()` | 旧版中止请求接口。 | 已弃用，使用 `destroy()` 或请求选项中的 `AbortSignal`。 |

### `http.ServerResponse`

| 方法 | 作用与返回值 | 关键边界 |
| --- | --- | --- |
| `res.statusCode = code` / `res.writeHead(statusCode[, statusMessage][, headers])` | 设置状态码，或一次性写入状态行与头部。`writeHead()` 返回 `res`。 | 必须在首次 `write()`、`flushHeaders()` 或 `end()` 发送头部前调用。 |
| `res.setHeader(name, value)` / `res.getHeader(name)` / `res.removeHeader(name)` | 设置、读取或移除待发送头部。 | 头部名称大小写不敏感；`headersSent` 后再设置会抛错。 |
| `res.write(chunk[, encoding][, callback])` | 写入响应正文，返回布尔背压信号。 | 首次调用可能隐式发送头部；返回 `false` 时等待 `'drain'`。 |
| `res.end([data[, encoding]][, callback])` | 结束响应，返回 `res`。 | `'finish'` 表示数据已交给操作系统，不表示客户端已处理；中断时可能先出现 `'close'`。 |
| `res.flushHeaders()` | 立即发送头部，不结束正文。 | 发送后不能再用 `setHeader()` 修改头部。 |
| `res.addTrailers(headers)` | 添加分块响应末尾的 Trailer。 | 需预先声明 `Trailer` 头，并使用分块传输；客户端在响应 `'end'` 后读取。 |
| `res.setTimeout(msecs[, callback])` | 设置响应 Socket 的不活跃超时。 | 只产生 `'timeout'`，超时后的断开动作由代码决定。 |

### `http.IncomingMessage` 与 `http.Agent`

| 方法 | 作用与返回值 | 关键边界 |
| --- | --- | --- |
| `message.pause()` / `message.resume()` | 暂停 / 恢复流式读取，返回可读流。 | 不消费请求或响应正文会阻碍连接按预期复用；不需要正文时可调用 `resume()` 丢弃数据。 |
| `message.setEncoding(encoding)` | 让 `'data'` 提供解码后的字符串。 | 多字节字符解码按流边界处理；二进制数据不要调用。 |
| `message.destroy([error])` | 销毁消息与相关连接，返回消息对象。 | 传错误会触发 `'error'`；随后由 `'close'` 表示收尾。 |
| `message.setTimeout(msecs[, callback])` | 对关联 Socket 设置不活跃超时。 | `'timeout'` 不是自动销毁。 |
| `agent.createConnection(options[, callback])` | 创建新 Socket，通常只在自定义 Agent 时覆盖。 | 默认返回 `net.Socket`；自定义实现仍须遵守 Agent 的连接回调约定。 |
| `agent.keepSocketAlive(socket)` / `agent.reuseSocket(socket, request)` | 决定 Socket 是否保留，以及把空闲 Socket 重新分配给请求。 | 主要用于自定义连接池，普通业务通常不直接调用。 |
| `agent.destroy()` | 销毁 Agent 管理的 Socket。 | 会使相关请求失败；共享 `globalAgent` 时要评估全局影响。 |
| `agent.getName([options])` | 返回连接池键。 | 默认包含主机、端口等信息；自定义 Agent 可覆盖以改变分组策略。 |

### 核心事件边界

| 对象与事件 | 触发时机与注意事项 |
| --- | --- |
| `server: 'request'` | 收到可处理的请求并提供 `(request, response)`；`Expect: 100-continue` 等特殊情况可能先走 `'checkContinue'` / `'checkExpectation'`。 |
| `server: 'clientError'` | 客户端消息解析失败等连接级错误；提供 `(error, socket)`。未监听时默认关闭或发送 `400` / `431`，自定义后要负责结束或销毁 Socket。 |
| `server: 'upgrade'` / `server: 'connect'` | 分别处理协议升级与 HTTP CONNECT；此时不能沿用普通 `request, response` 处理模型，要直接管理 Socket。 |
| `req: 'response'` | 收到响应头并提供 `IncomingMessage`；`'connect'` / `'upgrade'` 响应走各自专用事件，不进入普通 `'response'` 流程。 |
| `req: 'finish'` / `req: 'close'` | 请求数据已发送 / 请求生命周期收尾；二者不是同一阶段，`finish` 后仍需等待响应。 |
| `message: 'data'` / `'end'` | 正文数据到达 / 可读侧数据读完；没有 `'end'` 就不能假设已收到完整正文。 |
| `res: 'finish'` / `'close'` | 响应已交给操作系统 / 响应完成或连接终止后的收尾；判断正常写完可结合 `writableFinished`。 |
| `req` / `res` / `message` / `socket: 'error'` | 异步失败通过事件报告；未监听的 `'error'` 会导致进程抛出未捕获异常。 |
| `'timeout'` | 只通知不活跃超时，不等于请求失败或连接已关闭。 |
| `'drain'` | 可写缓冲区降到高水位以下，可在 `write()` 返回 `false` 后继续写入。 |

## 示例：同进程启动服务并请求

保存为 `http-demo.mjs` 后可直接运行。服务端使用回环地址和随机空闲端口，不依赖外部网络。

```js
import * as http from 'node:http';

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end(`收到 ${req.method} ${req.url}\n`);
});

server.on('error', (error) => {
  console.error('服务端错误：', error.message);
});

server.listen(0, '127.0.0.1', () => {
  const address = server.address();
  const request = http.get(
    `http://127.0.0.1:${address.port}/hello?from=node`,
    (response) => {
      response.setEncoding('utf8');
      response.on('data', (chunk) => process.stdout.write(chunk));
      response.on('end', () => server.close()); // 响应消费完后关闭服务
    },
  );

  request.on('error', (error) => {
    console.error('客户端错误：', error.message);
    server.close();
  });
});
```

## 参考

- Node.js HTTP API：<https://nodejs.org/api/http.html>
- `http.Server` 与超时属性：<https://nodejs.org/api/http.html#class-httpserver>
- `ClientRequest`：<https://nodejs.org/api/http.html#class-httpclientrequest>
- `IncomingMessage` 与 `ServerResponse`：<https://nodejs.org/api/http.html#class-httpincomingmessage>
- `http.Agent`：<https://nodejs.org/api/http.html#class-httpagent>
