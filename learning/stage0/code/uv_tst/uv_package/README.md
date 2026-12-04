# uv_package（包 / 库型）

uv 包/库型项目示例：代码放在 `src/uv_package/` 下，可被 `import`，也可通过 `[project.scripts]` 生成命令行命令。

## 运行

```bash
cd learning/stage0/code/uv_tst/uv_package
uv sync             # 创建 .venv 并安装项目本身
uv run uv-package   # 运行命令行入口
```

预期输出：

```
Hello from uv-package!
```

也可以当库导入：

```python
from uv_package import main

main()              # Hello from uv-package!
```

## 结构

```
uv_package/
├── pyproject.toml         # 元数据 + [project.scripts] + [build-system]
├── .python-version        # 固定 Python 3.13
├── README.md
└── src/
    └── uv_package/
        └── __init__.py    # 包入口，main() 被绑定为 uv-package 命令
```

入口定义：

```toml
[project.scripts]
uv-package = "uv_package:main"   # 命令名 = "包名:函数名"
```

## 适用场景

代码需要被其他项目导入、需要打包发布、或需要提供命令行工具时使用。只写脚本直接运行的话，用同级目录 `uv_script` 的应用型结构更简单。
