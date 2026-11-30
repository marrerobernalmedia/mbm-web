# Genera los íconos y la pantalla de arranque de la app de Android de Cuba en Casa.
# Fuente: brand/cubaencasa/cubaencasa-logo-circulo.png (el logo oficial, sobre blanco).
# Correr desde android/cubaencasa: python3 tools/generar_imagenes.py
from PIL import Image, ImageDraw
import os
R = "android/app/src/main/res"
LOGO = Image.open("../../brand/cubaencasa/cubaencasa-logo-circulo.png").convert("RGBA")
BLANCO = (255, 255, 255, 255); FONDO = (18, 12, 9, 255)
def sobre(fondo, lado, frac):
    c = Image.new("RGBA", (lado, lado), fondo); s = int(lado * frac)
    lg = LOGO.resize((s, s), Image.LANCZOS); c.alpha_composite(lg, ((lado - s) // 2, (lado - s) // 2)); return c
D = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for d, s in D.items():
    p = f"{R}/mipmap-{d}"; os.makedirs(p, exist_ok=True)
    sq = sobre(BLANCO, s * 4, 0.92).resize((s, s), Image.LANCZOS)
    sq.save(f"{p}/ic_launcher.png")
    rd = Image.new("RGBA", (s * 4, s * 4), (0, 0, 0, 0)); m = Image.new("L", (s * 4, s * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255); rd.paste(sobre(BLANCO, s * 4, 0.92), (0, 0), m)
    rd.resize((s, s), Image.LANCZOS).save(f"{p}/ic_launcher_round.png")
    fg = int(s * 108 / 48)  # capa del ícono adaptable (108dp): el logo dentro de la zona segura (66dp)
    sobre((0, 0, 0, 0), fg * 2, 0.58).resize((fg, fg), Image.LANCZOS).save(f"{p}/ic_launcher_foreground.png")
# Arranque: el logo centrado sobre el fondo oscuro del sitio
for root, _, files in os.walk(R):
    for fn in files:
        if fn == "splash.png":
            p = os.path.join(root, fn); w, h = Image.open(p).size
            im = Image.new("RGBA", (w, h), FONDO); s = int(min(w, h) * .38)
            lg = LOGO.resize((s, s), Image.LANCZOS); im.alpha_composite(lg, ((w - s) // 2, (h - s) // 2))
            im.convert("RGB").save(p)
sobre(BLANCO, 512, 0.92).convert("RGB").save("www/icono.png")
print("ok")
