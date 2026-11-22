"""O POVO DE KANTO FUNDIDO pela ROCKET (PROJETO FUSÃO, src/data/projeto-fusao.js):
os desenhos de BATALHA, pixel por pixel em cima do sprite do Pokémon (pedido do
CAIO, 15/nov/2026 — a ENFERMEIRA JOY com a JYNX foi ideia dele).
Mesmas regras de tools/capangas/desenhos.py: grade de letras, uma letra = um pixel.
   python3 tools/povo/desenhos.py     (grava dev/captures/<id>.png)
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "capangas"))
from desenhos import carimbar, trocar, espelho, RAIZ
from PIL import Image

COR = {
    "k": (24, 24, 16), "w": (255, 255, 255), "W": (232, 232, 240), "p": (180, 180, 196), "r": (230, 50, 60),
    "R": (170, 30, 40),
    # quepe da polícia
    "B": (72, 64, 160), "b": (104, 96, 200), "D": (40, 32, 96), "Y": (248, 208, 48), "y": (200, 150, 24),
    # chapéu do montanhista e barba
    "O": (128, 120, 64), "o": (168, 160, 88), "L": (200, 192, 120), "Q": (80, 72, 40),
    "N": (120, 72, 40), "n": (160, 104, 56),
}

# a touca de enfermeira, com a cruz vermelha
TOUCA = [
    "....kkkkkk....",
    "..kkwwwwwwkk..",
    ".kwwwwrrwwwwk.",
    ".kwwwrrrrwwwk.",
    ".kwwwwrrwwwwk.",
    "kpwwwwwwwwwwpk",
    ".kkkkkkkkkkkk.",
]


# o avental branco da enfermeira
AVENTAL = [
    ".....kkkkkk.....",
    "....kwwwwwwk....",
    "....kwwwwwwk....",
    "...kwwwwwwwwk...",
    "...kwwwwwwwwk...",
    "...kwwwwwwwWk...",
    "..kwwwwwwwwwWk..",
    "..kwwwwwwwwwWk..",
    "..kwwwwwwwwwWk..",
    ".kwwwwwwwwwwWWk.",
    ".kwwwwwwwwwwWWk.",
    ".kwwwwwwwwwwWWk.",
    "kwwwwwwwwwwwwWWk",
    "kWwwwwwwwwwwWWWk",
    ".kkkkkkkkkkkkkk.",
]


def enfermeirajynx():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/124.png").convert("RGBA")
    # o cabelo loiro da JYNX vira o cabelo rosa da JOY
    trocar(im, (0, 0, 96, 96), {(255, 246, 189): (255, 214, 230), (255, 230, 82): (248, 168, 200),
                                (222, 172, 49): (224, 120, 168), (139, 90, 57): (160, 64, 112)}, None)
    # o vestido vermelho vira o vestido rosa, e a parte clara da frente vira o avental branco
    trocar(im, (0, 44, 96, 96), {(255, 115, 115): (250, 250, 255), (246, 49, 90): (248, 150, 190),
                                 (189, 49, 98): (214, 104, 156), (131, 41, 74): (160, 70, 120)}, None)
    carimbar(im, AVENTAL, 36, 55, COR)
    carimbar(im, TOUCA, 41, 15, COR)
    return im


QUEPE = [
    "....kkkkkkkk....",
    "..kkbbbbbbbbkk..",
    ".kbbbbbbYYbbBBk.",
    ".kbbbbbYYYYbBBk.",
    ".kBbbbbbYYbbBDk.",
    ".kBBBBBBBBBBBDk.",
    "kDDDDDDDDDDDDDDk",
    ".kkDDDDDDDDDDkk.",
    "...kkkkkkkkkk...",
]
ESTRELA = [
    "..Y..",
    ".YYY.",
    "YYYYY",
    ".YyY.",
    "Y...Y",
]


def policialgrowlithe():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/058.png").convert("RGBA")
    carimbar(im, QUEPE, 26, 26, COR)
    carimbar(im, ESTRELA, 33, 54, COR)               # o distintivo na juba do peito
    return im


BONE_PESCADOR = [
    "....kkkkkkkk....",
    "..kkwwwwwwwwkk..",
    ".kwwwwwwwwwwwWk.",
    ".kwwwwrrrrwwwWk.",
    ".kWwwwrrrrwwWWk.",
    ".kWWWWWWWWWWWWk.",
    "kRRrrrrrrrrrrRRk",
    ".kkRRRRRRRRRRkk.",
    "...kkkkkkkkkk...",
]


def pescadormagikarp():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/129.png").convert("RGBA")
    # a COROA amarela sai (pixel por pixel, só os amarelos e o contorno dela): no lugar, o boné
    for y in range(14, 34):
        for x in range(26, 50):
            r, g, b, a = im.getpixel((x, y))
            if a and (y < 26 or (r > 190 and g > 140 and b < 140)):
                im.putpixel((x, y), (0, 0, 0, 0))
    carimbar(im, BONE_PESCADOR, 28, 26, COR)
    return im


CHAPEU = [
    "......kkkkkkkk......",
    "....kkoooooooLkk....",
    "...kooooooooLLLok...",
    "...kOOooooooooOOk...",
    "..kkkkkkkkkkkkkkkk..",
    ".kLLooooooooooooOOk.",
    "kooooooooooooooOOOQk",
    ".kkkkkkkkkkkkkkkkkk.",
]
BARBA = [
    ".kk........kk.",
    "knnk......knnk",
    "knnnkkkkkknnnk",
    ".knnnnnnnnnnk.",
    ".knNnnnnnnNnk.",
    "..kNnnnnnnNk..",
    "...kkNNNNkk...",
]


def montanhistageodude():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/074.png").convert("RGBA")
    carimbar(im, CHAPEU, 40, 30, COR)
    carimbar(im, BARBA, 42, 52, COR)
    return im


BIGODE = [
    "...kkk......kkk...",
    ".kkwwwk....kwwwkk.",
    "kwwwwwwkkkkwwwwwwk",
    "kpwwwwwwwwwwwwwwpk",
    ".kkpwwwkkkkwwwpkk.",
    "...kkk......kkk...",
]
SOBRANCELHA = [
    ".kkkkk.",
    "kwwwwpk",
    ".kkkkk.",
]


def velhoslowpoke():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/079.png").convert("RGBA")
    carimbar(im, BIGODE, 24, 57, COR)
    carimbar(im, SOBRANCELHA, 36, 49, COR)
    return im


DESENHOS = {"enfermeirajynx": enfermeirajynx, "policialgrowlithe": policialgrowlithe, "pescadormagikarp": pescadormagikarp,
            "montanhistageodude": montanhistageodude, "velhoslowpoke": velhoslowpoke}

if __name__ == "__main__":
    for nome in sys.argv[1:] or list(DESENHOS):
        DESENHOS[nome]().save(f"{RAIZ}/dev/captures/{nome}.png")
        print("ok", nome)
