

## 一、正经解决：给你的 PG14 装 pgvector（5 分钟搞定）

### 方案 A：用现成预编译包（推荐，不用 VS）

我直接给你可用的下载地址（社区编译好、pg14、win64）：

- 仓库：https://github.com/andreiramani/pgvector_pgsql_windows/releases
- 找：**pgvector v0.7.4 for PostgreSQL 14**
- 下载：`vector-windows-pg14-x64.zip`

解压后得到 3 个文件：
```
vector.dll
vector.control
vector--0.7.4.sql
```

#### 放到正确目录（你的路径）
1. `vector.dll` → **D:\Program Files\PostgreSQL\14\lib**
2. `vector.control`、`vector--0.7.4.sql` → **D:\Program Files\PostgreSQL\14\share\extension**

（需要管理员权限覆盖）

#### 重启 PG 服务
- Win+R → `services.msc`
- 找到 `PostgreSQL-x64-14` → 右键**重启**

#### 数据库里启用扩展
```sql
CREATE EXTENSION IF NOT EXISTS vector;
SELECT extname, extversion FROM pg_extension;
```
看到 `vector | 0.7.4` 就成功。



---

## 二、备选渠道：Anaconda（conda-forge）

如果你用 conda 环境，可以直接安装 pgvector（支持 Windows）：
```bash
conda install -c conda-forge pgvector
```
安装后会自动生成适配的 `.dll` 文件，再复制到 PostgreSQL 目录即可。

---

## 3. 应急方案：直接用源码编译（最通用，无需找包）
如果上面的渠道都没找到，用你手里的 `pgvector-0.8.1.zip` 源码包，按下面步骤编译，全程 5 分钟：

### 准备：
- 安装好 Visual Studio 2022，勾选「使用 C++ 的桌面开发」
- PostgreSQL 14 路径：`D:\Program Files\PostgreSQL\14`

### 步骤：
1.  解压 `pgvector-0.8.1.zip` 到 `D:\pgvector-0.8.1`
2.  以管理员身份打开「x64 Native Tools Command Prompt for VS 2022」
3.  执行命令：
    ```cmd
    set "PGROOT=D:\Program Files\PostgreSQL\14"
    cd D:\pgvector-0.8.1
    nmake /F Makefile.win
    nmake /F Makefile.win install
    ```
4.  重启 PostgreSQL 服务，然后在 pgAdmin 里启用扩展：
    ```sql
    CREATE EXTENSION IF NOT EXISTS vector;
    ```

---

## 安装后验证（必做）
在 pgAdmin 查询窗口执行：
```sql
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';
```
输出 `vector | 0.7.4`（或你安装的版本号），就说明成功了 ✅

---

💡 小提示：
- 预编译包必须和你的 PostgreSQL **主版本号完全匹配**（PG14 只能用 pg14 的包，不能用 pg15/pg16 的）
- 复制文件后一定要重启 PostgreSQL 服务，否则扩展加载失败
- 编译方式虽然需要 VS，但能保证和你的系统环境 100% 兼容，不会出现版本不匹配的问题

需要我帮你找一个直接适配你 PostgreSQL 14.2 的预编译包链接吗？