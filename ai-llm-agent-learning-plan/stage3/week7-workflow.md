# W7 · Workflow 五种基本形态

**第 7 周 · 约 10 小时**

---

## 学习目标

1. 掌握线性链（检索 → 生成 → 校验）
2. 掌握路由（先分类再走不同分支）
3. 掌握并行（分头处理再汇总）
4. 掌握编排者-执行者（先拆任务清单再分派）
5. 掌握评估-优化（生成 → 评审 → 修订）
6. 掌握状态传递、重试与幂等、超时
7. 实现人工确认节点
8. 实现断点续跑
9. 完成交付物 3

---

## 1. 线性链

```python
def linear_chain(input_text):
    # 步骤 1：检索
    docs = retrieve(input_text)

    # 步骤 2：生成
    answer = generate(input_text, docs)

    # 步骤 3：校验
    if not validate(answer, docs):
        answer = generate(input_text, docs, strict=True)

    return answer
```

**适用场景**：流程固定、步骤明确的任务

---

## 2. 路由

```python
def route_request(user_input):
    # 先分类
    category = classify(user_input)

    # 走不同分支
    if category == "技术支持":
        return tech_support_flow(user_input)
    elif category == "销售咨询":
        return sales_flow(user_input)
    elif category == "投诉":
        return complaint_flow(user_input)
    else:
        return default_flow(user_input)
```

**适用场景**：客服分流、多类型任务处理

---

## 3. 并行

```python
import asyncio

async def parallel_process(input_text):
    # 并行执行多个子任务
    results = await asyncio.gather(
        summarize(input_text),
        extract_keywords(input_text),
        translate(input_text)
    )

    # 汇总结果
    return {
        "summary": results[0],
        "keywords": results[1],
        "translation": results[2]
    }
```

**适用场景**：需要同时处理多个独立子任务

---

## 4. 编排者-执行者

```python
def orchestrator_worker(task):
    # 编排者：拆解任务
    subtasks = orchestrator.plan(task)

    # 执行者：并行执行
    results = []
    for subtask in subtasks:
        result = worker.execute(subtask)
        results.append(result)

    # 编排者：汇总结果
    return orchestrator.aggregate(results)
```

**适用场景**：复杂任务拆解、多步骤执行

---

## 5. 评估-优化

```python
def evaluator_optimizer(input_text, max_rounds=3):
    # 生成初稿
    draft = generate(input_text)

    for i in range(max_rounds):
        # 评审
        feedback = evaluate(draft)

        if feedback.score > 0.9:
            return draft

        # 修订
        draft = revise(draft, feedback)

    return draft
```

**适用场景**：内容生成、质量要求高的任务

---

## 6. 状态传递与工程细节

### 状态管理

```python
class WorkflowState:
    def __init__(self):
        self.data = {}
        self.current_node = None
        self.history = []

    def set(self, key, value):
        self.data[key] = value
        self.history.append((self.current_node, key, value))

    def get(self, key):
        return self.data.get(key)
```

### 重试与幂等

```python
def retry_with_idempotency(func, max_retries=3):
    for i in range(max_retries):
        try:
            # 幂等性检查：如果已执行过，直接返回缓存结果
            cache_key = get_cache_key(func)
            if cached := get_cache(cache_key):
                return cached

            result = func()
            set_cache(cache_key, result)
            return result
        except Exception as e:
            if i == max_retries - 1:
                raise
            time.sleep(2 ** i)
```

### 超时控制

```python
async def node_with_timeout(func, timeout=30):
    try:
        return await asyncio.wait_for(func(), timeout=timeout)
    except asyncio.TimeoutError:
        return {"error": "节点执行超时"}
```

---

## 7. 人工确认节点

```python
def human_in_the_loop(content, threshold=0.8):
    # 自动评估
    score = auto_evaluate(content)

    if score >= threshold:
        return content  # 自动通过

    # 需要人工确认
    print(f"内容评分：{score}，请人工审核")
    print(f"内容：{content}")

    decision = input("通过？(y/n): ")

    if decision == 'y':
        return content
    else:
        feedback = input("请提供修改意见：")
        return revise(content, feedback)
```

---

## 8. 断点续跑

```python
class CheckpointWorkflow:
    def __init__(self, checkpoint_file="checkpoint.json"):
        self.checkpoint_file = checkpoint_file
        self.state = self.load_checkpoint()

    def load_checkpoint(self):
        if os.path.exists(self.checkpoint_file):
            with open(self.checkpoint_file, 'r') as f:
                return json.load(f)
        return {"current_node": "start", "data": {}}

    def save_checkpoint(self):
        with open(self.checkpoint_file, 'w') as f:
            json.dump(self.state, f)

    def run(self):
        nodes = ["start", "node1", "node2", "node3", "end"]
        start_index = nodes.index(self.state["current_node"])

        for node in nodes[start_index:]:
            self.state["current_node"] = node
            self.execute_node(node)
            self.save_checkpoint()

    def execute_node(self, node):
        # 执行具体节点逻辑
        pass
```

---

## 交付物 3：Workflow 流水线

### 功能要求

- [ ] 至少用到两种形态（线性链 + 路由/并行）
- [ ] 含人工确认节点
- [ ] 能断点续跑
- [ ] 示例：每天 9:00 抓取资讯 → 摘要 → 人工审核 → 推送

### 技术栈

- LangGraph（推荐）或自研状态机
- FastAPI 提供 API
- 定时任务：APScheduler / Celery

---

## 验收检查

- [ ] 能实现至少两种 Workflow 形态
- [ ] 状态能在节点间正确传递
- [ ] 人工确认节点能正常工作
- [ ] 断点续跑能从中断处继续
- [ ] 交付物 3 功能完整
