# JobsRemote · 屏幕共享与远程协助

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、共享与控制权限](#product-capabilities)
- [二、本机体验](#start)
- [三、模块与核心流程](#flow)
- [四、依赖与运行条件](#dependencies)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：177（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

JobsRemote 让你把指定屏幕分享给一位受邀者。**普通共享只允许观看。**

**支持平台**　可在浏览器体验。MacOS 已加载协作页，iOS、Android 和鸿蒙真机会话待验。Windows、Ubuntu、Debian、Rocky Linux 和 Alibaba Cloud Linux 提供构建入口。

## 一、<span id="product-capabilities">共享与控制权限</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

想让对方帮忙翻页，可在 Mac 上另开[演示助手](./代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md)，选择“预览”中的 PDF，在本机允许对方操作 30 秒。 想把能力接入自己的应用，请看 [JobsRemoteKits](./代码/项目依赖/JobsRemoteKits/README.md)。

- **支持平台**　Web 版已在桌面 [**Chrome**](https://www.google.com/chrome/) 实测标签页共享，在 iPhone 13 的 [**Safari**](https://www.apple.com/safari/) 27.4 通过[同机双端和离线演练共 20 项](./测试/iOS真机/README.md#safari)。
- **移动客户端**　[**iOS**](https://developer.apple.com/ios/) 17+ 已在模拟器启动，[临时签名版](./测试/iOS真机/README.md#device)在 iPhone 13 上两次启动成功。[**Android**](https://developer.android.com/) API 29+ 和 [**HarmonyOS**](https://developer.huawei.com/consumer/cn/) API 12+ 已生成未签名安装包。三端跨设备真机会话待验。
- **桌面客户端**　[**MacOS**](https://www.apple.com/macos/) ARM64 已加载协作页。[**WindowsOS**](https://www.microsoft.com/windows/)、[**Ubuntu**](https://ubuntu.com/)、[**Debian**](https://www.debian.org/)、[**Rocky Linux**](https://rockylinux.org/) 和 [**Alibaba Cloud Linux**](https://www.alibabacloud.com/en/product/alibaba-cloud-linux) 已有[构建入口](./代码/项目代码/README.md#desktop)。VMware 中已确认 Windows 11 Pro（ARM）运行，五个系统的 Qt 客户端[均待实测](./测试/README.md#clients)。

- **只分享你选的画面。** 浏览器选择标签页、窗口或屏幕。确认数字后开始传输，不要求摄像头或麦克风。
- **邀请只能用一次。** 对方打开链接并请求观看，双方通过通话或当面核对数字。遇到陌生请求可以直接停止。
- **练习时随时收回。** 允许后对方可在练习画布上移动光标，30 秒后恢复只看。停止共享会关闭连接并清屏。

[接入示例](./代码/接入示例/README.md) · [产品构建与发布](./.github/Distribution/README.md) · [产品官网](./官网/README.md) · [开发者官网](./代码/项目依赖/JobsRemoteKits/官网/README.md) · [功能边界与排期](./TODO/TODO.md) · [验证结果](./测试/README.md)

## 二、<span id="start">本机体验</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

**首次从源码检出**　按[工具链说明](./代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/README.md#build)准备 Rust 1.95.0、LLVM 和 Node.js，以下命令从本项目根目录执行。首次安装目标标准库需要网络，已安装时可跳过第一行。

```sh
rustup target add wasm32-unknown-unknown
node 代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/Build.mjs wasm32-unknown-unknown
node 代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/BuildEmbedded.mjs
```

生成的 `代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/Dist/remote.wasm` 只保留在本机。离线练习可直接打开[单文件示例](./代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/Embedded/index.html)。下载成品 ZIP 已含所需模块，解压后可跳过编译。

在本目录运行 `node 部署/Serve.mjs`，复制终端给出的地址。服务默认只允许本机连接，使用两个浏览器窗口即可。跨设备要另配[受信任的 HTTPS 入口](./部署/README.md#https)。

| 路径 | 用法 |
| --- | --- |
| `/app/` | 打开「共享练习桌面」，复制链接到另一窗口，点「请求观看」。核对数字后点「允许观看」。尝试「申请控制」和「收回控制」 |
| `/demo/` | 只有一个窗口时直接打开双端演练。左边共享，右边观看，手机宽度下依次排列 |
| `/`、`/kits/` | 分别查看面向最终用户与开发者的三维演示和能力范围 |

**三个移动应用与六个桌面应用复用浏览器协作页。** [十端构建与验证矩阵](./代码/项目代码/README.md)说明对应源码和需要签名、运行时或实机复测的部分。MacOS 可选装本地演示助手。 [部署说明](./部署/README.md)列出监听地址和退出方式。原生接入包、各系统的应用安装及验收分开记录。

```mermaid
flowchart TD
    Start["从产品根运行 Node 预览"] --> Listen{"地址和端口可用？"}
    Listen -->|否| Retry["确认本机地址或另选空闲端口"]
    Listen -->|是| Mode{"体验哪种场景？"}
    Mode -->|在一个窗口练习| Demo["打开 /demo/"]
    Mode -->|两端协作| App["打开 /app/ 并发送一次性邀请"]
    App --> Check{"确认观看者？"}
    Check -->|否| Stop["停止共享并清屏"]
    Check -->|是| View["显示共享画面"]
    Demo --> View
    View --> Stop
```

**MacOS 演示协助**　按[启动与权限说明](./代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md)完成准备。切换文档前先停止共享。

```mermaid
flowchart TD
    Build["构建 JobsPresenter 并用 --mac 启动"] --> Select["浮窗打开浏览器并选择预览中的 PDF"]
    Select --> Verify{"权限与窗口能否核对？"}
    Verify -->|否| Exit["停止，可重新发起普通只看共享"]
    Verify -->|是| Invite["邀请、核对数字、允许观看"]
    Invite --> Request{"在本机允许翻页？"}
    Request -->|否| View["只看"]
    Request -->|是| Navigate["限定当前 PDF，操作 30 秒"]
    Navigate -->|失焦、到期或收回| View
    Navigate -->|停止或失联| Exit
```

<details>
<summary>iOS 应用构建</summary>

[平台入口](./代码/项目代码/iOS/) · [构建条件和操作](./代码/项目代码/README.md#mobile)

```mermaid
flowchart TD
    A["iOS"] --> B{"Xcode 与 iOS 17 以上模拟器已就绪？"}
    B -->|否| C["检查模拟器与工程引用"]
    B -->|是| D["选择 JobsRemote scheme 编译启动"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>Android 应用构建</summary>

[平台入口](./代码/项目代码/Android/) · [构建条件和操作](./代码/项目代码/README.md#mobile)

```mermaid
flowchart TD
    A["Android"] --> B{"SDK 36 与 JDK 17 以上已就绪？"}
    B -->|否| C["核对 SDK 和构建工具"]
    B -->|是| D["构建 APK 并使用本地签名安装"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>HarmonyOS 应用构建</summary>

[平台入口](./代码/项目代码/HarmonyOS/) · [构建条件和操作](./代码/项目代码/README.md#mobile)

```mermaid
flowchart TD
    A["HarmonyOS"] --> B{"DevEco Studio 与 HarmonyOS SDK已就绪？"}
    B -->|否| C["检查 SDK 和签名配置"]
    B -->|是| D["构建 HAP 并使用本地签名安装"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>WindowsOS 应用构建</summary>

[平台入口](./代码/项目代码/WindowsOS/) · [构建条件和操作](./代码/项目代码/README.md#desktop)

```mermaid
flowchart TD
    A["WindowsOS"] --> B{"MSVC 与 Qt WebEngine已就绪？"}
    B -->|否| C["检查编译器、运行库和图形会话"]
    B -->|是| D["CMake 构建并运行 JobsRemote"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>MacOS 应用构建</summary>

[平台入口](./代码/项目代码/MacOS/) · [构建条件和操作](./代码/项目代码/README.md#desktop)

```mermaid
flowchart TD
    A["MacOS"] --> B{"Xcode 与 Qt WebEngine已就绪？"}
    B -->|否| C["检查编译器、运行库和图形会话"]
    B -->|是| D["CMake 构建并运行 JobsRemote"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>AlibabaCloudLinux 应用构建</summary>

[平台入口](./代码/项目代码/AlibabaCloudLinux/) · [构建条件和操作](./代码/项目代码/README.md#desktop)

```mermaid
flowchart TD
    A["AlibabaCloudLinux"] --> B{"Qt WebEngine 与图形桌面已就绪？"}
    B -->|否| C["检查编译器、运行库和图形会话"]
    B -->|是| D["CMake 构建并运行 JobsRemote"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>Debian 应用构建</summary>

[平台入口](./代码/项目代码/Debian/) · [构建条件和操作](./代码/项目代码/README.md#desktop)

```mermaid
flowchart TD
    A["Debian"] --> B{"Qt WebEngine 与图形桌面已就绪？"}
    B -->|否| C["检查编译器、运行库和图形会话"]
    B -->|是| D["CMake 构建并运行 JobsRemote"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>RockyLinux 应用构建</summary>

[平台入口](./代码/项目代码/RockyLinux/) · [构建条件和操作](./代码/项目代码/README.md#desktop)

```mermaid
flowchart TD
    A["RockyLinux"] --> B{"Qt WebEngine 与图形桌面已就绪？"}
    B -->|否| C["检查编译器、运行库和图形会话"]
    B -->|是| D["CMake 构建并运行 JobsRemote"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

<details>
<summary>Ubuntu 应用构建</summary>

[平台入口](./代码/项目代码/Ubuntu/) · [构建条件和操作](./代码/项目代码/README.md#desktop)

```mermaid
flowchart TD
    A["Ubuntu"] --> B{"Qt WebEngine 与图形桌面已就绪？"}
    B -->|否| C["检查编译器、运行库和图形会话"]
    B -->|是| D["CMake 构建并运行 JobsRemote"]
    D --> E{"服务地址与邀请有效？"}
    E -->|否| F["核对服务或重新邀请"]
    E -->|是| G["进入协作页并核对数字"]
```

</details>

## 三、<span id="flow">模块与核心流程</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

**前端**　[产品页面](./代码/项目代码/Web/App.mjs)负责发起和应答。演练和产品共用[浏览器组件](./代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/Web/README.md)。页面不保存画面、会话许可或历史输入。

```mermaid
flowchart TB
    Mobile["iOS、Android、鸿蒙"] --> App
    Desktop["六个桌面构建目标"] --> App
    App["浏览器协作页与本机确认"] --> Kit["JobsRemoteKits"]
    Demo["开发者双端演练"] --> Kit
    Kit --> View["WebRTC 视频轨道"]
    Kit --> Policy["Rust 授权与回收"]
    Policy --> Point["C++ 坐标映射"]
    Point --> Desk["练习画布移动光标"]
    Policy --> Mac["Mac 助手单独批准 PDF 翻页与滚动"]
    Kit --> RAM["当前页内存，离开即释放"]
```

**本地服务**　[预览入口](./部署/Serve.mjs)托管页面、匹配一次性邀请并交换连接信息。当前无账号库、业务数据库、消息队列及文件存储。默认直连。可配置 [TURN 中继](./部署/中继/README.md)参与建连，直连不可达时转发原视频和数据通道。已连接后断网会结束会话。

```mermaid
flowchart LR
    A["共享端"] <-->|邀请与应答| Signal["信令接口"]
    Signal <-->|申请与协商| B["观看端"]
    Signal --> Temp["限时内存会话"]
    A -->|直连视频| B
    A <--> Relay["可选 TURN 中继"]
    Relay <--> B
    B -->|授权请求及操作| A
```

## 四、<span id="dependencies">依赖与运行条件</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 环节 | 已核验组合 | 声明与用途 |
| --- | --- | --- |
| 桌面应用 | Qt 6.12.1、CMake 3.21 以上、C++17 | [共享窗口与运行时](./代码/项目代码/README.md#desktop)。其他系统待实测 |
| 移动应用 | iOS 17 以上、Android API 29 以上、HarmonyOS API 12 以上 | [各平台构建](./代码/项目代码/README.md#mobile)。Android 与鸿蒙为未签名包 |
| 本地预览 | [**Node.js**](https://nodejs.org/) 26.15.0 | [服务](./部署/Serve.mjs)只用内置模块。浏览器需能加载 WebAssembly、WebRTC，实际选屏另需录屏能力和用户同意 |
| 组件核心 | [**Rust**](https://www.rust-lang.org/) 1.95.0、[**LLVM**](https://llvm.org/) 23.1.7、C++17 | [构建与回归](./代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/README.md#build)。重建时按架构准备标准库 |
| 官网与验收 | [**Three.js**](https://threejs.org/) 0.180.0、esbuild 0.25.12、Playwright Core 1.56.1 | [锁文件](./代码/项目依赖/JobsRemoteKits/官网/package-lock.json) · [许可](./代码/项目依赖/JobsRemoteKits/官网/THREE.txt)。已有本地网页包，预览无需安装依赖 |

[MacOS 助手](./代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md)用 Swift 6.4.4 编译。[本机中继测试](./测试/中继/README.md)使用 Go 和 Pion TURN。以上是已用工具组合。最低系统和正式发布支持范围见[平台清单](./TODO/TODO.md#platforms)。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
