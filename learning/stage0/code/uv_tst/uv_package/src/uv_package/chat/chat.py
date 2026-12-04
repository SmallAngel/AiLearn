from OpenAI import OpenAI
import os
os.environ["OPENAI_API_KEY"] = "sk-"
key='sk-...'
model='deepseek-3.5'
url='https://api.deepseek.cn/v1'
client = OpenAI(
    api_key=key,
    base_url=url,
)
# client = OpenAI()
role_system ={"role":"system","content":"你是一个有帮助的助手。如果用户告诉你关于自己的身份信息（比如名字、职业），请优先记住并使用这些信息，不要被其他公开信息干扰。"}
messages = [role_system]
def chat(user_input:str)->str:
    """发送用户消息，获取回复，追加到历史；并打印耗时与 token 用量"""
    messages.append({"role": "user", "content": user_input})
    response= client.completions.create(
        model=model,
        messages=messages,
        temperature=0.5,
        max_tokens=10240,
        top_p=0.5,
        frequency_penalty=0.0,
        presence_penalty=0.0,
    )
    print(response.choices[0].message.content)  
    messages.append({"role": "assistant", "content": response.choices[0].message.content})
    print(f"耗时: {response.usage.total_time} 秒")
    print(f"token 用量: {response.usage.total_tokens} 个")
    return response.choices[0].message.content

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


