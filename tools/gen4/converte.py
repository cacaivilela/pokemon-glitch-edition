"""TROCA AUTOMÁTICA PRO ESTILO GEN 4 (22/nov/2026).

Pra cada mapa de fora de Kanto: olha o que cada quadradinho do FireRed É
(árvore, casa, caminho, água, barranco, cerca, placa...) e desenha a peça do
"Public Gen 4 Tileset" (assets/gen4/pacote, créditos em CREDITS.txt) no lugar.
A colisão, as portas e os NPCs são os mesmos do FireRed: só o desenho muda.
O que não tem peça no pacote (estátua, pedra, poste...) fica com o desenho
antigo daquele quadradinho.

    python3 tools/gen4/converte.py                 # todos de KANTO_FORA
    python3 tools/gen4/converte.py Route1,ViridianCity

PALLET não passa por aqui: ela foi montada à mão em pallet_gen4.py.
Sai em assets/maps/gen4/<id>.png e <id>_over.png, e a lista dos mapas
prontos vai pra src/core/gen4lista.js (o jogo só troca com ?gen4=1).
"""
import json
import os
import sys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import fr_dados as F  # noqa: E402
from classifica import features  # noqa: E402
from casa_uma_chamine import casa_uma_chamine  # noqa: E402

RAIZ = os.path.dirname(os.path.dirname(AQUI))
PAC = os.path.join(RAIZ, "assets/gen4/pacote")
T = 32
TILES = Image.open(f"{PAC}/Tilesets/Custom Outside tileset.png").convert("RGBA")
AUTO = {n: Image.open(f"{PAC}/Autotiles/{n}.png").convert("RGBA")
        for n in ("dirt path", "Flowers1", "grass")}
K = json.load(open(os.path.join(RAIZ, "assets/maps/kanto.json")))


def peca(cx, cy, w=1, h=1):
    return TILES.crop((cx * T, cy * T, (cx + w) * T, (cy + h) * T))


# ------------------------------------------------------------ o que é cada um
# números das peças GERAIS do FireRed (tools/gen4/album.py mostra o álbum)
ARVORE_ID = {12, 13, 14, 15, 18, 19, 20, 21, 22, 23, 26, 27, 28, 29, 30, 31,
             34, 35, 36, 37, 38, 39, 180, 181, 266, 267, 274, 275}
CERCA_ID = ({214, 215, 222, 223, 230, 231, 309, 310}
            | set(range(232, 250)) | {252, 253})
ARBUSTO_ID = {5, 250, 251}
PLACA_ID = {2, 3}
FLOR_ID = {4}
# no álbum, o CENTRO e a LOJA são 4 colunas de largura (o resto da linha é
# outro prédio, o portão cinza)
PC_ID = {r * 8 + c for r in range(9, 13) for c in range(4)}
LOJA_ID = {r * 8 + c for r in range(5, 9) for c in range(4)}


# aqui as árvores são do tileset do lugar (não das peças gerais)
MATA = {"SafariZone_Center", "SafariZone_East", "SafariZone_North", "SafariZone_West", "SixIsland_PatternBush",
        "ThreeIsland_BerryForest"}
# aqui a porta é uma caverna ou uma torre especial: nada de casa por cima
SEM_PREDIO = {"NavelRock_Exterior", "SevenIsland_TanobyRuins", "SevenIsland_TrainerTower", "MtEmber_Exterior"}


def segunda_olhada(m, k, tipos):
    """O que só dá pra saber olhando os vizinhos: escada no barranco, pedra da
    beira do mar e a boca da caverna."""
    W, H = m["w"], m["h"]
    fe = {}
    def f(i):
        mid = m["mids"][i]
        if mid not in fe: fe[mid] = features(F.desenho(m, mid))
        return fe[mid]
    T_ = lambda x, y: tipos[y * W + x] if 0 <= x < W and 0 <= y < H else None  # noqa: E731
    warps = {(w["x"], w["y"]) for w in k.get("warps", [])}
    if m["folder"] in MATA:
        # fileirinha de arbusto redondo (1 de largura) não é árvore
        grosso = set()
        for y in range(H - 1):
            for x in range(W - 1):
                q = [(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)]
                if all(T_(*c) == "arvore" for c in q): grosso.update(q)
        for i, t in enumerate(tipos):
            x, y = i % W, i // W
            if t == "arvore" and (x, y) not in grosso:
                casa = "predio" in (T_(x - 1, y), T_(x + 1, y), T_(x, y - 1))
                borda = x in (0, W - 1) or y in (0, H - 1)
                tipos[i] = "predio" if casa and not borda else "arvore" if borda else "arbusto"
    if m["folder"] == "BirthIsland_Exterior":
        # a ponta da ilha: pedra em diagonal, mar e uma árvore
        for i, t in enumerate(tipos):
            if t != "predio" or i // W > 19: continue
            q = f(i)
            tipos[i] = ("arvore" if q.get("verde", 0) + q.get("verde_esc", 0) > 0.35
                        else "agua" if q.get("azul", 0) > 0.7 else "barranco")
    novo = list(tipos)
    for i, t in enumerate(tipos):
        x, y = i % W, i // W
        if t in ("flor", "grama", "terra", "caminho", "calcada") and (x, y) in warps and (f(i).get("escuro", 0) > 0.15 or m["folder"] in SEM_PREDIO):
            novo[i] = "coisa"
        elif t in ("calcada", "terra", "caminho") and f(i).get("cinza", 0) + f(i).get("branco", 0) > 0.6:
            a = x
            while T_(a - 1, y) == t and x - a < 6: a -= 1
            b = x
            while T_(b + 1, y) == t and b - x < 6: b += 1
            if b - a < 5 and T_(a - 1, y) == "barranco" and T_(b + 1, y) == "barranco": novo[i] = "escada"
        elif t == "predio":
            q = f(i)
            perto = any(T_(x + dx, y + dy) == "agua" for dx in (-1, 0, 1) for dy in (-1, 0, 1))
            if perto and q.get("azul", 0) > 0.08 and q.get("marrom", 0) + q.get("areia", 0) + q.get("vermelho", 0) > 0.15 \
                    and any(T_(x + dx, y + dy) == "barranco" for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                novo[i] = "barranco"
    return novo


def classifica(m, k):
    """tipo de cada quadradinho do mapa."""
    W, H = m["w"], m["h"]
    tags = k["tags"]
    placas = {(s["x"], s["y"]) for s in k.get("signs", [])}
    cache = {}
    tipos = []
    for i, mid in enumerate(m["mids"]):
        t = tags[i]
        x, y = i % W, i // W
        prim = mid < F.NUM_PRIMARY
        if mid not in cache:
            cache[mid] = features(F.desenho(m, mid))
        fe = cache[mid]
        g = lambda n: fe.get(n, 0)  # noqa: E731
        if t == "2":
            tipos.append("grama_alta"); continue
        if t == "3":
            tipos.append("agua"); continue
        if t in "4567":
            tipos.append("degrau" + t); continue
        if t == "1":
            if prim and mid in ARVORE_ID: tipos.append("arvore")
            elif prim and mid in CERCA_ID: tipos.append("cerca")
            elif prim and mid in ARBUSTO_ID: tipos.append("arbusto")
            elif prim and mid in PLACA_ID and (x, y) in placas: tipos.append("placa")
            elif prim and g("verde_esc") + g("verde") > 0.6 and g("verde_esc") > 0.25: tipos.append("arvore")
            elif m["folder"] in MATA and g("verde_esc") + g("verde") + g("menta") + g("azul") + (g("amarelo") + g("areia") + g("marrom") if m["folder"] == "ThreeIsland_BerryForest" and not prim else 0) > 0.6: tipos.append("arvore")
            elif m["folder"] == "ViridianForest" and g("verde_esc") + g("verde") > 0.6: tipos.append("arvore")
            elif prim and 104 <= mid < 192: tipos.append("barranco")   # o bloco das montanhas
            elif prim and g("marrom") + g("areia") > 0.5: tipos.append("barranco")
            else: tipos.append("predio")
            continue
        if prim and mid in FLOR_ID: tipos.append("flor")
        elif g("amarelo") + g("areia") > 0.4: tipos.append("terra")
        elif g("menta") > 0.4: tipos.append("caminho")
        elif g("cinza") + g("branco") > 0.5: tipos.append("calcada")
        elif g("vermelho") > 0.15: tipos.append("flor")
        else: tipos.append("grama")
    return tipos


# ------------------------------------------------------------------ desenho
def cola(camada, img, px, py):
    cx, cy = max(0, -px), max(0, -py)
    if cx >= img.width or cy >= img.height:
        return
    camada.alpha_composite(img.crop((cx, cy, img.width, img.height)), (px + cx, py + cy))


def autotile(camada, img, x, y, dentro):
    """quadradinho (x,y) de um autotile 96x128 do RPG Maker XP, pelos 4 cantos."""
    h = T // 2
    for qx, qy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        dx = -1 if qx == 0 else 1
        dy = -1 if qy == 0 else 1
        v, hz, d = dentro(x, y + dy), dentro(x + dx, y), dentro(x + dx, y + dy)
        if v and hz and d: bx, by = 32, 64
        elif v and hz: bx, by = 64, 0
        elif not v and not hz: bx, by = (0 if qx == 0 else 64), (32 if qy == 0 else 96)
        elif v: bx, by = (0 if qx == 0 else 64), 64
        else: bx, by = 32, (32 if qy == 0 else 96)
        q = img.crop((bx + qx * h, by + qy * h, bx + qx * h + h, by + qy * h + h))
        camada.alpha_composite(q, (x * T + qx * h, y * T + qy * h))


def nove(camada, x, y, dentro, cols, rows):
    """9 pedaços (cantos, bordas, meio) escolhidos pelos vizinhos."""
    cima, baixo = dentro(x, y - 1), dentro(x, y + 1)
    esq, dir_ = dentro(x - 1, y), dentro(x + 1, y)
    cx = cols[1] if esq and dir_ else cols[0] if not esq and dir_ else cols[2] if esq else cols[1]
    cy = rows[1] if cima and baixo else rows[0] if not cima and baixo else rows[2] if cima else rows[1]
    camada.alpha_composite(peca(cx, cy), (x * T, y * T))


def autotile_de_nove(cols, rows):
    """Monta um autotile do RPG Maker XP (96x128) a partir de 9 pedaços:
    assim o barranco/água de 1 quadradinho de largura fecha certinho."""
    a = Image.new("RGBA", (96, 128))
    for j, cy in enumerate(rows):
        for i, cx in enumerate(cols):
            a.alpha_composite(peca(cx, cy), (i * T, 32 + j * T))
    a.alpha_composite(peca(cols[1], rows[1]), (64, 0))   # canto de dentro = o meio
    return a


AUTO_BARRANCO = autotile_de_nove((0, 1, 2), (175, 176, 178))   # o de topo de PEDRA
AUTO_AGUA = autotile_de_nove((5, 6, 7), (6, 7, 8))


def _arvore():
    spr = Image.new("RGBA", (4 * T, 4 * T))
    spr.alpha_composite(peca(5, 13, 2, 1), (T, 0))
    spr.alpha_composite(peca(5, 16, 2, 1), (T, 3 * T))
    spr.alpha_composite(TILES.crop((4 * T + 24, 14 * T, 7 * T + 8, 16 * T)), (24, T))
    return spr


ARVORE = _arvore()
GRAMA = peca(0, 0)
FLOR = AUTO["Flowers1"].crop((0, 0, 32, 32))
CALCADA = peca(1, 50)


# --------------------------------------------------------------- os prédios
# (coluna, linha, largura, altura, coluna da porta) no pacote
CASA_VERMELHA = casa_uma_chamine(TILES).crop((0, 0, 5 * T, 6 * T))
PREDIOS = {
    "casa": (CASA_VERMELHA, 1),
    "casa_azul": (casa_uma_chamine(TILES, 154).crop((0, 0, 5 * T, 6 * T)), 1),
    "centro": (peca(1, 207, 7, 7), 3),
    "ginasio": (Image.new("RGBA", (7 * T, 5 * T)), 3),
    "grande": (peca(0, 78, 8, 8), 4),
}
_g = PREDIOS["ginasio"][0]
for i, ly in enumerate((117, 118, 120, 121, 122)):
    _g.alpha_composite(peca(0, ly, 7, 1), (0, i * T))


def estica(img, porta, w, h, porta_nova):
    """Muda o prédio de tamanho (em quadradinhos) sem esticar pixel: repete ou
    pula colunas/linhas do meio, guardando as bordas e as 2 fileiras da
    parede de baixo. A porta vai pra coluna `porta_nova` (ou some, se None)."""
    sw, sh = img.width // T, img.height // T
    # colunas: as do meio são escolhidas pulando a coluna da porta
    meio_c = [c for c in range(1, sw - 1) if c != porta] or [1]
    cols = []
    for j in range(w):
        if j == 0: cols.append(0)
        elif j == w - 1: cols.append(sw - 1)
        else: cols.append(meio_c[min(len(meio_c) - 1, (j - 1) * len(meio_c) // max(1, w - 2))])
    # linhas: as 2 de baixo ficam, o resto vira o telhado esticado
    baixo = min(2, h)
    topo_src = list(range(0, sh - 2))
    linhas = []
    for i in range(h - baixo):
        linhas.append(topo_src[min(len(topo_src) - 1, i * len(topo_src) // max(1, h - baixo))])
    linhas += list(range(sh - baixo, sh))
    out = Image.new("RGBA", (w * T, h * T))
    for j, c in enumerate(cols):
        for i, r in enumerate(linhas):
            out.alpha_composite(img.crop((c * T, r * T, c * T + T, r * T + T)), (j * T, i * T))
    if porta_nova is not None and 0 <= porta_nova < w:
        for i in range(h - baixo, h):
            r = linhas[i]
            out.paste(img.crop((porta * T, r * T, porta * T + T, r * T + T)), (porta_nova * T, i * T))
    return out


def componentes(W, H, tipos, alvo):
    vis = set()
    for i, t in enumerate(tipos):
        if t != alvo or i in vis:
            continue
        pilha, comp = [i], []
        vis.add(i)
        while pilha:
            j = pilha.pop()
            comp.append(j)
            x, y = j % W, j // W
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                a, b = x + dx, y + dy
                n = b * W + a
                if 0 <= a < W and 0 <= b < H and n not in vis and tipos[n] == alvo:
                    vis.add(n)
                    pilha.append(n)
        yield comp


def escolhe_predio(m, comp, W):
    """qual prédio gen 4 combina com este bloco do FireRed."""
    ids = {m["mids"][j] for j in comp}
    xs = [j % W for j in comp]; ys = [j // W for j in comp]
    w, h = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
    # o CENTRO e a LOJA do FireRed são peças gerais (72-99 e 40-67): só conta
    # se o bloco tiver um bom pedaço delas
    if len(ids & PC_ID) >= 6 and w <= 8: return "centro"
    if len(ids & LOJA_ID) >= 6 and w <= 6: return "casa_azul"
    if 8 <= w <= 9 and h >= 6: return "grande"
    if ids & set(range(320, 352)) or w >= 7 or h >= 5: return "ginasio"
    return "casa"


def reparte(comp, W, portas):
    """Prédios colados viram um bloco só: reparte o bloco, um pedaço por
    porta (a divisa fica no meio do caminho entre uma porta e a outra)."""
    xs = sorted({p[0] for p in portas})
    if len(xs) <= 1:
        return [comp]
    divisas = [(xs[i] + xs[i + 1]) / 2 for i in range(len(xs) - 1)]
    partes = [[] for _ in xs]
    for j in comp:
        x = j % W
        n = sum(1 for d in divisas if x > d)
        partes[n].append(j)
    return [p for p in partes if p]


# ------------------------------------------------------------------ o mapa
def converte(folder):
    m = F.mapa(folder)
    k = K[m["id"]]
    W, H = m["w"], m["h"]
    tipos = segunda_olhada(m, k, classifica(m, k))
    T_ = lambda x, y: tipos[y * W + x] if 0 <= x < W and 0 <= y < H else None  # noqa: E731

    # o desenho antigo (pra o que não tem peça) — em 32px
    velho = Image.open(os.path.join(RAIZ, "assets/maps", f"{m['id']}.png")).convert("RGBA")
    try:
        velho_o = Image.open(os.path.join(RAIZ, "assets/maps", f"{m['id']}_over.png")).convert("RGBA")
    except FileNotFoundError:
        velho_o = Image.new("RGBA", velho.size)
    velho = velho.resize((W * T, H * T), Image.NEAREST)
    velho_o = velho_o.resize((W * T, H * T), Image.NEAREST)

    base = Image.new("RGBA", (W * T, H * T))
    over = Image.new("RGBA", (W * T, H * T))

    # 1) chão
    for y in range(H):
        for x in range(W):
            base.alpha_composite(GRAMA, (x * T, y * T))
    eh = lambda conj: (lambda a, b: (T_(a, b) in conj) if T_(a, b) is not None else True)  # noqa: E731
    CHAO_TERRA = {"terra", "caminho", "calcada"}
    AGUA_OU_PEDRA = {"agua", "agua_bloq", "barranco"}
    for y in range(H):
        for x in range(W):
            t = T_(x, y)
            if t in CHAO_TERRA:
                autotile(base, AUTO["dirt path"], x, y, eh(CHAO_TERRA))
            elif t == "calcada":
                base.alpha_composite(CALCADA, (x * T, y * T))
            elif t == "grama_alta":
                autotile(base, AUTO["grass"], x, y, eh({"grama_alta"}))
            elif t == "flor":
                base.alpha_composite(FLOR, (x * T, y * T))
            elif t in ("agua", "agua_bloq"):
                autotile(base, AUTO_AGUA, x, y, eh(AGUA_OU_PEDRA))
            elif t == "escada":
                base.alpha_composite(peca(3, 55), (x * T, y * T))
            elif t == "barranco":
                # pedra na beira do mar: água por baixo dela, e não grama
                # (menos quando em cima dela é chão: aí apareceria uma tira de água na terra)
                if T_(x, y - 1) in ("agua", "barranco") and any(T_(x + dx, y + dy) == "agua" for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                    base.alpha_composite(AUTO_AGUA.crop((32, 64, 64, 96)), (x * T, y * T))
                autotile(base, AUTO_BARRANCO, x, y, eh({"barranco", "escada"}))
            elif t and t.startswith("degrau"):
                cx, cy = {"4": (1, 17), "5": (2, 16), "6": (0, 16), "7": (1, 15)}[t[-1]]
                base.alpha_composite(peca(cx, cy), (x * T, y * T))
            elif t == "predio" or t == "coisa":
                pass

    # 2) cercas, placas, arbustos
    for y in range(H):
        for x in range(W):
            t = T_(x, y)
            if t == "cerca":
                horiz = T_(x - 1, y) == "cerca" or T_(x + 1, y) == "cerca"
                vert = T_(x, y - 1) == "cerca" or T_(x, y + 1) == "cerca"
                p = peca(0, 32) if vert and not horiz else peca(1, 33)
                base.alpha_composite(p, (x * T, y * T))
            elif t == "placa":
                base.alpha_composite(peca(0, 4), (x * T, y * T))
            elif t == "arbusto":
                base.alpha_composite(peca(6, 11), (x * T, y * T))

    # 3) prédios: cada bloco do FireRed vira um prédio gen 4 do mesmo tamanho
    warps = [(w["x"], w["y"]) for w in k.get("warps", [])]
    if folder in MATA:      # os corredores da beirada são saída, não casa
        warps = [(a, b) for a, b in warps if 8 < a < W - 8 and 4 < b < H - 7]
    blocos = []
    for comp in componentes(W, H, tipos, "predio"):
        xs = [j % W for j in comp]; ys = [j // W for j in comp]
        pts = [(a, b) for a, b in warps
               if min(xs) <= a <= max(xs) and min(ys) <= b <= max(ys) + 1]
        blocos += reparte(comp, W, pts)
    for comp in blocos:
        xs = [j % W for j in comp]; ys = [j // W for j in comp]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        w, h = x1 - x0 + 1, y1 - y0 + 1
        portas = [(a, b) for a, b in warps if x0 <= a <= x1 and y0 <= b <= y1 + 1]
        if folder in SEM_PREDIO or w > 14 or h > 11 or not portas or w < 2 or h < 2 or h > 2 * w + 2 or w > 4 * h + 4:
            # sem porta: não é casa (estátua, poste, muro...) — fica o desenho antigo
            for j in comp:
                x, y = j % W, j // W
                caixa = (x * T, y * T, x * T + T, y * T + T)
                base.paste(velho.crop(caixa), caixa[:2])
                over.paste(velho_o.crop(caixa), caixa[:2])
            continue
        nome = escolhe_predio(m, comp, W)
        img, porta = PREDIOS[nome]
        sw = img.width // T
        dentro = set(comp)
        largura = w
        px0 = x0
        if nome in ("casa", "casa_azul", "centro") and w > sw:
            # casa não estica: fica do tamanho dela, com a porta na porta, e o
            # resto do bloco vira arbusto (é parede do mesmo jeito)
            largura = sw
            px0 = min(max(portas[0][0] - porta, x0), x1 - sw + 1)
            for j in comp:
                x, y = j % W, j // W
                if not (px0 <= x < px0 + sw):
                    base.alpha_composite(peca(6, 11), (x * T, y * T))
                    dentro.discard(j)
        alto = max(h, img.height // T)       # na altura dele (ou mais, se o bloco for maior)
        p = estica(img, porta, largura, alto, portas[0][0] - px0)
        topo = y1 - alto + 1                  # o pé do prédio no pé do bloco
        for j in range(alto):
            yy = topo + j
            for i in range(largura):
                xx = px0 + i
                if not (0 <= yy < H):
                    continue
                q = p.crop((i * T, j * T, i * T + T, j * T + T))
                if yy * W + xx in dentro or (xx, yy) in portas:
                    base.alpha_composite(q, (xx * T, yy * T))
                elif yy < y0 or (yy <= y1 and k["tags"][yy * W + xx] == "0"):
                    # acima do bloco (ou chão livre dentro dele): o telhado
                    # fica na frente de quem passa atrás
                    base.alpha_composite(q, (xx * T, yy * T))
                    over.alpha_composite(q, (xx * T, yy * T))

    # 4) árvores: inteiras, de 2 em 2, de baixo pra cima; o que sobra é copa
    arv = {(j % W, j // W) for j, t in enumerate(tipos) if t == "arvore"}
    usado, pes = set(), []
    for y in range(H - 1, -1, -1):
        x = 0
        while x < W:
            if (x, y) in arv and (x + 1, y) in arv and (x, y) not in usado and (x + 1, y) not in usado:
                pes.append((x, y))
                for c in ((x, y), (x + 1, y), (x, y - 1), (x + 1, y - 1)):
                    usado.add(c)
                x += 2
            else:
                x += 1
    for (x, y) in arv - usado:
        base.alpha_composite(peca(2 + x % 2, 3 + y % 2), (x * T, y * T))
    for (x, y) in sorted(pes, key=lambda p: p[1]):
        cola(base, ARVORE, (x - 1) * T, (y - 3) * T)
        # a copa que sai pra cima de chão livre passa na frente do jogador
        for yy in (y - 2, y - 3):
            for xx in (x, x + 1):
                if 0 <= yy < H and (xx, yy) not in arv:
                    q = ARVORE.crop(((xx - x + 1) * T, (yy - y + 3) * T, (xx - x + 2) * T, (yy - y + 4) * T))
                    over.alpha_composite(q, (xx * T, yy * T))

    # 5) a boca da caverna (porta no meio do barranco): desenho antigo
    for w_ in k.get("warps", []):
        x, y = w_["x"], w_["y"]
        if 0 <= x < W and 0 <= y < H and T_(x, y) == "barranco":
            caixa = (x * T, y * T, x * T + T, y * T + T)
            base.paste(velho.crop(caixa), caixa[:2])
            over.paste(velho_o.crop(caixa), caixa[:2])

    # 6) o que sobrou sem peça: desenho antigo
    for j, t in enumerate(tipos):
        if t in ("coisa",):
            x, y = j % W, j // W
            caixa = (x * T, y * T, x * T + T, y * T + T)
            base.paste(velho.crop(caixa), caixa[:2])
            over.paste(velho_o.crop(caixa), caixa[:2])

    saida = os.path.join(RAIZ, "assets/maps/gen4")
    os.makedirs(saida, exist_ok=True)
    base.resize((W * 16, H * 16), Image.NEAREST).save(os.path.join(saida, f"{m['id']}.png"))
    over.resize((W * 16, H * 16), Image.NEAREST).save(os.path.join(saida, f"{m['id']}_over.png"))
    return m["id"]


def grava_lista():
    pasta = os.path.join(RAIZ, "assets/maps/gen4")
    ids = sorted(f[:-4] for f in os.listdir(pasta) if f.endswith(".png") and not f.endswith("_over.png") and f != "glitchdim.png")
    with open(os.path.join(RAIZ, "src/core/gen4lista.js"), "w") as f:
        f.write("// Mapas que já têm desenho GEN 4 (gerado por tools/gen4/converte.py).\n")
        f.write(f"export const MAPAS_GEN4 = {json.dumps(ids)};\n")
    return ids


def um(f):
    try:
        return f"ok {converte(f)}"
    except Exception as e:  # noqa: BLE001
        return f"FALHOU {f} {e!r}"


if __name__ == "__main__":
    lista = sys.argv[1].split(",") if len(sys.argv) > 1 else [f for f in F.KANTO_FORA + F.ILHAS if f != "PalletTown"]
    from multiprocessing import Pool
    with Pool(4) as p:
        for linha in p.imap_unordered(um, lista):
            print(linha)
    print(len(grava_lista()), "mapas gen 4")
