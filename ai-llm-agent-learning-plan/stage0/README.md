# 阶段 0 · 地图与最小调用

## 目标

跑通第一次 API 调用，理解多轮对话的本质。

## 配套代码

代码位于 [`code/stage0/`](../../code/stage0/)：

| 文件 | 说明 |
|------|------|
| `chat.py` | 30 行最小对话循环 |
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
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# 或使用 venv
python -m venv .venv
source .venv/bin/activate
```

### 3. 安装依赖

进入代码目录后安装：

```bash
cd code/stage0
pip install -r requirements.txt
```

### 4. 配置 API Key

选择一个模型提供商，获取 API Key：

| 提供商 | 文档地址 | 环境变量名 |
|--------|----------|------------|
| OpenAI | https://platform.openai.com | OPENAI_API_KEY |
| DeepSeek | https://platform.deepseek.com | DEEPSEEK_API_KEY |
| 通义 | https://dashscope.aliyun.com | DASHSCOPE_API_KEY |
| 智谱 | https://open.bigmodel.cn | ZHIPU_API_KEY |

```bash
# 设置环境变量
export OPENAI_API_KEY="your-api-key"
```

### 5. 修改模型名称（如使用非 OpenAI）

编辑 `chat.py`，修改 `model` 参数：

```python
# DeepSeek
model="deepseek-chat"

# 通义
model="qwen-turbo"

# 智谱
model="glm-4"
```

## 运行

```bash
python chat.py
```

## 验收标准

- [ ] 能跑通对话
- [ ] 能解释 messages 数组如何滚动
- [ ] 能说清 temperature=0 和 temperature=1 的差别
- [ ] 记录 10 次调用的 token 数、耗时、费用

## 下一步

完成后进入 [阶段 1：LLM 应用基础](../stage1/README.md)
