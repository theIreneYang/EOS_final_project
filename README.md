# Huh? 雙人語音字幕系統

以 Raspberry Pi / Vosk 進行語音辨識，將 A / B 的字幕呈現在同一個網頁；支援 FCFS 請求排隊與 VAD 自動語音分段。

## 2026-12-11 成果

- 更新品牌角色、深淺色介面與字幕捲動，將顯示設定整合至右上角。
- A / B 可設定名稱、插圖頭像與訊息框顏色，支援 7 種配色及自訂色。
- 可對對方的歷史字幕加入多種 Emoji 回饋、取消選取，並在同一 Server 的不同頁面間同步。
- 新增無硬體的本機預覽，方便組員查看與討論介面。
- 後續版面微調：移除標誌旁的說明文字，縮小桌面與手機版 LIVE CAPTIONS 字距，讓頁首更精簡。

## 快速查看介面

**組員在自己的電腦預覽，請使用這個方式。** `192.168.222.222` 是先前測試網路中的 Pi 位址，無法當成所有人都能使用的公開網址。GitHub 目前提供原始碼下載，沒有架設線上展示網站。

1. 安裝 Node.js 後重新開啟 PowerShell，執行 `node --version`，應顯示版本號。
2. 下載此儲存庫的 ZIP 並解壓縮，或使用 Git clone。進入同時包含 `preview.cjs`、`subtitles.html`、`audiowave.gif` 與 `huh-mascot.png` 的資料夾，從該資料夾開啟 PowerShell。
3. 執行下列指令，保持這個 PowerShell 視窗開啟：

```sh
node preview.cjs
```

4. 看到 `Huh? preview: http://127.0.0.1:8765/display` 後，在**執行指令的同一台電腦**用瀏覽器點選 [開啟本機字幕預覽](http://127.0.0.1:8765/display)。

`127.0.0.1` 代表目前這台電腦，每位組員都需先啟動自己的預覽。此模式使用模擬字幕與收音狀態，可操作個人設定與 Emoji；不執行實際錄音或辨識。按 Ctrl+C 結束。

若顯示找不到 `node`，請安裝 Node.js 後重開 PowerShell；若找不到 `preview.cjs`，請確認目前所在資料夾。若顯示 `EADDRINUSE`，表示 8765 連接埠已被占用，可在 PowerShell 改用：

```powershell
$env:EOS_PREVIEW_PORT = '8766'
node preview.cjs
```

接著改開 [8766 連接埠的本機預覽](http://127.0.0.1:8766/display)。

需要查看真實辨識字幕時，請依[完整中文說明](README_zh.md)中的「連線到 Pi Server」步驟，與 Server 連上同一區域網路，並使用 Server 當下的實際 IP。

## 操作與部署

- [完整中文操作說明與進度](README_zh.md)
- [VAD 麥克風安裝與硬體測試紀錄](VAD_SETUP_zh.md)
- [字幕介面部署套件](Huh_Subtitle_Display.zip)：更新既有 Server 使用；VAD Client 請依安裝說明另外設定。

本次 Python / JavaScript 語法、HTTP 個人設定與字幕回饋檢查、90 項配色文字對比檢查通過。今日未重新執行 Pi / Vosk 或實體麥克風測試；跨機錄音仍需驗證。字幕目前在每段辨識完成後更新。

個人設定與 Emoji 保留於 Server 工作階段，重啟後重設。實際部署時請依環境設定 Server IP、麥克風裝置與 Vosk 模型路徑。
