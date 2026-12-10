import { useMemo } from "react";
import { useApp } from "../context/AppContext";
import RecipeList from "../components/recipe/RecipeList";
import EmptyState from "../components/ui/EmptyState";

export default function FavoritesPage() {
  const { myRecipes, favIds } = useApp();

  const favorites = useMemo(
    () => favIds.map(id => myRecipes.find(r => r.id === id)).filter(Boolean),
    [favIds, myRecipes]
  );

  return (
    <div className="app-main" style={{ maxWidth: 820 }}>
      <div className="page-head">
        <div>
          <div className="eyebrow">Vos coups de cœur</div>
          <h1 className="page-title">Favoris</h1>
          <p className="page-subtitle">{favorites.length} recette{favorites.length > 1 ? 's' : ''} enregistrée{favorites.length > 1 ? 's' : ''}</p>
        </div>
      </div>

      {favorites.length === 0 ? (
        <EmptyState
          icon="heart"
          title="Aucun favori"
          text="Touchez le cœur sur une recette pour la retrouver ici."
        />
      ) : (
        <RecipeList recipes={favorites} />
      )}
    </div>
  );
}
