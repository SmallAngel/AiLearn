# uv_package（包 / 库型）

uv 包/库型项目示例：代码放在 `src/uv_package/` 下，单个顶层包内部按功能拆子包，可被 `import`，也可通过 `[project.scripts]` 生成命令行命令。

## 运行

```bash
cd learning/stage0/practice/uv_tst/uv_package
uv sync             # 创建 .venv 并安装项目本身
uv run hello        # 运行命令行入口
```

预期输出：

```
Hello from uv-package!
```

也可以当库导入（含子包）：

```python
from uv_package import main           # 顶层包入口

main()                                # Hello from uv-package!

from uv_package.chat import main as chat_main

chat_main()                           # hello world
```

## 结构

```
uv_package/
├── pyproject.toml          # 元数据 + [project.scripts] + [build-system]
├── .python-version         # 固定 Python 3.13
├── README.md
└── src/
    └── uv_package/         # 唯一的顶层包，名字 = project.name 转下划线
        ├── __init__.py     # 包入口，main() 被绑定为 hello 命令
        └── chat/
            └── __init__.py # 子包，导入用 from uv_package.chat import ...
```

入口定义：

```toml
[project.scripts]
hello = "uv_package:main"   # 命令名 = "包名:函数名"
```

## 一个包 + 多个子包

功能变多时不要往 `src/` 平级加包，而是在 `uv_package/` 内部拆子目录，每个子目录带 `__init__.py`：

```
src/uv_package/
├── __init__.py
├── chat/__init__.py
└── tools/__init__.py
```

```python
from uv_package.chat import main     # 子包
from uv_package.tools import retry   # 子包
```

打包时 `module-name` 指向顶层包 `uv_package`，整个目录（含所有子包）一起被收录，无需额外配置。

## 项目名、包目录名、命令名是三回事

| 名称 | 当前值 | 作用 | 由谁决定 |
|------|--------|------|----------|
| 项目（发行）名 | `uv-package` | 打包后的包名，`pip install` 时显示 | `[project].name` |
| 导入包目录 | `uv_package` | `import uv_package` 用的名字 | 默认由 `project.name` 推导：小写、`-` 和 `.` 换成 `_`；也可用 `module-name` 显式指定 |
| 命令名 | `hello` | 终端里敲的命令 | `[project.scripts]` 左边 |

关键配置：

```toml
[project]
name = "uv-package"        # 推导出模块名 uv_package

[project.scripts]
hello = "uv_package:main"  # 命令名 = 包名:函数名
```

如果想让包目录名和项目名不同，才需要显式写：

```toml
[tool.uv.build-backend]
module-name = "helloworld" # 此时 src 下必须是 src/helloworld/__init__.py
module-root = "src"
```

两者不一致时，构建会报：

```
cause: Expected a Python module at: src\uv_package\__init__.py
```

## 命令名可以改吗

可以。`[project.scripts]` 左边是自定义命令名，右边必须对应真实的「包名:函数名」。

| 部分 | 能否改 | 规则 |
|------|--------|------|
| 左边 `hello` | 可以任意命名 | 只能含字母、数字、`-`、`_`；不能有空格；避免与 `python`、`uv`、`pip` 等系统命令重名 |
| 右边 `uv_package` | 改名需同步 | 对应 `src/uv_package/`，目录改名后这里同步改（若用了 `module-name` 也要改） |
| 右边 `main` | 改名需同步 | 对应 `__init__.py` 的 `def main()` |

改完重新同步即可生效：

```bash
uv sync             # 重新生成命令脚本
uv run hello        # Hello from uv-package!
```

不执行 `uv sync` 直接 `uv run hello` 也可以，uv 会检测到配置变化自动重装。

## 常见坑

**文件头注释里的 Windows 路径导致语法错误**。koroFileHeader 生成的头部含 `FilePath: \AiLearn\learning\...`，普通字符串会把 `\u` 当 Unicode 转义：

```
SyntaxError: (unicode error) 'unicodeescape' codec can't decode bytes ... truncated \uXXXX escape
```

解决办法：文件头用原始字符串 `r'''...'''`。

## 适用场景

代码需要被其他项目导入、需要打包发布、或需要提供命令行工具时使用。只写脚本直接运行的话，用同级目录 `uv_script` 的应用型结构更简单。
