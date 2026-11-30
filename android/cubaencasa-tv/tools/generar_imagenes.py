# Genera íconos, banner de TV (320x180 / 640x360) y pantalla de arranque de la app de Android TV de Cuba en Casa.
# Fuente: brand/cubaencasa/cubaencasa-logo-circulo.png. Correr desde android/cubaencasa-tv: python3 tools/generar_imagenes.py
from PIL import Image, ImageDraw, ImageFont
import os
R = "android/app/src/main/res"
LOGO = Image.open("../../brand/cubaencasa/cubaencasa-logo-circulo.png").convert("RGBA")
BLANCO = (255, 255, 255, 255); FONDO = (18, 12, 9, 255); AMBAR = (232, 174, 60, 255)
F = "/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf"
def font(s):
    try: return ImageFont.truetype(F, s)
    except Exception: return ImageFont.load_default()
def sobre(fondo, lado, frac):
    c = Image.new("RGBA", (lado, lado), fondo); s = int(lado * frac)
    lg = LOGO.resize((s, s), Image.LANCZOS); c.alpha_composite(lg, ((lado - s) // 2, (lado - s) // 2)); return c
D = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for d, s in D.items():
    p = f"{R}/mipmap-{d}"; os.makedirs(p, exist_ok=True)
    sobre(BLANCO, s * 4, 0.92).resize((s, s), Image.LANCZOS).save(f"{p}/ic_launcher.png")
    rd = Image.new("RGBA", (s * 4, s * 4), (0, 0, 0, 0)); m = Image.new("L", (s * 4, s * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255); rd.paste(sobre(BLANCO, s * 4, 0.92), (0, 0), m)
    rd.resize((s, s), Image.LANCZOS).save(f"{p}/ic_launcher_round.png")
    fg = int(s * 108 / 48)
    sobre((0, 0, 0, 0), fg * 2, 0.58).resize((fg, fg), Image.LANCZOS).save(f"{p}/ic_launcher_foreground.png")
def banner(w, h, path):
    k = 4; W, H = w * k, h * k
    im = Image.new("RGBA", (W, H), FONDO); dr = ImageDraw.Draw(im)
    pad = int(H * .10); s = int(H * .80)
    disco = Image.new("RGBA", (s, s), (0, 0, 0, 0)); ImageDraw.Draw(disco).ellipse((0, 0, s - 1, s - 1), fill=BLANCO)
    disco.alpha_composite(LOGO.resize((int(s * .94), int(s * .94)), Image.LANCZOS), (int(s * .03), int(s * .03)))
    im.alpha_composite(disco, (pad, (H - s) // 2))
    x = pad * 2 + s; room = W - x - pad
    def fit(t, sz):
        while sz > 6 and dr.textlength(t, font=font(sz)) > room: sz -= 1
        return font(sz)
    f1 = fit("EN CASA", int(H * .24)); f2 = fit("Lo cubano, en tu TV", int(H * .11))
    dr.text((x, H * .18), "CUBA", font=f1, fill=(255, 255, 255, 255))
    dr.text((x, H * .42), "EN CASA", font=f1, fill=AMBAR)
    dr.text((x, H * .70), "Lo cubano, en tu TV", font=f2, fill=(190, 178, 168, 255))
    im.resize((w, h), Image.LANCZOS).convert("RGB").save(path)
os.makedirs(f"{R}/drawable-xhdpi", exist_ok=True)
banner(320, 180, f"{R}/drawable/banner.png")
banner(640, 360, f"{R}/drawable-xhdpi/banner.png")
banner(1280, 720, "../../cubaencasa/tienda/tv-banner-1280x720.png")
for root, _, files in os.walk(R):
    for fn in files:
        if fn == "splash.png":
            p = os.path.join(root, fn); w, h = Image.open(p).size
            im = Image.new("RGBA", (w, h), FONDO); s = int(min(w, h) * .38)
            lg = LOGO.resize((s, s), Image.LANCZOS); im.alpha_composite(lg, ((w - s) // 2, (h - s) // 2))
            im.convert("RGB").save(p)
sobre(BLANCO, 512, 0.92).convert("RGB").save("www/icono.png")
print("ok")
