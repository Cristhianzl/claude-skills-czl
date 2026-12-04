"""Reads script.json aloud, then writes audio/narration.wav and src/timing.json."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import urllib.request
from collections.abc import Callable
from pathlib import Path

import numpy as np
import soundfile as sf

PROJECT = Path(__file__).resolve().parents[1]
MODEL_HOME = Path(os.environ.get("KOKORO_HOME") or Path.home() / ".cache" / "kokoro-onnx")
MODEL_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"
MODEL_FILES = {
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
SAMPLE_RATE = 24_000
GAP_SECONDS = 0.32
SILENCE_LEVEL = 0.008
CHARS_PER_SECOND = 16.5

Speak = Callable[[str], np.ndarray]


def model_file(name: str) -> Path:
    path = MODEL_HOME / name
    if path.is_file():
        return path
    MODEL_HOME.mkdir(parents=True, exist_ok=True)
    partial = path.with_suffix(".partial")
    sys.stderr.write(f"Downloading {name} to {MODEL_HOME} (only the first time)\n")
    urllib.request.urlretrieve(f"{MODEL_URL}/{name}", partial)
    if hashlib.sha256(partial.read_bytes()).hexdigest() != MODEL_FILES[name]:
        partial.unlink()
        raise SystemExit(f"{name} does not match its checksum. Run the command again.")
    partial.replace(path)
    return path


def kokoro_voice(script: dict) -> Speak:
    from kokoro_onnx import Kokoro

    model = Kokoro(str(model_file("kokoro-v1.0.onnx")), str(model_file("voices-v1.0.bin")))

    def speak(text: str) -> np.ndarray:
        for written, spoken in script.get("say", {}).items():
            text = text.replace(written, spoken)
        audio, _ = model.create(text, voice=script["voice"], speed=script.get("speed", 1.0), lang=script["lang"])
        loud = np.where(np.abs(audio) > SILENCE_LEVEL)[0]
        return audio[max(0, loud[0] - 600) : loud[-1] + 2400]

    return speak


def silence(text: str) -> np.ndarray:
    return np.zeros(int(len(text) / CHARS_PER_SECOND * SAMPLE_RATE), dtype=np.float32)


def record(script: dict, speak: Speak) -> tuple[np.ndarray, dict]:
    scenes, clips, start = [], [], 0.0
    for scene in script["scenes"]:
        cursor, beats = start + scene["lead"], {}
        for beat in scene["beats"]:
            audio = speak(beat["text"])
            seconds = len(audio) / SAMPLE_RATE
            beats[beat["id"]] = {"at": round(cursor - start, 3), "dur": round(seconds, 3), "text": beat["text"]}
            clips.append((int(cursor * SAMPLE_RATE), audio))
            cursor += seconds + GAP_SECONDS + beat.get("hold", 0.0)
        end = cursor - GAP_SECONDS + scene["tail"]
        scenes.append({"id": scene["id"], "start": round(start, 3), "dur": round(end - start, 3), "beats": beats})
        start = end

    track = np.zeros(int(start * SAMPLE_RATE) + 1, dtype=np.float32)
    for offset, audio in clips:
        track[offset : offset + len(audio)] += audio
    return track, {"total": round(start, 3), "scenes": scenes}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--silent", action="store_true", help="no voice: estimate how long each sentence takes to read")
    parser.add_argument("--phonemes", metavar="TEXT", help="print how the voice would pronounce TEXT, then stop")
    args = parser.parse_args()
    script = json.loads((PROJECT / "script.json").read_text(encoding="utf-8"))

    if args.phonemes:
        from kokoro_onnx.tokenizer import Tokenizer

        sys.stdout.write(Tokenizer().phonemize(args.phonemes, script["lang"]) + "\n")
        return

    track, timing = record(script, silence if args.silent else kokoro_voice(script))
    (PROJECT / "audio").mkdir(exist_ok=True)
    sf.write(PROJECT / "audio" / "narration.wav", track, SAMPLE_RATE)
    (PROJECT / "src" / "timing.json").write_text(json.dumps(timing, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    for scene in timing["scenes"]:
        sys.stdout.write(f"{scene['start']:7.1f}s  {scene['id']:<12} {scene['dur']:5.1f}s\n")
    sys.stdout.write(f"{timing['total']:7.1f}s  total\n")


if __name__ == "__main__":
    main()
