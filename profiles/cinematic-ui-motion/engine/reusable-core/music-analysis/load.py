"""Any sound file as float stereo. WAV files need nothing else; for the rest name an ffmpeg with --ffmpeg, FFMPEG=, or have one on the path."""
import os, shutil, subprocess
from pathlib import Path
import numpy as np, scipy.io.wavfile as wf
from scipy import signal as ss

def ffmpeg(given=None):
    here = [Path(given)] if given else [Path(os.environ['FFMPEG'])] if os.environ.get('FFMPEG') else [Path('node_modules/ffmpeg-static') / n for n in ('ffmpeg.exe', 'ffmpeg')]
    f = next((p for p in here if p.is_file()), None) or shutil.which('ffmpeg'); return str(f) if f else None
def load(path, sr=48000, channels=2, tool=None):
    tool = ffmpeg(tool)
    if tool: x = np.frombuffer(subprocess.run([tool, '-v', 'error', '-i', str(path), '-vn', '-ac', str(channels), '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); return x.reshape(-1, channels).astype(float)
    if Path(path).suffix.lower() != '.wav': raise SystemExit('Without ffmpeg only WAV files can be read.')
    r, x = wf.read(path); x = x / {'int16': 2 ** 15, 'int32': 2 ** 31}.get(x.dtype.name, 1) if x.dtype.kind == 'i' else x.astype(float); x = x[:, None] if x.ndim == 1 else x
    if r != sr: g = np.gcd(r, sr); x = ss.resample_poly(x, sr // g, r // g, axis=0)
    return x.mean(1, keepdims=True) if channels == 1 else (x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, 1))
def end_of_sound(x, sr=48000):
    """The song ends where its sound ends, not where the file does."""
    e = np.sqrt((x[:len(x) // 480 * 480] ** 2).mean(1).reshape(-1, 480).mean(1)); return (int(np.where(e > 1e-3)[0][-1]) + 1) * 480 / sr
