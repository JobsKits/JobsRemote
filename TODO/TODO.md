# JobsRemote · 产品线任务表

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、交付次序](#order)
- [二、目标平台和验收缺口](#platforms)
- [三、版本与发布](#release)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：32（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

**先做独立产品。** JobsRemote 面向最终用户，JobsRemoteKits 为可独立接入的开发组件。用户确认现阶段启动开发。JobsIM 继续打磨基础版，成熟且进入标准版后才安排接入。两条产品线不共享工作目录、构建产物或分支操作。

[需求与开发评审](../需求/项目需求与开发评审/README.md) · [独立演练](../代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/README.md) · [验证记录](../测试/README.md) · [应用资产](../.项目相关报告/资产盘点/README.md)

## 一、<span id="order">交付次序</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

勾选只代表对应范围有证据。尚未验收的原生能力单列。

- [x] **JR-01 核心第一轮**　[会话与坐标](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/README.md)通过原生和浏览器模块测试。共享启动、观看、申请控制、拒绝、授权、超时、收回、停止和旧输入拦截沿用同一套逻辑。
- [x] **JR-02 独立示例**　[双端 Demo](../代码/项目依赖/JobsRemoteKits/代码/接入示例/Web/README.md)在组件内独立启动，走真实视频轨道和数据通道。单文件示例可断网使用，只练习授权与画布操作。
- [x] **JR-03 先回归再接入**　完成[第一轮核心压测](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Core/README.md#results)，再向 JobsBaseConfig 的 12 个子仓和独立 OC 新项目分别加入离线入口。核对 [13 份资源](../测试/宿主/Verify.mjs)。宿主只消费组件，不导入独立产品的账号或页面。
- [ ] **JR-04 宿主完整验收**　[iPhone 13 Safari](../测试/iOS真机/README.md) 已完成同机演练。iOS 临时签名版已启动，继续验证原始标识签名、移动端跨设备会话、Android 真机及各端原生包。鸿蒙本轮跳过。每次升级核心先重跑 JR-03，再重建并验证分发物。
- [x] **JR-05 浏览器产品第一轮**　临时邀请、双方核对、共享者确认、真实屏幕只看、练习画布受控操作、失联清理。范围见[本机预览](../部署/README.md)。
- [x] **JR-06 双官网第一轮**　[用户官网](../官网/README.md)与[开发者官网](../代码/项目依赖/JobsRemoteKits/官网/README.md)均有三维演示、快速判断、技术说明和能力限制。未发布。
- [ ] **JR-07 原生远控**　[MacOS 演示助手](../代码/项目依赖/JobsRemoteKits/代码/项目代码/Packages/MacOS/README.md)先开放受邀者对指定 PDF 翻页与滚动。通用键鼠、多屏、硬件编码、锁屏和各系统权限仍需逐端验收。
- [ ] **JR-08 网络与质量**　已接入临时中继凭据和建连时自动选路，[本机验证](../测试/浏览器/Relay.mjs)覆盖强制中继与移除直连候选。待接业务身份、断网重连、[公网验收](../部署/中继/README.md)。验证异地网络、延迟、画质、弱网、耗电、长时稳定性与负载，实测后确定容量。共享变更范围需重新授权。
- [ ] **JR-09 共享扩展**　复用同一发布轨道做多人观看，逐成员校验订阅与退出，避免重复采集。会议专项单独验收。
- [ ] **JR-10 后续接入 JobsIM**　同时满足 JobsIM 成熟且启动标准版、独立组件完成候选版本验收后，再由标准版适配层接入私聊、通话和房间。收回控制保留观看，停止共享保留原通话。基础版目录保留依赖快照，当前不启用远控功能。
- [x] **JR-11 平台入口拆分**　[十个客户端](../代码/项目代码/README.md)按系统拆分目录。移动应用和桌面窗口复用同一协作页。下面分别记录构建与实机证据。

## 二、<span id="platforms">目标平台和验收缺口</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 产品端 | 本阶段可核对 | 仍需交付 |
| --- | --- | --- |
| iOS | SwiftUI 客户端模拟器启动、临时签名版真机启动、[原生探针每轮 24 项](../测试/iOS真机/DeviceResult.json)、Apple 包、Swift 与 SwiftUI 示例，OC 新旧宿主，Safari 真机 20 项 | Swift 项目优先复用 JobsByPods 的 UI、主题、网络及权限能力。逐项验证真机发布、观看、操控及受控范围 |
| Android | 客户端 APK 未签名构建、ARM64 库、Java 和 Kotlin 宿主 | 真机权限、录屏指示、生命周期与可支持角色 |
| 鸿蒙 | 客户端 HAP 未签名构建、ARM64 库、原生桥、ArkTS 和仓颉入口 | 签名、设备验证及角色矩阵 |
| 浏览器 | 独立产品、双端演练、真实标签页共享 | 主流浏览器、移动浏览器、跨网及弱网覆盖 |
| WindowsOS | Qt 构建目标、x86_64 GNU 静态库，已确认 [VMware 中 Windows 11 Pro（ARM）运行](../测试/README.md#clients) | Qt 客户端编译启动、原生采集、显示比例、权限差异与安装验收 |
| MacOS | Qt 应用启动及协作页加载、ARM64 与 x86_64 库、原生会话包、受限 PDF 协助 | 屏幕录制与辅助功能分开授权，多屏与锁屏 |
| Debian | Qt 构建目标、x86_64 GNU/Linux 静态库 | 单独验证桌面会话、发行版和权限 |
| AlibabaCloudLinux | 独立 Qt 目标、共享 Linux 核心 | 区分图形桌面和无图形环境，无桌面时明确不可采集 |
| RockyLinux | 独立 Qt 目标、共享 Linux 核心 | 单独验证依赖、合成器和原生功能 |
| Ubuntu | 独立 Qt 目标、共享 Linux 核心 | 分别验证 Wayland、X11 下的可用操作与回退 |

## 三、<span id="release">版本与发布</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

原则上一个产品版本对应一个 GitHub 分支。当前不建分支、不切分支、不打标签、不推送。独立产品先做，标准版排期独立决定。正式版本需记录制品、最低系统、协议兼容、平台角色、回退步骤与验收结论。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
