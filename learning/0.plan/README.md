# 学习计划总览

**周期 12 周 · 投入 8–10 h / 周 · 产出 5 个作品**

> 本目录放**学习计划、周资料与进度跟踪**：一个阶段一篇计划，配套周资料（阶段 0 为 1 篇，阶段 1–4 各 3 篇），进度统一记在 [`learning-progress.md`](learning-progress.md)。可运行代码在各自的 `stageN/` 里。总览、学习路线、验收清单、常见坑见 [`../README.md`](../README.md)。

---

## 阶段计划索引

| 阶段 | 周次 | 计划文档 | 代码目录 |
| --- | --- | --- | --- |
| 阶段 0 · 全局路线与最小调用 | 第 0 周 | [1.阶段0-全局路线与最小调用.md](1.阶段0-全局路线与最小调用.md) | [`../stage0/deliverable/`](../stage0/deliverable/)、[`../stage0/practice/uv_tst/`](../stage0/practice/uv_tst/) |
| 阶段 1 · LLM 应用基础 | 第 1–3 周 | [2.阶段1-LLM应用基础.md](2.阶段1-LLM应用基础.md) | [`../stage1/practice/w1-prompt/`](../stage1/practice/w1-prompt/) |
| 阶段 2 · RAG 检索增强 | 第 4–6 周 | [3.阶段2-RAG检索增强.md](3.阶段2-RAG检索增强.md) | `../stage2/practice/w4~w6/`、`../stage2/deliverable/` |
| 阶段 3 · Workflow 与 ReAct Agent | 第 7–9 周 | [4.阶段3-Workflow与ReAct.md](4.阶段3-Workflow与ReAct.md) | `../stage3/practice/w7~w9/`、`../stage3/deliverable/` |
| 阶段 4 · 工程化上线 | 第 10–12 周 | [5.阶段4-工程化上线.md](5.阶段4-工程化上线.md) | `../stage4/practice/w10~w12/`、`../stage4/deliverable/` |

---

## 周学习资料

每个阶段的周资料按阶段放在 `stageN/` 子目录里，与计划文档配套阅读：

| 阶段 | 周资料 |
| --- | --- |
| 阶段 0 | [`stage0/week0-route.md`](stage0/week0-route.md) |
| 阶段 1 | [`stage1/week1-prompt.md`](stage1/week1-prompt.md)、[`week2-session.md`](stage1/week2-session.md)、[`week3-tools.md`](stage1/week3-tools.md) |
| 阶段 2 | [`stage2/week4-data.md`](stage2/week4-data.md)、[`week5-retrieval.md`](stage2/week5-retrieval.md)、[`week6-generation.md`](stage2/week6-generation.md) |
| 阶段 3 | [`stage3/week7-workflow.md`](stage3/week7-workflow.md)、[`week8-react-agent.md`](stage3/week8-react-agent.md)、[`week9-integration.md`](stage3/week9-integration.md) |
| 阶段 4 | [`stage4/week10-service.md`](stage4/week10-service.md)、[`week11-observability.md`](stage4/week11-observability.md)、[`week12-deployment.md`](stage4/week12-deployment.md) |

---

## 每篇计划的结构

固定六段，读完就能动手，不用再翻别的：

1. **目标**：这个阶段结束时你会什么；
2. **阶段概览**：这几周怎么走，最后交出什么；
3. **学什么**：逐周的具体任务，每周末尾留了三行「随手记」（收获 / 卡点 / 下周补）；
4. **验收标准**：做到什么算过关；
5. **避坑**：这个阶段最容易翻车的地方；
6. **交付物**：阶段结束要交出的东西。

---

## 使用方式

- 开始一个阶段前，先读对应计划文档，把「验收标准」抄到同目录 [`learning-progress.md`](learning-progress.md) 的勾选项里；
- 每周按 `stageN/week*.md` 的周资料推进，练习代码写进 `../stageN/practice/w*-xxx/`，阶段成果放 `../stageN/deliverable/`；
- 每周结束后，回到计划文档对应周的「随手记」补三行：这周最大的收获、卡得最久的地方、下周想补上；
- 阶段结束后回头对一遍验收标准，全部打勾再进入下一阶段，顺序不要跳。
