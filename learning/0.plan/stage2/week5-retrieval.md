# W5 · 检索侧：Embedding、向量库、重排

**第 5 周 · 约 8 小时**

---

## 学习目标

1. 掌握 Embedding 模型选型
2. 掌握向量库搭建（Chroma 起步）
3. 掌握相似度与 top-k
4. 掌握混合检索（向量 + BM25）
5. 掌握 rerank

---

## 1. Embedding 模型选型

### 中文模型推荐

| 模型 | 特点 | 适用场景 |
|------|------|----------|
| BGE-M3 | 多语言、多粒度 | 通用场景 |
| BGE-large-zh | 中文优化 | 中文文档 |
| text-embedding-3-small | OpenAI | 多语言 |

### 使用示例

::: code-group

```python [Python]
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('BAAI/bge-large-zh-v1.5')

# 生成向量
texts = ["这是第一段文本", "这是第二段文本"]
embeddings = model.encode(texts)
```

```typescript [TypeScript]
import { pipeline } from '@huggingface/transformers'; // 需安装: npm i @huggingface/transformers

// 加载中文 Embedding 模型（首次运行自动下载权重；需 ONNX 版本，这里用 Xenova 转换仓库）
const extractor = await pipeline('feature-extraction', 'Xenova/bge-large-zh-v1.5');

// 生成向量
const texts = ['这是第一段文本', '这是第二段文本'];
const output = await extractor(texts, { pooling: 'mean', normalize: true });
const embeddings = output.tolist() as number[][];

console.log(embeddings.length); // 输出: 2
console.log(embeddings[0].length); // 输出: 1024（bge-large-zh 向量维度）
```

:::

---

## 2. 向量库搭建

### Chroma（推荐起步）

::: code-group

```python [Python]
import chromadb

# 创建客户端
client = chromadb.Client()

# 创建集合
collection = client.create_collection("my_docs")

# 添加文档
collection.add(
    documents=["文档内容1", "文档内容2"],
    metadatas=[{"source": "doc1"}, {"source": "doc2"}],
    ids=["id1", "id2"]
)

# 查询
results = collection.query(
    query_texts=["查询内容"],
    n_results=5
)
```

```typescript [TypeScript]
// 需安装: npm i chromadb @chroma-core/default-embed（默认嵌入函数）
import { ChromaClient } from 'chromadb';

// 创建客户端
const client = new ChromaClient();

// 创建集合
const collection = await client.createCollection({ name: 'my_docs' });

// 添加文档
await collection.add({
  documents: ['文档内容1', '文档内容2'],
  metadatas: [{ source: 'doc1' }, { source: 'doc2' }],
  ids: ['id1', 'id2'],
});

// 查询
const results = await collection.query({
  queryTexts: ['查询内容'],
  nResults: 5,
});

console.log(results.documents); // 输出: [['文档内容1', '文档内容2']]（按相似度排序）
```

:::

### 生产环境替代方案

- **pgvector**：PostgreSQL 扩展，适合已有 PG 的场景
- **Qdrant**：专业向量数据库，适合大规模

---

## 3. 相似度与 Top-K

::: code-group

```python [Python]
def search(query, top_k=5):
    # 生成查询向量
    query_embedding = model.encode([query])

    # 检索
    results = collection.query(
        query_embeddings=query_embedding,
        n_results=top_k
    )

    return results
```

```typescript [TypeScript]
async function search(query: string, topK = 5) {
  // 生成查询向量（extractor 来自前文 Embedding 示例）
  const output = await extractor([query], { pooling: 'mean', normalize: true });
  const queryEmbedding = output.tolist() as number[][];

  // 检索（collection 来自前文 Chroma 示例）
  const results = await collection.query({
    queryEmbeddings: queryEmbedding,
    nResults: topK,
  });

  return results;
}

const results = await search('年假政策', 3);
console.log(results.documents); // 输出: 最相关的 3 条文档内容
```

:::

**Top-K 选择**：
- 太少（1–2）：可能漏掉相关内容
- 太多（10+）：引入噪声，增加 token 消耗
- 建议：3–5，配合 rerank

---

## 4. 混合检索

::: code-group

```python [Python]
from rank_bm25 import BM25Okapi

def hybrid_search(query, top_k=5):
    # 向量检索
    vector_results = vector_search(query, top_k)

    # BM25 检索
    bm25_results = bm25_search(query, top_k)

    # 合并去重
    combined = merge_results(vector_results, bm25_results)

    return combined[:top_k]
```

```typescript [TypeScript]
interface SearchResult {
  id: string;
  content: string;
  score: number;
}

// 中文分词：Node 16+ 内置 Intl.Segmenter，无需额外依赖
const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });
const tokenize = (text: string): string[] =>
  [...segmenter.segment(text)]
    .filter(seg => seg.isWordLike)
    .map(seg => seg.segment.toLowerCase());

// BM25（Okapi）打分器：corpus 为分词后的文档列表
function buildBm25(corpus: string[][]) {
  const avgLen = corpus.reduce((sum, doc) => sum + doc.length, 0) / corpus.length;
  const df = new Map<string, number>();
  for (const doc of corpus) {
    for (const term of new Set(doc)) df.set(term, (df.get(term) ?? 0) + 1);
  }
  const k1 = 1.5;
  const b = 0.75;

  return (queryTerms: string[], doc: string[]): number => {
    const tf = new Map<string, number>();
    for (const term of doc) tf.set(term, (tf.get(term) ?? 0) + 1);

    return queryTerms.reduce((total, term) => {
      const f = tf.get(term) ?? 0;
      if (f === 0) return total;
      const n = df.get(term) ?? 0;
      const idf = Math.log(1 + (corpus.length - n + 0.5) / (n + 0.5)); // 稀有词权重更高
      const norm = (f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.length) / avgLen));
      return total + idf * norm;
    }, 0);
  };
}

// 向量检索：生成查询向量后从 Chroma 取 topK（collection / extractor 来自前文示例）
async function vectorSearch(query: string, topK: number): Promise<SearchResult[]> {
  const output = await extractor([query], { pooling: 'mean', normalize: true });
  const res = await collection.query({
    queryEmbeddings: output.tolist() as number[][],
    nResults: topK,
  });
  const ids = res.ids[0] ?? [];
  const contents = res.documents[0] ?? [];
  const distances = res.distances?.[0] ?? [];
  return ids.map((id, i) => ({
    id,
    content: contents[i] ?? '',
    score: 1 - (distances[i] ?? 1), // 距离转相似度，仅用于融合排序
  }));
}

// 全量文档（实际项目从 Chroma 读出）与 BM25 索引
const allDocs = [
  { id: 'id1', content: '正式员工每年享有 15 天年假' },
  { id: 'id2', content: '远程办公需提前一周向直属领导申请' },
];
const bm25 = buildBm25(allDocs.map(doc => tokenize(doc.content)));

// BM25 检索：对全量文档打分取 topK
function bm25Search(query: string, topK: number): SearchResult[] {
  const queryTerms = tokenize(query);
  return allDocs
    .map(doc => ({
      id: doc.id,
      content: doc.content,
      score: bm25(queryTerms, tokenize(doc.content)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

// 合并去重：同一 id 分数按权重融合后重排
function mergeResults(
  vectorResults: SearchResult[],
  bm25Results: SearchResult[],
  alpha = 0.5,
): SearchResult[] {
  const merged = new Map<string, SearchResult>();
  for (const r of vectorResults) {
    merged.set(r.id, { ...r, score: r.score * alpha });
  }
  for (const r of bm25Results) {
    const prev = merged.get(r.id);
    if (prev) {
      prev.score += r.score * (1 - alpha);
    } else {
      merged.set(r.id, { ...r, score: r.score * (1 - alpha) });
    }
  }
  return [...merged.values()].sort((a, b) => b.score - a.score);
}

async function hybridSearch(query: string, topK = 5): Promise<SearchResult[]> {
  // 向量检索
  const vectorResults = await vectorSearch(query, topK);

  // BM25 检索
  const bm25Results = bm25Search(query, topK);

  // 合并去重
  const combined = mergeResults(vectorResults, bm25Results);

  return combined.slice(0, topK);
}

const hits = await hybridSearch('年假有几天', 3);
console.log(hits); // 输出: 按融合分数排序的 top3 结果
```

:::

---

## 5. Rerank

::: code-group

```python [Python]
from sentence_transformers import CrossEncoder

reranker = CrossEncoder('BAAI/bge-reranker-large')

def rerank(query, documents, top_k=3):
    # 计算相关性分数
    pairs = [[query, doc] for doc in documents]
    scores = reranker.predict(pairs)

    # 排序
    ranked = sorted(zip(documents, scores), key=lambda x: x[1], reverse=True)

    return [doc for doc, score in ranked[:top_k]]
```

```typescript [TypeScript]
// 需安装: npm i @huggingface/transformers（ONNX 权重，使用 Xenova 转换仓库）
import { AutoModelForSequenceClassification, AutoTokenizer } from '@huggingface/transformers';

const modelId = 'Xenova/bge-reranker-base'; // 首次运行自动下载模型权重
const tokenizer = await AutoTokenizer.from_pretrained(modelId);
const reranker = await AutoModelForSequenceClassification.from_pretrained(modelId);

async function rerank(query: string, documents: string[], topK = 3): Promise<string[]> {
  // 计算相关性分数：把 (query, doc) 成对送入模型
  const inputs = tokenizer(
    documents.map(() => query),
    { text_pair: documents, padding: true, truncation: true },
  );
  const output = await reranker(inputs);
  const scores = (output.logits.tolist() as number[][]).map(row => row[0]); // 单标签输出取第 0 列

  // 排序
  const ranked = documents
    .map((doc, i) => ({ doc, score: scores[i] }))
    .sort((a, b) => b.score - a.score);

  return ranked.slice(0, topK).map(item => item.doc);
}

const docs = ['正式员工每年享有 15 天年假', '今天天气不错', '年假需提前申请'];
const topDocs = await rerank('年假政策是什么？', docs, 2);
console.log(topDocs); // 输出: ['正式员工每年享有 15 天年假', '年假需提前申请']
```

:::

**为什么需要 Rerank**：
- 向量检索是"粗排"，Rerank 是"精排"
- 加一层 rerank 往往比换模型更有效

---

## 练习任务

1. 搭建 Chroma 向量库，导入 100 个文档块
2. 实现向量检索 + BM25 混合检索
3. 添加 Rerank 层，对比效果
4. 测试不同 top_k 的影响

---

## 验收检查

- [ ] 向量库能正常存储和检索
- [ ] 混合检索比单向量检索效果好
- [ ] Rerank 能提升相关性
- [ ] 能解释 top_k 对结果的影响
