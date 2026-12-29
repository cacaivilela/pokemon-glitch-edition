// O PARQUE DAS POKÉBOLAS funcionando (dados e falas em src/data/parque-bolas.js):
// o chão colorido, a PISCINA DE BOLAS (afunda, faz barulho e às vezes tem bola de
// verdade), o TOBOGÃ (só entra por cima e desce sozinho) e o ACHE O VOLTORB.
import { DB } from "../data/index.js";
import { Audio2 } from "../core/audio.js";

const T = 16;
const CORES = [["#e84038", "#ff9088"], ["#3878e8", "#90b8ff"], ["#f0c020", "#fff098"], ["#40b050", "#a0e8a0"], ["#e870b0", "#ffc0e0"]];
const P = () => DB.PARQUE;
export const noParque = (st) => !!P() && st.player.map === P().mapa && !!st.flags?.rocketDesfeita;
const naPiscina = (x, y) => { const q = P().piscina; return x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h; };
const noTobogan = (x, y) => { const t = P().tobogan; return x === t.x && y >= t.y && y < t.y + t.h; };

/** o tobogã só deixa entrar por cima */
export function paredeDoParque(ov, x, y) {
  if (!noParque(ov.st) || !noTobogan(x, y)) return false;
  const t = P().tobogan, p = ov.st.player;
  return !(y === t.y && p.x === t.x && p.y === t.y - 1);
}

// ---------------------------------------------------------------- desenho
function bola(g, x, y, i) {
  const [c, l] = CORES[((i % CORES.length) + CORES.length) % CORES.length];
  g.fillStyle = "#50405c"; g.fillRect(x + 1, y, 4, 6); g.fillRect(x, y + 1, 6, 4);
  g.fillStyle = c; g.fillRect(x + 1, y + 1, 4, 4);
  g.fillStyle = l; g.fillRect(x + 1, y + 1, 2, 1); g.fillRect(x + 1, y + 2, 1, 1);
}

let pintado = null, pintadoDe = null;
/** o mapa de sempre com o chão verde trocado por ladrilho colorido, a piscina e o tobogã */
function pintar(art) {
  if (pintado && pintadoDe === art) return pintado;
  const c = document.createElement("canvas"); c.width = art.width; c.height = art.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(art, 0, 0);
  let im;
  try { im = g.getImageData(0, 0, c.width, c.height); } catch { return art; }
  const d = im.data, chao = [[255, 226, 150], [255, 206, 214], [186, 226, 255], [204, 240, 190]];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], v = d[i + 1], b = d[i + 2];
    const px = (i / 4) % c.width, py = Math.floor(i / 4 / c.width);
    if (r > 90 && Math.abs(r - v) < 30 && v - b > 35 && r - b > 25) {          // o piso verde-oliva
      const cor = chao[(((px >> 4) + (py >> 4)) % 2) + (((py >> 4) % 2) * 2)], k = Math.min(1, 0.45 + (r + v) / 2 / 330);
      d[i] = cor[0] * k; d[i + 1] = cor[1] * k; d[i + 2] = cor[2] * k;
    } else if (b > r + 25 && v > r + 25) { d[i] = Math.min(255, b + 60); d[i + 1] = r * 0.7; d[i + 2] = r * 0.7; }   // a faixa da parede: vermelha
  }
  g.putImageData(im, 0, 0);
  // a PISCINA: borda branca e vermelha, e bolas até em cima
  const q = P().piscina, X = q.x * T, Y = q.y * T, L = q.w * T, A = q.h * T;
  g.fillStyle = "#50405c"; g.fillRect(X, Y, L, A);
  let n = 0;
  for (let y = Y + 1; y < Y + A - 5; y += 5, n += 3) for (let x = X + 1 + (n % 2) * 2; x < X + L - 5; x += 6) bola(g, x, y, (n += 7) ^ (x >> 2));
  for (let x = X; x < X + L; x += 8) { g.fillStyle = (x / 8) % 2 ? "#e84038" : "#ffffff"; g.fillRect(x, Y, 8, 2); g.fillRect(x, Y + A - 2, 8, 2); }
  for (let y = Y; y < Y + A; y += 8) { g.fillStyle = (y / 8) % 2 ? "#e84038" : "#ffffff"; g.fillRect(X + L - 2, y, 2, 8); }
  // o TOBOGÃ: plataforma, rampa azul com brilho e as beiradas amarelas
  const t = P().tobogan, tx = t.x * T, ty = t.y * T, th = t.h * T;
  g.fillStyle = "rgba(60,40,80,0.35)"; g.fillRect(tx + 14, ty + 4, 6, th);
  g.fillStyle = "#1c4ca8"; g.fillRect(tx - 1, ty - 3, 18, th + 3);
  for (let y = 0; y < th; y++) { g.fillStyle = y % 16 < 3 ? "#a8dcff" : y % 16 < 8 ? "#58a8f8" : "#3c88e8"; g.fillRect(tx + 3, ty + y, 10, 1); }
  for (const x of [tx - 1, tx + 13]) { g.fillStyle = "#a87010"; g.fillRect(x, ty - 5, 4, th + 7); g.fillStyle = "#ffd838"; g.fillRect(x + 1, ty - 4, 2, th + 5); }
  g.fillStyle = "#a83028"; g.fillRect(tx - 3, ty - 8, 22, 5); g.fillStyle = "#f06058"; g.fillRect(tx - 2, ty - 7, 20, 2);
  g.fillStyle = "#e8f8ff"; g.fillRect(tx + 3, ty + th - 3, 10, 2);
  pintado = c; pintadoDe = art;
  return c;
}

export function desenharParqueChao(ov, ctx, art, cx, cy) {
  if (!art || !noParque(ov.st)) return;
  ctx.drawImage(pintar(art), -cx, -cy);
}

/** as bolas que tapam as pernas de quem está dentro da piscina (`x`,`y` em px do mapa) */
function bolasNaFrente(ctx, x, y, cx, cy) {
  for (let i = 0; i < 3; i++) bola(ctx, Math.round(x) - cx + i * 5, Math.round(y) - cy + 7 + (i % 2), Math.floor(x / 6) + i * 2);
  for (let i = 0; i < 3; i++) bola(ctx, Math.round(x) - cx + i * 5 + 1, Math.round(y) - cy + 11 - (i % 2), Math.floor(y / 5) + i * 3 + 1);
}
export function desenharParqueCima(ov, ctx, cx, cy) {
  if (!noParque(ov.st)) return;
  for (const g of P().gente) if (naPiscina(g.x, g.y)) bolasNaFrente(ctx, g.x * T, g.y * T, cx, cy);
  const p = ov.st.player;
  if (naPiscina(p.x, p.y)) { const { px, py } = ov.playerPixel(); bolasNaFrente(ctx, px, py, cx, cy); }
  const agora = performance.now();
  ov.parqueBolas = (ov.parqueBolas || []).filter((b) => agora - b.t0 < 450);
  for (const b of ov.parqueBolas) {                                  // as que pulam quando você pisa
    const k = (agora - b.t0) / 450;
    bola(ctx, Math.round(b.x + b.vx * k) - cx, Math.round(b.y - Math.sin(k * Math.PI) * b.alto) - cy, b.i);
  }
}

// -------------------------------------------------------------- brinquedos
function sortear(lista) {
  const boas = lista.filter(([, w]) => w > 0);
  let r = Math.random() * boas.reduce((s, [, w]) => s + w, 0);
  for (const [id, w] of boas) if ((r -= w) < 0) return id;
  return boas[0][0];
}
const rotulo = (item) => String(item).toUpperCase();
const guardar = (ov, item) => { ov.st.items[item] = (ov.st.items[item] || 0) + 1; ov.game.autosave?.(true); };
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** chegou num tile: a piscina ou a boca do tobogã. Diz se tomou conta. */
export function pisarNoParque(ov) {
  const st = ov.st, p = st.player;
  if (!noParque(st)) return false;
  if (noTobogan(p.x, p.y)) {
    ov.descendo = { nota: 0 };
    ov.sub = { x: 0, y: 0 }; ov.vel = null; ov.andandoLivre = false; p.dir = "down";
    return true;
  }
  if (!naPiscina(p.x, p.y)) return false;
  Audio2.tone(300 + Math.random() * 260, 0.05, "triangle", 0.35);
  ov.parqueBolas ||= [];
  for (let i = 0; i < 4; i++) ov.parqueBolas.push({ t0: performance.now(), x: p.x * T + 5, y: p.y * T + 6, vx: (Math.random() - 0.5) * 36, alto: 8 + Math.random() * 12, i });
  const d = (st.parque && st.parque.dia === hoje()) ? st.parque : (st.parque = { dia: hoje(), achou: 0 });
  if (d.achou >= P().bolasPorDia || Math.random() >= P().chance) return false;
  d.achou++;
  const item = sortear(P().achados), X = P().textos;
  guardar(ov, item);
  ov.andandoLivre = false;
  Audio2.heal();
  ov.dlg.say([...X.achou.map((l) => l.replace("{BOLA}", rotulo(item))), ...(d.achou >= P().bolasPorDia ? [X.ultima] : [])]);
  return true;
}

/** descendo o tobogã, quadro a quadro. Diz se ainda está descendo. */
export function atualizarParque(ov, dt) {
  if (!ov.descendo) return false;
  const p = ov.st.player, t = P().tobogan;
  if (!noParque(ov.st)) { ov.descendo = null; return false; }
  ov.sub.y += Math.min(dt, 0.05) * T * 9;
  while (ov.sub.y > T / 2 && ov.descendo) {
    ov.moverCompanheiro(p.x, p.y, 0, 1);
    p.y++; ov.sub.y -= T;
    Audio2.tone(880 - 90 * ov.descendo.nota++, 0.09, "triangle", 0.4);      // uíííí
    if (p.y >= t.y + t.h) { ov.sub.y = 0; ov.descendo = null; Audio2.bump(); ov.chegouNoTile(); }
  }
  ov.snapCamera();
  return true;
}

export function jogarVoltorb(ov) {
  const V = P().voltorb, st = ov.st;
  ov.dlg.say(V.fala, () => ov.dlg.ask(V.pergunta, V.opcoes, (i) => {
    if (i !== 0) return void ov.dlg.say(V.naoTopou);
    if ((st.money || 0) < V.preco) return void ov.dlg.say(V.semDinheiro);
    st.money -= V.preco;
    const onde = Math.floor(Math.random() * 3);
    ov.dlg.ask(V.escolhe, V.bolas, (k) => {
      if (k === onde) {
        ov.game.autosave?.(true);
        ov.tremor = 1;
        Audio2.tone(70, 0.4, "sawtooth", 0.6);
        return void ov.dlg.say(V.perdeu);
      }
      const b = DB.BOLAS_NOVAS.filter((x) => x.fabrica <= 25000);
      const { item, label } = b[Math.floor(Math.random() * b.length)];
      guardar(ov, item);
      Audio2.heal();
      ov.dlg.say(V.ganhou.map((l) => l.replace("{BOLA}", label)));
    });
  }));
}
