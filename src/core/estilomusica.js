// O ESTILO DAS MÚSICAS (OPÇÕES → MÚSICAS, pedido do CAIO, dez/2026):
//   "firered"  Kanto com as gravações do FireRed; Braglitch como sempre foi
//   "gb"       Kanto com as do Red/Blue; Braglitch em som de chip de Game Boy
//   "switch"   Kanto com as do Let's Go; Braglitch com a orquestra
// As gravações de Kanto vêm do PokéMusic e só existem na máquina de casa
// (assets/music/pokemusic, no .gitignore). Sem elas (no site), Kanto toca as
// músicas que o próprio jogo sabe tocar. A MATA DO SACI não muda em estilo nenhum.
import { FAIXAS } from "../data/faixas-musica.js";
import { Opcoes } from "./opcoes.js";

export const ESTILOS_MUSICA = ["firered", "gb", "switch"];
export const NOME_ESTILO_MUSICA = { firered: "FIRERED", gb: "GAME BOY", switch: "SWITCH" };
// ?musicas=gb na URL manda mais que a opção
const DA_URL = (() => { try { return new URLSearchParams(location.search).get("musicas"); } catch { return null; } })();
let forcado = ESTILOS_MUSICA.includes(DA_URL) ? DA_URL : null;
export function estiloMusica() {
  const e = forcado || Opcoes.get("musicas");
  return ESTILOS_MUSICA.includes(e) ? e : "firered";
}
/** só nesta página, sem mexer na opção guardada (musicas.html, dev/) */
export function usarEstiloMusica(e) { forcado = e; }
export function mudarEstiloMusica(lado = 1) {
  const n = ESTILOS_MUSICA.length, e = ESTILOS_MUSICA[(ESTILOS_MUSICA.indexOf(estiloMusica()) + lado + n) % n];
  forcado = null;
  return Opcoes.set("musicas", e);
}

const APELIDO = { saolucario: "bragSaoLucario", br101: "bragBr101" };
const ehBrag = (nome) => /^brag[A-Z]/.test(nome) || nome === "batalhaBraglitch";
const temFaixa = (qual, nome) => Object.hasOwn(FAIXAS[qual], nome);

/** A gravação que toca no lugar da música `nome` neste estilo, ou null.
 *  { arquivo, i, f, s, ganho, casa } — volta de `f` pra `i`, começa em `s` */
export function gravacaoDe(nome, estilo = estiloMusica()) {
  nome = APELIDO[nome] || nome;
  let qual = null;
  if (ehBrag(nome)) qual = estilo === "switch" ? "brag" : null;
  else if (estilo === "gb") qual = "gb";
  // o que o Let's Go não tem (as ILHAS SEVII, os lendários) fica com o FireRed
  else qual = estilo === "switch" && temFaixa("sw", nome) ? "sw" : "fr";
  if (!qual || !temFaixa(qual, nome)) return null;
  const [i, f, lufs, s = 0] = FAIXAS[qual][nome], casa = qual !== "brag";
  // a altura das outras músicas do jogo (src/data/volumes-musica.js: 0,0584 em
  // Kanto e 0,076 em Braglitch) em LUFS, pra trocar de estilo sem levar susto
  const alvo = qual === "sw" ? -20 : casa ? -22.4 : -20.1;   // (medido em dev/estilomusicacheck.html)
  return { arquivo: `assets/music/${casa ? `pokemusic/${qual}` : "braglitch"}/${nome}.ogg`, i, f, s, casa, ganho: 10 ** ((alvo - lufs) / 20) };
}

const chips = new WeakMap();
/** A MESMA MÚSICA NO CHIP DO GAME BOY: duas ondas quadradas, a onda redonda no
 *  baixo e o chiado — quatro canais, como o aparelho tinha */
export function noChip(song) {
  if (!song?.tracks || song.gb) return song;
  if (chips.has(song)) return chips.get(song);
  const oct = (tr) => { const n = tr.notes.filter(([x]) => /\d$/.test(x)); return n.reduce((s, [x]) => s + +x.slice(-1), 0) / Math.max(1, n.length); };
  const [mel, ...resto] = song.tracks.filter((t) => t.wave !== "ruido" && t.wave !== "bateria" && t.notes?.length);
  const bat = song.tracks.find((t) => t.wave === "bateria") || song.tracks.find((t) => t.wave === "ruido");
  const baixo = resto.length ? resto.reduce((a, b) => (oct(b) < oct(a) ? b : a)) : null;
  const meio = resto.filter((t) => t !== baixo).sort((a, b) => b.notes.length - a.notes.length)[0];
  const faz = (tr, extra) => ({ notes: tr.notes, ...(tr.intro ? { intro: tr.intro } : {}), ...extra });
  const seco = (l) => l.map(([n, d]) => [n === "-" || n === "." ? "-" : "x", d]);
  const tracks = [];
  if (mel) tracks.push(faz(mel, { wave: "pulso", duty: 0.5, vol: 0.34, legato: 0.88, vibrato: { hz: 6, cents: 10 } }));
  if (meio) tracks.push(faz(meio, { wave: "pulso", duty: 0.125, vol: 0.17, legato: 0.7 }));
  if (baixo) tracks.push(faz(baixo, { wave: "triangle", vol: 0.5, legato: 0.8 }));
  if (bat) tracks.push({ wave: "ruido", vol: 0.24, notes: seco(bat.notes), ...(bat.intro ? { intro: seco(bat.intro) } : {}) });
  const r = { ...song, tracks };
  chips.set(song, r);
  return r;
}
/** a música sintetizada deste estilo (quando não tem gravação) */
export function versaoTocada(nome, song, estilo = estiloMusica()) {
  if (!viraChip(nome, song, estilo)) return song;
  return noChip(song);
}
function viraChip(nome, song, estilo) {
  return !!song?.tracks && estilo === "gb" && (ehBrag(APELIDO[nome] || nome) || temFaixa("fr", nome));
}
// o chip tem menos canais e sai mais baixo que o arranjo inteiro: compensa (medido)
const CHIP_CALMAS = new Set(["bragCaverna", "bragFundo", "bragSertao", "bragOuroPreto", "bragChapada", "bragSerra"]);
export function volumeDoChip(nome, song, estilo = estiloMusica()) {
  if (!viraChip(nome, song, estilo)) return 1;
  nome = APELIDO[nome] || nome;
  return !ehBrag(nome) ? 1.3 : CHIP_CALMAS.has(nome) ? 3.6 : 2.4;
}
