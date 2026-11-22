// OS ROBÔS DA EQUIPE ROCKET EM 3D (pedido do CAIO, nov/2026: "os robôs que a
// Jessie e o James fazem", com as figuras do desenho que ele salvou). Não são
// modelos baixados: cada um é montado AQUI, peça por peça, com o three.js —
// caixa, cilindro, cone — e de facetas retas (flatShading), como placa de lata.
// O pé fica no y = 0 e a frente olha pro +z (pra você, na câmera do mapa).
//
//   MEGA-MEGA-MEOWTH   o do XY: lata bege, rebites, óculos azuis, moeda na
//                      testa, garras redondas, R no peito, esteira de tanque
//   KANGASKHAN ROBÔ    placas marrons, barriga creme, capacete cinza, mãos
//                      brancas de garra, espinhos no rabo, o JIPE vermelho embaixo
//   SUBMARINO GYARADOS gomos azuis, janelas amarelas, casco creme, boca
//                      aberta com o farol, crista, hélice vermelha no rabo
//
// As peças que mexem têm nome (getObjectByName) e quem mexe é `animarRobo`.
import { registrarModelo } from "./modelo3d.js";

function kit(THREE) {
  const mat = (cor, extra = {}) => new THREE.MeshStandardMaterial({ color: cor, flatShading: true, roughness: 0.45, metalness: 0.25, ...extra });
  const malha = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
  const caixa = (w, h, d, m, x, y, z) => malha(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cil = (r1, r2, h, m, x, y, z, lados = 10) => malha(new THREE.CylinderGeometry(r1, r2, h, lados), m, x, y, z);
  const bola = (r, m, x, y, z, lados = 8) => malha(new THREE.SphereGeometry(r, lados, Math.max(4, lados >> 1)), m, x, y, z);
  const cone = (r, h, m, x, y, z, lados = 4) => malha(new THREE.ConeGeometry(r, h, lados), m, x, y, z);
  const grupo = (nome, x = 0, y = 0, z = 0, ...filhos) => { const g = new THREE.Group(); g.name = nome; g.position.set(x, y, z); for (const f of filhos) g.add(f); return g; };
  // o R da Rocket, desenhado numa tela e colado como plaquinha
  const placaR = (w, h, fundo = null, cor = "#d02030") => {
    const cv = document.createElement("canvas");
    cv.width = 32; cv.height = 32;
    const c = cv.getContext("2d");
    if (fundo) { c.fillStyle = fundo; c.fillRect(0, 0, 32, 32); }
    c.fillStyle = cor;
    c.font = "bold 30px sans-serif";
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("R", 16, 18);
    const tx = new THREE.CanvasTexture(cv);
    tx.magFilter = THREE.NearestFilter;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, transparent: !fundo, roughness: 0.6 }));
  };
  return { mat, malha, caixa, cil, bola, cone, grupo, placaR };
}

/** MEGA-MEGA-MEOWTH (o robô do XY) */
function megaMegaMeowth(THREE) {
  const K = kit(THREE), { mat, caixa, cil, bola, cone, grupo } = K;
  const lata = mat(0xdccfae), lataEsc = mat(0xb8a988), cinza = mat(0x8c9098, { metalness: 0.6 }),
    escuro = mat(0x3a3a44), marrom = mat(0x9a6440), marromEsc = mat(0x5e3a24), azul = mat(0x68d0f0, { emissive: 0x103040 }),
    ouro = mat(0xf0c030, { metalness: 0.7, emissive: 0x302000 }), preto = mat(0x2a2224), branco = mat(0xf2f2f2);
  const R = new THREE.Group();
  // A ESTEIRA: dois blocos marrons com as rodas aparecendo dos lados
  for (const lado of [-1, 1]) {
    const e = grupo("esteira" + (lado < 0 ? "E" : "D"), lado * 1.25, 0, 0);
    e.add(caixa(0.9, 0.9, 2.8, marrom, 0, 0.5, 0));
    e.add(caixa(0.95, 0.25, 2.9, cinza, 0, 0.12, 0));
    for (let i = 0; i < 4; i++) {
      const roda = cil(0.3, 0.3, 0.2, escuro, lado * 0.5, 0.45, -1 + i * 0.66, 8);
      roda.rotation.z = Math.PI / 2;
      e.add(roda);
    }
    // os gomos da esteira (eles andam: `animarRobo`)
    const gomos = grupo("gomos" + (lado < 0 ? "E" : "D"));
    for (let i = 0; i < 9; i++) gomos.add(caixa(0.92, 0.06, 0.12, marromEsc, 0, 0.97, -1.3 + i * 0.32));
    e.add(gomos);
    R.add(e);
  }
  // o quadril entre as esteiras
  R.add(caixa(1.6, 0.6, 1.3, escuro, 0, 0.8, 0));
  R.add(cil(0.7, 0.85, 0.4, cinza, 0, 1.2, 0));
  // O CORPO de lata com o R no peito
  const corpo = grupo("corpo", 0, 0, 0);
  corpo.add(caixa(2.0, 1.5, 1.4, lata, 0, 2.05, 0));
  corpo.add(caixa(1.7, 0.25, 1.2, lataEsc, 0, 1.3, 0));
  const r = K.placaR(0.8, 0.8);
  r.position.set(0, 2.1, 0.71);
  corpo.add(r);
  // rebites
  for (const [x, y] of [[-0.85, 2.65], [0.85, 2.65], [-0.85, 1.45], [0.85, 1.45], [-0.85, 2.05], [0.85, 2.05]]) corpo.add(bola(0.06, cinza, x, y, 0.72, 4));
  R.add(corpo);
  // A CABEÇA: caixa grande de lata, boca de grade, óculos, moeda, orelhas e bigodes
  const cab = grupo("cabeca", 0, 2.8, 0);
  cab.add(caixa(2.3, 1.5, 1.6, lata, 0, 0.75, 0));
  cab.add(caixa(2.1, 0.2, 1.5, lataEsc, 0, 0.05, 0));
  // a boca: um buraco escuro com dentinhos
  cab.add(caixa(1.3, 0.45, 0.1, preto, 0, 0.38, 0.8));
  for (const x of [-0.45, 0.45]) { const d = cone(0.09, 0.22, branco, x, 0.5, 0.86, 4); d.rotation.x = Math.PI; cab.add(d); }
  for (const x of [-0.15, 0.15]) cab.add(cone(0.08, 0.2, branco, x, 0.24, 0.86, 4));
  // os óculos azuis com a armação cinza
  const oculos = grupo("oculos", 0, 1.0, 0.82);
  for (const x of [-0.45, 0.45]) {
    const aro = cil(0.36, 0.36, 0.12, cinza, x, 0, 0, 8); aro.rotation.x = Math.PI / 2; oculos.add(aro);
    const lente = cil(0.28, 0.28, 0.14, azul, x, 0, 0.02, 8); lente.rotation.x = Math.PI / 2; oculos.add(lente);
  }
  oculos.add(caixa(0.3, 0.08, 0.08, cinza, 0, 0.05, 0));
  cab.add(oculos);
  // a MOEDA na testa
  const moeda = cil(0.24, 0.24, 0.08, ouro, 0, 1.38, 0.78, 10); moeda.rotation.x = Math.PI / 2; cab.add(moeda);
  // as orelhas pontudas (fora preto, dentro marrom)
  for (const lado of [-1, 1]) {
    const o = cone(0.42, 0.9, preto, lado * 0.8, 1.85, -0.1, 4); o.rotation.z = -lado * 0.25; cab.add(o);
    const d = cone(0.25, 0.55, marromEsc, lado * 0.78, 1.75, 0.12, 4); d.rotation.z = -lado * 0.25; cab.add(d);
    // bigodes: espinhos cinza saindo dos lados
    for (const y of [0.55, 0.85]) { const b = cone(0.1, 0.7, cinza, lado * 1.45, y, 0.3, 4); b.rotation.z = -lado * Math.PI / 2; cab.add(b); }
  }
  for (let i = 0; i < 4; i++) cab.add(bola(0.06, cinza, -0.95 + i * 0.63, 1.42, 0.81, 4));
  R.add(cab);
  // OS BRAÇOS: ombro, braço de gomos e a MÃO REDONDA com 3 garras
  for (const lado of [-1, 1]) {
    const b = grupo("braco" + (lado < 0 ? "E" : "D"), lado * 1.15, 2.5, 0);
    b.add(bola(0.38, cinza, 0, 0, 0, 8));
    const a1 = cil(0.25, 0.25, 0.8, lata, lado * 0.55, -0.1, 0, 8); a1.rotation.z = Math.PI / 2; b.add(a1);
    const a2 = cil(0.27, 0.27, 0.15, cinza, lado * 0.95, -0.1, 0, 8); a2.rotation.z = Math.PI / 2; b.add(a2);
    const mao = grupo("mao" + (lado < 0 ? "E" : "D"), lado * 1.45, -0.1, 0.1);
    const disco = cil(0.6, 0.6, 0.35, lata, 0, 0, 0, 12); disco.rotation.x = Math.PI / 2; mao.add(disco);
    const miolo = cil(0.35, 0.35, 0.37, lataEsc, 0, 0, 0, 10); miolo.rotation.x = Math.PI / 2; mao.add(miolo);
    const garras = grupo("garras" + (lado < 0 ? "E" : "D"));
    for (const ang of [0.5, 1.6, 2.7]) {
      const g = grupo("", Math.cos(ang + (lado < 0 ? Math.PI : 0)) * 0.55, Math.sin(ang) * 0.55, 0);
      g.add(caixa(0.22, 0.18, 0.3, cinza, 0, 0, 0));
      const ponta = cone(0.15, 0.45, cinza, 0, 0, 0, 4);
      ponta.position.set(Math.cos(ang + (lado < 0 ? Math.PI : 0)) * 0.3, Math.sin(ang) * 0.3, 0);
      ponta.rotation.z = Math.atan2(Math.sin(ang), Math.cos(ang + (lado < 0 ? Math.PI : 0))) - Math.PI / 2;
      g.add(ponta);
      garras.add(g);
    }
    mao.add(garras);
    b.add(mao);
    R.add(b);
  }
  return R;
}

/** KANGASKHAN ROBÔ (o do desenho, com o jipe) */
function kangaskhanRobo(THREE) {
  const K = kit(THREE), { mat, caixa, cil, bola, cone, grupo } = K;
  const placa = mat(0xc08a62), placaEsc = mat(0x8e5e40), barriga = mat(0xf0dc9a), barrigaEsc = mat(0xd4bc78),
    capacete = mat(0x55585e), branco = mat(0xf4f4f0), vermelho = mat(0xd03028), escuro = mat(0x2a2a30),
    olho = mat(0xff3030, { emissive: 0x801010 }), creme = mat(0xe8d8b0);
  const R = new THREE.Group();
  // as pernas grossas de placa
  for (const lado of [-1, 1]) {
    const p = grupo("perna" + (lado < 0 ? "E" : "D"), lado * 0.75, 0, 0);
    p.add(cil(0.55, 0.65, 1.1, placa, 0, 0.55, 0, 6));
    p.add(caixa(0.9, 0.3, 1.2, placaEsc, 0, 0.15, 0.15));
    for (const x of [-0.25, 0, 0.25]) { const g = cone(0.1, 0.3, branco, x, 0.12, 0.8, 4); g.rotation.x = Math.PI / 2; p.add(g); }
    R.add(p);
  }
  // o CORPO: um barril de 6 facetas
  R.add(cil(1.15, 1.0, 2.1, placa, 0, 2.0, 0, 6));
  R.add(cil(0.9, 1.15, 0.5, placaEsc, 0, 3.2, 0, 6));
  // a BARRIGA creme em placas, com a bolsa aberta embaixo
  const b = grupo("barriga", 0, 0, 0.75);
  b.add(caixa(1.4, 1.5, 0.35, barriga, 0, 2.25, 0.1));
  b.add(caixa(0.65, 0.7, 0.05, barrigaEsc, -0.36, 2.6, 0.29));
  b.add(caixa(0.65, 0.7, 0.05, barrigaEsc, 0.36, 1.85, 0.29));
  b.add(caixa(1.45, 0.25, 0.4, barrigaEsc, 0, 1.38, 0.12));
  const r = K.placaR(0.5, 0.5);
  r.position.set(0.36, 2.6, 0.33);
  b.add(r);
  R.add(b);
  // O JIPE VERMELHO da Jessie e do James lá embaixo, entre as pernas
  const jipe = grupo("jipe", 0, 0, 0.75);
  jipe.add(caixa(1.0, 0.45, 0.9, vermelho, 0, 0.45, 0));
  jipe.add(caixa(0.9, 0.08, 0.05, escuro, 0, 0.62, 0.46));
  for (const x of [-0.45, 0.45]) { const roda = cil(0.18, 0.18, 0.15, escuro, x, 0.2, 0.25, 8); roda.rotation.z = Math.PI / 2; jipe.add(roda); }
  R.add(jipe);
  // O RABO com os espinhos brancos
  const rabo = grupo("rabo", 0, 0.8, -0.9);
  const rr = cone(0.55, 1.6, placa, 0, 0, -0.6, 6); rr.rotation.x = -Math.PI / 2 - 0.3; rabo.add(rr);
  for (const [x, z] of [[-0.9, 0.2], [0.9, 0.2], [-0.5, -0.4], [0.5, -0.4], [-1.1, 0.9], [1.1, 0.9]]) {
    const e = cone(0.12, 0.4, branco, x, -0.6, z + 0.4, 4); e.rotation.x = Math.PI; rabo.add(e);
  }
  R.add(rabo);
  // OS BRAÇOS com as mãos redondas e 3 garras brancas
  for (const lado of [-1, 1]) {
    const a = grupo("braco" + (lado < 0 ? "E" : "D"), lado * 1.1, 2.8, 0.1);
    a.add(bola(0.5, placa, 0, 0, 0, 6));
    const fb = cil(0.32, 0.3, 0.9, placaEsc, lado * 0.35, -0.5, 0.2, 6); fb.rotation.z = lado * 0.5; a.add(fb);
    const mao = grupo("mao" + (lado < 0 ? "E" : "D"), lado * 0.6, -1.0, 0.35);
    mao.add(bola(0.42, placa, 0, 0, 0, 6));
    for (const k of [-1, 0, 1]) { const g = bola(0.17, branco, k * 0.24, -0.1 + Math.abs(k) * 0.08, 0.36, 5); g.scale.set(1, 1.4, 1); mao.add(g); }
    a.add(mao);
    R.add(a);
  }
  // A CABEÇA: focinho de placa, capacete cinza, os olhos de robô e as orelhas creme
  const cab = grupo("cabeca", 0, 3.45, 0.15);
  cab.add(cil(0.75, 0.7, 0.9, placa, 0, 0.45, 0, 6));
  cab.add(caixa(0.9, 0.45, 0.6, placa, 0, 0.35, 0.65));
  cab.add(caixa(0.8, 0.15, 0.5, placaEsc, 0, 0.08, 0.62));
  cab.add(bola(0.08, escuro, -0.2, 0.5, 0.96, 4)); cab.add(bola(0.08, escuro, 0.2, 0.5, 0.96, 4));
  const cap = cil(0.65, 0.78, 0.45, capacete, 0, 1.05, -0.05, 6); cab.add(cap);
  cab.add(cone(0.35, 0.4, capacete, 0, 1.45, 0.1, 4));
  for (const lado of [-1, 1]) {
    cab.add(caixa(0.28, 0.12, 0.08, olho, lado * 0.35, 0.78, 0.62));
    const o = cone(0.22, 0.6, creme, lado * 0.85, 1.15, 0, 4); o.rotation.z = -lado * 1.0; cab.add(o);
  }
  R.add(cab);
  return R;
}

/** SUBMARINO GYARADOS (a frente é o +z) */
function submarinoGyarados(THREE) {
  const K = kit(THREE), { mat, caixa, cil, bola, cone, grupo } = K;
  const azul = mat(0x3c78d8), azulEsc = mat(0x2a54a8), creme = mat(0xd8c08a), cremeEsc = mat(0xa88e5c),
    janela = mat(0xffe050, { emissive: 0x806000 }), branco = mat(0xf2f2f2), vermelho = mat(0xe03030),
    crista = mat(0x9ab8f0), boca = mat(0xc02030), farol = mat(0xfff8c0, { emissive: 0xfff0a0 }), cinza = mat(0x9098a0, { metalness: 0.6 });
  const R = new THREE.Group();
  // O CASCO: gomos azuis um atrás do outro, com o casco creme embaixo e as janelas
  const n = 7;
  for (let i = 0; i < n; i++) {
    const z = 1.6 - i * 0.55, raio = 0.85 - Math.max(0, i - 3) * 0.12;
    const g = cil(raio, raio * 0.92, 0.5, i % 2 ? azul : azulEsc, 0, 0.95, z, 8); g.rotation.x = Math.PI / 2; R.add(g);
    // a quilha creme (a metade de baixo)
    R.add(caixa(raio * 1.6, 0.3, 0.52, creme, 0, 0.28 + (0.85 - raio), z));
    for (const lado of [-1, 1]) {
      const j = bola(0.13, janela, lado * raio * 0.95, 0.85, z, 5); j.scale.set(0.5, 1.4, 1); R.add(j);
    }
    // as escamas de cima (espinhos baixinhos)
    if (i > 0 && i < n - 1) R.add(cone(0.18, 0.3, crista, 0, 0.95 + raio + 0.08, z, 4));
  }
  R.add(caixa(1.3, 0.25, 3.8, cremeEsc, 0, 0.18, 0));
  // A CRISTA grande no meio das costas
  const cr = grupo("crista", 0, 1.85, 0.6);
  for (const [z, h] of [[-0.35, 0.6], [0, 0.85], [0.35, 0.6]]) cr.add(cone(0.18, h, crista, 0, h / 2, z, 4));
  R.add(cr);
  const r = K.placaR(0.6, 0.6, null, "#ffffff");
  r.position.set(0.86, 1.05, -0.3); r.rotation.y = Math.PI / 2; R.add(r);
  // A CABEÇA: a boca aberta com os dentes, os olhos e o FAROL
  const cab = grupo("cabeca", 0, 0.95, 2.05);
  cab.add(caixa(1.3, 0.55, 0.9, azul, 0, 0.35, 0.2));
  const queixo = grupo("queixo", 0, -0.15, 0);
  queixo.add(caixa(1.15, 0.3, 0.85, azulEsc, 0, -0.1, 0.25));
  cab.add(queixo);
  cab.add(caixa(0.9, 0.3, 0.1, boca, 0, 0.0, 0.62));
  for (const x of [-0.35, 0, 0.35]) { const d = cone(0.08, 0.2, branco, x, 0.1, 0.62, 4); d.rotation.x = Math.PI; cab.add(d); }
  for (const lado of [-1, 1]) {
    cab.add(caixa(0.22, 0.1, 0.1, lado < 0 ? farol : mat(0xff4040, { emissive: 0x801010 }), lado * 0.42, 0.55, 0.62));
    // os bigodes compridos e a barbatana da cabeça
    const b = cone(0.06, 1.1, crista, lado * 0.7, 0.0, 0.7, 4); b.rotation.x = Math.PI / 2 + 0.4; b.rotation.z = -lado * 0.5; cab.add(b);
    const f = cone(0.15, 0.7, crista, lado * 0.55, 0.75, -0.2, 4); f.rotation.z = -lado * 0.7; cab.add(f);
  }
  R.add(cab);
  // O RABO: barbatana e a HÉLICE vermelha que gira
  const rabo = grupo("rabo", 0, 0.95, -2.35);
  { const c = cone(0.4, 0.8, azulEsc, 0, 0, 0, 8); c.rotation.x = -Math.PI / 2; rabo.add(c); }
  for (const lado of [-1, 1]) { const f = cone(0.16, 0.8, crista, lado * 0.4, 0.25, -0.2, 4); f.rotation.z = -lado * 1.1; rabo.add(f); }
  { const c = cil(0.07, 0.07, 0.4, cinza, 0, 0, -0.5, 6); c.rotation.x = Math.PI / 2; rabo.add(c); }
  const helice = grupo("helice", 0, 0, -0.7);
  for (let i = 0; i < 3; i++) { const p = caixa(0.14, 0.55, 0.05, vermelho, 0, 0.25, 0); const g = grupo(""); g.add(p); g.rotation.z = i * Math.PI * 2 / 3; helice.add(g); }
  helice.add(bola(0.1, vermelho, 0, 0, 0, 5));
  rabo.add(helice);
  R.add(rabo);
  return R;
}

export const ROBOS_3D = {
  megamegameowth: megaMegaMeowth,
  kangaskhanrobo: kangaskhanRobo,
  submarinogyarados: submarinoGyarados,
};

/** começa a montar o robô `nome` (uma vez só) */
export function pedirRobo(nome) {
  if (ROBOS_3D[nome]) registrarModelo(nome, ROBOS_3D[nome]);
}

/** mexe nas peças do robô todo quadro: `estado` = "anda" | "carrega" | "bate" | "parado" */
export function animarRobo(nome, objeto, t, estado = "parado", k = 0) {
  const p = (n) => objeto.getObjectByName(n);
  if (nome === "megamegameowth") {
    const anda = estado === "anda";
    for (const l of ["E", "D"]) { const g = p("gomos" + l); if (g) g.position.z = anda ? ((t * 1.2) % 0.32) : 0; }
    const bE = p("bracoE"), bD = p("bracoD");
    // carregando: os braços sobem; batendo: descem com tudo
    const ang = estado === "carrega" ? -0.9 * k : estado === "bate" ? 0.5 * (1 - k) : Math.sin(t * 2) * 0.08;
    if (bE) bE.rotation.z = -ang; if (bD) bD.rotation.z = ang;
    for (const l of ["E", "D"]) { const g = p("garras" + l); if (g) g.rotation.z = (l === "E" ? -1 : 1) * t * (estado === "carrega" ? 8 : 1.5); }
    const c = p("cabeca"); if (c) c.rotation.y = Math.sin(t * 1.3) * 0.08;
  } else if (nome === "kangaskhanrobo") {
    const passo = estado === "anda" ? Math.sin(t * 6) : 0;
    const pE = p("pernaE"), pD = p("pernaD");
    if (pE) pE.position.y = Math.max(0, passo) * 0.25; if (pD) pD.position.y = Math.max(0, -passo) * 0.25;
    const ang = estado === "carrega" ? 1.6 * k : estado === "bate" ? 1.6 * (1 - k) - 0.4 : Math.sin(t * 2) * 0.1;
    const bE = p("bracoE"), bD = p("bracoD");
    if (bE) bE.rotation.x = -ang; if (bD) bD.rotation.x = -ang;
    const r = p("rabo"); if (r) r.rotation.y = Math.sin(t * 2.5) * 0.25;
  } else if (nome === "submarinogyarados") {
    const h = p("helice"); if (h) h.rotation.z = t * (estado === "anda" ? 18 : 6);
    const q = p("queixo"); if (q) q.rotation.x = estado === "carrega" ? 0.5 * k : 0.15 + Math.sin(t * 3) * 0.1;
    const r = p("rabo"); if (r) r.rotation.y = Math.sin(t * 3) * 0.2;
  }
}
