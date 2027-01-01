// KABOOM (o CAIO, dez/2026): 5 s depois de os MACHOPS consertarem o buraco da pança em
// FLORIPACHIRISU, você olha pra onde ele estava e suspira... TUUUUM! Você se afasta 9
// tiles e o PANCUDO sai voando de uma cratera de 5x5, quase cai na cabeça do VÉIO, e o
// véio sai voando láááá pro telhado do CARVALHO, em PALLET. 30 MACHAMPS consertam em 3 s.
// Com o buraco QUASE fechado chega o PREFEITO (um velho de cartola) pra ver, cai, entala,
// um MACHAMP puxa ele e só então termina o conserto.
// A cena vive em `cena.kaboom` (não vai pro save: fechou no meio, ela recomeça); no fim
// fica `flags.pancudoBoom` e `st.panca.pouso` (onde ele caiu).
import { DB } from "../data/index.js";
import { pintarCratera } from "../core/esgotoarte.js";
import { SpriteStore } from "../core/sprites.js";
import { Audio2 } from "../core/audio.js";

// os tempos da cena, em segundos
const T = { tum: 2.4, afasta: 3, longe: 4.7, boom: 5.2, cai: 7.8, some: 10, vem: 10.2, bate: 10.9, quase: 13.6,
            chega: 14.4, olha: 15.3, entala: 15.6, puxa: 17.4, saiu: 18, pronto: 19.4, fim: 20.6 };
const ENTRA = 12.2, QUEM_PUXA = [0, 15];              // o prefeito aparece; o MACHAMP da direita ou o da esquerda
const RAIO = 40, LONGE = 9, QUANTOS = 30;             // 5x5 tiles; 9 tiles de distância; 30 MACHAMPS
const K = () => DB.PANCUDO.kaboom;
const meio = (k) => ({ x: k.x * 16 + 8, y: k.y * 16 + 8 });
const suave = (v) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };

/** o caminho até o tile mais perto que fica a 9 de distância pro lado (dá pra ver tudo dali) */
function fugir(cena, k) {
  const p = cena.st.player, serve = (x, y) => Math.abs(x - k.x) >= LONGE && Math.abs(y - k.y) <= 3 && !(x === k.veio?.x && y === k.veio?.y);
  const veio = new Map([[`${p.x},${p.y}`, null]]), fila = [{ x: p.x, y: p.y }];
  for (let i = 0; i < fila.length; i++) {
    const a = fila[i];
    if (serve(a.x, a.y)) { const out = []; for (let o = a; o; o = veio.get(`${o.x},${o.y}`)) out.unshift(o); return out; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = { x: a.x + dx, y: a.y + dy }, c = `${b.x},${b.y}`; if (!veio.has(c) && !cena.blocked(b.x, b.y) && !cena.warpAt(b.x, b.y)) { veio.set(c, a); fila.push(b); } }
  }
  return [{ x: p.x, y: p.y }];
}
function camera(cena, alvoX, k) {                      // a câmera vai e volta, sem sair do mapa
  cena.snapCamera();
  const g = cena.geo, y = Math.max(0, Math.min(g.h * 16 - 160, meio(k).y - 80)), x = Math.max(0, Math.min(g.w * 16 - 240, alvoX - 120));
  const v = k.t < T.fim - 0.8 ? suave((k.t - T.afasta) / 1.5) : 1 - suave((k.t - (T.fim - 0.8)) / 0.8);
  cena.cam.x = Math.round(cena.cam.x + (x - cena.cam.x) * v); cena.cam.y = Math.round(cena.cam.y + (y - cena.cam.y) * v);
}
/** `lugar`: onde era o buraco; `pronto`: já passaram os 5 s. true = ninguém anda agora */
export function atualizarKaboom(cena, dt, lugar, pronto) {
  const st = cena.st, p = st.player;
  if (!cena.kaboom) {
    if (!pronto || st.flags[K().flag] || p.map !== lugar.mapa || cena.dlg.active || cena.menu || cena.fadeDir || st.voando || st.surfando) return false;
    const v = cena.npcsHere().find((n) => n.id === K().veio);
    cena.kaboom = { t: 0, mapa: p.map, x: lugar.x, y: lugar.y, veio: v ? { x: v.x, y: v.y } : null };
    cena.move = null; cena.vel = null; cena.sub = null; cena.selvagens = [];
    p.dir = Math.abs(lugar.x - p.x) >= Math.abs(lugar.y - p.y) ? (lugar.x > p.x ? "right" : "left") : lugar.y > p.y ? "down" : "up";
  }
  const k = cena.kaboom;
  if (k.mapa !== p.map) { cena.kaboom = null; return false; }
  const antes = k.t, t = (k.t += dt), passou = (q) => antes < q && t >= q;
  if (passou(0.5)) Audio2.noise(0.7, 0.08);                                  // o suspiro
  if (passou(T.tum)) { Audio2.tone(48, 1, "sine", 0.9); Audio2.noise(0.5, 0.5); }
  if (t > T.tum && t < T.boom) cena.tremor = 0.25;
  // SE AFASTA: de frente pro buraco, andando de costas
  if (t >= T.afasta) {
    k.fuga ||= fugir(cena, k);
    const n = k.fuga.length - 1, v = Math.min(n, (t - T.afasta) / (T.longe - T.afasta) * n), i = Math.floor(v), a = k.fuga[i], b = k.fuga[i + 1] || a;
    p.x = a.x; p.y = a.y; cena.subMapa = p.map; cena.sub = { x: (b.x - a.x) * (v - i) * 16, y: (b.y - a.y) * (v - i) * 16 };
    if (t < T.longe) cena.passoLivre = (cena.passoLivre || 0) + dt * 60;
    p.dir = k.x > p.x ? "right" : "left";
  }
  if (passou(T.boom)) {
    Audio2.noise(1.6, 1); Audio2.tone(40, 1.2, "sawtooth", 0.7); cena.tremor = 1.2;
    // ele cai do lado do véio (num tile que não é o seu)
    const v = k.veio || { x: k.x - 5, y: k.y };
    k.pouso = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: v.x + x, y: v.y + y })).find((o) => !cena.blocked(o.x, o.y) && !(o.x === p.x && o.y === p.y)) || { x: v.x + 1, y: v.y };
  }
  if (t > T.boom && t < T.cai && Math.floor(antes / 0.12) !== Math.floor(t / 0.12)) Audio2.tone(900 - (t - T.boom) * 220, 0.08, "sine", 0.12);
  if (passou(T.cai)) {
    Audio2.noise(0.6, 0.9); cena.tremor = 0.7;
    if (k.veio) { (st.npcState[`${k.mapa}.${K().veio}`] ||= {}).hidden = true; Audio2.tone(500, 0.5, "triangle", 0.4); Audio2.tone(1400, 1.6, "sine", 0.25); }
  }
  if (passou(T.some) && k.veio) { Audio2.tone(2093, 0.1, "sine", 0.3); Audio2.tone(2637, 0.25, "sine", 0.3); }   // o brilhinho
  if (t > T.bate && t < T.quase && Math.floor(antes / 0.06) !== Math.floor(t / 0.06)) Audio2.tone(480 + (Math.floor(t / 0.06) * 97) % 400, 0.03, "square", 0.12);
  // o PREFEITO: caiu, entalou, foi puxado; e as últimas marteladas, de um só
  if (passou(T.olha)) Audio2.tone(600, 0.25, "sine", 0.3);
  if (passou(T.entala)) { Audio2.tone(140, 0.25, "square", 0.25); cena.tremor = 0.3; }
  if (passou(T.saiu)) { Audio2.tone(900, 0.08, "square", 0.35); Audio2.tone(1300, 0.1, "square", 0.25); }
  if (t > T.saiu + 0.4 && t < T.pronto && Math.floor(antes / 0.2) !== Math.floor(t / 0.2)) Audio2.tone(Math.floor(t / 0.2) % 2 ? 520 : 660, 0.04, "square", 0.15);
  const m = meio(k), v = k.veio ? k.veio.x * 16 + 8 : m.x;
  const base = m.x + Math.max(-44, Math.min(44, (p.x * 16 + 8 - m.x) * 0.3));       // um pouco pro seu lado: cabem você e a cratera
  camera(cena, t > T.boom + 0.8 && t < T.some ? base + ((m.x + v) / 2 - base) * suave((t - T.boom - 0.8) / 0.8) : base, k);
  if (t < T.fim) return true;
  st.flags[K().flag] = true; st.panca.pouso = { mapa: k.mapa, ...k.pouso };
  cena.kaboom = null; cena.sub = null; cena.snapCamera();
  cena.game.autosave?.(true);
  cena.dlg.say(k.veio ? K().fim : K().fimSemVeio);
  return true;
}

const veioNoTelhado = (cena) => cena.st.player.map === K().telhado.mapa && !!cena.st.flags?.[K().flag] && !!cena.st.npcState[`${K().mapa}.${K().veio}`]?.hidden;
/** os 30 MACHAMPS na cena, e o PANCUDO de volta (depois dela) */
export function kaboomNpcs(cena) {
  const k = cena.kaboom, st = cena.st, o = st.panca?.pouso, out = [];
  if (o && st.flags[K().flag] && o.mapa === st.player.map) out.push({ id: "pancudo_voou", x: o.x, y: o.y, fx: o.x, fy: o.y, dir: "down", rumo: "down", sprite: "gordo", pancudo: true, chegou: true, voou: true, aoFalar: (cn) => cn.dlg.say(K().depois) });
  if (veioNoTelhado(cena)) out.push(...DB.VEIO_NO_TELHADO);
  if (!k || k.t < T.vem || k.t > T.fim) return out;
  const lado = st.player.x < k.x ? 1 : -1, puxador = QUEM_PUXA[lado > 0 ? 1 : 0];   // o prefeito vem do lado contrário ao seu
  if (k.t > ENTRA) out.push(prefeito(k, lado));
  for (let i = 0; i < QUANTOS; i++) {
    const a = i / QUANTOS * Math.PI * 2, longe = k.t < T.bate ? 1 - (k.t - T.vem) / (T.bate - T.vem) : k.t > T.pronto ? (k.t - T.pronto) / (T.fim - T.pronto) : 0;
    const d = 1 + longe * 2.6, fx = k.x + Math.cos(a) * (i % 2 ? 3.8 : 3) * d, fy = k.y + Math.sin(a) * (i % 2 ? 3.2 : 2.6) * d;
    if (i === puxador && k.t > T.entala && k.t < T.pronto) {   // este larga o martelo, puxa o prefeito e termina o buraco
      const vai = suave((k.t - T.entala) / 1), px = fx + (k.x - lado * 1.1 - fx) * vai, py = fy + (k.y - fy) * vai, puxando = k.t > T.puxa && k.t < T.saiu;
      out.push({ id: `machamp_${i}`, x: Math.round(px), y: Math.round(py), fx: px - (puxando ? lado * Math.abs(Math.sin(k.t * 14)) * 0.2 : 0), fy: py, dir: "down", rumo: lado > 0 ? "right" : "left", sprite: "gordo", pancudo: true, machop: true, especie: "machamp", martela: k.t > T.saiu + 0.4, vez: 0 });
      continue;
    }
    const fora = k.t > T.pronto ? -1 : 1, dx = -Math.cos(a) * fora, dy = -Math.sin(a) * fora, rumo = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    out.push({ id: `machamp_${i}`, x: Math.round(fx), y: Math.round(fy), fx, fy, dir: rumo, rumo, sprite: "gordo", pancudo: true, machop: true, especie: "machamp", martela: k.t >= T.bate && k.t < T.quase, vez: i * 1.7 });
  }
  return out;
}
/** o PREFEITO agora: onde está, pra onde olha e o que está acontecendo com ele */
function prefeito(k, lado) {
  const t = k.t, longe = k.x + lado * 9, beira = k.x + lado * 1.1, fora = k.x + lado * 1.7;
  const n = { id: "prefeito", y: k.y, fy: k.y, rumo: lado > 0 ? "left" : "right", dir: "down", sprite: "velho", pancudo: true, prefeito: true, anda: false, modo: "pe" };
  if (t < T.chega) { n.fx = longe + (beira - longe) * (t - ENTRA) / (T.chega - ENTRA); n.anda = true; }
  else if (t < T.olha) n.fx = beira;                                          // "que buraco é esse?"
  else if (t < T.entala) { const q = (t - T.olha) / (T.entala - T.olha); n.fx = beira + (k.x - beira) * q; n.fy = k.y - Math.sin(q * Math.PI) * 0.5; n.modo = "cai"; n.giro = -lado * Math.sin(q * Math.PI) * 0.8; }
  else if (t < T.saiu) { n.fx = k.x; n.modo = "entalado"; n.sobe = t > T.puxa ? (t - T.puxa) / (T.saiu - T.puxa) : 0; }
  else if (t < T.saiu + 0.6) { const q = (t - T.saiu) / 0.6; n.fx = k.x + (fora - k.x) * q; n.fy = k.y - Math.sin(q * Math.PI) * 1.8; n.modo = "cai"; n.giro = lado * q * Math.PI * 2; }
  else if (t < T.pronto) n.fx = fora;
  else { n.fx = fora + (longe - fora) * (t - T.pronto) / (T.fim - T.pronto); n.anda = true; n.rumo = lado > 0 ? "right" : "left"; }
  n.x = Math.round(n.fx);
  return n;
}
const CABECA = 13;                                      // onde começa a cabeça na folha do velho (em cima é vazio)
/** um velho de cartola e faixa de prefeito */
export function desenharPrefeito(ctx, n, cx, cy, drawText) {
  const agora = performance.now(), folha = SpriteStore.overworld.velho?.[n.modo === "entalado" ? "down" : n.rumo], img = folha?.[n.anda ? Math.floor(agora / 130) % 4 : 0] || folha?.[0];
  if (!img) return;
  const X = Math.round(n.fx * 16 - cx), Y = Math.round(n.fy * 16 - cy), topo = 16 - img.height, preso = n.modo === "entalado";
  const chao = 11, desce = preso ? Math.round(4 - n.sobe * 3) : 0, sx = preso ? Math.round(Math.sin(agora / 40) * 1.3) : 0;
  const lado = n.rumo === "left" ? -1 : 1, r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.save(); ctx.translate(X + 8 + sx, Y + 4);
  if (n.giro) ctx.rotate(n.giro);
  ctx.translate(-8, -4 + desce);
  const alto = preso ? Math.max(1, Math.min(img.height, chao - topo - desce)) : img.height;
  ctx.drawImage(img, 0, 0, img.width, alto, 0, topo, img.width, alto);
  // a faixa verde e amarela, de um ombro ao outro lado
  if (n.modo !== "entalado" || n.sobe > 0) for (let i = 0; i < 6; i++) { const y = topo + CABECA + 13 + i; if (y < topo + alto) { r(4 + i, y, 2, 1, "#2f9a4a"); r(6 + i, y, 1, 1, "#ffd83a"); } }
  // a CARTOLA (pula quando ele cai)
  const h = topo + CABECA - 6 - (n.modo === "cai" ? 4 : 0);
  r(4, h, 8, 7, "#17171f"); r(5, h, 1, 6, "#3c3c4c"); r(4, h + 5, 8, 1, "#c23434"); r(2, h + 7, 12, 2, "#17171f"); r(3, h + 7, 5, 1, "#3c3c4c");
  if (preso) { r(-2, chao - 3 - desce, 6, 2, "#f0d0a8"); r(12, chao - 3 - desce, 6, 2, "#f0d0a8"); }     // os braços pra fora do buraco
  ctx.restore();
  if (n.modo === "pe" && !n.anda) drawText(ctx, "?", X + 6 + lado * 10, Y - 14, "#ffffff");
  if (preso) drawText(ctx, "ENTALEI!", X - 16, Y - 21, "#ffffff");
}

/** a cratera de 5x5 no chão */
export function crateraDoKaboom(cena, ctx, cx, cy) {
  const k = cena.kaboom;
  if (!k || k.t < T.tum) return;
  const m = meio(k), t = k.t, POUCO = 9 / RAIO,
    // fecha até sobrar um buraquinho de 1x1; o resto, só depois de o prefeito sair
    fecha = t < T.bate ? 1 : t < T.quase ? 1 - (1 - POUCO) * (t - T.bate) / (T.quase - T.bate) : t < T.saiu + 0.4 ? POUCO : Math.max(0, POUCO * (1 - (t - T.saiu - 0.4) / (T.pronto - T.saiu - 0.5))), r = t < T.boom ? 0 : RAIO * Math.min(1, (t - T.boom) / 0.25) * fecha;
  const racha = t < T.boom ? Math.min(1, (t - T.tum) / 1.5) * 0.9 : 1.1 * fecha;
  if (racha > 0.02) pintarCratera(ctx, m.x - cx, m.y - cy, r, racha);
}
/** por cima de tudo: as letras, o clarão, ele voando e o véio indo embora; e o véio no telhado */
export function desenharKaboom(cena, ctx, cx, cy, { drawText, W, H }) {
  const k = cena.kaboom, agora = performance.now(), R = K().telhado;
  if (veioNoTelhado(cena)) {
    const img = SpriteStore.overworld.velho?.down?.[Math.floor(agora / 180) % 4 === 1 ? 1 : 0], X = Math.round(R.x * 16 - cx), Y = Math.round(R.y * 16 - cy);
    if (img) ctx.drawImage(img, X, Y + 16 - img.height);
    if (agora % 4000 < 1800) drawText(ctx, "SOCORRO!", X - 16, Y - 18, "#ffffff");
  }
  if (!k) return;
  const t = k.t, m = meio(k);
  const letras = (txt, esc, y, cor, treme) => {
    ctx.save(); ctx.translate(W / 2 + (treme ? Math.sin(agora / 17) * treme : 0), y + (treme ? Math.cos(agora / 13) * treme : 0)); ctx.scale(esc, esc);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) drawText(ctx, txt, -txt.length * 3 + dx, -4 + dy, "#1a1010"); drawText(ctx, txt, -txt.length * 3, -4, cor); ctx.restore();
  };
  const boneco = (img, x, y, giro, esc) => { if (!img) return; ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(esc, esc); ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore(); };
  if (t > 0.5 && t < T.tum) {                          // o suspiro: só uma fumacinha saindo da boca
    const { px, py } = cena.playerPixel(), dir = cena.st.player.dir, lado = dir === "left" ? -1 : dir === "right" ? 1 : 0;
    for (let i = 0; i < 5; i++) {
      const q = (t - 0.5 - i * 0.13) / 1.2;
      if (q < 0 || q > 1) continue;
      const r = 1 + q * 3, x = px + 8 + lado * (6 + q * 13) + Math.sin(q * 5 + i) * 1.5 - cx, y = py + 7 - q * 9 - cy;
      ctx.fillStyle = `rgba(240,244,248,${0.75 * (1 - q)})`;
      ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r, 0, 7); ctx.fill();
    }
  }
  if (t > T.tum && t < T.tum + 1.6) letras("TUUUUUUUM!", 2, 34, "#ffe08a", 2);
  if (t < T.boom) return;
  const b = t - T.boom;
  // os pedaços de chão voando
  if (b < 1.8) for (let i = 0; i < 40; i++) { const a = i * 2.4, v = 40 + (i * 37) % 90; ctx.fillStyle = ["#7a5433", "#8d9490", "#d8641c", "#4a3428"][i % 4]; ctx.fillRect(Math.round(m.x + Math.cos(a) * v * b - cx), Math.round(m.y - cy - (110 + (i * 53) % 90) * b + 150 * b * b), 2 + i % 3, 2 + i % 3); }
  if (t < T.cai && k.pouso) {                          // ELE voando: sobe pra fora da tela e desce do lado do véio
    const q = (t - T.boom) / (T.cai - T.boom), x = m.x + (k.pouso.x * 16 + 8 - m.x) * q, y = m.y + (k.pouso.y * 16 + 4 - m.y) * q - Math.sin(q * Math.PI) * 125;
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(x - cx, m.y + (k.pouso.y * 16 + 14 - m.y) * q - cy, 9, 3, 0, 0, 7); ctx.fill();
    boneco(SpriteStore.overworld.gordo?.down?.[0], x - cx, y - cy, q * 25, 1 + Math.sin(q * Math.PI) * 0.7);
  } else if (k.pouso && t >= T.cai) {
    const X = k.pouso.x * 16 - cx, Y = k.pouso.y * 16 - cy, img = SpriteStore.overworld.gordo?.down?.[0], s = t - T.cai, amassa = s < 0.35 ? 1 - Math.sin(s / 0.35 * Math.PI) * 0.4 : 1;
    if (s < 0.6) { ctx.fillStyle = `rgba(230,215,185,${1 - s / 0.6})`; for (let i = 0; i < 8; i++) ctx.fillRect(Math.round(X + 7 + Math.cos(i * 0.8) * s * 40), Math.round(Y + 13 + Math.sin(i * 0.8) * s * 14), 4, 3); }
    if (img) ctx.drawImage(img, X, Y + 16 - img.height * amassa, img.width, img.height * amassa);
  }
  if (k.veio && t >= T.cai && t < T.some + 0.5) {       // o VÉIO láááááááá
    const q = Math.min(1, (t - T.cai) / (T.some - T.cai)), x = k.veio.x * 16 + 8 - cx, y = k.veio.y * 16 + 4 - cy, fx = x + (W * 0.12 - x) * q, fy = y + (14 - y) * suave(q ** 0.6);
    if (t < T.some) { boneco(SpriteStore.overworld.velho?.down?.[0], fx, fy, q * 30, 1.1 * (1 - q * 0.92)); drawText(ctx, "AAAAAAAAAAAAAAAH!".slice(0, 4 + Math.floor(q * 14)), Math.round(Math.max(4, fx + 10)), Math.round(fy + 6), "#ffffff"); }
    else { const s = Math.round(Math.sin((t - T.some) / 0.5 * Math.PI) * 7); ctx.fillStyle = "#ffffff"; ctx.fillRect(fx - s, fy, s * 2 + 1, 1); ctx.fillRect(fx, fy - s, 1, s * 2 + 1); }
  }
  if (b < 1.5) letras("KABOOM!", 4, 42, b % 0.2 < 0.1 ? "#ffd23a" : "#ff6a2a", 3);
  if (b < 0.5) { ctx.fillStyle = `rgba(255,255,255,${1 - b / 0.5})`; ctx.fillRect(0, 0, W, H); }
}
