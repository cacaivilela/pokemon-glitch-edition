// O MUNDO VAI SE CORROMPENDO CONFORME A HISTÓRIA (o Caio, 23/nov/2026: "faz
// conforme a história do jogo o mundo ir se corrompendo" ... "na verdade a
// corrupção vai vir do CENTRO DE KANTO" ... "e o mapa mostra a corrupção").
//
// A história de Kanto já termina com o mundo QUEBRANDO (8 insígnias → finale do
// professor → `flags.glitchWorld`) e consertando (MISSINGNO capturado →
// `flags.caughtMissingno`). Isto aqui é o CAMINHO até lá: a corrupção nasce em
// SAFFRON, no meio de Kanto, e a cada insígnia o círculo dela fica maior — até
// chegar em Pallet, lá no canto, bem quando o mundo quebra.
//
//   ESTÁGIO = insígnias de Kanto (0..8); 9 = o mundo quebrado; 0 depois do MISSINGNO.
//   - pedaços do mapa corrompidos dentro do círculo (só desenho: o chão continua
//     igual pra andar); na FRENTE do círculo é mais forte, como uma onda
//   - o MAPA do menu (em Kanto) mostra o círculo crescendo
//   - 2+: a tela dá SOLUÇOS de glitch de vez em quando
//   - 5+: as letras das falas trocam por um instante
//
// Onde cada mapa fica no mundo sai das LIGAÇÕES entre os mapas (kanto.json),
// a partir de Saffron. Mapa sem ligação (casa, caverna) não corrompe.
// Desliga com CONFIG.mundoCorrompe = false.
import { DB } from "../data/index.js";
import { TILE } from "../core/assets.js";
import { regiaoDoMapa } from "./regionais.js";

export const CENTRO = "saffron_city";

/** o estágio de agora (o overworld atualiza; a caixa de fala e o mapa leem) */
export const Corrompe = { estagio: 0 };

export function estagioDoMundo(st, mapa) {
  if (DB.CONFIG?.mundoCorrompe === false) return 0;
  const f = st?.flags;
  if (!f || f.caughtMissingno || st.mission) return 0;
  if (mapa && regiaoDoMapa(mapa) !== "kanto") return 0;
  if (f.glitchWorld) return 9;
  const ordem = (DB.STORY?.badges || []).map((b) => b.id);
  return (st.badges || []).filter((b) => ordem.includes(b)).length;
}

// o RAIO da corrupção (em tiles, contando do meio de Saffron) em cada estágio.
// Pra comparar: Celadon/Cerulean/Vermilion ~90, Lavender ~117, Fuchsia ~190,
// Pewter/Viridian ~230, Pallet ~256, Cinnabar ~330.
const RAIO = [0, 30, 62, 96, 128, 165, 200, 238, 275, 420];
// soluços da tela: quantos por segundo, em média
const SOLUCOS = [0, 0, 0.02, 0.03, 0.045, 0.06, 0.08, 0.1, 0.13, 0];
export const raioDaCorrupcao = (k = Corrompe.estagio) => RAIO[k] || 0;

// ---- ONDE CADA MAPA FICA (andando pelas ligações a partir de Saffron)
let LAYOUT = null, LAYOUT_DE = null;
export function layoutKanto() {
  const K = DB.KANTO;
  if (LAYOUT && LAYOUT_DE === K) return LAYOUT;
  const pos = new Map();
  if (K?.[CENTRO]) {
    pos.set(CENTRO, { x: 0, y: 0 });
    const fila = [CENTRO];
    for (let q = 0; q < fila.length; q++) {
      const a = fila[q], A = K[a], { x, y } = pos.get(a);
      for (const c of A.connections || []) {
        const B = c.to && K[c.to];
        if (!B || pos.has(c.to) || DB.MAPS?.[c.to]?.interior) continue;
        const o = c.offset || 0;
        const p = c.dir === "left" ? { x: x - B.w, y: y + o } : c.dir === "right" ? { x: x + A.w, y: y + o }
          : c.dir === "up" ? { x: x + o, y: y - B.h } : { x: x + o, y: y + A.h };
        pos.set(c.to, p);
        fila.push(c.to);
      }
    }
  }
  LAYOUT = pos; LAYOUT_DE = K;
  return pos;
}
/** o meio de Saffron, em tiles do mundo */
const meio = () => { const g = DB.KANTO?.[CENTRO]; return g ? { x: g.w / 2, y: g.h / 2 } : { x: 0, y: 0 }; };

// ---- sorteio que dá sempre o mesmo número pro mesmo lugar (o podre não pula de lugar)
function h(a, b, c = 0) {
  let x = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
/** ruído suave (perto um do outro, parecido); E = o tamanho das manchas */
function mancha(sd, x, y, E = 5) {
  const gx = Math.floor(x / E), gy = Math.floor(y / E), fx = x / E - gx, fy = y / E - gy;
  const s = (t) => t * t * (3 - 2 * t);
  const a = h(gx, gy, sd), b = h(gx + 1, gy, sd), c = h(gx, gy + 1, sd), d = h(gx + 1, gy + 1, sd);
  const u = s(fx), v = s(fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** quanto um ponto do mundo já foi comido: > 0 = está dentro do círculo
 *  (a beirada do círculo é torta, como uma mancha crescendo) */
function fundoEm(gx, gy, R) {
  const m = meio();
  return R - Math.hypot(gx - m.x, gy - m.y) + (mancha(911, gx, gy, 14) - 0.5) * 30;
}
/** a chance de um tile (já dentro do círculo) estar podre */
function chancePodre(fundo, gx, gy) {
  if (fundo < 10) return 0.75;                                   // a FRENTE: a onda chegando
  return 0.12 + 0.35 * Math.max(0, mancha(77, gx, gy, 6) - 0.3);  // atrás dela: manchas soltas
}

const CORES = ["#b455ff", "#00ffcc", "#ff0066", "#14001f", "#f4f4f4", "#ffe14d"];

/** desenha o podre no mapa em que você está (por cima do chão, por baixo dos bonecos) */
export function desenharMundoCorrompido(ctx, st, mapa, art, geo, cx, cy, W, H) {
  const k = Corrompe.estagio;
  if (!k || !art || !geo?.w || DB.MAPS?.[mapa]?.interior) return;
  const onde = layoutKanto().get(mapa);
  if (!onde) return;
  const R = RAIO[k], t = performance.now() / 1000;
  const mw = geo.w, mh = geo.h, m = meio();
  // o mapa inteiro está longe demais do círculo? nem olha tile por tile
  const perto = Math.hypot(Math.max(onde.x - m.x, 0, m.x - onde.x - mw), Math.max(onde.y - m.y, 0, m.y - onde.y - mh));
  if (perto > R + 20) return;
  const x0 = Math.max(0, Math.floor(cx / TILE)), y0 = Math.max(0, Math.floor(cy / TILE));
  const x1 = Math.min(mw - 1, Math.floor((cx + W) / TILE)), y1 = Math.min(mh - 1, Math.floor((cy + H) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const gx = onde.x + tx, gy = onde.y + ty;
      const fundo = fundoEm(gx, gy, R);
      if (fundo <= 0 || h(gx, gy, 5) >= chancePodre(fundo, gx, gy)) continue;
      const qual = h(gx, gy, 6);
      // cada pedaço pisca no seu tempo: às vezes volta ao normal por um instante
      const fase = Math.floor(t * (0.4 + qual) + qual * 10);
      if (h(fase, gx * 7 + gy, 8) < 0.12) continue;
      const X = tx * TILE - cx, Y = ty * TILE - cy;
      // no estágio final, bem no meio, o mundo já foi APAGADO às vezes
      const jeito = k >= 8 && fundo > 120 && qual < 0.25 ? 3 : qual < 0.45 ? 0 : qual < 0.75 ? 1 : 2;
      if (jeito === 0) {
        // TILE TROCADO: um pedaço de outro canto do mapa, meio tile torto, com uma linha de cor errada
        const sx = Math.floor(h(fase, gx, 3) * mw), sy = Math.floor(h(fase, gy, 4) * mh);
        const ox = Math.floor(h(fase, gx + 3, 5) * 2) * 8, oy = Math.floor(h(fase, gy + 3, 6) * 2) * 8;
        ctx.drawImage(art, sx * TILE + ox, sy * TILE + oy, TILE, TILE, X, Y, TILE, TILE);
        ctx.globalAlpha = 0.7; ctx.fillStyle = CORES[Math.floor(qual * 60) % 3];
        ctx.fillRect(X, Y + Math.floor(h(fase, gx, gy) * TILE), TILE, 1); ctx.globalAlpha = 1;
      } else if (jeito === 1) {
        // FAIXAS TORTAS: o próprio tile fatiado e empurrado pro lado
        for (let f = 0; f < 4; f++) {
          const dx = Math.round((h(fase, f, gx + gy * 99) - 0.5) * 10);
          ctx.drawImage(art, tx * TILE, ty * TILE + f * 4, TILE, 4, X + dx, Y + f * 4, TILE, 4);
        }
        ctx.globalAlpha = 0.3; ctx.fillStyle = CORES[0]; ctx.fillRect(X, Y, TILE, TILE); ctx.globalAlpha = 1;
      } else if (jeito === 2) {
        // PIXELS: quadradinhos de cor errada (mexem rápido)
        const q = Math.floor(t * 7 + qual * 50);
        for (let py = 0; py < 4; py++) for (let px = 0; px < 4; px++) {
          const c = h(q, px + py * 4, gx * 31 + gy);
          if (c < 0.4) continue;
          ctx.fillStyle = CORES[Math.floor(c * 97) % CORES.length];
          ctx.fillRect(X + px * 4, Y + py * 4, 4, 4);
        }
      } else {
        // O NADA: o mundo apagado aqui (preto, com um chiado roxo)
        ctx.fillStyle = "#07000d"; ctx.fillRect(X, Y, TILE, TILE);
        if (h(Math.floor(t * 5), gx, gy) < 0.3) { ctx.fillStyle = CORES[0]; ctx.fillRect(X + Math.floor(qual * 12), Y + Math.floor(h(gx, gy, 3) * 15), 4, 1); }
      }
    }
  }
}

// ---- O MAPA DE KANTO (a imagem do mapa da região, 240x160) com a corrupção por cima.
// A imagem não é do mesmo tamanho do mundo: o ponto do mundo vira pixel do mapa
// por uma conta medida nas cidades (erra uns poucos pixels).
const NO_MAPA = { ax: 0.3467, bx: 136.96, ay: 0.2687, by: 77.82 };
export const mundoPraMapa = (gx, gy) => ({ x: NO_MAPA.ax * gx + NO_MAPA.bx, y: NO_MAPA.ay * gy + NO_MAPA.by });
const mapaPraMundo = (x, y) => ({ gx: (x - NO_MAPA.bx) / NO_MAPA.ax, gy: (y - NO_MAPA.by) / NO_MAPA.ay });
/** onde um mapa (o meio dele) fica no desenho do mapa de Kanto, ou null */
export function mapaNoDesenho(mapa) {
  const p = layoutKanto().get(mapa), g = DB.KANTO?.[mapa];
  return p && g ? mundoPraMapa(p.x + g.w / 2, p.y + g.h / 2) : null;
}
/** pinta a corrupção no desenho do mapa (em pixels de 2x2, piscando) */
export function desenharCorrupcaoNoMapa(ctx, ox, oy, k = Corrompe.estagio) {
  if (!k) return;
  const R = RAIO[k], t = performance.now() / 1000, q = Math.floor(t * 6);
  for (let y = 0; y < 160; y += 2) {
    for (let x = 0; x < 240; x += 2) {
      const { gx, gy } = mapaPraMundo(x + 1, y + 1);
      const fundo = fundoEm(gx, gy, R);
      if (fundo <= 0) continue;
      const frente = fundo < 10;
      const c = h(q, x * 3 + y * 977, 12);
      if (!frente && c > 0.55) continue;
      ctx.globalAlpha = frente ? 0.85 : 0.35 + 0.2 * mancha(77, gx, gy, 6);
      ctx.fillStyle = frente ? CORES[Math.floor(c * 30) % 3] : c < 0.3 ? "#14001f" : CORES[0];
      ctx.fillRect(ox + x, oy + y, 2, 2);
    }
  }
  ctx.globalAlpha = 1;
  // o MARCO ZERO pulsando em Saffron
  const s = mapaNoDesenho(CENTRO);
  if (s) {
    const r = 3 + Math.abs(Math.sin(t * 3)) * 3;
    ctx.strokeStyle = "#ff0066"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(ox + s.x, oy + s.y, r, 0, Math.PI * 2); ctx.stroke();
  }
}
/** quanto de Kanto (em %) já está dentro do círculo */
export function porcentoCorrompido(k = Corrompe.estagio) {
  return Math.min(100, Math.round((RAIO[k] / 300) * 100));
}

/** um soluço da tela agora? devolve a força (0 = não) */
export function soluco(dt) {
  const k = Corrompe.estagio;
  if (!k || Math.random() >= dt * SOLUCOS[k]) return 0;
  return 0.15 + 0.05 * k;
}

const TROCA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?!";
/** a fala com umas letras trocadas por um instante (só o desenho; a fala é a mesma) */
export function corromperTexto(linha, n) {
  const k = Corrompe.estagio;
  if (k < 5 || k > 8 || !linha) return linha;
  const p = (k - 4) * 0.012, q = Math.floor(performance.now() / 180);
  let out = "";
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    out += c !== " " && h(q, i, n * 131) < p ? TROCA[Math.floor(h(q, i, n + 7) * TROCA.length)] : c;
  }
  return out;
}
