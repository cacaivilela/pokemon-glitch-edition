// A ILHA QUE É UM TORTERRA DE MIL ANOS (src/data/ilha-torterra.js tem a
// história, as falas e as medidas). Aqui: o chão (o casco vira terra firme no
// meio do mar), o desenho (as raízes na água e o TORTERRA 3D com as pernas
// afundadas) e a luta.
// (O KYOGRE, o GROUDON e o RAYQUAZA estiveram aqui e foram tirados a pedido do CAIO.)
//
// st.flags:
//   ilhaTPisou          — já pisou no casco (a fala do chão morno)
//   ilhaTAcordou        — já viu ele abrir o olho (a revelação)
//   ilhaTPego           — pegou o TORTERRA: a ilha sumiu, só sobram as raízes
//   ilhaTVencido        — venceu ele: a RAIZ brilhante saiu do casco
//   ilhaTMontaria       — puxou a raiz: ele virou MONTARIA (a ilha saiu do mar)
// st.torterraMontado    — você está em cima dele agora (gigante, anda na terra e no mar)
import { DB } from "../data/index.js";
import { ILHA_TORTERRA as I } from "../data/ilha-torterra.js";
import { pedirModelo, desenharModelo, modeloPronto } from "../core/modelo3d.js";
import { Audio2 } from "../core/audio.js";
import { createMon } from "./mon.js";

const TILE = 16;
const ANG_TORTERRA = Math.PI / 2;    // de lado: a cara pra direita, o rabo pra esquerda (o casco e a árvore em cima)
const aqui = (ow) => ow.st.player.map === I.mapa;
export const ilhaExiste = (st) => !st.flags?.ilhaTPego && !st.flags?.ilhaTMontaria;
const raizAqui = (st) => ilhaExiste(st) && !!st.flags?.ilhaTVencido;

/** o que o casco tem no tile (x, y): "." anda, "#" não, null = não é casco */
function casco(x, y) {
  const r = y - I.casco0.y, c = x - I.casco0.x;
  const linha = I.casco[r];
  if (!linha || c < 0 || c >= linha.length) return null;
  const ch = linha[c];
  return ch === "." || ch === "#" ? ch : null;
}
export const noCasco = (x, y) => casco(x, y) === ".";

/** o tag do tile, se a ilha muda ele (null = não muda). Chamado por `tagAt`. */
export function tagDaIlha(ow, x, y) {
  if (!aqui(ow) || !ilhaExiste(ow.st)) return null;
  const ch = casco(x, y);
  if (ch === ".") return DB.TAG.FREE;
  if (ch === "#") return DB.TAG.BLOCK;
  return null;
}

/** os NPCs invisíveis: a CARA do TORTERRA (na água, na frente da ilha) e,
 *  depois de vencer, a RAIZ no casco (o desenho dela é de `atoresDaIlha`) */
export function npcsDaIlha(ow) {
  if (!aqui(ow) || !ilhaExiste(ow.st)) return [];
  const out = I.cara.map((c, i) => ({
    id: `ilhaT_cara${i}`, x: I.meio.x + c.dx, y: I.meio.y + c.dy, invisivel: true,
    aoFalar: (o) => falarComTorterra(o),
  }));
  if (raizAqui(ow.st)) out.push({ id: "ilhaT_raiz", x: I.raiz.x, y: I.raiz.y, invisivel: true, aoFalar: (o) => puxarRaiz(o) });
  return out;
}

// ------------------------------------------------------------ as lutas
function falarComTorterra(ow) {
  const st = ow.st;
  if (raizAqui(st)) return void ow.dlg.say("O TORTERRA ESTÁ ESPERANDO VOCÊ PUXAR A RAIZ BRILHANTE DO CASCO.");
  ow.ilhaT.acordado = 3.5;               // abre o olho e levanta a cabeça
  ow.tremor = Math.max(ow.tremor || 0, 0.8);
  Audio2.tone(48, 1.2, "sawtooth", 0.9); Audio2.noise(0.8, 0.6);
  const perguntar = () => ow.dlg.ask(I.pergunta, ["LUTAR", "DEIXAR DORMIR"], (i) => {
    if (i !== 0) return void ow.dlg.say(I.dorme);
    const foe = createMon("torterra", I.nivel);
    foe.nickname = "TORTERRA";
    ow.ilhaT.depois = true;              // na volta da luta: o que aconteceu (`atualizarIlha`)
    ow.lutaDaIlha({ foe, boss: false, flagCaptura: "ilhaTPego", flagVitoria: "ilhaTVencido" });
  });
  if (!st.flags.ilhaTAcordou) {
    st.flags.ilhaTAcordou = true;
    return void ow.dlg.say(I.acorda, perguntar);
  }
  perguntar();
}

// ------------------------------------------------------------ todo quadro
export function atualizarIlha(ow, dt) {
  const st = ow.st;
  atualizarMontaria(ow);
  if (!aqui(ow)) { ow.ilhaT = null; return; }
  const T = (ow.ilhaT ||= { t: 0, acordado: 0, avisou: false });
  T.t += dt;
  if (T.acordado > 0) T.acordado -= dt;
  pedirModelo("torterra", "assets/modelos/torterra.glb", null, { draco: true });
  if (ow.menu || ow.dlg.active || ow.dlg.choice || ow.fx) return;

  // voltou da luta com o TORTERRA
  if (T.depois) {
    T.depois = false;
    if (st.flags.ilhaTPego) {
      ow.tremor = 1.2;
      Audio2.noise(1.2, 0.9);
      ow.dlg.say(I.pegou, () => ow.ajeitarNaAgua());
      ow.ajeitarNaAgua();
    } else if (st.flags.ilhaTVencido) {
      ow.tremor = 0.6;
      Audio2.tone(392, 0.1); Audio2.tone(523, 0.1); Audio2.tone(784, 0.2);
      ow.dlg.say(I.venceu);
    } else ow.dlg.say(I.fugiu);
    return;
  }
  if (!ilhaExiste(st)) return;
  if (!T.avisou) { T.avisou = true; ow.avisar(st.flags.ilhaTAcordou ? "O TORTERRA DE MIL ANOS ESTÁ DORMINDO NO MAR." : I.aviso); }

  // pisou no casco pela primeira vez: o chão é morno e respira
  const p = st.player;
  if (!st.flags.ilhaTPisou && noCasco(p.x, p.y)) {
    st.flags.ilhaTPisou = true;
    ow.tremor = Math.max(ow.tremor || 0, 0.3);
    ow.dlg.say(I.pisou);
  }
}

// ------------------------------------------------------------ o desenho
// As RAÍZES: sempre as mesmas (sorteadas de uma semente fixa), saindo da beira
// do casco pro mar, tortas, com musgo. Ficam mesmo depois que ele foi pego.
let raizes = null;
function fazerRaizes() {
  let s = 1000;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + rnd() * 0.25;
    // nasce na beira do casco
    let x = Math.cos(a) * 5.6 * TILE, y = Math.sin(a) * 3.3 * TILE + 6;
    const pts = [[x, y]];
    const comp = 2 + rnd() * 3.5, passos = Math.round(comp * 3);
    let dir = a;
    for (let k = 0; k < passos; k++) {
      dir += (rnd() - 0.5) * 0.7;
      x += Math.cos(dir) * TILE / 3; y += Math.sin(dir) * TILE / 3 * 0.75;
      pts.push([x, y]);
    }
    out.push({ pts, grossa: rnd() < 0.4 });
  }
  return out;
}

/** desenha uma reta de pixels (sem suavizar) */
function linhaPx(ctx, x0, y0, x1, y1, cor, larg) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  ctx.fillStyle = cor;
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
    ctx.fillRect(x, y, larg, larg);
  }
}

function desenharRaizes(ctx, ox, oy, t) {
  raizes ||= fazerRaizes();
  for (const r of raizes) {
    const L = r.grossa ? 3 : 2;
    const pts = r.pts.map(([x, y]) => [Math.round(ox + x), Math.round(oy + y)]);
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const l = Math.max(1, L - Math.floor(i / 6));   // afina na ponta
      linhaPx(ctx, a[0], a[1] + 1, b[0], b[1] + 1, "#2e2014", l);   // a sombra embaixo
      linhaPx(ctx, a[0], a[1], b[0], b[1], "#6b4a2a", l);
      if (l > 1) linhaPx(ctx, a[0], a[1], b[0], b[1], "#8f6a3f", 1);  // o brilho em cima
      if (i % 4 === 2) { ctx.fillStyle = "#4f7a3a"; ctx.fillRect(b[0], b[1] - 1, 2, 1); }   // musgo
    }
    // a água batendo na raiz
    const [ex, ey] = pts[pts.length - 1];
    const o = Math.floor((t * 3 + ex) % 6);
    ctx.fillStyle = "rgba(230,250,255,0.7)";
    ctx.fillRect(ex - 2 + (o >> 1), ey + 2, 3, 1);
  }
}

// a LINHA DA ÁGUA na foto: fica parada (é o mar), o bicho é que sobe e desce;
// acordado ela desce (ele levanta e a cara sai da água)
const linhaDaAgua = (acordado) => Math.round(caixa.y1 + caixa.b0 - (caixa.y1 - caixa.y0) * (acordado ? I.afundadoAcordado : I.afundado));

// a foto do TORTERRA numa tela à parte, pra afundar a parte de baixo na água
let tela = null, caixa = null;
function telaDoTorterra(boia, acordado) {
  const L = Math.ceil(I.comprimento * 1.5), A = Math.ceil(I.comprimento * 1.3);
  if (!tela) { tela = document.createElement("canvas"); tela.width = L; tela.height = A; }
  const c = tela.getContext("2d");
  c.clearRect(0, 0, L, A);
  if (!desenharModelo(c, "torterra", L / 2, A / 2, { comprimento: I.comprimento, angulo: ANG_TORTERRA, boia, t: 0, inclina: I.inclina })) return null;
  // onde ele ficou na foto (uma vez): a água corta a parte de baixo
  if (!caixa) {
    const d = c.getImageData(0, 0, L, A).data;
    let y0 = A, y1 = 0, x0 = L, x1 = 0;
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
      if (d[(y * L + x) * 4 + 3] > 20) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; }
    }
    if (y1 > y0) caixa = { x0, x1, y0, y1, b0: boia };   // (b0: a boia da foto medida)
  }
  if (caixa) {
    const agua = linhaDaAgua(acordado);
    c.save();
    c.globalCompositeOperation = "source-atop";
    // logo embaixo da linha da água ainda dá pra ver um pouco; mais fundo, some
    for (let y = agua; y < A; y++) {
      const f = Math.min(1, (y - agua) / 10);
      c.fillStyle = `rgba(56,120,184,${0.55 + f * 0.45})`;
      c.fillRect(0, y, L, 1);
    }
    c.restore();
  }
  return { tela, L, A };
}

/** o chão: as raízes e o TORTERRA (o casco é a ilha). No `chao` do render. */
export function desenharIlhaChao(ow, ctx, cx, cy) {
  if (!aqui(ow)) return;
  const T = ow.ilhaT || { t: 0, acordado: 0 };
  const ox = I.meio.x * TILE + TILE / 2 - cx, oy = I.meio.y * TILE + TILE / 2 - cy;
  if (ox < -260 || ox > 500 || oy < -260 || oy > 420) return;
  desenharRaizes(ctx, ox, oy, T.t);
  if (!ilhaExiste(ow.st) || !modeloPronto("torterra")) return;
  // respirando: sobe e desce devagar; acordado, levanta
  const acordado = T.acordado > 0;
  const boia = Math.sin(T.t * 0.9) * 1.2;
  const f = telaDoTorterra(boia, acordado);
  if (!f) return;
  ctx.drawImage(f.tela, Math.round(ox - f.L / 2), Math.round(oy - f.A / 2));
  // a espuma em volta, onde o casco encosta na água
  if (caixa) {
    const yAgua = oy - f.A / 2 + linhaDaAgua(acordado);
    const rx = (caixa.x1 - caixa.x0) / 2 + 2;
    ctx.fillStyle = "rgba(235,250,255,0.75)";
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + T.t * 0.15;
      if (Math.sin(a) < -0.2) continue;        // atrás dele não aparece
      const x = Math.round(ox + Math.cos(a) * rx), y = Math.round(yAgua + Math.sin(a) * 5);
      ctx.fillRect(x, y, 2 + (i % 2), 1);
    }
  }
}

// ------------------------------------------------------------ a RAIZ
// desenhada à mão, pixel por pixel: saindo do casco, torta, com musgo
//   k contorno   b raiz   l brilho da raiz   g musgo
const RAIZ_PX = [
  "....kk.....",
  "...klbk....",
  "...kbbk..kk",
  "..klbk..klk",
  "..kbbk.klbk",
  "..klbkkkbk.",
  "..kbbbbbk..",
  ".klbbk.....",
  ".kbbk......",
  ".klbk......",
  "kgbbk......",
  "klbbbk.....",
  "kbbgbk.....",
  "klbbbbk....",
  "kbbbbbbk...",
  "kkkkkkkk...",
];
const RAIZ_COR = { k: "#2e2014", b: "#6b4a2a", l: "#a07a48", g: "#4f9a3a" };

function desenharRaiz(ctx, X, Y, t) {
  // o BRILHO em volta, pulsando
  const pulso = 0.45 + 0.35 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(190,255,120,${pulso.toFixed(2)})`;
  RAIZ_PX.forEach((linha, y) => [...linha].forEach((ch, x) => {
    if (ch === ".") return;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if ((RAIZ_PX[y + dy]?.[x + dx] || ".") === ".") ctx.fillRect(X + x + dx, Y + y + dy, 1, 1);
    }
  }));
  RAIZ_PX.forEach((linha, y) => [...linha].forEach((ch, x) => {
    if (ch === ".") return;
    ctx.fillStyle = RAIZ_COR[ch];
    ctx.fillRect(X + x, Y + y, 1, 1);
  }));
  // umas faíscas subindo
  ctx.fillStyle = "#eaffc8";
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.8 + i / 3) % 1;
    ctx.fillRect(Math.round(X + 2 + i * 3 + Math.sin(t * 3 + i) * 1.5), Math.round(Y + 8 - f * 14), 1, 1);
  }
}

/** os atores: a RAIZ brilhante no casco, depois de vencer */
export function atoresDaIlha(ow, actors, ctx, cx, cy) {
  if (!aqui(ow) || !raizAqui(ow.st)) return;
  const t = ow.ilhaT?.t || 0;
  actors.push({ x: I.raiz.x, y: I.raiz.y, semSombra: true,
    draw: (c = ctx) => desenharRaiz(c, I.raiz.x * TILE + 3 - cx, I.raiz.y * TILE + TILE - RAIZ_PX.length - cy, t) });
}

function puxarRaiz(ow) {
  const st = ow.st;
  ow.dlg.ask(I.raizOlha, ["PUXAR", "DEIXAR"], (i) => {
    if (i !== 0) return;
    ow.tremor = 1.4;
    Audio2.noise(1.2, 0.9); Audio2.tone(48, 1.4, "sawtooth", 0.9);
    st.flags.ilhaTMontaria = true;
    st.items[I.item] = 1;
    ow.dlg.say(I.puxou, () => subir(ow, true));
  });
}

// ------------------------------------------------------------ a MONTARIA
// Gigante na terra E no mar. Em cima dele a água passa sem SURFAR (`blocked`
// no overworld pergunta `st.torterraMontado`). Casa, caverna e voo: ele não cabe.
const naoCabe = (ow) => !!(ow.map?.interior || ow.st.voando || ow.map?.submerso);

function subir(ow, calado = false) {
  const st = ow.st;
  if (naoCabe(ow)) { Audio2.cancel(); return void ow.dlg.say(I.dentro); }
  st.torterraMontado = true;
  st.surfando = null; st.bicicleta = false;
  ow.giroTorterra = null;
  Audio2.tone(98, 0.3, "sawtooth", 0.6); Audio2.tone(196, 0.2);
  if (!calado) ow.dlg.say(I.subiu);
}

/** o item RAIZ DO TORTERRA, na mochila: sobe e desce */
export function usarRaiz(ow) {
  const st = ow.st, p = st.player;
  ow.menu = null;
  if (!st.torterraMontado) return subir(ow);
  if (ow.tagAt(p.x, p.y) === DB.TAG.WATER) {
    // no mar: só desce se alguém da equipe nada
    const nada = ow.quemSabe("surfar");
    if (!nada) { Audio2.cancel(); return void ow.dlg.say(I.noMar); }
    st.surfando = nada.species;
  }
  st.torterraMontado = false;
  Audio2.tone(196, 0.1); Audio2.tone(131, 0.15);
  ow.dlg.say(I.desceu);
}

/** todo quadro: entrou onde ele não cabe, ele fica lá fora */
function atualizarMontaria(ow) {
  const st = ow.st;
  if (!st.torterraMontado) return;
  pedirModelo("torterra", "assets/modelos/torterra.glb", null, { draco: true });
  if (naoCabe(ow) && !ow.dlg.active && !ow.fx) {
    st.torterraMontado = false;
    ow.dlg.say(I.ficouFora);
  }
}

// pra onde a CARA dele aponta em cada direção (o modelo de lado é π/2 = direita)
const GIRO = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
let telaM = null;
const caixasM = {};      // a caixa dele na foto, por ângulo (de 15 em 15 graus)

/** VOCÊ MONTADO NO TORTERRA GIGANTE: ele vira devagar pra onde você vai, dá
 *  uns passos pesados quando anda e, no mar, fica com as pernas debaixo
 *  d'água. Você em pé nas costas dele. Devolve false se o modelo não chegou. */
export function desenharTorterraMontado(ow, ctx, x, y, heroi) {
  if (!modeloPronto("torterra")) return false;
  const M = I.montaria, st = ow.st, agora = performance.now() / 1000;
  const alvo = GIRO[st.player.dir] ?? 0;
  let g = ow.giroTorterra ?? alvo;
  const d = ((alvo - g + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  g += d * 0.12;
  ow.giroTorterra = g;
  const andando = !!(ow.move || ow.andandoLivre);
  // os PASSOS: um tranco pra cima a cada passo pesado (e o chão treme um pouco)
  const fase = agora * 3.2;
  const passo = andando ? Math.abs(Math.sin(fase)) * 3 : Math.sin(agora * 0.9) * 0.8;
  if (andando && Math.sin(fase) * Math.sin(fase - 0.15) < 0) ow.tremor = Math.max(ow.tremor || 0, 0.12);
  const L = Math.ceil(M.comprimento * 1.5), A = Math.ceil(M.comprimento * 1.3);
  if (!telaM) { telaM = document.createElement("canvas"); telaM.width = L; telaM.height = A; }
  const c = telaM.getContext("2d");
  c.clearRect(0, 0, L, A);
  desenharModelo(c, "torterra", L / 2, A / 2, { comprimento: M.comprimento, angulo: g, inclina: M.inclina, boia: passo });
  // NO MAR: a parte de baixo some na água
  const noMar = ow.tagAt(st.player.x, st.player.y) === DB.TAG.WATER;
  if (noMar) {
    const k = Math.round(((g % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 12)) % 24;
    let cx = caixasM[k];
    if (!cx) {
      const dd = c.getImageData(0, 0, L, A).data;
      let y0 = A, y1 = 0;
      for (let yy = 0; yy < A; yy++) for (let xx = 0; xx < L; xx++) {
        if (dd[(yy * L + xx) * 4 + 3] > 20) { if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
      }
      cx = caixasM[k] = { y0, y1, b0: passo };
    }
    const agua = Math.round(cx.y1 + cx.b0 - (cx.y1 - cx.y0) * M.afundado);
    c.save();
    c.globalCompositeOperation = "source-atop";
    for (let yy = agua; yy < A; yy++) {
      c.fillStyle = `rgba(56,120,184,${0.55 + Math.min(1, (yy - agua) / 10) * 0.45})`;
      c.fillRect(0, yy, L, 1);
    }
    c.restore();
  }
  const ox = Math.round(x) + 8, oy = Math.round(y) + 8;
  ctx.drawImage(telaM, ox - L / 2, oy - A / 2);
  // você em pé nas costas dele, subindo e descendo junto
  ctx.drawImage(heroi, Math.round(x), Math.round(y) + TILE - heroi.height - Math.round(passo));
  ow.visorNaCara?.(ctx, heroi, Math.round(x), Math.round(y) + TILE - heroi.height - Math.round(passo));
  return true;
}
