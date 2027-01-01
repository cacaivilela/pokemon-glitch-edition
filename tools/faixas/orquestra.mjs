// BRAGLITCH VERSÃO SWITCH: as mesmas músicas de src/data/musicas-braglitch.js (e o baião
// da batalha), tocadas por uma orquestra de instrumentos gravados, no jeitão do Let's Go.
// Cada uma toca quatro voltas com arranjo crescendo: 1) a banda, 2) + cordas respondendo,
// 3) a melodia troca de mão, 4) todo mundo junto. A MATA DO SACI não entra (nem pense).
//
// Precisa (fora do jogo): npm i spessasynth_core  e o GeneralUser-GS.sf2 (uso livre).
// Uso: node tools/faixas/orquestra.mjs <pasta do node_modules> <arquivo.sf2> <nome> [nome...]
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
const [, , MOD, SF, ...NOMES] = process.argv;
const RAIZ = new URL("../../", import.meta.url).pathname, HZ = 48000;
const { SpessaSynthProcessor, SoundBankLoader } = await import(`${MOD}/node_modules/spessasynth_core/dist/index.js`);
const { MUSICAS_BRAGLITCH: M } = await import(`${RAIZ}src/data/musicas-braglitch.js`);
const { BRAGLITCH_MUSIC } = await import(`${RAIZ}src/data/braglitch.js`);

const T = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const midi = (n) => { const m = /^([A-G]#?)(-?\d)$/.exec(n); return T.indexOf(m[1]) + (+m[2] + 1) * 12; };
const ac = (s) => s.split(" ").map((c) => { const m = /^([A-G]#?)(m?)(7?)$/.exec(c); return { ac: { r: T.indexOf(m[1]), int: [0, m[2] ? 3 : 4, 7, ...(m[3] ? [10] : [])] }, d: 4 }; });
const baiao = { ...BRAGLITCH_MUSIC.batalhaBraglitchBaiao, prog: ac("D D C D D D C A7 G G D D Em A7 D A7") };

// GM: o instrumento de cada timbre do jogo [programa, volume, lado (0 esquerda, 127 direita)]
const INST = { flt: [73, 100, 74], cla: [71, 98, 54], vio: [40, 96, 50], bra: [56, 92, 78], sax: [65, 94, 60], mar: [12, 112, 80], xil: [13, 84, 96],
  pno: [0, 98, 60], epi: [4, 94, 66], plk: [24, 92, 40], org: [19, 50, 64], sin: [14, 60, 88], sup: [48, 60, 64], crs: [5, 66, 92], dst: [27, 82, 84],
  slp: [36, 98, 64], bx: [32, 104, 64], bol: [11, 80, 96] };
/** de cada música: a 2ª voz (quem pega a melodia na 3ª volta) e, se for chip, quem toca a melodia */
const VOZES = { bragSaoLucario: [73, 11], bragBasculinha: [80, 48], bragLitoral: [73, 56], bragRecife: [56, 71], bragSalvador: [56, 73], bragRio: [65, 73],
  bragCuritiba: [0, 40], bragFloripa: [27, 73], bragLiga: [56, 48], bragGinasio: [56, 48], bragSerra: [60, 48], bragManaus: [40, 60], bragOuroPreto: [40, 68],
  bragFundo: [4, 73], bragCaverna: [73, 68], bragChapada: [4, 73], bragCentro: [4, 73], bragLoja: [12, 73], batalhaBraglitch: [21, 56] };
const CALMAS = new Set(["bragCuritiba", "bragOuroPreto", "bragFundo", "bragCaverna", "bragChapada", "bragIlhas", "bragCentro", "bragPantanal", "bragSerra"]);
const FORTES = new Set(["bragGinasio", "batalhaBraglitch", "bragLiga", "bragRecife", "bragManaus"]);
const PECA = { K: 36, S: 38, H: 42, O: 46, C: 49, T: 45, A: 81, M: 80 };

const banco = SoundBankLoader.fromArrayBuffer(readFileSync(SF).buffer);

for (const nome of NOMES) {
  const song = nome === "batalhaBraglitch" ? baiao : M[nome], seg = 60 / song.bpm, ev = [];
  const total = song.tracks[0].notes.reduce((s, [, d = 1]) => s + d, 0), VOLTAS = 4;
  let semente = 7; const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647 - 0.5;
  const canais = []; const canal = (prog, vol, lado, rev = 50, cho = 0) => { const k = canais.length; const c = k >= 9 ? k + 1 : k; canais.push([c, prog, vol, lado, rev, cho]); return c; };
  /** nota no tempo t (em batidas), com um tico de mão humana */
  const nota = (c, n, t, d, v) => { const h = c === 9 ? 0 : acaso() * 0.012, a = t * seg + h;
    ev.push([Math.max(0, a), 1, c, n, Math.max(8, Math.min(127, Math.round(v + acaso() * 8)))], [Math.max(0.03, a + d * seg), 0, c, n]); };
  const acento = (t) => (t % 4 === 0 ? 9 : t % 1 === 0 ? 3 : -5);
  const calma = CALMAS.has(nome), forte = FORTES.has(nome);

  // os instrumentos: a melodia é sempre a primeira faixa
  const [v1, v2] = VOZES[nome] || [null, 48], mel = song.tracks[0], tm = mel.timbre;
  const pMel = v1 ?? (tm ? INST[tm][0] : mel.duty === 0.5 ? 21 : 73);
  const cMel = canal(pMel, 108, 60, 62), cMel2 = canal(v2, 100, 72, 66);
  const cCor = canal(48, calma ? 58 : 50, 56, 80), cResp = canal(49, 62, 34, 78), cTrompa = canal(60, 56, 88, 78);
  const cBri = canal(9, 46, 100, 80), cVln = canal(48, 74, 44, 72), cHar = canal(46, 60, 30, 74);
  const outras = song.tracks.slice(1).map((tr) => {
    if (tr.wave === "bateria" || tr.wave === "ruido" || tr.duty === 0.125) return { tr, c: 9 };
    if (tr.wave === "triangle" || tr.timbre === "bx") return { tr, c: canal(calma ? 32 : 33, 104, 64, 20), baixo: true };
    const i = INST[tr.timbre] || [24, 88, 44];
    return { tr, c: canal(i[0], i[1], i[2], 50, i[0] === 4 ? 30 : 0), baixo: tr.timbre === "slp" };
  });

  for (let g = 0; g < VOLTAS * 2; g++) {            // duas vezes tudo: grava só a segunda (com o rastro da primeira)
    const v = g % VOLTAS, t0 = g * total;
    // A MELODIA
    let t = 0;
    for (const [n, d = 1] of mel.notes) {
      if (n !== "-") {
        const m = midi(n), a = 92 + acento(t), solta = d * (d <= 0.5 ? 0.88 : 0.96);
        if (v !== 2) nota(cMel, m, t0 + t, solta, a);
        if (v === 2) nota(cMel2, m, t0 + t, solta, a - 2);
        if (v === 3) { nota(cVln, m + (m < 76 ? 12 : 0), t0 + t, d * 0.98, a - 18); if (!calma) nota(cMel2, m, t0 + t, solta, a - 26); }
        if ((v === 1 || v === 3) && d >= 1) nota(cBri, m + 12, t0 + t, d, 58);
      }
      t += d;
    }
    // AS CORDAS (a cama), a resposta, a trompa e a harpa, tiradas dos acordes
    t = 0; let antes = 67;
    for (const { ac: { r, int }, d } of song.prog) {
      const tons = int.map((x) => r + x), perto = (alvo) => (x) => { let y = x; while (y < alvo - 6) y += 12; while (y >= alvo + 6) y -= 12; return y; };
      if (v > 0 || calma) for (const x of [...new Set(tons.map(perto(60)))]) nota(cCor, x, t0 + t, d * 1.02, 46 + v * 8);
      if (v === 1 || v === 3) {                    // a resposta: anda pela nota mais perto do acorde, em mínimas
        const passos = d >= 4 ? 2 : 1;
        for (let k = 0; k < passos; k++) {
          const ops = [...tons, tons[1]].flatMap((x) => [55, 67].map((o) => perto(o)(x))).filter((x) => x !== antes && x >= 55 && x <= 76).sort((a, b) => Math.abs(a - antes) - Math.abs(b - antes));
          antes = ops[0] ?? antes; nota(cResp, antes, t0 + t + k * d / passos, d / passos * 0.98, 62);
        }
      }
      if (v >= 2 && (forte || v === 3)) for (const x of tons.slice(0, 3).map(perto(53))) nota(cTrompa, x, t0 + t, d * 0.95, forte ? 66 : 52);
      if (v === 2 || (calma && v === 3)) for (let k = 0; k < d * 2; k++) nota(cHar, perto(66)(tons[k % tons.length]) + (k % 6 > 2 ? 12 : 0), t0 + t + k / 2, 1, 52 + (k % 2 ? 0 : 8));
      t += d;
    }
    // O RESTO DA BANDA, como está escrito
    for (const { tr, c, baixo } of outras) {
      t = 0; const vol = Math.min(1, (tr.vol ?? 0.3) / 0.3);
      let i = 0; const tam = tr.notes.reduce((s, [, d = 1]) => s + d, 0);
      while (t < total - 1e-6) {
        const [n, d = 1] = tr.notes[i++ % tr.notes.length]; if (tam <= 0) break;
        if (n !== "-") {
          if (tr.wave === "bateria") for (const p of n) { const k = p === "T" ? (forte ? 45 : t % 2 < 1 ? 64 : 63) : PECA[p]; if (k) nota(9, k, t0 + t, 0.2, (p === "H" ? 52 : p === "O" ? 56 : p === "S" ? 74 : 88) * (0.55 + 0.45 * vol) + acento(t)); }
          else if (tr.wave === "ruido") nota(9, 82, t0 + t, 0.1, t % 1 === 0 ? 62 : t % 1 === 0.5 ? 48 : 36);
          else if (tr.duty === 0.125) nota(9, t % 1 === 0.5 ? 81 : 80, t0 + t, 0.4, t % 1 === 0.5 ? 58 : 44);
          else nota(c, midi(n) + (baixo && midi(n) < 28 ? 12 : 0), t0 + t, d * (tr.legato ?? 0.9), (baixo ? 88 : 70) + acento(t) + v * 2);
        }
        t += d;
      }
    }
    // o prato na virada pra última volta e um repique no fim dela
    if (!calma) { if (v === 3 || v === 0) nota(9, 49, t0, 2, v === 3 ? 74 : 60); if (v === 3) for (let k = 0; k < 6; k++) nota(9, [38, 38, 48, 47, 45, 43][k], t0 + total - 1.5 + k / 4, 0.2, 58 + k * 6); }
    else if (v === 3) nota(9, 59, t0, 2, 36);
  }

  // TOCA
  const synth = new SpessaSynthProcessor(HZ, { eventsEnabled: false });
  synth.soundBankManager.addSoundBank(banco, "main"); await synth.ready; synth.setSystemParameter("autoAllocateVoices", true);
  while (synth.midiChannels.length < 32) (synth.createMIDIChannel || synth.addNewChannel).call(synth);
  for (const [c, prog, vol, lado, rev, cho] of canais) { synth.programChange(c, prog); synth.controllerChange(c, 7, vol); synth.controllerChange(c, 10, lado); synth.controllerChange(c, 91, rev); synth.controllerChange(c, 93, cho); }
  synth.controllerChange(9, 7, calma ? 70 : 92); synth.controllerChange(9, 91, 40);
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const V = VOLTAS * total * seg, ANTES = 0.5, N = Math.round((2 * V + ANTES) * HZ), E = new Float32Array(N), D = new Float32Array(N);
  let p = 0, k = 0;
  while (p < N) { while (k < ev.length && ev[k][0] * HZ <= p) { const e = ev[k++]; if (e[1]) synth.noteOn(e[2], e[3], e[4]); else synth.noteOff(e[2], e[3]); } const q = Math.min(64, N - p); synth.process(E, D, p, q); p += q; }
  // a volta inteira [V-ANTES, 2V+...]: começa meio segundo antes, pra emenda ficar com o rastro certo
  const de = Math.round((V - ANTES) * HZ), n = N - de, fim = new Float32Array(n * 2);
  for (let j = 0; j < n; j++) { fim[j * 2] = E[de + j]; fim[j * 2 + 1] = D[de + j]; }
  // o fim emenda no começo exato: repete o comecinho depois da volta
  const volta = Math.round(V * HZ), antes = Math.round(ANTES * HZ);
  for (let j = antes + volta; j < n; j++) { fim[j * 2] = fim[(j - volta) * 2]; fim[j * 2 + 1] = fim[(j - volta) * 2 + 1]; }
  const pasta = `${RAIZ}assets/music/braglitch`, raw = `${tmpdir()}/orq-${process.pid}-${nome}.f32`; mkdirSync(pasta, { recursive: true });
  let som = 0; for (const x of fim) som += x * x; const g = 0.13 / Math.sqrt(som / fim.length);   // volume parecido em todas, o limitador segura os picos
  writeFileSync(raw, Buffer.from(fim.buffer));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(HZ), "-ac", "2", "-i", raw, "-af", `volume=${g},alimiter=limit=0.89:attack=4:release=60:level=0`, "-c:a", "libopus", "-b:a", "80k", `${pasta}/${nome}.ogg`]);
  rmSync(raw);
  const l = execFileSync("sh", ["-c", 'ffmpeg -nostdin -hide_banner -i "$1" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2', "sh", `${pasta}/${nome}.ogg`]).toString();
  writeFileSync(`${pasta}/${nome}.json`, JSON.stringify({ i: ANTES, f: +(ANTES + V).toFixed(4), s: ANTES, lufs: +l.match(/I:\s*(-?[\d.]+)/)[1] }));
  console.log(nome, "canais", canais.length, "volta", V.toFixed(1) + "s", l.replace(/\s+/g, " "));
}
