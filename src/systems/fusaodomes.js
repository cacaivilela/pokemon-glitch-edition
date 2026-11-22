// A FUSÃO DO MÊS (pedido do CAIO, 22/nov/2026).
//
// Uma vez por mês o jogo inventa uma fusão nova: sorteia a dupla pelo
// CALENDÁRIO (o mesmo mês dá a mesma dupla pra todo mundo; virou o mês, vem
// outra) e monta com a máquina de fusão do próprio jogo
// (src/systems/montagem.js). Ela fica em pé no LABORATÓRIO do Prof. CARVALHO,
// em cima de um pedestal, e solta na grama alta de KANTO — raríssima, e só
// naquele mês.
//
// (Não vem do Infinite Fusion: as de lá são desenhos de outros artistas.)

import { DB } from "../data/index.js";
import { idFusao, garantirEspecie } from "./fusao.js";
import { parceiroValido } from "./modofusao.js";

const MESES = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO",
  "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];

/** chance de ela aparecer num encontro da grama alta de Kanto */
export const CHANCE_FUSAO_DO_MES = 1 / 180;

/** ?fusaomes=2026-12 (só pra testar) troca o mês */
function mesDeTeste() {
  try { return new URLSearchParams(location.search).get("fusaomes"); } catch { return null; }
}

function sorte(texto, n) {
  let h = 2166136261;
  for (const ch of texto + "|" + n) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}

let _lista = null;
/** quem pode entrar na dupla: os de sempre (sem lendário, sem fusão) — a
 *  mesma regra do MODO FUSÃO, e só da Pokédex nacional, na ordem */
function candidatos() {
  if (_lista) return _lista;
  _lista = Object.keys(DB.SPECIES || {}).filter(parceiroValido)
    .sort((a, b) => (DB.SPECIES[a].dex - DB.SPECIES[b].dex) || a.localeCompare(b));
  return _lista;
}

/** A fusão deste mês: { id, cabeca, corpo, mes, chave } (ou null sem espécies) */
export function fusaoDoMes(quando = new Date()) {
  const teste = mesDeTeste();
  const chave = teste || `${quando.getFullYear()}-${String(quando.getMonth() + 1).padStart(2, "0")}`;
  const lista = candidatos();
  if (lista.length < 2) return null;
  const cabeca = lista[Math.floor(sorte(chave, 1) * lista.length)];
  let corpo = lista[Math.floor(sorte(chave, 2) * lista.length)];
  if (corpo === cabeca) corpo = lista[(lista.indexOf(cabeca) + 1) % lista.length];
  const id = idFusao(cabeca, corpo);
  const mes = MESES[(+chave.split("-")[1] || 1) - 1];
  return { id, cabeca, corpo, mes, chave };
}

/** a espécie montada (precisa existir antes de desenhar ou criar o bicho) */
export function especieDoMes(f = fusaoDoMes()) {
  return f && garantirEspecie(f.id) ? DB.SPECIES[f.id] : null;
}

/** onde ela aparece: grama de Kanto (Braglitch e a fenda têm as coisas deles) */
export function apareceAqui(mapId) {
  const g = DB.KANTO?.[mapId];
  return !!g && !g.regiao && !g.braglitch && mapId !== "glitchdim" && !DB.MAPS?.[mapId]?.interior;
}

/** No LABORATÓRIO: a fusão do mês em pé (falando com ela, a placa do pedestal) */
export function npcsDoMes(mapId) {
  if (mapId !== "lab") return [];
  const f = fusaoDoMes(), sp = especieDoMes(f);
  if (!sp) return [];
  const nome = sp.name || "???";
  const nomeDe = (id) => DB.SPECIES[id]?.name || id.toUpperCase();
  return [{
    id: "fusao_do_mes", x: 12, y: 9, dir: "down", sprite: `mon:${f.id}`,
    // falando com ela, a PIXEL ART dela aparece grande no meio da tela
    // (o CAIO: "e vai dar pra ver a pixelart dela") — ver `desenharVitrine`
    aoFalar: (cena, npc) => {
      cena.vitrine = { id: f.id, nome };
      cena.dlg.say(npc.lines, () => { cena.vitrine = null; });
    },
    lines: [
      `A FUSÃO DO MÊS DE ${f.mes}: ${nome}!`,
      `A MÁQUINA DO PROFESSOR JUNTOU ${nomeDe(f.cabeca)} (A CABEÇA) COM ${nomeDe(f.corpo)} (O CORPO).`,
      "ESTE MÊS ELA ESTÁ SOLTA NA GRAMA ALTA DE KANTO. É RARÍSSIMA!",
      "NO MÊS QUE VEM A MÁQUINA INVENTA OUTRA.",
    ],
  }];
}
