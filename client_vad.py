import io
import json
import queue
import subprocess
import threading
import time
import wave
from collections import deque
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import webrtcvad

SERVER = "http://192.168.137.19:8000"
CLIENT = "A"
DEVICE = "plughw:CARD=Device,DEV=0"

RATE = 16000
FRAME_MS = 30
FRAME_BYTES = RATE * FRAME_MS // 1000 * 2
FOLDER = Path(__file__).resolve().parent / "recordings"
FOLDER.mkdir(exist_ok=True)

jobs = queue.Queue(maxsize=8)
recording = threading.Event()
status_stop = threading.Event()


def upload_worker():
    while True:
        path = jobs.get()
        try:
            print(f"\n上傳：{path.name}", flush=True)
            req = Request(
                SERVER + "/transcribe",
                data=path.read_bytes(),
                headers={
                    "Content-Type": "audio/wav",
                    "X-Client-ID": CLIENT,
                },
            )
            with urlopen(req, timeout=180) as response:
                result = json.load(response)

            print(
                f"\n字幕：{result.get('text') or '（未辨識出文字）'}",
                flush=True,
            )
            print(
                f"等待 {result.get('queue_wait_seconds')} 秒；"
                f"辨識 {result.get('asr_seconds')} 秒",
                flush=True,
            )
        except HTTPError as exc:
            print(f"\n上傳失敗 HTTP {exc.code}；保留 {path}", flush=True)
        except Exception as exc:
            print(f"\n上傳失敗：{exc}；保留 {path}", flush=True)
        finally:
            jobs.task_done()


def status_worker():
    # 此介面若不受目前 Server 支援，只停用動畫回報。
    previous = None
    last_sent = 0
    while True:
        stopping = status_stop.is_set()
        state = "recording" if recording.is_set() and not stopping else "idle"
        now = time.monotonic()
        if state != previous or (state == "recording" and now - last_sent >= 1.5):
            try:
                req = Request(
                    SERVER + "/api/client-state",
                    data=json.dumps({
                        "client_id": CLIENT,
                        "state": state,
                    }).encode(),
                    headers={"Content-Type": "application/json"},
                )
                with urlopen(req, timeout=2) as response:
                    response.read()
                previous = state
                last_sent = now
            except HTTPError as exc:
                if exc.code in (404, 405):
                    print("Server 尚未支援收音動畫回報；錄音與上傳照常。", flush=True)
                    return
            except Exception:
                pass
        if stopping:
            return
        time.sleep(0.1)


def save_segment(frames, voiced):
    # 過短的語音判定先略過；不以整段含靜音的長度判斷。
    if voiced < 10:
        print("略過過短片段，繼續聆聽。", flush=True)
        return

    path = FOLDER / f"{CLIENT}_{datetime.now():%Y%m%d_%H%M%S_%f}.wav"
    with wave.open(str(path), "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(RATE)
        audio.writeframes(b"".join(frames))

    duration = len(frames) * FRAME_MS / 1000
    print(f"\n完成一段 {duration:.2f} 秒：{path.name}", flush=True)
    try:
        jobs.put_nowait(path)
    except queue.Full:
        print("上傳佇列已滿：這段只保存、不自動上傳。", flush=True)


threading.Thread(target=upload_worker, daemon=True).start()
reporter = threading.Thread(target=status_worker, daemon=True)
reporter.start()

vad = webrtcvad.Vad(2)
prebuffer = deque(maxlen=10)
votes = deque(maxlen=10)
frames = []
active = False
silence = 0
voiced = 0
process = None

try:
    process = subprocess.Popen(
        [
            "arecord", "-q", "-D", DEVICE,
            "-t", "raw", "-f", "S16_LE",
            "-r", str(RATE), "-c", "1",
        ],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        bufsize=0,
    )

    print("持續收音中。請說英文，說完停頓約 1 秒。Ctrl+C 停止。", flush=True)

    while True:
        data = bytearray()
        while len(data) < FRAME_BYTES:
            chunk = process.stdout.read(FRAME_BYTES - len(data))
            if not chunk:
                raise RuntimeError("錄音程序停止，請查看 arecord 的錯誤訊息")
            data.extend(chunk)

        frame = bytes(data)
        speech = vad.is_speech(frame, RATE)

        if not active:
            prebuffer.append(frame)
            votes.append(speech)
            # 最近 300 ms 至少 8 個 frame 判為語音，才開始。
            if len(votes) == 10 and sum(votes) >= 8:
                active = True
                frames = list(prebuffer)
                voiced = sum(votes)
                silence = 0
                recording.set()
                print("\n偵測到語音，正在收音……", flush=True)
        else:
            frames.append(frame)
            voiced += int(speech)
            silence = 0 if speech else silence + 1

            # 連續非語音約 0.81 秒，或整段達 15 秒。
            if silence >= 27 or len(frames) >= 500:
                recording.clear()
                save_segment(frames, voiced)
                active = False
                frames = []
                prebuffer.clear()
                votes.clear()
                print("繼續聆聽……", flush=True)

except KeyboardInterrupt:
    print("\n停止收音。", flush=True)
    if active:
        save_segment(frames, voiced)
except Exception as exc:
    print(f"\n錄音錯誤：{exc}", flush=True)
finally:
    recording.clear()
    status_stop.set()
    if process is not None:
        if process.poll() is None:
            process.terminate()
        process.wait()
        process.stdout.close()
    reporter.join(timeout=3)
    try:
        print("等待已入列音檔處理；再次 Ctrl+C 可直接離開。", flush=True)
        jobs.join()
    except KeyboardInterrupt:
        print("直接離開；未完成的音檔仍保存在 recordings。", flush=True)
