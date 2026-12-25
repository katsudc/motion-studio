"""Motion design compiler. Python 3.9+, standard library only."""
import json,re,sys
from pathlib import Path

def require(ok,msg):
    if not ok: raise ValueError(msg)

def lum(c):
    rgb=[int(c[i:i+2],16)/255 for i in (1,3,5)]
    return sum(w*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
               for v,w in zip(rgb,(.2126,.7152,.0722)))

def compile_design(d):
    q=lambda v: json.dumps(v,ensure_ascii=False)
    fields=['brand','evidence','promise','signature','avoid','font','anchor','payoff','sound']
    for k in fields:
        require(isinstance(d[k],str) and d[k].strip() and '\n' not in d[k],k+' required')
    c=d['colors']
    for k in ('canvas','surface','ink','muted','accent','onAccent'):
        require(re.fullmatch('#[0-9a-fA-F]{6}',c[k]),k+' needs #RRGGBB')
    require(set(c)==set('canvas surface ink muted accent onAccent'.split()),'invalid palette keys')
    for a,b in [('ink','canvas'),('muted','canvas'),('ink','surface'),('muted','surface'),('onAccent','accent')]:
        x,y=sorted((lum(c[a]),lum(c[b])))
        ratio=(y+.05)/(x+.05)
        require(ratio>=4.5,f'{a}/{b}: {ratio:.2f} below 4.5')
    for k in ['unit','radius','margin','display','body','weight']:
        require(type(d[k])==int and d[k]>=(0 if k=='radius' else 1),k+' invalid')
    require(d['display']>d['body'] and d['weight']<=1000,'invalid type hierarchy')
    lines=['---','version: alpha','name: '+q(d['brand']),'colors:']
    lines += ['  '+k+': '+q(v) for k,v in sorted(c.items())]
    lines+=['typography:']
    for role in ['display','body']:
        lines+=['  '+role+':','    fontFamily: '+q(d['font']),'    fontSize: '+str(d[role])+'px','    fontWeight: '+str(d['weight'] if role=='display' else 400)]
    lines+=['---','','# '+d['brand'],'','## Layout', 'Spacing unit {unit}px; outer margin {margin}px; radius {radius}px at master size.'.format(**d)]
    for k in fields[1:]:
        lines+=['','## '+k.title(),d[k]]
    ts='export const design = '+json.dumps(d,indent=2,ensure_ascii=False,sort_keys=True)+' as const;\n'
    return {'DESIGN.md':'\n'.join(lines)+'\n','design.ts':ts}

def main():
    mode,filename=sys.argv[1:]
    require(mode in ('build','check'),'use build or check')
    p=Path(filename)
    data=compile_design(json.loads(p.read_text(encoding='utf-8-sig')))
    for name,content in data.items():
        dest=p.parent/name
        if mode=='check': require(dest.read_text(encoding='utf8')==content,'drift: '+name)
        else: require(not dest.exists(),'refusing overwrite: '+name)
    if mode=='build':
        for name,content in data.items():
            with (p.parent/name).open('x',encoding='utf8',newline='\n') as f: f.write(content)
    print('PASS',mode,'5 contrast pairs; DESIGN.md + design.ts')
if __name__=='__main__':
    try: main()
    except (ValueError,KeyError,TypeError,OSError) as e: sys.exit('FAIL '+str(e))
