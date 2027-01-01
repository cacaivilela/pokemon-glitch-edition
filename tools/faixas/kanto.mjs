// AS GRAVAÇÕES DE KANTO: copia as faixas do PokéMusic (sem recomprimir, só corta o
// sumiço do fim) pra assets/music/pokemusic/ e anota onde cada uma dá a volta.
// Uso: node tools/faixas/kanto.mjs <nome> [nome...]   (um .json por faixa; depois, juntar.mjs)
// As gravações são © Nintendo/Game Freak: a pasta está no .gitignore, só toca em casa.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { MAPA, ALBUM, AJUSTE } from "./mapa.mjs";
import { laco, fino, altura } from "./laco.mjs";
const RAIZ = new URL("../../", import.meta.url).pathname, E = ["fr", "gb", "sw"];
for (const n of process.argv.slice(2)) E.forEach((e, k) => {
  if (!MAPA[n][k]) return;
  const de = `${homedir()}/projetos/pokemusic/musicas/${ALBUM[e]}/${String(MAPA[n][k]).padStart(3, "0")}.ogg`;
  const aj = AJUSTE[`${e}/${n}`], l = aj ? { i: aj[0], f: aj[0] + aj[1] } : laco(de), v = fino(de, l.i, l.f - l.i);
  const pasta = `${RAIZ}assets/music/pokemusic/${e}`; mkdirSync(pasta, { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", de, "-t", String(v.f + 0.6), "-c", "copy", `${pasta}/${n}.ogg`]);
  writeFileSync(`${pasta}/${n}.json`, JSON.stringify({ i: +v.i.toFixed(4), f: +v.f.toFixed(4), lufs: altura(`${pasta}/${n}.ogg`), q: v.q, db: v.db }));
});
