import hashlib
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from gaos_skills import media


class MediaHelpersTest(unittest.TestCase):
    def test_storyboard_timestamp_bounds_and_validation(self):
        self.assertEqual(media.storyboard_timestamp(3, 2.5, 8), 7.5)
        self.assertEqual(media.storyboard_timestamp(0, 1, 1), 0)
        self.assertEqual(media.storyboard_timestamp(89, 0.7, 63), 62.3)
        self.assertEqual(media.storyboard_timestamp(3, 0.1, 0.301), 0.3)
        for args in ((-1, 1, 5), (3, 2, 5), (0, 0, 5), (0, 1, -1), (0, 1, 0),
                     (2, 2, 4), (90, 0.7, 63), (3, 0.1, 0.3), (0, True, 1), (0, 1, True), (0, 1, float('inf'))):
            with self.subTest(args=args), self.assertRaises(ValueError):
                media.storyboard_timestamp(*args)

    def test_invalid_and_symlink_paths_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with self.assertRaises(ValueError):
                media.image_metadata(root / "missing.png")
            real = root / "file.bin"
            real.write_bytes(b"content")
            link = root / "link.bin"
            try:
                link.symlink_to(real)
            except OSError:
                self.skipTest("symlink creation unavailable")
            with self.assertRaises(ValueError):
                media.image_metadata(link)

    def test_image_hash_and_same_or_changed_comparison(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow not installed")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            a, same, changed = (root / name for name in ("a.png", "same.png", "changed.png"))
            Image.new("RGB", (2, 2), "red").save(a)
            Image.new("RGB", (2, 2), "red").save(same)
            Image.new("RGB", (2, 2), "blue").save(changed)
            info = media.image_metadata(a)
            self.assertEqual((info["width"], info["height"]), (2, 2))
            self.assertEqual(len(info["sha256"]), 64)
            self.assertTrue(media.frame_difference(a, same)["same"])
            result = media.frame_difference(a, changed)
            self.assertFalse(result["same"])
            self.assertGreater(result["mean_absolute_difference"], 0)

    def test_ffprobe_missing_is_reported_without_invocation(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "media.bin"
            path.write_bytes(b"x")
            with patch.object(media.shutil, "which", return_value=None):
                self.assertEqual(media.ffprobe_metadata(path), {"available": False, "reason": "ffprobe not found"})

    def test_invalid_arguments_before_execution(self):
        with patch.object(subprocess, "run") as run:
            for value in (True, float("inf"), float("nan"), -1, 0, 31):
                for func, args in ((media.ffprobe_metadata, ()), (media.ocr_text, ()), (media.video_frame, (0,))):
                    with self.assertRaises(ValueError):
                        func(__file__, *args, timeout_seconds=value)
                if value not in (0, 31):
                    with self.assertRaises(ValueError):
                        media.video_frame(__file__, value)
            with self.assertRaises(ValueError):
                media.ocr_text(__file__, "--help")
            run.assert_not_called()

    def test_ocr_raster_only(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow not installed")
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "private.jpg"
            Image.new("RGB", (32, 32)).save(path)
            with patch.object(shutil, "which", return_value=None):
                self.assertFalse(media.ocr_text(path)["available"])
            with patch.object(shutil, "which", return_value="tesseract"), patch.object(subprocess, "run") as run:
                run.return_value = subprocess.CompletedProcess([], 0, "Chào\n".encode())
                self.assertEqual(media.ocr_text(path, "vie+eng")["text"], "Chào")
                self.assertEqual(run.call_args.args[0], ["tesseract", "stdin", "stdout", "-l", "vie+eng"])
                self.assertTrue(run.call_args.kwargs["input"].startswith(b"\x89PNG"))
                run.side_effect = subprocess.TimeoutExpired("tesseract", 1)
                self.assertFalse(media.ocr_text(path)["ok"])
                path.write_text("list of filenames")
                self.assertFalse(media.ocr_text(path)["ok"])
                self.assertEqual(run.call_count, 2)

    @unittest.skipUnless(shutil.which("tesseract"), "Tesseract not installed")
    def test_local_ocr(self):
        try:
            from PIL import Image, ImageDraw, ImageFont
            font = ImageFont.truetype("DejaVuSans.ttf", 64)
        except (ImportError, OSError):
            self.skipTest("Pillow or test font unavailable")
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "sample.png"
            image = Image.new("RGB", (520, 130), "white")
            ImageDraw.Draw(image).text((30, 20), "HELLO WORLD", font=font, fill="black")
            image.save(path)
            result = media.ocr_text(path)
            self.assertTrue(result.get("ok"), result)
            self.assertIn("HELLO", result["text"])

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg tools unavailable")
    def test_local_video(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "private.mkv"
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=black:s=64x48:r=2:d=1",
                            "-f", "lavfi", "-i", "anullsrc=d=1", "-metadata", "title=private",
                            "-c:v", "ffv1", "-c:a", "pcm_s16le", str(path)], check=True, timeout=10)
            metadata = media.ffprobe_metadata(path)["metadata"]
            self.assertEqual(metadata["streams"], [{"width": 64, "height": 48}])
            self.assertEqual(float(metadata["format"]["duration"]), 1)
            self.assertNotIn("private", str(metadata))
            frame = media.video_frame(path, 0.5)
            self.assertEqual(frame, {"available": True, "ok": True, "width": 64, "height": 48,
                                     "rgb_sha256": hashlib.sha256(bytes(64 * 48 * 3)).hexdigest()})
            self.assertFalse(media.video_frame(path, 0.99)["ok"])
            with self.assertRaises(ValueError):
                media.video_frame(path, 1)
            probe = shutil.which("ffprobe")
            with patch.object(shutil, "which", side_effect=lambda name: probe if name == "ffprobe" else None):
                self.assertFalse(media.video_frame(path, 0)["available"])
            playlist = Path(directory) / "fake.mp4"
            playlist.write_text("ffconcat version 1.0\nfile private.mkv\nduration 1\n")
            self.assertFalse(media.ffprobe_metadata(playlist)["ok"])


if __name__ == "__main__":
    unittest.main()
