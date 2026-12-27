# Biteel 架构说明

## 设计目标
可扩建：新功能 = 新模块卡片 + 新 js 文件 + （需要时）新 api 文件，不动现有模块。
零构建：无打包器，改完即部署，十年后还能打开。代价是无组件复用，靠约定补。

## 分层
1. 数据层：`api/*`（服务端拉 ERCOT 公开报告，解决跨域与 zip 解析）、`public/data/*.json`（离线整理的公开聚合）。
2. 模块层：`public/js/*.js`，每模块一个 IIFE/监听，自带渲染到自己的卡片容器；模块间只通过全局 `state`（模拟器参数）与 DOM id 约定通信。
3. 页面层：`public/index.html` 只放卡片骨架与文案，样式全在 `css/biteel.css`。

## 模块清单
| 模块 | 文件 | 数据 |
|---|---|---|
| 峰值概率预测+执行闭环+场景 | js/forecast-ops.js | /api/forecast |
| 电价与降载时段 | js/prices.js | /api/prices（LZ_NORTH 主） |
| DAM 限电日程复盘 | js/schedule.js | data/dam-summary.json（月度聚合） |
| 决策模拟 | js/simulator.js | 本地参数 state |
| 天气峰值模型+每日行动 | js/peak-weather.js | Open-Meteo |
| 多角色视角 | js/roles.js | 本地 |

## 扩建路线（docs/ROADMAP.md）
合同评估、收益测算/尽调包、运维台账后端（多人确认）、需求响应评估、推送渠道（邮件/短信）、多电网。
后端出现时：api/ 下加文件，台账从 localStorage 迁到数据库，状态机不变。

## 约定
- 手机无横向滚动（390px 验收，含内层容器）；浅底；一行结论在上。
- 数字带口径；估计/待核标注；概率不冒充保证。
- 私有数据不进仓库：.gitignore 挡 private/ 与原始邮件整理件。

## Regions (2026-12-27)

Region is configuration, not hard-coded copy. `public/js/regions.js` is the
registry: each region has grid, area, status (`live`/`planned`), settlement
point, and peak mechanism. The header shows the current selection on every
page; planned regions (SPP, Duke/NC, PJM, MISO, CAISO) are listed disabled
with "planned · no data yet" — never presented as available. Data endpoints
are region-scoped (`/api/forecast?region=ercot`, `/api/prices?region=ercot`);
an unconnected region returns HTTP 501 `region not connected yet`.
Adding a region = one registry entry flipped to `live` + its data source
behind those endpoints + its peak-mechanism parameters. Page code reads
`BT_REGION` / `btApi()` and must not hard-code a grid or state name.
