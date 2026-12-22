# JobsRemote 产品官网

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、启动与重新构建](#jobs-toc-heading-2)
- [二、源码、交互与验证](#jobs-toc-heading-3)
- [三、工程评分](#engineering-score)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：21（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[产品首页](./index.html)面向第一次使用屏幕共享的人。点「打开网页体验版」进入 `/app/`，先体验练习桌面，也可通过「能做什么」快速判断能力边界。顶栏始终置顶，组名滚到顶栏下沿后保持可见，随本组末尾移出。右下角箭头立即跳到页首或页尾。页首只显示向下，页尾只显示向上，页中双向可用，整页可见时隐藏两键。页头可直接进入[组件官网](../代码/项目依赖/JobsRemoteKits/官网/README.md)。

## <span id="jobs-toc-heading-2" data-jobs-toc="v2">一、启动与重新构建 <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a></span><!-- jobs-toc:heading-end -->

从 JobsRemote 根目录运行 `node 部署/Serve.mjs`，在终端显示的本机地址打开 `/`。直接双击 HTML 可以离线操作三维示意图。此时页头和页脚的组件链接会在新标签页打开 [**JobsRemoteKits** 官网](https://jobskits.github.io/JobsRemoteKits/)，访问该站需要联网。自托管时组件链接仍指向 `/kits/`，网页体验版 `/app/` 需要启动服务。发布时同目录提供 `index.html`、`App.js`、`Style.css`、`Mark.svg`、`THREE.txt`。

两站共用[源码](../代码/项目依赖/JobsRemoteKits/官网/Src/)和[构建入口](../代码/项目依赖/JobsRemoteKits/官网/build.mjs)。在 `代码/项目依赖/JobsRemoteKits/官网` 执行以下命令，依赖可放入独立的临时工具目录，运行网页无需在线加载库。

```sh
export JOBS_WEB_DEPS="$(mktemp -d)"
cp package.json package-lock.json "$JOBS_WEB_DEPS/"
(cd "$JOBS_WEB_DEPS" && npm ci --ignore-scripts)
export JOBS_REMOTE_SITE="$(cd ../../../../官网 && pwd)"
node build.mjs
node verify.mjs
```

## <span id="jobs-toc-heading-3" data-jobs-toc="v2">二、源码、交互与验证 <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a></span><!-- jobs-toc:heading-end -->

- [页面和图源](../代码/项目依赖/JobsRemoteKits/官网/Src/Page.mjs)与[样式](../代码/项目依赖/JobsRemoteKits/官网/Src/Style.css)生成本页。技术说明和 `#databases` 分别说明运行方式和存储范围。仅展示简体中文。产品页跟随系统明暗，组件页保留暗色技术插图风格。
- [场景](../代码/项目依赖/JobsRemoteKits/官网/Src/Scene.js)用 [**Three.js**](https://threejs.org/) 0.180.0 与自绘模型，授权见 [MIT 文本](./THREE.txt)。笔记本与观看端同步展示选中的帆船窗口，桌面的其他内容留在本机。眼睛、指针与锁分别表示仅观看、练习控制和收回控制。拖动、方向键旋转，Home 复位，空格、点按或按钮切换示意状态。离屏和后台停绘，减少动态效果时只按交互绘制，失去图形上下文后保留静态示意。示意不申请录屏与控制授权。
- [交互](../代码/项目依赖/JobsRemoteKits/官网/Src/App.js)支持双指捏合、滚轮、中键纵向缩放、拖动与键盘平移，按 Home 适屏。状态仅保留在页面内，刷新复位。
- [回归](../代码/项目依赖/JobsRemoteKits/官网/verify.mjs)使用本机 Chrome 和 Playwright Core 1.56.1，自动临时启动本机静态服务并关闭。可改用 `node verify.mjs http://127.0.0.1:4280` 核对已启动的整站。截图位置由命令输出。已验证本机静态服务、320 至 1440 像素视口、模拟触控、鼠标、键盘、页面定位和图形上下文丢失。另用 iPhone 13 真机检查了本地页面的评分明细，正式站待验。

## 三、<span id="engineering-score">工程评分</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[产品官网](./index.html#engineering-score)按 2026-12-20 至 22 日的开发预览记录自评 **65/100**。邀请与共享 20、操作权限 15、连接与恢复 15、客户端覆盖 10、媒体负载 5。每个分项有四个验收点，每点通过得 5 分，待验得 0 分。

[本机回归](../测试/README.md#tests)覆盖真实标签页、指定 PDF 和回环中继。通用桌面操作和断线恢复仍待验证。[客户端记录](../测试/README.md#clients)区分浏览器、真机应用和桌面客户端。iPhone 13 的 Safari 通过 20 项，独立探针两轮各通过 24 项，临时签名版应用两次启动成功。VMware 中已确认 Windows 11 Pro（ARM）运行。移动应用跨设备真机会话与 WindowsOS、Linux 的 Qt 客户端启动仍待验。4 对浏览器的 30 秒短测无法说明[长时稳定性、公网时延和移动设备负载](../测试/README.md#limits)。

2026-12-22 复核。分值从[验收点清单](../代码/项目依赖/JobsRemoteKits/官网/Src/Engineering.mjs)计算并写入静态 HTML。待验数量和失分项的分数以黄底红色粗体显示，展开可查同样标记的待验原因。[官网回归](../代码/项目依赖/JobsRemoteKits/官网/verify.mjs)核对每行通过数、四段刻度、分项分数与总分，并检查 HTTP 键盘展开和断网双击 HTML 的触控展开。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
