import unittest
from segment_window import Segment, pick


class WindowTest(unittest.TestCase):
    def test_short_tail(self):
        segments = [Segment(3), Segment(3), Segment(2)]
        index, start, length = pick(segments, 5.85, 7.05)
        self.assertEqual((index, start), (2, 0))
        self.assertAlmostEqual(length, 1.05)
        previous = pick(segments, 5.85, 7.05, pinned=1)
        self.assertEqual(previous[0], 1)
        self.assertAlmostEqual(previous[2], .15)

    def test_gap_is_a_boundary(self):
        segments = [Segment(3), Segment(.2, gap=True), Segment(3)]
        self.assertEqual(pick(segments, 2.8, 4)[0], 0)
        with self.assertRaises(ValueError):
            pick(segments, 2.8, 4, pinned=2)
        with self.assertRaises(ValueError):
            pick(segments, 2.95, 4)

    def test_invalid_or_tied(self):
        self.assertEqual(pick([Segment(1), Segment(1)], .5, 1.5)[0], 0)
        for bounds in [(-1, 0), (1, .9), (0, 3), (0, float('nan'))]:
            with self.assertRaises(ValueError):
                pick([Segment(3)], *bounds)


if __name__ == '__main__':
    unittest.main()
