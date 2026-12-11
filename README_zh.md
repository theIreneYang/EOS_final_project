# Huh? 雙人分割字幕畫面

## 2026-12-11：今日成果

- 更新 Huh? 品牌角色與深淺色介面，整理右上角顯示設定與字幕歷史捲動。
- 新增 A / B 名稱、6 種插圖頭像、7 種訊息框配色及自訂顏色；個人設定可確認或取消。
- 新增對方歷史字幕的 Emoji 回饋，可同時選擇多種表情並再次點選取消。
- 名稱、頭像、配色與 Emoji 透過 Server 在不同頁面間同步，伺服器重啟後重設。
- 提供 `preview.cjs` 本機模擬預覽，不需 Raspberry Pi、麥克風或 Vosk 模型即可查看介面。
- 後續版面微調：移除標誌旁的說明文字，縮小桌面與手機版 LIVE CAPTIONS 字距，讓頁首更精簡。

本次重新驗證：Python 語法、HTTP 個人設定與輸入驗證、歷史字幕回饋／重複操作／取消、JavaScript 語法，以及深淺色共 90 項文字對比檢查均通過。這些為本機檢查；今日未重新執行 Pi / Vosk、跨機錄音或實體麥克風測試。

目前已有 `client_vad.py` 自動語音分段與持續收音，安裝及先前硬體測試範圍見文末「2026-11-25：自動語音輸入進度」。字幕仍於整段辨識完成後更新，尚未提供串流部分辨識結果。

User A / User B 各固定占一半，可選左右或上下，使用圓角卡片。字幕以歌詞列表呈現，最新一段亮起並自動跟隨，每段附辨識完成的本地時間與請求編號。往上捲動可查看歷史，按「回到最新」恢復跟隨。新音檔失敗時保留成功字幕並提示錯誤。字級提供 12～72（每次調整 1），可選深色或淺色模式；字級、排列與外觀會記住在目前瀏覽器。

歷史保留範圍：目前開啟的頁面持續累積已收到的成功字幕；重新整理後恢復伺服器最近 30 筆請求內的字幕，以及 A / B 各自最後一次成功字幕。伺服器重啟會開始新的工作階段並清除畫面歷史。舊伺服器若未提供完成日期，時間戳會標為「工作階段」經過時間。

## 安裝
目前新版介面新增以下功能：
- 深色與淺色使用一致的鼠尾草綠／霧紫配色，Huh? 使用戴耳機小角色作為品牌圖像，深淺色各使用柔和的薄荷／墨綠線條；深色卡片調亮並提高歷史字幕對比。
- 首次開啟可不限時設定名稱與內建插圖頭像：貓、狗、兔子、小熊、嫩芽、小花；A / B 頭像背景使用不同顏色。留白沿用 User A / User B。
- 點選字幕欄中的名稱或頭像可編輯個人設定，按「確認」才會儲存，按「取消」保留原設定。
- 開場與個人設定可為 A / B 各自選擇訊息框顏色：7 種內建配色及自訂色。內建配色隨深淺色切換，自訂色保留選定色值；字幕與輔助文字會自動調整對比。顏色與個人設定在同一伺服器的頁面間同步。
- 頭像選項只顯示插圖，保留輔助閱讀名稱，不顯示小貓、小狗等文字註解。
- 整個網頁可向下捲動；各字幕欄依最近 3 則訊息的實際高度展開，並各自保留獨立捲軸查看更早歷史。字級很大或段落很長時，使用整頁捲動查看。
- 排列、外觀、字幕大小、投放與全螢幕收進右上角「顯示設定」，與 Huh? 標誌維持同一列。
- 每則訊息的時間與 Emoji 選項平時隱藏，滑鼠移入、鍵盤聚焦或手機點選時浮現。
- A / B 可在對方任何已顯示的歷史字幕上，選擇 👍、❤️、😂、🤔、👏；同一則可選多種表情，再次點選取消。回饋只顯示表情，不附姓名。
- 名稱、頭像與 Emoji 透過 /api/interaction 及 /api/state 在同一伺服器的頁面間同步，保留於本次伺服器工作階段，重啟會重設。歷史字幕離開最近 30 筆請求後，已開啟頁面內仍可對該字幕回應。

### 組員先看介面：在自己的電腦啟動預覽

請依 [README 首頁的完整預覽步驟](README.md)，安裝 Node.js、下載並解壓縮專案，在包含 `preview.cjs` 的資料夾執行：

```powershell
node preview.cjs
```

保持 PowerShell 視窗開啟，看到預覽啟動訊息後，在同一台電腦點選 [開啟本機字幕預覽](http://127.0.0.1:8765/display)。字幕與收音為模擬資料，名稱與 Emoji 可實際操作，重新整理載入最新 HTML。每位組員都要先啟動自己的預覽；直接點連結不會自動啟動程式。

### 連線到 Pi Server：查看真實辨識字幕

`192.168.222.222` 僅為先前測試環境的私人 IP，不是公開展示網址。組員需與 Pi Server 連到同一個區域網路（例如同一台 Windows 熱點），並確認 Server 已啟動；不同網路的組員請先使用上方的本機預覽。

下載並解壓縮專案或部署 ZIP 至自己選定的資料夾。
新版需一起部署 server_fcfs_display.py、subtitles.html、audiowave.gif、huh-mascot.png，也可使用新版 Huh_Subtitle_Display.zip。原 EOS_Subtitle_Display.zip 保留為舊版備份。

由 Server 管理者部署，在專案資料夾的 Windows PowerShell 輸入 Pi 目前的 IP 與 SSH 使用者名稱：
```powershell
$serverIp = Read-Host 'Pi Server 目前的 IPv4 位址'
$piUser = Read-Host 'Pi 的 SSH 使用者名稱'
scp .\server_fcfs_display.py .\subtitles.html .\audiowave.gif .\huh-mascot.png "${piUser}@${serverIp}:~/EOS_Final_Project/"
```
Pi 原 Server 終端機 Ctrl+C 後:
```bash
cd ~/EOS_Final_Project
.venv/bin/python server_fcfs_display.py --host 0.0.0.0
```
在 Pi 終端機執行 `hostname -I`，找出與組員電腦同一區域網路的 IPv4 位址。若列出多個位址，請由 Server 管理者確認所用網路介面的位址，再將完整網址分享給組員：

```text
http://<Pi Server 的實際 IPv4 位址>:8000/display
```

請將 `<Pi Server 的實際 IPv4 位址>`（包含角括號）替換成查到的位址。例如，若 Pi 當下的 IP 是 `192.168.137.20`，網址就是 `http://192.168.137.20:8000/display`。此例子也不是固定網址。`0.0.0.0` 是 Server 的監聽設定，不能當成組員瀏覽器的目的位址。

若無法開啟，依序確認：Server 終端機已顯示 READY、電腦與 Pi 在同一區域網路、IP 未因重新連線而改變，且網路或防火牆允許連入 TCP 8000。Windows 可執行 `Test-NetConnection -ComputerName $serverIp -Port 8000` 檢查連線（先將 `$serverIp` 設為實際位址）。已開啟的頁面重新整理後，可切換排列、投放模式與全螢幕。

沿用現有 client_fcfs.py，不需更新，不需安裝新套件。請確保 --client-id 為大寫 A / B，其他 ID 不會出現在這兩個固定區域。

執行下方測試前，請在同一個 PowerShell 將 `$serverIp` 設為 Server 的實際位址。`Client_B.wav` 範例音檔位於完整儲存庫中；也可替換成自己的單聲道、16-bit PCM WAV 檔案。

A:
```powershell
py -3 .\client_fcfs.py .\Client_B.wav --client-id A --server "http://${serverIp}:8000"
```
B:
```powershell
py -3 .\client_fcfs.py .\Client_B.wav --client-id B --server "http://${serverIp}:8000"
```

## 沒有麥克風時，預覽收音動畫
```powershell
py -3 .\client_status.py --client-id A --seconds 10
```
在另一個視窗可同時執行:
```powershell
py -3 .\client_status.py --client-id B --seconds 10
```
只模擬收音狀態，沒有錄音或辨識。結束時自動清除；若程序中斷，最後一次回報 5 秒後過期。真正 WAV 上傳只顯示上傳/排隊/辨識，不會假裝正在收音。區網上傳通常很快，500 ms 輪詢不一定看得到上傳狀態。

## 收音狀態 API
Client 持續擷取音訊；偵測語音時回報 recording，每 1.5 秒更新；語音段結束回報 idle，將完整 WAV 用原本 /transcribe 上傳。FCFS 仍依完整請求入列順序，不以開始說話時間排隊。

POST /api/client-state, Content-Type: application/json:
```json
{"client_id":"A","state":"recording"}
```
結束改為 state: idle。每次 recording 回報續期 5 秒。此 API 僅回報狀態；實際麥克風錄音與自動語音偵測由 client_vad.py 執行，見文末安裝說明。波形使用同目錄的 audiowave.gif，由 Server 的 /audiowave.gif 提供，不需外網；僅於語音輸入中顯示，斷線時隱藏。瀏覽器若啟用減少動態效果，會隱藏 GIF、保留狀態文字。動畫不代表真實音量。

client_vad.py 已加入句首緩衝、短片段過濾、最長片段限制及有界上傳佇列，並在 ASR 等待期間持續收音。停頓門檻仍需依真實環境調整。

本版仍是整段完成後顯示字幕，尚未做邊說邊出字。顯示收音動畫不會讓 Server 提前開始辨識。

## 早期字幕版本驗證紀錄
早期以本機替代辨識器驗證辨識完成時間、GIF 和投放頁路徑。Python 與網頁 JavaScript 語法檢查通過。以 Edge 無頭瀏覽器驗證字幕歷史、User A / B 隔離、失敗保留字幕、暫停捲動及回到最新、深淺色與排列偏好保存、12 / 72 字級端點、GIF 載入、小螢幕無水平溢出及工作階段重設，並檢視深色／淺色／手機截圖。後續硬體進度見下方紀錄；本次檢查見頁首日期摘要。

## 2026-11-25：自動語音輸入進度

### 已完成
- USB 麥克風錄音：16 kHz、16-bit PCM、單聲道。
- WebRTC VAD 自動偵測語音，不需按鍵開始每段錄音。
- 約 0.3 秒句首緩衝，連續非語音約 0.81 秒後結束一段。
- 每段最長 15 秒；過短片段略過。
- 背景執行緒依序上傳，等待辨識時持續收音。
- 音檔保存在 recordings/；上傳佇列滿時只保存並提示。
- A 區字幕及收音狀態回報。
- Server 可透過 Windows 熱點提供字幕頁。

### 驗證範圍
目前由同一台 Raspberry Pi 同時執行 Client 與 Server。
已觀察到第一段辨識尚未完成時，第二段開始收音。
Windows 可透過 Server 的 Wi-Fi 地址開啟字幕頁。
兩台實體 Pi 之間的錄音上傳尚未測試。
字幕在每段辨識完成後更新，尚未提供串流部分辨識結果。

### Server 啟動
```bash
cd ~/EOS_Final_Project
.venv/bin/python server_fcfs_display.py --host 0.0.0.0
```

瀏覽器使用 http://SERVER_IP:8000/display。
0.0.0.0 是監聽設定，不是瀏覽器目的地址。

### Client 安裝與啟動
Client 需要 Python、ALSA arecord，以及 requirements-client.txt 中的套件。
Client 不需要 Vosk 模型；Vosk 由 Server 執行。

已有虛擬環境且可以連外時：
```bash
.venv/bin/python -m pip install -r requirements-client.txt
```

離線安裝時，先準備符合 Client Python 版本與 CPU 架構的 wheel：
```bash
.venv/bin/python -m pip install --no-index --find-links=./vad_offline -r requirements-client.txt
```

啟動前，依實際環境修改 client_vad.py：
- SERVER：Server 的 HTTP 地址與連接埠。
- CLIENT：字幕區域識別 A 或 B。
- DEVICE：由 arecord -l 確認的麥克風裝置。
- VAD 目前使用模式 2。

```bash
.venv/bin/python client_vad.py
```

說完停頓約一秒，程式會自動分段並上傳。
Ctrl+C 停止收音，預設等待已入列音檔處理完成。
上傳失敗會保留音檔並提示，不會自動重試。

### 網路與下次工作
Windows 熱點名稱、密碼及 Pi IP 由使用環境決定。
Wi-Fi IP 可能變動，不應假設永遠使用目前測試地址。
下次將第二台 Pi 連上相同熱點，設定 Client 並驗證跨機傳輸。
之後再擴充第二個實體 Client，測試重疊語音請求與 FCFS。
Pi 系統時鐘尚未校正，現有錄音檔名與日曆時間不代表實際測試日期。
