# node:sea

## 引入

::: code-group

```js [ESM]
import { isSea } from 'node:sea';

console.log(isSea()); // 普通 node 进程输出 false，SEA 中输出 true
```

```js [CommonJS]
const { isSea } = require('node:sea');

console.log(isSea()); // 普通 node 进程输出 false，SEA 中输出 true
```

:::

## 功能描述

`node:sea` 是单文件可执行应用（Single Executable Application，SEA）的运行时 API，可判断当前进程是否为 SEA，并读取构建时注入的资源。

SEA 功能从 Node.js 18.16.0、19.7.0 起提供，当前仍处于活跃开发阶段。构建 SEA 还需要生成 preparation blob、复制 Node.js 可执行文件并注入 blob；`node:sea` 本身只负责运行时的检测与资源访问。

## 属性

`node:sea` 主要导出函数，没有独立的模块级状态属性。资源内容来自构建时 SEA 配置的 `assets` 字段，键名必须与构建配置一致。

## 方法

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `sea.isSea()` | 判断当前进程是否为单文件可执行应用 | 返回布尔值；普通 `node app.js` 进程中为 `false` |
| `sea.getAsset(key)` | 获取资源副本 | 返回包含资源内容的 `ArrayBuffer`；非 SEA 或键不存在时会抛错 |
| `sea.getAsset(key, encoding)` | 按指定编码读取文本资源 | 如 `utf8`，返回解码后的字符串 |
| `sea.getAssetAsBlob(key[, options])` | 以 Blob 形式读取资源 | `options.type` 可指定媒体类型，返回 `Blob` |
| `sea.getRawAsset(key)` | 获取原始资源视图 | 返回不复制数据的 `ArrayBuffer`，适合减少大资源复制开销 |
| `sea.getAssetKeys()` | 获取全部资源键名 | 返回字符串数组；非 SEA 环境中调用会抛错 |

### 使用示例

```js
import { getAsset, getAssetKeys, isSea } from 'node:sea';

if (!isSea()) {
  throw new Error('此示例需要在构建后的 SEA 可执行文件中运行');
}

console.log(getAssetKeys()); // 输出构建时注入的资源键名
const configText = getAsset('config.json', 'utf8');
const config = JSON.parse(configText);
console.log(config); // 输出 config.json 资源解析后的内容
```

资源读取依赖实际 SEA 构建配置。普通 Node.js 进程应先使用 `isSea()` 判断，不要直接调用资源 API。

## 参考

- [Node.js 官方文档：Single executable applications](https://nodejs.org/api/single-executable-applications.html)
- [Node.js 官方文档：SEA API](https://nodejs.org/api/single-executable-applications.html#single-executable-application-api)
