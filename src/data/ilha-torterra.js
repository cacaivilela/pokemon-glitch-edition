// A ILHA QUE É UM TORTERRA (pedido do CAIO, 13/nov/2026: "faz ter uma ilha no
// meio do mar que na verdade é um torterra" → "vai ser um torterra de 1000 anos
// que criou raiz na água"; modelo 3D da Pokemon-3D-api, licença MIT,
// assets/modelos/torterra.glb). O KYOGRE, o GROUDON e o RAYQUAZA ficavam na
// ilha e foram TIRADOS a pedido dele ("tire") — não pôr de volta.
//
// No meio do mar da ROTA 20 tem uma ilha com uma árvore. Você sobe nela e anda
// em cima... e ela é o CASCO de um TORTERRA tão velho que as pernas viraram
// raiz no fundo do mar. A cara dele fica na água, na frente da ilha: fala com
// ele (de frente, surfando) e ele acorda.
// Pegou o TORTERRA: ele arranca as raízes e a ilha some (sobram as raízes boiando).
// VENCEU (sem pegar): aparece uma RAIZ brilhando no casco; puxou, ele se solta do
// fundo e vira sua MONTARIA GIGANTE (pedido dele: "depois de derrotá-lo aparece
// uma raiz nele que ao puxar ele vira montaria"; gigante na terra E no mar;
// chama com o item RAIZ DO TORTERRA, que não ocupa lugar na equipe).
// Atalho: ?ilhatorterra=1 (te põe surfando do lado dela)
export const ILHA_TORTERRA = {
  mapa: "route20",
  // o MEIO do casco (em tiles) e o tamanho do bicho de ponta a ponta (px)
  meio: { x: 11, y: 9 },
  comprimento: 260,
  // tombado pra câmera, pra a gente ver o CASCO de cima (e não a barriga)
  inclina: 0.35,
  // quanto do bicho fica pra baixo da água (fração da altura dele na foto, de baixo)
  afundado: 0.42,
  // acordado ele levanta: a cara sai da água
  afundadoAcordado: 0.2,
  // o casco: as linhas da ilha em que dá pra andar (medidas na foto de
  // dev/ilhatorterragrade.html). A 1ª linha é y = casco0.y, a coluna 0 é x = casco0.x
  //   . = casco (anda)   # = não anda   espaço = água
  casco0: { x: 4, y: 5 },
  casco: [
    "     .......     ",
    "    .........    ",
    "    .........    ",
    "    .........    ",
    "   ...........   ",
    "  .............  ",
    "................ ",
  ],
  // a CARA dele (de lado, virada pra direita), na água: falar aqui acorda
  cara: [{ dx: 9, dy: 2 }, { dx: 9, dy: 3 }, { dx: 8, dy: 3 }],
  nivel: 90,
  // a RAIZ que aparece no casco depois de vencer (tile do casco)
  raiz: { x: 12, y: 8 },
  item: "raiz do torterra",
  // a MONTARIA: o tamanho de ponta a ponta (px), o tombo, e quanto afunda no mar
  montaria: { comprimento: 220, inclina: 0.35, afundado: 0.4 },
  aviso: "UMA ILHA COM UMA ÁRVORE... NO MEIO DO MAR?",
  pisou: [
    "O CHÃO DESTA ILHA É DURO E LISINHO... E MEIO MORNO.",
    "PARECE QUE ELE SOBE E DESCE, BEM DEVAGAR. COMO SE ESTIVESSE RESPIRANDO.",
  ],
  acorda: [
    "...",
    "A ILHA ABRIU UM OLHO!",
    "NÃO É UMA ILHA. É UM TORTERRA!",
    "ELE TEM MIL ANOS. FICOU TANTO TEMPO PARADO NO MAR QUE AS PERNAS VIRARAM RAIZ NO FUNDO.",
  ],
  pergunta: "O TORTERRA DE MIL ANOS OLHA PRA VOCÊ. QUER DESAFIAR ELE?",
  dorme: ["O TORTERRA FECHOU O OLHO. ELE VOLTOU A SER UMA ILHA."],
  venceu: [
    "O TORTERRA SOLTOU UM SUSPIRO QUE BALANÇOU O MAR INTEIRO...",
    "UMA RAIZ BRILHANTE SAIU DO CASCO DELE!",
  ],
  fugiu: ["O TORTERRA FECHOU O OLHO E VOLTOU A DORMIR."],
  raizOlha: "UMA RAIZ BRILHANTE ESTÁ SAINDO DO CASCO DO TORTERRA. PUXAR?",
  puxou: [
    "VOCÊ PUXOU A RAIZ COM TODA A FORÇA...",
    "AS RAÍZES DO FUNDO DO MAR SE SOLTARAM!",
    "O TORTERRA DE MIL ANOS VIROU SUA MONTARIA!",
    "VOCÊ GANHOU A RAIZ DO TORTERRA! USE ELA NA MOCHILA PRA SUBIR E DESCER.",
  ],
  subiu: "VOCÊ SUBIU NO TORTERRA DE MIL ANOS!",
  desceu: "VOCÊ DESCEU DO TORTERRA.",
  noMar: "NÃO DÁ PRA DESCER NO MEIO DO MAR!",
  dentro: "O TORTERRA NÃO CABE AQUI DENTRO.",
  ficouFora: "O TORTERRA NÃO CABE AQUI DENTRO. ELE FICOU ESPERANDO LÁ FORA.",
  pegou: [
    "O TORTERRA ARRANCOU AS RAÍZES DO FUNDO DO MAR!",
    "A ILHA SUMIU. SÓ SOBRARAM AS RAÍZES BOIANDO.",
  ],
};
