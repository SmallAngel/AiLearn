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

::: code-group

```python [Python]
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

```typescript [TypeScript]
interface RetrievedDoc {
  content: string;
  metadata: { source?: string; [key: string]: unknown };
  score?: number;
}

function buildContext(retrievedDocs: RetrievedDoc[]): string {
  /** 将检索结果拼装为上下文 */
  const contextParts = retrievedDocs.map((doc, i) => {
    const source = doc.metadata.source ?? '未知来源';
    const content = doc.content;

    return `[${i + 1}] 来源：${source}\n内容：${content}`; // 编号从 1 开始
  });

  return contextParts.join('\n\n');
}

function buildPrompt(query: string, context: string): string {
  return `基于以下参考内容回答用户问题。

参考内容：
${context}

用户问题：${query}

要求：
1. 回答必须基于参考内容，不要编造
2. 在回答中标注引用来源，如 [1] [2]
3. 如果参考内容无法回答问题，明确说明"根据现有资料无法回答"
`;
}

const context = buildContext([
  { content: '正式员工每年享有 15 天年假', metadata: { source: '员工手册.pdf' } },
]);
// 输出: [1] 来源：员工手册.pdf（换行）内容：正式员工每年享有 15 天年假
console.log(context);
console.log(buildPrompt('公司的年假政策是什么？', context)); // 输出拼装好的完整提示词
```

:::

---

## 2. 回答带出处

::: code-group

```python [Python]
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

```typescript [TypeScript]
import process from 'node:process';
import OpenAI from 'openai'; // 需安装: npm i openai

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // 从环境变量读取密钥
  baseURL: process.env.OPENAI_BASE_URL, // 可选：兼容 OpenAI 的端点地址
});

async function generateWithCitation(query: string, retrievedDocs: RetrievedDoc[]) {
  const context = buildContext(retrievedDocs);
  const prompt = buildPrompt(query, context);

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
  });

  const answer = response.choices[0].message.content ?? '';

  // 提取引用
  const citations = extractCitations(answer);

  return {
    answer,
    citations,
    sources: retrievedDocs.map(doc => doc.metadata),
  };
}

function extractCitations(answer: string): string[] {
  /** 提取回答中的引用标记 [1] [2] */
  return [...answer.matchAll(/\[(\d+)\]/g)].map(match => match[1]);
}

const docs: RetrievedDoc[] = [
  { content: '正式员工每年享有 15 天年假', metadata: { source: '员工手册.pdf' } },
];
const result = await generateWithCitation('公司的年假政策是什么？', docs);
console.log(result.answer); // 预期输出: 根据员工手册，正式员工每年享有 15 天年假 [1]
console.log(result.citations); // 预期输出: ['1']
```

:::

---

## 3. 检索不到时拒答

::: code-group

```python [Python]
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

```typescript [TypeScript]
function shouldReject(retrievedDocs: RetrievedDoc[], threshold = 0.5): boolean {
  /** 判断是否应该拒答 */
  if (retrievedDocs.length === 0) {
    return true;
  }

  // 检查最高相似度分数
  const maxScore = Math.max(...retrievedDocs.map(doc => doc.score ?? 0));

  return maxScore < threshold;
}

async function ragQuery(query: string) {
  // hybridSearch 来自 W5 的混合检索实现，返回含 content / metadata / score 的文档列表
  const retrieved = await hybridSearch(query);

  if (shouldReject(retrieved)) {
    return {
      answer: '根据现有资料无法回答这个问题。',
      citations: [] as string[],
      sources: [] as RetrievedDoc['metadata'][],
    };
  }

  return generateWithCitation(query, retrieved);
}

// 问文档外的问题时走拒答分支
const answer = await ragQuery('今天北京的天气怎么样？');
console.log(answer.answer); // 预期输出: 根据现有资料无法回答这个问题。
```

:::

---

## 4. 准备评估集

::: code-group

```python [Python]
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

```typescript [TypeScript]
// eval_dataset.json
interface EvalItem {
  question: string;
  expected_answer: string;
  relevant_docs: string[];
}

const evalDataset: EvalItem[] = [
  {
    question: '公司的年假政策是什么？',
    expected_answer: '根据员工手册，正式员工每年享有 15 天年假',
    relevant_docs: ['doc1', 'doc3'],
  },
  {
    question: '如何申请远程办公？',
    expected_answer: '需要提前一周向直属领导提交申请',
    relevant_docs: ['doc2'],
  },
  // 其余条目按相同结构补充，共 30 条
];

console.log(evalDataset.length); // 输出: 2（示例仅展示前 2 条）
```

:::

---

## 5. 评估指标

### 检索命中率

::: code-group

```python [Python]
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

```typescript [TypeScript]
interface SearchHit {
  id: string;
}

async function evaluateRetrieval(
  evalDataset: EvalItem[],
  searchFunc: (query: string) => Promise<SearchHit[]>,
): Promise<number> {
  let hits = 0;

  for (const item of evalDataset) {
    const query = item.question;
    const expectedDocs = new Set(item.relevant_docs);

    const results = await searchFunc(query);
    const retrievedDocs = new Set(results.map(doc => doc.id));

    // 有交集即命中
    if ([...expectedDocs].some(id => retrievedDocs.has(id))) {
      hits += 1;
    }
  }

  return hits / evalDataset.length;
}

// search 为前文的检索函数（如 W5 的 search），返回带 id 的结果列表
const hitRate = await evaluateRetrieval(evalDataset, query => search(query, 5));
console.log(hitRate.toFixed(2)); // 预期输出: 0.85（示例值，验收要求 > 0.8）
```

:::

### 答案忠实度

::: code-group

```python [Python]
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

```typescript [TypeScript]
async function evaluateFaithfulness(answer: string, context: string): Promise<number> {
  /** 评估答案是否忠于上下文 */
  const prompt = `请评估以下回答是否完全基于给定的上下文。

上下文：${context}

回答：${answer}

评分标准：
- 1分：完全基于上下文，无添加
- 0.5分：部分基于上下文，有少量添加
- 0分：大部分内容为编造

请给出 0–1 的分数：`;

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
  });

  return parseFloat(response.choices[0].message.content ?? '0');
}

const score = await evaluateFaithfulness(
  '根据员工手册，正式员工每年享有 15 天年假 [1]',
  '[1] 来源：员工手册.pdf\n内容：正式员工每年享有 15 天年假',
);
console.log(score); // 预期输出: 1
```

:::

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
