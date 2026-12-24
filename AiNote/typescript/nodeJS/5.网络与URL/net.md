# node:net

## 引入

::: code-group

```js [ESM]
import * as net from 'node:net';

console.log(net.isIP('127.0.0.1')); // 输出：4
```

```js [CommonJS]
const net = require('node:net');

console.log(net.isIP('127.0.0.1')); // 输出：4
```

:::

## 功能描述

`node:net` 提供异步、基于流的 TCP 与 IPC 通信能力，是 `node:http`、`node:https` 等高层网络模块的底层基础。

- TCP 提供有序字节流，不保留应用消息边界：一次 `write()` 不保证对应对端一次 `'data'`，需要换行、固定长度或长度前缀等应用协议来分帧。
- `net.Server` 负责监听与接受连接，`net.Socket` 同时是可读流和可写流。
- `createServer({ allowHalfOpen: true })` 时，对端发送 FIN 后不会自动结束本地可写侧；默认 `false` 时会自动调用 `end()`。
- IPC 在 Windows 上使用命名管道，在其他系统上使用 Unix Domain Socket；两者路径格式和文件清理规则不同。
- `node:net` 不提供加密或身份认证；需要 TLS 时使用 `node:tls`，不要在自定义 TCP 协议上自行实现加密。

## 属性

### 模块属性与重要导出

`node:net` 没有类似 HTTP 状态码表的模块级常量，主要公开类、地址校验函数和连接默认值。

| 属性或导出 | 类型 | 说明 |
| --- | --- | --- |
| `net.Server` | 类 | TCP / IPC 服务端，继承 `EventEmitter`。 |
| `net.Socket` | 类 | 全双工字节流，继承 `stream.Duplex`。 |
| `net.BlockList` | 类 | 维护 IP 地址、范围与子网规则，可用于支持的 Node.js 网络 API；不会自动成为系统防火墙。 |
| `net.SocketAddress` | 类 | 表示 IP 地址、地址族、端口和 IPv6 flowlabel。 |
| `net.Stream` | 别名 | 历史兼容别名，指向 `net.Socket`；新代码使用 `Socket`。 |

### `net.Server` 常用属性

| 属性 | 说明 |
| --- | --- |
| `server.listening` | 是否正在监听。 |
| `server.maxConnections` | 最大并发连接数；达到上限后的处理取决于操作系统和 `dropMaxConnection`。 |
| `server.dropMaxConnection` | 达到 `maxConnections` 后是否丢弃新连接并触发 `'drop'`。 |

### `net.Socket` 常用属性

| 属性 | 说明 |
| --- | --- |
| `socket.remoteAddress` / `remotePort` / `remoteFamily` | 对端地址、端口和地址族；连接建立后才可靠可用。 |
| `socket.localAddress` / `localPort` / `localFamily` | 本地端点信息。 |
| `socket.bytesRead` / `bytesWritten` | 已接收字节数 / 已写入字节数，适合统计，不是当前缓冲区长度。 |
| `socket.bufferSize` | 当前等待写入的字节数；与 `write()` 的背压返回值配合观察。 |
| `socket.connecting` / `pending` / `destroyed` | 是否仍在连接 / 是否尚不可用 / 是否已销毁。 |
| `socket.readyState` | 连接与读写侧的字符串状态，诊断比自行维护多个布尔值更可靠。 |
| `socket.timeout` | 当前不活跃超时毫秒数；未设置时为 `undefined`。 |
| `socket.server` | 服务端接受的 Socket 指向所属 `net.Server`；客户端主动创建的 Socket 通常为 `null`。 |

## 方法

### 模块方法

| 方法 | 作用 | 必要参数、返回值与事件边界 |
| --- | --- | --- |
| `net.createServer([options][, connectionListener])` | 创建 TCP / IPC 服务端。 | `connectionListener(socket)` 注册为 `'connection'` 监听器；返回 `net.Server`，仍需 `listen()`。 |
| `net.connect(options[, connectListener])` | 创建客户端 Socket 并连接。 | `options` 常用 `port`、`host` 或 IPC `path`；监听器注册到 `'connect'`；返回 `net.Socket`。 |
| `net.connect(port[, host][, connectListener])` / `net.connect(path[, connectListener])` | 上述方法的参数简写。 | TCP 与 IPC 通过参数形式区分；连接失败通过 `'error'` 报告。 |
| `net.createConnection(...)` | `net.connect(...)` 的别名。 | 参数、返回值和事件完全相同，项目内统一一种写法即可。 |
| `net.isIP(input)` | 判断 IP 地址版本。 | IPv4 返回 `4`，IPv6 返回 `6`，其他输入返回 `0`；不验证端口、URL 或 CIDR。 |
| `net.isIPv4(input)` / `net.isIPv6(input)` | 判断是否为对应版本 IP。 | 返回布尔值。 |
| `net.getDefaultAutoSelectFamily()` / `setDefaultAutoSelectFamily(value)` | 读取 / 设置自动选择 IPv4、IPv6 地址族的全局默认值。 | 影响后续自动地址族选择，应按目标 Node.js 版本确认默认行为。 |
| `net.getDefaultAutoSelectFamilyAttemptTimeout()` / `setDefaultAutoSelectFamilyAttemptTimeout(value)` | 读取 / 设置并行地址族连接尝试的超时。 | 属于全局连接策略，不适合在单个请求处理函数中反复修改。 |

### `net.Server`

| 方法 | 作用与返回值 | 事件及关闭边界 |
| --- | --- | --- |
| `server.listen(port[, host[, backlog]][, callback])` | 监听 TCP 地址与端口，返回 `server`。 | 成功后触发 `'listening'` 并执行回调；监听失败触发 `'error'`。 |
| `server.listen(path[, backlog][, callback])` | 监听 IPC 路径；也支持 `listen(options)` 和 `listen(handle)`。 | Windows 命名管道与 Unix Socket 路径不能混用。 |
| `server.address()` | 返回 `{ address, family, port }` 或 IPC 路径字符串。 | 未监听时返回 `null`；端口传 `0` 时读取实际分配端口。 |
| `server.close([callback])` | 停止接受新连接，返回 `server`。 | 现有连接不会被自动销毁；全部连接结束并关闭后触发 `'close'`。 |
| `server.getConnections(callback)` | 异步获取活动连接数。 | 回调形式为 `(error, count)`；计数包含已接受但尚未关闭的 Socket。 |
| `server.ref()` / `server.unref()` | 恢复 / 取消服务端对事件循环的保活，返回 `server`。 | `unref()` 不等于关闭服务。 |

### `net.Socket`

| 方法 | 作用与返回值 | 事件及读写边界 |
| --- | --- | --- |
| `socket.connect(options[, connectListener])` | 连接已有 `new net.Socket()` 创建的实例；支持端口、主机和 IPC 路径形式。 | 成功后触发 `'connect'` 与 `'ready'`；一般直接调用 `net.connect()` 更简洁。 |
| `socket.write(data[, encoding][, callback])` | 写入字符串、`Buffer` 或 `Uint8Array`，返回布尔背压信号。 | 返回 `false` 时暂停生产并等待 `'drain'`；回调表示数据已处理，不表示对端应用已确认。 |
| `socket.end([data[, encoding]][, callback])` | 半关闭可写侧，返回 `socket`。 | 对端可读侧收到 `'end'`；整个 Socket 是否关闭还取决于另一半和 `allowHalfOpen`。 |
| `socket.destroy([error])` | 强制停止 I/O 并销毁 Socket，返回 `socket`。 | 最终触发 `'close'`；传错误会触发 `'error'`。 |
| `socket.pause()` / `socket.resume()` | 暂停 / 恢复 `'data'` 流式读取。 | 暂停应用读取不等于 TCP 对端立即停止发送。 |
| `socket.setEncoding(encoding)` | 将 `'data'` 转为字符串。 | 只改变交付格式，不改变网络字节；实现协议解析时通常保留 `Buffer`。 |
| `socket.setTimeout(timeout[, callback])` | 设置不活跃超时，返回 `socket`。 | 触发 `'timeout'` 但不自动销毁；需在监听器中显式处理。 |
| `socket.setNoDelay([noDelay])` | 启用或禁用 Nagle 算法，返回 `socket`。 | 省略 `noDelay` 时默认为 `true`，即禁用 Nagle；它影响小数据包延迟与吞吐，不保证一次发送对应一次 `'data'`。 |
| `socket.setKeepAlive([enable][, initialDelay])` | 设置 TCP Keep-Alive，返回 `socket`。 | TCP 保活与应用心跳不同，不能替代应用层健康检查。 |
| `socket.address()` | 返回本地绑定地址。 | 连接前信息可能不完整。 |
| `socket.ref()` / `socket.unref()` | 恢复 / 取消 Socket 对事件循环的保活。 | 不改变网络连接状态。 |

### `net.BlockList`

| 方法 | 作用与返回值 |
| --- | --- |
| `blockList.addAddress(address[, type])` | 添加单个 IPv4 / IPv6 地址规则，`type` 默认为 `'ipv4'`。 |
| `blockList.addRange(start, end[, type])` | 添加包含起止地址的连续范围。 |
| `blockList.addSubnet(net, prefix[, type])` | 添加子网；IPv4 前缀为 `0`～`32`，IPv6 为 `0`～`128`。 |
| `blockList.check(address[, type])` | 检查地址是否命中规则，返回布尔值。 |
| `blockList.rules` | 返回可序列化的规则列表，便于诊断和持久化。 |

### 核心事件边界

| 对象与事件 | 触发时机与注意事项 |
| --- | --- |
| `server: 'listening'` | 已绑定并可接受连接；回调只是这一事件的便捷注册方式。 |
| `server: 'connection'` | 接受到 Socket；应为每个 Socket 单独监听 `'error'`、`'end'` 和 `'close'`。 |
| `server: 'drop'` | 达到连接上限且启用丢弃时触发，提供对端地址等信息。 |
| `socket: 'lookup'` | 主机名解析完成后触发；使用 IP 字面量时不会经历 DNS 查询。 |
| `socket: 'connect'` / `'ready'` | 连接建立 / Socket 可读写；不代表对端已经认可应用层消息。 |
| `socket: 'data'` | 收到一段字节，不等同于一条完整应用消息。 |
| `socket: 'end'` | 对端结束可写侧，本地可读数据耗尽；不是整个 Socket 的 `'close'`。 |
| `socket: 'timeout'` | 一段时间内无活动；连接仍然存在，必须显式决定后续动作。 |
| `socket: 'error'` / `'close'` | 报告失败 / 资源最终关闭；`'close'` 的 `hadError` 可辅助判断是否有错误，但正常业务仍应在 `'error'` 中记录具体原因。 |
| `socket: 'drain'` | `write()` 返回 `false` 后，可写缓冲区已缓解。 |

## 示例：本机 TCP 回显

保存为 `net-demo.mjs` 后可直接运行。示例只监听回环地址，并在客户端连接关闭后停止服务端。

```js
import * as net from 'node:net';

const server = net.createServer((socket) => {
  socket.setEncoding('utf8');
  socket.on('data', (chunk) => {
    socket.write(`回显：${chunk}`); // 演示协议以一条短消息为例
  });
  socket.on('error', (error) => {
    console.error('连接错误：', error.message);
  });
});

server.on('error', (error) => console.error('服务端错误：', error.message));

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const client = net.connect(port, '127.0.0.1', () => {
    client.write('你好，TCP！\n');
  });

  client.setEncoding('utf8');
  client.on('data', (chunk) => {
    process.stdout.write(chunk); // 输出：回显：你好，TCP！
    client.end(); // 结束客户端可写侧
  });
  client.on('error', (error) => console.error('客户端错误：', error.message));
  client.on('close', () => server.close());
});
```

## 参考

- Node.js Net API：<https://nodejs.org/api/net.html>
- `net.Server`：<https://nodejs.org/api/net.html#class-netserver>
- `net.Socket`：<https://nodejs.org/api/net.html#class-netsocket>
- IPC 路径与平台差异：<https://nodejs.org/api/net.html#ipc-support>
- `net.BlockList`：<https://nodejs.org/api/net.html#class-netblocklist>
