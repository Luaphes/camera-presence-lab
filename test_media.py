"""All media is synthetic and created in a disposable private directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic
import shutil
import subprocess
import unittest

from media import Reader, admit_preparation


class MediaTests(unittest.TestCase):
    def test_first_read_admission(self):
        # Apply before a claim, a preparation marker or any media fetch.
        for seconds in (0, 4, 18, 27.99):
            self.assertFalse(admit_preparation(True, seconds))
        self.assertTrue(admit_preparation(True, 28))
        self.assertTrue(admit_preparation(False, 12))  # existing receipt recovery

    def test_bad_indices_rejected_before_decode(self):
        for indices in ([1, 1, 2], [1, 5, 3], [-1, 1, 2], [False, 1, 2], [1, 2]):
            with self.assertRaisesRegex(ValueError, 'order_invalid'):
                Reader(None).extract_frames(None, indices, 0)

    def test_three_ordered_frames_in_one_pass(self):
        ffmpeg = shutil.which('ffmpeg')
        self.assertTrue(ffmpeg, 'Install FFmpeg for the synthetic video test')
        reader = Reader(ffmpeg)
        for size, rate in [('848x480', 15), ('1920x1080', 24), ('480x848', 10)]:
            with self.subTest(size=size), TemporaryDirectory() as folder:
                root = Path(folder)
                clip = root / 'analysis.mp4'
                subprocess.run([ffmpeg, '-v', 'error', '-nostdin', '-f', 'lavfi', '-i',
                                f'testsrc2=size={size}:rate={rate}:duration=1',
                                '-c:v', 'libx264', str(clip)], check=True, timeout=30)
                indices = [0, rate // 2, rate - 1]
                reader.extract_frames(root, indices, monotonic() + 30)
                for order, index in enumerate(indices, 1):
                    expected = root / f'single-{order}.jpg'
                    reader.command([ffmpeg, '-v', 'error', '-nostdin', '-i', str(clip), '-vf',
                                    f"select='eq(n,{index})',scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2",
                                    '-vsync', '0', '-frames:v', '1', '-q:v', '5', str(expected)], monotonic() + 30)
                    self.assertEqual(expected.read_bytes(), (root / f'frame-{order}.jpg').read_bytes())


if __name__ == '__main__':
    unittest.main()
