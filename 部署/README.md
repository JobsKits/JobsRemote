# JobsRemote · 本机预览与退出

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、本机启动与端口选择](#%E6%9C%AC%E6%9C%BA%E5%90%AF%E5%8A%A8%E4%B8%8E%E7%AB%AF%E5%8F%A3%E9%80%89%E6%8B%A9)
- [二、跨设备验证条件](#https)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：20（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

本页说明如何在本机运行 JobsRemote 浏览器端，以及跨设备验证需要满足的条件。

## 一、<span id="本机启动与端口选择">本机启动与端口选择</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

首次检出源码请先[构建浏览器模块](../README.md#start)。在项目根执行 `node 部署/Serve.mjs`，默认仅监听本机回环地址，端口 4280。打开终端打印的 `/app/`。另一窗口打开邀请，分别点「请求观看」和「允许观看」。使用独立组件时也可以仅运行 `node 代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/Preview.mjs`，默认本机端口 4281。

```mermaid
flowchart LR
    Start["选择启动入口"] --> Product["产品与两站 4280"]
    Start --> Kit["单独演练 4281"]
    Product --> Port{"端口空闲？"}
    Kit --> Port
    Port -->|否| Select["更换 PORT 后重试"]
    Port -->|是| Visit["本机浏览器访问"]
    Visit --> Exit["停止共享并在终端按 Ctrl+C"]
```

端口被占用时不结束已有程序。使用 `PORT=4282 node 部署/Serve.mjs` 更换本机端口。预览不安装系统服务。退出时先停共享，再用 Ctrl+C 关闭前台服务，临时房间随进程释放。浏览器离开会主动结束共享。无业务数据库需要迁移或清空。

## 二、<span id="https">跨设备验证条件</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[服务入口](./Serve.mjs)可读取 `JR_ORIGIN`、`JR_KEY`、`JR_CERT`。仅在受控测试网显式传入完整 HTTPS 来源（含端口）、私钥与证书路径。主机名须能绑定到本机，客户端需信任该证书。不要在项目中存放密钥。默认回环地址只能给同一台电脑上的浏览器使用。

[MacOS 演示助手](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md)在额外传入 `--mac` 时启动。普通浏览器入口仍然只允许操控练习画布。

**中继选路**　无配置时沿用直连。按 [coturn 隔离部署说明](./中继/README.md)配置密钥、地址和 HTTPS。使用 `JR_ICE_POLICY=auto` 时，连接建立阶段同时收集直连和中继候选。使用 `relay` 时只允许中继。请在页面核对选中的媒体路径。未确认或统计不可用时显示「待确认」。已连接后发生中断会停控和结束共享，须重新邀请。

**验证边界**　[回环 TURN](../测试/中继/README.md)仅供自动化测试，不对外提供服务。公网尚未部署。当前不含账号登录、生产限流或自动证书管理。邀请可被持有链接的人先行领取，务必通过已有可信渠道核对数字，核对失败直接停止。数字用于比对当前请求，不能证明对方真实身份。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
