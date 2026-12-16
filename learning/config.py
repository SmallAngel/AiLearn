import httpx2   # 本环境的 openai 基于 httpx2（不是 httpx）

models={
    # 硅基流动
    "gjld":{
        
        "model":"deepseek-ai/DeepSeek-V4-Flash",
        "api_key":"pk-wapilcfdjvzyjenhnbywnukbjyughiykltqqnhvpdbpapnrh",
        "base_url":"https://api.siliconflow.cn/v1",
        "timeout":httpx2.Timeout(600, connect=10)
    },
    # 本地模型
    "ollama":{
        "model":"deepseek-r1:7b",
        "api_key":"sk-",
        "base_url":"http://127.0.0.1:11434/v1",
        "timeout":httpx2.Timeout(600, connect=10)
    }    
}
def get_model(mode:str):
    return models[mode]