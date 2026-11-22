// MOD PRONTO: RANDOMIZADOR (pedido do CAIO, 12/nov/2026).
//
// Sorteia os Pokémon do jogo. Cada espécie vira SEMPRE A MESMA outra (o
// RATTATA vira, digamos, um SNEASEL em todo lugar), escolhida entre as de
// força parecida (o total de atributos perto), pra o jogo não ficar
// impossível nem fácil demais. A semente vem da página de mods: NOVA SEMENTE
// sorteia tudo de novo; a mesma semente dá sempre o mesmo resultado.
//
// Este arquivo também serve de EXEMPLO de mod que mexe no jogo pelo `aplicar`.

export default {
  nome: "RANDOMIZADOR",
  usaSemente: true,      // a página mostra o botão NOVA SEMENTE

  // a página de mods mostra estas opções (liga/desliga); o `aplicar` recebe em api.opcoes
  opcoes: [
    { id: "tudo", nome: "NENHUM ESCAPA: todo Pokémon do jogo (presentes, lendários, ovos, fósseis, chefes...)", padrao: true },
    { id: "fusoes", nome: "Fusões dos treinadores e líderes viram fusões sorteadas", padrao: true },
    { id: "selvagens", nome: "Sortear os selvagens de cada mapa", padrao: true },
    { id: "treinadores", nome: "Sortear os times dos treinadores", padrao: true },
    { id: "iniciais", nome: "Sortear os três iniciais do laboratório", padrao: true },
    { id: "surtos", nome: "Surtos em massa: cada bicho sorteado (até lendário)", padrao: true },
    { id: "lendarios", nome: "Lendários podem aparecer no sorteio", padrao: false },
    { id: "fixo", nome: "Cada espécie vira sempre a mesma outra (desligado = cada um sorteado na hora)", padrao: false },
    { id: "parecidos", nome: "Só troca por um de força parecida", padrao: false },
  ],

  aplicar(DB, api) {
    const op = api.opcoes || {};
    const semente = api.semente || 1;

    // um sorteador com semente: o mesmo texto + a mesma semente = o mesmo número
    const sorteio = (texto) => {
      let h = semente ^ 0x9e3779b9;
      for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x85ebca6b);
      return () => {
        h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
        return ((h ^= h >>> 15) >>> 0) / 4294967296;
      };
    };

    // QUEM PODE SAIR: as espécies "normais" da Pokédex nacional (sem mega,
    // forma, fusão, as inventadas de Braglitch...)
    const lenda = (s) => s.catchRate <= 10 || s.bst >= 660;
    const pode = (s) => s && s.dex >= 1 && s.dex <= 1025 && !s.formaDe && !s.mega && !s.megaDe && !s.forma
      && !s.hack && !s.vinculo && !s.secreto && !s.unicaDe && !s.braglitch && !s.conectada && !s.fusao
      && !(s.spriteDex && s.spriteDex !== s.dex) && (op.lendarios || !lenda(s));
    const todos = Object.values(DB.SPECIES).filter(pode);
    if (!todos.length) return;

    // A TROCA: espécie -> outra, sempre a mesma pra mesma semente
    const troca = new Map();
    const novo = (id) => {
      const s = DB.SPECIES[id];
      if (!s || s.fusao || String(id).startsWith("fus-")) return id;       // fusão e o que não existe ficam
      if (troca.has(id)) return troca.get(id);
      const r = sorteio("bicho:" + id);
      let lista = todos;
      if (op.parecidos === true && s.bst) {
        for (const folga of [0.1, 0.2, 0.35]) {
          const perto = todos.filter((o) => Math.abs(o.bst - s.bst) <= s.bst * folga);
          if (perto.length >= 6) { lista = perto; break; }
        }
      }
      const escolhido = lista[Math.floor(r() * lista.length)].id;
      troca.set(id, escolhido);
      return escolhido;
    };

    // 0: NENHUM ESCAPA (pedido do CAIO, 13/nov/2026): a troca entra no
    // createMon (src/systems/mon.js), então vale pra todo Pokémon que nasce —
    // presente, lendário parado, ovo, fóssil, raid, chefe, a fenda, a pesca...
    // Só o que já é seu fica (o inicial escolhido, troca online, o GO). O
    // MISSINGNO., o GLITCH, as fusões e os secretos ficam como são.
    // Com ela ligada, os passos 1 e 2 (selvagens e treinadores) não rodam: a
    // troca ia acontecer duas vezes (RATTATA -> SNEASEL -> outro).
    const tudo = op.tudo !== false;
    if (tudo) {
      const sorteavel = (s) => s && !s.fusao && !s.hack && !s.secreto && !s.mega && !s.megaDe && !s.formaDe && !s.forma && !s.conectada
        && !(s.types || []).includes("GLITCH") && !String(s.id).startsWith("missingno")
        && ((s.dex >= 1 && s.dex <= 1025) || s.braglitch);
      // "não tá muito aleatório" (o CAIO): sem o FIXO, cada Pokémon que nasce é
      // sorteado NA HORA — dois RATTATA da mesma grama viram dois bichos diferentes
      const naHora = (id) => {
        const s = DB.SPECIES[id];
        let lista = todos;
        if (op.parecidos === true && s.bst) {
          for (const folga of [0.1, 0.2, 0.35]) {
            const perto = todos.filter((o) => Math.abs(o.bst - s.bst) <= s.bst * folga);
            if (perto.length >= 6) { lista = perto; break; }
          }
        }
        return lista[Math.floor(Math.random() * lista.length)].id;
      };
      // AS FUSÕES (o GEODUNIX do BROCK...): viram a fusão de dois sorteados —
      // três, se era tripla (pedido do CAIO, 13/nov/2026). As que VOCÊ faz não
      // passam aqui (src/systems/fusao.js manda `semRandom`).
      const ehFusao = (id) => /^fus-[a-z0-9]+-[a-z0-9]+/.test(String(id));
      const fusaoSorteada = (id) => {
        const r = op.fixo === true ? sorteio("fusao:" + id) : Math.random;
        const pega = () => todos[Math.floor(r() * todos.length)].id;
        const n = String(id).split("~")[0].split("-").length - 1;
        const ids = [pega()];
        while (ids.length < Math.min(3, n)) { const x = pega(); if (!ids.includes(x)) ids.push(x); }
        return "fus-" + ids.join("-");
      };
      DB.RANDOM_ESPECIE = (id) => {
        if (ehFusao(id)) return op.fusoes !== false ? fusaoSorteada(id) : id;
        if (!sorteavel(DB.SPECIES[id])) return id;
        return op.fixo === true ? novo(id) : naHora(id);
      };
      // as TROCAS dos NPCs: a fala diz o nome do que ele dá, então sorteia na tabela
      for (const t of DB.TROCAS || []) if (t?.da?.especie && DB.SPECIES[t.da.especie]) t.da = { ...t.da, especie: novo(t.da.especie) };
    }

    // 1: OS SELVAGENS de cada mapa (a mesma tabela, com outra espécie)
    if (op.selvagens !== false && !tudo) {
      for (const mapa of Object.values(DB.MAPS || {})) {
        if (!Array.isArray(mapa.encounters)) continue;
        mapa.encounters = mapa.encounters.map((e) => (e?.id ? { ...e, id: novo(e.id) } : e));
      }
    }

    // 1b: OS SURTOS EM MASSA (src/systems/surtos.js): no surto, CADA bicho que
    // nasce é sorteado na hora — "surto de pikachu pode spawnar um magikarp, um
    // rayquaza, tudo" (o CAIO, 13/nov/2026). Por isso aqui entram os lendários
    // mesmo com a opção deles desligada.
    if (op.surtos !== false) {
      const comLendas = Object.values(DB.SPECIES).filter((s) => s && s.dex >= 1 && s.dex <= 1025 && !s.formaDe && !s.mega && !s.megaDe
        && !s.forma && !s.hack && !s.vinculo && !s.secreto && !s.unicaDe && !s.braglitch && !s.conectada && !s.fusao
        && !(s.spriteDex && s.spriteDex !== s.dex));
      DB.SURTO_ALEATORIO = comLendas.map((s) => s.id);
    }

    // 2: OS TREINADORES (o time de cada um, mesmo nível)
    if (op.treinadores !== false && !tudo) {
      for (const mapa of Object.values(DB.MAPS || {})) {
        for (const npc of mapa.npcs || []) {
          const t = npc.trainer;
          if (!t || !Array.isArray(t.party)) continue;
          t.party = t.party.map((m) => (m?.id ? { ...m, id: novo(m.id) } : m));
        }
      }
    }

    // 3: OS INICIAIS: três primeiras formas que evoluem, diferentes entre si
    if (op.iniciais !== false) {
      const temEvolucao = (s) => (DB.EVOLUTIONS?.[s.id] || []).some((r) => DB.SPECIES[r.to]);
      const comeco = todos.filter((s) => !DB.PRE_EVOLUCAO?.[s.id] && temEvolucao(s) && !lenda(s));
      const r = sorteio("iniciais");
      const tres = [];
      while (tres.length < 3 && comeco.length) tres.push(comeco.splice(Math.floor(r() * comeco.length), 1)[0].id);
      if (tres.length === 3) {
        const antes = DB.STARTERS ? [...DB.STARTERS] : [];
        DB.STARTERS = tres;
        // as bolas da mesa do laboratório (src/data/maps.js, `starter`)
        for (const mapa of Object.values(DB.MAPS || {})) {
          for (const npc of mapa.npcs || []) {
            const i = antes.indexOf(npc.starter);
            if (npc.starter && i >= 0) npc.starter = tres[i];
          }
        }
      }
    }
  },
};
