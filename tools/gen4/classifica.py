"""Separa as peças do FireRed de Kanto de fora em tipos, pela cor e pela
colisão. O resultado (tipos.json) é conferido olhando as folhas de cada tipo
e corrigido em CORRECOES."""
import sys, os, json, colorsys
from collections import Counter
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
import fr_dados as F
from folha_pecas import coleta

CORRECOES = {}   # chave -> tipo, preenchido olhando as folhas

def classe_cor(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    h *= 360
    if v < 0.25: return "escuro"
    if s < 0.15: return "cinza" if v < 0.85 else "branco"
    if 70 <= h < 170:
        if v < 0.5: return "verde_esc"
        if s < 0.3: return "menta"
        return "verde"
    if 170 <= h < 260: return "azul"
    if 35 <= h < 70: return "amarelo"
    if 15 <= h < 35: return "marrom" if v < 0.75 else "areia"
    return "vermelho"

def features(img):
    c = Counter()
    for p in img.getdata():
        if p[3] < 128: continue
        c[classe_cor(*p[:3])] += 1
    n = sum(c.values()) or 1
    return {k: v / n for k, v in c.items()}

def tipo(k, f, bloq, sec):
    if k in CORRECOES: return CORRECOES[k]
    g = lambda n: f.get(n, 0)
    if bloq:
        if g("verde_esc") + g("verde") > 0.55 and g("verde_esc") > 0.2: return "arvore"
        if g("marrom") + g("areia") > 0.5: return "barranco"
        if sec: return "predio"
        if g("azul") > 0.5: return "agua"
        return "coisa"
    if g("amarelo") + g("areia") > 0.4: return "terra"
    if g("menta") > 0.4: return "caminho"
    if g("cinza") + g("branco") > 0.5: return "calcada"
    if g("vermelho") > 0.15: return "flor"
    if g("azul") > 0.5: return "agua"
    return "grama"

if __name__ == "__main__":
    c, ex, blk, mapas = coleta()
    tipos = {}
    for k in c:
        f, mid = ex[k]
        fe = features(F.desenho(mapas[f], mid))
        tipos[k] = tipo(k, fe, blk[k] > c[k] / 2, not k.startswith("P"))
    json.dump(tipos, open("tools/gen4/tipos.json", "w"), indent=0)
    print(Counter(tipos.values()))
    # folhas por tipo
    S = sys.argv[1]
    for t in set(tipos.values()):
        ks = sorted([k for k in tipos if tipos[k] == t], key=lambda k: -c[k])[:256]
        Z, COL = 32, 16
        rows = (len(ks) + COL - 1) // COL
        im = Image.new("RGB", (COL * (Z + 2), rows * (Z + 2)), (255, 0, 255))
        for i, k in enumerate(ks):
            fo, mid = ex[k]
            im.paste(F.desenho(mapas[fo], mid).resize((Z, Z), Image.NEAREST).convert("RGB"),
                     ((i % COL) * (Z + 2), (i // COL) * (Z + 2)))
        im.save(f"{S}/tipo_{t}.png")
        json.dump(ks, open(f"{S}/tipo_{t}.json", "w"))
