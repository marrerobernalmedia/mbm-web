# Rótulo (lower third) oficial de Si de Cuero se Trata — canon del tráiler, calibrado 10-dic-2026.
# Uso: python3 rotulo_si_de_cuero.py "NOMBRE" "CARGO" oscuro|rojo   -> <slug>_4K_alfa.mov (ProRes 4444, 5 s)
#      añadir: prev [fondo.png] para una imagen de prueba (rot3_prev.jpg)
# oscuro = cueristas y Roast Master (26,11,2) · rojo = el cueriado (178,11,21)
import sys, subprocess, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
O=os.path.dirname(os.path.abspath(__file__))+'/'
NOMBRE=sys.argv[1]; CARGO=sys.argv[2]; COLOR=sys.argv[3]; PREV='prev' in sys.argv
W,H=3840,2160; FPS=30; DUR=5.0
S=H/903.0   # medidas tomadas del fotograma de 1597x903 del tráiler
AND='/usr/share/fonts/truetype/google-fonts/ofl/anton/'
AN=AND+[f for f in os.listdir(AND) if f.endswith('.ttf')][0]
BAR={'rojo':(178,11,21),'oscuro':(26,11,2)}[COLOR]
NAR=(248,147,10); CREMA=(254,248,228); TXTL=(26,11,2)
SOMBRA=(70,3,8) if COLOR=='rojo' else (0,0,0)

def font_for_cap(cap_px):
    lo,hi=10,800
    while hi-lo>1:
        m=(lo+hi)//2; b=ImageFont.truetype(AN,m).getbbox('H')
        if b[3]-b[1]>cap_px: hi=m
        else: lo=m
    return ImageFont.truetype(AN,lo)
fN=font_for_cap(107*S); fC=font_for_cap(45*S)
def s(v): return int(round(v*S))

# geometría (coordenadas del fotograma de referencia)
NX=80; BAR_T=588; BAR_B=778; STR_B=791; LAB_T=527; LAB_B=591; LX=51; LPAD=21; SLANT=74
bbN=fN.getbbox(NOMBRE); nw=bbN[2]-bbN[0]
bbC=fC.getbbox(CARGO); cw=bbC[2]-bbC[0]
right_bot=s(NX)+nw+s(166)          # Dani: nombre termina en 741, barra abajo en 907
right_top=right_bot+s(SLANT)
c=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(c)
# sombra suave de la barra
sh=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(sh).polygon(
    [(0,s(BAR_T)+s(4)),(right_top+s(6),s(BAR_T)+s(4)),(right_bot+s(6),s(STR_B)+s(6)),(0,s(STR_B)+s(6))],fill=(0,0,0,120))
c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(s(5))))
d.polygon([(0,s(BAR_T)),(right_top,s(BAR_T)),(right_bot,s(BAR_B)),(0,s(BAR_B))],fill=BAR+(255,))
d.polygon([(0,s(BAR_B)),(right_bot,s(BAR_B)),(right_bot-s(SLANT*13/190),s(STR_B)),(0,s(STR_B))],fill=NAR+(255,))
# placa naranja
LW=cw+2*s(LPAD)
d.rectangle((s(LX)+s(4),s(LAB_T)+s(4),s(LX)+LW+s(4),s(LAB_B)+s(4)),fill=(26,6,7,255))
d.rectangle((s(LX),s(LAB_T),s(LX)+LW,s(LAB_B)),fill=NAR+(255,))
cy=(s(LAB_T)+s(LAB_B))/2
d.text((s(LX)+s(LPAD)-bbC[0], cy-(bbC[1]+bbC[3])/2), CARGO, font=fC, fill=TXTL)
# nombre con sombra
ny=(s(BAR_T)+s(BAR_B))/2-(bbN[1]+bbN[3])/2-s(2)
t=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(t).text((s(NX)-bbN[0]+s(3),ny+s(4)),NOMBRE,font=fN,fill=SOMBRA+(210,))
c.alpha_composite(t.filter(ImageFilter.GaussianBlur(s(1.5))))
d.text((s(NX)-bbN[0],ny),NOMBRE,font=fN,fill=CREMA)
G=c.crop((0,s(LAB_T)-s(10),right_top+s(40),s(STR_B)+s(30))); GY=s(LAB_T)-s(10); GW=G.width

def ease(x): x=min(max(x,0),1); return 1-(1-x)**3
def ein(x): x=min(max(x,0),1); return x**3
def frame(t):
    f=Image.new('RGBA',(W,H),(0,0,0,0))
    off=-(1-ease(t/0.35))*(GW+60) - ein((t-(DUR-0.3))/0.3)*(GW+60)
    if off+GW>0: f.alpha_composite(G,(int(off),GY))
    return f

slug=NOMBRE.lower().replace(' ','_')
if PREV:
    ref=Image.open(sys.argv[5]).convert('RGBA').resize((W,H)) if len(sys.argv)>5 else Image.new('RGBA',(W,H),(70,60,70,255))
    ref.alpha_composite(frame(2.0)); ref.convert('RGB').resize((1597,903)).save(O+'rot3_prev.jpg'); sys.exit()
OUT=O+f'SiDeCuero_rotulo_{slug}_4K_alfa'
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
  '-c:v','prores_ks','-profile:v','4444','-pix_fmt','yuva444p10le','-qscale:v','20',OUT+'.tmp.mov'],stdin=subprocess.PIPE)
for k in range(int(DUR*FPS)): p.stdin.write(frame(k/FPS).tobytes())
p.stdin.close(); p.wait(); os.replace(OUT+'.tmp.mov',OUT+'.mov'); print(OUT+'.mov')
