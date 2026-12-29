// A folha (sprite) de quem joga no mapa.
import { DB } from "../data/index.js";

/** A folha de quem joga: hero (menino) ou heroina (menina), e em mapa de
 *  BRAGLITCH os gêmeos de lá, CAIO e LARA (hero_brag / heroina_brag, tools/sprite_caio_lara.py). */
export function folhaDoJogador(st) {
  const menina = st?.player?.genero === "menina";
  const base = menina ? "heroina" : "hero";
  const aqui = DB.KANTO?.[st?.player?.map];
  // A ROUPA escolhida nas OPÇÕES (src/scenes/overworld.js): "kanto" ou "brag"
  const roupa = st?.player?.roupa;
  if (roupa === "kanto") return base;
  if (roupa === "brag") return `${base}_brag`;
  return aqui?.regiao === "braglitch" ? `${base}_brag` : base;
}
