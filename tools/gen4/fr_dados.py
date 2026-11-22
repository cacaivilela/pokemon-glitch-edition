"""Lê os dados originais (decomp pret/pokefirered, no cache local) de um mapa
de fora: metatile de cada quadradinho, tilesets e comportamento. Serve pra
saber O QUE cada quadradinho é (árvore, casa, caminho...) na hora de trocar
pelo desenho gen 4."""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(AQUI))
from tileset import Tileset, fetch, folder_for, draw_metatile, behavior_of, NUM_PRIMARY  # noqa: E402
import fetch_maps as FM  # noqa: E402

KANTO_FORA = """PalletTown Route1 ViridianCity Route2 ViridianForest PewterCity Route3
Route4 CeruleanCity Route24 Route25 Route5 Route6 VermilionCity Route11 Route9
Route10 LavenderTown Route8 Route7 CeladonCity SaffronCity Route16 Route17
Route18 FuchsiaCity Route12 Route13 Route14 Route15 Route19 Route20
CinnabarIsland Route21_North Route21_South Route22 Route23""".split()

_LAY = None


def mapa(folder):
    global _LAY
    if _LAY is None:
        _LAY = FM.layouts()
    mj = json.loads(fetch(f"data/maps/{folder}/map.json", binary=False))
    lay = _LAY[mj["layout"]]
    w, h = lay["width"], lay["height"]
    prim = Tileset(folder_for(lay["primary_tileset"]))
    secn = lay.get("secondary_tileset")
    sec = Tileset(folder_for(secn)) if secn else None
    b = fetch(lay["blockdata_filepath"])
    cel = [int.from_bytes(b[i * 2:i * 2 + 2], "little") for i in range(w * h)]
    mids = [v & 0x3FF for v in cel]
    beh = [behavior_of(prim, sec, m) for m in mids]
    return {"id": FM.game_id(folder), "folder": folder, "w": w, "h": h,
            "prim": prim, "sec": sec, "secn": secn or "", "mids": mids, "beh": beh}


def chave(m, mid):
    """nome único do metatile: 'P123' (tileset geral) ou 'Pallet:12'."""
    if mid < NUM_PRIMARY:
        return f"P{mid}"
    return f"{m['secn'].replace('gTileset_', '')}:{mid - NUM_PRIMARY}"


def desenho(m, mid):
    """o metatile desenhado (16x16 RGBA, chão + por cima)."""
    from PIL import Image
    buf = bytearray(16 * 16 * 4)
    draw_metatile(m["prim"], m["sec"], mid, buf, 0, 0, 16, "all")
    return Image.frombytes("RGBA", (16, 16), bytes(buf))
