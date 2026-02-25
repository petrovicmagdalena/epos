export const PLANS = [
  {
    id: "standard",
    name: "Standard Balance",
    price: 1590,
    period: "dan",
    tag: "Najpopularnije",
    desc: "Balansiran meni za svakodnevnu energiju. Idealno za zaposlene i studente.",
    bullets: ["3–4 obroka dnevno", "NutriBox Score na svakom obroku", "Fleksibilna narudžbina"],
  },
  {
    id: "fit",
    name: "Fit Cut",
    price: 1690,
    period: "dan",
    tag: "Kalorijski cilj",
    desc: "Lagani obroci sa fokusom na deficit, uz dobar odnos proteina i vlakana.",
    bullets: ["Manje kalorija, više proteina", "Predlog jelovnika na osnovu cilja", "Opcija pauziranja plana"],
  },
  {
    id: "veggie",
    name: "Veggie Smart",
    price: 1650,
    period: "dan",
    tag: "Vegetarijanski",
    desc: "Biljno bazirani obroci, sezonske namirnice i raznovrstan jelovnik.",
    bullets: ["Vegetarijanski meni", "Sezonski sastojci", "LocalBox dodatak (opciono)"],
  },
];

export function formatRSD(amount) {
  return new Intl.NumberFormat("sr-RS").format(Number(amount || 0)) + " RSD";
}

export function uid(prefix = "nb") {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}