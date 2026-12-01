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

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('BAAI/bge-large-zh-v1.5')

# 生成向量
texts = ["这是第一段文本", "这是第二段文本"]
embeddings = model.encode(texts)
```

---

## 2. 向量库搭建

### Chroma（推荐起步）

```python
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

### 生产环境替代方案

- **pgvector**：PostgreSQL 扩展，适合已有 PG 的场景
- **Qdrant**：专业向量数据库，适合大规模

---

## 3. 相似度与 Top-K

```python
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

**Top-K 选择**：
- 太少（1–2）：可能漏掉相关内容
- 太多（10+）：引入噪声，增加 token 消耗
- 建议：3–5，配合 rerank

---

## 4. 混合检索

```python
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

---

## 5. Rerank

```python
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
