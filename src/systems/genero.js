// GÊNERO E PERSONALIDADE (pedido do CAIO, 12/nov/2026: "faz mecânica de gênero
// e personalidade").
//
// GÊNERO: `mon.genero` = "M" (♂), "F" (♀) ou null (sem gênero). A chance de
// cada espécie é a dos jogos oficiais (src/data/genero-dados.js, pelo número
// da Pokédex): CHANSEY sempre fêmea, TAUROS sempre macho, MAGNEMITE sem
// gênero, BULBASAUR 7 machos pra 1 fêmea... Quem não está na lista (os
// inventados, Braglitch) é meio a meio, ou o que a espécie disser em `genero`.
// Muda: o ♂/♀ do lado do nome, a CRECHE (precisa de um casal, ou DITTO/MEW
// com qualquer um — src/systems/creche.js) e o golpe ATRAÇÃO (só no gênero
// oposto — src/scenes/battle.js).
//
// PERSONALIDADE: `mon.personalidade` = o id de uma das de baixo. As 25 dos
// jogos oficiais (um atributo +10%, outro -10%; cinco não mudam nada) e as
// INVENTADAS, mais raras (1 em 20), com efeitos diferentes. Entra na conta
// dos atributos (src/systems/mon.js, recalc).
//
// Quem já estava no save sem nada disso ganha os dois na primeira vez que o
// jogo recalcula ele, sorteados pelo `seed` (então é sempre o mesmo).
import { DB } from "../data/index.js";
import { GENERO_DEX } from "../data/genero-dados.js";

/** a chance da espécie: "M", "F", "N" ou a chance de ser fêmea (0..1) */
export function chanceDoGenero(speciesId) {
  const sp = DB.SPECIES?.[speciesId];
  if (!sp) return 0.5;
  if (sp.genero != null) return sp.genero;
  // a FUSÃO segue quem deu a cabeça
  if (sp.fusao?.cabeca && sp.fusao.cabeca !== speciesId) return chanceDoGenero(sp.fusao.cabeca);
  const base = sp.megaDe || sp.formaDe || sp.unicaDe;
  if (base && base !== speciesId && DB.SPECIES[base]) return chanceDoGenero(base);
  const v = GENERO_DEX[sp.spriteDex || sp.dex];
  return v ?? 0.5;
}

/** sorteia o gênero daquela espécie (`r` = um número 0..1) */
export function sortearGenero(speciesId, r = Math.random()) {
  const c = chanceDoGenero(speciesId);
  if (c === "N") return null;
  if (c === "M" || c === "F") return c;
  return r < c ? "F" : "M";
}

export const temGenero = (mon) => mon?.genero === "M" || mon?.genero === "F";
export const simboloGenero = (mon) => (mon?.genero === "M" ? "♂" : mon?.genero === "F" ? "♀" : "");
export const corGenero = (mon) => (mon?.genero === "M" ? "#3a78d8" : "#d84a7a");

// ------------------------------------------------------------ personalidade
const P = (id, nome, sobe, desce, extra = {}) => ({ id, nome, sobe, desce, ...extra });
/** as 25 dos jogos oficiais (os nomes em português) */
export const PERSONALIDADES = [
  P("robusto", "ROBUSTO", null, null), P("solitario", "SOLITÁRIO", "atk", "def"), P("corajoso", "CORAJOSO", "atk", "spe"),
  P("firme", "FIRME", "atk", "spa"), P("travesso", "TRAVESSO", "atk", "spd"), P("ousado", "OUSADO", "def", "atk"),
  P("docil", "DÓCIL", null, null), P("relaxado", "RELAXADO", "def", "spe"), P("brincalhao", "BRINCALHÃO", "def", "spa"),
  P("frouxo", "FROUXO", "def", "spd"), P("timido", "TÍMIDO", "spe", "atk"), P("apressado", "APRESSADO", "spe", "def"),
  P("serio", "SÉRIO", null, null), P("alegre", "ALEGRE", "spe", "spa"), P("ingenuo", "INGÊNUO", "spe", "spd"),
  P("modesto", "MODESTO", "spa", "atk"), P("moderado", "MODERADO", "spa", "def"), P("quieto", "QUIETO", "spa", "spe"),
  P("acanhado", "ACANHADO", null, null), P("imprudente", "IMPRUDENTE", "spa", "spd"), P("calmo", "CALMO", "spd", "atk"),
  P("gentil", "GENTIL", "spd", "def"), P("atrevido", "ATREVIDO", "spd", "spe"), P("cauteloso", "CAUTELOSO", "spd", "spa"),
  P("peculiar", "PECULIAR", null, null),
];
/** AS INVENTADAS (do jogo, não existem nos oficiais): mais raras e mais fortes no que fazem */
export const INVENTADAS = [
  P("bugado", "BUGADO", null, null, { troca: ["atk", "spa"], desc: "O ATAQUE E O ESP. TROCARAM DE LUGAR." }),
  P("preguicoso", "PREGUIÇOSO", "hp", "spe", { desc: "MAIS HP, MENOS VELOCIDADE." }),
  P("teimoso", "TEIMOSO", "atk", "def", { forca: 0.2, desc: "ATAQUE +20%, DEFESA -20%." }),
  P("sonhador", "SONHADOR", "spa", "spe", { forca: 0.2, desc: "ESP. +20%, VELOCIDADE -20%." }),
  P("estrela", "ESTRELA", null, null, { tudo: 0.05, desc: "TUDO 5% MAIS ALTO." }),
];
const TODAS = [...PERSONALIDADES, ...INVENTADAS];
export const personalidadeDe = (mon) => TODAS.find((p) => p.id === mon?.personalidade) || null;
/** a chance de sair uma inventada */
export const CHANCE_INVENTADA = 1 / 20;

/** sorteia (`r1`, `r2` = números 0..1) */
export function sortearPersonalidade(r1 = Math.random(), r2 = Math.random()) {
  const lista = r1 < CHANCE_INVENTADA ? INVENTADAS : PERSONALIDADES;
  return lista[Math.floor(r2 * lista.length) % lista.length].id;
}

/** O EFEITO NOS ATRIBUTOS: mexe em `mon.stats` e `mon.maxHp` já calculados */
export function aplicarPersonalidade(mon) {
  const p = personalidadeDe(mon);
  if (!p || !mon.stats) return;
  const k = p.forca ?? 0.1;
  const mexe = (stat, f) => {
    if (stat === "hp") mon.maxHp = Math.max(1, Math.floor(mon.maxHp * f));
    else if (mon.stats[stat] != null) mon.stats[stat] = Math.max(1, Math.floor(mon.stats[stat] * f));
  };
  if (p.sobe) mexe(p.sobe, 1 + k);
  if (p.desce) mexe(p.desce, 1 - k);
  if (p.tudo) { mexe("hp", 1 + p.tudo); for (const s of ["atk", "def", "spa", "spd", "spe"]) mexe(s, 1 + p.tudo); }
  if (p.troca) { const [a, b] = p.troca; [mon.stats[a], mon.stats[b]] = [mon.stats[b], mon.stats[a]]; }
}

/** a frase do que ela faz: "ATAQUE SOBE, DEFESA DESCE." */
export function descPersonalidade(p) {
  if (!p) return "";
  if (p.desc) return p.desc;
  if (!p.sobe) return "NÃO MUDA NENHUM ATRIBUTO.";
  const N = { hp: "HP", ...(DB.NOME_STAT || {}) };
  return `${N[p.sobe] || p.sobe} SOBE, ${N[p.desce] || p.desce} DESCE.`;
}

/** Garante os dois no bicho (quem veio de save antigo, de troca, de presente...).
 *  Sem gênero na espécie: null. Espécie de gênero fixo (TAUROS): força. */
export function garantirGeneroEPersonalidade(mon) {
  if (!mon?.species) return mon;
  const seed = Number(mon.seed) || 0;
  const c = chanceDoGenero(mon.species);
  if (c === "N") mon.genero = null;
  else if (c === "M" || c === "F") mon.genero = c;
  else if (mon.genero !== "M" && mon.genero !== "F") mon.genero = sortearGenero(mon.species, ((seed >>> 0) % 1000) / 1000);
  if (!TODAS.some((p) => p.id === mon.personalidade)) {
    mon.personalidade = sortearPersonalidade((((seed >>> 10) >>> 0) % 997) / 997, (((seed >>> 3) >>> 0) % 25) / 25);
  }
  return mon;
}
