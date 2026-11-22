"""Folha com as peças do FireRed usadas em Kanto de fora, numeradas, pra
classificar (árvore, casa, caminho...). Uso: folha_pecas.py <saida> <prefixo> <de> <ate>"""
import sys, json, pickle
from collections import Counter
from PIL import Image, ImageDraw
sys.path.insert(0, __import__("os").path.dirname(__file__))
import fr_dados as F

def coleta():
    K = json.load(open("assets/maps/kanto.json"))
    c, ex, blk = Counter(), {}, Counter()
    mapas = {}
    for f in F.KANTO_FORA:
        m = F.mapa(f); mapas[f] = m
        t = K[m["id"]]["tags"]
        for i, mid in enumerate(m["mids"]):
            k = F.chave(m, mid); c[k] += 1; ex.setdefault(k, (f, mid))
            if t[i] == "1": blk[k] += 1
    return c, ex, blk, mapas

if __name__ == "__main__":
    out, pref, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    c, ex, blk, mapas = coleta()
    ks = [k for k, _ in c.most_common() if (k.startswith("P") if pref == "P" else not k.startswith("P"))][a:b]
    Z, COL = 40, 16
    rows = (len(ks) + COL - 1) // COL
    im = Image.new("RGB", (COL * (Z + 4), rows * (Z + 14)), (255, 0, 255))
    d = ImageDraw.Draw(im)
    for i, k in enumerate(ks):
        f, mid = ex[k]
        t = F.desenho(mapas[f], mid).resize((Z, Z), Image.NEAREST)
        x, y = (i % COL) * (Z + 4), (i // COL) * (Z + 14)
        bg = Image.new("RGBA", (Z, Z), (255, 0, 255, 255)); bg.alpha_composite(t)
        im.paste(bg.convert("RGB"), (x, y + 12))
        bl = "#" if blk[k] > c[k] / 2 else ""
        d.text((x, y), f"{a+i}{bl}", fill=(0, 0, 0))
    im.save(out)
    json.dump(ks, open(out + ".json", "w"))
