"""PALLET no estilo GEN 4 (teste, 22/nov/2026).

Monta assets/maps/gen4/pallet.png + pallet_over.png com as peças do pacote
"Public Gen 4 Tileset" (Eevee Expo, compilado por moca — créditos em
assets/gen4/pacote/CREDITS.txt). A colisão, as portas e os NPCs continuam os
do FireRed: só o desenho muda, e cada peça foi posta em cima dos quadradinhos
bloqueados do mapa antigo.

O pacote é de RPG Maker XP (quadradinho de 32px, quase tudo é 16px dobrado):
monta tudo em 32px e encolhe pela metade no fim.

    python3 tools/gen4/pallet_gen4.py
"""
import json
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
PAC = RAIZ / "assets/gen4/pacote"
T = 32
TILES = Image.open(PAC / "Tilesets/Custom Outside tileset.png").convert("RGBA")
AUTO = {n: Image.open(PAC / f"Autotiles/{n}.png").convert("RGBA")
        for n in ("dirt path", "Flowers1", "grass")}

MAPA = json.load(open(RAIZ / "assets/maps/kanto.json"))["pallet"]
W, H = MAPA["w"], MAPA["h"]
TAGS = MAPA["tags"]


def tag(x, y):
    if not (0 <= x < W and 0 <= y < H):
        return "1"
    return TAGS[y * W + x]


def peca(cx, cy, w=1, h=1):
    return TILES.crop((cx * T, cy * T, (cx + w) * T, (cy + h) * T))


base = Image.new("RGBA", (W * T, H * T))
over = Image.new("RGBA", (W * T, H * T))


def poe(img, x, y, camada=None):
    (camada or base).alpha_composite(img, (x * T, y * T))


# ---- chão: grama em tudo ----------------------------------------------------
GRAMA = peca(0, 0)
for y in range(H):
    for x in range(W):
        poe(GRAMA, x, y)

# ---- caminho de terra (autotile do RPG Maker XP) ----------------------------
CAMINHO = set()
def ret(x0, y0, x1, y1):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            CAMINHO.add((x, y))
ret(12, 0, 13, 9)      # saída pra Rota 1
ret(3, 8, 20, 9)       # rua das casas
ret(11, 8, 12, 15)     # descida
ret(11, 14, 18, 15)    # porta do laboratório


def autotile(img, x, y, dentro):
    """Monta o quadradinho (x,y) de um autotile de 96x128 pelos 4 cantos."""
    h = T // 2
    for qx, qy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        dx = -1 if qx == 0 else 1
        dy = -1 if qy == 0 else 1
        v, hz, d = dentro(x, y + dy), dentro(x + dx, y), dentro(x + dx, y + dy)
        if v and hz and d:              # meio
            bx, by = 32, 64
        elif v and hz:                  # canto de dentro
            bx, by = 64, 0
        elif not v and not hz:          # canto de fora
            bx, by = (0 if qx == 0 else 64), (32 if qy == 0 else 96)
        elif v:                         # borda do lado
            bx, by = (0 if qx == 0 else 64), 64
        else:                           # borda de cima/baixo
            bx, by = 32, (32 if qy == 0 else 96)
        q = img.crop((bx + qx * h, by + qy * h, bx + qx * h + h, by + qy * h + h))
        base.alpha_composite(q, (x * T + qx * h, y * T + qy * h))


for (x, y) in CAMINHO:
    autotile(AUTO["dirt path"], x, y,
             lambda a, b: (a, b) in CAMINHO or not (0 <= a < W and 0 <= b < H))

# ---- laguinho (desce pra Rota 21) --------------------------------------------
for y in range(17, 20):
    for x in range(7, 11):
        cx = 5 if x == 7 else 7 if x == 10 else 6
        cy = 6 if y == 17 else 7
        poe(peca(cx, cy), x, y)

# ---- árvores: uma por uma, inteiras, empilhadas de 2 em 2 ------------------
# A árvore sozinha do pacote (colunas 5-6, linhas 13-16): a copa passa meio
# quadradinho pra cada lado (linhas 14-15), o resto das colunas 4 e 7 é de
# outras peças e fica de fora.
def _arvore():
    spr = Image.new("RGBA", (4 * T, 4 * T))
    spr.alpha_composite(peca(5, 13, 2, 1), (T, 0))
    spr.alpha_composite(peca(5, 16, 2, 1), (T, 3 * T))
    meio = TILES.crop((4 * T + 24, 14 * T, 7 * T + 8, 16 * T))
    spr.alpha_composite(meio, (24, T))
    return spr
ARVORE = _arvore()

# onde ficam os pés (o quadradinho da esquerda do tronco): as duas beiradas
# descem até o fim do mapa, a fileira de cima tem o pé na linha 1
PES = []
for x in (0, 22):
    PES += [(x, y) for y in range(H - 1, -4, -2)]
for x in list(range(2, 12, 2)) + list(range(14, 22, 2)):
    PES += [(x, 1), (x, -1)]
def cola(camada, img, px, py):
    """alpha_composite que aceita sair do mapa (corta o que sobra)."""
    cx, cy = max(0, -px), max(0, -py)
    if cx >= img.width or cy >= img.height:
        return
    camada.alpha_composite(img.crop((cx, cy, img.width, img.height)), (px + cx, py + cy))


# de cima pra baixo: a de baixo tampa o tronco da de cima
for (x, y) in sorted(PES, key=lambda p: (p[1], p[0])):
    cola(base, ARVORE, (x - 1) * T, (y - 3) * T)

# ---- casas (telhado vermelho, porta na 2ª coluna) ----------------------------
import sys; sys.path.insert(0, str(Path(__file__).parent))
from casa_uma_chamine import casa_uma_chamine
CASA = casa_uma_chamine(TILES)       # 133..139, com uma chaminé só
for cx in (5, 14):
    base.alpha_composite(CASA, (cx * T, 2 * T))
    # o telhado de cima (linhas 2-3 do mapa) fica na frente do jogador
    over.alpha_composite(CASA.crop((0, 0, 5 * T, 2 * T)), (cx * T, 2 * T))

# ---- laboratório (prédio de escadinha, entrada no meio = porta 16,13) -------
# o prédio do pacote tem 6 de altura e o laboratório do FireRed tem 4:
# tira 1 fileira do meio do telhado (é tudo igual ali) e a ponta de cima
# fica na linha 9 da rua, por cima de quem passa
for i, ly in enumerate((117, 118, 120, 121, 122, 123)):
    base.alpha_composite(peca(0, ly, 7, 1), (13 * T, (9 + i) * T))
over.alpha_composite(peca(0, 117, 7, 1), (13 * T, 9 * T))

# ---- cercas ------------------------------------------------------------------
def cerca(x0, x1, y):
    for x in range(x0, x1 + 1):
        cx = 0 if x == x0 else 1
        poe(peca(cx, 33), x, y)
    poe(peca(1, 34), x1, y)   # o último poste
cerca(5, 8, 11)
cerca(13, 18, 16)

# ---- canteiro de flores (4x2, onde mora a MISSINGNITA) ----------------------
FLOR = AUTO["Flowers1"].crop((0, 0, 32, 32))
for y in (12, 13):
    for x in range(5, 9):
        poe(FLOR, x, y)

# ---- placas e caixas de correio ---------------------------------------------
PLACA = peca(0, 4)
for (x, y) in ((5, 14), (9, 11), (16, 16)):
    poe(PLACA, x, y)
CORREIO = peca(3, 21)
for x in (4, 13):
    poe(CORREIO, x, 7)

# ---- encolhe pra 16px --------------------------------------------------------
saida = RAIZ / "assets/maps/gen4"
saida.mkdir(exist_ok=True)
for nome, img in (("pallet", base), ("pallet_over", over)):
    img.resize((W * 16, H * 16), Image.NEAREST).save(saida / f"{nome}.png")
print("ok:", saida)
