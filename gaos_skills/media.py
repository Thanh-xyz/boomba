"""Read-only, local media inspection helpers.

The functions in this module never copy media or access the network. Optional
programs are invoked with fixed argument vectors and bounded timeouts.
"""

from __future__ import annotations

import hashlib
import json
import math
import shutil
import subprocess
from fractions import Fraction
from io import BytesIO
from pathlib import Path
from typing import Any


def _local_file(value: str | Path) -> Path:
    """Return a checked regular local file, rejecting symlinks in its path."""
    path = Path(value).expanduser()
    if not path.is_absolute():
        path = Path.cwd() / path
    # Walk lexical path components so neither the leaf nor a parent can redirect
    # inspection outside the explicitly supplied local path.
    current = Path(path.anchor)
    for part in path.parts[1:]:
        current = current / part
        if current.is_symlink():
            raise ValueError(f"symlink paths are not allowed: {current}")
    if not path.exists() or not path.is_file():
        raise ValueError(f"not a regular file: {path}")
    return path


def image_metadata(path: str | Path) -> dict[str, Any]:
    """Return image dimensions/format (when Pillow exists) and SHA-256."""
    file_path = _local_file(path)
    digest = hashlib.sha256()
    with file_path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    result: dict[str, Any] = {
        "path": str(file_path),
        "size_bytes": file_path.stat().st_size,
        "sha256": digest.hexdigest(),
        "image_available": False,
        "width": None,
        "height": None,
        "format": None,
    }
    try:
        from PIL import Image  # type: ignore[import-not-found]
    except ImportError:
        return result
    with Image.open(file_path, formats=('PNG', 'JPEG', 'GIF', 'WEBP')) as image:
        if image.width * image.height > 16_000_000:
            raise ValueError('image too large')
        image.load()
        result.update(image_available=True, width=image.width, height=image.height, format=image.format,
                      mode=image.mode, orientation=image.getexif().get(274), exif_time=image.getexif().get(306))
    return result


def _finite(value: float) -> bool:
    return type(value) in (int, float) and math.isfinite(value)


def storyboard_timestamp(index: int, step_seconds: float, duration_seconds: float) -> float:
    """Map a zero-based storyboard index to its nominal time, bounded by duration."""
    if isinstance(index, bool) or not isinstance(index, int) or index < 0:
        raise ValueError("index must be a non-negative integer")
    if not _finite(step_seconds) or step_seconds <= 0:
        raise ValueError("step_seconds must be finite and positive")
    if not _finite(duration_seconds) or duration_seconds <= 0:
        raise ValueError("duration_seconds must be finite and positive")
    # Sampling intervals come from decimal metadata. Do not round an endpoint
    # back into the clip (e.g. float multiplication gives 90 * 0.7 < 63).
    timestamp = index * Fraction(str(step_seconds))
    if timestamp >= Fraction(str(duration_seconds)) or float(timestamp) >= duration_seconds:
        raise ValueError("storyboard timestamp exceeds video duration")
    return float(timestamp)


def frame_difference(first: str | Path, second: str | Path) -> dict[str, Any]:
    """Compare two local images; report exact equality and mean absolute RGB delta."""
    a_path, b_path = _local_file(first), _local_file(second)
    try:
        from PIL import Image, ImageChops  # type: ignore[import-not-found]
    except ImportError as exc:
        raise RuntimeError("Pillow is required for image comparison") from exc
    formats = ('PNG', 'JPEG', 'GIF', 'WEBP')
    with Image.open(a_path, formats=formats) as im_a, Image.open(b_path, formats=formats) as im_b:
        if any(im.width * im.height > 16_000_000 for im in (im_a, im_b)):
            raise ValueError('image too large for comparison')
        a, b = im_a.convert("RGB"), im_b.convert("RGB")
        if a.size != b.size:
            return {"same": False, "dimensions_match": False, "first_size": a.size, "second_size": b.size, "mean_absolute_difference": None}
        diff = ImageChops.difference(a, b)
        extrema = diff.getextrema()
        same = all(high == 0 for _, high in extrema)
        mean = sum(sum(channel.getdata()) for channel in diff.split()) / (3 * a.width * a.height * 255)
        return {"same": same, "dimensions_match": True, "width": a.width, "height": a.height, "mean_absolute_difference": mean}


def _timeout(seconds: float) -> None:
    if not _finite(seconds) or not 0 < seconds <= 30:
        raise ValueError("timeout_seconds must be in (0, 30]")


def _error(message: str) -> dict[str, Any]:
    return {"available": True, "ok": False, "error": message}


def _run(tool: str, args: list[str], timeout: float, data: bytes | None = None) -> bytes | dict[str, Any]:
    executable = shutil.which(tool)
    if executable is None:
        return {"available": False, "reason": f"{tool} not found"}
    try:
        completed = subprocess.run([executable, *args], input=data, stdout=subprocess.PIPE,
                                   stderr=subprocess.DEVNULL, timeout=timeout, shell=False)
    except subprocess.TimeoutExpired:
        return _error(f"{tool} timed out")
    except OSError:
        return {"available": False, "reason": f"cannot run {tool}"}
    if completed.returncode:
        return _error(f"{tool} exited {completed.returncode}")
    return completed.stdout


_VIDEO_INPUT = ["-v", "error", "-protocol_whitelist", "file",
                "-format_whitelist", "mov,mp4,matroska,webm"]


def ffprobe_metadata(path: str | Path, timeout_seconds: float = 10.0) -> dict[str, Any]:
    """Return only video dimensions and container duration."""
    file_path = _local_file(path)
    _timeout(timeout_seconds)
    output = _run("ffprobe", [*_VIDEO_INPUT, "-select_streams", "V", "-show_entries",
                  "stream=width,height:format=duration", "-of", "json", str(file_path)], timeout_seconds)
    if isinstance(output, dict):
        return output
    try:
        data = json.loads(output)
        duration = data["format"]["duration"]
        streams = [{k: s[k] for k in ("width", "height")} for s in data["streams"]]
        if (isinstance(duration, bool) or not 0 < float(duration) < math.inf or not streams
                or any(type(n) is not int or n <= 0 for s in streams for n in s.values())):
            raise ValueError
    except (KeyError, TypeError, ValueError, OverflowError):
        return _error("invalid video metadata")
    return {"available": True, "ok": True, "metadata": {"streams": streams, "format": {"duration": duration}}}


def video_frame(path: str | Path, seconds: float, timeout_seconds: float = 10) -> dict[str, Any]:
    """Hash one decoded RGB24 frame, excluding cover art and audio."""
    if not _finite(seconds) or seconds < 0:
        raise ValueError("seconds must be finite and non-negative")
    file_path = _local_file(path)
    probe = ffprobe_metadata(file_path, timeout_seconds)
    if not probe.get("ok"):
        return probe
    metadata = probe["metadata"]
    if seconds >= float(metadata["format"]["duration"]):
        raise ValueError("seconds must be less than video duration")
    size = metadata["streams"][0]
    if size['width'] * size['height'] > 16_000_000:
        return _error('frame too large')
    output = _run("ffmpeg", [*_VIDEO_INPUT, "-nostdin", "-ss", f"{seconds:.9f}", "-noautorotate",
                  "-i", str(file_path), "-map", "0:V:0", "-an", "-sn", "-dn", "-frames:v", "1",
                  "-pix_fmt", "rgb24", "-f", "rawvideo", "pipe:1"], timeout_seconds)
    if isinstance(output, dict):
        return output
    if len(output) != size["width"] * size["height"] * 3:
        return _error("missing or incomplete video frame")
    return {"available": True, "ok": True, **size, "rgb_sha256": hashlib.sha256(output).hexdigest()}


def ocr_capability() -> dict[str, Any]:
    """Report whether the optional local Tesseract executable is installed."""
    executable = shutil.which("tesseract")
    if executable is None:
        return {"available": False, "reason": "tesseract not found"}
    return {"available": True, "executable": executable}


def ocr_text(path: str | Path, language: str = "eng", timeout_seconds: float = 10) -> dict[str, Any]:
    """Send only re-encoded raster pixels to local Tesseract."""
    file_path = _local_file(path)
    _timeout(timeout_seconds)
    if language not in ("eng", "vie", "vie+eng"):
        raise ValueError("unsupported OCR language")
    try:
        from PIL import Image
    except ImportError:
        return {"available": False, "reason": "Pillow not found"}
    png = BytesIO()
    try:
        with Image.open(file_path, formats=("PNG", "JPEG")) as image:
            if image.width * image.height > 16_000_000:
                return _error('image too large for OCR')
            rgb = image.convert("RGB")
            rgb.info.clear()
            rgb.save(png, format="PNG")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        return _error("invalid PNG or JPEG")
    output = _run("tesseract", ["stdin", "stdout", "-l", language], timeout_seconds, png.getvalue())
    if isinstance(output, dict):
        return output
    return {"available": True, "ok": True, "text": output.decode("utf-8", errors="replace").strip()}

