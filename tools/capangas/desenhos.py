"""OS CAPANGAS FUNDIDOS do PROJETO FUSÃO (src/data/projeto-fusao.js), desenhados
PIXEL POR PIXEL em cima do sprite do próprio Pokémon (o CAIO pediu, 14/nov/2026;
o GIOVANNI-MEWTWO é dele).

Cada peça é uma grade de letras feita à mão: uma letra = um pixel.
   .  = deixa o que já tinha       _ = apaga (transparente)
O uniforme sai das cores do CAPANGA do FIRERED (assets/sprites/trainers/rocket.png).
   python3 tools/capangas/desenhos.py      (grava dev/captures/capanga<bicho>.png)
"""
import os, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# o uniforme do capanga (cores do sprite do FIRERED)
UNIFORME = {
    "k": (16, 16, 16),
    "c": (57, 57, 74), "a": (82, 82, 106), "b": (123, 123, 148), "j": (180, 180, 197), "g": (205, 205, 222),
    "w": (240, 240, 248),
    "m": (246, 106, 98), "n": (164, 74, 65), "p": (213, 98, 90),
    "e": (230, 180, 164), "h": (197, 148, 139), "i": (255, 222, 222), "d": (115, 90, 74),
}

# o BONÉ da ROCKET, de frente, com o R vermelho
BONE = [
    "......kkkkkk......",
    "....kkbbbbbbkk....",
    "...kbjjbbbbbbbak..",
    "..kbjbbbmmmbbbaak.",
    "..kbbbbbmbbmbbaak.",
    "..kbbbbbmmmbbaaak.",
    "..kabbbbmbmbbaaak.",
    "..kaabbbmbbmaaack.",
    ".kccccccccccccccck",
    ".kkcccccccccccckk.",
    "...kkkkkkkkkkkk...",
]

# o boné SEM o R (no MEOWTH, quem fica na frente é a moeda dele)
BONE_LISO = [l.replace("m", "b") for l in BONE]

# o boné PEQUENO (cabeça de RATTATA é pequena)
BONE_P = [
    "....kkkkkk....",
    "..kkbbbbbbkk..",
    ".kbjbbmmbbbak.",
    ".kbbbbmbmbbak.",
    ".kabbbmmbbaak.",
    ".kaabbmbmaaak.",
    "kcccccccccccck",
    ".kkkkkkkkkkkk.",
]

# o R grande da camisa (os buracos deixam aparecer o corpo do bicho)
LETRA_R = [
    "kkkkkkkk..",
    "kmmmmmmmk.",
    "kmnkkkkmnk",
    "kmnk..kmnk",
    "kmnkkkkmnk",
    "kmmmmmmmk.",
    "kmnkkmnk..",
    "kmnk.kmnk.",
    "kmnk..kmnk",
    "kkkk..kkkk",
]

# o BRAÇO do capanga: manga escura e luva cinza (este é o da esquerda)
BRACO = [
    "..kkkkk",
    ".kcaaak",
    "kcaaak.",
    "kcaak..",
    "kcak...",
    "kjjjk..",
    "kjwgjk.",
    "kjgjjk.",
    ".kjjk..",
    "..kk...",
]


def espelho(grade):
    return [l[::-1] for l in grade]


def carimbar(im, grade, x, y, cores):
    for dy, linha in enumerate(grade):
        for dx, ch in enumerate(linha):
            if ch == ".":
                continue
            px, py = x + dx, y + dy
            if not (0 <= px < im.width and 0 <= py < im.height):
                continue
            im.putpixel((px, py), (0, 0, 0, 0) if ch == "_" else cores[ch] + (255,))


def trocar(im, caixa, de, para):
    """troca, dentro da caixa, cada cor `de` pela cor `para` (pixel por pixel)"""
    x0, y0, x1, y1 = caixa
    for y in range(y0, y1):
        for x in range(x0, x1):
            p = im.getpixel((x, y))
            if p[3] and p[:3] in de:
                im.putpixel((x, y), de[p[:3]] + (255,) if para is None else para + (255,))


def capangakoffing():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/109.png").convert("RGBA")
    roxo, sombra = (189, 123, 180), (148, 82, 139)
    # a caveira da barriga some (vira corpo) — o R da ROCKET entra no lugar
    trocar(im, (37, 50, 51, 64), {(246, 238, 148): roxo, (213, 205, 106): sombra}, None)
    carimbar(im, LETRA_R, 39, 52, UNIFORME)
    carimbar(im, BRACO, 27, 45, UNIFORME)
    carimbar(im, espelho(BRACO), 60, 45, UNIFORME)
    carimbar(im, BONE, 36, 26, UNIFORME)
    return im


def capangaekans():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/023.png").convert("RGBA")
    carimbar(im, LETRA_R, 33, 53, UNIFORME)          # no meio da rodilha
    carimbar(im, BRACO, 30, 45, UNIFORME)            # os braços saem do pescoço
    carimbar(im, espelho(BRACO), 50, 44, UNIFORME)
    carimbar(im, BONE, 33, 22, UNIFORME)
    return im


def capangagrimer():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/088.png").convert("RGBA")
    # as mãos de lodo viram LUVAS e os braços viram MANGA (troca cor por cor)
    lodo_luva = {(238, 172, 230): UNIFORME["w"], (205, 139, 197): UNIFORME["g"], (189, 123, 189): UNIFORME["j"],
                 (148, 74, 156): UNIFORME["b"], (90, 49, 115): UNIFORME["a"]}
    lodo_manga = {(238, 172, 230): UNIFORME["b"], (205, 139, 197): UNIFORME["a"], (189, 123, 189): UNIFORME["a"],
                  (148, 74, 156): UNIFORME["c"], (90, 49, 115): UNIFORME["c"]}
    trocar(im, (19, 29, 34, 41), lodo_luva, None)    # a mão da esquerda
    trocar(im, (32, 41, 36, 46), lodo_manga, None)
    trocar(im, (50, 47, 61, 58), lodo_luva, None)    # a da direita (dobrada na barriga)
    carimbar(im, LETRA_R, 41, 50, UNIFORME)
    carimbar(im, BONE, 38, 21, UNIFORME)
    return im


def capangameowth():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/052.png").convert("RGBA")
    orig = im.copy()
    pata_luva = {(255, 230, 131): UNIFORME["w"], (255, 255, 180): UNIFORME["w"], (222, 189, 57): UNIFORME["g"],
                 (205, 164, 0): UNIFORME["j"], (139, 106, 0): UNIFORME["b"], (230, 230, 230): UNIFORME["g"]}
    trocar(im, (29, 47, 40, 55), pata_luva, None)    # a pata da esquerda vira luva
    trocar(im, (50, 44, 58, 51), pata_luva, None)    # e a da direita (no peito)
    carimbar(im, LETRA_R, 41, 53, UNIFORME)
    carimbar(im, BONE_LISO, 35, 25, UNIFORME)
    # a MOEDA volta pra frente do boné (os pixels dourados dela, um por um)
    ouro = {(255, 213, 0), (205, 164, 0), (255, 255, 255), (148, 90, 0), (255, 230, 131)}
    for y in range(28, 36):
        for x in range(40, 48):
            p = orig.getpixel((x, y))
            if p[3] and p[:3] in ouro:
                im.putpixel((x, y), p)
    return im


def capangarattata():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/019.png").convert("RGBA")
    pata_luva = {(238, 222, 180): UNIFORME["w"], (205, 172, 98): UNIFORME["g"], (164, 115, 8): UNIFORME["j"],
                 (98, 74, 8): UNIFORME["b"]}
    trocar(im, (30, 57, 37, 62), pata_luva, None)
    trocar(im, (42, 58, 49, 64), pata_luva, None)
    trocar(im, (59, 54, 65, 60), pata_luva, None)    # a de trás
    carimbar(im, LETRA_R, 48, 42, UNIFORME)
    carimbar(im, BONE_P, 33, 32, UNIFORME)
    return im


def capangazubat():
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/041.png").convert("RGBA")
    # as pernas compridas viram a CALÇA do uniforme (azul do ZUBAT → cinza escuro)
    calca = {(139, 180, 238): UNIFORME["b"], (98, 123, 180): UNIFORME["a"], (74, 65, 123): UNIFORME["c"],
             (189, 205, 255): UNIFORME["j"]}
    trocar(im, (55, 52, 74, 65), calca, None)
    carimbar(im, LETRA_R, 51, 37, UNIFORME)          # o R na asa, como bandeira
    carimbar(im, BONE_P, 29, 43, UNIFORME)
    return im


# o BONÉ GRANDE (cabeça de SNORLAX): cada linha = quantos pontos na frente + os pixels
BONE_G_LINHAS = [
    (10, "kkkkkkkk"),
    (7, "kkkbbbbbbbbkkk"),
    (5, "kkbbbbbbbbbbbbbbkk"),
    (4, "kbjjbbbbbmmmmbbbbbbak"),
    (3, "kbjjbbbbbbmbbbmbbbbbaak"),
    (3, "kbjbbbbbbbmbbbmbbbbbaak"),
    (2, "kbjbbbbbbbbmmmmbbbbbbaaak"),
    (2, "kbbbbbbbbbbmbmbbbbbbbaaak"),
    (2, "kabbbbbbbbbmbbmbbbbbbaaak"),
    (2, "kaabbbbbbbbmbbbmbbbbaaack"),
    (1, "kccccccccccccccccccccccccck"),
    (0, "kccccccccccccccccccccccccccck"),
    (1, "kkkkkkkkkkkkkkkkkkkkkkkkkkk"),
]
BONE_G = ["." * n + l for n, l in BONE_G_LINHAS]


def capangasnorlax():
    """a fusão que NÃO deu certo: o SNORLAX nem entrou, o capanga só ficou gordo"""
    im = Image.open(f"{RAIZ}/assets/sprites/pokemon/143.png").convert("RGBA")
    # o corpo verde-azulado do SNORLAX vira o uniforme (mangas, costas, orelhas)
    uniforme = {(16, 57, 65): UNIFORME["c"], (49, 90, 123): UNIFORME["a"], (82, 139, 172): UNIFORME["b"],
                (115, 164, 189): UNIFORME["j"]}
    trocar(im, (0, 0, 96, 96), uniforme, None)
    # a cara vira cara de gente
    pele = {(246, 230, 189): UNIFORME["e"], (230, 197, 172): UNIFORME["h"], (246, 213, 189): UNIFORME["i"]}
    trocar(im, (36, 24, 66, 44), pele, None)
    # o barrigão: a camisa preta esticada (e o R lá no meio)
    camisa = {(246, 230, 189): UNIFORME["b"], (246, 213, 189): UNIFORME["a"], (230, 197, 172): UNIFORME["a"]}
    trocar(im, (31, 44, 70, 72), camisa, None)
    trocar(im, (31, 72, 70, 80), pele, None)         # a camisa ficou curta: a barriga aparece embaixo
    carimbar(im, LETRA_R, 44, 52, UNIFORME)
    # os pés viram botas
    bota = {(246, 230, 189): UNIFORME["a"], (246, 213, 189): UNIFORME["a"], (230, 197, 172): UNIFORME["c"],
            (98, 65, 32): UNIFORME["k"], (164, 115, 82): UNIFORME["b"]}
    trocar(im, (18, 60, 36, 80), bota, None)
    trocar(im, (58, 64, 80, 82), bota, None)
    carimbar(im, BONE_G, 35, 13, UNIFORME)
    return im


DESENHOS = {"capangasnorlax": capangasnorlax, "capangazubat": capangazubat, "capangakoffing": capangakoffing, "capangaekans": capangaekans, "capangagrimer": capangagrimer,
            "capangameowth": capangameowth, "capangarattata": capangarattata}

if __name__ == "__main__":
    # o CAPANGA-SNORLAX quem desenha é o CAIO (o meu ficou guardado em
    # tools/capangas/capangasnorlax_meu.png): só sai daqui se pedir pelo nome
    so = sys.argv[1:] or [n for n in DESENHOS if n != "capangasnorlax"]
    for nome in so:
        im = DESENHOS[nome]()
        im.save(f"{RAIZ}/dev/captures/{nome}.png")
        print("ok", nome)
