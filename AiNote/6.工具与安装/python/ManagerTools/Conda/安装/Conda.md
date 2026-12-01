# Miniconda软件安装教程（Windows）

<!-- 图片引用说明：所有 ![..](...) 指向 ../../../.assets/md_imge/，即 python/.assets/md_imge。
     该相对路径依赖本文件位于 python/ManagerTools/Conda/安装/ 这一层级。
     若移动本文件，必须同步调整引用中的 ../ 数量，否则图片会全部失效。 -->

> * pip  Python 包安装和管理工具。软件文档：[pip - pip documentation v21.1.1 (pypa.io)](https://pip.pypa.io/en/stable/cli/pip/)
>
> * Conda 是一个开源的软件包管理系统和环境管理系统，用于安装多个版本的软件包及其依赖关系，并在它们之间轻松切换。 
>
>   Conda 是为 Python 程序创建的，适用于 Linux，OS X 和Windows，也可以打包和分发其他软件。

## 安装conda

conda分为anaconda和miniconda两个版本。anaconda是包含一些常用包的版本（这里的常用不代表你常用 ），miniconda则是精简版，需要啥装啥，所以推荐使用miniconda。

Miniconda是一款小巧的python环境管理工具，安装包大约只有50M多点，其安装程序中包含conda软件包管理器和Python。一旦安装了Miniconda，就可以使用conda命令安装任何其他软件工具包并创建环境等

## 下载网址

根据自己的需求选择自己需要的版本

> miniconda官网：https://conda.io/miniconda.html
>
> [Download Success | Anaconda](https://www.anaconda.com/download/success)

<img src="../../../.assets/md_imge/up-26a617ed861d07fd1b828028ce59e40c.png" alt="在这里插入图片描述" style="zoom: 80%;" />

> 清华镜像下载：https://mirrors.tuna.tsinghua.edu.cn/anaconda/miniconda/

<img src="../../../.assets/md_imge/up-bcb911b22796451347d18600f8ee5acb.png" alt="在这里插入图片描述" style="zoom:80%;" />

## Miniconda安装

![img](../../../.assets/md_imge/1116722-20180601105601438-2068290457.png)
![img](../../../.assets/md_imge/1116722-20180601105625540-413747231.png)
![img](../../../.assets/md_imge/1116722-20180601105648723-944049115.png)
![img](../../../.assets/md_imge/1116722-20180601105741907-1993003966.png)

> 如果电脑中未安装python，想将conda带的python安装为电脑默认的python，则在下一步中可钩选添加到”PATH“环境变量
>
> 更推荐的做法是不钩选，然后真想在cmd中使用时，到开始菜单中启动”Anaconda Prompt“，Anaconda Prompt会临时在PATH开头插入Anaconda的目录使得python指向Anaconda的python

![img](../../../.assets/md_imge/1116722-20180601105838410-307661355.png)
![img](../../../.assets/md_imge/1116722-20180601110213156-237302113.png)
![img](../../../.assets/md_imge/1116722-20180601110237599-1721618666.png)

# 换清华源

1. 打开`Anaconda Powershell Prompt`，执行以下命令。执行后将在用户目录即`C:\Users\xxx`下生成`.condarc`文件。

```shell
conda config --set show_channel_urls yes
```

1. 用文件编辑器如记事本打开`.condarc`文件，将其中的内容**替换**如下并**保存**。

```js
channels:
  - defaults
show_channel_urls: true
channel_alias: https://mirrors.tuna.tsinghua.edu.cn/anaconda
default_channels:
  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/main
  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/free
  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/r
  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/pro
  - https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/msys2
custom_channels:
  conda-forge: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
  msys2: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
  bioconda: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
  menpo: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
  pytorch: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
  simpleitk: https://mirrors.tuna.tsinghua.edu.cn/anaconda/cloud
```

1. 打开`Anaconda Powershell Prompt`，执行以下命令清除索引缓存，保证用的是镜像站提供的索引。

```shell
conda clean -i
```

1. 配置完毕，执行以下命令查看是否已经换源。

```shell
conda config --show
```

1. 可以看到已经更换为清华源了。

1. ![在这里插入图片描述](../../../.assets/md_imge/up-67b202572e8fc514261ae3b7e66a9927.png)



# 引用参考

> [清华大学开源软件镜像站-Anaconda 镜像使用帮助](https://www.oschina.net/action/GoToLink?url=https%3A%2F%2Fmirror.tuna.tsinghua.edu.cn%2Fhelp%2Fanaconda%2F)
>
> 本文分享 CSDN - Xavier Jiezou。
> 如有侵权，请联系 support@oschina.cn 删除。
> 本文参与“[OSC源创计划](https://www.oschina.net/sharing-plan)”，欢迎正在阅读的你也加入，一起分享。
>
> 转载：https://my.oschina.net/u/4176637/blog/4739735



