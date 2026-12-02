# AI 学习计划进度跟踪

开始日期：2026-11-30

---

## 阶段 0 · 地图与最小调用（第 0 周）

### 环境准备
- [ ] 安装 Python 3.11+
- [ ] 安装 uv 或配置 venv
- [ ] 选择一个模型 API（DeepSeek / 通义 / 智谱 / Kimi / OpenAI）
- [ ] 获取 API Key
- [ ] 配置 VS Code / Trae 编辑器

### 核心概念
- [ ] 理解 token 是什么
- [ ] 理解上下文窗口
- [ ] 理解采样参数（temperature / top_p / max_tokens）
- [ ] 理解消息结构（system / user / assistant）

### 动手实践
- [ ] 跑通第一次 API 调用
- [ ] 编写 chat.py（30 行以内）
- [ ] 实现多轮对话
- [ ] 记录 10 次调用的 token、耗时、费用

### 阶段验收
- [ ] 不看教程能写出"发消息 → 收回复 → 保留历史"的最小循环
- [ ] 能用自己的话说清 temperature=0 和 temperature=1 的差别

---

