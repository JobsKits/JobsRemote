# JobsRemote · 本机 TURN 回归

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、直接复验](#run)
- [二、在测试中启动和结束](#api)
- [三、实测边界](#checked)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：38（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[独立自测](./Verify.mjs)让两个浏览器连接强制使用同一台本机中继，交换数据并检查最终选中的 [**ICE** 候选对](https://www.w3.org/TR/webrtc-stats/#dom-rtcicecandidatepairstats)。[产品回归](../README.md)另行覆盖发证、直连失败、重试与业务状态。这里没有公网入口、跨网性能结论或生产服务配置。

## 一、<span id="run">直接复验</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在当前目录运行。需要 [**Go**](https://go.dev/) 1.25 或以上、[**Node.js**](https://nodejs.org/) 和 [**Chrome**](https://www.google.com/chrome/)。浏览器驱动从[网站依赖](../../代码/项目依赖/JobsRemoteKits/官网/package.json)加载。若使用已准备好的外部依赖目录，通过 `JOBS_WEB_DEPS` 指向包含 `node_modules/playwright-core` 的目录。`CHROME` 可指定浏览器可执行文件。首次构建需要获取[锁定的模块](./go.mod)，也可以通过当前进程的标准 Go 配置使用已验证的离线模块源。

```sh
go test -mod=readonly -v .
go vet -mod=readonly .
go mod verify
node Verify.mjs
```

- [启动器](./Turn.mjs)默认使用临时目录构建，不在本目录落地程序。工具不在搜索路径时，设置 `GO` 为 Go 可执行文件。临时模块和构建缓存随本次进程一起清理。
- 重复测试可先执行下列命令，在同一临时目录中复用自己构建的程序。`JOBS_TURN_BIN` 只接受可信可执行文件的绝对路径，未设置时走默认构建。该模式的外部构建目录由调用方管理。
- 仅运行已有测试程序时无需外部 TURN、STUN 或信令服务。不需要改动代理、防火墙、浏览器权限或系统路由。

```sh
scratch="$(mktemp -d)"
GOPATH="$scratch/go" GOMODCACHE="$scratch/modules" GOCACHE="$scratch/cache" \
  CGO_ENABLED=0 go build -mod=readonly -modcacherw -buildvcs=false -trimpath -o "$scratch/turn-local" .
JOBS_TURN_BIN="$scratch/turn-local" node Verify.mjs
```

## 二、<span id="api">在测试中启动和结束</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

```js
import { startTurn } from './Turn.mjs'

const turn = await startTurn()
try {
    // 测试服务用 turn.secret 签发临时凭据。浏览器只接收临时 ICE 配置。
    await runIntegrationTest({ urls: turn.urls, realm: turn.realm, secret: turn.secret })
} finally {
    await turn.stop()
}
```

- 上述 `runIntegrationTest` 由调用方提供。服务每次生成独立的 32 字节随机值，以 64 个十六进制字符作为共享密钥。仅通过进程私有管道传入子进程，不写命令行、配置、日志或浏览器。默认对象展开和 JSON 序列化均省略密钥。
- 临时用户名由 Unix 秒级截止时间、冒号和非空身份标识组成。按 [TURN REST 约定](https://datatracker.ietf.org/doc/html/draft-uberti-behave-turn-rest-00)使用共享密钥字符串的 UTF-8 字节对用户名计算 HMAC-SHA1，再以标准 Base64 编码。自测给双方分别签发 90 秒凭据。到期拒绝新的鉴权，业务撤销仍须及时停止轨道、输入和连接。
- [中继程序](./main.go)使用 [Pion TURN v5.1.4](https://pkg.go.dev/github.com/pion/turn/v5@v5.1.4)。监听和分配均为 `127.0.0.1` 随机 UDP 端口。只接收本机客户端，转发两端必须是同一进程当前仍在用的分配端口。其他本机服务、外部地址、TCP 和 IPv6 均不在允许范围。
- `stop()` 可重复调用。父进程关闭管道后，子进程关闭服务和套接字。若超时则只终止本次启动的子进程，随后删除临时目录。关闭浏览器后仍须在 `finally` 中结束中继。

## 三、<span id="checked">实测边界</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

2026-12-20 使用 Go 1.27.4、Node.js 26.15.0、Playwright Core 1.56.1 和 Chrome 159.0.8154.113，在 MacOS 本机核验。

| 检查 | 证据 |
| --- | --- |
| 干净构建 | 从空的模块缓存、编译缓存和 GOPATH 开始，以校验过的本地归档作为源。只读构建、单元测试、静态检查和模块校验通过。新旧程序逐字节一致 |
| [授权与范围测试](./main_test.go) | 新凭据可用，错域、非本机来源、空身份、到期和过期被拒。已关闭的分配及其他本机端口不可用 |
| 浏览器强制中继 | 两个 `RTCPeerConnection` 设置 `iceTransportPolicy: 'relay'`。数据通道完成请求与回声，双方 `selectedCandidatePairId` 指向已提名且成功的连接。本地端与远端均为 `relay`，收发字节均大于零 |
| 清理 | 抵达结束状态后重新绑定原监听端口成功。双实例端口与密钥独立，重复停止和启动失败均可清理。自动构建模式的临时目录已回收 |

本机实测仅覆盖软件逻辑和环回网络。公网可达性、真实 NAT、防火墙、TCP／TLS 中继、跨区域带宽及持续负载仍需独立验证。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
