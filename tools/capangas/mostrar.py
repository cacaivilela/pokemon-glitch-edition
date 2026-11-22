"""Mostra um sprite como grade de letras (uma letra por cor), pra editar PPP."""
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGBA")
bb = im.getbbox()
x0, y0, x1, y1 = bb if len(sys.argv) < 6 else map(int, sys.argv[2:6])
letras = "kabcdefghijmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
pal = {}
linhas = []
for y in range(y0, y1):
    l = ""
    for x in range(x0, x1):
        p = im.getpixel((x, y))
        if p[3] < 128: l += "."; continue
        c = p[:3]
        if c not in pal: pal[c] = "k" if c == (0, 0, 0) and "k" not in pal.values() else letras[len(pal) + (0 if "k" in pal.values() or c == (0,0,0) else 1)]
        l += pal[c]
    linhas.append(f"{y:2d} " + l)
print("   x0=", x0)
print("\n".join(linhas))
print({v: k for k, v in pal.items()})
