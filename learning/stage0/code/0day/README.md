# 阶段 0 · 地图与最小调用

## 目标

跑通第一次 API 调用，理解多轮对话的本质。

## 配套代码

代码就在本目录：

| 文件 | 说明 |
|------|------|
| `chat.py` | 最小对话循环（支持多提供商切换、输出 token 与耗时） |
| `requirements.txt` | 依赖清单 |

## 前置准备

### 1. 安装 Python 3.11+

```bash
python --version  # 确认版本
```

### 2. 创建虚拟环境

```bash
# 使用 uv（推荐）
uv venv

# 或使用 venv
python -m venv .venv
```

激活（按你的终端选一种）：

```bash
# macOS / Linux (bash/zsh)
source .venv/bin/activate

# Windows CMD
.venv\Scripts\activate

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

> Windows PowerShell 首次激活若报「禁止运行脚本」，先执行一次：
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`，选 `Y`。
>
> 激活成功后，命令行提示符前会出现 `(.venv)`。

### 3. 安装依赖

在当前目录（已激活虚拟环境）安装：

```bash
pip install -r requirements.txt
```

> 用 uv 可提速：`uv pip install -r requirements.txt`。

### 4. 配置 API Key

选择一个模型提供商，获取 API Key：

| 提供商 | 文档地址 | 环境变量名 |
|--------|----------|------------|
| OpenAI | https://platform.openai.com | OPENAI_API_KEY |
| DeepSeek | https://platform.deepseek.com | DEEPSEEK_API_KEY |
| 通义 | https://dashscope.aliyun.com | DASHSCOPE_API_KEY |
| 智谱 | https://open.bigmodel.cn | ZHIPU_API_KEY |

设置环境变量（按终端选一种）：

```bash
# macOS / Linux
export OPENAI_API_KEY="your-api-key"

# Windows PowerShell
$env:OPENAI_API_KEY="your-api-key"

# Windows CMD
set OPENAI_API_KEY=your-api-key
```

### 5. 切换模型提供商

`chat.py` 内置了 4 个提供商配置（OpenAI / DeepSeek / 通义 / 智谱），切换方式二选一：

**方式 A：环境变量（不改代码）**

```bash
# macOS / Linux
export LLM_PROVIDER=deepseek

# Windows PowerShell
$env:LLM_PROVIDER="deepseek"
```

可选值：`openai`（默认）、`deepseek`、`qwen`、`zhipu`。

**方式 B：改代码**

编辑 `chat.py` 顶部的 `PROVIDERS` 字典，修改默认 `provider`，或增删提供商。每个提供商需对应 `base_url`、`model`、`env_key`（API Key 的环境变量名）。各端点已在代码里配好，无需手动改 `base_url`。

## 运行

```bash
python chat.py
```

每次回复后会打印耗时和 token 用量（prompt + completion = total），方便记录验收数据。

## 验收标准

- [ ] 能跑通对话
- [ ] 能解释 messages 数组如何滚动
- [ ] 能说清 temperature=0 和 temperature=1 的差别
- [ ] 记录 10 次调用的 token 数、耗时、费用（费用 = token 用量 × 提供商单价）

## 下一步

完成后进入 [阶段 1：LLM 应用基础](../../stage1/README.md)
