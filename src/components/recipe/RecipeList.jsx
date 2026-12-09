import { Link } from "react-router-dom";
import DiffDots from "../ui/DiffDots";
import { formatTime } from "../../lib/constants";
import { proteinOf } from "../../lib/books";
import { useApp } from "../../context/AppContext";
import Icon from "../ui/Icon";

export default function RecipeList({ recipes }) {
  const { favIds, toggleFavorite } = useApp();

  return (
    <div className="recipe-list">
      {recipes.map((r, i) => {
        const protein = proteinOf(r);
        const isFav = favIds.includes(r.id);
        return (
          <div key={r.id} className="recipe-row">
            <Link to={`/recette/${r.id}`} className="recipe-row__link">
              <span className="recipe-row__index">{String(i + 1).padStart(2, "0")}</span>
              <span className="recipe-row__main">
                <span className="recipe-row__name">{r.name}</span>
                <span className="recipe-row__meta">
                  <DiffDots diff={r.diff} />
                  {r.time != null && (
                    <>
                      <span className="recipe-row__meta-sep">·</span>
                      <span>{formatTime(r.time)}</span>
                    </>
                  )}
                  {protein > 0 && (
                    <>
                      <span className="recipe-row__meta-sep">·</span>
                      <span className="recipe-row__prot">{protein} g protéines</span>
                    </>
                  )}
                </span>
              </span>
            </Link>
            <button
              type="button"
              className={`recipe-row__fav ${isFav ? "on" : ""}`}
              aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
              aria-pressed={isFav}
              onClick={() => toggleFavorite(r.id)}
            >
              <Icon name="heart" size={18} fill={isFav ? "currentColor" : "none"} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
