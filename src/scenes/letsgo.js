// A CAPTURA DO LET'S GO (pedido do CAIO, nov/2026: "faz o jeito de capturar
// pkmn ser tipo o do let's go pikachu/eevee"). Encostou num selvagem: não tem
// luta. O bicho fica parado no meio da tela, dentro de um ANEL que encolhe, e
// você joga a bola na hora certa:
//
//   - a COR do anel diz se é fácil (verde), médio (amarelo), difícil (laranja)
//     ou muito difícil (vermelho) — muda com a bola e com a fruta
//   - o anel PEQUENO na hora do A = EXCELLENT (2x), médio = GREAT (1,5x),
//     grande = NICE
//   - o bicho anda pros lados e pula: bola jogada na hora errada ERRA
//   - FRUTAS: RAZZ (mais fácil no próximo), NANAB (acalma: para de pular e de
//     fugir tanto), PINAP (pegou = ganha itens a mais)
//   - pegou: A EQUIPE INTEIRA ganha experiência (mais se foi EXCELLENT e se
//     foi na primeira bola) e o COMBO de captura sobe — pegar o MESMO bicho
//     seguido deixa o próximo dele mais fácil de vir shiny
//
// O que vem depois de pegar (Pokédex, equipe ou PC, surto, missões...) é o
// MESMO da batalha: a BattleScene abre transparente por cima, como a luta no
// mapa já fazia (`capturadoNoMapa`). Um jeito só de guardar.
// Lendários, chefes, raids e MISSINGNO. continuam na batalha (no Let's Go os
// lendários também lutam antes) — ver `serveLetsGo`.
import { DB } from "../data/index.js";
import { Assets } from "../core/assets.js";
import { Input } from "../core/input.js";
import { Audio2 } from "../core/audio.js";
import { panel, drawText, cursor, fade, PAL, LINE_H } from "../core/gfx.js";
import { Dialogue } from "../systems/dialogue.js";
import { Glitch } from "../systems/glitchfx.js";
import { catchAttempt, catchGlitchball, chanceDeCaptura } from "../systems/battle-engine.js";
import { bonusDaBola } from "../systems/bolas.js";
import { bolaPorItem } from "../data/bolas.js";
import { LENDARIOS } from "../data/leilao.js";
import { fatorCaptura, fatorXp } from "../systems/pedras.js";
import { fator } from "../systems/acampamento.js";
import { fatorXp as fatorXpItem } from "../systems/segurar.js";
import { gainXp, xpYieldFor, isFainted, sortearBrilho, shiniesLiberados } from "../systems/mon.js";
import { desenharItem } from "../core/itens.js";
import { reduzido } from "../core/reduzir.js";
import { tocarGrito } from "../systems/gritos.js";
import { veu, temCeu } from "../systems/ciclo.js";
import { BattleScene } from "./battle.js";

const W = 240, H = 160;
const CHAO = 100;                 // onde ficam os pés do bicho
const MAO = { x: 120, y: 124 };   // de onde a bola sai
const LG = 2.5;                   // sem luta o bicho está de vida cheia: a captura do Let's Go é mais fácil que a da batalha
const NOTAS = [
  { nome: "NICE!", mult: 1, xp: 1, cor: "#ffffff" },
  { nome: "GREAT!", mult: 1.5, xp: 1.5, cor: "#7ad8ff" },
  { nome: "EXCELLENT!", mult: 2, xp: 2, cor: "#ffd84a" },
];
const CORES = ["#58d858", "#f8d838", "#f89838", "#f04838"];   // fácil → muito difícil
export const FRUTAS = {
  "razz berry": { nome: "RAZZ", fala: "{MON} COMEU A RAZZ BERRY! A PRÓXIMA BOLA FICOU MAIS FÁCIL.", cor: "#d0306a" },
  "nanab berry": { nome: "NANAB", fala: "{MON} COMEU A NANAB BERRY E SE ACALMOU.", cor: "#f0d860" },
  "pinap berry": { nome: "PINAP", fala: "{MON} COMEU A PINAP BERRY! SE PEGAR, VEM ITEM A MAIS.", cor: "#e8d040" },
};
const PREMIO_PINAP = [["poké bola", 3], ["great ball", 2], ["poção", 2], ["super poção", 1], ["razz berry", 2], ["nanab berry", 2], ["doce raro", 1]];

/** Esse encontro vira captura do Let's Go? Os especiais continuam na batalha. */
export function serveLetsGo(enc) {
  const sp = String(enc?.mon?.species || "");
  if (!sp || !DB.SPECIES[sp]) return false;
  if (enc.raid || enc.legend || enc.chefe || enc.boss) return false;
  if (sp.startsWith("missingno") || LENDARIOS.has(sp)) return false;
  // a lista do leilão não tem todos (o GIRATINA passou): lendário é também o
  // marcado `lenda` e o de catchRate 3, o dos lendários
  const d = DB.SPECIES[sp];
  if (d.lenda || (d.catchRate ?? 255) <= 3) return false;
  return true;
}

export class LetsGoScene {
  enter(args = {}) {
    this.foe = args.foe;
    this.isGlitch = !!args.glitch;
    this.dlg = new Dialogue();
    this.t = 0;
    this.fadeA = 1; this.fadeDir = -1;
    this.fase = "entra";
    this.anel = 0;                 // 0..1 do ciclo do anel
    this.fruta = null;             // a fruta comida que vale pra PRÓXIMA bola
    this.calmo = 0;                // bolas que a NANAB ainda acalma
    this.pinap = false;
    this.bolas = 0;                // quantas já jogou nele
    this.bicho = { dx: 0, alvo: 0, pulo: 0, puloT: -1, espera: 1.5, escala: 1, alpha: 1 };
    this.bola = null;
    this.estrelas = [];
    this.listaFruta = null;
    this.mira = null;              // a MIRA (SHIFT + setas move, T atira): nasce no meio do bicho
    const st = this.st;
    // a POKÉDEX: viu
    this.novoVisto = !st.seen[this.foe.species] && !!st.flags?.pokedex;
    st.seen[this.foe.species] = true;
    this.especieNova = !st.caught[this.foe.species];
    // O COMBO: pegando o mesmo seguido, mais chance de vir shiny dele
    const c = st.flags.comboLG;
    if (c?.especie === this.foe.species && c.n >= 10 && !this.foe.shiny && !this.foe.luminoso && shiniesLiberados()) {
      const sorte = c.n >= 30 ? 12 : c.n >= 20 ? 8 : 4;
      if (sortearBrilho({ sorte: sorte - 1 }).shiny) this.foe.shiny = true;
    }
    // a bola escolhida da última vez
    this.iBola = Math.max(0, this.listaBolas().findIndex((b) => b.item === st.flags.bolaLG));
    const nome = this.foe.nickname;
    const falas = [`${this.foe.alfa ? "UM " + nome + " ALFA" : nome} SELVAGEM APARECEU!`];
    if (this.foe.shiny) falas[0] = `UM ${nome} SHINY APARECEU!!`;
    if (c?.especie === this.foe.species && c.n >= 2) falas.push(`COMBO DE ${nome}: ${c.n}!`);
    setTimeout(() => tocarGrito(this.foe), 250);
    if (this.foe.shiny || this.foe.luminoso) { Audio2.tone(1320, 0.08); setTimeout(() => Audio2.tone(1760, 0.12), 120); }
    this.dlg.say(falas, () => { this.fase = "mira"; });
  }

  exit() {}
  get st() { return this.game.state; }

  /** A volta da batalha transparente (o que acontece depois de pegar): sai junto. */
  resume() { this.fadeA = 1; this.fadeDir = 0; this.game.scenes.pop(); }

  // ---------------------------------------------------------------- bolas
  listaBolas() {
    const st = this.st, out = [];
    for (const b of DB.BOLAS || []) {
      if ((b.insignias === 0 && !b.fabricada) || (st.items[b.item] || 0) > 0) out.push({ item: b.item, label: b.label });
    }
    if ((st.items["master ball"] || 0) > 0 && !out.some((o) => o.item === "master ball")) out.push({ item: "master ball", label: "MASTER BALL" });
    const g = DB.STORY?.glitchball;
    if (g && (st.items[g.item] || 0) > 0) out.push({ item: g.item, label: g.item.toUpperCase(), glitch: true });
    return out;
  }
  get bolaAtual() { const L = this.listaBolas(); return L[Math.min(this.iBola, L.length - 1)] || { item: "poké bola", label: "POKÉ BOLA" }; }

  /** o multiplicador da bola + fruta (sem a nota do arremesso) */
  bonusBase(item = this.bolaAtual.item) {
    const falsa = { foe: this.foe, mine: this.st.party.find((m) => !isFainted(m)) || this.st.party[0], st: this.st, nTurno: this.bolas };
    const bola = bolaPorItem(item);
    return bonusDaBola(bola, falsa) * (this.fruta === "razz berry" ? 1.5 : 1) * LG * fatorCaptura();
  }

  /** 0 verde, 1 amarelo, 2 laranja, 3 vermelho */
  dificuldade() {
    const it = this.bolaAtual.item;
    if (it === "master ball") return 0;
    const p = chanceDeCaptura(this.foe, this.bonusBase(it));
    return p >= 0.5 ? 0 : p >= 0.25 ? 1 : p >= 0.1 ? 2 : 3;
  }

  // --------------------------------------------------------------- update
  update(dt) {
    this.t += dt;
    if (this.fadeDir) {
      this.fadeA = Math.max(0, Math.min(1, this.fadeA + this.fadeDir * dt * 3));
      if (this.fadeDir < 0 && this.fadeA <= 0) this.fadeDir = 0;
      if (this.fadeDir > 0 && this.fadeA >= 1) { this.fadeDir = 0; this.game.scenes.pop(); }
      return;
    }
    for (const e of this.estrelas) { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 60 * dt; }
    this.estrelas = this.estrelas.filter((e) => e.t < e.vida);
    this.mexerBicho(dt);
    if (this.dlg.update(dt)) return;
    if (this.listaFruta) return this.updateListaFruta();
    const f = this["fase_" + this.fase];
    if (f) f.call(this, dt);
  }

  /** o bicho anda pros lados e pula (a NANAB acalma) */
  mexerBicho(dt) {
    const b = this.bicho;
    if (b.puloT >= 0) {
      b.puloT += dt;
      b.pulo = Math.sin(Math.min(1, b.puloT / 0.55) * Math.PI) * 20;
      if (b.puloT >= 0.55) { b.puloT = -1; b.pulo = 0; }
    }
    const d = b.alvo - b.dx;
    if (Math.abs(d) > 0.5) b.dx += Math.sign(d) * Math.min(Math.abs(d), 45 * dt);
    if (this.calmo > 0 || !(this.fase === "mira" || this.fase === "voo")) return;
    b.espera -= dt;
    if (b.espera > 0) return;
    const dif = this.dificuldade() + (this.foe.alfa ? 1 : 0);
    b.espera = (1.4 + Math.random() * 2.2) / (1 + dif * 0.35);
    if (Math.random() < 0.55) b.alvo = Math.round((Math.random() * 2 - 1) * 38);
    else if (b.puloT < 0) { b.puloT = 0; Audio2.tone(520, 0.04); }
  }

  fase_mira(dt) {
    // o anel dá a volta em 1,4 s (calmo: 2,2 s)
    this.anel = (this.anel + dt / (this.calmo > 0 ? 2.2 : 1.4)) % 1;
    if (!this.mira) { const c = this.centro(); this.mira = { x: c.x, y: c.y }; }
    // AS SETAS mexem a mira; SHIFT + ← → troca a bola e SHIFT + ↑ a fruta (pedidos do CAIO)
    const shift = Input.held("run");
    const L = this.listaBolas();
    if (shift) {
      if (Input.consume("left")) { this.iBola = (this.iBola + L.length - 1) % L.length; this.st.flags.bolaLG = this.bolaAtual.item; Audio2.blip(); }
      if (Input.consume("right")) { this.iBola = (this.iBola + 1) % L.length; this.st.flags.bolaLG = this.bolaAtual.item; Audio2.blip(); }
      if (Input.consume("up")) return this.abrirFrutas();
      Input.consume("down");
    } else {
      const v = 110 * dt, m = this.mira;
      if (Input.held("left")) m.x -= v;
      if (Input.held("right")) m.x += v;
      if (Input.held("up")) m.y -= v;
      if (Input.held("down")) m.y += v;
      m.x = Math.max(8, Math.min(W - 8, m.x)); m.y = Math.max(16, Math.min(CHAO + 10, m.y));
      for (const k of ["left", "right", "up", "down"]) Input.consume(k);
    }
    // fugir: X (o botão B do jogo) ou a letra B do teclado, que é o que a tela diz
    if (Input.consume("b") || Input.consomeTecla("KeyB")) {
      Audio2.cancel();
      this.fase = "fim";
      return void this.dlg.say("VOCÊ FUGIU EM SEGURANÇA!", () => this.sair());
    }
    // T atira (o Z/ENTER também)
    if (Input.consomeTecla("KeyT") || Input.consume("a")) this.jogar();
  }

  /** o tamanho do alvo (o anel branco) */
  raioAlvo() {
    const im = this.imagem();
    return im ? Math.max(14, Math.round(Math.min(im.w, im.h) * 0.42)) : 20;
  }

  /** o tamanho do anel agora: 1 = do tamanho do alvo, 0,15 = pontinho */
  get raioAnel() { return 1 - 0.85 * this.anel; }

  jogar() {
    const bola = this.bolaAtual;
    if ((this.st.items[bola.item] || 0) <= 0) {
      Audio2.cancel();
      const temOutra = this.listaBolas().some((b) => (this.st.items[b.item] || 0) > 0);
      return void this.dlg.say(`VOCÊ NÃO TEM NENHUMA ${bola.label}!` + (temOutra ? " (SHIFT + ← → TROCA A BOLA)" : " APERTE X OU B PRA FUGIR."));
    }
    this.st.items[bola.item]--;
    if (this.st.items[bola.item] <= 0) delete this.st.items[bola.item];
    this.bolas++;
    const r = this.raioAnel;
    const nota = r <= 0.42 ? 2 : r <= 0.72 ? 1 : 0;
    const alvo = this.mira || this.centro();
    this.bola = { item: bola.item, glitch: bola.glitch, x: MAO.x, y: MAO.y, x0: MAO.x, y0: MAO.y, tx: Math.round(alvo.x), ty: Math.round(alvo.y), t: 0, nota, gira: 0 };
    this.fase = "voo";
    if (bola.glitch) { Glitch.hit(1.5); Audio2.glitch(); }
    Audio2.tone(440, 0.06);
  }

  fase_voo(dt) {
    const b = this.bola;
    b.t += dt;
    const p = Math.min(1, b.t / 0.5);
    b.x = b.x0 + (b.tx - b.x0) * p;
    b.y = b.y0 + (b.ty - b.y0) * p - Math.sin(p * Math.PI) * 40;
    b.gira += dt * 18;
    if (p < 1) return;
    // CHEGOU: o bicho estava onde a mira estava?
    const c = this.centro();
    const longe = Math.hypot(b.tx - c.x, b.ty - c.y) > this.raioAlvo() + 2;
    if (longe) {
      Audio2.cancel();
      this.fase = "erra"; b.t = 0; b.vx = (b.tx - MAO.x) * 0.6; b.vy = -30;
      this.fruta = null;
      return;
    }
    // O TAPA: às vezes ele rebate a bola (o difícil, mais; calmo, nunca)
    const dif = this.dificuldade();
    if (this.calmo <= 0 && b.item !== "master ball" && Math.random() < [0, 0.04, 0.09, 0.15][dif] + (this.foe.alfa ? 0.06 : 0)) {
      Audio2.hit();
      this.fase = "tapa"; b.t = 0; b.vx = (Math.random() < 0.5 ? -1 : 1) * 110; b.vy = -90;
      this.fruta = null;
      return;
    }
    Audio2.hit();
    this.fase = "suga"; b.t = 0;
  }

  fase_erra(dt) {
    const b = this.bola; b.t += dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 200 * dt;
    if (b.t < 0.6) return;
    this.bola = null;
    this.dlg.say(this.bolas <= 2 ? ["ERROU!", "MIRE NELE COM AS SETAS E ATIRE COM T."] : "ERROU!", () => this.depoisDeFalhar());
  }

  fase_tapa(dt) {
    const b = this.bola; b.t += dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; b.gira += dt * 30;
    if (b.t < 0.7) return;
    this.bola = null;
    this.dlg.say(`${this.foe.nickname} REBATEU A BOLA!`, () => this.depoisDeFalhar());
  }

  /** o bicho vira luz e entra na bola */
  fase_suga(dt) {
    const b = this.bola; b.t += dt;
    const k = Math.min(1, b.t / 0.45);
    this.bicho.escala = 1 - k; this.bicho.alpha = 1 - k * 0.6;
    if (b.t < 0.45) return;
    this.bicho.escala = 0; this.bicho.alpha = 0;
    // o sorteio sai aqui, na hora em que fecha
    const nota = NOTAS[b.nota];
    const bonus = this.bonusBase(b.item) * nota.mult;
    b.chacoalhos = b.item === "master ball" ? 4 : b.glitch ? catchGlitchball(this.foe) : catchAttempt(this.foe, bonus);
    b.feitos = 0;
    this.fase = "cai"; b.t = 0;
    b.yChao = CHAO - 4;
  }

  fase_cai(dt) {
    const b = this.bola; b.t += dt;
    const k = Math.min(1, b.t / 0.35);
    b.y = b.ty + (b.yChao - b.ty) * k * k;
    if (b.t < 0.55) return;
    b.y = b.yChao;
    Audio2.tone(200, 0.05);
    this.fase = "chacoalha"; b.t = 0;
  }

  fase_chacoalha(dt) {
    const b = this.bola; b.t += dt;
    // até 3 chacoalhadas; a 4ª passada é o clique
    const n = Math.floor(b.t / 0.75);
    if (n > b.feitos) {
      if (b.feitos >= Math.min(3, b.chacoalhos)) {
        if (b.chacoalhos >= 4) return this.pegou();
        return this.escapou();
      }
      b.feitos = n;
      Audio2.tone(300 + n * 60, 0.08);
    }
  }

  pegou() {
    const b = this.bola;
    this.fase = "pegou"; b.t = 0; b.fechada = true;
    Audio2.heal();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.45;
      this.estrelas.push({ x: b.x, y: b.y - 4, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, t: 0, vida: 0.9 });
    }
    setTimeout(() => this.depoisDePegar(), 900);
  }

  escapou() {
    const b = this.bola;
    Audio2.cancel();
    this.bola = null;
    this.bicho.escala = 1; this.bicho.alpha = 1;
    this.fruta = null;
    this.fase = "pausa";
    const msgs = ["OH, NÃO! ELE ESCAPOU!", "DROGA! QUASE!", "ARGH! QUASE PEGUEI!", "FALTOU TÃO POUCO!"];
    this.dlg.say(msgs[Math.min(3, b.feitos)], () => this.depoisDeFalhar());
  }

  /** errou, rebateu ou escapou: ele pode ir embora */
  depoisDeFalhar() {
    if (this.calmo > 0) this.calmo--;
    const rate = DB.SPECIES[this.foe.species]?.catchRate ?? 45;
    let fuga = 0.03 + 0.14 * (1 - rate / 255) + (this.foe.alfa ? 0.08 : 0);
    if (this.calmo > 0) fuga *= 0.4;
    if (this.bolas >= 2 && Math.random() < fuga) {
      this.fase = "fugiu"; this.tFuga = 0;
      Audio2.tone(330, 0.1); setTimeout(() => Audio2.tone(220, 0.14), 110);
      return;
    }
    this.fase = "mira";
  }

  fase_fugiu(dt) {
    this.tFuga += dt;
    this.bicho.alvo = this.bicho.dx = this.bicho.dx + dt * 260;
    this.bicho.alpha = Math.max(0, 1 - this.tFuga * 2);
    if (this.tFuga < 0.6) return;
    this.fase = "fim";
    this.st.flags.comboLG = null;     // fugiu: o combo acaba
    this.dlg.say(`${this.foe.nickname} FUGIU!`, () => this.sair());
  }

  // ---------------------------------------------------------- pegou: EXP
  depoisDePegar() {
    const st = this.st, b = this.bola, nota = NOTAS[b.nota];
    const falas = [`GOTCHA! ${this.foe.nickname} FOI CAPTURADO!`];
    // O COMBO
    const c = st.flags.comboLG;
    st.flags.comboLG = c?.especie === this.foe.species ? { especie: c.especie, n: c.n + 1 } : { especie: this.foe.species, n: 1 };
    const n = st.flags.comboLG.n;
    // A EXP DO LET'S GO: a equipe toda; arremesso bom, primeira bola e espécie nova dão mais
    let mult = nota.xp;
    const extras = [];
    if (b.nota > 0) extras.push(nota.nome.replace("!", ""));
    if (this.bolas === 1) { mult *= 1.5; extras.push("PRIMEIRA BOLA"); }
    if (this.especieNova) { mult *= 2; extras.push("NOVO"); }
    if (n >= 2) { mult *= 1 + Math.min(n, 30) * 0.03; extras.push(`COMBO ${n}`); }
    const xp = Math.max(1, Math.floor(xpYieldFor(this.foe) * mult * fator(st, "xp") * fatorXp()));
    if (extras.length) falas.push(`BÔNUS: ${extras.join(" + ")}!`);
    const quem = st.party.filter((m) => !isFainted(m));
    if (quem.length) falas.push(`A EQUIPE GANHOU ${xp} DE EXP.!`);
    let subiu = false;
    for (const mon of quem) {
      for (const ev of gainXp(mon, Math.floor(xp * fatorXpItem(mon)))) {
        if (ev.type === "level") { subiu = true; falas.push(`${mon.nickname} SUBIU PARA O NÍVEL ${ev.level}!`); }
        if (ev.type === "move") falas.push(`${mon.nickname} APRENDEU ${DB.MOVES[ev.id].name}!`);
        if (ev.type === "moveFull") falas.push(`${mon.nickname} TENTOU APRENDER ${DB.MOVES[ev.id].name}, MAS JÁ SABE 4 GOLPES.`);
      }
    }
    // a PINAP: itens a mais
    if (this.pinap) {
      for (let i = 0; i < 2; i++) {
        const [item, q] = PREMIO_PINAP[Math.floor(Math.random() * PREMIO_PINAP.length)];
        st.items[item] = Math.min(999, (st.items[item] || 0) + q);
        falas.push(`PINAP: VOCÊ GANHOU ${q} ${item.toUpperCase()}!`);
      }
    }
    if (n === 10 || n === 20 || n === 30) falas.push(`COMBO ${n}! AGORA ${this.foe.nickname} SHINY APARECE MAIS!`);
    if (subiu) Audio2.heal();
    this.dlg.say(falas, () => {
      // o resto (Pokédex, equipe ou PC...) é o da batalha, por cima desta tela
      this.fase = "guardando";
      this.game.scenes.push(new BattleScene(), { foe: this.foe, capturadoNoMapa: true, semGotcha: true });
    });
  }

  // --------------------------------------------------------------- frutas
  abrirFrutas() {
    const tem = Object.keys(FRUTAS).filter((f) => (this.st.items[f] || 0) > 0);
    if (!tem.length) { Audio2.cancel(); return void this.dlg.say("VOCÊ NÃO TEM FRUTAS DE CAPTURA. (RAZZ, NANAB E PINAP: O VENDEDOR DE BERRIES TEM)"); }
    if (this.fruta) { Audio2.cancel(); return void this.dlg.say(`${this.foe.nickname} JÁ ESTÁ COMENDO UMA FRUTA.`); }
    Audio2.select();
    this.listaFruta = { itens: tem, i: 0 };
  }

  updateListaFruta() {
    const L = this.listaFruta, n = L.itens.length;
    if (Input.consume("up")) { L.i = (L.i + n - 1) % n; Audio2.blip(); }
    if (Input.consume("down")) { L.i = (L.i + 1) % n; Audio2.blip(); }
    if (Input.consume("b")) { this.listaFruta = null; Audio2.cancel(); return; }
    if (!Input.consume("a")) return;
    const item = L.itens[L.i];
    this.listaFruta = null;
    this.st.items[item]--;
    if (this.st.items[item] <= 0) delete this.st.items[item];
    const alvo = this.centro();
    this.voaFruta = { item, x: MAO.x, y: MAO.y, tx: alvo.x, ty: alvo.y + 10, t: 0 };
    this.fase = "fruta";
    Audio2.tone(600, 0.05);
  }

  fase_fruta(dt) {
    const v = this.voaFruta; v.t += dt;
    const p = Math.min(1, v.t / 0.45);
    v.x = MAO.x + (v.tx - MAO.x) * p;
    v.y = MAO.y + (v.ty - MAO.y) * p - Math.sin(p * Math.PI) * 26;
    if (p < 1) return;
    this.voaFruta = null;
    Audio2.tone(880, 0.05); setTimeout(() => Audio2.tone(1100, 0.07), 90);
    if (v.item === "razz berry") this.fruta = "razz berry";
    if (v.item === "nanab berry") { this.calmo = 3; this.bicho.alvo = 0; }
    if (v.item === "pinap berry") this.pinap = true;
    for (let i = 0; i < 3; i++) this.estrelas.push({ x: v.tx + (i - 1) * 8, y: v.ty - 30, vx: 0, vy: -20, t: 0, vida: 0.8, coracao: true });
    this.fase = "pausa";
    this.dlg.say(FRUTAS[v.item].fala.replace("{MON}", this.foe.nickname), () => { this.fase = "mira"; });
  }

  sair() { if (this.saindo) return; this.saindo = true; this.fadeDir = 1; }

  // --------------------------------------------------------------- render
  /** onde está o meio do bicho (o centro do anel) */
  centro() {
    const img = this.imagem();
    const h = img ? img.h : 64;
    return { x: Math.round(120 + this.bicho.dx), y: Math.round(CHAO - h / 2 - this.bicho.pulo) };
  }

  imagem() {
    const f = this.foe;
    const anim = Assets.monAnim(f, false, this.t * 1000);
    const base = Assets.mon(f.species, f.seed);
    const img = anim || (base && Assets.comCor(base, f));
    if (!img) return null;
    let w = anim ? img.width : 64, h = anim ? img.height : 64;
    const cabe = Math.min(1, 88 / Math.max(w, h));
    w = Math.round(w * cabe); h = Math.round(h * cabe);
    // o ALFA é maior
    if (f.alfa) { w = Math.round(w * 1.25); h = Math.round(h * 1.25); }
    return { img, w, h, anim: !!anim };
  }

  render(ctx) {
    // céu e chão
    const g = ctx.createLinearGradient(0, 0, 0, 70);
    g.addColorStop(0, this.isGlitch ? "#2a1040" : "#86ccf0"); g.addColorStop(1, this.isGlitch ? "#120820" : "#d8f0f8");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 70);
    ctx.fillStyle = this.isGlitch ? "#24123a" : "#7cc864"; ctx.fillRect(0, 70, W, H - 70);
    ctx.fillStyle = this.isGlitch ? "#2e1848" : "#6cb854";
    for (let i = 0; i < 18; i++) ctx.fillRect((i * 53) % 232, 74 + (i * 29) % 80, 6, 2);
    // a grama alta lá no fundo
    ctx.fillStyle = this.isGlitch ? "#3a1d5c" : "#4f9a40";
    for (let x = 0; x < W; x += 6) { const h = 6 + ((x * 7) % 5); ctx.fillRect(x, 70 - h + 2, 4, h); }
    // a plataforma
    ctx.fillStyle = this.isGlitch ? "#3a1d5c" : "#a2dc7e";
    ctx.beginPath(); ctx.ellipse(120 + this.bicho.dx * 0, CHAO, 62, 12, 0, 0, Math.PI * 2); ctx.fill();
    // a sombra
    const im = this.imagem();
    const c = this.centro();
    if (this.bicho.alpha > 0 && im) {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      const s = Math.max(0.3, 1 - this.bicho.pulo / 40) * this.bicho.escala;
      ctx.beginPath(); ctx.ellipse(c.x, CHAO, im.w * 0.32 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    // o bicho
    if (im && this.bicho.alpha > 0 && this.bicho.escala > 0) {
      const e = this.bicho.escala, w = Math.max(1, Math.round(im.w * e)), h = Math.max(1, Math.round(im.h * e));
      const bob = im.anim || this.fase !== "mira" ? 0 : Math.round(Math.sin(this.t * 3) * 1.5);
      const x = c.x - Math.round(w / 2), y = Math.round(CHAO - this.bicho.pulo - h + bob - (1 - e) * 20);
      ctx.globalAlpha = this.bicho.alpha;
      const src = w < im.img.width || h < im.img.height ? reduzido(im.img, w, h) : im.img;
      ctx.drawImage(src, x, y, w, h);
      if (this.fase === "suga") { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(1, this.bola.t * 3); ctx.drawImage(src, x, y, w, h); ctx.globalCompositeOperation = "source-over"; }
      ctx.globalAlpha = 1;
    }
    // a noite lá fora vale aqui (o anel e a bola ficam por cima, pra enxergar)
    if (!this.isGlitch && temCeu(DB.MAPS?.[this.st.player?.map])) {
      const noturno = veu();
      if (noturno.alpha > 0) fade(ctx, noturno.alpha, noturno.cor);
    }
    // O ANEL
    if (this.fase === "mira" && im && !this.dlg.active && !this.listaFruta) {
      const R = this.raioAlvo();
      const cor = CORES[this.dificuldade()];
      ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = cor; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(2, R * this.raioAnel), 0, Math.PI * 2); ctx.stroke();
    }
    // A MIRA
    if (this.fase === "mira" && this.mira && !this.dlg.active && !this.listaFruta) {
      const mx = Math.round(this.mira.x), my = Math.round(this.mira.y);
      const dentro = Math.hypot(mx - c.x, my - c.y) <= this.raioAlvo();
      ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx + 0.5, my + 0.5, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = dentro ? "#ffffff" : "#ff5050"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(mx + 0.5, my + 0.5, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = dentro ? "#ffffff" : "#ff5050";
      ctx.fillRect(mx - 9, my, 5, 1); ctx.fillRect(mx + 5, my, 5, 1);
      ctx.fillRect(mx, my - 9, 1, 5); ctx.fillRect(mx, my + 5, 1, 5);
    }
    // a fruta voando
    if (this.voaFruta) this.desenharFruta(ctx, this.voaFruta.item, this.voaFruta.x, this.voaFruta.y);
    // a bola
    const b = this.bola;
    if (b) {
      let ang = b.gira || 0;
      if (this.fase === "chacoalha") { const k = (b.t % 0.75) / 0.75; ang = b.feitos > 0 && k < 0.4 ? Math.sin(k / 0.4 * Math.PI * 2) * 0.5 : 0; }
      if (this.fase === "suga" || this.fase === "cai" || this.fase === "pegou") ang = 0;
      ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); ctx.rotate(ang);
      desenharItem(ctx, b.item, -8, -8);
      ctx.restore();
      if (this.fase === "pegou") { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(this.t * 10); drawText(ctx, "★", Math.round(b.x) - 3, Math.round(b.y) - 20, "#ffd84a"); ctx.globalAlpha = 1; }
      // a nota do arremesso
      if (this.fase !== "voo" && b.nota > 0 && b.t < 1.2 && (this.fase === "suga" || this.fase === "cai")) {
        const n = NOTAS[b.nota];
        drawText(ctx, n.nome, 120 - n.nome.length * 3, 14, n.cor);
      }
    }
    for (const e of this.estrelas) {
      ctx.globalAlpha = Math.max(0, 1 - e.t / e.vida);
      drawText(ctx, e.coracao ? "♥" : "★", Math.round(e.x) - 3, Math.round(e.y) - 4, e.coracao ? "#ff6a9a" : "#ffd84a");
    }
    ctx.globalAlpha = 1;
    this.hud(ctx);
    if (this.listaFruta) this.drawListaFruta(ctx);
    this.dlg.render(ctx);
    if (this.fadeA > 0) fade(ctx, this.fadeA);
  }

  desenharFruta(ctx, item, x, y) { desenharItem(ctx, item, Math.round(x) - 8, Math.round(y) - 8); }

  hud(ctx) {
    const f = this.foe;
    // o nome, em cima
    const gen = f.genero === "M" ? " ♂" : f.genero === "F" ? " ♀" : "";
    const nome = `${f.nickname}${gen}  NV${f.level}${f.alfa ? "  ALFA" : ""}${f.shiny ? "  ★" : ""}`;
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, 0, W, 12);
    drawText(ctx, nome, 4, 2, f.shiny ? "#ffd84a" : "#ffffff", { maxChars: 30 });
    const c = this.st.flags.comboLG;
    if (c?.especie === f.species && c.n >= 1) drawText(ctx, `COMBO ${c.n}`, W - 52, 2, "#ffd84a");
    if (this.fase !== "mira" || this.dlg.active) return;
    // a mão com a bola
    desenharItem(ctx, this.bolaAtual.item, MAO.x - 8, MAO.y - 8);
    // embaixo: a bola, a fruta e os botões
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, H - 23, W, 23);
    const bola = this.bolaAtual, q = this.st.items[bola.item] || 0;
    drawText(ctx, `SHIFT ← ${bola.label} x${q} →`, 4, H - 21, q ? "#ffffff" : "#ff8a8a", { maxChars: 27 });
    const fr = this.fruta ? FRUTAS[this.fruta].nome : this.calmo > 0 ? "NANAB" : this.pinap ? "PINAP" : null;
    drawText(ctx, fr ? `▲ ${fr}` : "▲ FRUTA", 172, H - 21, fr ? "#ffd84a" : "#ffffff");
    drawText(ctx, "SETAS MIRA   T ATIRA   X/B FOGE", 4, H - 11, "#c8c8c8");
  }

  drawListaFruta(ctx) {
    const L = this.listaFruta, h = L.itens.length * LINE_H + 18;
    panel(ctx, 120, H - h - 26, 116, h);
    drawText(ctx, "QUAL FRUTA?", 128, H - h - 22, PAL.ink2);
    L.itens.forEach((it, i) => {
      const y = H - h - 11 + i * LINE_H;
      if (i === L.i) cursor(ctx, 126, y);
      drawText(ctx, `${FRUTAS[it].nome} x${this.st.items[it] || 0}`, 134, y, PAL.ink);
    });
  }
}
