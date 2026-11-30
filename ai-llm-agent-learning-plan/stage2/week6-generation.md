# W6 · 生成与评估

**第 6 周 · 约 10 小时**

---

## 学习目标

1. 掌握上下文拼装（编号 + 来源）
2. 实现回答带出处
3. 实现检索不到时拒答
4. 准备 30 条评估集
5. 测量检索命中率与答案忠实度
6. 完成交付物 2

---

## 1. 上下文拼装

```python
def build_context(retrieved_docs):
    """将检索结果拼装为上下文"""
    context_parts = []

    for i, doc in enumerate(retrieved_docs, 1):
        source = doc.metadata.get("source", "未知来源")
        content = doc.content

        context_parts.append(f"[{i}] 来源：{source}\n内容：{content}")

    return "\n\n".join(context_parts)

def build_prompt(query, context):
    return f"""基于以下参考内容回答用户问题。

参考内容：
{context}

用户问题：{query}

要求：
1. 回答必须基于参考内容，不要编造
2. 在回答中标注引用来源，如 [1] [2]
3. 如果参考内容无法回答问题，明确说明"根据现有资料无法回答"
"""
```

---

## 2. 回答带出处

```python
def generate_with_citation(query, retrieved_docs):
    context = build_context(retrieved_docs)
    prompt = build_prompt(query, context)

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}]
    )

    answer = response.choices[0].message.content

    # 提取引用
    citations = extract_citations(answer)

    return {
        "answer": answer,
        "citations": citations,
        "sources": [doc.metadata for doc in retrieved_docs]
    }

def extract_citations(answer):
    """提取回答中的引用标记 [1] [2]"""
    import re
    return re.findall(r'\[(\d+)\]', answer)
```

---

## 3. 检索不到时拒答

```python
def should_reject(retrieved_docs, threshold=0.5):
    """判断是否应该拒答"""
    if not retrieved_docs:
        return True

    # 检查最高相似度分数
    max_score = max(doc.score for doc in retrieved_docs)

    return max_score < threshold

def rag_query(query):
    retrieved = hybrid_search(query)

    if should_reject(retrieved):
        return {
            "answer": "根据现有资料无法回答这个问题。",
            "citations": [],
            "sources": []
        }

    return generate_with_citation(query, retrieved)
```

---

## 4. 准备评估集

```python
# eval_dataset.json
[
    {
        "question": "公司的年假政策是什么？",
        "expected_answer": "根据员工手册，正式员工每年享有 15 天年假",
        "relevant_docs": ["doc1", "doc3"]
    },
    {
        "question": "如何申请远程办公？",
        "expected_answer": "需要提前一周向直属领导提交申请",
        "relevant_docs": ["doc2"]
    }
    # ... 共 30 条
]
```

---

## 5. 评估指标

### 检索命中率

```python
def evaluate_retrieval(eval_dataset, search_func):
    hits = 0

    for item in eval_dataset:
        query = item["question"]
        expected_docs = set(item["relevant_docs"])

        results = search_func(query)
        retrieved_docs = set(doc.id for doc in results)

        if expected_docs & retrieved_docs:  # 有交集
            hits += 1

    return hits / len(eval_dataset)
```

### 答案忠实度

```python
def evaluate_faithfulness(answer, context):
    """评估答案是否忠于上下文"""
    prompt = f"""请评估以下回答是否完全基于给定的上下文。

上下文：{context}

回答：{answer}

评分标准：
- 1分：完全基于上下文，无添加
- 0.5分：部分基于上下文，有少量添加
- 0分：大部分内容为编造

请给出 0–1 的分数："""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}]
    )

    return float(response.choices[0].message.content)
```

---

## 交付物 2：个人知识库问答

### 功能要求

- [ ] 上传文档（PDF / Word / 网页）
- [ ] 自动解析入库
- [ ] 提问 → 带段落引用的回答
- [ ] "没找到相关内容"的兜底
- [ ] 评估集跑出基线指标

### 技术栈

- 后端：FastAPI
- 向量库：Chroma
- Embedding：BGE-large-zh
- 前端：简单 Web 界面

---

## 验收检查

- [ ] 任取 3 篇文档提问，答案能定位到具体段落
- [ ] 问文档外问题，系统会说"不知道"
- [ ] 改动分块参数，能解释指标变化
- [ ] 30 条评估集跑出检索命中率 > 80%
- [ ] 交付物 2 功能完整
