# node:dgram

## 引入

::: code-group

```js [ESM]
import dgram from 'node:dgram';

const socket = dgram.createSocket('udp4');
socket.close(); // 仅演示创建与释放 UDP 套接字
```

```js [CommonJS]
const dgram = require('node:dgram');

const socket = dgram.createSocket('udp4');
socket.close(); // 仅演示创建与释放 UDP 套接字
```

:::

## 功能描述

`node:dgram` 提供 UDP 数据报套接字，适合低开销、无连接的消息传输，也支持广播、组播和连接模式 UDP。

UDP 不保证数据一定到达、不保证顺序，也不自动处理拥塞和消息重组。`socket.connect()` 只限制默认对端并过滤其他来源的数据报，不会建立类似 TCP 的可靠连接。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `dgram.Socket` | `Class` | UDP 套接字类，继承自 `EventEmitter`，通常通过 `dgram.createSocket()` 创建 |

模块本身主要导出 `createSocket()` 和 `Socket`，没有需要单独配置的模块级状态属性。

## 方法

### 模块方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `dgram.createSocket(type[, callback])` | 创建 UDP 套接字 | `type` 为 `udp4` 或 `udp6`；可注册 `message` 监听；返回 `dgram.Socket` |
| `dgram.createSocket(options[, callback])` | 按配置创建套接字 | `options` 可设置类型、地址复用、接收/发送缓冲区及信号等 |

### `dgram.Socket` 常用方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `socket.bind([port][, address][, callback])` | 监听本地地址和端口 | 端口省略或为 `0` 时由系统分配；触发 `listening` 事件 |
| `socket.bind(options[, callback])` | 按配置绑定套接字 | `options` 可包含 `port`、`address`、`exclusive`、`fd` 等 |
| `socket.address()` | 获取本地绑定地址 | 返回包含 `address`、`family`、`port` 的对象 |
| `socket.send(msg[, offset, length][, port][, address][, callback])` | 发送数据报 | `msg` 可为 Buffer、TypedArray、DataView 或字符串；连接模式下可省略对端 |
| `socket.connect(port[, address][, callback])` | 关联默认对端 | 地址默认按 UDP 类型选择本机地址；成功后触发 `connect` |
| `socket.disconnect()` | 解除已关联的对端 | 返回当前套接字；未连接时调用会抛错 |
| `socket.close([callback])` | 关闭套接字并停止接收数据报 | 关闭后触发 `close` 事件 |
| `socket.addMembership(multicastAddress[, multicastInterface])` | 加入组播组 | 可指定接收组播的网络接口 |
| `socket.dropMembership(multicastAddress[, multicastInterface])` | 离开组播组 | 不再接收对应组播组消息 |
| `socket.addSourceSpecificMembership(sourceAddress, groupAddress[, multicastInterface])` | 加入指定来源的组播 | 仅接收指定源地址发往组播组的数据 |
| `socket.dropSourceSpecificMembership(...)` | 离开指定来源的组播 | 参数与加入方法对应 |
| `socket.setBroadcast(flag)` | 启用或禁用广播 | `flag` 为布尔值 |
| `socket.setMulticastInterface(multicastInterface)` | 设置组播使用的网络接口 | 参数为接口地址字符串 |
| `socket.setMulticastLoopback(flag)` | 控制组播数据是否回送本机 | 返回套接字 |
| `socket.setMulticastTTL(ttl)` | 设置组播数据报跳数 | `ttl` 通常为 `0` 到 `255` |
| `socket.setTTL(ttl)` | 设置普通 IP 数据报 TTL | `ttl` 通常为 `1` 到 `255` |
| `socket.getRecvBufferSize()` / `socket.setRecvBufferSize(size)` | 读取或设置接收缓冲区 | 大小单位为字节；设置后系统可能调整实际值 |
| `socket.getSendBufferSize()` / `socket.setSendBufferSize(size)` | 读取或设置发送缓冲区 | 大小单位为字节 |
| `socket.getSendQueueSize()` / `socket.getSendQueueCount()` | 获取待发送字节数或数据报数 | 用于观察发送队列状态 |
| `socket.ref()` / `socket.unref()` | 控制套接字是否保持事件循环运行 | 返回当前套接字 |

### 使用示例

```js
import dgram from 'node:dgram';

const server = dgram.createSocket('udp4');
const client = dgram.createSocket('udp4');

server.on('message', (message, remote) => {
  console.log(`来自 ${remote.address}:${remote.port}：${message.toString()}`);
  client.close();
  server.close(); // 收到消息后关闭，示例不会一直占用端口
});

server.bind(0, '127.0.0.1', () => {
  const { port } = server.address(); // 端口 0 表示由系统分配空闲端口
  client.send('你好，UDP', port, '127.0.0.1');
});
```

## 参考

- [Node.js 官方文档：UDP/datagram sockets](https://nodejs.org/api/dgram.html)
