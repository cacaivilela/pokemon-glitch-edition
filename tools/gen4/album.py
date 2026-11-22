"""Álbum das peças gerais do FireRed na ordem, com o número em cada uma.
album.py <saida> <linha_de> <linha_ate>"""
import sys, os
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
import fr_dados as F
out, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
m = F.mapa(sys.argv[4] if len(sys.argv) > 4 else "Route1")
base = 0 if len(sys.argv) <= 5 else int(sys.argv[5])
Z = 48
im = Image.new("RGB", (8 * Z, (b - a) * Z), (255, 0, 255)); d = ImageDraw.Draw(im)
for r in range(a, b):
    for c in range(8):
        mid = base + r * 8 + c
        t = F.desenho(m, mid).resize((Z, Z), Image.NEAREST)
        bg = Image.new("RGBA", (Z, Z), (255, 0, 255, 255)); bg.alpha_composite(t)
        x, y = c * Z, (r - a) * Z
        im.paste(bg.convert("RGB"), (x, y))
        d.rectangle((x, y, x + 20, y + 9), fill=(255, 255, 255))
        d.text((x + 1, y - 1), str(mid - base), fill=(0, 0, 0))
im.save(out)
