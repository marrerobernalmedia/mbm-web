# Secuencia completa con canal alfa del comercial post-estreno «¿Qué dice la gente?» (Si de Cuero, 17-dic-2026).
# Una sola capa: tarjetas de cuero, rótulos canon, barridos de cuero en los cortes y el cierre de Cuba en Casa
# (el mismo del comercial del #100). Debajo, Eliam pone solo los pedazos de video en los tiempos de la hoja.
# Uso: python3 secuencia_que_dice_la_gente.py h|v prev            -> hoja de contacto
#      python3 secuencia_que_dice_la_gente.py h|v render k0 k1 out -> fotogramas k0..k1 en QuickTime Animation (qtrle)
import sys, os, math, subprocess
ARGV=list(sys.argv); ORI=ARGV[1]; V=ORI=='v'
R='/home/claude/mbm-web/brand/si-de-cuero/rotulos/'
# --- tarjetas (mismo molde que tarjetas_comercial_que_dice_la_gente.py) ---
sys.argv=['x','prev',ORI,'NINGUNA']; NS={'__name__':'tarjetas'}
exec(open(R+'tarjetas_comercial_que_dice_la_gente.py').read(),NS); sys.argv=ARGV
W,H,FPS=NS['W'],NS['H'],30; compose=NS['compose']; CARD={'c1':NS['c1'],'c2':NS['c2'],'c3':NS['c3'],'c4':NS['c4'],'c6':NS['c6']}
import numpy as np
from PIL import Image, ImageDraw
# --- rótulo canon ---
def rot_img(nombre,cargo,color):
    src=open(R+'rotulo_si_de_cuero.py').read().split('slug=')[0]
    ns={'__file__':R+'rotulo_si_de_cuero.py'}; sys.argv=['x',nombre,cargo,color]; exec(src,ns); sys.argv=ARGV
    G=ns['G']; GY=ns['GY']
    if V: G=G.resize((int(G.width*0.8),int(G.height*0.8)),Image.LANCZOS); GY=int(H*0.70)
    return G,GY
def ease(x): x=min(max(x,0),1); return 1-(1-x)**3
def rot_draw(f,G,GY,t,dur):
    if t<0 or t>dur: return
    off=-(1-ease(t/0.35))*(G.width+60)-min(max((t-(dur-0.3))/0.3,0),1)**3*(G.width+60)
    if off+G.width>0:
        l=Image.new('RGBA',(W,H),(0,0,0,0)); l.paste(G,(int(off),GY)); f.alpha_composite(l)
# --- barrido de cuero en los cortes (mismo del comercial del #100) ---
CU=[(150,78,38),(255,248,170),(35,31,32)]; SWD=6
def swoosh(f,p):
    dr=ImageDraw.Draw(f)
    if V: slant=W*0.45; total=W*2.6+slant; ws=[0.2,0.14,2.0,0.14,0.2]
    else: slant=W*0.25; total=W*2.2+slant; ws=[0.18,0.12,1.6,0.12,0.18]
    x=-total+p*(total+W)
    for w,c in zip(ws,[CU[0],CU[1],CU[2],CU[1],CU[0]]):
        ww=w*W; dr.polygon([(x+slant,0),(x+ww+slant,0),(x+ww,H),(x,H)],fill=c+(255,)); x+=ww
# --- cierre de Cuba en Casa (el de ayer) ---
sys.path.insert(0,'/home/claude/comercial100/alfa'); from cierre import Cierre
CIE=Cierre(W,H,V); CIERRE_DUR=8.0
# --- guion: (tipo, etiqueta, duración, rótulo) ---
SEG=[('clip','Cap.0 0:49.5–0:56.0 · cold open «me reí porque hubo cosas que no esperaba»',6.5,None),
     ('card','c1',2.8,True),
     ('clip','Cap.0 4:24.3–4:32.0 · «se dio cuero a todo el mundo»',7.7,('LO QUE DICE LA GENTE','EL PÚBLICO','oscuro')),
     ('clip','Cap.0 1:01.3–1:10.0 · «¿a quién se le dio más cuero? Al Rubio»',8.7,None),
     ('clip','Piloto 22:41.4–22:58.8 · El Rubio: ácido fólico',17.4,('EL RUBIO','CUERISTA','oscuro')),
     ('clip','Cap.0 1:58.0–2:06.0 · «el de Rigoberto… lo que le dijo a Dani»',8.0,None),
     ('clip','Piloto 23:16.3–23:31.5 · Rigo a Dani: «hasta que el cliente se arrepiente de haber nacido»',15.2,('RIGOBERTO FERRERA','EL CUERIADO','rojo')),
     ('clip','Cap.0 2:54.0–2:58.0 · «el próximo odiado debe ser Dani»',4.0,None),
     ('clip','Cap.0 3:20.7–3:29.5 · «acabaron conmigo los caradura esos»',8.8,None),
     ('card','c2',2.4,True),
     ('clip','Piloto 3:38.5–3:46.1 · Pantera: «le hackearon la cuenta»',7.6,('CABO PANTERA','CUERISTA','oscuro')),
     ('clip','Piloto 8:43.5–8:49.0 · Dani: «lleva muchos años de carrera… y se le nota»',5.5,('DANI QUINTERO','CUERISTA','oscuro')),
     ('card','c3',2.2,True),
     ('clip','Cap.0 3:03.5–3:05.5 · «Claro, ¿cómo que no? Bienvenido sea»',2.0,None),
     ('clip','Cap.0 5:11.0–5:16.7 · «espero que sí, que sigan así»',5.7,None),
     ('card','c6',2.4,True),
     ('clip','Piloto 30:08.5–30:21.0 · Rigo: «no los queremos… no los necesitamos»',12.5,None),
     ('card','c4',5.0,False)]
IN,OUT=0.55,0.6   # la tarjeta tapa del todo desde 0,55 s y destapa en los últimos 0,6 s
TL=[]; t=0.0; prev=None
for typ,lab,dur,extra in SEG:
    if typ=='card': s=t-IN; TL.append(('card',lab,s,s+dur,extra)); t=s+dur-(OUT if extra else 0)
    else: TL.append(('clip',lab,t,t+dur,extra)); t+=dur
CIERRE=t; TOTAL=CIERRE+CIERRE_DUR; N=int(round(TOTAL*FPS))
ROTS=[]; CUTS=[]
for i,(typ,lab,s,e,extra) in enumerate(TL):
    if typ=='clip':
        if extra:
            G,GY=rot_img(*extra); st=s+(OUT if i>0 and TL[i-1][0]=='card' else 0.15); ROTS.append((G,GY,st,min(5.0,e-st-0.2)))
        if i>0 and TL[i-1][0]=='clip': CUTS.append(s)
def frame(k):
    tt=k/FPS; f=Image.new('RGBA',(W,H),(0,0,0,0))
    for G,GY,st,d in ROTS: rot_draw(f,G,GY,tt-st,d)
    for c in CUTS:
        kc=int(round(c*FPS))
        if abs(k-kc)<=SWD: swoosh(f,(k-kc+SWD)/(2*SWD))
    for typ,lab,s,e,wo in TL:
        if typ=='card' and s<=tt<e and not (lab=='c4' and tt>=CIERRE): f.alpha_composite(compose(tt-s,e-s,CARD[lab],wo))
    if tt>=CIERRE-0.3: CIE.draw(f,tt-CIERRE)
    return f
def mmss(x): return f'{int(x//60)}:{x%60:05.2f}'
if __name__=='__main__':
    if ARGV[2]=='hoja':
        for typ,lab,s,e,extra in TL: print(f'{mmss(s)} → {mmss(e)}  {"TARJETA "+lab if typ=="card" else lab}')
        print(f'{mmss(CIERRE)} → {mmss(TOTAL)}  CIERRE Cuba en Casa'); sys.exit()
    if ARGV[2]=='prev':
        step=int(ARGV[3]) if len(ARGV)>3 else 60; ims=[]
        for k in range(0,N,step):
            bg=Image.new('RGBA',(W,H),(40,120,60,255)); bg.alpha_composite(frame(k)); ims.append(bg.convert('RGB').resize((W//10,H//10)))
        cols=8; sh=Image.new('RGB',(W//10*cols,H//10*((len(ims)+cols-1)//cols)),'white')
        for i,im in enumerate(ims): sh.paste(im,((i%cols)*(W//10),(i//cols)*(H//10)))
        sh.save(ARGV[4] if len(ARGV)>4 else f'/tmp/hoja_{ORI}.jpg'); sys.exit()
    k0,k1,out=int(ARGV[3]),min(int(ARGV[4]),N),ARGV[5]
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','qtrle','-g','60',out+'.tmp.mov'],stdin=subprocess.PIPE)
    for k in range(k0,k1): p.stdin.write(frame(k).tobytes())
    p.stdin.close(); p.wait(); os.replace(out+'.tmp.mov',out); print('ok',out)
