import sys, subprocess, os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D='/tmp/claude-0/-home-claude/ee77ae5d-17df-5541-bc0e-84adf0de4135/scratchpad/cecpresenta/'
W,H,FPS,DUR=3840,2160,30,4.5
PREV=len(sys.argv)>1
src=Image.open(D+'logo_osc.png').convert('RGBA')
iso=src.crop((0,0,1423,src.height)); iso=iso.crop(iso.getbbox())
let=src.crop((1600,0,src.width,src.height)); let=let.crop(let.getbbox())
sc=1150/src.height
iso=iso.resize((int(iso.width*sc),int(iso.height*sc)),Image.LANCZOS)
let=let.resize((int(let.width*sc),int(let.height*sc)),Image.LANCZOS)
CREMA=(254,248,228); ORO=(234,176,58)
f=ImageFont.truetype('/home/claude/mbm-web/brand/si-de-cuero/fuentes/Anton-Regular.ttf',190)
txt='P R E S E N T A'
d=ImageDraw.Draw(Image.new('RGBA',(1,1))); l,t,r,b=d.textbbox((0,0),txt,font=f)
tw,th=r-l,b-t
P=Image.new('RGBA',(tw+2*520,th+60),(0,0,0,0)); pd=ImageDraw.Draw(P)
pd.text((520-l,30-t),txt,font=f,fill=CREMA+(255,))
cy=P.height//2+8
pd.rectangle((60,cy-8,460,cy+8),fill=ORO+(255,)); pd.rectangle((P.width-460,cy-8,P.width-60,cy+8),fill=ORO+(255,))
def sh(im,blur=22,op=170):
    pad=70; s=Image.new('RGBA',(im.width+2*pad,im.height+2*pad),(0,0,0,0))
    blk=Image.new('RGBA',im.size,(0,0,0,255)); blk.putalpha(im.getchannel('A').point(lambda v:int(v*op/255)))
    s.alpha_composite(blk,(pad+8,pad+14)); s=s.filter(ImageFilter.GaussianBlur(blur)); s.alpha_composite(im,(pad,pad)); return s
iso,let,P=sh(iso),sh(let),sh(P)
gap=120; totw=iso.width+let.width-140+gap
x0=(W-totw)//2; ycen=H//2-170
def ease(t): t=min(max(t,0),1); return 1-(1-t)**3
def back(t,s=1.6): t=min(max(t,0),1); t-=1; return t*t*((s+1)*t+s)+1
def fade(t,a,b): return min(max((t-a)/(b-a),0),1)
def put(c,img,cx,cy,s,al):
    if s<=0.01 or al<=0: return
    im=img.resize((max(1,int(img.width*s)),max(1,int(img.height*s))),Image.BILINEAR) if s!=1 else img
    if al<1: im=im.copy(); im.putalpha(im.getchannel('A').point(lambda v:int(v*al)))
    c.alpha_composite(im,(int(cx-im.width/2),int(cy-im.height/2)))
icx=x0+iso.width/2; lcx=x0+iso.width-70+gap+let.width/2-70
N=int(DUR*FPS); frames=[10,25,45,90,125] if PREV else range(N)
if not PREV:
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
     '-c:v','prores_ks','-profile:v','4444','-pix_fmt','yuva444p10le','-vendor','apl0',D+'tmp.mov'],stdin=subprocess.PIPE)
for k in frames:
    t=k/FPS; c=Image.new('RGBA',(W,H),(0,0,0,0))
    out=fade(t,3.9,4.5)
    a1=fade(t,0.0,0.35)*(1-out); put(c,iso,icx,ycen,back(fade(t,0.0,0.6))*(1+0.04*out),a1)
    a2=fade(t,0.45,0.8)*(1-out); put(c,let,lcx+180*(1-ease(fade(t,0.45,0.95))),ycen,1,a2)
    a3=fade(t,1.05,1.4)*(1-out); put(c,P,W/2,ycen+760+40*(1-ease(fade(t,1.05,1.5))),1,a3)
    if PREV:
        bg=Image.new('RGBA',(W,H),(70,50,35,255)); bg.alpha_composite(c); bg.convert('RGB').resize((1280,720)).save(D+f'prev_{k}.jpg',quality=85)
    else: p.stdin.write(c.tobytes())
if not PREV:
    p.stdin.close(); p.wait(); os.replace(D+'tmp.mov',D+'CubaEnCasa_presenta_4K_alfa.mov')
print('ok')
