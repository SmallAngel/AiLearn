# node:tls

## 引入

::: code-group

```js [ESM]
import * as tls from 'node:tls';

console.log(tls.DEFAULT_MIN_VERSION); // 输出当前运行时的默认最低 TLS 版本
```

```js [CommonJS]
const tls = require('node:tls');

console.log(tls.DEFAULT_MIN_VERSION); // 输出当前运行时的默认最低 TLS 版本
```

:::

## 功能描述

`node:tls` 基于 OpenSSL 提供 TLS 加密、证书验证、ALPN、SNI 和会话恢复能力。它在 TCP 或已有流之上建立 `TLSSocket`，可承载任意应用协议，本身不定义 HTTP 请求与响应。

- 服务端通常配置私钥与证书，客户端通过 CA、主机名和证书链确认对端身份。TLS 加密并不自动等于身份可信。
- `tls.Server` 继承 `net.Server`；`tls.TLSSocket` 继承 `net.Socket`，因此仍使用流式 `write()`、`end()`、背压和错误事件。
- SNI 允许客户端在握手时声明主机名，服务端据此选择证书；ALPN 用于协商应用协议，例如 `h2` 或 `http/1.1`。二者职责不同。
- 会话标识符和 Session Ticket 可减少重复握手成本。恢复会话不等于重新跳过全部安全策略，证书和密钥轮换仍需设计。
- 客户端主动重协商会增加服务端资源消耗，并可能成为拒绝服务攻击面；默认限制为 10 分钟内 3 次，TLS 1.3 不支持重协商。
- 禁用证书验证、记录 TLS 密钥材料或分发 Session Ticket 密钥都涉及敏感安全边界，只应在明确的受控场景操作。

### 常用安全上下文选项

| 选项 | 作用与边界 |
| --- | --- |
| `key` / `cert` / `ca` | 分别提供私钥、证书链和信任 CA；服务端身份与客户端信任链不要混用。 |
| `pfx` / `passphrase` | 提供 PKCS#12 / PFX 材料与解密口令；口令和私钥必须保密。 |
| `minVersion` / `maxVersion` | 限定 TLS 协议版本，通常优先保持运行时安全默认值。 |
| `ciphers` / `ecdhCurve` | 配置 TLS 1.2 及更早版本密码套件 / ECDH 曲线；修改前需核对 OpenSSL 能力和兼容性。 |
| `requestCert` / `rejectUnauthorized` | 服务端请求客户端证书 / 拒绝验证失败的对端。客户端默认启用服务端证书验证。 |
| `servername` / `ALPNProtocols` | 设置 SNI / ALPN；仅发送协议名称不代表上层已经实现该协议。 |
| `SNICallback(servername, callback)` | 服务端按 SNI 动态选择 `SecureContext`；回调形式为 `callback(error, context)`。 |
| `session` | 客户端传入先前保存的会话数据以尝试恢复。 |
| `secureContext` | 复用 `tls.createSecureContext()` 创建的上下文。 |
| `checkServerIdentity` | 自定义服务端身份检查；覆盖默认逻辑时必须明确保留需要的证书与主机名检查。 |

## 属性

### 模块属性、常量与重要导出

| 属性或导出 | 类型 | 说明 |
| --- | --- | --- |
| `tls.DEFAULT_MIN_VERSION` | `string` | 默认最低 TLS 版本，当前常见 Node.js 运行时为 `TLSv1.2`；以实际进程值为准。 |
| `tls.DEFAULT_MAX_VERSION` | `string` | 默认最高 TLS 版本，当前常见运行时为 `TLSv1.3`。 |
| `tls.DEFAULT_CIPHERS` | `string` | 默认 TLS 1.2 及更早版本密码套件表达式；实际可用性还取决于 OpenSSL 构建。 |
| `tls.DEFAULT_ECDH_CURVE` | `string` | 默认 ECDH 曲线设置，常见值为 `'auto'`。 |
| `tls.CLIENT_RENEG_LIMIT` | `number` | 客户端重协商次数上限，默认 `3`；属于进程级保护参数。 |
| `tls.CLIENT_RENEG_WINDOW` | `number` | 重协商计数窗口秒数，默认 `600`。 |
| `tls.rootCertificates` | `string[]` | 当前 Node.js 内置并用于默认信任的根证书数组；不要与系统证书存储的所有证书等同。 |
| `tls.Server` | 类 | TLS 服务端，继承 `net.Server`。 |
| `tls.TLSSocket` | 类 | 加密双工 Socket，继承 `net.Socket`。 |
| `tls.SecureContext` | 对象类型 | 由 `createSecureContext()` 创建，保存证书、密钥、CA 和协议配置。 |

### `TLSSocket` 常用属性

| 属性 | 说明 |
| --- | --- |
| `socket.authorized` | 对端证书是否通过验证。若设置 `rejectUnauthorized: false`，即使为 `false` 连接仍可能继续，因此必须主动检查。 |
| `socket.authorizationError` | 证书授权失败原因；`authorized === false` 时用于诊断。 |
| `socket.alpnProtocol` | ALPN 协商结果；未协商出协议时可能为 `false`。 |
| `socket.servername` | 客户端发送或服务端收到的 SNI 名称。 |
| `socket.encrypted` | 标识这是加密 Socket；不表示证书一定通过验证。 |
| `socket.localAddress` / `localPort` | 底层连接本地端点，继承 Net Socket 信息。 |
| `socket.remoteAddress` / `remotePort` / `remoteFamily` | 对端网络端点，不是证书中的身份名称。 |

## 方法

### 模块方法

| 方法 | 作用 | 必要参数、返回值与事件边界 |
| --- | --- | --- |
| `tls.createServer([options][, secureConnectionListener])` | 创建 TLS 服务端。 | 监听器接收握手完成后的 `TLSSocket`，注册为 `'secureConnection'`；返回 `tls.Server`，仍需 `listen()`。 |
| `tls.connect(options[, callback])` | 建立 TLS 客户端连接。 | `options` 常用 `host`、`port`、`servername`、`ca` 或已有 `socket`；返回 `TLSSocket`；回调注册一次 `'secureConnect'`。 |
| `tls.connect(port[, host][, options][, callback])` / `tls.connect(path[, options][, callback])` | TCP 或 IPC 上的连接参数形式。 | 不要因使用 IPC 就省略身份验证设计；具体传输仍由配置决定。 |
| `tls.createSecureContext([options])` | 创建可复用安全上下文。 | 接受证书、密钥、CA、版本和密码套件等选项；返回 `SecureContext`，适合多连接复用或 SNI 动态选择。 |
| `tls.checkServerIdentity(hostname, cert)` | 执行默认主机名与证书身份检查。 | 通过时返回 `undefined`，失败返回 `Error`；自定义 `checkServerIdentity` 时可显式调用它保留默认检查。 |
| `tls.getCiphers()` | 返回当前 OpenSSL 支持的密码套件名称数组。 | 反映本机构建能力，不代表对端一定支持，也不直接列出 TLS 1.3 套件。 |
| `new tls.TLSSocket(socket[, options])` | 把已有 `net.Socket` 包装为 TLS Socket。 | 属于接管已有连接等高级用法；普通客户端优先 `tls.connect()`，并明确 `isServer`、上下文等必需配置。 |

### `tls.Server`

| 方法 | 作用与返回值 | 关键边界 |
| --- | --- | --- |
| `server.listen(...)` | 开始监听底层 TCP / IPC 地址，参数来自 `net.Server.listen()`。 | `'listening'` 只表示监听成功；TLS 握手随后逐连接发生。 |
| `server.addContext(hostname, context)` | 为指定 SNI 主机名添加 `SecureContext`。 | 用于后续握手，不改变已经建立的连接。 |
| `server.setSecureContext(options)` | 替换服务端默认安全上下文配置。 | 适用于证书轮换等场景；已有 TLS 会话不会因此重新协商。 |
| `server.getTicketKeys()` / `server.setTicketKeys(keys)` | 读取 / 设置 Session Ticket 加解密密钥。 | 密钥属于敏感材料；多进程部署若共享，必须安全分发并同步轮换，不能写入日志。 |
| `server.address()` / `server.close([callback])` | 获取监听地址 / 停止接受新连接并进入关闭流程。 | 继承 Net 语义；`close()` 不等于销毁所有已有 TLS Socket。 |
| `server.ref()` / `server.unref()` | 使用继承的事件循环保活控制。 | `unref()` 不等于关闭服务；Socket 的不活跃超时应由各 `TLSSocket` 设置。 |

### `tls.TLSSocket`

| 方法 | 作用与返回值 | 关键边界 |
| --- | --- | --- |
| `socket.getPeerCertificate([detailed])` | 返回对端证书对象；`detailed: true` 可包含完整证书链信息。 | 对端未提供证书时返回空对象；mTLS 场景不能把空对象当有效身份。 |
| `socket.getCertificate()` | 返回本地提供给对端的证书对象。 | 与 `getPeerCertificate()` 方向相反。 |
| `socket.getCipher()` | 返回当前协商的密码套件名称及版本等信息。 | 是已建立连接的状态，不是全部支持列表。 |
| `socket.getProtocol()` | 返回协商出的 TLS 协议版本字符串。 | 握手完成前可能为 `null`。 |
| `socket.getSession()` | 返回可保存的 ASN.1 会话数据。 | 客户端可在后续 `tls.connect({ session })` 中尝试复用；存储和传输需保密。 |
| `socket.getTLSTicket()` | 获取 TLS Session Ticket。 | 适用时机受 TLS 版本和握手流程影响；通常通过 `'session'` 事件获取可复用会话更直接。 |
| `socket.isSessionReused()` | 判断当前连接是否恢复了已有会话。 | 返回布尔值；用于观测，不应用作唯一授权依据。 |
| `socket.renegotiate(options, callback)` | 请求重新协商 TLS 参数。 | TLS 1.3 不支持；默认限频，非必要不使用。 |
| `socket.disableRenegotiation()` | 禁用此 Socket 的后续重协商。 | 可在握手完成后进一步收紧行为。 |
| `socket.setMaxSendFragment(size)` | 设置 TLS 记录最大发送分片大小。 | 属于底层性能调优，不保证对端应用一次收到对应大小的数据。 |
| `socket.write()` / `socket.end()` / `socket.destroy()` | 使用继承的流写入、半关闭和强制销毁能力。 | `'data'` 仍无应用消息边界；`write()` 返回 `false` 时等待 `'drain'`。 |

### 核心事件边界

| 对象与事件 | 触发时机与注意事项 |
| --- | --- |
| `server: 'connection'` | 新 TCP 流建立，TLS 握手尚未完成；普通业务通常监听 `'secureConnection'`。 |
| `server: 'secureConnection'` | TLS 握手完成并提供 `TLSSocket`；若允许未授权连接，还要检查 `authorized`。 |
| `server: 'tlsClientError'` | 安全连接建立前发生客户端握手错误；这类错误不会自动变成普通业务数据。 |
| `server: 'newSession'` / `'resumeSession'` | 创建 / 尝试恢复会话；自定义服务端会话缓存需实现对应回调约定。 |
| `server: 'OCSPRequest'` | 收到证书状态请求，用于服务端 Stapling 流程。 |
| `clientSocket: 'secureConnect'` | 客户端握手完成；不是应用数据已经收到。关闭验证后必须额外检查 `authorized`。 |
| `socket: 'secure'` | TLS Socket 握手阶段事件，主要用于较低层封装；普通服务端优先 `'secureConnection'`。 |
| `clientSocket: 'session'` | 收到可复用会话数据；可保存后传给后续连接的 `session` 选项。 |
| `socket: 'OCSPResponse'` | 收到服务端 OCSP 响应，用于证书状态观测。 |
| `server` / `socket: 'keylog'` | 产生 NSS `SSLKEYLOGFILE` 格式的密钥材料，可用于抓包解密；每连接可能多次触发，严禁当作普通日志输出。 |
| `socket: 'error'` / `'close'` | TLS 或底层流错误 / 资源关闭；必须监听 `'error'`，并区分握手错误与应用 I/O 错误。 |
| `socket: 'timeout'` | 底层 Socket 不活跃；不会自动销毁 TLS 连接。 |

## 示例：本机 TLS 回显

先准备与 `localhost` 匹配的 `localhost-key.pem` 和 `localhost-cert.pem`，再保存并运行以下 `.mjs` 文件。示例没有关闭证书验证，客户端只信任这张开发证书。

```js
import { readFileSync } from 'node:fs';
import * as tls from 'node:tls';

const key = readFileSync('localhost-key.pem');
const cert = readFileSync('localhost-cert.pem');

const server = tls.createServer({ key, cert }, (socket) => {
  socket.setEncoding('utf8');
  socket.on('data', (chunk) => socket.write(`加密回显：${chunk}`));
  socket.on('error', (error) => console.error('连接错误：', error.message));
});
server.on('tlsClientError', (error) => {
  console.error('TLS 握手失败：', error.message);
});

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const client = tls.connect(
    {
      host: 'localhost',
      port,
      servername: 'localhost',
      ca: cert, // 开发环境仅信任这张自签名 CA/证书
    },
    () => client.write('你好，TLS！\n'),
  );

  client.setEncoding('utf8');
  client.on('data', (chunk) => {
    process.stdout.write(chunk); // 输出：加密回显：你好，TLS！
    client.end();
  });
  client.on('error', (error) => {
    console.error('客户端错误：', error.message);
    client.destroy(); // 随后的 close 事件负责关闭服务端
  });
  client.on('close', () => server.close());
});
```

## 参考

- Node.js TLS (SSL) API：<https://nodejs.org/api/tls.html>
- TLS/SSL 概念、ALPN 与 SNI：<https://nodejs.org/api/tls.html#tlsssl-concepts>
- `tls.Server`：<https://nodejs.org/api/tls.html#class-tlsserver>
- `tls.TLSSocket`：<https://nodejs.org/api/tls.html#class-tlstlssocket>
- `tls.connect()`：<https://nodejs.org/api/tls.html#tlsconnectoptions-callback>
- `tls.createSecureContext()`：<https://nodejs.org/api/tls.html#tlscreatesecurecontextoptions>
- Node.js Net API：<https://nodejs.org/api/net.html>
