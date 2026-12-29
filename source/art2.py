from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
L=Image.LANCZOS; OLD='work/'
# still Earth for the wait: a square of 1.25 radii each way, edges faded into the page's own dark
im=Image.open('shots/poster.png').convert('RGB'); W=im.width; k=.3556*W; im=im.crop((round(W/2-k),)*2+(round(W/2+k),)*2).resize((640,640),L)
y,x=np.mgrid[0:640,0:640]; r=np.hypot(x-319.5,y-319.5)/320; a=np.clip((1-r)/.12,0,1); rgb=np.asarray(im); Image.fromarray(np.uint8(np.dstack([rgb,a*255]))).save('out/poster.webp',quality=72,method=6)
# sharing picture
im=Image.open('shots/share1.png').convert('RGB').resize((1200,630),L); d=ImageDraw.Draw(im)
from fontTools.ttLib import TTFont
f=TTFont('pkg/jost/package/files/jost-latin-wght-normal.woff2'); f.flavor=None; f.save('out/jost.ttf')
def F(s,w): t=ImageFont.truetype('out/jost.ttf',s); t.set_variation_by_axes([w]); return t
sh=Image.new('L',im.size,0); ds=ImageDraw.Draw(sh); T=[((64,196),'Fly around the\nsolar system',F(84,560),(243,238,227),-8),((68,392),'Every planet where\nit is right now',F(38,420),(255,197,106),4)]
for p,t,q,c,sp in T: ds.multiline_text(p,t,font=q,fill=170,spacing=sp)
im.paste((2,3,8),(0,0),sh.filter(ImageFilter.GaussianBlur(14)))
for p,t,q,c,sp in T: d.multiline_text(p,t,font=q,fill=c,spacing=sp)
im.save('out/share.jpg',quality=88,optimize=True)
# icon: Saturn, drawn from its own map
N=720; m=np.asarray(Image.open('maps/saturn.jpg').convert('RGB').resize((1024,512),L)).astype(float)/255; v,u=np.mgrid[0:N,0:N]; X0=(u+.5)/N-.5; Y0=.5-(v+.5)/N; q=np.radians(18); X=(X0*np.cos(q)+Y0*np.sin(q))/.25; Y=(-X0*np.sin(q)+Y0*np.cos(q))/.25
rr=X*X+Y*Y; Z=np.sqrt(np.clip(1-rr,0,1)); t=.36; Yb=Y*np.cos(t)+Z*np.sin(t); Zb=-Y*np.sin(t)+Z*np.cos(t); lon=np.arctan2(X,Zb); lat=np.arcsin(np.clip(Yb,-1,1))
c=m[np.clip(((.5-lat/np.pi)*512).astype(int),0,511),((lon/(2*np.pi)+.5)*1024).astype(int)%1024]*np.clip(X*-.5+Y*.35+Z*.9,.12,1)[...,None]*1.3
al=(rr<1).astype(float); Q=Y/np.sin(t); D=np.sqrt(X*X+Q*Q); ring=(D>1.28)&(D<1.86)&~((D>1.6)&(D<1.65))&((Q<0)|(rr>1)); c[ring]=np.array([1,.8,.47])*.95; al[ring]=1
bg=np.array([.03,.04,.09]); out=np.clip(c*al[...,None]+bg*(1-al[...,None]),0,1); big=Image.fromarray(np.uint8(out*255)); big.resize((180,180),L).save('out/apple-touch-icon.png',optimize=True)
mk=Image.new('L',(N,N),0); ImageDraw.Draw(mk).rounded_rectangle((0,0,N-1,N-1),160,fill=255); big.putalpha(mk); big.resize((96,96),L).save('out/icon.png',optimize=True)
S=Image.new('RGB',(1200,1010),'#888'); S.paste(im,(0,0)); S.paste(big.resize((300,300)),(0,650)); i=Image.open('out/icon.png'); S.paste(i.resize((32,32),L),(320,650)); S.paste(i,(320,700),i); p=Image.open('out/poster.webp'); p.thumbnail((360,360)); S.paste(p,(500,650),p); S.save('shots/art2.png')
import os; print([(f,os.path.getsize('out/'+f)) for f in ('poster.webp','share.jpg','icon.png','apple-touch-icon.png')])