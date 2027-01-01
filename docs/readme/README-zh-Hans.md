<div align="center">

<img src="../logo.svg" alt="BG3 Save Editor" width="130">

# BG3 Save Editor

**打开 Baldur's Gate 3 存档，随意修改，原始存档保持不变。**

<sub>[English](../../README.md) · [Español](README-es.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Italiano](README-it.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **简体中文** · [繁體中文](README-zh-Hant.md)</sub>

<img src="../screenshots/character-zh-Hans.jpg" alt="11 级圣武士的属性界面" width="1000">

更多截图请见[英文 README](../../README.md#a-look-inside)。

</div>

适用于 Windows 版 Baldur's Gate 3 的本地存档编辑器。它可以打开存档、显示其中的内容，并将修改写入新的存档。

> [!NOTE]
> **已在游戏中测试。** 修改了名字和外观、添加或移除了物品、移动了角色的存档都能在 Baldur's Gate 3 中读取。每个编辑过的文件在保留之前还会重新读取并检查。模组和游戏更新仍可能带来意外，因此请保留原始存档，并先用普通存档尝试，再用于荣誉模式。

## 需要准备

- Windows
- Steam 或 GOG 版 Baldur's Gate 3。如果应用找不到游戏，请在设置中选择游戏文件夹

无需安装其他内容。应用会在 Edge 或 Chrome 的独立窗口中打开；如果两者都没有，则在常用浏览器的标签页中打开。名称、图标和字体均从你自己的游戏中读取，因此这里不包含任何游戏文件。

## 开始使用

1. 下载 [BG3-Save-Editor.zip](https://github.com/noahtmm/bg3-save-editor/releases/latest/download/BG3-Save-Editor.zip) 并解压。其中已包含 Node.js。
2. 退出 Baldur's Gate 3。
3. 双击 `start.cmd`。

也可以在 PowerShell 中用一条命令安装。它会在桌面和“开始”菜单中创建快捷方式，再次运行即可更新：

```powershell
irm https://raw.githubusercontent.com/noahtmm/bg3-save-editor/main/install.ps1 | iex
```

还可以[下载源代码](https://github.com/noahtmm/bg3-save-editor/archive/refs/heads/main.zip)并打开 `start.cmd`。这种方式需要 [Node.js](https://nodejs.org) 22.15 或更高版本。

首次启动会多花几秒钟，因为应用需要从游戏文件中读取名称。

## 可以修改的内容

| 类别 | 可编辑 |
|---|---|
| 角色 | 生命值、经验值、属性值、资源，以及部分技能、专长、法术和被动 |
| 自定义角色 | 名字、颜色、头发、头部、胡须、纹身、妆容、疤痕和声音 |
| 位置 | 坐标，或移动到同一区域内的传送点或同伴处 |
| 物品栏 | 添加大多数物品、移除部分物品、修改堆叠数量、交换已装备与携带的物品 |
| 物品套组和外观 | 保存物品列表或外观，并用于任何存档 |
| 快捷操作 | 全员休息、为全队设置相同经验值、解锁所有传送点 |
| 世界 | 查看区域地图、解锁传送点、显示地点、剧情标记、已过天数、同伴好感度、日志条目 |
| 战术家成就 | 让游戏进程视为从一开始就是战术家难度。难度本身需在游戏中更改。尚未在游戏中得到确认 |
| 难度模式 | 用游戏自带的图片和规则浏览全部五种模式，并查看存档当前的模式。仅供查看 |

种族、职业、子职业和区域仅供查看。游戏将它们保存在许多必须保持一致的位置，目前还不清楚如何安全地全部修改。

只有当存档中没有其他内容引用某件物品时，才能移除它。容器、钥匙、剧情物品，以及剧情或区域所记录的物品必须保留，应用会说明原因。

修改剧情标记不会运行通常随之触发的脚本，因此可能使任务处于游戏本身不会产生的状态。

## 使用技巧

- `Ctrl+K` 可在打开的存档中查找角色、物品、任务、传送点和界面。
- `Ctrl+点击` 可在背包中选择多件物品，以便移除或复制其 ID。
- 为物品加星标后，它会与最近添加的物品一起显示在 **物品与搜索** 中。
- 按 `?` 查看所有快捷键和设置。

## 你的存档

- 普通存档绝不会被覆盖。你的修改会成为新的存档。
- 荣誉模式 只有一个存档位，因此该存档会被替换。替换前会先创建备份。
- 备份要么完整恢复，要么完全不恢复，并且会先备份当前存档。
- 备份、导出文件、物品套组、外观、设置和名称缓存位于 `Documents\BG3 Save Editor`。
- 应用只在你自己的电脑上监听（127.0.0.1），不会向互联网发送任何内容。

## 语言

应用支持简体中文、繁体中文、英语、西班牙语、法语、德语、意大利语、日语和韩语。启动时使用 Windows 的语言，可在“设置”中更改。物品、法术和任务的名称来自你的游戏：如果游戏以简体中文安装，则显示中文，否则显示英文。译文尚未经母语者审阅，[欢迎指正](../../CONTRIBUTING.md#translations)。

## 测试

测试需要一个真实存档，并且只写入临时文件：

```powershell
$env:BG3_SAVE = "C:\path\to\save.lsv"
npm test
```

## 法律声明

这是一个非官方的爱好者项目，与 Larian Studios 或 Wizards of the Coast 没有关联，也未获得其认可。Baldur's Gate 3 及其内容归各自所有者所有。

代码以 [MIT 许可证](../../LICENSE)发布，该许可证不涵盖截图中的游戏美术。
