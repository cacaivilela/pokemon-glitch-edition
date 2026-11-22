// O OLHO DE FOGO DO ALFA (pedido do CAIO, 12/nov/2026, com a imagem do alfa do
// Legends Arceus): cada olho vira uma CHAMINHA VERMELHA — uma gota com a ponta
// fina subindo e virando de lado — dentro de um BRILHO vermelho borrado. As
// duas tremem um pouco, cada uma no seu compasso.
//   só no MAPA (na batalha ele preferiu o olho vermelho com o rastrinho de fogo
//   de antes, src/scenes/battle.js, rastroDosOlhos): o alfa longe de você é SÓ os dois olhos no escuro; perto, o corpo
//   aparece e os olhos continuam em chama (src/scenes/overworld.js, drawSelvagem)

/** Uma chama no olho. (x, y) = o meio do olho; `r` = o raio da gota (em pixel
 *  de tela); `t` = o tempo em segundos; `fase` = pra cada olho tremer diferente;
 *  `forca` 0..1 = o quanto aparece. */
export function olhoDeFogo(ctx, x, y, r, t, fase = 0, forca = 1) {
  if (forca <= 0) return;
  r = Math.max(1, r);
  const treme = 1 + Math.sin(t * 9 + fase) * 0.12 + Math.sin(t * 23 + fase * 2) * 0.06;
  const R = r * treme;
  ctx.save();
  // 1: o BRILHO em volta, borrado
  const halo = ctx.createRadialGradient(x, y, 0, x, y, R * 2.4);
  halo.addColorStop(0, `rgba(255,30,40,${(0.45 * forca).toFixed(3)})`);
  halo.addColorStop(0.5, `rgba(230,20,40,${(0.15 * forca).toFixed(3)})`);
  halo.addColorStop(1, "rgba(255,20,30,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - R * 2.4, y - R * 2.4, R * 4.8, R * 4.8);
  // 2: a GOTA com a ponta subindo e virando (a ponta balança)
  const vira = Math.sin(t * 6 + fase) * R * 0.5;
  const alto = R * (2.6 + Math.sin(t * 11 + fase) * 0.3);
  ctx.beginPath();
  ctx.moveTo(x - R, y);
  ctx.bezierCurveTo(x - R, y - R * 1.1, x - R * 0.2 + vira * 0.3, y - alto * 0.6, x + vira, y - alto);
  ctx.bezierCurveTo(x + R * 0.5 + vira * 0.4, y - alto * 0.55, x + R, y - R * 0.8, x + R, y);
  ctx.arc(x, y, R, 0, Math.PI);
  ctx.closePath();
  const corpo = ctx.createRadialGradient(x, y - R * 0.2, 0, x, y, alto);
  corpo.addColorStop(0, `rgba(255,120,120,${forca.toFixed(3)})`);
  corpo.addColorStop(0.35, `rgba(255,36,48,${(0.95 * forca).toFixed(3)})`);
  corpo.addColorStop(1, `rgba(220,10,30,${(0.35 * forca).toFixed(3)})`);
  ctx.fillStyle = corpo;
  ctx.fill();
  // 3: o miolo mais claro
  ctx.fillStyle = `rgba(255,190,190,${(0.7 * forca).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.6, R * 0.38), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Os olhos de um desenho: o meio de cada caixa [x0,y0,x1,y1] (`img._olhos`,
 *  marcado em src/data/olhos.json), em fração do desenho (0..1). Sem marca, um
 *  chute: dois olhos no alto do meio. */
export function olhosDoDesenho(img) {
  if (img?._olhos?.length) {
    return juntarOlhos(img._olhos).map(([x0, y0, x1, y1]) => ({
      x: (x0 + x1 + 1) / 2 / img.width, y: (y0 + y1 + 1) / 2 / img.height,
      r: Math.min(Math.max(x1 - x0 + 1, y1 - y0 + 1) / 2, img.width * 0.05) / img.width,
    }));
  }
  return [{ x: 0.42, y: 0.38, r: 0.025 }, { x: 0.58, y: 0.38, r: 0.025 }];
}

/** Um olho costuma estar marcado em vários pedaços (uma caixa por linha de
 *  pixel): as caixas que se encostam (até 2 pixels de distância) viram uma só,
 *  pra sair UMA chama por olho. */
function juntarOlhos(caixas) {
  const cs = caixas.map((c) => [...c]);
  const perto = (a, b) => a[0] <= b[2] + 2 && b[0] <= a[2] + 2 && a[1] <= b[3] + 2 && b[1] <= a[3] + 2;
  for (let mudou = true; mudou;) {
    mudou = false;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      if (!perto(cs[i], cs[j])) continue;
      const a = cs[i], b = cs.splice(j, 1)[0];
      cs[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
      mudou = true; j--;
    }
  }
  return cs;
}
