# GeoPandas

在 pandas 上加一列几何，让表格能直接做 GIS 空间分析。本文先介绍这个包，再给出现代环境的安装方式，最后附 ArcGIS 10.3 自带 Python 2.7.8 的老环境安装记录（原始出处见文末）。

## 一、它是什么

普通 pandas 只知道「行、列、值」，不知道两个要素是否相交、点落在哪个面里。GeoPandas 在 DataFrame 上增加了几何列，于是每一行都带一个 `POINT` / `LINESTRING` / `POLYGON`，可以直接算空间关系。

两个核心对象：

| 对象 | 对应 pandas | 说明 |
|------|------|------|
| `GeoDataFrame` | `DataFrame` | 带几何列的表格，可存 shp 的一个图层 |
| `GeoSeries` | `Series` | 一列几何对象，承载空间运算 |

底层依赖：

| 库 | 职责 |
|---|---|
| Shapely | 几何对象与空间运算（相交、缓冲、合并） |
| Fiona / pyogrio | 读写 shp、GeoJSON、GPKG 等格式 |
| pyproj | 坐标参考系与投影转换 |
| matplotlib | 绘图 |

**适合**：批量读写 shp、裁剪与叠加、空间连接、投影转换、把 GIS 分析接进 Python 流水线。相关笔记：[批量读取shp文件](../功能模块/批量读取shp文件.md)。

**不适合**：栅格影像处理（用 rasterio / GDAL）、交互式制图与地图出版（用 QGIS / ArcGIS Pro）。

## 二、安装（Python 3.9+ 现代环境）

首选 conda，依赖会被一次性配好，不用手动处理 GDAL：

```bash
conda install -c conda-forge geopandas
```

用 pip 也可以，现在官方为 Windows / macOS / Linux 都提供预编译 wheel，多数情况下不再需要手动装 GDAL：

```bash
pip install geopandas
pip install geopandas -i https://pypi.tuna.tsinghua.edu.cn/simple   # 国内加速
```

验证：

```bash
python -c "import geopandas; print(geopandas.__version__)"
python -c "import geopandas; geopandas.show_versions()"   # 输出各依赖版本，排错用
```

### 常见问题

**`ImportError: DLL load failed`（Windows）**

多与 GDAL / Fiona 的二进制不匹配有关。最省事的解决是用 conda 重装；坚持用 pip 时，确认 Python 版本与位数，从合适来源取对应 wheel。

**numpy 版本冲突**

`A module that was compiled using NumPy 1.x cannot be run in NumPy 2.x` 这类报错，说明依赖是用旧 numpy 编译的。升级整套：`pip install -U geopandas shapely fiona pyproj`。

**装完导入不到**

先确认 pip 与 python 是同一个解释器，见 [pip 使用手册](../包管理工具/pip/使用手册.md) 第一节。

## 三、最小示例

```python
import geopandas as gpd

gdf = gpd.read_file("区域.shp")            # 读 shp / GeoJSON / GPKG
print(gdf.crs)                              # 坐标参考系

gdf = gdf.to_crs(4326)                      # 转 WGS84 经纬度

pts = gpd.read_file("点位.shp")
joined = gpd.sjoin(pts, gdf, how="left")    # 空间连接：点落在哪个区
inside = pts.within(gdf.geometry.iloc[0])   # 空间判断

gdf.buffer(500).to_file("缓冲.gpkg")        # 缓冲区并导出
gdf.plot(column="面积", legend=True)        # 快速出图
```

常用操作还有 `clip`（按范围裁剪）、`overlay`（叠加求交/并/差）、`dissolve`（按字段融合）、`area` / `length` / `centroid`。注意：**做面积、长度计算前必须换成投影坐标系**（如 UTM），在经纬度坐标下算出来的是平方度，没有意义。

## 四、ArcGIS 10.3 自带 Python 2.7.8（32 位）安装记录

> 以下为遗留环境的历史实践，仅作参考。新项目请直接用上面的 conda 方案。

背景：ArcGIS Desktop 自带 Python 2，且为 **32 位**；Server 为 64 位；ArcGIS Pro 才是 64 位 Python 3。

### 1. 先装四个依赖

geopandas 不能直接 pip 装，必须先装底层依赖，顺序如下：

```
1、GDAL-2.2.4-cp27-cp27m-win32.whl
2、Shapely-1.6.4.post1-cp27-cp27m-win32.whl
3、Fiona-1.8.6-cp27-cp27m-win32.whl
4、pyproj-1.9.6-cp27-cp27m-win32.whl
```

文件名里的关键信息：`cp27m` 指 Python 2.7，`win32` 指 **32 位的 Python**，不是 32 位的操作系统——这一点最容易看错，装错会提示「在该平台为无效文件」。

### 2. 下载 wheel

- 在线：https://www.lfd.uci.edu/~gohlke/pythonlibs/ （页面很长，Ctrl+F 搜包名）
- 备用：百度网盘链接与提取码见原始出处，内含 32 位 Python 2.7 的全套包

![依赖包清单](../assets/md_imge/1667614-20210119130047404-872584156.png)

### 3. 安装依赖

在 whl 文件所在目录打开 PowerShell，逐个安装：

```bash
pip install GDAL-2.2.4-cp27-cp27m-win32.whl
```

顺序按上面 1→4 来，中途报错优先怀疑「Python 版本不符」或「位数不符」。

### 4. 安装 geopandas 与 numpy 冲突

```bash
pip install geopandas
```

若提示无法卸载 numpy，原因不是多余，而是**现有版本太低**：geopandas 要求 `numpy>=1.12.0`，而环境里是 1.7.1。直接 `pip install numpy` 会提示「已安装」，`pip uninstall numpy` 也卸不掉，正确做法是忽略已装版本强制安装：

```bash
pip install --ignore-installed --user numpy==1.15.1
```

![无法卸载 numpy](../assets/md_imge/1667614-20210119131026803-1845794592.png)

直接 `pip install numpy` 会提示「已安装」：

![pip install numpy 提示已安装](../assets/md_imge/1667614-20210119131813728-111090179.png)

直接卸载同样失败：

![卸载 numpy 失败](../assets/md_imge/1667614-20210119131914832-1383009289.png)

![pip list 查看版本](../assets/md_imge/1667614-20210119132022001-1678351124.png)

![强制安装新版本 numpy](../assets/md_imge/1667614-20210119132343946-107092062.png)

numpy 更新后，`pip install geopandas` 即成功。

### 5. 收尾：matplotlib 与 tornado

最后可能提示 matplotlib 1.3.0 因缺少 tornado 未装上：

![matplotlib 缺少 tornado](../assets/md_imge/1667614-20210119132834269-301727190.png)

尝试安装 tornado 会报「需要 Python 2.7.9+ 或 3.4+」，而 ArcGIS 10.3 自带的是 2.7.8，因此**跳过即可**——不影响读数据与空间运算，只影响绘图。

![tornado 版本不满足](../assets/md_imge/1667614-20210119133233888-50410448.png)

## 五、避坑小结

| 问题 | 结论 |
|------|------|
| whl 选哪个 | 匹配 **Python 版本 + 位数**，`win32` 指 32 位 Python，不是系统位数 |
| numpy 卸不掉 | 用 `--ignore-installed` 覆盖安装，不必先卸载 |
| 32 位 Python 的限制 | 内存上限约 2 GB，处理大图层容易崩 |
| ArcGIS Python 2 能否当主力 | 不建议。Python 2 已停止维护，能升级就换 ArcGIS Pro 或独立 conda 环境 |

## 六、原始出处

- [arcgis10.3自带的python2.7.8怎么安装geopandas？](https://www.cnblogs.com/wodewei/p/14297491.html)
