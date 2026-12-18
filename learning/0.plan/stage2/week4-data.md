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

::: code-group

```python [Python]
import fitz  # PyMuPDF

def parse_pdf(file_path):
    doc = fitz.open(file_path)
    text = ""
    for page in doc:
        text += page.get_text()
    return text
```

```typescript [TypeScript]
import { readFile } from 'node:fs/promises';
import pdfParse from 'pdf-parse'; // 需安装: npm i pdf-parse@1（v1 默认导出为函数）

async function parsePdf(filePath: string): Promise<string> {
  const buffer = await readFile(filePath); // 读取 PDF 二进制内容
  const result = await pdfParse(buffer); // 解析整份 PDF
  return result.text; // 返回所有页面的纯文本
}

const text = await parsePdf('./docs/sample.pdf');
console.log(text.slice(0, 200)); // 输出前 200 个字符预览
```

:::

**注意**：PDF 的表格与页眉页脚是重灾区，需要特殊处理。

### Word 解析

::: code-group

```python [Python]
from docx import Document

def parse_docx(file_path):
    doc = Document(file_path)
    text = ""
    for para in doc.paragraphs:
        text += para.text + "\n"
    return text
```

```typescript [TypeScript]
import { readFile } from 'node:fs/promises';
import mammoth from 'mammoth'; // 需安装: npm i mammoth

async function parseDocx(filePath: string): Promise<string> {
  const buffer = await readFile(filePath); // 读取 .docx 文件
  const result = await mammoth.extractRawText({ buffer }); // 提取纯文本
  return result.value; // 段落之间以换行分隔
}

const text = await parseDocx('./docs/sample.docx');
console.log(text.slice(0, 200)); // 输出前 200 个字符预览
```

:::

### 网页解析

::: code-group

```python [Python]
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

```typescript [TypeScript]
import * as cheerio from 'cheerio'; // 需安装: npm i cheerio

async function parseHtml(url: string): Promise<string> {
  const response = await fetch(url); // Node 18+ 内置 fetch
  const html = await response.text();
  const $ = cheerio.load(html); // 解析 HTML

  // 移除脚本和样式
  $('script, style').remove();

  return $('body').text(); // 返回正文纯文本
}

const text = await parseHtml('https://example.com');
console.log(text.slice(0, 200)); // 输出前 200 个字符预览
```

:::

---

## 2. 清洗规则

::: code-group

```python [Python]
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

```typescript [TypeScript]
function cleanText(text: string): string {
  // 移除多余空白
  text = text.replace(/\s+/g, ' ');

  // 移除页眉页脚（根据实际情况调整）
  text = text.replace(/第 \d+ 页/g, '');
  text = text.replace(/Page \d+/g, '');

  // 移除特殊字符（JS 中 \w 仅匹配英文、数字、下划线）
  text = text.replace(/[^\w\s\u4e00-\u9fff，。！？；：]/g, '');

  return text.trim();
}

console.log(cleanText('第 12 页 Hello   world!!!')); // 输出: Hello world
```

:::

---

## 3. 分块策略

### 按标题分块（推荐）

::: code-group

```python [Python]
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

```typescript [TypeScript]
function splitByHeaders(text: string): string[] {
  /** 按 Markdown 标题分块 */
  const chunks: string[] = [];
  let currentChunk = '';

  for (const line of text.split('\n')) {
    if (line.startsWith('#')) {
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      currentChunk = line;
    } else {
      currentChunk += '\n' + line;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

const md = '# 标题一\n内容一\n## 标题二\n内容二';
console.log(splitByHeaders(md)); // 输出: ['# 标题一\n内容一', '## 标题二\n内容二']
```

:::

### 按字数分块

::: code-group

```python [Python]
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

```typescript [TypeScript]
function splitByTokens(text: string, chunkSize = 500, overlap = 50): string[] {
  /** 按 token 数量分块，带重叠 */
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    const end = start + chunkSize;
    const chunk = text.slice(start, end);
    chunks.push(chunk);
    start = end - overlap; // 重叠
  }

  return chunks;
}

const longText = 'a'.repeat(1200);
console.log(splitByTokens(longText, 500, 50).map(c => c.length)); // 输出: [500, 500, 300]
```

:::

### 分块参数建议

- 块长：300–800 token
- 重叠：10–20%
- 优先按语义边界（标题、段落）切分

---

## 4. 元数据打标

::: code-group

```python [Python]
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

```typescript [TypeScript]
interface ChunkWithMetadata {
  content: string;
  metadata: {
    source: string;
    chunk_id: number;
    total_chunks: number;
    timestamp: string;
  };
}

function createChunksWithMetadata(
  text: string,
  source: string,
  chunkSize = 500,
): ChunkWithMetadata[] {
  const chunks = splitByTokens(text, chunkSize);

  const result: ChunkWithMetadata[] = [];
  chunks.forEach((chunk, i) => {
    result.push({
      content: chunk,
      metadata: {
        source: source,
        chunk_id: i,
        total_chunks: chunks.length,
        timestamp: new Date().toISOString(), // ISO 8601 时间戳
      },
    });
  });

  return result;
}

const chunks = createChunksWithMetadata('a'.repeat(1200), 'handbook.pdf');
console.log(chunks.length); // 输出: 3
console.log(chunks[0].metadata);
// 输出: { source: 'handbook.pdf', chunk_id: 0, total_chunks: 3, timestamp: '2026-...' }
```

:::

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
