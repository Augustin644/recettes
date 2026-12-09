import { catColor } from "./constants";

/* Une recette « sportive » est une recette dont l'apport protéique par portion
   atteint ce seuil (en grammes). Les recettes sans données nutritionnelles
   ne peuvent pas être évaluées et sont donc exclues du livre Sportif. */
export const SPORTIF_MIN_PROTEIN = 20;

export const proteinOf = (recipe) => {
  const p = recipe?.nutrition?.perServing?.protein;
  return typeof p === "number" && Number.isFinite(p) ? p : 0;
};

export const BOOKS = [
  { id: "toutes", label: "Toutes les recettes", icon: "book", color: "var(--accent)", kind: "all" },
  { id: "plats", label: "Plats", icon: "pot", color: catColor("Plats"), kind: "cat", cat: "Plats" },
  { id: "entrees", label: "Entrées", icon: "salad", color: catColor("Entrées"), kind: "cat", cat: "Entrées" },
  { id: "desserts", label: "Desserts", icon: "cake", color: catColor("Desserts"), kind: "cat", cat: "Desserts" },
  { id: "boulangerie", label: "Boulangerie", icon: "bread", color: catColor("Boulangerie"), kind: "cat", cat: "Boulangerie" },
  { id: "boissons", label: "Boissons", icon: "cup", color: catColor("Boissons"), kind: "cat", cat: "Boissons" },
  { id: "condiments", label: "Sauces & Condiments", icon: "jar", color: catColor("Sauces & Condiments"), kind: "cat", cat: "Sauces & Condiments" },
  { id: "sportif", label: "Sportif", icon: "dumbbell", color: "var(--success)", kind: "sportif" },
  { id: "autre", label: "Autre", icon: "plate", color: catColor("Autre"), kind: "cat", cat: "Autre" },
];

/* Icônes et couleurs proposées à la création d'un livre personnalisé */
export const BOOK_ICONS = ["book", "pot", "salad", "cake", "bread", "cup", "jar", "dumbbell", "plate", "leaf", "heart", "flame"];
export const BOOK_COLORS = ["#FF5A36", "#3DA5D9", "#33A16B", "#C9518B", "#C98A2C", "#7C6AE8", "#6E6E73"];

export const customToBook = (b) => ({
  id: b.id,
  label: b.label,
  icon: b.icon || "book",
  color: b.color || "var(--accent)",
  kind: "cat",
  cat: b.label,
  custom: true,
});

export const allBooks = (customBooks = []) => [...BOOKS, ...customBooks.map(customToBook)];

export const getBook = (id, customBooks = []) => allBooks(customBooks).find((b) => b.id === id) || null;

export const recipesForBook = (recipes, book) => {
  if (!book) return [];
  if (book.kind === "all") return recipes;
  if (book.kind === "sportif") {
    return recipes.filter((r) => proteinOf(r) >= SPORTIF_MIN_PROTEIN);
  }
  return recipes.filter((r) => r.cat === book.cat);
};

const collate = (a, b) => (a.name || "").localeCompare(b.name || "", "fr", { sensitivity: "base" });

export const SORTS = [
  { id: "protein", label: "Protéines ↓" },
  { id: "alpha", label: "A → Z" },
  { id: "difficulty", label: "Difficulté" },
];

export const sortRecipes = (recipes, sort) => {
  const list = [...recipes];
  if (sort === "protein") {
    list.sort((a, b) => proteinOf(b) - proteinOf(a) || collate(a, b));
  } else if (sort === "difficulty") {
    list.sort((a, b) => (a.diff || 0) - (b.diff || 0) || collate(a, b));
  } else {
    list.sort(collate);
  }
  return list;
};
