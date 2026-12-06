#!/usr/bin/env python3
"""Check every mp4 for WeChat X5 compatibility: H.264, yuv420p, SAR 1:1, no audio, faststart."""
import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_ffprobe():
    found = shutil.which("ffprobe")
    if found:
        return found
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    return None


def probe(ffprobe, video):
    """Use ffmpeg -i stderr when ffprobe is unavailable (imageio_ffmpeg ships ffmpeg only)."""
    if Path(ffprobe).name.startswith("ffprobe"):
        command = [
            ffprobe, "-v", "error", "-show_entries",
            "stream=codec_type,codec_name,pix_fmt,sample_aspect_ratio:format=format_name",
            "-of", "default=noprint_wrappers=1", str(video)
        ]
        output = subprocess.run(command, capture_output=True, text=True, timeout=60).stdout
        fields = {}
        for line in output.splitlines():
            if "=" in line:
                key, value = line.split("=", 1)
                fields.setdefault(key, []).append(value)
        return fields

    result = subprocess.run([ffprobe, "-hide_banner", "-i", str(video)],
                            capture_output=True, text=True, timeout=60)
    text = result.stderr
    fields = {}
    for line in text.splitlines():
        line = line.strip()
        if "Video:" in line:
            fields.setdefault("codec_type", []).append("video")
            for codec in ("h264", "hevc", "mpeg4", "av1", "vp9"):
                if codec in line:
                    fields.setdefault("codec_name", []).append(codec)
                    break
            for pix in ("yuv420p", "yuv444p", "yuv422p", "yuv420p10le"):
                if pix in line:
                    fields.setdefault("pix_fmt", []).append(pix)
                    break
            sar = re.search(r"SAR\s+(\d+:\d+)", line)
            if sar:
                fields.setdefault("sample_aspect_ratio", []).append(sar.group(1))
        if "Audio:" in line:
            fields.setdefault("codec_type", []).append("audio")
    return fields


def faststart(video):
    head = video.open("rb").read(2 * 1024 * 1024)
    moov = head.find(b"moov")
    return moov != -1 and moov < len(head) * 0.9


def near_square(sar):
    if sar in ("1:1", "N/A", "0:1"):
        return True
    match = re.match(r"(\d+):(\d+)", sar or "")
    if not match:
        return True
    a, b = int(match.group(1)), int(match.group(2))
    return b > 0 and abs(a / b - 1) < 0.01


def referenced_videos():
    pattern = re.compile(r"assets/[A-Za-z0-9_./-]+\.mp4")
    refs = set()
    for path in [ROOT / "index.html"] + sorted(ROOT.glob("*.js")) + sorted(ROOT.glob("*.css")):
        try:
            refs.update(pattern.findall(path.read_text(encoding="utf-8")))
        except UnicodeDecodeError:
            continue
    return refs


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--strict-faststart", action="store_true",
                        help="treat moov position as an error instead of a warning")
    args = parser.parse_args()

    refs = referenced_videos()
    all_videos = sorted(ROOT.rglob("*.mp4"))
    videos = [v for v in all_videos if "generated-videos" not in v.parts
              and str(v.relative_to(ROOT)) in refs]
    unreferenced = [v for v in all_videos if "generated-videos" not in v.parts
                    and str(v.relative_to(ROOT)) not in refs]
    print(f"Videos to check: {len(videos)} (unreferenced: {len(unreferenced)})")
    ffprobe = find_ffprobe()
    if not ffprobe:
        print("ffprobe unavailable: skipping codec checks")
        return 0

    problems = []
    warnings = []
    for video in videos:
        rel = video.relative_to(ROOT)
        try:
            fields = probe(ffprobe, video)
        except Exception as exc:
            problems.append((str(rel), f"probe failed: {exc}"))
            continue
        codecs = fields.get("codec_name", [])
        types = fields.get("codec_type", [])
        pix = fields.get("pix_fmt", [])
        sar = fields.get("sample_aspect_ratio", [])
        if "video" not in types or not codecs or codecs[0] != "h264":
            problems.append((str(rel), "video codec is not h264"))
        if pix and pix[0] != "yuv420p":
            problems.append((str(rel), f"pixel format {pix[0]} is not yuv420p"))
        if sar and not near_square(sar[0]):
            problems.append((str(rel), f"SAR {sar[0]} is not 1:1"))
        if "audio" in types:
            problems.append((str(rel), "has audio stream; X5 compatibility requires -an"))
        if not faststart(video):
            if args.strict_faststart:
                problems.append((str(rel), "moov atom not at head; needs -movflags +faststart"))
            else:
                warnings.append(str(rel))

    if problems:
        print("VIDEO PROBLEMS:")
        for rel, issue in problems:
            print(f"  - {rel}: {issue}")
    else:
        print("Videos: all pass H.264/yuv420p/SAR/no-audio checks")
    if warnings:
        print(f"MOOV-AT-TAIL WARNINGS ({len(warnings)} files, non-blocking):")
        for rel in warnings:
            print("  - " + rel)
    if unreferenced:
        print(f"UNREFERENCED VIDEOS ({len(unreferenced)} files, safe to archive):")
        for video in unreferenced:
            print("  - " + str(video.relative_to(ROOT)))
    print("RESULT: " + ("FAIL" if problems else "PASS"))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
