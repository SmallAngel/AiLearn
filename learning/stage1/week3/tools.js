// 工具定义与实现
export const tools = [
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: '获取指定城市的天气信息',
      parameters: {
        type: 'object',
        properties: {
          city: {
            type: 'string',
            description: '城市名称，如：北京、上海',
          },
        },
        required: ['city'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculate',
      description: '执行数学计算',
      parameters: {
        type: 'object',
        properties: {
          expression: {
            type: 'string',
            description: '数学表达式，如：1+2*3',
          },
        },
        required: ['expression'],
      },
    },
  },
];

// 根据模型给出的工具名和参数分发执行
export function runToolCall(name, argsJson) {
  let args;
  try {
    args = JSON.parse(argsJson);
  } catch {
    return `参数解析失败：${argsJson}`;
  }
  switch (name) {
    case 'get_weather':
      return getWeather(String(args.city));
    case 'calculate':
      return calculate(String(args.expression));
    default:
      return `未知工具：${name}`;
  }
}

//---------------------------------------工具--------------------------------------------------------
// 工具实现：天气（示例，返回模拟数据）
function getWeather(city) {
  const mock = {
    北京: '晴，25℃，微风',
    上海: '多云，23℃，东南风 3 级',
  };
  return mock[city] ?? `未知城市：${city}（示例数据）`;
}

// 工具实现：四则运算
function calculate(expression) {
  // 只允许数字、运算符和括号，防止执行任意代码
  if (!/^[\d+\-*/().\s]+$/.test(expression)) {
    return `非法表达式：${expression}`;
  }
  try {
    const result = Function(`"use strict"; return (${expression});`)();
    return String(result);
  } catch (err) {
    return `计算失败：${err.message}`;
  }
}
