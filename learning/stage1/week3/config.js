// 模型配置（对应 week2 的 config.py）
export const models = {
  // 硅基流动
  gjld: {
    model: 'deepseek-ai/DeepSeek-V4-Flash',
    apiKey: 'pk-wapilcfdjvzyjenhnbywnukbjyughiykltqqnhvpdbpapnrh',
    baseURL: 'https://api.siliconflow.cn/v1',
    // Python 里是 Timeout(600, connect=10)，整请求 600s；Node SDK 的 timeout 为整请求毫秒数
    timeout: 600_000,
  },
  // 本地模型
  ollama: {
    model: 'deepseek-r1:7b',
    apiKey: 'sk-',
    baseURL: 'http://127.0.0.1:11434/v1',
    timeout: 600_000,
  },
};

export function getModel(mode) {
  return models[mode];
}
