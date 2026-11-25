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

