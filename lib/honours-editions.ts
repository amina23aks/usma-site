// Edition-specific facts, checked 2026-12-09. Result data: RSSSF cup archive,
// CAF competition reports and UAFA history; sources stay beside the competition.
const stories: Record<string, Record<string, string>> = {
  championnat: {
    "1962–63": "L’USMA devient le premier champion de l’Algérie indépendante.",
    "1995–96": "Le club retrouve le titre national, trente-trois ans après son premier sacre.",
    "2001–02": "Un troisième championnat, le premier des années 2000.",
    "2002–03": "Le championnat et la Coupe d’Algérie : l’année du doublé.",
    "2004–05": "Le cinquième titre national, le troisième en quatre saisons.",
    "2013–14": "L’USMA redevient championne, neuf ans après son précédent titre.",
    "2015–16": "Un septième championnat rejoint le palmarès usmiste.",
    "2018–19": "Le huitième titre de champion d’Algérie de l’USMA.",
  },
  coupe: {
    "1981": "Première Coupe : victoire 2–1 face à l’ASM Oran.",
    "1988": "Face au CR Belcourt : 0–0, puis 6–5 aux tirs au but.",
    "1997": "Finale gagnée 1–0 face au CA Batna.",
    "1999": "Victoire 2–0 face à la JS Kabylie.",
    "2001": "Finale gagnée 1–0 face au CR Méchria.",
    "2003": "Victoire 2–1 face au CR Belouizdad. Le doublé est acquis.",
    "2004": "Face à la JS Kabylie : 0–0, puis 5–4 aux tirs au but.",
    "2013": "Le derby en finale : victoire 1–0 face au MC Alger.",
    "2025": "Victoire 2–0 face au CR Belouizdad.",
    "2026": "Victoire 2–1 face au CR Belouizdad. L’USMA conserve son titre.",
  },
  "supercoupe-algerie": {
    "2013": "Édition 2013, jouée le 11 janvier 2014 : victoire 2–0 face à l’ES Sétif.",
    "2016": "Victoire 2–0 face au MC Alger à Blida.",
  },
  confederation: {
    "2023": "Face aux Young Africans, l’USMA remporte sa première compétition de la CAF.",
    "2026": "Une deuxième conquête face au Zamalek, après une finale décidée aux tirs au but.",
  },
  "supercoupe-caf": {
    "2023": "Victoire 1–0 face à Al Ahly à Taïf.",
    "2026": "Victoire 3–1 face à Mamelodi Sundowns à Pretoria.",
  },
  arabe: { "2012–13": "L’USMA remporte la Coupe de l’UAFA face à Al-Arabi du Koweït." },
  "division-deux": {
    "1973–74": "Première place de groupe en deuxième division.",
    "1980–81": "Première place de groupe en D2, pendant la saison de la première Coupe d’Algérie.",
    "1986–87": "Une nouvelle première place de groupe en deuxième division.",
    "1994–95": "Première place en D2 avant le championnat remporté la saison suivante.",
  },
};
export function honourEditionStory(id: string, year: string): string {
  return stories[id]?.[year] ?? "";
}
export function honourOrdinal(index: number) { return `${index + 1}${index === 0 ? "er" : "e"}`; }
