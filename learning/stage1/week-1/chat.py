
'''
Author: 魏青峰 your@email.com
Date: 2026-12-18 15:24:46
LastEditors: 魏青峰 your@email.com
LastEditTime: 2026-12-24 14:29:32
FilePath: \AiLearn\learning\stage1\week-1\chat.py
Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
'''
from pathlib import Path
import sys

resolve_path = Path(__file__).resolve()
# 把包外的 learning/ 加入搜索路径，才能导入 learning/config.py
_LEARNING_DIR = resolve_path.parents[2]
if str(_LEARNING_DIR) not in sys.path:
    sys.path.insert(0, str(_LEARNING_DIR))


from openai import OpenAI
from config import get_model

config = None
# client = None 
def createClient(config):
    return OpenAI(
        api_key=config["api_key"],
        base_url=config["base_url"],
        timeout=config["timeout"]
    )
    

def chat(client,message:list) ->str:
   
    response = client.chat.completions.create(
        model=config["model"],
        messages=message,
        temperature=0.2,
        top_p=0.5,
        stream=True
    )
    return response


if __name__ == '__main__':
    print('hello world')
    config = get_model("gjld")
    client = createClient(config)
    # 读取 prompt.txt 文件：以脚本所在目录为基准，避免受终端当前工作目录影响
    prompt = ""
    prompt_path = resolve_path.parent / "prompt.txt"
    with open(prompt_path, 'r', encoding='utf-8') as file:
        prompt = file.read()
        # if prompt:
        #     role_system['content'] = prompt
    # role_system={'role':'system','content':"你是一个问答辅助"}
    role_system={'role':'system','content':prompt}
    message = [role_system]

    while True:
        input_user = input("你：")
        if(input_user=='quit'):
            break
        message.append({'role':'user','content':input_user})
        response = chat(client,message)
        # 流式输出
        a_answer = ""
        for chunk in response:
            text=chunk.choices[0].delta.content
            if text:
                a_answer += text
                print(text, end="", flush=True)
        message.append({'role':'assistant','content':a_answer})
        print("\n")
        # print("assistant:",a_answer)