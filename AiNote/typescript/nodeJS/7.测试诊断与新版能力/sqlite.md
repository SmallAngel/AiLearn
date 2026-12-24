# node:sqlite

## 引入

当前 Node.js 文档推荐使用 `Database`。`DatabaseSync` 是早期名称，在新版中已作为保留兼容的弃用别名。

::: code-group

```js [ESM]
import { Database } from 'node:sqlite';

const database = new Database(':memory:'); // 创建内存数据库
database.close();
```

```js [CommonJS]
const { Database } = require('node:sqlite');

const database = new Database(':memory:'); // 创建内存数据库
database.close();
```

:::

## 功能描述

`node:sqlite` 从 Node.js 22.5.0 起提供内置 SQLite 能力，可创建数据库连接、执行 SQL、使用预编译语句、注册函数和管理扩展，不需要安装单独的 SQLite npm 包。

该模块只能使用 `node:` 前缀加载。22.13.0 / 23.4.0 起不再要求 `--experimental-sqlite` 标志，但仍需按所用版本核对稳定性；当前官方文档将其标记为 Release candidate。

早期版本使用 `DatabaseSync`，当前文档使用 `Database`。尽管当前类名不再带 `Sync`，其连接和语句 API 仍同步执行，耗时操作会阻塞事件循环。

## 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `Database` | `Class` | 数据库连接类，Node.js 22.5.0 起提供，当前官方文档推荐名称 |
| `DatabaseSync` | `Class` | `Database` 的旧名称；新版中为弃用别名，旧版 Node.js 仍需使用它 |
| `StatementSync` | `Class` | 预编译 SQL 语句类型，通过 `database.prepare()` 创建 |
| `constants` | `Object` | SQLite 相关常量，如授权动作和变更类型 |
| `database.isOpen` | `boolean` | 数据库连接是否处于打开状态 |
| `database.isTransaction` | `boolean` | 当前连接是否位于事务中 |
| `database.limits` | `Object` | 当前连接的 SQLite 运行限制配置 |
| `statement.sourceSQL` | `string` | 创建语句时的原始 SQL |
| `statement.expandedSQL` | `string` | 包含已绑定参数的展开 SQL，适合诊断，注意敏感数据 |

## 方法

### 数据库连接

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `new Database(path[, options])` | 创建数据库连接 | `path` 为文件路径或 `:memory:`；选项可控制只读、外键、BigInt、数组结果、超时等 |
| `database.open()` | 打开延迟创建的连接 | 构造时设置 `open: false` 后使用 |
| `database.close()` | 关闭数据库连接 | 关闭后不能继续执行 SQL |
| `database.exec(sql)` | 执行一条或多条 SQL | 不返回查询结果，适合建表、事务和配置语句 |
| `database.prepare(sql)` | 创建预编译语句 | 返回 `StatementSync` |
| `database.location([dbName])` | 获取数据库文件位置 | 内存数据库等场景返回值依 SQLite 连接而定 |
| `database.function(name[, options], fn)` | 注册 JavaScript 标量函数 | 可在 SQL 中按指定名称调用 |
| `database.aggregate(name, options)` | 注册聚合或窗口函数 | Node.js 22.16.0 / 24.0.0 起提供 |
| `database.setAuthorizer(callback)` | 设置 SQL 授权回调 | 用于允许或拒绝特定 SQLite 操作；传入 `null` 可清除 |
| `database.loadExtension(path[, entryPoint])` | 加载 SQLite 扩展 | 需先允许扩展加载，注意原生代码安全风险 |
| `database.enableLoadExtension(allow)` | 启用或禁用扩展加载 | 参数为布尔值 |
| `database.enableDefensive(active)` | 切换 defensive 模式 | 版本敏感，用于限制可能破坏数据库文件的 SQL 能力 |
| `database.serialize([dbName])` | 序列化数据库内容 | 返回二进制数据；使用前核对版本支持 |
| `database.deserialize(buffer[, options])` | 从二进制内容恢复数据库 | 会替换目标数据库内容，谨慎使用 |

### 预编译语句

| 方法 | 功能 | 参数与返回值 |
|------|------|--------------|
| `statement.run([...params])` | 执行写入或不返回行的语句 | 返回包含 `changes`、`lastInsertRowid` 的结果对象 |
| `statement.get([...params])` | 查询第一行 | 没有结果时返回 `undefined` |
| `statement.all([...params])` | 查询全部结果行 | 返回数组；大结果集会占用较多内存 |
| `statement.iterate([...params])` | 逐行迭代查询结果 | 返回迭代器，适合逐步处理 |
| `statement.close()` | 释放预编译语句 | 不再使用该语句时调用 |
| `statement.columns()` | 获取结果列元数据 | 返回列信息数组 |
| `statement.setReadBigInts(enabled)` | 控制整数是否读取为 BigInt | 避免超出 JavaScript 安全整数范围时丢失精度 |
| `statement.setReturnArrays(enabled)` | 控制结果行是否返回数组 | 默认结果通常为无原型对象 |
| `statement.setAllowBareNamedParameters(enabled)` | 控制是否允许省略命名参数前缀 | 影响绑定对象键名 |
| `statement.setAllowUnknownNamedParameters(enabled)` | 控制是否忽略未使用的命名参数 | 默认遇到未知参数可能抛错 |

### 使用示例

以下示例使用当前 `Database` 名称，不能在 Node.js 20 上运行。

```js
import { Database } from 'node:sqlite';

const database = new Database(':memory:');
database.exec('CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT)');

const insert = database.prepare('INSERT INTO users (id, name) VALUES (?, ?)');
insert.run(1n, '张三'); // BigInt 明确写入 SQLite INTEGER
insert.close();

const query = database.prepare('SELECT id, name FROM users WHERE id = ?');
console.log(query.get(1n)); // 输出包含 id 与 name 的结果对象
query.close();
database.close();
```

## 参考

- [Node.js 官方文档：SQLite](https://nodejs.org/api/sqlite.html)
- [SQLite 官方文档](https://www.sqlite.org/docs.html)
