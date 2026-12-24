# node:dns

## 引入

::: code-group

```js [ESM]
import dns from 'node:dns';

dns.lookup('localhost', (error, address) => {
  if (error) throw error;
  console.log(address); // 输出本机域名解析后的 IP 地址
});
```

```js [CommonJS]
const dns = require('node:dns');

dns.lookup('localhost', (error, address) => {
  if (error) throw error;
  console.log(address); // 输出本机域名解析后的 IP 地址
});
```

:::

## 功能描述

`node:dns` 提供域名解析和 DNS 服务器配置能力，默认多数方法使用错误优先回调。Promise 形式见 [node:dns/promises](dns-promises.md)。

`dns.lookup()` 使用操作系统的 `getaddrinfo`，会受 hosts 文件和系统解析规则影响；`dns.resolve*()` 系列直接执行 DNS 查询，二者不能视为同一过程。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `dns.Resolver` | `Class` | 独立 DNS 解析器，可使用独立服务器配置和取消查询 |
| `dns.ADDRCONFIG` | `number` | `lookup()` 的地址配置标志，限制为系统已配置的地址族 |
| `dns.V4MAPPED` | `number` | `lookup()` 标志，在特定条件下返回映射为 IPv6 的 IPv4 地址 |
| `dns.ALL` | `number` | `resolve4()`、`resolve6()` 的选项，要求返回完整记录信息 |
| `dns.NODATA` 等错误码 | `string` | DNS 错误对象中的 `code` 常用值，如 `ENOTFOUND`、`ETIMEOUT`、`ECONNREFUSED` |

## 方法

### 地址查询与反向解析

| 方法 | 功能 | 回调结果 |
|------|------|----------|
| `dns.lookup(hostname[, options], callback)` | 通过系统解析器查询地址 | 默认回调 `(err, address, family)`；`options.all: true` 时返回地址对象数组 |
| `dns.lookupService(address, port, callback)` | 根据 IP 和端口反查主机与服务 | 回调 `(err, hostname, service)` |
| `dns.resolve(hostname[, rrtype], callback)` | 按记录类型执行 DNS 查询 | `rrtype` 默认 `A`；结果类型随记录类型变化 |
| `dns.resolve4(hostname[, options], callback)` | 查询 IPv4 地址记录 | 默认返回地址字符串数组 |
| `dns.resolve6(hostname[, options], callback)` | 查询 IPv6 地址记录 | 默认返回地址字符串数组 |
| `dns.resolveAny(hostname, callback)` | 查询 ANY 记录 | 返回记录对象数组；实际结果受 DNS 服务限制 |
| `dns.resolveCname(hostname, callback)` | 查询 CNAME 记录 | 返回规范名称数组 |
| `dns.resolveCaa(hostname, callback)` | 查询 CAA 记录 | 返回证书授权记录对象数组 |
| `dns.resolveMx(hostname, callback)` | 查询邮件交换记录 | 返回包含 `priority`、`exchange` 的对象数组 |
| `dns.resolveNaptr(hostname, callback)` | 查询 NAPTR 记录 | 返回 NAPTR 记录对象数组 |
| `dns.resolveNs(hostname, callback)` | 查询权威名称服务器记录 | 返回主机名数组 |
| `dns.resolvePtr(hostname, callback)` | 查询 PTR 记录 | 返回域名数组 |
| `dns.resolveSoa(hostname, callback)` | 查询 SOA 记录 | 返回 SOA 信息对象 |
| `dns.resolveSrv(hostname, callback)` | 查询服务定位记录 | 返回包含优先级、权重、端口和目标的对象数组 |
| `dns.resolveTxt(hostname, callback)` | 查询 TXT 记录 | 返回字符串数组的数组，每个 TXT 记录可包含多个字符串 |
| `dns.reverse(ip, callback)` | 对 IP 执行反向域名解析 | 返回主机名数组 |

### DNS 服务器与独立解析器

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `dns.getServers()` | 获取当前使用的 DNS 服务器 | 返回服务器地址字符串数组 |
| `dns.setServers(servers)` | 设置后续 DNS 查询使用的服务器 | 接受 IP、IPv4/IPv6 加端口等地址字符串；不影响 `lookup()` 的系统解析过程 |
| `new dns.Resolver([options])` | 创建独立解析器 | `options` 可包含超时、重试等配置 |
| `resolver.resolve*()` | 使用当前解析器执行对应查询 | 方法与模块级 `resolve*()` 对应 |
| `resolver.cancel()` | 取消该解析器尚未完成的查询 | 未完成回调会收到 `ECANCELLED` 错误 |
| `resolver.setLocalAddress([ipv4][, ipv6])` | 设置查询使用的本地地址 | 分别指定 IPv4、IPv6 本地地址 |

### 使用示例

```js
import dns from 'node:dns';

dns.lookup('localhost', { all: true }, (error, addresses) => {
  if (error) {
    console.error(`解析失败：${error.code}`);
    return;
  }

  console.log(addresses); // 输出：[{ address, family }, ...]
});
```

## 参考

- [Node.js 官方文档：DNS](https://nodejs.org/api/dns.html)
