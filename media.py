"""Offline excerpt for validated local files in a fresh private directory."""
import subprocess
import time

PREPARATION_RESERVE_SECONDS=28

def admit_preparation(prepare_only, remaining_seconds):
    return not prepare_only or remaining_seconds >= PREPARATION_RESERVE_SECONDS


def fail(code):
    raise ValueError(code)


class Reader:
    def __init__(self, ffmpeg):
        self.ffmpeg=ffmpeg

    def command(self, args, deadline):
        left=deadline-time.monotonic()
        if left<=0:
            fail("cloud_media_deadline")
        subprocess.run(args,check=True,timeout=min(left,30))

    def extract_frames(self,analysis,indices,deadline):
        if len(indices)!=3 or any(type(i) is not int or i<0 for i in indices) or not indices[0]<indices[1]<indices[2]:
            fail('cloud_analysis_frame_order_invalid')
        select='+'.join(f'eq(n,{index})' for index in indices)
        self.command([self.ffmpeg,'-v','error','-nostdin','-protocol_whitelist','file,pipe','-i',str(analysis/'analysis.mp4'),
            '-vf',f"select='{select}',scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2",
            '-vsync','0','-frames:v','3','-q:v','5','-start_number','1','-y',str(analysis/'frame-%d.jpg')],deadline)
