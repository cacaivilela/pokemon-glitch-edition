# O MAPA DA REGIÃO no estilo do FireRed (240x160, o mapa da cidade do FRLG):
# BRAGLITCH (o Brasil, com as cidades e estradas de src/data/braglitch-mundo.js)
# e a 011GLITCHDIMENSION110 (o mapa 44x40 de verdade, de src/data/index.js).
#
# As peças vêm do mapa de Kanto do pokefirered (pret), em
# assets/sprites/.cache/pret/pokefirered/region_map/: o mar listrado, a
# bolinha de cidade e a moldura branca são os tiles de lá; o chão é pintado com
# as cores da paleta deles, em faixas que sobem do litoral pro morro.
#
# Uso: python3 tools/mapa_regiao.py <mapas.json>
#   (o json sai do DB do jogo: layout, contorno e a glitchdim — ver o README
#    do tools ou o comentário no fim deste arquivo)
# Saída: assets/sprites/mapa/braglitch_mapa.png e glitchdim_mapa.png
import json, struct, sys, os, math, random
from collections import deque
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FR = os.path.join(RAIZ, "assets/sprites/.cache/pret/pokefirered/region_map")
SAIDA = os.path.join(RAIZ, "assets/sprites/mapa")
W, H = 240, 160
X0, Y0, X1, Y1 = 24, 16, 216, 160          # o miolo do mapa (dentro da moldura)

# ---------------------------------------------------------------- as peças do FR
PAL = [tuple(map(int, l.split())) for l in open(os.path.join(FR, "region_map.pal")).read().split("\n")[3:] if l.strip()]
TILES = Image.open(os.path.join(FR, "region_map.png"))
KANTO = Image.open(os.path.join(FR, "kanto_mapa.png")).convert("RGB")
_bin = open(os.path.join(FR, "kanto.bin"), "rb").read()

def entrada(col, lin):
    return struct.unpack_from("<H", _bin, (lin * 30 + col) * 2)[0]

def tile(e):
    """o tile 8x8 de uma entrada do tilemap, RGBA (cor 0 = transparente)"""
    ti, hf, vf, p = e & 1023, e >> 10 & 1, e >> 11 & 1, e >> 12
    tw = TILES.width // 8
    tx, ty = ti % tw * 8, ti // tw * 8
    im = Image.new("RGBA", (8, 8))
    for y in range(8):
        for x in range(8):
            c = TILES.getpixel((tx + (7 - x if hf else x), ty + (7 - y if vf else y))) & 15
            im.putpixel((x, y), (0, 0, 0, 0) if c == 0 else PAL[p * 16 + c] + (255,))
    return im

BOLA = tile(entrada(6, 7))                  # a bolinha vermelha de cidade (PEWTER)
MAR = KANTO.crop((192, 16, 200, 24))        # o mar listrado (tile 3)
MOLDURA_E = KANTO.crop((16, 0, 24, 160))
MOLDURA_D = KANTO.crop((216, 0, 224, 160))

# as cores do chão do FR, do litoral pro alto do morro
VERDES = [(24, 131, 8), (57, 172, 8), (82, 205, 8), (115, 230, 32), (172, 246, 57)]
AREIAS = [(189, 156, 41), (205, 205, 148), (230, 222, 164), (246, 238, 139), (255, 255, 255)]
BEIRA = (90, 172, 230)                      # a água rasa colada na costa
ROTA_MAR = [(82, 148, 213), (90, 172, 230)] # estrada que passa por cima da água
ESTRADA = [(238, 189, 57), (230, 164, 0)]   # borda clara, miolo laranja


def ruido(x, y, semente, escala):
    """ruído de valor suave (0..1), igual sempre pra mesma semente"""
    def h(i, j):
        n = (i * 374761393 + j * 668265263 + semente * 2654435761) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967296
    gx, gy = x / escala, y / escala
    i, j = math.floor(gx), math.floor(gy)
    fx, fy = gx - i, gy - j
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = h(i, j) + (h(i + 1, j) - h(i, j)) * fx
    b = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * fx
    return a + (b - a) * fy


def distancia(mask):
    """quantos pixels até o mar (fora da máscara), andando em 8 direções"""
    d = [[0 if not mask[y][x] else 999 for x in range(W)] for y in range(H)]
    fila = deque((x, y) for y in range(H) for x in range(W) if d[y][x] == 0)
    while fila:
        x, y = fila.popleft()
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and d[ny][nx] > d[y][x] + 1:
                    d[ny][nx] = d[y][x] + 1
                    fila.append((nx, ny))
    return d


def mar_listrado(im, cores=None):
    for y in range(Y0, Y1, 8):
        for x in range(X0, X1, 8):
            im.paste(MAR, (x, y))
    if cores:
        px = im.load()
        troca = {(164, 180, 255): cores[0], (156, 213, 255): cores[1]}
        for y in range(Y0, Y1):
            for x in range(X0, X1):
                px[x, y] = troca.get(px[x, y], px[x, y])


def moldura(im):
    """a moldura branca do FR e o preto de fora"""
    px = im.load()
    for y in range(H):
        for x in range(W):
            if not (X0 <= x < X1 and Y0 <= y < Y1):
                px[x, y] = (0, 0, 0)
    im.paste(MOLDURA_E, (16, 0))
    im.paste(MOLDURA_D, (216, 0))
    for x in range(16, 224):                 # em cima, a mesma borda deitada
        for y in range(8, 16):
            px[x, y] = (0, 0, 0)
    for x in range(16, 224):
        px[x, 15] = (255, 255, 255)
    for x in range(16, 224):
        px[x, 14] = (0, 0, 0)


def pintar_chao(im, mask, d, semente, rampa, morro=1.0):
    """chão em faixas: escuro na costa, sobe pro claro conforme o morro"""
    px = im.load()
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            if not mask[y][x]:
                continue
            if d[y][x] <= 1:
                px[x, y] = rampa[0]
                continue
            alto = min(d[y][x], 14) / 14 * 0.55 + ruido(x, y, semente, 14) * 0.65 * morro
            n = 1 + min(len(rampa) - 2, int(alto * (len(rampa) - 1)))
            px[x, y] = rampa[n]


def beira_da_agua(im, mask, cor):
    """a água rasa (1 pixel) colada na costa, como no FR"""
    px = im.load()
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            if mask[y][x]:
                continue
            if any(0 <= y + dy < H and 0 <= x + dx < W and mask[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = cor


def bola(im, x, y, cores=None):
    b = BOLA
    if cores:
        b = BOLA.copy()
        bp = b.load()
        for j in range(8):
            for i in range(8):
                c = bp[i, j]
                if c[3] and c[:3] in cores:
                    bp[i, j] = cores[c[:3]] + (255,)
    im.paste(b, (round(x) - 4, round(y) - 4), b)


# ============================================================== BRAGLITCH
def braglitch(dados):
    L, contorno = dados["layout"], dados["contorno"]
    X = lambda x: 33 + x * 1.7
    Y = lambda y: 17 + y * 1.40
    ILHAS = {"ilha_do_mel", "queimada_grande", "ilhabela", "ilha_grande", "itaparica", "atol", "marajo", "noronha"}
    FORA = {"literarte"}                     # a toca do coelho não é lugar do mapa

    # as posições em pixel; o que encosta é empurrado (ilha sai primeiro, cidade por último)
    pos = {k: [X(l["pos"][0]), Y(l["pos"][1])] for k, l in L.items() if k not in FORA}
    peso = {k: (3 if L[k]["tipo"] == "cidade" else 1 if k in ILHAS else 2) for k in pos}
    marcados = [k for k in pos if L[k]["tipo"] != "rota"]
    for _ in range(300):
        for i, a in enumerate(marcados):
            for b in marcados[i + 1:]:
                dx, dy = pos[b][0] - pos[a][0], pos[b][1] - pos[a][1]
                dd = math.hypot(dx, dy) or 0.01
                if dd >= 9:
                    continue
                f = (9 - dd) / 2
                ux, uy = dx / dd, dy / dd
                pa, pb = peso[a], peso[b]
                if pa > pb: pos[b][0] += ux * f * 2; pos[b][1] += uy * f * 2
                elif pb > pa: pos[a][0] -= ux * f * 2; pos[a][1] -= uy * f * 2
                else:
                    pos[a][0] -= ux * f; pos[a][1] -= uy * f
                    pos[b][0] += ux * f; pos[b][1] += uy * f
    for k in pos:                            # nada sai pra moldura
        pos[k][0] = min(X1 - 6, max(X0 + 6, pos[k][0]))
        pos[k][1] = min(Y1 - 6, max(Y0 + 6, pos[k][1]))

    # A TERRA: o contorno do Brasil, borrado e mordido pelo ruído (costa torta, como no FR)
    base = Image.new("L", (W, H), 0)
    dr = ImageDraw.Draw(base)
    dr.polygon([(X(x), Y(y)) for x, y in contorno], fill=255)
    # os vizinhos (o resto da América do Sul), pra o Brasil não flutuar
    viz = Image.new("L", (W, H), 0)
    ImageDraw.Draw(viz).polygon([(X0, Y(8)), (X(12), Y(10)), (X(1), Y(31)), (X(11), Y(41)), (X(34), Y(47)), (X(40), Y(64)),
                                 (X(46), Y(70)), (X(48), Y(78)), (X(45), Y(85)), (X(41), Y(90)), (X(47), Y(92)), (X(52), Y(99)),
                                 (X(44), Y1), (X0, Y1)], fill=255)
    for k, (x, y) in pos.items():            # cidade e praia de continente ficam em terra
        if k not in ILHAS:
            dr.ellipse((x - 5, y - 5, x + 5, y + 5), fill=255)
    def borra(img, r):
        p = img.load()
        out = [[0.0] * W for _ in range(H)]
        for y in range(H):
            for x in range(W):
                s = n = 0
                for j in range(-r, r + 1, 1):
                    yy = y + j
                    if 0 <= yy < H:
                        for i in range(-r, r + 1, 1):
                            xx = x + i
                            if 0 <= xx < W:
                                s += p[xx, yy]; n += 1
                out[y][x] = s / n / 255
        return out
    bb, bv = borra(base, 3), borra(viz, 3)
    terra = [[bb[y][x] + (ruido(x, y, 11, 6) - 0.5) * 0.45 > 0.5 for x in range(W)] for y in range(H)]
    vizinho = [[not terra[y][x] and bv[y][x] + (ruido(x, y, 12, 6) - 0.5) * 0.45 > 0.5 for x in range(W)] for y in range(H)]
    for k in ILHAS:                          # as ilhas: um montinho de areia e mato
        if k in pos:
            x0, y0 = pos[k]
            for y in range(int(y0) - 6, int(y0) + 7):
                for x in range(int(x0) - 6, int(x0) + 7):
                    if 0 <= x < W and 0 <= y < H and math.hypot(x - x0, (y - y0) * 1.15) + (ruido(x, y, 13, 3) - 0.5) * 3 < 5:
                        terra[y][x] = True
    tudo = [[terra[y][x] or vizinho[y][x] for x in range(W)] for y in range(H)]

    im = Image.new("RGB", (W, H))
    mar_listrado(im)
    beira_da_agua(im, tudo, BEIRA)
    d = distancia(terra)
    pintar_chao(im, terra, d, 21, VERDES)
    px = im.load()
    # os biomas: a Amazônia mais fechada, o sertão de areia, as praias de areia
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            if not terra[y][x] or d[y][x] <= 1:
                continue
            ux, uy = (x - 33) / 1.7, (y - 17) / 1.4
            amaz = ((ux - 28) / 27) ** 2 + ((uy - 24) / 18) ** 2 + (ruido(x, y, 31, 5) - 0.5) * 0.6
            sert = ((ux - 80) / 10) ** 2 + ((uy - 38) / 10) ** 2 + (ruido(x, y, 32, 4) - 0.5) * 0.7
            if amaz < 1:
                px[x, y] = VERDES[0] if ruido(x, y, 33, 3) > 0.62 else VERDES[1]
            elif sert < 1:
                px[x, y] = AREIAS[1 + min(2, int(ruido(x, y, 34, 6) * 3))]
            elif d[y][x] <= 2 and ruido(x, y, 35, 4) > 0.55:
                px[x, y] = AREIAS[2]          # faixinha de areia na praia
    # o PANTANAL: lagoinhas no meio do mato
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            ux, uy = (x - 33) / 1.7, (y - 17) / 1.4
            if terra[y][x] and ((ux - 46) / 7) ** 2 + ((uy - 60) / 6) ** 2 < 1 and ruido(x, y, 36, 2.5) > 0.66:
                px[x, y] = ROTA_MAR[1]
    # o PLANALTO DO AÇAÍ: uma mesa de pedra (o tepui), com açaizeiro roxo em cima
    if "planalto_acai" in pos:
        cx, cy = pos["planalto_acai"]
        cx, cy = round(cx), round(cy)
        for y in range(cy - 5, cy + 6):
            for x in range(cx - 8, cx + 9):
                topo = y < cy - 1
                dentro = abs(x - cx) <= (7 if topo else 8) - (1 if y == cy - 5 else 0)
                if not dentro or not terra[y][x]:
                    continue
                borda = abs(x - cx) >= (7 if topo else 8) - (1 if y == cy - 5 else 0) or y in (cy - 5, cy + 5)
                if topo:
                    px[x, y] = (24, 131, 8) if borda else ((123, 49, 140) if (x * 5 + y * 3) % 7 == 0 else VERDES[2])
                else:
                    px[x, y] = (98, 98, 98) if borda else ((164, 172, 172) if (x + y) % 3 else (205, 205, 205))
    # os LENÇÓIS: duna branca com lagoinha azul
    if "lencois" in pos:
        cx, cy = pos["lencois"]
        cy += 5                              # um pouco pra dentro: a duna fica atrás da praia
        for y in range(int(cy) - 7, int(cy) + 8):
            for x in range(int(cx) - 9, int(cx) + 10):
                if 0 <= x < W and 0 <= y < H and terra[y][x] and d[y][x] > 1 and math.hypot(x - cx, (y - cy) * 1.3) < 10:
                    px[x, y] = ROTA_MAR[1] if ruido(x, y, 38, 2.2) > 0.68 else AREIAS[4] if ruido(x, y, 39, 3) > 0.4 else AREIAS[3]
    # os vizinhos, cinza (fora de Braglitch)
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            if vizinho[y][x]:
                borda = any(0 <= y + dy < H and 0 <= x + dx < W and not tudo[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                px[x, y] = (98, 98, 98) if borda else ((164, 172, 172) if ruido(x, y, 37, 8) > 0.6 else (205, 205, 205))
    # AS ESTRADAS: em ângulo reto, como no FR (anda de lado, depois sobe)
    pares = []
    for k, l in L.items():
        if k not in pos:
            continue
        for lado, para in l["liga"].items():
            if para not in pos or para < k:
                continue
            volta = next((v for v, alvo in L[para]["liga"].items() if alvo == k), None)
            pts = [pos[k]] + [[X(a), Y(b)] for a, b in l.get("via", {}).get(lado, [])] \
                + [[X(a), Y(b)] for a, b in reversed(L[para].get("via", {}).get(volta, []))] + [pos[para]]
            pares.append(pts)
    # linha reta (com degrauzinho), do jeito que as rotas correm no país
    def pontos_da_linha(pts):
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = int(max(abs(bx - ax), abs(by - ay))) + 1
            for i in range(n + 1):
                yield round(ax + (bx - ax) * i / n), round(ay + (by - ay) * i / n)
    for larg, cor in ((2, 0), (1, 1)):
        for pts in pares:
            for cx, cy in pontos_da_linha(pts):
                for y in range(cy - larg + (cor == 1), cy + larg + 1):
                    for x in range(cx - larg + (cor == 1), cx + larg + 1):
                        if X0 <= x < X1 and Y0 <= y < Y1:
                            px[x, y] = (ESTRADA if terra[y][x] else ROTA_MAR)[cor]
    # AS BOLINHAS: cidade = a vermelha do FR; praia = a mesma, amarela
    AMARELA = {(255, 57, 16): (255, 222, 49), (148, 0, 0): (189, 156, 41), (255, 172, 16): (246, 238, 139)}
    for k, (x, y) in pos.items():
        t = L[k]["tipo"]
        if t == "cidade":
            bola(im, x, y)
        elif t == "praia":
            bola(im, x, y, AMARELA)
    moldura(im)
    return im, pos


# ===================================================== 011GLITCHDIMENSION110
def glitchdim(dados):
    g = dados["dim"]
    gw, gh, tags, ter = g["w"], g["h"], g["tags"], g["terrain"]
    cel = lambda x, y: (min(gw - 1, int((x - X0) * gw / (X1 - X0))), min(gh - 1, int((y - Y0) * gh / (Y1 - Y0))))
    # as cores são as que o jogo usa pra pintar a fenda (glitchRoom, src/core/assets.js)
    ROXOS = [(42, 20, 66), (72, 40, 108), (98, 58, 142), (128, 82, 184), (180, 85, 255)]
    AGUA = [(13, 36, 64), (18, 58, 92)]
    VAZIO = [(20, 10, 36), (13, 6, 22)]
    NEON = [(180, 85, 255), (0, 255, 204), (255, 0, 102), (255, 255, 255)]
    rnd = random.Random(110011)

    def tipo(x, y):
        cx, cy = cel(x, y)
        i = cy * gw + cx
        return ter[i], tags[i], cx, cy

    terra = [[False] * W for _ in range(H)]
    agua = [[False] * W for _ in range(H)]
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            k, tg, cx, cy = tipo(x, y)
            borda = cx == 0 or cy == 0 or cx == gw - 1 or cy == gh - 1
            terra[y][x] = k == "t" and not borda
            agua[y][x] = k == "g" and not borda
    im = Image.new("RGB", (W, H))
    px = im.load()
    # o VAZIO (ar): listrado como o mar do FR, roxo-preto, com estrelinhas néon
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            px[x, y] = VAZIO[(y // 2) % 2]
            if rnd.random() < 0.012:
                px[x, y] = rnd.choice(NEON)
    # a ÁGUA QUEBRADA: o mar listrado do FR, azul-escuro
    mar = Image.new("RGB", (W, H))
    mar_listrado(mar, AGUA)
    mp = mar.load()
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            if agua[y][x]:
                px[x, y] = mp[x, y]
    beira_da_agua(im, [[terra[y][x] or not agua[y][x] for x in range(W)] for y in range(H)], (24, 80, 122))
    # o vazio volta por cima da beira (a beira é só da água)
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            if not agua[y][x] and not terra[y][x] and px[x, y] == (24, 80, 122):
                px[x, y] = VAZIO[(y // 2) % 2]
    # a TERRA CORROMPIDA: em faixas como o morro do FR, em roxo
    d = distancia(terra)
    pintar_chao(im, terra, d, 41, ROXOS[:4], morro=0.8)
    # os BLOCOS corrompidos (tag 1) e o 101MATO011 (tag 2)
    for y in range(Y0, Y1):
        for x in range(X0, X1):
            k, tg, cx, cy = tipo(x, y)
            if cx == 0 or cy == 0 or cx == gw - 1 or cy == gh - 1:
                continue
            if tg == "1":
                x0, _ = cel(x - 1, y); x1_, _ = cel(x + 1, y); _, y0 = cel(x, y - 1); _, y1_ = cel(x, y + 1)
                beira = any(tags[cyy * gw + cxx] != "1" for cxx, cyy in ((x0, cy), (x1_, cy), (cx, y0), (cx, y1_)))
                px[x, y] = NEON[(cx * 7 + cy * 3) % 3] if beira else (10, 4, 16)
            elif tg == "2":
                # tufinhos: fundo escuro, folhas em pé, ponta néon (como o mato alto do FR)
                f = (x * 3 + (y // 2) * 5) % 7
                px[x, y] = (0, 255, 204) if f == 0 and y % 2 == 0 else (15, 168, 124) if f in (0, 3) else (6, 37, 31)
    # o PORTAL de entrada e o ARCEUS: as bolinhas do FR, recoloridas
    def no_mapa(cx, cy):
        return X0 + (cx + 0.5) * (X1 - X0) / gw, Y0 + (cy + 0.5) * (Y1 - Y0) / gh
    PORTAL = {(255, 57, 16): (180, 85, 255), (148, 0, 0): (42, 16, 72), (255, 172, 16): (0, 255, 204)}
    DOURADA = {(255, 57, 16): (255, 222, 49), (148, 0, 0): (189, 156, 41), (255, 172, 16): (255, 255, 255)}
    bola(im, *no_mapa(22, 30), PORTAL)
    bola(im, *no_mapa(20, 20), DOURADA)
    # FATIAS DESLOCADAS, como o jogo faz na sala
    for _ in range(14):
        y = rnd.randrange(Y0, Y1 - 3)
        hh = 1 + rnd.randrange(2)
        dx = rnd.choice((-3, -2, 2, 3))
        faixa = im.crop((X0, y, X1, y + hh))
        im.paste(faixa, (X0 + dx, y))
    moldura(im)
    return im


if __name__ == "__main__":
    dados = json.load(open(sys.argv[1]))
    os.makedirs(SAIDA, exist_ok=True)
    b, pos = braglitch(dados)
    b.save(os.path.join(SAIDA, "braglitch_mapa.png"))
    json.dump({k: [round(x), round(y)] for k, (x, y) in pos.items()}, open(os.path.join(SAIDA, "braglitch_mapa_pos.json"), "w"))
    glitchdim(dados).save(os.path.join(SAIDA, "glitchdim_mapa.png"))
    print("ok")
