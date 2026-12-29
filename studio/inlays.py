"""Project each SVG face through the original orthographic camera."""
from pathlib import Path
from math import sin, cos, radians
import ast,re

scene=ast.parse(Path('studio/storefront.py').read_text())
items=ast.literal_eval(next(n.value for n in scene.body if isinstance(n,ast.Assign) and n.targets[0].id=='covers'))
out=Path('public/home/inlays')
out.mkdir(exist_ok=True)
colors=dict(openai='171925',claude='ed7048',spotify='17db69',dropbox='3957ee',
            firefly='ff4335',copilot='20203b',applemusic='ff425c',youtube='ff292f',
            cursor='1c2130',notion='202333',perplexity='102e3a')
for name,(mark,_,_,_,_,roll,yaw,size,_) in items.items():
    a,b,c=map(radians,(-17,yaw,roll))
    h=.309 if mark=='firefly' else .351 if mark in ('gemini','figma') else .382
    def project(x,y):
        x,y=(x-12)*size/24,(12-y)*size/24
        y,z=y*cos(a)-h*sin(a),y*sin(a)+h*cos(a)
        x=x*cos(b)+z*sin(b)
        return (352+(x*cos(c)-y*sin(c)-.085)*704/6.71,220-(x*sin(c)+y*cos(c)+.02)*704/6.71)
    u,v=project(0,0)
    x,y=project(1,0)
    m,n=project(0,1)
    matrix=' '.join(f'{i:.6f}' for i in [x-u,y-v,m-u,n-v,u,v])
    svg=Path('public/marks',mark+'.svg').read_text()
    if mark in colors:
        svg=re.sub('fill="#[0-9a-fA-F]+"','fill="#'+colors[mark]+'"',svg)
    (out/(name+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="704" height="440" viewBox="0 0 704 440"><g transform="matrix({matrix})">'+svg.replace('<svg ','<svg width="24" height="24" ',1)+'</g></svg>')
