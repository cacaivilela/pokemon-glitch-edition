// A ENCHENTE DO ESGOTO (o CAIO, dez/2026: "canos jorrando enchem o mapa de água
// de esgoto", "mas só se mata lá se ficar uns 15 seg"). A água sai de cada cano
// (T) e se espalha pelo chão, um bloco de cada vez. Pelo canal que já tem água
// ela corre na hora; parede, entulho e barril SEGURAM (dá pra fazer represa).
// A ponte e a escada de sair ficam sempre secas. Serve pro jogo e pro editor.
export const ENCHENTE = {
  passo: 2.5,       // segundos pra água andar um bloco
  niveis: 4,        // a água sobe em 4 níveis: poça, canela, cintura, CHEIO
  sobe: 2,          // quantos passos pra subir um nível
  semAr: 4,         // a partir de que nível você começa a ficar sem ar
  terra: 3,         // quantos passos a PAREDE DE TERRA (E) aguenta molhada até virar lama
  bebe: 2,          // até quantos blocos em volta a lama seca
  folego: 15,       // segundos seguidos sem ar até desmaiar (saiu do fundo, zera)
};

const ATE_CHEIO = (ENCHENTE.niveis - 1) * ENCHENTE.sobe;

/** em que passo cada bloco de chão enche: Map "x,y" -> passo (1, 2, 3...).
 *  A PASSAGEM D'ÁGUA (W) é um buraco fundo: só no último
 *  nível dá pra atravessar (nadando) — e aí a água também segue pro outro lado. */
export function ordemDaEnchente(planta) { return planoDaEnchente(planta).enche; }

/** O PLANO INTEIRO, em passos: { enche, lama, seca } (Maps "x,y" -> passo).
 *  A PAREDE DE TERRA (E) segura a água; encostou água nela, uns passos depois ela
 *  vira LAMA (dá pra passar, devagar) e BEBE a água em volta: aqueles blocos
 *  secam e viram lugar de respirar. Parede grossa molha camada por camada. */
export function planoDaEnchente(planta) {
  const at = (x, y) => planta[y]?.[x] ?? "#";
  const passa = (c) => !"#TloBE".includes(c);
  const custo = (c) => (c === "~" || c === "=" ? 0 : 1);
  const visto = new Map(), ordem = new Map(), fila = [];     // fila[passo] = blocos
  const poe = (x, y, de) => { const c = at(x, y); if (passa(c) && !visto.has(`${x},${y}`)) (fila[de + custo(c)] ||= []).push([x, y]); };
  planta.forEach((l, y) => [...l].forEach((c, x) => {
    if (c !== "T") return;
    // o cano jorra pra baixo; se embaixo é parede, pra qualquer lado aberto
    for (const [a, b] of passa(at(x, y + 1)) ? [[0, 1]] : [[-1, 0], [1, 0], [0, -1]]) poe(x + a, y + b, 0);
  }));
  for (let passo = 0; passo < fila.length; passo++) {
    while (fila[passo]?.length) {
      const [x, y] = fila[passo].pop(), k = `${x},${y}`, c = at(x, y);
      if (visto.has(k)) continue;
      visto.set(k, passo);
      if (!"~=q".includes(c)) ordem.set(k, passo);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) poe(x + a, y + b, passo + (c === "W" ? ATE_CHEIO : 0));
    }
  }
  // a LAMA: da terra encostada na água pra dentro
  const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1]], lama = new Map(), seca = new Map(), molha = [];
  planta.forEach((l, y) => [...l].forEach((c, x) => {
    if (c !== "E") return;
    const perto = VIZ.map(([a, b]) => visto.get(`${x + a},${y + b}`)).filter((p) => p != null);
    if (perto.length) (molha[Math.min(...perto) + ENCHENTE.terra] ||= []).push([x, y]);
  }));
  for (let passo = 0; passo < molha.length; passo++) for (const [x, y] of molha[passo] || []) {
    const k = `${x},${y}`;
    if (lama.has(k)) continue;
    lama.set(k, passo);
    for (const [a, b] of VIZ) if (at(x + a, y + b) === "E" && !lama.has(`${x + a},${y + b}`)) (molha[passo + ENCHENTE.terra] ||= []).push([x + a, y + b]);
    // bebe a água em volta (não atravessa parede; canal e passagem funda não secam)
    let borda = [[x, y]]; const ja = new Set([k]);
    for (let d = 1; d <= ENCHENTE.bebe; d++) {
      const prox = [];
      for (const [bx, by] of borda) for (const [a, b] of VIZ) {
        const n = [bx + a, by + b], kn = String(n), c = at(...n);
        if (ja.has(kn) || !passa(c)) continue;
        ja.add(kn); prox.push(n);
        if (ordem.has(kn) && c !== "W") seca.set(kn, Math.min(seca.get(kn) ?? Infinity, passo + d));
      }
      borda = prox;
    }
  }
  return { enche: ordem, lama, seca };
}

/** o NÍVEL da água em cada bloco depois de `passo` passos: Map "x,y" -> 1 a 4 (seco
 *  não entra). Sobe um nível a cada `sobe` passos; bebida pela lama, desce um por passo. */
export function niveisAte(plano, passo) {
  const out = new Map(), nivel = (e, p) => Math.min(ENCHENTE.niveis, 1 + Math.floor((p - e) / ENCHENTE.sobe));
  for (const [k, e] of plano.enche) {
    if (e > passo) continue;
    const s = plano.seca.get(k) ?? Infinity, n = passo < s ? nivel(e, passo) : (s > e ? nivel(e, s - 1) : 0) - (passo - s + 1);
    if (n > 0) out.set(k, n);
  }
  return out;
}
export const lamaAte = (plano, passo) => new Set([...plano.lama].filter(([, p]) => p <= passo).map(([k]) => k));
/** o último passo em que alguma coisa muda */
export const fimDaEnchente = (plano) => Math.max(0, ...[...plano.enche.values()].map((p) => p + ATE_CHEIO), ...plano.lama.values(), ...[...plano.seca.values()].map((p) => p + ENCHENTE.niveis));
