// Junta os .json de kanto.mjs e orquestra.mjs em src/data/faixas-musica.js
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
const RAIZ = new URL("../../", import.meta.url).pathname, A = `${RAIZ}assets/music/`;
const ler = (p) => (existsSync(A + p) ? Object.fromEntries(readdirSync(A + p).filter((f) => f.endsWith(".json")).sort().map((f) => {
  const { i, f: fim, s, lufs } = JSON.parse(readFileSync(`${A}${p}/${f}`)); return [f.slice(0, -5), [i, fim, lufs, ...(s ? [s] : [])]]; })) : {});
const txt = (o) => "{\n" + Object.entries(o).map(([k, v]) => `    ${k}: [${v.join(", ")}],`).join("\n") + "\n  }";
writeFileSync(`${RAIZ}src/data/faixas-musica.js`, `// GERADO por tools/faixas/juntar.mjs — não editar à mão.
// As músicas GRAVADAS de cada estilo (src/core/estilomusica.js):
// nome: [começo da volta, fim da volta, volume em LUFS, de onde começa a tocar]
export const FAIXAS = {
  // do PokéMusic, em assets/music/pokemusic/ (só na máquina de casa, .gitignore)
  fr: ${txt(ler("pokemusic/fr"))},
  gb: ${txt(ler("pokemusic/gb"))},
  sw: ${txt(ler("pokemusic/sw"))},
  // as músicas de BRAGLITCH tocadas pela orquestra (tools/faixas/orquestra.mjs)
  brag: ${txt(ler("braglitch"))},
};
`);
