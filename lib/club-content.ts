// Senior men's honours. Edition years are used for cups, season labels for leagues.
// Sources are kept with every record; lower-division titles remain a separate category.
export const honours = [
    {
        id: "championnat", label: "Championnat d’Algérie", short: "Championnat", image: "league", scope: "National · Première division",
        years: ["1962–63", "1995–96", "2001–02", "2002–03", "2004–05", "2013–14", "2015–16", "2018–19"],
        title: "Le premier champion. Et une histoire qui continue.",
        text: "En 1963, l’USMA devient le premier champion de l’Algérie indépendante. Le titre de 1996 ouvre une nouvelle période de succès, suivie de trois sacres dans les années 2000 et de trois autres dans les années 2010.",
        highlight: "2002–03", moment: "La saison du doublé : championnat et Coupe d’Algérie se rejoignent dans la vitrine rouge et noire.",
        source: "https://www.rsssf.org/tablesa/algchamp.html", sourceLabel: "RSSSF · Archives du championnat",
    },
    {
        id: "coupe", label: "Coupe d’Algérie", short: "Coupe d’Algérie", image: "domestic", scope: "National · Coupe",
        years: ["1981", "1988", "1997", "1999", "2001", "2003", "2004", "2013", "2025", "2026"],
        title: "Dix coupes. Des générations de souvenirs.",
        text: "La première arrive en 1981. Les années 1997 à 2004 en apportent cinq autres. Après 2013, les victoires de 2025 et 2026 face au CR Belouizdad portent le total à dix.",
        highlight: "2026", moment: "Une victoire 2–1 face au CR Belouizdad, au stade Nelson-Mandela : l’USMA conserve la Coupe et signe son dixième succès.",
        source: "https://www.cafonline.com/news/usm-alger-edge-belouizdad-to-win-record-10th-algerian-cup/", sourceLabel: "CAF · Les dix sacres",
    },
    {
        id: "supercoupe-algerie", label: "Supercoupe d’Algérie", short: "Supercoupe nationale", image: "national-super", scope: "National · Supercoupe",
        years: ["2013", "2016"], title: "Une rencontre. Un trophée à conquérir.",
        text: "Les éditions 2013 et 2016 reviennent à l’USMA. Le second succès est acquis face au MC Alger, sur le score de 2–0, au stade Mustapha-Tchaker de Blida.",
        highlight: "2016", moment: "Les buts de Chafaï et Meftah offrent la deuxième Supercoupe nationale au club.",
        source: "https://radioalgerie.dz/news/fr/article/20161101/92787.html", sourceLabel: "Radio Algérienne · Finale 2016",
    },
    {
        id: "confederation", label: "Coupe de la Confédération CAF", short: "Confédération CAF", image: "confederation", scope: "Afrique · Coupe de la Confédération",
        years: ["2023", "2026"], title: "Alger écrit son nom sur le continent.",
        text: "Le premier sacre de 2023 face aux Young Africans ouvre le chapitre. En 2026, l’USMA décroche un deuxième titre face à Zamalek, au terme d’une finale décidée aux tirs au but.",
        highlight: "2026", moment: "La séance de tirs au but se termine à 8–7 pour les Rouge et Noir : une deuxième Coupe de la Confédération.",
        source: "https://www.cafonline.com/fr/supercoupe/news/usm-alger-veut-creer-une-nouvelle-surprise-face-a-mamelodi-sundowns-en-totalenergies-caf-supercoupe-2026/", sourceLabel: "CAF · Les campagnes continentales",
    },
    {
        id: "supercoupe-caf", label: "Supercoupe de la CAF", short: "Supercoupe CAF", image: "supercup", scope: "Afrique · Supercoupe",
        years: ["2023", "2026"], title: "Les grandes nuits laissent une étoile.",
        text: "En 2023, l’USMA bat Al Ahly 1–0 à Taïf. Le deuxième titre arrive en 2026 à Pretoria, grâce à une victoire 3–1 face à Mamelodi Sundowns.",
        highlight: "2026", moment: "Draoui, Radouani et Khaldi inscrivent les trois buts du succès face à Mamelodi Sundowns.",
        source: "https://www.cafonline.com/caf-super-cup/news/usm-alger-stun-mamelodi-sundowns-to-win-totalenergies-caf-super-cup-for-second-time/", sourceLabel: "CAF · Supercoupe 2026",
    },
    {
        id: "arabe", label: "Coupe de l’UAFA", short: "Coupe arabe", image: "arab", scope: "Monde arabe · Clubs",
        years: ["2012–13"], title: "Une conquête arabe, une fête algéroise.",
        text: "L’édition 2012–2013 de la Coupe de l’Union des associations arabes de football est remportée par l’USMA. Al-Arabi du Koweït est finaliste ; la manche décisive se joue à Alger.",
        highlight: "2012–13", moment: "Le titre arabe s’ajoute à la Coupe d’Algérie pendant une année 2013 particulièrement marquante.",
        source: "https://uafa-ac.com/en/3239/", sourceLabel: "UAFA · Histoire de la compétition",
    },
    {
        id: "division-deux", label: "Championnat de deuxième division", short: "Deuxième division", image: "division-two", scope: "National · Titres de groupe / D2",
        years: ["1973–74", "1980–81", "1986–87", "1994–95"], title: "Les retours font aussi partie de l’histoire.",
        text: "Les premières places de deuxième division appartiennent aussi au parcours du club. Elles sont présentées séparément des titres de l’élite et des coupes internationales.",
        highlight: "1994–95", moment: "Le retour parmi l’élite précède le championnat remporté dès la saison suivante.",
        source: "https://fr.wikipedia.org/wiki/Statistiques_et_records_de_l%27USM_Alger", sourceLabel: "Archives · Palmarès de deuxième division",
    },
];
export const milestones = [
    { year: "1937", title: "Tout commence à Alger.", text: "Le 5 juillet 1937, un club prend racine à Alger. Son nom s’inscrit peu à peu dans la vie de la ville ; le rouge et le noir deviennent un lien entre ceux qui jouent, ceux qui encouragent et ceux qui transmettent cette histoire.", image: "history-casbah", source: "https://fr.wikipedia.org/wiki/USM_Alger" },
    { year: "1963", title: "Les premiers champions.", text: "En 1963, l’USMA inscrit son nom en tête du premier championnat de l’Algérie indépendante. Ce premier sacre ouvre le palmarès national du club et laisse aux générations suivantes un point de départ auquel revenir.", image: "history-casbah", source: "https://www.rsssf.org/tablesa/algchamp.html" },
    { year: "1981", title: "La première coupe.", text: "En 1981, la Coupe d’Algérie rejoint pour la première fois la vitrine usmiste. La compétition devient un autre fil du récit rouge et noir : celui des parcours à élimination directe et des finales dont le souvenir reste.", image: "trophy-domestic", source: "https://www.cafonline.com/news/usm-alger-edge-belouizdad-to-win-record-10th-algerian-cup/" },
    { year: "2003", title: "Le doublé rouge et noir.", text: "La saison 2002–2003 réunit deux conquêtes : le championnat et la Coupe d’Algérie. Ce doublé rassemble, dans une même année sportive, la régularité d’un parcours de championnat et l’intensité de la coupe.", image: "trophy-domestic", source: "https://fr.wikipedia.org/wiki/USM_Alger" },
    { year: "2013", title: "Un horizon plus large.", text: "En 2013, la Coupe de l’UAFA élargit l’horizon du club. Le titre arabe rejoint les succès nationaux et ajoute une nouvelle destination à une histoire jusque-là principalement écrite sur les terrains algériens.", image: "trophy-arab", source: "https://uafa-ac.com/en/3239/" },
    { year: "2023", title: "L’Afrique, enfin.", text: "En 2023, l’USMA conquiert la Coupe de la Confédération, puis la Supercoupe de la CAF. Deux trophées, une même année : le chapitre africain prend une place nouvelle dans la mémoire rouge et noire.", image: "trophy-confederation", source: "https://www.cafonline.com/fr/supercoupe/news/usm-alger-veut-creer-une-nouvelle-surprise-face-a-mamelodi-sundowns-en-totalenergies-caf-supercoupe-2026/" },
    { year: "2026", title: "De nouvelles étoiles.", text: "La saison 2026 prolonge le récit avec la Coupe d’Algérie, la Coupe de la Confédération et la Supercoupe de la CAF. Ces victoires s’ajoutent aux précédentes ; elles n’effacent pas les premières pages, elles leur répondent.", image: "trophy-supercup", source: "https://www.cafonline.com/caf-super-cup/news/usm-alger-stun-mamelodi-sundowns-to-win-totalenergies-caf-super-cup-for-second-time/" },
];
// Only partners supported by current kit/partnership reports are shown.
export const partners = [
    { name: "Groupe SERPORT", image: "/images/sponsors/serport.png", role: "Groupe actionnaire", url: "https://g-serport.dz/" },
    { name: "Macron", image: "/images/sponsors/macron.svg", role: "Équipementier", url: "https://www.macron.com/" },
    { name: "realme", image: "/images/sponsors/realme.svg", role: "Partenaire", url: "https://www.realme.com/" },
];
export const socialLinks = [
    { name: "Instagram", url: "https://www.instagram.com/usmaofficiel/", icon: "ig" },
    { name: "Facebook", url: "https://www.facebook.com/USMAofficielle/", icon: "fb" },
    { name: "YouTube", url: "https://www.youtube.com/channel/UCakAGfjrv4krOHSh5mCEqJg", icon: "yt" },
    { name: "X", url: "https://x.com/USMAofficiel", icon: "x" },
];
