// QUEM MORA EM CADA MAPA, do jeito que o CAIO arrumou no site falas.html
// (src/data/gente.json): { mapa: { visual: { id: boneco }, lugar: { id: { x, y, dir } },
// fora: [ids], entala: [ids], largo: [ids],
// luta: { id: { nome, premio, ve, perdeu, time: [{ id, lvl, shiny }] } },
// presente: { id: { item, qty } ou { mon, lvl, shiny }, com fala: [o que diz ao dar] }, novos: [{ id, x, y, dir, sprite }] } }.
// `aparencia` troca só o DESENHO: quem é o NPC (loja, treinador, missão) continua
// igual, porque o jogo decide muita coisa pelo `sprite` dele.
const ORIGINAL = Symbol("lugar original");
const esconde = (n, k, v) => Object.defineProperty(n, k, { value: v, writable: true, configurable: true, enumerable: false });

/** arruma um mapa; pode chamar de novo quantas vezes quiser */
export function arrumarGente(m, e = {}) {
  if (!m) return;
  const velhos = new Map((m.npcs || []).filter((n) => String(n.id).startsWith("novo_")).map((n) => [n.id, n]));
  const base = (m.npcs || []).filter((n) => !velhos.has(n.id));
  const novos = (e.novos || []).map((q) => {
    const n = velhos.get(q.id) || { id: q.id, sprite: "garoto", lines: ["..."] };
    Object.assign(n, { x: q.x, y: q.y, dir: q.dir || "down" });
    esconde(n, "aparencia", q.sprite);
    return n;
  });
  for (const n of base) {
    if (!n[ORIGINAL]) esconde(n, ORIGINAL, { lugar: { x: n.x, y: n.y, dir: n.dir }, trainer: n.trainer });
    Object.assign(n, n[ORIGINAL].lugar, e.lugar?.[n.id] || {});
    esconde(n, "aparencia", e.visual?.[n.id] || null);
    esconde(n, "foraDoMapa", !!e.fora?.includes(n.id));
  }
  m.npcs = [...base, ...novos];
  // `entala`: depois da primeira conversa cai num buraco e fica lá pra sempre
  for (const n of m.npcs) {
    // a BATALHA e o PRESENTE que ele montou no site; sem nada, o treinador original (ou nenhum)
    const l = e.luta?.[n.id], antes = n[ORIGINAL]?.trainer;
    if (l?.time?.length) n.trainer = { ...antes, name: l.nome || antes?.name || "TREINADOR", prize: l.premio || 100, sight: l.ve ?? 0,
      party: l.time.map((p) => ({ id: p.id, lvl: p.lvl, shiny: !!p.shiny })), perdeu: l.perdeu || null };
    else if (antes) n.trainer = antes;
    else delete n.trainer;
    esconde(n, "presente", e.presente?.[n.id] || null);
    esconde(n, "entala", !!e.entala?.includes(n.id));
    esconde(n, "largo", !!e.largo?.includes(n.id));      // desenhado mais largo (alargar)
  }
}

/** o mesmo boneco MAIS LARGO (o GORDO da ESTRADA DA VITÓRIA, pedido do CAIO): a
 *  barriga estica bem mais que a cabeça. Guarda pronto, um por quadro. */
const largos = new WeakMap();
export function alargar(img) {
  if (!img?.width || img.width !== 16 || img.height !== 32) return img;
  if (largos.has(img)) return largos.get(img);
  const c = document.createElement("canvas"); c.width = 24; c.height = 32;
  const g = c.getContext("2d");
  for (let y = 0; y < 32; y++) {
    const w = y < 18 ? 18 : y < 20 ? 20 : y < 22 ? 22 : y < 28 ? 24 : 22;
    for (let i = 0; i < w; i++) g.drawImage(img, Math.floor((i + 0.5) * 16 / w), y, 1, 1, 12 - w / 2 + i, y, 1, 1);
  }
  largos.set(img, c);
  return c;
}

/** 7 VEZES MAIS MAGRO que o largo (24 -> 4 na barriga): a cabeça fica maior que
 *  o corpo, senão ele virava um risco */
const magros = new WeakMap();
export function emagrecer(img) {
  if (!img?.width || img.width !== 16 || img.height !== 32) return img;
  if (magros.has(img)) return magros.get(img);
  const c = document.createElement("canvas"); c.width = 16; c.height = 32;
  const g = c.getContext("2d");
  for (let y = 0; y < 32; y++) {
    const w = y < 20 ? 10 : 4;
    for (let i = 0; i < w; i++) g.drawImage(img, Math.floor((i + 0.5) * 16 / w), y, 1, 1, 8 - w / 2 + i, y, 1, 1);
  }
  magros.set(img, c);
  return c;
}

export function porGente(db, gente) {
  for (const [mapa, e] of Object.entries(gente || {})) arrumarGente(db.MAPS?.[mapa], e);
}
