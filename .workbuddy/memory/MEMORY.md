# AiLearn 项目约定（长期）

- `.workbuddy/` 与 `.agents/` 双份配置并存：修改 `.workbuddy/skills/` 或 `.workbuddy/rules/` 的内容后，必须同步修改 `.agents/` 下对应文件，保持两边一致（详见 `.workbuddy/rules/sync-agents.md`）。WorkBuddy 专有的 `agent_created: true` 仅保留在 `.workbuddy` 侧。
- 沿用 `.agents/rules/conventions.md`：AiNote/ 只放 AI 技术文档，learning/ 放学习计划与代码；修改后不自动 git 提交；提交信息用中文。
