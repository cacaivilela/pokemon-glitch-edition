"""A casa de telhado vermelho do pacote gen 4 vem com 2 chaminés (uma na
frente da outra). O CAIO pediu uma só (22/nov/2026): apaga a pequena da
frente, refaz o telhado com o desenho das telhas (repete a cada 12px) e
completa o pé da chaminé grande que ela tapava.

Devolve a casa (5x7 quadradinhos de 32px, linhas 133..139 do tileset)."""
from PIL import Image


def casa_uma_chamine(tiles, linha=133):
    """`linha`: onde a casa começa no tileset (133 = vermelha, 154 = azul)."""
    casa = tiles.crop((0, linha * 32, 5 * 32, (linha + 7) * 32))
    # a área das chaminés, nas coordenadas da casa (a do teste começava em x=64)
    X0 = 64
    a = casa.load()
    orig = casa.copy().load()
    # 1) telhado no lugar da chaminé pequena (e da sombra dela)
    for y in range(64, 112):
        for x in range(36, 58 if y < 80 else 63):
            sx = x
            while sx > 37:
                sx -= 12
            a[X0 + x, y] = orig[X0 + sx, y]
    # 2) o pé da chaminé grande: corpo igual à coluna 64, borda escura na 42
    for y in range(64, 80):
        for x in range(42, 66):
            a[X0 + x, y] = orig[X0 + 42, 60] if x < 44 else orig[X0 + 64, y]
    return casa


if __name__ == "__main__":
    import sys
    t = Image.open(sys.argv[1]).convert("RGBA")
    c = casa_uma_chamine(t)
    c.crop((64, 0, 160, 128)).resize((576, 768), Image.NEAREST).save(sys.argv[2])
