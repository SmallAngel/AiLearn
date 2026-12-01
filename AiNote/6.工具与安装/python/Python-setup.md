# Python 环境与依赖管理

本目录收录 Python 环境安装、包管理与常用库的实操笔记。按「要做什么」查，不按文件顺序读。

## 目录结构

```
python/
├── Python-setup.md              # 本文件：总索引
├── 包管理工具/
│   ├── Conda/
│   │   ├── 安装.md              # Miniconda 安装 + 换清华源
│   │   └── 常用命令.md          # 环境创建、切换、导出
│   └── pip/
│       ├── 安装.md              # 什么情况需要装 pip
│       ├── 快速入门.md          # 第一条命令上手
│       ├── 用户指南.md          # 日常用法
│       └── 指令/pip install.md  # 完整参数参考
├── 实践记录/
│   └── ArcGIS-Python2-安装pip与gdal.md   # 老旧环境特殊处理
├── 常用包/
│   └── geopandas安装.md
├── 功能模块/
│   └── 批量读取shp文件.md
└── .assets/md_imge/             # 全目录共享图片池
```

## 快速导航

| 我要做什么 | 看这里 |
|------------|--------|
| 从零装 Python / Conda | `包管理工具/Conda/安装.md` |
| 创建、切换、导出环境 | `包管理工具/Conda/常用命令.md` |
| 装一个包 / 查包信息 | `包管理工具/pip/快速入门.md` |
| 配置国内镜像、解决装包慢 | 下文「镜像配置」 |
| 装 geopandas、gdal 这类需要编译的包 | `常用包/geopandas安装.md` |
| ArcGIS 自带的 Python 2.7 里装 pip | `实践记录/ArcGIS-Python2-安装pip与gdal.md` |
| 批量读取 shp 文件 | `功能模块/批量读取shp文件.md` |

## 环境选择建议

| 场景 | 推荐 |
|------|------|
| 学习、跑单个脚本 | 官方安装的 Python 3.11+，配 `venv` |
| 多项目并行、需要切换版本 | Miniconda，每个项目一个 env |
| 已有 ArcGIS 等自带 Python 的软件 | 不要动它，另装一套独立环境 |
| 需要特定 CUDA 版本的深度学习环境 | Conda 建环境，pip 装 torch |

原则：**一个项目一个环境**，永远不要把依赖装进系统全局 Python。

## 镜像配置

```bash
# pip 临时使用
pip install 包名 -i https://pypi.tuna.tsinghua.edu.cn/simple

# pip 永久配置
pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple

# conda 换源见 包管理工具/Conda/安装.md 中的 .condarc 配置
```

## 常用命令速查

### conda

```bash
conda env list                    # 查看所有环境
conda create -n myenv python=3.11 # 创建环境
conda activate myenv              # 激活
conda deactivate                  # 退出
conda env export > env.yml        # 导出环境
conda env create -f env.yml       # 按文件重建
conda clean -i                    # 清索引缓存
```

### pip

```bash
pip install 包名                  # 安装
pip install -r requirements.txt   # 按依赖文件安装
pip list                          # 已安装列表
pip freeze > requirements.txt     # 导出依赖
pip install -U 包名               # 升级
pip uninstall 包名                # 卸载
```

### venv

```bash
python -m venv .venv              # 创建
.venv\Scripts\activate            # Windows 激活
source .venv/bin/activate         # macOS / Linux 激活
```

## 目录约定

- 新增笔记按内容归入 `包管理工具/`、`常用包/`、`功能模块/`、`实践记录/`，不再新建英文字母目录
- 截图统一放 `.assets/md_imge/`，笔记中用相对路径引用，不另建 `md_imge`
- 移动笔记后必须调整引用中的 `../` 层数，改完搜一遍 `![` 确认没有断链
