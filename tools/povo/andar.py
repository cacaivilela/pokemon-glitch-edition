"""OS BONECOS DE ANDAR do POVO DE KANTO FUNDIDO (PROJETO FUSÃO), pixel por pixel
em cima do boneco da pessoa (pedido do CAIO, 15/nov/2026). Vencido, cada um
volta a ser a pessoa de sempre (o boneco original).
Mesmas regras de tools/capangas/andar.py ( . = deixa, _ = apaga, `atras` = só no vazio).
   python3 tools/povo/andar.py
"""
import os, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "capangas"))
import andar as A
from PIL import Image

RAIZ, OW = A.RAIZ, A.OW
A.COR.update({
    "J": (148, 74, 189), "j": (180, 106, 222), "l": (230, 40, 60),                 # JYNX
    "G": (240, 152, 72), "H": (208, 112, 48), "V": (255, 230, 160), "v": (232, 200, 120),   # GROWLITHE
    "T": (240, 112, 64), "t": (200, 72, 40), "U": (248, 216, 72), "u": (220, 220, 232),    # MAGIKARP
    "S": (240, 140, 160), "s": (208, 100, 128), "x": (250, 250, 250),             # SLOWPOKE
})
ESCURA, CLARA, BRILHO = (222, 148, 115), (246, 189, 148), (255, 213, 180)
BAIXO, CIMA, LADO = A.BAIXO, A.CIMA, A.LADO


def pele(fr, escura, clara, brilho=None):
    A.trocar(fr, {ESCURA: escura, CLARA: clara, BRILHO: brilho or clara})


# --- ENFERMEIRA + JYNX: a cara roxa e a boca vermelha grandona
def enfermeira(fr, lado, dy):
    pele(fr, A.COR["J"], A.COR["j"], (200, 140, 235))
    if lado == BAIXO:
        for x in (6, 7, 8, 9):
            fr.putpixel((x, 24 + dy), A.COR["l"] + (255,))
    elif lado == LADO:
        for x in (4, 5):
            fr.putpixel((x, 25 + dy), A.COR["l"] + (255,))


# --- POLICIAL + GROWLITHE: orelha de cachorro, pele laranja e o rabo fofo
ORELHAS_CAO = [
    "..c..........c..",
    ".cHc........cHc.",
    ".cGHc......cHGc.",
    "..cGHc....cHGc..",
]
ORELHA_CAO_LADO = [
    ".........c......",
    "........cHc.....",
    ".......cGHc.....",
    "......cGGHc.....",
]
RABO_CAO = [
    "............ccc.",
    "...........cVVVc",
    "...........cVvVc",
    "............cvc.",
    "...........cGc..",
    "...........cHc..",
]


def policial(fr, lado, dy):
    pele(fr, A.COR["H"], A.COR["G"])
    A.carimbar(fr, ORELHA_CAO_LADO if lado == LADO else ORELHAS_CAO, 8 + dy)
    if lado != BAIXO:
        A.carimbar(fr, RABO_CAO, 19 + dy, "atras")


# --- PESCADOR + MAGIKARP: escamas laranja, os bigodões amarelos e a cauda de peixe
BIGODES = [
    ".U............U.",
    ".U............U.",
    "..U..........U..",
    "..U..........U..",
    "...U........U...",
]
CAUDA = [
    "...........cuc..",
    "..........cuuuc.",
    "...........ctc..",
    "..........cuuuc.",
    ".........cu...uc",
]


def pescador(fr, lado, dy):
    pele(fr, A.COR["t"], A.COR["T"], (255, 160, 112))
    if lado == BAIXO:
        A.carimbar(fr, BIGODES, 21 + dy, "atras")
    elif lado == LADO:
        A.carimbar(fr, ["..U.............", "..U.............", "...U............", "...U............"], 22 + dy, "atras")
        A.carimbar(fr, CAUDA, 22 + dy, "atras")
    else:
        A.carimbar(fr, [l[::-1] for l in CAUDA], 22 + dy, "atras")


# --- MONTANHISTA + GEODUDE: a pele virou pedra
def montanhista(fr, lado, dy):
    pele(fr, (128, 120, 104), (168, 160, 140), (200, 196, 180))


# --- VELHO + SLOWPOKE: a careca rosa e o rabo com a ponta branca
RABO_SLOW = [
    ".............cc.",
    "............cxxc",
    "............cxSc",
    "............cSc.",
    "...........cSc..",
    "...........csc..",
    "..........cSc...",
]


def velho(fr, lado, dy):
    pele(fr, A.COR["s"], A.COR["S"], (255, 184, 200))
    if lado != BAIXO:
        A.carimbar(fr, RABO_SLOW, 19 + dy, "atras")


POVO = {"enfermeirajynx": ("enfermeira", enfermeira), "policialgrowlithe": ("policial", policial),
        "pescadormagikarp": ("pescador", pescador), "montanhistageodude": ("montanhista", montanhista),
        "velhoslowpoke": ("velho", velho)}

if __name__ == "__main__":
    so = sys.argv[1:] or list(POVO)
    for nome in so:
        base_nome, fazer = POVO[nome]
        base = Image.open(f"{OW}/{base_nome}.png").convert("RGBA")
        folha = Image.new("RGBA", base.size, (0, 0, 0, 0))
        topo = base.crop((0, 0, 16, 32)).getbbox()[1]
        for lado in range(3):
            for col in range(4):
                caixa = (col * 16, lado * 32, col * 16 + 16, lado * 32 + 32)
                fr = base.crop(caixa)
                dy = fr.getbbox()[1] - base.crop((0, lado * 32, 16, lado * 32 + 32)).getbbox()[1]
                fazer(fr, lado, dy)
                folha.paste(fr, caixa[:2])
        folha.save(f"{OW}/{nome}.png")
        print("ok", nome)
    subprocess.run([sys.executable, f"{RAIZ}/tools/andar_meio.py", *so], check=True)
