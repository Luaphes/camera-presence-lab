"""Exercise sampling without any real images or network."""
import unittest
from motion_window import motion_windows, best_span, apply_choice


def sequence(times, *, clock=False, flash=False):
    frames = []
    for i, x in enumerate(times):
        data = bytearray([180 if flash and i % 2 else 20] * (160*90))
        if x is not None:
            y = 1 if clock else 45
            for line in range(y, y+8):
                data[line*160+x:line*160+x+10] = bytes([248])*10
        frames.append(data)
    return b''.join(frames)


class MotionTest(unittest.TestCase):
    def test_late_appearance(self):
        movement = [None]*9 + [20, 26, 32, 38, 44, 50]
        windows = motion_windows(sequence(movement), 3)
        start, end = best_span([dict(windows=windows, delta=0)], 3000)
        self.assertGreater(start, 1200)
        self.assertLessEqual(end, 3000)
        self.assertLessEqual(end-start, 1200)
        self.assertNotIn('identity', windows[0])

    def test_quick_exit(self):
        frames = sequence([90, 80, 70, None, None]+[None]*10)
        sample = motion_windows(frames, 3)[0]
        self.assertEqual(sample['startMs'], 0)

    def test_no_cue_when_only_clock_or_light_changes(self):
        self.assertEqual(motion_windows(sequence([1, 5, 9, 13], clock=True), 1), [])
        self.assertEqual(motion_windows(sequence([None]*6, flash=True), 1.2), [])
        self.assertEqual(motion_windows(sequence([12]*10), 2), [])
        self.assertEqual(motion_windows(b'short', 2), [])

    def test_bind_one_window_to_its_original_source(self):
        cue = motion_windows(sequence([20, 30, 40, 50, 60, 70, 80]), 1.4)
        unit = dict(duration=4, createTime=1000, sourceIndexSHA='abc')
        plan = dict(planId='a', unitId='x', reason='initial_after_watch_trigger')
        record = dict(original='a', sourceIndexSHA='abc', unitId='x',
                      parts=[dict(delta=2, windows=cue)])
        result = apply_choice(plan, record, unit, int)
        self.assertGreaterEqual(result['start'], 3000)
        self.assertLessEqual(result['end'], 5000)
        self.assertNotIn('start', plan)
        with self.assertRaises(ValueError):
            apply_choice(plan, record, dict(unit, sourceIndexSHA='changed'), int)


if __name__ == '__main__':
    unittest.main()
