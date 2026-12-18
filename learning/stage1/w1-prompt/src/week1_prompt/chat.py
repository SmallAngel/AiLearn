'''
Author: 魏青峰 your@email.com
Date: 2026-12-07 18:19:37
LastEditors: 魏青峰 your@email.com
LastEditTime: 2026-12-18 15:41:03
FilePath: \AiLearn\learning\stage1\code\week1_prompt\src\week1_prompt\chat.py
Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
'''
import sys
from pathlib import Path

# 把包外的 learning/ 加入搜索路径，才能导入 learning/config.py
_LEARNING_DIR = Path(__file__).resolve().parents[4]
if str(_LEARNING_DIR) not in sys.path:
    sys.path.insert(0, str(_LEARNING_DIR))

from openai import OpenAI
from config import get_model
config = None
client = None
def createClient(config):
    return OpenAI(
        api_key=config["api_key"],
        base_url=config["base_url"],
        timeout=config["timeout"]
    )


role_system={'role':'system','content':"你是一个问答辅助"}
message = [role_system]
# 对话函数
def chat(input_arg:str) ->str:
    message.append({'role':'user','content':input_arg})
    response = client.chat.completions.create(
        model=config["model"],
        messages=message,
        temperature=0.2,
        top_p=0.5,
        stream=True

    )
    return response
 


def start_chat():
    global config, client
    config = get_model("gjld")
    client = createClient(config)
    while True:
        input_user = input("你：")
        if(input_user=='quit'):
            break
        response = chat(input_user)
        
        # 流式输出
        a_answer = ""
        for chunk in response:
            text=chunk.choices[0].delta.content
            if text:
                print(text, end="", flush=True)
                a_answer += text
        message.append({'role':'assistant','content':a_answer})
        print("\n")
        # # 同步输出
        # content = response.choices[0].message.content
        # message.append({'role':'assistant','content':content})

        print(message)

