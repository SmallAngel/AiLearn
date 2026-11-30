"""
阶段 0 · 最小对话循环
目标：跑通第一次 API 调用，理解多轮对话的本质
"""

import os
from openai import OpenAI

# 从环境变量读取 API Key
# 设置方法：export OPENAI_API_KEY="your-key"
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# 消息历史：system 设定角色，user/assistant 交替追加
messages = [
    {"role": "system", "content": "你是一个有帮助的助手。"}
]

def chat(user_input: str) -> str:
    """发送用户消息，获取回复，追加到历史"""
    messages.append({"role": "user", "content": user_input})

    response = client.chat.completions.create(
        model="gpt-4o-mini",  # 或换成 deepseek-chat / qwen-turbo 等
        messages=messages,
        temperature=0.7,  # 控制随机性：0 更确定，1 更随机
        max_tokens=1000,
    )

    reply = response.choices[0].message.content
    messages.append({"role": "assistant", "content": reply})
    return reply


if __name__ == "__main__":
    print("输入 'quit' 退出\n")
    while True:
        user_input = input("你：")
        if user_input.lower() == "quit":
            break
        reply = chat(user_input)
        print(f"AI：{reply}\n")
