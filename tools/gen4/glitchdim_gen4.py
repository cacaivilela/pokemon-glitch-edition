"""A GLITCH DIMENSION no estilo GEN 4 (22/nov/2026).

A fenda não é mapa do FireRed: o jogo pinta ela na hora (Assets.glitchRoom,
src/core/assets.js) a partir de `dimensionMap` (src/data/index.js). Aqui o
mesmo mapa (mesma conta, mesma semente) é montado com as peças do pacote gen 4
e depois "estragado": cores roxas/neon, quadradinhos trocados e fatias tortas.

    python3 tools/gen4/glitchdim_gen4.py
"""
import math
import os
import random
import sys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from converte import (peca, autotile, cola, ARVORE, GRAMA, AUTO, AUTO_AGUA, T, RAIZ)  # noqa: E402

DIM = {"w": 44, "h": 40, "seed": 90210, "entry": (22, 30)}
M32 = 0xFFFFFFFF


def imul(a, b):
    r = (a * b) & M32
    return r - (1 << 32) if r & 0x80000000 else r


def i32(v):
    v &= M32
    return v - (1 << 32) if v & 0x80000000 else v


def hash2(x, y, seed):
    """a MESMA conta do jogo (Math.imul / >>> do JavaScript)."""
    h = i32(imul(x, 374761393) + imul(y, 668265263) + imul(seed, i32(2654435761)))
    h = imul(h ^ ((h & M32) >> 13), 1274126177)
    return ((h ^ ((h & M32) >> 16)) & M32) / 4294967296


def blob(x, y, seed, scale):
    gx, gy = math.floor(x / scale), math.floor(y / scale)
    return sum(hash2(gx + dx, gy + dy, seed) for dx in (0, 1) for dy in (0, 1)) / 4


def mapa():
    w, h, seed = DIM["w"], DIM["h"], DIM["seed"]
    ex, ey = DIM["entry"]
    tags, terr = [], []
    for y in range(h):
        for x in range(w):
            borda = x in (0, w - 1) or y in (0, h - 1)
            t = blob(x, y, seed, 7)
            terr.append("a" if t < 0.462 else "t" if t < 0.538 else "g")
            if borda: tags.append("1"); continue
            if abs(x - ex) <= 2 and abs(y - ey) <= 2: tags.append("0"); continue
            parede = blob(x, y, seed + 77, 3) > 0.74
            mato = not parede and blob(x, y, seed + 31, 2.5) > 0.62
            tags.append("1" if parede else "2" if mato else "0")
    return w, h, tags, terr


def tinge(img, escuro, claro):
    """pinta a camada num degradê (escuro -> claro) pela claridade de cada
    pixel, esticada pra usar o degradê inteiro: a textura continua aparecendo."""
    out = img.copy()
    px = out.load()
    lums = [0.3 * r + 0.59 * g + 0.11 * b for (r, g, b, a) in out.getdata() if a]
    if not lums:
        return out
    lo, hi = min(lums), max(lums)
    hi = hi if hi > lo else lo + 1
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            t = ((0.3 * r + 0.59 * g + 0.11 * b) - lo) / (hi - lo)
            px[x, y] = tuple(int(escuro[i] + (claro[i] - escuro[i]) * t) for i in range(3)) + (a,)
    return out


def main():
    w, h, tags, terr = mapa()
    rnd = random.Random(4242)
    eh = lambda conj, arr: (lambda a, b: (arr[b * w + a] in conj) if 0 <= a < w and 0 <= b < h else True)  # noqa: E731

    chao = Image.new("RGBA", (w * T, h * T), (10, 4, 22, 255))
    # 1) terra = grama gen 4; água = água gen 4; o ar fica no escuro (o VAZIO)
    terra = Image.new("RGBA", (w * T, h * T))
    agua = Image.new("RGBA", (w * T, h * T))
    for y in range(h):
        for x in range(w):
            k = terr[y * w + x]
            if k == "t":
                terra.alpha_composite(GRAMA, (x * T, y * T))
            elif k == "g":
                autotile(agua, AUTO_AGUA, x, y, eh({"g"}, terr))
    # o ar: pedaços de chão soltos flutuando, só onde dá pra andar
    ilhas = Image.new("RGBA", (w * T, h * T))
    for y in range(h):
        for x in range(w):
            if terr[y * w + x] == "a" and tags[y * w + x] != "1":
                ilhas.alpha_composite(GRAMA, (x * T, y * T))
    chao.alpha_composite(tinge(ilhas, (12, 6, 26), (60, 30, 92)))       # roxo escuro
    # o CHÃO NORMAL é o desenho do CAIO (dev/captures/chao_glitchdim.png,
    # 80x80 = 5x5 quadradinhos), repetido lado a lado pela fenda inteira
    desenho = os.path.join(RAIZ, "dev/captures/chao_glitchdim.png")
    if os.path.exists(desenho):
        d = Image.open(desenho).convert("RGBA")
        d = d.resize((d.width * 2, d.height * 2), Image.NEAREST)   # 16px -> 32px
        ladrilho = Image.new("RGBA", (w * T, h * T))
        for yy in range(0, h * T, d.height):
            for xx in range(0, w * T, d.width):
                ladrilho.alpha_composite(d, (xx, yy))
        mascara = Image.new("L", (w * T, h * T), 0)
        for y in range(h):
            for x in range(w):
                if terr[y * w + x] in "ta":   # todo chão de andar (terra e o vazio)
                    mascara.paste(255, (x * T, y * T, x * T + T, y * T + T))
        so_terra = Image.new("RGBA", (w * T, h * T))
        so_terra.paste(ladrilho, (0, 0), mascara)
        chao.alpha_composite(so_terra)
    else:
        chao.alpha_composite(tinge(terra, (34, 16, 60), (150, 90, 210)))   # roxo
    chao.alpha_composite(tinge(agua, (6, 20, 48), (40, 140, 220)))         # azul quebrado

    # 2) 101MATO011: grama alta gen 4 em verde-água neon
    mato = Image.new("RGBA", (w * T, h * T))
    for y in range(h):
        for x in range(w):
            if tags[y * w + x] == "2":
                autotile(mato, AUTO["grass"], x, y, eh({"2"}, tags))
    chao.alpha_composite(tinge(mato, (2, 40, 36), (60, 255, 210)))

    # 3) paredes: a borda é floresta morta; os blocos corrompidos são pedras
    pedras = Image.new("RGBA", (w * T, h * T))
    arvores = Image.new("RGBA", (w * T, h * T))
    pes = []
    for y in range(h):
        for x in range(w):
            if tags[y * w + x] != "1":
                continue
            borda = x in (0, w - 1) or y in (0, h - 1)
            if borda:
                if (x % 2 == 0 and y in (h - 1, 1)) or (x in (0, w - 2) and y % 2 == 1):
                    pes.append((x, y))
                arvores.alpha_composite(peca(2 + x % 2, 3 + y % 2), (x * T, y * T))
            else:
                pedras.alpha_composite(peca(5, 11) if (x + y) % 2 else peca(5, 13 - 1), (x * T, y * T))
    for (x, y) in sorted(pes, key=lambda p: p[1]):
        cola(arvores, ARVORE, (x - 1) * T, (y - 3) * T)
    chao.alpha_composite(tinge(arvores, (16, 4, 24), (110, 40, 140)))
    # pedra com borda neon, igual ao bloco do glitch antigo
    neon = [(180, 85, 255), (0, 255, 204), (255, 0, 102)]
    for y in range(h):
        for x in range(w):
            if tags[y * w + x] == "1" and not (x in (0, w - 1) or y in (0, h - 1)):
                c = rnd.choice(neon)
                bloco = Image.new("RGBA", (T, T), (10, 4, 16, 255))
                for i in range(T):
                    for e in (2, 3, T - 4, T - 3):
                        bloco.putpixel((i, e), c + (255,)) if 2 <= i <= T - 3 else None
                        bloco.putpixel((e, i), c + (255,)) if 2 <= i <= T - 3 else None
                chao.alpha_composite(bloco, (x * T, y * T))
                chao.alpha_composite(tinge(pedras.crop((x * T, y * T, x * T + T, y * T + T)), (30, 14, 50), (200, 160, 240)),
                                     (x * T, y * T))

    # 4) o estrago: quadradinhos trocados de lugar e pontos neon
    for _ in range(90):
        x, y = rnd.randrange(1, w - 1), rnd.randrange(1, h - 1)
        a, b = x + rnd.choice((-1, 1)), y + rnd.choice((-1, 0, 1))
        if tags[y * w + x] == "1" or not (0 < a < w - 1 and 0 < b < h - 1) or tags[b * w + a] == "1":
            continue
        q = chao.crop((a * T, b * T, a * T + T, b * T + T))
        q = q.transpose(Image.FLIP_LEFT_RIGHT) if rnd.random() < 0.5 else q
        chao.paste(q, (x * T, y * T))
    px = chao.load()
    for _ in range(1400):
        x, y = rnd.randrange(w * T), rnd.randrange(h * T)
        c = rnd.choice(neon + [(255, 255, 255)])
        for dx in (0, 1):
            for dy in (0, 1):
                if x + dx < w * T and y + dy < h * T:
                    px[x + dx, y + dy] = c + (255,)

    # encolhe pra 16px e corta em fatias tortas (como o glitch antigo)
    fim = chao.resize((w * 16, h * 16), Image.NEAREST)
    for _ in range(60):
        y = rnd.randrange(fim.height)
        hh = 1 + rnd.randrange(3)
        faixa = fim.crop((0, y, fim.width, y + hh))
        fim.paste(faixa, (rnd.randrange(14) - 7, y))

    saida = os.path.join(RAIZ, "assets/maps/gen4/glitchdim.png")
    fim.save(saida)
    print("ok:", saida)


if __name__ == "__main__":
    main()
