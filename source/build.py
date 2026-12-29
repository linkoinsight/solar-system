# builds both versions: ../web/ (index.html and its files) and the one-file page beside it
import base64,hashlib,json,os,shutil,subprocess
from pathlib import Path
b=lambda p:base64.b64encode(open(p,'rb').read()).decode(); rd=lambda p:open(p,encoding='utf-8-sig').read()
OUT=Path('..'); WEB=OUT/'web'; WEB.mkdir(exist_ok=True); FONT='pkg/jost/package/files/jost-latin-wght-normal.woff2'
subprocess.check_call(['pkg/esbuild/package/esbuild.exe','src/main.js','--bundle','--minify','--format=iife','--target=es2020','--alias:three='+os.path.abspath('pkg/three/package/build/three.module.js').replace('\\','/'),'--outfile=out/app.js','--charset=ascii','--legal-comments=inline','--log-level=warning'])
js=rd('out/app.js'); stars='window.STARS='+open('out/stars.json').read()+';\n'
page=rd('src/page.html'); U='https://linkoinsight.github.io/solar-system/'
T='Fly Around the Solar System - True Scale, Right Now'; D='Real sizes, real distances, every planet where it is right now. Free in your browser: open and fly.'
maps=sorted(p for p in os.listdir('maps') if p.endswith(('.jpg','.webp','.png'))); small=sorted(os.listdir('maps/s')); th=sorted(os.listdir('out/th'))
poster='data:image/webp;base64,'+b('out/poster.webp') if os.path.exists('out/poster.webp') else 'data:,'
def fill(s,R):
    for k,v in R.items():
        assert s.count(k)==1,(k,s.count(k)); s=s.replace(k,v)
    return s
# licences
three=rd('pkg/three/package/LICENSE').strip(); jost=rd('pkg/jost/package/LICENSE').strip(); bsd=rd('src/d3-celestial-LICENSE.txt').strip()
lic='\n\n'.join(['Fly around the solar system: licences of the work of others that is used here','='*78+'\nthree.js (https://threejs.org/), MIT\n'+'='*78,three,'='*78+'\nd3-celestial (https://github.com/ofrohn/d3-celestial), star data, BSD 3-Clause\n'+'='*78,bsd,'='*78+'\nJost (https://github.com/indestructible-type/Jost), SIL Open Font License 1.1\n'+'='*78,jost,
'='*78+'\nPictures\n'+'='*78,'Maps of the Sun, the planets, our Moon, Saturn\'s rings and the Milky Way: Solar System Scope (INOVE), https://www.solarsystemscope.com/textures/, Creative Commons Attribution 4.0 International, https://creativecommons.org/licenses/by/4.0/ - resized and colour-adjusted.\n\nMaps of the other moons and Pluto: Courtesy NASA/JPL-Caltech, NASA 3D Resources, PIA11707, PIA18435, PIA18668 (with Johns Hopkins APL, SwRI, LPI and SSI) - resized, some tinted, gaps filled in. Not endorsed by NASA.'])+'\n'
# ---- web
for x in ('maps','small'): shutil.rmtree(WEB/x,ignore_errors=True); (WEB/x).mkdir()
shutil.rmtree(WEB/'menu',ignore_errors=True); (WEB/'menu').mkdir()
for f in maps: shutil.copyfile('maps/'+f,WEB/'maps'/f)
for f in small: shutil.copyfile('maps/s/'+f,WEB/'small'/f)
for f in th: shutil.copyfile('out/th/'+f,WEB/'menu'/f)
shutil.copyfile(FONT,WEB/'jost.woff2'); (WEB/'licenses.txt').write_text(lic,encoding='utf-8',newline='\n')
for f in ('share.jpg','icon.png','apple-touch-icon.png'):
    if os.path.exists('out/'+f): shutil.copyfile('out/'+f,WEB/f)
name=lambda f:f.rsplit('.',1)[0]
tex={name(f):'maps/'+f for f in maps}; sm={name(f):'small/'+f for f in small}
app=stars+'window.TEX='+json.dumps(tex)+';window.TEXS='+json.dumps(sm)+';window.TH='+json.dumps({name(f):'menu/'+f for f in th})+';\n'+js
(WEB/'app.js').write_text(app,encoding='utf-8',newline='\n'); v=hashlib.sha1(app.encode()).hexdigest()[:8]
first=[sm.get(k,tex[k]) for k in ('earth','sky','night','clouds')]
head=f'''<link rel="canonical" href="{U}"><link rel="icon" type="image/png" href="icon.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="preload" href="jost.woff2" as="font" type="font/woff2" crossorigin>
<meta property="og:type" content="website"><meta property="og:url" content="{U}"><meta property="og:title" content="{T}"><meta property="og:description" content="{D}"><meta property="og:image" content="{U}share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Earth at night with its city lights. Every planet where it is right now.">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{T}"><meta name="twitter:description" content="{D}"><meta name="twitter:image" content="{U}share.jpg"><meta name="twitter:image:alt" content="Earth at night with its city lights. Every planet where it is right now.">
'''
pre='window.PRE={};if(location.hash.length<2)'+json.dumps(first)+'.forEach(function(u){var p=fetch(u).then(function(r){if(!r.ok)throw r.status;return r.blob()});p.catch(function(){});PRE[u]=p});'
pre+='if(location.protocol==="file:")addEventListener("DOMContentLoaded",function(){var d=document.createElement("div");d.style.cssText="position:fixed;z-index:8;left:0;right:0;top:0;padding:10px 20px;background:#ffc56a;color:#1a1205;text-align:center";d.textContent="This is the version for the web: opened from a folder it has no pictures of the planets. To see it here, open Fly around the solar system.html.";document.body.append(d)});'
s=fill(page,{'__HEAD__':head,'__FONT__':'jost.woff2','__PRE__':pre,'__POSTER__':poster,'__LIC__':'<a href="licenses.txt">Full licences</a>','__SCRIPTS__':f'<script defer src="app.js?v={v}" onerror="FAIL()"></script>'})
(WEB/'index.html').write_text(s,encoding='utf-8',newline='\n')
# ---- one file
uri=lambda p:'data:image/'+{'jpg':'jpeg','png':'png','webp':'webp'}[p.rsplit('.',1)[1]]+';base64,'+b(p)
icon='<link rel="icon" type="image/png" href="'+uri('out/icon.png')+'">' if os.path.exists('out/icon.png') else ''
esc=lic.replace('&','&amp;').replace('<','&lt;')
one=stars+'window.TEX='+json.dumps({name(f):uri('maps/'+f) for f in maps})+';window.TH='+json.dumps({name(f):uri('out/th/'+f) for f in th})+';'
s=fill(page,{'__HEAD__':icon,'__FONT__':'data:font/woff2;base64,'+b(FONT),'__PRE__':'','__POSTER__':poster,'__LIC__':'<details><summary>Full licences</summary><pre style="white-space:pre-wrap;font-size:12px;margin-top:8px">'+esc+'</pre></details>','__SCRIPTS__':'<script>'+one+'</script><script>'+js.replace('</script','<\\/script')+'</script>'})
f=OUT/'Fly around the solar system.html'; f.write_text(s,encoding='utf-8',newline='\n')
print('web',sum(p.stat().st_size for p in WEB.rglob('*') if p.is_file()),'one file',f.stat().st_size,'index',(WEB/'index.html').stat().st_size,'app',len(app),'first pictures',sum((WEB/x).stat().st_size for x in first))