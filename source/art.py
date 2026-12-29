# the still Earth shown while loading, the sharing picture and the icons, all from the page itself
from kit import *
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,math,base64
OLD='work/'
HIDE="document.querySelectorAll('.ui,#labels,#start,#wait,#joy,#fly,#back').forEach(e=>e.style.display='none')"
with sync_playwright() as p:
    u=serve(); b=launch(p)
    g=page(b,800,800); g.add_init_script('window.__cap=4096'); g.goto(u); g.wait_for_selector('body.ready',timeout=60000); g.wait_for_function('__s.slots.filter(s=>s.b&&s.b.id==="earth").every(s=>s.lvl===2)',timeout=60000); g.evaluate(HIDE)
    g.evaluate("()=>{window.__hold=true;const s=__s;s.vis('stars',false);s.vis('sky',false);s.pr=1.5;s.st.shift=0;s.st.up=0;for(const b of s.B)if(b.o)b.o.visible=false}"); g.wait_for_timeout(500)
    # window 800 square: Earth's centre shifted as on the first page; put it back in the middle
    d=g.evaluate("()=>{const s=__s;s.st.started=true;s.st.lines=false;document.querySelector('#card').hidden=true;s.draw(9,1);s.draw(9,1);const c=document.querySelector('#c');return [c.toDataURL('image/png'),c.width,s.dock]}")
    open(SH+'poster.png','wb').write(base64.b64decode(d[0].split(',')[1])); print(d[1:]); g.context.close()
    # sharing picture: India and east Asia at night, or whatever is under a view of the night side with most lights
    im=Image.open(OLD+'tex/8k_earth_nightmap.jpg').convert('RGB').resize((4096,2048),Image.LANCZOS); im.save(SH+'night4k.jpg',quality=90)
    g=page(b,1200,630); g.route('**/maps/night.jpg',lambda r:r.fulfill(path=SH+'night4k.jpg',content_type='image/jpeg')); g.add_init_script('window.__cap=4096'); g.goto(u); g.wait_for_selector('body.ready',timeout=60000); g.wait_for_function('__s.slots.filter(s=>s.b&&s.b.id==="earth").every(s=>s.lvl===2)',timeout=60000); g.evaluate(HIDE)
    for k,(date,az,el) in enumerate((('2026-12-30T21:30:00Z',128,24),('2026-12-30T19:00:00Z',128,26),('2026-12-30T04:30:00Z',125,30))):
        d=g.evaluate('''([date,az,el])=>{window.__hold=true;const s=__s,D=Math.PI/180;s.st.started=true;s.st.lines=false;s.st.hideNames=true;s.now=Date.parse(date);s.step(1e-6);s.st.mode='orbit';s.st.tgt=s.st.ref=s.ix.earth;const e=s.B[s.ix.earth],l=Math.hypot(...e.p),S=e.p.map(v=>-v/l),a=az*D,c=Math.cos(a),n=Math.sin(a);let v=[S[0]*c+S[2]*n,0,-S[0]*n+S[2]*c];const r=e.r*3.05;s.st.off=[v[0]*Math.cos(el*D)*r,Math.sin(el*D)*r,v[2]*Math.cos(el*D)*r];const f=s.st.off.map(x=>-x/r);s.st.yaw=Math.atan2(-f[0],-f[2]);s.st.pit=Math.asin(f[1]);s.st.bank=0;s.pr=2;s.st.started=false;for(let i=0;i<60;i++)s.draw(.2,1);const x=document.querySelector('#c');return x.toDataURL('image/png')}''',[date,az,el]); open(SH+f'share{k}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print(g.errs); b.close()