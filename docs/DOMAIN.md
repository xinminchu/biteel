# biteel.com 域名配置（Sam 操作）

注册商（whois.com）DNS 后台，先删默认停放记录，再加两条：

| 类型 | 主机 | 值 |
|---|---|---|
| A | @ | 76.76.21.21 |
| CNAME | www | cname.vercel-dns.com |

Vercel 项目 biteel 已绑定 biteel.com 与 www.biteel.com（根路径直达工具），DNS 生效后 HTTPS 自动签发。
填完后验收：https://biteel.com 与 https://www.biteel.com 均 200、电价/预测接口出数。
