"""Suggest a route and invalidated preview intervals. No rendering or file writes."""
import re,unicodedata,sys,json,argparse
def norm(s):
 return ' '.join(re.findall('[a-z0-9]+',unicodedata.normalize('NFKD',s.lower().replace('\u0131','i')).encode('ascii','ignore').decode()))
def route(s):
 s=norm(s)
 def has(pattern):return bool(re.search(r'\b(?:'+pattern+r')\b',s))
 if has(r'prompt|brief yaz|fikir ver|only advice'):return ['BRIEF']
 if has(r'nasil olmus|critique|review only|compare only|sadece incele|analiz et|incele') and not has(r'yap|uret|duzelt|render|build|create|fix|hazirla|revize et'):return ['QC']
 if has(r'(?:sadece|yalnizca|only) (?:sesi?\w*|muzik\w*|sfx|audio|mix|whoosh\w*|efektleri)|audio only|sound only|mix only|sfx paketi|goruntuye dokunma|mute audio') or (has(r'whoosh\w*|w[ou]+sh\w*') and has(r'azalt|kis|reduce|lower') and not has(r'gecis\w*|renk\w*|picture|visuals|tipografi|hizlandir')):return ['SOUND']
 ui=has(r'ui|arayuz\w*|uygulama\w*|onboarding|saas|run club|dashboard|app|user interface')
 sport=has(r'nike|adidas|kosu\w*|sprint\w*|fitness|sport\w*|sporcu\w*|basketbol|training')
 product=has(r'ayakkabi\w*|kulaklik\w*|parfum\w*|sneakers?|headphones?|urun\w*|product|shoes?|iphone\w*|watch|hardware|camera|kamera')
 artist=has(r'scenepack\w*|fan edit|konser\w*|artist edit|travis scott edit\w*|concert|sanatci\w*|performans edit\w*')
 typ=has(r'tipografi\w*|typography|lyrics?|kinetik|kinetic type')
 if ui:r=['UI']
 elif artist:r=['ARTIST']
 elif sport:r=['SPORT']
 elif product:r=['PRODUCT']
 elif typ:r=['TYPE']
 elif has(r'discord|spotify|netflix|pinterest|instagram|youtube|notion|figma|whatsapp|airbnb'):r=['UI']
 else:r=['DIRECTOR']
 if sport and not ui and 'SPORT' not in r:r.append('SPORT')
 if product or (r[0]=='SPORT' and has(r'nike|adidas')):r.append('PRODUCT') if 'PRODUCT' not in r else None
 if typ and 'TYPE' not in r:r.append('TYPE')
 if has(r'reels?|tiktok|shorts|9 16|dikey|vertical'):r.append('SOCIAL')
 return r
def plan(brief,total,changes=(),handles=6,global_change=False,mode='auto'):
 if total<=0 or handles<0:raise ValueError('positive length, nonnegative handles')
 r=route(brief)
 if mode!='auto':r=[mode.upper()]
 if r[0] in ('QC','BRIEF','SOUND'):
  if global_change or changes:raise ValueError('scope conflict: use --mode visual for picture changes')
  return dict(routes=r,action={'QC':'inspect','BRIEF':'text','SOUND':'audio-only'}[r[0]],frames=0,ranges=[])
 spans=[]
 for pair in changes:
  a,b=map(int,pair.split(':'))
  if not 0<=a<=b<total:raise ValueError('outside composition')
  spans.append((max(0,a-handles),min(total-1,b+handles)))
 if global_change or not spans:spans=[(0,total-1)]
 merged=[]
 for a,b in sorted(spans):
  if merged and a<=merged[-1][1]+1:merged[-1][1]=max(b,merged[-1][1])
  else:merged.append([a,b])
 return dict(routes=r,action='invalidation-only',frames=sum(b-a+1 for a,b in merged),ranges=merged)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('brief');p.add_argument('total',type=int);p.add_argument('changes',nargs='*');p.add_argument('--handles',type=int,default=6);p.add_argument('--global-change',action='store_true');p.add_argument('--mode',choices=['auto','sound','qc','brief','visual'],default='auto')
 try:print(json.dumps(plan(**vars(p.parse_args()))))
 except ValueError as e:p.error(str(e))

