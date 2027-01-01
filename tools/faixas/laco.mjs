// ACHA O LAÇO de uma gravação: onde a música volta a tocar igualzinha (as trilhas
// tocam a música duas vezes e somem no fim). Devolve { i, f, q }: volta de f pra i.
import { execFileSync } from "node:child_process";
const HZ = 48000, R = 8, HOP = 160;           // 6 kHz pra comparar; um quadro a cada 160 = 26,7 ms
export const pcm = (arq, hz = HZ) => {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", arq, "-ac", "1", "-ar", String(hz), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
  return new Float32Array(b.buffer, b.byteOffset, b.length >> 2);
};
export function altura(arq) {                 // LUFS
  const t = execFileSync("sh", ["-c", 'ffmpeg -nostdin -hide_banner -i "$1" -vn -af ebur128 -f null - 2>&1 | grep "I:" | tail -1', "sh", arq]).toString();
  return +t.match(/I:\s*(-?[\d.]+)/)[1];
}
const corr = (x, a, b, n) => { let s = 0, p = 1e-9, q = 1e-9; for (let k = 0; k < n; k++) { const u = x[a + k] || 0, v = x[b + k] || 0; s += u * v; p += u * u; q += v * v; } return s / Math.sqrt(p * q); };
/** as "cores" de cada quadro: a força de 36 notas (Goertzel), sem o volume */
function quadros(x) {
  const N = 1024, n = Math.floor((x.length - N) / HOP), M = 48, F = [];
  const w = Array.from({ length: M }, (_, k) => 2 * Math.cos(2 * Math.PI * 110 * 2 ** (k / 12) / 6000));
  for (let j = 0; j < n; j++) {
    const v = new Float32Array(M); let t = 1e-9;
    for (let k = 0; k < M; k++) { let a = 0, b = 0; const c = w[k]; for (let i = 0; i < N; i += 1) { const s = x[j * HOP + i] + c * a - b; b = a; a = s; } v[k] = Math.sqrt(Math.max(0, a * a + b * b - c * a * b)); t += v[k] * v[k]; }
    t = Math.sqrt(t); for (let k = 0; k < M; k++) v[k] /= t; F.push(v);
  }
  return F;
}
export function laco(arq) {
  const x48 = pcm(arq), x = pcm(arq, HZ / R), F = quadros(x), n = F.length, dt = HOP / 6000;
  const sim = (a, b) => { let s = 0; const u = F[a], v = F[b]; for (let k = 0; k < u.length; k++) s += u[k] * v[k]; return s; };
  // o fim útil: antes do sumiço (o volume cai) e do silêncio
  const rms = F.map((_, j) => { let s = 0; for (let i = 0; i < HOP; i++) s += x[j * HOP + i] ** 2; return Math.sqrt(s / HOP); });
  const med = [...rms].sort((a, b) => a - b)[n >> 1]; let util = n; while (util > 1 && rms[util - 1] < med * 0.25) util--;
  const cand = [];
  for (let L = Math.round(4 / dt); L < util - 60; L++) {
    const de = 0, ate = util - L; let s = 0, c = 0;
    // olha o trecho final em que ainda dá pra comparar (até 25 s)
    for (let a = Math.max(de, ate - Math.round(25 / dt)); a < ate; a += 2) { s += sim(a, a + L); c++; }
    if (c > 30) cand.push([s / c, L]);
  }
  cand.sort((a, b) => b[0] - a[0]); if (!cand.length) return null;
  const topo = cand[0][0];
  // a volta mais CURTA entre as quase tão boas quanto a melhor
  const boa = cand.filter(([s]) => s > topo - 0.006).sort((a, b) => a[1] - b[1])[0];
  let L = boa[1]; for (const [s, l] of cand) if (Math.abs(l - L) < 8 && s > cand.find((c) => c[1] === L)[0]) L = l;
  // onde começa a ser igual
  const J = Math.round(1 / dt); let ini = 0;
  for (let a = util - L - J - 1; a >= 0; a--) { let s = 0; for (let k = 0; k < J; k++) s += sim(a + k, a + k + L); if (s / J < Math.min(0.9, topo - 0.08)) { ini = a + J; break; } }
  ini = Math.min(ini + 4, Math.max(0, util - L - J - 2));
  // acerta na amostra, pela onda
  const A = ini * HOP * R + 4800, n48 = 24000; let m = [-2, 0];
  for (let d = -2600; d <= 2600; d += 4) { const c = corr(x48, A, A + L * HOP * R + d, 6000); if (c > m[0]) m = [c, d]; }
  const base = m[1]; m = [-2, 0]; for (let d = base - 6; d <= base + 6; d++) { const c = corr(x48, A, A + L * HOP * R + d, n48); if (c > m[0]) m = [c, d]; }
  const La = L * HOP * R + m[1];
  return { i: A / HZ, f: (A + La) / HZ, q: +topo.toFixed(3), onda: +m[0].toFixed(3), dur: x48.length / HZ };
}

/** acerta o tamanho da volta olhando 10 pedaços da música ao mesmo tempo (meio por meio milissegundo) */
export function fino(arq, i, L) {
  const H = 12000, x = pcm(arq, H), L0 = Math.round(L * H), a0 = Math.round(i * H), W = 4000;
  const fim = Math.max(a0 + H, x.length - 11 * H - L0), jan = Array.from({ length: 10 }, (_, j) => Math.round(a0 + (fim - a0) * j / 10));
  let m = [-9, 0];
  for (let d = -900; d <= 900; d++) {
    let t = 0, c = 0;
    for (const a of jan) {
      if (a + L0 + d + W > x.length) continue;
      let s = 0, p = 1e-9, q = 1e-9;
      for (let k = 0; k < W; k += 2) { const u = x[a + k], v = x[a + L0 + d + k]; s += u * v; p += u * u; q += v * v; }
      t += s / Math.sqrt(p * q); c++;
    }
    if (c && t / c > m[0]) m = [t / c, d];
  }
  const vol = (a) => { let s = 0; for (let k = 0; k < 2 * H; k++) s += (x[a + k] || 0) ** 2; return Math.sqrt(s / 2 / H); };
  const Lf = L0 + m[1];
  return { i, f: i + Lf / H, q: +m[0].toFixed(2), db: +(20 * Math.log10(vol(a0 + Lf) / vol(a0))).toFixed(1) };
}
