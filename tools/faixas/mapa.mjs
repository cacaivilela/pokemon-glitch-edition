// QUAL FAIXA DO POKÉMUSIC é qual música de Kanto: [FireRed, Game Boy, Switch (Let's Go)].
// O número é o do arquivo em ~/projetos/pokemusic/musicas/<álbum>/<nº>.ogg. 0 = aquele jogo não tem.
export const ALBUM = { fr: "pkmn-frlg-soundtrack", gb: "pkmn-rgby-soundtrack", sw: "pkmn-lgpe-soundtrack" };
export const MAPA = {
  frPallet: [4, 3, 4], frRota1: [12, 11, 9], frRota3: [28, 26, 28], frRota11: [38, 37, 39], frRota24: [32, 30, 36],
  frPewter: [15, 16, 22], frFuchsia: [31, 29, 35], frVermilion: [35, 34, 37], frLavender: [39, 38, 40],
  frCeladon: [41, 40, 42], frCinnabar: [53, 46, 56], frFloresta: [19, 19, 17], frTorre: [40, 39, 41],
  frSevii: [61, 0, 0], frSevii45: [57, 0, 0], frSevii67: [62, 0, 0],
  frLab: [6, 5, 7], frCentro: [16, 17, 11], frCaverna: [30, 28, 30], frGinasio: [23, 23, 23],
  frSelvagem: [13, 13, 48], frTreinador: [9, 8, 14], frLider: [25, 24, 24], frCampeao: [69, 49, 59],
  frCarvalho: [5, 4, 5], frSiga: [21, 21, 6], frRival: [8, 7, 27],
  frTreinadorMenino: [20, 20, 13], frTreinadorMenina: [29, 27, 21], frRocket: [47, 43, 31],
  frSurf: [51, 45, 55], frBicicleta: [37, 36, 101], frSilph: [49, 44, 54], frEsconderijo: [46, 42, 44],
  frMansao: [54, 47, 57], frCassino: [42, 41, 43], frEstradaVitoria: [68, 48, 58], frNavio: [36, 35, 38],
  frLenda: [52, 0, 0], frMewtwo: [66, 0, 0], frDeoxys: [74, 0, 0],
};
// onde o achador erra (caiu no sumiço do fim, ou pegou duas voltas): [começo da volta, tamanho] em segundos
export const AJUSTE = {
  "gb/frEstradaVitoria": [12, 26.53], "gb/frCentro": [2, 28.95], "gb/frLab": [4, 14.07], "gb/frNavio": [4, 32.15],
  "gb/frPallet": [4, 32.14], "gb/frCampeao": [30, 60.47], "gb/frLavender": [20, 38.18], "gb/frVermilion": [4, 23.51],
  "gb/frPewter": [4, 57.87], "gb/frMansao": [30, 57.9], "fr/frSurf": [20, 28.93], "fr/frGinasio": [4, 33.9],
  "fr/frVermilion": [4, 37.41], "fr/frNavio": [20, 63.39], "fr/frFloresta": [4, 105.48],
};
