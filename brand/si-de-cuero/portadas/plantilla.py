import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
B='/home/claude/mbm-web/brand/si-de-cuero/'
AND='/usr/share/fonts/truetype/google-fonts/ofl/anton/'; AN=AND+[f for f in os.listdir(AND) if f.endswith('.ttf')][0]
W,H=3840,2160
CREMA=(254,248,228); NAR=(248,147,10); OSC=(26,11,2)
def F(s): return ImageFont.truetype(AN,s)
def capa(l1,l2):
    c=Image.new('RGBA',(W,H),(0,0,0,0))
    def txt(s,f,fill,x,y,stroke):
        sh=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(sh).text((x+18,y+22),s,font=f,fill=(0,0,0,170),stroke_width=stroke,stroke_fill=(0,0,0,170))
        c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
        ImageDraw.Draw(c).text((x,y),s,font=f,fill=fill,stroke_width=stroke,stroke_fill=OSC)
    f1=F(300); f2=F(560)
    txt(l1,f1,CREMA,150,1050,16)
    txt(l2,f2,NAR,140,1330,22)
    logo=Image.open(B+'SiDeCuero_logo_transparente_letras_claras.png').convert('RGBA')
    lh=620; logo=logo.resize((int(logo.width*lh/logo.height),lh),Image.LANCZOS)
    c.alpha_composite(logo,(W-logo.width-120,110))
    return c
cap=capa('ANTES DEL CUERO…','EL CHUCHO')
cap.save('SiDeCuero_portada_capa_texto_logo_4K.png')
# vista previa sobre fondo oscuro tipo escena
bg=Image.new('RGBA',(W,H),(40,22,12,255))
g=Image.new('L',(W,H),0); ImageDraw.Draw(g).ellipse((1100,200,3300,2400),fill=255); g=g.filter(ImageFilter.GaussianBlur(300))
bg.paste(Image.new('RGBA',(W,H),(150,70,25,255)),(0,0),g)
bg.alpha_composite(cap); bg.convert('RGB').resize((1280,720),Image.LANCZOS).save('vista_1280.jpg',quality=92)
bg.convert('RGB').resize((320,180),Image.LANCZOS).save('vista_movil_320.jpg',quality=92)
