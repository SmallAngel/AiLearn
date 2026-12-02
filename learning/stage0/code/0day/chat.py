"""
阶段 0 · 最小对话循环
目标：跑通第一次 API 调用，理解多轮对话的本质
"""

import json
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
        "api_key": "sk-xxxx",
    },
    "deepseek": {
        "base_url": "https://api.deepseek.com",
        "model": "deepseek-chat",
        "env_key": "DEEPSEEK_API_KEY",
        "api_key": "sk-xxxx",
    },
    "qwen": {
        "base_url": "https://dashscope.aliyuncs.com/compatible-mode/v1",
        "model": "qwen-turbo",
        "env_key": "DASHSCOPE_API_KEY",
        "api_key": "sk-xxxx",
    },
    "zhipu": {
        "base_url": "https://open.bigmodel.cn/api/paas/v4",
        "model": "glm-4",
        "env_key": "ZHIPU_API_KEY",
        "api_key": "sk-xxxx",
    },
    # 本地 ollama deepseek-r1:7b 模型
    "ollama": {
        "base_url": "http://localhost:11434/v1",
        "model": "deepseek-r1:7b",
        "env_key": "OLLAMA_API_KEY",
        "api_key": "sk-xxxx",
    },
}

provider = "ollama"
cfg = PROVIDERS[provider]
api_key = cfg["api_key"]

client = OpenAI(api_key=api_key, base_url=cfg["base_url"])

# 消息历史：system 设定角色，user/assistant 交替追加
role_system=    {"role": "system", "content": "你是一个有帮助的助手。如果用户告诉你关于自己的身份信息（比如名字、职业），请优先记住并使用这些信息，不要被其他公开信息干扰。"}
messages = [role_system]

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
        print(json.dumps(messages, ensure_ascii=False, indent=2))
    return reply


if __name__ == "__main__":
    print(f"当前 provider: {provider}（模型 {cfg['model']}）")
    print("输入 'quit' 退出\n")
    while True:
        user_input = input("你：")
        if user_input.lower() == "quit":
            break
        if user_input.lower() == "/reset":
            messages.clear()
            messages.append(role_system)
            print("上下文已清空")
            continue
        reply = chat(user_input)
        print(f"AI：{reply}\n")
