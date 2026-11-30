# W11 · 可观测与评估

**第 11 周 · 约 8 小时**

---

## 学习目标

1. 接入 trace（Langfuse / LangSmith）
2. 实现 prompt 版本管理
3. 实现 golden set 回归测试
4. 实现 badcase 收集与回流

---

## 1. Trace 接入

### Langfuse

```python
from langfuse import Langfuse

langfuse = Langfuse(
    public_key="your-public-key",
    secret_key="your-secret-key",
    host="https://cloud.langfuse.com"
)

# 创建 trace
trace = langfuse.trace(
    name="chat_request",
    user_id="user_123",
    metadata={"model": "gpt-4o-mini"}
)

# 记录 LLM 调用
generation = trace.generation(
    name="llm_call",
    model="gpt-4o-mini",
    input=messages,
    output=response.content,
    usage={
        "prompt_tokens": response.usage.prompt_tokens,
        "completion_tokens": response.usage.completion_tokens
    }
)

# 结束 trace
trace.update(output=final_response)
```

### LangSmith

```python
from langsmith import Client

client = Client(api_key="your-api-key")

# 使用装饰器自动追踪
from langsmith import traceable

@traceable(name="chat_request")
def chat(message):
    response = llm.chat(message)
    return response
```

---

## 2. Prompt 版本管理

### 版本化存储

```
prompts/
├── chat/
│   ├── v1.0.0.txt
│   ├── v1.1.0.txt
│   ├── v2.0.0.txt
│   └── current -> v2.0.0.txt
├── rag/
│   ├── v1.0.0.txt
│   └── current -> v1.0.0.txt
└── versions.json
```

### 版本管理代码

```python
import json
from pathlib import Path

class PromptManager:
    def __init__(self, prompts_dir="prompts"):
        self.prompts_dir = Path(prompts_dir)
        self.versions_file = self.prompts_dir / "versions.json"
        self.versions = self.load_versions()

    def load_versions(self):
        if self.versions_file.exists():
            with open(self.versions_file) as f:
                return json.load(f)
        return {}

    def get_prompt(self, name, version="current"):
        prompt_file = self.prompts_dir / name / f"{version}.txt"
        with open(prompt_file) as f:
            return f.read()

    def create_version(self, name, content, version):
        prompt_dir = self.prompts_dir / name
        prompt_dir.mkdir(exist_ok=True)

        # 保存新版本
        prompt_file = prompt_dir / f"{version}.txt"
        with open(prompt_file, 'w') as f:
            f.write(content)

        # 更新版本记录
        if name not in self.versions:
            self.versions[name] = []
        self.versions[name].append({
            "version": version,
            "created_at": datetime.now().isoformat()
        })

        with open(self.versions_file, 'w') as f:
            json.dump(self.versions, f, indent=2)

    def rollback(self, name, version):
        """回滚到指定版本"""
        current_link = self.prompts_dir / name / "current"
        target = self.prompts_dir / name / f"{version}.txt"

        if current_link.exists():
            current_link.unlink()
        current_link.symlink_to(target)
```

---

## 3. Golden Set 回归测试

### 准备 Golden Set

```python
# golden_set.json
[
    {
        "id": "test_001",
        "input": "北京今天天气怎么样？",
        "expected_output": "北京今天晴天，气温 25 度",
        "expected_tools": ["get_weather"],
        "tags": ["weather", "basic"]
    },
    {
        "id": "test_002",
        "input": "帮我计算 123 * 456",
        "expected_output": "123 * 456 = 56088",
        "expected_tools": ["calculate"],
        "tags": ["math", "basic"]
    }
    # ... 共 50 条
]
```

### 回归测试

```python
import pytest

class TestGoldenSet:
    @pytest.fixture
    def golden_set(self):
        with open("golden_set.json") as f:
            return json.load(f)

    def test_all_cases(self, golden_set):
        results = []

        for case in golden_set:
            result = self.run_case(case)
            results.append(result)

        # 计算通过率
        passed = sum(1 for r in results if r["passed"])
        pass_rate = passed / len(results)

        print(f"通过率：{pass_rate:.2%}")

        # 断言通过率不低于 90%
        assert pass_rate >= 0.9

    def run_case(self, case):
        output = chat(case["input"])

        # 检查输出
        output_match = self.compare_output(output, case["expected_output"])

        # 检查工具调用
        tools_match = self.check_tools(case["expected_tools"])

        return {
            "id": case["id"],
            "passed": output_match and tools_match,
            "output": output,
            "expected": case["expected_output"]
        }

    def compare_output(self, actual, expected):
        # 使用 LLM 评估相似度
        prompt = f"""请评估以下两个回答的相似度，返回 0-1 的分数：

回答 1：{actual}
回答 2：{expected}

分数："""

        score = llm.chat(prompt)
        return float(score) > 0.8
```

---

## 4. Badcase 收集与回流

### 收集 Badcase

```python
class BadcaseCollector:
    def __init__(self, storage_file="badcases.jsonl"):
        self.storage_file = storage_file

    def collect(self, user_input, output, feedback, metadata=None):
        badcase = {
            "timestamp": datetime.now().isoformat(),
            "input": user_input,
            "output": output,
            "feedback": feedback,
            "metadata": metadata or {}
        }

        with open(self.storage_file, 'a') as f:
            f.write(json.dumps(badcase, ensure_ascii=False) + '\n')

# 用户反馈接口
@app.post("/api/feedback")
async def submit_feedback(
    conversation_id: str,
    rating: int,  # 1-5 分
    comment: str = None
):
    conversation = get_conversation(conversation_id)

    if rating <= 2:  # 低分反馈，收集为 badcase
        collector.collect(
            user_input=conversation.last_user_message,
            output=conversation.last_assistant_message,
            feedback={"rating": rating, "comment": comment},
            metadata={"conversation_id": conversation_id}
        )

    return {"status": "ok"}
```

### Badcase 分析

```python
def analyze_badcases():
    badcases = []
    with open("badcases.jsonl") as f:
        for line in f:
            badcases.append(json.loads(line))

    # 分类统计
    categories = {}
    for case in badcases:
        category = classify_badcase(case)
        categories[category] = categories.get(category, 0) + 1

    # 生成报告
    report = {
        "total": len(badcases),
        "categories": categories,
        "recent": badcases[-10:]  # 最近 10 条
    }

    return report
```

### 回流为测试用例

```python
def convert_to_test_case(badcase):
    """将 badcase 转换为 golden set 测试用例"""
    # 人工标注正确答案
    expected_output = get_human_label(badcase)

    test_case = {
        "id": f"badcase_{badcase['timestamp']}",
        "input": badcase["input"],
        "expected_output": expected_output,
        "tags": ["badcase", "regression"],
        "source": "user_feedback"
    }

    # 添加到 golden set
    with open("golden_set.json", 'r+') as f:
        golden_set = json.load(f)
        golden_set.append(test_case)
        f.seek(0)
        json.dump(golden_set, f, indent=2)
```

---

## 练习任务

1. 接入 Langfuse 或 LangSmith
2. 建立 prompt 版本管理系统
3. 准备 50 条 golden set
4. 实现回归测试，通过率 > 90%
5. 实现 badcase 收集接口
6. 将 3 个 badcase 回流为测试用例

---

## 验收检查

- [ ] Trace 能看到每次调用的完整链路
- [ ] Prompt 修改有版本记录，可回滚
- [ ] Golden set 回归测试通过率 > 90%
- [ ] Badcase 能自动收集
- [ ] Badcase 能回流为测试用例
