// OS COMANDOS (pedido do CAIO, nov/2026: as trapaças, com nome novo). São
// digitados no CHAT (tecla T, src/scenes/overworld.js), começando com "/",
// do jeito do Minecraft. O chat continua servindo pra falar com quem está
// jogando; o que começa com "/" não vai pra sala, é comando.
//
// Os que LIGAM E DESLIGAM moram em `st.comandos` (vão no save):
//   parede      — anda por cima de tudo (só a beirada sem mapa segura)
//   shiny       — todo pokémon que nascer nasce shiny (o SHINY LOCK continua)
//   semselvagem — nenhum selvagem aparece no mato
//   jump        — a tecla J pula (por cima de uma coisa, se do outro lado der pra pisar)
import { DB } from "../data/index.js";
import { xpForLevel, recalc } from "./mon.js";

const MAX_DINHEIRO = 999999;
const liga = (st, k) => ((st.comandos ||= {})[k] = !st.comandos[k]);
const somaItem = (st, item, n) => { st.items ||= {}; st.items[item] = Math.min(999, (st.items[item] || 0) + n); };

/** cada comando: `faz(st)` devolve as linhas que aparecem no chat */
export const COMANDOS = {
  // a caixinha do chat tem 38 letras e poucas linhas: a lista vai em 3, só os nomes
  ajuda: { texto: "A LISTA DOS COMANDOS", faz: () => {
    const nomes = Object.keys(COMANDOS).filter((k) => k !== "ajuda").map((k) => "/" + k.toUpperCase());
    const linhas = [""];
    for (const n of nomes) {
      if ((linhas.at(-1) + " " + n).trim().length > 31) linhas.push("");
      linhas[linhas.length - 1] = (linhas.at(-1) + " " + n).trim();
    }
    return linhas;
  } },
  // /DINHEIRO sozinho dá 100.000; QUEM ESCOLHE a quantidade é o MEOWTH (regra
  // do CAIO): /DINHEIRO MEOWTH 5000 — com ou sem parênteses, (5000) ou ((5000))
  dinheiro: { texto: "+100.000 (OU /DINHEIRO MEOWTH N)", faz: (st, args) => {
    let qtd = 100000;
    if (args.length) {
      if (args[0] !== "MEOWTH") return ["USE /DINHEIRO MEOWTH (QUANTIDADE)"];
      qtd = parseInt(args.slice(1).join(""), 10);
      if (!Number.isFinite(qtd) || qtd <= 0) return ["FALTOU A QUANTIDADE: /DINHEIRO MEOWTH 500"];
    }
    st.money = Math.min(MAX_DINHEIRO, (st.money || 0) + qtd);
    return [`MEOWTH DEU $${Math.min(qtd, MAX_DINHEIRO)}! TOTAL $${st.money}`];
  } },
  masterball: { texto: "+99 MASTER BALLS", faz: (st) => { somaItem(st, "master ball", 99); return ["+99 MASTER BALLS!"]; } },
  doceraro: { texto: "+99 DOCES RAROS", faz: (st) => { somaItem(st, "doce raro", 99); return ["+99 DOCES RAROS!"]; } },
  curar: { texto: "CURA O TIME", faz: (st) => {
    for (const m of st.party || []) {
      m.hp = m.maxHp; m.status = null;
      for (const g of m.moves || []) g.pp = g.ppMax ?? g.pp;
    }
    return ["O TIME FOI CURADO!"];
  } },
  nivel100: { texto: "O TIME NO NÍVEL 100", faz: (st) => {
    for (const m of st.party || []) {
      if (m.level >= 100) continue;
      m.level = 100; m.xp = xpForLevel(100);
      recalc(m);
      m.hp = m.maxHp;
    }
    return ["O TIME TODO ESTÁ NO NÍVEL 100!"];
  } },
  parede: { texto: "LIGA/DESLIGA ATRAVESSAR PAREDE", faz: (st) => [liga(st, "parede") ? "ATRAVESSAR PAREDE: LIGADO" : "ATRAVESSAR PAREDE: DESLIGADO"] },
  shiny: { texto: "LIGA/DESLIGA SELVAGEM SHINY", faz: (st) => [liga(st, "shiny") ? "TODO POKÉMON NASCE SHINY: LIGADO" : "SHINY SEMPRE: DESLIGADO"] },
  semselvagem: { texto: "LIGA/DESLIGA SEM SELVAGEM", faz: (st) => [liga(st, "semselvagem") ? "SEM SELVAGEM: LIGADO" : "SEM SELVAGEM: DESLIGADO"] },
  jump: { texto: "LIGA/DESLIGA O PULO (TECLA J)", faz: (st) => [liga(st, "jump") ? "PULO LIGADO: APERTE J PRA PULAR!" : "PULO DESLIGADO"] },
};

/** "/nivel100" -> as linhas pro chat. Comando que não existe também responde. */
export function rodarComando(st, linha) {
  // os parênteses só separam: "/DINHEIRO)MEOWTH((500))" = "/DINHEIRO MEOWTH 500"
  const partes = String(linha || "").trim().replace(/^\//, "").toUpperCase().split(/[\s()]+/).filter(Boolean);
  const nome = (partes[0] || "").toLowerCase(), args = partes.slice(1);
  const c = COMANDOS[nome];
  if (!c) return [`/${nome.toUpperCase().slice(0, 12)} NÃO EXISTE. VEJA /AJUDA`];
  DB.COMANDOS = st.comandos || null;
  const out = c.faz(st, args);
  DB.COMANDOS = st.comandos || null;
  return out;
}
