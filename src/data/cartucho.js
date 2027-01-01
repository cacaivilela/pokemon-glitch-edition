// O CARTUCHO DO PAI: a origem do MISSINGNO. (jan/2027, história do CAIO).
// O CARVALHO liga -> você acha o cartucho debaixo da cama -> joga na TV ->
// os glitches aparecem -> o CARVALHO analisa. O andamento mora em
// flags.cartucho: "pista" | "achado" | "jogado" | "analisado".
// G7IT3H-C1TY é um jogo NOSSO: mapa, falas, desenho e música próprios.
export const CARTUCHO = {
  item: "cartucho vermelho",
  cama: { mapa: "quarto", x: 2, y: 6 },
  ligacao: [
    "CARVALHO: RASTREEI DE ONDE O MISSINGNO. SAIU. SENTE-SE, POR FAVOR.",
    "CARVALHO: O SINAL VEM DA SUA CASA. DO SEU QUARTO.",
    "CARVALHO: PROCURE ALGUMA COISA VELHA. UM CARTUCHO, TALVEZ. OLHE ATÉ DEBAIXO DA CAMA!",
  ],
  achou: [
    "TEM UMA CAIXA DE SAPATO EMPOEIRADA DEBAIXO DA CAMA...",
    "DENTRO DELA, UM CARTUCHO VERMELHO SEM ETIQUETA. ATRÁS, UM NOME RISCADO À CANETA: O DO SEU PAI.",
  ],
  ganhou: "VOCÊ GUARDOU O CARTUCHO VERMELHO NO BOLSO DE ITENS-CHAVE!",
  lore: "ERA DO SEU PAI. NÃO TEM ETIQUETA, E ESTÁ SEMPRE UM POUCO QUENTE.",
  usar: "O CARTUCHO ESTÁ QUENTE. DÁ PRA LIGAR ELE NA TV DO SEU QUARTO.",
  pergunta: "O QUE LIGAR NA TV?",
  opcoes: ["CARTUCHO VERMELHO", "NINTENDO SWITCH"],
  saiuCedo: "VOCÊ DESLIGOU A TV E PEGOU O CARTUCHO DE VOLTA.",
  saiuFim: [
    "A TV DESLIGOU SOZINHA. VOCÊ PEGOU O CARTUCHO DE VOLTA.",
    "ELE ESTÁ FERVENDO. ALGUMA COISA SAIU DALI JUNTO COM VOCÊ...",
    "MELHOR LEVAR ISTO PRO PROF. CARVALHO ANALISAR.",
  ],
  analise: [
    "CARVALHO: ESTE CARTUCHO... ONDE VOCÊ... AH. A LETRA DO SEU PAI.",
    "CARVALHO: VOU LIGAR NO ANALISADOR. ... ... ESTRANHO.",
    "CARVALHO: HAVIA UMA CIDADE AQUI DENTRO. ELA FOI APAGADA, MAS ALGUÉM CONTINUOU MORANDO NELA.",
    "CARVALHO: SEM CIDADE, SEM NOME E SEM NÚMERO, ELE JUNTOU OS PEDAÇOS QUE SOBRARAM. É ISSO O MISSINGNO.",
    "CARVALHO: SEU PAI DESCOBRIU, E ESCONDEU O CARTUCHO PRA ELE NUNCA SAIR. ELE QUERIA PROTEGER VOCÊ.",
    "CARVALHO: FIQUE COM O CARTUCHO. AGORA ELE ESTÁ VAZIO... EU ACHO.",
  ],
};

export const SAUDOSO = {
  antes: [
    "EU ANDAVA POR AQUI QUANDO TINHA A SUA IDADE. FAZ MAIS DE VINTE ANOS!",
    "ESTÁ TUDO NO MESMO LUGAR: AS CASAS, AS FLORES, O CHÃO QUE NÃO TREME...",
  ],
  depois: ["...O CHÃO NÃO TREMIA, NÉ?", "DEVE SER SAUDADE."],
};

// # muro  o poste  R relógio  H casa  D porta da casa  S placa  . chão
export const RUA = [
  "###############",
  "#HHHH..#..RR..#",
  "#HHHH.....RR..#",
  "#HDHH.........#",
  "......o....o...",
  "...............",
  "...S...........",
  "#.....o....o..#",
  "#.............#",
  "###############",
];
// B cama  V a TV  b bilhete na parede
export const SALA = [
  "###############",
  "####bb#########",
  "####.......####",
  "####B..V...####",
  "####B......####",
  "####.......####",
  "####.......####",
  "###############",
  "###############",
  "###############",
];
/** a porta no meio do nada: aparece na terceira volta da rua */
export const PORTA = { x: 7, y: 5, volta: 3 };

/** quem está na rua em cada volta */
export const GENTE = [
  [{ x: 5, y: 7, falas: ["BEM-VINDO A G7IT3H-C1TY!", "AQUI NÃO MORA NINGUÉM. EU TAMBÉM NÃO."] },
   { x: 12, y: 7, falas: ["A RUA CONTINUA PRO LADO. ELA SEMPRE CONTINUA."] }],
  [{ x: 5, y: 7, falas: ["VOCÊ VOLTOU. VOCÊ CR3SC3U."] },
   { x: 12, y: 7, falas: ["VINTE ANOS PRA DAR UMA VOLTA NO QUARTEIRÃO?"] }],
  [{ x: 5, y: 7, falas: ["ELE PROMETEU QUE NÃO IA SALVAR.", "V0C3 PROMETE TAMBÉM?"] }],
  [{ x: 12, y: 7, falas: ["N40 4BR4 4 P0RT4."] }],
];
export const PLACA = ["G7IT3H-C1TY\nPOPULAÇÃO: 0", "G7IT3H-C1TY\nPOPULAÇÃO: 1", "G7IT3H-C1TY\nPOPULAÇÃO: VOCÊ", "G7IT3H-C1TY\nPOPULAÇÃO: 2"];
export const FALAS = {
  casa: "TRANCADA POR DENTRO. TEM ALGUÉM RESPIRANDO.",
  relogio: ["O RELÓGIO ESTÁ PARADO.", "O RELÓGIO ANDA PRA TRÁS.", "O RELÓGIO MOSTRA A HORA DA SUA CASA.", "O RELÓGIO ESTÁ OLHANDO PRA VOCÊ."],
  cama: "É IGUAL À SUA. TEM UMA CAIXA DE SAPATO EMBAIXO. VAZIA.",
  bilhete: ["A LETRA É DO SEU PAI:", "\"SE VOCÊ ACHOU ISTO, NÃO SALVE. ELE SAI QUANDO A GENTE SALVA.\""],
  tv: ["A TV ESTÁ LIGADA. NELA, ALGUÉM DE COSTAS OLHA PRA UMA TV.", "VOCÊ NÃO APERTOU NADA."],
};

// dó menor, lenta; cada canal tem um tamanho, então eles vão se desencontrando
export const MUSICA_CARTUCHO = {
  bpm: 92,
  tracks: [
    { wave: "square", vol: 0.32, notes: [["C4", 1], ["G4", 0.5], ["D#4", 1.5], ["-", 1], ["F4", 1], ["D4", 0.5], ["B3", 1.5], ["-", 1]] },
    { wave: "square", vol: 0.16, notes: [["G5", 0.5], ["-", 2], ["F#5", 0.5], ["-", 3], ["G#5", 0.5], ["-", 2.5]] },
    { wave: "triangle", vol: 0.5, notes: [["C2", 2], ["C2", 2], ["G#1", 2], ["B1", 2]] },
  ],
};
