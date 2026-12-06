import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { BOOKS, recipesForBook } from "../lib/books";

export default function LibraryPage() {
  const navigate = useNavigate();
  const { myRecipes } = useApp();

  const counts = useMemo(
    () => Object.fromEntries(BOOKS.map((b) => [b.id, recipesForBook(myRecipes, b).length])),
    [myRecipes]
  );

  return (
    <div className="app-main">
      <div className="library-hero">
        <div>
          <div className="eyebrow">Ma bibliothèque</div>
          <h1 className="library-hero__title">Mes livres de recettes</h1>
          <p className="library-hero__sub">
            {myRecipes.length} recette{myRecipes.length > 1 ? "s" : ""} rangée{myRecipes.length > 1 ? "s" : ""} dans votre carnet
          </p>
        </div>
        <button className="btn btn--primary" onClick={() => navigate("/ajouter")}>＋ Nouvelle recette</button>
      </div>

      <div className="bookshelf">
        {BOOKS.map((book) => (
          <Link
            key={book.id}
            to={`/livre/${book.id}`}
            className="book-card"
            style={{ "--book": book.color }}
          >
            <span className="book-card__emoji">{book.emoji}</span>
            <span className="book-card__title">{book.label}</span>
            <span className="book-card__count">
              {counts[book.id]} recette{counts[book.id] > 1 ? "s" : ""}
            </span>
          </Link>
        ))}

        <button className="book-card book-card--new" onClick={() => navigate("/ajouter")}>
          <span className="book-card__emoji">＋</span>
          <span className="book-card__title">Ajouter</span>
          <span className="book-card__count">Nouvelle recette</span>
        </button>
      </div>

      <div className="tools-row">
        <button className="tool-chip" onClick={() => navigate("/planning")}>📅 Planning</button>
        <button className="tool-chip" onClick={() => navigate("/sportif")}>🏋️ Mode sportif</button>
        <button className="tool-chip" onClick={() => navigate("/favoris")}>❤️ Favoris</button>
      </div>
    </div>
  );
}
