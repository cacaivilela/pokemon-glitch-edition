// O CARA MAIS PESADO DO MUNDO (história do CAIO, dez/2026). O homem que não sabe
// nadar cai do esgoto de CERULEAN no CENTRO DA TERRA; lá ele diz "minha pança tá
// aqui, mas a água não", o chão quebra de novo e os dois saem do outro lado do
// mundo, em SÃO LUCARIO. Dali ele vai CORRENDO A 1 KM/H (um tile = um metro: um
// tile a cada 3,6 s, de verdade) até FLORIPACHIRISU, se registrar. O caminho dele
// anda com o tempo de jogo, em qualquer mapa em que você esteja.
import { DB } from "../data/index.js";
import { pintarCentro, pintarCratera } from "../core/esgotoarte.js";
import { SpriteStore } from "../core/sprites.js";
import { Assets } from "../core/assets.js";
import { Audio2 } from "../core/audio.js";
import { telaDaQueda } from "./esgoto.js";
import { desenharPrefeito, atualizarKaboom, kaboomNpcs, crateraDoKaboom, desenharKaboom } from "./kaboom.js";

const P = () => DB.PANCUDO;
const CENA = 3.4, QUEDA = 6;
const furou = (cena) => !!cena.st.flags?.[P().flag];
const noFuro = (x, y) => { const f = P().furo; return x >= f.x && y >= f.y && x < f.x + 2 && y < f.y + 2; };

// ---------------------------------------------------- o buraco do CENTRO DA TERRA
function repintar(raio, racha) {
  const arte = SpriteStore.maps[P().centro], f = P().furo;
  if (!arte?.getContext) return;
  const ctx = arte.getContext("2d");
  pintarCentro(ctx, DB.KANTO[P().centro].planta);
  if (racha > 0) pintarCratera(ctx, (f.x + 1) * 16, (f.y + 1) * 16, raio, racha);
}
/** falou com ele no centro: a fala da pança, e o chão quebra */
export function falarNoCentro(cena) {
  cena.dlg.say(P().falas.centro, () => { cena.furo = { mapa: P().centro, t: 0, queda: null }; cena.move = null; cena.vel = null; });
}
/** true = ninguém anda agora */
export function atualizarPancudo(cena, dt) {
  const st = cena.st, p = st.player;
  if (st.panca && !cena.dlg.active && !cena.menu) {
    const fim = caminho().length - 1, antes = st.panca.t;
    st.panca.t = antes + dt;                            // (ele para no fim, mas os MACHOPS ainda trabalham)
    barulhoDaObra(cena, antes, st.panca.t);
    if (antes < fim * P().passo && st.panca.t >= fim * P().passo) cena.avisar(P().falas.aviso);
  }
  if (p.map !== P().centro) { cena.furo = null; return atualizarFim(cena, dt) || (st.panca?.fimT != null && atualizarKaboom(cena, dt, caminho().at(-1), st.panca.fimT > rachaFinal().fim + P().kaboom.espera)); }
  if (!cena.furo) { cena.furo = { mapa: p.map, t: null, queda: null }; repintar(16, furou(cena) ? 1 : 0); }
  const F = cena.furo;
  if (F.queda != null) {
    if (F.queda >= QUEDA) return false;                 // o escurecer da troca de mapa precisa andar
    F.queda += dt;
    if (F.queda >= QUEDA) cena.transition(() => {
      const s = P().saida, primeira = !st.panca;
      Object.assign(p, { map: s.mapa, x: s.x, y: s.y, dir: "down" });
      st.panca ||= { t: 0 };
      cena.sub = null; cena.furo = null; cena.afterTravel(); cena.snapCamera();
      cena.tremor = 0.5; Audio2.noise(0.4, 0.5);
      cena.dlg.say(primeira ? P().falas.saiu : P().falas.saiuDeNovo);
    });
    return true;
  }
  const cair = () => { F.queda = 0; F.t = null; st.surfando = null; cena.move = null; cena.vel = null; Audio2.tone(700, 0.5, "sine", 0.3); Audio2.tone(300, 0.9, "sine", 0.3); };
  if (F.t == null) { if (furou(cena) && noFuro(p.x, p.y) && !cena.fadeDir) { cair(); return true; } return false; }
  const antes = F.t, t = (F.t += dt), passou = (q) => antes < q && t >= q;
  cena.tremor = 0.2;
  if (passou(0.05) || passou(0.7)) Audio2.noise(0.2, 0.4);
  if (passou(1.4)) { Audio2.noise(1, 0.7); st.flags[P().flag] = true; }
  repintar(t < 1.4 ? 0 : 16 * Math.min(1, (t - 1.4) / 0.8), Math.min(1, t / 1.4));
  if (t >= CENA) cair();                                // e você vai junto
  return true;
}
export function desenharFuro(cena, ctx, cx, cy, ui) {
  if (cena.st.panca) desenharKaboom(cena, ctx, cx, cy, ui);
  const F = cena.furo, f = P().furo;
  if (!F || F.mapa !== cena.st.player.map) return;
  const img = SpriteStore.overworld.gordo?.down?.[0];
  if (F.t > 1.4 && F.t < 3.2 && img) {
    const k = (F.t - 1.4) / 1.8;
    ctx.save(); ctx.translate((f.x + 0.5 + k * 0.5) * 16 - cx, (f.y + 0.5 + k * 0.5) * 16 - cy); ctx.rotate(k * 14); ctx.scale(1 - k, 1 - k); ctx.drawImage(img, -8, -12); ctx.restore();
  }
  if (F.queda != null) telaDaQueda(cena, ctx, F.queda, QUEDA, DB.CRATERA.km, DB.CRATERA.km * 2, ui);
}

// ---------------------------------------------------- a corrida de 1 km/h
let CAMINHO = null;
/** do lugar onde ele saiu até o registro: [{ mapa, x, y }], um tile por passo */
export function caminho() {
  if (CAMINHO) return CAMINHO;
  const out = [];
  let de = P().largada;
  for (const trecho of P().trechos) {
    const g = DB.KANTO[trecho.mapa], ocupado = new Set((DB.MAPS[trecho.mapa].npcs || []).map((n) => `${n.x},${n.y}`));
    for (const w of g.warps) ocupado.add(`${w.x},${w.y}`);
    const livre = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && "02".includes(g.tags[y * g.w + x]) && !ocupado.has(`${x},${y}`);
    const fim = trecho.ate ? (x, y) => x === trecho.ate.x && y === trecho.ate.y : trecho.sai === "up" ? (x, y) => y === 0 : (x) => x === g.w - 1;
    const veio = new Map([[`${de.x},${de.y}`, null]]), fila = [de];
    let achou = null;
    for (let i = 0; i < fila.length && !achou; i++) {
      const a = fila[i];
      if (fim(a.x, a.y)) { achou = a; break; }
      for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
        const b = { x: a.x + dx, y: a.y + dy }, k = `${b.x},${b.y}`;
        if (!veio.has(k) && livre(b.x, b.y)) { veio.set(k, a); fila.push(b); }
      }
    }
    if (!achou) { console.warn("[pancudo] sem caminho em", trecho.mapa); break; }
    const pedaco = [];
    for (let a = achou; a; a = veio.get(`${a.x},${a.y}`)) pedaco.unshift({ mapa: trecho.mapa, x: a.x, y: a.y });
    out.push(...pedaco);
    if (trecho.sai) {
      const c = g.connections.find((k) => k.dir === trecho.sai), n = DB.KANTO[c.to];
      de = trecho.sai === "up" ? { x: achou.x - (c.offset || 0), y: n.h - 1 } : { x: 0, y: achou.y - (c.offset || 0) };
    }
  }
  return (CAMINHO = out);
}
/** ele, onde está agora (se for no mapa em que você está) */
export function pancudoNpcs(cena) {
  const st = cena.st;
  if (!st.panca) return [];
  const C = caminho(), k = Math.min(C.length - 1, st.panca.t / P().passo), i = Math.min(C.length - 1, Math.floor(k)), a = C[i], b = C[i + 1];
  const obra = [...machopsNpcs(cena), ...kaboomNpcs(cena)];
  if (a?.mapa !== st.player.map) return obra;
  if (st.panca.fimT >= FIM.caiu) {                      // o buraco ainda aberto: ninguém pisa
    return st.panca.fimT < rachaFinal().pronto ? [...obra, { id: "buraco_da_panca", x: a.x, y: a.y, dir: "down", rumo: "down", sprite: "gordo", pancudo: true, buraco: true, aoFalar: (cn) => cn.dlg.say(P().falas.buraco) }] : obra;
  }
  const anda = b?.mapa === a.mapa;
  const dir = anda ? (b.x > a.x ? "right" : b.x < a.x ? "left" : b.y > a.y ? "down" : "up") : i === C.length - 1 ? "down" : C[i - 1]?.y > a.y ? "up" : "right";
  return [...obra, { id: "pancudo", x: a.x, y: a.y, dir, rumo: dir, sprite: "gordo", pancudo: true, chegou: i === C.length - 1,
            fx: a.x + (anda ? (b.x - a.x) * (k - i) : 0), fy: a.y + (anda ? (b.y - a.y) * (k - i) : 0),
            aoFalar: (cn, npc) => falarComEle(cn, npc) }];
}
function falarComEle(cena, npc) {
  const T = P().falas, st = cena.st;
  if (!npc.chegou) return void cena.dlg.say(T.correndo);
  const entalar = () => { st.panca.fimT = 0; cena.move = null; cena.vel = null; };
  if (st.panca.premio) return void cena.dlg.say(T.depois, entalar);
  cena.dlg.say(T.chegou, () => {
    st.panca.premio = true;
    st.items[P().premio] = (st.items[P().premio] || 0) + 1;
    Audio2.heal();
    cena.game.autosave?.(true);
    cena.dlg.say(T.premio, entalar);
  });
}
// ---------------------------------------------------- os MACHOPS da manutenção
// "Às vezes o chão racha onde ele fica e vêm uns machops do mato pra consertar" (o
// CAIO). Tudo sai do tempo da corrida (st.panca.t), então vale em qualquer mapa e
// não precisa guardar nada: cada racha tem a hora em que abre, em que eles saem do
// mato mais perto, martelam e voltam.
const CORRE = 4, MARTELO = 9, ESPERA = 1.5;            // tiles por segundo; segundos martelando; até eles saírem do mato
// O FINAL: abre um buraco de 1x1, ele cai, fica 2 s ENTALADO pela barriga, POP, e
// volta pro centro da Terra; os MACHOPS fecham o buraco (tempos em st.panca.fimT)
const FIM = { abre: 1, entala: 1.3, solta: 3.3, caiu: 4.1 };
let RACHAS = null, FINAL = null;
const rachaFinal = () => (FINAL ||= { ...fazRacha(caminho().at(-1), FIM.solta), buraco: true });
function atualizarFim(cena, dt) {
  const f = cena.st.panca, alvo = caminho().at(-1);
  if (f?.fimT == null || cena.dlg.active || cena.menu) return false;
  const antes = f.fimT, t = (f.fimT += dt), passou = (q) => antes < q && t >= q, aqui = cena.st.player.map === alvo.mapa;
  if (antes > rachaFinal().fim) return false;
  if (passou(FIM.caiu)) cena.st.flags[P().voltou] = true;
  if (!aqui) return false;
  if (t < FIM.abre) cena.tremor = 0.2;
  if (antes === 0) Audio2.noise(0.3, 0.5);
  if (passou(FIM.abre)) Audio2.noise(0.7, 0.6);
  if (passou(FIM.entala)) Audio2.tone(140, 0.25, "square", 0.25);
  if (passou(FIM.solta)) { Audio2.tone(900, 0.08, "square", 0.3); Audio2.tone(600, 0.8, "sine", 0.3); }   // POP... e a queda
  if (passou(FIM.caiu)) { cena.dlg.say(P().falas.caiuDeNovo); cena.game.autosave?.(true); }
  tocarObra(cena, rachaFinal(), antes, t);
  return t < FIM.caiu;
}
function rachas() {
  if (RACHAS) return RACHAS;
  const C = caminho();
  RACHAS = [];
  for (let i = 4, n = 0; i < C.length - 2; i += 9 + (n * 5) % 6, n++) {
    RACHAS.push(fazRacha(C[i], i * P().passo + 1));
  }
  return RACHAS;
}
function fazRacha(a, abre) {
    const g = DB.KANTO[a.mapa], anda = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && "02".includes(g.tags[y * g.w + x]);
    // do racha até o mato mais perto, a pé (se for longe, eles já vêm vindo)
    const veio = new Map([[`${a.x},${a.y}`, null]]), fila = [{ x: a.x, y: a.y }];
    let mato = null;
    for (let q = 0; q < fila.length && !mato; q++) {
      const o = fila[q];
      if (g.tags[o.y * g.w + o.x] === "2") { mato = o; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = { x: o.x + dx, y: o.y + dy }, k = `${b.x},${b.y}`; if (!veio.has(k) && anda(b.x, b.y)) { veio.set(k, o); fila.push(b); } }
    }
    const trilha = [];
    for (let o = mato || fila[Math.min(fila.length - 1, 40)]; o; o = veio.get(`${o.x},${o.y}`)) trilha.push(o);
    const perto = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: a.x + x, y: a.y + y })).filter((o) => anda(o.x, o.y)).slice(0, 3);
    const vai = Math.max(0.5, trilha.length / CORRE);
    return { ...a, trilha, perto, abre, sai: abre + ESPERA, chega: abre + ESPERA + vai, pronto: abre + ESPERA + vai + MARTELO, fim: abre + ESPERA + vai * 2 + MARTELO + 1.5 };
}
export { rachas as rachasDoPancudo };
const rachasAqui = (cena) => {
  const f = cena.st.panca, m = cena.st.player.map;
  if (!f) return [];
  const out = rachas().filter((r) => r.mapa === m && f.t >= r.abre && f.t < r.fim).map((r) => ({ ...r, agora: f.t }));
  if (f.fimT != null && rachaFinal().mapa === m && f.fimT < rachaFinal().fim) out.push({ ...rachaFinal(), agora: f.fimT });
  return out;
};

function machopsNpcs(cena) {
  const out = [];
  for (const r of rachasAqui(cena)) r.perto.forEach((posto, i) => {
    const t = r.agora, atraso = i * 0.45, ida = t - r.sai - atraso, volta = t - r.pronto - 0.4 - atraso;
    if (ida < 0) return;
    const rota = [...r.trilha.slice(0, -1), posto], ate = rota.length - 1;
    const onde = volta > 0 ? ate - volta * CORRE : ida * CORRE;
    if (volta > 0 && onde <= 0) return;                 // entrou no mato
    const k = Math.max(0, Math.min(ate, onde)), j = Math.min(Math.max(0, ate - 1), Math.floor(k)), a = rota[j], b = rota[j + 1] || a, f = k - j;
    const parado = volta <= 0 && k >= ate, dx = parado ? r.x - posto.x : (b.x - a.x) * (volta > 0 ? -1 : 1), dy = parado ? r.y - posto.y : (b.y - a.y) * (volta > 0 ? -1 : 1);
    const fx = a.x + (b.x - a.x) * f, fy = a.y + (b.y - a.y) * f, dir = Math.abs(dx) >= Math.abs(dy) && dx ? (dx > 0 ? "right" : "left") : dy < 0 ? "up" : "down";
    out.push({ id: `machop_obra_${r.buraco ? "b" : ""}${i}`, x: Math.round(fx), y: Math.round(fy), fx, fy, dir, rumo: dir, sprite: "gordo", pancudo: true, machop: true, martela: parado && t < r.pronto, vez: i,
               aoFalar: (cn) => { cn.dlg.say(P().falas.machop); } });
  });
  return out;
}
/** o CRAC quando abre, e as marteladas (só se você estiver perto) */
function barulhoDaObra(cena, antes, t) {
  for (const r of rachas()) tocarObra(cena, r, antes, t);
}
function tocarObra(cena, r, antes, t) {
  const p = cena.st.player;
  if (r.mapa !== p.map || t < r.abre || antes > r.pronto || Math.abs(r.x - p.x) + Math.abs(r.y - p.y) > 11) return;
  if (antes < r.abre) { Audio2.noise(0.3, 0.5); cena.tremor = 0.35; }
  if (t > r.chega && Math.floor(antes / 0.45) !== Math.floor(t / 0.45)) Audio2.tone(Math.floor(t / 0.45) % 2 ? 520 : 660, 0.04, "square", 0.12);
}
/** as rachaduras no chão (embaixo de todo mundo): fecham com as marteladas */
export function desenharRachas(cena, ctx, cx, cy) {
  crateraDoKaboom(cena, ctx, cx, cy);
  for (const r of rachasAqui(cena)) {
    const t = r.agora;
    if (r.buraco) {                                     // o de 1x1: abre, engole a pança, e fecha com as marteladas
      const aberto = t < r.chega ? Math.min(1, Math.max(0, (t - FIM.abre) / 0.3)) : Math.max(0, 1 - (t - r.chega) / (r.pronto - r.chega));
      const racha = t < r.chega ? Math.min(1, t / FIM.abre) : aberto;
      if (racha > 0) pintarCratera(ctx, r.x * 16 + 8 - cx, r.y * 16 + 9 - cy, 8 * aberto, racha * 0.6);
      continue;
    }
    const k = t < r.chega ? Math.min(1, (t - r.abre) / 0.4) : Math.max(0, 1 - (t - r.chega) / (r.pronto - r.chega));
    if (k > 0) pintarCratera(ctx, r.x * 16 + 8 - cx, r.y * 16 + 10 - cy, 0, k * 0.75);
  }
}
function desenharMachop(ctx, n, cx, cy) {
  const agora = performance.now(), bate = n.martela ? Math.abs(Math.sin(agora / 140 + n.vez)) : 0;
  const q = Assets.monAndando({ species: n.especie || "machop" }, n.rumo, n.martela ? 0 : agora * 2), X = Math.round(n.fx * 16 + 8 - cx), Y = Math.round(n.fy * 16 + 15 - cy);
  if (q) ctx.drawImage(q, Math.round(X - q.width / 2), Math.round(Y - q.height - bate * 2));
  if (!n.martela) return;
  // o martelo subindo e descendo, e a poeira
  const lado = n.rumo === "left" ? -1 : 1;
  ctx.save(); ctx.translate(X + lado * 5, Y - 9); ctx.rotate(lado * (1.3 - bate * 2)); ctx.fillStyle = "#8a5a30"; ctx.fillRect(-1, -9, 2, 10); ctx.fillStyle = "#c8ced2"; ctx.fillRect(-4, -12, 8, 4); ctx.restore();
  if (bate < 0.35) { ctx.fillStyle = "rgba(235,220,190,.85)"; for (let i = 0; i < 3; i++) ctx.fillRect(X + lado * (7 + i * 3) - 1, Y - 2 - i * 2, 2, 2); }
}
/** a pança entalada no buraco (só da barriga pra cima), se sacudindo; e a queda */
function desenharEntalado(ctx, n, t, cx, cy, drawText) {
  const img = SpriteStore.overworld.gordo?.down?.[0];
  if (!img) return;
  const X = Math.round(n.fx * 16 - cx), Y = Math.round(n.fy * 16 - cy), chao = Y + 11;
  if (t >= FIM.solta) {
    const k = Math.min(1, (t - FIM.solta) / (FIM.caiu - FIM.solta));
    ctx.save(); ctx.translate(X + 8, Y + 6 + k * 5); ctx.rotate(k * 12); ctx.scale(1 - k, 1 - k); ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore();
    return;
  }
  const desce = 4 * Math.min(1, (t - FIM.abre) / (FIM.entala - FIM.abre)), preso = t > FIM.entala, sx = preso ? Math.round(Math.sin(t * 26) * 1.4) : 0;
  const topo = Y + 16 - img.height + Math.round(desce);
  ctx.drawImage(img, 0, 0, img.width, Math.min(img.height, chao - topo), X + sx, topo, img.width, Math.min(img.height, chao - topo));
  if (!preso) return;
  ctx.fillStyle = "#f4f4f4"; ctx.fillRect(X - 1 + sx, chao - 3, 18, 3); ctx.fillStyle = "#c9ccd4"; ctx.fillRect(X + sx, chao - 1, 16, 1);   // a barriga espremida na borda
  drawText(ctx, "ENTALEI!", X - 16, topo - 11, "#ffffff");
}
/** as perninhas a mil, o suor voando e a plaquinha da velocidade */
export function desenharPancudo(cena, ctx, n, cx, cy, drawText) {
  if (n.prefeito) return desenharPrefeito(ctx, n, cx, cy, drawText);
  if (n.machop) return desenharMachop(ctx, n, cx, cy);
  if (n.buraco) return;                                 // (quem desenha é desenharRachas)
  if (!n.voou && cena.st.panca.fimT > FIM.abre) return desenharEntalado(ctx, n, cena.st.panca.fimT, cx, cy, drawText);
  const folha = SpriteStore.overworld.gordo?.[n.rumo] || SpriteStore.overworld.gordo?.down, agora = performance.now();
  if (!folha) return;
  const X = Math.round(n.fx * 16 - cx), Y = Math.round(n.fy * 16 - cy);
  const quadro = n.chegou ? 0 : Math.floor(agora / 70) % 4, treme = n.chegou ? 0 : Math.floor(agora / 90) % 2;
  ctx.drawImage(folha[quadro] || folha[0], X + treme, Y + 16 - folha[0].height);
  if (n.chegou) {                                       // a medalha
    ctx.fillStyle = "#d83a3a"; ctx.fillRect(X + 6, Y + 5, 1, 3); ctx.fillRect(X + 9, Y + 5, 1, 3);
    ctx.fillStyle = "#ffd23a"; ctx.fillRect(X + 6, Y + 8, 4, 4); ctx.fillStyle = "#fff6b0"; ctx.fillRect(X + 7, Y + 9, 1, 1);
    return;
  }
  ctx.fillStyle = "#7fd0ff";
  for (let i = 0; i < 4; i++) { const k = ((agora / 600) + i / 4) % 1, lado = i % 2 ? 1 : -1; ctx.fillRect(Math.round(X + 8 + lado * (5 + k * 8)), Math.round(Y - 6 - Math.sin(k * Math.PI) * 6 + k * 6), 1, 2); }
  drawText(ctx, "1 KM/H", X - 10, Y - 19, "#ffffff");
}
