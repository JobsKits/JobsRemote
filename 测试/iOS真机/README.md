# JobsRemoteKits · [**iOS**](https://developer.apple.com/ios/) 独立回归

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、真机 Safari · 20 项](#safari)
- [二、独立原生宿主 · 24 项](#cases)
- [三、原生真机条件与复验](#device)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：31（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

**2026-12-20 核对**　iPhone 13 真机上的 Safari 27.4 通过 20 项浏览器检查。独立原生宿主在 iOS 27.3 模拟器上按浅色和深色分别跑通 24 项，已用 [**Xcode**](https://developer.apple.com/xcode/) 27.3 编译真机目标。原生宿主仍缺对应描述文件，尚未安装到手机。

## 一、<span id="safari">真机 Safari · 20 项</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[复验脚本](./Safari.mjs)通过 [**Safari WebDriver**](https://webkit.org/blog/9395/webdriver-is-coming-to-safari-in-ios-13/) 建立独立自动化会话，在 iOS 27.4 的 Safari 27.4 运行两组测试。[脱敏结果](./SafariResult.json)包含检查项和各源文件的摘要。历史报告保留采集时的相对路径，复核时将组件的 Core、Demo、Packages 映射到 `../../代码/项目依赖/JobsRemoteKits/代码/项目代码/`，将 Site 映射到 `../../代码/项目依赖/JobsRemoteKits/官网/`。目录迁移后未重新运行真机验收。

| 范围 | 观察到的结果 |
| --- | --- |
| [**WebRTC**](https://webrtc.org/) 同机双端，12 项 | [演练页](../../代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/index.html)由本机发送和接收练习画布。未授权时拒绝输入，首次申请被拒，重新申请获准。点击接收画面后，共享画布和解码视频的中心像素均发生变化。收回后仍沿用原视频轨道播放，旧输入被拒绝。停止后轨道结束、接收视频解绑、画布清空。 |
| 离线授权，8 项 | 打开原始[单文件页面](../../代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/Embedded/index.html)，复用原生宿主网页断言，核对加载、只看拦截、拒绝、中心坐标、撤销、再授权、30 秒自然过期和停止。 |

在配对的 Mac 上准备 [**Node.js**](https://nodejs.org/) 和 Xcode。用 USB 连接一台已解锁的 iPhone 13，并在 Safari 高级设置中启用「网页检查器」与「远程自动化」。在本目录执行以下命令，保持手机解锁约 45 秒，等待输出 `result` 为 `passed`。

```sh
node Safari.mjs
```

脚本只向本机回环地址的 SafariDriver 发送指令。页面资源通过 `data:` 地址传递，双端页仅替换本地资源地址。脚本不接触已有标签页，不开放对外网页服务，不修改设备设置，结束时关闭专用会话。此次未覆盖跨设备传输、外网中继、系统屏幕采集、系统输入或原生真机签名运行。

## 二、<span id="cases">独立原生宿主 · 24 项</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

打开[测试工程](./JobsRemoteProbe.xcodeproj)，选择 `JobsRemoteProbe` 运行。启动后保持前台约 35 秒。顶部显示进度，全部通过时显示“本机回归通过 · 24 项”。失败时显示停止的检查名。工程使用本地[原生包](../../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/Apple/README.md)和[练习页](../../代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/Embedded/index.html)，没有网络、账号、摄像头、麦克风或录屏依赖。

[模拟器结果](./SimulatorResult.json)保留检查名、两种外观与源码摘要。

| 范围 | 实际操作 | 通过条件 |
| --- | --- | --- |
| 原生会话，13 项 | 在同一进程创建两个会话，执行查看、申请、拒绝、允许、收回、重新授权、到期、停止 | 未申请无法授权。事件序号不重放，许可不跨会话，收回和过期后不再接受输入。 |
| 原生坐标，3 项 | 使用 320 点可见宽度映射到 1,920 像素，核对中点、右边缘和界外值 | 分别得到 960、1,919 和空值。 |
| 离线网页，8 项 | [**WebKit**](https://developer.apple.com/documentation/webkit) 加载内含 [**WebAssembly**](https://webassembly.org/) 的单文件。脚本调用页面按钮并向画布发送回车事件，再等待 30 秒许可自然到期。 | 只看时拒绝，授权后中心点对应 440、247。撤销或过期后拒绝，停止后恢复初始状态。 |

[测试实现](./DeviceChecks.swift)直接调用公开接口和页面控件。没有模拟键鼠注入、真实录屏、设备间连接、人工触摸或其它宿主的首页导航。每轮只在测试容器 `Documents/JobsRemoteResult.json` 写入进度和结果。重启时核对 `run` 已变化，`environment` 为 `device`、`result` 为 `passed`、`checks` 含 24 项时才可记作真机通过。

## 三、<span id="device">原生真机条件与复验</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

- **设备**　iPhone 13，iOS 27.4，已配对、开发者模式已开启。核实时设备未锁定，独立应用标识 `com.jobs.jobsremote.hardwareprobe` 未被占用。
- **签名**　工程使用手动签名，未写入团队标识或证书。现有开发证书有效，未找到覆盖该应用和设备的描述文件。尝试下载已有文件无匹配。自动签名不能同时固定已存在的证书指纹，未启用自动创建。个人团队的签名管理范围见 [Apple 开发者账号说明](https://developer.apple.com/help/account/basics/about-your-developer-account)。
- **复验**　在本机隔离副本选用现有开发证书及匹配的描述文件，先核对标识未被其它应用占用，再运行共享方案。设备上只安装自己的测试宿主。复验结束仅可移除本次新安装的测试副本。保留脱敏结果，禁止提交签名材料、团队或设备标识。
- **影响**　没有在手机上安装、覆盖或移除应用，未新建证书。签名宿主本身不依赖网页检查器。

在本目录运行下面的命令可先检查真机目标的编译与资源打包。该命令不签名、不安装。

```sh
xcodebuild -project JobsRemoteProbe.xcodeproj -scheme JobsRemoteProbe \
    -configuration Debug -destination 'generic/platform=iOS' \
    -disableAutomaticPackageResolution -skipPackageUpdates \
    CODE_SIGNING_ALLOWED=NO ARCHS=arm64 build
```

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
