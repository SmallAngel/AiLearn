# Pip 下载安装

<!-- 图片引用说明：所有 ![..](...) 与 <img src> 指向 ../../../.assets/md_imge/，即 python/.assets/md_imge。
     该相对路径依赖本文件位于 python/ManagerTools/pip/使用场景/ 这一层级。
     若移动本文件，必须同步调整引用中的 ../ 数量，否则图片会全部失效。 -->

> * pip  Python自带的管理包工具。软件文档：[pip - pip documentation v21.1.1 (pypa.io)](https://pip.pypa.io/en/stable/cli/pip/)
>
> * Conda 是一个开源的软件包管理系统和环境管理系统，用于安装多个版本的软件包及其依赖关系，并在它们之间轻松切换。 
>
>   Conda 是为 Python 程序创建的，适用于 Linux，OS X 和Windows，也可以打包和分发其他软件。

Python 2.7.9 + 或 Python 3.4+ 以上版本都自带 pip 工具。

## 一、ArcGIS 10.2.2自带Python 2.7.5 安装pip，并配置gdal和arcpy教程

> 前题：已安装好ArcGIS 10.2.2（自带Python2.7.5）为Python添加环境变量到Path（设置为D:\Python 2.7\ArcGIS10.2）

![在这里插入图片描述](../../../.assets/md_imge/20200929220730165.jpg)

### 1、为ArcGIS自带的 Python2.7.5安装pip

​        因为Python2并不像Python3那样自带pip,所以为了给ArcGIS自带的Python安装pip，需要两步：第一步，安装setuptools;第二步，安装pip。
​        1、首先到setuptools官网: https://pypi.org/project/setuptools/42.0.2/.查看版本是否支持Python2.7,然后下载setuptools-42.0.2.zip后解压到Python2.7.5目录下。

<img src="../../../.assets/md_imge/20200929223130452.jpg" alt="img" style="zoom:50%;" />

![img](../../../.assets/md_imge/20200929223156109.jpg)

 然后在D:\Python 2.7\ArcGIS10.2\setuptools-42.0.2目录下按住shift并右键鼠标打开cmd命令行窗口，输入以下内容：

```javascript
python setup.py install
```

setuptools安装好后的结果：

![img](../../../.assets/md_imge/2020092922253445.jpg)

2、首先到pip官网: https://pypi.org/project/pip/19.3.1/.查看版本是否支持Python2.7，然后需要下载pip安装所需文件pip-19.3.1.tar.gz （这里用的版本为19.3.1），解压后的文件夹pip-19.3.1这里放到了Python2.7.5的目录下。之后在Python 2.7.5 的目录下，按住shift并用鼠标点击右键打开cmd窗口，输入以下内容：

```js
python setup.py install
```

<img src="../../../.assets/md_imge/20200929223825853.jpg" alt="img" style="zoom:50%;" />![img](../../../.assets/md_imge/20200929223825787.jpg)

<img src="../../../.assets/md_imge/20200929223825853.jpg" alt="img" style="zoom:50%;" />![img](../../../.assets/md_imge/20200929223825787.jpg)

![img](../../../.assets/md_imge/20200929215746643.jpg)

![img](../../../.assets/md_imge/20200929221158785.jpg)

 然后在D:\Python 2.7\ArcGIS10.2\Scripts目录下就会有pip.exe程序。

![img](../../../.assets/md_imge/20200929224458464.jpg)

### 2、Python环境下pip安装gdal

​    打开Unofficial Windows Binaries for Python Extension Packages的链接: [https://www.lfd.uci.edu/~gohlke/pythonlibs/](https://www.csdn.net/).

<img src="../../../.assets/md_imge/20200929220436731.jpg" alt="img" style="zoom:50%;" />

通过Ctrl+F来找到GDAL,进而寻找对应python版本的whl文件，这里我们将GDAL-2.2.4-cp27-cp27m-win32.whl文件下载下来，并放到D:\Python 2.7\ArcGIS10.2\Scripts目录下，然后在此目录下按住shift并用鼠标点击右键打开cmd命令行窗口，在命令行中输入以下内容

```js
pip install GDAL-2.2.4-cp27-cp27m-win32.whl
```

 运行后的结果如下图所示，gdal安装成功;

<img src="../../../.assets/md_imge/20200929224108824.jpg" alt="img" style="zoom:50%;" />

### 3、Python2.7.5所安装的所有库查看

​    可以到文件目录D:\Python 2.7\ArcGIS10.2\Lib\site-packages下查看我们已经安装好的包

<img src="../../../.assets/md_imge/20200929224303329.jpg" alt="img" style="zoom:50%;" />

### 4、Python导入arcpy问题解决

​    在D:\Python 2.7\ArcGIS10.2\Lib\site-packages目录下，打开desktop10.2.pth，查看ArcGIS Desktop对应的目录。

![image-20210426140637247](../../../.assets/md_imge/image-20210426140637247.png)

![img](../../../.assets/md_imge/20200929225002102.jpg)

 方式一：添加环境变量PYTHONPATH，设置为 直接在环境变量中新建“PYTHONPATH”并在其中增加ArcGIS Desktop对应的三个目录即可

```shell
D:\ArcGIS 10.2.2\Desktop10.2\bin
D:\ArcGIS 10.2.2\Desktop10.2\arcpy
D:\ArcGIS 10.2.2\Desktop10.2\ArcToolbox\Scripts
```

<img src="../../../.assets/md_imge/20200929224744998.jpg" alt="在这里插入图片描述" style="zoom: 80%;" />

方式二：pip方式安装pywin32（利用pywin32-228-cp27-cp27m-win32.whl文件），首先下载pywin32所需文件（注意与Python版本相对应）: https://pypi.org/project/pywin32/#files.，下载pywin32-228-cp27-cp27m-win32.whl文件并存放到D:\Python 2.7\ArcGIS10.2\Scripts目录下，同样在此目录下按住shift并点击鼠标右键打开cmd命令行窗口，输入

```shell
pip install pywin32-228-cp27-cp27m-win32.whl
```

<img src="../../../.assets/md_imge/20200929222049479.jpg" alt="在这里插入图片描述" style="zoom:50%;" />

![img](../../../.assets/md_imge/20200929225106371.jpg)

安装成功后，并去python的安装目录（GIS自带的），一般在 D:\Python 2.7\ArcGIS10.2\Lib\site-packages中找后缀为"pywin32.pth"的文件，此文件用于告诉python导包的时候还可以从这里搜索路径，添加ArcGIS Desktop对应的三个目录到末尾。


<img src="../../../.assets/md_imge/20200929225249362.jpg" alt="img" style="zoom: 80%;" />

![img](../../../.assets/md_imge/2020092922524916.jpg)

### 5、PyCharm实例运行（检验arcpy、gdal库是否能调用）

![img](../../../.assets/md_imge/20200929225633656.jpg)

 安装PyCharm，新建工程，选择ArcGIS的Python2.7.5作为Python编译器，然后在工程中新建Python文件，输入内容，即可查看

![img](../../../.assets/md_imge/20200929225931688.jpg)

![img](../../../.assets/md_imge/20200929225931522.jpg)

![img](../../../.assets/md_imge/20200929225944116.jpg)