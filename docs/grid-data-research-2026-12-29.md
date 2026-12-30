# 公开电网空间数据研究：biteel.com 选址地图

日期：2026-12-29
范围：HIFLD 输电线/变电站、EIA、OpenStreetMap（OSM）/ Open Infrastructure Map、ERCOT 与 PUCT 公开图层。
方法：以官方页为准（EIA、FERC、ERCOT、PUCT、Open Infrastructure Map、Geofabrik、ArcGIS 存档条目），二手统计单独标注。本文只做研究，不改站代码。

## 结论先行

1. **能做一张可信的“初筛地图”，不能做“容量地图”。** 公开数据能回答：附近有没有高压线和变电站、大致电压等级、直线距离、属于哪家 utility 服务区、附近发电厂和发电并网队列的县级规模。它不能回答：这个变电站还剩多少 MW 可接、排队排第几、要等多久、升级要花多少钱。那些要靠 utility / TSP 的 interconnection study。
2. **2025 年后格局变了：HIFLD Open 已下线。** DHS 2026 年 HIFLD User Forum 字幕确认 HIFLD Open 于 2025 年 8 月停用。EIA FAQ 至今仍指向 HIFLD geoplatform，属于过期指引，不能再当现行入口。输电线层有 Esri 存档副本（数据截至 2024-09-30，明确不再更新）；变电站层官方口径是 EIA 与 HIFLD 都不发布位置，公开能拿到的只是 2022 年冻结的学术镜像。
3. **推荐组合（Texas 范围、静态站）**：变电站与线路以 OSM 为主源（持续更新、许可清楚），HIFLD 输电线存档作交叉校验与补缺，EIA-860 做发电厂点位与容量，PUCT 服务区边界做 utility 归属，ERCOT 月度 GIS 报告做县级发电队列聚合。全部预处理成 PMTiles / 分电压等级的 GeoJSON 放静态站，Texas 全州量级估计 6–20 MB（估计值，见第 6 节，需原型实测）。
4. **电压 ≠ 容量，距离 ≠ 可接入。** 这是地图文案的红线。345 kV 线从地块边上过，不等于能接 100 MW 负荷；最近的变电站可能是发电厂升压站、客户自有站或纯开关站，可能没有备用间隔和变压器容量。

## 1. 各数据源核实

### 1.1 HIFLD 输电线（Electric Power Transmission Lines）

- **覆盖**：全美输电线，69 kV 至 765 kV，地下线仅在有来源时包含（ArcGIS 存档条目原文）。
- **现状**：HIFLD Open 2025 年 8 月停用。Esri Federal User Community 的存档条目 “U.S. Electric Power Transmission Lines (Archive)” 明说已存档、不再更新维护，数据时效 2024-09-30。
- **字段**（存档服务 schema，二手目录与服务页一致）：`ID`、`TYPE`（如 AC overhead / underground、DC）、`STATUS`、`OWNER`、`VOLTAGE`（kV）、`VOLT_CLASS`、`INFERRED`（电压/路径是否推断）、`SUB_1` / `SUB_2`（两端变电站名）、`SOURCE`、`SOURCEDATE`。**没有**线路热稳定限额（rating）、导线型号、回路容量。
- **完整度（二手实测，georutter.org 2026-11-20 查询）**：全美 94,619 段；其中 59,111 段 `INFERRED=Y`；`VOLTAGE<=0`（缺失）14,248 段；`OWNER` 缺失 17,990 段；`STATUS` 缺失 20,819 段。段数是 polyline feature 数，不是回路数，也不是 route-miles。
- **许可**：联邦数据，元数据标 “None (Public Use)”；但 Esri 存档条目的 licenseInfo 是 Esri Master License Agreement，accessInformation 标 U.S. Government。批量再分发前应再核条目条款，并保留来源署名；不要把存档副本说成“官方现行数据”。
- **下载**：ArcGIS FeatureServer 分页 query（单页上限 2,000），可按 Texas bbox 拉 GeoJSON；也可从 DataLumos 的 HIFLD Open 归档取快照。一次性离线切片可行，无持续更新源。

### 1.2 HIFLD 变电站（Electric Substations）

- **官方口径**：EIA FAQ 原文：“EIA and HIFLD do not publish the location of electric substations.” 二手核查称 DHS 该层在 Data.gov 为 restricted public，HIFLD Open 下线后无公开现行版。
- **能拿到的公开副本**：Oregon Explorer（Oregon State University）镜像的 2022 版，冻结于 2022-06-03。二手实测：全美 79,280 个点，但其中 21,111 个是 tap（线路抽头点），另有 dead end / riser——不是变电站；38,744 个是占位名；19,177 行 `MAX_VOLT` 缺失（-999999），有效电压覆盖 75.8%。
- **字段**：`NAME`、`CITY`、`STATE`、`ZIP`、`TYPE`、`STATUS`、`COUNTY`、`LINES`（接入线路数）、`MAX_VOLT` / `MIN_VOLT`（kV）、`MAX_INFER` / `MIN_INFER`、`LATITUDE` / `LONGITUDE`、`SOURCE`、`SOURCEDATE`。**没有 operator 字段，没有变压器台数与 MVA 容量。**
- **规模代理指标**：只能用 `MAX_VOLT` + `LINES` 做粗分档。`LINES` 多说明节点连接度高，不说明有剩余容量。
- **许可与风险**：镜像元数据标 Public Use，但官方层现已受限。用 2022 冻结镜像做商业站展示，法律与时效都有灰区；建议只作内部交叉校验，公开层以 OSM 变电站为主。
- **Texas 量级（二手，口径不一）**：有站点按 HIFLD 口径数出 Texas 约 4,200 个变电站；OSM 口径约 5,300–6,300 个。差异来自 tap 是否计入、配电站是否计入、年份不同。报告引用时必须带口径，不能混比。

### 1.3 EIA

- **发电厂**：Form EIA-860 覆盖合计铭牌容量 ≥1 MW 的电厂，Plant 文件含地址、县、州、经纬度；Generator 文件含机组级铭牌容量、夏/冬出力、燃料、投运日期、状态（含 proposed / retired）。年度发布，860M 月度更新。许可为联邦公开数据，署名即可。
- **输电线**：EIA 自己不发线路几何，FAQ 指向 HIFLD（已过期，见上）。U.S. Energy Atlas 的高压线图层本质也是 HIFLD 来源。
- **变电站**：不发布（见 1.2）。
- **零售服务区**：EIA/HIFLD Electric Retail Service Territories 是常用公开边界层（数据年约 2022），可与 PUCT 边界互校。
- **对选址地图的用处**：发电厂点位 + 容量是可靠层；“附近发电容量大”只能说明电源侧聚集，不能推出负荷可接入容量。

### 1.4 OpenStreetMap / Open Infrastructure Map

- **关系**：Open Infrastructure Map（OIM）只是 OSM 数据的一个视图，官方 About 页明说全部数据来自 OSM；小范围提取用 Overpass Turbo 出 GeoJSON，大范围要自己处理原始 OSM 数据，或买 Infrageomatics 的 Shapefile/GeoPackage 商业导出。**不要爬 OIM 瓦片当数据源**；直接用 OSM 原始数据。
- **覆盖**：志愿者测绘，Texas 输电骨干较完整，配电与地下电缆明显不全，城乡差异大。二手统计（PowerHopper，OSM 口径）：Texas 约 55,888 英里已测绘电力线，其中 ≥60 kV 约 53,948 英里、19,302 条走廊；变电站约 6,257 个。PUCT 官方口径 Texas 输电线约 75,000 英里——OSM 已测绘里程低于官方总量，缺口主要在低压与配电侧，这与志愿者测绘规律一致。
- **字段（tag，可选填写，完整度不一）**：
  - 线路：`power=line` / `minor_line` / `cable`、`voltage`（伏特，多电压用分号分隔，如 `345000;138000`）、`operator`、`name` / `ref`、`cables`（相导体数）、`circuits`（回路数）、`wires`。
  - 变电站：`power=substation`（多为面状多边形）、`substation=transmission|distribution|...`、`voltage`（高到低分号分隔）、`operator`、`name` / `ref`。面状几何可算占地面积，作规模的弱代理。
  - 发电厂：`power=plant` / `generator`、燃料与出力 tag（完整度一般，容量以 EIA-860 为准）。
  - **没有**：变压器 MVA、母线负荷、剩余容量、是否带电的可靠标记。OSM 编辑日期不是建设日期。
- **许可**：数据 ODbL——署名 OpenStreetMap contributors；若分发由 OSM 派生的数据库，须同许可分享（share-alike）。OIM 的设计与分析是 CC BY 4.0，与数据许可分开。实务做法：OSM 图层单独存放、单独署名，不与自有商业数据混成一个不可分的数据库；若对外提供派生数据下载，按 ODbL 提供。此为工程口径，不是法律意见。
- **更新**：OSM 连续编辑；Geofabrik Texas 提取每日重建。本次核查时 `texas-latest.osm.pbf` 为 699 MB（含全部 OSM 数据，数小时前更新），shapefile/GeoPackage 包 1.3 GB。只过滤 `power=*` 后体积降两个数量级。

### 1.5 ERCOT 与 PUCT 公开层

- **没有公开的详细电网地图。** ERCOT 规则把详细输电网地图、变电站 one-line 图、详细 GPS 坐标列为 ECEII（ERCOT Critical Energy Infrastructure Information），仅小范围项目图（如 RPG 独立评审报告中的局部图）可公开。PUCT 的 Texas Electricity Supply Chain Map 含约 75,000 英里输电线与含变电站在内的近 14,000 个设施、至少半年更新一次，但官方页明说法律禁止公开其中部分图层；公开层只有 TDEM 区域、ERCOT 服务县、TxDOT 道路、utility 服务区边界。
- **发电并网队列是公开的（月度）**：ERCOT Resource Adequacy 页发布 Monthly Generator Interconnection Status（GIS）报告，含规划中发电项目的公开并网信息；2026 年 3 月起附 Transmission Interconnection Costs 报告（TSP 报告的已送电输电级发电机并网成本）。二手解读：GIS 含项目名、开发商、并网点（POI）文本、县、MW、燃料、研究阶段与里程碑日期。注意 POI 是文本名，不是坐标；定位到地图要靠名称匹配，有误差。
- **大负荷队列只有聚合公开**：ERCOT 月度运营概览与董事会材料公布大负荷并网总量与阶段分布（如按 TSP、投运年汇总），没有逐项目、逐变电站的公开清单，更没有“某站剩余 MW”。
- **其他可用公开件**：ERCOT 服务县、结算点与价格（站内已有）、输电项目/RPG 报告中的局部图与项目清单、PUCT utility 服务区边界（GIS 边界为 unofficial，官方以 PUCT 存档图与 docket 为准）。
- **许可**：ERCOT 公开报告未核到开放数据许可；引用聚合数字并署名、链接原文是稳妥口径，大规模再分发原始文件前应查 ERCOT 使用条款。

## 2. 字段对照：想要的 vs 公开有的

| 选址问题 | 公开数据有吗 | 来源与口径 |
|---|---|---|
| 线路走向与电压等级 | 有，骨干较全 | OSM `voltage`（伏特）；HIFLD 存档 `VOLTAGE`/`VOLT_CLASS`（kV，2024-09-30 冻结） |
| 变电站位置与最高电压 | 有，口径不一 | OSM 面/点 + `voltage`；HIFLD 2022 镜像 `MAX_VOLT`（含 tap 污染） |
| 变电站规模 | 只有弱代理 | `LINES` 接入数、OSM 占地面积、电压等级；无 MVA |
| 变压器容量 / 剩余容量 | **没有** | 属 utility 内部与 CEII/ECEII 范围 |
| 线路热稳定限额、N-1 裕度 | **没有** | 同上；电压推不出限额 |
| operator / 业主 | 部分 | OSM `operator`（可选 tag）；HIFLD 线路 `OWNER`（约 19% 缺失，且是业主非运营商）；HIFLD 变电站无此字段 |
| 发电厂位置与容量 | 有，可靠 | EIA-860（≥1 MW，年度+月度） |
| 发电并网队列 | 有，月度、文本 POI | ERCOT GIS 报告 |
| 大负荷队列逐项/位次 | **没有**（仅聚合） | ERCOT 月度概览/董事会材料 |
| 某地块可接 MW、等待时间、升级费 | **没有** | 必须走 TSP/utility interconnection study |
| utility 服务区归属 | 有，边界近似 | PUCT 公开边界 / EIA-HIFLD 服务区层 |

## 3. 准确性边界

- **推断成分高**：HIFLD 线路六成以上段标记 inferred；电压、业主、状态都有两成左右缺失。OSM 电压常由塔型与绝缘子串推断，operator 靠站外标牌与志愿者填写。
- **时效分层**：OSM 是活数据但无官方背书；HIFLD 线路冻结在 2024-09-30，变电站镜像冻结在 2022 年中；EIA-860 年度滞后；ERCOT GIS 月度。地图上每层必须标数据日期。
- **几何精度**：线路是走廊级描绘，不是测绘成果；地下段常缺失或直连。直线距离（haversine）不等于工程走线长度，更不等于可取得的走廊/地役权。
- **最近 ≠ 可用**：最近变电站可能是升压站、客户自有站、开关站；即使是负荷站，也可能无备用间隔、变压器满载、或队列在前。地图只能给“值得去问的名单”，不能给“能接”的结论。
- **CEII / ECEII 红线**：FERC 定义 CEII 为超出“一般位置”的具体工程、脆弱性与详细设计信息；FERC Form 715（≥100 kV 输电设施的潮流数据与规划图）按 CEII 管理。ERCOT 的 ECEII 清单含详细电网地图、one-line 图、详细坐标。含义有两面：一是这类数据公开渠道拿不到，不要试图拼凑还原；二是只展示公开来源的位置与电压等级，本身不在 CEII 定义内。不要把多源公开数据加工成“脆弱性/关键节点”类产品对外发布。

## 4. 许可汇总

| 来源 | 许可 | 站内使用要点 |
|---|---|---|
| HIFLD 输电线存档 | 联邦 Public Use 元数据；Esri 条目带 MLA 条款 | 署名 HIFLD/ORNL 与存档来源，标 2024-09-30 冻结；批量再分发前复核条目条款 |
| HIFLD 变电站 2022 镜像 | 镜像标 Public Use，官方层已受限 | 建议仅内部校验，不作公开主层 |
| EIA-860 / Atlas | 联邦公开 | 署名 EIA，标年份 |
| OSM | ODbL | 署名 contributors；派生数据库 share-alike；图层单独存放 |
| Open Infrastructure Map | 数据 ODbL；设计/分析 CC BY 4.0 | 不爬瓦片；引用其统计须署名并回链 |
| ERCOT / PUCT 公开报告与边界 | 未核到开放许可 | 聚合引用+署名+回链；原始文件再分发前查条款 |

## 5. Texas 切片到静态站：可行性与大小估计

**管线**（离线脚本，月度或季度重跑）：

1. Geofabrik 下载 `texas-latest.osm.pbf`（699 MB，每日更新）→ `osmium tags-filter` 只留 `power=*` 相关对象 → 转 GeoJSON，`voltage` 伏特转 kV 并拆分多电压。
2. HIFLD 线路存档按 Texas bbox 分页 query 拉 GeoJSON，作校验层（或只补 OSM 缺口段，并标记来源）。
3. EIA-860 筛 Texas 电厂点（≥1 MW），聚合机组容量。
4. PUCT 服务区边界简化后入层。
5. `tippecanoe` 切 PMTiles：电压分级 minzoom（345 kV 自 z5、138 kV 自 z7、69 kV 自 z9，配电层默认关或 z11 起），几何简化，丢弃杆塔点。PMTiles 单文件放静态站，靠 HTTP range 请求读瓦片；或按电压等级拆 GeoJSON 并 gzip。

**大小估计（工程估计，非实测；原型阶段必须实测后修正）**，依据 Texas OSM 约 6,257 个变电站、≥60 kV 线路约 19,302 条走廊的二手计数：

| 图层 | GeoJSON 未压缩估计 | PMTiles / gzip 后估计 |
|---|---|---|
| 变电站（点+简化面） | 2–6 MB | 1–3 MB |
| 输电线 ≥69 kV（简化） | 15–40 MB | 4–12 MB |
| 发电厂点（EIA-860 Texas） | <1 MB | <0.5 MB |
| utility 服务区边界 | 1–5 MB | 0.5–2 MB |
| 合计 | 约 20–50 MB | **约 6–20 MB** |

结论：静态站完全放得下，不需要瓦片服务器。底图另行处理（OSM 官方瓦片有使用政策，大流量应自托管或用 Protomaps 等方案，本次未展开核查）。

## 6. 诚实结论：地图能做到什么、不能承诺什么

**能做到（且应标数据日期与来源）**

- 显示 Texas 输电骨干（69/138/345 kV 分色）、变电站位置与最高电压、发电厂与容量、utility 服务区。
- 给定地块坐标，算到最近变电站/高压线的直线距离、半径内变电站数量与电压构成、所属 utility——形成“初筛名单”。
- 叠加县级发电队列规模（ERCOT GIS 聚合）与在建/规划输电项目线索，提示区域热度。
- 用透明规则做初筛评分（距离、电压、节点连接度），并把规则与权重写在页面上。

**不能承诺（文案红线）**

- 不承诺任何地块/变电站的**可接入容量（MW）**、**排队位次**、**送电时间**、**升级费用**。发电队列总量公开，但逐站剩余容量与大负荷队列位次不在公开数据里。
- 不把电压等级写成容量（“345 kV = 大容量可接”是错误推论）。
- 不把最近距离写成接入路径；不暗示地役权、走廊或间隔可用。
- 不把 2022/2024 冻结层写成“实时/最新电网”；每层标日期，OSM 层标提取日。
- 不发布由公开数据拼出的关键节点/脆弱性分析。

**建议的页面口径（一句话）**：“本图为公开数据初筛工具：显示高压线、变电站与发电设施的位置和电压等级（来源与日期见图层说明）。它不显示剩余容量或并网排队；能否接入、接多少、等多久，须由当地 utility / TSP 通过 interconnection study 确认。”

## 7. 核实状态与来源

官方页（本次打开核实）：

- EIA FAQ（电厂/线路/变电站发布口径）：https://www.eia.gov/tools/faqs/faq.php?id=567&%3Bt=3
- EIA Form EIA-860：https://www.eia.gov/electricity/data/eia860/
- ArcGIS 存档条目（HIFLD 线路，2024-09-30 冻结）：https://www.arcgis.com/home/item.html?id=d4090758322c4d32a4cd002ffaa0aa12
- DHS HIFLD User Forum 字幕（HIFLD Open 2025 年 8 月停用）：https://www.dhs.gov/medialibrary-assets/assets/videos/captions/2026-hifld-user-forum-intro_and_program-recap-captions.vtt
- FERC CEII 定义与 Form 715：https://www.ferc.gov/ceii
- Open Infrastructure Map About / Copyright：https://openinframap.org/about ；https://openinframap.org/copyright
- Geofabrik Texas 提取（699 MB PBF）：https://download.geofabrik.de/north-america/us/texas/index.html
- ERCOT Resource Adequacy（GIS 月报入口）：https://www.ercot.com/gridinfo/resource/index.html
- PUCT Texas Electricity Supply Chain Map（公开层清单）：https://www.puc.texas.gov/industry/maps/supplychain
- ERCOT ECEII 实施材料：https://ercot.com/files/docs/2021/04/16/NPRR902_Implementation_Workshop_04222021.pptx
- OSM tag 定义：https://wiki.openstreetmap.org/wiki/Key:voltage ；https://wiki.openstreetmap.org/wiki/Tag:power%3Dline

二手统计（已标注口径，未独立复测）：

- georutter.org 变电站/线路数据源核查（计数与缺失率）：https://georutter.org/us/electrical-substations/ ；https://georutter.org/us/power-lines/
- PowerHopper Texas Grid Atlas（OSM 口径里程与变电站数）：https://powerhopper.energy/grid

未核实/待原型确认：Texas 切片实际体积（第 5 节为估计）；Esri 存档条目 MLA 对批量再分发的确切限制；ERCOT 公开报告再分发条款；底图瓦片方案与许可。
