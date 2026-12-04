# uv_tst

stage0 的 uv 练习根目录，用两个子项目对比 **应用型** 与 **包 / 库型** 两种项目结构。

| 目录 | 形态 | 启动命令 | 输出 |
|------|------|----------|------|
| `uv_script/` | 应用型（`uv init`） | `uv run main.py` | `Hello from uv-script!` |
| `uv_package/` | 包 / 库型（`uv init --package`） | `uv run uv-package` | `Hello from uv-package!` |

## 两种形态对比

| 对比项 | 应用型 `uv_script` | 包 / 库型 `uv_package` |
|--------|--------------------|------------------------|
| 代码位置 | 根目录 `main.py` | `src/uv_package/` |
| `[build-system]` | 无 | 有（`uv_build`） |
| `[project.scripts]` | 无 | 有（生成 `uv-package` 命令） |
| 能否被 `import` | 不方便 | 可以 |
| 适用场景 | 写脚本、跑 demo | 发库、提供命令行工具 |

## 快速运行

```bash
# 应用型
cd learning/stage0/code/uv_tst/uv_script
uv run main.py

# 包 / 库型
cd learning/stage0/code/uv_tst/uv_package
uv sync
uv run uv-package
```

两个项目首次运行时都会自动创建各自的 `.venv` 并生成 `uv.lock`。
