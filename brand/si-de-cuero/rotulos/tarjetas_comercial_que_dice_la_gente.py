import sys, math, subprocess, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
B='/home/claude/mbm-web/brand/si-de-cuero/'
O='/tmp/claude-0/-home-claude/ee77ae5d-17df-5541-bc0e-84adf0de4135/scratchpad/cuero/comercial_gente/'
os.makedirs(O,exist_ok=True)
MODE=sys.argv[1]  # prev | render
ORI=sys.argv[2]   # h | v
ONLY=sys.argv[3] if len(sys.argv)>3 else None
V=ORI=='v'
W,H=(2160,3840) if V else (3840,2160); FPS=30
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
def F(sz): return ImageFont.truetype(FONT,sz,index=1)
CREMA=(255,248,170); OLIVA=(170,165,118); CUERO=(150,78,38); CUERO2=(112,56,26); CARBON=(35,31,32); OSC=(20,16,14)
def ease(t): t=min(max(t,0),1); return 1-(1-t)**3
def inout(t): t=min(max(t,0),1); return t*t*(3-2*t)
def back(t,s=1.7): t=min(max(t,0),1); t-=1; return t*t*((s+1)*t+s)+1
def fade(t,a,b): return min(max((t-a)/(b-a),0),1)

# fondo carbón con calor arriba (igual que las transiciones del tráiler)
yy,xx=np.mgrid[0:H,0:W]
d=np.hypot((xx/W-0.5)*(1.0 if V else 1.5),(yy/H-(0.25 if V else 0.18))*(1.6 if V else 1))/0.95; tt=np.clip(1-d,0,1)**1.7
warm=np.array((92,52,24)); car=np.array(CARBON)
rgb=(car+(warm-car)*tt[...,None]).astype(np.uint8)
BG=Image.fromarray(np.dstack([rgb,np.full((H,W),255,np.uint8)]),'RGBA')
del yy,xx,d,tt,rgb

def strap(w,h,rad=None):
    rad=rad or h//2-10
    im=Image.new('RGBA',(w,h),(0,0,0,0)); dr=ImageDraw.Draw(im)
    dr.rounded_rectangle((0,0,w-1,h-1),radius=rad,fill=CUERO2+(255,),outline=(60,30,14,255),width=10)
    dr.rounded_rectangle((16,16,w-17,h-17),radius=max(rad-16,4),fill=CUERO+(255,))
    for x0 in range(50,w-60,46):
        dr.line((x0,34,x0+24,34),fill=OLIVA,width=6); dr.line((x0,h-35,x0+24,h-35),fill=OLIVA,width=6)
    return im
def textimg(s,sz,fill=CREMA,stroke=10,maxw=None):
    maxw=maxw or W-260
    while True:
        f=F(sz); bb=ImageDraw.Draw(Image.new('RGBA',(1,1))).textbbox((0,0),s,font=f,stroke_width=stroke)
        if bb[2]-bb[0]+260<=maxw or sz<40: break
        sz=int(sz*0.95); stroke=max(5,int(stroke*0.97))
    f=F(sz); dr=ImageDraw.Draw(Image.new('RGBA',(1,1))); bb=dr.textbbox((0,0),s,font=f,stroke_width=stroke)
    im=Image.new('RGBA',(bb[2]-bb[0]+40,bb[3]-bb[1]+40),(0,0,0,0))
    ImageDraw.Draw(im).text((20-bb[0],20-bb[1]),s,font=f,fill=fill,stroke_width=stroke,stroke_fill=OSC); return im
def banda(s,sz=150):
    T=textimg(s,sz,maxw=W-260-220); b=strap(T.width+220,int(T.height+110)); b.alpha_composite(T,((b.width-T.width)//2,(b.height-T.height)//2-4)); return b
def put(c,img,x,y,sc=1,al=1):
    if sc<=0.01 or al<=0: return
    im=img if abs(sc-1)<1e-3 else img.resize((max(1,int(img.width*sc)),max(1,int(img.height*sc))),Image.BILINEAR)
    if al<1: im=im.copy(); im.putalpha(im.getchannel('A').point(lambda v,al=al:int(v*al)))
    c.alpha_composite(im,(int(x-im.width/2),int(y-im.height/2)))
def glow(w,h):
    g=Image.new('RGBA',(w,h),(0,0,0,0)); gd=ImageDraw.Draw(g)
    for i in range(40,0,-1):
        r=i/40; gd.ellipse((w/2-w/2*r,h/2-h/2*r,w/2+w/2*r,h/2+h/2*r),fill=(255,214,120,int(6*(41-i)/40*2.2)))
    return g
LOGO=Image.open(B+'SiDeCuero_logo_transparente_letras_claras.png').convert('RGBA')
def logo(h): return LOGO.resize((int(LOGO.width*h/LOGO.height),h),Image.LANCZOS)
STRAPV=strap(320,H+500,rad=60).rotate(-6.5,expand=True,resample=Image.BILINEAR)
def wipe_x(p): return int(-400+(W+800)*inout(p))

def compose(t,dur,inner_fn,wipe_out=True):
    c=Image.new('RGBA',(W,H),(0,0,0,0))
    xin=wipe_x(fade(t,0.0,0.55)); out0=dur-0.6; xout=wipe_x(fade(t,out0,dur))
    m=Image.new('L',(W,H),0); dr=ImageDraw.Draw(m)
    if not wipe_out or t<out0: dr.polygon([(0,0),(xin+150,0),(xin-150,H),(0,H)],fill=255)
    else:
        dr.rectangle((0,0,W,H),fill=255); dr.polygon([(0,0),(xout+150,0),(xout-150,H),(0,H)],fill=0)
    inner=BG.copy(); inner_fn(inner,t)
    a=np.minimum(np.array(inner.getchannel('A')),np.array(m)); inner.putalpha(Image.fromarray(a))
    c.alpha_composite(inner)
    for x,on in ((xin,t<0.6),(xout,wipe_out and out0-0.05<t<dur+0.05)):
        if on: c.alpha_composite(STRAPV,(int(x-STRAPV.width/2),int(H/2-STRAPV.height/2)))
    return c

# ---------- tarjetas del comercial «¿Qué dice la gente?» (post-estreno, 17-dic-2026) ----------
G1=glow(2400,1500) if not V else glow(2000,2000)
def Y(h,v): return v if V else h
# 1) apertura: ¿QUÉ DICE LA GENTE?
L1=logo(Y(700,900)); P1=textimg('YA LO VIERON…',Y(150,140),fill=OLIVA,stroke=9)
B1=[banda('¿QUÉ DICE',Y(190,170)),banda('LA GENTE?',Y(190,170))] if V else [banda('¿QUÉ DICE LA GENTE?',200)]
def c1(cv,t):
    put(cv,G1,W/2,Y(600,1300),1,(0.6+0.12*math.sin(t*6))*fade(t,0.3,0.7))
    put(cv,L1,W/2,Y(560,1200)+math.sin(t*3)*8,back(fade(t,0.35,0.85)),fade(t,0.35,0.55))
    put(cv,P1,W/2,Y(1150,1900)+40*(1-ease(fade(t,0.55,0.95))),1,fade(t,0.55,0.85))
    for i,b in enumerate(B1): put(cv,b,W/2,Y(1550,2250)+i*330,back(fade(t,0.8+i*0.15,1.25+i*0.15),1.3),fade(t,0.8+i*0.15,0.95+i*0.15))
# 2) puente a los mejores momentos
A2=textimg('Y ESTO ES',Y(300,250),stroke=14); A2b=textimg('LO QUE VIERON…',300,stroke=14) if not V else textimg('LO QUE',250,stroke=14); A2c=textimg('VIERON…',250,stroke=14) if V else None
def c2(cv,t):
    put(cv,G1,W/2,Y(900,1800),1,(0.55+0.1*math.sin(t*5))*fade(t,0.3,0.7))
    put(cv,A2,W/2,Y(900,1700),back(fade(t,0.35,0.8),1.3),fade(t,0.35,0.5))
    put(cv,A2b,W/2,Y(1300,2060),back(fade(t,0.55,1.0),1.3),fade(t,0.55,0.7))
    if A2c: put(cv,A2c,W/2,2420,back(fade(t,0.7,1.15),1.3),fade(t,0.7,0.85))
# 3) puente al cierre: ¿LO REPETIMOS?
L3=logo(Y(700,900)); B3=banda('¿LO REPETIMOS?',Y(200,170))
def c3(cv,t):
    put(cv,G1,W/2,Y(640,1450),1,(0.6+0.12*math.sin(t*6))*fade(t,0.3,0.7))
    put(cv,L3,W/2,Y(700,1450)+math.sin(t*3)*8,back(fade(t,0.35,0.85)),fade(t,0.35,0.55))
    put(cv,B3,W/2,Y(1600,2450),back(fade(t,0.7,1.15),1.3),fade(t,0.7,0.85))
# 4) placa final: ya disponible
L4=logo(Y(760,950)); K4=textimg('CAPÍTULO 1',150,fill=OLIVA,stroke=9)
if V:
    B4=[banda('EL CUERO A',150),banda('RIGOBERTO FERRERA',150)]
    D4=[textimg('YA DISPONIBLE',170)]
    H4=[textimg('YOUTUBE · @SIDECUEROSETRATA',100,fill=OLIVA,stroke=7)]
else:
    B4=[banda('EL CUERO A RIGOBERTO FERRERA',150)]; D4=[textimg('YA DISPONIBLE',180)]
    H4=[textimg('YOUTUBE · @SIDECUEROSETRATA',110,fill=OLIVA,stroke=7)]
def c4(cv,t):
    put(cv,G1,W/2,Y(520,1000),1,(0.6+0.12*math.sin(t*6))*fade(t,0.3,0.7))
    put(cv,L4,W/2,Y(520,1000)+math.sin(t*2.5)*8,back(fade(t,0.35,0.85)),fade(t,0.35,0.55))
    put(cv,K4,W/2,Y(1040,1640)+40*(1-ease(fade(t,0.7,1.1))),1,fade(t,0.7,1.0))
    for i,b in enumerate(B4): put(cv,b,W/2,Y(1290,1930)+i*300,back(fade(t,0.9+i*0.15,1.35+i*0.15),1.3),fade(t,0.9+i*0.15,1.05+i*0.15))
    pulse=1+0.03*max(0,math.sin((t-1.8)*4))*fade(t,2,2.4)
    for i,dd in enumerate(D4): put(cv,dd,W/2,Y(1600,2620)+40*(1-ease(fade(t,1.2,1.6))),pulse,fade(t,1.2,1.5))
    for i,hh in enumerate(H4): put(cv,hh,W/2,Y(1830,2850)+i*150,1,fade(t,1.5,1.9))
# 5) app de Cuba en Casa
CEC=Image.open('/tmp/claude-0/-home-claude/ee77ae5d-17df-5541-bc0e-84adf0de4135/scratchpad/cecpresenta/logo_osc.png').convert('RGBA'); CEC=CEC.crop(CEC.getbbox())
def fitimg(im,maxw,maxh):
    s=min(maxw/im.width,maxh/im.height); return im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
if V:
    iso=CEC.crop((0,0,1423,CEC.height)); iso=iso.crop(iso.getbbox()); let=CEC.crop((1600,0,CEC.width,CEC.height)); let=let.crop(let.getbbox())
    iso=fitimg(iso,1200,700); let=fitimg(let,1200,560)
    C5=Image.new('RGBA',(max(iso.width,let.width),iso.height+80+let.height),(0,0,0,0))
    C5.alpha_composite(iso,((C5.width-iso.width)//2,0)); C5.alpha_composite(let,((C5.width-let.width)//2,iso.height+80))
else: C5=fitimg(CEC,2300,800)
M5=textimg('MÍRALO TAMBIÉN EN',130,fill=OLIVA,stroke=8)
B5=banda('BAJA LA APP GRATIS',170)
DS=textimg('DISPONIBLE EN',110,fill=OLIVA,stroke=7)
PL=[textimg('iPHONE · ANDROID',130),textimg('GOOGLE TV · AMAZON FIRE TV',130)] if V else [textimg('iPHONE · ANDROID · GOOGLE TV · AMAZON FIRE TV',120)]
URL=textimg('WWW.CUBAENCASA.COM',Y(140,150))
def c5(cv,t):
    put(cv,G1,W/2,Y(620,1250),1,(0.6+0.12*math.sin(t*6))*fade(t,0.3,0.7))
    put(cv,M5,W/2,Y(200,520)+40*(1-ease(fade(t,0.3,0.7))),1,fade(t,0.3,0.6))
    put(cv,C5,W/2,Y(700,1360)+math.sin(t*2.5)*8,back(fade(t,0.45,0.95)),fade(t,0.45,0.65))
    put(cv,B5,W/2,Y(1300,2300),back(fade(t,0.85,1.3),1.3),fade(t,0.85,1.0))
    put(cv,DS,W/2,Y(1560,2620),1,fade(t,1.15,1.45))
    for i,p in enumerate(PL): put(cv,p,W/2,Y(1730,2820)+i*200+30*(1-ease(fade(t,1.3+i*0.15,1.7+i*0.15))),1,fade(t,1.3+i*0.15,1.6+i*0.15))
    pulse=1+0.035*max(0,math.sin((t-2.2)*4))*fade(t,2.3,2.7)
    put(cv,URL,W/2,Y(1950,3300),pulse,fade(t,1.7,2.0))

# 6) puente al remate de Rigo: «no los queremos, no los necesitamos»
L6=logo(Y(700,900)); P6=[textimg('Y SI NO TE GUSTÓ…',240,stroke=12)] if not V else [textimg('Y SI NO',260,stroke=13),textimg('TE GUSTÓ…',260,stroke=13)]
def c6(cv,t):
    put(cv,G1,W/2,Y(640,1450),1,(0.6+0.12*math.sin(t*6))*fade(t,0.3,0.7))
    put(cv,L6,W/2,Y(700,1450)+math.sin(t*3)*8,back(fade(t,0.35,0.85)),fade(t,0.35,0.55))
    for i,pp in enumerate(P6): put(cv,pp,W/2,Y(1520,2350)+i*330,back(fade(t,0.7+i*0.15,1.15+i*0.15),1.3),fade(t,0.7+i*0.15,0.85+i*0.15))
CARDS=[('1_QueDiceLaGente',2.8,c1,True),('2_YEstoEsLoQueVieron',2.4,c2,True),
       ('3_LoRepetimos',2.2,c3,True),('4_PlacaFinal_YaDisponible',5.0,c4,False),
       ('5_BajaLaAppCubaEnCasa',5.0,c5,False),('6_YSiNoTeGusto',2.4,c6,True)]
TAG='vertical' if V else '4K'
for name,dur,fn,wo in CARDS:
    if ONLY and not name.startswith(ONLY): continue
    if MODE=='prev':
        tk=dur-0.3 if not wo else dur*0.6
        fr=compose(tk,dur,fn,wo); bk=Image.new('RGBA',(W,H),(0,170,60,255)); bk.alpha_composite(fr)
        bk.convert('RGB').resize((W//4,H//4)).save(O+f'prev_{TAG}_{name}.jpg'); continue
    OUT=O+f'SiDeCuero_QueDiceLaGente_{name}_{TAG}_alfa'
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
      '-c:v','prores_ks','-profile:v','4444','-pix_fmt','yuva444p10le','-qscale:v','20',OUT+'.tmp.mov'],stdin=subprocess.PIPE)
    for k in range(int(dur*FPS)): p.stdin.write(compose(k/FPS,dur,fn,wo).tobytes())
    p.stdin.close(); p.wait(); os.replace(OUT+'.tmp.mov',OUT+'.mov'); print('ok',name)
