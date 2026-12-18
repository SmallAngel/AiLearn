# uv_script（应用型）

uv 应用型项目示例：代码放在根目录 `main.py`，没有 `src/`，也没有 `[build-system]` 和 `[project.scripts]`，直接运行脚本即可。

## 运行

```bash
cd learning/stage0/practice/uv_tst/uv_script
uv run main.py      # 首次运行会自动创建 .venv 并生成 uv.lock
```

预期输出：

```
Hello from uv-script!
```

## 结构

```
uv_script/
├── pyproject.toml     # 只有项目元数据和依赖，无构建配置
├── .python-version    # 固定 Python 3.13
├── main.py            # 程序入口
└── README.md
```

## 适用场景

写脚本、跑 demo、单个可执行程序。需要「代码可被 import / 可打包发布 / 生成命令行命令」时，改用同级目录 `uv_package` 的包型结构。
