# 数据源

## 公开（站内实时）
- ERCOT DAM 结算点价 NP4-190-CD：前一日约 12:30 CT 公布明日 24 小时价。接口 /api/prices。
- ERCOT 实时结算点价 NP6-905-CD：15 分钟。
- ERCOT 七日负荷预测 NP3-560-CD + 实际负荷 NP6-345-CD：接口 /api/forecast，含回测校准常数（样本小，标注估计）。
- Open-Meteo 天气：峰值天气模型交叉核对。

## 离线整理（聚合公开）
- DAM Curtailment Schedule 历史邮件（Sam 授权整理）：逐日日前价（LZ_NORTH）+ 逐时限电标记 + SLA 指标。
  原始整理件存私有目录，不进仓库；公开层 `public/data/dam-summary.json` 只含月度聚合：
  限电天数/小时、节省/MW、实测限电阈值 $140/MWh。
  整理脚本：scripts/parse_dam_emails.py（输入为邮件导出 JSON，输出 daily/hourly CSV+JSON）。

## 不碰
私密合同条款、付费数据终端、他人场地数据。场地真数（结算点、费率、分成）拿到后只进私有配置，不进公开仓库。
