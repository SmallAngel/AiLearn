# node:dns/promises

## 引入

::: code-group

```js [ESM]
import dns from 'node:dns/promises';

const result = await dns.lookup('localhost');
console.log(result); // 输出：{ address, family }
```

```js [CommonJS]
const dns = require('node:dns/promises');

async function main() {
  const result = await dns.lookup('localhost');
  console.log(result); // 输出：{ address, family }
}

void main();
```

:::

## 功能描述

`node:dns/promises` 提供 Promise 风格的域名解析 API。查询成功时返回解析结果，失败时拒绝 Promise，可直接配合 `async/await` 和 `try/catch` 使用。

其解析语义与 [node:dns](dns.md) 一致：`lookup()` 走操作系统解析机制，`resolve*()` 系列直接进行 DNS 查询。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `dnsPromises.Resolver` | `Class` | Promise 风格的独立 DNS 解析器 |
| `dnsPromises.ADDRCONFIG` | `number` | `lookup()` 的地址配置标志 |
| `dnsPromises.V4MAPPED` | `number` | `lookup()` 的 IPv4 映射标志 |
| `dnsPromises.ALL` | `number` | `resolve4()`、`resolve6()` 的完整记录选项 |

## 方法

### 地址查询与记录解析

| 方法 | 功能 | Promise 返回结果 |
|------|------|------------------|
| `lookup(hostname[, options])` | 通过系统解析器查询地址 | 默认返回 `{ address, family }`；`all: true` 时返回对象数组 |
| `lookupService(address, port)` | 反查指定 IP 和端口的主机与服务 | 返回 `{ hostname, service }` |
| `resolve(hostname[, rrtype])` | 按记录类型查询 DNS | 返回对应记录结果 |
| `resolve4(hostname[, options])` | 查询 IPv4 地址 | 默认返回字符串数组 |
| `resolve6(hostname[, options])` | 查询 IPv6 地址 | 默认返回字符串数组 |
| `resolveAny(hostname)` | 查询 ANY 记录 | 返回记录对象数组 |
| `resolveCname(hostname)` | 查询 CNAME 记录 | 返回规范名称数组 |
| `resolveCaa(hostname)` | 查询 CAA 记录 | 返回证书授权记录对象数组 |
| `resolveMx(hostname)` | 查询 MX 记录 | 返回邮件交换记录对象数组 |
| `resolveNaptr(hostname)` | 查询 NAPTR 记录 | 返回 NAPTR 记录对象数组 |
| `resolveNs(hostname)` | 查询 NS 记录 | 返回名称服务器数组 |
| `resolvePtr(hostname)` | 查询 PTR 记录 | 返回域名数组 |
| `resolveSoa(hostname)` | 查询 SOA 记录 | 返回 SOA 信息对象 |
| `resolveSrv(hostname)` | 查询 SRV 记录 | 返回服务定位记录对象数组 |
| `resolveTxt(hostname)` | 查询 TXT 记录 | 返回字符串数组的数组 |
| `reverse(ip)` | 对 IP 执行反向解析 | 返回主机名数组 |

### 服务器配置与独立解析器

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `getServers()` | 获取 DNS 服务器列表 | 同步返回地址字符串数组 |
| `setServers(servers)` | 设置 DNS 查询服务器 | 无返回值；不改变 `lookup()` 的操作系统解析机制 |
| `new dnsPromises.Resolver([options])` | 创建独立 Promise 解析器 | 返回 `Resolver` 实例 |
| `resolver.resolve*()` | 使用独立解析器查询 | 返回与对应模块方法一致的 Promise |
| `resolver.cancel()` | 取消未完成的查询 | 对应 Promise 以 `ECANCELLED` 错误拒绝 |
| `resolver.setLocalAddress([ipv4][, ipv6])` | 设置查询使用的本地地址 | 无返回值 |

### 使用示例

```js
import dns from 'node:dns/promises';

async function showLocalAddress() {
  try {
    const addresses = await dns.lookup('localhost', { all: true });
    console.log(addresses); // 输出本机域名对应的全部地址
  } catch (error) {
    console.error(`DNS 解析失败：${error.code}`, error);
  }
}

await showLocalAddress();
```

## 参考

- [Node.js 官方文档：DNS Promises API](https://nodejs.org/api/dns.html#dns-promises-api)
