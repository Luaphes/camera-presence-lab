"""An offline example of picking one verified segment. No media URLs or IO."""
from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class Segment:
    seconds: float
    gap: bool = False


def pick(segments, start, end, *, pinned=None):
    """Return segment index, local start and length, all in the original window."""
    if not (isfinite(start) and isfinite(end) and 0 <= start < end and end-start <= 1.200001):
        raise ValueError('invalid window')
    if pinned is not None and (type(pinned) is not int or pinned < 0):
        raise ValueError('invalid pin')
    offset = 0
    best = None
    for index, segment in enumerate(segments):
        if not isfinite(segment.seconds) or segment.seconds <= 0:
            raise ValueError('invalid segment')
        left = max(offset, start)
        right = min(offset + segment.seconds, end)
        length = right - left
        if length > 0 and segment.gap:
            break
        if length >= .12 and (pinned is None or pinned == index):
            if best is None or length > best[2] + 1e-6:
                best = (index, left - offset, length)
        offset += segment.seconds
        if offset >= end:
            break
    if best is None:
        raise ValueError('no matching segment')
    return best
