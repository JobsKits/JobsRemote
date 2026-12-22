# JobsRemote · 回归、压测与交付记录

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、复验顺序](#tests)
- [二、宿主与原生包](#hosts)
- [三、十端入口与应用验证](#clients)
- [四、后续实测](#limits)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：42（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

2026-12-20 至 22 日验证。**已验 MacOS 指定 PDF、Chrome 直连和回环中继、iPhone 13 Safari 同机双端。** 通用桌面、移动应用跨设备会话、真实异地中继、运行中断线恢复和长时负载仍未验收。

## 一、<span id="tests">复验顺序</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在 JobsRemote 根执行。核心原生测试需本地编译器和对应目标静态库。浏览器用[前端锁文件](../代码/项目依赖/JobsRemoteKits/官网/package-lock.json)准备工具，默认从本机 MacOS Chrome 启动。可用 CHROME 指定应用可执行文件。复验启动独立实例，只选择测试生成的标签页。

```sh
node 代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/Verify.mjs
node 测试/信令/Verify.mjs
node 测试/信令/Turn.mjs
node 测试/信令/Presenter.mjs
node 测试/宿主/Verify.mjs
(cd 代码/项目依赖/JobsRemoteKits/官网 && npm ci --ignore-scripts)
node 测试/浏览器/Verify.mjs
node 测试/浏览器/Presenter.mjs
JOBS_REMOTE_SITE="$PWD/官网" node 代码/项目依赖/JobsRemoteKits/官网/verify.mjs
```

- **核心压力。** [分线程与目标记录](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/README.md#results)中每组 100,000 次生命周期、2,000,000 条有效输入、100,000 条撤销后无效输入。已验证相同序号竞争、槽位上限和状态回收。时间不等于媒体延迟。
- **媒体转发**　先按[回环工具](./中继/README.md)准备 Go，再执行 `node 测试/浏览器/Relay.mjs`。Chrome 强制中继、自动直连、自动模式移除直连候选、强制中继错误凭据四项通过。检查双方选中路径、视频解码、控制消息到达、收回与停止。候选过滤仅模拟不可直达，公网实测按[验收单](../部署/中继/README.md#verify)执行。
- **并发短测**　执行 `JR_RELAY_LOAD=1 node 测试/浏览器/Relay.mjs`。同一回环中继和信令服务同时承载 4 对 Chrome 端点，练习画布每 350 毫秒重绘一次。全部接通后共同观察 30 秒，每 5 秒检查路径和播放可见性。四端视频帧总计数增量为 85、86、86、86，之后分别验证控制、收回与结束。计数包含可能丢弃的帧，不能推断真实桌面帧率或公网容量。
- **MacOS**　[复验命令](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md#test)覆盖许可、过期、错误房间和重放。合成窗口验证触屏按钮、键盘和滚轮。系统“预览”打开生成的 PDF，逐项验证两个方向的翻页与滚动。另用真实 Chrome 窗口共享、本机助手和独立观看者，分别走直连与强制中继，验证授权、文档实际滚动、收回和停止。
- **iOS**　[iPhone 13 Safari](./iOS真机/SafariResult.json) 实测同机双端 WebRTC 12 项、离线 WebAssembly 8 项。含解码画面变化、同轨撤权、清屏和真实 30 秒到期。[原生宿主](./iOS真机/README.md)模拟器深浅色各通过 24 项。[真机探针](./iOS真机/DeviceResult.json)两轮各通过 13 项原生会话、3 项坐标和 8 项 WKWebView 离线检查。
- **桌面兼容性**　[目标系统回归](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/Desktop/README.md#host-check)在 MacOS 通过。Win64 和 System V 调用约定各 257 轮为翻译环境验证，未在 Windows 或四个 Linux 目标系统上运行。
- **信令。** 拒绝非同源、过大请求、重复领取、过期票据和角色错误，验证 64 份房间状态的上限与回收。这是本地边界测试，不代表同时支持 64 路视频。
- **浏览器。** 双端演练连续三轮，首轮模拟数据通道第一次发送失败后重试。另将组件单独复制至临时目录，在没有产品工程和账号的情况下启动、授权、撤销、停止并进入离线页。独立上下文验证核对、邀请重放、首帧、收回后视频轨道不变、停止清屏。另用测试标签页走真实选屏与只看链路，未访问个人桌面。Chrome 输出禁用摄像头的策略提示，视频仅来自指定标签页。
- **两站。** 320 至 1440 像素、触控模拟、键盘、旋转、视图回退和导航。实测数据位于[报告](../代码/项目依赖/JobsRemoteKits/官网/Results.json)。

## 二、<span id="hosts">宿主与原生包</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[宿主检查](./宿主/Verify.mjs)按相对位置找 JobsBaseConfig 与独立 OC 新项目，亦可依次传入两个路径。按父仓 .gitmodules 核对 12 个子仓，再核对 OC 新项目。13 份离线 HTML 均与组件交付文件逐字节一致，RN 比对 JSON 解码后的内容。

| 目标 | 实际完成 | 限制 |
| --- | --- | --- |
| Swift、SwiftUI、OC 老工程和 OC 新工程 | 四个 Debug 目标编译，iOS 27.3 模拟器经调试路由点击拒绝、允许、撤销、停止。SwiftUI 另验暗色和等待 30 秒自然到期 | 未验首页逐项手点和真机 |
| Android Java 与 Kotlin | APK 构建，API 36 模拟器从目录进页面执行授权流程 | 无真机 |
| 鸿蒙 ArkTS、仓颉 | ArkTS 未签名 HAP 构建，仓颉目录和资源核对 | 签名证书过期。仓颉缺少 SDK 和构建插件，未编译 HAP |
| JavaScript、Vue 3、uni-app | 各自隔离副本按锁安装，9、8、5 项测试通过。生产构建和 Chrome 窄屏路由实测。uni-app 类型检查通过 | uni-app 仅验 H5。H5 预览中原宿主的 favicon.ico 返回 404，练习页面和核心均正常 |
| Flutter、React Native | Flutter 47 项测试、Web JS 构建和浏览器验证。RN 4 项路由测试、类型检查、iOS 和 Android Metro 打包 | Flutter 旧音频依赖导致整包 Wasm 预检警告。RN 原生界面未验 |
| 原生组件 | [Apple](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/Apple/README.md) 三项单测、设备编译与独立真机探针，[Android](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/Android/README.md) JNI 在模拟器验证，[鸿蒙](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/HarmonyOS/README.md)编出动态库，[桌面](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/Desktop/README.md)在 MacOS 运行 | 原生包和宿主的离线组件是两条独立证据。WindowsOS、四款 Linux 发行版设备均未实际执行 |

## 三、<span id="clients">十端入口与应用验证</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

2026-12-21 至 22 日，按[各端构建条件](../代码/项目代码/README.md)准备。在 JobsRemote 根运行 `node 测试/客户端/Check.mjs` 检查入口，追加 `ios`、`android` 可编译对应的服务地址测试。桌面另用 CTest。三个测试各含 17 项规则，覆盖允许的服务与一次性邀请、无效路径、跨域、用户信息、查询串和协议降级。

- **Web**　独立打包、解压核对 26 个文件，双官网、真实标签页、双端练习、授权与收回、回环 TURN、4 对 30 秒均通过。13 个独立宿主演练内容一致。
- **MacOS**　在 ARM64 运行 [Qt 窗口](../代码/项目代码/DesktopCommon/main.cpp)。从根执行 `node 测试/客户端/Desktop.mjs 发布包/MacOS/JobsRemote.app/Contents/MacOS/JobsRemote`。已验证真实协作页加载、WebRTC 与 WebAssembly 接口存在、退出清理。未验桌面窗口的实际选屏。
- **WindowsOS 与 Linux**　12 月 22 日，VMware Fusion 运行 Windows 11 Pro（ARM，Build 26300.9974）。已核对来宾系统信息和 Edge 窗口，未取得 Windows 浏览器演练结果。[WindowsOS 目标](../代码/项目代码/WindowsOS/CMakeLists.txt)和四款 Linux 发行版均待在对应系统编译、启动 Qt 客户端并验证协作页。
- **iOS**　Xcode 以 `CODE_SIGNING_ALLOWED=NO` 编译后，在隔离的 iPhone 17 模拟器（iOS 27.3）完成安装、打开、明暗切换和退出。12 月 22 日，Xcode 27.3 编译通过 iOS ARM64 真机目标，17 项地址规则通过。原始应用标识缺匹配的描述文件。[临时签名版](./iOS真机/README.md#device)在 iPhone 13 上安装、两次启动，均在第 2 秒和第 8 秒确认进程存活，测试后已卸载。未新增登记或证书。应用内跨设备会话待验。
- **iPhone 浏览器**　[真机复验](./iOS真机/README.md#safari)在 iPhone 13（iOS 27.4）通过 WebRTC 同机双端 12 项、离线 WebAssembly 8 项。另将产品首页引用的本地资源转为数据网址，用同一真机的 Safari 27.4 核对五组各四项、65/100 总分、客户端明细展开与收起。320 CSS 像素视口无横向溢出。网页检查不计入原生应用验收。
- **Android 与鸿蒙**　API 36 生成未签名 APK，核对启动 Activity 与网络权限。Huawei SDK 26.0.0.105 生成未签名 HAP。两包完整性通过，未安装、未验设备网页内核。

## 四、<span id="limits">后续实测</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在真实设备补充角色组合、拒绝系统权限、切换显示器、锁屏、失焦、设备离开和恢复。按区域采集首帧、文字清晰度、输入延迟分位数、丢帧、CPU、内存、发热、耗电、码率和中继流量。保留匿名结果，禁止将画面、键入内容、会话票据写入报告。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
