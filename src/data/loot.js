import { CARTUCHO } from "./cartucho.js";
// Pokébolas largadas no chão da 011GLITCHDIMENSION110.
//
// Cada vez que você entra na fenda, ela espalha algumas bolas fechadas pelo
// terreno. O que tem dentro sai da tabela abaixo por peso — igual às tabelas de
// encontro. Os itens estrangeiros (UP-GRADE / DUBIOUS DISC) não existem em
// Kanto: vazam de outra região pela fenda, do mesmo jeito que as espécies de
// extra.js. Por isso eles só aparecem aqui. O que eles fazem (evoluir a linha do
// PORYGON) está com o resto das evoluções, em src/data/evolution.js.

/** quantas bolas por visita */
export const DIM_LOOT_COUNT = { min: 3, max: 6 };

/** distância mínima (em tiles) entre duas bolas, pra não nascerem grudadas */
export const DIM_LOOT_SPREAD = 5;

/** tabela de conteúdo: qty = [mínimo, máximo] */
export const DIM_LOOT = [
  { item: "poké bola",   qty: [2, 4], w: 30 },
  { item: "poção",       qty: [1, 3], w: 26 },
  { item: "doce raro",   qty: [1, 2], w: 16 },
  { item: "up-grade",    qty: [1, 1], w: 6, rare: true },
  { item: "dubious disc", qty: [1, 1], w: 4, rare: true },
  // o BILHETE VOO não cai mais aqui: VOAR pra cidade que você nunca pisou, de
  // graça e pra sempre, saía da fenda cedo demais. Ele existe num lugar só —
  // escondido no chão do laboratório (src/data/maps.js), uma vez.
  { item: "pedra do crepúsculo", qty: [1, 1], w: 5, rare: true },  // o que a LAMPENT espera
  // os MYSTERY EGGS (src/data/ovos.js): o mesmo ovo que o Centro Pokémon vende,
  // só que de graça e raro — uma bola em trinta traz o comum, uma em noventa o
  // super. Se o ovo não é de Kanto, é daqui.
  { item: "mystery egg",       qty: [1, 1], w: 3, rare: true },
  { item: "super mystery egg", qty: [1, 1], w: 1, rare: true },
];

/** texto que aparece ao achar um item estrangeiro pela primeira vez */
export const ITEM_LORE = {
  [CARTUCHO.item]: CARTUCHO.lore,
  "visor-g.l.i.t.c.h": "GUIA LOCALIZADOR INTELIGENTE TRANSDIMENSIONAL DE CÓDIGOS HACKEADOS. MOSTRA OS FRAGMENTOS DE PORTAL E O NÍVEL DO OUTRO LADO.",
  "pedra bugada": "UMA PEDRA QUE NÃO RENDERIZA DIREITO: CADA VEZ QUE VOCÊ OLHA, ELA TEM OUTRO DESENHO. SÓ UM MISSINGNO. SABE LER.",
  "up-grade": "UM DISPOSITIVO ESTRANHO CHEIO DE DADOS. NÃO FOI FEITO EM KANTO.",
  "dubious disc": "UM DISCO TRANSPARENTE COM DADOS SUSPEITOS DENTRO. PISCA SOZINHO.",
  "bilhete voo": "UM BILHETE DE VOO COM O CAMPO \"PARA\" EM BRANCO. VALE PRA KANTO E PRA BRAGLITCH.",
  "pedra do crepúsculo": "UMA PEDRA PRETA QUE NÃO REFLETE NADA — NEM A SUA MÃO SEGURANDO ELA. FICA MORNA PERTO DE FOGO QUE NÃO QUEIMA.",
};
