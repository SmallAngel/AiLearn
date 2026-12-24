# node:https

## 引入

::: code-group

```js [ESM]
import * as https from 'node:https';

console.log(typeof https.request); // 输出：function
```

```js [CommonJS]
const https = require('node:https');

console.log(typeof https.request); // 输出：function
```

:::

## 功能描述

`node:https` 在 TLS 连接之上提供 HTTP/1.x 客户端与服务端。它复用 `node:http` 的消息、流和连接池模型，但默认协议为 `https:`、默认端口为 `443`，并使用 `https.Agent` 管理 TLS 连接。

- `https.Server` 继承 `tls.Server`，HTTP 层的请求、响应和关闭行为与 `http.Server` 对应。
- `https.createServer()` 的配置可同时接受 `tls.createServer()`、`tls.createSecureContext()` 和 `http.createServer()` 的选项。
- `https.request()` 接受 `http.request()` 的选项，并增加 `tls.connect()` 的证书、认证和协议选项；返回值仍是 `http.ClientRequest`。
- HTTPS 不会自动处理 HTTP 重定向、压缩、Cookie 或 JSON；这些仍是调用方职责。
- 生产环境不能用 `rejectUnauthorized: false` 长期绕过证书错误。私有 CA 应通过 `ca` 明确信任，域名不匹配则应修正证书或连接配置。

### 常用 TLS 选项

| 选项 | 服务端 / 客户端 | 作用与注意事项 |
| --- | --- | --- |
| `key` / `cert` | 两者 | PEM 私钥与对应证书链。服务端通常必须提供；客户端提供时用于双向 TLS（mTLS）。证书链按叶子证书到中间证书的顺序排列。 |
| `pfx` / `passphrase` | 两者 | PKCS#12 / PFX 身份材料及解密口令，可作为 `key` + `cert` 的替代；口令不应硬编码进仓库。 |
| `ca` | 两者 | 覆盖默认信任 CA。客户端用于信任私有 CA；服务端可据此校验客户端证书。 |
| `servername` | 客户端 | TLS SNI 名称。默认使用目标主机名，但目标为 IP 时默认不发送；它也会影响默认主机名验证场景。 |
| `rejectUnauthorized` | 主要用于客户端 | 客户端默认 `true`，拒绝无法验证的服务端证书；设为 `false` 会失去对中间人攻击的防护。 |
| `requestCert` | 服务端 | 是否向客户端请求证书，用于 mTLS；还需配置 `ca` 和适当的 `rejectUnauthorized` 策略。 |
| `minVersion` / `maxVersion` | 两者 | 限制可协商的 TLS 版本；优先使用 `TLSv1.2`、`TLSv1.3` 等明确值，而不是旧版 `secureProtocol`。 |
| `ciphers` | 两者 | 配置 TLS 1.2 及更早版本的密码套件；TLS 1.3 套件由 OpenSSL 单独管理，不要把两者混为一谈。 |
| `ALPNProtocols` | 两者 | 声明 ALPN 协议列表，例如 `['http/1.1']`；它不会把 HTTPS 自动升级为 HTTP/2。 |
| `session` | 客户端 | 传入之前保存的 TLS 会话数据以尝试恢复会话；是否复用可查看 TLS Socket 的 `isSessionReused()`。 |
| `checkServerIdentity(hostname, cert)` | 客户端 | 自定义证书身份检查。返回 `Error` 表示失败，返回 `undefined` 表示通过；覆盖后应先按需调用 `tls.checkServerIdentity()`，避免意外跳过默认检查。 |
| `secureContext` | 两者 | 使用 `tls.createSecureContext()` 预先创建的上下文；适合复用身份材料或配合 SNI。 |
| `maxCachedSessions` | `https.Agent` | Agent 缓存的 TLS 会话数，默认 `100`，设为 `0` 禁用；这是 Agent 构造选项。 |

## 属性

### 模块属性与重要导出

| 属性或导出 | 类型 | 说明 |
| --- | --- | --- |
| `https.globalAgent` | `https.Agent` | 默认 HTTPS 连接池；Node.js 19 起默认启用 Keep-Alive，并带 5 秒空闲超时。 |
| `https.Agent` | 类 | 类似 `http.Agent`，但建立并复用 TLS 连接，额外支持会话缓存和 SNI 配置。 |
| `https.Server` | 类 | HTTPS 服务端，继承 `tls.Server`，HTTP 接口参照 `http.Server`。 |
| `http.ClientRequest` | 返回类型 | `https.request()` 和 `https.get()` 的返回类型，不是另一个独立的 HTTPS 请求类。 |
| `http.IncomingMessage` / `http.ServerResponse` | 复用类型 | HTTPS 请求与响应仍使用 HTTP 模块的消息对象和流语义。 |

`node:https` 没有自己的 `STATUS_CODES`、`METHODS` 或 `maxHeaderSize` 导出；这些 HTTP/1.x 公共定义应从 `node:http` 引入。

### 常用实例属性

| 属性 | 说明 |
| --- | --- |
| `server.requestTimeout` | 完整请求超时，默认 `300000` 毫秒。 |
| `server.headersTimeout` | 完整头部超时，默认取 `requestTimeout` 与 `60000` 毫秒中的较小值。 |
| `server.keepAliveTimeout` | 两个请求之间的 Keep-Alive 等待时间，默认 `5000` 毫秒。 |
| `server.timeout` | Socket 不活跃超时，默认 `0`；只触发事件，不主动断开。 |
| `server.maxHeadersCount` | 最大头部数，默认 `1000`。 |
| `agent.maxCachedSessions` | 可通过构造选项控制 TLS 会话缓存；它与 HTTP Keep-Alive 是不同层次的复用。 |
| `response.socket` | 客户端收到响应后，可通过其 TLS Socket 查看 `getPeerCertificate()`、`authorized` 等连接信息。 |

## 方法

### 模块方法

| 方法 | 作用 | 必要参数、返回值与事件边界 |
| --- | --- | --- |
| `https.createServer([options][, requestListener])` | 创建 HTTPS 服务端。 | 服务端通常需要 `key` 与 `cert` 或 `pfx`；`requestListener` 注册为 `'request'`；返回 `https.Server`，之后调用 `listen()`。 |
| `https.request(url[, options][, callback])` | 在 TLS 连接上发送请求。 | `url` 可为字符串或 `URL`；回调接收 `IncomingMessage`；返回 `http.ClientRequest`，必须调用 `end()`。 |
| `https.get(url[, options][, callback])` | 发起 HTTPS GET。 | 默认方法 GET，内部自动调用 `end()`；返回 `http.ClientRequest`。 |
| `new https.Agent(options)` | 创建独立 HTTPS 连接池。 | 支持 `http.Agent` 选项以及 `maxCachedSessions`、`servername` 等 TLS 相关项；不把 Agent 与请求中的不同 TLS 身份随意混用。 |

### `https.Server` 与 `https.Agent`

| 方法 | 作用与返回值 | 关键边界 |
| --- | --- | --- |
| `server.listen(...)` | 开始监听加密连接，参数形式来自 `net.Server.listen()`；返回 `server`。 | TCP `'listening'` 只表示端口已监听，不代表任何客户端 TLS 握手已经成功。 |
| `server.close([callback])` | 停止接收新连接并进入关闭流程，返回 `server`。 | HTTP 层关闭语义见 `node:http`；TLS 握手失败还应关注 `'tlsClientError'`。 |
| `server.closeAllConnections()` / `server.closeIdleConnections()` | 强制关闭全部已跟踪连接 / 仅关闭空闲连接。 | 强制关闭应配合 `close()` 使用，正常停机优先等待在途请求完成。 |
| `server.setTimeout([msecs][, callback])` | 设置连接不活跃超时。 | 触发 `'timeout'` 后仍需代码决定是否关闭 Socket。 |
| `server.addContext(hostname, context)` | 来自 `tls.Server`，为指定 SNI 主机名添加证书上下文。 | 影响后续握手，不会重新协商已有连接。 |
| `agent.createConnection(options[, callback])` | 创建 TLS 连接，可在自定义 Agent 中覆盖。 | 自定义异步连接时需通过回调返回 Socket，并正确转发握手错误。 |
| `agent.destroy()` | 销毁 Agent 管理的连接。 | 共享 Agent 上的其他请求也会受影响。 |

### 复用的 HTTP 方法

HTTPS 的 `ClientRequest`、`IncomingMessage` 和 `ServerResponse` 不另设一套写入接口，常用方法及边界与 `node:http` 一致：

| 对象 | 常用方法 | 必须注意的边界 |
| --- | --- | --- |
| `ClientRequest` | `write()`、`end()`、`destroy()`、`setTimeout()` | `'finish'` 只表示请求写完；等待 `'response'`，并监听 `'error'`。 |
| `IncomingMessage` | `pause()`、`resume()`、`setEncoding()`、`destroy()` | 响应正文应消费或丢弃；正文完整性以 `'end'` 为准。 |
| `ServerResponse` | `setHeader()`、`writeHead()`、`write()`、`end()` | 头部发送后不能再修改；`write()` 返回 `false` 时等待 `'drain'`。 |

HTTPS 还继承 TLS 事件：`server` 的 `'secureConnection'` 表示某条 TLS 连接握手完成，`'tlsClientError'` 表示握手阶段失败；`https.Agent` 的 `'keylog'` 会暴露可解密抓包流量的密钥材料，只能在受控调试环境使用，不能写入普通应用日志。

## 示例：本地 HTTPS 服务与客户端

先准备与 `localhost` 匹配的 `localhost-key.pem` 和 `localhost-cert.pem`，再保存并运行以下 `.mjs` 文件。客户端仅信任这张开发证书，没有关闭证书验证。

```js
import { readFileSync } from 'node:fs';
import * as https from 'node:https';

const key = readFileSync('localhost-key.pem');
const cert = readFileSync('localhost-cert.pem');

const server = https.createServer({ key, cert }, (req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('HTTPS 连接成功\n');
});

server.on('error', (error) => console.error('服务端错误：', error.message));

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const request = https.get(
    {
      hostname: 'localhost',
      port,
      path: '/',
      ca: cert, // 开发环境仅信任这张自签名 CA/证书
      servername: 'localhost', // 通过 IP 监听时仍发送正确 SNI
    },
    (response) => {
      response.setEncoding('utf8');
      response.pipe(process.stdout);
      response.on('end', () => server.close());
    },
  );

  request.on('error', (error) => {
    console.error('客户端错误：', error.message);
    server.close();
  });
});
```

## 参考

- Node.js HTTPS API：<https://nodejs.org/api/https.html>
- `https.createServer()` 与配置来源：<https://nodejs.org/api/https.html#httpscreateserveroptions-requestlistener>
- `https.request()` 与 TLS 选项：<https://nodejs.org/api/https.html#httpsrequesturl-options-callback>
- `https.Agent`：<https://nodejs.org/api/https.html#class-httpsagent>
- Node.js TLS API：<https://nodejs.org/api/tls.html>
- Node.js HTTP API：<https://nodejs.org/api/http.html>
