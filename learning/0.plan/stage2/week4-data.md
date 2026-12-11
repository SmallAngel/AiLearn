# W4 · 数据侧：解析、清洗、分块

**第 4 周 · 约 8 小时**

---

## 学习目标

1. 掌握多格式文档解析（PDF / Word / 网页）
2. 掌握清洗规则
3. 掌握分块策略（300–800 token，10–20% 重叠）
4. 掌握元数据打标

---

## 1. 多格式解析

### PDF 解析

```python
import fitz  # PyMuPDF

def parse_pdf(file_path):
    doc = fitz.open(file_path)
    text = ""
    for page in doc:
        text += page.get_text()
    return text
```

**注意**：PDF 的表格与页眉页脚是重灾区，需要特殊处理。

### Word 解析

```python
from docx import Document

def parse_docx(file_path):
    doc = Document(file_path)
    text = ""
    for para in doc.paragraphs:
        text += para.text + "\n"
    return text
```

### 网页解析

```python
from bs4 import BeautifulSoup
import requests

def parse_html(url):
    response = requests.get(url)
    soup = BeautifulSoup(response.text, 'html.parser')

    # 移除脚本和样式
    for script in soup(["script", "style"]):
        script.decompose()

    return soup.get_text()
```

---

## 2. 清洗规则

```python
import re

def clean_text(text):
    # 移除多余空白
    text = re.sub(r'\s+', ' ', text)

    # 移除页眉页脚（根据实际情况调整）
    text = re.sub(r'第 \d+ 页', '', text)
    text = re.sub(r'Page \d+', '', text)

    # 移除特殊字符
    text = re.sub(r'[^\w\s\u4e00-\u9fff，。！？；：]', '', text)

    return text.strip()
```

---

## 3. 分块策略

### 按标题分块（推荐）

```python
def split_by_headers(text):
    """按 Markdown 标题分块"""
    chunks = []
    current_chunk = ""

    for line in text.split('\n'):
        if line.startswith('#'):
            if current_chunk:
                chunks.append(current_chunk)
            current_chunk = line
        else:
            current_chunk += '\n' + line

    if current_chunk:
        chunks.append(current_chunk)

    return chunks
```

### 按字数分块

```python
def split_by_tokens(text, chunk_size=500, overlap=50):
    """按 token 数量分块，带重叠"""
    chunks = []
    start = 0

    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start = end - overlap  # 重叠

    return chunks
```

### 分块参数建议

- 块长：300–800 token
- 重叠：10–20%
- 优先按语义边界（标题、段落）切分

---

## 4. 元数据打标

```python
def create_chunks_with_metadata(text, source, chunk_size=500):
    chunks = split_by_tokens(text, chunk_size)

    result = []
    for i, chunk in enumerate(chunks):
        result.append({
            "content": chunk,
            "metadata": {
                "source": source,
                "chunk_id": i,
                "total_chunks": len(chunks),
                "timestamp": datetime.now().isoformat()
            }
        })

    return result
```

---

## 练习任务

1. 实现 PDF / Word / 网页三种格式的解析
2. 实现清洗规则，处理页眉页脚
3. 实现两种分块策略，对比效果
4. 为每个块添加元数据

---

## 验收检查

- [ ] 能正确解析三种格式
- [ ] 清洗后无页眉页脚干扰
- [ ] 分块大小在 300–800 token 之间
- [ ] 每个块都有完整的元数据
