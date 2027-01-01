// O ESGOTO DAS CIDADES (dez/2026), desenhado do zero a partir da planta — o
// mesmo pintor serve pro jogo e pro editor (dev/esgoto.html). As letras:
//   # parede de tijolo   . chão de pedra   ~ água do esgoto   = ponte de grade
//   , lodo (onde moram os selvagens)   o entulho   B barril   T cano que jorra
//   E parede de terra (molhada vira lama e bebe a água)
//   W passagem d'água (buraco fundo: só passa cheia)
//   l lampião   q escada pra sair   * pokébola (item)   @ pessoa   ! chefão
const ruido = (x, y, k = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

/** `cheios`: o nível da ENCHENTE em cada bloco, Map "x,y" -> 1 a 4 (src/systems/enchente.js) */
export function pintarEsgoto(ctx, planta, marcas = false, cheios = null, lama = null) {
  const th = planta.length, tw = planta[0]?.length || 0;
  const at = (x, y) => planta[y]?.[x] ?? "#";
  const virou = (x, y) => !!lama?.has(`${x},${y}`);
  const parede = (x, y) => "#TlE".includes(at(x, y)) && !virou(x, y), agua = (x, y) => "~=".includes(at(x, y));
  const ret = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const chao = (x, y) => {
    const X = x * 16, Y = y * 16;
    ret(X, Y, 16, 16, "#59615f");
    // lajotas de 8, desencontradas
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const c = ruido(x * 2 + i, y * 2 + j);
      ret(X + i * 8, Y + j * 8, 7, 7, c > 0.7 ? "#6d7673" : c > 0.3 ? "#656e6b" : "#5f6865");
      ret(X + i * 8, Y + j * 8, 7, 1, "#7a8480");
    }
    if (ruido(x, y, 3) > 0.8) { ret(X + 3 + Math.floor(ruido(x, y, 4) * 8), Y + 9, 3, 2, "#4c6a48"); }   // limo
    if (parede(x, y - 1)) { ret(X, Y, 16, 4, "rgba(0,8,10,.38)"); ret(X, Y + 4, 16, 2, "rgba(0,8,10,.18)"); }
    if (parede(x - 1, y)) ret(X, Y, 2, 16, "rgba(0,8,10,.22)");
  };
  const correnteza = (x, y) => {
    const X = x * 16, Y = y * 16;
    ret(X, Y, 16, 16, "#2f5a3c");
    for (let k = 0; k < 3; k++) ret(X + Math.floor(ruido(x, y, k) * 10), Y + 2 + k * 5, 4 + Math.floor(ruido(x, y, k + 5) * 4), 1, k % 2 ? "#4d8a52" : "#3d7247");
    if (ruido(x, y, 9) > 0.75) { ret(X + 5, Y + 8, 3, 2, "#7fbf6a"); ret(X + 5, Y + 8, 1, 1, "#d2f0a8"); }   // bolha
    if (!agua(x, y - 1)) { ret(X, Y, 16, 4, "#3b4442"); ret(X, Y, 16, 1, "#89938f"); ret(X, Y + 4, 16, 1, "#1d3a28"); }
    if (!agua(x - 1, y)) { ret(X, Y, 2, 16, "#4a5451"); ret(X + 2, Y, 1, 16, "#1d3a28"); }
    if (!agua(x + 1, y)) { ret(X + 14, Y, 2, 16, "#4a5451"); ret(X + 13, Y, 1, 16, "#1d3a28"); }
    if (!agua(x, y + 1)) ret(X, Y + 14, 16, 2, "#89938f");
  };
  const tijolo = (x, y) => {
    const X = x * 16, Y = y * 16;
    ret(X, Y, 16, 16, "#171d1f");                       // a terra escura atrás
    if (!parede(x, y + 1) && y + 1 < th) {              // a cara da parede
      ret(X, Y + 2, 16, 14, "#33292a");
      for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) {
        const bx = X + i * 8 + (j % 2 ? 4 : 0), ini = Math.max(X, bx), fim = Math.min(X + 16, bx + 7);
        if (fim <= ini) continue;
        const c = ruido(x * 2 + i, y * 4 + j, 1);
        ret(ini, Y + 3 + j * 3, fim - ini, 2, c > 0.65 ? "#8a5f52" : c > 0.25 ? "#774f45" : "#66443d");
      }
      ret(X, Y + 1, 16, 2, "#9a9f98"); ret(X, Y + 15, 16, 1, "#120f10");
      if (ruido(x, y, 7) > 0.72) { ret(X + 6, Y + 3, 2, 7, "#4d7a48"); ret(X + 7, Y + 10, 1, 3, "#4d7a48"); }   // limo escorrendo
    }
    if (!parede(x, y - 1) && y > 0) ret(X, Y, 16, 2, "#4a5452");
    if (!parede(x - 1, y) && x > 0) ret(X, Y, 2, 16, "#4a5452");
    if (!parede(x + 1, y) && x + 1 < tw) ret(X + 14, Y, 2, 16, "#2a3232");
  };
  const terra = (x, y) => {                             // terra batida, com raiz e pedrinha
    const X = x * 16, Y = y * 16, cara = !parede(x, y + 1);
    ret(X, Y, 16, 16, "#7a5433"); ret(X, Y, 16, cara ? 5 : 16, "#8d6440");
    for (let k = 0; k < 7; k++) { const gx = X + Math.floor(ruido(x, y, k + 60) * 14), gy = Y + Math.floor(ruido(x, y, k + 70) * 14); ret(gx, gy, 2, 1, k % 2 ? "#a87c52" : "#5f3f26"); }
    if (ruido(x, y, 80) > 0.55) { ret(X + 9, Y + 7, 3, 2, "#b5a48c"); ret(X + 9, Y + 9, 3, 1, "#4c321e"); }
    if (cara) { ret(X, Y + 5, 16, 1, "#5f3f26"); ret(X + 3 + (x % 3) * 3, Y + 6, 1, 6, "#c09a6a"); ret(X + 4 + (x % 3) * 3, Y + 11, 2, 1, "#c09a6a"); ret(X, Y + 15, 16, 1, "#2c1c10"); }
    if (at(x, y - 1) !== "E") ret(X, Y, 16, 1, "#b98d5f");
    if (at(x - 1, y) !== "E") ret(X, Y, 1, 16, "#b98d5f");
    if (at(x + 1, y) !== "E") ret(X + 15, Y, 1, 16, "#4c321e");
  };
  const lamacal = (x, y) => {                           // virou lama: baixa, mole e brilhando
    const X = x * 16, Y = y * 16;
    ret(X, Y, 16, 16, "#4b3220");
    for (let k = 0; k < 4; k++) { const w = 5 + Math.floor(ruido(x, y, k + 90) * 5), gx = X + Math.floor(ruido(x, y, k + 95) * (16 - w)), gy = Y + 1 + k * 4; ret(gx, gy, w, 2, "#5f4129"); ret(gx + 1, gy, w - 3, 1, "#93694a"); }
    if (ruido(x, y, 99) > 0.5) { ret(X + 6, Y + 8, 4, 3, "#38241a"); ret(X + 7, Y + 8, 1, 1, "#d6b491"); }
  };
  const DESENHOS = {
    o: [["......kkk.......", "....kkcllkk.....", "...kcllmmmsk....", "..kclmmmmmskkk..", "..klmmmmmskcllk.", ".kkmmmmmsskmmmsk", "kcllkmmsskmmmssk", "klmmmkkkkmmmsssk", "kmmmmskmmmmssskk", ".kmmsskkmmssskk.", "..kkkkkkkkkkkk.."], { k: "#1d2222", c: "#b4b8ae", l: "#92978f", m: "#747a74", s: "#535a57" }],
    B: [["...kkkkkkkkkk...", "..kllllllllllk..", "..kkkkkkkkkkkk..", "..kcmmmmmmmmsk..", "..kyyyyyyyyyyk..", "..kcmmmmmmmmsk..", "..kcmmggggmmsk..", "..kcmmgmmgmmsk..", "..kcmmggggmmsk..", "..kyyyyyyyyyyk..", "..kcmmmmmmmmsk..", "...kkkkkkkkkk..."], { k: "#15201c", l: "#6fa06a", c: "#6a9a7c", m: "#41705a", s: "#2c4f40", y: "#c2a53c", g: "#d9e06a" }],
    q: [["..tt........tt..", "..tmmmmmmmmmmt..", "..tt........tt..", "..tt........tt..", "..tmmmmmmmmmmt..", "..tt........tt..", "..tt........tt..", "..tmmmmmmmmmmt..", "..tt........tt..", "..tt........tt..", "..tmmmmmmmmmmt..", "..tt........tt..", "..hhhhhhhhhhhh.."], { t: "#c8ccd0", m: "#8f989c", h: "rgba(0,0,0,.35)" }],
  };
  const grade = (x, y, nome) => { const [l, c] = DESENHOS[nome], dy0 = 15 - l.length; l.forEach((s, j) => [...s].forEach((ch, i) => { if (c[ch]) ret(x * 16 + i, y * 16 + dy0 + j, 1, 1, c[ch]); })); };
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const c = at(x, y), X = x * 16, Y = y * 16;
    if (parede(x, y)) {
      if (c === "E") { terra(x, y); continue; }
      tijolo(x, y);
      if (c === "T") {                                  // o cano na parede, jorrando
        ret(X + 3, Y + 3, 10, 10, "#1a1f20"); ret(X + 4, Y + 2, 8, 12, "#7f8a88"); ret(X + 3, Y + 4, 10, 8, "#7f8a88");
        ret(X + 5, Y + 4, 6, 8, "#0d1211"); ret(X + 4, Y + 3, 3, 1, "#c3ccc8"); ret(X + 6, Y + 8, 4, 8, "#4d8a52"); ret(X + 7, Y + 8, 1, 8, "#9fd486");
      } else if (c === "l") {                           // o lampião de emergência
        ret(X + 6, Y + 4, 4, 2, "#2a2a2a"); ret(X + 5, Y + 6, 6, 5, "#ffd66a"); ret(X + 6, Y + 7, 3, 3, "#fff6cf"); ret(X + 5, Y + 11, 6, 1, "#2a2a2a");
      }
      continue;
    }
    if (virou(x, y)) { lamacal(x, y); continue; }
    if (agua(x, y)) correnteza(x, y); else chao(x, y);
    if (c === "=") {                                    // a ponte de grade de ferro
      ret(X, Y, 16, 16, "rgba(10,14,14,.35)");
      for (let k = 1; k < 16; k += 4) { ret(X, Y + k, 16, 2, "#8d9794"); ret(X, Y + k + 2, 16, 1, "#39413f"); }
      ret(X + 1, Y, 2, 16, "#aab3b0"); ret(X + 13, Y, 2, 16, "#6d7774");
    } else if (c === ",") {                             // o lodo
      for (let k = 0; k < 5; k++) { const w = 4 + Math.floor(ruido(x, y, k + 11) * 5), gx = X + Math.floor(ruido(x, y, k + 20) * (16 - w)), gy = Y + 1 + Math.floor(ruido(x, y, k + 30) * 12); ret(gx, gy, w, 3, "#4a6b2f"); ret(gx + 1, gy, w - 2, 1, "#86b04a"); }
    } else if (c === "W") {                             // a PASSAGEM D'ÁGUA: funda, com a borda de aviso
      const w = (a, b) => at(a, b) === "W";
      ret(X, Y, 16, 16, "#0c1514");
      for (let k = 0; k < 3; k++) ret(X + Math.floor(ruido(x, y, k + 50) * 12), Y + 6 + k * 3, 3, 1, "#1c2c29");
      if (!w(x, y - 1)) { ret(X, Y, 16, 6, "#3b4442"); ret(X, Y + 6, 16, 1, "#4d7a48"); for (let k = 0; k < 16; k += 4) { ret(X + k, Y, 2, 2, "#e0b93a"); ret(X + k + 2, Y, 2, 2, "#22282a"); } }
      if (!w(x, y + 1)) for (let k = 0; k < 16; k += 4) { ret(X + k, Y + 14, 2, 2, "#e0b93a"); ret(X + k + 2, Y + 14, 2, 2, "#22282a"); }
      if (!w(x - 1, y)) for (let k = 0; k < 16; k += 4) { ret(X, Y + k, 2, 2, "#e0b93a"); ret(X, Y + k + 2, 2, 2, "#22282a"); }
      if (!w(x + 1, y)) for (let k = 0; k < 16; k += 4) { ret(X + 14, Y + k, 2, 2, "#e0b93a"); ret(X + 14, Y + k + 2, 2, 2, "#22282a"); }
    } else if (DESENHOS[c]) grade(x, y, c);
    else if (marcas && "*@!".includes(c)) {             // só no editor: o que vai em cima do chão
      ctx.fillStyle = c === "*" ? "#e8434a" : c === "@" ? "#4a8aff" : "#b455ff";
      ctx.beginPath(); ctx.arc(X + 8, Y + 8, 6.5, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px monospace"; ctx.textAlign = "center"; ctx.fillText(c === "*" ? "i" : c === "@" ? "P" : "!", X + 8, Y + 12); ctx.textAlign = "left";
    }
  }
  // A ENCHENTE, em 4 níveis: 1 poça, 2 canela, 3 cintura, 4 CHEIO (não dá mais pra
  // ver o chão, e tem bolha). A espuma marca onde a água é mais alta que a do lado.
  const COR = ["", "", "rgba(58,122,70,.5)", "rgba(40,100,66,.76)", "rgba(20,70,62,.93)"], CORW = ["", "#143033", "#1b474d", "#236269", "#2c7f86"];
  for (const [k, n] of cheios || []) {
    const [x, y] = k.split(",").map(Number), X = x * 16, Y = y * 16;
    if (at(x, y) === "W") {                             // a passagem funda: azul quando dá pra nadar
      const w = (a, b) => (at(a, b) === "W" ? 0 : 2), e = w(x - 1, y), c = w(x, y - 1);
      ret(X + e, Y + c, 16 - e - w(x + 1, y), 16 - c - w(x, y + 1), CORW[n]);
      if (n === 4) { ret(X + 4, Y + 5, 7, 1, "#a6eef0"); ret(X + 6, Y + 10, 5, 1, "#6fc9cf"); }
      continue;
    }
    if (n === 1) {                                      // as poças
      for (let i = 0; i < 3; i++) { const w = 6 + Math.floor(ruido(x, y, i + 40) * 6), gx = X + Math.floor(ruido(x, y, i + 44) * (17 - w)), gy = Y + 1 + i * 5; ret(gx, gy, w, 4, "rgba(58,122,70,.6)"); ret(gx + 1, gy, w - 3, 1, "#9fcf86"); }
      continue;
    }
    ret(X, Y, 16, 16, COR[n]);
    for (let i = 0; i < n - 1; i++) ret(X + Math.floor(ruido(x, y, i + 40) * 10), Y + 3 + i * 5, 5, 1, n === 4 ? "#4fa08a" : "#79b866");
    if (n === 4 && ruido(x, y, 48) > 0.6) { ret(X + 9, Y + 8, 3, 3, "#8fd8c4"); ret(X + 10, Y + 9, 1, 1, COR[4]); }
    const mais = (a, b) => !parede(a, b) && !agua(a, b) && (at(a, b) === "W" ? 4 : cheios.get(`${a},${b}`) || 0) < n, esp = n === 4 ? "#a6e0cc" : "#b9dc9a";
    if (mais(x, y - 1)) ret(X, Y, 16, 1, esp); if (mais(x, y + 1)) ret(X, Y + 15, 16, 1, esp);
    if (mais(x - 1, y)) ret(X, Y, 1, 16, esp); if (mais(x + 1, y)) ret(X + 15, Y, 1, 16, esp);
  }
  // a luz amarela dos lampiões
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) if (at(x, y) === "l") {
    const g = ctx.createRadialGradient(x * 16 + 8, y * 16 + 14, 2, x * 16 + 8, y * 16 + 14, 44);
    g.addColorStop(0, "rgba(255,214,106,.38)"); g.addColorStop(1, "rgba(255,214,106,0)");
    ctx.fillStyle = g; ctx.fillRect(x * 16 - 40, y * 16 - 34, 96, 96);
  }
}

/** A CRATERA no chão do esgoto: (x, y) o meio em px, `r` o raio, `racha` 0-1 as rachaduras */
export function pintarCratera(ctx, x, y, r, racha = 1) {
  ctx.fillStyle = "#101414";
  for (let i = 0; i < 9; i++) {                         // rachaduras em zigue-zague, saindo do meio
    let a = i * 0.7 + 0.2, px = x, py = y;
    for (let k = 0; k < (r + 26 + ruido(i, 3) * 16) * racha; k++) { a += (ruido(i, k, 5) - 0.5) * 0.7; px += Math.cos(a); py += Math.sin(a) * 0.8; ctx.fillRect(Math.round(px), Math.round(py), 2, 1); }
  }
  if (r < 1) return;
  // as camadas da Terra, cada vez mais fundas (e mais quentes)
  const C = ["#89938f", "#4a3428", "#7a5433", "#5f3f26", "#6e2f1c", "#a03c18", "#d8641c", "#ffb03a", "#fff0a0"];
  C.forEach((c, i) => {
    const q = r * (1 - i * 0.11), desce = i * r * 0.035; ctx.fillStyle = c;
    for (let dy = -Math.ceil(q); dy <= q; dy++) {
      const w = Math.sqrt(Math.max(0, q * q - dy * dy)) + (i < 6 ? (ruido(dy, i, 8) - 0.5) * 4 : 0);
      if (w > 0) ctx.fillRect(Math.round(x - w), Math.round(y + dy * 0.85 + desce), Math.round(w * 2), 1);
    }
  });
}

/** O CENTRO DA TERRA: rocha escura, lava e o núcleo no meio */
export function pintarCentro(ctx, planta) {
  const at = (x, y) => planta[y]?.[x] ?? "#", ret = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  planta.forEach((l, y) => [...l].forEach((c, x) => {
    const X = x * 16, Y = y * 16;
    if (c === "#") {
      const cara = at(x, y + 1) !== "#" && y + 1 < planta.length;
      ret(X, Y, 16, 16, cara ? "#4a231c" : "#1c0d0c");
      if (cara) { for (let k = 0; k < 6; k++) ret(X + Math.floor(ruido(x, y, k) * 13), Y + 2 + k * 2, 3 + Math.floor(ruido(x, y, k + 9) * 3), 1, k % 2 ? "#6b352a" : "#33150f"); ret(X, Y, 16, 1, "#8a4a36"); ret(X, Y + 14, 16, 2, "#ff8a2a"); }
    } else if (c === "L" || c === "N") {
      ret(X, Y, 16, 16, "#d8481a");
      for (let k = 0; k < 4; k++) ret(X + Math.floor(ruido(x, y, k) * 9), Y + 1 + k * 4, 4 + Math.floor(ruido(x, y, k + 5) * 4), 2, k % 2 ? "#ffb03a" : "#f07020");
      for (const [a, b, r] of [[0, -1, [0, 0, 16, 3]], [-1, 0, [0, 0, 2, 16]], [1, 0, [14, 0, 2, 16]]]) if (!"LN#".includes(at(x + a, y + b))) ret(X + r[0], Y + r[1], r[2], r[3], "#3a1510");
    } else {
      ret(X, Y, 16, 16, "#5c3630");
      for (let k = 0; k < 5; k++) ret(X + Math.floor(ruido(x, y, k) * 12), Y + Math.floor(ruido(x, y, k + 7) * 14), 4, 2, k % 2 ? "#6d443b" : "#4b2a26");
      if (ruido(x, y, 20) > 0.7) { ret(X + 3, Y + 7, 7, 1, "#ff8a2a"); ret(X + 9, Y + 8, 3, 1, "#ff8a2a"); }          // rachadura acesa
      if (c === ",") {                                 // ossos e conchas no chão
        const o = "#e8dcc0", s = "#a8957a";
        if (ruido(x, y, 30) > 0.5) { ret(X + 3, Y + 6, 9, 2, o); ret(X + 2, Y + 5, 2, 4, o); ret(X + 11, Y + 5, 2, 4, o); ret(X + 3, Y + 8, 9, 1, s); }
        else { ret(X + 5, Y + 4, 6, 7, o); ret(X + 4, Y + 5, 8, 5, o); ret(X + 6, Y + 6, 4, 3, s); ret(X + 7, Y + 7, 2, 1, o); ret(X + 4, Y + 11, 7, 1, "#3a1f1b"); }
      }
      if (c === "q") { ret(X + 1, Y + 9, 14, 6, "#2c5f6a"); ret(X + 3, Y + 10, 10, 4, "#58b8c8"); }                       // a poça do jato
    }
  }));
  // o NÚCLEO: uma bola de ferro acesa
  const n = planta.flatMap((l, y) => [...l].flatMap((c, x) => (c === "N" ? [[x, y]] : [])));
  const mx = (Math.min(...n.map((p) => p[0])) + Math.max(...n.map((p) => p[0])) + 1) * 8, my = (Math.min(...n.map((p) => p[1])) + Math.max(...n.map((p) => p[1])) + 1) * 8;
  for (const [r, c] of [[43, "#ff8a2a"], [40, "#ffb03a"], [34, "#ffd66a"], [25, "#fff0a0"], [14, "#ffffff"]]) for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); ret(mx - w - (r < 40 ? 4 : 0), my + dy - (r < 40 ? 4 : 0), w * 2, 1, c); }
}
