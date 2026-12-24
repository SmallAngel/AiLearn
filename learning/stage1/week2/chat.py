
from config import get_model
from openai import OpenAI
from pathlib import Path

def createClient(config):
    return OpenAI(
        api_key=config["api_key"],
        base_url=config["base_url"],
        timeout=config["timeout"]
    )



def chat(client,config,message,stream=True):
    response = client.chat.completions.create(
        model=config["model"],
        messages=message,
        temperature=0.5,
        max_tokens=1024,
        top_p=0.5,
        frequency_penalty=0.0,
        presence_penalty=0.0,
        stream=stream
    )
    return response
def chatPrintByStream(client,config,message):
    response = chat(client,config,message)
    # 流式输出
    a_answer = ""
    for chunk in response:
        text=chunk.choices[0].delta.content
        if text:
            a_answer += text
            print(text, end="", flush=True)
    print('\n')
    return a_answer

def getSummary(client,config,message):
    system = message[0]          # 先保存原 system 提示词，避免被覆盖
    history = str(message[1:])   # 原始历史对话
    req=[
        {"role": "system", "content": "请将以下对话压缩为 100 字摘要"},
        {"role": "user", "content": history}
        ]
    response = chat(client,config,req,stream=False)
    summary = response.choices[0].message.content
    return [system, {"role": "assistant", "content": f"[对话摘要：{summary}]"}]

# 滑动窗口-最近size条
def chat_size(message,size:int):
    system= message[0]
    history= message[1:]
    return [system]+history[-size:]

# 摘要压缩
def chat_package(client,config,message):
    if len(message)<5:
        return message
    return getSummary(client,config,message)

def getChatType():
    return int(input("请输入记忆类型-1:滑动窗口-最近size条 2:摘要压缩 3:全量记忆："))
# 根据chat_type选择不同的处理方式
def getMessage(client,config,message,user_input,chatType):
    # 滑动窗口-最近size条
    if chatType==1:
        message = chat_size(message,10)
    elif chatType==2:
        # 摘要压缩
        message = chat_package(client,config,message)
    # 新增用户输入
    message.append({"role":"user","content":user_input})
   
    return message

def getPrompt(file_path:str):
    resolve_path = Path(__file__).resolve()
    prompt = ""
    prompt_path = resolve_path.parent / file_path
    with open(prompt_path, 'r', encoding='utf-8') as file:
        prompt = file.read()
    return prompt

def newChat():
    prompt_type = int(input("请设置提示词-1:使用v1.txt 2:使用current.txt："))
    if prompt_type==1:
        content = getPrompt("prompt/v1.txt")
    else:
        content = getPrompt("prompt/current.txt")
    return [{"role":"user","content":content}]


def main():
    config = get_model("gjld")
    client = createClient(config)
    message = newChat()
    chatType = getChatType()
    response = ""   # 防止首次就 quit 时 print(response) 报 NameError
    while True:
        input_user = input("你：")
        if(input_user=='quit'):
            break
        if(input_user=='new'):
            message = newChat()
            continue
        if input_user=='chatType':
            chatType = getChatType()
            continue
        print(message)
        # 处理消息
        message = getMessage(client,config,message,input_user,chatType)
        # 调用模型
        a_answer = chatPrintByStream(client,config,message)
        # 新增模型回复
        message.append({'role':'assistant','content':a_answer})



if __name__ == '__main__':
    main()
