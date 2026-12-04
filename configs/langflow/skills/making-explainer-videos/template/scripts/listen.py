"""Transcribes audio/narration.wav and prints the sentences that don't sound like script.json."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

PROJECT = Path(__file__).resolve().parents[1]
WHISPER_RATE = 16_000
MARGIN_SECONDS = 0.15


def words(text: str) -> list[str]:
    return re.findall(r"\w+", text.lower().replace("'", "").replace("’", ""))


def transcribe(model: WhisperModel, audio: np.ndarray, rate: int, start: float, seconds: float, language: str) -> list:
    clip = audio[int(max(0, start) * rate) : int((start + seconds) * rate)]
    positions = np.linspace(0, len(clip) - 1, int(len(clip) * WHISPER_RATE / rate))
    resampled = np.interp(positions, np.arange(len(clip)), clip).astype("float32")
    segments, _ = model.transcribe(resampled, language=language, beam_size=5, word_timestamps=True)
    return [word for segment in segments for word in segment.words]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--words", metavar="SCENE", help="print when each word of a scene is said, in seconds after its beat starts"
    )
    args = parser.parse_args()
    script = json.loads((PROJECT / "script.json").read_text(encoding="utf-8"))
    timing = json.loads((PROJECT / "src" / "timing.json").read_text(encoding="utf-8"))
    audio, rate = sf.read(PROJECT / "audio" / "narration.wav", dtype="float32")
    model = WhisperModel("base", device="cpu", compute_type="int8")

    total = different = 0
    for scene in timing["scenes"]:
        if args.words and scene["id"] != args.words:
            continue
        for beat_id, beat in scene["beats"].items():
            start = scene["start"] + beat["at"] - MARGIN_SECONDS
            spoken = transcribe(model, audio, rate, start, beat["dur"] + 2 * MARGIN_SECONDS, script["lang"][:2])
            heard = "".join(word.word for word in spoken).strip()
            total += 1
            if args.words:
                times = "  ".join(f"{word.word.strip()} {max(0, word.start - MARGIN_SECONDS):.2f}" for word in spoken)
                sys.stdout.write(f"{beat_id}  {times}\n")
            elif words(heard) != words(beat["text"]):
                different += 1
                sys.stdout.write(f"{scene['id']}\n  script  {beat['text']}\n  heard   {heard}\n")
    if not args.words:
        sys.stdout.write(f"{total - different} of {total} sentences were understood exactly as written\n")


if __name__ == "__main__":
    main()
