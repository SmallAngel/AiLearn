'''
Author: 魏青峰 your@email.com
Date: 2026-12-07 18:19:37
LastEditors: 魏青峰 your@email.com
LastEditTime: 2026-12-08 11:59:13
FilePath: \AiLearn\learning\stage1\code\week1_prompt\src\week1_prompt\chat.py
Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
'''
from turtle import mode

from openai import OpenAI
from openai.types.chat.chat_completion_audio_param import Voice

client = OpenAI(
    api_key="sk-",
    base_url="http://localhost:8000/v1",
    timeout=60,
)
role_system={'role':'system','content':"你是一个问答辅助"}
message = [role_system]
def chat(input_arg:str) ->str:
    message.append({'role':'user','content':input_arg})
    response = client.chat.completions.create(
        model="deepseek-r1:7b",
        messages=message
    )
    return response


def start_chat():
    while True:
        input_user = input("你：")
        response = chat(input_user)
        print(response)


if __name__ == "__main__":
    start_chat()   # 直接运行本文件时进入对话循环（F5 调试走得就是这里）
