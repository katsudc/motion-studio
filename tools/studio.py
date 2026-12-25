import sys,re,json,wave,array,math,hashlib,os,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
if __package__:
 from .plan import route
else:
 from plan import route
def align(path,cue,speed=1.0):
 if not math.isfinite(cue) or cue<0 or not math.isfinite(speed) or speed<=0:raise ValueError('cue/speed')
 with wave.open(str(path)) as w:
  sr=w.getframerate();ch=w.getnchannels();width=w.getsampwidth()
  raw=w.readframes(w.getnframes())
 if width==3:a=array.array('i',(int.from_bytes(raw[i:i+3],'little',signed=True) for i in range(0,len(raw),3)))
 elif width==2:
  a=array.array('h',raw)
  if sys.byteorder!='little':a.byteswap()
 else:raise ValueError('use PCM16/24 WAV')
 peak=max(map(abs,a),default=0)
 if peak==0:raise ValueError('silent')
 step=max(1,sr//500)*ch
 peaks=[max(map(abs,a[j:j+step])) for j in range(0,len(a),step)]
 k=max(range(len(peaks)),key=lambda i:peaks[i]-(peaks[i-1] if i else 0))
 j=next(i for i in range(k*step,min(len(a),(k+1)*step)) if abs(a[i])>=peaks[k]*.4)
 offset=(j//ch)/sr;start=cue-offset/speed
 return dict(estimatedAttack=offset,placeSeconds=max(0,start),trimSourceSeconds=max(0,-start*speed))
def ff(*args):
 return subprocess.check_output([os.getenv('FFMPEG','ffmpeg'),'-v','error','-nostdin','-n',*map(str,args)])
def diff(a,b,t,out):
 def grab(f):return ff('-i',f,'-ss',t,'-frames:v',1,'-vf','scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2','-pix_fmt','rgb24','-f','rawvideo','-')
 x,y=grab(a),grab(b)
 if not len(x)==len(y)==480*270*3:raise ValueError('frame unavailable')
 z=bytes(abs(i-j) for i,j in zip(x,y));boost=bytes(min(255,i*5) for i in z)
 with open(out,'xb') as f:
  f.write(b'P6\n1440 270\n255\n')
  for j in range(0,len(x),1440):f.write(x[j:j+1440]+y[j:j+1440]+boost[j:j+1440])
 return {'meanRGBerror':sum(z)/len(z)}
def main(cmd,*args):
 if cmd=='route':return route(' '.join(args))
 if cmd=='align':return align(args[0],*map(float,args[1:]))
 if cmd=='diff':return diff(*args)
 if cmd=='sheet':
  path,seconds,out=args
  ff('-i',path,'-vf',f'fps=12/{float(seconds)}:start_time=0,scale=320:180:force_original_aspect_ratio=decrease,pad=320:180:(ow-iw)/2:(oh-ih)/2,tile=4x3','-frames:v',1,out)
  if not Path(out).is_file():raise ValueError('no sheet')
  return out
 if cmd=='find':
  root=ROOT/'library/visual';items=json.loads((root/'index.json').read_text());hits=[]
  for item in items:
   path=item.get('path') or ''
   if all(q.lower() in str(item).lower() for q in args):hits.append((not (root/(path+'.txt')).is_file(),path,item['title']))
  return [{'path':b,'title':c,'local':not a} for a,b,c in sorted(hits)[:8]]
 if cmd=='verify':
  m=json.loads((ROOT/'manifest.json').read_text())
  for f,h in m.items():
   if hashlib.sha256((ROOT/f).read_bytes()).hexdigest()!=h:raise ValueError(f)
  return {'verified':len(m)}
 raise ValueError('route | align | sheet | diff | find | verify')
if __name__=='__main__':print(json.dumps(main(*sys.argv[1:]),indent=2))
