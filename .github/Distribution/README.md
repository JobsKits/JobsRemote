# JobsRemote · 网页体验版构建与发布

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、交付范围](#contents)
- [二、从源码复验](#build)
- [三、版本发布与失败处理](#release)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：21（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

**下载 `JobsRemote-Web.zip` 后完整解压，保留中文文件名。** 安装 [**Node.js**](https://nodejs.org/) 24 后在解压目录运行 `node 部署/Serve.mjs`，打开终端显示的地址。另开窗口接受邀请，核对数字后批准观看。真实屏幕只能观看，练习画布支持临时操作。按 Ctrl+C 停止。

## 一、<span id="contents">交付范围</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 文件或目录 | 适用场景 | 交付边界 |
| --- | --- | --- |
| [产品压缩包](./assets.json) | 本机两窗口体验、产品官网、组件官网、双端示例和离线练习 | 默认回环访问。无须安装构建工具或下载其他仓库。跨设备前先看[部署说明](../../部署/README.md) |
| `SHA256SUMS` | 核对下载文件与发布时的摘要 | 版本由标签标识。校验失败请停止使用该文件 |
| `发布包/` | 本机编译、调试和离线部署 | 由 Git 忽略。流水线另建临时目录，重新构建和验收 |

CI 另检查平台入口、Android 与 iOS 地址单测、Android 未签名 APK 和 iOS 模拟器编译。这些调试产物不进入网页 ZIP。桌面和鸿蒙按[客户端说明](../../代码/项目代码/README.md)独立构建。

产品使用[随仓组件](../../代码/项目依赖/JobsRemoteKits/README.md)。SDK 由独立 JobsRemoteKits 仓库发布，产品构建无需访问其工作目录。产品包保留两站的 Three.js 授权文本，不带证书、中继服务、测试数据目录、编译缓存和原生助手。需要 Mac 上的 PDF 协助时，从源码按[助手说明](../../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md)编译和授权。

## 二、<span id="build">从源码复验</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在 JobsRemote 根目录执行。需要上述运行时、[**Rust**](https://www.rust-lang.org/) 1.95.0 及其 `wasm32-unknown-unknown` 标准库、[**LLVM**](https://llvm.org/) 工具链、[**Go**](https://go.dev/) 1.25 或以上、[**Chrome**](https://www.google.com/chrome/)、bsdtar 和 unzip。可用 `LLVM_HOME` 指定 LLVM 安装根目录。首次需要下载锁定的网站依赖和 Go 模块。使用 UTF-8 环境和新的输出目录。打包后检查中文路径标记，避免跨系统解压乱码。

```sh
(cd 代码/项目依赖/JobsRemoteKits/官网 && npm ci --ignore-scripts --no-audit --no-fund)
node --test .github/Distribution/release.test.mjs
node .github/Distribution/build.mjs "发布包/本机验证-$(date +%Y%m%d-%H%M%S)"
```

[构建脚本](./build.mjs)先用白名单复制源码，重建 WebAssembly、单文件练习和两个官网。制包后直接解压，逐文件比对并启动临时回环服务。再对解压内容核对 10 万轮会话、邀请与撤销、测试标签页采集、两站交互和 TURN 转发。并发短测同时运行 4 对浏览器 30 秒。全部通过后才写入目标目录。

在 Linux 上需将 `CHROME` 指向 Chrome 可执行文件，并安装标准 Chrome 渠道供官网回归使用。Mac 上的 [Swift 助手](../../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/Package.swift)由单独任务编译并执行非交互测试。系统权限、真实 PDF 操作、签名公证、移动真机和异地公网需另验。

## 三、<span id="release">版本发布与失败处理</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[持续集成](../workflows/CI.yml)在分支推送、拉取请求和手动触发时运行验证，使用仓库只读权限。独立仓库推送版本标签或以同一提交的已有标签手动运行[发布流程](../workflows/Release.yml)，通过全部检查后才会创建 [**GitHub Releases**](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) 草稿。

[发布校验](./release.mjs)按清单检查包名、完整性和摘要。缺包、重复文件或已存在同名版本都会阻止发布。上传失败时先核对草稿和失败步骤，保留已有版本。正式对外发布前复核标签、构建提交和下载后的校验结果。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
