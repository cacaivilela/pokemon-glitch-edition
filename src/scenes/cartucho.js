// G7IT3H-C1TY: o jogo de dentro do CARTUCHO VERMELHO (src/data/cartucho.js).
// Preto, branco e vermelho, desenhado em 120x80 e esticado 2x (pixel grandão).
// A rua dá a volta nela mesma; cada volta quebra mais. Na terceira aparece uma
// porta, e atrás dela um quarto com uma TV. Mexer na TV salva — e acaba.
//   game.scenes.push(new CartuchoScene(), { antesDeSair, onDone })   // os dois recebem (zerou)
import { Input } from "../core/input.js";
import { Audio2 } from "../core/audio.js";
import { drawText, wrapText, LINE_H } from "../core/gfx.js";
import { RUA, SALA, PORTA, GENTE, PLACA, FALAS, MUSICA_CARTUCHO } from "../data/cartucho.js";

const P = "#000000", B = "#ffffff", V = "#d01828", T = 8;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SOLIDO = new Set("#oRHDSBVb");
/** sorteio fixo por lugar e volta (o estrago não fica piscando) */
const azar = (x, y, v) => { const n = Math.sin(x * 127.1 + y * 311.7 + v * 74.7) * 43758.5453; return n - Math.floor(n); };

export class CartuchoScene {
  enter({ antesDeSair, onDone } = {}) {
    this.antesDeSair = antesDeSair; this.onDone = onDone;
    this.fase = "titulo"; this.t = 0;
    this.volta = 0; this.sala = false;
    this.p = { x: 4, y: 5, dir: "down" }; this.passo = 0;
    this.falas = []; this.letras = 0; this.depois = null;
    this.tela = document.createElement("canvas"); this.tela.width = 120; this.tela.height = 80;
    this.toca();
  }

  toca() {
    // a cada volta a música anda mais devagar, como fita gastando
    Audio2.playSong({ ...MUSICA_CARTUCHO, bpm: MUSICA_CARTUCHO.bpm - this.volta * 14 });
  }

  gente() { return this.sala ? [] : GENTE[Math.min(this.volta, GENTE.length - 1)]; }
  temPorta() { return !this.sala && this.volta >= PORTA.volta; }
  peca(x, y) { return (this.sala ? SALA : RUA)[y]?.[x] ?? "#"; }

  diz(falas, depois) { this.falas = [].concat(falas); this.letras = 0; this.depois = depois || null; }

  anda(dir) {
    const [dx, dy] = DIRS[dir]; this.p.dir = dir;
    let x = this.p.x + dx; const y = this.p.y + dy;
    if (!this.sala && (x < 0 || x > 14)) {            // a rua dá a volta nela mesma
      this.p.x = (x + 15) % 15; this.volta++;
      Audio2.noise(0.2, 0.5); this.toca();
      return true;
    }
    if (this.temPorta() && x === PORTA.x && y === PORTA.y) {
      this.sala = true; this.p = { x: 7, y: 6, dir: "up" };
      Audio2.noise(0.5, 0.6);
      return true;
    }
    if (SOLIDO.has(this.peca(x, y)) || this.gente().some((g) => g.x === x && g.y === y)) return false;
    this.p.x = x; this.p.y = y;
    return true;
  }

  mexe() {
    const [dx, dy] = DIRS[this.p.dir], x = this.p.x + dx, y = this.p.y + dy;
    const v = Math.min(this.volta, 3), g = this.gente().find((n) => n.x === x && n.y === y);
    if (g) return this.diz(g.falas);
    const c = this.peca(x, y);
    if (c === "S") this.diz(PLACA[v]);
    else if (c === "D") this.diz(FALAS.casa);
    else if (c === "R") this.diz(FALAS.relogio[v]);
    else if (c === "B") this.diz(FALAS.cama);
    else if (c === "b") this.diz(FALAS.bilhete);
    else if (c === "V") this.diz(FALAS.tv, () => { this.fase = "salvando"; this.t = 0; Audio2.stopLoop(); });
  }

  sai(zerou) { Audio2.stopLoop(); this.antesDeSair?.(zerou); this.game.scenes.pop(); this.onDone?.(zerou); }

  update(dt) {
    this.t += dt;
    if (this.fase === "titulo") {
      if (Input.consume("b")) return this.sai(false);
      if (this.t > 0.6 && Input.consume("a")) { Audio2.select(); this.fase = "jogo"; this.t = 0; }
      return;
    }
    if (this.fase === "salvando") {
      if (this.t > 2.6 && !this.gritou) { this.gritou = true; Audio2.glitch(); Audio2.noise(1.2, 0.7); }
      if (this.t > 4.4) this.sai(true);
      return;
    }
    if (this.falas.length) {
      this.letras += dt * 40;
      if (!Input.consume("a") && !Input.consume("b")) return;
      if (this.letras < this.falas[0].length) { this.letras = 999; return; }
      this.falas.shift(); this.letras = 0; Audio2.blip();
      if (!this.falas.length) { const f = this.depois; this.depois = null; f?.(); }
      return;
    }
    if (Input.consume("b")) return this.sai(false);
    if (Input.consume("a")) return this.mexe();
    this.passo -= dt;
    if (this.passo > 0) return;
    const dir = Object.keys(DIRS).find((d) => Input.held(d));
    if (dir) { this.anda(dir); this.passo = 0.17; }
  }

  // ------------------------------------------------------------- desenho
  peca2(g, c, x, y) {
    const X = x * T, Y = y * T, r = (cor, a, b, w, h) => { g.fillStyle = cor; g.fillRect(X + a, Y + b, w, h); };
    if (c === "#") { r(P, 0, 0, 8, 8); r(V, 0, 7, 8, 1); r(V, (y % 2) * 4, 0, 1, 7); }
    else if (c === "H") { r(V, 0, 0, 8, 8); r(P, 0, 3, 8, 1); r(P, 0, 7, 8, 1); }
    else if (c === "D") { r(V, 0, 0, 8, 8); r(P, 1, 1, 6, 7); r(B, 5, 4, 1, 1); }
    else if (c === "R") { r(P, 0, 0, 8, 8); r(B, 1, 1, 6, 6); r(V, 3, 2, 1, 3); r(V, 3, 4, 3, 1); }
    else if (c === "o") { r(P, 3, 1, 2, 7); r(V, 2, 0, 4, 3); }
    else if (c === "S") { r(P, 0, 1, 8, 5); r(B, 1, 2, 6, 3); r(P, 3, 6, 2, 2); }
    else if (c === "B") { r(P, 0, 0, 8, 8); r(B, 1, 0, 6, 3); r(V, 1, 3, 6, 5); }
    else if (c === "b") { r(P, 0, 0, 8, 8); r(B, 2, 2, 5, 5); r(V, 3, 3, 3, 1); r(V, 3, 5, 2, 1); }
    else if (c === "V") { r(P, 0, 0, 8, 8); r(Math.floor(this.t * 6) % 2 ? B : V, 1, 1, 6, 5); }
    else if ((x * 3 + y * 5) % 7 === 0) r(P, 3, 4, 1, 1);
  }

  boneco(g, x, y, cor, dir = "down") {
    const X = x * T, Y = y * T;
    g.fillStyle = P; g.fillRect(X + 1, Y - 2, 6, 10);
    g.fillStyle = B; g.fillRect(X + 2, Y - 1, 4, 3);
    g.fillStyle = cor; g.fillRect(X + 2, Y + 3, 4, 3);
    g.fillStyle = P;
    if (dir === "up") g.fillRect(X + 2, Y - 1, 4, 2);
    else { if (dir !== "right") g.fillRect(X + 2, Y, 1, 1); if (dir !== "left") g.fillRect(X + 5, Y, 1, 1); }
  }

  render(ctx) {
    const g = this.tela.getContext("2d");
    g.fillStyle = B; g.fillRect(0, 0, 120, 80);
    if (this.fase === "titulo") {
      g.fillStyle = P; g.fillRect(0, 0, 120, 80);
      g.fillStyle = V;                                  // a silhueta da cidade
      for (let x = 0; x < 15; x++) { const h = 8 + Math.floor(azar(x, 1, 0) * 26); g.fillRect(x * T, 80 - h, 7, h); }
      g.fillStyle = B; for (let x = 0; x < 15; x += 2) g.fillRect(x * T + 3, 76, 1, 2);
    } else {
      const estrago = this.sala ? 0.03 : Math.min(this.volta, 5) * 0.07;
      for (let y = 0; y < 10; y++) for (let x = 0; x < 15; x++) {
        this.peca2(g, this.peca(x, y), x, y);
        if (azar(x, y, this.volta) < estrago) {          // só desenho: não muda onde dá pra andar
          const a = azar(y, x, this.volta + 9);
          g.fillStyle = a < 0.4 ? V : a < 0.7 ? P : B; g.fillRect(x * T, y * T, 8, 3);
          g.fillStyle = a < 0.5 ? P : V; g.fillRect(x * T + 2, y * T + 4, 4, 2);
        }
      }
      if (this.temPorta()) {
        const X = PORTA.x * T, Y = PORTA.y * T;
        g.fillStyle = P; g.fillRect(X - 1, Y - 6, 10, 14); g.fillStyle = V; g.fillRect(X + 1, Y - 4, 6, 12);
        g.fillStyle = B; g.fillRect(X + 5, Y + 2, 1, 1);
      }
      const todos = [...this.gente().map((n) => ({ ...n, cor: B })), { ...this.p, cor: V }].sort((a, b) => a.y - b.y);
      for (const n of todos) this.boneco(g, n.x, n.y, n.cor, n.dir);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.tela, 0, 0, 240, 160);
    // uma faixa da tela escorrega, mais a cada volta
    if (this.volta > 1 && !this.sala && Math.floor(this.t * 3) % 4 === 0) {
      const y = Math.floor(azar(Math.floor(this.t), 3, this.volta) * 9) * 8;
      ctx.drawImage(this.tela, 0, y, 120, 8, this.volta * 4, y * 2, 240, 16);
    }

    if (this.fase === "titulo") {
      drawText(ctx, "G7IT3H-C1TY", 87, 41, V); drawText(ctx, "G7IT3H-C1TY", 86, 40, B);
      drawText(ctx, "1 SAVE ENCONTRADO: PAI", 54, 62, B);
      if (Math.floor(this.t * 2) % 2 === 0) drawText(ctx, "Z: CONTINUAR   X: DESLIGAR", 42, 80, B);
    }
    if (this.fase === "salvando") {
      const n = Math.min(1, this.t / 2.4);
      ctx.fillStyle = P; ctx.fillRect(40, 58, 160, 44);
      ctx.fillStyle = B; ctx.fillRect(50, 84, 140, 8); ctx.fillStyle = V; ctx.fillRect(51, 85, Math.round(138 * n), 6);
      drawText(ctx, n < 1 ? "SALVANDO..." : "ELE SAIU.", 50, 66, B);
      if (this.t > 2.6) {                               // a tela se desmancha em blocos
        const k = (this.t - 2.6) / 1.5;
        for (let y = 0; y < 20; y++) for (let x = 0; x < 30; x++) {
          const a = azar(x, y, 50);
          if (a < k) { ctx.fillStyle = a * 7 % 1 < 0.25 ? V : P; ctx.fillRect(x * 8, y * 8, 8, 8); }
        }
      }
    }
    if (this.falas.length) {
      ctx.fillStyle = P; ctx.fillRect(4, 112, 232, 44); ctx.fillStyle = B; ctx.fillRect(6, 114, 228, 40);
      const txt = this.falas[0].slice(0, Math.floor(this.letras));
      wrapText(txt, 35).slice(0, 3).forEach((l, i) => drawText(ctx, l, 12, 118 + i * LINE_H, P));
    }
  }
}
