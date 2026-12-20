// Conteúdo de cada mapa: saídas, personagens, baús, chefes e encontros.
import { TILEMAPS } from "./mapdata.js";

export const SOLID = new Set(["T", "#", "R", "H", "D", "F", "W", "r", "X", "i", "G", "s", "C", "~", "E"]);

export const MAPS = {
  vila: {
    name: "Brumavale", music: "vila", tiles: TILEMAPS.vila,
    warps: [6, 7, 8].map((y) => ({ x: 29, y, to: "floresta", tx: 1, ty: 7, dir: "right" })),
    npcs: [
      { id: "odete", name: "Anciã Odete", x: 9, y: 6, look: "elder", talk: "odete" },
      { id: "bento", name: "Bento, o mercador", x: 6, y: 4, look: "merchant", talk: "bento" },
      { id: "lia", name: "Lia, a curandeira", x: 21, y: 4, look: "healer", talk: "lia" },
      { id: "tito", name: "Tito", x: 16, y: 12, look: "child", talk: "tito", wander: true },
      { id: "guarda", name: "Guarda Rui", x: 27, y: 5, look: "guard", talk: "guarda" }
    ],
    signs: [{ x: 14, y: 9, text: ["Brumavale. Ao leste, a Floresta Sussurrante."] }],
    chests: [{ x: 3, y: 13, item: "pocao", n: 2, flag: "bau_vila" }],
    encounters: null
  },
  floresta: {
    name: "Floresta Sussurrante", music: "floresta", tiles: TILEMAPS.floresta, bg: "floresta",
    warps: [
      { x: 0, y: 7, to: "vila", tx: 28, ty: 7, dir: "left" },
      { x: 31, y: 1, to: "cripta", tx: 14, ty: 17, dir: "up", need: "chave", locked: ["A porta de pedra da cripta está trancada.", "Talvez o guardião da floresta tenha a chave..."] }
    ],
    npcs: [
      { id: "cavaleiro", name: "Cavaleiro ferido", x: 14, y: 6, look: "knight", talk: "cavaleiro" }
    ],
    signs: [{ x: 17, y: 6, text: ["Norte: Cripta das Cinzas.", "Ninguém que entrou voltou para contar."] }],
    chests: [
      { x: 9, y: 19, item: "pocao", n: 2, flag: "bau_flor1" },
      { x: 35, y: 15, item: "eter", n: 2, flag: "bau_flor2" }
    ],
    bosses: [{ id: "lobo", x: 31, y: 3, sprite: "wolf", flag: "lobo_derrotado",
               intro: ["Um uivo gela o seu sangue.", "O Lobo Sombrio guarda a entrada da cripta!"],
               after: ["Entre as sombras do lobo, você encontra uma chave de pedra.", "Obteve a Chave da Cripta!"], gives: "chave" }],
    encounters: { tiles: ".,:", rate: 1 / 16, groups: [["gosma"], ["gosma", "gosma"], ["morcego"], ["goblin"], ["goblin", "gosma"], ["morcego", "morcego"], ["gosma", "morcego", "gosma"]] }
  },
  cripta: {
    name: "Cripta das Cinzas", music: "cripta", tiles: TILEMAPS.cripta, bg: "cripta", dark: true,
    warps: [{ x: 14, y: 18, to: "floresta", tx: 31, ty: 2, dir: "down" }],
    npcs: [],
    signs: [],
    chests: [
      { x: 1, y: 12, item: "elixir", n: 1, flag: "bau_cripta1" },
      { x: 26, y: 13, item: "eter", n: 2, flag: "bau_cripta2" }
    ],
    bosses: [{ id: "morthal", x: 14, y: 3, sprite: "lich", big: true, flag: "morthal_derrotado", final: true,
               intro: ["“Então a pequena aldeã veio buscar a luz...”", "“O Cristal da Aurora agora alimenta a minha coroa de cinzas!”", "O Rei Lich Morthal se ergue do trono!"] }],
    encounters: { tiles: "f", rate: 1 / 14, groups: [["esqueleto"], ["espectro"], ["esqueleto", "morcego"], ["espectro", "esqueleto"], ["morcego", "morcego", "morcego"]] }
  }
};

// falas: listas de páginas; algumas mudam conforme o progresso (flags)
export function dialogue(id, hero) {
  const f = hero.flags;
  switch (id) {
    case "odete":
      if (f.morthal_derrotado) return ["Aria... a névoa se foi.", "Brumavale vai cantar o seu nome por muitas gerações."];
      if (f.chave) return ["A chave da cripta! Você venceu o Lobo Sombrio.", "Agora, a Cripta das Cinzas. Morthal teme a luz, lembre-se disso."];
      return ["Aria! Que bom que você veio.",
        "O Rei Lich Morthal roubou o Cristal da Aurora. Desde então, uma névoa de cinzas cobre Brumavale.",
        "A cripta dele fica ao norte da Floresta Sussurrante, guardada pelo Lobo Sombrio.",
        "Fale com Bento para comprar suprimentos, e com Lia quando precisar descansar."];
    case "bento": return ["Bem-vinda à minha banca! Dê uma olhada."];
    case "lia": return ["Descanse um pouco, minha querida.", "Vida e magia recuperadas. Sua jornada foi registrada (jogo salvo)."];
    case "tito": return f.morthal_derrotado ? ["Você é a heroína mais legal do mundo!"]
      : ["Sabia que gosmas odeiam fogo? Minha avó disse que uma Chama derrete elas na hora!"];
    case "guarda": return f.chave ? ["Boa sorte na cripta. Leve éteres para as suas magias."]
      : ["A floresta anda cheia de goblins e morcegos.", "Se a vida ficar baixa, volte e fale com a Lia."];
    case "cavaleiro": return ["Ugh... os mortos-vivos da cripta quase não sentem as espadas.",
      "Dizem que a Luz da Aurora, uma magia antiga, é o que eles mais temem.", "Quem ficar forte o bastante aprende a usá-la."];
    default: return ["..."];
  }
}

export const SHOP = ["pocao", "eter"];

/** Sorteia um grupo de inimigos. No nível 1 só aparecem inimigos sozinhos. */
export function pickEncounter(mapId, hero, rng) {
  const groups = MAPS[mapId].encounters.groups;
  const pool = hero.level < 2 ? groups.filter((g) => g.length === 1) : groups;
  return rng.pick(pool.length ? pool : groups);
}
