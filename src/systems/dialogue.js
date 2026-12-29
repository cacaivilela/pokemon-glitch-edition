// Caixa de texto estilo GBA: fila de falas, efeito maquina de escrever e menu de escolha.
import { Input } from "../core/input.js";
import { traduz } from "../core/idioma.js";
import { Audio2 } from "../core/audio.js";
import { panel, drawText, wrapText, cursor, PAL, LINE_H } from "../core/gfx.js";
import { corromperTexto } from "./mundocorrompe.js";
import { Opcoes } from "../core/opcoes.js";
import { Assets } from "../core/assets.js";
import { reduzido } from "../core/reduzir.js";
import { desenharRotomfone } from "../core/rotomfone.js";
import { trainerArt } from "../core/sprites.js";
import { url as arquivo } from "../core/base.js";

// A FOTO MANDADA NA LIGAÇÃO: fala que começa com `[imagem]` mostra, grande, a
// imagem de `fone.imagem` (o caminho do arquivo) — a do PIKACHU SURPRESO que o
// CARVALHO manda quando o MISSINGNO. aparece (src/data/rotomfone.js)
const IMAGEM = /^\[imagem\]\s*/;
const imagens = new Map();
function imagemDe(caminho) {
  if (!imagens.has(caminho)) { const im = new Image(); im.src = arquivo(caminho); imagens.set(caminho, im); }
  const im = imagens.get(caminho);
  return im.complete && im.naturalWidth ? im : null;
}

/** trechos que o jogo substitui em qualquer fala: {NOME} = nome do jogador */
let TEXT_VARS = {};
export function setTextVars(v) { TEXT_VARS = { ...TEXT_VARS, ...v }; }
const fill = (t) => String(t).replace(/\{(\w+)\}/g, (m, k) => TEXT_VARS[k] ?? m);

const BOX = { x: 2, y: 110, w: 236, h: 48 };
const COLS = 37;
const COLS_BALAO = 26;     // o balão é mais estreito: ele fica em cima de alguém

// AS CONFIGURAÇÕES DA FALA (OPÇÕES → FALA; moram em src/core/opcoes.js).
// A velocidade é em letras por segundo; NA HORA mostra a página inteira.
export const FALA_VELOCIDADES = [
  { nome: "LENTA", cps: 20 },
  { nome: "NORMAL", cps: 42 },
  { nome: "RÁPIDA", cps: 90 },
  { nome: "NA HORA", cps: Infinity },
];
const velocidade = () => (FALA_VELOCIDADES[Opcoes.get("falaVel")] || FALA_VELOCIDADES[1]).cps;
const emBalao = () => Opcoes.get("falaEstilo") === "balao";

// O BALÃO DE PENSAMENTO: fala que começa com `[pensa:<espécie>]` abre, junto
// com ela, a nuvenzinha de quem fala com aquele Pokémon dentro — é o ANDRÉ
// (src/data/amigos.js) imaginando o bicho cujo nome ele acabou de errar. A
// marca some do texto. Página que continua a mesma fala (`CONTINUA` na frente)
// mantém a nuvem; fala nova sem marca fecha.
const PENSA = /^\[pensa:([a-z0-9~-]+)\]\s*/;
const CONTINUA = "\u0001";
// O ROTOMFONE NA CONVERSA (src/core/rotomfone.js): fala que começa com `[foto]`
// tira uma foto — clarão na tela e o ROTOMFONE aparece do lado da caixa.
const FOTO = /^\[foto\]\s*/;
// a nuvem: círculos (dx, dy, raio) em volta do meio
const NUVEM = [[0, 0, 22], [-19, 5, 14], [19, 5, 14], [-11, -13, 13], [11, -13, 13], [-9, 15, 12], [9, 15, 12]];
const suaveSai = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   // passa um pouco e volta

export class Dialogue {
  constructor() {
    this.queue = [];
    this.lines = [];
    this.chars = 0;
    this.done = null;
    this.choice = null;
    this.active = false;
    this.blink = 0;
    // QUEM FALA: uma função que diz onde está a cabeça dele na tela ({ x, y })
    // — é daí que o BALÃO sai. A cena põe ao puxar conversa; sem ninguém
    // (placa, aviso, batalha) a fala vai na caixa de baixo mesmo no balão.
    this.falante = null;
    this.parado = 0;           // quanto tempo a página está inteira na tela (o AVANÇO sozinho)
    this.pensa = null;         // { especie, t }: o balão de pensamento aberto agora
    this.foto = null;          // { t }: a foto do ROTOMFONE desta fala
    // A LIGAÇÃO (src/data/rotomfone.js): { retrato, t } — o ROTOMFONE grande
    // em cima, com o rosto de quem fala na tela, até a conversa acabar
    this.fone = null;
    this.mostraImagem = false;
  }

  say(text, onDone) {
    const arr = Array.isArray(text) ? text : [text];
    this.queue.push(...arr);
    this.done = onDone || this.done;
    if (!this.active) this.next();
    this.active = true;
    return this;
  }

  /** ask("PERGUNTA?", ["SIM","NÃO"], (i) => ...) */
  ask(text, options, cb) {
    this.say(text, () => {
      this.choice = { options: options.map(fill), index: 0, cb, text };
    });
    return this;
  }

  next() {
    let t = this.queue.shift();
    if (t == null) {
      this.active = false;
      this.lines = [];
      this.pensa = null;
      this.foto = null;
      this.fone = null;
      const cb = this.done;
      this.done = null;
      cb?.();
      // a conversa acabou de vez (o fim dela não puxou outra fala): quem
      // falava sai de cena, senão o próximo aviso sairia da boca dele
      if (!this.active && !this.choice) this.falante = null;
      return;
    }
    t = String(t);
    if (t.startsWith(CONTINUA)) t = t.slice(1);            // a mesma fala: a nuvem fica
    else {
      const m = PENSA.exec(t);
      this.pensa = m ? { especie: m[1], t: 0 } : null;
      if (m) t = t.slice(m[0].length);
      const im = IMAGEM.exec(t);
      if (im) {
        t = t.slice(im[0].length);
        if (!this.mostraImagem) { Audio2.tone(1320, 0.06, "triangle", 0.3); Audio2.tone(1760, 0.08, "triangle", 0.3); }   // *plim*: chegou foto
      }
      this.mostraImagem = !!im;
      const f = FOTO.exec(t);
      this.foto = f ? { t: 0 } : null;
      if (f) {
        t = t.slice(f[0].length);
        Audio2.tone(1800, 0.03, "square", 0.25);      // *clique*
        Audio2.tone(900, 0.06, "square", 0.2);
      }
    }
    // traduz a frase inteira antes de quebrar: a quebra tem que contar as
    // letras do texto que vai aparecer, não as do original
    const linhas = wrapText(fill(traduz(t)), this.balao ? COLS_BALAO : COLS);
    this.lines = linhas.slice(0, 3);
    // não cabe na caixa: o resto vira a próxima página em vez de sumir
    const resto = linhas.slice(3).join(" ").trim();
    if (resto) this.queue.unshift(CONTINUA + resto);
    this.chars = 0;
    this.parado = 0;
  }

  /** A fala vai em balão agora? (a opção ligada E alguém falando) */
  get balao() { return emBalao() && !!this.falante; }

  get typing() { return this.chars < this.totalChars; }
  get totalChars() { return this.lines.reduce((s, l) => s + l.length, 0); }

  update(dt) {
    if (!this.active && !this.choice) return false;
    this.blink += dt;
    if (this.pensa) this.pensa.t += dt;
    if (this.foto) this.foto.t += dt;
    if (this.fone) this.fone.t += dt;

    if (this.choice) {
      const c = this.choice;
      if (Input.consume("up")) { c.index = (c.index + c.options.length - 1) % c.options.length; Audio2.blip(); }
      if (Input.consume("down")) { c.index = (c.index + 1) % c.options.length; Audio2.blip(); }
      if (Input.consume("a")) {
        Audio2.select();
        const { cb, index } = c;
        this.choice = null;
        this.active = this.queue.length > 0;
        cb?.(index);
      }
      return true;
    }

    if (this.typing) {
      const before = this.chars | 0;
      this.chars = Math.min(this.totalChars, this.chars + dt * velocidade() * (Input.held("a") || Input.held("b") ? 3 : 1));
      if (Opcoes.get("falaSom") !== false && (this.chars | 0) > before && (this.chars | 0) % 3 === 0) {
        Audio2.tone(1200, 0.012, "square", 0.25);
      }
    } else if (Input.consume("a")) {
      Audio2.select();
      this.next();
    } else if (Opcoes.get("falaAuto")) {
      // O AVANÇO SOZINHO: dá tempo de ler (mais letra, mais tempo) e vira a
      // página. A última página antes de uma pergunta também vira — a
      // pergunta espera o Z, ela não escolhe sozinha.
      this.parado += dt;
      if (this.parado >= 1.2 + this.totalChars * 0.035) this.next();
    }
    return true;
  }

  /** A LIGAÇÃO: o ROTOMFONE grande no alto da tela, com o rosto de quem liga */
  desenhaLigacao(ctx) {
    const f = this.fone, img = f.retrato ? trainerArt(f.retrato) : null;
    desenharRotomfone(ctx, 178, 22, 3, f.t, (c, x, y, w, h) => {
      if (img) {
        const fw = img.width, fh = Math.round(fw * h / w);
        c.drawImage(img, 0, Math.max(0, Math.round(img.height * 0.08)), fw, fh, x, y, w, h);
      } else {
        // sem retrato: as ondinhas do som
        c.fillStyle = "#40d0e0";
        for (let i = 0; i < 5; i++) { const a = 2 + Math.abs(Math.sin(f.t * 8 + i)) * (h - 6); c.fillRect(x + 4 + i * 6, y + (h - a) / 2, 3, a); }
      }
    });
  }

  render(ctx) {
    if (!this.active && !this.choice) return;
    const balao = this.balao && this.lines.length;
    const caixa = balao ? this.caixaDoBalao(ctx) : BOX;
    if (!balao) panel(ctx, BOX.x, BOX.y, BOX.w, BOX.h);
    let left = this.chars | 0;
    this.lines.forEach((line, i) => {
      const n = Math.max(0, Math.min(line.length, left));
      drawText(ctx, corromperTexto(line, i), caixa.x + 8, caixa.y + (balao ? 6 : 8) + i * LINE_H, PAL.ink, { maxChars: n });
      left -= line.length;
    });
    if (!this.typing && !this.choice && (this.blink % 0.9) < 0.55) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(caixa.x + caixa.w - 12, caixa.y + caixa.h - 10, 5, 1);
      ctx.fillRect(caixa.x + caixa.w - 11, caixa.y + caixa.h - 9, 3, 1);
      ctx.fillRect(caixa.x + caixa.w - 10, caixa.y + caixa.h - 8, 1, 1);
    }
    if (this.pensa) this.desenhaPensamento(ctx, caixa, balao);
    if (this.fone) this.desenhaLigacao(ctx);
    // a FOTO que chegou na ligação, grande, com moldura de tela de celular
    const foto = this.mostraImagem && this.fone?.imagem ? imagemDe(this.fone.imagem) : null;
    if (foto) {
      const w = 96, h = Math.round(foto.naturalHeight * w / foto.naturalWidth), x = 14, y = 8;
      ctx.fillStyle = "#1a1a24"; ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      ctx.fillStyle = "#40d0e0"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.drawImage(foto, x, y, w, h);
    }
    if (this.foto) {
      // o ROTOMFONE do lado da caixa, e o clarão da foto
      desenharRotomfone(ctx, caixa.x + caixa.w - 26, caixa.y - 24, 1, this.foto.t);
      const a = Math.max(0, 1 - this.foto.t * 3);
      if (a > 0) { ctx.fillStyle = `rgba(255,255,255,${a * 0.9})`; ctx.fillRect(0, 0, 240, 160); }
    }
    if (this.choice) {
      const c = this.choice;
      const w = 8 + Math.max(...c.options.map((o) => o.length)) * 6 + 14;
      const h = c.options.length * LINE_H + 8;
      // no balão a caixa de baixo não existe: as opções encostam no pé da tela
      const x = 238 - w, y = this.falante && emBalao() ? 158 - h : BOX.y - h - 2;
      panel(ctx, x, y, w, h);
      c.options.forEach((o, i) => {
        drawText(ctx, o, x + 14, y + 4 + i * LINE_H, PAL.ink);
        if (i === c.index) cursor(ctx, x + 6, y + 4 + i * LINE_H);
      });
    }
  }

  /** O BALÃO: do tamanho do texto, em cima da cabeça de quem fala, com o
   *  biquinho apontando pra ela. Sem espaço em cima (a pessoa está no alto da
   *  tela), ele vai embaixo, com o biquinho pra cima. Devolve a caixa. */
  caixaDoBalao(ctx) {
    const W = 240, H = 160;
    const cab = this.falante() || { x: W / 2, y: H / 2 };
    const larg = Math.max(...this.lines.map((l) => l.length), 4);
    const w = larg * 6 + 16, h = this.lines.length * LINE_H + 10;
    const x = Math.round(Math.max(4, Math.min(W - 4 - w, cab.x - w / 2)));
    let y = Math.round(cab.y - 6 - h);
    const embaixo = y < 4;
    if (embaixo) y = Math.round(Math.min(H - 4 - h, cab.y + 34));
    panel(ctx, x, y, w, h);
    // o biquinho: moldura por fora, papel por dentro, colado na borda
    const bx = Math.round(Math.max(x + 8, Math.min(x + w - 8, cab.x)));
    const pontas = embaixo ? [[bx - 4, y + 1], [bx + 4, y + 1], [bx, y - 5]]
                           : [[bx - 4, y + h - 1], [bx + 4, y + h - 1], [bx, y + h + 5]];
    const tri = (pts, cor) => {
      ctx.fillStyle = cor;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath(); ctx.fill();
    };
    tri(pontas.map(([px, py]) => [px + (px < bx ? -1 : px > bx ? 1 : 0), py + (embaixo ? (py < y ? -1 : 0) : (py > y + h ? 1 : 0))]), PAL.frame);
    tri(pontas, PAL.paper);
    return { x, y, w, h };
  }

  /** O BALÃO DE PENSAMENTO com o Pokémon dentro, numa cena curtinha: as
   *  bolinhas saem de quem fala, a nuvem estufa, o bicho cai lá dentro, quica
   *  e fica pulando de alegria (animado, o quadro do B/W, quando tem). */
  desenhaPensamento(ctx, caixa, balao) {
    const { especie, t } = this.pensa;
    if (!especie) return;
    // no canto de cima, do lado contrário do balão de fala
    const esq = balao && caixa.x + caixa.w / 2 > 120;
    const cx = esq ? 44 : 194, cy = 38;
    const cab = this.falante?.() || { x: BOX.x + 40, y: BOX.y };
    const de = { x: cab.x, y: Math.min(cab.y, BOX.y) - 4 };

    // 1. as três bolinhas, de quem fala até a nuvem, uma de cada vez
    for (let i = 0; i < 3; i++) {
      const k = Math.min(1, Math.max(0, (t - i * 0.09) / 0.12));
      if (k <= 0) continue;
      const f = 0.25 + i * 0.22, r = (2 + i) * k;
      const x = de.x + (cx - de.x) * f, y = de.y + (cy + 24 - de.y) * f;
      this.circulo(ctx, x, y, r + 1, PAL.frame);
      this.circulo(ctx, x, y, r, PAL.paper);
    }
    // 2. a nuvem estufando
    const kn = Math.min(1, Math.max(0, (t - 0.25) / 0.3));
    if (kn <= 0) return;
    const e = suaveSai(kn);
    for (const [dx, dy, r] of NUVEM) this.circulo(ctx, cx + dx * e, cy + dy * e, (r + 1) * e, PAL.frame);
    for (const [dx, dy, r] of NUVEM) this.circulo(ctx, cx + dx * e, cy + dy * e, r * e, PAL.paper);
    if (kn < 1) return;

    // 3. o bicho, recortado dentro da nuvem
    ctx.save();
    ctx.beginPath();
    for (const [dx, dy, r] of NUVEM) { ctx.moveTo(cx + dx + r - 1, cy + dy); ctx.arc(cx + dx, cy + dy, r - 1, 0, Math.PI * 2); }
    ctx.clip();
    const chao = cy + 22, lado = 40;
    const tm = t - 0.55;
    let pulo = 0, achata = 0;
    if (tm < 0.35) {
      // caindo do alto da nuvem
      const k = Math.max(0, tm) / 0.35;
      pulo = (1 - k * k) * 34;
    } else {
      // quicando: um pulo a cada 0,9 s, achatando um tiquinho quando bate no chão
      const c = ((tm - 0.35) % 0.9) / 0.9;
      pulo = c < 0.45 ? Math.sin((c / 0.45) * Math.PI) * 6 : 0;
      achata = c >= 0.45 && c < 0.55 ? 1 : 0;
    }
    ctx.fillStyle = "rgba(0,0,0,.18)";
    ctx.beginPath(); ctx.ellipse(cx, chao, 12 - pulo / 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    const mon = { species: especie, seed: 7 };
    const img = Assets.vivo(mon) || Assets.mon(especie, 7);
    if (img) {
      const h = lado - achata * 3, w = lado + achata * 2;
      ctx.drawImage(reduzido(img, lado), Math.round(cx - w / 2), Math.round(chao - h - pulo + 2), w, h);
    }
    // a poeirinha quando ele aterrissa da queda
    const kp = (tm - 0.35) / 0.3;
    if (kp > 0 && kp < 1) {
      ctx.fillStyle = `rgba(170,160,140,${1 - kp})`;
      for (const s of [-1, 1]) ctx.fillRect(Math.round(cx + s * (8 + kp * 8)), Math.round(chao - 2 - kp * 3), 2, 2);
    }
    ctx.restore();
  }

  circulo(ctx, x, y, r, cor) {
    if (r <= 0) return;
    ctx.fillStyle = cor;
    ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2); ctx.fill();
  }
}
