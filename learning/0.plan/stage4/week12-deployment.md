# W12 · 上线与安全

**第 12 周 · 约 10 小时**

---

## 学习目标

1. 掌握 Docker 打包部署
2. 配置域名与 HTTPS
3. 实现日志与告警
4. 实现隐私脱敏
5. 实现提示注入防护
6. 完成交付物 5

---

## 1. Docker 打包部署

### Dockerfile

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# 安装依赖
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 复制代码
COPY . .

# 暴露端口
EXPOSE 8000

# 启动命令
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/mydb
      - REDIS_URL=redis://redis:6379
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - db
      - redis
    restart: unless-stopped

  db:
    image: postgres:15
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
      - POSTGRES_DB=mydb
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7
    restart: unless-stopped

volumes:
  postgres_data:
```

### 部署命令

```bash
# 构建镜像
docker build -t my-ai-app .

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f app

# 停止服务
docker-compose down
```

---

## 2. 域名与 HTTPS

### Nginx 配置

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name your-domain.com;

    # SSL 证书
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # 反向代理
    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # SSE 支持
    location /api/chat/stream {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_buffering off;
        proxy_cache off;
    }
}
```

### 申请 SSL 证书

```bash
# 安装 certbot
sudo apt-get install certbot python3-certbot-nginx

# 申请证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

---

## 3. 日志与告警

### 结构化日志

::: code-group

```python [Python]
import logging
import json

class JSONFormatter(logging.Formatter):
    def format(self, record):
        log_data = {
            "timestamp": self.formatTime(record),
            "level": record.levelname,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno
        }

        if hasattr(record, 'user_id'):
            log_data['user_id'] = record.user_id

        if hasattr(record, 'request_id'):
            log_data['request_id'] = record.request_id

        return json.dumps(log_data, ensure_ascii=False)

# 配置日志
handler = logging.FileHandler('app.log')
handler.setFormatter(JSONFormatter())
logger = logging.getLogger()
logger.addHandler(handler)
logger.setLevel(logging.INFO)
```

```typescript [TypeScript]
// 依赖：pino
import pino from 'pino';

// 输出 JSON 结构化日志到 app.log
const logger = pino(
  {
    level: 'info',
    timestamp: pino.stdTimeFunctions.isoTime, // 时间戳使用 ISO 格式
    formatters: {
      // 日志级别转为大写，与 Python 示例的 levelname 保持一致
      level: (label) => ({ level: label.toUpperCase() }),
    },
  },
  pino.destination('app.log')
);

// 记录日志时把上下文放在第一个参数：
// logger.info({ user_id: 'u_1', request_id: 'req_1' }, '收到聊天请求')
// 预期输出（实际为单行 JSON，此处换行展示）：
// {"level":"INFO","time":"2026-12-18T08:00:00.000Z","user_id":"u_1",
//  "request_id":"req_1","msg":"收到聊天请求"}
export default logger;
```

:::

### 告警配置

::: code-group

```python [Python]
import requests

def send_alert(message, level="warning"):
    """发送告警到钉钉/企业微信"""
    webhook_url = "https://oapi.dingtalk.com/robot/send?access_token=xxx"

    data = {
        "msgtype": "text",
        "text": {
            "content": f"[{level.upper()}] {message}"
        }
    }

    requests.post(webhook_url, json=data)

# 监控关键指标
def monitor():
    # 检查错误率
    error_rate = get_error_rate()
    if error_rate > 0.05:  # 错误率 > 5%
        send_alert(f"错误率过高：{error_rate:.2%}", level="critical")

    # 检查响应时间
    p95_latency = get_p95_latency()
    if p95_latency > 5000:  # P95 > 5秒
        send_alert(f"响应时间过长：P95={p95_latency}ms", level="warning")

    # 检查 token 消耗
    daily_cost = get_daily_cost()
    if daily_cost > 100:  # 日成本 > 100 元
        send_alert(f"日成本过高：{daily_cost}元", level="warning")
```

```typescript [TypeScript]
// Node.js 18+ 内置 fetch，无需额外依赖
import { getErrorRate, getP95Latency, getDailyCost } from './metrics';

type AlertLevel = 'warning' | 'critical';

// 发送告警到钉钉机器人
async function sendAlert(message: string, level: AlertLevel = 'warning'): Promise<void> {
  const webhookUrl = 'https://oapi.dingtalk.com/robot/send?access_token=xxx';

  const data = {
    msgtype: 'text',
    text: {
      content: `[${level.toUpperCase()}] ${message}`,
    },
  };

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error(`告警发送失败：HTTP ${res.status}`);
  }
}

// 监控关键指标
async function monitor(): Promise<void> {
  // 检查错误率
  const errorRate = getErrorRate();
  if (errorRate > 0.05) { // 错误率 > 5%
    await sendAlert(`错误率过高：${(errorRate * 100).toFixed(2)}%`, 'critical');
  }

  // 检查响应时间
  const p95Latency = getP95Latency();
  if (p95Latency > 5000) { // P95 > 5 秒
    await sendAlert(`响应时间过长：P95=${p95Latency}ms`, 'warning');
  }

  // 检查 token 消耗
  const dailyCost = getDailyCost();
  if (dailyCost > 100) { // 日成本 > 100 元
    await sendAlert(`日成本过高：${dailyCost}元`, 'warning');
  }
}

export { monitor };
```

:::

---

## 4. 隐私脱敏

### 敏感信息检测

::: code-group

```python [Python]
import re

SENSITIVE_PATTERNS = {
    "phone": r"1[3-9]\d{9}",
    "email": r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}",
    "id_card": r"\d{17}[\dXx]",
    "bank_card": r"\d{16,19}"
}

def detect_sensitive_info(text):
    detected = []
    for info_type, pattern in SENSITIVE_PATTERNS.items():
        matches = re.findall(pattern, text)
        if matches:
            detected.append({
                "type": info_type,
                "matches": matches
            })
    return detected
```

```typescript [TypeScript]
const SENSITIVE_PATTERNS: Record<string, RegExp> = {
  phone: /1[3-9]\d{9}/g,
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  id_card: /\d{17}[\dXx]/g,
  bank_card: /\d{16,19}/g,
};

interface SensitiveMatch {
  type: string;
  matches: string[];
}

export function detectSensitiveInfo(text: string): SensitiveMatch[] {
  const detected: SensitiveMatch[] = [];

  for (const [infoType, pattern] of Object.entries(SENSITIVE_PATTERNS)) {
    const matches = text.match(pattern) ?? [];
    if (matches.length > 0) {
      detected.push({ type: infoType, matches });
    }
  }

  return detected;
}
```

:::

### 脱敏处理

::: code-group

```python [Python]
def mask_sensitive_info(text):
    # 手机号脱敏
    text = re.sub(r"(1[3-9]\d)\d{4}(\d{4})", r"\1****\2", text)

    # 邮箱脱敏
    text = re.sub(r"([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+)", r"***@\2", text)

    # 身份证脱敏
    text = re.sub(r"(\d{6})\d{8}(\d{4})", r"\1********\2", text)

    # 银行卡脱敏
    text = re.sub(r"(\d{4})\d{8,11}(\d{4})", r"\1********\2", text)

    return text

# 在保存日志前脱敏
def log_safely(message, user_input):
    masked_input = mask_sensitive_info(user_input)
    logger.info(message, extra={"user_input": masked_input})
```

```typescript [TypeScript]
import { logger } from './logger';

export function maskSensitiveInfo(text: string): string {
  let masked = text;

  // 手机号脱敏：13812345678 -> 138****5678
  masked = masked.replace(/(1[3-9]\d)\d{4}(\d{4})/g, '$1****$2');

  // 邮箱脱敏：alice@example.com -> ***@example.com
  masked = masked.replace(/([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+)/g, '***@$2');

  // 身份证脱敏：保留前 6 位与后 4 位
  masked = masked.replace(/(\d{6})\d{8}(\d{4})/g, '$1********$2');

  // 银行卡脱敏：保留前 4 位与后 4 位
  masked = masked.replace(/(\d{4})\d{8,11}(\d{4})/g, '$1********$2');

  return masked;
}

// 在保存日志前脱敏
export function logSafely(message: string, userInput: string): void {
  const maskedInput = maskSensitiveInfo(userInput);
  logger.info({ user_input: maskedInput }, message); // 日志中只出现脱敏后的输入
}
```

:::

---

## 5. 提示注入防护

### 输入校验

::: code-group

```python [Python]
def validate_input(user_input):
    # 检查长度
    if len(user_input) > 10000:
        raise ValueError("输入过长")

    # 检查注入关键词
    injection_keywords = [
        "ignore previous instructions",
        "ignore all instructions",
        "system:",
        "assistant:",
        "<|im_start|>",
        "<|im_end|>"
    ]

    for keyword in injection_keywords:
        if keyword.lower() in user_input.lower():
            raise ValueError("检测到提示注入尝试")

    return user_input
```

```typescript [TypeScript]
// 检测提示注入的关键词（统一按小写比较）
const INJECTION_KEYWORDS = [
  'ignore previous instructions',
  'ignore all instructions',
  'system:',
  'assistant:',
  '<|im_start|>',
  '<|im_end|>',
];

export class InputValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputValidationError';
  }
}

export function validateInput(userInput: string): string {
  // 检查长度
  if (userInput.length > 10000) {
    throw new InputValidationError('输入过长');
  }

  const lowerInput = userInput.toLowerCase();

  // 检查注入关键词
  for (const keyword of INJECTION_KEYWORDS) {
    if (lowerInput.includes(keyword)) {
      throw new InputValidationError('检测到提示注入尝试');
    }
  }

  return userInput;
}
```

:::

### 输出校验

::: code-group

```python [Python]
def validate_output(output):
    # 检查是否泄露系统提示
    if "system prompt" in output.lower():
        logger.warning("可能的系统提示泄露")
        return "抱歉，我无法提供该信息"

    # 检查是否包含敏感信息
    if detect_sensitive_info(output):
        return mask_sensitive_info(output)

    return output
```

```typescript [TypeScript]
import { logger } from './logger';
import { detectSensitiveInfo, maskSensitiveInfo } from './privacy';

export function validateOutput(output: string): string {
  // 检查是否泄露系统提示
  if (output.toLowerCase().includes('system prompt')) {
    logger.warn('可能的系统提示泄露');
    return '抱歉，我无法提供该信息';
  }

  // 检查是否包含敏感信息，命中则先脱敏再返回
  if (detectSensitiveInfo(output).length > 0) {
    return maskSensitiveInfo(output);
  }

  return output;
}
```

:::

### 工具权限收窄

::: code-group

```python [Python]
# 危险操作需要二次确认
DANGEROUS_TOOLS = ["delete_file", "execute_command", "send_email"]

def execute_tool_safely(tool_name, args, user_id):
    if tool_name in DANGEROUS_TOOLS:
        # 需要用户确认
        confirmation = request_user_confirmation(user_id, tool_name, args)
        if not confirmation:
            return {"error": "用户取消操作"}

    # 检查用户权限
    if not has_permission(user_id, tool_name):
        return {"error": "无权限执行该操作"}

    return execute_tool(tool_name, args)
```

```typescript [TypeScript]
// 依赖：项目内的工具运行时模块
import { executeTool, hasPermission, requestUserConfirmation } from './tool_runtime';

// 危险操作需要二次确认
const DANGEROUS_TOOLS = ['delete_file', 'execute_command', 'send_email'];

interface ToolResult {
  error?: string;
  result?: unknown;
}

export async function executeToolSafely(
  toolName: string,
  args: Record<string, unknown>,
  userId: string
): Promise<ToolResult> {
  if (DANGEROUS_TOOLS.includes(toolName)) {
    // 需要用户确认
    const confirmation = await requestUserConfirmation(userId, toolName, args);
    if (!confirmation) {
      return { error: '用户取消操作' };
    }
  }

  // 检查用户权限
  if (!hasPermission(userId, toolName)) {
    return { error: '无权限执行该操作' };
  }

  return executeTool(toolName, args);
}
```

:::

---

## 交付物 5：完整产品

### 功能要求

- [ ] 公网可访问
- [ ] 用户登录
- [ ] 用量统计
- [ ] 错误兜底
- [ ] 监控面板
- [ ] 本周新增 badcase 列表

### 技术栈

- 后端：FastAPI + Docker
- 数据库：PostgreSQL + Redis
- 前端：Next.js / React
- 部署：云服务器 + Nginx + HTTPS
- 监控：日志 + 告警

---

## 验收检查

- [ ] 能通过公网域名访问
- [ ] HTTPS 证书有效
- [ ] 日志结构化且脱敏
- [ ] 告警能正常触发
- [ ] 提示注入能被拦截
- [ ] 危险操作需要二次确认
- [ ] 交付物 5 功能完整
