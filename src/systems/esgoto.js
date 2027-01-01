// O ESGOTO ENCHENDO, DENTRO DO JOGO (o plano da água é o de enchente.js; o desenho,
// o de src/core/esgotoarte.js). Entrou no esgoto, os canos começam a jorrar. No
// nível 4 falta ar: 15 s seguidos ali e você desmaia (acorda na escada, com o
// esgoto vazio de novo). Conversa e menu param a água.
// A TAMPA DO BUEIRO (BUEIROS, src/data/esgotos.js): um cantinho da cidade, meio
// coberta de mato, com uma fumacinha de vez em quando. Z de frente pra ela abre.
import { DB } from "../data/index.js";
import { planoDaEnchente, niveisAte, lamaAte, fimDaEnchente, ENCHENTE } from "./enchente.js";
import { pintarEsgoto, pintarCratera } from "../core/esgotoarte.js";
import { SpriteStore } from "../core/sprites.js";
import { Audio2 } from "../core/audio.js";
import { Assets } from "../core/assets.js";
import { tocarGrito } from "./gritos.js";
import { atualizarPancudo, desenharFuro } from "./pancudo.js";

const NOMES = ["SECO", "POÇA", "CANELA", "CINTURA", "CHEIO!"];
// a água segura as pernas: quanto você anda em cada nível, e na lama
const ANDA = [1, 1, 0.9, 0.75, 0.65], NA_LAMA = 0.5;

function repintar(e, mapa) {
  const arte = SpriteStore.maps[mapa];
  if (!arte?.getContext) return;
  const ctx = arte.getContext("2d"), C = DB.CRATERA;
  pintarEsgoto(ctx, e.planta, false, e.niveis, e.lama);
  if (e.racha > 0) pintarCratera(ctx, meioDele().x, meioDele().y, e.raio, e.racha);
}
function comecar(cena) {
  const mapa = cena.st.player.map, planta = DB.KANTO[mapa].planta, plano = planoDaEnchente(planta);
  const e = cena.enchente = { mapa, planta, plano, fim: fimDaEnchente(plano), t: 0, passo: 0, niveis: new Map(), lama: new Set(), semAr: 0, racha: 0, raio: 0, fundoT: 0 };
  if (temCratera(cena)) { e.racha = 1; e.raio = DB.CRATERA.lado * 8; e.teto = 1; }
  repintar(e, mapa);
  (cena.st.flags ||= {})["bueiro_" + cena.map.esgoto] = true;         // quem está embaixo sai pela tampa
  // abriu o save no meio de uma passagem que secou: volta pra escada
  const p = cena.st.player;
  if ("WE".includes(planta[p.y]?.[p.x] ?? "W")) { Object.assign(p, cena.map.spawn); cena.sub = null; cena.move = null; cena.snapCamera(); }
  return e;
}
// ------------------------------------------------------------ A CRATERA
// O homem que não sabe nadar afundou: o chão racha, abre um buraco até o CENTRO DA
// TERRA e a água escoa por ele (dali em diante o esgoto só faz poça). Quem pisa no
// buraco cai também.
const temCratera = (cena) => cena.st.player.map === DB.CRATERA.mapa && !!cena.st.flags?.[DB.CRATERA.flag];
// o buraco tem 2x2 tiles, e ele está no canto de cima
const noBuraco = (x, y) => { const C = DB.CRATERA; return x >= C.x && y >= C.y && x < C.x + C.lado && y < C.y + C.lado; };
const meioDele = () => { const C = DB.CRATERA; return { x: (C.x + C.lado / 2) * 16, y: (C.y + C.lado / 2) * 16 }; };
const CENA = 7.5, QUEDA = 6, AERO = 3.6;               // AERO: quando o AERODACTYL sai voando do buraco

function escoar(e) {                                   // `teto`: o nível mais alto que a água alcança agora
  if (e.teto == null) return;
  for (const [k, n] of e.niveis) { if (noBuraco(...k.split(",").map(Number))) e.niveis.delete(k); else if (n > e.teto) e.niveis.set(k, e.teto); }
}
function cairNaCratera(cena, e) {
  if (e.queda != null) return;
  e.queda = 0; cena.st.surfando = null; cena.move = null; cena.vel = null;
  Audio2.tone(700, 0.5, "sine", 0.3); Audio2.tone(300, 0.9, "sine", 0.3);
}
/** a ceninha e a queda; true = ninguém anda agora */
function atualizarCratera(cena, e, dt) {
  const C = DB.CRATERA, p = cena.st.player;
  if (e.mapa !== C.mapa) return false;
  if (e.queda != null) {
    if (e.queda >= QUEDA) return !!cena.pending && !cena.fadeDir;   // caiu: o escurecer da troca de mapa precisa andar
    const antes = e.queda; e.queda += dt;
    if (antes < QUEDA && e.queda >= QUEDA) cena.transition(() => {
      Object.assign(p, { map: C.destino, ...C.chegada, dir: "down" });
      cena.sub = null; cena.enchente = null; cena.afterTravel(); cena.snapCamera();
      cena.tremor = 0.6; Audio2.noise(0.5, 0.5);        // (quem salva é o afterTravel)
    });
    return true;
  }
  if (e.cena == null) {
    if (temCratera(cena)) { if (noBuraco(p.x, p.y) && !cena.fadeDir) { cairNaCratera(cena, e); return true; } return false; }
    e.fundoT = (e.niveis.get(`${C.x},${C.y}`) || 0) >= 4 ? e.fundoT + dt : 0;
    if (e.fundoT < C.espera) return false;
    e.cena = 0; e.semAr = 0; cena.move = null; cena.vel = null;
  }
  const antes = e.cena, t = (e.cena += dt), passou = (q) => antes < q && t >= q;
  cena.tremor = 0.2;
  if (passou(0.05) || passou(0.6) || passou(1.1)) Audio2.noise(0.2, 0.4);
  e.racha = Math.min(1, t / 1.5);
  if (passou(1.5)) { Audio2.noise(1, 0.7); (cena.st.npcState[`${C.mapa}.${C.pessoa}`] ||= {}).hidden = true; cena.st.flags[C.flag] = true; }
  if (t > 1.5) { e.raio = C.lado * 8 * Math.min(1, (t - 1.5) / 0.9); e.teto = Math.max(1, 4 - Math.floor((t - 1.8) / 0.6)); escoar(e); }
  if (passou(AERO)) { tocarGrito("aerodactyl"); Audio2.noise(0.4, 0.4); }
  if (t < 2.6 || e.raio < C.lado * 8 || e.teto > 1) repintar(e, e.mapa);
  if (t < CENA) return true;
  e.cena = null; e.raio = C.lado * 8; e.teto = 1; escoar(e); repintar(e, e.mapa);
  cena.game.autosave?.(true);
  cena.dlg.say(C.quebrou);
  return true;
}
/** o homem girando e sumindo no buraco; e a QUEDA na tela toda */
function desenharCratera(cena, ctx, cx, cy, { drawText, panel, W, H }) {
  const e = doMapa(cena), C = DB.CRATERA;
  if (!e || e.mapa !== C.mapa) return;
  const boneco = (img, x, y, k, giro) => { if (!img) return; ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(k, k); ctx.drawImage(img, -8, -12); ctx.restore(); };
  if (e.cena > 1.5 && e.cena < 3.4) { const k = (e.cena - 1.5) / 1.9; boneco(SpriteStore.overworld.gordo?.down?.[0], C.x * 16 + 8 + k * 8 - cx, C.y * 16 + 8 + k * 8 - cy, 1.1 * (1 - k), k * 14); }
  if (e.cena == null && e.fundoT > 0) Assets.monAnim({ species: "aerodactyl" }, false, 0);     // já vai carregando
  if (e.cena > AERO) {                                 // o AERODACTYL sobe do buraco, dá uma volta e vai embora
    const k = Math.min(1, (e.cena - AERO) / (CENA - AERO)), M = meioDele(), a = k * 7, alto = k * 95, tam = 14 + 62 * Math.min(1, k * 1.5);
    const X = M.x - cx + Math.sin(a) * 60 * k + (k > 0.75 ? (k - 0.75) * 700 : 0), Y = M.y - cy - alto;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(X, M.y - cy + 14, tam / 3, tam / 9, 0, 0, 7); ctx.fill();
    Assets.desenhaVivo(ctx, { species: "aerodactyl", seed: 0 }, Math.round(X - tam / 2), Math.round(Y - tam / 2 + Math.sin(e.cena * 9) * 3), Math.round(tam));
  }
  if (e.queda != null) telaDaQueda(cena, ctx, e.queda, QUEDA, 0, C.km, { drawText, panel, W, H });
}
/** caindo pelo meio da Terra: de `km0` a `km1` (passou do centro, as camadas voltam ao contrário) */
export function telaDaQueda(cena, ctx, t, dura, km0, km1, { drawText, panel, W, H }) {
  const f = Math.min(1, t / dura), subindo = km0 > 0, km = Math.round(km0 + (km1 - km0) * (subindo ? 1 - (1 - f) ** 2 : f * f));
  // as camadas passando: esgoto, terra, rocha, manto, núcleo
  const CAM = [["#3b2a20", "#5f3f26"], ["#4a3a34", "#6a5a50"], ["#5c1f14", "#a03c18"], ["#a03c18", "#ff8a2a"], ["#ff9a2a", "#fff0a0"]];
  const i = Math.max(0, Math.min(4, Math.floor((subindo ? 1 - f : f) * 5))), [a, b] = CAM[i];
  ctx.fillStyle = a; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = b;
  for (let k = 0; k < 46; k++) { const x = (k * 53) % W, y = H - ((t * (260 + (k % 5) * 70) + k * 37) % (H + 40)); ctx.fillRect(x, Math.round(y), 2 + (k % 3), 10 + (k % 4) * 6); }
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(0, 0, 26, H); ctx.fillRect(W - 26, 0, 26, H);
  ctx.save(); ctx.translate(W / 2, H / 2 - 6); ctx.rotate(Math.sin(t * 5) * 0.5); cena.drawPlayer(ctx, -8, -8); ctx.restore();
  panel(ctx, W / 2 - 50, H - 30, 100, 20); drawText(ctx, `${km} KM`, W / 2 - 42, H - 24, "#303038");
}

const doMapa = (cena) => (cena.enchente?.mapa === cena.st.player.map ? cena.enchente : null);
/** o nível da água onde o jogador está (0 a 4) */
export const nivelNoEsgoto = (cena) => { const p = cena.st.player; return doMapa(cena)?.niveis.get(`${p.x},${p.y}`) || 0; };
export function freioDoEsgoto(cena) {
  const e = doMapa(cena), p = cena.st.player;
  if (!e || cena.st.surfando) return 1;
  return e.lama.has(`${p.x},${p.y}`) ? NA_LAMA : ANDA[nivelNoEsgoto(cena)];
}

export function atualizarEsgoto(cena, dt) {
  if (atualizarPancudo(cena, dt)) return true;            // o homem mais pesado do mundo (e o buraco do centro)
  if (!cena.map?.esgoto) { cena.enchente = null; return; }
  const e = doMapa(cena) || comecar(cena);
  if (atualizarCratera(cena, e, dt)) return true;
  if (cena.dlg.active || cena.dlg.choice || cena.menu || cena.fx) return;
  e.t += dt;
  const passo = Math.min(e.fim, Math.floor(e.t / ENCHENTE.passo));
  if (passo !== e.passo) {
    const antes = e.lama.size;
    e.passo = passo; e.niveis = niveisAte(e.plano, passo); e.lama = lamaAte(e.plano, passo);
    escoar(e);
    repintar(e, e.mapa);
    if (e.lama.size > antes) Audio2.noise(0.25, 0.25);          // a terra desmanchando
  }
  const afogando = !cena.st.surfando && nivelNoEsgoto(cena) >= ENCHENTE.semAr;
  const seg = Math.floor(e.semAr);
  e.semAr = afogando ? e.semAr + dt : 0;
  if (afogando && Math.floor(e.semAr) !== seg && e.semAr > ENCHENTE.folego - 6) Audio2.tone(880, 0.06);   // os 5 últimos segundos
  if (e.semAr < ENCHENTE.folego) return;
  const s = cena.map.spawn;
  Object.assign(cena.st.player, { x: s.x, y: s.y, dir: s.dir });
  cena.sub = null; cena.move = null; cena.vel = null;
  comecar(cena);
  cena.snapCamera();
  Audio2.noise(0.5, 0.4);
  cena.dlg.say(["VOCÊ FICOU SEM AR E DESMAIOU...", "A ÁGUA TE LEVOU DE VOLTA PRA ESCADA. O ESGOTO ESVAZIOU!"]);
}

/** a terra que virou lama e a passagem cheia deixam passar (null = o mapa decide) */
export function tagDoEsgoto(cena, x, y) {
  const e = doMapa(cena), c = e?.planta[y]?.[x], k = `${x},${y}`;
  if (c === "E" && e.lama.has(k)) return DB.TAG.FREE;
  if (c === "W" && e.niveis.get(k) === ENCHENTE.niveis) return DB.TAG.FREE;
  return null;
}

/** quem mora no esgoto fala conforme a água sobe em volta dele */
export const falaDaAgua = (cena, npc) => npc.falasDaAgua[doMapa(cena)?.niveis.get(`${npc.x},${npc.y}`) || 0];

/** a água por cima do corpo do jogador, e o medidor (nível e ar) */
export function desenharEsgoto(cena, ctx, cx, cy, { panel, drawText, W, H }) {
  desenharFuro(cena, ctx, cx, cy, { panel, drawText, W, H });
  const e = doMapa(cena);
  if (!e) return;
  desenharCratera(cena, ctx, cx, cy, { panel, drawText, W, H });
  if (e.queda != null) return;
  const n = nivelNoEsgoto(cena), molhar = (n, px, py) => {
    if (n < 2) return;
    const alto = [0, 0, 4, 8, 13][n], X = Math.round(px - cx), Y = Math.round(py - cy) + 16 - alto;
    ctx.fillStyle = n === 4 ? "rgba(24,82,72,.8)" : "rgba(46,108,68,.75)"; ctx.fillRect(X, Y, 16, alto);
    ctx.fillStyle = "#c6ecc8"; ctx.fillRect(X + 1 + (Math.floor(e.t * 3) % 2), Y, 13, 1);
    if (n === 4) for (let i = 0; i < 3; i++) { const s = (e.t * 14 + i * 7) % 20; ctx.fillRect(X + 3 + i * 5, Math.round(Y - s + 4), 2, 2); }
  };
  if (!cena.st.surfando) { const { px, py } = cena.playerPixel(); molhar(n, px, py); }
  for (const o of cena.npcsHere()) if (o.falasDaAgua && !temCratera(cena)) molhar(e.niveis.get(`${o.x},${o.y}`) || 0, o.x * 16, o.y * 16);
  panel(ctx, W - 88, 4, 84, 18);
  drawText(ctx, n ? `ÁGUA ${NOMES[n]}` : "SEM ÁGUA", W - 82, 9, n === 4 ? "#e0524a" : "#303038");
  if (e.semAr > 0) {
    const falta = Math.max(0, ENCHENTE.folego - e.semAr);
    panel(ctx, W - 88, 23, 84, 18);
    drawText(ctx, `AR ${Math.ceil(falta)}`, W - 82, 28, falta < 6 ? "#e0524a" : "#303038");
    ctx.fillStyle = "#30505a"; ctx.fillRect(W - 48, 29, 38, 5);
    ctx.fillStyle = falta < 6 ? "#e0524a" : "#58b8e0"; ctx.fillRect(W - 47, 30, Math.round(36 * falta / ENCHENTE.folego), 3);
  }
}

// ------------------------------------------------------------ A TAMPA
export const bueiroDaqui = (cena) => DB.BUEIROS?.[cena.st.player.map] || null;
export const bueiroAberto = (cena) => !!cena.st.flags?.["bueiro_" + cena.st.player.map];

/** apertou Z: de frente pra tampa (ou em cima dela). true = era com ela */
export function mexerNoBueiro(cena, f) {
  const b = bueiroDaqui(cena), p = cena.st.player, T = DB.BUEIRO_TEXTO;
  if (!b || bueiroAberto(cena)) return false;
  if (p.x === b.x && p.y === b.y) { cena.dlg.say(T.emCima); return true; }
  if (f.x !== b.x || f.y !== b.y) return false;
  cena.dlg.say(T.achou, () => cena.dlg.ask(T.abrir, T.sim, (i) => {
    if (i !== 0) return;
    cena.st.flags["bueiro_" + p.map] = true;
    Audio2.noise(0.5, 0.4); Audio2.tone(110, 0.3, "square", 0.2);
    cena.tremor = 0.3;
    cena.game.autosave?.(true);
    cena.dlg.say(T.abriu);
  }));
  return true;
}

/** a tampa no chão (embaixo de quem anda) */
export function desenharBueiro(cena, ctx, cx, cy) {
  const b = bueiroDaqui(cena);
  if (!b) return;
  const X = b.x * 16 - cx, Y = b.y * 16 - cy, r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, w, h); };
  const disco = (dy, c) => { r(4, 2 + dy, 8, 12, c); r(2, 4 + dy, 12, 8, c); r(3, 3 + dy, 10, 10, c); };
  if (bueiroAberto(cena)) {
    disco(0, "#5a605e"); r(4, 4, 8, 9, "#0b0f10"); r(3, 5, 10, 7, "#0b0f10");
    r(5, 4, 1, 9, "#aab3b0"); r(10, 4, 1, 9, "#aab3b0"); for (const y of [5, 8, 11]) r(6, y, 4, 1, "#7f8a88");
    return;
  }
  ctx.save(); ctx.globalAlpha = 0.8;
  disco(1, "#4c5450"); disco(0, "#7d8782"); r(4, 5, 8, 1, "#646e69"); r(4, 8, 8, 1, "#646e69"); r(4, 11, 8, 1, "#646e69"); r(4, 3, 7, 1, "#98a29c");
  ctx.restore();
  // o mato que cresceu por cima
  for (const [x, y, w] of [[1, 9, 4], [2, 12, 7], [9, 11, 5], [11, 3, 3], [2, 3, 3]]) { r(x, y, w, 2, "#5f9f4a"); r(x + 1, y - 1, 1, 1, "#7fc062"); r(x + w - 1, y - 1, 1, 1, "#7fc062"); }
}

/** a fumacinha, por cima de tudo: uns 2 s a cada 5 */
export function fumacaDoBueiro(cena, ctx, cx, cy) {
  const b = bueiroDaqui(cena), t = (performance.now() / 1000) % 5;
  if (!b || bueiroAberto(cena) || t > 2.4) return;
  for (let i = 0; i < 4; i++) {
    const k = t - i * 0.3;
    if (k < 0 || k > 1.5) continue;
    ctx.fillStyle = `rgba(236,242,238,${0.6 * (1 - k / 1.5)})`;
    const s = 2 + Math.floor(k * 2);
    ctx.fillRect(Math.round(b.x * 16 + 6 + Math.sin(k * 5 + i) * 2 - cx), Math.round(b.y * 16 + 7 - k * 14 - cy), s, s);
  }
}
