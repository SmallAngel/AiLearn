/*
 * @Author: 魏青峰 your@email.com
 * @Date: 2026-12-24 16:35:16
 * @FilePath: \AiLearn\learning\stage1\week3\chat.js
 * @Description: function calling 完整流程（JavaScript 版）
 */
import OpenAI from 'openai';
import * as readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { getModel } from './config.js';
import { tools, runToolCall } from './tools.js';

// 模型配置：与 week2 的 config.py 对齐，切换模型改这里的 mode（'gjld' | 'ollama'）
const config = getModel('gjld');

const client = new OpenAI({
  apiKey: config.apiKey,
  baseURL: config.baseURL,
  timeout: config.timeout,
});

// 完整一轮对话：模型可能连续请求调用工具，需要循环直到它给出最终文本
async function chat(messages) {
  while (true) {
    const response = await client.chat.completions.create({
      model: config.model,
      messages,
      tools,
      tool_choice: 'auto',
    });

    const msg = response.choices[0].message;

    // 没有工具调用：直接返回文本回答
    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      messages.push({ role: 'assistant', content: msg.content ?? '' });
      return msg.content ?? '';
    }

    // 有工具调用：先把这条带 tool_calls 的 assistant 消息写入历史
    messages.push(msg);

    // 逐个执行工具，并把结果作为 tool 消息回传
    for (const call of msg.tool_calls) {
      if (call.type !== 'function') continue;
      const result = runToolCall(call.function.name, call.function.arguments);
      console.log(
        `  [工具] ${call.function.name}(${call.function.arguments}) → ${result}`,
      );
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: result,
      });
    }
    // 带着工具结果进入下一轮，让模型基于结果给出最终回答
  }
}

async function main() {
  const messages = [
    { role: 'system', content: '你是一个助手，可以查询天气和进行数学计算。' },
  ];

  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    while (true) {
      const inputUser = await rl.question('你：');
      if (inputUser === 'quit') break;
      if (!inputUser.trim()) continue;

      messages.push({ role: 'user', content: inputUser });
      const answer = await chat(messages);
      console.log(`助手：${answer}`);
    }
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
