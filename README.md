# Biteel

大负荷的电力决策层：不卖电、不管机器、不抽分成，只回答今天这度电挖还是停、躲还是扛、各方各算多少钱。

- 线上：https://biteel.com （DNS 配置中）；预览见 Vercel 项目 biteel
- 工具：峰值概率预测、电价与降载时段、DAM 限电日程复盘、躲峰决策模拟、执行确认闭环、每日行动、多角色视角

## 架构

零构建静态站 + Vercel Serverless API。数据层与页面分离，模块按功能拆分，扩建时加模块不改骨架。详见 `docs/ARCHITECTURE.md`。

```
public/          页面与静态资源（Vercel 输出目录）
  *.html         多页站：首页/峰值预测/电价/决策模拟/限电日程/执行闭环/多角色/方法/关于
  css/biteel.css 全站样式（浅底、手机无横滚）
  js/            shell（共享导航）/ core（共享参数与账目）/ home / forecast-ops / prices / schedule / simulator / peak-weather / roles
  data/          公开聚合数据（JSON，页面 fetch）
api/             Serverless 接口：prices（ERCOT 电价）、forecast（负荷预测）
docs/            架构、数据源、路线图、域名配置
scripts/         数据整理脚本（原始数据不进仓库）
tests/           冒烟测试
```

## 数据原则

- 公开数据优先：ERCOT 公开报告（无钥匙）、Open-Meteo 天气。
- 私有数据（合同、逐日限电安排、邮件原文）不进仓库、不上公开站；公开层只放聚合与方法论。
- 估计值标注口径；概率标注校准状态。

## 本地运行

任意静态服务器指向 `public/` 即可看页面；`/api/*` 需 Vercel 环境（`vercel dev`）或线上预览。
