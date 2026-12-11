import os
import time

from openai import OpenAI

os.environ["OPENAI_API_KEY"] = "sk-"
key = "sk-..."                                        # 换成真实 key，或用 os.getenv
model = "deepseek-chat"                               # DeepSeek 模型名，不是 deepseek-3.5
url = "https://api.deepseek.com"                      # DeepSeek 官方端点（OpenAI 兼容）
client = OpenAI(
    api_key=key,
    base_url=url,
)
role_system = {"role": "system", "content": "你是一个有帮助的助手。如果用户告诉你关于自己的身份信息（比如名字、职业），请优先记住并使用这些信息，不要被其他公开信息干扰。"}
messages = [role_system]


def chat(user_input: str) -> str:
    """发送用户消息，获取回复，追加到历史；并打印耗时与 token 用量"""
    messages.append({"role": "user", "content": user_input})
    start = time.perf_counter()                       # 开始计时
    response = client.chat.completions.create(        # 对话接口是 chat.completions
        model=model,
        messages=messages,
        temperature=0.5,
        max_tokens=10240,
        top_p=0.5,
        frequency_penalty=0.0,
        presence_penalty=0.0,
    )
    elapsed = time.perf_counter() - start             # SDK 不返回耗时，需本地计算
    content = response.choices[0].message.content
    messages.append({"role": "assistant", "content": content})
    print(f"耗时: {elapsed:.2f} 秒")
    print(f"token 用量: {response.usage.total_tokens} 个 "
          f"(输入 {response.usage.prompt_tokens} + 输出 {response.usage.completion_tokens})")
    return content


def chat_main() -> None:
    """交互式对话循环；作为 chat 命令的入口函数"""
    print(f"当前模型：{model}")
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


