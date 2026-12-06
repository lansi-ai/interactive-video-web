#!/usr/bin/env python3
"""
Inspect one or more video files and export labeled contact-sheet grids
(exact second + frame number per tile) for fast timeline calibration and cut selection.

Usage:
  python scripts/inspect-frames.py clip1.mp4 [clip2.mp4 ...] --out ./frame-sheets [--step 0.5]
"""

import argparse
import json
import math
import sys
from pathlib import Path

try:
    import cv2  # type: ignore
    import numpy as np  # type: ignore
except ImportError as exc:
    sys.stderr.write(
        "ERROR: OpenCV (opencv-python) and numpy are required for inspect-frames.py.\n"
        "Install with: pip install opencv-python numpy\n"
        f"Detail: {exc}\n"
    )
    sys.exit(1)


def inspect_video(
    video_path: Path,
    out_dir: Path,
    step_sec: float,
    cols: int,
    tile_w: int,
    start_sec: float,
    end_sec: float | None,
) -> dict:
    if not video_path.exists():
        raise FileNotFoundError(f"Video not found: {video_path}")

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"Failed to open video: {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    duration = total_frames / fps if fps > 0 else 0.0

    t_start = max(0.0, start_sec)
    t_end = duration if end_sec is None else min(duration, end_sec)
    if t_end <= t_start:
        raise ValueError(f"Invalid range [{t_start}, {t_end}] for {video_path.name}")

    tile_h = max(1, int(round(tile_w * (height / width)))) if width > 0 else int(tile_w * 9 / 16)
    timestamps: list[float] = []
    t = t_start
    while t <= t_end + 1e-6:
        timestamps.append(min(t, max(0.0, duration - (1.0 / fps))))
        t += step_sec
    if len(timestamps) == 0:
        timestamps = [0.0]

    tiles = []
    for ts in timestamps:
        frame_idx = min(max(0, int(round(ts * fps))), max(0, total_frames - 1))
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
        ok, frame = cap.read()
        if not ok or frame is None:
            tile = np.zeros((tile_h, tile_w, 3), dtype=np.uint8)
        else:
            tile = cv2.resize(frame, (tile_w, tile_h), interpolation=cv2.INTER_AREA)

        label = f"{frame_idx / fps:05.2f}s | f{frame_idx:04d}"
        cv2.rectangle(tile, (4, 4), (174, 28), (12, 13, 16), -1)
        cv2.rectangle(tile, (4, 4), (174, 28), (255, 107, 26), 1)
        cv2.putText(
            tile,
            label,
            (10, 21),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.52,
            (245, 245, 247),
            1,
            cv2.LINE_AA,
        )
        tiles.append(tile)

    cap.release()

    rows = math.ceil(len(tiles) / cols)
    header_h = 38
    sheet = np.full((header_h + rows * tile_h, cols * tile_w, 3), 16, dtype=np.uint8)
    header_text = (
        f"{video_path.name}  |  {width}x{height}  |  {fps:.2f}fps  |  "
        f"{total_frames} frames ({duration:.2f}s)  |  step={step_sec}s"
    )
    cv2.putText(
        sheet,
        header_text,
        (12, 25),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.58,
        (255, 180, 120),
        1,
        cv2.LINE_AA,
    )

    for idx, tile in enumerate(tiles):
        r = idx // cols
        c = idx % cols
        y0 = header_h + r * tile_h
        x0 = c * tile_w
        sheet[y0 : y0 + tile_h, x0 : x0 + tile_w] = tile

    out_dir.mkdir(parents=True, exist_ok=True)
    safe_stem = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in video_path.stem)
    out_file = out_dir / f"{safe_stem}_sheet.png"
    ok, buf = cv2.imencode(".png", sheet)
    if not ok:
        raise RuntimeError(f"Failed to encode contact sheet for {video_path}")
    out_file.write_bytes(buf.tobytes())

    return {
        "file": str(video_path),
        "width": width,
        "height": height,
        "fps": round(fps, 3),
        "totalFrames": total_frames,
        "durationSec": round(duration, 3),
        "sampledTiles": len(tiles),
        "contactSheet": str(out_file),
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Export timestamped video frame contact sheets for timeline & cut calibration."
    )
    parser.add_argument("videos", nargs="+", help="One or more input video file paths")
    parser.add_argument("--out", default="./frame-sheets", help="Output directory for PNG sheets")
    parser.add_argument("--step", type=float, default=0.5, help="Seconds between sampled frames (default: 0.5)")
    parser.add_argument("--cols", type=int, default=5, help="Columns per contact sheet (default: 5)")
    parser.add_argument("--width", type=int, default=360, help="Width of each frame tile in px (default: 360)")
    parser.add_argument("--start", type=float, default=0.0, help="Start second (default: 0.0)")
    parser.add_argument("--end", type=float, default=None, help="Optional end second")
    args = parser.parse_args()

    if args.step <= 0:
        sys.stderr.write("ERROR: --step must be > 0\n")
        return 2

    out_dir = Path(args.out).resolve()
    results = []
    for raw in args.videos:
        res = inspect_video(
            Path(raw).resolve(),
            out_dir=out_dir,
            step_sec=args.step,
            cols=max(1, args.cols),
            tile_w=max(120, args.width),
            start_sec=args.start,
            end_sec=args.end,
        )
        results.append(res)

    print(json.dumps({"sheets": results}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
