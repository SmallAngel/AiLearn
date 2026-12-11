## 2026 全球 AI 技术栈汇总文档（大模型 + 运行管理器 + 智能体框架）  
**客观事实版 V3.0**  
*仅包含可验证信息，无主观评价*

---

### 一、大模型（LLM）

#### 1. 国际闭源大模型

##### **1.1 GPT-5.5 / GPT-5.4**  

- 是否开源：否  
- 开发公司：OpenAI  
- 官方网址：https://openai.com  
- 支持操作系统：仅 API / ChatGPT 网页及应用  
- 产品定位：通用多模态大模型  
- 核心特点：多模态输入输出；2026 年发布 GPT-5.4（中期增强版）和 GPT-5.5（完全重训的基础模型，4 月 23 日发布）  
- 特点描述：支持文本、图像、音频、视频。GPT-5.5 采用新的思维链压缩技术。提供 API 和插件生态。

##### **1.2 Claude Opus 4.7**  

- 是否开源：否  
- 开发公司：Anthropic  
- 官方网址：https://anthropic.com  
- 支持操作系统：仅 API  
- 产品定位：企业合规长文本模型  
- 核心特点：上下文长度 100 万 token；低幻觉率；工具调用错误率降低三分之二（相较于前代）；2026 年 4 月 16 日发布  
- 特点描述：提供 API 服务，适用于代码生成、文档解析等场景。

##### **1.3 Gemini 3.1 系列（Pro / Flash / Flash-Lite）**  

- 是否开源：否  
- 开发公司：Google DeepMind  
- 官方网址：https://deepmind.google  
- 支持操作系统：仅 API / Google AI Studio  
- 产品定位：多模态模型系列  
- 核心特点：包含 Pro、Flash、Flash-Lite 三个版本；支持视频、3D、物理场景理解；上下文最长 200 万 token  
- 特点描述：提供 API 接口。Pro 版本为高性能，Flash 为轻量高速，Flash-Lite 为超低成本。

##### **1.4 Grok 4.2 / 4.20**  

- 是否开源：否  
- 开发公司：xAI  
- 官方网址：https://x.ai  
- 支持操作系统：仅 API / X 平台内  
- 产品定位：实时联网模型  
- 核心特点：多智能体协同工作机制；支持实时联网；2026 年 2-3 月发布 Grok 4.2 公测版及 4.20 升级版  
- 特点描述：内部集成搜索、推理、代码等多个子智能体，可并行协作。

#### 2. 国际开源大模型

##### **2.1 Llama 4 系列（含 Llama 4 Ultra）**  

- 是否开源：是（**自定义商业许可证**）  
- 开发公司：Meta  
- 官方网址：https://ai.meta.com/llama  
- 支持操作系统：全平台（需推理引擎）  
- 产品定位：开源通用模型系列  
- 核心特点：参数范围 8B 至 1T；MoE 架构；2026 年 4 月发布 Llama 4，5 月 5 日发布 Llama 4 Ultra  
- 特点描述：许可证包含附加条款（如限制超大规模用户数商用）。社区提供多种推理后端支持。

##### **2.2 Mistral Small 4**  

- 是否开源：是（商用友好）  
- 开发公司：Mistral AI  
- 官方网址：https://mistral.ai  
- 支持操作系统：全平台  
- 产品定位：轻量化推理模型  
- 核心特点：MoE 架构；约 150B 总参数（激活 25B）；2026 年 3 月发布  
- 特点描述：支持函数调用和多语言。可用于边缘设备和 API 服务。

##### **2.3 Gemma 4 系列**  

- 是否开源：是（**Apache 2.0**）  
- 开发公司：Google DeepMind  
- 官方网址：https://deepmind.google/models/gemma/  
- 支持操作系统：全平台 + 移动端  
- 产品定位：轻量通用模型  
- 核心特点：参数范围 2B 至 31B；支持 256K 上下文；多模态；2026 年 4 月发布  
- 特点描述：Apache 2.0 协议，可免费商用。可运行于手机（2B 版本）及服务器（31B 版本）。

##### **2.4 Phi-4-Reasoning-Vision-15B**  

- 是否开源：是（MIT）  
- 开发公司：Microsoft  
- 官方网址：https://azure.microsoft.com/zh-cn/products/ai-services/ai-language  
- 支持操作系统：Windows / Linux / 移动端  
- 产品定位：多模态推理模型  
- 核心特点：15B 参数；支持图像与文本联合推理；2026 年 3 月发布  
- 特点描述：适用于边缘设备，提供代码与数学推理能力。

##### **2.5 Zephyr 7B Beta**  

- 是否开源：是（MIT）  
- 开发公司：Hugging Face  
- 官方网址：https://huggingface.co/HuggingFaceH4  
- 支持操作系统：全平台  
- 产品定位：对话模型  
- 核心特点：7B 参数；针对人类偏好进行微调  
- 特点描述：提供基础对话能力，适合本地部署。

#### 3. 国产主流大模型

（以下保留原客观字段，删除主观形容词，仅列事实）

##### **3.1 DeepSeek V4**  

- 是否开源：是（基础模型开源，免费商用）  
- 开发公司：深度求索  
- 官方网址：[DeepSeek | 深度求索](https://www.deepseek.com/) 
- 支持操作系统：全平台 + Ollama  
- 产品定位：代码与推理模型  
- 核心特点：MoE 架构，长上下文，支持代码生成  
- 特点描述：提供开源权重，可通过 Ollama 等工具本地部署。

##### **3.2 通义千问 Qwen 3.5**  

- 是否开源：是（Apache 2.0）  
- 开发公司：阿里巴巴  
- 官方网址：https://tongyi.aliyun.com  
- 支持操作系统：全平台 + Ollama  
- 产品定位：中文通用模型  
- 核心特点：多模态，支持长文档处理  
- 特点描述：提供开源权重，可商用。

##### **3.3 GLM-5**  

- 是否开源：部分开源  
- 开发公司：智谱AI（清华大学合作）  
- 官方网址：https://zhipuai.cn  
- 支持操作系统：Windows / macOS / Linux / 私有化部署  
- 产品定位：智能体基座模型  
- 核心特点：支持工具调用与任务规划  
- 特点描述：提供部分开源版本和企业私有化方案。

##### **3.4 文心一言 4.0（ERNIE）**  

- 是否开源：轻量版开源  
- 开发公司：百度  
- 官方网址：https://yiyan.baidu.com  
- 支持操作系统：飞桨框架部署、全平台适配  
- 产品定位：中文创作模型  
- 核心特点：知识增强，支持实时搜索  
- 特点描述：轻量版开源，可通过飞桨平台部署。

##### **3.5 星火大模型 V5.0**  

- 是否开源：轻量版开源  
- 开发公司：科大讯飞  
- 官方网址：https://xinghuo.xfyun.cn  
- 支持操作系统：API 调用、移动端 APP  
- 产品定位：语音交互模型  
- 核心特点：语音识别与合成，支持方言  
- 特点描述：提供 API 和轻量版开源。

##### **3.6 腾讯混元（Hunyuan）**  

- 是否开源：部分开源  
- 开发公司：腾讯  
- 官方网址：https://llm.hunyuan.tencent.com  
- 支持操作系统：云 API / 部分开源本地部署  
- 产品定位：多模态模型  
- 核心特点：支持文本、图像、3D 生成  
- 特点描述：部分开源，提供云 API。

##### **3.7 MiniMax M2.5**  

- 是否开源：是  
- 开发公司：MiniMax（稀宇科技）  
- 官方网址：https://www.minimax.chat  
- 支持操作系统：API / 私有化部署  
- 产品定位：轻量化推理模型  
- 核心特点：Sparse MoE 架构，低延迟  
- 特点描述：支持高并发 API 和私有化部署。

##### **3.8 小米 MiMo V2.5**  

- 是否开源：是（MIT 协议）  
- 开发公司：小米  
- 官方网址：https://ai.xiaomi.com  
- 支持操作系统：Windows / macOS / Linux / 端侧  
- 产品定位：通用模型  
- 核心特点：MIT 协议，支持多芯片适配  
- 特点描述：提供开源权重，可商用与二次训练。

##### **3.9 Kimi K2.6（月之暗面）**  

- 是否开源：是（Modified MIT，商用友好）  
- 开发公司：Moonshot AI（月之暗面）  
- 官方网址：https://kimi.moonshot.cn  
- 支持操作系统：Windows / macOS / Linux、API 部署、本地部署  
- 产品定位：长文本 MoE 模型  
- 核心特点：原生 262K 上下文，支持 300 并行智能体，多文档解析  
- 特点描述：提供开源权重，支持本地部署和 API。

##### **3.10 百川智能 Baichuan 4.0**  

- 是否开源：是（开源权重，商用免费）  
- 开发公司：百川智能  
- 官方网址：https://baichuanai.com  
- 支持操作系统：Windows / macOS / Linux  
- 产品定位：中文通用模型  
- 核心特点：量化优化较好，低显存消耗  
- 特点描述：提供开源权重，支持低配置显卡运行。

##### **3.11 零一万物 Yi-3.5**  

- 是否开源：是（Apache 2.0）  
- 开发公司：零一万物  
- 官方网址：https://yi-ai.com  
- 支持操作系统：Windows / macOS / Linux  
- 产品定位：长上下文模型  
- 核心特点：原生 200 万上下文  
- 特点描述：Apache 2.0 协议，可商用，适用于长文档处理。

##### **3.12 豆包 Doubao 5.0（字节火山方舟）**  

- 是否开源：否（轻量版开源）  
- 开发公司：字节跳动（火山引擎）  
- 官方网址：https://www.doubao.com  
- 支持操作系统：全平台、移动端、Web 端  
- 产品定位：对话模型  
- 核心特点：支持联网搜索，多模态输入  
- 特点描述：提供免费 Web 和移动端服务，轻量版开源。

##### **3.13 华为盘古大模型 4.0**  

- 是否开源：否（行业轻量化开源）  
- 开发公司：华为云  
- 官方网址：https://www.huaweicloud.com/product/pangu.html  
- 支持操作系统：华为云、私有化部署、鸿蒙端侧  
- 产品定位：工业与政企模型  
- 核心特点：支持国产算力，鸿蒙端侧适配  
- 特点描述：提供云服务和私有化部署，部分行业轻量版开源。

---

### 二、大模型运行管理器

##### **2.1 Ollama**  

- 是否开源：是  
- 开发公司：Ollama Inc.  
- 官方网址：https://ollama.com  
- 支持操作系统：Windows / macOS / Linux / Docker  
- 产品定位：本地模型管理器  
- 核心特点：命令行操作，支持主流开源模型，自动硬件优化  
- 特点描述：通过一条命令安装和运行模型，内置 API。

##### **2.2 Text Generation WebUI（oobabooga）**  

- 是否开源：是  
- 开发公司：开源社区（oobabooga）  
- 官方网址：https://github.com/oobabooga/text-generation-webui  
- 支持操作系统：Windows / macOS / Linux  
- 产品定位：本地模型图形界面  
- 核心特点：可视化界面，支持多种量化，插件扩展  
- 特点描述：提供 Web UI，支持 RAG、模型微调、角色定制。

##### **2.3 LM Studio**  

- 是否开源：否（免费闭源）  
- 开发公司：Element Labs  
- 官方网址：https://lmstudio.ai  
- 支持操作系统：Windows / macOS / Linux  
- 产品定位：本地模型图形化工具  
- 核心特点：鼠标操作，内置模型下载，提供聊天界面与本地 API  
- 特点描述：免费使用，无广告。

##### **2.4 llama.cpp**  

- 是否开源：是（MIT）  
- 开发公司：开源社区（Georgi Gerganov）  
- 官方网址：https://github.com/ggml-org/llama.cpp  
- 支持操作系统：全平台（Windows/Mac/Linux/安卓/iOS）  
- 产品定位：推理引擎内核  
- 核心特点：C++ 编写，无依赖，支持 CPU 和移动端推理  
- 特点描述：提供多种量化格式，可作为其他工具的底层引擎。

##### **2.5 KoboldCpp**  

- 是否开源：是  
- 开发公司：开源社区  
- 官方网址：https://github.com/LostRuins/koboldcpp  
- 支持操作系统：Windows / macOS / Linux  
- 产品定位：长文本与角色扮演模型管理器  
- 核心特点：基于 llama.cpp，支持自定义人设和长期记忆  
- 特点描述：提供图形界面，适用于叙事和对话生成。

##### **2.6 Docker Model Runner**  

- 是否开源：是  
- 开发公司：Docker Inc.  
- 官方网址：https://www.docker.com/products/model-runner  
- 支持操作系统：Windows / macOS / Linux（依赖 Docker）  
- 产品定位：容器化模型运维工具  
- 核心特点：容器化打包，环境隔离，集群部署  
- 特点描述：支持将模型打包为容器，可迁移和负载均衡。

##### **2.7 vLLM**  

- 是否开源：是  
- 开发公司：加州大学伯克利分校  
- 官方网址：https://github.com/vLLM-project/vLLM  
- 支持操作系统：Linux（为主）、Windows 部分支持  
- 产品定位：推理引擎  
- 核心特点：PagedAttention，高并发，低延迟  
- 特点描述：适用于服务端大规模部署。

---

### 三、AI 智能体框架

#### 3.1 国际智能体框架

##### **3.1.1 LangChain**  

- 是否开源：是（MIT）  
- 开发公司：LangChain Inc.  
- 官方网址：https://langchain.com  
- 支持操作系统：全平台，Python / JavaScript  
- 产品定位：模块化智能体开发框架  
- 核心特点：组件化（记忆、工具、检索、链编排），支持多种大模型  
- 特点描述：提供 Python 和 JavaScript 库，用于构建链式任务和简单智能体。

##### **3.1.2 LangGraph**  

- 是否开源：是（MIT）  
- 开发公司：LangChain Inc.  
- 官方网址：https://langchain-ai.github.io/langgraph/  
- 支持操作系统：全平台，Python / JavaScript  
- 产品定位：有状态智能体工作流框架  
- 核心特点：支持循环、状态管理、持久化、人机介入、多智能体并行  
- 特点描述：作为 LangChain 生态的扩展，提供基于图的工作流编排。

##### **3.1.3 Microsoft Agent Framework（MAF）**  

- 是否开源：是（MIT）  
- 开发公司：微软  
- 官方网址：https://github.com/microsoft/agent-framework  
- 支持操作系统：全平台，Python / .NET  
- 产品定位：企业级多智能体框架  
- 核心特点：整合原 AutoGen 和 Semantic Kernel，支持多智能体对话、插件化、代码沙箱  
- 特点描述：2026 年初完成合并，AutoGen 进入维护模式。提供 Python 和 .NET SDK。

##### **3.1.4 CrewAI**  

- 是否开源：是  
- 开发公司：CrewAI Inc.  
- 官方网址：https://crewai.com  
- 支持操作系统：全平台，Python  
- 产品定位：角色分工式智能体框架  
- 核心特点：按岗位定义智能体，任务分层，2026 年 4 月发布 v1.14.3  
- 特点描述：通过定义角色（分析师、开发、运营）来组织多智能体协作。

##### **3.1.5 Atoms（原 MetaGPT）**  

- 是否开源：是  
- 开发公司：DeepWisdom  
- 官方网址：https://github.com/geekan/atoms  
- 支持操作系统：全平台，Python  
- 产品定位：业务级多智能体框架  
- 核心特点：模拟产品、开发、运营等角色，输出完整业务方案；2026 年 1 月从 MetaGPT 更名为 Atoms  
- 特点描述：支持需求到代码及文档的自动生成，包含反思机制。

##### **3.1.6 Cloud Code（Anthropic）**  

- 是否开源：否（免费试用 + 商业付费）  
- 开发公司：Anthropic  
- 官方网址：https://cloudcode.anthropic.com  
- 支持操作系统：Windows / macOS / Linux（纯终端）  
- 产品定位：终端代码智能体  
- 核心特点：无需 IDE，自动读改代码、安装依赖、提交 Git、部署  
- 特点描述：通过命令行运行，内置多智能体协作。

##### **3.1.7 Prefect AI**  

- 是否开源：是（Apache 2.0）  
- 开发公司：Prefect Technologies  
- 官方网址：https://www.prefect.io  
- 支持操作系统：全平台，Python  
- 产品定位：工作流调度框架  
- 核心特点：可视化 DAG，定时调度，异常重试，日志监控  
- 特点描述：适用于长时间运行的 AI 任务流水线。

#### 3.2 国产智能体框架

##### **3.2.1 OpenClaw（小龙虾）**  

- 是否开源：是  
- 开发公司：开源社区  
- 官方网址：https://github.com/OpenClaw/OpenClaw（示例）  
- 支持操作系统：Windows / macOS / Linux  
- 产品定位：本地操控智能体  
- 核心特点：纯本地离线，模拟键盘鼠标操作，支持定时任务；2026 年初 GitHub 日下载量超 20 万次  
- 特点描述：数据不上云，可与 Ollama 等本地模型配合。

##### **3.2.2 AgentScope（阿里）**  

- 是否开源：是  
- 开发公司：阿里巴巴  
- 官方网址：https://github.com/alibaba/agentscope  
- 支持操作系统：全平台，Python  
- 产品定位：多智能体开发框架  
- 核心特点：无模型绑定，可视化工作台，安全沙箱  
- 特点描述：兼容多种大模型，支持私有化部署。

##### **3.2.3 Coze（扣子，字节）**  

- 是否开源：否  
- 开发公司：字节跳动  
- 官方网址：https://coze.com  
- 支持操作系统：仅 Web 端，无本地部署  
- 产品定位：低代码智能体平台  
- 核心特点：可视化拖拽，插件，一键发布到抖音/小程序  
- 特点描述：提供 Web 服务，免费使用。

##### **3.2.4 Dify.AI**  

- 是否开源：是  
- 开发公司：Dify Inc.  
- 官方网址：https://dify.ai  
- 支持操作系统：全平台，Docker 部署  
- 产品定位：AI 应用开发平台  
- 核心特点：Docker 一键部署，低代码 RAG/工作流，2026 年版本增加异步工作流和 Human-in-the-Loop  
- 特点描述：开源，支持私有化部署。

##### **3.2.5 Manus**  

- 是否开源：是（曾被 Meta 收购）  
- 开发公司：原 Manus 初创公司（现属 Meta）  
- 官方网址：https://manus.ai （跳转至 Meta AI 页面）  
- 支持操作系统：Windows / macOS / Linux + 桌面原生应用（2026 年 3 月发布“My Computer”）  
- 产品定位：跨软件自主智能体  
- 核心特点：长期记忆，自我反思，错误修正  
- 特点描述：提供桌面应用，可操控本地文件和应用。

---

### 四、三者层级关系

1. 大模型 = 提供文本生成、推理等能力  
2. 运行管理器 = 负责加载模型、调度硬件资源  
3. 智能体框架 = 调用大模型并执行外部操作  

---

### 五、2026 使用组合示例

- 本地离线场景：OpenClaw + Ollama + DeepSeek V4 / Gemma 4  
- 企业开发场景：Microsoft Agent Framework + AgentScope + 通义千问 / GLM-5  
- 低代码场景：Dify / Coze + GPT-5.5 / 豆包 5.0  

