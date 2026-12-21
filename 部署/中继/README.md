# JobsRemote · 独立公网中继测试

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、测试边界](#isolation)
- [二、信令与凭据](#keys)
- [三、验收与回退](#verify)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：21（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[配置模板](./turnserver.conf.example)仅用于两个受邀浏览器强制经过同一台中继的测试。已静态核对 [**coturn 参数手册**](https://github.com/coturn/coturn/blob/4.7.0/README.turnserver)、[**官方配置示例**](https://github.com/coturn/coturn/blob/4.7.0/examples/etc/turnserver.conf) 和本项目接口。未启动 coturn，未部署，公网连通、TLS、权限与配额均待实测。

## 一、<span id="isolation">测试边界</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

1. 选专用服务器，网卡直接绑定独占公网 IPv4，域名只解析到该地址。排除 NAT、内网路由、其他业务和 IPv6。信令与中继分别只向获准的测试来源开放，禁止公共代理、匿名分配、CLI 和 Web 管理端口。
2. 防火墙仅允许测试客户端访问中继 TCP 5349。两端的 UDP 分配端口均为 49160–49223，仅允许该机公网 IPv4 在此范围内互通，检查本机路由和主机防火墙。拒绝其他中继对端及端口，包括回环地址、内网、链路本地、云元数据与组播。coturn 的允许项优先于拒绝项，只能填该公网地址，禁止开启 `allow-loopback-peers`。
3. 参数名按 4.7.0 核对。选用已修补的受支持版本，逐项核对随包手册和 `turnserver --help`，遇到未知选项或 TLS 下限低于 1.2 即停止。模板关闭所有监听。仅在仓库外生成服务账号可读的私有副本，替换全部 `{{…}}`，核对证书完整链、域名、私钥、密钥长度及防火墙后，删除**仅一行** `no-tls`。保留 `no-tlsv1_1` 及其他限制。按实际路径用 `turnserver -c <私有配置路径>` 前台验证，禁止直接加载模板。

## 二、<span id="keys">信令与凭据</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

按[信令入口](../Serve.mjs)给独立的 HTTPS 信令进程设置 `JR_ORIGIN`、`JR_KEY`、`JR_CERT`。下表中的占位符不提供有效凭据。两把密钥由独立随机源生成，分别至少 32 个字符，建议各用 32 随机字节的十六进制文本。通过受保护的配置注入，禁止写入源码、链接、命令历史或前端包。

| 环境变量 | 测试设置与作用 |
| --- | --- |
| `JR_TURN_URLS` | `turns:{{RELAY_FQDN}}:5349?transport=tcp`。接口可接收逗号分隔的最多 8 个地址，本测试只填一个 |
| `JR_ICE_POLICY` | `relay`。中继不可用时连接应失败。`auto` 允许直连，会改变地址可见性 |
| `JR_TURN_SECRET` | 与中继的 `static-auth-secret` 逐字节一致，只给两端服务进程 |
| `JR_HOST_KEY` | 创建邀请时由获准的共享者输入，独立于中继密钥，禁止交给观看者 |

两台服务器须校时。[签发逻辑](../Turn.mjs)在允许观看后给共享者签发，在观看者获取 offer 时单独签发。用户名为 Unix 秒加 2100 后拼接冒号和 32 位随机十六进制串，口令为共享密钥对完整用户名计算的 HMAC-SHA1 的 Base64 文本。凭据有效 35 分钟，房间在应答后最多 30 分钟。关闭房间无法立即作废已签发凭据。

## 三、<span id="verify">验收与回退</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

- **拒绝路径**　核对未开放明文、管理端口和其他对端。用隔离测试客户端确认错误建房密钥无法建房，缺失、错误或过期的 TURN 凭据无法新建分配。仅通过本机规则审计核对受限地址，禁止探测内网和元数据服务。
- **跨网路径**　两个授权网络分别验证 TLS 链与主机名。打开 `/app/` 共享练习桌面，核对数字后允许观看。两端在浏览器 WebRTC 统计中从 `transport.selectedCandidatePairId` 找到选中连接，确认本地与远端 `candidateType` 均为 `relay`，收发字节持续增加。验证画面、授权、撤销及停止。隔离中继后重新建房，应无法直连。
- **额度与审计**　每个临时身份最多 4 个分配，总计 16 个，每方向单会话上限 1,000,000 B/s，总带宽预算 16,000,000 B/s。分配数不等于用户数。受控验证超额拒绝和释放恢复，在信令入口另限建房频率。审计只留时间、版本、结果码、分配和流量汇总。原始日志限制访问、短期清理，禁止外发地址、票据、密钥、SDP 和画面。
- **回退**　暂停建房，双方停止共享，关闭测试监听并收回防火墙放行。疑似泄露时终止现有分配并轮换两把密钥。恢复上次验收配置或保持停用。仅恢复本机预览时，取消所有上述环境变量，再按[本机说明](../README.md)启动。禁止把强制中继静默改为直连。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
