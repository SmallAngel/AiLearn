---
description: 修改 .workbuddy 下 skills 或 rules 内容时，同步修改 .agents 下对应文件
alwaysApply: true
enabled: true
---

# 同步 .agents 对应内容

修改 `.workbuddy/skills/` 或 `.workbuddy/rules/` 下的内容后，必须同步修改 `.agents/` 下的对应文件，保持两边一致。

- 路径对应：`.workbuddy/skills/<name>/...` ↔ `.agents/skills/<name>/...`；`.workbuddy/rules/<file>.md` ↔ `.agents/rules/<file>.md`。
- 新增、编辑、删除、重命名文件时，两边同时处理。
- WorkBuddy 专有 frontmatter 字段（如 `SKILL.md` 中的 `agent_created: true`）仅保留在 `.workbuddy` 侧，其余内容保持一致。

