# Python 环境与依赖管理

本目录收录 Python 环境安装、包管理与常用库的实操笔记。按「要做什么」查，具体命令都在各自的笔记里，这里只做索引。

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
│       └── pip install.md       # 完整参数参考
├── 实践记录/
│   └── ArcGIS-Python2-安装pip与gdal.md   # 老旧环境特殊处理
├── 常用包/
│   └── geopandas安装.md
├── 功能模块/
│   └── 批量读取shp文件.md
└── assets/md_imge/              # 全目录共享图片池
```

## 快速导航

| 我要做什么 | 看这里 |
|------------|--------|
| 从零装 Python / Conda | `包管理工具/Conda/安装.md` |
| 创建、切换、导出环境 | `包管理工具/Conda/常用命令.md` |
| 装一个包 / 查包信息 | `包管理工具/pip/快速入门.md` |
| 查 pip install 的完整参数 | `包管理工具/pip/pip install.md` |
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
pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple
```

conda 换源（`.condarc`）见 `包管理工具/Conda/安装.md`。

## 目录约定

- 新增笔记归入 `包管理工具/`、`常用包/`、`功能模块/`、`实践记录/`，不新建英文目录
- 截图统一放 `assets/md_imge/`，笔记中用相对路径引用，不另建 `md_imge`
- 移动笔记后必须调整引用中的 `../` 层数，改完搜一遍 `![` 确认没有断链
