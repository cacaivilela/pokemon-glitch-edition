"""OS BONECOS DE ANDAR dos CAPANGAS FUNDIDOS (PROJETO FUSÃO), pixel por pixel
em cima do capanga do FIRERED (assets/sprites/overworld/rocket.png). Pedido
do CAIO (15/nov/2026). Depois de vencido, o capanga volta a ser o "rocket"
de sempre — menos o CAPANGA-SNORLAX, que continua gordo.

Cada peça é uma grade de letras feita à mão (16 de largura, como o quadro):
   .  = deixa o que já tinha      _ = apaga
`sobre` desenha por cima; `atras` só onde está vazio (asa, rabo atrás do corpo).
As grades são do quadro PARADO; nos quadros de passo o corpo desce 1 pixel e
a peça desce junto.
   python3 tools/capangas/andar.py   (grava overworld/capanga<bicho>.png e o meio passo)
"""
import os, subprocess, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OW = f"{RAIZ}/assets/sprites/overworld"

COR = {
    "c": (0, 0, 0), "k": (74, 74, 90), "g": (197, 197, 213), "h": (255, 255, 255),
    # ZUBAT
    "Q": (98, 123, 180), "q": (139, 180, 238), "P": (180, 82, 156),
    # KOFFING
    "F": (189, 123, 180), "f": (148, 82, 139), "3": (222, 156, 213),
    # EKANS
    "E": (205, 98, 180), "e": (164, 74, 139), "4": (238, 164, 213), "Y": (255, 213, 106),
    # GRIMER
    "G": (189, 123, 189), "2": (148, 74, 156), "5": (238, 172, 230), "6": (205, 139, 197),
    # MEOWTH
    "X": (40, 32, 32), "s": (255, 115, 82), "M": (255, 230, 131), "O": (148, 65, 0), "y": (205, 164, 0), "Z": (255, 213, 0),
    # RATTATA
    "R": (180, 115, 189), "r": (139, 74, 139), "p": (213, 156, 213),
    # SNORLAX
    "K": (24, 24, 32), "i": (230, 106, 74), "S": (230, 180, 164), "7": (197, 148, 139), "W": (246, 230, 189), "o": (164, 115, 82),
}
PELE = [(222, 148, 115), (246, 189, 148), (123, 65, 65)]   # a pele do capanga (escura, clara, boca)

BAIXO, CIMA, LADO = 0, 1, 2


def espelho(grade):
    return [l[::-1] for l in grade]


def carimbar(fr, grade, y0, modo="sobre"):
    for dy, linha in enumerate(grade):
        assert len(linha) == 16, (linha, len(linha))
        for x, ch in enumerate(linha):
            y = y0 + dy
            if ch == "." or not (0 <= y < 32):
                continue
            if ch == "_":
                fr.putpixel((x, y), (0, 0, 0, 0)); continue
            if modo == "atras" and fr.getpixel((x, y))[3]:
                continue
            fr.putpixel((x, y), COR[ch] + (255,))


def trocar(fr, mapa, y0=0, y1=32):
    for y in range(max(0, y0), min(32, y1)):
        for x in range(16):
            p = fr.getpixel((x, y))
            if p[3] and p[:3] in mapa:
                fr.putpixel((x, y), mapa[p[:3]] + (255,))


# ---------------------------------------------------------------- ZUBAT
ASA = [
    "c...............",
    "Qc..............",
    "PQc.............",
    "PPQc............",
    "PPPQc...........",
    "PPPQc...........",
    "cPPQc...........",
    ".cPQc...........",
    "..cQc...........",
    "...cc...........",
]
ASAS = [a[:5] + "......" + espelho([a])[0][11:] for a in ASA]


def zubat(fr, lado, dy):
    pele_azul = {PELE[0]: COR["Q"], PELE[1]: COR["q"], PELE[2]: COR["Q"]}
    if lado == LADO:
        carimbar(fr, espelho(ASA), 7 + dy, "atras")
        trocar(fr, pele_azul)
        trocar(fr, {(57, 57, 24): COR["q"]}, 19 + dy, 22 + dy)      # o olho some: ZUBAT não tem olho
    else:
        carimbar(fr, ASAS, 7 + dy, "atras")
        trocar(fr, pele_azul)
        if lado == BAIXO:                                           # o olho some
            for x in (6, 9):
                fr.putpixel((x, 19 + dy), COR["Q"] + (255,))


# ---------------------------------------------------------------- KOFFING
BOLA = [
    ".cFFF3FFFFFFFFc.",
    "cgF33FFFFFfFFFgc",
    "cgF3FFFfFFFFFFgc",
    "cFFFFFFFFFFfFFFc",
    ".cFfFFFFFFFFFfc.",
    "..ccFFFFFFFFcc..",
]
BOLA_LADO = [
    "...cFFFFFc......",
    "..cF3FFFFFc.....",
    ".cF33FFFfFFc....",
    ".cgF3FFFFFFc....",
    ".cFfFFFFFFFc....",
    "..cFFFFFfFc.....",
    "...ccccccc......",
]


def koffing(fr, lado, dy):
    if lado == LADO:
        carimbar(fr, BOLA_LADO, 23 + dy)
    else:
        carimbar(fr, BOLA, 23 + dy)


# ---------------------------------------------------------------- EKANS
RABO = [
    "___cEEEEEEc_____",
    "__cE4EEEEEEc____",
    "__cEEYYYYEEEcc__",
    "__ceEEEEEEEEE4c_",
    "___cccccccccccc_",
]
RABO_LADO = [
    "___cEEEEEc______",
    "__cE4EEEEEc_____",
    "__cEYYYYEEEcc___",
    "__ceEEEEEEEE4c__",
    "___ccccccccccc__",
]


def ekans(fr, lado, dy):
    carimbar(fr, RABO_LADO if lado == LADO else RABO, 27)          # as pernas viraram rabo
    trocar(fr, {PELE[0]: COR["e"], PELE[1]: COR["E"]})             # a pele de cobra


# ---------------------------------------------------------------- GRIMER
POCA = [
    "..cG5GGGGGG2c...",
    ".cG5GGGGGGGG2Gc.",
    "cG5GG6GGGG6GGG2c",
    "cGGG6GGGGGGG6G2c",
    ".cccccccccccccc.",
]


def grimer(fr, lado, dy):
    carimbar(fr, POCA, 27)                                          # derretendo da cintura pra baixo
    trocar(fr, {PELE[0]: COR["2"], PELE[1]: COR["G"], PELE[2]: COR["2"]})
    trocar(fr, {COR["g"]: COR["6"], COR["h"]: COR["5"]}, 22 + dy, 28)   # as luvas pingando lodo


# ---------------------------------------------------------------- MEOWTH
ORELHAS_GATO = [
    "...c........c...",
    "..cXc......cXc..",
    "..cXsc....csXc..",
    "...cc......cc...",
]
MOEDA = [
    ".......ZZ.......",
    ".......yy.......",
]
ORELHA_GATO_LADO = [
    "........c.......",
    ".......cXc......",
    ".......cXsc.....",
    "......cXXXc.....",
]
MOEDA_LADO = [
    "..Z.............",
    "..y.............",
]
RABO_GATO = [
    "............cc..",
    "...........cOOc.",
    "............cOc.",
    "............cMc.",
    "...........cMc..",
    "...........cMc..",
    "..........cMc...",
    "..........cc....",
]


def meowth(fr, lado, dy):
    if lado == LADO:
        carimbar(fr, ORELHA_GATO_LADO, 8 + dy)
        carimbar(fr, MOEDA_LADO, 14 + dy)
        carimbar(fr, RABO_GATO, 20 + dy, "atras")
    else:
        carimbar(fr, ORELHAS_GATO, 9 + dy)
        if lado == BAIXO:
            carimbar(fr, MOEDA, 14 + dy)
        else:
            carimbar(fr, RABO_GATO, 20 + dy, "atras")


# ---------------------------------------------------------------- RATTATA
ORELHAS_RATO = [
    "..ccc......ccc..",
    ".cRpRc....cRpRc.",
    ".cRppc....cppRc.",
    "..cRc......cRc..",
]
ORELHA_RATO_LADO = [
    "......ccc.......",
    ".....cRpRc......",
    ".....cRppc......",
    "......cRc.......",
]
RABO_RATO = [
    "..............cc",
    ".............cRc",
    "..............cR",
    "..............cR",
    ".............cRc",
    ".............cRc",
    "............cRc.",
    "............cc..",
]


def rattata(fr, lado, dy):
    carimbar(fr, ORELHA_RATO_LADO if lado == LADO else ORELHAS_RATO, 9 + dy)
    carimbar(fr, RABO_RATO if lado == LADO else espelho(RABO_RATO) if lado == CIMA else RABO_RATO, 18 + dy, "atras")
    if lado == BAIXO:                                               # os dentões
        fr.putpixel((7, 22 + dy), COR["h"] + (255,)); fr.putpixel((8, 22 + dy), COR["h"] + (255,))
    elif lado == LADO:
        fr.putpixel((3, 22 + dy), COR["h"] + (255,))


# ---------------------------------------------------------------- SNORLAX (o desenho dele: camisa
# preta curta com o R, barrigão de fora com umbigo, shortinho preto, orelhas e pés de SNORLAX)
ORELHAS_SNORLAX = [
    "..c..........c..",
    "..cc........cc..",
    "..cKc......cKc..",
    "..cKKc....cKKc..",
]
ORELHA_SNORLAX_LADO = [
    ".........c......",
    "........cc......",
    ".......cKc......",
    "......cKKc......",
]
GORDO = [
    ".cKKKKKKKKKKKKc.",
    "cKKKKKKiiKKKKKKc",
    "cgKKKKKiKKKKKKgc",
    "cgKKKKKiiKKKKKgc",
    "cSSSSSSSSSSSSSSc",
    "cSSSSSS7SSSSSS7c",
    ".cKKKKKKKKKKKKc.",
    ".cWWoc....coWWc.",
    "__________________"[:16],
]
GORDO_COSTAS = [l.replace("i", "K") if n < 4 else l.replace("7", "S") for n, l in enumerate(GORDO)]
GORDO_LADO = [
    "..cKKKKKKKKc____",
    ".cKKKKKKKKKKc___",
    "cKKKKKgKKKKKKc__",
    "cSSSKgKKKKKKKc__",
    "cSSSSSSSSSKKKc__",
    "cSSSSSSSSSSSc___",
    ".cKKKKKKKKKKc___",
    "..cWoc..cWoc____",
    "________________",
]


def snorlax(fr, lado, dy):
    creme = {PELE[0]: (230, 197, 172), PELE[1]: COR["W"]}          # a cara cor de SNORLAX
    trocar(fr, creme)
    if lado == LADO:
        carimbar(fr, ORELHA_SNORLAX_LADO, 8 + dy)
        carimbar(fr, GORDO_LADO, 23 + dy)
    else:
        carimbar(fr, ORELHAS_SNORLAX, 9 + dy)
        carimbar(fr, GORDO if lado == BAIXO else GORDO_COSTAS, 23 + dy)


CAPANGAS = {
    "capangazubat": zubat, "capangakoffing": koffing, "capangaekans": ekans, "capangagrimer": grimer,
    "capangameowth": meowth, "capangarattata": rattata, "capangasnorlax": snorlax,
}

if __name__ == "__main__":
    base = Image.open(f"{OW}/rocket.png").convert("RGBA")
    so = sys.argv[1:] or list(CAPANGAS)
    for nome in so:
        folha = Image.new("RGBA", base.size, (0, 0, 0, 0))
        for lado in range(3):
            for col in range(4):
                caixa = (col * 16, lado * 32, col * 16 + 16, lado * 32 + 32)
                fr = base.crop(caixa)
                dy = fr.getbbox()[1] - 11                       # o passo desce o corpo 1 pixel
                CAPANGAS[nome](fr, lado, dy)
                folha.paste(fr, caixa[:2])
        folha.save(f"{OW}/{nome}.png")
        print("ok", nome)
    subprocess.run([sys.executable, f"{RAIZ}/tools/andar_meio.py", *so], check=True)
