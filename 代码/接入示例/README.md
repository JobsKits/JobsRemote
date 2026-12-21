# JobsRemote · 接入示例

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、先试本机服务](#host)
- [二、十端调用](#platforms)
- [三、验证范围](#checks)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

应用准备打开协作页前，可先访问[服务配置](../../部署/Serve.mjs)的 `GET /options`。返回的 `requiresKey` 只说明发起共享时是否需要访问密钥。示例只读取这个布尔值，不创建房间、不发起共享，也不记录邀请。只使用可信的服务源地址，不要把邀请链接、密钥或其他凭据写入参数。

## 一、<span id="host">先试本机服务</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

先按[本机体验](../../README.md#start)准备环境。以下命令从当前示例目录执行。[验证程序](./Web/Verify.mjs)使用本机随机端口，调用实际服务，分别检查共享端需要密钥、无需密钥时的响应与协作页。退出后服务关闭。

```sh
node Web/Verify.mjs
```

联调已有服务时，先运行 `node ../../部署/Serve.mjs`，再从第二个终端进入本目录。可使用以下命令读取本机配置。

```sh
node --input-type=module -e 'import {remoteService} from "./Web/Service.mjs"; console.log(await remoteService("http://127.0.0.1:4280"))'
```

## 二、<span id="platforms">十端调用</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

| 平台 | 源码 | 调用与依赖 |
| --- | --- | --- |
| Web | [浏览器模块](./Web/Service.mjs) | 在同源页面导入，执行 `await remoteService()`。由用户决定是否打开结果中的 `entry` |
| iOS | [Swift](./iOS/ServiceProbe.swift) | 和[产品地址解析器](../项目代码/iOS/ServiceAddress.swift)一起加入相同目标，调用 `try await ServiceProbe.fetch(origin: origin)` |
| Android | [Java](./Android/ServiceProbe.java) | 和[产品地址解析器](../项目代码/Android/ServiceAddress.java)置于同一包，授予 INTERNET 权限，在工作线程调用 `ServiceProbe.requiresKey(origin)` |
| HarmonyOS | [ArkTS](./HarmonyOS/ServiceProbe.ets) | 声明 `ohos.permission.INTERNET`，调用 `await requiresKey(origin)` |
| MacOS | [CMake](./MacOS/CMakeLists.txt) | 选择 MacOS 入口，使用 Qt 6.8 或更高版本 |
| WindowsOS | [CMake](./WindowsOS/CMakeLists.txt) | 选择 WindowsOS 入口，使用和 Qt 匹配的编译器 |
| Linux | [AlibabaCloudLinux](./AlibabaCloudLinux/CMakeLists.txt) · [Debian](./Debian/CMakeLists.txt) · [RockyLinux](./RockyLinux/CMakeLists.txt) · [Ubuntu](./Ubuntu/CMakeLists.txt) | 使用对应系统入口和 Qt Network |

移动端使用受信任的 HTTPS 服务。六个桌面入口共用[探测程序](./DesktopCommon/Service.cpp)和[产品地址校验](../项目代码/DesktopCommon/Address.h)。以 MacOS 为例，其他系统替换目录与可执行文件路径。目标由本机工具链决定。

```sh
cmake -S MacOS -B build/probe
cmake --build build/probe
node Web/Verify.mjs ./build/probe/JobsRemoteProbe
```

## 三、<span id="checks">验证范围</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

本机 Node 与六个 CMake 入口的 macOS 构建均通过两组服务配置检查。iOS 模拟器目标通过类型检查，Android 使用平台 SDK 编译，HarmonyOS 的 ArkTS 入口已随临时测试宿主构建未签名 HAP。移动真机、Windows 和四个 Linux 发行版运行待验。要验证共享方授权、撤销和输入顺序，可使用[随仓的组件示例](../项目依赖/JobsRemoteKits/代码/接入示例/README.md)。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
