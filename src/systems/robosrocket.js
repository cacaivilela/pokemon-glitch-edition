// A LUTA CONTRA OS ROBÔS DA EQUIPE ROCKET (src/data/robos-rocket.js), sempre em
// TEMPO REAL e no próprio mapa — mesmo com a batalha no modo de turnos:
//
//   1 2 3 4   quem te segue usa aquele golpe (K repete o último)
//   andar     é o jeito de DESVIAR: o robô marca no chão, em vermelho, onde vai
//             bater; quem estiver lá dentro quando acender apanha
//
// Chegou perto do robô: a JESSIE e o JAMES falam o lema, e começa. O robô é
// um CHEFE: a barra de vida dele fica no alto da tela; com metade da vida ele
// fica BRAVO (ataca mais rápido). Caiu a vida dele: explode, e a EQUIPE ROCKET
// DECOLA DE NOVO. Caiu a sua equipe: o apagão de sempre, e o robô fica lá.
import { DB } from "../data/index.js";
import { ROBOS_ROCKET, FIM_ROBO } from "../data/robos-rocket.js";
import { Audio2 } from "../core/audio.js";
import { Input } from "../core/input.js";
import { drawText, bar, hpColor } from "../core/gfx.js";
import { pedirModelo, desenharModelo, acender } from "../core/modelo3d.js";
import { pedirRobo, animarRobo } from "../core/robos3d.js";
import { calcDamage, accuracyCheck, newStages } from "./battle-engine.js";
import { createMon, gainXp, xpYieldFor } from "./mon.js";
import { fatorDano } from "./dificuldade.js";

const TILE = 16, W = 240, H = 160;
const BATE = 0.3;                                  // o seu golpe acerta esse tempo depois de sair
const recarga = (mv) => (mv.category === "status" ? 3 : 1 + (mv.power || 40) / 55);
const alcance = (mv) => (mv.category === "especial" ? 6 : mv.category === "status" ? 4 : 3);

// O QUE OS CHEFES FAZEM. Cada ataque marca ZONAS no chão (círculo ou faixa),
// pisca `aviso` segundos e aí bate com o golpe `golpe` em quem estiver dentro.
//   alvo: "voce" (onde você está), "ele" (em volta dele), "linha" (dele até você)
const ATAQUES = {
  soco:      { nome: "SOCO DE FERRO",     golpe: "socometeoro",  aviso: 0.9, alvo: "voce", r: 1.6 },
  garras:    { nome: "GARRAS GIGANTES",   golpe: "socometeoro",  aviso: 0.9, alvo: "voce", r: 1.9 },
  garra:     { nome: "GARRA DE DRAGÃO",   golpe: "caudadedragao", aviso: 0.6, alvo: "voce", r: 1.3 },
  pisao:     { nome: "PISÃO",             golpe: "pisotear",     aviso: 1.0, alvo: "ele",  r: 3.0 },
  terremoto: { nome: "TERREMOTO",         golpe: "terremoto",    aviso: 1.2, alvo: "ele",  r: 3.8 },
  onda:      { nome: "ONDA GIGANTE",      golpe: "golpeaquatico", aviso: 1.2, alvo: "ele", r: 3.6 },
  laser:     { nome: "LASER ROCKET",      golpe: "hiperraio",    aviso: 1.1, alvo: "linha", larg: 1.0, comp: 14 },
  jato:      { nome: "JATO D'ÁGUA",       golpe: "hidrobomba",   aviso: 1.0, alvo: "linha", larg: 1.2, comp: 12 },
  investida: { nome: "INVESTIDA DRAGÃO",  golpe: "investidadragao", aviso: 0.8, alvo: "linha", larg: 1.4, comp: 7, corre: true },
  misseis:   { nome: "MÍSSEIS ROCKET",    golpe: "bombadelodo",  aviso: 1.3, alvo: "chuva", r: 1.2, n: 5 },
};

const posJogador = (ow) => {
  const p = ow.st.player, s = ow.sub && ow.subMapa === p.map ? ow.sub : { x: 0, y: 0 };
  return { x: p.x + s.x / TILE, y: p.y + s.y / TILE };
};
const nomeModelo = (c) => (typeof c.modelo === "string" ? c.modelo : c.modelo.nome);
const texto = (R, x, y, t, cor = "#ffffff", vida = 0.9) => R.textos.push({ x, y, t, cor, vida, v: vida });

/** o robô deste mapa que ainda não foi destruído */
const roboAqui = (ow) => ROBOS_ROCKET.find((r) => r.mapa === ow.st.player.map && !ow.st.flags?.[`robo_${r.id}`]);

/** está lutando com um robô agora? */
export const emLutaRobo = (ow) => !!ow.robo?.ativo;
/** há um robô neste mapa (parado esperando, ou lutando)? os selvagens não nascem */
export const temRobo = (ow) => !!ow.robo;

function montar(ow, R0) {
  const st = ow.st;
  const chefes = R0.chefes.map((c) => {
    if (typeof c.modelo === "string") pedirRobo(c.modelo);
    else pedirModelo(c.modelo.nome, c.modelo.glb, null, { draco: true });
    const mon = createMon(c.especie, R0.nivel + (c.nivelMais || 0));
    const base = DB.SPECIES[c.especie]?.types || ["NORMAL"];
    if (c.robo) { mon.types = ["AÇO", ...base.filter((t) => t !== "AÇO")].slice(0, 2); mon.nickname = c.nome; }
    mon.maxHp = mon.hp = Math.round(mon.maxHp * c.hpVezes);
    return { c, mon, x: R0.x + (c.dx || 0), y: R0.y + (c.dy || 0), ang: 0, t: Math.random() * 3,
             estado: "parado", cd: 1.5, atk: null, flash: 0, st: newStages(), bravo: false, morre: null };
  });
  return { def: R0, mapa: st.player.map, chefes, ativo: false, falando: false, textos: [], fogo: [],
           sel: 0, cd: new WeakMap(), stJ: newStages(), golpe: null, fim: null };
}

/** trocou de mapa: a luta acaba e o robô volta inteiro da próxima vez */
export function largarRobo(ow) {
  if (ow.robo) for (const b of ow.robo.chefes) acender(nomeModelo(b.c), 0, 0);
  ow.robo = null;
}

const cdDe = (R, mon) => { let c = R.cd.get(mon); if (!c) R.cd.set(mon, (c = [0, 0, 0, 0])); return c; };
const vivos = (R) => R.chefes.filter((b) => b.mon.hp > 0 && !b.morre);

/** K (ou 1-4): quem te segue bate no chefe mais perto. false = não tem luta */
export function atacarRobo(ow) {
  const R = ow.robo;
  if (!R?.ativo || R.fim) return false;
  const mon = ow.quemSegue();
  if (!mon || ow.compaAtaque || ow.st.surfando || ow.st.voando) return true;
  let i = R.sel;
  if (!mon.moves[i]) i = R.sel = 0;
  const g = mon.moves[i], mv = g && DB.MOVES[g.id];
  if (!mv) return true;
  const cd = cdDe(R, mon);
  if (cd[i] > 0) { Audio2.bump(); return true; }
  if (g.pp <= 0) { ow.avisar(`${mv.name} ESTÁ SEM PP!`); Audio2.bump(); return true; }
  const p = posJogador(ow);
  const alvo = vivos(R).map((b) => [b, Math.hypot(b.x - p.x, b.y - p.y) - b.c.raio]).sort((a, b) => a[1] - b[1])[0];
  if (!alvo || alvo[1] > alcance(mv)) { ow.avisar("CHEGUE MAIS PERTO DO ROBÔ!"); return true; }
  const b = alvo[0];
  g.pp--;
  cd[i] = recarga(mv);
  const dx = b.x - p.x, dy = b.y - p.y;
  ow.st.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  if (ow.compa) ow.compaAtacar();
  texto(R, p.x, p.y - 1.4, mv.name, "#c0e0ff", 0.8);
  R.golpe = { t: 0, mon, g: g.id, alvo: b };
  return true;
}

function bater(ow, R, user, target, id, uSt, tSt, x, y, meu, b) {
  const mv = DB.MOVES[id];
  if (!mv || user.hp <= 0 || target.hp <= 0) return;
  if (meu && !accuracyCheck(id, uSt, tSt)) return void texto(R, x, y - 2, "ERROU!", "#c0c0c0");
  if (mv.category === "status") return void texto(R, x, y - 2, "NÃO FEZ NADA NO ROBÔ!", "#a0a0b0");
  const res = calcDamage(user, target, id, uSt, tSt, null);
  if (res.eff === 0) return void texto(R, x, y - 2, "NÃO AFETA!", "#a0a0b0");
  const dano = Math.max(1, Math.round(res.dmg * fatorDano(meu)));
  target.hp = Math.max(0, target.hp - dano);
  Audio2.hit();
  if (meu) b.flash = 0.25; else ow.tremor = Math.max(ow.tremor || 0, 0.35);
  texto(R, x, y - 2, `-${dano}`, res.crit ? "#ffe060" : meu ? "#ffffff" : "#ff8080");
  if (res.eff > 1) texto(R, x, y - 2.8, "SUPER EFETIVO!", "#ff9040", 1);
  else if (res.eff < 1) texto(R, x, y - 2.8, "NÃO FOI MUITO EFETIVO", "#a0a0b0", 1);
}

/** o chefe escolhe um ataque e marca as zonas no chão */
function comecarAtaque(ow, R, b) {
  const id = b.c.ataques[Math.floor(Math.random() * b.c.ataques.length)], A = ATAQUES[id];
  const p = posJogador(ow), zonas = [];
  if (A.alvo === "voce") zonas.push({ x: p.x, y: p.y, r: A.r });
  else if (A.alvo === "ele") zonas.push({ x: b.x, y: b.y, r: A.r });
  else if (A.alvo === "chuva") {
    zonas.push({ x: p.x, y: p.y, r: A.r });
    for (let k = 1; k < A.n; k++) { const a = Math.random() * Math.PI * 2, d = 1.5 + Math.random() * 2.5; zonas.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: A.r }); }
  } else {
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
    zonas.push({ linha: true, x0: b.x, y0: b.y, x1: b.x + dx / d * A.comp, y1: b.y + dy / d * A.comp, larg: A.larg });
  }
  b.atk = { id, A, zonas, t: 0, aviso: A.aviso * (b.bravo ? 0.8 : 1), bateu: false };
  b.estado = "carrega";
  texto(R, b.x, b.y - b.c.altura / TILE - 0.6, A.nome, "#ff6060", 1.1);
  Audio2.tone(180, 0.12, "sawtooth", 0.3);
}

const dentro = (z, x, y) => {
  if (!z.linha) return Math.hypot(x - z.x, y - z.y) <= z.r;
  const vx = z.x1 - z.x0, vy = z.y1 - z.y0, L2 = vx * vx + vy * vy || 1;
  const k = Math.max(0, Math.min(1, ((x - z.x0) * vx + (y - z.y0) * vy) / L2));
  return Math.hypot(x - (z.x0 + vx * k), y - (z.y0 + vy * k)) <= z.larg / 2 + 0.3;
};

function andarChefe(ow, R, b, dt, mine) {
  b.t += dt;
  b.flash = Math.max(0, b.flash - dt);
  const p = posJogador(ow);
  if (b.morre) return;
  if (!b.bravo && b.mon.hp <= b.mon.maxHp / 2) {
    b.bravo = true;
    texto(R, b.x, b.y - b.c.altura / TILE, `${b.c.nome} FICOU BRAVO!`, "#ff4040", 1.6);
    Audio2.tone(110, 0.3, "sawtooth", 0.35);
  }
  const quer = Math.atan2(p.x - b.x, p.y - b.y);
  let dif = quer - b.ang;
  while (dif > Math.PI) dif -= Math.PI * 2;
  while (dif < -Math.PI) dif += Math.PI * 2;
  if (!b.atk || b.atk.t < b.atk.aviso * 0.5) b.ang += dif * Math.min(1, dt * 4);
  if (b.atk) {
    const a = b.atk;
    a.t += dt;
    // a INVESTIDA: ele corre pela faixa na hora de bater
    if (a.A.corre && a.t >= a.aviso && a.t < a.aviso + 0.35) {
      const z = a.zonas[0], k = Math.min(1, (a.t - a.aviso) / 0.35);
      b.x = z.x0 + (z.x1 - z.x0) * k; b.y = z.y0 + (z.y1 - z.y0) * k;
    }
    if (!a.bateu && a.t >= a.aviso) {
      a.bateu = true;
      b.estado = "bate";
      ow.tremor = Math.max(ow.tremor || 0, 0.2);
      Audio2.tone(90, 0.2, "square", 0.4);
      for (const z of a.zonas) R.fogo.push({ x: z.linha ? (z.x0 + z.x1) / 2 : z.x, y: z.linha ? (z.y0 + z.y1) / 2 : z.y, t: 0, r: z.r || 1, z });
      if (a.zonas.some((z) => dentro(z, p.x, p.y))) bater(ow, R, b.mon, mine, a.A.golpe, b.st, R.stJ, p.x, p.y, false, b);
      else texto(R, p.x, p.y - 1.2, "DESVIOU!", "#80f0ff");
    }
    if (a.t >= a.aviso + 0.6) { b.atk = null; b.estado = "parado"; b.cd = (1.2 + Math.random()) * (b.bravo ? 0.65 : 1); }
    return;
  }
  // anda até você (o submarino só pela água)
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 0.01;
  if (d > b.c.perto + b.c.raio) {
    const v = b.c.velocidade * (b.bravo ? 1.3 : 1) * dt;
    const nx = b.x + dx / d * v, ny = b.y + dy / d * v;
    const pode = (x, y) => !b.c.agua || ow.tagAt(Math.round(x), Math.round(y)) === DB.TAG.WATER;
    if (pode(nx, b.y)) b.x = nx;
    if (pode(b.x, ny)) b.y = ny;
    b.estado = "anda";
  } else b.estado = "parado";
  b.cd -= dt;
  if (b.cd <= 0 && d < 9) comecarAtaque(ow, R, b);
}

/** todo quadro: o robô parado esperando, a conversa e a luta */
export function andarRobo(ow, dt) {
  const st = ow.st;
  if (ow.robo && ow.robo.mapa !== st.player.map) largarRobo(ow);
  if (!ow.robo) {
    const R0 = roboAqui(ow);
    if (!R0) return;
    ow.robo = montar(ow, R0);
  }
  const R = ow.robo;
  for (const b of R.chefes) { b.t += R.ativo ? 0 : dt; }
  for (const t of R.textos) t.v -= dt;
  R.textos = R.textos.filter((t) => t.v > 0);
  for (const f of R.fogo) f.t += dt;
  R.fogo = R.fogo.filter((f) => f.t < 0.5);
  if (R.fim) return andarFim(ow, R, dt);
  const p = posJogador(ow);
  // ESPERANDO: chegou perto, a Rocket fala o lema e a luta começa
  if (!R.ativo) {
    if (R.falando || ow.dlg.active || ow.menu || st.surfando || st.voando) return;
    if (Math.hypot(p.x - R.def.x, p.y - R.def.y) > R.def.chega) return;
    if (!ow.quemSegue()) return void ow.avisar("A EQUIPE ROCKET ESTÁ AQUI! CURE SEUS POKÉMON ANTES!");
    R.falando = true;
    ow.selvagens = [];
    Audio2.tone(392, 0.1); Audio2.tone(523, 0.15);
    const dica = st.flags?.roboDica ? [] : ["(1 2 3 4: SEU POKÉMON ATACA. ANDE PRA FUGIR DO VERMELHO NO CHÃO!)"];
    ow.dlg.say([...R.def.falas, ...dica], () => {
      (st.flags ||= {}).roboDica = true;
      R.falando = false;
      R.ativo = true;
      for (const b of R.chefes) b.cd = 1.2;
    });
    return;
  }
  if (ow.dlg.active) return;
  // as teclas: 1-4 atacam
  for (let i = 0; i < 4; i++) if (Input.consomeTecla(`Digit${i + 1}`)) { R.sel = i; atacarRobo(ow); }
  for (const m of st.party) { const c = R.cd.get(m); if (c) for (let i = 0; i < 4; i++) c[i] = Math.max(0, c[i] - dt); }
  if (R.golpe) {
    R.golpe.t += dt;
    if (R.golpe.t >= BATE) {
      const G = R.golpe, b = G.alvo; R.golpe = null;
      if (b.mon.hp > 0 && !b.morre) bater(ow, R, G.mon, b.mon, G.g, R.stJ, b.st, b.x, b.y - b.c.altura / TILE * 0.5, true, b);
    }
  }
  const mine = ow.quemSegue();
  if (!mine) { largarRobo(ow); return void ow.equipeCaiuNoMapa(); }
  const hpAntes = mine.hp;
  for (const b of R.chefes) {
    if (b.mon.hp <= 0 && !b.morre) {
      b.morre = { t: 0 };
      b.atk = null;
      texto(R, b.x, b.y - b.c.altura / TILE, b.c.robo ? `${b.c.nome} QUEBROU!` : `${b.c.nome} DESMAIOU!`, "#ffe060", 1.6);
      Audio2.tone(70, 0.6, "sawtooth", 0.4);
    }
    if (b.morre) {
      b.morre.t += dt;
      // o robô solta fumaça e explosões; o Pokémon vivo volta pra bola
      if (b.c.robo && Math.random() < dt * 14) R.fogo.push({ x: b.x + (Math.random() - 0.5) * 2.5, y: b.y - Math.random() * b.c.altura / TILE, t: 0, r: 0.6 + Math.random() * 0.8 });
      if (b.c.robo) ow.tremor = Math.max(ow.tremor || 0, 0.15);
      continue;
    }
    andarChefe(ow, R, b, dt, mine);
  }
  if (hpAntes > 0 && mine.hp <= 0) {
    texto(R, p.x, p.y - 1.4, `${mine.nickname} DESMAIOU!`, "#ff8080", 1.3);
    Audio2.tone(140, 0.25, "square", 0.4);
    const prox = ow.quemSegue();
    if (prox) ow.avisar(`VAI, ${prox.nickname}!`);
  }
  // todos caíram (e a explosão já andou um pouco): a vitória
  if (R.chefes.every((b) => b.morre && b.morre.t > 1.4)) comecarFim(ow, R);
}

function comecarFim(ow, R) {
  const st = ow.st;
  R.fim = { t: 0, estrela: 0 };
  (st.flags ||= {})[`robo_${R.def.id}`] = true;
  // EXP pra equipe toda (como um treinador), e o prêmio
  const xp = R.chefes.reduce((s, b) => s + Math.floor(xpYieldFor(b.mon) * 2.5), 0);
  const falas = [...FIM_ROBO];
  for (const m of st.party.filter((m) => m.hp > 0)) {
    for (const ev of gainXp(m, xp)) {
      if (ev.type === "level") falas.push(`${m.nickname} SUBIU PARA O NÍVEL ${ev.level}!`);
      if (ev.type === "move") falas.push(`${m.nickname} APRENDEU ${DB.MOVES[ev.id].name}!`);
    }
  }
  st.money = (st.money || 0) + R.def.premio;
  falas.push(`VOCÊ DESTRUIU O ${R.def.nome}! GANHOU $${R.def.premio}!`);
  Audio2.heal();
  R.fim.falas = falas;
}

function andarFim(ow, R, dt) {
  const F = R.fim;
  F.t += dt;
  // a estrelinha da Rocket voando pro céu, e aí as falas
  if (F.t > 1.6 && !F.falou) {
    F.falou = true;
    ow.dlg.say(F.falas, () => { largarRobo(ow); ow.game.autosave?.(); ow.rodarEvolucao?.(); });
    Audio2.tone(1046, 0.08); Audio2.tone(1318, 0.12);
  }
}

// ——— O DESENHO ———

/** os chefes entram na fila dos atores (frente/atrás certo) */
export function atoresDoRobo(ow, actors, ctx, cx, cy) {
  const R = ow.robo;
  if (!R || R.fim) return;
  for (const b of R.chefes) {
    if (b.morre && b.morre.t > 1.3) continue;
    actors.push({ x: b.x, y: b.y, semSombra: true, draw: (c = ctx) => desenharChefe(ow, c, b, cx, cy) });
  }
}

function desenharChefe(ow, ctx, b, cx, cy) {
  const X = Math.round(b.x * TILE - cx + 8), Y = Math.round(b.y * TILE - cy + 12);
  const nome = nomeModelo(b.c);
  // a sombra
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(X, Y, b.c.raio * TILE * 0.9, b.c.raio * TILE * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  // a cor: branco apanhando, vermelho carregando o golpe, vermelho fraco bravo, preto morrendo
  const a = b.atk;
  if (b.flash > 0) acender(nome, 0xffffff, 0.9);
  else if (b.morre) acender(nome, 0x200000, 0.6 + Math.sin(b.morre.t * 30) * 0.3);
  else if (a && !a.bateu) acender(nome, 0xff2020, 0.25 + 0.35 * (Math.floor(a.t * 10) % 2));
  else if (b.bravo) acender(nome, 0x801010, 0.2 + Math.sin(b.t * 6) * 0.1);
  else acender(nome, 0, 0);
  const k = a ? Math.min(1, a.t / Math.max(0.01, a.aviso)) : 0;
  const treme = b.morre ? Math.round((Math.random() - 0.5) * 4) : 0;
  const boia = b.c.agua ? Math.sin(b.t * 1.6) * 2 : b.estado === "anda" && b.c.robo ? Math.abs(Math.sin(b.t * 6)) : 0;
  const robo = typeof b.c.modelo === "string";
  desenharModelo(ctx, nome, X + treme, Y, { altura: b.c.altura, angulo: b.ang, boia, t: b.t,
    antes: robo ? (o, t) => animarRobo(nome, o, t, b.estado, k) : null });
}

/** por cima de tudo: as zonas vermelhas, as explosões, os números e as barras */
export function desenharRobo(ow, ctx, cx, cy) {
  const R = ow.robo;
  if (!R) return;
  const sx = (x) => x * TILE - cx + 8, sy = (y) => y * TILE - cy + 8;
  // as ZONAS de aviso, piscando cada vez mais rápido
  for (const b of R.chefes) {
    const a = b.atk;
    if (!a || a.bateu) continue;
    const k = a.t / a.aviso, on = Math.floor(a.t * (6 + k * 14)) % 2;
    ctx.fillStyle = `rgba(255,40,40,${on ? 0.42 : 0.22})`;
    ctx.strokeStyle = "rgba(255,230,120,0.9)";
    for (const z of a.zonas) {
      ctx.beginPath();
      if (z.linha) {
        const ang = Math.atan2(z.y1 - z.y0, z.x1 - z.x0), L = Math.hypot(z.x1 - z.x0, z.y1 - z.y0) * TILE;
        ctx.save(); ctx.translate(sx(z.x0), sy(z.y0)); ctx.rotate(ang);
        ctx.rect(0, -z.larg * TILE / 2, L, z.larg * TILE); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        ctx.ellipse(sx(z.x), sy(z.y), z.r * TILE, z.r * TILE * 0.75, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // o círculo de dentro crescendo até a borda = a hora de bater
        ctx.beginPath(); ctx.ellipse(sx(z.x), sy(z.y), z.r * TILE * k, z.r * TILE * 0.75 * k, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  // o golpe batendo: o clarão e a fumaça
  for (const f of R.fogo) {
    const k = f.t / 0.5;
    if (f.z?.linha) {
      const z = f.z, ang = Math.atan2(z.y1 - z.y0, z.x1 - z.x0), L = Math.hypot(z.x1 - z.x0, z.y1 - z.y0) * TILE;
      ctx.save(); ctx.translate(sx(z.x0), sy(z.y0)); ctx.rotate(ang);
      ctx.fillStyle = `rgba(255,255,200,${1 - k})`; ctx.fillRect(0, -z.larg * TILE * 0.35, L, z.larg * TILE * 0.7);
      ctx.restore();
      continue;
    }
    ctx.fillStyle = k < 0.4 ? `rgba(255,240,140,${1 - k})` : `rgba(255,120,40,${1 - k})`;
    ctx.beginPath(); ctx.ellipse(sx(f.x), sy(f.y), f.r * TILE * (0.4 + k), f.r * TILE * (0.3 + k * 0.7), 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(70,70,80,${(1 - k) * 0.6})`;
    ctx.beginPath(); ctx.arc(sx(f.x), sy(f.y) - k * 14, f.r * 6 * (0.5 + k), 0, Math.PI * 2); ctx.fill();
  }
  for (const t of R.textos) {
    const k = 1 - t.v / t.vida, x = Math.round(sx(t.x) - t.t.length * 3), y = Math.round(t.y * TILE - cy - k * 10);
    drawText(ctx, t.t, x, y, t.cor);
  }
  // A EQUIPE ROCKET DECOLANDO: a estrelinha subindo e brilhando
  if (R.fim) {
    const k = Math.min(1, R.fim.t / 1.2), x = W / 2 + 40 * k, y = 110 - 100 * k;
    const brilha = R.fim.t > 1.2 && Math.floor(R.fim.t * 12) % 2;
    ctx.fillStyle = brilha ? "#ffffff" : "#ffe060";
    const s = R.fim.t > 1.2 ? 4 : 2;
    ctx.fillRect(Math.round(x) - s, Math.round(y), s * 2 + 1, 1);
    ctx.fillRect(Math.round(x), Math.round(y) - s, 1, s * 2 + 1);
    return;
  }
  if (!R.ativo) return;
  // as BARRAS DOS CHEFES no alto, com o R da Rocket
  vivosOuMorrendo(R).forEach((b, i) => {
    const y = 4 + i * 14, k = Math.max(0, b.mon.hp / b.mon.maxHp);
    ctx.fillStyle = "rgba(10,12,24,0.75)"; ctx.fillRect(30, y, 180, 12);
    ctx.fillStyle = b.c.robo ? "#d02030" : "#6040a0"; ctx.fillRect(31, y + 1, 10, 10);
    drawText(ctx, b.c.robo ? "R" : "M", 33, y + 2, "#ffffff");
    drawText(ctx, b.c.nome, 44, y + 1, b.bravo ? "#ff8080" : "#ffffff");
    bar(ctx, 44, y + 9, 162, 2, k, b.bravo ? "#ff4040" : "#f0a020");
  });
  // embaixo: o seu Pokémon e os golpes (como na LUTA NO MAPA)
  const mon = ow.quemSegue();
  if (!mon) return;
  const kk = Math.max(0, mon.hp / Math.max(1, mon.maxHp));
  ctx.fillStyle = "rgba(10,12,24,0.6)"; ctx.fillRect(4, H - 18, 92, 14);
  drawText(ctx, `${mon.nickname}`.slice(0, 14), 7, H - 17, "#ffffff");
  bar(ctx, 7, H - 8, 86, 2, kk, hpColor(kk));
  const cd = cdDe(R, mon);
  mon.moves.slice(0, 4).forEach((g, i) => {
    const mv = DB.MOVES[g.id], y = H - 52 + i * 12, x = W - 76;
    ctx.fillStyle = i === R.sel ? "rgba(232,168,32,0.85)" : "rgba(10,12,24,0.6)";
    ctx.fillRect(x, y, 72, 11);
    drawText(ctx, `${i + 1} ${String(mv?.name || "").slice(0, 9)}`, x + 3, y + 1, cd[i] > 0 ? "#8a8a98" : "#ffffff");
    if (cd[i] > 0 && mv) { ctx.fillStyle = "rgba(120,200,255,0.8)"; ctx.fillRect(x, y + 9, Math.round(72 * cd[i] / recarga(mv)), 2); }
  });
}
const vivosOuMorrendo = (R) => R.chefes.filter((b) => !(b.morre && b.morre.t > 1.3));
