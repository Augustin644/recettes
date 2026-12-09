import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { getBook, recipesForBook, sortRecipes, SORTS } from "../lib/books";
import RecipeList from "../components/recipe/RecipeList";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";

export default function BookPage() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const { myRecipes, myBooks, removeBook } = useApp();
  const book = getBook(bookId, myBooks);

  const [sort, setSort] = useState(book?.kind === "sportif" ? "protein" : "alpha");
  const [q, setQ] = useState("");

  const base = useMemo(
    () => (book ? recipesForBook(myRecipes, book) : []),
    [myRecipes, book]
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term
      ? base.filter(
          (r) =>
            (r.name || "").toLowerCase().includes(term) ||
            (r.ingredients || []).some((i) => (i.name || "").toLowerCase().includes(term))
        )
      : base;
    return sortRecipes(list, sort);
  }, [base, q, sort]);

  if (!book) {
    return (
      <div className="app-main">
        <EmptyState icon="book" title="Livre introuvable" text="Ce livre n'existe pas.">
          <button className="btn btn--primary" onClick={() => navigate("/")}>Retour à la bibliothèque</button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="app-main" style={{ maxWidth: 820 }}>
      <button className="icon-btn icon-btn--ghost" onClick={() => navigate(-1)} aria-label="Retour" style={{ marginTop: "var(--space-xs)" }}><Icon name="arrowLeft" size={18} /> Bibliothèque</button>

      <div className="book-title-row">
        <span className="book-title-row__emoji" style={{ "--book": book.color }}><Icon name={book.icon} size={26} /></span>
        <div>
          <h1 className="book-title-row__name">{book.label}</h1>
          <p className="book-title-row__count">
            {base.length} recette{base.length > 1 ? "s" : ""}
            {book.kind === "sportif" ? " à au moins 20 g de protéines par portion" : ""}
          </p>
        </div>
        {book.custom && (
          <button
            className="icon-btn icon-btn--ghost"
            style={{ marginLeft: "auto" }}
            aria-label="Supprimer ce livre"
            onClick={async () => {
              if (window.confirm(`Supprimer le livre « ${book.label} » ? Les recettes restent dans « Toutes les recettes ».`)) {
                await removeBook(book.id);
                navigate("/");
              }
            }}
          >
            <Icon name="trash" size={18} />
          </button>
        )}
      </div>

      <div className="filter-bar">
        <input
          className="input filter-bar__search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filtrer par nom ou ingrédient…"
          aria-label="Filtrer par nom ou ingrédient"
        />
        <div className="filter-sort" role="group" aria-label="Trier les recettes">
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`filter-sort__btn ${sort === s.id ? "active" : ""}`}
              aria-pressed={sort === s.id}
              onClick={() => setSort(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {base.length > 0 && (
        <p className="filter-summary">
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
          {q.trim() ? ` pour « ${q.trim()} »` : ""}
        </p>
      )}

      {base.length === 0 ? (
        <EmptyState
          icon={book.icon}
          title="Ce livre est vide"
          text={
            book.kind === "sportif"
              ? "Ajoutez des valeurs nutritionnelles à vos recettes pour les retrouver ici automatiquement."
              : "Aucune recette dans ce thème pour l'instant."
          }
        >
          <button className="btn btn--primary" onClick={() => navigate("/ajouter")}>Créer une recette</button>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon="search" title="Aucun résultat" text="Essayez un autre ingrédient ou un autre nom.">
          <button className="btn btn--secondary" onClick={() => setQ("")}>Réinitialiser le filtre</button>
        </EmptyState>
      ) : (
        <RecipeList recipes={filtered} />
      )}
    </div>
  );
}
