# Python 使用手册

面向 AI 学习路线的 Python 日常使用指南：**选工具 → 建环境 → 装依赖 → 跑代码 → 管依赖**。具体命令在各工具手册里，这里只讲流程和怎么选，不重复罗列参数。

> 完整工具对比见 [Python-setup](Python-setup.md) 的「环境选择建议」；镜像配置汇总见同文件的「镜像配置」一节。

## 一、30 秒选工具

| 你的场景 | 用什么 | 细节在哪 |
|----------|--------|----------|
| 纯 Python 项目，要锁版本、要快（默认推荐） | **uv 项目流** | [uv 使用手册](包管理工具/uv/使用手册.md) |
| 深度学习 / 需要特定 CUDA / 多 Python 版本 | **Conda 管底层，pip 装包** | [Conda 使用手册](包管理工具/Conda/使用手册.md) |
| 已有旧项目、只想提速不想改结构 | `uv pip` 兼容层 | [uv 使用手册](包管理工具/uv/使用手册.md) 第六节 |
| 跑单个脚本、最简单 | 官方 Python + `venv` + pip | [pip 使用手册](包管理工具/pip/使用手册.md) |

一句话原则：**一个项目一个环境**，永远不往系统全局 Python 装依赖。

## 二、推荐流程：uv 项目流（新项目直接走这条）

```bash
# 1. 确认有 Python 3.11+ 和 uv（没有先装）
python --version
uv --version          # 装法见 包管理工具/uv/安装.md

# 2. 进项目目录，初始化（生成 pyproject.toml）
cd 你的项目目录
uv init

# 3. 建环境 + 装依赖（uv 自动建 .venv）
uv add openai tiktoken          # 生产依赖
uv add --dev pytest ruff         # 开发依赖
uv sync                          # 按锁文件同步环境

# 4. 跑代码（不用手动激活环境）
uv run python chat.py
uv run pytest                    # 跑 CLI 工具也一样
```

- 隔离机制（每项目一个 `.venv`、自动建自动用）见 [uv 使用手册](包管理工具/uv/使用手册.md) 第二节
- 升级依赖用 `uv add --upgrade <包>` 或 `uv lock -U`，**不要找一个叫 `upgrade` 的子命令**
- 换国内镜像见 [uv 使用手册](包管理工具/uv/使用手册.md) 第七节（镜像、代理与缓存）

## 三、备选流程：Conda（深度学习 / 多版本）

需要底层二进制（CUDA、GDAL 等）或多个 Python 版本并存时用 Conda 管环境、pip 装纯 Python 包：

```bash
# 1. 建环境（指定 Python 版本）
conda create -n llm python=3.11
conda activate llm

# 2. 装底层二进制用 conda，装纯 Python 包用 pip
conda install pytorch torchvision pytorch-cuda=12.1 -c pytorch -c nvidia
pip install openai tiktoken

# 3. 跑代码
python chat.py
```

- Conda 换源、环境迁移、改默认环境见 [Conda 使用手册](包管理工具/Conda/使用手册.md)
- pip 镜像 / 代理 / 缓存见 [pip 使用手册](包管理工具/pip/使用手册.md) 第六节
- 已有 ArcGIS 等自带 Python 的软件：**不要动它**，另装一套独立环境

## 四、依赖怎么管（最容易翻车的地方）

1. **靠锁文件复现，不靠口头记忆**：uv 项目用 `uv.lock`，pip 项目导出 `requirements.txt`（`uv export -o requirements.txt` 或 `pip freeze > requirements.txt`），conda 用 `environment.yml`。别人拿到仓库 `uv sync` / `pip install -r` / `conda env create -f` 就能还原。
2. **区分生产依赖和开发依赖**：`uv add` vs `uv add --dev`，别把 pytest、ruff 打进生产镜像。
3. **不提交 `.venv/`**：环境不入库，只提交锁文件 / 依赖清单。`.gitignore` 已忽略 `.venv/`。
4. **国内必配镜像**：否则装包经常超时。三个工具的镜像配置各不同，统一汇总在 [Python-setup](Python-setup.md) 的「镜像配置」一节。

## 五、跑代码

| 方式 | 命令 | 适用 |
|------|------|------|
| uv 项目流 | `uv run python xxx.py` | 不用激活，自动用项目环境 |
| venv / conda | 先 `activate` 再 `python xxx.py` | 传统方式 |
| Jupyter | `uv run jupyter lab` 或激活后 `jupyter lab` | 交互式探索 |

确认当前用的是哪个解释器：`which python`（macOS/Linux）或 `where python`（Windows），别一不小心又跑回系统全局 Python。

## 六、常见坑速查

| 现象 | 原因 / 解法 |
|------|-------------|
| 装了包 import 还是报 ModuleNotFound | 装到了别的环境。`where python` 确认解释器，在对应环境重装 |
| `uv: command not found` | 装完 PATH 没刷新，重开 shell。见 [uv 安装](包管理工具/uv/安装.md) |
| 装包超时 / 卡住 | 没配国内镜像。见各工具手册镜像一节 |
| geopandas /  Fiona 等编译包装不上 | 缺底层二进制。Windows 用预编译 wheel 或 conda，见 [geopandas 笔记](常用包/geopandas.md) |
| 队友环境跑不起来 | 没提交锁文件，或 Python 大版本不一致。提交锁文件并在 `.python-version` / README 注明版本 |
| 想升级某个包 | `uv add --upgrade <包>`；全量刷新 `uv lock -U && uv sync` |

## 七、一张速查表

| 目的 | uv 项目流 | pip / venv | conda |
|------|-----------|------------|-------|
| 建环境 | `uv init` / `uv venv` | `python -m venv .venv` | `conda create -n x python=3.11` |
| 装包 | `uv add <pkg>` | `pip install <pkg>` | `conda install <pkg>` 或 `pip install` |
| 跑代码 | `uv run python x.py` | 激活后 `python x.py` | 激活后 `python x.py` |
| 锁依赖 | `uv.lock`（自动） | `pip freeze > req.txt` | `conda env export > env.yml` |
| 复现环境 | `uv sync` | `pip install -r req.txt` | `conda env create -f env.yml` |
| 镜像配置 | 见 uv 手册 | 见 pip 手册第六节 | 见 Conda 安装换源 |
