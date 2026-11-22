// AS FARLANDS (inventadas pelo CAIO, 22/nov/2026).
//
// Em volta de TODO mapa tem o preto, onde o jogo parou de desenhar. Com a
// técnica secreta ATRAVESSANDO (segurar CORRER e esbarrar 5 vezes na mesma
// parede da beirada — `tentarAtravessar` em src/scenes/overworld.js) dá pra
// entrar nele. E o preto não é vazio: são as FARLANDS, terras bugadas feitas de
// pedaços do próprio mapa, que vão até FAR_MAX quadradinhos. Quanto mais
// longe, mais bizarro (as regras são as do CAIO):
//
//   BEIRA                  quadradinhos com os pixels embaralhados
//   PASTOS PESADOS         tudo virou de FERRO; seus ossos também, e você fica
//                          mais rápido
//   TERRA SEM LUZ          escuríssimo; a luz da sua lanterna é drenada na hora
//                          que você entra, e fica bem menor
//   TERRAS DE 9999 GRAUS   deserto quente: você pega fogo e derrete
//   SUBMUNDO GLITCH        você incha um pouco e os pixels de tudo mudam de lugar
//   (o INCHAÇO 10.000x ao sair do deserto foi feito e tirado a pedido)
//   O FIM                  uma parede de chuvisco que não acaba
//
// Tudo é calculado na hora, só pros quadradinhos da tela: o mesmo lugar sai
// sempre igual (a sorte é uma conta com o nome do mapa e a posição).
// Os EFEITOS no jogador (ferro, fogo, inchar, escuro) ficam no overworld
// (`atualizarFarlands`, `efeitoNoJogador`, `drawPlayer`, `drawEscuro`).

import { DB } from "../data/index.js";
import { mapArt } from "../core/sprites.js";

export const FAR_MAX = 4096;
const TILE = 16;

export const ZONAS = [
  { id: "beira", ate: 256, nome: "BEIRA" },
  { id: "ferro", ate: 1024, nome: "PASTOS PESADOS" },
  { id: "escuro", ate: 2048, nome: "TERRA SEM LUZ" },
  { id: "quente", ate: 3072, nome: "TERRAS DE 9999 GRAUS" },
  { id: "submundo", ate: FAR_MAX - 1, nome: "SUBMUNDO GLITCH" },
  { id: "fim", ate: Infinity, nome: "O FIM" },
];

/** quantos quadradinhos fora do mapa (0 = dentro) */
export function distancia(geo, x, y) {
  return Math.max(0, -x, -y, x - (geo.w - 1), y - (geo.h - 1));
}

/** a zona de quem está em (x, y) — null dentro do mapa */
export function zonaEm(geo, x, y) {
  const d = distancia(geo, x, y);
  return d > 0 ? ZONAS.find((z) => d <= z.ate) : null;
}

/** a conta da sorte: um número de 0 a 1 que só depende do que entra */
function sorte(a, b, c) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2654435761)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const semente = (id) => { let s = 7; for (const ch of String(id)) s = Math.imul(s, 31) + ch.charCodeAt(0) | 0; return s; };

/** os mapas de fora de onde o SUBMUNDO puxa pedaços */
let _fora = null;
function mapasDeFora() {
  if (_fora) return _fora;
  _fora = Object.entries(DB.KANTO || {})
    .filter(([id, g]) => g && g.w * g.h >= 300 && !g.content?.interior && !DB.MAPS?.[id]?.interior
      && /^(route|.*_city$|pallet$|viridian$|cinnabar|lavender|fuchsia)/.test(id))
    .map(([id]) => id);
  return _fora;
}

/** dobra uma posição pra dentro do mapa, como um espelho que vai e volta */
function dobra(v, n) {
  const p = 2 * n;
  const m = ((v % p) + p) % p;
  return m < n ? m : p - 1 - m;
}

/** O QUE TEM em (x, y), fora do mapa `id`: null (preto) ou
 *  { zona, de, sx, sy, solido, ... }
 *  (a PRESSÃO — e as rachaduras, o pulo baixo e o companheiro achatado que
 *  vinham dela — foi feita e tirada a pedido do CAIO) */
export function farTile(id, geo, x, y) {
  const z = zonaEm(geo, x, y);
  if (!z) return null;
  // perto de um prédio que mora no preto (o GINÁSIO DO VOID): fica o preto
  for (const v of geo.vazio || []) if (Math.abs(x - v.x) <= 6 && Math.abs(y - v.y) <= 6) return null;
  const d = distancia(geo, x, y);
  const s = semente(id);
  const r = sorte(x, y, s);
  // as RUAS: de 8 em 8 sempre dá pra passar (ninguém fica preso nas farlands)
  const rua = ((x % 8) + 8) % 8 === 0 || ((y % 8) + 8) % 8 === 0;
  const parede = (g, sx, sy) => !rua && g.tags[sy * g.w + sx] === "1";
  const sx = dobra(x, geo.w), sy = dobra(y, geo.h);

  switch (z.id) {
    case "beira": {
      // começa quase tudo preto e vai enchendo de cacos até o fim da beira
      if (r > 0.08 + (d / z.ate) * 0.8) return null;
      return { zona: z.id, de: id, sx, sy, solido: false, embaralha: true };
    }
    case "ferro":
    case "escuro":
      return { zona: z.id, de: id, sx, sy, solido: parede(geo, sx, sy) };
    case "quente":
      // o deserto é mais aberto: só uma parede em cada três das do mapa
      return { zona: z.id, de: id, sx, sy, solido: parede(geo, sx, sy) && r < 0.33 };
    case "submundo": {
      const outros = mapasDeFora();
      const bx = Math.floor(x / 5), by = Math.floor(y / 5);
      const de = outros[Math.floor(sorte(bx, by, s) * outros.length)] || id;
      const g = DB.KANTO[de] || geo;
      const ax = dobra(x * 2 + bx, g.w), ay = dobra(y, g.h);
      return { zona: z.id, de, sx: ax, sy: ay, solido: parede(g, ax, ay) && r < 0.5, virado: r < 0.25 };
    }
    default:
      return { zona: "fim", solido: true };
  }
}

// ---------------------------------------------------------------- desenho
// as cores de cada terra: o desenho do mapa passa pelo filtro UMA vez e fica
// guardado (filtrar quadradinho por quadradinho, toda tela, pesaria)
const FILTROS = {
  ferro: "grayscale(1) contrast(1.5) brightness(1.15) sepia(0.15) hue-rotate(170deg)",
  escuro: "brightness(0.55) saturate(0.6)",
  quente: "sepia(1) saturate(4) hue-rotate(-18deg) brightness(1.15) contrast(1.1)",
  submundo: "invert(1) hue-rotate(90deg) saturate(1.8)",
};
const tingidos = new Map();
function arteDa(id, zona) {
  const art = mapArt(id);
  const filtro = FILTROS[zona];
  if (!art || !filtro || typeof document === "undefined") return art;
  const k = `${id}|${zona}`;
  const c = tingidos.get(k);
  if (c && c.de === art) return c.cv;
  const cv = document.createElement("canvas");
  cv.width = art.width; cv.height = art.height;
  const g = cv.getContext("2d");
  g.filter = filtro;
  g.drawImage(art, 0, 0);
  tingidos.set(k, { de: art, cv });
  return cv;
}

/** Desenha as farlands visíveis na tela. `cx, cy` como no chão. */
export function desenharFarlands(ctx, id, geo, cx, cy, W, H) {
  const x0 = Math.floor(cx / TILE) - 1, y0 = Math.floor(cy / TILE) - 1;
  const x1 = Math.ceil((cx + W) / TILE) + 1, y1 = Math.ceil((cy + H) / TILE) + 1;
  const t = performance.now();
  const s = semente(id);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const ft = farTile(id, geo, x, y);
      if (!ft) continue;
      const X = x * TILE - cx, Y = y * TILE - cy;
      if (ft.zona === "fim") {                     // O FIM: chuvisco que não para
        for (let k = 0; k < 16; k++) {
          const v = (sorte(x * 16 + k, y, (t / 60) | 0) * 255) | 0;
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(X, Y + k, TILE, 1);
        }
        continue;
      }
      const a = arteDa(ft.de, ft.zona);
      if (!a) continue;
      const ox = ft.sx * TILE, oy = ft.sy * TILE;
      if (ft.embaralha) {
        // BEIRA: o quadradinho em 16 pedacinhos de 4x4, cada um no lugar de outro
        for (let k = 0; k < 16; k++) {
          const de = Math.floor(sorte(x * 16 + k, y, s) * 16);
          ctx.drawImage(a, ox + (de & 3) * 4, oy + (de >> 2) * 4, 4, 4, X + (k & 3) * 4, Y + (k >> 2) * 4, 4, 4);
        }
      } else if (ft.virado) {
        ctx.save(); ctx.translate(X + TILE, Y); ctx.scale(-1, 1);
        ctx.drawImage(a, ox, oy, TILE, TILE, 0, 0, TILE, TILE);
        ctx.restore();
      } else {
        ctx.drawImage(a, ox, oy, TILE, TILE, X, Y, TILE, TILE);
      }
      // o FERRO brilha: uma faixa clara que passa devagar
      if (ft.zona === "ferro" && ((x + y + Math.floor(t / 120)) % 40) === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(X, Y, TILE, TILE);
      }
    }
  }
}

/** a plaquinha do canto: em qual terra você está e a quantos quadradinhos */
export function textoFarlands(geo, x, y) {
  const z = zonaEm(geo, x, y);
  if (!z) return null;
  return `FARLANDS: ${z.nome} — ${Math.min(distancia(geo, x, y), FAR_MAX)}/${FAR_MAX}`;
}

/** EMBARALHA A TELA (o SUBMUNDO): pedaços quadrados trocam de lugar */
export function embaralharTela(ctx, W, H, n = 45) {
  const cv = ctx.canvas;
  const sx = cv.width / W, sy = cv.height / H;     // a tela pode estar ampliada
  const t = Math.floor(performance.now() / 90);
  for (let i = 0; i < n; i++) {
    const L = 6 + Math.floor(sorte(i, t, 3) * 10);
    const ax = Math.floor(sorte(i, t, 5) * (W - L)), ay = Math.floor(sorte(t, i, 7) * (H - L));
    const bx = Math.max(0, Math.min(W - L, ax + Math.floor((sorte(i, t, 11) - 0.5) * 40)));
    const by = Math.max(0, Math.min(H - L, ay + Math.floor((sorte(t, i, 13) - 0.5) * 40)));
    ctx.drawImage(cv, bx * sx, by * sy, L * sx, L * sy, ax, ay, L, L);
  }
}

/** O CALOR (9999 GRAUS): a tela ondula em faixas, como o ar em cima do asfalto */
export function ondularTela(ctx, W, H) {
  const cv = ctx.canvas;
  const sx = cv.width / W, sy = cv.height / H;
  const t = performance.now() / 1000;
  for (let y = 0; y < H; y += 3) {
    const dx = Math.round(Math.sin(y / 7 + t * 5) * 1.6);
    if (dx) ctx.drawImage(cv, 0, y * sy, cv.width, 3 * sy, dx, y, W, 3);
  }
}
