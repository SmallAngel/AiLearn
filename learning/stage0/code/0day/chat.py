"""
阶段 0 · 最小对话循环
目标：跑通第一次 API 调用，理解多轮对话的本质
"""

import os
import time
from openai import OpenAI

# 模型提供商配置：每个提供商对应 base_url / model / API Key 的环境变量名
# 切换方式：设环境变量 LLM_PROVIDER，或修改下面的默认值 provider
PROVIDERS = {
    "openai": {
        "base_url": None,  # None = 用 OpenAI 默认端点
        "model": "gpt-4o-mini",
        "env_key": "OPENAI_API_KEY",
    },
    "deepseek": {
        "base_url": "https://api.deepseek.com",
        "model": "deepseek-chat",
        "env_key": "DEEPSEEK_API_KEY",
    },
    "qwen": {
        "base_url": "https://dashscope.aliyuncs.com/compatible-mode/v1",
        "model": "qwen-turbo",
        "env_key": "DASHSCOPE_API_KEY",
    },
    "zhipu": {
        "base_url": "https://open.bigmodel.cn/api/paas/v4",
        "model": "glm-4",
        "env_key": "ZHIPU_API_KEY",
    },
}

provider = os.getenv("LLM_PROVIDER", "openai")
if provider not in PROVIDERS:
    raise SystemExit(
        f"未知 provider={provider}，可选值：{', '.join(PROVIDERS)}"
    )

cfg = PROVIDERS[provider]
api_key = os.getenv(cfg["env_key"])
if not api_key:
    raise SystemExit(
        f"未找到环境变量 {cfg['env_key']}（当前 provider={provider}）。\n"
        f"请先设置：export {cfg['env_key']}='你的key' "
        f"（Windows PowerShell：$env:{cfg['env_key']}='你的key'）"
    )

client = OpenAI(api_key=api_key, base_url=cfg["base_url"])

# 消息历史：system 设定角色，user/assistant 交替追加
messages = [
    {"role": "system", "content": "你是一个有帮助的助手。"}
]

def chat(user_input: str) -> str:
    """发送用户消息，获取回复，追加到历史；并打印耗时与 token 用量"""
    messages.append({"role": "user", "content": user_input})

    start = time.time()
    response = client.chat.completions.create(
        model=cfg["model"],
        messages=messages,
        temperature=0.7,  # 控制随机性：0 更确定，1 更随机
        max_tokens=1000,
    )
    elapsed = time.time() - start

    reply = response.choices[0].message.content
    messages.append({"role": "assistant", "content": reply})

    usage = response.usage
    if usage:
        print(
            f"[耗时 {elapsed:.2f}s | "
            f"prompt {usage.prompt_tokens} + completion {usage.completion_tokens} "
            f"= {usage.total_tokens} tokens]"
        )
    return reply


if __name__ == "__main__":
    print(f"当前 provider: {provider}（模型 {cfg['model']}）")
    print("输入 'quit' 退出\n")
    while True:
        user_input = input("你：")
        if user_input.lower() == "quit":
            break
        reply = chat(user_input)
        print(f"AI：{reply}\n")
