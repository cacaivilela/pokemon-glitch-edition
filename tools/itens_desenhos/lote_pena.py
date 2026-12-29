"""A PENA BONITA (ideia do CAIO, dez/2026): o presente do GORDO ENTALADO da
ESTRADA DA VITÓRIA. Ele jura que caiu por causa dela: pesa 3 miligramas.
Pixel por pixel, como os outros lotes ('k' é o contorno)."""
from itens_sprites import item, hexa

item("pena bonita", [
    "................",
    "..........kkkk..",
    "........kkPPPk..",
    ".......kPPPwPk..",
    "......kPPPwPPk..",
    ".....kPPPwPLk...",
    ".....kPPwPLLk...",
    "....kLPwPLLk....",
    "....kLwLLLk.....",
    "...kBwLLLkk.....",
    "...kwBLLBk......",
    "...wBBBkk.......",
    "..kwkkk.........",
    "..w.............",
    ".k..............",
    "................",
], {"k": hexa("#4a3868"), "P": hexa("#f898c8"), "L": hexa("#b890f0"), "B": hexa("#78b8f8"), "w": hexa("#fff4d8")})
