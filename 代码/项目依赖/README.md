# JobsRemote · 项目依赖

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、宿主依赖来源](#%E5%AE%BF%E4%B8%BB%E4%BE%9D%E8%B5%96%E6%9D%A5%E6%BA%90)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：7（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[JobsRemoteKits](./JobsRemoteKits/README.md) 对应 JobsProds 一级独立组件。接入方可参考[浏览器演练](./JobsRemoteKits/代码/接入示例/Web/README.md)和[Apple 本地组件](./JobsRemoteKits/代码/接入示例/Apple/CocoaPods/README.md)。产品从本目录下的[组件源码](./JobsRemoteKits/代码/项目代码/README.md)构建。独立版、此处和 JobsIM 同名依赖三处修改要同步核对，完成组件和[产品验收](../../测试/README.md)。中继按部署选项另行接入。

## 一、<span id="宿主依赖来源">宿主依赖来源</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[WKPreferences.swift](./JobsSwiftDSL@Pods/WebKit/WKPreferences.swift) 取自 JobsBaseConfig@JobsSwiftBaseConfigDemo 下的 JobsByPods/JobsSwiftDSL@Pods/WebKit。此处只保留实际编译的独立扩展。调整前核对两端差异，同轮同步与验收。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
