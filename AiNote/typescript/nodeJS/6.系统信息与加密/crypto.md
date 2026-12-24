# node:crypto

## 引入

::: code-group

```js [ESM]
import { createHash, randomUUID } from 'node:crypto';

console.log(createHash('sha256').update('hello').digest('hex'));
console.log(randomUUID()); // 输出一个随机 UUID
```

```js [CommonJS]
const { createHash, randomUUID } = require('node:crypto');

console.log(createHash('sha256').update('hello').digest('hex'));
console.log(randomUUID()); // 输出一个随机 UUID
```

:::

## 功能描述

`node:crypto` 基于 OpenSSL 提供密码学能力，覆盖安全随机数、哈希、HMAC、对称加密、非对称加密、数字签名、密钥交换、密钥派生以及 Web Crypto API。

密码学 API 的参数选择直接影响安全性。不要用普通哈希保存密码，不要复用 AEAD 算法要求的唯一 IV，也不要把 MD5、SHA-1 用于数字签名、完整性防伪等安全场景。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `crypto.constants` | `Object` | OpenSSL 和加密操作使用的常量，如 RSA 填充方式、点转换格式和 DH 检查选项 |
| `crypto.webcrypto` | `Crypto` | 与浏览器 Web Crypto API 对齐的加密接口 |
| `crypto.subtle` | `SubtleCrypto` | `webcrypto.subtle` 的直接入口，提供摘要、签名和密钥操作 |
| `crypto.KeyObject` | `Class` | 封装对称或非对称密钥，控制密钥类型、导出和句柄生命周期 |
| `crypto.Certificate` | `Class` | 处理 SPKAC 证书挑战相关操作 |
| `crypto.Cipher` / `crypto.Decipher` | `Class` | 由 `createCipheriv()`、`createDecipheriv()` 创建的加解密对象类型 |
| `crypto.Hash` / `crypto.Hmac` | `Class` | 哈希与 HMAC 计算对象类型，支持流式 `update()` |
| `crypto.Sign` / `crypto.Verify` | `Class` | 流式数字签名与验签对象类型 |
| `crypto.DiffieHellman` / `crypto.ECDH` | `Class` | DH 与椭圆曲线 DH 密钥交换对象类型 |

## 方法

### 随机数与哈希

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `randomBytes(size[, callback])` | 生成密码学安全随机字节 | 回调形式异步返回 `Buffer`，省略回调时同步返回 |
| `randomInt([min, ]max[, callback])` | 生成指定范围内的安全随机整数 | 范围为 `min <= n < max`；支持回调或同步返回 |
| `randomUUID([options])` | 生成随机 UUID | 返回版本 4 UUID 字符串；`disableEntropyCache` 可控制缓存 |
| `randomFill(buffer, ...[, callback])` | 用安全随机数填充现有缓冲区 | 支持 TypedArray、DataView、Buffer；有同步和异步形式 |
| `getRandomValues(typedArray)` | 按 Web Crypto 方式填充随机值 | 返回传入的整数 TypedArray |
| `createHash(algorithm[, options])` | 创建哈希计算对象 | 支持 `sha256`、`sha512` 等；配合 `update()`、`digest()` 使用 |
| `getHashes()` | 获取当前 OpenSSL 支持的哈希算法 | 返回算法名称数组 |
| `createHmac(algorithm, key[, options])` | 创建基于密钥的消息认证码对象 | 配合 `update()`、`digest()` 使用 |
| `timingSafeEqual(a, b)` | 以恒定时间比较两个等长二进制值 | 返回布尔值；输入长度不同会抛错 |

### 对称加密

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `createCipheriv(algorithm, key, iv[, options])` | 创建加密器 | 返回 `Cipher`；算法、密钥和 IV 长度必须匹配 |
| `createDecipheriv(algorithm, key, iv[, options])` | 创建解密器 | 返回 `Decipher`；GCM 模式还需设置认证标签 |
| `getCiphers()` | 获取支持的加密算法 | 返回算法名称数组 |
| `createSecretKey(key[, encoding])` | 包装对称密钥 | 返回 `KeyObject` |
| `generateSecretKey(algorithm, options, callback)` | 异步生成对称密钥 | 常用 `aes` 算法；回调接收 `KeyObject` |
| `generateSecretKeySync(algorithm, options)` | 同步生成对称密钥 | 返回 `KeyObject` |

### 非对称密钥、加解密与签名

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `generateKeyPair(type, options, callback)` | 异步生成非对称密钥对 | 支持 RSA、RSA-PSS、DSA、EC、Ed25519 等类型 |
| `generateKeyPairSync(type, options)` | 同步生成非对称密钥对 | 返回 `{ publicKey, privateKey }` |
| `createPublicKey(key)` | 从公钥或私钥创建公钥对象 | 返回公钥 `KeyObject` |
| `createPrivateKey(key)` | 导入私钥 | 返回私钥 `KeyObject` |
| `publicEncrypt(key, buffer)` | 使用公钥加密数据 | 返回密文 `Buffer`；只适合小块数据 |
| `privateDecrypt(key, buffer)` | 使用私钥解密数据 | 返回明文 `Buffer` |
| `privateEncrypt(key, buffer)` | 使用私钥执行特定 RSA 操作 | 常用于底层协议，不能替代标准签名 API |
| `publicDecrypt(key, buffer)` | 使用公钥执行对应 RSA 解密操作 | 返回 `Buffer` |
| `sign(algorithm, data, key)` | 对数据生成数字签名 | 返回签名 `Buffer`；Ed25519 等算法的 `algorithm` 可为 `null` |
| `verify(algorithm, data, key, signature)` | 验证数字签名 | 返回布尔值 |
| `createSign(algorithm)` / `createVerify(algorithm)` | 创建流式签名或验签对象 | 配合 `update()`、`sign()` 或 `verify()` 使用 |

### 密钥交换与派生

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `pbkdf2(password, salt, iterations, keylen, digest, callback)` | 异步使用 PBKDF2 派生密钥 | 回调接收派生后的 `Buffer`；迭代次数需按安全基线配置 |
| `pbkdf2Sync(...)` | 同步使用 PBKDF2 派生密钥 | 返回 `Buffer`，会阻塞事件循环 |
| `scrypt(password, salt, keylen[, options], callback)` | 异步使用 scrypt 派生密钥 | 适合口令散列；可配置成本参数和最大内存 |
| `scryptSync(password, salt, keylen[, options])` | 同步使用 scrypt 派生密钥 | 返回 `Buffer`，会阻塞事件循环 |
| `hkdf(digest, ikm, salt, info, keylen, callback)` | 异步执行 HKDF | 回调接收派生密钥；适合从已有密钥材料派生子密钥 |
| `hkdfSync(...)` | 同步执行 HKDF | 返回 `ArrayBuffer` |
| `createDiffieHellman(...)` | 创建 DH 密钥交换对象 | 可传入 prime/generator 或知名组名称 |
| `getDiffieHellman(groupName)` | 使用预定义 DH 组 | 返回 `DiffieHellman` 对象 |
| `createECDH(curveName)` | 创建椭圆曲线 DH 对象 | 返回 `ECDH` 对象 |
| `diffieHellman(options)` | 根据双方密钥计算共享秘密 | 返回共享秘密 `Buffer` |

### 使用示例

```js
import { createHash, createHmac, randomBytes } from 'node:crypto';

const digest = createHash('sha256')
  .update('hello', 'utf8')
  .digest('hex');

const key = randomBytes(32); // 实际项目应通过安全的密钥管理系统保存密钥
const signature = createHmac('sha256', key)
  .update('hello', 'utf8')
  .digest('hex');

console.log(`SHA-256：${digest}`);
console.log(`HMAC-SHA-256：${signature}`);
```

## 参考

- [Node.js 官方文档：Crypto](https://nodejs.org/api/crypto.html)
- [Node.js 官方文档：Web Crypto API](https://nodejs.org/api/webcrypto.html)
