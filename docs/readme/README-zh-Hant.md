<div align="center">

<img src="../logo.svg" alt="BG3 Save Editor" width="130">

# BG3 Save Editor

**開啟 Baldur's Gate 3 存檔，隨意修改，原始存檔保持不變。**

<sub>[English](../../README.md) · [Español](README-es.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Italiano](README-it.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-Hans.md) · **繁體中文**</sub>

<img src="../screenshots/character-zh-Hant.jpg" alt="11 級聖武士的屬性介面" width="1000">

更多截圖請見[英文 README](../../README.md#a-look-inside)。

</div>

適用於 Windows 版 Baldur's Gate 3 的本機存檔編輯器。它可以開啟存檔、顯示其中的內容，並將變更寫入新的存檔。

> [!NOTE]
> **已在遊戲中測試。** 修改了名字和外觀、新增或移除了物品、移動了角色的存檔都能在 Baldur's Gate 3 中讀取。每個編輯過的檔案在保留之前還會重新讀取並檢查。模組和遊戲更新仍可能帶來意外，因此請保留原始存檔，並先用普通存檔嘗試，再用於榮譽模式。

## 需要準備

- Windows
- Steam 或 GOG 版 Baldur's Gate 3。如果應用程式找不到遊戲，請在設定中選擇遊戲資料夾

不需要安裝其他項目。應用程式會在 Edge 或 Chrome 的獨立視窗中開啟；如果兩者都沒有，則在慣用瀏覽器的分頁中開啟。名稱、圖示和字型都從你自己的遊戲中讀取，因此這裡不包含任何遊戲檔案。

## 開始使用

1. 下載 [BG3-Save-Editor.zip](https://github.com/noahtmm/bg3-save-editor/releases/latest/download/BG3-Save-Editor.zip) 並解壓縮。其中已包含 Node.js。
2. 結束 Baldur's Gate 3。
3. 按兩下 `start.cmd`。

也可以在 PowerShell 中用一個命令安裝。它會在桌面和「開始」功能表中建立捷徑，再次執行即可更新：

```powershell
irm https://raw.githubusercontent.com/noahtmm/bg3-save-editor/main/install.ps1 | iex
```

還可以[下載原始碼](https://github.com/noahtmm/bg3-save-editor/archive/refs/heads/main.zip)並開啟 `start.cmd`。這種方式需要 [Node.js](https://nodejs.org) 22.15 或更新版本。

首次啟動會多花幾秒鐘，因為應用程式需要從遊戲檔案中讀取名稱。

## 可以修改的內容

| 類別 | 可編輯 |
|---|---|
| 角色 | 生命值、經驗值、屬性值、資源，以及部分技能、專長、法術和被動 |
| 自訂角色 | 名字、顏色、頭髮、頭部、鬍鬚、刺青、妝容、疤痕和聲音 |
| 位置 | 座標，或移動到同一區域內的傳送點或同伴處 |
| 物品欄 | 新增大多數物品、移除部分物品、修改堆疊數量、交換已裝備與攜帶的物品 |
| 物品套組和外觀 | 儲存物品清單或外觀，並用於任何存檔 |
| 快速操作 | 全員休息、為全隊設定相同經驗值、解鎖所有傳送點 |
| 世界 | 檢視區域地圖、解鎖傳送點、顯示地點、劇情旗標、已過天數、同伴好感度、日誌條目 |
| 戰術家成就 | 讓遊戲進程視為從一開始就是戰術家難度。難度本身需在遊戲中變更。尚未在遊戲中獲得確認 |
| 難度模式 | 用遊戲內建的圖片和規則瀏覽全部五種模式，並查看存檔目前的模式。僅供檢視 |

種族、職業、子職業和區域僅供檢視。遊戲將它們儲存在許多必須保持一致的位置，目前還不清楚如何安全地全部修改。

只有當存檔中沒有其他內容參照某件物品時，才能移除它。容器、鑰匙、劇情物品，以及劇情或區域所記錄的物品必須保留，應用程式會說明原因。

修改劇情旗標不會執行通常隨之觸發的指令碼，因此可能使任務處於遊戲本身不會產生的狀態。

## 使用技巧

- `Ctrl+K` 可在開啟的存檔中尋找角色、物品、任務、傳送點和畫面。
- `Ctrl+點選` 可在背包中選取多件物品，以便移除或複製其 ID。
- 為物品加上星號後，它會與最近新增的物品一起顯示在 **物品與搜尋** 中。
- 按 `?` 檢視所有快速鍵和設定。

## 你的存檔

- 一般存檔絕不會被覆寫。你的變更會成為新的存檔。
- 榮譽模式 只有一個存檔欄位，因此該存檔會被取代。取代前會先建立備份。
- 備份要麼完整還原，要麼完全不還原，並且會先備份目前的存檔。
- 備份、匯出檔案、物品套組、外觀、設定和名稱快取位於 `Documents\BG3 Save Editor`。
- 應用程式只在你自己的電腦上接聽（127.0.0.1），不會向網際網路傳送任何內容。

## 語言

應用程式支援繁體中文、簡體中文、英語、西班牙語、法語、德語、義大利語、日語和韓語。啟動時使用 Windows 的語言，可在「設定」中變更。物品、法術和任務的名稱來自你的遊戲：如果遊戲以繁體中文安裝，則顯示中文，否則顯示英文。譯文尚未經母語者審閱，[歡迎指正](../../CONTRIBUTING.md#translations)。

## 測試

測試需要一個真實存檔，並且只寫入暫存檔案：

```powershell
$env:BG3_SAVE = "C:\path\to\save.lsv"
npm test
```

## 法律聲明

這是一個非官方的愛好者專案，與 Larian Studios 或 Wizards of the Coast 沒有關聯，也未獲得其認可。Baldur's Gate 3 及其內容歸各自擁有者所有。

程式碼以 [MIT 授權條款](../../LICENSE)發布，該授權不涵蓋截圖中的遊戲美術。
