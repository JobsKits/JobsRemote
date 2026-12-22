# JobsRemote · 十端客户端

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、目标平台](#platforms)
- [二、移动端构建](#mobile)
- [三、桌面应用构建](#desktop)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：32（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[十端接入示例](../接入示例/README.md)演示如何在打开协作页前判断是否需要访问密钥。浏览器、三个移动应用和六个桌面目标共用[协作页](./Web/index.html)与[信令服务](../../部署/README.md)。每个平台单独构建，可在程序内输入可信的服务地址或一次性邀请。服务若启用了访问密钥，仅共享端需要填写。请勿把密钥和邀请写入脚本、启动参数或日志。

## 一、<span id="platforms">目标平台</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 客户端 | 入口 | 验证范围 |
| --- | --- | --- |
| PC 浏览器 | [Web](./Web/App.mjs) | Chrome 真实标签页共享、练习、直连和回环中继 |
| iOS | [SwiftUI 与 WKWebView](./iOS/JobsRemoteApp.swift) | iPhone 17 模拟器启动与明暗切换、地址单测、ARM64 设备编译通过。[真机 Safari 20 项通过](../../测试/iOS真机/README.md#safari)。临时签名版在 iPhone 13 两次启动成功，原始标识签名和跨设备会话待验 |
| Android | [Java 与 WebView](./Android/RemoteActivity.java) | 最低 API 29，目标 API 36。地址单测和未签名 APK，设备待验 |
| 鸿蒙 | [ArkUI 与 ArkWeb](./HarmonyOS/entry/src/main/ets/pages/Index.ets) | API 12 起，SDK 26 编译未签名 HAP。设备待验 |
| WindowsOS | [CMake](./WindowsOS/CMakeLists.txt) | 已确认 [VMware 中的 Windows 11 Pro（ARM）](../../测试/README.md#clients)运行。Qt 客户端编译、启动与协作页加载待验 |
| MacOS | [CMake](./MacOS/CMakeLists.txt) | 本机 ARM64 启动、加载实际协作页、WebRTC 与 WebAssembly 可用性、退出清理 |
| AlibabaCloudLinux | [CMake](./AlibabaCloudLinux/CMakeLists.txt) | 独立目标已配置，本系统编译与实机验证待做 |
| Debian | [CMake](./Debian/CMakeLists.txt) | 独立目标已配置，本系统编译与实机验证待做 |
| RockyLinux | [CMake](./RockyLinux/CMakeLists.txt) | 独立目标已配置，本系统编译与实机验证待做 |
| Ubuntu | [CMake](./Ubuntu/CMakeLists.txt) | 独立目标已配置，本系统编译与实机验证待做 |

桌面目标共享 [Qt 窗口](./DesktopCommon/main.cpp)。当前主要通过系统网页组件或 Qt WebEngine 加载协作页。终端能力取决于网页内核、系统权限和本地选择。移动端无录屏接口时只提供观看和练习入口。通用键鼠、多屏、低延迟原生采集见[待办](../../TODO/TODO.md)。

## 二、<span id="mobile">移动端构建</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

先在[产品根目录](../../README.md#start)准备服务。跨设备必须部署[受信任的 HTTPS 入口](../../部署/README.md#https)。应用默认不连接服务器，允许输入服务根地址、`/app/` 或完整邀请。拒绝账号密码、查询参数和非预期路径。退出或进入后台时释放协作页。真正的关停时刻仍受操作系统生命周期和信令超时影响。

- **iOS**　用 Xcode 打开 [JobsRemote.xcodeproj](./iOS/JobsRemote.xcodeproj/)，选择 JobsRemote 和 iOS 17 以上模拟器运行。工程直接编译 [JobsByPods 的浏览器偏好扩展](../项目依赖/JobsSwiftDSL@Pods/WebKit/WKPreferences.swift)，无需安装 Pods。真机需独立签名。使用临时网页存储。
- **Android**　安装 JDK 17 以上、Android SDK 36 和 Build Tools 36.0.0。设置 `ANDROID_HOME`，从产品根运行 `node 代码/项目代码/Android/Build.mjs`。生成 `发布包/Android/JobsRemote-unsigned.apk`。已有同名文件时传入新的输出目录。安装前需要本地签名。只请求网络权限。
- **鸿蒙**　用 DevEco Studio 打开 [HarmonyOS](./HarmonyOS/)，选择 entry 构建。也可在该目录运行 `hvigorw --mode module -p product=default -p module=entry@default -p buildMode=debug assembleHap --no-daemon`。产物在 `entry/build/default/outputs/default/`，上机前需签名。采用私密浏览模式，仅声明网络权限。

## 三、<span id="desktop">桌面应用构建</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

需要 CMake 3.21 以上、C++17 和带 Network、WebEngineWidgets 的 Qt 6.8 以上。应从当前目标系统的独立目录构建。以下示例在 MacOS 的 `代码/项目代码/MacOS` 内运行。使用 Qt 官方工具链时可以用 `qt-cmake` 配置，或在配置时将 `CMAKE_PREFIX_PATH` 指向本机 Qt 开发套件。

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
ctest --test-dir build -C Release --output-on-failure
cmake --install build --config Release --prefix ../../../发布包/MacOS
```

- MacOS 打开 `发布包/MacOS/JobsRemote.app`。WindowsOS 使用 MSVC 构建，从 `发布包/WindowsOS/bin/` 运行 JobsRemote.exe。
- Debian、Ubuntu、RockyLinux、AlibabaCloudLinux 在各自目录执行相同命令，将安装目录末尾改成对应系统名。启动 `bin/JobsRemote`。需要 X11 或 Wayland 的图形桌面。纯命令行服务器可运行信令服务，无法启动图形窗口。
- 上述均为依赖本机 Qt 的调试产物。分发时还要部署对应版本的 WebEngine 进程、运行库、资源和插件并完成签名及许可核对。
- 调试时可输入 `http://127.0.0.1:4280/app/`。远端只接受 HTTPS。窗口分享需要本人在系统与应用中批准。若页面无法选窗，可改用浏览器。MacOS 的 [PDF 演示助手](../项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md)单独启动。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
